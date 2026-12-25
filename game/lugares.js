// CHIPA CITY — lugares armados a mano sobre el mapa generado: Escuela Nacional, Punta San Sebastián, Usina y Patagonia,
// Puerto, Club de Regatas y Crash Pool Bar. Se carga después de map.js y landmarks.js y antes de game.js.
// Las formas están calcadas de las capturas satelitales de referencia, encajadas sobre las calles de OpenStreetMap
// (coordenadas en tiles de 2,25 m, las del mapa original). Si el mapa se corre, MAPDATA.despl = [dx, dy] las corre a todas.
(function () {
  'use strict';
  const M = window.MAPDATA, LM = window.LANDMARKS = window.LANDMARKS || {}; if (!M) return;
  const T = { BLOCK: 0, ROAD: 1, SIDE: 2, GRASS: 3, WATER: 4, SAND: 5, PEAT: 6, YARD: 11, DIRT: 14 };
  const L = window.LUGARES3D = { tiles: [], remove: [], names: [], clear: [], courts: [], walls: [], round: [], globos: [], lights: [], bulbs: [], zonas: [], defensas: [], decks: [], carteles: [], pergolas: [], arboles: [] };
  L.remove.push([508.5, 828.8], [472.1, 868.7], [415.5, 824.7], [688.4, 424.4]); // las defensas del puente, que venían como casas
  const P = M.props = M.props || {}; for (const k of ['docks', 'boats', 'parasols', 'pillars', 'chimneys', 'fences']) P[k] = P[k] || [];
  const [DX, DY] = M.despl || [0, 0], N = { docks: [], boats: [], parasols: [], fences: [] }; // N: lo que se agrega acá, en coordenadas del mapa original
  // ---- altas de edificios, en el mismo formato plano del mapa
  let count = 0; { const b = M.buildings; let i = 0; while (i < b.length) { i += 5 + (b[i + 2] - 1) * 2; count++; } L.first = count; }
  function add(name, floors, pts) {
    const q = pts.map(([x, y]) => [Math.round((x + DX + 0.5) * 12), Math.round((y + DY + 0.5) * 12)]);
    M.buildings.push(18, floors, q.length, q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) M.buildings.push(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    if (name) { M.names.push(name); M.bnames.push(count, M.names.length - 1); } count++; L.tiles.push([pts, T.BLOCK]);
  }
  const wing = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w; return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]; };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const caja = (cx, cy, a, l, w) => { const u = Math.cos(a), v = Math.sin(a); return wing(cx - u * l / 2, cy - v * l / 2, cx + u * l / 2, cy + v * l / 2, w / 2); };
  const strip = (pl, w, t) => { for (let i = 0; i + 3 < pl.length; i += 2) L.tiles.push([wing(pl[i], pl[i + 1], pl[i + 2], pl[i + 3], w), t]); };

  // ================================================================ 1. ESCUELA NACIONAL (Tucumán, Quintana y Costanera)
  // La planta del "enigma": una nave larga en diagonal (el compás) cruzada por otra a escuadra, cerradas por las alas este y sur.
  // Entre las alas quedan dos patios de baldosa roja; afuera, del lado de la Costanera, el playón y el pabellón con terraza.
  L.remove.push([1325, 500], [1330, 495], [1340, 495], [1339.7, 479]);
  {
    const s = (x, y) => [x + 1.5, y + 0.6], S = l => l.map(p => s(...p)), teja = (rise, color) => ({ shape: 'gable', color: color || '#8a4a38', rise, tex: 'teja' });
    const W = { height: 6.2, storey: 6.2, wall: '#ddd0b2', trim: '#f4eedd', style: 'escuela' };
    LM['Escuela Nacional'] = { ...W, roof: teja(12) }; LM['Escuela Nacional (ala sur)'] = { ...W, roof: teja(11, '#a8603f') };
    LM['Escuela Nacional (cabecera)'] = { ...W, height: 7.4, roof: { shape: 'hip', color: '#935643', rise: 13, tex: 'teja' } };
    LM['Escuela Nacional (pabellón)'] = { ...W, height: 9.5, storey: 4.7, roof: { shape: 'hip', color: '#7d4636', rise: 12, tex: 'teja' } };
    LM['Escuela Nacional (terraza)'] = { ...W, height: 5.2, storey: 5.2, roof: { shape: 'flat', color: '#d8d4c8' }, parapet: '#efeade' };
    const ala = (n, x0, y0, x1, y1, w) => add(n, 2, wing(...s(x0, y0), ...s(x1, y1), w)), cab = (n, x, y, a, l, w) => add(n, 2, caja(...s(x, y), a, l, w));
    L.tiles.push([S([[1293, 497], [1311, 480], [1327, 470], [1340, 471], [1343, 484], [1343, 516], [1296, 514]]), T.YARD]);
    ala('Escuela Nacional', 1331, 476.3, 1308.4, 502.7, 3.1);            // la nave diagonal
    ala('Escuela Nacional', 1320.8, 494, 1331.6, 502.4, 2.7);            // el brazo a escuadra
    ala('Escuela Nacional', 1337.4, 476.6, 1337.8, 500.6, 2.7);          // ala este (Quintana)
    ala('Escuela Nacional', 1337.4, 500, 1325.6, 510.4, 3);              // el quiebre del sudeste
    ala('Escuela Nacional (ala sur)', 1307, 510.5, 1327.6, 510.5, 2.7);  // ala sur (Tucumán)
    cab('Escuela Nacional (cabecera)', 1303.8, 509, 1.45, 9.4, 7.6); cab('Escuela Nacional (cabecera)', 1305.6, 497.8, -0.86, 5.6, 5.4);
    cab('Escuela Nacional (cabecera)', 1323.2, 477.4, 0.68, 5.4, 5); cab('Escuela Nacional (cabecera)', 1334.4, 474.6, 0.3, 9.4, 4.8);
    cab('Escuela Nacional (cabecera)', 1338.6, 506.6, -0.6, 7.4, 5); cab('Escuela Nacional (cabecera)', 1335, 512.6, -0.7, 6, 5);
    cab('Escuela Nacional (terraza)', 1312.4, 486.6, 0.66, 12.4, 7.8); cab('Escuela Nacional (pabellón)', 1312, 486.4, 0.66, 9.6, 5.6);
    L.tiles.push([S([[1322.6, 491.5], [1329.6, 484.7], [1334.7, 489.4], [1334.7, 497.3], [1331.8, 499.8]]), T.PEAT, [T.YARD, T.GRASS]], [S([[1312.4, 503.4], [1318.8, 495.8], [1329.6, 504.4], [1326, 507.6], [1315.6, 508]]), T.PEAT, [T.YARD, T.GRASS]],
      [S([[1294.6, 495.6], [1306, 485.6], [1314.6, 492.8], [1309.6, 499.8], [1304.6, 494.8], [1299.8, 499.4]]), T.PEAT, [T.YARD, T.GRASS]], [S([[1332.4, 514.8], [1340.4, 502.8], [1344.4, 504], [1344.6, 514.4], [1340, 516.6]]), T.SIDE, [T.YARD, T.GRASS]]);
    L.courts.push({ x: 1304.6, y: 492.6, a: -0.73, l: 11, w: 6, rojo: 1 }); L.clear.push([1305, 493, 8], [1330, 493, 8], [1321, 502.6, 8], [1342, 510, 6]);
    for (const [a, b, c, d] of [[1294, 495.4, 1311.4, 480], [1311.4, 480, 1326.6, 471.4], [1326.6, 471.4, 1340.4, 470.6], [1342.6, 473.6, 1342.6, 500]]) N.fences.push([...s(a, b), ...s(c, d), 'rail']);
    L.carteles.push({ x: 1341, y: 515.6, a: 0, w: 62, z: 7, h: 11, t: 'ESCUELA NACIONAL', bg: '#f4eedd', fg: '#5a3a2a' });
  }

  // ================================================================ 2. PUNTA SAN SEBASTIÁN
  // La muralla de ladrillo entra al río: del lado oeste el agua pega contra el muro, del este queda una playita con yuyos.
  const SS = [[1338.2, 458.8], [1343.6, 451], [1349.4, 441.8], [1354.8, 431.8], [1357.6, 427.6], [1361.2, 425.4], [1365, 425.6], [1367.8, 428], [1368.4, 432], [1366.4, 437.4], [1361, 447.4], [1355.6, 458.6]];
  L.tiles.push([[[1328, 455.6], [1337, 450], [1345, 438], [1351, 426], [1357, 419], [1374, 419], [1377, 432], [1369, 435], [1361, 435], [1337.4, 459]], T.WATER, [T.GRASS, T.PATH, T.YARD, T.SAND, T.DIRT]]);
  L.tiles.push([SS, T.SIDE]); L.zonas.push([[1336, 459], [1355, 422], [1377, 420], [1372, 440], [1357, 459]]);
  L.tiles.push([[[1355.6, 432.4], [1362.6, 436.4], [1356.6, 447.4], [1349.6, 443]], T.GRASS, [T.SIDE]], [[[1349, 446.6], [1355.4, 450.6], [1352.4, 456.6], [1343.6, 456]], T.GRASS, [T.SIDE]]);
  L.defensas.push({ R: SS, alto: 1.5, dentro: [1358, 440] }); L.clear.push([1361, 431, 7], [1349, 450, 9], [1357, 440, 9]);
  L.pergolas.push([1358, 429.4, 1364.6, 433.4, 2.2], [1350.6, 443.6, 1357.4, 447.6, 2]);
  L.arboles.push(['araucaria', 1354.4, 441.2, 120], ['araucaria', 1347.4, 453.6, 90], ['pino', 1358.6, 435.6, 46], ['pino', 1352, 451, 40], ['pino', 1357, 438.6, 36], ['pino', 1350.8, 454.6, 34]);

  // ================================================================ 3. USINA, MUELLE DE GAS, PATAGONIA Y EL MIRADOR (Costanera norte)
  // (I) el muelle de descarga de combustible: pasarela de hierro reticulado, una plataforma a mitad de camino y el cabezal de hormigón
  L.remove.push([775.6, 847], [772.6, 873], [801.5, 846.5]); L.zonas.push([[752, 846], [772, 836], [796, 838], [808, 846], [808, 862], [797, 882], [770, 880], [752, 872]]);
  L.muelle = { eje: [771, 872.6, 746.4, 854.2], cabezal: [745.4, 854.4, 7.2, 4], medio: [756.4, 863.2, 6.4, 2.6] };
  strip(L.muelle.eje, 0.9, T.SIDE); { const [a, b, c, d] = L.muelle.eje, u = Math.atan2(d - b, c - a) + Math.PI / 2; for (const q of [L.muelle.cabezal, L.muelle.medio]) L.tiles.push([caja(q[0], q[1], u, q[2], q[3]), T.SIDE]); }
  // plaza seca entre la avenida y los bares
  L.tiles.push([[[763, 850], [780, 834], [800, 838], [800, 852], [780, 861]], T.GRASS, [T.PEAT, T.BLOCK]]);
  for (const k of ['parasols', 'pillars']) P[k] = P[k].filter(([x, y]) => !(x - DX > 760 && x - DX < 792 && y - DY > 834 && y - DY < 862)); // la terraza vieja
  L.tiles.push([[[781.6, 853.8], [799, 852], [798.4, 860], [792, 871], [787, 881], [777, 878], [780, 866]], T.SIDE, [T.GRASS, T.YARD, T.PATH]], [[[784.4, 859], [789.4, 859.6], [787, 865], [783.4, 863.6]], T.GRASS, [T.SIDE]], [[[783.4, 868], [788, 869.6], [785.4, 875.6], [781.4, 873.6]], T.GRASS, [T.SIDE]]);
  L.clear.push([786, 866, 9], [774, 854, 10], [797, 849, 7], [788, 855, 5], [745.4, 854.4, 6], [751, 858.6, 5], [756.4, 863.2, 6], [763, 867, 4]);
  // (II) la cervecería: el local blanco y los decks de madera sobre la barranca, con las guirnaldas
  LM['Cerveza Patagonia'] = { height: 5, storey: 5, wall: '#4a3526', trim: '#e8c070', style: 'vidrio', roof: { shape: 'flat', color: '#d9d8d2' }, parapet: '#efeee8' };
  add('Cerveza Patagonia', 1, wing(777.9, 859, 781, 852, 1.9));
  L.deck = [[765, 852.6], [772.6, 847.6], [779.4, 850], [776.4, 858.6], [769, 859.4]]; L.tiles.push([L.deck, T.SIDE]); L.decks.push({ p: L.deck, c: '#83705c', a: 0.4 });
  L.vela = [[771.4, 850.6], [777.6, 847.6], [778.4, 851.4]];
  for (const [x, y] of [[768.4, 854.4], [771.4, 855.8], [770, 857.8], [773.6, 857.4], [774.4, 853.6]]) N.parasols.push([x, y, 1.4]);
  for (let k = 0; k <= 10; k++) { const t = k / 10, c = Math.sin(t * 2 * Math.PI) ** 2 * 3; L.bulbs.push([766 + 11 * t, 853 + 5.2 * t, 13 - c], [771.6 + 5.4 * t, 849.4 + 8.6 * t, 13 - c], [767 + 11 * t, 857.6 - 6.6 * t, 13 - c]); }
  L.lights.push([772, 854, 70, 1.5, 1.05, 0.5]); L.carteles.push({ x: 779, y: 859.6, a: 0.05, w: 38, z: 15, h: 9, t: 'PATAGONIA', bg: '#1f2a26', fg: '#e8c070' });
  // (III) El Mirador, pegado a la cervecería: salón vidriado de techo gris y la terraza con sombrillas
  LM['El Mirador'] = { height: 5.6, storey: 5.6, wall: '#cfd6d8', trim: '#f4f2ea', style: 'vidrio', roof: { shape: 'flat', color: '#86888a' }, parapet: '#e4e2da' };
  add('El Mirador', 1, [[780.8, 847.8], [791.4, 846], [792, 851.6], [783, 853.2]]);
  L.tiles.push([[[792.4, 843], [802, 845.4], [801, 853.6], [792.4, 852.4]], T.SIDE]); for (const [x, y] of [[794.8, 846.4], [798, 847.4], [795, 849.8], [798.4, 850.8]]) N.parasols.push([x, y, 1.5]);
  L.lights.push([795, 849, 60, 1.3, 1.1, 0.7]); L.carteles.push({ x: 787.4, y: 853.1, a: -0.17, w: 46, z: 17, h: 10, t: 'EL MIRADOR', bg: '#f4f2ea', fg: '#2a4a5a' });
  // la playita al sur del muelle
  L.tiles.push([[[760, 868], [769, 875], [764, 885], [756, 898], [750, 912], [726, 922], [733, 903], [745, 880]], T.SAND, [T.GRASS, T.YARD, T.PATH]]);
  // (IV) Colegio Pío XI: el claustro chico adelante, el cuerpo de tejas, la capilla y el gimnasio de chapa
  L.remove.push([870, 847]); L.tiles.push([rect(848, 828, 899, 858), T.YARD, [T.BLOCK, 8]]);
  { const w = { height: 8, storey: 4, wall: '#e6dabd', trim: '#f8f4e8', style: 'colonial' };
    LM['Colegio Pío XI'] = { ...w, roof: { shape: 'hip', color: '#b8623f', rise: 18, tex: 'teja' } }; LM['Colegio Pío XI (capilla)'] = { ...w, height: 7, roof: { shape: 'gable', color: '#9a4238', tex: 'teja' } };
    LM['Colegio Pío XI (gimnasio)'] = { height: 9, storey: 4.5, wall: '#c9ccd0', trim: '#e8eaec', style: 'paneles', roof: { shape: 'gable', color: '#a4a9b0', rise: 9, tex: 'chapa' } }; }
  add('Colegio Pío XI', 2, [[862, 840.6], [885, 842.2], [884, 854.6], [861.2, 852.6]]); add('Colegio Pío XI (gimnasio)', 2, [[885.8, 837.6], [897, 838.6], [895.6, 856.8], [884.4, 855.6]]);
  add('Colegio Pío XI (capilla)', 1, [[872.4, 830.6], [878.8, 831.2], [878, 841], [871.6, 840.4]]);
  for (const q of [[851.4, 841.2, 861.6, 841.9, 1.4], [851, 849.6, 861.2, 850.4, 1.4]]) add('Colegio Pío XI', 2, wing(...q)); add('Colegio Pío XI', 2, wing(852.6, 842.6, 852.2, 848.6, 1.4));
  L.claustro = [[854, 843.6, 861, 844.1], [853.8, 847.7, 860.8, 848.2]]; L.courts.push({ x: 872, y: 863.4, a: 0.08, l: 13, w: 7, gris: 1 }); L.clear.push([872, 863, 9], [857, 846, 5]);
  L.carteles.push({ x: 866, y: 853.4, a: 0.085, w: 70, z: 20, h: 10, t: 'COLEGIO PÍO XI', bg: '#f8f4e8', fg: '#8a3a2a' });
  // (V) la Usina: dos naves de ladrillo con linterna en la cumbrera, el cuerpo largo sobre Edison y la estación transformadora
  L.remove.push([833.6, 896], [826, 876]);
  { const w = { height: 13, storey: 6.5, wall: '#a87a5e', trim: '#d8c8aa', style: 'ladrillo' }; LM['Usina de Corrientes'] = { ...w, roof: { shape: 'gable', color: '#74433b', tex: 'chapa' } };
    LM['Usina (administración)'] = { ...w, height: 7, storey: 3.5, wall: '#cdbb98', roof: { shape: 'gable', color: '#7d4a40', tex: 'chapa' } }; LM['Usina (depósito)'] = { ...w, height: 6, storey: 3, wall: '#c4bba6', roof: { shape: 'flat', color: '#aaa89f' } };
    LM['Usina (taller)'] = { ...w, height: 8, storey: 4, roof: { shape: 'gable', color: '#86705c', tex: 'chapa' } }; }
  add('Usina de Corrientes', 4, [[827, 889.2], [842, 890.1], [841.7, 895.8], [826.7, 895]]); add('Usina de Corrientes', 4, [[826.5, 896.4], [841.6, 897.2], [841.2, 903], [826.1, 902.2]]);
  L.linternas = [[829, 892.2, 840, 892.9], [828.6, 899.3, 839.6, 900]];
  add('Usina (administración)', 2, [[813.6, 872.8], [830, 874], [829.4, 879.6], [813.4, 878.4]]); add('Usina (depósito)', 1, [[830.4, 874.2], [840, 875], [839.4, 880.4], [829.8, 879.6]]);
  L.names.push([849.6, 881, 'Usina (taller)']); L.tanque = [847, 907.4, 1.6]; L.round.push(L.tanque);
  L.subest = [[797, 897], [808, 886], [824.6, 887.6], [824, 904.4], [795, 903]]; L.tiles.push([L.subest, T.DIRT]); L.walls.push([...L.subest, L.subest[0]]); L.remove.push([801.6, 897.6], [813.4, 893]); L.clear.push([809, 896, 13]);
  L.trafos = [[811.4, 891.4], [816, 891.8], [812.4, 895], [817, 895.4]]; for (const [x, y] of L.trafos) L.round.push([x, y, 1.1]);
  L.porticos = [[806, 898, 821.6, 899.2], [806, 901.2, 821.4, 902.4], [809, 888.6, 821.6, 889.6]];
  L.carteles.push({ x: 834, y: 903.2, a: 0.05, w: 46, z: 40, h: 14, t: 'USINA', bg: '#d8c8aa', fg: '#4a2a22' });

  // ================================================================ 4. PUERTO
  // La captura está girada unos 6° respecto del mapa: Q la endereza contra el cordón de la avenida
  { const Q = (x, y) => [1480 + 0.995 * (x - 1480) - 0.0998 * (y - 464.5), 473 + 0.0998 * (x - 1480) + 0.995 * (y - 464.5)], q = l => l.map(p => Q(...p)), S = (...a) => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(...Q(a[i], a[i + 1])); return r; };
    L.remove.push([1483, 463], [1498, 461], [1480, 432], [1485, 432], [1472, 468.6], [1483.6, 469.4], [1472, 460], [1505.5, 436]); L.clear.push([1482, 463, 16], [1502, 462, 16], [1475, 428, 7], [1484, 428, 7], [1494, 428, 6]);
    L.zonas.push([[1462, 440], [1520, 440], [1520, 478], [1462, 474]]);
    L.tiles.push([q([[1462, 445], [1470, 441], [1492, 441], [1493, 456], [1515, 456], [1521, 465.4], [1462, 463.4]]), T.SIDE, [T.BLOCK, 8, T.YARD, T.GRASS, T.PATH]], [q([[1492, 442], [1516, 445], [1518, 456], [1493, 456]]), T.DIRT, [T.BLOCK, 8, T.WATER, T.YARD, T.GRASS, T.PATH]]);
    L.tiles.push([[[1488, 416], [1520, 416], [1519, 433], [1516, 441], [1488, 440]], T.WATER, [T.BLOCK, 8, T.GRASS]]); // bajo los flotantes hay río
    // (I) dársena de colectivos: el anillo de asfalto y el techo largo sobre el andén, paralelo a la avenida
    L.tiles.push([q([[1473.6, 465.4], [1476, 460], [1481, 457.6], [1508, 457.6], [1514, 460], [1517, 465.6]]), T.ROAD, [T.SIDE, T.GRASS, T.YARD, T.BLOCK, 8]], [q([[1478.6, 461.4], [1505, 461.4], [1505, 465], [1478.6, 465]]), T.SIDE, [T.ROAD]]);
    LM['Terminal del Puerto (techo)'] = { base: 4.4, height: 5.2, storey: 1, wall: '#e8eaea', trim: '#1f7a4c', style: 'canopy', roof: { shape: 'flat', color: '#c3cacb' } };
    add('Terminal del Puerto (techo)', 1, q([[1479.6, 461.9], [1504.2, 462.2], [1504.2, 464.7], [1479.6, 464.4]]));
    const c0 = Q(1492, 463.3); L.terminal = { x: (c0[0] + 0.5) * 12, y: (c0[1] + 0.5) * 12, cols: [] }; for (let k = 0; k < 8; k++) { const c = Q(1481 + k * 3.15, 463.3); L.terminal.cols.push(c); L.round.push([c[0], c[1], 0.35]); }
    L.carteles.push({ x: Q(1492, 465)[0], y: Q(1492, 465)[1], a: 0.1, w: 104, z: 18, h: 13, t: 'PUERTO DE CORRIENTES', bg: '#1f7a4c', fg: '#ffffff' });
    // (II) el paseo: una planta con locales y la gastronomía arriba, con pérgolas en la azotea
    LM['Paseo del Puerto'] = { height: 4.8, storey: 4.8, wall: '#e9e3d6', trim: '#5a6a72', style: 'vidrio', roof: { shape: 'flat', color: '#8f8474' }, parapet: '#d8d2c4' };
    add('Paseo del Puerto', 1, q([[1470.6, 449.6], [1491.4, 448.6], [1491.6, 456], [1470.6, 456.4]])); L.terraza = [Q(1481, 452.6), 0.075, 20, 6.4];
    // (III) flotantes: el restaurante con su cubierta y el teatro, amarrados al espigón de piedra
    LM['Flotante gastronómico'] = { height: 4.4, storey: 4.4, wall: '#e8e2d2', trim: '#3a6a5a', style: 'vidrio', roof: { shape: 'flat', color: '#cfc9bd' }, parapet: '#e8e2d2' };
    LM['Centro Cultural Flotante "Siete Corrientes"'] = { height: 6, storey: 3, wall: '#dfe4ea', trim: '#46578f', style: 'paneles', roof: { shape: 'gable', color: '#4d5d92', rise: 7, tex: 'chapa' } }; LM['Flotante (salón)'] = { height: 5, storey: 2.5, wall: '#e4e6e6', trim: '#6a7a8a', style: 'paneles', roof: { shape: 'flat', color: '#b4b6b6' }, parapet: '#d0d2d2' };
    add('Flotante gastronómico', 1, q([[1481.6, 425], [1490.4, 425.3], [1490.4, 429.4], [1481.4, 429.2]])); add('Flotante (salón)', 1, q([[1496.6, 425.2], [1506.4, 425.3], [1506.4, 429.6], [1496.6, 429.5]])); add('Centro Cultural Flotante "Siete Corrientes"', 2, q([[1506.8, 425.2], [1515.6, 425.4], [1515.6, 429.9], [1506.8, 429.7]]));
    L.cascos = [q([[1471, 424.4], [1492.4, 424.4], [1492.4, 430], [1471, 430]]), q([[1494.6, 424.4], [1516.4, 424.6], [1516.4, 430.6], [1494.6, 430.2]])]; for (const c of L.cascos) L.tiles.push([c, T.SIDE, [T.WATER, T.GRASS]]);
    const PM = S(1472, 437.6, 1492, 438.8, 1516, 442.4), ESP = [1517.6, 435.4, 1527, 435.2, 1539, 434]; strip(PM, 0.8, T.PEAT); N.docks.push(PM); L.tiles.push([[[1517, 432.8], [1540, 431.6], [1540, 437.6], [1517, 438.4]], T.SIDE, [T.GRASS, T.WATER, T.YARD]]);
    for (const g of [S(1515, 442.2, 1518.4, 446), S(1492.8, 427.4, 1494.4, 427.4), S(1500, 430, 1500.6, 439.6)]) { strip(g, 0.8, T.PEAT); N.docks.push(g); } L.espigon = ESP;
    let k = 0; const bote = (x, y, a, l) => N.boats.push([...Q(x, y), a + 0.1, l]); // lanchas: a los dos lados del pontón, en los flotantes y en seco en el varadero
    for (const [x, y, l] of [[1475, 435.4, 9], [1480.4, 436, 7], [1484.4, 436.2, 7], [1488, 436.6, 7], [1474.4, 439.8, 6], [1477.4, 440.2, 6], [1481, 440.4, 6], [1485, 440.6, 6]]) bote(x, y, k++ % 2 ? Math.PI : 0, l);
    for (let i = 0; i < 13; i++) { const x = 1493 + i * 1.75; bote(x, 436.8 + (x - 1492) * 0.15, 1.35, 6.4); } for (let i = 0; i < 6; i++) bote(1498 + i * 3, 441.8 + i * 0.46, 1.5, 6);
    for (const [x, y, a, l] of [[1487, 422.6, 0, 11], [1480.6, 431.6, 0.1, 9], [1486, 431.8, 0, 7], [1499.6, 431.8, 0, 6], [1504.4, 432.2, 0.05, 11], [1510, 432.2, 0, 8], [1522, 443, 1.6, 9]]) bote(x, y, a, l);
    for (let i = 0; i < 9; i++) bote(1495.4 + i * 1.6, 449.4, 1.25, 5.6);
    LM['Guardería náutica'] = { height: 7, storey: 3.5, wall: '#e6e2d6', trim: '#3a6a9a', style: 'moderno', roof: { shape: 'flat', color: '#d2cebf' }, parapet: '#ece8dc' };
    L.names.push([1533, 456, 'Guardería náutica']); L.lights.push([...Q(1486, 427), 60, 1.4, 1, 0.55], [...Q(1506, 427.4), 80, 1.5, 0.9, 0.7], [...Q(1492, 463), 84, 1.5, 1.35, 1.1], [...Q(1481, 452.6), 70, 1.4, 1, 0.5]);
    for (const [x, y] of [[1465, 446], [1467, 460], [1493.4, 457], [1470, 458], [1518, 457]]) L.globos.push(Q(x, y)); L.globos.push([1522, 434.4], [1532, 433.6]);
  }

  // ================================================================ 5. CLUB DE REGATAS
  // El estadio a cielo abierto con el parquet entre cuatro tribunas, el quincho de chapa, la playa, las piletas flotantes,
  // el playón junto al río y la marina. K pasa de píxeles de la captura (girada ~30°) a tiles.
  { const K = (u, v) => { const a = u - 525, b = v - 585; return [1842 + 0.143 * (0.8704 * a + 0.4924 * b), 367 + 0.143 * (-0.4924 * a + 0.8704 * b)]; }, q = l => l.map(p => K(...p)), G0 = -0.515, S = (...a) => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(...K(a[i], a[i + 1])); return r; };
    L.remove.push([1840, 345], [1827.6, 356], [1850, 335]); L.tiles.push([[[1819, 345], [1851, 326], [1863, 338], [1846, 360], [1842, 367]], T.SIDE, [T.BLOCK, 8, T.YARD]]);
    const cen = K(661, 443); // centro de la cancha
    const trib = (n, h, col) => { LM[n] = { height: h, storey: 4, wall: '#dcd8cc', trim: '#2a5aa8', style: 'moderno', roof: { shape: 'flat', color: '#b4b0a4' }, tribuna: { low: 0.12, seats: col, block: 5, rim: '#e4e2d8', hacia: [cen[0] + DX, cen[1] + DY] } }; };
    trib('Club de Regatas Corrientes', 9, ['#c9c5b8', '#2a5aa8']); trib('Regatas (cabecera)', 6, ['#c9c5b8', '#bdb8aa']);
    add('Club de Regatas Corrientes', 2, q([[543, 384], [706, 344], [714, 372], [574, 408]])); add('Regatas (cabecera)', 2, q([[578, 412], [592, 409], [620, 500], [590, 512]]));
    add('Regatas (cabecera)', 2, q([[712, 380], [728, 376], [752, 462], [736, 466]])); 
    L.courts.push({ x: cen[0], y: cen[1], a: G0 - 0.25, l: 14, w: 7.6, parquet: 1 }); L.clear.push([...cen, 11]);
    LM['Regatas (quincho)'] = { height: 7, storey: 3.5, wall: '#c8bca6', trim: '#8a5a44', style: 'moderno', roof: { shape: 'gable', color: '#9a6f5c', rise: 7, tex: 'chapa' } }; add('Regatas (quincho)', 2, q([[456, 454], [540, 438], [584, 548], [520, 584]]));
    LM['Regatas (gimnasio)'] = { height: 8, storey: 4, wall: '#e8e6dc', trim: '#2a5aa8', style: 'moderno', roof: { shape: 'vault', color: '#c9cac4', rise: 9 } }; add('Regatas (gimnasio)', 2, q([[420, 364], [534, 360], [536, 430], [448, 438]]));
    const pl = K(1195, 350); L.playon = pl; L.courts.push({ x: pl[0], y: pl[1], a: G0 + 0.4, l: 12.6, w: 7, river: 1 }); L.tiles.push([caja(pl[0], pl[1], G0 + 0.4, 17, 11), T.SIDE, [T.GRASS, T.YARD, T.PATH]]); L.clear.push([pl[0], pl[1], 10]);
    { const a = G0 + 0.4, u = [Math.cos(a), Math.sin(a)], e = (s, t) => [pl[0] + u[0] * s - u[1] * t, pl[1] + u[1] * s + u[0] * t], c = [e(-8.4, -5.4), e(8.4, -5.4), e(8.4, 5.4)]; N.fences.push([...c[0], ...c[1], 'cancha'], [...c[1], ...c[2], 'cancha']); }
    // playa con sombrillas de paja, muelles y piletas
    L.piletas = [[...K(533, 76), 12, 5.8, G0 + 0.13], [...K(620, 92), 12, 5.8, G0 + 0.13]]; L.tiles.push([q([[492, 98], [632, 116], [628, 130], [490, 116]]), T.SIDE, [T.WATER]]); L.paja = [];
    for (const [x, y] of [[545, 190], [560, 212], [585, 170], [610, 185], [622, 205], [640, 225], [655, 200], [672, 212], [690, 235], [706, 225], [720, 246], [745, 240], [600, 230], [570, 245], [665, 250]]) L.paja.push(K(x, y));
    for (const g of [S(503, 112, 503, 205), S(872, 224, 872, 268), S(845, 225, 895, 225), S(1190, 235, 1455, 338), S(1262, 262, 1297, 178, 1256, 170), S(1460, 345, 1500, 234, 1450, 220)]) { strip(g, 0.75, T.PEAT); N.docks.push(g); }
    for (const [u, v] of [[1204, 222], [1218, 228], [1232, 234], [1288, 256], [1312, 266], [1340, 272], [1354, 280], [1366, 284], [1378, 290], [1392, 294], [1406, 300], [1420, 306], [1288, 292], [1316, 300], [1464, 238], [1462, 256], [1460, 272], [1454, 306], [463, 98], [768, 172], [1428, 218]]) N.boats.push([...K(u, v), G0 + (v > 230 && u > 1430 ? 0 : 1.35), 6]);
    LM['Guardería de Regatas'] = { height: 5, storey: 5, wall: '#cdd0d8', trim: '#4a5688', style: 'paneles', roof: { shape: 'gable', color: '#565f8c', rise: 4, tex: 'chapa' } }; L.names.push([1813, 332.6, 'Guardería de Regatas']);
    L.carteles.push({ x: K(640, 508)[0], y: K(640, 508)[1], a: G0 - 0.25, w: 96, z: 14, h: 12, t: 'CLUB DE REGATAS CORRIENTES', bg: '#2a5aa8', fg: '#ffffff' });
  }

  // ================================================================ 6. CRASH POOL BAR (Córdoba 1461, vereda impar, entre Moreno y Rivadavia)
  // 1401 cae en y = 1057 y 1499 en y = 1103, así que 1461 está a mitad de cuadra. El frente: pared clara y vieja, cartel verde con letras rojas.
  L.remove.push([1625, 1088], [1628.5, 1082]); { const f = y => 1622.5 - (y - 1077) * 0.1, lote = (n, p, y0, y1, d) => add(n, p, [[f(y0), y0], [f(y0) + d, y0 + d * 0.06], [f(y1) + d, y1 + d * 0.06], [f(y1), y1]]);
    LM['Crash Pool Bar'] = { height: 6.6, storey: 6.6, wall: '#cfcabb', trim: '#4a4640', style: 'moderno', roof: { shape: 'flat', color: '#8f8b82' }, parapet: '#dad5c6' };
    lote('', 1, 1077, 1082, 12); lote('Crash Pool Bar', 2, 1082.3, 1088.2, 15); lote('', 2, 1088.5, 1093, 11);
    L.carteles.push({ x: f(1087) + 3.4, y: 1087.4, a: 0.06, w: 72, z: 25, h: 17, t: 'CRASH POOL-BAR', bg: '#1d5a49', fg: '#ff5040' }); }
  LM['Viva Fit House Gym'] = { height: 8, storey: 4, wall: '#d9dcde', trim: '#8ad030', style: 'moderno', roof: { shape: 'gable', color: '#dfe2e4', rise: 6, tex: 'chapa' } };
  LM['Mbiguá Mboy'] = { height: 2.6, storey: 2.6, wall: '#8f8778', trim: '#b8b0a0', style: 'paneles', roof: { shape: 'flat', color: '#a59c8c' }, parapet: '#c4bcac' }; // plataforma flotante frente a la Punta Tacurú
  M.poi.patagonia = [783.4, 857.4]; // la puerta, del lado de la Costanera

  // ---------------------------------------------------------------- si el mapa creció hacia el norte o el oeste, se corre todo junto
  if (DX || DY) {
    const hechos = new Set(), pt = p => { if (!hechos.has(p)) { hechos.add(p); p[0] += DX; p[1] += DY; } }, pares = p => { if (!hechos.has(p)) { hechos.add(p); for (let i = 0; i + 1 < p.length; i += 2) { p[i] += DX; p[i + 1] += DY; } } }, linea = p => { if (!hechos.has(p)) { hechos.add(p); p.forEach(pt); } }, obj = o => { o.x += DX; o.y += DY; };
    for (const t of L.tiles) linea(t[0]); for (const l of [L.walls, L.zonas, L.cascos]) l.forEach(linea); for (const d of L.defensas) { linea(d.R); pt(d.dentro); } for (const d of L.decks) linea(d.p); linea(L.subest); linea(L.vela);
    for (const l of [L.remove, L.names, L.clear, L.round, L.globos, L.lights, L.bulbs, L.trafos, L.piletas, L.paja, L.terminal.cols]) l.forEach(pt); for (const l of [L.courts, L.carteles]) l.forEach(obj); pt(L.playon); pt(L.tanque); pt(L.terraza[0]);
    for (const a of L.arboles) { a[1] += DX; a[2] += DY; } for (const p of L.pergolas) for (const i of [0, 2]) { p[i] += DX; p[i + 1] += DY; } for (const l of [L.claustro, L.linternas, L.porticos]) l.forEach(pares); pares(L.muelle.eje); pt(L.muelle.cabezal); pt(L.muelle.medio); pares(L.espigon);
    L.terminal.x += DX * 12; L.terminal.y += DY * 12; N.docks.forEach(pares); N.fences.forEach(f => { f[0] += DX; f[1] += DY; f[2] += DX; f[3] += DY; }); for (const l of [N.boats, N.parasols]) l.forEach(pt); pt(M.poi.patagonia);
  }
  for (const k in N) P[k].push(...N[k]);

  // ---------------------------------------------------------------- piso: canchas de básquet y decks de madera
  L.ground = function (g, cxp, cyp, size) {
    for (const c of L.courts) {
      const x = (c.x + 0.5) * 12 - cxp, y = (c.y + 0.5) * 12 - cyp, l = c.l * 6, w = c.w * 6; if (x < -l - 20 || y < -l - 20 || x > size + l + 20 || y > size + l + 20) continue;
      const [borde, piso, area] = c.parquet ? ['#3a5f9a', '#b07c44', '#2a5aa8'] : c.river ? ['#8f9498', '#2f6fae', '#c8452e'] : c.rojo ? ['#a8685a', '#9c4f42', '#b5653c'] : c.gris ? ['#a6a8a6', '#8b9094', '#7d8488'] : ['#8f9498', '#3b7d58', '#b5653c'];
      g.save(); g.translate(x, y); g.rotate(c.a); g.fillStyle = borde; g.fillRect(-l - 6, -w - 6, 2 * l + 12, 2 * w + 12); g.fillStyle = piso; g.fillRect(-l, -w, 2 * l, 2 * w);
      if (c.parquet) { g.strokeStyle = 'rgba(120,74,30,.3)'; g.lineWidth = 0.4; g.beginPath(); for (let k = -w + 2; k < w; k += 2) { g.moveTo(-l, k); g.lineTo(l, k); } g.stroke(); }
      g.fillStyle = area; for (const s of [-1, 1]) g.fillRect(s < 0 ? -l : l - 31, -13, 31, 26);
      g.strokeStyle = '#f4f4ee'; g.lineWidth = 1.1; g.strokeRect(-l, -w, 2 * l, 2 * w); g.beginPath(); g.moveTo(0, -w); g.lineTo(0, w); g.stroke(); g.beginPath(); g.arc(0, 0, 9.6, 0, 7); g.stroke();
      for (const s of [-1, 1]) { g.strokeRect(s < 0 ? -l : l - 31, -13, 31, 26); g.beginPath(); g.arc(s * (l - 31), 0, 9.6, 0, 7); g.stroke(); g.beginPath(); g.arc(s * (l - 8), 0, Math.min(36, w - 2), s < 0 ? -1.45 : Math.PI - 1.45, s < 0 ? 1.45 : Math.PI + 1.45); g.stroke(); }
      g.restore();
    }
    for (const d of L.decks) { const q = d.p.map(([x, y]) => [(x + 0.5) * 12 - cxp, (y + 0.5) * 12 - cyp]), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if (x1 < 0 || y1 < 0 || x0 > size || y0 > size) continue;
      g.save(); g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = d.c; g.fill(); g.clip(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); g.rotate(d.a); g.strokeStyle = 'rgba(40,28,18,.5)'; g.lineWidth = 0.6; const R = Math.hypot(x1 - x0, y1 - y0) / 2;
      g.beginPath(); for (let k = -R; k < R; k += 3) { g.moveTo(-R, k); g.lineTo(R, k); } g.stroke(); g.restore(); }
  };

  // ---------------------------------------------------------------- volumen: lo que no entra en una ficha de landmarks.js
  // A: herramientas de render3d.js { obox, prism8, quad4, tri3, rgb, mul, g (geometría), cartel(x, y, ángulo, ancho, alto, z, texto, fondo, letra) }
  L.build3d = function (A) {
    const { obox, prism8, quad4, tri3, rgb, mul, g } = A, X = t => (t + 0.5) * 12, white = rgb('#f4f4ef'), iron = rgb('#4a4e55'), rust = rgb('#8a5038'), conc = rgb('#a8a398'), paja = rgb('#c09a5c'), wood = rgb('#7a5638');
    const bar = (x0, y0, x1, y1, w, z0, z1, c) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1; obox(g, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / l, (y1 - y0) / l, l / 2, w, z0, z1, c, mul(c, 0.8)); };
    const post = (x, y, r, z, c) => obox(g, x, y, 1, 0, r, r, 0, z, c, mul(c, 0.8));
    const viga = (a, b, r, c) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * r, ny = dx / l * r; quad4(g, [a[0] + nx, a[1] + ny, a[2]], [b[0] + nx, b[1] + ny, b[2]], [b[0] - nx, b[1] - ny, b[2]], [a[0] - nx, a[1] - ny, a[2]], c); quad4(g, [a[0], a[1], a[2] - r], [b[0], b[1], b[2] - r], [b[0], b[1], b[2] + r], [a[0], a[1], a[2] + r], mul(c, 0.8)); }; // barra inclinada
    const rail = (pts, c, h, z = 0) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); bar(a[0], a[1], b[0], b[1], 0.35, z + h - 0.7, z + h, c); bar(a[0], a[1], b[0], b[1], 0.25, z + h * 0.5, z + h * 0.5 + 0.4, c); for (let d = 0; d < l; d += 9) obox(g, a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, 1, 0, 0.4, 0.4, z, z + h, c, mul(c, 0.8)); } };
    // San Sebastián: las pérgolas rectas de celosía blanca y los árboles altos
    for (const [x0, y0, x1, y1, w] of L.pergolas) {
      const a = [X(x0), X(y0)], b = [X(x1), X(y1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, W = w * 6, n = Math.round(l / 17), e = (d, s) => [a[0] + ux * d - uy * W * s, a[1] + uy * d + ux * W * s];
      for (const s of [-1, 1]) { const p = e(-3, s), q = e(l + 3, s); bar(p[0], p[1], q[0], q[1], 0.8, 13, 14.6, white); for (let k = 0; k <= n; k++) { const c = e(l * k / n, s); prism8(g, c[0], c[1], 1.3, 0, 13, white, white); prism8(g, c[0], c[1], 2, 0, 1.6, conc, conc); } }
      for (let d = 0; d <= l; d += 5) { const p = e(d, -1.25), q = e(d, 1.25); bar(p[0], p[1], q[0], q[1], 0.45, 14.6, 15.8, white); } for (const s of [-0.5, 0, 0.5]) { const p = e(-2, s), q = e(l + 2, s); bar(p[0], p[1], q[0], q[1], 0.35, 15.8, 16.4, white); }
    }
    for (const [tipo, tx, ty, h] of L.arboles) { // araucaria: pisos separados de ramas; pino: cono tupido
      const x = X(tx), y = X(ty), ar = tipo === 'araucaria', n = ar ? 11 : 6, R = ar ? h * 0.2 : h * 0.27, c = rgb(ar ? '#2f5f3a' : '#3d7a3a'); prism8(g, x, y, ar ? 1.7 : 1.4, 0, h, rgb('#6a4a34'), rgb('#6a4a34'));
      for (let k = 0; k < n; k++) { const u = k / n, z = h * (0.24 + 0.76 * u), r = R * (1 - u * 0.86);
        if (!ar) { prism8(g, x, y, r, z, z + h * 0.05, mul(c, 1.1 - u * 0.1), c); prism8(g, x, y, r * 0.6, z + h * 0.05, z + h * 0.11, c, mul(c, 0.9)); continue; }
        for (let i = 0; i < 7; i++) { const a = i * 0.8976 + k * 0.45, ux = Math.cos(a), uy = Math.sin(a), s = r * 0.24; quad4(g, [x, y, z], [x + ux * r * 0.55 - uy * s, y + uy * r * 0.55 + ux * s, z + 0.6], [x + ux * r, y + uy * r, z + r * 0.18], [x + ux * r * 0.55 + uy * s, y + uy * r * 0.55 - ux * s, z + 0.6], mul(c, 0.82 + 0.5 * u + (i % 2) * 0.1)); } }
      prism8(g, x, y, R * 0.16, h * 0.97, h * 1.04, mul(c, 1.3), c);
    }
    // muelle de la usina: la pasarela entre dos cerchas de hierro oxidado, con los apoyos y el cabezal de hormigón
    { const [x0, y0, x1, y1] = L.muelle.eje.map(X), l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, n = Math.round(l / 13), lad = (d, s, z) => [x0 + ux * d - uy * 11 * s, y0 + uy * d + ux * 11 * s, z];
      bar(x0, y0, x1, y1, 10.4, 2.4, 3.4, rgb('#766c60')); bar(x0, y0, x1, y1, 2.2, 3.4, 4.4, rgb('#b8b4aa')); // la cañería va por el medio
      for (const s of [-1, 1]) { const p = lad(0, s, 0), q = lad(l, s, 0); for (const z of [2.4, 11.6]) bar(p[0], p[1], q[0], q[1], 0.8, z, z + 1.1, rust); for (let k = 0; k < n; k++) { const a = l * k / n, b = l * (k + 1) / n, m = (a + b) / 2, c = lad(a, s, 0); obox(g, c[0], c[1], ux, uy, 0.6, 0.6, 2.4, 12, rust, mul(rust, 0.8)); viga(lad(a, s, 3), lad(m, s, 12), 0.5, mul(rust, 1.1)); viga(lad(m, s, 12), lad(b, s, 3), 0.5, mul(rust, 0.95)); } }
      for (let d = l * 0.18; d < l; d += l * 0.2) for (const s of [-0.8, 0.8]) { const c = lad(d, s, 0); prism8(g, c[0], c[1], 2, -2, 2.4, conc, mul(conc, 0.8)); }
      for (const [q, alto] of [[L.muelle.cabezal, 1], [L.muelle.medio, 0]]) { const cx = X(q[0]), cy = X(q[1]), a = q[2] * 6, b = q[3] * 6, e = (s, t) => [cx - uy * s + ux * t, cy + ux * s + uy * t];
        obox(g, cx, cy, -uy, ux, a, b, 2.6, 4.4, mul(conc, 1.05), mul(conc, 0.7)); for (const s of [-0.92, -0.3, 0.3, 0.92]) for (const t of [-0.85, 0.85]) { const c = e(a * s, b * t); prism8(g, c[0], c[1], 2, -2, 2.6, conc, mul(conc, 0.7)); }
        rail([e(-a, b), e(a, b)], rust, 5, 4.4); if (alto) { rail([e(-a, -b), e(-a, b)], rust, 5, 4.4); rail([e(a, -b), e(a, b)], rust, 5, 4.4); const c = e(a * 0.5, 0), t = e(-a * 0.4, b * 2.4); obox(g, c[0], c[1], ux, uy, 1.4, 1.4, 4.4, 34, rust, mul(rust, 0.8)); viga([c[0], c[1], 33], [t[0], t[1], 41], 0.9, rust); viga([c[0], c[1], 20], [(c[0] + t[0]) / 2, (c[1] + t[1]) / 2, 37], 0.6, rust); } }
    }
    // Patagonia: la vela blanca, postes de las guirnaldas y baranda del deck
    { const v = L.vela.map(([x, y]) => [X(x), X(y)]), z = [15, 21, 13]; tri3(g, [...v[0], z[0]], [...v[1], z[1]], [...v[2], z[2]], [0.96, 0.95, 0.9]); v.forEach((p, i) => post(p[0], p[1], 0.6, z[i] + 1, wood));
      const d = L.deck.map(([x, y]) => [X(x), X(y)]); rail([d[2], d[1], d[0], d[4]], rgb('#4a3a2c'), 5.4); for (const p of [d[0], d[4], d[3]]) post(p[0], p[1], 0.7, 14, wood); }
    // claustro del colegio
    for (const [x0, y0, x1, y1] of L.claustro) { const a = X(x0), b = X(y0), c = X(x1), d = X(y1), l = Math.hypot(c - a, d - b); for (let k = 0; k <= l; k += 14) prism8(g, a + (c - a) * k / l, b + (d - b) * k / l, 1.2, 0, 10, white, white); bar(a, b, c, d, 1.8, 10, 11.6, rgb('#c8b89a')); }
    // Usina: linterna corrida sobre la cumbrera de cada nave y el tanque redondo
    for (const q of L.linternas) { const [a, b, c, d] = q.map(X), z = LM['Usina de Corrientes'].height * 10 / 3; bar(a, b, c, d, 7, z + 14, z + 21, rgb('#cdbfa8')); bar(a, b, c, d, 8.6, z + 21, z + 22.6, rgb('#6a4038')); }
    { const [x, y, r] = [X(L.tanque[0]), X(L.tanque[1]), L.tanque[2] * 12], c = rgb('#c9cbc6'); prism8(g, x, y, r, 0, 22, mul(c, 1.04), c); prism8(g, x, y, r + 0.8, 20.6, 22, mul(c, 0.8), mul(c, 0.8)); prism8(g, x, y, r * 0.6, 22, 24, c, c); }
    // estación transformadora: cerco, transformadores con aisladores y pórticos con sus barras
    { const S = [...L.subest, L.subest[0]].map(([x, y]) => [X(x), X(y)]), cer = rgb('#8a4a34'); rail(S, rgb('#9aa0a6'), 8);
      for (const [tx, ty] of L.trafos) { const x = X(tx), y = X(ty); obox(g, x, y, 1, 0.1, 9, 6, 0, 9, rgb('#8f9a94'), rgb('#75807a')); for (const s of [-1, 1]) obox(g, x, y + s * 8, 1, 0, 7, 1.2, 1, 8, rgb('#6f7a74'), rgb('#5f6a64')); for (let k = -1; k <= 1; k++) prism8(g, x + k * 5, y, 1.1, 9, 15, cer, cer); }
      for (const q of L.porticos) { const [a, b, c, d] = q.map(X), l = Math.hypot(c - a, d - b), n = Math.round(l / 46); bar(a, b, c, d, 1, 28, 30, iron); for (let k = 0; k <= n; k++) post(a + (c - a) * k / n, b + (d - b) * k / n, 1.1, 32, iron); for (let k = 0; k < n * 3; k++) { const t = (k + 0.5) / (n * 3); prism8(g, a + (c - a) * t, b + (d - b) * t, 0.9, 23, 28, cer, cer); } } }
    // puerto: columnas de la terminal, pérgolas de la terraza, cascos de los flotantes y el espigón de piedra
    for (const [x, y] of L.terminal.cols) post(X(x), X(y), 1.2, 14.8, white);
    { const [c, a, W, D] = L.terraza, cx = X(c[0]), cy = X(c[1]), ux = Math.cos(a), uy = Math.sin(a), z = 21, e = (s, t) => [cx + ux * s - uy * t, cy + uy * s + ux * t];
      for (const [s, col] of [[-80, '#d8cdb8'], [-4, '#e9e4d8'], [72, '#d8cdb8']]) { const p = e(s, 0); for (const i of [-24, 24]) for (const j of [-22, 22]) { const q = e(s + i, j); obox(g, q[0], q[1], ux, uy, 0.7, 0.7, 16, z + 9, wood, mul(wood, 0.8)); } obox(g, p[0], p[1], ux, uy, 27, 25, z + 9, z + 10.4, rgb(col), mul(rgb(col), 0.8)); }
      for (const s of [-42, 34]) for (const t of [-20, 0, 20]) { const p = e(s, t); prism8(g, p[0], p[1], 3, 18.4, 19.2, wood, wood); prism8(g, p[0], p[1], 6, 23, 24.4, rgb(t ? '#c8402e' : '#f0eadc'), rgb('#a8362a')); } }
    for (const H of L.cascos) { const q = H.map(([x, y]) => [X(x), X(y)]), steel = rgb('#34506a'); quad4(g, [...q[0], 2.6], [...q[1], 2.6], [...q[2], 2.6], [...q[3], 2.6], rgb('#846c54')); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; bar(a[0], a[1], b[0], b[1], 1.6, -1, 3.2, steel); rail([a, b], white, 5, 3); } }
    { const E = L.espigon.map(X), c = [rgb('#8a8276'), rgb('#9c9486'), rgb('#746c62')]; let n = 0; for (let i = 0; i + 3 < E.length; i += 2) { const [a, b, d, f] = E.slice(i, i + 4), l = Math.hypot(d - a, f - b), ux = (d - a) / l, uy = (f - b) / l; for (let k = 0; k < l; k += 7) for (const s of [-1, 1]) for (const o of [27, 34]) { const h = Math.abs(Math.sin(n++ * 12.9898) * 43758.5453) % 1, r = 3.4 + h * 2.6, k2 = k + h * 4; obox(g, a + ux * k2 - uy * s * (o + h * 3), b + uy * k2 + ux * s * (o + h * 3), Math.cos(h * 6), Math.sin(h * 6), r, r * 0.75, -1, o === 27 ? 4 : 2.2, c[n % 3], mul(c[n % 3], 0.7)); } } }
    // Regatas: piletas flotantes y sombrillas de paja de la playa
    for (const [x, y, w, h, an] of L.piletas) { const a = X(x), b = X(y), W = w * 6, D = h * 6, ux = Math.cos(an), uy = Math.sin(an), e = (s, t) => [a + ux * s - uy * t, b + uy * s + ux * t]; obox(g, a, b, ux, uy, W + 9, D + 9, 0, 2.6, rgb('#e8e4da'), rgb('#9a968c')); obox(g, a, b, ux, uy, W, D, 2.6, 2.8, rgb('#55c4e2'), rgb('#4fc3e8')); for (let k = 1; k < 4; k++) { const p = e(-W, -D + k * D / 2), q = e(W, -D + k * D / 2); bar(p[0], p[1], q[0], q[1], 0.3, 2.8, 3.1, rgb('#e2452e')); } rail([e(-W - 9, -D - 9), e(W + 9, -D - 9), e(W + 9, D + 9)], white, 5, 2.6); for (let k = -2; k <= 2; k++) { const p = e(k * W * 0.4, D + 5.5); obox(g, p[0], p[1], -uy, ux, 3, 1.4, 2.6, 3.6, rgb('#2a6ab8'), rgb('#1f4f8a')); } }
    for (const [x, y] of L.paja) { const a = X(x), b = X(y); post(a, b, 0.5, 8, wood); prism8(g, a, b, 7.8, 6.2, 7, mul(paja, 0.9), mul(paja, 0.6)); prism8(g, a, b, 5, 7, 8.2, paja, mul(paja, 0.75)); prism8(g, a, b, 2, 8.2, 9.2, mul(paja, 1.1), paja); }
    // aros de básquet
    for (const c of L.courts) for (const s of [-1, 1]) { const ux = Math.cos(c.a) * s, uy = Math.sin(c.a) * s, x = X(c.x) + ux * (c.l * 6 + 2), y = X(c.y) + uy * (c.l * 6 + 2); post(x, y, 0.9, 13, iron); obox(g, x - ux * 5, y - uy * 5, -uy, ux, 5, 0.4, 10.4, 15, white, white); prism8(g, x - ux * 8, y - uy * 8, 2, 11.2, 11.6, rgb('#f06a20'), rgb('#f06a20')); bar(x, y, x - ux * 5, y - uy * 5, 0.4, 12, 12.8, iron); }
    for (const c of L.carteles) { const x = X(c.x), y = X(c.y), ux = Math.cos(c.a), uy = Math.sin(c.a); for (const s of [-0.42, 0.42]) post(x + ux * c.w * s, y + uy * c.w * s - 0.8, 0.6, c.z, iron); A.cartel(x, y, c.a, c.w, c.h, c.z, c.t, c.bg, c.fg); }
  };
  // de noche: guirnaldas, neón del pool y reflejos. F: { halo, addLight, K (0..1), warm, neon }
  L.frame = function (F) {
    const X = t => (t + 0.5) * 12; if (F.K < 0.1) return;
    for (const [x, y, z] of L.bulbs) if (F.vis(X(x), X(y))) F.halo(X(x), X(y), z, 3.2, F.warm, 0.8 * F.K);
    for (const [x, y, r, a, b, c] of L.lights) if (F.vis(X(x), X(y))) F.addLight(X(x), X(y), 0, r * 1.6, a, b, c, 0, 1, 0, 1, 40);
    if (L.crash && F.vis(L.crash.x, L.crash.y)) { F.addLight(L.crash.x, L.crash.y, 0, 90, 2.2, 0.45, 0.8, 0, 1, 0, 1, 34); F.halo(L.crash.x, L.crash.y, 17, 13, F.neon, 0.8 * F.K); }
  };
})();
