"""Baja de Overture Maps (S3 público) todo lo que hace falta para la zona ampliada del mapa: calles, edificios,
parques, agua, lagunas, aeropuerto y puntos con nombre, desde el centro de Corrientes hasta Santa Ana de los Guácaras.

Overture junta OpenStreetMap (ODbL), Microsoft ML Buildings (ODbL) y Google Open Buildings (CC BY 4.0): esas dos últimas
son casas detectadas sobre imágenes satelitales. Solo se bajan los pedazos de los archivos que tocan el área.
https://docs.overturemaps.org/

Salida: data/overture.json.gz   Requiere: pip install pyarrow shapely
"""
import concurrent.futures as cf, gzip, io, json, pathlib, re, sys, time, urllib.request
import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq
from shapely import wkb
from shapely.ops import substring

ROOT = pathlib.Path(__file__).resolve().parent.parent
BBOX = (-27.5650, -59.0100, -27.4130, -58.6370)  # sur, oeste, norte, este (un poco más que build_map.py)
HOST = "https://overturemaps-us-west-2.s3.amazonaws.com"
RELEASE = sys.argv[1] if len(sys.argv) > 1 else "2026-12-16.0"


def get(url, headers=None):
    for k in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers or {}), timeout=120) as r:
                return r.read()
        except OSError as e:
            err = e; time.sleep(1 + k)
    raise err


class Remote(io.RawIOBase):
    """Archivo remoto de solo lectura: baja por HTTP solo los rangos que pide pyarrow."""
    def __init__(self, url, size):
        self.url, self.size, self.pos = url, size, 0
        self.tail = get(url, {"Range": f"bytes={max(0, size - 1500000)}-{size - 1}"}); self.t0 = size - len(self.tail)

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos

    def seek(self, o, w=0):
        self.pos = o if w == 0 else self.pos + o if w == 1 else self.size + o
        return self.pos

    def read(self, k=-1):
        a, b = self.pos, self.size if k < 0 else min(self.size, self.pos + k); self.pos = b
        if a >= b: return b""
        if a >= self.t0: return self.tail[a - self.t0:b - self.t0]
        return get(self.url, {"Range": f"bytes={a}-{b - 1}"})


def part(a):
    key, size = a
    S, W, N, E = BBOX
    f = pq.ParquetFile(pa.PythonFile(Remote(f"{HOST}/{key}", size), mode="r")); md = f.metadata
    col = {md.schema.column(i).path: i for i in range(md.num_columns)}

    def rng(g, c):
        s = md.row_group(g).column(col[c]).statistics
        return (s.min, s.max) if s and s.has_min_max else (-999, 999)
    out = []
    for g in range(md.num_row_groups):
        if rng(g, "bbox.xmin")[0] > E or rng(g, "bbox.xmax")[1] < W or rng(g, "bbox.ymin")[0] > N or rng(g, "bbox.ymax")[1] < S:
            continue
        t = f.read_row_group(g); b = t["bbox"].combine_chunks()
        m = pc.and_(pc.and_(pc.less_equal(b.field("xmin"), E), pc.greater_equal(b.field("xmax"), W)),
                    pc.and_(pc.less_equal(b.field("ymin"), N), pc.greater_equal(b.field("ymax"), S)))
        out += t.filter(m).to_pylist()
    return out


def fetch(theme, typ):
    x = get(f"{HOST}/?list-type=2&prefix=release/{RELEASE}/theme={theme}/type={typ}/").decode()
    files = list(zip(re.findall(r"<Key>(.*?)</Key>", x), map(int, re.findall(r"<Size>(\d+)", x))))
    assert files, "no existe esa versión: mirar las disponibles en " + HOST + "/?prefix=release/&delimiter=/"
    with cf.ThreadPoolExecutor(12) as ex:
        rows = [r for l in ex.map(part, files) for r in l]
    print(theme, typ, len(rows), flush=True)
    return rows


R = lambda c: [round(c[0], 7), round(c[1], 7)]
name = lambda r: (r.get("names") or {}).get("primary") or ""


def rings(g):  # [[exterior, agujero, ...], ...]
    ps = [g] if g.geom_type == "Polygon" else list(getattr(g, "geoms", []))
    return [[[R(c) for c in p.exterior.coords]] + [[R(c) for c in i.coords] for i in p.interiors] for p in ps if p.geom_type == "Polygon"]


out = {"release": RELEASE, "bbox": BBOX, "segments": [], "areas": [], "lines": [], "points": [], "buildings": []}
for r in sorted(fetch("transportation", "segment"), key=lambda r: r["id"]):
    if r["subtype"] != "road":
        continue
    ow = 0
    for a in r["access_restrictions"] or []:
        w = a["when"] or {}
        if a["access_type"] == "denied" and w.get("heading") and not w.get("mode") and not w.get("vehicle") and not w.get("during"):
            ow = 1 if w["heading"] == "backward" else -1
    flags = {v for f in r["road_flags"] or [] for v in f["values"]}
    if "is_under_construction" in flags and "is_link" not in flags and not name(r):
        continue
    surf = next((s["value"] for s in r["road_surface"] or []), "")
    # el puente puede ser solo una parte del tramo ("between"): se corta ahí
    g = wkb.loads(r["geometry"]); cuts = {0.0, 1.0}; br = []
    for f in r["road_flags"] or []:
        if "is_bridge" in f["values"]:
            br.append(f["between"] or [0.0, 1.0]); cuts.update(br[-1])
    cuts = sorted(cuts)
    for u, v in zip(cuts, cuts[1:]):
        out["segments"].append({"way": (r["sources"][0]["record_id"] or r["id"]).split("@")[0], "c": r["class"], "s": r["subclass"] or "", "n": name(r), "o": ow,
                                "b": int(any(x <= (u + v) / 2 <= y for x, y in br)), "l": int("is_link" in flags), "u": surf,
                                "p": [R(c) for c in (g if len(cuts) == 2 else substring(g, u, v, normalized=True)).coords]})
for typ in ("water", "land", "land_use", "infrastructure"):
    for r in sorted(fetch("base", typ), key=lambda r: r["id"]):
        g = wkb.loads(r["geometry"]); o = {"t": typ, "s": r["subtype"], "c": r["class"] or "", "n": name(r)}
        if typ == "infrastructure" and r["class"] not in ("runway", "taxiway", "apron", "airport", "parking", "traffic_signals", "bus_stop", "pier", "power_tower", "helipad", "terminal"):
            continue
        if g.geom_type == "Point": out["points"].append({**o, "p": R((g.x, g.y))})
        elif "Polygon" in g.geom_type: out["areas"].append({**o, "p": rings(g)})
        elif g.geom_type == "LineString": out["lines"].append({**o, "p": [R(c) for c in g.coords]})
SRC = {"OpenStreetMap": 0, "Microsoft ML Buildings": 1}
for r in sorted(fetch("buildings", "building"), key=lambda r: r["id"]):
    g = wkb.loads(r["geometry"])
    # del Chaco, solo las casas a los costados de la Ruta 16: Resistencia todavía no va (son 140 mil edificios)
    if g.centroid.x < -58.868 and abs(g.centroid.y + 27.4443 + (g.centroid.x + 58.8893) * 0.388) > 0.012:
        continue
    for p in rings(g):  # [fuente (0 OSM, 1 Microsoft, 2 Google), pisos, nombre, clase, anillo exterior]
        out["buildings"].append([SRC.get(r["sources"][0]["dataset"], 2), r["num_floors"] or 0, name(r), r["class"] or "", p[0]])
dst = ROOT / "data" / "overture.json.gz"
with open(dst, "wb") as fh, gzip.GzipFile(fileobj=fh, mode="wb", mtime=0, compresslevel=9, filename="") as gz:
    gz.write(json.dumps(out, ensure_ascii=False, separators=(",", ":")).encode())
print({k: len(v) for k, v in out.items() if isinstance(v, list)}, dst.stat().st_size, "bytes")
