// CHIPA CITY — lugares armados a mano sobre el mapa generado: Escuela Nacional, Punta San Sebastián, Usina y Patagonia,
// Puerto, Club de Regatas y Crash Pool Bar. Se carga después de map.js y landmarks.js y antes de game.js.
// Las formas salen de OpenStreetMap y de la huella satelital (coordenadas en tiles de 2,25 m, las mismas de build_map.py);
// el resto es interpretación propia. Lo que está marcado "a confirmar" se ubicó por descarte.
(function () {
  'use strict';
  const M = window.MAPDATA, LM = window.LANDMARKS = window.LANDMARKS || {}; if (!M) return;
  const T = { BLOCK: 0, ROAD: 1, SIDE: 2, GRASS: 3, WATER: 4, SAND: 5, PEAT: 6, YARD: 11, DIRT: 14 };
  const L = window.LUGARES3D = { tiles: [], remove: [], names: [], clear: [], courts: [], walls: [], round: [], globos: [], lights: [], bulbs: [] };
  const P = M.props = M.props || {}; for (const k of ['docks', 'boats', 'parasols', 'pillars', 'chimneys', 'fences']) P[k] = P[k] || [];
  // ---- altas de edificios, en el mismo formato plano del mapa
  let count = 0; { const b = M.buildings; let i = 0; while (i < b.length) { i += 5 + (b[i + 2] - 1) * 2; count++; } L.first = count; }
  function add(name, floors, pts) {
    const q = pts.map(([x, y]) => [Math.round((x + 0.5) * 12), Math.round((y + 0.5) * 12)]);
    M.buildings.push(18, floors, q.length, q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) M.buildings.push(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    M.names.push(name); M.bnames.push(count++, M.names.length - 1); L.tiles.push([pts, T.BLOCK]); L.keep = (L.keep || new Set()).add(name);
  }
  const wing = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w; return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]; };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const strip = (pl, w, t) => { for (let i = 0; i + 3 < pl.length; i += 2) L.tiles.push([wing(pl[i], pl[i + 1], pl[i + 2], pl[i + 3], w), t]); };

  // ================================================================ 1. ESCUELA NACIONAL (Tucumán, Quintana y Costanera)
  // Dos figuras cruzadas, como la leyenda de la escuadra y el compás: la escuadra es una L (alas este y sur) y el compás una V
  // con el vértice al norte. Entre las alas quedan los patios.
  L.remove.push([1325, 500], [1330, 495], [1340, 495]);
  L.tiles.push([[[1293, 497], [1313, 480], [1327, 475], [1345, 483], [1345, 519], [1296, 516]], T.YARD]);
  LM['Escuela Nacional'] = { height: 8.4, storey: 4.2, wall: '#ecdcb8', trim: '#fbf5e4', style: 'escuela', roof: { shape: 'gable', color: '#b5562f', rise: 9 } };
  add('Escuela Nacional', 2, wing(1340.4, 483.5, 1340.4, 515.2, 3.2));   // escuadra: brazo este
  add('Escuela Nacional', 2, wing(1297, 512, 1337, 512, 3.2));           //           brazo sur
  add('Escuela Nacional', 2, wing(1327.6, 477.5, 1301, 507.4, 3));       // compás: pierna oeste
  add('Escuela Nacional', 2, wing(1327.2, 480, 1331.6, 508.6, 3));       //         pierna este
  L.tiles.push([[[1329, 486], [1336.6, 486], [1336.6, 508], [1335, 508]], T.PEAT], [[[1322, 490], [1328, 507], [1308, 507]], T.PEAT]);
  L.courts.push({ x: 1304, y: 493, a: Math.atan2(9, -10.1), l: 13, w: 6.7 });
  L.clear.push([1304, 493, 10], [1325, 498, 22], [1318, 500, 22]);

  // ================================================================ 2. PUNTA SAN SEBASTIÁN
  const SS = [[1339.5, 458.6], [1345, 450.6], [1351, 441.4], [1357, 430.8], [1360.6, 426.6], [1364.4, 425.8], [1367.8, 427.9], [1369, 431.4], [1367.6, 435.6], [1362.6, 444.6], [1356.8, 454.4], [1354.8, 458.6]];
  L.tiles.push([SS, T.PEAT]); L.walls.push(SS); L.sanSebastian = SS; L.clear.push([1360, 434, 15], [1350, 450, 13]);
  L.pergola = [1362.6, 432.6, 4]; L.araucaria = [1352.6, 450.2]; L.pinos = [[1347.6, 455], [1357.4, 447.4], [1349.6, 455.6], [1360.6, 440]];
  L.tiles.push([[[1351, 448.6], [1354.4, 448.6], [1354.4, 452], [1351, 452]], T.GRASS]);
  L.globos.push([1343.6, 456], [1349, 447.6], [1354.8, 437.6], [1359.4, 429.8], [1366.8, 430.4], [1363.6, 440], [1358, 449.8]);

  // ================================================================ 3. USINA, MUELLE DE GAS Y PATAGONIA (Costanera norte)
  // (I) el viejo muelle: pasarela de hierro sobre pilotes que termina en un cabezal
  const MUELLE = [759.4, 873.2, 741, 859.4], CABEZAL = [738.6, 862, 743, 856.2];
  strip(MUELLE, 1, T.PEAT); strip(CABEZAL, 1.2, T.PEAT); L.muelle = [MUELLE, CABEZAL]; P.docks.push(MUELLE, CABEZAL);
  // (II) la cervecería, junto al muelle, con el deck sobre el río
  L.remove.push([775.6, 847], [772.6, 873]);
  L.tiles.push([[[763, 850], [780, 834], [791, 845], [780, 861]], T.GRASS, [T.PEAT, T.BLOCK]]);
  P.parasols = P.parasols.filter(([x, y]) => !(x > 760 && x < 792 && y > 834 && y < 862)); P.pillars = P.pillars.filter(([x, y]) => !(x > 760 && x < 792 && y > 834 && y < 862));
  L.tiles.push([[[755.6, 866], [764, 853.6], [779, 862], [769, 881], [757, 875]], T.PEAT]);
  add('Cerveza Patagonia', 1, wing(767, 875, 773.6, 863.6, 2.9));
  for (const [x, y] of [[762, 860], [765.6, 858], [760, 863.6], [759.4, 868], [763.4, 864], [762.6, 869.6]]) P.parasols.push([x, y, 1.5]);
  L.deck = [[756.6, 866], [764, 855], [768.4, 857.4], [760.4, 874]]; L.clear.push([766, 867, 15]);
  for (let k = 0; k <= 10; k++) L.bulbs.push([757.6 + (764.4 - 757.6) * k / 10, 867 + (856 - 867) * k / 10, 13 - Math.sin(k / 5 * Math.PI) ** 2 * 3], [761.4 + (768.6 - 761.4) * k / 10, 872 + (860 - 872) * k / 10, 13 - Math.sin(k / 5 * Math.PI) ** 2 * 3]);
  L.lights.push([763, 864, 70, 1.5, 1.05, 0.5]);
  // (III) El Mirador — ubicación a confirmar: restaurante sin nombre de OSM, en la esquina con vista al río
  L.remove.push([797, 914.4]); LM['El Mirador'] = { height: 8, storey: 4, wall: '#f1e6cf', trim: '#8a5a34', style: 'vidrio', roof: { shape: 'flat', color: '#a8583a' }, parapet: '#f8f0dc' };
  add('El Mirador', 2, [[793.4, 911], [807, 912.4], [806.6, 918.7], [787.1, 916.8], [785.9, 914.9], [786.9, 910.4]]);
  // (IV) colegio salesiano (Pío XI en OSM): cuerpos de teja alrededor del claustro
  L.remove.push([870, 847]); L.tiles.push([rect(848, 828, 899, 858), T.YARD, [T.BLOCK, 8]]);
  LM['Colegio Pío XI'] = { height: 9, storey: 4.5, wall: '#f0e4c8', trim: '#ffffff', style: 'colonial', roof: { shape: 'hip', color: '#b8583a' } };
  add('Colegio Pío XI', 2, [[851.6, 840.8], [886, 843], [885.7, 848.4], [851.2, 846.2]]); add('Colegio Pío XI', 2, [[851, 851], [885, 853.2], [884.8, 857], [850.8, 854.8]]);
  add('Colegio Pío XI', 2, [[886.8, 837], [896.8, 837.9], [895.2, 856.8], [885.4, 856]]); add('Colegio Pío XI', 2, [[871.8, 829.4], [878.3, 829.9], [877.6, 840.2], [870.8, 839.6]]);
  L.claustro = [[853, 847.4, 884, 849.4], [853, 850, 884, 852]]; L.courts.push({ x: 873.3, y: 863, a: 0.077, l: 13, w: 7 }); L.clear.push([873, 863, 9], [868, 849, 6], [858, 849, 6], [878, 850, 6]);
  // (V) la Usina: sala de máquinas, administración y estación transformadora
  L.remove.push([833.6, 896], [826, 876]);
  LM['Usina de Corrientes'] = { height: 15, storey: 7.5, wall: '#c9b394', trim: '#efe6d2', style: 'moderno', roof: { shape: 'vault', color: '#8e969c' }, parapet: '#d8c8ac' };
  LM['Usina (administración)'] = { height: 7.6, storey: 3.8, wall: '#d8c8aa', trim: '#f4ecd8', style: 'moderno', roof: { shape: 'flat', color: '#9a9488' }, parapet: '#e8dcc4' };
  add('Usina de Corrientes', 4, [[826, 889], [841.2, 889.6], [840.4, 903.4], [825.4, 902.6]]);
  add('Usina (administración)', 2, [[814.6, 872.6], [839.6, 875], [838, 880.2], [814.2, 878.5], [812.4, 875.9]]);
  P.chimneys.push([845.6, 893, 34], [845.6, 899.4, 34]); L.round.push([845.6, 893, 1], [845.6, 899.4, 1]);
  L.subest = [[805, 888], [822.6, 890], [821.6, 906.4], [794.6, 904.2]]; L.tiles.push([L.subest, T.DIRT]); L.walls.push([...L.subest, L.subest[0]]); L.remove.push([801.6, 897.6], [813.4, 893]); L.clear.push([809, 898, 13]);
  L.trafos = [[812, 894], [817.6, 894.6], [811.6, 901], [817.2, 901.6]]; for (const [x, y] of L.trafos) L.round.push([x, y, 1.1]);

  // ================================================================ 4. PUERTO
  L.remove.push([1483, 463], [1498, 461], [1480, 432], [1485, 432], [1472, 468.6], [1483.6, 469.4], [1472, 460]);
  L.tiles.push([[[1470, 456], [1488, 453], [1513, 455], [1512, 474], [1489, 473.6], [1470, 470.6]], T.PEAT, [T.BLOCK, 8, T.YARD, T.GRASS]]); L.clear.push([1491, 463, 24]);
  // (II) una planta con locales y la terraza gastronómica arriba
  LM['Paseo del Puerto'] = { height: 5, storey: 5, wall: '#f2ede2', trim: '#d8452e', style: 'moderno', roof: { shape: 'flat', color: '#b98a5c' } };
  add('Paseo del Puerto', 1, [[1476.9, 466.2], [1488.8, 466.9], [1489.2, 459], [1477.4, 458.2]]); L.terraza = [1477.6, 458.8, 1488.4, 466.2];
  // (I) dársena de colectivos, con el techo largo paralelo a la avenida
  LM['Terminal del Puerto (techo)'] = { base: 4.6, height: 5.6, storey: 1, wall: '#f4f4f0', trim: '#1f7a4c', style: 'canopy', roof: { shape: 'flat', color: '#dfe3e2' } };
  add('Terminal del Puerto (techo)', 1, [[1491, 468.4], [1511.6, 470.4], [1511.3, 473.4], [1490.7, 471.4]]); L.tiles.push([[[1490, 467.8], [1512.4, 469.8], [1512, 474], [1489.8, 472]], T.PEAT]);
  L.terminal = { x: 1501 * 12, y: 471 * 12, cols: [] }; for (let k = 0; k < 6; k++) { const c = [1492.6 + k * 3.5, 469.9 + k * 0.34]; L.terminal.cols.push(c); L.round.push([c[0], c[1], 0.35]); }
  // (III) flotantes: el teatro y un restaurante, amarrados con pasarelas
  LM['Centro Cultural Flotante "Siete Corrientes"'] = { height: 7.5, storey: 3.75, wall: '#e9eef2', trim: '#2a6a9a', style: 'paneles', roof: { shape: 'vault', color: '#c8432e' } };
  LM['Flotante gastronómico'] = { height: 4.4, storey: 4.4, wall: '#f4efe2', trim: '#1f7a4c', style: 'vidrio', roof: { shape: 'flat', color: '#c09a6a' } };
  add('Flotante gastronómico', 1, [[1479.8, 430.6], [1490.4, 432], [1490, 434.6], [1479.4, 433.2]]);
  const PM = [1468.5, 442.7, 1498.2, 447.2, 1511, 451.4]; strip(PM, 0.9, T.PEAT); P.docks.push(PM);
  for (const g of [[1470.4, 443, 1470, 456], [1500, 447.8, 1498.6, 456], [1485, 445.2, 1485.6, 434.6], [1503.6, 449, 1505, 438.6]]) { strip(g, 0.8, T.PEAT); P.docks.push(g); }
  L.cascos = [[[1478, 429.2], [1491.8, 431], [1491.2, 436], [1477.4, 434.2]], [[1493.4, 429], [1518.6, 435.8], [1517, 442.4], [1492.2, 436]]];
  P.boats.push([1474, 446.6, 0.15, 6], [1478, 447.4, 0.15, 6], [1490, 449.4, 0.15, 6], [1522, 441, 1.3, 7], [1525.6, 443, 1.3, 6], [1474, 438, 0.2, 8], [1512, 446, 0.4, 6]);
  LM['Guardería náutica'] = { height: 8, storey: 4, wall: '#dfe6ea', trim: '#3a6a9a', style: 'paneles', roof: { shape: 'vault', color: '#7d93a4' } };
  L.names.push([1533, 456, 'Guardería náutica']); L.lights.push([1484, 432, 60, 1.4, 1, 0.55], [1505, 436, 80, 1.5, 0.9, 0.7], [1501, 471, 84, 1.5, 1.35, 1.1], [1483, 462, 60, 1.4, 1, 0.5]);
  L.globos.push([1472, 457.4], [1491.4, 456.6], [1509, 457.4], [1491.2, 464.4]);

  // ================================================================ 5. CLUB DE REGATAS
  L.courts.push({ x: 1828.6, y: 325.4, a: -0.69, l: 13, w: 7, river: 1 }); L.clear.push([1828.6, 325.4, 10]); L.playon = [1828.6, 325.4];
  L.tiles.push([wing(1822.6, 330.4, 1834.6, 320.4, 4.4), T.PEAT]);
  strip([1810.6, 313.8, 1812.2, 309, 1809.4, 305], 0.8, T.PEAT); strip([1809.4, 304.6, 1820.4, 302.4], 0.8, T.PEAT); P.docks.push([1810.6, 313.8, 1812.2, 309, 1809.4, 304.6, 1820.4, 302.4]);
  L.piletas = [[1803.4, 303.6, 7, 4], [1803.4, 309.6, 7, 4]];
  for (let k = 0; k < 12; k++) P.parasols.push([1822 + k * 2.7, 308 + (k % 3) * 2.4, 1.3]);
  P.boats.push([1795, 312, 0.5, 6], [1792, 317, 0.5, 6], [1788, 322, 0.7, 6]);
  LM['Guardería de Regatas'] = { height: 6, storey: 3, wall: '#e4e0d4', trim: '#b8342c', style: 'paneles', roof: { shape: 'gable', color: '#8a9298' } }; L.names.push([1813, 332.6, 'Guardería de Regatas']);

  // ================================================================ 6. CRASH POOL BAR (Córdoba 1461; vereda impar)
  LM['Crash Pool Bar'] = { height: 6.4, storey: 6.4, wall: '#24222e', trim: '#e8364a', style: 'moderno', roof: { shape: 'flat', color: '#3a3844' }, parapet: '#e8364a' };
  L.names.push([1617.6, 1082.6, 'Crash Pool Bar', 14]);
  LM['Viva Fit House Gym'] = { height: 9, storey: 4.5, wall: '#2c3038', trim: '#8ad030', style: 'vidrio', roof: { shape: 'flat', color: '#4a4e56' }, parapet: '#8ad030' };
  M.poi.patagonia = [779, 872]; // la puerta, del lado de la Costanera

  // ---------------------------------------------------------------- piso: canchas de básquet y deck
  L.ground = function (g, cxp, cyp, size) {
    for (const c of L.courts) {
      const x = (c.x + 0.5) * 12 - cxp, y = (c.y + 0.5) * 12 - cyp, l = c.l * 6, w = c.w * 6; if (x < -l - 20 || y < -l - 20 || x > size + l + 20 || y > size + l + 20) continue;
      g.save(); g.translate(x, y); g.rotate(c.a); g.fillStyle = '#8f9498'; g.fillRect(-l - 6, -w - 6, 2 * l + 12, 2 * w + 12); g.fillStyle = c.river ? '#2f6fae' : '#3b7d58'; g.fillRect(-l, -w, 2 * l, 2 * w);
      g.fillStyle = c.river ? '#c8452e' : '#b5653c'; for (const s of [-1, 1]) g.fillRect(s < 0 ? -l : l - 31, -13, 31, 26);
      g.strokeStyle = '#f4f4ee'; g.lineWidth = 1.1; g.strokeRect(-l, -w, 2 * l, 2 * w); g.beginPath(); g.moveTo(0, -w); g.lineTo(0, w); g.stroke(); g.beginPath(); g.arc(0, 0, 9.6, 0, 7); g.stroke();
      for (const s of [-1, 1]) { g.strokeRect(s < 0 ? -l : l - 31, -13, 31, 26); g.beginPath(); g.arc(s * (l - 31), 0, 9.6, 0, 7); g.stroke(); g.beginPath(); g.arc(s * (l - 8), 0, Math.min(36, w - 2), s < 0 ? -1.45 : Math.PI - 1.45, s < 0 ? 1.45 : Math.PI + 1.45); g.stroke(); }
      g.restore();
    }
    if (L.deck) { const X = q => (q[0] + 0.5) * 12 - cxp, Y = q => (q[1] + 0.5) * 12 - cyp; if (X(L.deck[0]) > -200 && X(L.deck[0]) < size + 200 && Y(L.deck[0]) > -260 && Y(L.deck[0]) < size + 260) {
      g.save(); g.beginPath(); L.deck.forEach((q, i) => i ? g.lineTo(X(q), Y(q)) : g.moveTo(X(q), Y(q))); g.closePath(); g.fillStyle = '#9a6a40'; g.fill(); g.clip(); g.strokeStyle = 'rgba(60,34,16,.55)'; g.lineWidth = 0.7;
      for (let k = -40; k < 60; k++) { g.beginPath(); g.moveTo(X(L.deck[0]) + k * 4, Y(L.deck[0]) - 200); g.lineTo(X(L.deck[0]) + k * 4 + 150, Y(L.deck[0]) + 120); g.stroke(); } g.restore(); } }
  };

  // ---------------------------------------------------------------- volumen: lo que no entra en una ficha de landmarks.js
  // A: herramientas de render3d.js { obox, prism8, quad4, rgb, mul, g (geometría), px }
  L.build3d = function (A) {
    const { obox, prism8, quad4, rgb, mul, g } = A, X = t => (t + 0.5) * 12, white = rgb('#f4f4ef'), iron = rgb('#4a4e55'), rust = rgb('#8a5038');
    const bar = (x0, y0, x1, y1, w, z0, z1, c) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1; obox(g, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / l, (y1 - y0) / l, l / 2, w, z0, z1, c, mul(c, 0.8)); };
    const post = (x, y, r, z, c) => obox(g, x, y, 1, 0, r, r, 0, z, c, mul(c, 0.8));
    const rail = (pts, c, h) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); bar(a[0], a[1], b[0], b[1], 0.35, h - 0.7, h, c); bar(a[0], a[1], b[0], b[1], 0.25, h * 0.5, h * 0.5 + 0.4, c); for (let d = 0; d < l; d += 9) post(a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, 0.4, h, c); } };
    // San Sebastián: muralla con pilastras, escalones hacia el río y baranda blanca
    { const S = L.sanSebastian.map(([x, y]) => [X(x), X(y)]), brick = rgb('#a85a42'), stone = rgb('#c08a6c'), cx = X(1358), cy = X(442);
      for (let i = 0; i + 1 < S.length; i++) {
        const [a, b] = [S[i], S[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; if (((a[0] + b[0]) / 2 - cx) * nx + ((a[1] + b[1]) / 2 - cy) * ny < 0) { nx = -nx; ny = -ny; }
        for (let k = 0; k < 3; k++) { const o = 4 + k * 5; bar(a[0] + nx * o, a[1] + ny * o, b[0] + nx * o, b[1] + ny * o, 2.7, 0, 3.6 - k * 1.2, mul(stone, 1 - k * 0.07)); }
        bar(a[0], a[1], b[0], b[1], 1.6, 0, 5, brick); post(a[0], a[1], 2.4, 7.4, brick);
      }
      rail(S, white, 8.6);
      const [px, py, pr] = L.pergola, x = X(px), y = X(py), r = pr * 12; prism8(g, x, y, r + 5, 0, 0.9, rgb('#d9d2c4'), rgb('#b8b0a0'));
      const C = []; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; C.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); prism8(g, C[k][0], C[k][1], 1.6, 0, 14, white, white); }
      for (let k = 0; k < 10; k++) { const a = C[k], b = C[(k + 1) % 10]; bar(a[0], a[1], b[0], b[1], 1.5, 14, 16, white); bar(a[0], a[1], x + (a[0] - x) * 0.45, y + (a[1] - y) * 0.45, 0.8, 16, 17.2, white); }
      const tree = (tx, ty, h, tiers, rad, c) => { const x = X(tx), y = X(ty); prism8(g, x, y, 1.5, 0, h, rgb('#6a4a34'), rgb('#6a4a34')); for (let k = 0; k < tiers; k++) { const u = k / tiers, z = h * (0.28 + 0.72 * u), r = rad * (1 - u * 0.82); prism8(g, x, y, r, z, z + h * 0.035, mul(c, 1.1 - u * 0.1), c); prism8(g, x, y, r * 0.6, z + h * 0.035, z + h * 0.075, c, mul(c, 0.9)); } };
      tree(...L.araucaria, 76, 10, 17, rgb('#2f6a3c')); for (const [px2, py2] of L.pinos) tree(px2, py2, 36, 7, 11, rgb('#3d7a3a')); }
    // muelle de la usina: pilotes, vigas y barandas de hierro oxidado
    for (const m of L.muelle) { const [x0, y0, x1, y1] = m.map(X), l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l; bar(x0, y0, x1, y1, 13, 2.6, 3.8, rgb('#7c6a5c')); for (const s of [-1, 1]) { const q = [[x0 - uy * 13 * s, y0 + ux * 13 * s], [x1 - uy * 13 * s, y1 + ux * 13 * s]]; rail(q, rust, 10); for (let d = 0; d < l; d += 34) post(q[0][0] + ux * d, q[0][1] + uy * d, 1.5, 4, rust); } }
    { const [x, y] = [X(740.8), X(859.2)]; post(x - 6, y, 1.2, 40, rust); post(x + 6, y, 1.2, 40, rust); bar(x - 6, y, x + 6, y, 1, 38, 40, rust); bar(x, y, x - 26, y - 20, 1, 36, 38, rust); }
    // Patagonia: postes de las guirnaldas y baranda del deck
    for (const [x, y] of [[757.6, 867], [764.4, 856], [761.4, 872], [768.6, 860]]) post(X(x), X(y), 0.7, 14, rgb('#5a3a24')); rail([[757, 874], [756, 866], [764, 854.4]].map(([x, y]) => [X(x), X(y)]), rgb('#6a4428'), 6);
    // claustro del colegio
    for (const [x0, y0, x1, y1] of L.claustro) { const a = X(x0), b = X(y0), c = X(x1), d = X(y1), l = Math.hypot(c - a, d - b); for (let k = 0; k <= l; k += 15) prism8(g, a + (c - a) * k / l, b + (d - b) * k / l, 1.2, 0, 11, white, white); bar(a, b, c, d, 1.8, 11, 12.6, rgb('#b8583a')); }
    // estación transformadora: cerco, transformadores con aisladores y pórticos
    { const S = [...L.subest, L.subest[0]].map(([x, y]) => [X(x), X(y)]); rail(S, rgb('#9aa0a6'), 9);
      for (const [tx, ty] of L.trafos) { const x = X(tx), y = X(ty); obox(g, x, y, 1, 0.1, 9, 6, 0, 9, rgb('#8f9a94'), rgb('#75807a')); for (const s of [-1, 1]) obox(g, x, y + s * 8, 1, 0, 7, 1.2, 1, 8, rgb('#6f7a74'), rgb('#5f6a64')); for (let k = -1; k <= 1; k++) prism8(g, x + k * 5, y, 1.1, 9, 15, rgb('#8a4a34'), rgb('#8a4a34')); }
      for (const yy of [891.6, 898, 904]) { const a = [X(807.6), X(yy)], b = [X(820.6), X(yy)]; post(a[0], a[1], 1.1, 30, iron); post(b[0], b[1], 1.1, 30, iron); bar(a[0], a[1], b[0], b[1], 1.1, 28, 30, iron); for (let k = 1; k < 6; k++) prism8(g, a[0] + (b[0] - a[0]) * k / 6, a[1], 0.8, 24, 28, rgb('#8a4a34'), rgb('#8a4a34')); } }
    // puerto: columnas de la terminal, terraza y cascos de los flotantes
    for (const [x, y] of L.terminal.cols) post(X(x), X(y), 1.2, 15.4, white);
    { const [x0, y0, x1, y1] = L.terraza.map(X), z = 16.7, add = (x, y, c) => { prismUp(x, y, 0.4, z, z + 8, iron); prism8(g, x, y, 8, z + 8, z + 9.2, c, mul(c, 0.8)); prism8(g, x, y, 4, z + 9.2, z + 10.2, c, c); }, prismUp = (x, y, r, a, b, c) => prism8(g, x, y, r, a, b, c, c);
      for (const [a, b] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) bar(a[0], a[1], b[0], b[1], 0.4, z + 3.4, z + 4, white);
      const cols = ['#e2452e', '#f4c542', '#2a7ac0', '#2f9a55'].map(rgb); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) add(x0 + 18 + i * 31, y0 + 24 + j * 40, cols[(i + j) % 4]); }
    for (const H of L.cascos) { const q = H.map(([x, y]) => [X(x), X(y)]), steel = rgb('#2a4a66'); quad4(g, [...q[0], 3.2], [...q[1], 3.2], [...q[2], 3.2], [...q[3], 3.2], rgb('#a07a52')); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; bar(a[0], a[1], b[0], b[1], 1.6, 0, 3.8, steel); rail([a, b], white, 7.4); } }
    // Regatas: piletas flotantes
    for (const [x, y, w, h] of L.piletas) { const a = X(x), b = X(y), W = w * 6, H2 = h * 6; obox(g, a, b, 1, 0, W + 5, H2 + 5, 0, 2.2, rgb('#e8e4da'), rgb('#b8b4aa')); obox(g, a, b, 1, 0, W, H2, 2.2, 2.5, rgb('#4fc3e8'), rgb('#4fc3e8')); for (let k = 1; k < 4; k++) bar(a - W, b - H2 + k * H2 / 2, a + W, b - H2 + k * H2 / 2, 0.3, 2.5, 2.9, rgb('#e2452e')); }
    // aros de básquet
    for (const c of L.courts) for (const s of [-1, 1]) { const ux = Math.cos(c.a) * s, uy = Math.sin(c.a) * s, x = X(c.x) + ux * (c.l * 6 + 2), y = X(c.y) + uy * (c.l * 6 + 2); post(x, y, 0.9, 13, iron); obox(g, x - ux * 5, y - uy * 5, -uy, ux, 5, 0.4, 10.4, 15, white, white); prism8(g, x - ux * 8, y - uy * 8, 2, 11.2, 11.6, rgb('#f06a20'), rgb('#f06a20')); bar(x, y, x - ux * 5, y - uy * 5, 0.4, 12, 12.8, iron); }
  };
  // de noche: guirnaldas, neón del pool y reflejos. F: { halo, addLight, K (0..1), warm, neon }
  L.frame = function (F) {
    const X = t => (t + 0.5) * 12; if (F.K < 0.1) return;
    for (const [x, y, z] of L.bulbs) if (F.vis(X(x), X(y))) F.halo(X(x), X(y), z, 3.2, F.warm, 0.8 * F.K);
    for (const [x, y, r, a, b, c] of L.lights) if (F.vis(X(x), X(y))) F.addLight(X(x), X(y), 0, r * 1.6, a, b, c, 0, 1, 0, 1, 40);
    if (L.crash && F.vis(L.crash.x, L.crash.y)) { F.addLight(L.crash.x, L.crash.y, 0, 90, 2.2, 0.45, 0.8, 0, 1, 0, 1, 34); F.halo(L.crash.x, L.crash.y, 17, 13, F.neon, 0.8 * F.K); }
  };
})();
