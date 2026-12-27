"""Convierte data/osm_raw.json (OpenStreetMap) en la grilla de tiles del juego.

Salida: game/map.js  (window.MAPDATA)  y  data/preview.png (para revisar).
Datos del mapa (c) OpenStreetMap contributors, licencia ODbL.
"""
import base64, gzip, json, math, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "osm_raw.json"
MSB = ROOT / "data" / "ms_buildings.json"  # tools/fetch_buildings.py
HEIGHTS = ROOT / "data" / "heights.npy"  # tools/fetch_heights.py (Google Open Buildings 2.5D)
EXTRA = ROOT / "data" / "osm_extra.json"  # tools/fetch_osm_extra.py (semáforos, direcciones)
OUT = ROOT / "game" / "map.js"
PREVIEW = ROOT / "data" / "preview.png"

sys.path.insert(0, str(ROOT / "tools"))
from zona import BBOX, BBOX0, DESPL, LAT0, MX, MY, TILE_M, W, H, W0, H0, proj
OX, OY = DESPL  # las medidas a mano de este archivo están en tiles del mapa original: se les suma esto
OVER = ROOT / "data" / "overture.json.gz"  # tools/fetch_overture.py (zona ampliada)
TS_PX = 12      # píxeles del juego por tile (12 px / 2,25 m = 5,33 px por metro, la misma escala de siempre)
K = 3.0 / TILE_M  # para convertir medidas que estaban pensadas en tiles de 3 m

# Tipos de tile (tienen que coincidir con game/game.js)
BLOCK, ROAD, SIDEWALK, GRASS, WATER, SAND, PEATONAL, BRIDGE, OSMB, PARKING, FOOTPATH, YARD, BRIDGEW, MEDIAN, DIRT = range(15)
# MEDIAN = parterre entre las dos manos de una avenida; DIRT = tierra / ripio
# BRIDGEW = tablero de puente con agua abajo

raw = json.loads(RAW.read_text(encoding="utf8"))
nodes = {e["id"]: (e["lat"], e["lon"]) for e in raw["elements"] if e["type"] == "node"}
ways = {e["id"]: e for e in raw["elements"] if e["type"] == "way"}
ways0 = dict(ways)  # las del mapa original: los lugares armados a mano buscan esquinas solo acá (en Santa Ana se repiten nombres)

# Zona ampliada (Overture). Las calles se suman como vías de OSM: comparten coordenadas exactas con las que ya teníamos,
# así que los nodos se unen por posición y la red queda conectada.
ov = json.loads(gzip.open(OVER).read())
node_at = {(round(lo, 7), round(la, 7)): i for i, (la, lo) in nodes.items()}
old_pairs = set()
for w in ways0.values():
    if "highway" in w.get("tags", {}):
        q = [nodes[n] for n in w["nodes"] if n in nodes]
        old_pairs.update((a, b) for a, b in zip(q, q[1:])); old_pairs.update((b, a) for a, b in zip(q, q[1:]))


def in_old(lat, lon):
    return BBOX0[0] <= lat <= BBOX0[2] and BBOX0[1] <= lon <= BBOX0[3]


def ov_node(lon, lat):
    k = (round(lon, 7), round(lat, 7))
    if k not in node_at:
        node_at[k] = -len(nodes) - 1; nodes[node_at[k]] = (k[1], k[0])
    return node_at[k]


# Del Chaco va solo la franja de la Ruta 16 hasta la rotonda de entrada a Resistencia (la ciudad queda para más adelante) y el
# camino a Antequera; lo demás de ese lado es monte y riachos.
from shapely.geometry import LineString as _L0, Point as _P0
from shapely.ops import unary_union as _u0
from shapely.prepared import prep as _prep
CHACO_LON = -58.868
_eje16 = _u0([_L0([proj(q[1], q[0]) for q in s_["p"]]) for s_ in ov["segments"]
              if s_["n"] in ("Ruta Nacional 16", "Autovía Nicolás Avellaneda", "Rotonda Nicolás Avellaneda y Sabín")])
_franja = _prep(_eje16.buffer(380 / TILE_M))


def fuera_chaco(p, camino=False):  # p: puntos [lon, lat]
    if min(q[0] for q in p) > CHACO_LON:
        return False
    return not (all if camino else any)(_franja.contains(_P0(proj(q[1], q[0]))) for q in p)


n_ = len(ov["buildings"])
ov["buildings"] = [b for b in ov["buildings"] if not fuera_chaco(b[4][:1])]
ov["segments"] = [s_ for s_ in ov["segments"] if not fuera_chaco(s_["p"], True) or s_["c"] == "trunk" or s_["c"] == "tertiary" and min(q[0] for q in s_["p"]) > -58.8897]
print("edificios de Resistencia que no van:", n_ - len(ov["buildings"]))

# Ruta 12, de la rotonda de la Virgen al acceso a Santa Ana: la mano que va a la ciudad está habilitada y lleva los dos
# sentidos; la otra calzada es la obra parada. En OSM son estas vías sin asfaltar. No entra en la red de tránsito: acá se
# separa del asfalto (el juego dibuja las rutas más anchas que las reales) y la arma game/ruta12.js.
OBRA_IDS = {"w652181800", "w1253245876", "w1253245878"}
OBRA_W, OBRA_SEP = 3.5, 8.2    # medio ancho y distancia mínima entre ejes, en tiles
_ob = [s_ for s_ in ov["segments"] if s_["way"] in OBRA_IDS]
ov["segments"] = [s_ for s_ in ov["segments"] if s_["way"] not in OBRA_IDS]
_pav = [s_ for s_ in ov["segments"] if s_["n"] == "Ruta Nacional 12" and s_["u"]]
_pl = [_L0([proj(q[1], q[0]) for q in s_["p"]]) for s_ in _pav]
from shapely.ops import linemerge as _lm0, nearest_points as _np0
_eje = _lm0([_L0([proj(q[1], q[0]) for q in s_["p"]]) for s_ in _ob])
assert _eje.geom_type == "LineString"
if _eje.coords[0][0] > _eje.coords[-1][0]:
    _eje = _L0(list(_eje.coords)[::-1])
_pu = _u0(_pl); OBRA = []
_n = int(_eje.length / 6)
for k in range(_n + 1):
    a, b, c = (_eje.interpolate(min(1, max(0, (k + d) / _n)), normalized=True) for d in (0, -1.5, 1.5))
    tx, ty = c.x - b.x, c.y - b.y; tl_ = math.hypot(tx, ty); nx_, ny_ = -ty / tl_, tx / tl_   # derecha yendo a Santa Ana
    q = _np0(_pu, a)[0]; d = (a.x - q.x) * nx_ + (a.y - q.y) * ny_
    e = max(d, OBRA_SEP); OBRA.append([q.x + nx_ * e, q.y + ny_ * e])
for _ in range(6):
    OBRA = [OBRA[0]] + [[(a[i] + 2 * b[i] + c[i]) / 4 for i in (0, 1)] for a, b, c in zip(OBRA, OBRA[1:], OBRA[2:])] + [OBRA[-1]]
print("obra de la Ruta 12: %.0f m" % (_L0(OBRA).length * TILE_M))
# las calles que llegaban a la calzada en obra la cruzan hasta el asfalto (retornos)
_on = {tuple(q) for s_ in _ob for q in s_["p"]}; _pn = {tuple(q) for s_ in _pav for q in s_["p"]}
_md = lambda a, b: math.hypot((a[0] - b[0]) * MX, (a[1] - b[1]) * MY)
for q in sorted({tuple(q) for s_ in ov["segments"] for q in (s_["p"][0], s_["p"][-1])} & _on - _pn):
    c = min(_pn, key=lambda t: _md(t, q))
    if _md(c, q) < 90:
        ov["segments"].append({"way": "retorno", "c": "tertiary", "s": "", "n": "", "o": 0, "b": 0, "l": 0, "u": "paved", "p": [list(q), list(c)]})

_added = 0
for i, s_ in enumerate(ov["segments"]):
    pp = [(q[1], q[0]) for q in s_["p"]]
    if sum(ab in old_pairs for ab in zip(pp, pp[1:])) * 2 >= len(pp) - 1 or all(in_old(*q) for q in pp):
        continue  # ya está en los datos del centro
    hw = {"unknown": "service"}.get(s_["c"], s_["c"])
    if hw == "track":
        hw = "service"
    if s_["l"] and hw in ("trunk", "primary", "secondary"):
        hw += "_link"
    t = {"highway": "motorway_link" if hw == "motorway" else hw}
    if s_["n"]: t["name"] = s_["n"]
    if s_["o"]: t["oneway"] = "yes" if s_["o"] > 0 else "-1"
    if s_["b"]: t["bridge"] = "yes"
    if s_["s"] == "parking_aisle": t["service"] = "parking_aisle"
    if s_["u"] in ("unpaved", "dirt", "gravel"): t["surface"] = s_["u"]
    if s_["o"] and hw in ("trunk", "primary"): t["lanes"] = "2"
    ways[f"ov{i}"] = {"id": f"ov{i}", "type": "way", "nodes": [ov_node(*q) for q in s_["p"]], "tags": t}
    _added += 1
print("calles nuevas:", _added)


def way_pts(w):
    return [proj(*nodes[n]) for n in w["nodes"] if n in nodes]


def is_closed(w):
    return len(w["nodes"]) > 3 and w["nodes"][0] == w["nodes"][-1]


img = Image.new("L", (W, H), YARD)  # lo que no es calle ni edificio: patios / terrenos
dr = ImageDraw.Draw(img)

# 0) Zona ampliada: campo abierto, bañados y lagunas. FOOTPATH es pasto con pocos árboles; GRASS, monte.
_z = [Image.new("L", (W, H), 0)]
airport = None
OV_GREEN = {"park", "pitch", "grass", "recreation_ground", "garden", "wood", "scrub", "grassland", "heath", "playground", "nature_reserve"}
for a_ in ov["areas"]:
    if a_["t"] == "water" and a_["c"] != "swimming_pool":
        for poly in a_["p"]:
            ImageDraw.Draw(_z[0]).polygon([proj(q[1], q[0]) for q in poly[0]], fill=1)
            for hole in poly[1:]:
                ImageDraw.Draw(_z[0]).polygon([proj(q[1], q[0]) for q in hole], fill=0)
    if a_["c"] == "airport":
        airport = [proj(q[1], q[0]) for q in a_["p"][0][0]]
ov_water = np.array(_z[0]) > 0; del _z
# tierra firme es el pedazo del centro; las islas y la costa del Chaco, monte
from scipy.ndimage import label as _label
_lb, _n = _label(~ov_water); _isla = (_lb > 0) & (_lb != _lb[OY + 700, OX + 1500]); del _lb
_g = np.array(img); _g[_isla] = GRASS; _g[ov_water] = WATER; del _isla; img = Image.fromarray(_g); dr = ImageDraw.Draw(img); del _g

GREEN = {("leisure", "park"), ("leisure", "garden"), ("leisure", "pitch"), ("leisure", "playground"),
         ("leisure", "recreation_ground"), ("leisure", "track"), ("landuse", "grass"),
         ("landuse", "recreation_ground"), ("landuse", "cemetery"), ("natural", "wood"),
         ("natural", "heath"), ("natural", "scrub"), ("natural", "grassland")}


def area_type(t):
    if t.get("natural") == "beach":
        return SAND
    if t.get("natural") == "water" or t.get("leisure") == "swimming_pool":
        return WATER
    if t.get("amenity") == "parking":
        return PARKING
    for k, v in GREEN:
        if t.get(k) == v:
            return GRASS
    return None


# 2) Áreas: parques, playas, estacionamientos (las grandes primero, las chicas encima)
areas = []
for w in ways.values():
    t = w.get("tags", {})
    if not is_closed(w) or "highway" in t:
        continue
    at = area_type(t)
    if at is not None:
        pts = way_pts(w)
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        areas.append(((max(xs) - min(xs)) * (max(ys) - min(ys)), at, pts))
cemeteries = []
for a_ in ov["areas"]:
    pts = [proj(q[1], q[0]) for q in a_["p"][0][0]]
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    if a_["c"] == "cemetery":
        cemeteries.append((a_["n"], pts))
    if OX <= cx < OX + W0 and OY <= cy < OY + H0:
        continue
    c = a_["c"]
    at = SAND if c in ("beach", "sand") else PARKING if c in ("parking", "apron") else FOOTPATH if c in ("cemetery", "grass", "pitch", "recreation_ground", "wetland", "airport") else GRASS if c in OV_GREEN else None
    if at is not None:
        areas.append(((max(p[0] for p in pts) - min(p[0] for p in pts)) * (max(p[1] for p in pts) - min(p[1] for p in pts)), at, pts))
for _, at, pts in sorted(areas, key=lambda a: -a[0]):
    dr.polygon(pts, fill=at)

# el río y las lagunas mandan sobre los bañados y reservas (sus polígonos llegan cortados en línea recta y tapaban el Paraná)
_g = np.array(img); _g[ov_water & (_g != SAND)] = WATER; img = Image.fromarray(_g); dr = ImageDraw.Draw(img); del _g

# Donde no van las casas de relleno: los lugares armados a mano en lugares.js (zonas) y el paseo entre la Costanera y el río
from scipy.ndimage import distance_transform_edt as _edt
_ni = Image.new("L", (W0, H0), 0); _nd = ImageDraw.Draw(_ni); _ci = Image.new("L", (W0, H0), 1); _cd = ImageDraw.Draw(_ci)
for w in ways.values():
    t = w.get("tags", {})
    if t.get("highway") in ("trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "service", "pedestrian") and not t.get("bridge"):
        pts = [(x - OX, y - OY) for x, y in way_pts(w)]
        if len(pts) > 1:
            _nd.line(pts, fill=1, width=3)
            if t.get("name", "").startswith("Avenida Costanera"):
                _cd.line(pts, fill=0, width=3)
_wat = ov_water[OY:OY + H0, OX:OX + W0]
_lib = ~(np.array(_ni) > 0) & (_edt(np.array(_ci)) < 34) & (_edt(~_wat) < 34)
_lb, _n = _label(_lib | _wat); _big = np.bincount(_lb[_wat]).argmax()   # lo que toca el río sin cruzar una calle
NOFILL = np.zeros((H, W), bool); NOFILL[OY:OY + H0, OX:OX + W0] = (_lb == _big) & ~_wat
_zi = Image.new("L", (W, H), 0)
for z_ in ([(1336, 459), (1355, 422), (1377, 420), (1372, 440), (1357, 459)], [(1462, 440), (1520, 440), (1520, 478), (1462, 474)],
           [(752, 846), (772, 836), (796, 838), (808, 846), (808, 862), (797, 882), (770, 880), (752, 872)]):
    ImageDraw.Draw(_zi).polygon([(x + OX, y + OY) for x, y in z_], fill=1)
NOFILL |= np.array(_zi) > 0
del ov_water, _lb, _lib, _wat, _zi

# 3) Edificios: los de OSM (mapeados a mano) + los de Microsoft (detectados del satélite)
osm_polys, osm_levels, osm_names, osm_ids = [], [], [], []
for w in ways.values():
    t = w.get("tags", {})
    if ((t.get("building", "no") != "no") or (t.get("amenity") == "place_of_worship" and t.get("name"))) and is_closed(w):
        pts = way_pts(w)
        dr.polygon(pts, fill=OSMB)
        osm_polys.append(pts)
        lv = "".join(ch for ch in t.get("building:levels", "") if ch.isdigit())
        osm_levels.append(int(lv) if lv else None)
        osm_names.append(t.get("name", ""))
        osm_ids.append(w["id"])
osm_ov = 0
for src, fl, nm, cls, ring in ov["buildings"]:  # los de OSM que caen fuera del mapa original
    if src != 0 or cls == "roof":
        continue
    pts = [proj(q[1], q[0]) for q in ring]
    if len(pts) < 4 or (OX <= pts[0][0] < OX + W0 and OY <= pts[0][1] < OY + H0) or not (0 <= pts[0][0] < W and 0 <= pts[0][1] < H):
        continue
    dr.polygon(pts, fill=OSMB); osm_polys.append(pts); osm_levels.append(fl or None); osm_names.append(nm); osm_ids.append(None); osm_ov += 1
grid = np.array(img, dtype=np.uint8)
ms_polys = []
from shapely.geometry import Polygon as _SPoly
from shapely.strtree import STRtree as _STree
_osm_shapes = [g for g in (_SPoly(pp).buffer(0) for pp in osm_polys if len(pp) > 2) if not g.is_empty]
_osm_tree = _STree(_osm_shapes)
if MSB.exists():
    mimg = Image.new("L", (W, H), 0)
    mdr = ImageDraw.Draw(mimg)
    for _, ring in json.loads(MSB.read_text()):
        pts = [proj(lat, lon) for lon, lat in ring]
        cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
        if 0 <= cx < W and 0 <= cy < H and grid[int(cy), int(cx)] == OSMB:
            continue  # ya está en OSM
        try:
            mp = _SPoly(pts).buffer(0)
            hit = False
            for i in _osm_tree.query(mp):
                inter = mp.intersection(_osm_shapes[i]).area
                if inter > 0.35 * min(mp.area, _osm_shapes[i].area):
                    hit = True; break
            if hit:
                continue  # se superpone con un edificio mapeado a mano: manda OSM
        except Exception:
            pass
        mdr.polygon(pts, fill=1)
        ms_polys.append(pts)
    # las casas que faltan: Microsoft y Google (vía Overture) que no se superponen con lo que ya hay
    have = _STree(_osm_shapes + [g for g in (_SPoly(q).buffer(0) for q in ms_polys) if not g.is_empty]); hs = have.geometries
    n0 = len(ms_polys); filled = nofill = 0
    for src, fl, nm, cls, ring in ov["buildings"]:
        if src == 0:
            continue
        pts = [proj(q[1], q[0]) for q in ring]
        if not (0 <= pts[0][0] < W and 0 <= pts[0][1] < H):
            continue
        g = _SPoly(pts).buffer(0)
        if g.is_empty or g.area * TILE_M ** 2 < 14:
            continue
        if NOFILL[min(H - 1, int(g.centroid.y)), min(W - 1, max(0, int(g.centroid.x)))]:
            nofill += 1; continue
        if sum(g.intersection(hs[i]).area for i in have.query(g)) > 0.12 * g.area:
            continue
        mdr.polygon(pts, fill=1); ms_polys.append(pts)
        filled += OX <= pts[0][0] < OX + W0 and OY <= pts[0][1] < OY + H0
    print("edificios: centro", n0, "+ casas que faltaban", filled, "+ zona nueva", len(ms_polys) - n0 - filled, "+ OSM zona nueva", osm_ov, "sin relleno (costa y lugares a mano):", nofill)
    grid[(np.array(mimg) > 0) & (grid == YARD)] = BLOCK
    grid[(np.array(mimg) > 0) & (grid == FOOTPATH)] = BLOCK

# 4) Senderos peatonales: solo dentro de plazas / playas / estacionamientos
fimg = Image.new("L", (W, H), 0)
fdr = ImageDraw.Draw(fimg)
for w in ways.values():
    t = w.get("tags", {})
    if t.get("highway") in ("footway", "path", "cycleway", "steps") and t.get("bridge") is None:
        pts = way_pts(w)
        if len(pts) > 1:
            fdr.line(pts, fill=1, width=1)
fmask = np.array(fimg) > 0
grid[fmask & np.isin(grid, [GRASS, SAND])] = FOOTPATH
# Polilíneas de senderos para dibujarlos suaves en el juego
paths = []
for w in ways.values():
    t = w.get("tags", {})
    if t.get("highway") in ("footway", "path", "cycleway", "steps") and t.get("bridge") is None:
        pts = way_pts(w)
        if len(pts) > 1 and any(0 <= x < W and 0 <= y < H for x, y in pts):
            paths.append([round(c, 1) for xy in pts for c in xy])

# La calzada en obra de la Ruta 12: tierra; lo que la cruza se dibuja encima
_oi = Image.fromarray(grid); ImageDraw.Draw(_oi).line([tuple(q) for q in OBRA], fill=DIRT, width=int(2 * OBRA_W + 1), joint="curve")
grid = np.array(_oi); del _oi

# 5) Calles, por importancia (las grandes al final)
ROAD_W = {"service": 3, "unclassified": 5, "residential": 5, "tertiary": 7, "secondary": 7,
          "secondary_link": 4, "primary": 8, "primary_link": 4, "trunk": 8, "trunk_link": 4,
          "tertiary_link": 4, "motorway_link": 4}  # en tiles de 2,25 m
def road_width(t):
    hw = t.get("highway")
    lanes = "".join(ch for ch in t.get("lanes", "") if ch.isdigit())
    if t.get("name") == "Ruta Nacional 12" and t.get("oneway") != "yes":
        return 6
    if t.get("oneway") == "yes" and hw in ("trunk", "primary", "secondary", "tertiary"):
        return 4  # una mano de avenida o colectora (2 carriles)
    return ROAD_W[hw]


ORDER = ["service", "unclassified", "residential", "tertiary_link", "tertiary", "secondary_link", "secondary",
         "primary_link", "primary", "trunk_link", "motorway_link", "trunk"]
pre_road = grid.copy()
rimg = Image.fromarray(grid)
rdr = ImageDraw.Draw(rimg)
rimg_nb = Image.fromarray(grid)       # las mismas calles pero sin los puentes: lo que se ve debajo de un viaducto
rdr_nb = ImageDraw.Draw(rimg_nb)
for w in ways.values():
    t = w.get("tags", {})
    if t.get("highway") in ("pedestrian", "living_street"):
        pts = way_pts(w)
        if len(pts) > 1:
            rdr.line(pts, fill=PEATONAL, width=4 if t["highway"] == "pedestrian" else 5, joint="curve")
            rdr_nb.line(pts, fill=PEATONAL, width=4 if t["highway"] == "pedestrian" else 5, joint="curve")
for hw in ORDER:
    for w in ways.values():
        t = w.get("tags", {})
        if t.get("highway") != hw:
            continue
        pts = way_pts(w)
        if len(pts) < 2:
            continue
        val = BRIDGE if t.get("bridge") else ROAD
        rdr.line(pts, fill=val, width=road_width(t), joint="curve")
        if not t.get("bridge"):
            rdr_nb.line(pts, fill=ROAD, width=road_width(t), joint="curve")
grid = np.array(rimg, dtype=np.uint8)
grid_nb = np.array(rimg_nb, dtype=np.uint8)
grid[(grid == BRIDGE) & (pre_road == WATER)] = BRIDGEW


def dil(m, r):  # dilatación cuadrada separable
    o = m.copy()
    for d in range(1, r + 1):
        o[d:, :] |= m[:-d, :]; o[:-d, :] |= m[d:, :]
    o2 = o.copy()
    for d in range(1, r + 1):
        o2[:, d:] |= o[:, :-d]; o2[:, :-d] |= o[:, d:]
    return o2


def ero(m, r):
    return ~dil(~m, r)


# ---- Avenidas de dos o cuatro calzadas (3 de Abril, Costanera, Ferré, Centenario...) -------------------------------
# Se arman con geometría exacta y no con tiles: cada calzada es una franja de ancho parejo alrededor de su eje de OSM y el
# cantero es lo que queda entre dos calzadas. Los anchos salen de medir la 3 de Abril sobre la imagen satelital
# (unos 41 m de cordón a cordón): dos manos centrales con un cantero angosto con las luminarias, canteros anchos con
# palmeras y las colectoras con lugar para estacionar del lado de las casas.
from collections import defaultdict
from shapely.geometry import LineString as _LS, Point as _PT, Polygon as _PG
from shapely.ops import unary_union as _uu, linemerge as _lm, nearest_points as _np
from shapely.strtree import STRtree as _ST
M_ = 1 / TILE_M  # metros -> tiles
dual = defaultdict(list)
for w in ways.values():
    t = w.get("tags", {})
    if t.get("oneway") == "yes" and t.get("highway") in ("trunk", "primary", "secondary", "tertiary") and t.get("name") and not t.get("bridge"):
        L = way_pts(w)
        if len(L) > 1:
            dual[t["name"].split(" (")[0]].append((w, _LS(L)))
ave_side = {}      # id de vía -> (medio ancho a la izquierda, a la derecha) en tiles, según el sentido de circulación
surf_by_name = {}; ave_parts = []
pair_pts = []      # puntos del medio entre dos calzadas: (x, y, dirección, opuestas?)
for name, ws in dual.items():
    if len(ws) < 2:
        continue
    tree = _ST([L for _, L in ws]); info = {}
    for i, (w, L) in enumerate(ws):
        dl, dr_, ol = [], [], 0
        n = max(1, int(L.length / 3))
        for k in range(n):
            s0 = (k + 0.5) / n * L.length; p = L.interpolate(s0); q = L.interpolate(min(L.length, s0 + 0.4)); o = L.interpolate(max(0, s0 - 0.4))
            tx, ty = q.x - o.x, q.y - o.y; tl = math.hypot(tx, ty) or 1; tx /= tl; ty /= tl
            best = {}
            for j in tree.query(p.buffer(24 * M_)):
                if j == i:
                    continue
                L2 = ws[j][1]; sq = L2.project(p); q2 = L2.interpolate(sq); d = p.distance(q2)
                if d < 4 * M_ or d > 24 * M_ or sq <= 0 or sq >= L2.length:
                    continue
                a2, b2 = L2.interpolate(max(0, sq - 0.4)), L2.interpolate(min(L2.length, sq + 0.4)); c = (tx * (b2.x - a2.x) + ty * (b2.y - a2.y)) / (a2.distance(b2) or 1)
                if abs(c) < 0.85:
                    continue
                side = "r" if tx * (q2.y - p.y) - ty * (q2.x - p.x) > 0 else "l"  # y hacia abajo: a la derecha
                if side not in best or d < best[side][0]:
                    best[side] = (d, c < 0, q2)
            if "l" in best:
                dl.append(best["l"][0]); ol += best["l"][1]
                pair_pts.append(((p.x + best["l"][2].x) / 2, (p.y + best["l"][2].y) / 2, tx, ty, best["l"][1], best["l"][0]))
            if "r" in best:
                dr_.append(best["r"][0])
        med_ = lambda a: sorted(a)[len(a) // 2] if len(a) * 3 >= n else None
        info[i] = (med_(dl), med_(dr_), ol * 2 > len(dl))
    surf = []
    for i, (w, L) in enumerate(ws):
        l, r, opp = info[i]
        if l is None and r is None:
            continue
        if l is not None and not opp:         # colectora: a la izquierda va la mano central, a la derecha se estaciona
            a_, b_ = 2.7 * M_, 4.7 * M_
        else:
            a_, b_ = 3.8 * M_, (4.3 if r is not None else 4.2) * M_
        if l is not None:
            a_ = max(2.4 * M_, min(a_, l - 1.8 * M_ - (3.8 if opp else 4.3) * M_ if not opp else (l - 1.8 * M_) / 2))
        ave_side[w["id"]] = (a_, b_)
        off = (b_ - a_) / 2
        ax = L.offset_curve(-off) if abs(off) > 0.05 else L   # con y hacia abajo, "derecha" es distancia positiva invertida
        chk = L.interpolate(0.5, normalized=True); e2 = L.interpolate(min(L.length, L.length / 2 + 0.4))
        if ax.is_empty:
            ax = L
        elif abs(off) > 0.05:
            q2 = _np(ax, chk)[0]
            if ((e2.x - chk.x) * (q2.y - chk.y) - (e2.y - chk.y) * (q2.x - chk.x)) * off < 0:
                ax = L.offset_curve(off)
        surf.append(ax.buffer((a_ + b_) / 2, quad_segs=6))
    if surf:
        surf_by_name[name] = _uu(surf); ave_parts += surf
ave_surface = _uu(list(surf_by_name.values()))
# lo que cruza la avenida corta el cantero: calles, retornos y enlaces
cutters = []
for w in ways.values():
    t = w.get("tags", {}); hw = t.get("highway")
    if w["id"] in ave_side or hw not in ROAD_W and hw not in ("pedestrian", "living_street") or t.get("bridge"):
        continue
    pts = way_pts(w)
    if len(pts) > 1:
        cutters.append(_LS(pts).buffer(2.4 * M_ if hw.endswith("_link") else (road_width(t) if hw in ROAD_W else 4) / 2 + 1.3 * M_, cap_style="flat", join_style="mitre"))
ctree = _ST(cutters)
canteros = []
for name, S_ in surf_by_name.items():
    r_ = 8.2 * M_
    gap = S_.buffer(r_, quad_segs=4).buffer(-r_, quad_segs=4).difference(ave_surface)
    for g in getattr(gap, "geoms", [gap]):
        if g.is_empty or g.area * TILE_M ** 2 < 8:
            continue
        idx = ctree.query(g)
        if len(idx):
            g = g.difference(_uu([cutters[i] for i in idx]))
        g = g.buffer(-0.6 * M_, quad_segs=3).buffer(0.6 * M_, quad_segs=5)  # puntas redondeadas y sin astillas
        for h in getattr(g, "geoms", [g]):
            if h.geom_type == "Polygon" and h.area * TILE_M ** 2 > 14:
                canteros.append(h.simplify(0.03))
cant_all = _ST(canteros)
grid0 = grid


def raster(polys):
    im_ = Image.new("L", (W, H), 0); d_ = ImageDraw.Draw(im_)
    for p_ in polys:
        for g_ in getattr(p_, "geoms", [p_]):
            if g_.geom_type == "Polygon" and not g_.is_empty:
                d_.polygon([(x, y) for x, y in g_.exterior.coords], fill=1)
                for h_ in g_.interiors:
                    d_.polygon([(x, y) for x, y in h_.coords], fill=0)
    return np.array(im_) > 0


okc = np.isin(grid, [ROAD, YARD, BLOCK, OSMB, GRASS, FOOTPATH, PARKING, PEATONAL])
grid[raster([g.buffer(8.2 * M_, quad_segs=4).buffer(-8.2 * M_, quad_segs=4) for g in surf_by_name.values()]) & okc] = ROAD  # sin restos de vereda en el medio
cm = raster(canteros) & okc
grid[cm] = MEDIAN
# luminarias en el cantero que separa las dos manos (cada 30 m) y palmeras en los anchos (cada 9 m)
mlamps, mpalms = [], []
_lg, _pg = defaultdict(list), defaultdict(list)


def far(gr, x, y, r):
    c = r
    gx, gy = int(x // c), int(y // c)
    return all((x - a) ** 2 + (y - b) ** 2 >= r * r for j in (-1, 0, 1) for i in (-1, 0, 1) for a, b in gr[(gx + i, gy + j)])


def inside_c(x, y, r):
    p_ = _PT(x, y)
    return any(canteros[i].contains(p_) and canteros[i].exterior.distance(p_) >= r for i in cant_all.query(p_))


LS_, PS_ = 30 * M_, 9 * M_
for x, y, tx, ty, opp, d in pair_pts:
    if opp and far(_lg, x, y, LS_) and inside_c(x, y, 0.55 * M_) and inside_c(x + tx * 3 * M_, y + ty * 3 * M_, 0.5 * M_) and inside_c(x - tx * 3 * M_, y - ty * 3 * M_, 0.5 * M_):
        _lg[(int(x // LS_), int(y // LS_))].append((x, y)); mlamps += [round(x, 2), round(y, 2), round(-ty, 3), round(tx, 3)]
for x, y, tx, ty, opp, d in pair_pts:
    if not opp:   # el medio entre los ejes no es el medio del cantero: la colectora está corrida hacia afuera
        x, y = x + ty * -0.25 * M_, y + tx * 0.25 * M_
    if far(_pg, x, y, PS_) and inside_c(x, y, 1.15 * M_) and all((x - a) ** 2 + (y - b) ** 2 > (3 * M_) ** 2 for j in (-1, 0, 1) for i in (-1, 0, 1) for a, b in _lg[(int(x // LS_) + i, int(y // LS_) + j)]):
        _pg[(int(x // PS_), int(y // PS_))].append((x, y)); mpalms += [round(x, 2), round(y, 2)]
print("avenidas:", len(surf_by_name), "canteros:", len(canteros), "tiles:", int(cm.sum()), "luminarias:", len(mlamps) // 4, "palmeras:", len(mpalms) // 2)

# ---- Estacionamientos con medias sombras (Carrefour, shopping Centenario): techitos largos y angostos junto a las calles
# internas de un estacionamiento. No son edificios: piso de playón, autos abajo y la tela arriba.
aisles = _uu([_LS(way_pts(w)).buffer(8.5 * M_, cap_style="flat") for w in ways.values()
              if w.get("tags", {}).get("service") == "parking_aisle" and len(way_pts(w)) > 1])
lots = aisles.buffer(7 * M_).buffer(-7 * M_)
for a_ in ov["areas"]:   # el predio del shopping Centenario y el Chango Más: todo playón alrededor de los edificios
    if a_["c"] == "commercial" and not a_["n"] and abs(a_["p"][0][0][0][0] + 58.807) < 0.004:
        lots = lots.union(_PG([proj(q[1], q[0]) for q in a_["p"][0][0]]))
aisles_near = aisles.buffer(1.0 * M_)
shades = []


def is_shade(pts):
    g = _PG(pts).buffer(0)
    if g.is_empty or not g.intersects(aisles_near):
        return False
    q = list(g.minimum_rotated_rectangle.exterior.coords); a_, b_ = math.dist(q[0], q[1]) * TILE_M, math.dist(q[1], q[2]) * TILE_M
    lo, hi = min(a_, b_), max(a_, b_)
    if not (2.5 < lo < 13 and hi > 2.6 * lo and hi > 13 and g.area > 0.6 * g.minimum_rotated_rectangle.area):
        return False
    return g.intersection(aisles_near).area > 0.25 * g.area


_keep = []
for pts in ms_polys:
    (shades if is_shade(pts) else _keep).append(pts)
ms_polys[:] = _keep
for k in range(len(osm_polys) - 1, -1, -1):
    if not osm_names[k] and is_shade(osm_polys[k]):
        shades.append(osm_polys.pop(k)); osm_levels.pop(k); osm_names.pop(k); osm_ids.pop(k)
_sm = raster([_PG(p_).buffer(0.5) for p_ in shades]); grid[_sm & np.isin(grid, [BLOCK, OSMB])] = YARD
grid[raster([lots]) & np.isin(grid, [YARD, GRASS, FOOTPATH])] = PARKING
shades = [list(_PG(p_).minimum_rotated_rectangle.exterior.coords)[:4] for p_ in shades]
# las superpuestas (dos fuentes ven la misma tela) cuentan una vez
_u = []
for q in sorted(shades, key=lambda q: -_PG(q).area):
    if all(_PG(q).intersection(_PG(o)).area < 0.3 * _PG(q).area for o in _u):
        _u.append(q)
shades = _u
print("medias sombras:", len(shades))

# Trazado de los puentes (para el tablero 3D): se encadenan los tramos con el mismo tipo de calle
from collections import defaultdict
bways = [w for w in ways.values() if w.get("tags", {}).get("bridge") and w["tags"].get("highway") in ROAD_W]
by_end = defaultdict(list)
for w in bways:
    by_end[w["nodes"][0]].append(w); by_end[w["nodes"][-1]].append(w)
used, bridges = set(), []
for w in bways:
    if w["id"] in used:
        continue
    used.add(w["id"]); hw = w["tags"]["highway"]; seq = list(w["nodes"])
    for forward in (True, False):
        while True:
            end = seq[-1] if forward else seq[0]
            cand = [x for x in by_end[end] if x["id"] not in used and x["tags"]["highway"] == hw]
            if not cand:
                break
            x = cand[0]; used.add(x["id"])
            nn = x["nodes"] if x["nodes"][0] == end else x["nodes"][::-1]
            seq = seq + nn[1:] if forward else nn[::-1][:-1] + seq
    pts = [proj(*nodes[n]) for n in seq if n in nodes]
    length_m = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])) * TILE_M
    name = w["tags"].get("name", "")
    main = "Belgrano" in name and hw == "trunk"
    deck = 35.0 if main else (6.0 if length_m > 20 else 0)
    if deck < 1.5:
        continue
    bridges.append({"name": name, "w": ROAD_W[hw], "deck": deck, "pylons": main, "len": round(length_m),
                    "pts": [round(c, 2) for xy in pts for c in xy]})
print("puentes:", [(b["name"], b["len"], b["deck"]) for b in bridges])
# Debajo de un viaducto alto no hay asfalto: vuelve lo que había (parque, pasto o la calle que cruza por abajo).
# El perfil de altura es el mismo que usa el juego (bridgeZ en game.js).
elev = Image.new("L", (W, H), 0); ed = ImageDraw.Draw(elev)
for b in bridges:
    pp = list(zip(b["pts"][0::2], b["pts"][1::2]))
    cum = [0.0]
    for a, c in zip(pp, pp[1:]):
        cum.append(cum[-1] + math.hypot(c[0] - a[0], c[1] - a[1]))
    L = cum[-1]; R = L * 0.3; r = b["w"] / 2 + 1
    for i in range(len(pp) - 1):
        a, c = pp[i], pp[i + 1]; seg = cum[i + 1] - cum[i]
        n = max(1, int(seg * 2))
        for k in range(n + 1):
            sv = cum[i] + seg * k / n
            u = min(1.0, max(0.0, min(sv, L - sv) / R)); z = b["deck"] * u * u * (3 - 2 * u)
            if z > 3.0:
                x = a[0] + (c[0] - a[0]) * k / n; y = a[1] + (c[1] - a[1]) * k / n
                ed.ellipse([x - r, y - r, x + r, y + r], fill=1)
under = (np.array(elev) > 0) & (grid == BRIDGE)
grid[under] = grid_nb[under]
print("tiles liberados debajo del viaducto:", int(under.sum()))


def dilate(mask, r):
    out = mask.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out |= np.roll(np.roll(mask, dy, 0), dx, 1)
    return out


# 6) Veredas alrededor de las calles
road_mask = np.isin(grid, [ROAD, PARKING])
side = dilate(road_mask, 1) & np.isin(grid, [BLOCK, OSMB, YARD])
grid[side] = SIDEWALK

# Campo abierto: los terrenos a más de ~55 m de cualquier casa o calle son pasto con pocos árboles, no fondos de casa
_near = dil(np.isin(grid, [BLOCK, OSMB, ROAD, PEATONAL]), 24); _near[OY:OY + H0, OX:OX + W0] = True
grid[(grid == YARD) & ~_near] = FOOTPATH; del _near

# 7) Costa: los bloques pegados al agua pasan a ser verde ribereño
shore = dilate(grid == WATER, 3) & np.isin(grid, [BLOCK, YARD])
grid[shore] = GRASS

# Playas de la Costanera sur (al sur del puente): entre el río y la avenida hay arena, con una franja verde junto a la calle
beach = 0
for y in range(OY + int(835 * K), OY + min(H0, int(1010 * K))):
    row = grid[y]
    xs = np.where(row[:OX + int(700 * K)] == WATER)[0]
    if xs.size == 0:
        continue
    x = int(xs.max()) + 1
    run = []
    while x < min(W, OX + int(700 * K)) and row[x] in (GRASS, YARD, FOOTPATH, DIRT):
        run.append(x); x += 1
    if x < W and row[x] in (ROAD, SIDEWALK, MEDIAN, PARKING) and len(run) > 8:
        for xx in run[:-4]:
            row[xx] = SAND; beach += 1
        for xx in run[-4:]:
            row[xx] = GRASS
print("arena en la Costanera sur (tiles):", beach)

# --- Red vial para el tráfico -----------------------------------------------
AI_ROADS = {"trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link",
            "tertiary", "residential", "unclassified", "living_street", "tertiary_link", "motorway_link"}
ave = []  # calzadas de avenida: arista, medio ancho izquierdo y derecho (tiles)
node_index, node_xy, edges, names = {}, [], [], []
name_idx = {}


def nid(osm_id):
    if osm_id not in node_index:
        x, y = proj(*nodes[osm_id])
        node_index[osm_id] = len(node_xy)
        node_xy.append((round(x, 2), round(y, 2)))
    return node_index[osm_id]


def inside(osm_id):
    if osm_id not in nodes:
        return False
    x, y = proj(*nodes[osm_id])
    return 1 <= x < W - 1 and 1 <= y < H - 1


for w in ways.values():
    t = w.get("tags", {})
    hw = t.get("highway")
    if hw not in AI_ROADS and hw != "pedestrian":
        continue
    name = t.get("name", "")
    if name not in name_idx:
        name_idx[name] = len(names); names.append(name)
    ni = name_idx[name]
    ow = t.get("oneway")
    oneway = ow in ("yes", "1", "true") or hw in ("trunk_link", "primary_link") and ow != "no"
    reverse = ow == "-1"
    drive = 0 if hw == "pedestrian" else 1  # las peatonales solo se usan para nombres
    for a, b in zip(w["nodes"], w["nodes"][1:]):
        if not (inside(a) and inside(b)):
            continue
        A, B = nid(a), nid(b)
        if A == B:
            continue
        lanes = "".join(ch for ch in t.get("lanes", "") if ch.isdigit())
        multi = bool(lanes) and int(lanes) >= (2 if (oneway or reverse) else 4)
        if w["id"] in ave_side:
            multi = True; ave += [len(edges), round(ave_side[w["id"]][0], 3), round(ave_side[w["id"]][1], 3)]
        flags = drive * 1 | (0 if (oneway or reverse) else 2) | (4 if multi else 0)
        if reverse:
            edges.append((B, A, flags, ni))
        else:
            edges.append((A, B, flags, ni))
            if not oneway:
                edges.append((B, A, flags, ni))

# Punto de inicio: Plaza 25 de Mayo
spawn = (W / 2, H / 2)
for w in ways.values():
    if w.get("tags", {}).get("name") == "Plaza 25 de Mayo" and is_closed(w):
        pts = way_pts(w)
        spawn = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))

# Lugares con nombre (para el mapa grande)
places = []
for w in ways.values():
    t = w.get("tags", {})
    if t.get("name") and is_closed(w) and (t.get("leisure") == "park" or t.get("amenity") in
                                            ("hospital", "university", "townhall", "place_of_worship")):
        pts = way_pts(w)
        cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
        if 0 <= cx < W and 0 <= cy < H:
            places.append((t["name"], round(cx), round(cy)))

# Siluetas de edificios en píxeles del juego (16 px por tile), con pisos estimados.
# Formato plano: tipo(0=satélite,1=OSM), pisos, n, x0, y0, dx1, dy1, ...
import random
rnd = random.Random(7)
bflat = []
sx0, sy0 = spawn
# Recorte exacto: ningún edificio invade la calle ni la vereda (importante en 3D)
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
from shapely.ops import unary_union
road_geoms = []
for w in ways.values():
    t = w.get("tags", {}); hw = t.get("highway")
    if hw in ROAD_W or hw in ("pedestrian", "living_street"):
        pts = way_pts(w)
        if len(pts) > 1:
            wt = road_width(t) if hw in ROAD_W else (4 if hw == "pedestrian" else 5)
            road_geoms.append(LineString(pts).buffer(wt / 2 + 1.0, quad_segs=2))
for g in ave_parts:
    road_geoms.append(g.buffer(1.0, quad_segs=2))
road_geoms.append(LineString(OBRA).buffer(OBRA_W + 1.5, quad_segs=2))
road_tree = STRtree(road_geoms)


def clip_building(pts):
    poly = Polygon(pts).buffer(0)
    if poly.is_empty:
        return []
    idx = road_tree.query(poly)
    if len(idx):
        poly = poly.difference(unary_union([road_geoms[i] for i in idx]))
    parts = [poly] if poly.geom_type == "Polygon" else [g for g in getattr(poly, "geoms", []) if g.geom_type == "Polygon"]
    res = []
    for g in parts:
        if g.area < 1.5:
            continue
        g = g.simplify(0.15)
        if g.geom_type == "Polygon" and not g.is_empty:
            res.append(list(g.exterior.coords))
    return res


HGT = np.load(HEIGHTS) if HEIGHTS.exists() else None


def real_floors(pts):
    if HGT is None:
        return None
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0, y0 = max(0, int(min(xs))), max(0, int(min(ys))); x1, y1 = min(W, int(max(xs)) + 2), min(H, int(max(ys)) + 2)
    if x1 <= x0 or y1 <= y0:
        return None
    mimg = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(mimg).polygon([(x - x0, y - y0) for x, y in pts], fill=1)
    vals = HGT[y0:y1, x0:x1][np.array(mimg) > 0]
    vals = vals[vals > 1.5]
    if vals.size < max(1, 0.25 * (np.array(mimg) > 0).sum()):
        return None
    return max(1, int(round(float(np.percentile(vals, 70)) / 3.0)))


# Manzana especial: Bolívar / Belgrano / Padre Borgatti / Don Bosco (dibujada a mano desde la referencia)
WORK = {"nw": ("Bolívar", "Padre Borgatti"), "ne": ("Bolívar", "Don Bosco"),
        "sw": ("Belgrano", "Padre Borgatti"), "se": ("Belgrano", "Don Bosco")}


def street_lines(name):
    return [[proj(*nodes[n]) for n in w["nodes"] if n in nodes] for w in ways0.values()
            if w.get("tags", {}).get("name") == name and w["tags"].get("highway") in ROAD_W]


def crossing(a, b):
    best = None
    for la in street_lines(a):
        for lb in street_lines(b):
            for p in la:
                for q in lb:
                    d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2
                    if best is None or d < best[0]:
                        best = (d, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2))
    return best[1] if best and best[0] < 4 else None


CORN = {k: crossing(*v) for k, v in WORK.items()}
work_props = {"cars": [], "trees": []}
work_buildings = []
if all(CORN.values()):
    def bl(u, v):  # coordenadas de la imagen de referencia (0..1) -> tiles (las esquinas son ejes de calle)
        s_, t_ = (u - 0.02) / 0.95, (v - 0.03) / 0.91
        a = [CORN["nw"][i] * (1 - s_) + CORN["ne"][i] * s_ for i in (0, 1)]
        b = [CORN["sw"][i] * (1 - s_) + CORN["se"][i] * s_ for i in (0, 1)]
        return (a[0] * (1 - t_) + b[0] * t_, a[1] * (1 - t_) + b[1] * t_)

    def rect(u0, v0, u1, v1):
        return [bl(u0, v0), bl(u1, v0), bl(u1, v1), bl(u0, v1)]

    def fill(poly, val, over):
        x0, x1 = max(0, int(min(p[0] for p in poly)) - 1), min(W, int(max(p[0] for p in poly)) + 3)
        y0, y1 = max(0, int(min(p[1] for p in poly)) - 1), min(H, int(max(p[1] for p in poly)) + 3)
        img = Image.new("L", (x1 - x0, y1 - y0), 0); ImageDraw.Draw(img).polygon([(x - x0, y - y0) for x, y in poly], fill=1)
        sub = grid[y0:y1, x0:x1]
        sub[(np.array(img) > 0) & np.isin(sub, over)] = val

    block = rect(0.02, 0.03, 0.97, 0.94)
    from shapely.geometry import Polygon as _P, Point as _Pt
    block_poly = _P(block)
    inner = [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING]
    fill(block, DIRT, inner)
    fill(rect(0.06, 0.53, 0.95, 0.88), PARKING, inner)   # playón de estacionamiento
    fill(rect(0.88, 0.20, 0.95, 0.53), PARKING, inner)   # calle interna
    fill(rect(0.72, 0.36, 0.88, 0.53), PARKING, inner)
    STY = {"chapa": 0, "teja": 1, "losa": 2, "membrana": 3}
    for sty, pal, fl, u0, v0, u1, v1 in [
        ("chapa", 1, 1, .385, .09, .455, .16), ("losa", 0, 1, .455, .085, .62, .15),
        ("membrana", 0, 1, .39, .155, .70, .215), ("membrana", 0, 1, .70, .135, .765, .205),
        ("membrana", 1, 1, .295, .28, .34, .40), ("chapa", 0, 2, .365, .29, .53, .45),
        ("losa", 2, 1, .63, .26, .71, .40), ("chapa", 0, 1, .64, .40, .70, .48),
        ("membrana", 0, 1, .82, .06, .93, .11)]:
        poly = rect(u0, v0, u1, v1)
        fill(poly, BLOCK, [DIRT, PARKING, YARD])
        work_buildings.append((10 + STY[sty] * 4 + pal, fl, poly))
    for u, v, r in [(.12, .16, 4), (.09, .29, 3), (.17, .25, 3), (.07, .42, 2), (.21, .12, 2), (.55, .31, 2), (.66, .60, 3), (.92, .13, 2)]:
        x, y = bl(u, v); work_props["trees"].append([round(x, 2), round(y, 2), r])
    cars = []
    for i in range(14):
        if i not in (4, 9): cars.append((.13 + i * .031, .565, -1.5708))
    for i in range(11):
        if i != 6: cars.append((.27 + i * .031, .71, -1.5708))
    for i in range(6): cars.append((.765, .58 + i * .045, 0.0))
    for i in range(10):
        if i not in (3, 7): cars.append((.925, .26 + i * .06, -1.5708))
    for u, v in [(.735, .49), (.775, .49)]: cars.append((u, v, -1.5708))
    rcol = random.Random(5)
    for u, v, a in cars:
        x, y = bl(u, v)
        work_props["cars"].append([round(x, 2), round(y, 2), a, rcol.choice([2, 2, 2, 4, 4, 3, 0, 1])])
    print("manzana del trabajo: edificios", len(work_buildings), "autos", len(work_props["cars"]))
else:
    block_poly = None
    print("no encontré las esquinas de la manzana del trabajo:", CORN)

# ---- Lugares armados a mano desde capturas de referencia ----------------------------------------------------
# Cada lugar se ubica con 3 esquinas reales de OSM medidas sobre la imagen (píxeles -> tiles con una afín).
excl_polys = [block_poly] if block_poly is not None else []
work_props.setdefault("fences", []); work_props.setdefault("chimneys", []); work_props.setdefault("ruins", [])


def affine_from(pairs):
    import numpy as _n
    A = _n.array([[u, v, 1] for (u, v), _ in pairs], float)
    X = _n.array([t for _, t in pairs], float)
    M = _n.linalg.solve(A, X)  # 3x2
    return lambda u, v: (float(u * M[0, 0] + v * M[1, 0] + M[2, 0]), float(u * M[0, 1] + v * M[1, 1] + M[2, 1]))


def node_of(a, b):
    ids_a = {n for w in ways0.values() if w.get("tags", {}).get("name") == a for n in w["nodes"]}
    for w in ways0.values():
        if w.get("tags", {}).get("name") == b:
            for n in w["nodes"]:
                if n in ids_a and n in nodes:
                    return proj(*nodes[n])
    return None


# Casa en Guido Spano y Vélez Sarsfield (esquina sudoeste) + chimenea de la fábrica vieja + vecinos
_c = node_of("Guido Spano", "Vélez Sarsfield")
_n = node_of("Vélez Sarsfield", "Pringles")
_w = node_of("Guido Spano", "Gobernador Antonio B. Gallino")
if _c and _n and _w:
    img = affine_from([((420, 505), _c), ((418, 240), _n), ((30, 500), _w)])
    P = lambda pts: [img(u, v) for u, v in pts]
    inner = [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING]
    lot = P([(318, 508), (425, 508), (425, 603), (318, 603)])
    fill(lot, YARD, inner)
    ruins = P([(438, 330), (528, 330), (528, 488), (438, 488)])
    fill(ruins, DIRT, inner)
    for poly in (lot, ruins):
        excl_polys.append(_P(poly))
    # la casa: blanca, techo plano, galería al frente a la izquierda
    house = P([(350, 530), (394, 530), (394, 586), (334, 586), (334, 543), (350, 543)])
    fill(house, BLOCK, [YARD, DIRT])
    work_buildings.append((10 + 3 * 4 + 0, 1, house, "Mi casa"))
    # edificio de departamentos de enfrente (sudeste)
    apt = P([(562, 517), (660, 517), (660, 572), (562, 572)])
    excl_polys.append(_P(apt))
    fill(apt, BLOCK, inner)
    work_buildings.append((10 + 3 * 4 + 0, 5, apt, ""))
    # las calles del juego son más anchas que las reales: lo que cae en calle/vereda se corre hacia el terreno
    lcx = sum(q[0] for q in lot) / 4; lcy = sum(q[1] for q in lot) / 4

    def inside_lot(x, y):
        for _ in range(60):
            tx, ty = int(x), int(y)
            if 0 <= tx < W and 0 <= ty < H and grid[ty, tx] in (YARD, BLOCK, DIRT, GRASS):
                return x, y
            d = math.hypot(lcx - x, lcy - y) or 1
            x += (lcx - x) / d * 0.25; y += (lcy - y) / d * 0.25
        return x, y

    # rejas y medianeras de la casa
    for (a, b, kind) in [((394, 531), (422, 531), "rail"), ((422, 531), (422, 600), "rail"),
                         ((319, 531), (334, 531), "wall"), ((334, 531), (350, 531), "porch")]:
        (x1, y1), (x2, y2) = inside_lot(*img(*a)), inside_lot(*img(*b))
        work_props["fences"].append([round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2), kind])
    # árboles: la palmera de la esquina y la arboleda del fondo
    for u, v, r, k in [(410, 522, 3, 1), (326, 598, 4, 0), (358, 606, 4, 0), (392, 598, 3, 0), (304, 576, 3, 0), (408, 566, 3, 0)]:
        x, y = inside_lot(*img(u, v)); work_props["trees"].append([round(x, 2), round(y, 2), r, k])
    # chimenea de ladrillo de la fábrica vieja y restos de los cimientos
    x, y = img(566, 418); work_props["chimneys"].append([round(x, 2), round(y, 2), 38])
    for a, b in [((445, 338), (520, 338)), ((520, 338), (520, 480)), ((520, 480), (445, 480)), ((445, 480), (445, 338)),
                 ((445, 400), (520, 400)), ((482, 338), (482, 480))]:
        (x1, y1), (x2, y2) = img(*a), img(*b)
        work_props["ruins"].append([round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2)])
    print("casa en Guido Spano y Vélez Sarsfield: lista")
else:
    print("no encontré las esquinas de la casa:", _c, _n, _w)

# ---- Costanera sur: Marriott (en Lavalle), Torre Ribera (una cuadra después) y la tercera torre -------------
# Captura satelital girada (norte arriba): escala calibrada con la Torre Ribera (91 m en Google Open Buildings).
work_props.setdefault("turrets", []); work_props.setdefault("watertowers", [])
excl_osm = []      # zonas donde también se descartan los edificios de OSM sin nombre
nofill = set()     # bloques elevados (corona, voladizo): no ocupan el piso
costa = lambda u, v: (OX + K * (553.5 + (u - 272) * 0.24), OY + K * (856 + (v - 228) * 0.24))  # calibrado en tiles de 3 m
# el edificio de tejas que había delante de la última torre no existe: se descarta
_gone = [(OX + K * (582.5 + a), OY + K * (970 + b)) for a, b in ((-6, -8), (6, -8), (6, 8), (-6, 8))]
excl_polys.append(_P(_gone)); excl_osm.append(_P(_gone))
# segunda captura del Marriott (vista de la manzana): se pasa a las coordenadas de la captura girada
MR = lambda pts: [(240 + (x - 60) * 0.28, 155 + (y - 50) * 0.296) for x, y in pts]
CP = lambda pts: [costa(u, v) for u, v in pts]
import math as _m
arc = [(240 - 10 * _m.sin(_m.pi * k / 8), 215 + 85 * k / 8) for k in range(9)]  # frente curvo del podio
for name, pts, fl, solid in [
    ("Marriott (podio)", MR([(50, 58), (300, 58), (300, 540), (140, 540), (110, 450), (95, 350), (80, 250), (60, 150)]), 4, True),
    ("Marriott", MR([(125, 58), (298, 58), (298, 114), (125, 114)]), 21, True),
    ("Marriott (torre sur)", MR([(182, 402), (300, 402), (300, 530), (182, 530)]), 23, True),
    ("Torre Ribera (base)", [(322, 392), (392, 392), (392, 462), (322, 462)], 3, True),
    ("Torre Ribera", [(334, 398), (358, 398), (358, 422), (334, 422)], 30, True),
    ("Torre Ribera", [(334, 430), (358, 430), (358, 454), (334, 454)], 30, True),
    ("Torre Ribera (corona)", [(334, 421), (358, 421), (358, 431), (334, 431)], 30, False),
    ("Torre Costanera Sur (base)", [(402, 648), (462, 648), (462, 738), (402, 738)], 3, True),
    ("Torre Costanera Sur", [(410, 656), (452, 656), (452, 700), (410, 700)], 32, True),
    ("Torre Costanera Sur (voladizo)", [(410, 700), (452, 700), (452, 712), (410, 712)], 32, False),
]:
    poly = CP(pts)
    excl_polys.append(_P(poly)); excl_osm.append(_P(poly))
    if solid:
        fill(poly, BLOCK, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING, SIDEWALK])
    else:
        nofill.add(len(work_buildings))
    work_buildings.append((10 + 3 * 4, fl, poly, name))
print("torres de la Costanera: listas")

# ---- La Unidad (ex cárcel, hoy CIT): manzana Moreno / Padre Borgatti / Don Bosco / Av. 3 de Abril -------------
UC = {"nw": crossing("Moreno", "Padre Borgatti"), "ne": crossing("Moreno", "Don Bosco"),
      "sw": crossing("Avenida 3 de Abril", "Padre Borgatti"), "se": crossing("Avenida 3 de Abril", "Don Bosco")}
if all(UC.values()):
    def ub(u, v):  # imagen de referencia (norte arriba): esquinas de la manzana en (215,25)-(525,455)
        s_, t_ = (u - 215) / 310, (v - 25) / 430
        a = [UC["nw"][i] * (1 - s_) + UC["ne"][i] * s_ for i in (0, 1)]
        b = [UC["sw"][i] * (1 - s_) + UC["se"][i] * s_ for i in (0, 1)]
        return (a[0] * (1 - t_) + b[0] * t_, a[1] * (1 - t_) + b[1] * t_)
    UP = lambda pts: [ub(u, v) for u, v in pts]
    blockU = UP([(222, 32), (518, 32), (518, 450), (222, 450)])
    excl_polys.append(_P(blockU)); excl_osm.append(_P(blockU))
    fill(blockU, YARD, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT])
    fill(UP([(300, 95), (445, 95), (445, 165), (300, 165)]), PARKING, [YARD, GRASS, DIRT])   # estacionamiento del patio norte
    fill(UP([(250, 180), (440, 180), (440, 380), (250, 380)]), PARKING, [YARD, GRASS, DIRT])  # patios de la cárcel (piso duro)
    for name, pts, fl, solid in [
        ("La Unidad (edificio norte)", [(245, 45), (505, 45), (505, 160), (445, 160), (445, 95), (300, 95), (300, 160), (245, 160)], 3, True),
        ("La Unidad (cárcel)", [(240, 392), (506, 392), (506, 446), (240, 446)], 2, True),   # la muralla llega hasta Don Bosco
        ("La Unidad (portón)", [(310, 420), (380, 420), (380, 458), (310, 458)], 3, True),
        ("La Unidad (CIT)", [(456, 254), (506, 254), (506, 388), (456, 388)], 4, True),      # detrás de la muralla, sobre Don Bosco
        ("Torre CIT La Unidad", [(458, 205), (503, 205), (503, 236), (458, 236)], 30, True),  # atrás, en la esquina noreste
    ]:
        poly = UP(pts)
        fill(poly, BLOCK, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING])
        work_buildings.append((10 + 2 * 4, fl, poly, name))
    for (u, v, r, h) in [(240, 446, 2.6, 11), (506, 446, 2.6, 11), (313, 458, 2.2, 13), (377, 458, 2.2, 13)]:
        x, y = ub(u, v); work_props["turrets"].append([round(x, 2), round(y, 2), r, h])
    x, y = ub(470, 245); work_props["watertowers"].append([round(x, 2), round(y, 2), 16])  # entre la torre y el edificio de vidrio
    print("La Unidad: lista")
else:
    print("no encontré las esquinas de La Unidad:", UC)

# ---- IOSCor: manzana Blas B. de la Vega / Piragine Niveyro / Dr. Ramón Carrillo / Lavalle: podio con lamas y 3 torres
BV, NV, RC = "Blas Benjamín de la Vega", "Gobernador Piragine Niveyro", "Doctor Ramón Carrillo"
IC = {"nw": node_of(BV, RC), "ne": node_of(NV, RC), "sw": node_of(BV, "Lavalle"), "se": node_of(NV, "Lavalle")}
if all(IC.values()):
    def ib(sv, tv):
        a = [IC["nw"][i] * (1 - sv) + IC["ne"][i] * sv for i in (0, 1)]
        b = [IC["sw"][i] * (1 - sv) + IC["se"][i] * sv for i in (0, 1)]
        return (a[0] * (1 - tv) + b[0] * tv, a[1] * (1 - tv) + b[1] * tv)
    IB = lambda s0, t0, s1, t1: [ib(s0, t0), ib(s1, t0), ib(s1, t1), ib(s0, t1)]
    blk = IB(0.02, 0.03, 0.98, 0.97)
    excl_polys.append(_P(blk)); excl_osm.append(_P(blk))
    fill(blk, YARD, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT])
    for name, poly, fl in [("IOSCor (podio)", IB(0.04, 0.08, 0.96, 0.95), 2),
                           ("IOSCor (torre oeste)", IB(0.07, 0.50, 0.27, 0.93), 14),
                           ("IOSCor (torre central)", IB(0.40, 0.46, 0.58, 0.93), 10),
                           ("IOSCor (torre este)", IB(0.71, 0.50, 0.92, 0.93), 14)]:
        fill(poly, BLOCK, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING])
        work_buildings.append((10 + 2 * 4, fl, poly, name))
    print("IOSCor: listo")
GC = {"nw": node_of(BV, "Avenida 3 de Abril"), "ne": node_of("Misiones", "Avenida 3 de Abril"), "sw": node_of(BV, RC)}
if all(GC.values()):
    se = (GC["ne"][0] + GC["sw"][0] - GC["nw"][0], GC["ne"][1] + GC["sw"][1] - GC["nw"][1])
    def gb(sv, tv):
        a = [GC["nw"][i] * (1 - sv) + GC["ne"][i] * sv for i in (0, 1)]
        b = [GC["sw"][i] * (1 - sv) + se[i] * sv for i in (0, 1)]
        return (a[0] * (1 - tv) + b[0] * tv, a[1] * (1 - tv) + b[1] * tv)
    GB = lambda s0, t0, s1, t1: [gb(s0, t0), gb(s1, t0), gb(s1, t1), gb(s0, t1)]
    excl = GB(0.0, 0.0, 0.76, 1.0)
    excl_polys.append(_P(excl)); excl_osm.append(_P(excl))
    fill(excl, YARD, [BLOCK, OSMB])
    lotg = GB(0.02, 0.03, 0.74, 0.46)
    fill(lotg, PARKING, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT])   # playa de la estación (se entra con el auto)
    canopy = GB(0.32, 0.08, 0.70, 0.40)
    work_buildings.append((10 + 3 * 4, 2, canopy, "Estación de servicio (techo)"))   # techo en el aire: no ocupa el piso
    shop = GB(0.32, 0.46, 0.58, 0.93)
    fill(shop, BLOCK, [PARKING, YARD]); work_buildings.append((10 + 0 * 4 + 1, 1, shop, "Estación de servicio (tienda)"))
    for sv in (0.37, 0.51, 0.65):
        for tv in (0.15, 0.32):
            x, y = gb(sv, tv); work_props.setdefault("pillars", []).append([round(x, 2), round(y, 2), 5.2])
    print("estación de servicio: lista")

# ---- Estadio de Huracán (Club Atlético Huracán Corrientes), Av. Sarmiento y Av. Teniente Ibáñez.
# Predio y cancha de OSM (ways 1216478191 y 107758136); las tribunas, a mano mirando fotos del usuario:
# oeste grande de dos bandejas (rojo y azul, con cabina de prensa), norte baja roja y azul,
# este larga color óxido, sur de ladrillo con locales hacia Teniente Ibáñez; torres de luz y alambrado rojo.
HUR_CLUB = [proj(*ll) for ll in [(-27.48276, -58.8296), (-27.4841, -58.82905), (-27.4847, -58.83094), (-27.48468, -58.83097),
                                  (-27.48339, -58.83082), (-27.48328, -58.83076), (-27.48298, -58.83019), (-27.48285, -58.82985)]]
HA, HB, HC, HD = [proj(*ll) for ll in [(-27.48321, -58.82964), (-27.48344, -58.83037), (-27.48432, -58.83001), (-27.48408, -58.82931)]]
hcx, hcy = (HA[0] + HB[0] + HC[0] + HD[0]) / 4, (HA[1] + HB[1] + HC[1] + HD[1]) / 4
_va = ((HC[0] - HB[0] + HD[0] - HA[0]) / 2, (HC[1] - HB[1] + HD[1] - HA[1]) / 2)   # eje largo: de norte a sur
_vb = ((HA[0] - HB[0] + HD[0] - HC[0]) / 2, (HA[1] - HB[1] + HD[1] - HC[1]) / 2)   # eje corto: de oeste a este
HLA, HLB = math.hypot(*_va) * TILE_M / 2, math.hypot(*_vb) * TILE_M / 2              # medio largo y medio ancho (m)
hua = (_va[0] / math.hypot(*_va), _va[1] / math.hypot(*_va)); hub = (_vb[0] / math.hypot(*_vb), _vb[1] / math.hypot(*_vb))


def hm(am, bm):  # metros en el sistema de la cancha -> tiles
    return (hcx + (hua[0] * am + hub[0] * bm) / TILE_M, hcy + (hua[1] * am + hub[1] * bm) / TILE_M)


def HR(a0, b0, a1, b1):
    return [hm(a0, b0), hm(a0, b1), hm(a1, b1), hm(a1, b0)]


excl_polys.append(_P(HUR_CLUB)); excl_osm.append(_P(HUR_CLUB))
fill(HUR_CLUB, YARD, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING])
fill(HR(-HLA - 2, -HLB - 2, HLA + 2, HLB + 2), GRASS, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING])
for name, poly, fl in [("Huracán (tribuna oeste)", HR(-HLA + 4, -HLB - 21, HLA - 4, -HLB - 3), 5),
                       ("Huracán (tribuna norte)", HR(-HLA - 12, -HLB + 7, -HLA - 3, HLB - 7), 2),
                       ("Huracán (tribuna este)", HR(-HLA + 6, HLB + 3, HLA - 6, HLB + 14), 3),
                       ("Huracán (tribuna sur)", HR(HLA + 1.5, -HLB + 5, HLA + 9.5, HLB - 5), 3)]:
    fill(poly, BLOCK, [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING])
    work_buildings.append((10 + 0 * 4, fl, poly, name))
PL, PW = HLA - 2.5, HLB - 3.5   # líneas de la cancha (un poco adentro del césped)
_pc = [hm(-PL, -PW), hm(-PL, PW), hm(PL, PW), hm(PL, -PW)]   # 0-1: línea de fondo norte; 1-2: lateral este
work_props.setdefault("pitches", []).append([round(v, 2) for p in _pc for v in p])
for s in (-1, 1):   # arcos: [x, y, eje de la línea de fondo, hacia afuera]
    x, y = hm(s * PL, 0)
    work_props.setdefault("goals", []).append([round(x, 2), round(y, 2), round(hub[0], 4), round(hub[1], 4), round(hua[0] * s, 4), round(hua[1] * s, 4)])
fa, fb = HLA + 1, HLB + 1.5     # alambrado rojo alrededor del campo de juego
_fc = [hm(-fa, -fb), hm(-fa, fb), hm(fa, fb), hm(fa, -fb)]
for i in range(4):
    (x1, y1), (x2, y2) = _fc[i], _fc[(i + 1) % 4]
    work_props["fences"].append([round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2), "cancha"])
for am, bm in [(-HLA + 9, -HLB - 24), (4, -HLB - 24), (HLA - 9, -HLB - 24), (-HLA + 4, HLB + 17), (HLA - 4, HLB + 17)]:
    x, y = hm(am, bm)
    work_props.setdefault("floodlights", []).append([round(x, 2), round(y, 2), 30])
print("estadio de Huracán: listo (cancha %.0f x %.0f m)" % (2 * HLA, 2 * HLB))

# ==== Etapa 2 (cartógrafo): Plaza de la Cruz, Parque Mitre, puntos de misión ==================================
# Las capturas satelitales del dueño no se guardan en el repo: cada lugar se ubica con una afín (mínimos cuadrados)
# calibrada en esquinas de calles de OSM medidas sobre la captura, y las formas se dan en píxeles de la captura.
from shapely.geometry import Point as _PtE
REFT = json.loads((ROOT / "data" / "arboles_referencia.json").read_text(encoding="utf8"))
drop_osm = set()   # ids de edificios de OSM que se rehacen a mano
poi = {}           # puntos de misión: nombre -> [tx, ty] (tile caminable frente a la puerta)
GROUND = [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING]
NOTREE_T = {ROAD, WATER, BLOCK, OSMB, BRIDGE, BRIDGEW, MEDIAN, PARKING}


def affine_lsq(pairs):
    A = np.array([[u, v, 1] for (u, v), _ in pairs], float)
    X = np.array([t for _, t in pairs], float)
    M = np.linalg.lstsq(A, X, rcond=None)[0]
    return lambda u, v: (float(u * M[0, 0] + v * M[1, 0] + M[2, 0]), float(u * M[0, 1] + v * M[1, 1] + M[2, 1]))


def add_path(pts, width=1):  # sendero: polilínea suave para el dibujo + tiles de sendero (pasto sin arboleda al azar)
    paths.append([round(c, 1) for xy in pts for c in xy])
    x0, y0 = max(0, int(min(p[0] for p in pts)) - 4), max(0, int(min(p[1] for p in pts)) - 4)
    sub = grid[y0:int(max(p[1] for p in pts)) + 5, x0:int(max(p[0] for p in pts)) + 5]
    im_ = Image.new("L", sub.shape[::-1], 0); ImageDraw.Draw(im_).line([(x - x0, y - y0) for x, y in pts], fill=1, width=width)
    sub[(np.array(im_) > 0) & np.isin(sub, [GRASS, YARD])] = FOOTPATH


def drop_paths_in(poly):  # saca los senderos de OSM que caen enteros adentro (se redibujan desde la captura)
    keep = [pl for pl in paths if not all(poly.contains(_PtE(x, y)) for x, y in zip(pl[0::2], pl[1::2]))]
    paths[:] = keep


def add_trees(lst, f, skip=None, kind=0):
    n = 0
    for u, v, r in lst:
        x, y = f(u, v)
        if not (0 <= x < W and 0 <= y < H) or grid[int(y), int(x)] in NOTREE_T:
            continue
        if skip and skip(x, y):
            continue
        work_props["trees"].append([round(x, 2), round(y, 2), r, kind]); n += 1
    return n


def lot(poly, val, over=GROUND, excl=True):  # rellena un terreno y saca los edificios genéricos que caen adentro
    fill(poly, val, over)
    if excl:
        excl_polys.append(_P(poly)); excl_osm.append(_P(poly))


def building(poly, name, floors, style=2, pal=0, solid=True, over=None):
    if solid:
        fill(poly, BLOCK, over or [YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING, PEATONAL])
    work_buildings.append((10 + style * 4 + pal, floors, poly, name))
    excl_polys.append(_P(poly)); excl_osm.append(_P(poly))


WALK = (SIDEWALK, PEATONAL)


def near_tile(x, y, kinds=WALK, maxr=40):  # el tile de esos tipos más cercano a (x, y)
    cx, cy = int(x), int(y)
    best = None
    for r in range(0, maxr):
        for ty in range(cy - r, cy + r + 1):
            for tx in range(cx - r, cx + r + 1):
                if max(abs(tx - cx), abs(ty - cy)) != r or not (0 <= tx < W and 0 <= ty < H):
                    continue
                if grid[ty, tx] in kinds:
                    d = (tx + 0.5 - x) ** 2 + (ty + 0.5 - y) ** 2
                    if best is None or d < best[0]:
                        best = (d, [tx, ty])
        if best and r > 1 and best[0] < (r - 1) ** 2:
            break
    return best[1] if best else None


def osm_way_pts(wid):
    return way_pts(ways[wid]) if wid in ways else None


def bilin(c):  # cuadrilátero nw, ne, sw, se -> f(u, v) con u de oeste a este y v de norte a sur (0..1)
    def f(u, v):
        a = [c[0][i] * (1 - u) + c[1][i] * u for i in (0, 1)]
        b = [c[2][i] * (1 - u) + c[3][i] * u for i in (0, 1)]
        return (a[0] * (1 - v) + b[0] * v, a[1] * (1 - v) + b[1] * v)
    return f


RQ = lambda f, u0, v0, u1, v1: [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]

# ---- Plaza de la Cruz (Bolívar / Belgrano / Buenos Aires / Salta) y sus manzanas: captura img37 ---------------
BA_BOL, SA_BOL = node_of("Bolívar", "Buenos Aires"), node_of("Bolívar", "Salta")
BA_BEL, SA_BEL = node_of("Belgrano", "Buenos Aires"), node_of("Belgrano", "Salta")
BA_SM, SA_SM = node_of("San Martín", "Buenos Aires"), node_of("San Martín", "Salta")
BA_MO, SA_MO = node_of("Moreno", "Buenos Aires"), node_of("Moreno", "Salta")
if all((BA_BOL, SA_BOL, BA_BEL, SA_BEL, BA_SM, SA_SM, BA_MO, SA_MO)):
    # una afín por manzana: Google y OSM no coinciden del todo en el largo de las cuadras
    PZ = affine_lsq([((203, 284), BA_BOL), ((459, 296), SA_BOL), ((190, 512), BA_BEL), ((447, 525), SA_BEL)])
    SB = affine_lsq([((214, 48), BA_SM), ((470, 60), SA_SM), ((203, 284), BA_BOL), ((459, 296), SA_BOL)])
    CB = affine_lsq([((190, 512), BA_BEL), ((447, 525), SA_BEL), ((165, 767), BA_MO), ((432, 779), SA_MO)])
    Pz = lambda pts: [PZ(u, v) for u, v in pts]
    Sb = lambda pts: [SB(u, v) for u, v in pts]
    Cb = lambda pts: [CB(u, v) for u, v in pts]

    # La plaza: todo pasto (tiles de sendero: pasto sin arboleda al azar), la arboleda es la medida en la captura
    plaza = Pz([(207, 288), (455, 300), (443, 521), (194, 509)])
    lot(plaza, FOOTPATH, [GRASS, FOOTPATH, YARD, BLOCK, OSMB, DIRT])
    drop_paths_in(_P(plaza).buffer(2))
    lot(Pz([(328, 392), (381, 401), (380, 427), (340, 425), (324, 411)]), DIRT, [FOOTPATH, GRASS])  # claro de tierra del centro
    for pl in [
        [(224, 310), (436, 318), (430, 500), (216, 492), (224, 310)],          # sendero perimetral
        [(224, 310), (248, 333), (272, 358)],                                  # diagonal noroeste
        [(313, 311), (300, 336), (283, 352), (272, 358)],                      # bajada desde Bolívar
        [(272, 358), (266, 375), (264, 393), (268, 412), (278, 430)],          # lado oeste del rombo (curvo)
        [(265, 398), (285, 392), (305, 387), (325, 384), (348, 389), (366, 397), (383, 402)],  # arco del centro
        [(366, 316), (378, 340), (383, 362), (384, 385), (383, 402), (381, 425), (378, 445), (375, 460)],  # lado este
        [(434, 316), (415, 335), (401, 356), (384, 383)],                      # diagonal noreste
        [(383, 402), (434, 404)],                                              # salida a Salta
        [(375, 460), (402, 480), (430, 500)],                                  # diagonal sudeste
        [(375, 460), (364, 480), (355, 498)],                                  # bajada a Belgrano (este)
        [(278, 430), (255, 458), (218, 490)],                                  # diagonal sudoeste
        [(278, 430), (292, 455), (305, 480), (312, 496)],                      # bajada a Belgrano (oeste)
        [(278, 430), (298, 416), (326, 410)],                                  # entrada al claro
    ]:
        add_path(Pz(pl))
    print("Plaza de la Cruz: árboles", add_trees(REFT["img37"]["plaza"], PZ))

    # Manzana norte (San Martín / Bolívar): Escuela N° 3 del Centenario y Colegio Pte. Hipólito Yrigoyen.
    # En OSM el edificio está como un rectángulo lleno (way 1371164060): se rehace con sus dos patios.
    blkS = Sb([(219, 57), (462, 68), (452, 288), (209, 277)])
    lot(blkS, DIRT)
    drop_osm.add(1371164060)
    sc = osm_way_pts(1371164060)
    if sc:
        ll = lambda la, lo: proj(la, lo)
        SF = bilin([ll(-27.46961, -58.84047), ll(-27.46969, -58.83951), ll(-27.47019, -58.84054), ll(-27.47027, -58.83956)])
        fill(RQ(SF, 0, 0, 1, 1), PEATONAL, GROUND)   # los patios: piso de baldosa
        ESC = "Escuela N° 3 del Centenario"
        for u0, v0, u1, v1, nm, fl in [(0, 0, 1, 0.17, ESC, 2), (0, 0.86, 1, 1, ESC, 2), (0, 0.17, 0.13, 0.86, ESC, 2),
                                       (0.92, 0.17, 1, 0.86, ESC, 2), (0.31, 0.70, 0.64, 0.86, ESC, 2),
                                       (0.31, 0.17, 0.64, 0.57, ESC + " (centro)", 2)]:
            building(RQ(SF, u0, v0, u1, v1), nm, fl, style=1)
    print("escuela de la Plaza de la Cruz: árboles", add_trees(REFT["img37"]["escuela"], SB))

    # Manzana sur (Belgrano / Moreno): la iglesia (forma de OSM) con su atrio arbolado, el pasto del costado
    lot(Cb([(262, 522), (338, 526), (337, 601), (263, 598)]), PEATONAL, [YARD, BLOCK, GRASS, FOOTPATH, DIRT, PARKING])  # atrio
    lot(Cb([(316, 600), (338, 601), (336, 690), (316, 688)]), PEATONAL, [YARD, BLOCK, GRASS, FOOTPATH, DIRT, PARKING])  # galería este
    lot(Cb([(338, 526), (437, 530), (431, 772), (334, 768)]), FOOTPATH)   # el terreno de pasto
    lot(Cb([(178, 520), (262, 522), (262, 648), (174, 645)]), FOOTPATH)   # jardín del oeste
    print("iglesia de la Cruz: árboles", add_trees(REFT["img37"]["iglesia"], CB))
    poi["cruz_de_los_milagros"] = near_tile(*CB(300, 521))
    poi["plaza_de_la_cruz"] = near_tile(*PZ(330, 300))

    # Club San Martín (vereda de enfrente, sobre Salta): el techo grande del gimnasio, la pileta cubierta y el polvo de ladrillo
    building(Cb([(500, 621), (597, 627), (594, 730), (497, 724)]), "Club San Martín", 3, style=3, pal=1)
    building(Cb([(459, 617), (500, 621), (499, 671), (458, 668)]), "Club San Martín (natatorio)", 2, style=3, pal=1,
             over=[YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, PARKING, WATER])  # la pileta está techada
    lot(Cb([(518, 733), (588, 737), (586, 789), (516, 785)]), DIRT)
    print("Plaza de la Cruz y alrededores: listos")
else:
    print("no encontré las esquinas de la Plaza de la Cruz")

# ---- Parque Mitre: captura img36 (Caa Guazú, Regatas, puerto deportivo, faro, juegos, Higuera de la India) ---------
_hk = [nodes[n] for n in ways[922911041]["nodes"][:-1]] if 922911041 in ways else None   # cancha de hockey (Panorámica)
if _hk:
    PM = affine_lsq([((240, 30), proj(-27.4587776, -58.8309607)),      # Faro del Parque Mitre (OSM 8567400947)
                     ((145, 385), proj(-27.4595988, -58.8312089)),      # Ancla (OSM 10883771929)
                     ((385, 400), proj(sum(a for a, _ in _hk) / 4, sum(b for _, b in _hk) / 4))])
    Pm = lambda pts: [PM(u, v) for u, v in pts]
    # Gomero / Higuera de la India (OSM 4957365853, natural=tree): copa de ~40 m y ~22 m de alto. Debajo, tierra pisada.
    GX, GY = proj(-27.4599374, -58.829865)
    GR = 20.0 / TILE_M
    work_props.setdefault("bigtrees", []).append([round(GX, 2), round(GY, 2), 20, 22])
    _gi = Image.new("L", (W, H), 0); ImageDraw.Draw(_gi).ellipse([GX - GR - 1, GY - GR - 1, GX + GR + 1, GY + GR + 1], fill=1)
    _gm = (np.array(_gi) > 0) & np.isin(grid, [GRASS, FOOTPATH, YARD])
    grid[_gm] = DIRT
    excl_polys.append(_PtE(GX, GY).buffer(GR + 1)); excl_osm.append(_PtE(GX, GY).buffer(GR + 1))
    poi["higuera"] = near_tile(GX, GY + GR * 0.55, (DIRT,))
    # el resto del parque que se ve en la captura: pasto con la arboleda medida (sin árboles al azar)
    foot = _P(Pm([(0, 0), (1143, 0), (1143, 796), (0, 796)]))
    _fi = Image.new("L", (W, H), 0); ImageDraw.Draw(_fi).polygon(list(foot.exterior.coords), fill=1)
    grid[(np.array(_fi) > 0) & (grid == GRASS)] = FOOTPATH
    far = lambda x, y: math.hypot(x - GX, y - GY) < GR + 2.5
    print("Parque Mitre: árboles", add_trees(REFT["img36"], PM, skip=far))
    # patio de juegos: arenero redondo con juegos (los dibuja el render 3D)
    for u, v, rm in [(770, 678, 11)]:
        x, y = PM(u, v)
        rr = rm / TILE_M
        _pi = Image.new("L", (W, H), 0); ImageDraw.Draw(_pi).ellipse([x - rr, y - rr, x + rr, y + rr], fill=1)
        grid[(np.array(_pi) > 0) & np.isin(grid, [GRASS, FOOTPATH, YARD])] = SAND
        work_props.setdefault("playgrounds", []).append([round(x, 2), round(y, 2), rm])
        excl_polys.append(_PtE(x, y).buffer(rr)); excl_osm.append(_PtE(x, y).buffer(rr))   # el techito de OSM: lo dibuja el 3D
    # puerto deportivo: muelles de madera y lanchas amarradas
    for pl in [[(110, 465), (350, 700)], [(130, 660), (240, 740), (350, 700)]]:
        pts = Pm(pl)
        _di = Image.new("L", (W, H), 0); ImageDraw.Draw(_di).line(pts, fill=1, width=2)
        grid[(np.array(_di) > 0) & np.isin(grid, [WATER, GRASS, FOOTPATH, YARD, SAND])] = PEATONAL
        work_props.setdefault("docks", []).append([round(c, 2) for xy in pts for c in xy])
    ang = math.atan2(*(lambda a, b: (b[1] - a[1], b[0] - a[0]))(PM(0, 0), PM(110, -25)))
    for u, v, lm in [(140, 505, 7), (157, 522, 7), (172, 542, 6), (187, 566, 6), (205, 590, 6), (217, 610, 6), (245, 625, 6),
                     (265, 638, 5), (192, 676, 6), (210, 692, 6), (228, 708, 6), (250, 720, 5)]:
        x, y = PM(u, v)
        if 0 <= x < W and 0 <= y < H and grid[int(y), int(x)] == WATER:
            work_props.setdefault("boats", []).append([round(x, 2), round(y, 2), round(ang, 3), lm])
    # Faro del Parque Mitre (1887): torrecita blanca con remate rojo
    fx, fy = proj(-27.4587776, -58.8309607); fr = 2.2 / TILE_M
    building([(fx - fr, fy - fr), (fx + fr, fy - fr), (fx + fr, fy + fr), (fx - fr, fy + fr)], "Faro del Parque Mitre", 4,
             over=[YARD, BLOCK, OSMB, GRASS, FOOTPATH, DIRT, SAND])
    # Biblioteca El Palomar
    bx, by = PM(1047, 436)
    building([PM(1033, 422), PM(1061, 422), PM(1061, 452), PM(1033, 452)], "Biblioteca El Palomar", 1)
    print("Parque Mitre: listo (higuera en %.1f, %.1f)" % (GX, GY))

# ---- Altarcito del Gauchito Gil: Av. Maipú y Necochea ------------------------------------------------------------
_gg = node_of("Avenida Maipú", "Necochea")
if _gg:
    best = None
    for sx, sy in [(1, 1), (-1, 1), (1, -1), (-1, -1)]:   # la esquina con más lugar libre (vereda ancha o baldío)
        x, y = _gg[0] + sx * 7.5, _gg[1] + sy * 7.5
        if 0 <= x < W and 0 <= y < H and grid[int(y), int(x)] in (YARD, GRASS, SIDEWALK, DIRT):
            best = (x, y, sx, sy); break
    if best:
        x, y, sx, sy = best; a, b = 1.3 / TILE_M, 1.0 / TILE_M
        building([(x - a, y - b), (x + a, y - b), (x + a, y + b), (x - a, y + b)], "Altar del Gauchito Gil", 1,
                 over=[YARD, GRASS, SIDEWALK, DIRT])
        for k, (ox, oy) in enumerate([(-2.2, -1.6), (2.2, -1.6), (-2.6, 1.4), (2.6, 1.4), (0, -2.4)]):
            work_props.setdefault("flags", []).append([round(x + ox / TILE_M * 1.0, 2), round(y + oy / TILE_M, 2), 4.5 if k < 4 else 6, "#d8201c"])
        poi["gauchito_gil"] = near_tile(x - sx * 2.5, y - sy * 2.5)
        print("Gauchito Gil: listo en", round(x, 1), round(y, 1))

# ---- Cerveza Patagonia: jardín cervecero en la Costanera y Thomas Edison (lado del río) ----------------------------
px_, py_ = proj(-27.46934, -58.85410)
if grid[int(py_), int(px_)] not in (ROAD, WATER):
    # el galpón de la cervecería (eje paralelo a la Costanera) y la terraza/jardín hacia el río
    _cn = [proj(*nodes[n]) for w in ways.values() if w.get("tags", {}).get("name") == "Avenida Costanera General San Martín"
           for n in w["nodes"] if n in nodes and math.hypot(proj(*nodes[n])[0] - px_, proj(*nodes[n])[1] - py_) < 40]
    ux, uy = 0.6, -0.8
    if len(_cn) >= 2:
        _cn.sort(key=lambda p: p[1]); dx, dy = _cn[-1][0] - _cn[0][0], _cn[-1][1] - _cn[0][1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L
    vx, vy = -uy, ux   # perpendicular
    if (vx * -1 + vy * 0) < 0:
        vx, vy = -vx, -vy   # que apunte hacia el río (oeste)
    T_ = lambda a, b: (px_ + ux * a / TILE_M + vx * b / TILE_M, py_ + uy * a / TILE_M + vy * b / TILE_M)
    garden = [T_(-22, 4), T_(22, 4), T_(22, 34), T_(-22, 34)]
    lot(garden, PEATONAL, [YARD, GRASS, FOOTPATH, DIRT, BLOCK, OSMB, SAND])
    building([T_(-14, 18), T_(14, 18), T_(14, 30), T_(-14, 30)], "Cerveza Patagonia", 1, over=[PEATONAL, YARD, GRASS, FOOTPATH, DIRT])
    for a in (-16, -8, 0, 8, 16):
        x, y = T_(a, 10); work_props["trees"].append([round(x, 2), round(y, 2), 3, 0])
    for a in (-18, -12, -6, 0, 6, 12, 18):
        x, y = T_(a, 13); work_props.setdefault("parasols", []).append([round(x, 2), round(y, 2), 1.6])
    poi["patagonia"] = near_tile(*T_(0, 2), (SIDEWALK, PEATONAL))
    print("Cerveza Patagonia: lista")

# ---- Puntos de misión (tile caminable de vereda frente a la puerta) ------------------------------------------------
def facade_poi(pts, toward=None):
    """Vereda frente a la fachada: el extremo del eje largo que da a la calle (como las torres del render 3D),
    o el lado que mira hacia `toward` (x, y)."""
    g = _P(pts).buffer(0); c = g.centroid
    mr = g.minimum_rotated_rectangle; q = list(mr.exterior.coords)[:4]
    e1 = (q[1][0] - q[0][0], q[1][1] - q[0][1]); e2 = (q[2][0] - q[1][0], q[2][1] - q[1][1])
    ax_ = e1 if math.hypot(*e1) >= math.hypot(*e2) else e2; la = math.hypot(*ax_) / 2; ax_ = (ax_[0] / la / 2, ax_[1] / la / 2)
    cands = []
    for s in (1, -1):
        x, y = c.x + ax_[0] * s * (la + 3), c.y + ax_[1] * s * (la + 3)
        t = near_tile(x, y)
        if t:
            cands.append((math.hypot(t[0] - x, t[1] - y) if toward is None else math.hypot(x - toward[0], y - toward[1]), t))
    if toward is not None:
        x, y = c.x, c.y; dx, dy = toward[0] - x, toward[1] - y; L = math.hypot(dx, dy) or 1
        for k in range(200):
            x += dx / L * 0.5; y += dy / L * 0.5
            if not g.buffer(0.5).contains(_PtE(x, y)):
                t = near_tile(x, y)
                if t: return t
    return min(cands)[1] if cands else None


def osm_named(name):
    return next((pp for pp, nm in zip(osm_polys, osm_names) if nm == name), None)


_p25 = next((way_pts(w) for w in ways.values() if w.get("tags", {}).get("name") == "Plaza 25 de Mayo" and is_closed(w)), None)
_c25 = (sum(p[0] for p in _p25) / len(_p25), sum(p[1] for p in _p25) / len(_p25)) if _p25 else None
for key, name, toward in [("casa_gobierno", "Casa de Gobierno de la Provincia de Corrientes", _c25),
                          ("la_merced", "Iglesia Nuestra Señora de la Merced", None),
                          ("catedral", "Catedral Ntra. Sra. del Rosario", None),
                          ("san_francisco", "Iglesia San Francisco Solano", None),
                          ("dpec", "Dirección Provincial de Energía (DPEC)", "sur")]:
    pp = osm_named(name)
    if pp and toward == "sur":   # la puerta da a San Martín, al sur del edificio
        toward = (sum(p[0] for p in pp) / len(pp), sum(p[1] for p in pp) / len(pp) + 30)
    if pp:
        poi[key] = facade_poi(pp, toward)
if HUR_CLUB:   # Huracán: la entrada de la tribuna oeste, sobre la calle
    poi["huracan"] = near_tile(*hm(0, -HLB - 26))
if all(CORN.values()):   # el trabajo: la puerta del edificio de losa sobre Bolívar
    poi["trabajo"] = near_tile(*bl(0.53, 0.02))
poi = {k: v for k, v in poi.items() if v}
print("POI:", poi)

clipped = 0
_xt, _xo = STRtree(excl_polys), STRtree(excl_osm)
bcount, bnames = 0, []
from shapely.geometry import Point as _Pt2
for kind, polys in ((0, ms_polys), (1, osm_polys), (2, [b[2] for b in work_buildings])):
  for oi, orig in enumerate(polys):
    if kind == 1 and osm_ids[oi] in drop_osm:
        continue  # edificio de OSM rehecho a mano (p. ej. la escuela de la Plaza de la Cruz)
    if (kind == 0 and excl_polys) or (kind == 1 and not osm_names[oi] and excl_osm):
        cxp = sum(p[0] for p in orig) / len(orig); cyp = sum(p[1] for p in orig) / len(orig)
        if len((_xt if kind == 0 else _xo).query(_Pt2(cxp, cyp), predicate="within")):
            continue  # en la manzana especial mandan los edificios dibujados a mano
    parts = clip_building(orig)
    kcode = kind if kind < 2 else work_buildings[oi][0]
    clipped += len(parts) != 1
    floors = None
    for pts in parts:
        if pts[0] == pts[-1]:
            pts = pts[:-1]
        q = [(round((x + 0.5) * TS_PX), round((y + 0.5) * TS_PX)) for x, y in pts]
        dedup = [q[0]] + [b for a, b in zip(q, q[1:]) if a != b]
        if len(dedup) < 3:
            continue
        xs = [p[0] for p in dedup]; ys = [p[1] for p in dedup]
        if max(xs) < 0 or max(ys) < 0 or min(xs) > W * TS_PX or min(ys) > H * TS_PX:
            continue
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(dedup, dedup[1:] + dedup[:1]))) / 2 * (TILE_M / TS_PX) ** 2
        centro = max(0.0, 1 - math.hypot(sum(xs) / len(xs) / TS_PX - sx0, sum(ys) / len(ys) / TS_PX - sy0) * TILE_M / 1600)
        if floors is None:
            if kind == 2:
                floors = work_buildings[oi][1]
            elif kind == 1 and osm_levels[oi]:
                floors = osm_levels[oi]
            else:
                floors = real_floors(pts)
            if floors is None:
                h = rnd.random()
                floors = 1 + int(h * 2) if area < 250 else 2 + int(h * (3 + 10 * centro * centro))
            floors = min(floors, 34)
        nm = osm_names[oi] if kind == 1 else (work_buildings[oi][3] if kind == 2 and len(work_buildings[oi]) > 3 else "")
        if nm:
            if nm not in name_idx:
                name_idx[nm] = len(names); names.append(nm)
            bnames += [bcount, name_idx[nm]]
        bcount += 1
        bflat += [kcode, floors, len(dedup), dedup[0][0], dedup[0][1]]
        for a, b in zip(dedup, dedup[1:]):
            bflat += [b[0] - a[0], b[1] - a[1]]

# Semáforos y direcciones (para los carteles con numeración)
signals, addresses = [], []
if EXTRA.exists():
    ex = json.loads(EXTRA.read_text(encoding="utf8"))
    for lat, lon in ex["signals"]:
        x, y = proj(lat, lon)
        if 0 <= x < W and 0 <= y < H:
            signals += [round(x, 2), round(y, 2)]
    for lat, lon, street, num in ex["addresses"]:
        x, y = proj(lat, lon)
        if not (0 <= x < W and 0 <= y < H):
            continue
        if street not in name_idx:
            name_idx[street] = len(names); names.append(street)
        addresses += [round(x, 1), round(y, 1), name_idx[street], num]

# Recorridos de colectivos (data/colectivos.txt) convertidos a caminos sobre la red de calles
sys.path.insert(0, str(ROOT / "tools"))
import routes as _routes
bus_routes = []
_bt = ROOT / "data" / "colectivos.txt"
if _bt.exists():
    for r in _routes.build(_routes.parse(_bt.read_text(encoding="utf8")), node_xy, edges, names):
        if len(r["edges"]) >= 6:
            bus_routes.append({"line": r["line"], "ramal": r["ramal"], "dir": r["dir"], "edges": r["edges"]})
    print("recorridos de colectivos:", len(bus_routes), [f'{r["line"]}{r["ramal"]}-{r["dir"][0]}' for r in bus_routes])

# Parada de colectivos para las misiones: el tramo del centro por donde pasan más líneas (a menos de ~800 m de la
# Plaza 25 de Mayo), sobre la vereda de la derecha según el sentido de la calle.
_cnt = defaultdict(set)
for r in bus_routes:
    for e in r["edges"]:
        _cnt[e].add(r["line"] + r["ramal"])
_best = None
for e, ls in _cnt.items():
    a, b = edges[e][0], edges[e][1]
    mx_, my_ = (node_xy[a][0] + node_xy[b][0]) / 2, (node_xy[a][1] + node_xy[b][1]) / 2
    if math.hypot(mx_ - spawn[0], my_ - spawn[1]) < 350 and (_best is None or len(ls) > _best[0]):
        _best = (len(ls), a, b, mx_, my_, sorted(ls))
if _best:
    _, a, b, mx_, my_, ls = _best
    dx, dy = node_xy[b][0] - node_xy[a][0], node_xy[b][1] - node_xy[a][1]; L = math.hypot(dx, dy) or 1
    poi["parada_colectivo"] = near_tile(OX + 1441, OY + 711, (SIDEWALK,))   # fija: las misiones se midieron con esta
    print("parada de colectivos:", poi["parada_colectivo"], names[edges[0][3]] if False else "", "líneas", ls)

# ---- Lugares de la zona nueva que usan otros módulos -------------------------------------------------------------
def tl(lat, lon):
    return proj(lat, lon)


def lugar(nombre, lat, lon):
    x, y = tl(lat, lon); places.append((nombre, round(x), round(y)))


lugar("Aeropuerto Piragine Niveyro", -27.4486, -58.7590); lugar("Corsódromo Nolo Alías", -27.4466, -58.7518)
lugar("Cementerio San Juan Bautista", -27.4872, -58.8535); lugar("Shopping Centenario", -27.4715, -58.8072)
lugar("Barrio Santa Catalina", -27.5260, -58.8110); lugar("Rotonda de Resistencia", -27.4150, -58.9687); lugar("Puerto Antequera", -27.4395, -58.8560)
lugar("Santa Ana de los Guácaras", -27.4555, -58.6549); lugar("Laguna Brava", -27.4860, -58.7010); lugar("Laguna Soto", -27.4610, -58.7320)
_w = (SIDEWALK, PEATONAL)
_cem = next(pts for nm, pts in cemeteries if "San Juan" in nm); _cc = _P(_cem).centroid
poi["cementerio"] = facade_poi(_cem, tl(-27.4872, -58.8500))                       # la entrada, del lado de la ciudad
poi["centenario"] = near_tile(*tl(-27.47005, -58.80835), (PARKING, SIDEWALK, PEATONAL))  # el playón del Chango Más
poi["shopping"] = near_tile(*tl(-27.4715, -58.8083), (PARKING, SIDEWALK, PEATONAL))
poi["aeropuerto"] = near_tile(*tl(-27.44914, -58.75858))
poi["corsodromo"] = near_tile(*tl(-27.4466, -58.7518), (SIDEWALK, PEATONAL, YARD, FOOTPATH, GRASS))
poi["resistencia"] = [int(v) for v in tl(-27.41497, -58.96874)]   # el medio de la rotonda (Avellaneda y Sabín)
poi["santa_ana"] = near_tile(*tl(-27.4555, -58.6549))
print("POI zona nueva:", {k: poi[k] for k in ("cementerio", "centenario", "shopping", "aeropuerto", "corsodromo", "santa_ana")})
# aeropuerto: eje de la pista, calles de rodaje y plataforma
aero = {"pista": [], "rodajes": [], "plataforma": [], "predio": [round(c, 1) for xy in airport for c in xy] if airport else []}
for l_ in ov["lines"]:
    pts = [round(c, 2) for q in l_["p"] for c in proj(q[1], q[0])]
    if l_["c"] == "runway" and l_["p"][0][1] > -27.47: aero["pista"] = pts
    elif l_["c"] == "taxiway": aero["rodajes"].append(pts)
for a_ in ov["areas"]:
    if a_["c"] == "apron": aero["plataforma"].append([round(c, 2) for q in a_["p"][0][0] for c in proj(q[1], q[0])])
_px = aero["pista"][0::2]; _py = aero["pista"][1::2]
notrees = [[round(min(_px) - 45), round(min(_py) - 60), round(max(_px) + 45), round(max(_py) + 60)]]
_ax = [v for a_ in aero["plataforma"] for v in a_[0::2]]; _ay = [v for a_ in aero["plataforma"] for v in a_[1::2]]
notrees.append([round(min(_px)), round(min(_ay) - 40), round(max(_ax) + 10), round(max(_ay) + 40)])
# corsódromo: el eje de la pista, del portón a la avenida, y los galpones de las comparsas del lado oeste
corso = {"eje": [round(v, 2) for q in ((-27.4429878, -58.7511824), (-27.4486807, -58.7523097)) for v in proj(*q)],
         "galpones": [[n_, *(round(v, 2) for v in proj(la_, lo_))] for n_, la_, lo_ in (
             ("Arandú Beleza", -27.4429, -58.7519), ("Sapucay", -27.4433, -58.7520), ("Ará Berá", -27.4436, -58.7520),
             ("Agrupaciones Musicales", -27.4442, -58.7521), ("Copacabana", -27.4447, -58.7523))]}
for i in range(12):
    t0, t1 = (corso["eje"][k] + (corso["eje"][k + 2] - corso["eje"][k]) * i / 12 for k in (0, 1))
    t2, t3 = (corso["eje"][k] + (corso["eje"][k + 2] - corso["eje"][k]) * (i + 1) / 12 for k in (0, 1))
    notrees.append([round(min(t0, t2) - 16), round(t1), round(max(t0, t2) + 16), round(t3)])
# medias sombras: autos en batería debajo y parantes en las esquinas
playones, _shade_quads, _r = [], [], random.Random(11)
for q in shades:
    a_, b_ = math.dist(q[0], q[1]), math.dist(q[1], q[2])
    if a_ < b_:
        q = q[1:] + q[:1]; a_, b_ = b_, a_
    ux, uy = (q[1][0] - q[0][0]) / a_, (q[1][1] - q[0][1]) / a_; vx, vy = (q[2][0] - q[1][0]) / b_, (q[2][1] - q[1][1]) / b_
    if not all(0 <= x < W and 0 <= y < H for x, y in q):
        continue
    _shade_quads.append([round(c, 2) for p_ in q for c in p_])
    rows = [0.5] if b_ * TILE_M < 7.5 else [0.27, 0.73]
    n = int(a_ * TILE_M / 2.9)
    for i in range(n):
        for v in rows:
            if _r.random() < 0.62:
                s_ = (i + 0.5) / n * a_
                playones.append([round(q[0][0] + ux * s_ + vx * b_ * v, 2), round(q[0][1] + uy * s_ + vy * b_ * v, 2), round(math.atan2(vy, vx) + (math.pi if v > 0.5 else 0), 3)])
work_props["shades"] = _shade_quads
print("medias sombras:", len(_shade_quads), "autos abajo:", len(playones))

# Pisos: cada fila se guarda como diferencia con la de arriba. Un byte por tramo: tipo (15 = igual que arriba) y largo; si el
# largo no entra en 4 bits, sigue en varint. Lo lee game.js.
def pack_tiles(g):
    o = bytearray(); prev = np.zeros(W, np.uint8)
    for row in g:
        same = row == prev
        # los tramos iguales a la fila de arriba de menos de 3 tiles no convienen: van como tipo
        code = np.where(same, 15, row).astype(np.uint8)
        ch = np.flatnonzero(np.diff(code)) + 1; st = np.concatenate(([0], ch)); en_ = np.concatenate((ch, [W]))
        for a_, b_ in zip(st[(en_ - st < 3)], en_[(en_ - st < 3)]):
            if code[a_] == 15: code[a_:b_] = row[a_:b_]
        ch = np.flatnonzero(np.diff(code)) + 1; st = np.concatenate(([0], ch)); en_ = np.concatenate((ch, [W]))
        for a_, n_ in zip(st.tolist(), (en_ - st).tolist()):
            v = int(code[a_])
            if n_ < 16: o.append(v << 4 | n_); continue
            o.append(v << 4); n_ -= 16
            while n_ > 127: o.append(n_ & 127 | 128); n_ >>= 7
            o.append(n_)
        prev = row
    return o


rle = pack_tiles(grid)


def varint(vals):
    """Enteros con signo -> zigzag + varint, en base64 (los edificios son la mitad del archivo)."""
    b = bytearray()
    for v in vals:
        v = int(v); v = v * 2 if v >= 0 else -v * 2 - 1
        while v > 127:
            b.append(v & 127 | 128); v >>= 7
        b.append(v)
    return base64.b64encode(bytes(b)).decode()


def compact(bf):  # x0, y0 de cada edificio relativos al anterior
    o, i, px_, py_ = [], 0, 0, 0
    while i < len(bf):
        n = bf[i + 2]; o += [bf[i], bf[i + 1], n, bf[i + 3] - px_, bf[i + 4] - py_]; px_, py_ = bf[i + 3], bf[i + 4]
        o += bf[i + 5:i + 5 + 2 * (n - 1)]; i += 5 + 2 * (n - 1)
    return varint(o)


DECODE = """(function(){var M=window.MAPDATA,s=atob(M.buildings),a=[],v=0,k=0,i,n,x=0,y=0,p=0;
for(i=0;i<s.length;i++){n=s.charCodeAt(i);v+=(n&127)*Math.pow(2,k);if(n>127)k+=7;else{a.push(v%2?-(v+1)/2:v/2);v=0;k=0}}
while(p<a.length){x=a[p+3]+=x;y=a[p+4]+=y;p+=5+2*(a[p+2]-1)}M.buildings=a})();
"""
OUT.parent.mkdir(exist_ok=True)
data = {
    "w": W, "h": H, "tileMeters": TILE_M, "bbox": BBOX, "lat0": LAT0, "despl": DESPL, "centro": [DESPL[0], DESPL[1], W0, H0],
    "tiles": base64.b64encode(bytes(rle)).decode(),
    "nodes": [c for xy in node_xy for c in xy],
    "edges": [v for e in edges for v in e],
    "names": names, "spawn": [round(spawn[0], 1), round(spawn[1], 1)], "places": places, "paths": paths, "buildings": compact(bflat), "bnames": bnames, "bridges": bridges, "routes": bus_routes,
    "obra12": {"eje": [round(c, 2) for q in OBRA for c in q], "w": OBRA_W}, "signals": signals, "addresses": addresses, "props": work_props, "poi": poi, "ave": ave, "canteros": [[round(c, 2) for xy in g.exterior.coords[:-1] for c in xy] for g in canteros], "notrees": notrees, "playones": playones, "aeropuerto": aero, "corsodromo": corso, "mlamps": mlamps, "mpalms": mpalms,
    "attribution": "Mapa © OpenStreetMap contributors (ODbL)",
}
OUT.write_text("// Generado por tools/build_map.py — Datos © OpenStreetMap contributors (ODbL)\n"
               "window.MAPDATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n" + DECODE,
               encoding="utf8")

PAL = np.array([[70, 60, 75], [60, 60, 68], [150, 150, 150], [70, 140, 60], [40, 90, 170], [220, 200, 140],
                [170, 100, 80], [110, 100, 90], [180, 90, 70], [90, 90, 100], [190, 170, 120], [86, 112, 72], [40, 90, 170], [70, 150, 70], [140, 116, 84]], dtype=np.uint8)
Image.fromarray(PAL[grid[::4, ::4]]).save(PREVIEW)   # uno de cada cuatro tiles
print(f"mapa {W}x{H} tiles ({W*TILE_M/1000:.1f} x {H*TILE_M/1000:.1f} km), rle {len(rle)} bytes, "
      f"nodos {len(node_xy)}, aristas {len(edges)}, spawn {spawn}, lugares {len(places)}")
print("edificios:", len(osm_polys), "OSM +", len(ms_polys), "satélite; recortados por calles:", clipped)
print("map.js:", OUT.stat().st_size, "bytes")
