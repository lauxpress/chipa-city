// CHIPA CITY — plazas y sitios armados a mano sobre fotos de Lau: Plaza 25 de Mayo (con los edificios que la rodean) y Teatro Vera.
// Se carga después de lugares.js y antes de game.js. ground() pinta el piso de cada chunk; build3d() devuelve las mallas:
// el volumen liso y las "láminas", frentes dibujados en alta sobre la pared, con sus ventanas encendidas de noche.
// Las coordenadas son tiles medidos sobre el mapa ampliado (despl = [0, 909]); si el mapa se vuelve a correr, N() las corre solas.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS; if (!MD || !L || !L.alta || !LM) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, N = (x, y) => [x + DX, y + DY - 909];
  const T = { ROAD: 1, SIDE: 2, GRASS: 3, PEAT: 6, PATH: 10, YARD: 11 };
  const Z = window.PLAZAS = {}, P = MD.props;
  const px = ([x, y]) => [X(x), X(y)], pon = (l, pts, ...r) => { for (const p of pts) l.push([...N(...p), ...r]); };

  // ================================================================ PLAZA 25 DE MAYO: planta
  // Senderos y círculos salen de OpenStreetMap; anchos, canteros y árboles, de las fotos aéreas.
  const MON = N(1425.3, 1466.3), GLO = N(1412.1, 1465.2), FUE = N(1438.7, 1467.8);
  const CALLES = [N(1401.52, 1437.79), N(1454.74, 1442.77), N(1451.33, 1497.92), N(1395.96, 1492.45)]; // ejes: Quintana, Salta, 25 de Mayo, Buenos Aires
  const LAZO = [N(1404.7, 1441.9), N(1451.1, 1445.1), N(1448.5, 1493), N(1399.8, 1487.5)];               // el sendero que bordea la plaza
  function dentro(q, d) { // corre los cuatro lados d tiles hacia adentro (negativo: hacia afuera)
    const l = q.map((a, i) => { const b = q[(i + 1) % 4], k = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / k, (b[1] - a[1]) / k]; return [a[0] - u[1] * d, a[1] + u[0] * d, u]; });
    return l.map((b, i) => { const a = l[(i + 3) % 4], c = a[2][0] * b[2][1] - a[2][1] * b[2][0], t = ((b[0] - a[0]) * b[2][1] - (b[1] - a[1]) * b[2][0]) / c; return [a[0] + a[2][0] * t, a[1] + a[2][1] * t]; });
  }
  const BORDE = dentro(CALLES, 2.3), AFUERA = dentro(CALLES, -2.3), VEREDA = dentro(CALLES, -3.6), CESPED = dentro(LAZO, 1.1);
  const medio = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // [desde, hasta, ancho en tiles]: las cuatro diagonales, la cruz norte-sur y el eje glorieta - monumento - fuente
  const SENDAS = [[LAZO[0], MON, 2.3], [LAZO[1], MON, 2.3], [LAZO[2], MON, 2.3], [LAZO[3], MON, 2.3], [N(1426.6, 1442.4), MON, 1.9], [N(1423.3, 1491.4), MON, 1.9], [N(1401.6, 1464.1), GLO, 1.9], [GLO, MON, 2.7], [MON, FUE, 2.7], [FUE, N(1451, 1468.4), 1.9]];
  const RONDAS = [[MON, 6.1], [GLO, 4], [FUE, 4.5]];
  const cinta = ([a, b, w]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; };
  const ronda = (c, r, n = 20) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 6.2832) * r, c[1] + Math.sin(i / n * 6.2832) * r]);
  { const suelo = [T.SIDE, T.GRASS, T.PATH, T.YARD, T.PEAT]; // la calzada de los cruces (ROAD) no se toca
    L.tiles.push([VEREDA, T.SIDE, suelo], [AFUERA, T.PEAT, [T.SIDE]], [BORDE, T.SIDE, [T.PEAT]], [dentro(LAZO, 0.4), T.PATH, [T.SIDE]]);
    // los tiles quedan un poco adentro de lo pintado, así el pasto llega hasta el cordón
    for (const [a, b, w] of SENDAS) L.tiles.push([cinta([a, b, w - 1]), T.SIDE, [T.PATH]]); for (const [c, r] of RONDAS) L.tiles.push([ronda(c, r - 0.8), T.SIDE, [T.PATH]]); }
  L.zonas.push(BORDE); L.sembrados.push(dentro(CALLES, -4.7));
  L.tiles.push([[N(1380, 1488), N(1391, 1487.6), N(1393.4, 1484), N(1397, 1484), N(1397, 1491), N(1380, 1490)], T.SIDE, [T.YARD, T.GRASS, 0, 8]]); // la ochava de la escuela
  pon(L.remove, [[1412.6, 1464.9], [1438.9, 1467.1]]); // la glorieta y la fuente venían como dos casitas

  // ---- arboleda: [x, y, radio, tipo] tipo 0 copa, 1 palmera, 3 lapacho rosado
  { const A = (l, r, k) => { for (const [x, y] of l) P.trees.push([...N(x, y), r, k]); };
    A([[1417.6, 1446.4], [1416, 1451.6], [1420.8, 1453.4], [1431.6, 1447.6], [1433, 1454], [1441, 1448], [1447.6, 1453], [1447.4, 1461], [1403, 1470], [1401.8, 1478.6], [1408.4, 1474.6], [1405.6, 1481.6], [1409.6, 1486.6], [1416.4, 1487], [1445.6, 1473.6], [1446, 1481.4], [1441.4, 1478.4], [1430, 1488.8], [1437.6, 1489.6], [1434.8, 1483.4]], 4.4, 0);
    A([[1428.6, 1452], [1412, 1479.6], [1419.6, 1481.4], [1446.4, 1487]], 3.3, 0); A([[1417.4, 1475.8], [1415.6, 1457.4]], 3, 3);
    A([[1436.2, 1474.8], [1438.4, 1474.2], [1437.4, 1476.8], [1439.6, 1476.4], [1419.2, 1460.6], [1430.6, 1461], [1431.6, 1471.8], [1419, 1472.8], [1422.6, 1458.4], [1428.4, 1474.4], [1408, 1469.6], [1416.6, 1470.6], [1444, 1463.4], [1433.8, 1463.2]], 2, 1);
    Z.cuadros = []; // los árboles de la vereda de Buenos Aires y de Salta, cada uno en su cuadro de pasto
    for (const [a, b, n] of [[LAZO[0], LAZO[3], 7], [LAZO[1], LAZO[2], 7], [LAZO[0], LAZO[1], 6]]) for (let k = 0; k < n; k++) { const t = (k + 0.6) / (n + 0.2); if (Math.abs(t - 0.49) < 0.05) continue; const c = medio(a, b, t); Z.cuadros.push(c); P.trees.push([c[0], c[1], 4, 0]); } }
  P.bigtrees.push([...N(1407.2, 1453.4), 8, 13]);        // el gomero del lado de Quintana
  L.arboles.push(['pino', ...N(1443.4, 1457), 62]);
  P.flags.push([...N(1430.6, 1456.6), 17, '#9ccbe8']);
  pon(L.globos, [[1409, 1448.6], [1414.8, 1455.6], [1446, 1450.8], [1437.4, 1457.8], [1404.6, 1485], [1412.4, 1478.4], [1443.8, 1486], [1436, 1477], [1427.6, 1449.4], [1425.8, 1482.6], [1422.4, 1488.6], [1406, 1463.2], [1445.6, 1469.6], [1434.4, 1472.2], [1443, 1463.4]]);
  L.round.push([...MON, 2.35], [...GLO, 2.75], [...FUE, 2.75]);
  { const c = Math.cos(0.09), t = Math.sin(0.09), zoc = [[-2.25, -1.62], [2.25, -1.62], [2.25, 1.62], [-2.25, 1.62], [-2.25, -1.62]].map(([u, v]) => [MON[0] + c * u - t * v, MON[1] + t * u + c * v]); // round frena a los autos; walls, a la gente
    L.walls.push(zoc); for (const [q, r] of [[GLO, 2.7], [FUE, 2.66]]) { const o = ronda(q, r); L.walls.push([...o, o[0]]); } }
  Z.farolas = [N(1420.2, 1462.6), N(1430.2, 1462.4), N(1430.6, 1470.6), N(1419.9, 1469)]; for (const f of Z.farolas) L.round.push([...f, 0.2]);

  // ================================================================ edificios alrededor de la plaza: ficha (cuerpo y techo) y frentes
  LM['Jefatura de Policía de Corrientes'] = { height: 14, storey: 7, wall: '#c8b898', trim: '#dccfb2', style: 'clasico', roof: { shape: 'flat', color: '#74493d', tex: 'teja' }, parapet: '#c4b494', patios: [[0.02, 0, 0.34, 0.3]], patioColor: '#8f8a7c' };
  LM['Escuela Nº2 D. F. Sarmiento'] = { height: 10.5, storey: 10.5, wall: '#c25c3c', trim: '#d47350', style: 'clasico', roof: { shape: 'flat', color: '#9fb0ba', tex: 'chapa' }, parapet: '#cb6644' };
  LM['Casa de Gobierno de la Provincia de Corrientes'] = { height: 13.5, storey: 6.75, wall: '#e293a0', trim: '#f0b4bc', style: 'clasico', roof: { shape: 'flat', color: '#8d9fac', tex: 'chapa' }, parapet: '#eaa4ae', patioColor: '#9a8f7a',
    patios: [[0, 0.3, 0.2, 0.24]], cuerpos: [{ a: 0, b: -0.42, la: 0.5, lb: 0.2, z: 17, techo: 'boveda', sube: 3, color: '#c9b684' }] };
  LM['Palacio Legislativo de la Provincia de Corrientes'] = { height: 13, storey: 6.5, wall: '#cfd0cc', trim: '#ecebe4', style: 'clasico', roof: { shape: 'flat', color: '#7f909c', tex: 'chapa' }, parapet: '#e6e5de' };
  LM['Ministerio de Seguridad'] = { height: 11.5, storey: 5.75, wall: '#dcd9ce', trim: '#f0ede4', style: 'clasico', roof: { shape: 'flat', color: '#8797a4', tex: 'chapa' }, parapet: '#eceae2', patios: [[0.1, 0, 0.32, 0.36]], patioColor: '#6f6a62' };
  LM['Ministerio de Obras y Servicios Públicos'] = { height: 12, storey: 6, wall: '#e2cd8e', trim: '#f2e4b8', style: 'clasico', roof: { shape: 'flat', color: '#8d9fac', tex: 'chapa' }, parapet: '#eedc9e' };
  LM['Iglesia Nuestra Señora de la Merced'] = { height: 15, storey: 7.5, wall: '#efeadd', trim: '#ffffff', style: 'iglesia', roof: { shape: 'flat', color: '#9fb0bc', tex: 'chapa' }, parapet: '#f2eee4' };

  LM['Convento de la Merced'] = { height: 8, storey: 8, wall: '#ece6d8', trim: '#fbf8ef', style: 'clasico', roof: { shape: 'flat', color: '#9fb0bc', tex: 'chapa' }, parapet: '#f2eee4' };
  L.names.push([...N(1412, 1505), 'Convento de la Merced', 12]);

  // ================================================================ TEATRO VERA (San Juan 637) y el balcón de la esquina con 25 de Mayo
  // F(s, o): s corre por el frente de norte a sur, o entra en la manzana hacia el este
  const F0 = N(1566.5, 1527.6), F = (s, o) => [F0[0] - 0.102 * s + 0.995 * o, F0[1] + 0.995 * s + 0.102 * o];
  pon(L.remove, [[1576, 1535], [1574.8, 1517.8], [1566, 1522.9], [1577.2, 1522.5]]);
  LM['Teatro Vera'] = { height: 24, storey: 8, wall: '#e8d6a4', trim: '#f8ecc4', style: 'lisa', roof: { shape: 'flat', color: '#b9ab84' }, parapet: '#f3e4b2',
    cuerpos: [{ a: 0.02, b: 0, la: 0.34, lb: 0.66, z: 26.5, techo: 'boveda', sube: 4, color: '#9aa4aa' }, { a: 0.7, b: 0, la: 0.24, lb: 0.8, z: 32, techo: 'aguas', color: '#8d979c' }] };
  LM['Teatro Vera (anexo)'] = { height: 10, storey: 5, wall: '#ddd6c6', trim: '#efeadc', style: 'clasico', roof: { shape: 'flat', color: '#a9a598' }, parapet: '#eee8d8' };
  LM['Teatro Vera (balcón)'] = { height: 1.7, storey: 1.7, wall: '#d9cfba', trim: '#e9e1cd', style: 'lisa', roof: { shape: 'flat', color: '#cfc6b4', tex: 'losa' } };
  const tierra = (...r) => r.map(p => F(...p));
  L.tiles.push([tierra([-14.6, -3], [-14.6, 6], [12, 6], [12, -3]), T.SIDE, [T.YARD, T.GRASS, 0, 8]]);
  L.alta('Teatro Vera', 7, tierra([0, 0], [0, 22], [11.4, 22], [11.4, 0], [8.4, 0], [8.4, -1.1], [3, -1.1], [3, 0]).reverse());
  L.alta('Teatro Vera (anexo)', 3, tierra([-13.4, 5.6], [-12.6, 13.4], [-0.5, 13.4], [-0.5, 4.2], [-7.4, 4.2], [-7.4, 5.6]));
  const BAL = [[-13.1, -0.2], [-12.2, -1.5], [-1.5, -1.5], [-1.5, 4.1], [-7.5, 4.1], [-7.5, 5.5], [-13.6, 5.5]]; L.alta('Teatro Vera (balcón)', 1, tierra(...BAL));
  L.sembrados.push(tierra([-14.6, -5], [-14.6, 14], [12, 14], [12, -5]));
  for (const [s, o, r, k] of [[-10.6, 1.4, 5, 0], [-5.6, 0.6, 2, 1], [-3.4, 0.2, 2, 1], [-7.6, 2.8, 2, 1]]) P.trees.push([...F(s, o), r, k, 1]); // el 1 del final: plantado sobre la terraza
  Z.faroles = [[-12, 1.6], [-11.6, 4.6], [-9.6, -1.1], [-7, -1.1], [-4.4, -1.1], [-2, -1.1], [-9, 4.4]].map(p => F(...p));
  L.lights.push([...F(-8, 1.6), 84, 1.5, 1.2, 0.75], [...F(5.7, -2.4), 92, 1.9, 1.35, 0.65], [...F(0.6, -1.6), 50, 1.3, 0.9, 0.4], [...F(10.8, -1.6), 50, 1.3, 0.9, 0.4], [...GLO, 80, 1.6, 1.3, 0.85]);
  for (const f of Z.farolas) { L.lights.push([...f, 72, 1.5, 1.25, 0.85]); for (const [a, b] of [[4.6, 0], [-4.6, 0], [0, 4.6], [0, -4.6]]) L.bulbs.push([f[0] + a / TS, f[1] + b / TS, 40]); }
  for (const f of Z.faroles) L.bulbs.push([...f, 19]);
  const OCT = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [GLO[0] + Math.cos(a) * 2.6, GLO[1] + Math.sin(a) * 2.6]; }); for (const c of OCT) L.bulbs.push([...c, 33]);

  // ================================================================ piso
  const traza = (g, q, ox, oy) => { q.forEach((p, i) => { const a = X(p[0]) - ox, b = X(p[1]) - oy; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); };
  let losa = null, adoquin = null;
  function tramas() {
    const S = 6, hoja = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const g = c.getContext('2d'); g.scale(S, S); fn(g); return c; };
    let n = 7; const az = () => (n = (n * 16807) % 2147483647) / 2147483647;
    losa = hoja(30, 24, g => { // granito claro en hiladas trabadas
      g.fillStyle = '#8d877c'; g.fillRect(0, 0, 30, 24);
      for (let j = 0; j < 6; j++) for (let i = -1; i < 5; i++) { const v = 150 + az() * 18; g.fillStyle = `rgb(${v},${v - 5},${v - 13})`; g.fillRect(i * 6 + (j % 2) * 3 + 0.15, j * 4 + 0.15, 5.7, 3.7); } });
    adoquin = hoja(24, 24, g => { // adoquín de hormigón en espiga
      g.fillStyle = '#6a6259'; g.fillRect(0, 0, 24, 24);
      for (let j = -2; j < 14; j++) for (let i = -2; i < 14; i++) { const k = ((i - j) % 4 + 4) % 4; if (k !== 0 && k !== 3) continue; const v = 126 + az() * 20; g.fillStyle = `rgb(${v},${v - 9},${v - 20})`; k ? g.fillRect(i * 2 + 0.12, j * 2 + 0.12, 1.76, 3.76) : g.fillRect(i * 2 + 0.12, j * 2 + 0.12, 3.76, 1.76); } });
    losa.S = adoquin.S = S;
  }
  const CAJA = [0, 1].map(k => [Math.min(...VEREDA.map(p => X(p[k]))), Math.max(...VEREDA.map(p => X(p[k])))]);
  Z.ground = function (g, ox, oy, size) {
    if (CAJA[0][1] < ox || CAJA[0][0] > ox + size || CAJA[1][1] < oy || CAJA[1][0] > oy + size) return;
    if (!losa) tramas();
    const trama = (c, a) => { const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().translate(X(MON[0]) - ox, X(MON[1]) - oy).rotate(a).scale(1 / c.S)); return p; };
    const gris = trama(losa, 5.4), calle = trama(adoquin, 5.4); g.save(); g.lineJoin = 'round';
    g.beginPath(); traza(g, AFUERA, ox, oy); traza(g, BORDE, ox, oy); g.fillStyle = calle; g.fill('evenodd');            // calzada adoquinada, a nivel de la vereda
    g.strokeStyle = '#8b8882'; g.lineWidth = 1.6; g.beginPath(); traza(g, AFUERA, ox, oy); traza(g, BORDE, ox, oy); g.stroke();
    for (let i = 0; i < 4; i++) { const a = CALLES[i], b = CALLES[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, q = (t, o) => [a[0] + ux * t + uy * o, a[1] + uy * t - ux * o]; g.beginPath(); traza(g, [q(2.6, 2.35), q(l - 2.6, 2.35), q(l - 2.6, 4.4), q(2.6, 4.4)], ox, oy); g.fillStyle = gris; g.fill(); } // vereda de enfrente
    g.beginPath(); traza(g, BORDE, ox, oy); traza(g, CESPED, ox, oy); g.fillStyle = gris; g.fill('evenodd');               // el anillo de vereda
    g.save(); g.beginPath(); traza(g, CESPED, ox, oy); g.clip();
    const sendas = extra => { for (const [a, b, w] of SENDAS) { g.lineWidth = w * TS + extra; g.beginPath(); g.moveTo(X(a[0]) - ox, X(a[1]) - oy); g.lineTo(X(b[0]) - ox, X(b[1]) - oy); g.stroke(); } for (const [c, r] of RONDAS) { g.beginPath(); g.arc(X(c[0]) - ox, X(c[1]) - oy, r * TS + extra / 2, 0, 7); g.fill(); } };
    g.strokeStyle = g.fillStyle = '#8f8a80'; sendas(1.8); g.strokeStyle = g.fillStyle = gris; sendas(0); g.restore();
    g.strokeStyle = '#8f8a80'; g.lineWidth = 0.9; for (const [c, r] of RONDAS) for (const k of [1, 0.94]) { g.beginPath(); g.arc(X(c[0]) - ox, X(c[1]) - oy, r * TS * k - 2, 0, 7); g.stroke(); } // guardas de las rondas
    const verde = '#3c7a2e'; g.lineWidth = 1; for (const c of Z.cuadros) { g.save(); g.translate(X(c[0]) - ox, X(c[1]) - oy); g.rotate(0.095); g.fillStyle = verde; g.strokeStyle = '#8f8a80'; g.fillRect(-10, -10, 20, 20); g.strokeRect(-10, -10, 20, 20); g.restore(); }
    g.restore();
  };

  // ================================================================ frentes dibujados
  // El lienzo mide lo mismo que la pared, en px del mundo; z = 0 es la vereda. d.noche es la máscara de ventanas encendidas.
  const ESC = 7, CELU = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); // en celulares los frentes van más chicos: entre todos los lugares suman mucha memoria
  function lienzo(W, H, pinta, esc = ESC) {
    const S = Math.min(esc * (CELU ? 0.6 : 1), 2048 / W), hoja = S => { const c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const g = c.getContext('2d'); g.scale(S, S); return [c, g]; };
    const [c, g] = hoja(S), [n, h] = hoja(S / 2); h.fillStyle = '#000'; h.fillRect(0, 0, W, H); let k = 3;
    const d = { g, W, H,
      R(s0, s1, z0, z1, col) { g.fillStyle = col; g.fillRect(s0, H - z1, s1 - s0, z1 - z0); },
      forma(q, s, w, z0, z1, arco) { q.beginPath(); if (arco) { const r = Math.min(w, z1 - z0); q.moveTo(s - w, H - z0); q.lineTo(s - w, H - z1 + r); q.ellipse(s, H - z1 + r, w, r, 0, Math.PI, 0); q.lineTo(s + w, H - z0); } else q.rect(s - w, H - z1, w * 2, z1 - z0); q.fill(); },
      arco(s, w, z0, z1, col) { g.fillStyle = col; d.forma(g, s, w, z0, z1, 1); },
      // abertura: marco, hoja oscura con reflejo, parteluz y travesaño
      vent(s, w, z0, z1, o = {}) {
        if (o.marco) { g.fillStyle = o.marco; d.forma(g, s, w + (o.m || 0.9), z0, z1 + (o.m || 0.9), o.arco); }
        g.fillStyle = o.hoja || '#26323c'; d.forma(g, s, w, z0, z1, o.arco); const br = g.createLinearGradient(0, H - z1, 0, H - z0); br.addColorStop(0, 'rgba(170,200,215,.42)'); br.addColorStop(0.55, 'rgba(120,150,170,.08)'); br.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = br; d.forma(g, s, w, z0, z1, o.arco);
        const cr = o.cruz || '#10161a'; if (!o.ciega) { d.R(s - 0.18, s + 0.18, z0, z1 - (o.arco ? 0.4 : 0), cr); if (z1 - z0 > 7) d.R(s - w, s + w, z0 + (z1 - z0) * 0.68, z0 + (z1 - z0) * 0.68 + 0.3, cr); }
        k = (k * 16807) % 2147483647; if (o.luz || k % 100 < 46) { h.fillStyle = '#ffdc9c'; d.forma(h, s, w, z0 + (z1 - z0) * (o.luz ? 0 : 0.1), z1, o.arco); h.fillStyle = '#000'; h.fillRect(s - 0.18, H - z1, 0.36, z1 - z0); } },
      hilada(s0, s1, z0, z1, paso, col = 'rgba(0,0,0,.13)') { for (let z = z0; z < z1; z += paso) d.R(s0, s1, z, z + 0.3, col); },
      pilastra(s, w, z0, z1, col, sombra = 'rgba(0,0,0,.2)') { d.R(s - w, s + w, z0, z1, col); d.R(s + w, s + w + 0.5, z0, z1, sombra); d.R(s - w * 1.35, s + w * 1.35, z1 - 1.6, z1, col); d.R(s - w * 1.35, s + w * 1.35, z1 - 2, z1 - 1.6, sombra); d.R(s - w * 1.3, s + w * 1.3, z0, z0 + 1.2, col); },
      fronton(s, w, z, h2, col, curvo) { g.fillStyle = 'rgba(0,0,0,.22)'; for (const [b, c2] of [[0.6, 'rgba(0,0,0,.22)'], [0, col]]) { g.fillStyle = c2; g.beginPath(); g.moveTo(s - w, H - z + b); if (curvo) g.quadraticCurveTo(s, H - z - h2 * 2 + b, s + w, H - z + b); else { g.lineTo(s, H - z - h2 + b); g.lineTo(s + w, H - z + b); } g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(s - w * 0.7, H - z - 0.4); if (curvo) g.quadraticCurveTo(s, H - z - h2 * 1.45, s + w * 0.7, H - z - 0.4); else { g.lineTo(s, H - z - h2 * 0.66); g.lineTo(s + w * 0.7, H - z - 0.4); } g.fill(); },
      balaustres(s0, s1, z0, z1, col, fondo) { if (fondo) d.R(s0, s1, z0, z1, fondo); d.R(s0, s1, z1 - 0.9, z1, col); d.R(s0, s1, z0, z0 + 0.6, col); for (let s = s0 + 0.5; s < s1 - 0.3; s += 1.5) { d.R(s, s + 0.7, z0, z1, col); g.fillStyle = col; g.beginPath(); g.ellipse(s + 0.35, H - (z0 + (z1 - z0) * 0.4), 0.6, (z1 - z0) * 0.22, 0, 0, 7); g.fill(); } },
      guirnalda(s, w, z, cae, col) { g.strokeStyle = col; g.lineCap = 'round'; for (const [lw, c2, b] of [[1.7, 'rgba(0,0,0,.22)', 0.5], [1.3, col, 0]]) { g.lineWidth = lw; g.strokeStyle = c2; g.beginPath(); g.moveTo(s - w, H - z + b); g.quadraticCurveTo(s - w / 2, H - z + cae * 2 + b, s, H - z + b); g.quadraticCurveTo(s + w / 2, H - z + cae * 2 + b, s + w, H - z + b); g.stroke(); } g.fillStyle = col; for (const e of [-w, 0, w]) { g.beginPath(); g.ellipse(s + e, H - z + cae * 0.6, 0.9, cae * 0.8, 0, 0, 7); g.fill(); } },
      florón(s, z, r, col) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(s + 0.3, H - z + 0.4, r, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(s, H - z, r, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(s, H - z, r * 0.45, 0, 7); g.fill(); },
      texto(t, s, z, alto, col, ancho) { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + alto + 'px Georgia, serif'; g.fillText(t, s, H - z, ancho); },
      cornisa(z, col, alto = 2.4) { d.R(0, W, z, z + alto, col); d.R(0, W, z - 0.8, z, 'rgba(0,0,0,.28)'); for (let s = 0.6; s < W; s += 2.2) d.R(s, s + 1, z - 1.2, z, col); },
    };
    pinta(d); return { c, n };
  }
  Z.lienzo = lienzo;
  // Jefatura: dos plantas en piedra beige, ventanas dobles en arco abajo, balcones arriba y el cuerpo central con frontis curvo
  function jefatura(d) {
    const { W, H } = d, p = '#cbbb9c', cl = '#ddd0b4', os = '#a6977a', c = W / 2, m = '#5b4a3c'; d.R(0, W, 0, H, p); d.R(0, W, 0, 3.2, '#6d5148'); d.R(0, W, 3.2, 6, cl); d.R(0, W, 6, 6.4, os);
    d.hilada(0, W, 7.4, 22, 1.9); d.R(0, W, 22.6, 24.6, cl); d.R(0, W, 22, 22.6, os);
    for (const s of Z.jef.vanos) { const cen = Math.abs(s - c) < 25; if (cen) { d.arco(s, 4.6, 0.6, 20, cl); d.vent(s, 3.4, 0.6, 18.4, { arco: 1, hoja: '#2c211b', luz: 1 }); } else { d.arco(s, 5, 6.4, 20.4, cl); for (const e of [-2.05, 2.05]) d.vent(s + e, 1.65, 6.6, 17, { arco: 1, hoja: '#3a352c', cruz: '#8a806a' }); d.florón(s, 20.8, 1.1, cl); }
      d.vent(s, 2.7, 25.6, 38, { marco: cl, m: 1.1, hoja: '#7c8a86', cruz: '#e4dcc8' }); d.R(s - 2.7, s - 1.5, 25.6, 38, '#cfc6ae'); d.R(s + 1.5, s + 2.7, 25.6, 38, '#cfc6ae'); d.fronton(s, 4.4, 39.2, 1.7, cl, 1); d.florón(s, 40.2, 1, cl); if (!cen) { d.arco(s, 3, 20.6, 24, cl); } }
    for (const s of Z.jef.pilas) { d.R(s - 1.7, s + 1.7, 3.2, 42, cl); d.hilada(s - 1.7, s + 1.7, 6, 41, 1.9); d.R(s + 1.7, s + 2.2, 6, 42, 'rgba(0,0,0,.18)'); d.florón(s, 40.6, 1, os); }
    d.R(0, W, H - 4, H, cl); d.cornisa(H - 4, cl, 1.6); d.R(0, 0, 0, 0, m);
  }
  // Escuela Sarmiento: una planta alta terracota con columnas corintias, frontis en arco sobre cada ventana y balaustrada
  const escuela = portal => d => {
    const { W, H } = d, p = '#c45d3d', cl = '#d87551', os = '#8f3d26', n = Z.esc.n(W), paso = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 7, '#b75536'); d.R(0, W, 7, 7.8, cl); d.hilada(0, W, 8.6, 26, 2.2, 'rgba(70,15,0,.16)');
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * paso, por = portal && Math.abs(i - (n - 1) / 2) < 1.2, med = por && Math.abs(i - (n - 1) / 2) < 0.4;
      if (med) { d.arco(s, 5.4, 1, 24.4, cl); d.vent(s, 4, 1, 22.6, { arco: 1, hoja: '#1c1512', luz: 1 }); } else if (por) { d.vent(s, 3.1, 1, 19, { marco: cl, hoja: '#1c1512' }); d.R(s - 4.2, s + 4.2, 19.8, 21, cl); }
      else { d.vent(s, 3.4, 8, 20.4, { marco: cl, m: 1.2, hoja: '#1a1d22', cruz: '#0c0e10' }); d.balaustres(s - 4.2, s + 4.2, 3.4, 7.2, '#f0ece4', os); d.R(s - 5, s + 5, 20.8, 22, cl); d.R(s - 5, s + 5, 20.3, 20.8, os); d.fronton(s, 4, 22, 2.5, cl, 1); d.florón(s, 23.3, 1, p); d.R(s - 5, s - 3.9, 8, 20.8, cl); d.R(s + 3.9, s + 5, 8, 20.8, cl); } }
    for (let i = 0; i <= n; i++) d.pilastra(Math.min(W - 1.4, Math.max(1.4, i * paso)), 1.5, 7.8, 27.4, cl, 'rgba(70,15,0,.35)');
    d.R(0, W, 27.4, 29, cl); d.cornisa(30.6, cl, 1.8); d.balaustres(0, W, H - 3.6, H, cl, os); d.R(0, W, 32.2, H - 3.6, cl);
  };
  // Casa de Gobierno: basamento blanco, galería de columnas rosadas y ventanas en arco detrás
  const rosada = portal => d => {
    const { W, H } = d, p = '#df8c9b', cl = '#f2b6bf', os = '#a85a6a', n = Z.ros.n(W), paso = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 10, '#efeef0'); d.R(0, W, 9, 10.4, '#fbfafa'); d.R(0, W, 0, 1.6, '#c9c8cc'); d.hilada(0, W, 11.6, 32, 2);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * paso, med = portal && i === (n - 1) / 2, gal = portal && !med && Math.abs(i - (n - 1) / 2) < 4.2; if (gal) d.R(s - paso / 2, s + paso / 2, 10.4, 33, '#b96b7a');
      if (med) { d.arco(s, 6.8, 0.6, 32, cl); d.vent(s, 5.2, 0.6, 30, { arco: 1, hoja: '#3c2228', luz: 1 }); } else { d.arco(s, 4.2, 10.4, 29, cl); d.vent(s, 3, 11, 27, { arco: 1, hoja: '#2b2a33', cruz: '#e9b4bd' }); d.balaustres(s - 4.6, s + 4.6, 6.2, 10.4, '#fbfafa', '#c9b9bf'); if (!gal) d.fronton(s, 4.6, 30.4, 1.8, cl, i % 2); } }
    for (let i = 0; i <= n; i++) d.pilastra(Math.min(W - 1.5, Math.max(1.5, i * paso)), 1.5, 10.4, 34, cl, 'rgba(90,10,30,.3)');
    d.R(0, W, 34, 36.4, cl); d.cornisa(38, cl, 2); d.balaustres(0, W, H - 4, H, cl, os); d.R(0, W, 40, H - 4, cl);
  };
  // Legislatura: gris perla con pilastras blancas y frontones triangulares
  function legislatura(d) {
    const { W, H } = d, p = '#c4c6c4', cl = '#eceae3', n = 9, paso = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 9, '#aeb0ae'); d.R(0, W, 9, 10, cl); d.hilada(0, W, 1, 9, 2);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * paso, med = i === 4; d.vent(s, med ? 4 : 2.9, med ? 1 : 11, 27, { marco: cl, hoja: med ? '#3a2a20' : '#2a323a', luz: med }); if (med) d.fronton(s, 8, 29.4, 4, cl); else d.fronton(s, 4.8, 28.8, 2.6, cl); d.balaustres(s - 3.6, s + 3.6, 7.4, 10.6, cl, '#8f918f'); }
    for (let i = 0; i <= n; i++) d.pilastra(Math.min(W - 1.4, Math.max(1.4, i * paso)), 1.4, 10, 34, cl); d.R(0, W, 34, 36, cl); d.cornisa(37.4, cl, 2); d.balaustres(0, W, H - 3.4, H, cl, '#9a9c9a');
  }
  // La Merced, costado: recova baja de arcos anchos y ventanas en arco arriba, entre contrafuertes
  function merced(d) {
    const { W, H } = d, p = '#eee9dc', cl = '#fdfbf4', n = 11, paso = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 2, '#b9b3a4');
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * paso; d.arco(s, 8, 1.4, 21, cl); d.vent(s, 6.4, 1.4, 19, { arco: 1, hoja: '#4b463f', ciega: 1 }); d.vent(s, 2.6, 29, 40, { arco: 1, marco: cl, hoja: '#35414a' }); }
    d.R(0, W, 23, 25, cl); d.R(0, W, 22.4, 23, 'rgba(0,0,0,.25)'); for (let i = 0; i <= n; i++) d.pilastra(Math.min(W - 1, Math.max(1, i * paso)), 1.1, 25, 44, cl); d.cornisa(H - 4, cl, 2);
  }
  // Teatro Vera: tres planos (ala, cuerpo central, ala) en amarillo pálido con guirnaldas, leones y la hilera de ventanas altas
  const vera = (central) => d => {
    const { W, H } = d, p = '#e8d6a4', cl = '#faf0cc', os = '#c4a75e', c = W / 2, mad = '#6a3322'; d.R(0, W, 0, H, p); d.R(0, W, 0, 24, '#dcc692'); d.hilada(0, W, 3, 24, 2.3, 'rgba(90,60,0,.12)'); d.R(0, W, 24, 26, cl); d.R(0, W, 23.4, 24, 'rgba(90,60,0,.3)');
    if (central) { for (const s of [-6.4, 6.4]) { d.vent(c + s, 4.8, 1, 19.6, { marco: cl, m: 1.2, hoja: mad, luz: 1, cruz: '#3a1a10' }); d.florón(c + s, 12, 1.8, '#c98a4a'); }
      for (const s of [-3.9, 3.9]) d.vent(c + s, 3, 27.4, 45, { arco: 1, marco: cl, m: 1, hoja: mad, cruz: '#f0dca8', luz: 1 }); for (const s of [-10, 10]) { d.R(c + s - 1.4, c + s + 1.4, 26, 47, cl); for (let z = 28; z < 45; z += 3) d.florón(c + s, z, 0.7, os); } d.R(c - 13, c + 13, 47, 49, cl); d.florón(c, 50.6, 1.8, cl); d.guirnalda(c, 6, 51, 1.6, cl);
      for (let i = -2; i <= 2; i++) { d.vent(c + i * 5, 1.85, 59, 68.6, { marco: cl, m: 0.6, hoja: mad, cruz: '#c89a70' }); } d.balaustres(c - 13, c + 13, 54.6, 58.6, cl, os);
      for (const s of [-1, 1]) { const q = c + s * (W / 2 - 6); d.R(q - 5, q + 5, 26, 70, '#ecdcb0'); d.R(q + 5 * 0.98, q + 5.5, 26, 70, 'rgba(90,60,0,.18)'); d.florón(q, 51, 2.6, cl); d.guirnalda(q, 3.6, 66, 2.6, cl); d.arco(q, 3.4, 8, 15, cl); d.R(q - 2, q + 2, 7, 12.6, os); }
    } else { d.R(3, W - 3, 28, 52, cl); d.R(3.6, W - 3.6, 28.6, 51.4, '#e2cd98'); d.guirnalda(c, W * 0.24, 48, 3, cl); for (const s of [-0.3, 0, 0.3]) { d.fronton(c + s * W, 2.6, 30.4, 3, cl); } d.R(3, W - 3, 53, 54, cl);
      for (let i = -1.5; i <= 1.5; i++) d.vent(c + i * 5, 1.8, 59, 68, { marco: cl, m: 0.6, hoja: mad, cruz: '#c89a70' }); d.balaustres(c - 10.4, c + 10.4, 54.8, 58.6, cl, os); for (const s of [-1, 1]) d.florón(c + s * 14.2, 63, 1.9, cl); d.R(0, 0, 0, 0, os); }
    d.cornisa(72.4, cl, 2.4); d.R(0, W, 74.8, H, p); d.guirnalda(c, W * 0.22, 78.4, 1, cl);
  };
  function anexo(d) { const { W, H } = d, p = '#dcd5c5', cl = '#f1ecdf', n = Math.max(3, Math.round(W / 15)), paso = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 2.6, '#a49c8c'); d.hilada(0, W, 3, 14, 2); d.R(0, W, 15, 16.6, cl);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * paso; d.vent(s, 3, 3, 13, { marco: cl, hoja: '#2e3336' }); d.vent(s, 2.6, 18, 27, { marco: cl, hoja: '#39424a' }); } for (let i = 0; i <= n; i++) d.pilastra(Math.min(W - 1, Math.max(1, i * paso)), 0.9, 16.6, 29.6, cl); d.cornisa(30.4, cl, 1.6); d.R(0, W, 32, H, cl); }

  // ================================================================ volumen
  Z.build3d = function (A) {
    const { Geo, rgb, mul, quad4, tri3, obox, prism8 } = A, sale = [], nueva = () => { const g = Geo(); sale.push({ g }); return g; };
    // cono truncado de n lados entre dos puntos cualesquiera (patas, brazos, columnas, cúpulas)
    function tubo(g, a, b, r0, r1, col, n = 8, tapa = 1, ach = 1) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map(v => v / l), h = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = cr(w, h), k = Math.hypot(...u0), u = u0.map(v => v / k), v = cr(w, u);
      const pt = (c, r, i) => { const t = (i + 0.5) / n * 6.28319, x = Math.cos(t) * r * ach, y = Math.sin(t) * r; return [0, 1, 2].map(q => c[q] + u[q] * x + v[q] * y); };
      for (let i = 0; i < n; i++) { quad4(g, pt(a, r0, i), pt(a, r0, i + 1), pt(b, r1, i + 1), pt(b, r1, i), col); if (tapa && r1 > 0.05) tri3(g, pt(b, r1, i), pt(b, r1, i + 1), b, col); if (tapa > 1) tri3(g, pt(a, r0, i + 1), pt(a, r0, i), a, col); } }
    const cil = (g, x, y, r0, r1, z0, z1, col, n = 16) => tubo(g, [x, y, z0], [x, y, z1], r0, r1, col, n);
    const bola = (g, x, y, z, r, col) => { for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + k * Math.PI / 4, b = a + Math.PI / 4; cil(g, x, y, r * Math.cos(a), r * Math.cos(b), z + r * Math.sin(a), z + r * Math.sin(b), col, 8); } };
    const torneado = (g, x, y, perfil, col, n) => { for (let i = 0; i + 1 < perfil.length; i++) if (perfil[i][1] < perfil[i + 1][1]) cil(g, x, y, perfil[i][0], perfil[i + 1][0], perfil[i][1], perfil[i + 1][1], col, n); else cil(g, x, y, perfil[i][0], perfil[i + 1][0], perfil[i][1], perfil[i + 1][1] + 0.01, col, n); }; // [radio, z]
    // pared vista desde afuera: a queda a la izquierda y b a la derecha; P(s, z, o) con o hacia la calle
    function cara(a, b) { const [x0, y0] = px(a), [x1, y1] = px(b), W = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / W, uy = (y1 - y0) / W, Q = (s, z, o = 0) => [x0 + ux * s - uy * o, y0 + uy * s + ux * o, z];
      return { W, P: Q, caja(g, s0, s1, o0, o1, z0, z1, col, k = 0.86) { const c = Q((s0 + s1) / 2, 0, (o0 + o1) / 2); obox(g, c[0], c[1], -ux, -uy, (s1 - s0) / 2, (o1 - o0) / 2, z0, z1, col, mul(col, k)); },
        lamina(H, pinta, s0 = 0, s1 = W, o = 0.35) { const g = Geo(), { c, n } = lienzo(s1 - s0, H, pinta); quad4(g, Q(s0, 0, o), Q(s1, 0, o), Q(s1, H, o), Q(s0, H, o), [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); sale.push({ g, dibujo: c, noche: n }); } }; }
    const col3 = (g, f, s, o, r, z0, z1, col) => { const [x, y] = f.P(s, 0, o); obox(g, x, y, 1, 0, r * 1.4, r * 1.4, z0, z0 + 1.4, col, col); cil(g, x, y, r, r * 0.86, z0 + 1.4, z1 - 2.4, col, 10); cil(g, x, y, r * 0.86, r * 1.5, z1 - 2.4, z1 - 0.7, col, 10); obox(g, x, y, 1, 0, r * 1.5, r * 1.5, z1 - 0.7, z1, col, col); };
    const baranda = (g, f, s0, s1, o, z0, z1, col) => { f.caja(g, s0, s1, o - 0.7, o + 0.7, z1 - 0.9, z1, col); f.caja(g, s0, s1, o - 0.6, o + 0.6, z0, z0 + 0.6, col); const n = Math.max(1, Math.round((s1 - s0) / 1.9)); for (let i = 0; i < n; i++) { const [x, y] = f.P(s0 + (s1 - s0) * (i + 0.5) / n, 0, o); cil(g, x, y, 0.5, 0.35, z0 + 0.6, z1 - 0.9, col, 5); } };
    const balcon = (g, f, s0, s1, sale2, z, col) => { f.caja(g, s0, s1, 0, sale2, z - 1.6, z, col); for (const s of [s0 + 1.4, s1 - 1.4]) f.caja(g, s - 0.8, s + 0.8, 0, sale2 * 0.7, z - 4, z - 1.6, col); baranda(g, f, s0, s1, sale2 - 0.7, z, z + 4.4, col); for (const s of [s0 + 0.5, s1 - 0.5]) f.caja(g, s - 0.5, s + 0.5, 0, sale2, z, z + 4.4, col); };
    // frontis semicircular macizo, sobre el parapeto
    const timpano = (g, f, s, w, o0, o1, z, h, col) => { const M = 9; for (let i = 0; i < M; i++) { const a = Math.PI * i / M, b = Math.PI * (i + 1) / M, p = (t, o) => f.P(s - Math.cos(t) * w, z + Math.sin(t) * h, o); tri3(g, f.P(s, z, o1), p(a, o1), p(b, o1), mul(col, 0.94)); tri3(g, f.P(s, z, o0), p(a, o0), p(b, o0), mul(col, 0.8)); quad4(g, p(a, o0), p(b, o0), p(b, o1), p(a, o1), col); } };
    const figura = (g, x, y, z, h, col, a = 0) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v, w) => [x + c * u - s * v, y + s * u + c * v, z + w * h]; tubo(g, q(0, 0, 0), q(0, 0, 0.5), h * 0.17, h * 0.12, col, 7); tubo(g, q(0, 0, 0.5), q(0, 0, 0.8), h * 0.11, h * 0.14, col, 7); bola(g, x, y, z + h * 0.91, h * 0.085, col); tubo(g, q(0, h * 0.13, 0.78), q(h * 0.14, h * 0.12, 0.55), h * 0.045, h * 0.035, col, 5); tubo(g, q(0, -h * 0.13, 0.78), q(h * 0.1, -h * 0.17, 0.62), h * 0.045, h * 0.035, col, 5); };
    Z.kit = { tubo, cil, bola, torneado, cara, baranda, balcon, timpano, sale, nueva }; // para centro.js

    const g = nueva(), blanco = rgb('#f3f2ec'), hierro = rgb('#2f3a36'), bronce = rgb('#5d7059'), piedra = rgb('#c3b290');

    // ---------------------------------------------------------------- monumento a San Martín: mira al este, a la fuente y a la Casa de Gobierno
    { const [mx, my] = px(MON), c = Math.cos(0.09), s = Math.sin(0.09), Q = (u, v, z) => [mx + c * u - s * v, my + s * u + c * v, z], B = (u, v, a, b, z0, z1, col) => { const p = Q(u, v, 0); obox(g, p[0], p[1], -c, -s, a, b, z0, z1, col, mul(col, 0.9)); };
      // canteros: dos medialunas de pasto con flores, cordón, y los postes con cadenas
      const R = 45, pasto = rgb('#4f8a38'), cordon = rgb('#a9a498'), oct = Array.from({ length: 9 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [Math.cos(a) * R, Math.sin(a) * R]; });
      for (const m of [1, -1]) { const q = [[-41, 9 * m], [-R * 0.924, R * 0.383 * m], [-R * 0.383, R * 0.924 * m], [R * 0.383, R * 0.924 * m], [R * 0.924, R * 0.383 * m], [41, 9 * m]]; for (let i = 1; i + 1 < q.length; i++) tri3(g, Q(...q[0], 1.7), Q(...q[i], 1.7), Q(...q[i + 1], 1.7), pasto);
        for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = Q((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; obox(g, p[0], p[1], c * u - s * v, s * u + c * v, l / 2 + 0.6, 0.8, 0, 2.3, cordon, mul(cordon, 0.85)); }
        for (let i = 0; i < 26; i++) { const t = i / 25, u = -34 + 68 * t, v = (22 + (i * 7 % 5) * 3.4 * (1 - Math.abs(2 * t - 1) * 0.7)) * m, p = Q(u, v, 0), f = ['#3f7a30', '#5f9a3a', '#4a8a34', i % 10 < 5 ? '#e8c23a' : '#f4f0e2', '#3a7230'][i % 5]; bola(g, p[0], p[1], 2.6, 1.6 + (i % 3) * 0.5, rgb(f)); } }
      for (let i = 0; i < 8; i++) { const a = oct[i], b = oct[i + 1], p = Q(...a, 0); cil(g, p[0], p[1], 1.5, 1.1, 0, 9, hierro, 8); bola(g, p[0], p[1], 10, 1.4, hierro); if (Math.abs(a[0] - b[0]) < 1) continue; for (let k = 0; k < 7; k++) { const h = t => 8.4 - Math.sin(Math.PI * t) * 4, t0 = k / 7, t1 = (k + 1) / 7; tubo(g, Q(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, h(t0)), Q(a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1, h(t1)), 0.5, 0.5, hierro, 4, 0); } }
      // zócalo escalonado, basamento con pilastras, coronas y relieves de bronce al norte y al sur
      B(0, 0, 27, 19.5, 0, 4.6, piedra); B(0, 0, 25.6, 18, 4.6, 5.6, mul(piedra, 1.08)); B(0, 0, 23, 16, 5.6, 9.6, piedra); B(0, 0, 21.6, 14.6, 9.6, 10.8, mul(piedra, 1.08)); B(0, 0, 18, 11.6, 10.8, 29, mul(piedra, 0.96));
      for (const m of [1, -1]) { for (const e of [1, -1]) { B(e * 12.6, m * 12.4, 2, 1.6, 10.8, 28, mul(piedra, 1.05)); B(e * 12.6, m * 12.6, 2.6, 2.1, 27, 29.4, mul(piedra, 1.1)); B(e * 18.6, m * 9, 2.4, 3, 10.8, 25, piedra); B(e * 18.6, m * 9, 2.8, 3.4, 23.4, 25.4, mul(piedra, 0.7)); B(e * 22, m * 16.4, 3.4, 0.7, 6, 8.8, mul(bronce, 0.55)); }
        B(0, m * 12.2, 10.4, 0.9, 12.6, 27, mul(bronce, 0.6)); let k = 5; for (let i = 0; i < 96; i++) { k = k * 16807 % 2147483647; const u = -9.4 + (i % 24) * 0.82, z = 13 + (i >> 5) * 3.6 + (k >> 3) % 100 / 50; tubo(g, Q(u, m * 13, z), Q(u + (k % 7 - 3) * 0.5, m * 13.7, z + 1.4 + (k >> 5) % 3), 0.75, 0.6, mul(bronce, 0.62 + k % 30 / 100), 5, 2); } }
      B(18.4, 0, 0.8, 4.6, 15, 24, mul(bronce, 0.65));
      // el peñasco: anillos de bloques irregulares
      { const n = 15, capas = [[29, 21, 14.6], [33.5, 23, 16.4], [39, 22, 15.6], [44.5, 19, 13.4], [49.5, 14.5, 10], [52.6, 9.5, 6.4]], az = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
        const pt = (j, i) => { const [z, a, b] = capas[j], t = (i % n + (j % 2) * 0.5) / n * 6.28319, r = 0.9 + az(i % n, j) * 0.2; return Q(Math.cos(t) * a * r, Math.sin(t) * b * r, z + (j && j < 5 ? (az(i % n, j + 9) - 0.5) * 2.6 : 0)); };
        const tono = (i, j) => mul(rgb(['#b7a78a', '#a4967e', '#c2b08e', '#94897a', '#ad9a78'][Math.floor(az(i, j + 3) * 5)]), 0.86 + az(j, i) * 0.22);
        for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const a = pt(j, i), b = pt(j, i + 1), d = pt(j + 1, i), e = pt(j + 1, i + 1); j % 2 ? (tri3(g, a, b, d, tono(i, j)), tri3(g, b, e, d, tono(i, j))) : (tri3(g, a, b, e, tono(i, j)), tri3(g, a, e, d, tono(i, j))); }
        const top = Q(0, 0, 53.4); for (let i = 0; i < n; i++) tri3(g, pt(5, i), pt(5, i + 1), top, tono(i, 7));
        for (let i = 0; i < 26; i++) { const j = i % 4, t = az(i, 21) * 6.283, [z, a, b] = capas[j], p = Q(Math.cos(t) * a * 0.94, Math.sin(t) * b * 0.94, 0), w = 2.4 + az(i, 5) * 2.4; obox(g, p[0], p[1], Math.cos(t + 1.4), Math.sin(t + 1.4), w, w * 0.7, z - 1, z + 2.6 + az(i, 8) * 1.8, tono(i, 13), mul(tono(i, 13), 0.86)); } }
      // caballo en corveta y jinete, calcados de la foto de costado: (u, z) en la vista lateral, v hacia la derecha del caballo
      const K = 0.094, O = (X0, Y0, v = 0) => Q((478 - X0) * K, v, 52.6 + (352 - Y0) * K), t = (a, b, r0, r1, n = 7, cl = bronce, ach = 1) => tubo(g, O(...a), O(...b), r0 * K, r1 * K, cl, n, 2, ach), os = mul(bronce, 0.82), luz = mul(bronce, 1.18);
      t([585, 212], [540, 200], 30, 47, 9); t([540, 200], [470, 212], 47, 42, 9); t([470, 212], [395, 196], 42, 44, 9); t([395, 196], [350, 182], 44, 28, 9);           // grupa, barril y pecho
      t([385, 180], [352, 120], 40, 27, 8); t([352, 120], [322, 84], 27, 18, 8); t([330, 92], [312, 122], 20, 16, 7); t([312, 122], [318, 158], 15, 9, 7);                   // cuello arqueado y cabeza
      for (const v of [-0.9, 0.9]) t([322, 84, v], [306, 66, v], 6, 1.5, 4); for (let i = 0; i < 6; i++) t([328 + i * 13, 74 + i * 14], [350 + i * 12, 92 + i * 15], 9, 13, 5, os); // orejas y crines
      for (const [v, a] of [[-2.4, 0], [2.4, 14]]) { t([545, 220, v], [500 + a, 272, v], 30, 17, 7); t([500 + a, 272, v], [524 + a, 312, v], 16, 10, 6); t([524 + a, 312, v], [500 + a, 342, v], 10, 9, 6); t([500 + a, 342, v], [482 + a, 354, v], 11, 13, 6, os); } // patas, apoyadas
      t([372, 214, -2.2], [300, 226, -2.4], 22, 12, 7); t([300, 226, -2.4], [288, 286, -2.4], 11, 8, 6); t([288, 286, -2.4], [286, 308, -2.4], 9, 10, 6, os); t([372, 214, 2.2], [306, 238, 2.4], 22, 12, 7); t([306, 238, 2.4], [304, 270, 2.4], 11, 8, 6); t([304, 270, 2.4], [328, 288, 2.4], 9, 10, 6, os); // manos en el aire
      t([588, 206], [622, 198], 11, 17, 6, os); t([622, 198], [660, 250], 17, 20, 6, os); t([660, 250], [716, 306], 20, 3, 6, os);                                                  // cola al viento
      t([500, 172], [412, 172], 42, 42, 8, os, 1.06); t([462, 186], [474, 126], 24, 21, 8, luz); t([474, 126], [477, 84], 21, 25, 8, luz); t([477, 82], [480, 66], 9, 9, 6, luz);     // mandil, torso
      { const p = O(481, 54); bola(g, p[0], p[1], p[2], 1.35, luz); } t([500, 40], [462, 44], 13, 11, 6, os); t([481, 42], [482, 28], 14, 7, 6, os);                              // cabeza y falucho
      t([474, 86, 2.2], [440, 78, 2.8], 10, 8, 6, luz); t([440, 78, 2.8], [402, 64, 2.8], 8, 5, 6, luz); t([478, 90, -2.2], [454, 122, -3], 10, 8, 6, luz); t([454, 122, -3], [424, 112, -1.6], 8, 6, 6, luz); // el brazo derecho señala adelante
      for (const v of [-4.4, 4.4]) { t([466, 178, v * 0.7], [432, 214, v], 14, 11, 6, luz); t([432, 214, v], [440, 258, v], 10, 8, 6, os); t([446, 264, v], [418, 268, v], 7, 5, 5, os); } t([490, 120], [520, 196], 18, 26, 6, os, 1.5); } // piernas, botas y faldón

    // ---------------------------------------------------------------- fuente: pileta redonda, base de cuatro lóbulos y dos platos
    { const [x, y] = px(FUE), w = blanco, celeste = rgb('#4f9fc4'), n = 28, anillo = (r0, r1, z0, z1, col) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, p = (t, r, z) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; quad4(g, p(a, r1, z0), p(b, r1, z0), p(b, r1, z1), p(a, r1, z1), mul(col, 0.9)); quad4(g, p(a, r0, z1), p(b, r0, z1), p(b, r1, z1), p(a, r1, z1), col); quad4(g, p(a, r0, z0), p(b, r0, z0), p(b, r0, z1), p(a, r0, z1), celeste); } };
      anillo(28, 31, 0, 4.4, w); anillo(27.4, 32, 4.4, 5.6, w); cil(g, x, y, 28, 28, 1, 2.8, rgb('#3f9cba'), n);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.88, u = x + Math.cos(a) * 9, v = y + Math.sin(a) * 9; cil(g, u, v, 7.6, 7.6, 2, 6, w, 12); cil(g, u, v, 8.2, 8.2, 6, 7, w, 12); cil(g, u, v, 6.2, 6.2, 7, 7.2, rgb('#a9d6e2'), 12); }
      cil(g, x, y, 9, 8, 2, 9, w, 12); obox(g, x, y, 0.64, 0.77, 5.4, 5.4, 9, 18, w, mul(w, 0.92)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.88, u = Math.cos(a), v = Math.sin(a); tubo(g, [x + u * 5, y + v * 5, 19.6], [x + u * 9, y + v * 9, 17], 1.7, 1.9, w, 7, 2); tubo(g, [x + u * 9, y + v * 9, 17], [x + u * 7.4, y + v * 7.4, 12], 1.9, 0.9, w, 7, 2); }
      torneado(g, x, y, [[6, 18], [6, 19], [3.6, 20], [3, 26], [3.4, 29], [5, 30.4], [11, 33.6], [11.6, 34.4], [11.6, 35.4]], w, 18); cil(g, x, y, 10.8, 10.8, 35.4, 35.6, rgb('#8fcbdc'), 18); torneado(g, x, y, [[3, 35.4], [3.4, 37], [1.8, 39], [2.2, 44], [3.2, 45.4], [6.8, 47.6], [6.8, 48.6]], w, 14); torneado(g, x, y, [[2.8, 48.6], [3, 50], [1.9, 51], [2.2, 52.6], [1.4, 54], [1.6, 55.6], [0.9, 57], [0.3, 62]], w, 10); }

    // ---------------------------------------------------------------- glorieta sin techo: ocho lados, balaustrada, columnas con globo y escalera hacia el monumento
    { const [x, y] = px(GLO), v = OCT.map(px), w = blanco, sucio = mul(blanco, 0.93), lado = (i, k) => [x + (v[i][0] - x) * k, y + (v[i][1] - y) * k];
      for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, a = lado(i, 1), b = lado(j, 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, paso = i === 7; // el lado que mira al este
        tri3(g, [x, y, 5.4], [...lado(i, 1), 5.4], [...lado(j, 1), 5.4], rgb('#b5aea0'));
        obox(g, cx, cy, ux, uy, l / 2 + 0.7, 1.9, 0, 4.4, w, sucio); obox(g, cx, cy, ux, uy, l / 2 + 0.9, 2.3, 4.4, 5.4, w, sucio);
        if (paso) { for (let k = 0; k < 5; k++) { const o = (5 - k) * 2.1; obox(g, cx + uy * o, cy - ux * o, ux, uy, l * 0.27, 1.05, 0, 1.08 * (k + 1), mul(w, 0.97), sucio); } for (const s of [-1, 1]) { const p = [cx + ux * l * 0.32 * s, cy + uy * l * 0.32 * s]; for (let k = 0; k < 4; k++) obox(g, p[0] + uy * (2 + k * 2.8), p[1] - ux * (2 + k * 2.8), ux, uy, 1.1, 1.45, 0, 10.4 - k * 2.3, w, sucio); obox(g, cx + ux * l * 0.42 * s, cy + uy * l * 0.42 * s, ux, uy, l * 0.1, 1.5, 5.4, 12.8, w, sucio); } }
        else { obox(g, cx, cy, ux, uy, l / 2, 1.2, 5.4, 6.6, w, sucio); obox(g, cx, cy, ux, uy, l / 2 + 0.6, 1.6, 11.6, 12.8, w, sucio); obox(g, cx, cy, ux, uy, 2, 1.3, 6.6, 11.6, w, sucio); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const e = s * (3.1 + k * 1.9); if (Math.abs(e) > l / 2 - 1.8) continue; torneado(g, cx + ux * e, cy + uy * e, [[0.45, 6.6], [0.8, 8.4], [0.4, 10.4], [0.6, 11.6]], w, 6); } }
        obox(g, a[0], a[1], ux, uy, 1.9, 1.9, 0, 12.8, w, sucio); torneado(g, a[0], a[1], [[1.8, 12.8], [1.8, 13.8], [1.25, 14.4], [1, 27], [1.5, 28.4], [1.8, 29]], w, 10); bola(g, a[0], a[1], 31.2, 2.4, rgb('#f6ecd0')); } }

    // ---------------------------------------------------------------- farolas de hierro con volutas, bancos y bolardos
    for (const f of Z.farolas) { const [x, y] = px(f), c = rgb('#33463d'); torneado(g, x, y, [[2.6, 0], [2.6, 2], [1.8, 3], [2, 7], [1.2, 9], [0.8, 11], [0.6, 46], [0.2, 50]], c, 8);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, u = Math.cos(a), v = Math.sin(a), q = (r, z) => [x + u * r, y + v * r, z], V = [[0.4, 37], [2.4, 39], [3.4, 43], [5, 45], [6, 43.4], [4.6, 41.6]]; for (let k = 0; k + 1 < V.length; k++) tubo(g, q(...V[k]), q(...V[k + 1]), 0.35, 0.35, c, 4, 0); bola(g, x + u * 4.6, y + v * 4.6, 39.8, 1.7, rgb('#f6ecd0')); } }
    { const banco = (x, y, a) => { const [bx, by] = px(N(x, y)), u = Math.cos(a), v = Math.sin(a), c = rgb('#3d5a52'); obox(g, bx, by, u, v, 6, 1.5, 2.2, 2.9, c, mul(c, 0.8)); obox(g, bx - v * -1.7, by - u * 1.7, u, v, 6, 0.4, 3, 6, c, mul(c, 0.8)); for (const s of [-4.6, 4.6]) obox(g, bx + u * s, by + v * s, u, v, 0.5, 1.4, 0, 2.2, hierro, hierro); };
      for (const [a, b, w] of SENDAS.slice(0, 6)) for (const t of [0.24, 0.5]) for (const s of [1, -1]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, p = medio(a, b, t); banco(p[0] - DX - uy * s * (w / 2 + 0.5), p[1] - DY + 909 + ux * s * (w / 2 + 0.5), Math.atan2(uy * s, ux * s)); }
      const gris = rgb('#a39c90'); for (const Q of [dentro(CALLES, 2), dentro(CALLES, -2)]) for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.7); for (let k = 2; k < n - 1; k++) { const p = px(medio(a, b, k / n)), alto = k < 4 || k > n - 4; alto ? cil(g, p[0], p[1], 1.2, 1.2, 0, 5.4, gris, 7) : cil(g, p[0], p[1], 1.2, 0.8, 0, 2.2, gris, 7); } } }

    // ---------------------------------------------------------------- Jefatura de Policía (Quintana): frente al sur, mansarda de pizarra plateada
    { const f = cara(N(1416, 1434.83), N(1442.17, 1437.17)), W = f.W, H = 46.7, c = W / 2, p = rgb('#c8b898'), cl = rgb('#ddd0b4'), piz = rgb('#aab3bb'); Z.jef = { vanos: [c - 16, c, c + 16], pilas: [c - 25, c + 25, 2, W - 2, 34, W - 34] };
      for (let i = 0; i < 4; i++) { const s = 34 + (c - 25 - 34) * (i + 0.5) / 4; Z.jef.vanos.push(s, W - s); if (i) Z.jef.pilas.push(34 + (c - 59) * i / 4, W - 34 - (c - 59) * i / 4); } Z.jef.vanos.push(18, W - 18);
      f.lamina(H, jefatura); const m = nueva(); f.caja(m, -2, W + 2, 0, 3, H - 2.4, H, cl); f.caja(m, 0, W, 0, 1, 23, 24.4, cl); balcon(m, f, c - 25, c + 25, 6, 25, cl); for (const s of Z.jef.vanos) if (Math.abs(s - c) > 20) balcon(m, f, s < 30 || s > W - 30 ? s - 13 : s - 5.4, s < 30 || s > W - 30 ? s + 13 : s + 5.4, 3.6, 25, cl);
      // mansarda: faldón al frente y atrás; los pabellones, abombados
      const techo = (s0, s1, o0, o1, z, perfil, col) => { for (let k = 0; k + 1 < perfil.length; k++) { const [i0, h0] = perfil[k], [i1, h1] = perfil[k + 1], q = (i, h) => [f.P(s0 + i, z + h, o0 - i), f.P(s1 - i, z + h, o0 - i), f.P(s1 - i, z + h, o1 + i), f.P(s0 + i, z + h, o1 + i)], a = q(i0, h0), b = q(i1, h1); for (let e = 0; e < 4; e++) quad4(m, a[e], a[(e + 1) % 4], b[(e + 1) % 4], b[e], mul(col, [1, 0.9, 0.85, 0.95][e])); if (k + 2 === perfil.length) quad4(m, ...b, mul(col, 1.06)); } };
      const curva = [[0, 0], [1.4, 6], [4, 11], [8, 14.6], [13, 16.6]]; techo(32, c - 24, -2, -42, H, [[0, 0], [7, 11], [10, 12]], piz); techo(c + 24, W - 32, -2, -42, H, [[0, 0], [7, 11], [10, 12]], piz); techo(2, 34, -1, -46, H, curva, piz); techo(W - 34, W - 2, -1, -46, H, curva, piz);
      f.caja(m, c - 26, c + 26, -50, 2, H, H + 4, p); techo(c - 25, c + 25, -3, -48, H + 4, curva.map(([i, h]) => [i, h * 1.1]), piz); timpano(m, f, c, 24, -1, 3.4, H - 4, 10, cl); timpano(m, f, c, 20, 3, 3.6, H - 3.6, 7.4, p);
      // buhardilla del reloj con su remate, ojos de buey y florones
      f.caja(m, c - 9.6, c + 9.6, -12, 1.6, H + 4, H + 16, p); for (const s of [-5.6, 5.6]) f.caja(m, c + s - 1.2, c + s + 1.2, 1.6, 1.9, H + 6, H + 13, rgb('#2a241e')); { const a = f.P(c, H + 10, 1.6), b = f.P(c, H + 10, 2.2); tubo(m, a, b, 2.7, 2.7, cl, 14); tubo(m, b, f.P(c, H + 10, 2.5), 2, 2, rgb('#8f8a7c'), 14); } f.caja(m, c - 10.8, c + 10.8, -12, 2.6, H + 16, H + 17.6, cl); timpano(m, f, c, 8.4, -4, 2, H + 17.6, 4.6, cl); { const [x, y] = f.P(c, 0, -1); torneado(m, x, y, [[1.5, H + 21.6], [2.2, H + 23], [0.6, H + 25.4], [0.2, H + 28]], cl, 8); }
      const ojo = (s, z, o) => { tubo(m, f.P(s, z, o - 4), f.P(s, z, o), 2.1, 2.1, cl, 10); tubo(m, f.P(s, z, o), f.P(s, z, o + 0.3), 1.3, 1.3, rgb('#4a463e'), 10); f.caja(m, s - 2.4, s + 2.4, o - 3, o + 0.2, z + 1.8, z + 2.8, cl); }; for (let i = 0; i < 4; i++) { const s = 34 + (c - 59) * (i + 0.5) / 4; ojo(s, H + 5.4, -2.6); ojo(W - s, H + 5.4, -2.6); } for (const s of [c - 17, c + 17]) ojo(s, H + 11.6, -1);
      for (const s of [18, W - 18]) { f.caja(m, s - 5, s + 5, -8, 1, H, H + 8, p); timpano(m, f, s, 5.8, -6, 1.4, H + 8, 4.4, cl); f.caja(m, s - 1.4, s + 1.4, 1, 1.3, H + 2, H + 7, rgb('#2a241e')); } for (const s of [c - 25, c + 25, 3, 33, W - 33, W - 3]) { const [x, y] = f.P(s, 0, 0); torneado(m, x, y, [[1.6, H], [1.6, H + 2.4], [0.8, H + 3], [1.7, H + 5], [0.3, H + 8.4]], cl, 7); }
      for (const s of [c - 24, c - 8, c + 8, c + 24]) { const a = f.P(s, 17, 1), b = f.P(s, 23, 8); tubo(m, a, b, 0.3, 0.3, hierro, 4); for (const [k, q] of [[0, '#7db7e0'], [1, '#f6f6f2'], [2, '#7db7e0']]) quad4(m, f.P(s + 0.2, 22.6 - k * 2.3, 7.6 - k * 0.3), f.P(s + 5, 20.2 - k * 2.3, 6.6 - k * 0.3), f.P(s + 5, 17.9 - k * 2.3, 6.3 - k * 0.3), f.P(s + 0.2, 20.3 - k * 2.3, 7.3 - k * 0.3), rgb(q)); } }

    // ---------------------------------------------------------------- Escuela Nº 2 Sarmiento (Buenos Aires 576)
    { Z.esc = { n: W => Math.max(1, Math.round(W / 24) | 1) }; const H = 38.4, cl = rgb('#d87551'), p = rgb('#c45d3d'), m = nueva(), bl = rgb('#f0ece4');
      const e = cara(N(1392.58, 1486.58), N(1394.67, 1462.58)); for (const [a, b, por] of [[N(1392.58, 1486.58), N(1394.67, 1462.58), 1], [N(1390.75, 1488.08), N(1392.58, 1486.58), 0], [N(1381.75, 1487.5), N(1390.75, 1488.08), 0], [N(1365.67, 1485.9), N(1371.08, 1486.58), 0]]) { const f = cara(a, b); if (b[0] < N(1372, 0)[0]) continue; f.lamina(H, escuela(por)); f.caja(m, -0.6, f.W + 0.6, 0, 2.4, 31, 33, cl); f.caja(m, 0, f.W, 0, 1.2, 0, 7, p); const n = Z.esc.n(f.W); for (let i = 1; i < n; i++) col3(m, f, i * f.W / n, 2, 1.35, 7, 29.4, cl); for (let i = 0; i <= n; i++) f.caja(m, Math.max(0, i * f.W / n - 2), Math.min(f.W, i * f.W / n + 2), -2, 1.4, 33, H + 1.6, cl); f.caja(m, 0, f.W, -3, 0.8, H - 0.4, H + 0.6, cl); }
      const c = e.W / 2; e.caja(m, c - 16, c + 16, -3, 2.6, 33, H + 2, p); timpano(m, e, c, 13, -2.4, 2.8, H + 2, 9, cl); timpano(m, e, c, 9, 2.6, 3.2, H + 2.4, 5.6, p); for (const s of [-15, 15]) { const [x, y] = e.P(c + s, 0, 0); torneado(m, x, y, [[1.8, H + 2], [0.9, H + 3], [1.9, H + 5.4], [0.3, H + 9]], cl, 8); } for (let k = 0; k < 4; k++) e.caja(m, c - 12, c + 12, 1, 7.4 - k * 1.6, 0, 1 * (k + 1), rgb('#b9b0a2')); void bl; }

    // ---------------------------------------------------------------- Casa de Gobierno: la galería a la calle Salta y el costado sobre 25 de Mayo
    { Z.ros = { n: W => Math.max(3, Math.round(W / 25) | 1) }; const H = 45, cl = rgb('#f2b6bf'), p = rgb('#e08f9d'), m = nueva(); let w = null;
      for (const [a, b, por] of [[N(1456.5, 1470.83), N(1455.08, 1494.42), 1], [N(1455.08, 1494.42), N(1466.08, 1495.67), 0], [N(1466.08, 1495.67), N(1478.25, 1496.67), 0]]) { const f = cara(a, b), n = Z.ros.n(f.W), q = f.W / n; f.lamina(H, rosada(por)); if (por) w = f; f.caja(m, -0.6, f.W + 0.6, 0, por ? 5 : 2.4, 38, 40.4, cl); f.caja(m, 0, f.W, 0, por ? 4 : 1.4, 0, 9.4, blanco); f.caja(m, 0, f.W, 0, por ? 4.4 : 1.8, 34, 36, cl);
        for (let i = 0; i <= n; i++) { const s = Math.min(f.W - 2, Math.max(2, i * q)); col3(m, f, s, por ? 3 : 1.6, 1.45, 9.4, 34, cl); if (por && Math.abs(i - n / 2) < 1.2) col3(m, f, s + Math.sign(n / 2 - i) * 3.4, 3, 1.3, 9.4, 34, cl); f.caja(m, s - 1.8, s + 1.8, -2, 1.6, 40, H + 1.4, cl); const [x, y] = f.P(s, 0, 0); torneado(m, x, y, [[1.4, H + 1.4], [0.7, H + 2.2], [1.5, H + 4], [0.2, H + 7]], cl, 7); } f.caja(m, 0, f.W, -3, 0.6, H - 0.4, H + 0.7, cl); }
      for (const [s, r] of [[w.W / 2, 17], [w.W * 0.2, 12], [w.W * 0.8, 12]]) { w.caja(m, s - r - 2, s + r + 2, -4, 4.6, 40, H + 2, p); timpano(m, w, s, r, -3, 4.8, H + 2, r * 0.62, cl); timpano(m, w, s, r * 0.72, 4.4, 5.2, H + 2.4, r * 0.4, p); const [x, y] = w.P(s, 0, 1); figura(m, x, y, H + 1 + r * 0.62, 7, cl, Math.PI); }
      { const [x, y] = w.P(w.W / 2, 0, -8); cil(m, x, y, 0.5, 0.35, H, H + 34, blanco, 6); for (const [k, q] of [[0, '#7db7e0'], [1, '#f6f6f2'], [2, '#7db7e0']]) quad4(m, [x, y, H + 33 - k * 2.6], [x + 13, y + 3, H + 31.6 - k * 2.6], [x + 13, y + 3, H + 29 - k * 2.6], [x, y, H + 30.4 - k * 2.6], rgb(q)); } for (let k = 0; k < 5; k++) w.caja(m, w.W / 2 - 8, w.W / 2 + 8, 1, 11 - k * 1.5, 0, 1.2 * (k + 1), rgb('#e4e0dc')); }

    // ---------------------------------------------------------------- Legislatura: cúpula plateada sobre tambor blanco y, atrás, el recinto
    { const f = cara(N(1457.5, 1455.25), N(1456.5, 1470.83)), H = 43.3, m = nueva(), cl = rgb('#ecebe4'), n = 9; f.lamina(H, legislatura); f.caja(m, -0.6, f.W + 0.6, 0, 3, 37, 39.4, cl); for (let i = 0; i <= n; i++) { const s = Math.min(f.W - 2, Math.max(2, i * f.W / n)); col3(m, f, s, 1.6, 1.3, 9.6, 34, cl); const [x, y] = f.P(s, 0, 0); torneado(m, x, y, [[1.5, H], [1.5, H + 6], [0.7, H + 7], [1.4, H + 9], [0.2, H + 11.6]], cl, 7); }
      f.caja(m, f.W / 2 - 14, f.W / 2 + 14, -3, 3.4, 39, H + 5, cl); { const c = f.W / 2, a = [f.P(c - 15, H + 5, 3.8), f.P(c + 15, H + 5, 3.8), f.P(c, H + 13, 3.8)], b = [f.P(c - 15, H + 5, -3), f.P(c + 15, H + 5, -3), f.P(c, H + 13, -3)]; tri3(m, ...a, cl); tri3(m, ...b, cl); quad4(m, a[0], a[2], b[2], b[0], cl); quad4(m, a[1], a[2], b[2], b[1], cl); }
      const [x, y] = f.P(f.W / 2, 0, -62), plata = rgb('#a9aaa2'), R = 25, z = H + 17; cil(m, x, y, R + 5, R + 4, H, H + 5, mul(cl, 0.94), 24); cil(m, x, y, R, R, H + 5, z, cl, 24); cil(m, x, y, R + 1.4, R + 1.4, z - 2, z, cl, 24); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, u = Math.cos(a), v = Math.sin(a); obox(m, x + u * R, y + v * R, -v, u, 1.5, 0.5, H + 7, H + 13, rgb('#39424a'), rgb('#39424a')); }
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI / 2, b = (k + 1) / 7 * Math.PI / 2; for (let i = 0; i < 24; i++) { const q = (t, i2) => [x + Math.cos(i2 / 24 * 6.28319) * Math.cos(t) * R * 0.98, y + Math.sin(i2 / 24 * 6.28319) * Math.cos(t) * R * 0.98, z + Math.sin(t) * R * 0.98]; quad4(m, q(a, i), q(a, i + 1), q(b, i + 1), q(b, i), mul(plata, i % 3 ? 1 : 0.84)); } } torneado(m, x, y, [[2.4, z + 24], [2.4, z + 27], [0.7, z + 29], [0.2, z + 35]], cl, 8);
      { const [u, v] = f.P(f.W / 2, 0, -178), a = 48, b = 27, corr = (r, z0, z1, col, tapa) => { const pts = Array.from({ length: 24 }, (_, i) => { const t = (i + 0.5) / 24 * 6.28319, e = Math.cos(t), s = Math.sin(t); return [u + Math.sign(e) * (a - b) + e * b * r, v + s * b * r]; }); for (let i = 0; i < 24; i++) { const p0 = pts[i], p1 = pts[(i + 1) % 24]; quad4(m, [...p0, z0], [...p1, z0], [...p1, z1], [...p0, z1], col); if (tapa) tri3(m, [...p0, z1], [...p1, z1], [u, v, z1 + tapa], mul(plata, 0.96)); } }; corr(1.3, H, H + 7, mul(cl, 0.94), 0.1); corr(1, H + 7, H + 16, cl, 7); corr(1.04, H + 14.4, H + 16, cl); } }

    // ---------------------------------------------------------------- La Merced: el campanario en la esquina y las recovas del costado
    { const m = nueva(), cl = rgb('#faf6ea'), p = rgb('#efeadd'), v = rgb('#3a3630'), a = -1.475, [x, y] = px(N(1401, 1499)), u = [0.995, 0.098], c = (r, z0, z1, col = p) => obox(m, x, y, -u[0], -u[1], r, r, z0, z1, mul(col, 1.03), col), e = (s, o, k) => { const d = [[u[0], u[1]], [-u[1], u[0]], [-u[0], -u[1]], [u[1], -u[0]]][k]; return [x + d[0] * o - d[1] * s, y + d[1] * o + d[0] * s, d]; };
      const E = cara(N(1401.25, 1517.5), N(1402, 1497.33)), O = cara(N(1399.08, 1496.25), N(1396.5, 1520.5)); for (const f of [E, O]) { f.lamina(50, merced); f.caja(m, 0, f.W, 0, 2, 46, 48.4, cl); f.caja(m, 0, f.W, 0, 1.4, 23, 25, cl); } void a;
      c(17, 0, 62); c(18.4, 0, 4, rgb('#c9c2b2')); c(18.6, 47, 50, cl); c(19, 60, 63.4, cl); for (let k = 0; k < 4; k++) { for (const s of [-15, 15]) { const q = e(s, 17.4, k); obox(m, q[0], q[1], q[2][0], q[2][1], 0.8, 2, 4, 60, cl, cl); } const q = e(0, 17.3, k); obox(m, q[0], q[1], q[2][0], q[2][1], 0.5, 5, 52, 58, v, v); tubo(m, [q[0], q[1], 40], [q[0] + q[2][0] * 0.6, q[1] + q[2][1] * 0.6, 40], 4.4, 4.4, cl, 14); tubo(m, [q[0], q[1], 40], [q[0] + q[2][0], q[1] + q[2][1], 40], 3.4, 3.4, v, 14); }
      c(14.4, 63.4, 66, cl); c(13.6, 66, 92); for (let k = 0; k < 4; k++) { const vano = (w, z0, z1, o, col) => { const q = e(0, o, k), d = q[2]; obox(m, q[0], q[1], d[0], d[1], 0.3, w, z0, z1, col, col); tubo(m, [q[0] - d[0] * 0.3, q[1] - d[1] * 0.3, z1], [q[0] + d[0] * 0.3, q[1] + d[1] * 0.3, z1], w, w, col, 14); }; vano(5.4, 68, 81, 13.7, cl); vano(4, 68, 81, 14, v); { const q = e(0, 14.4, k); torneado(m, q[0], q[1], [[1.4, 77], [2, 74], [2.6, 71.6]].reverse(), rgb('#8a7440'), 8); } for (const s of [-11.4, 11.4]) { const q = e(s, 13.9, k); obox(m, q[0], q[1], q[2][0], q[2][1], 0.6, 1.5, 66, 90, cl, cl); } }
      c(15.6, 89.6, 92.6, cl); c(16.4, 92.6, 93.8, cl); for (const i of [-1, 1]) for (const j of [-1, 1]) { const X0 = x + u[0] * 13.6 * i - u[1] * 13.6 * j, Y0 = y + u[1] * 13.6 * i + u[0] * 13.6 * j; torneado(m, X0, Y0, [[1.7, 93.8], [1.7, 96], [0.8, 97], [1.7, 99.4], [0.2, 103]], cl, 7); }
      torneado(m, x, y, [[11, 93.8], [11, 101], [12.2, 102], [12.2, 103.4]], p, 8); for (let i = 0; i < 8; i++) { const t = (i + 1) * Math.PI / 4; obox(m, x + Math.cos(t) * 10.2, y + Math.sin(t) * 10.2, Math.cos(t), Math.sin(t), 0.5, 1.6, 95.6, 100.4, v, v); } torneado(m, x, y, [[10.4, 103.4], [6, 121], [1.2, 139]], mul(cl, 0.93), 8); bola(m, x, y, 140, 1.8, cl); cil(m, x, y, 0.5, 0.5, 141, 152, hierro, 5); obox(m, x, y, 1, 0, 3.4, 0.5, 147.6, 148.6, hierro, hierro); }

    // ---------------------------------------------------------------- Teatro Vera
    { const m = nueva(), H = 80, cl = rgb('#faf0cc'), p = rgb('#e8d6a4'), mar = rgb('#e6e4de'), hi = rgb('#26302e'), est = rgb('#e9dcb4');
      const f = cara(F(0, 0), F(11.4, 0)), n0 = 36, s0 = 100.8, cen = (n0 + s0) / 2, O = 13.2, ce = cara(F(3, -1.1), F(8.4, -1.1)); // el cuerpo central sale 2,5 m
      f.lamina(H, vera(false), 0, n0); f.lamina(H, vera(false), s0, f.W); ce.lamina(H, vera(true));
      for (const [a, b, o] of [[0, n0, 0], [s0, f.W, 0], [n0 - 1, s0 + 1, O]]) { f.caja(m, a - (a ? 0 : 2), b + (b === f.W ? 2 : 0), o, o + 3.2, 72.4, 74.6, cl); f.caja(m, a, b, o, o + 1, 24, 26, cl); f.caja(m, a, b, o - 1, o + 0.8, 0, 3, rgb('#cdb67a')); }
      for (const [s, o] of [[3.4, 0], [f.W - 3.4, 0]]) { f.caja(m, s - 3.4, s + 3.4, 0, 2, 0, 70, p); f.caja(m, s - 4, s + 4, 0, 3, 70, 75, cl); } // machones de las puntas
      for (const s of [n0 + 6, s0 - 6]) { f.caja(m, s - 5.4, s + 5.4, O, O + 2.4, 0, 70, rgb('#ebdbae')); f.caja(m, s - 6, s + 6, O, O + 3.6, 69, 75, cl); f.caja(m, s - 5.8, s + 5.8, O, O + 3, 24, 26, cl); }
      f.caja(m, n0, s0, -6, O, 80, 88, p); f.caja(m, n0 - 0.6, s0 + 0.6, -6, O + 1, 87, 89, cl); for (const [s, o, z, par] of [[n0 + 6, O - 1, 80, 0], [s0 - 6, O - 1, 80, 0], [4, -2, 80, 1], [f.W - 4, -2, 80, 1]]) { f.caja(m, s - 3.4, s + 3.4, o - 3, o + 3.4, 75, z + (par ? 3 : 6), cl); if (par) { for (const k of [-1.7, 1.7]) { const [x, y] = f.P(s + k, 0, o); figura(m, x, y, z + 3, 12.5, est, Math.PI + k * 0.3); } } else { const [x, y] = f.P(s, 0, o + 0.6); figura(m, x, y, z + 6, 16, est, Math.PI); } }
      // balcones, marquesina de hierro y vidrio, y las tres escalinatas de mármol
      f.caja(m, cen - 21, cen + 21, O, O + 9, 24.4, 26, mar); baranda(m, f, cen - 21, cen + 21, O + 8.2, 26, 31, mar); for (const s of [cen - 20.4, cen + 20.4]) f.caja(m, s - 0.6, s + 0.6, O, O + 9, 26, 31, mar); for (const [a, b] of [[n0 - 17, n0 - 1], [s0 + 1, s0 + 17]]) { f.caja(m, a, b, 0, 8, 24.4, 26, mar); baranda(m, f, a, b, 7.2, 26, 30.6, mar); const e = a < cen ? a : b; f.caja(m, e - 0.6, e + 0.6, 0, 8, 26, 30.6, mar); }
      for (let k = 0; k < 5; k++) { const q = t => [O + 1 + t * 17, 23.6 - t * t * 5.6], [o0, z0] = q(k / 5), [o1, z1] = q((k + 1) / 5); quad4(m, f.P(cen - 22, z0, o0), f.P(cen + 22, z0, o0), f.P(cen + 22, z1, o1), f.P(cen - 22, z1, o1), rgb(k % 2 ? '#6f8f8c' : '#7f9f9a')); for (let i = 0; i <= 8; i++) { const s = cen - 22 + 44 * i / 8; tubo(m, f.P(s, z0 + 0.3, o0), f.P(s, z1 + 0.3, o1), 0.4, 0.4, hi, 4, 0); } } f.caja(m, cen - 22.4, cen + 22.4, O + 17.6, O + 18.4, 15.6, 18.6, hi); for (const s of [cen - 16.4, cen + 16.4]) { tubo(m, f.P(s, 6, O + 1), f.P(s, 15, O + 3), 0.8, 0.6, hi, 5); tubo(m, f.P(s, 15, O + 3), f.P(s, 18, O + 13), 0.6, 0.5, hi, 5); }
      for (let k = 0; k < 6; k++) f.caja(m, cen - 27 + k * 1.4, cen + 27 - k * 1.4, O, O + 14.4 - k * 2, k * 0.9, (k + 1) * 0.9, mar);
      for (const [e, d] of [[n0, -1], [s0, 1]]) { f.caja(m, Math.min(e, e + d * 13), Math.max(e, e + d * 13), 1, 11, 0, 7.4, mar); for (let k = 0; k < 5; k++) f.caja(m, Math.min(e + d * (13 + k * 2.2), e + d * (15.2 + k * 2.2)), Math.max(e + d * (13 + k * 2.2), e + d * (15.2 + k * 2.2)), 1, 11, 0, 6.2 - k * 1.3, mar); baranda(m, f, Math.min(e, e + d * 13), Math.max(e, e + d * 13), 10.4, 7.4, 12, mar);
        for (let k = 0; k < 6; k++) { const s = e + d * (14 + k * 1.9), z = 6 - k * 1.1, [x, y] = f.P(s, 0, 10.4); cil(m, x, y, 0.5, 0.4, z, z + 4.4, mar, 5); } tubo(m, f.P(e + d * 13, 11.6, 10.4), f.P(e + d * 24.4, 5.2, 10.4), 0.7, 0.7, mar, 5); f.caja(m, e + d * 24.6 - 1.2, e + d * 24.6 + 1.2, 9.2, 11.6, 0, 6.4, mar); f.caja(m, e + d * 9 - 3.4, e + d * 9 + 3.4, 0, 0.5, 7.4, 21, rgb('#5a2a1c')); }
      // el anexo, con sus dos plantas mirando a la terraza
      for (const [a, b] of [[F(-7.4, 4.2), F(-0.5, 4.2)], [F(-13.4, 5.6), F(-7.4, 5.6)]]) { const q = cara(a, b); q.lamina(33.3, anexo); q.caja(m, 0, q.W, 0, 1.8, 30.4, 32, rgb('#f1ecdf')); }
      // la terraza de la esquina: balaustrada, escalera en la ochava, el pilar del reloj, canteros, mesas y faroles
      const tz = 1.7 * 10 / 3, pi = rgb('#e2d8c4'), q = BAL.map(k => F(...k)), lado = (i, k0 = 0, k1 = 1) => { const c = cara(q[(i + 1) % q.length], q[i]); return [c, c.W * k0, c.W * k1]; };
      // se recorren al revés para que la calle quede hacia afuera
      { const alReves = i => cara(q[i], q[i + 1]); const b0 = alReves(0), b1 = alReves(1), b6 = cara(q[6], q[0]); void lado;
        for (const [b, s0b, s1b] of [[b1, 0, b1.W], [b6, 0, b6.W]]) { b.caja(m, s0b, s1b, -1.6, 0.8, 0, tz + 0.8, pi); baranda(m, b, s0b, s1b, -0.6, tz + 0.8, tz + 5.4, pi); for (let s = s0b; s <= s1b + 0.1; s += (s1b - s0b) / Math.round((s1b - s0b) / 20)) { b.caja(m, s - 1.5, s + 1.5, -2, 1, 0, tz + 6.2, pi); } }
        for (let k = 0; k < 6; k++) b0.caja(m, 3.4, b0.W - 2.4, 0, 8.4 - k * 1.4, k * tz / 6, (k + 1) * tz / 6, rgb('#ece8de')); { const [x, y] = b0.P(0, 0, 0.6); obox(m, x, y, 1, 0, 2.6, 2.6, 0, tz + 6, pi, mul(pi, 0.9)); torneado(m, x, y, [[1.9, tz + 6], [1.7, tz + 19], [2.7, tz + 21]], pi, 12); obox(m, x, y, 0.8, 0.6, 3.6, 3.6, tz + 21, tz + 28.6, rgb('#6a3a2a'), rgb('#6a3a2a')); obox(m, x, y, 0.8, 0.6, 3.75, 2.9, tz + 21.8, tz + 27.8, rgb('#6a3a2a'), rgb('#e8efef')); obox(m, x, y, 0.8, 0.6, 2.9, 3.75, tz + 21.8, tz + 27.8, rgb('#6a3a2a'), rgb('#e8efef')); for (const [a, b] of [[0.8, 0.6], [-0.6, 0.8], [-0.8, -0.6], [0.6, -0.8]]) { const c = [x + a * 3.95, y + b * 3.95, tz + 24.8]; tubo(m, c, [c[0], c[1], c[2] + 2.3], 0.25, 0.2, hierro, 4); tubo(m, c, [c[0] - b * 1.6, c[1] + a * 1.6, c[2] + 0.8], 0.28, 0.2, hierro, 4); } }
        for (let s = 22; s < b1.W - 10; s += 24) { b1.caja(m, s - 7, s + 7, -5.4, -2, tz, tz + 3.4, pi); for (let k = 0; k < 5; k++) { const [x, y] = b1.P(s - 5.4 + k * 2.7, 0, -3.6); bola(m, x, y, tz + 4.2, 1.9, rgb(k % 2 ? '#4a8a38' : '#5f9f42')); } for (let k = 0; k < 4; k++) { const a = b1.P(s - 4 + k * 2.6, tz + 4.4, -0.6), b = b1.P(s - 4.6 + k * 2.8, tz - 1 + (k % 2) * 2, 1.4); tubo(m, a, b, 1.1, 0.4, rgb('#6aa83e'), 5); } } }
      for (const [s, o] of [[-11.4, 3], [-9.4, 3.2], [-8.8, 0.9], [-6.4, 2.4], [-4.6, 2.6], [-2.8, 2.2]]) { const [x, y] = px(F(s, o)), neg = rgb('#3a3632'); cil(m, x, y, 0.5, 0.5, tz, tz + 3.4, neg, 5); cil(m, x, y, 3, 3, tz + 3.4, tz + 4, rgb('#8a5f3c'), 10); for (const [a, b] of [[4.6, 0], [-4.6, 0], [0, 4.6], [0, -4.6]]) { obox(m, x + a, y + b, 1, 0, 1.2, 1.2, tz + 1.6, tz + 2.2, neg, neg); obox(m, x + a * 1.25, y + b * 1.25, b ? 1 : 0, b ? 0 : 1, 1.2, 0.3, tz + 2.2, tz + 5, neg, neg); } }
      for (const k of Z.faroles) { const [x, y] = px(k); cil(m, x, y, 0.7, 0.5, tz, tz + 11, hierro, 6); bola(m, x, y, tz + 13, 2.2, rgb('#fbf6e6')); } }
    Z.util = { nueva, tubo, cil, bola, torneado, cara, col3, baranda, timpano, figura }; // para los otros archivos de plazas
    return sale;
  };
})();
