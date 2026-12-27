"""Junta todas las canchas de la zona y escribe game/canchas_data.js (lat/lon, así no importa si el mapa se corre).

Contornos: data/overture.json.gz. Deporte y piso, cuando están cargados: data/osm_raw.json. Si nadie cargó el deporte, se deduce por
las medidas. Volver a correrlo si se baja de nuevo overture.json.gz:  python tools/make_canchas.py   (necesita shapely)
"""
import gzip, json, math, os
from shapely.geometry import Polygon
from shapely.strtree import STRtree
import zona

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
osm = json.load(open(os.path.join(RAIZ, 'data/osm_raw.json'), encoding='utf8'))['elements']
nodos = {e['id']: (e['lon'], e['lat']) for e in osm if e['type'] == 'node'}
M = zona.TILE_M


def metros(p):
    return tuple(v * M for v in zona.proj(p[1], p[0]))


def latlon(x, y):
    return zona.BBOX[2] - y / zona.MY, zona.BBOX[1] + x / zona.MX


cargadas = [(Polygon([metros(nodos[n]) for n in e['nodes']]).centroid, e['tags']) for e in osm
            if e['type'] == 'way' and e.get('tags', {}).get('leisure') == 'pitch' and len(e['nodes']) > 3]
DEPORTE = [('padel', 'padel'), ('tennis', 'tenis'), ('basketball', 'basquet'), ('multi', 'basquet'), ('soccer', 'futbol'), ('hockey', 'futbol')]


def deporte(tags, l, a):
    s = (tags or {}).get('sport', '')
    if 'skate' in s:
        return None
    for k, v in DEPORTE:
        if k in s:
            return v
    if l <= 21.5 and 8.5 <= a <= 11:
        return 'padel'
    if 33 <= l <= 40 and 14.5 <= a <= 18.7:
        return 'tenis'
    if 22 <= l <= 31.5 and 11.5 <= a <= 16.6:
        return 'basquet'
    return 'futbol' if l >= 15 else None


datos = json.loads(gzip.decompress(open(os.path.join(RAIZ, 'data/overture.json.gz'), 'rb').read()))
salen, centros = [], []
casas = [Polygon([metros(p) for p in b[4]]).buffer(0) for b in datos['buildings'] if len(b[4]) > 3]
arbol = STRtree(casas)
for a in sorted(datos['areas'], key=lambda a: a['c'] != 'pitch'):
    if a['c'] not in ('pitch', 'stadium'):
        continue
    q = Polygon([metros(p) for p in a['p'][0][0]])
    r = list(q.minimum_rotated_rectangle.exterior.coords)
    e1, e2 = math.dist(r[0], r[1]), math.dist(r[1], r[2])
    i = 0 if e1 >= e2 else 1
    l, an, c = max(e1, e2), min(e1, e2), q.centroid
    if any(math.dist((c.x, c.y), o) < 5 for o in centros):
        continue
    tags = next((t for k, t in cargadas if k.distance(c) < 6), None)
    d = deporte(tags, l, an)
    if not d:
        continue
    # si hay edificios encima: una cancha chica tapada del todo es techada; las demás ya no existen
    tapa = sum(q.buffer(0).intersection(casas[k]).area for k in arbol.query(q)) / q.area
    if tapa > 0.06 and not (tapa > 0.6 and l < 45):
        continue
    centros.append((c.x, c.y))
    ang = math.atan2(r[i + 1][1] - r[i][1], r[i + 1][0] - r[i][0]) % math.pi
    lat, lon = latlon(c.x, c.y)
    piso = {'bricks': 'polvo', 'artificial_turf': 'sintetico', 'ground': 'tierra', 'unpaved': 'tierra', 'dirt': 'tierra'}.get((tags or {}).get('surface', ''), '')
    if tapa > 0.6:
        piso = 'techada'
    salen.append([d, a['n'] or '', round(lat, 6), round(lon, 6), round(ang, 3), round(l, 1), round(an, 1), piso])
salen.sort(key=lambda c: (c[3], c[2]))
with open(os.path.join(RAIZ, 'game/canchas_data.js'), 'w', encoding='utf8') as f:
    f.write('// Generado por tools/make_canchas.py. [deporte, nombre, lat, lon, ángulo, largo m, ancho m, piso]\n// Mapa © OpenStreetMap contributors (ODbL), vía Overture Maps.\nwindow.CANCHAS_DATA = [\n')
    f.writelines(json.dumps(c, ensure_ascii=False, separators=(',', ':')) + ',\n' for c in salen)
    f.write('];\n')
print(len(salen), sum(c[7] == 'techada' for c in salen), 'techadas', {d: sum(c[0] == d for c in salen) for d in ('futbol', 'basquet', 'tenis', 'padel')})
