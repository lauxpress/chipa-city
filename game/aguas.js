// CHIPA CITY — Aguas de Corrientes, la planta potabilizadora de Juan Bautista Cabral, entre Pampín y Lagraña: el murito, las piletas, los
// edificios, el campo de la cisterna y la toma de agua sobre el río. Calcado de las satelitales y las fotos de Lau.
// La torre de agua cuadrada, al sur de la entrada, está en rompibles.js (modelo `torre`): se puede voltear.
// Coordenadas: J(u, v) lleva píxeles de la satelital ampliada a tiles; N, tiles del mapa de OSM. Alturas en px: 10 son 3 m.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS, TE = window.TERRAZA; if (!MD || !L || !LM || !Z || !Z.build3d || !window.KIT3D) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, P = MD.props, N = (x, y) => [x + DX, y + DY - 909], nn = l => l.map(q => N(...q));
  const T = { BLOCK: 0, ROAD: 1, SIDE: 2, GRASS: 3, WATER: 4, SAND: 5, OSMB: 8, PATH: 10, YARD: 11, DIRT: 14 };
  const J = (u, v) => N(1942.85 + u / 15.9, 1197 + v / 16.2), jj = l => l.map(q => J(...q)), px = q => [X(q[0]), X(q[1])], jp = (u, v) => px(J(u, v)), caja = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // ================================================================ planta
  const PREDIO = nn([[1944.8, 1199], [2023.4, 1199], [2022.4, 1230], [2021, 1269.4], [1966, 1266.6], [1963, 1270], [1962.6, 1307.4], [1943.6, 1307.4], [1944.8, 1264]]);
  // las siluetas del satélite que esto reemplaza
  L.remove.push(...nn([[1954.5, 1283.5], [1982.8, 1260.1], [2005, 1198.8], [1996.1, 1219], [1957.8, 1300.5], [1967, 1235.5], [2015.5, 1252.5], [2018.9, 1235.5], [2020.3, 1246], [1977.7, 1211.9], [1993.8, 1263.5], [2000.2, 1204.7], [2009.9, 1240.2], [1975.7, 1238], [2021, 1260.3], [2000.3, 1198.7], [2012, 1202.6], [2022, 1206.9], [1991.6, 1195], [2003.5, 1259.1], [1995, 1201.6], [2020.9, 1241.1], [2020.6, 1264.5], [1991.5, 1248.8], [1974, 1226.6], [2018.4, 1237.9], [1977, 1248.1], [1979.3, 1248.1], [1943.1, 1267.2], [1959.8, 1274.7], [2018.7, 1240.2], [1979.4, 1242.3], [1981.8, 1264.5], [1986.1, 1200.5], [1955.8, 1267.9], [2018.8, 1242.9], [1981.3, 1244.6], [1990.7, 1170.2]]));
  L.tiles.push([PREDIO, T.YARD, [T.BLOCK, T.OSMB, T.GRASS]], [nn([[1988, 1166], [1994, 1166], [1994, 1175], [1988, 1175]]), T.WATER, [T.BLOCK, T.OSMB]], [nn([[1990, 1189], [1993.6, 1189], [1993.6, 1200], [1990, 1200]]), T.YARD, [T.BLOCK, T.OSMB]]);
  // la barranca: el mapa ponía pasto donde el río ya llega casi hasta el alambrado
  const ORILLA = [[1958, 1186.4], [1964, 1189.6], [1971, 1193.4], [1979, 1196.2], [1988, 1198], [1997, 1197.6], [2004, 1195], [2010, 1190.6], [2016, 1184.6], [2020, 1177]];
  L.tiles.push([nn([...ORILLA, [2018, 1171], [1994, 1171], [1958, 1180]]), T.WATER, [T.GRASS, T.YARD, T.PATH, T.SAND, T.DIRT, T.BLOCK, T.OSMB]]);
  L.sembrados.push(PREDIO, nn([[1984, 1186], [1998, 1186], [1998, 1200], [1984, 1200]]));
  (L.sinPiletas = L.sinPiletas || []).push(PREDIO, nn([[1930, 1262], [1964, 1262], [1964, 1312], [1930, 1312]]));
  const CALLE = nn([[1936.4, 1271], [1965, 1270.4], [1965, 1275], [1936, 1275.6]]); L.tiles.push([CALLE, T.SIDE, [T.YARD, T.GRASS, T.BLOCK, T.OSMB, T.PATH]]); L.sembrados.push(CALLE); // la calle de entrada, que sigue hasta el parque

  if (MD.places) MD.places.push(['Aguas de Corrientes', ...N(1988, 1236)]); // su nombre en el mapa (mapa.js)

  // edificios comunes: [nombre, u0, u1, v0, v1, altura en m, estilo, pared, techo]
  const chapa = (color, rise = 7) => ({ shape: 'gable', color, rise, tex: 'chapa' }), plano = (color, tex = 'losa') => ({ shape: 'flat', color, tex }), blanco = '#ece8dd';
  const alta = (n, pisos, q, ficha) => { LM[n] = { storey: ficha.height, trim: '#f7f4ec', ...ficha }; L.alta(n, pisos, jj(q)); };
  for (const [n, u0, u1, v0, v1, height, style, wall, roof] of [
    ['oficinas', 572, 705, 970, 1090, 5, 'escuela', blanco, chapa('#aeb4b6', 9)], ['laboratorio', 780, 860, 1015, 1095, 4, 'casita', blanco, chapa('#9aa3a8')], ['portería de autos', 925, 985, 985, 1055, 3.6, 'moderno', '#dcd6c6', plano('#cfcabd')],
    ['taller', 1072, 1245, 875, 960, 5, 'paneles', '#cfc8b8', chapa('#b56a55', 8)], ['pañol', 1100, 1220, 965, 1015, 4.2, 'paneles', '#cfc8b8', chapa('#8f979b', 5)], ['depósito de cloro', 1195, 1248, 1030, 1105, 4, 'paneles', '#c9c6bb', chapa('#7f8b92', 5)],
    ['usina vieja', 1030, 1165, 95, 215, 6, 'ladrillo', '#b98a6c', chapa('#a8503c', 9)], ['sala de bombas', 890, 985, 115, 200, 4.4, 'paneles', '#d6d0c0', chapa('#97a4ab', 6)], ['tablero', 838, 884, 145, 205, 3.4, 'moderno', '#efece2', plano('#efede6')], ['vestuarios', 1205, 1262, 145, 235, 3.8, 'casita', '#e4dccb', chapa('#a3acaf', 6)],
    ['filtros (frente)', 432, 508, 590, 768, 5.6, 'moderno', '#e9e6dc', plano('#e6e3da')], ['filtros (sala)', 432, 508, 768, 928, 4.4, 'paneles', '#d9d2c2', plano('#a4604b', 'teja')], ['galpón de la torre', 180, 292, 1635, 1750, 4.2, 'paneles', '#d2ccbd', chapa('#9ba2a6', 7)],
  ]) alta('Aguas de Corrientes (' + n + ')', 1, caja(u0, u1, v0, v1), { height, style, wall, roof });

  // los que llevan el frente dibujado a mano: [u0, u1, v0, v1, alto px, cumbrera 'ns' | 'ew', sube, color del techo, tipo]
  const CASAS = [[515, 640, 262, 385, 32, 'ns', 15, '#c06a45', 'vieja'], [528, 634, 165, 262, 30, 'ns', 13, '#93463a', 'vieja'], [806, 915, 338, 500, 21, 'ns', 9, '#9ca3a6', 'quimica'], [358, 414, 615, 735, 12, 'ns', 7, '#a5553c', 'ladrillo'], [140, 250, 1108, 1156, 11, 'ew', 0, '#dcd9d0', 'garita'], [966, 1158, 700, 766, 14, 'ew', 8, '#a2583f', 'galeria']];
  CASAS.forEach(([u0, u1, v0, v1, h, , , c], i) => alta('Aguas de Corrientes (casa ' + (i + 1) + ')', 2, caja(u0, u1, v0, v1), { height: h * 0.3, wall: blanco, style: 'lisa', roof: plano(c) }));
  alta('Aguas de Corrientes (anexo)', 1, caja(464, 515, 172, 385), { height: 5, wall: blanco, style: 'escuela', roof: plano('#8f8a80') }); // al oeste del edificio viejo

  // piletas: [u0, u1, v0, v1, alto del agua, dibujo]. El macizo de abajo es un edificio bajo: frena a la gente, a los autos y a las balas
  const PIL = [[514, 866, 596, 926, 13, 'filtros'], [980, 1256, 272, 586, 5, 'decantador'], [988, 1158, 662, 698, 7, 'cuatro'], [988, 1158, 768, 822, 7, 'cuatro'], [1172, 1248, 642, 852, 6, 'seis']];
  PIL.forEach(([u0, u1, v0, v1, z], i) => alta('Aguas de Corrientes (pileta ' + (i + 1) + ')', 1, caja(u0, u1, v0, v1), { height: (z - 0.8) * 0.3, wall: '#b9b4a4', style: 'lisa', roof: plano('#28544f') }));

  // ---------------------------------------------------------------- el murito y los alambrados
  const ESQ = [1962.6, 1270], MUROS = [ // sobre Cabral hasta el portón, la esquina con Lagraña, Pampín y el campo de la cisterna
    [[1965.4, 1266.2], [1971, 1266.1], [2002.8, 1267.5]], [[2010, 1267.9], [2020.6, 1268.6], [2022.2, 1240], [2022.9, 1222]], [[1962.4, 1281], [1962.2, 1307], [1946, 1306.4]], [[1947.6, 1264.6], [1947.8, 1219.6]]];
  const JX = J(757, 0)[0] - DX, MALLAS = [[[2022.9, 1222], [2023.3, 1202.6], [JX + 1.6, 1202.4]], [[JX - 1.6, 1202.4], [1947.8, 1201.6], [1947.8, 1219.6]], [[1961.2, 1281], [1961, 1305.8], [1946, 1305.2]]];
  const solido = (l, r) => { L.walls.push(nn(l)); for (let i = 0; i + 1 < l.length; i++) { const m = Math.ceil(dist(l[i], l[i + 1]) / 0.8); for (let k = 0; k <= m; k++) { const q = N(...mezcla(l[i], l[i + 1], k / m)); L.round.push([...q, r]); if (!(k % 2)) L.clear.push([...q, 0.9]); } } };
  for (const l of [...MUROS, ...MALLAS]) solido(l, 0.24);
  // los dos muros blancos de la entrada, con su puertita al lado
  const PORTAL = [{ l: [[1962.5, 1275.4], [1962.4, 1279]], z: [8.4, 12.6] }, { l: [[1962.9, 1267.2], [1962.6, 1270.2]], z: [12.6, 8.4] }], PUERTAS = [[[1962.4, 1279], [1962.4, 1281]], [[1962.9, 1267.2], [1965.4, 1266.2]]];
  for (const { l } of PORTAL) solido(l, 0.26); solido(PUERTAS[0], 0.2); // la del norte queda abierta
  L.clear.push([...N(1964.4, 1277.6), 2.6], [...N(1964.6, 1268.4), 2.4], [...N(1964, 1272.8), 3], [...N(1958, 1272.8), 3], [...N(1950, 1273.2), 3], [...N(1942, 1273.4), 3], [...N(2006.4, 1266.6), 4.2], [...N(2006, 1258), 3]);

  // ---------------------------------------------------------------- el campo: respiraderos de la cisterna enterrada
  const RESP = [[124, 680], [184, 685], [243, 687], [275, 687], [305, 690], [120, 757], [150, 757], [212, 758], [274, 760], [334, 762], [182, 812], [242, 813], [150, 864], [212, 865], [270, 866], [333, 868], [180, 918], [240, 919], [300, 921], [115, 970], [176, 973], [238, 974], [298, 976], [328, 978], [146, 1017], [206, 1018], [265, 1020]];
  for (const q of RESP) L.round.push([...J(...q), 0.2]); L.round.push([...J(373, 1020), 0.8]);
  const MASTILES = [[395, 1060], [425, 1072], [455, 1084]], REFLECTOR = [330, 1062]; for (const q of MASTILES) L.round.push([...J(...q), 0.13]); L.round.push([...J(...REFLECTOR), 0.35]);
  for (const [u, v, r] of [[385, 100, 3.4], [375, 300, 2.8], [372, 345, 2.8], [360, 425, 3], [365, 475, 2.6], [655, 235, 3.4], [668, 290, 2.6], [755, 290, 3.2], [890, 280, 3.8], [845, 305, 2.6], [720, 100, 3.2], [455, 975, 3.4], [515, 990, 2.2], [530, 1080, 3.4], [960, 935, 3.2], [738, 975, 1.4], [765, 520, 2.4], [110, 1105, 3.8], [290, 1130, 2.8], [1230, 290, 2.6], [110, 130, 4.4], [70, 200, 4.6], [180, 110, 4.2], [240, 160, 3.8], [120, 250, 4], [45, 1420, 4.2], [60, 1560, 4.4], [40, 1700, 4], [130, 1580, 4], [265, 1530, 3.4]]) P.trees.push([...J(u, v), r, 0]);
  P.trees.push([...J(560, 1095), 2, 1], [...N(1968.4, 1266.9), 2, 1]); // las palmeras

  // la torre: rompibles.js la arma y destruccion.js la voltea
  const TORRE = [1953, 1284.6]; L.torreAguas = [...N(...TORRE)]; L.clear.push([...N(...TORRE), 7.8]);
  const CABINA = [1961, 1277.6]; // el tablero al pie de la torre
  L.round.push([...N(...CABINA), 0.5]);

  // ================================================================ la toma de agua: muelle y casilla, con s hacia el este y t hacia el sur, en px
  const [OX, OY] = jp(757, 0), ALTO = 12, B = 13, M = 3, T0 = -338, T1 = -262, HW = 34, CASA = [-22, 22, -328, -278], TR = 46, PIE = 104; // cabezal de T0 a T1; la rampa baja de TR a PIE
  const Q = (s, t, z = 0) => [OX + s, OY + t, z], cub = t => t <= TR ? ALTO : ALTO * Math.max(0, 1 - (t - TR) / (PIE - TR));
  const ZONAS = [[-B + M, B - M, T1 - 2, PIE], [-HW + M, HW - M, CASA[3] + 4, T1 - M], [-HW + M, CASA[0] - 4, T0 + M, T1 - M], [CASA[1] + 4, HW - M, T0 + M, T1 - M], [-HW + M, HW - M, T0 + M, CASA[2] - 4]];
  // la altura de quien camina por el muelle (y lo deja del lado de adentro de la baranda), o null si anda por el piso
  function nivel(e) {
    const s = e.x - OX, t = e.y - OY;
    if (!e.arriba) { if (!(Math.abs(s) < B && t > PIE - 26 && t < PIE)) return null; e.arriba = true; }
    if (t >= PIE) { e.arriba = false; return null; }
    let q = null, d = Infinity; for (const [a, b, c, f] of ZONAS) { const x = Math.max(a, Math.min(b, s)), y = Math.max(c, Math.min(f, t)), k = Math.hypot(x - s, y - t); if (k < d) { d = k; q = [x, y]; } }
    if (d > 60) { e.arriba = false; return null; }
    if (d > 0) { e.x = OX + q[0]; e.y = OY + q[1]; if (e.t !== undefined && e !== window.Chipa?.player) e.t = 0; }
    return cub(q[1]);
  }
  const cerca = (x, y) => Math.abs(x - OX) < 100 && y > OY + T0 - 70 && y < OY + PIE + 70;
  if (TE) { const n0 = TE.nivel, a0 = TE.alto; TE.nivel = e => cerca(e.x, e.y) ? nivel(e) : n0(e); TE.alto = (x, y) => { const s = Math.abs(x - OX), t = y - OY; return t > T0 && t < PIE && (s < B || t < T1 && s < HW) ? cub(t) : a0(x, y); }; }
  const st = (s, t) => [(OX + s) / TS - 0.5, (OY + t) / TS - 0.5];
  L.walls.push([st(-B, PIE), st(-B, TR), st(B, TR), st(B, PIE)], [st(-HW, T1), st(-HW, T0), st(HW, T0), st(HW, T1), st(-HW, T1)]); // la rampa por los costados y el cabezal, que frena a las lanchas
  L.clear.push([...st(0, 125), 2.4], [...st(0, 70), 2.4], [...st(0, 10), 2.2], [...st(0, -30), 2.2]);

  const FAROLES = [[430, 560], [700, 570], [930, 620], [930, 880], [1072, 1110], [760, 1080], [480, 440], [960, 240], [330, 1140]]; for (const q of FAROLES) { L.round.push([...J(...q), 0.15]); L.bulbs.push([...J(...q), 27]); L.lights.push([...J(...q), 70, 1.3, 1.2, 1]); }
  const LUCES = [[-B + 1, 20], [B - 1, -80], [-B + 1, -170], [HW - 2, T1 - 3]]; for (const [s, t] of LUCES) L.bulbs.push([...st(s, t), ALTO + 22]); L.lights.push([...st(0, -290), 80, 1.4, 1.3, 1.1], [...st(0, -120), 70, 1.1, 1.1, 1], [...N(1962, 1272.8), 80, 1.5, 1.3, 1], [...J(373, 1020), 90, 1, 1, 1.05]);

  // ================================================================ piso
  const manchas = (g, l, n, cols, r, sem) => { const xs = l.map(p => p[0]), ys = l.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const q = r * (0.35 + azar(i, sem + 2)); g.beginPath(); g.ellipse(x0 + azar(i, sem) * w, y0 + azar(i, sem + 1) * h, q, q * 0.6, azar(i, sem + 3) * 3, 0, 7); g.fill(); } };
  const TIERRA = [[[430, 125], [560, 108], [735, 112], [745, 128], [830, 215], [1000, 222], [1030, 225], [1195, 225], [1195, 262], [972, 262], [965, 600], [905, 604], [880, 588], [700, 592], [430, 582], [418, 400], [430, 300]].map(q => jp(...q)), [[28, 340], [76, 360], [72, 700], [70, 1095], [22, 1095], [34, 700]].map(q => jp(...q)), [[300, 1262], [314, 1262], [312, 1390], [285, 1400], [258, 1300], [70, 1290], [60, 1262], [300, 1262]].map(q => jp(...q))];
  const HORM = [[[905, 600], [968, 600], [968, 850], [1070, 866], [1250, 866], [1250, 1140], [1078, 1148], [958, 1140], [985, 1060], [925, 960], [893, 940], [888, 600]].map(q => jp(...q)), [[540, 940], [900, 940], [900, 962], [540, 962]].map(q => jp(...q)), [[2002.4, 1264.6], [2009.6, 1264.8], [2010.6, 1270.4], [2001.6, 1270]].map(q => px(N(...q)))];
  const CAMPO = [[92, 385], [330, 260], [345, 420], [350, 605], [92, 605]].map(q => jp(...q)), CAL = CALLE.map(px), piso0 = Z.ground, BX = [px(N(1934, 1196))[0], px(N(1934, 1196))[1], px(N(2026, 1310))[0], px(N(2026, 1310))[1]];
  Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size); if (BX[2] < ox || BX[0] > ox + size || BX[3] < oy || BX[1] > oy + size) return;
    const via = (l, cierra = 1) => { g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (cierra) g.closePath(); }, llena = (l, c) => { via(l); g.fillStyle = c; g.fill(); }, raya = (l, c, w, z = 0) => { via(l, z); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, dentro = (l, f) => { g.save(); via(l); g.clip(); f(); g.restore(); };
    g.save(); g.translate(-ox, -oy); g.lineJoin = 'round';
    raya(CAMPO, 'rgba(150,122,86,.35)', 16, 1); llena(CAMPO, 'rgba(150,122,86,.5)'); dentro(CAMPO, () => manchas(g, CAMPO, 60, ['rgba(120,96,64,.25)', 'rgba(120,150,70,.3)'], 20, 1));
    TIERRA.forEach((l, i) => { raya(l, 'rgba(143,124,100,.45)', 9, 1); llena(l, '#8f7c64'); dentro(l, () => { manchas(g, l, i ? 50 : 170, ['rgba(120,92,62,.18)', 'rgba(170,152,126,.3)', 'rgba(150,118,82,.2)'], 15, i * 5); }); });
    dentro(TIERRA[0], () => { for (const k of [-4, 4]) { g.strokeStyle = 'rgba(110,84,56,.28)'; g.lineWidth = 3; g.beginPath(); const [x, y] = jp(700, 470); g.ellipse(x, y, 110 + k, 62 + k, 0, 0, 7); g.stroke(); } }); // la huella de los camiones
    HORM.forEach((l, i) => { llena(l, '#a09a8c'); dentro(l, () => { manchas(g, l, 50, ['rgba(90,84,72,.13)', 'rgba(200,194,178,.25)'], 13, 20 + i); g.strokeStyle = 'rgba(80,74,62,.3)'; g.lineWidth = 0.7; g.beginPath(); const [x0, y0] = jp(880, 590), [x1, y1] = jp(1260, 1190); for (let x = x0 - 260; x < x1; x += 24) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y < y1; y += 24) { g.moveTo(x0 - 260, y); g.lineTo(x1, y); } g.stroke(); }); raya(l, 'rgba(90,82,66,.5)', 0.9, 1); });
    // la calle de entrada, de adoquín, con su cordón
    llena(CAL, '#6f685d'); dentro(CAL, () => { const [x0, y0] = CAL[0], [x1, y1] = CAL[2]; for (let j = 0, y = y0 - 8; y < y1 + 6; y += 2.6, j++) for (let i = 0, x = x0 + (j % 2) * 2; x < x1; x += 4, i++) { const k = 122 + azar(i, j) * 32; g.fillStyle = `rgb(${k},${k - 7},${k - 20})`; g.fillRect(x, y, 3.5, 2.15); } }); raya([CAL[0], CAL[1]], '#cfc9ba', 2.4); raya([CAL[3], CAL[2]], '#cfc9ba', 2.4);
    // el recuadro de la cisterna se adivina en el pasto
    raya([[88, 640], [350, 640], [350, 1040], [88, 1040]].map(q => jp(...q)), 'rgba(214,206,150,.3)', 3, 1);
    // cascotes y caños del rincón de Lagraña
    manchas(g, [[1090, 1030], [1185, 1110]].map(q => jp(...q)), 60, ['#8b7a66', '#a99c8a', '#6f6456', '#c9bfae'], 3.4, 40);
    g.restore();
  };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { rgb, mul, quad4, tri3, obox, prism8, tubo, barra, lienzo, cara, baranda } = K, g = A.Geo(); sale.push({ g });
    const pardo = rgb('#8b6d50'), pardo2 = rgb('#a5876a'), tapa = rgb('#7a5f46'), horm = rgb('#b9b3a3'), horm2 = rgb('#d6d0bf'), bl = rgb('#f3f0e8'), terra = rgb('#9c4a35'), hierro = rgb('#5e666a'), claro = rgb('#c9ced0'), negro = rgb('#2b2e30'), teja = rgb('#c4603c');
    const dir = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, hilo = (a, b, z, w, c) => quad4(g, [a[0], a[1], z - w], [b[0], b[1], z - w], [b[0], b[1], z + w], [a[0], a[1], z + w], c);
    const lamina = (f, s0, s1, z0, z1, o, pinta, max = 768) => { const gc = A.Geo(); quad4(gc, f.P(s0, z0, o), f.P(s1, z0, o), f.P(s1, z1, o), f.P(s0, z1, o), [1, 1, 1]); sale.push({ g: gc, ...lienzo(s1 - s0, z1 - z0, pinta, max) }); };
    const letras = (c, t, x, y, h, w, col, peso = 800) => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${peso} ${h}px Arial, sans-serif`; c.fillText(t, x, y, w); };
    const caja3 = (x0, x1, y0, y1, z0, z1, c, t) => obox(g, (x0 + x1) / 2, (y0 + y1) / 2, 1, 0, (x1 - x0) / 2, (y1 - y0) / 2, z0, z1, t || c, mul(c, 0.92));

    // ---- el murito: base revocada, pilares cada tanto y dos barrales de hormigón
    for (const l0 of MUROS) { const l = l0.map(q => px(N(...q))); for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], W = dist(a, b), d = dir(a, b), n = Math.max(1, Math.round(W / 26));
      barra(g, a, b, 1.5, 0, 4.2, pardo); barra(g, a, b, 1.8, 4.2, 4.7, tapa); for (const z of [5.7, 7.5]) barra(g, a, b, 0.55, z, z + 0.75, pardo2);
      for (let k = i ? 1 : 0; k <= n; k++) { const p = mezcla(a, b, k / n); obox(g, p[0], p[1], d[0], d[1], 2.1, 2.1, 0, 9, pardo2, pardo); obox(g, p[0], p[1], d[0], d[1], 2.5, 2.5, 9, 9.7, tapa, tapa); } } }
    // ---- alambrados: postes de hormigón con la punta volcada y el tejido
    for (const l0 of MALLAS) { const l = l0.map(q => px(N(...q))); for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], W = dist(a, b), d = dir(a, b), n = Math.max(1, Math.round(W / 34)); for (let k = 0; k <= n; k++) { const p = mezcla(a, b, k / n); obox(g, p[0], p[1], d[0], d[1], 0.8, 0.8, 0, 12, horm2, horm); tubo(g, [p[0], p[1], 12], [p[0] - d[1] * 2.6, p[1] + d[0] * 2.6, 14.6], 0.6, horm, 4); }
      for (let z = 1.5; z < 12; z += 1.5) hilo(a, b, z, 0.09, claro); for (const k of [0.4, 0.9]) hilo([a[0] - d[1] * 2.6 * k, a[1] + d[0] * 2.6 * k], [b[0] - d[1] * 2.6 * k, b[1] + d[0] * 2.6 * k], 12 + 2.6 * k, 0.1, claro); const m = Math.round(W / 3); for (let k = 0; k < m; k++) { const p = mezcla(a, b, k / m); quad4(g, [p[0] - d[0] * 0.08, p[1] - d[1] * 0.08, 0.4], [p[0] + d[0] * 0.08, p[1] + d[1] * 0.08, 0.4], [p[0] + d[0] * 0.08, p[1] + d[1] * 0.08, 12], [p[0] - d[0] * 0.08, p[1] - d[1] * 0.08, 12], claro); } } }

    // ---- la entrada: dos muros blancos de borde curvo con zócalo terracota
    PORTAL.forEach(({ l, z: [za, zb] }, k) => { const a = px(N(...l[0])), b = px(N(...l[1])), W = dist(a, b), n = 12, alto = t => { const s = t * t * (3 - 2 * t); return za + (zb - za) * s; }; barra(g, a, b, 1.7, 0, 4, terra);
      for (let i = 0; i < n; i++) { const p = mezcla(a, b, i / n), q = mezcla(a, b, (i + 1) / n), za = alto(i / n), zb = alto((i + 1) / n); for (const s of [-1.4, 1.4]) quad4(g, [p[0] + s, p[1], 4], [q[0] + s, q[1], 4], [q[0] + s, q[1], zb], [p[0] + s, p[1], za], mul(bl, s > 0 ? 1 : 0.9)); quad4(g, [p[0] - 1.4, p[1], za], [p[0] + 1.4, p[1], za], [q[0] + 1.4, q[1], zb], [q[0] - 1.4, q[1], zb], bl); }
      for (const p of [a, b]) { const z = p === a ? za : zb; obox(g, p[0], p[1], 1, 0, 1.9, 1.5, 0, z + 0.7, bl, bl); obox(g, p[0], p[1], 1, 0, 2, 1.6, 0, 4, terra, terra); }
      const f = k ? cara(b, a) : cara(b, a); lamina(f, W / 2 - 13, W / 2 + 13, 4.6, 8.6, 1.8, ({ g: c, W: w, H }) => { c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, w, H); c.strokeStyle = '#a8a497'; c.lineWidth = 0.2; c.strokeRect(0.2, 0.2, w - 0.4, H - 0.4); letras(c, k ? 'AGUAS DE CORRIENTES' : 'PLANTA', w / 2, k ? H * 0.5 : H * 0.3, k ? 2 : 1.5, w - 2, '#39474d'); if (!k) letras(c, 'POTABILIZADORA', w / 2, H * 0.7, 1.7, w - 2, '#39474d'); }, 512); });
    { const [a, b] = PUERTAS[0].map(q => px(N(...q))), d = dir(a, b), n = 7; for (const z of [1.4, 5, 9]) barra(g, a, b, 0.3, z, z + 0.5, negro); for (let i = 0; i <= n; i++) { const p = mezcla(a, b, i / n); obox(g, p[0], p[1], d[0], d[1], 0.25, 0.25, 0.8, 9.8, negro, negro); }
      const [c, e] = PUERTAS[1].map(q => px(N(...q))), h = [c[0] - 14, c[1] - 12]; for (const z of [1.4, 5, 9]) barra(g, c, h, 0.3, z, z + 0.5, negro); for (let i = 0; i <= n; i++) { const p = mezcla(c, h, i / n); obox(g, p[0], p[1], 1, 0, 0.25, 0.25, 0.8, 9.8, negro, negro); } obox(g, e[0], e[1], 1, 0, 2.2, 2.2, 0, 10.4, bl, bl); }
    // el portón de camiones, abierto hacia adentro
    for (const [x, s] of [[2002.8, 1], [2010, -1]]) { const p = px(N(x, x < 2005 ? 1267.5 : 1267.9)), q = [p[0] + s * 4, p[1] - 38]; obox(g, p[0], p[1], 1, 0, 2.6, 2.6, 0, 13, bl, bl); obox(g, p[0], p[1], 1, 0, 2.8, 2.8, 0, 4, terra, terra); for (const z of [1, 5.4, 10.4]) barra(g, p, q, 0.35, z, z + 0.6, hierro); for (let k = 1; k <= 14; k++) { const e = mezcla(p, q, k / 14); obox(g, e[0], e[1], 1, 0, 0.25, 0.25, 0.8, 11.4, hierro, hierro); } }

    // ---- casas con frente dibujado y techo propio
    const ventana = (d, s, w, z0, z1, luz, arco) => { const { R, LUZ, g: c, H } = d; R(s - w - 0.7, s + w + 0.7, z0 - 0.7, z1 + 0.5, '#fbf9f2'); R(s - w, s + w, z0, z1, '#33454d'); if (arco) for (const [q, col, r] of [[c, '#fbf9f2', w + 0.7], [c, '#33454d', w], ...(luz ? [[d.h, '#c89a58', w]] : [])]) { q.fillStyle = col; q.beginPath(); q.arc(s, H - z1, r, Math.PI, 0); q.fill(); } R(s - 0.2, s + 0.2, z0, z1 + (arco ? w : 0), '#e8e4d8'); R(s - w, s + w, (z0 + z1) / 2, (z0 + z1) / 2 + 0.35, '#e8e4d8'); if (luz) LUZ(s - w, s + w, z0, z1, '#c89a58'); };
    const FRENTE = {
      vieja: (d, k) => { const { W, H, R } = d; R(0, W, 0, H, '#ece4d2'); R(0, W, 0, 4.5, '#9c4a35'); R(0, W, H * 0.5, H * 0.5 + 1, '#cdbfa4'); R(0, W, H - 2, H, '#d8ccb2'); const n = Math.max(2, Math.round(W / 15)); for (let i = 0; i <= n; i++) R(Math.max(0, W * i / n - 0.8), Math.min(W, W * i / n + 0.8), 4.5, H - 2, '#f5efe0'); for (let i = 0; i < n; i++) { const s = (i + 0.5) * W / n; if (k === 0 && i === n >> 1) { R(s - 4, s + 4, 0, 11, '#5a3a28'); R(s - 0.2, s + 0.2, 0, 11, '#3a241a'); } else ventana(d, s, 2.6, 6.4, 11.4, i % 2, 1); ventana(d, s, 2.4, H * 0.5 + 3, H - 7, (i + k) % 3 === 0, 1); } },
      quimica: (d, k) => { const { W, H, R } = d; R(0, W, 0, H, '#f1eee5'); R(0, W, 0, 3.6, '#9c4a35'); R(0, W, H - 1.2, H, '#cfcabd'); const n = Math.round(W / 17); for (let i = 0; i < n; i++) { const s = (i + 0.5) * W / n; if (k === 0 && i === 1) { R(s - 5, s + 5, 0, 12, '#6f7f86'); for (let z = 1; z < 12; z += 1.3) R(s - 5, s + 5, z, z + 0.3, '#56656c'); } else ventana(d, s, 4, 6, 11, i % 2); ventana(d, s, 4, 14, 17.4, i === 0); } },
      ladrillo: (d, k) => { const { W, H, R } = d; R(0, W, 0, H, '#a7583f'); for (let z = 0; z < H; z += 0.9) for (let s = -(z / 0.9 % 2); s < W; s += 2.4) R(Math.max(0, s + 0.1), Math.min(W, s + 2.2), z + 0.1, z + 0.8, azar(s, z) < 0.5 ? '#b0634a' : '#9b4f38'); const n = Math.max(1, Math.round(W / 22)); for (let i = 0; i < n; i++) ventana(d, (i + 0.5) * W / n, 2.4, 4, 9, k === 1); },
      garita: (d, k) => { const { W, H, R } = d; R(0, W, 0, H, '#f0ead9'); R(0, W, 0, 3, '#9c4a35'); R(0, W, H - 1.6, H, '#b5573c'); const n = Math.round(W / 16) || 1; for (let i = 0; i < n; i++) { const s = (i + 0.5) * W / n; if (k === 0 && i === 2) R(s - 2, s + 2, 0, 8, '#5a3a28'); else ventana(d, s, 2.6, 4.4, 7.8, 1); } },
      galeria: d => { const { W, H, R } = d; R(0, W, 0, H, '#d9d0bd'); const n = Math.round(W / 14); for (let i = 0; i < n; i++) { const s = (i + 0.5) * W / n; R(s - 5.4, s + 5.4, 8, H - 1.4, '#38423f'); for (const q of [-1.8, 1.8]) R(s + q - 0.2, s + q + 0.2, 8, H - 1.4, '#e8e4d8'); } R(0, W, H - 1.4, H, '#f3eee0'); } };
    for (const [u0, u1, v0, v1, H, eje, sube, col, tipo] of CASAS) {
      const [x0, y0] = jp(u0, v0), [x1, y1] = jp(u1, v1), C = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]], c = rgb(col), e = 2, zc = H + sube; C.forEach((a, k) => lamina(cara(a, C[(k + 1) % 4]), 0, dist(a, C[(k + 1) % 4]), 0, H, 0.9, d => FRENTE[tipo](d, k)));
      if (!sube) { caja3(x0 - 2, x1 + 2, y0 - 2, y1 + 2, H, H + 1.6, terra, c); caja3(x1 - 20, x1 - 12, y0 + 6, y0 + 13, H + 1.6, H + 5, claro); continue; }
      // dos aguas: chapas o tejas en fajas, y los mojinetes
      const ns = eje === 'ns', largo = ns ? y1 - y0 : x1 - x0, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, n = Math.round(largo / 3.4), pend = sube / ((ns ? x1 - x0 : y1 - y0) / 2);
      for (let i = 0; i < n; i++) { const a = -e + (largo + 2 * e) * i / n, b = -e + (largo + 2 * e) * (i + 1) / n, k = (i % 2 ? 1 : 0.88) * (0.96 + azar(i, u0) * 0.08); for (const s of [-1, 1]) { const q = ns ? (t, w) => [w ? xm : s < 0 ? x0 - e : x1 + e, y0 + t, w ? zc : H - e * pend] : (t, w) => [x0 + t, w ? ym : s < 0 ? y0 - e : y1 + e, w ? zc : H - e * pend]; quad4(g, q(a, 0), q(b, 0), q(b, 1), q(a, 1), mul(c, k * (s > 0 ? 1 : 0.9))); } }
      if (ns) { for (const y of [y0, y1]) tri3(g, [x0, y, H], [x1, y, H], [xm, y, zc - 0.4], y === y1 ? rgb('#e6dcc6') : rgb('#cfc5b0')); caja3(xm - 0.9, xm + 0.9, y0 - e, y1 + e, zc - 0.4, zc + 0.6, mul(c, 0.8)); } else { for (const x of [x0, x1]) tri3(g, [x, y0, H], [x, y1, H], [x, ym, zc - 0.4], rgb('#dacfb9')); caja3(x0 - e, x1 + e, ym - 0.9, ym + 0.9, zc - 0.4, zc + 0.6, mul(c, 0.8)); }
      if (tipo === 'vieja') { prism8(g, xm, y1 - 0.2, 3.4, H + 4, H + 4.1, negro, negro); caja3(xm - 2.6, xm + 2.6, y1, y1 + 0.6, H + 3, H + 8.4, bl); caja3(xm - 2, xm + 2, y1 + 0.5, y1 + 0.9, H + 3.6, H + 7.8, negro); }
    }

    // ---- las piletas
    const verdin = (c, W, H, a, b, sem) => { const f = c.createLinearGradient(0, 0, W, H); f.addColorStop(0, a); f.addColorStop(1, b); c.fillStyle = f; c.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 60; i++) { c.fillStyle = i % 3 ? 'rgba(150,205,190,.10)' : 'rgba(6,30,32,.14)'; c.beginPath(); c.ellipse(azar(i, sem) * W, azar(i, sem + 1) * H, 3 + azar(i, sem + 2) * 9, 0.5 + azar(i, sem + 3) * 1.3, 0.1, 0, 7); c.fill(); } };
    const DIB = { decantador: ({ g: c, W, H }) => verdin(c, W, H, '#1f6a66', '#174f52', 3), cuatro: ({ g: c, W, H }) => verdin(c, W, H, '#2f6f60', '#235548', 8), seis: ({ g: c, W, H }) => verdin(c, W, H, '#2b6a5f', '#204f4c', 12),
      // tres calles de oeste a este: floculadores con sus pasarelas azules, el filtro en obra con la arena a la vista, y los filtros
      filtros: ({ g: c, W, H }) => { verdin(c, W, H, '#2a7060', '#1c4f4b', 17); const h = H / 3, U = u => (u - 514) / 352 * W; for (let j = 0; j < 3; j++) { const y = j * h; c.fillStyle = 'rgba(98,142,112,.75)'; c.fillRect(0, y, U(648), h); for (const u of [540, 602]) { c.fillStyle = '#3c78c4'; c.fillRect(U(u) - 5, y, 10, h); c.fillStyle = '#6aa0dc'; c.fillRect(U(u) - 5, y, 2, h); for (let k = 0; k < 4; k++) { c.fillStyle = '#2f5f9e'; c.fillRect(U(u) - 10, y + (k + 0.5) * h / 4 - 1.4, 20, 2.8); c.fillStyle = '#c9d4dc'; c.beginPath(); c.arc(U(u), y + (k + 0.5) * h / 4, 2.4, 0, 7); c.fill(); } } if (!j) { c.fillStyle = '#c9a45c'; c.fillRect(U(626), 0, U(656) - U(626), h); c.fillStyle = '#7f9a78'; c.fillRect(U(656), 0, U(728) - U(656), h); c.fillStyle = '#2f6d58'; c.beginPath(); c.ellipse(U(688), h * 0.42, 15, 20, 0.5, 0, 7); c.fill(); } c.fillStyle = 'rgba(16,44,48,.5)'; c.fillRect(U(730), y, W, h); c.strokeStyle = 'rgba(150,180,176,.35)'; c.lineWidth = 0.7; for (let k = 1; k < 7; k++) { c.beginPath(); c.moveTo(U(732), y + k * h / 7); c.lineTo(W, y + k * h / 7); c.stroke(); } } } };
    const tabique = (u0, v0, u1, v1, z, w = 1.1, c = horm2) => { const a = jp(u0, v0), b = jp(u1, v1); caja3(Math.min(a[0], b[0]) - w, Math.max(a[0], b[0]) + w, Math.min(a[1], b[1]) - w, Math.max(a[1], b[1]) + w, z - 4, z, c); };
    const canto = (u0, u1, v0, v1, z, w = 2.2) => { const [x0, y0] = jp(u0, v0), [x1, y1] = jp(u1, v1); caja3(x0 - w, x1 + w, y0 - w, y0 + 0.8, 0, z, horm, horm2); caja3(x0 - w, x1 + w, y1 - 0.8, y1 + w, 0, z, horm, horm2); caja3(x0 - w, x0 + 0.8, y0, y1, 0, z, horm, horm2); caja3(x1 - 0.8, x1 + w, y0, y1, 0, z, horm, horm2); };
    for (const [u0, u1, v0, v1, z, tipo] of PIL) { const [x0, y0] = jp(u0, v0), [x1, y1] = jp(u1, v1), gc = A.Geo(); quad4(gc, [x0, y1, z], [x1, y1, z], [x1, y0, z], [x0, y0, z], [1, 1, 1]); sale.push({ g: gc, ...lienzo(x1 - x0, y1 - y0, DIB[tipo], 1024) }); canto(u0, u1, v0, v1, z + 2.4); }
    { const z = PIL[0][4] + 2.4, [x0, y0] = jp(514, 596), [x1, y1] = jp(866, 926); for (const v of [706, 816]) tabique(514, v, 866, v, z, 1.8); for (const u of [652, 730]) tabique(u, 596, u, 926, z - 0.8, 0.9); for (const u of [618]) tabique(u, 596, u, 926, z - 1.2, 0.7);
      for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 9; caja3(x - 1.6, x + 1.6, y1 + 2, y1 + 5.4, 0, z - 1.4, horm, horm2); } for (let i = 0; i < 6; i++) { const y = y0 + (y1 - y0) * (i + 0.5) / 6; caja3(x1 + 2, x1 + 6, y - 1.6, y + 1.6, 0, z - 1.4, horm, horm2); }
      const azul = rgb('#3c78c4'); baranda(g, [[x0, y1 + 1.4, z], [x1 + 1.4, y1 + 1.4, z], [x1 + 1.4, y0 - 1.4, z], [x0, y0 - 1.4, z]], 4.4, azul, azul, 13); for (const v of [706, 816]) { const [, y] = jp(0, v); baranda(g, [[x0, y - 1.4, z], [x1, y - 1.4, z]], 3.6, azul, azul, 17); }
      for (const u of [540, 602]) for (let j = 0; j < 12; j++) { const [x, y] = jp(u, 596 + (j + 0.5) * 27.5); prism8(g, x, y, 1.7, z - 2.6, z + 1.6, rgb('#8fb4d8'), azul); } // los motores de los agitadores
      for (let i = 0; i < 8; i++) caja3(x1 + 6 + i * 2.2, x1 + 8.2 + i * 2.2, y1 - 20, y1 - 12, 0, z - i * z / 8, horm, horm2); } // la escalera
    { const z = PIL[1][4] + 1.4; for (const v of [388, 430]) tabique(980, v, 1256, v, z, 1.3); for (const [v, a, b] of [[320, 1032, 1225], [350, 1012, 1250], [470, 1010, 1215], [510, 1012, 1240], [548, 1010, 1222]]) tabique(a, v, b, v, z, 0.8); for (const [a, b] of [[314, 384], [472, 550]]) tabique(1034, a, 1034, b, z, 2.4); const [x0, y0] = jp(980, 272), [x1, y1] = jp(1256, 586); baranda(g, [[x0 - 1, y1 + 1, z + 1], [x1 + 1, y1 + 1, z + 1], [x1 + 1, y0 - 1, z + 1], [x0 - 1, y0 - 1, z + 1], [x0 - 1, y1 + 1, z + 1]], 4, hierro, hierro, 17); }
    for (const [v0, v1] of [[662, 698], [768, 822]]) for (const u of [1030, 1073, 1116]) tabique(u, v0, u, v1, PIL[2][4] + 1.6); tabique(1210, 642, 1210, 852, PIL[4][4] + 1.6, 2.2); for (const v of [698, 770]) tabique(1172, v, 1248, v, PIL[4][4] + 1.6, 1.6);
    { const [x0, y0] = jp(1186, 796), [x1, y1] = jp(1222, 848); caja3(x0, x1, y0, y1, 4, 15, rgb('#e6dfce')); const xm = (x0 + x1) / 2; for (const s of [-1, 1]) quad4(g, [xm + s * (x1 - x0 + 3) / 2, y0 - 1.5, 14.4], [xm + s * (x1 - x0 + 3) / 2, y1 + 1.5, 14.4], [xm, y1 + 1.5, 19], [xm, y0 - 1.5, 19], mul(teja, s > 0 ? 1 : 0.88)); tri3(g, [x0, y1, 15], [x1, y1, 15], [xm, y1, 18.8], rgb('#e6dfce')); caja3(xm - 2, xm + 2, y1, y1 + 0.5, 8, 13, negro); }

    // ---- el campo: respiraderos, la fila de mojones, la cámara de válvulas, mástiles y la torre de luz
    for (const q of RESP) { const [x, y] = jp(...q); caja3(x - 2.1, x + 2.1, y - 2.1, y + 2.1, 0, 2.2, horm2, bl); tubo(g, [x, y, 2.2], [x, y, 5], 0.6, claro, 5); tubo(g, [x, y, 5], [x + 1.8, y, 4.4], 0.6, claro, 5); }
    for (let i = 0; i < 14; i++) { const [x, y] = jp(136 + i * 16, 608); caja3(x - 0.7, x + 0.7, y - 0.7, y + 0.7, 0, 3.4, bl); } { const [x, y] = jp(373, 1020); caja3(x - 8, x + 8, y - 8, y + 8, 0, 2.6, horm2, bl); caja3(x - 3, x + 3, y - 3, y + 3, 2.6, 3.2, hierro); }
    MASTILES.forEach((q, i) => { const [x, y] = jp(...q), z = i === 1 ? 56 : 48, cel = rgb('#7fb4de'); prism8(g, x, y, 1.6, 0, 2, horm2, horm); tubo(g, [x, y, 2], [x, y, z], 0.55, claro, 6, 0.4); for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const f = (a, b) => [x + 0.5 + a * 3.4, y + Math.sin(a * 1.3 + i) * a * 0.5, z - 1 - b * 3.2 - a * 0.5]; quad4(g, f(k, j + 1), f(k + 1, j + 1), f(k + 1, j), f(k, j), j === 1 ? bl : cel); } });
    { const [x, y] = jp(...REFLECTOR), z = 74, r = 2.4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tubo(g, [x + a * r, y + b * r, 0], [x + a * r * 0.6, y + b * r * 0.6, z], 0.4, claro, 4); for (let i = 0; i < 12; i++) { const a = r * (1 - 0.4 * i / 12), b = r * (1 - 0.4 * (i + 1) / 12), z0 = z * i / 12, z1 = z * (i + 1) / 12, s = i % 2 ? 1 : -1; for (const k of [-1, 1]) { tubo(g, [x - a * s, y + a * k, z0], [x + b * s, y + b * k, z1], 0.22, claro, 3); tubo(g, [x + a * k, y - a * s, z0], [x + b * k, y + b * s, z1], 0.22, claro, 3); } } caja3(x - 5, x + 5, y - 1.6, y + 1.6, z, z + 0.8, hierro); for (const s of [-3.4, 0, 3.4]) caja3(x + s - 1.3, x + s + 1.3, y + 1, y + 2.4, z + 0.8, z + 3.4, negro, claro); }
    for (const q of FAROLES) { const [x, y] = jp(...q); prism8(g, x, y, 1.4, 0, 2, horm, horm); tubo(g, [x, y, 2], [x, y, 26], 0.55, claro, 6, 0.4); prism8(g, x, y, 1.7, 26, 28.6, bl, bl); }
    // caños y materiales: los turquesa apilados, los de hormigón y las bobinas
    const turq = rgb('#4fb59a'); for (const [u, v, n, l, c, r] of [[575, 538, 3, 34, turq, 2.2], [650, 542, 2, 28, horm2, 2.8], [1130, 1062, 3, 44, turq, 2], [1140, 1100, 2, 38, rgb('#8d8a80'), 2.6]]) { const [x, y] = jp(u, v); for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { const y1 = y + (i - (n - j - 1) / 2) * r * 2.05, z = r + j * r * 1.75; tubo(g, [x - l / 2, y1, z], [x + l / 2, y1, z], r, c, 8); } }
    for (const [u, v] of [[488, 530], [745, 590], [770, 594]]) { const [x, y] = jp(u, v); caja3(x - 5, x + 5, y - 4, y + 4, 0, 6, rgb('#8d8577'), rgb('#a59c8c')); }
    for (const [u, v, a] of [[1050, 905, 0], [1050, 940, 0], [908, 520, 1.57], [1080, 240, 1.57], [1130, 240, 1.57]]) P.cars && P.cars.push([...J(u, v), a, Math.floor(azar(u, v) * 6)]);
    // la cabina de la torre y los caños que suben
    { const [x, y] = px(N(...CABINA)); caja3(x - 7, x + 5, y - 6, y + 6, 0, 10, bl, horm2); caja3(x - 2, x + 2, y + 6, y + 6.4, 0, 8, rgb('#4a6f86')); }

    // ================================================================ la toma de agua
    const cx = (s0, s1, t0, t1, z0, z1, c, t) => caja3(OX + s0, OX + s1, OY + t0, OY + t1, z0, z1, c, t), muelle = rgb('#ab8371'), viga = rgb('#c9bfa8'), pilote = rgb('#5b4238'), cano = rgb('#46bd9c'), baraC = rgb('#a08a52');
    cx(-B, B, T1, TR, ALTO - 1.6, ALTO, bl, muelle); cx(-HW, HW, T0, T1, ALTO - 1.6, ALTO, bl, muelle); for (let t = T1; t < TR; t += 22) cx(-B, B, t, t + 0.5, ALTO, ALTO + 0.05, mul(muelle, 0.75));
    { const a = Q(-B, TR, ALTO), b = Q(B, TR, ALTO), c = Q(B, PIE, 0.2), d = Q(-B, PIE, 0.2); quad4(g, d, c, b, a, muelle); tri3(g, d, a, [a[0], a[1], 0], horm); tri3(g, c, b, [b[0], b[1], 0], horm); quad4(g, [a[0], a[1], 0], [b[0], b[1], 0], b, a, horm); }
    for (let t = -186; t <= 30; t += 36) { for (const s of [-9, 9]) { cx(s - 1.6, s + 1.6, t - 1.6, t + 1.6, -2, 3.2, pilote); cx(s - 0.9, s + 0.9, t - 0.9, t + 0.9, 4.8, ALTO - 1.4, bl); } cx(-14, 20, t - 3, t + 3, 3.2, 5, viga); }
    tubo(g, Q(16.5, 40, 8), Q(16.5, 52, -1), 2.7, cano, 10); tubo(g, Q(16.5, -190, 8), Q(16.5, 40, 8), 2.7, cano, 10); for (let t = -170; t < 36; t += 36) tubo(g, Q(16.5, t - 1, 8), Q(16.5, t + 1, 8), 3.2, mul(cano, 0.9), 10); // el caño turquesa que trae el agua cruda
    // el cabezal: vigas, pilotes y el paño de ladrillo calado que esconde las bombas
    for (const [s0, s1, t0, t1] of [[-B, B, T1, -190], [-HW + 2, HW - 2, T0 + 2, T1]]) { cx(s0 - 2, s1 + 2, t0, t1, 3.2, 4.8, viga); for (let t = t0 + 6; t < t1; t += 15) for (let s = s0 + 3; s <= s1; s += (s1 - s0 - 6) / 3) cx(s - 1.5, s + 1.5, t - 1.5, t + 1.5, -2, 3.2, pilote);
      const E = [[s0, t1], [s1, t1], [s1, t0], [s0, t0]].map(q => Q(...q)); E.forEach((a, i) => { const b = E[(i + 1) % 4], w = dist(a, b); lamina(cara(a, b), 0, w, 4.8, ALTO - 1.6, 0.1, ({ g: c, W, H }) => { c.fillStyle = '#8a4636'; c.fillRect(0, 0, W, H); c.fillStyle = '#2c1713'; const p = 1.15; for (let y = 0.25; y < H - 0.5; y += p) for (let x = 0.25; x < W; x += p) c.fillRect(x, y, p * 0.62, p * 0.62); c.fillStyle = '#efebe1'; for (let x = 0; x <= W; x += Math.max(22, W / 3)) c.fillRect(x - 0.7, 0, 1.4, H); c.fillRect(W - 0.8, 0, 0.8, H); }, 640); }); }
    // la casilla: blanca, zócalo terracota, techo de tejas a dos aguas con el mojinete hacia el muelle
    { const [s0, s1, t0, t1] = CASA, H = 30, z0 = ALTO, z1 = z0 + H, zc = z1 + 17, C = [[s0, t1], [s1, t1], [s1, t0], [s0, t0]].map(q => Q(...q));
      const logo = (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); for (const [dy, col] of [[0, '#2f8fc4'], [1.3, '#3fae9a'], [2.5, '#7cc9d8']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-3.4, -6 + dy); c.quadraticCurveTo(1, -8.6 + dy, 5, -6.4 + dy); c.quadraticCurveTo(8, -5 + dy, 10.6, -5.8 + dy); c.quadraticCurveTo(7.4, -3.4 + dy, 4, -5 + dy); c.quadraticCurveTo(0.6, -6.8 + dy, -3.4, -6 + dy); c.fill(); } letras(c, 'Aguas', 0, 0.6, 7.4, 26, '#2f8fc4', 900); letras(c, 'DE CORRIENTES', 0, 5.6, 2.9, 26, '#333f45'); c.restore(); };
      C.forEach((a, i) => { const b = C[(i + 1) % 4]; lamina(cara(a, b), 0, dist(a, b), z0, z1, 0.4, d => { const { g: c, W, H: h, R, LUZ } = d; R(0, W, 0, h, '#f6f4ee'); R(0, W, 0, 5, '#9c4a35'); R(0, W, 5, 5.5, '#c98a72'); if (i === 0) { R(W * 0.18, W * 0.82, 0, 15, '#4a2f22'); for (let s = W * 0.18; s < W * 0.82; s += 2) R(s, s + 0.3, 0, 15, '#33201a'); R(W / 2 - 3, W / 2 + 3, 5, 12, '#d8dcd6'); LUZ(W / 2 - 3, W / 2 + 3, 5, 12, '#c89a58'); R(W * 0.1, W * 0.94, 15, 16, '#2c2320'); } else if (i === 2) ventana(d, W / 2, 6, 8, 14, 1); else { logo(c, W / 2, h * 0.32, 1.1); R(W * 0.3 - 0.6, W * 0.7 + 0.6, 6.4, 10.6, '#6d5a42'); R(W * 0.3, W * 0.7, 7, 10, '#2d3b42'); for (const k of [0.43, 0.57]) R(W * k - 0.2, W * k + 0.2, 7, 10, '#6d5a42'); LUZ(W * 0.3, W * 0.7, 7, 10, '#a87a40'); R(W * 0.78, W * 0.92, 5.8, 8.4, '#e9e4dc'); R(W * 0.8, W * 0.9, 7.6, 8, '#c8372e'); } }); });
      const n = 20, a0 = t0 - 3, a1 = t1 + 3, w = (s1 - s0) / 2, e = 3, zb = z1 - e * 17 / w; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const P1 = (t, k) => Q(s * (w + e) * (1 - k / 6), t, zb + (zc - zb) * k / 6), k = (i % 2 ? 1 : 0.9) * (0.92 + azar(i, j) * 0.14) * (s > 0 ? 1 : 0.9); quad4(g, P1(a, j), P1(b, j), P1(b, j + 1), P1(a, j + 1), mul(teja, k)); } }
      for (const t of [t0, t1]) { tri3(g, Q(s0, t, z1), Q(s1, t, z1), Q(0, t, zc - 0.8), t === t1 ? bl : mul(bl, 0.85)); } for (const t of [a0, a1]) for (const s of [-1, 1]) quad4(g, Q(s * (w + e), t, zb - 1.4), Q(0, t, zc - 1.4), Q(0, t, zc), Q(s * (w + e), t, zb), rgb('#5a3226')); cx(-1, 1, a0, a1, zc - 0.5, zc + 0.7, mul(teja, 0.85)); tubo(g, Q(0, t0 + 6, zc), Q(0, t0 + 6, zc + 22), 0.4, claro, 4); }
    const rail = l => baranda(g, l.map(([s, t]) => Q(s, t, cub(t))), 4.8, baraC, baraC, 12, [0.35, 0.7]); rail([[-B + 0.6, PIE], [-B + 0.6, TR], [-B + 0.6, T1], [-HW + 0.6, T1], [-HW + 0.6, T0 + 0.6], [HW - 0.6, T0 + 0.6], [HW - 0.6, T1], [B - 0.6, T1], [B - 0.6, TR], [B - 0.6, PIE]]);
    for (const [s, t] of LUCES) { const p = Q(s, t, ALTO); tubo(g, p, [p[0], p[1], ALTO + 21], 0.5, claro, 6, 0.4); prism8(g, p[0], p[1], 1.8, ALTO + 21, ALTO + 24, bl, bl); }
    return sale;
  };
  // a mano para misiones y pruebas
  window.AGUAS = { J, torre: L.torreAguas, muelle: st(0, PIE + 10), casilla: st(0, T1 + 6), nivel };
})();
