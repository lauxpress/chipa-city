"""Convierte los recorridos de data/colectivos.txt en caminos sobre la red de calles del mapa.

Cada recorrido es una lista de calles en orden. Se buscan las esquinas donde se cruza cada calle con la siguiente
y se unen con el camino más corto de la red, prefiriendo ir por la calle del recorrido. Las calles que quedan fuera
del área del juego se saltean. Los usa tools/make_recorridos.py, que escribe
game/recorridos.js; `build` (la versión vieja, sin enlazar la ida con la vuelta) la sigue usando tools/build_map.py para elegir
la parada de las misiones.
"""
import difflib, functools, heapq, math, re, unicodedata

STOP = {"av", "avenida", "gdor", "gobernador", "tte", "teniente", "dr", "doctor", "sargento", "sgto", "pje", "pasaje",
        "gral", "general", "calle", "de", "del", "la", "el", "los", "las", "y", "bo", "b", "pres", "presidente"}


@functools.lru_cache(None)
def parecido(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio()


@functools.lru_cache(None)
def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"\(.*?\)", " ", s)
    return [t for t in re.findall(r"[a-z0-9]+", s)]


def toks(s):
    t = norm(s)
    k = [x for x in t if x not in STOP]
    return k or t


def match_name(route_name, osm_names):
    """Nombre de OSM que mejor corresponde a una calle del recorrido (o None)."""
    rt = toks(route_name)
    best, bs = None, 0.0
    for nm in osm_names:
        ot = toks(nm)
        if not ot:
            continue
        score = 0.0
        for a in rt:
            sc = max((parecido(a, b) if len(a) > 1 else (1.0 if b.startswith(a) else 0)) for b in ot)
            score += sc
        score /= len(rt)
        score -= 0.04 * max(0, len(ot) - len(rt))  # penaliza nombres con muchas palabras de más
        if score > bs:
            best, bs = nm, score
    return best if bs >= 0.82 else None


def parse(text):
    routes, cur = [], None
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"L[IÍ]NEA\s+(\w+),\s*RAMAL\s*\"([A-Z]?)\"\s*(?:-\s*(.*))?", line, re.I)
        if m:
            cur = {"line": m.group(1), "ramal": m.group(2).upper(), "name": (m.group(3) or "").strip()}
            continue
        m = re.match(r"(IDA|REGRESO):\s*(.*)", line, re.I)
        if m and cur:
            streets = [s.strip(" .") for s in m.group(2).split(" - ")]
            streets = [re.split(r"\s+y\s+", s)[0] for s in streets if s]
            routes.append({**cur, "dir": m.group(1).upper(), "streets": streets})
    return routes


def build(routes, node_xy, edges, names):
    """edges: lista de (A, B, flags, name_idx) con aristas dirigidas. Devuelve índices de aristas por recorrido."""
    osm = sorted({names[ni] for (a, b, f, ni) in edges if (f & 1) and names[ni]})  # solo calles transitables
    out_edges = {}
    by_name_nodes = {}
    for i, (a, b, f, ni) in enumerate(edges):
        if not (f & 1):
            continue
        out_edges.setdefault(a, []).append(i)
        by_name_nodes.setdefault(names[ni], set()).update((a, b))

    def dist(a, b):
        return math.hypot(node_xy[a][0] - node_xy[b][0], node_xy[a][1] - node_xy[b][1])

    def path(s, t, prefer):
        best = {s: 0.0}; prev = {}
        pq = [(0.0, s)]
        while pq:
            d, u = heapq.heappop(pq)
            if u == t:
                break
            if d > best.get(u, 1e18):
                continue
            for e in out_edges.get(u, []):
                a, b, f, ni = edges[e]
                w = dist(a, b) * (1.0 if names[ni] in prefer else 2.5)
                nd = d + w
                if nd < best.get(b, 1e18):
                    best[b] = nd; prev[b] = e; heapq.heappush(pq, (nd, b))
        if t not in prev and s != t:
            return None
        seq, u = [], t
        while u != s:
            e = prev[u]; seq.append(e); u = edges[e][0]
        return seq[::-1]

    result = []
    for r in routes:
        matched = [match_name(s, osm) for s in r["streets"]]
        seq = [m for m in matched if m]
        # esquinas entre calles consecutivas del recorrido (que existan en el mapa)
        joints, last = [], None
        for a, b in zip(seq, seq[1:]):
            if a == b:
                continue
            common = by_name_nodes.get(a, set()) & by_name_nodes.get(b, set())
            if not common:
                continue
            if last is None:
                j = min(common)
            else:
                j = min(common, key=lambda n: dist(n, last))
            joints.append((j, a, b)); last = j
        edges_seq = []
        for (j1, a1, b1), (j2, a2, b2) in zip(joints, joints[1:]):
            if j1 == j2:
                continue
            p = path(j1, j2, {b1, a2})
            if p is None or sum(dist(edges[e][0], edges[e][1]) for e in p) > 5 * dist(j1, j2) + 60:
                continue
            edges_seq += p
        result.append({"line": r["line"], "ramal": r["ramal"], "dir": r["dir"], "edges": edges_seq,
                       "matched": sum(1 for m in matched if m), "total": len(matched)})
    return result


# ---- Recorridos completos ----------------------------------------------------------------------------------------
# Calles que el mapa llama de otra forma (o de varias)
ALIAS = {
    "av vera": ["Juan Torres de Vera y Aragón"], "av vidal": ["Avenida Juan Ramón Vidal"], "jose ramon vidal": ["José Ramón Vidal"],
    "av ferre": ["Avenida Pedro Ferré"], "av peron": ["Presidente Juan Domingo Perón"],
    "av raul alfonsin": ["Avenida Presidente Doctor Raúl Alfonsín", "Avenida Raúl Alfonsín"],
    "av centenario": ["Avenida Centenario", "Avenida Presidente Doctor Raúl Alfonsín"], "av avellaneda": ["Presidente Nicolás Avellaneda"],
    "av frondizi": ["Presidente Doctor Arturo Frondizi", "Avenida Medrano"], "av medrano": ["Avenida Medrano", "Presidente Doctor Arturo Frondizi", "Medrano"],
    "av laprida": ["Avenida Francisco Narciso Laprida", "Avenida Federico Laprida"], "laferrere": ["Gregorio de Laferrère"],
    "av gregorio pomar": ["Avenida Pomar"], "av rio chico": ["Avenida Río Chico", "Avenida Eva Perón"], "rio chico": ["Avenida Río Chico", "Avenida Eva Perón"],
    "av eva peron": ["Avenida Río Chico", "Avenida Eva Perón"], "agustin p justo": ["Agustín Justo"], "garay": ["Juan de Garay", "Juan De Garay"],
    "bonastre": ["Valerio Bonastre"], "ruta 12": ["Ruta Nacional 12"], "ex vias": ["Ex Vias General Urquiza"], "tte ibanez": ["Avenida Teniente Ibáñez"],
    "av costanera": ["Avenida Costanera General San Martín"], "av fernandez": ["Avenida Juan Ramón Fernández"], "salta": ["Salta"], "cuba": [],
    "av paysandu": ["Avenida Paysandú"], "paysandu": ["Avenida Paysandú"], "av pujol": ["Avenida Gobernador Juan Pujol"], "turin": ["Turin"],
    "pellegrini": ["Carlos Pellegrini"], "irigoyen": ["Hipólito Yrigoyen"], "yrigoyen": ["Hipólito Yrigoyen"], "loreto": [], "picasso": [],
    "gral roca": ["Roca"], "madariaga": ["Madariaga"], "la rioja": ["La Rioja"], "santa cruz": ["Santa Cruz"], "9 de julio": ["9 de Julio"],
    "av gdor ruiz": ["Avenida Gobernador Ruiz"], "gdor ruiz": ["Avenida Gobernador Ruiz"], "san francisco de asis": ["San Fransisco de Asís"],
}


def names_for(street, osm):
    key = " ".join(norm(street))
    if key in ALIAS:
        return [n for n in ALIAS[key] if n in osm]
    m = match_name(street, osm)
    return [n for n in osm if toks(n) == toks(m)] if m else []


class Net:
    """Red de calles con búsqueda tramo a tramo: conoce los giros, así no pega la vuelta en U en el medio de una cuadra."""

    def __init__(self, xy, edges, names, xmin=0, xmax=6600, avoid=()):
        self.xy, self.E, self.names, avoid = xy, edges, names, set(avoid)
        self.use = [bool(f & 1) and xmin < xy[a][0] < xmax and xmin < xy[b][0] < xmax and i not in avoid for i, (a, b, f, ni) in enumerate(edges)]
        self.solo_conexos()
        self.len = [math.dist(xy[a], xy[b]) for a, b, f, ni in edges]
        out = {}
        for i, (a, b, f, ni) in enumerate(edges):
            if self.use[i]:
                out.setdefault(a, []).append(i)
        self.out = out
        self.succ = {}
        for i in range(len(edges)):
            if self.use[i]:
                self.succ[i] = [(j, self.turn(i, j)) for j in out.get(edges[i][1], [])]
        self.osm = sorted({names[e[3]] for i, e in enumerate(edges) if self.use[i] and names[e[3]]})
        self.by_name = {}
        for i, e in enumerate(edges):
            if self.use[i]:
                self.by_name.setdefault(names[e[3]], set()).add(i)

    def solo_conexos(self):
        """Deja solo las calles desde las que se puede ir y volver a todo el resto (sin callejones de mano única)."""
        ida, vuelta = {}, {}
        for i, (a, b, f, ni) in enumerate(self.E):
            if self.use[i]:
                ida.setdefault(a, []).append(b); vuelta.setdefault(b, []).append(a)

        def reach(g, s):
            seen, st = {s}, [s]
            while st:
                for v in g.get(st.pop(), []):
                    if v not in seen:
                        seen.add(v); st.append(v)
            return seen
        c = max((reach(ida, s) & reach(vuelta, s) for s in list(ida)[:4000:400]), key=len)
        self.use = [u and e[0] in c and e[1] in c for u, e in zip(self.use, self.E)]

    def turn(self, i, j):
        (a, b, _, _), (_, d, _, _) = self.E[i], self.E[j]
        if d == a:
            return 0 if len(self.out.get(b, [])) == 1 else 90  # la vuelta en U solo sale gratis al fondo de una calle
        A, B, D = self.xy[a], self.xy[b], self.xy[d]
        c = ((B[0] - A[0]) * (D[0] - B[0]) + (B[1] - A[1]) * (D[1] - B[1])) / ((self.len[i] or 1) * (self.len[j] or 1))
        return 55 if c < -0.6 else 3 if c < 0.5 else 0

    def dijkstra(self, start, prefer, goal=None, limit=1e18):
        """start: {tramo: costo}. En las calles preferidas cada tile cuesta la cuarta parte."""
        best, prev, pq = dict(start), {}, [(c, e) for e, c in start.items()]
        heapq.heapify(pq)
        while pq:
            d, e = heapq.heappop(pq)
            if d > best[e]:
                continue
            if d > limit:
                break
            if goal and e in goal:
                return best, prev, e
            for j, t in self.succ[e]:
                nd = d + t + self.len[j] * (0.25 if j in prefer else 1)
                if nd < best.get(j, 1e18):
                    best[j] = nd; prev[j] = e; heapq.heappush(pq, (nd, j))
        return best, prev, None

    def near(self, p, r=14):
        """Tramos que llegan cerca de un punto fijo."""
        for lejos in (160, 500, 1500):
            k = {i: math.dist(self.xy[e[1]], p) for i, e in enumerate(self.E) if self.use[i] and math.dist(self.xy[e[1]], p) < lejos}
            if k:
                break
        m = min(k.values())
        return {i for i, d in k.items() if d < m + r}

    def trace(self, streets, points):
        """Camino por las calles del recorrido, en orden. Devuelve (tramos, calles usadas, calles que no se pudieron usar)."""
        layers, used, lost = [], [], []
        for s in streets:
            S = self.near(points[s[1:]]) if s.startswith("@") else set().union(*[self.by_name[n] for n in names_for(s, self.osm)] or [set()])
            (used if S else lost).append(s)
            if S and not (layers and layers[-1][1] == S):
                layers.append((s, S))
        # Capa por capa: de cada calle a la siguiente. Saltearse una calle cuesta SKIP; así las que en el mapa quedaron cortadas,
        # o tienen una tocaya en la otra punta de la ciudad, no arrastran el recorrido.
        SKIP, cost, back, fixed = 420.0, {e: 0.0 for e in layers[0][1]}, [], layers[0][0].startswith("@")
        for k, (name, S) in enumerate(layers[1:], 1):
            pt = name.startswith("@")
            best, prev, _ = self.dijkstra(cost, layers[k - 1][1] | S, limit=min(cost.values()) + 4000)
            nxt, how = {e: best[e] for e in S if e in best}, {}
            for e in nxt:
                how[e] = "ir"
            if not pt:
                for e, c in cost.items():
                    if c + SKIP < nxt.get(e, 1e18):
                        nxt[e] = c + SKIP; how[e] = "saltear"
            if not fixed and not pt:
                for e in S:
                    if k * SKIP < nxt.get(e, 1e18):
                        nxt[e] = k * SKIP; how[e] = "empezar"
            assert nxt, ("no se llega a", name)
            back.append((name, prev, how)); cost = nxt; fixed = fixed or pt
        e = min(cost, key=cost.get)
        seq = []
        for k in range(len(back) - 1, -1, -1):
            name, prev, how = back[k]
            if how[e] == "saltear":
                used.remove(name); lost.append(name); continue
            if how[e] == "empezar":
                for q, _ in layers[:k + 1]:
                    used.remove(q); lost.append(q)
                break
            while e in prev:
                seq.append(e); e = prev[e]
        seq.append(e)
        return self.clean(seq[::-1]), used, lost

    def clean(self, seq):
        out = []
        for e in seq:
            if not out or out[-1] != e:
                out.append(e)
        return out

    def link(self, a, b):
        """Tramos que unen el final de un recorrido con el comienzo del otro (sin repetir ninguno de los dos)."""
        if a == b or self.E[a][1] == self.E[b][0] and self.turn(a, b) < 55:
            return []
        best, prev, e = self.dijkstra({a: 0.0}, set(range(len(self.E))), goal={b})
        if e is None:
            return None
        seq = []
        while e in prev:
            e = prev[e]; seq.append(e)
        return seq[::-1][1:]
