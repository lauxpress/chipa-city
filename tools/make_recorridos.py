"""Escribe game/recorridos.js: los recorridos de data/colectivos.txt sobre la red de calles de game/map.js.

Va aparte del mapa para poder cambiar una línea sin regenerarlo. Cada ramal queda como una vuelta cerrada: la ida termina
donde empieza el regreso y el regreso donde empieza la ida. Hay que correrlo otra vez si se regenera map.js.
"""
import json, multiprocessing, pathlib
import routes as R

ROOT = pathlib.Path(__file__).resolve().parent.parent
txt = (ROOT / "game" / "map.js").read_text(encoding="utf8")
D = json.JSONDecoder().raw_decode(txt[txt.index("{"):])[0]
n, e = D["nodes"], D["edges"]
XY = [(n[i], n[i + 1]) for i in range(0, len(n), 2)]
E = [tuple(e[i:i + 4]) for i in range(0, len(e), 4)]
# puntos fijos, en tiles del mapa: cabeceras, o el borde por donde el recorrido real se va del mapa
PUNTOS = {"Puerto": (1492, 1372), "Cementerio": tuple(D["poi"]["cementerio"]), "Aeropuerto": tuple(D["poi"]["aeropuerto"]),
          "Cremonte": (4424, 2700), "Ruta 12 Sur": (3905, 2940), "Ruta 5": (6290, 2570), "Maipú Sur": (2340, 2930), "Paysandú Sur": (2085, 2938),
          "Quintana": (3350, 2900), "Perichón": (5400, 600), "Molina Punta": (3992, 568)}

for k, (x, y) in PUNTOS.items():   # medidos con despl = [0, 909]
    if k not in ("Cementerio", "Aeropuerto"):
        PUNTOS[k] = (x + D["despl"][0], y + D["despl"][1] - 909)

net = R.Net(XY, E, D["names"], xmin=D["despl"][0], xmax=D["despl"][0] + 6600)   # ni el Chaco ni Santa Ana


def traza(streets):
    return net.trace(streets, PUNTOS)


def main():
    rs = R.parse((ROOT / "data" / "colectivos.txt").read_text(encoding="utf8"))
    with multiprocessing.Pool() as pool:
        trazas = pool.map(traza, [r["streets"] for r in rs], chunksize=1)
    out = []
    for ida, reg, *legs in zip(rs[::2], rs[1::2], trazas[::2], trazas[1::2]):
        assert (ida["line"], ida["ramal"]) == (reg["line"], reg["ramal"]) and ida["dir"] == "IDA", ida
        a, b = legs[0][0], legs[1][0]
        ab, ba = net.link(a[-1], b[0]), net.link(b[-1], a[0])
        assert ab is not None and ba is not None, (ida["line"], ida["ramal"], "no cierra")
        A = net.clean(a + ab); B = net.clean(b + ba)
        if A[-1] == B[0]: A.pop()
        if B[-1] == A[0]: B.pop()
        loop = A + B
        for i, x in enumerate(loop):
            assert E[x][1] == E[loop[(i + 1) % len(loop)]][0], (ida["line"], ida["ramal"], "corte", i)
        km = [sum(net.len[x] for x in q) * D["tileMeters"] / 1000 for q in (A, B)]
        us = sum(net.turn(x, loop[(i + 1) % len(loop)]) >= 55 for i, x in enumerate(loop))
        print(f'{ida["line"]}{ida["ramal"]:2s} {ida["name"][:44]:44s} ida {km[0]:5.1f} km  vuelta {km[1]:5.1f} km  enlaces {len(ab)}+{len(ba)}  giros en U {us}  fuera del mapa: {legs[0][2]} {legs[1][2]}')
        for r, q in ((ida, A), (reg, B)):
            out.append({"line": r["line"], "ramal": r["ramal"], "name": ida["name"], "dir": r["dir"], "edges": q})
    js = "// Generado por tools/make_recorridos.py — recorridos: Municipalidad de Corrientes; calles © OpenStreetMap contributors (ODbL)\n"
    js += "window.RECORRIDOS=" + json.dumps({"tramos": len(E), "routes": out}, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "game" / "recorridos.js").write_text(js, encoding="utf8")
    print(len(out) // 2, "ramales,", len(js) // 1024, "KB")


if __name__ == "__main__":
    main()
