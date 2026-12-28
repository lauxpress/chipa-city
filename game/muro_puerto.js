// CHIPA CITY — la vereda y el muro con rejas de la Costanera, desde el puerto hasta antes del Parque Mitre, y la plazoleta donde empieza el
// puerto: el monumento del mástil, los ocho mástiles, el pabellón de madera y el estacionamiento. Sobre la satelital y las fotos de Lau.
// La línea sale de una sola polilínea, el eje de la calzada norte: el cordón, la vereda y el muro van a distancia fija de ese eje.
// Se carga después de puerto.js y paseos.js. Coordenadas como en puerto.js (N las lleva al mapa). Para abrir otra entrada: una línea en PASOS.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS, TE = window.TERRAZA; if (!MD || !L || !LM || !Z || !Z.build3d || !window.KIT3D) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = ([x, y]) => [x + DX, y + DY - 909], X = t => (t + 0.5) * TS, px = p => { const q = N(p); return [X(q[0]), X(q[1])]; }, nn = l => l.map(N), P = MD.props;
  const T = { BLOCK: 0, ROAD: 1, SIDE: 2, GRASS: 3, SAND: 5, OSMB: 8, PATH: 10, YARD: 11, DIRT: 14 }, SUELO = [T.BLOCK, T.OSMB, T.GRASS, T.YARD, T.PATH, T.SAND, T.DIRT];
  const azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // ================================================================ la línea
  const EJE = [[1536.4, 1392.46], [1539.3, 1391.3], [1559.8, 1383.1], [1566.6, 1380.4], [1576.7, 1377], [1629.6, 1357.5], [1635, 1356.6], [1653.4, 1356.8], [1683, 1357.9], [1743, 1359.4], [1799.1, 1361.4], [1836, 1362.2]];
  // paralela al eje, d tiles hacia el río, con las esquinas a inglete
  const paralela = d => EJE.map((p, i) => { const a = EJE[Math.max(0, i - 1)], b = EJE[Math.min(EJE.length - 1, i + 1)], n = (q, r) => { const l = dist(q, r); return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]; }, u = i ? n(a, p) : n(p, b), v = i < EJE.length - 1 ? n(p, b) : u, k = 1 + u[0] * v[0] + u[1] * v[1]; return [p[0] + (u[0] + v[0]) / k * d, p[1] + (u[1] + v[1]) / k * d]; });
  const D_CORDON = 2.6, D_MURO = 5.2, D_TILE = 0.5,  FIN = 1816.4;
  const enX = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const a = l[i - 1], b = l[i]; return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; };
  const corte = (l, x0, x1) => [enX(l, x0), ...l.filter(p => p[0] > x0 + 0.05 && p[0] < x1 - 0.05), enX(l, x1)];
  const LINEAS = new Map(), al = (d, x0, x1) => { if (!LINEAS.has(d)) LINEAS.set(d, paralela(d)); return corte(LINEAS.get(d), x0, x1); }, en = (d, x) => al(d, x, x + 0.5)[0];
  const rumbo = x => { const a = en(D_MURO, x - 0.6), b = en(D_MURO, x + 0.6); return Math.atan2(b[1] - a[1], b[0] - a[0]); };

  // entradas: [desde, hasta, tipo]. calle: cruza la vereda; auto: rampa en el cordón; pie: solo gente. Lo demás es muro
  const PASOS = [
    [1566.5, 1570.9, 'auto'],  // el patio de contenedores
    [1625.4, 1633.8, 'calle'], // Mendoza: el portón del puerto
    [1680, 1686, 'vias'],      // Vías Navegables, con sus pilares de piedra
    [1689.4, 1692.4, 'pie'],   // el edificio de tejas de Vías Navegables
    [1715.8, 1718.4, 'pie'],   // la Escuela Técnica
    [1729.6, 1733.2, 'auto'],  // el fondo de la escuela y los talleres
    [1752.2, 1754.6, 'museo'], // el Museo Histórico de Vías Navegables
    [1783, 1785.4, 'pie'],
    [1797.4, 1803.2, 'calle'],
    [1809.4, 1811.8, 'pie'],   // el Club Talleres
  ];
  const CALLES = [[1626.4, 1632.4], [1681.4, 1685.4], [1798.4, 1802.4]]; // donde la calzada corta la vereda
  const INICIO = [1536.3, 1384.7], TRAMOS = []; { let x = 1541.2; for (const [a, b] of [...PASOS, [FIN, FIN]]) { const l = al(D_MURO, x, a); TRAMOS.push(x < 1542 ? [INICIO, ...l] : l); x = b; } }
  { const l = TRAMOS[TRAMOS.length - 1]; l.push([1816.6, 1350.6]); } // dobla contra la Plaza Patria Grande
  // al peatón lo frena L.walls; a los autos, la fila de L.round
  for (const l of TRAMOS) { L.walls.push(nn(l)); for (let i = 0; i + 1 < l.length; i++) { const n = Math.ceil(dist(l[i], l[i + 1]) / 1.4); for (let k = 0; k <= n; k++) L.clear.push([...N(mezcla(l[i], l[i + 1], k / n)), 0.9]); const m = Math.ceil(dist(l[i], l[i + 1]) / 0.8); for (let k = 0; k <= m; k++) L.round.push([...N(mezcla(l[i], l[i + 1], k / m)), 0.28]); } }
  for (const [a, b] of PASOS) { L.clear.push([...N(en(D_MURO, (a + b) / 2)), (b - a) / 2 + 0.6], [...N(en(D_MURO - 1.4, (a + b) / 2)), (b - a) / 2 + 0.4]); for (const x of [a, b]) L.round.push([...N(en(D_MURO, x)), 0.25]); }

  // casillas y camiones que el mapa había leído como casas
  L.remove.push(...nn([[1543, 1380], [1548.7, 1373.4], [1552, 1372.9], [1564.4, 1372.9], [1732.3, 1352.2], [1736.8, 1352], [1789.8, 1356.6]]));
  // piso: la vereda entre calle y calle, y la calzada pareja hasta el cordón
  const VEREDAS = []; { let x = 1538.6; for (const [a, b] of [...CALLES, [FIN + 1, 0]]) { VEREDAS.push([al(D_CORDON, x, a), al(D_MURO, Math.max(x, 1541.2), a), al(D_CORDON + D_TILE, x, a)]); x = b; } }
  VEREDAS.push([al(D_CORDON, FIN + 1, 1832.6), al(D_CORDON + 0.9, FIN + 1, 1832.6), al(D_CORDON + D_TILE, FIN + 1, 1832.6), D_CORDON + 0.9]); // el cordón sigue frente a la Plaza Patria Grande, que ya tiene su piso
  L.tiles.push([nn([...al(0.6, 1538, 1832.6), ...al(D_CORDON + D_TILE - 0.05, 1538, 1832.6).reverse()]), T.ROAD, [T.SIDE, T.GRASS, T.YARD]]);

  // ================================================================ la plazoleta del comienzo
  const CORDON_O = [[1512.6, 1378.8], [1514.4, 1380.4], [1515.6, 1382.2], [1516.2, 1384.6], [1516.8, 1386.2], [1518, 1386.9], [1519.8, 1387.05]], PLAZA = [...CORDON_O, [1538.4, 1388.7], ...al(D_CORDON, 1538.9, 1541.2), ...[...al(D_MURO, 1541.2, 1549)].reverse().slice(-1), INICIO, [1537, 1378.8], [1537, 1369.4], [1518.3, 1369.4], [1518.3, 1375.6], [1513, 1375.6]], TILE_PLAZA = [[1513, 1375.6], [1513, 1378.4], [1514.9, 1380.1], [1516.1, 1382], [1516.7, 1384.4], [1517.4, 1385.8], [1519.8, 1386.5], [1538.6, 1388.15], ...al(D_CORDON + D_TILE, 1539, 1541.2), INICIO, [1537, 1378.8], [1537, 1369.4], [1518.3, 1369.4], [1518.3, 1375.6]];
  const PLAYA = [[1518.9, 1370.2], [1536.4, 1370.2], [1536.4, 1377.6], [1529.4, 1377.6], [1529.2, 1380.2], [1519.2, 1380.2]], PATIO = [INICIO, ...al(D_MURO, 1541.2, 1566.4), [1566, 1374], [1549, 1374], [1549, 1364], [1540.4, 1364], [1540.4, 1370], [1537, 1370]];
  const TODO = [T.ROAD, ...SUELO];
  L.tiles.push([nn(PATIO), T.SIDE, SUELO], [nn([[1509, 1375.4], [1513.4, 1375.4], [1513.4, 1379.4], [1509.6, 1378]]), T.SIDE, [T.GRASS, T.PATH, T.DIRT]], [nn([[1511, 1379.6], [1513.4, 1381.6], [1514.4, 1384], [1514.4, 1389], [1540, 1391], [1540, 1387], [1530, 1383], [1518, 1379], [1512, 1377.6]]), T.ROAD, [T.SIDE, T.GRASS, T.YARD]], [nn(TILE_PLAZA), T.SIDE, TODO]); for (const [, m, c] of VEREDAS) L.tiles.push([nn([...c, ...[...m].reverse()]), T.SIDE, TODO]);
  L.sembrados.push(nn(PLAZA), nn(PATIO)); for (const [c, m] of VEREDAS) L.sembrados.push(nn([...c, ...[...m].reverse()]));
  L.tiles.push([nn([[1625.6, 1352], [1632, 1352], [1632.4, 1354.8], [1626.4, 1356.4]]), T.ROAD, [T.SIDE]]);

  // marcos en px: s corre hacia el este, o hacia la avenida
  const GIRO = 0.089, U = [Math.cos(GIRO), Math.sin(GIRO)], marco = c => (s, o) => [c[0] + (U[0] * s - U[1] * o) / TS, c[1] + (U[1] * s + U[0] * o) / TS];
  // el monumento: zócalo, plataforma con el mástil y gradas redondas al este; al oeste, la rampa que baja dentro de la pileta seca
  const MON = marco([1524.6, 1383.3]), GR = { s: 20, r: [27, 23.6, 20.2, 16.8, 13.4], z: 1.25 }, ALTO = 6.25, ANCHO = 13.4, MASTIL = [13, 0];
  const lados = l => L.walls.push(nn([...l, l[0]]));
  lados([MON(2, -ANCHO), MON(2, ANCHO), MON(-44, ANCHO), MON(-44, -ANCHO)]); for (const s of [-1, 1]) L.walls.push(nn([MON(2, ANCHO * s), MON(GR.s, ANCHO * s)]));
  for (let s = -40; s <= 20; s += 10) for (const o of [-7, 7]) L.round.push([...N(MON(s, o)), 0.62]); for (const a of [-0.9, 0, 0.9]) L.round.push([...N(MON(GR.s + Math.cos(a) * 18, Math.sin(a) * 18)), 0.6]);
  L.round.push([...N(MON(...MASTIL)), 0.16]);
  // se sube caminando por las gradas
  const inversa = (x, y) => { const c = px([1524.6, 1383.3]), a = x - c[0], b = y - c[1]; return [U[0] * a + U[1] * b, U[0] * b - U[1] * a]; };
  const nivel = (x, y) => { const [s, o] = inversa(x, y); if (s < 2 || s > 50 || Math.abs(o) > 28) return 0; if (s <= GR.s) return Math.abs(o) <= ANCHO ? ALTO : 0; const d = Math.hypot(s - GR.s, o); let k = 0; for (const r of GR.r) if (d <= r) k++; return k * GR.z; };
  if (TE) { const n0 = TE.nivel, a0 = TE.alto; TE.nivel = e => nivel(e.x, e.y) || n0(e); TE.alto = (x, y) => nivel(x, y) || a0(x, y); }

  const MASTILES = [0, 1, 2, 3, 4, 5, 6, 7].map(i => MON(58, 25 - i * 9 - (i > 2 ? 5 : 0))), PLACA = MON(72, 20), PAB = marco([1533.5, 1381.6]), PW = 34, PF = 32; // PW, PF: medio frente y medio fondo del pabellón
  for (const p of MASTILES) L.round.push([...N(p), 0.13]); { const c = (s, o) => MON(72 + s, 20 + o); lados([c(-7, -2.4), c(7, -2.4), c(7, 2.4), c(-7, 2.4)]); L.round.push([...N(PLACA), 0.35]); }
  const PABELLON = 'Pabellón del Puerto'; LM[PABELLON] = { height: 3.9, storey: 3.9, wall: '#efece4', trim: '#6a3b22', style: 'lisa', roof: { shape: 'hip', color: '#a9b6bd', rise: 11, tex: 'chapa' } };
  L.alta(PABELLON, 1, nn([PAB(-PW, -PF), PAB(PW, -PF), PAB(PW, PF), PAB(-PW, PF)]));

  // árboles: el ibirá-pitá grande y los del estacionamiento; en la vereda, uno cada tanto, chicos para no frenar autos ni tapar el muro
  const ARB = [[1528, 1377.8, 5.6], [1524.4, 1378.8, 3.6], [1535, 1375.6, 4.6], [1520.6, 1377.6, 2.8], [1519.9, 1370.6, 3.4], [1528.6, 1370.4, 4], [1518, 1382.8, 3], [1537.4, 1387, 2.4]]; for (const [x, y, r] of ARB) P.trees.push([...N([x, y]), r, 0]);
  const libre = x => PASOS.every(([a, b]) => x < a - 1.6 || x > b + 1.6) && CALLES.every(([a, b]) => x < a - 2.4 || x > b + 2.4);
  const VERJA = [1544, 1551.5, 1559, 1576, 1584, 1592, 1600, 1608, 1616, 1641, 1649, 1657, 1665, 1697, 1705, 1711.5, 1724, 1739, 1746, 1760.5, 1768, 1776, 1791, 1814.4].filter(libre); for (const x of VERJA) P.trees.push([...N(en(D_CORDON + 0.75, x)), 2.5, 0]);
  // autos en el estacionamiento
  for (const [x, y, a] of [[1521, 1374.6, 0], [1523.2, 1374.6, 0], [1525.4, 1374.6, 0], [1529.8, 1374.4, 0], [1522.1, 1371.6, 0], [1526.5, 1371.6, 0], [1531, 1371.6, 0], [1533.2, 1371.6, 0]]) P.cars.push([...N([x, y]), Math.PI / 2 + a, Math.floor(azar(x, y) * 6)]);
  L.clear.push([...N(MON(-8, 0)), 3.2], [...N(MON(24, 0)), 2.6], [...N(MON(60, -6)), 2]);
  const FAROLES = [MON(-52, -18), MON(46, -34), [1519.3, 1372.6]]; for (const p of FAROLES) { L.round.push([...N(p), 0.15]); L.bulbs.push([...N(p), 27]); L.lights.push([...N(p), 70, 1.3, 1.2, 1]); }
  L.lights.push([...N(MON(14, 4)), 60, 1.4, 1.2, 0.9], [...N(PAB(0, PF + 8)), 70, 1.4, 1.1, 0.7], [...N(en(D_MURO - 1, 1683)), 74, 1.4, 1.25, 0.95]);

  // ================================================================ piso
  let losa = null, laja = null, playa = null; const S = 6;
  const sup = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w * S; const g = c.getContext('2d'); g.scale(S, S); f(g); return c; };
  // piedra laja colorada en damero irregular; la usan el piso y el volumen
  const pintaLaja = (g, W, H) => { g.fillStyle = '#6f3d31'; g.fillRect(0, 0, W, H); const q = 4, V = (i, j) => [(i + (azar(((i * q) % W) / q, (((j * q) % H) / q) + 5) - 0.5) * 0.62) * q, (j + (azar((((i * q) % W) / q) + 9, ((j * q) % H) / q) - 0.5) * 0.62) * q];
    for (let j = -1; j <= H / q; j++) for (let i = -1; i <= W / q; i++) { const a = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)], c = a.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), k = 0.88 + azar((i + W / q) % (W / q), (j + H / q) % (H / q) + 31) * 0.22; g.fillStyle = `rgb(${172 * k | 0},${102 * k | 0},${82 * k | 0})`; g.beginPath(); a.forEach((p, n) => { const x = c[0] + (p[0] - c[0]) * 0.93, y = c[1] + (p[1] - c[1]) * 0.93; n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill(); } };
  function texturas() {
    losa = sup(24, g => { g.fillStyle = '#b4afa3'; g.fillRect(0, 0, 24, 24); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 208 + azar(i, j) * 12; g.fillStyle = `rgb(${v},${v - 3},${v - 12})`; g.fillRect(i * 3 + 0.08, j * 3 + 0.08, 2.84, 2.84); g.fillStyle = 'rgba(120,114,100,.17)'; for (let k = 0; k < 4; k++) g.fillRect(i * 3 + 0.4 + k * 0.72, j * 3 + 0.2, 0.18, 2.6); } });
    laja = sup(24, g => pintaLaja(g, 24, 24));
    playa = sup(48, g => { g.fillStyle = '#b3a48c'; g.fillRect(0, 0, 48, 48); for (let i = 0; i < 420; i++) { g.fillStyle = ['rgba(90,78,62,.13)', 'rgba(224,212,186,.2)', 'rgba(140,110,80,.14)'][i % 3]; const r = 0.5 + azar(i, 3) * 2.4; g.beginPath(); g.ellipse(r + azar(i, 1) * (48 - 2 * r), r + azar(i, 2) * (48 - 2 * r), r, r * 0.6, azar(i, 4) * 3, 0, 7); g.fill(); } });
  }
  const cajaDe = l => { const q = l.map(px), xs = q.map(p => p[0]), ys = q.map(p => p[1]); return [Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) + 8, Math.max(...ys) + 8]; };
  const C_PLAZA = cajaDe(PLAZA), C_VER = VEREDAS.map(([c, m]) => cajaDe([...c, ...m])), C_CERCA = cajaDe([[1508, 1366], [1836, 1392], [1700, 1350]]), piso0 = Z.ground;
  const CORDON_P = [...CORDON_O, [1538.4, 1388.7], ...al(D_CORDON, 1538.9, 1539.4)];
  Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size); const ve = b => !(b[2] < ox || b[0] > ox + size || b[3] < oy || b[1] > oy + size); if (!ve(C_CERCA)) return; const plaza = ve(C_PLAZA), vs = VEREDAS.filter((_, i) => ve(C_VER[i])); if (!plaza && !vs.length) return; if (!losa) texturas();
    const via = (l, cierra) => { g.beginPath(); l.forEach((p, i) => { const [x, y] = px(p); i ? g.lineTo(x - ox, y - oy) : g.moveTo(x - ox, y - oy); }); if (cierra) g.closePath(); };
    const trama = (t, a) => { const p = g.createPattern(t, 'repeat'); p.setTransform(new DOMMatrix().translate(-(ox % 5040), -(oy % 5040)).rotate(a * 57.2958).scale(1 / S)); return p; }, llena = (l, f) => { via(l, 1); g.fillStyle = f; g.fill(); }, raya = (l, c, w) => { via(l); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    // cordón cuneta: canaleta de hormigón, cordón y la pintura amarilla gastada
    const cordon = (l, amarillo) => { raya(l, '#837f78', 9); raya(l, '#c9c4b8', 3.6); if (amarillo) { via(l); g.setLineDash([31, 2.6, 17, 5, 44, 1.6]); g.strokeStyle = '#c98f2e'; g.lineWidth = 2.1; g.stroke(); g.setLineDash([]); } };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'butt';
    for (const [c] of vs) cordon(c, 1); if (plaza) cordon(CORDON_P, 1);
    for (const [c, m, , fondo = D_MURO] of vs) { const x0 = c[0][0], x1 = c[c.length - 1][0], a = rumbo((x0 + x1) / 2); via([...al(D_CORDON + 0.12, x0, x1), ...[...m].reverse()], 1); g.save(); g.fillStyle = trama(losa, a); g.fill(); g.clip();
      for (let x = Math.ceil(x0 / 2.4) * 2.4; x < x1; x += 2.4) { raya([en(D_CORDON, x), en(fondo, x)], 'rgba(84,78,68,.42)', 0.7); if (fondo === D_MURO && azar(x, 2) < 0.16) { via([...al(D_CORDON + 0.5, x + 0.2, x + 1.9), ...al(D_CORDON + 1.3, x + 0.2, x + 1.9).reverse()], 1); g.fillStyle = 'rgba(206,158,82,.6)'; g.fill(); } } // baldosas ocre repuestas
      if (fondo === D_MURO) raya(al(D_MURO - 0.12, x0, x1), 'rgba(70,64,56,.3)', 3); g.restore(); }
    // rampas de las entradas de autos y cazuelas de los árboles
    for (const [a, b, tipo] of PASOS) if (tipo === 'auto') { via([...al(D_CORDON - 0.1, a - 0.3, b + 0.3), ...al(D_MURO + 0.6, a, b).reverse()], 1); g.fillStyle = '#a7a196'; g.fill(); raya(al(D_CORDON + 0.05, a - 0.3, b + 0.3), '#8d877c', 1.4); for (let x = a + 0.7; x < b; x += 0.9) raya([en(D_CORDON, x), en(D_MURO, x)], 'rgba(80,74,64,.3)', 0.5); }
    for (const x of VERJA) { const [u, v] = px(en(D_CORDON + 0.75, x)); if (u < ox - 12 || u > ox + size + 12 || v < oy - 12 || v > oy + size + 12) continue; g.save(); g.translate(u - ox, v - oy); g.rotate(rumbo(x)); g.fillStyle = '#9a958a'; g.fillRect(-5, -4.4, 10, 8.8); g.fillStyle = '#5b4632'; g.fillRect(-4.1, -3.5, 8.2, 7); g.restore(); }
    if (plaza) {
      via(PLAZA, 1); g.save(); g.fillStyle = trama(losa, GIRO); g.fill(); g.clip(); for (let s = -100; s < 210; s += 29) raya([MON(s, -30), MON(s, 90)], 'rgba(84,78,68,.42)', 0.7); raya([MON(-100, 30), MON(210, 30)], 'rgba(84,78,68,.42)', 0.7); for (const [s, o] of [[84, 30], [-34, 34], [40, 38], [126, 40]]) llena([MON(s, o), MON(s + 20, o), MON(s + 20, o + 8), MON(s, o + 8)], 'rgba(206,158,82,.6)'); g.restore(); cordon(CORDON_P, 1);
      llena(PLAYA, trama(playa, 0)); raya([...PLAYA, PLAYA[0]], '#cfc9bb', 1.8); g.strokeStyle = 'rgba(244,242,232,.8)'; g.lineWidth = 0.8; for (const y of [1370.4, 1373.2]) for (let x = 1519.9; x < 1535; x += 2.2) { via([[x, y], [x, y + 2.6]]); g.stroke(); } llena([[1512.7, 1378.6], [1514.4, 1380.25], [1519.4, 1379.4], [1519.4, 1375.8], [1515, 1376]], trama(playa, 0)); raya([[1512.7, 1378.7], [1514.4, 1380.3]], '#8d877c', 1.6);
      // laja desparramada al pie de las gradas
      { const c = MON(GR.s, 0), l = [MON(2, 20)]; for (let i = 0; i <= 14; i++) { const a = 1.5708 - i / 14 * 3.1416, r = 33 / TS; l.push([c[0] + Math.cos(a + GIRO) * r, c[1] + Math.sin(a + GIRO) * r]); } l.push(MON(2, -20)); llena(l, trama(laja, 0.4)); }
    }
    g.restore();
  };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { rgb, mul, quad4, tri3, obox, prism8, tubo, barra, lienzo, cara } = K, g = A.Geo(); sale.push({ g });
    const horm = rgb('#aeb0ac'), horm2 = rgb('#8f918d'), reja = rgb('#c3c7c8'), reja2 = rgb('#a3a8aa'), piedra = rgb('#a9604a'), tapa = rgb('#5f4a42'), negro = rgb('#25282a'), blanco = rgb('#f0efe9'), acero = rgb('#cfd4d6'), rojo = rgb('#c8372e');
    const dir = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, BAJO = 3.1, ARRIBA = 9.2;
    // hilo de reja: una cinta fina parada, se ve de los dos lados
    const hilo = (a, b, z, w, c) => quad4(g, [...a, z - w], [...b, z - w], [...b, z + w], [...a, z + w], c), palo = (p, d, z0, z1, w, c) => quad4(g, [p[0] - d[0] * w, p[1] - d[1] * w, z0], [p[0] + d[0] * w, p[1] + d[1] * w, z0], [p[0] + d[0] * w, p[1] + d[1] * w, z1], [p[0] - d[0] * w, p[1] - d[1] * w, z1], c);
    const pilar = (p, d, r = 1.35, z = ARRIBA + 0.7) => { obox(g, p[0], p[1], d[0], d[1], r + 0.35, r + 0.35, 0, BAJO + 0.5, horm, horm2); obox(g, p[0], p[1], d[0], d[1], r * 0.6, r * 0.6, BAJO + 0.5, z, reja, reja2); };
    // un tramo: zócalo, murete con pilastras, marco de hierro y la malla cuadrada
    for (const l0 of TRAMOS) { const l = l0.map(px); for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], W = dist(a, b); if (W < 3) continue; const d = dir(a, b), n = Math.max(1, Math.round(W / 23)), at = s => [a[0] + d[0] * s, a[1] + d[1] * s];
      barra(g, a, b, 1.5, 0, 0.9, horm2); barra(g, a, b, 1, 0.9, BAJO, horm); barra(g, a, b, 1.2, BAJO, BAJO + 0.35, mul(horm, 1.08)); for (const z of [BAJO + 0.8, ARRIBA]) barra(g, a, b, 0.32, z, z + 0.45, reja);
      for (let k = 0; k <= n; k++) pilar(at(W * k / n), d); for (let k = 1; k < 5; k++) hilo(a, b, BAJO + 0.8 + (ARRIBA - BAJO - 0.8) * k / 5, 0.13, reja); const m = Math.round(W / 2.5); for (let k = 1; k < m; k++) palo(at(W * k / m), d, BAJO + 0.8, ARRIBA, 0.17, reja); } }
    // entradas comunes: dos pilares altos de hormigón y las hojas abiertas hacia adentro
    const hoja = (p, q, z0, z1, c, paso = 2.4) => { const d = dir(p, q), W = dist(p, q), n = Math.round(W / paso); for (const z of [z0, (z0 + z1) / 2, z1]) barra(g, p, q, 0.3, z, z + 0.45, c); for (let k = 0; k <= n; k++) { const e = mezcla(p, q, k / n); obox(g, e[0], e[1], d[0], d[1], k % n ? 0.2 : 0.42, 0.2, z0, z1 + 0.6, c, mul(c, 0.85)); } };
    const cartel = (p, q, z0, z1, o, pinta) => { const f = cara(p, q), gc = A.Geo(); quad4(gc, f.P(0, z0, o), f.P(f.W, z0, o), f.P(f.W, z1, o), f.P(0, z1, o), [1, 1, 1]); sale.push({ g: gc, ...lienzo(f.W, z1 - z0, pinta) }); };
    const letras = (c, t, x, y, h, w, col, peso = 800) => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${peso} ${h}px Arial, sans-serif`; c.fillText(t, x, y, w); };
    for (const [x0, x1, tipo] of PASOS) { if (tipo === 'vias') continue; const a = px(en(D_MURO, x0)), b = px(en(D_MURO, x1)), d = dir(a, b), ad = [d[1], -d[0]], calle = tipo === 'calle'; for (const [p, s] of [[a, 1], [b, -1]]) { obox(g, p[0], p[1], d[0], d[1], 2.1, 2.1, 0, 11.4, horm, horm2); obox(g, p[0], p[1], d[0], d[1], 2.6, 2.6, 11.4, 12.3, mul(horm, 1.08), horm2); if (calle) continue; const e = [p[0] + ad[0] * dist(a, b) * 0.46 + d[0] * s, p[1] + ad[1] * dist(a, b) * 0.46 + d[1] * s]; hoja([p[0] + ad[0] * 2 + d[0] * s, p[1] + ad[1] * 2 + d[1] * s], e, 0.8, 8.8, reja); }
      if (tipo === 'museo') { const q = [a[0] - d[0] * 44, a[1] - d[1] * 44], r = [a[0] - d[0] * 3, a[1] - d[1] * 3]; cartel(q, r, 4.4, 9, 1, ({ g: c, W, H }) => { c.fillStyle = '#1f4f66'; c.fillRect(0, 0, W, H); letras(c, 'MUSEO HISTÓRICO', W / 2, H * 0.32, 2, W - 3, '#fff'); letras(c, 'DE VÍAS NAVEGABLES', W / 2, H * 0.72, 1.5, W - 3, '#d5e6ec'); }); } }

    // ---- la piedra colorada: un paño que se repite
    const PA = 48, piel = lienzo(PA, PA, ({ g: c }) => pintaLaja(c, PA, PA), 768), gp = A.Geo(); sale.push({ g: gp, ...piel });
    const uv = (x, y) => [x / PA, y / PA]; // plancha horizontal o inclinada: la trama sale de la posición; se corta en triángulos con repetición propia
    const pano = (a, b, c, d, lz, W, H) => { const nx = Math.max(1, Math.ceil(W / PA)), ny = Math.max(1, Math.ceil(H / PA)), q = (u, v) => [0, 1, 2].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny; quad4(gp, q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1), [lz, lz, lz], [uv(0, 0), uv(W / nx, 0), uv(W / nx, H / ny), uv(0, H / ny)]); } };
    const muro = (a, b, z0, za, zb = za, lz = 0.92) => pano([...a, z0], [...b, z0], [...b, zb], [...a, za], lz, dist(a, b), Math.max(1, Math.max(za, zb) - z0));
    const bloque = (F, s0, s1, o0, o1, z0, z1, lz = 1) => { const q = [F(s0, o1), F(s1, o1), F(s1, o0), F(s0, o0)]; q.forEach((p, i) => muro(p, q[(i + 1) % 4], z0, z1, z1, [0.92, 0.82, 0.76, 0.86][i] * lz)); pano([...q[0], z1], [...q[1], z1], [...q[2], z1], [...q[3], z1], lz * 1.06, s1 - s0, o1 - o0); };
    const M = (s, o) => px(MON(s, o));

    // ---- el monumento
    { const media = (r, z0, z1, k) => { const n = 18, c = M(GR.s, 0), at = i => M(GR.s + Math.cos(1.5708 - i / n * 3.1416) * r, Math.sin(1.5708 - i / n * 3.1416) * r), f = p => { const v = [p[0] - c[0], p[1] - c[1]]; return [0.5 + v[0] / PA * 0.8, 0.5 + v[1] / PA * 0.8]; }; for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), w = dist(a, b) / PA, lz = 0.78 + 0.16 * Math.cos(i / n * 3.1416); quad4(gp, [...a, z0], [...b, z0], [...b, z1], [...a, z1], [lz, lz, lz], [[i * w % 1 * 0.9, 0], [i * w % 1 * 0.9 + w, 0], [i * w % 1 * 0.9 + w, (z1 - z0) / PA], [i * w % 1 * 0.9, (z1 - z0) / PA]]); tri3(gp, [...a, z1], [...b, z1], [...c, z1], [k, k, k], [f(a), f(b), f(c)]); } };
      GR.r.forEach((r, i) => media(r, i * GR.z, (i + 1) * GR.z, 0.98 + (i % 2) * 0.08)); // las gradas
      const z0 = GR.z, B = ANCHO; bloque(M, -52, GR.s, -B - 5, B + 5, 0, z0, 0.98); // el zócalo
      bloque(M, 2, GR.s, -B, B, z0, ALTO, 1.02); // la plataforma, y la pileta: pretiles que bajan hacia la punta y la rampa en cuña
      const E = -44, ze = 2.7, pretil = (o0, o1, za, zb) => { muro(M(E, o1), M(2, o1), z0, za, zb, 0.92); muro(M(2, o0), M(E, o0), z0, zb, za, 0.8); pano([...M(E, o1), za], [...M(2, o1), zb], [...M(2, o0), zb], [...M(E, o0), za], 1.08, 46, 3); }; pretil(B - 3, B, ze, 5); pretil(-B, -B + 3, ze, 4.4); bloque(M, E - 2, E + 1.4, -B, B, z0, ze);
      pano([...M(E + 1.4, B - 3), z0 + 0.1], [...M(2, B - 3), z0 + 0.1], [...M(2, 3 - B), z0 + 0.1], [...M(E + 1.4, 3 - B), z0 + 0.1], 0.72, 46, 20);
      { const a = M(2, -1), b = M(2, 8), c = M(-34, 5.4), d = M(-34, 3); pano([...c, z0 + 0.4], [...b, ALTO], [...a, ALTO], [...d, z0 + 0.4], 1.12, 36, 9); muro(c, b, z0, z0 + 0.4, ALTO, 0.9); muro(a, d, z0, ALTO, z0 + 0.4, 0.78); }
      // mástil de barco: base, palo que afina, verga cruzada con sus obenques y la luz roja en el tope
      const [x, y] = M(...MASTIL), v = [U[0] * 0.8 - U[1] * 0.6, U[1] * 0.8 + U[0] * 0.6], H = 74, ZV = 58; prism8(g, x, y, 3, ALTO, ALTO + 2, piedra, mul(piedra, 0.85)); tubo(g, [x, y, ALTO + 2], [x, y, 30], 1.25, acero, 8, 1); tubo(g, [x, y, 30], [x, y, H], 0.95, acero, 8, 0.5); prism8(g, x, y, 0.9, H, H + 2, rojo, rojo); tubo(g, [x - v[0] * 13, y - v[1] * 13, ZV], [x + v[0] * 13, y + v[1] * 13, ZV], 0.45, acero, 6);
      for (const s of [-1, 1]) { for (const t of [13, 7]) tubo(g, [x + v[0] * t * s, y + v[1] * t * s, ZV], [x + v[0] * 2 * s, y + v[1] * 2 * s, ALTO + 5], 0.12, reja2, 3); tubo(g, [x + v[0] * 13 * s, y + v[1] * 13 * s, ZV], [x, y, H - 4], 0.12, reja2, 3); }
      const q = M(GR.s + 3, 4); obox(g, q[0], q[1], U[0], U[1], 2.2, 1.5, ALTO, ALTO + 1.6, mul(piedra, 0.8), mul(piedra, 0.65)); }
    for (const p of FAROLES) { const [x, y] = px(p); prism8(g, x, y, 1.5, 0, 2, negro, negro); tubo(g, [x, y, 2], [x, y, 26], 0.6, negro, 6, 0.4); prism8(g, x, y, 1.7, 26, 28.4, blanco, blanco); prism8(g, x, y, 2.2, 28.4, 29, negro, negro); }
    // ---- los ocho mástiles y la placa
    for (const p of MASTILES) { const [x, y] = px(p); prism8(g, x, y, 1.7, 0, 2.6, horm, horm2); tubo(g, [x, y, 2.6], [x, y, 44], 0.62, acero, 6, 0.42); prism8(g, x, y, 0.75, 44, 45, acero, reja2); }
    { const c = (s, o) => px(MON(72 + s, 20 + o)); bloque((s, o) => c(s, o), -7, 7, -2.4, 2.4, 0, 9.6, 1); cartel(c(-4, 2.4), c(4, 2.4), 2.6, 8.4, 0.2, ({ g: k, W, H }) => { k.fillStyle = '#5d564c'; k.fillRect(0, 0, W, H); k.fillStyle = '#a7a08f'; k.fillRect(0.4, 0.4, W - 0.8, H - 0.8); k.strokeStyle = '#4b453c'; k.lineWidth = 0.35; k.beginPath(); k.arc(W / 2, H * 0.44, 1.5, 3.4, 6); k.moveTo(W * 0.24, H * 0.55); k.quadraticCurveTo(W * 0.5, H * 0.72, W * 0.76, H * 0.55); k.stroke(); for (let i = 0; i < 2; i++) { k.fillStyle = '#6a6355'; k.fillRect(W * 0.2, H * (0.78 + i * 0.08), W * 0.6, 0.2); } }); }

    // ---- el pabellón: base blanca, columnas y aberturas de madera con vidrio repartido, puerta con medio punto
    { const Q = (s, o) => px(PAB(s, o)), ZT = 13, VERT = [[[-PW, PF], [PW, PF], 1], [[PW, PF], [PW, -PF], 0], [[PW, -PF], [-PW, -PF], 0], [[-PW, -PF], [-PW, PF], 1]];
      for (const [a, b, puerta] of VERT) cartel(Q(...a), Q(...b), 0, ZT, 0.35, ({ g: c, h, W, H }) => { const mad = '#7c4526', osc = '#5a2f19', R = (q, x0, x1, z0, z1, col) => { q.fillStyle = col; q.fillRect(x0, H - z1, x1 - x0, z1 - z0); }; R(c, 0, W, 0, H, mad); const n = 5, m = W / n;
        for (let i = 0; i < n; i++) { const x0 = i * m + 1.1, x1 = (i + 1) * m - 1.1, p = puerta && i === 2, z0 = p ? 0.4 : 3; if (!p) { R(c, i * m, (i + 1) * m, 0, 2.7, '#ecebe5'); R(c, i * m, (i + 1) * m, 0, 0.5, '#b9b6ac'); }
          R(c, x0, x1, z0, 11.6, osc); const nx = p ? 4 : 5, nz = p ? 5 : 4, zz = p ? 3 : z0, w = (x1 - x0) / nx, zt = p ? 8.4 : 11.6, hh = (zt - zz) / nz; for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) { const t = azar(u + i * 7, v + 3), z = zz + v * hh; R(c, x0 + u * w + 0.22, x0 + (u + 1) * w - 0.22, z + 0.2, z + hh - 0.2, t < 0.35 ? '#3f5866' : t < 0.7 ? '#324854' : '#58747f'); R(h, x0 + u * w + 0.22, x0 + (u + 1) * w - 0.22, z + 0.2, z + hh - 0.2, t < 0.3 ? '#8a6a3c' : '#c89a58'); }
          if (p) { const cx = (x0 + x1) / 2, r = (x1 - x0) / 2 - 0.5; for (const [q, col] of [[c, '#4a636f'], [h, '#c89a58']]) { q.fillStyle = col; q.beginPath(); q.ellipse(cx, H - 8.7, r, 2.6, 0, Math.PI, 0); q.fill(); } c.strokeStyle = mad; c.lineWidth = 0.4; for (const k of [-0.6, 0, 0.6]) { c.beginPath(); c.moveTo(cx, H - 8.7); c.lineTo(cx + Math.sin(k) * r, H - 8.7 - Math.cos(k) * 2.6); c.stroke(); } R(c, cx - 0.25, cx + 0.25, 0.4, 8.4, mad); } }
        for (let i = 0; i <= n; i++) R(c, Math.max(0, i * m - 0.9), Math.min(W, i * m + 0.9), 0, H, '#8d5230'); R(c, 0, W, 11.7, H, '#8d5230'); R(c, 0, W, 11.6, 11.9, osc); });
      const e = 4.2, q = [Q(-PW - e, PF + e), Q(PW + e, PF + e), Q(PW + e, -PF - e), Q(-PW - e, -PF - e)]; q.forEach((p, i) => { const r = q[(i + 1) % 4]; barra(g, p, r, 0.7, 12, 13.2, rgb('#3e3a38')); }); // el alero y su canaleta
      const chapa = rgb('#a9b6bd'), i4 = [Q(-PW, PF), Q(PW, PF), Q(PW, -PF), Q(-PW, -PF)]; q.forEach((p, i) => { const j = (i + 1) % 4; quad4(g, [...p, 13.2], [...q[j], 13.2], [...i4[j], 14.4], [...i4[i], 14.4], mul(chapa, [1, 0.86, 0.8, 0.92][i])); }); }

    // ---- el patio de al lado: media sombra azul con autos abajo y la casilla blanca de control
    { const c = [1541.6, 1374.8], [x, y] = px(c), hl = 34, hw = 17, az = rgb('#44567e'); for (const s of [-1, 0, 1]) for (const o of [-1, 1]) obox(g, x + s * hl, y + o * hw, 1, 0, 0.6, 0.6, 0, o < 0 ? 12 : 9.6, reja, reja2); for (const s of [0, 1]) quad4(g, [x - hl + s * hl + 0.5, y + hw, 9.8], [x + s * hl - 0.5, y + hw, 9.8], [x + s * hl - 0.5, y - hw, 12.2], [x - hl + s * hl + 0.5, y - hw, 12.2], mul(az, s ? 1.1 : 1));
      const [u, v] = px(CASILLA), d = [Math.cos(rumbo(1545)), Math.sin(rumbo(1545))]; obox(g, u, v, d[0], d[1], 22, 7, 0, 8.6, blanco, mul(blanco, 0.92)); obox(g, u, v, d[0], d[1], 23, 8, 8.6, 9.3, mul(blanco, 1.04), horm); for (const s of [-14, -4, 6, 16]) obox(g, u + d[0] * s, v + d[1] * s, d[0], d[1], 3, 7.2, 4, 7, rgb('#33454f'), rgb('#33454f')); }

    // ---- la entrada de Vías Navegables: cuatro pilares de piedra, boyas arriba, rejas negras con volutas, el cartel alto y el mural
    { const Y = x => px(en(D_MURO, x)), xs = [1680, 1681.25, 1684.85, 1686], d = [Math.cos(rumbo(1683)), Math.sin(rumbo(1683))], ad = [d[1], -d[0]], F = c => (s, o) => [c[0] + d[0] * s - d[1] * o, c[1] + d[1] * s + d[0] * o];
      xs.forEach((x, i) => { const c = Y(x); bloque(F(c), -2.7, 2.7, -2.7, 2.7, 0, 14, 1.05); obox(g, c[0], c[1], d[0], d[1], 3.2, 3.2, 14, 15, tapa, mul(tapa, 0.8)); if (i % 2) { const k = i === 1 ? rgb('#3f7a5a') : rojo; prism8(g, c[0], c[1], 1.7, 15, 17, k, k); prism8(g, c[0], c[1], 1.1, 17, 19, i === 1 ? k : blanco, i === 1 ? k : blanco); prism8(g, c[0], c[1], 0.7, 19, 20.4, k, k); } });
      const rejaNegra = (p, q) => { hoja(p, q, 0.8, 11, negro, 1.9); const W = dist(p, q), e = dir(p, q), m = mezcla(p, q, 0.5); let a = null; for (let i = 0; i <= 14; i++) { const t = i / 14 * 6.2832, r = Math.min(W * 0.34, 3), b = [m[0] + e[0] * Math.cos(t) * r, m[1] + e[1] * Math.cos(t) * r, 3.6 + Math.sin(t) * 2.2]; if (a) tubo(g, a, b, 0.24, negro, 4); a = b; } };
      rejaNegra(Y(1680.25), Y(1681)); rejaNegra(Y(1685.1), Y(1685.75)); for (const [x, s] of [[1681.25, 1], [1684.85, -1]]) { const c = Y(x), p = [c[0] + ad[0] * 3 + d[0] * s * 2, c[1] + ad[1] * 3 + d[1] * s * 2]; rejaNegra(p, [p[0] + ad[0] * 17 + d[0] * s * 3, p[1] + ad[1] * 17 + d[1] * s * 3]); }
      // el cartel, colgado de dos torrecitas de hierro
      const a = Y(1681.25), b = Y(1684.85); for (const c of [a, b]) { const o = [c[0] + ad[0] * 4.4, c[1] + ad[1] * 4.4]; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) obox(g, o[0] + d[0] * s * 1.4 - d[1] * t * 1.4, o[1] + d[1] * s * 1.4 + d[0] * t * 1.4, 1, 0, 0.25, 0.25, 0, 30, negro, negro); for (let z = 3; z < 29; z += 4) hilo([o[0] - d[0] * 1.4 - d[1] * 1.4, o[1] - d[1] * 1.4 + d[0] * 1.4], [o[0] + d[0] * 1.4 - d[1] * 1.4, o[1] + d[1] * 1.4 + d[0] * 1.4], z, 0.2, negro); }
      const lejos = (c, k) => [c[0] + ad[0] * 2.6 + d[0] * k, c[1] + ad[1] * 2.6 + d[1] * k], A0 = lejos(a, -4), B0 = lejos(b, 4), TX = ['Subsecretaría de Puertos y Vías Navegables', 'Dirección Nacional de Vías Navegables', 'Departamento Distrito Paraná Superior'];
      barra(g, A0, B0, 0.7, 20.6, 30.4, negro); for (const [p, q] of [[A0, B0], [B0, A0]]) cartel(p, q, 21, 30, 1, ({ g: c, h, W, H }) => { c.fillStyle = '#2f7f82'; c.fillRect(0, 0, W, H); h.fillStyle = '#1c3c3e'; h.fillRect(0, 0, W, H); for (const q2 of [c, h]) { q2.fillStyle = q2 === c ? '#dfe7e4' : '#77807c'; for (const x of [5, W - 6]) { q2.beginPath(); q2.ellipse(x, H / 2, x < 9 ? 2.6 : 3.6, H * 0.4, 0, 0, 7); q2.fill(); } TX.forEach((t, i) => letras(q2, t, W / 2 - 0.4, H * (0.24 + i * 0.26), 1.9, W - 20, q2 === c ? '#f2f6f4' : '#8d9894', 700)); } });
      // el mural sobre el murete, del lado de la vereda, y la chapa del centenario en la reja
      const m0 = Y(1672.4), m1 = Y(1679.7); cartel(m0, m1, 0.2, BAJO + 0.2, 1.75, ({ g: c, W, H }) => { const f = c.createLinearGradient(0, 0, W, 0); ['#5f9fc0', '#86b9c4', '#c9c3a4', '#7fb0bd', '#d6a99a', '#6fa7c2'].forEach((k, i) => f.addColorStop(i / 5, k)); c.fillStyle = f; c.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { c.fillStyle = ['rgba(212,86,74,.6)', 'rgba(240,196,84,.6)', 'rgba(70,140,90,.55)', 'rgba(244,240,226,.6)', 'rgba(58,92,150,.5)', 'rgba(214,130,160,.55)'][i % 6]; c.beginPath(); c.ellipse(azar(i, 1) * W, azar(i, 2) * H, 0.15 + azar(i, 3) * 0.7, 0.1 + azar(i, 4) * 0.3, azar(i, 5) * 3, 0, 7); c.fill(); }
        c.fillStyle = '#1d1b22'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, x, y, s] of [['Por nuestra', W * 0.17, H * 0.3, 1.3], ['Soberanía', W * 0.33, H * 0.62, 2.3], ['en el río', W * 0.6, H * 0.3, 1.3], ['Paraná', W * 0.78, H * 0.58, 2.3]]) { c.font = `italic 700 ${s}px Georgia, serif`; c.fillText(t, x, y); } });
      cartel(Y(1675.4), Y(1678.6), 5, 9.8, 1.9, ({ g: c, W, H }) => { c.fillStyle = '#e6e7e3'; c.fillRect(0, 0, W, H); c.fillStyle = '#26343c'; c.beginPath(); c.moveTo(W * 0.2, 0.5); c.lineTo(W * 0.28, 2.6); c.lineTo(W * 0.12, 2.6); c.fill(); letras(c, '1898 - 1998', W * 0.6, 1.3, 1.25, W * 0.5, '#26343c'); letras(c, 'DIRECCIÓN NACIONAL DE VÍAS NAVEGABLES', W / 2, 3.3, 1.1, W - 3, '#26343c'); letras(c, 'DEPARTAMENTO DISTRITO PARANÁ SUPERIOR', W / 2, 4.2, 0.6, W - 6, '#26343c'); });
      // el poste blanco donde termina el paño corto
      const w = Y(1689.4); obox(g, w[0], w[1], d[0], d[1], 1.4, 1.4, 0, 14, blanco, mul(blanco, 0.9)); }
    return sale;
  };
  const CASILLA = [1544.6, 1381.4]; { const a = rumbo(1545), c = Math.cos(a), s = Math.sin(a), q = (i, j) => [CASILLA[0] + (c * i - s * j) / TS, CASILLA[1] + (s * i + c * j) / TS]; lados([q(-22, -7), q(22, -7), q(22, 7), q(-22, 7)]); for (const i of [-15, -5, 5, 15]) L.round.push([...N(q(i, 0)), 0.6]); }
  for (const s of [-1, 0, 1]) for (const o of [-1, 1]) L.round.push([...N([1541.6 + s * 34 / TS, 1374.8 + o * 17 / TS]), 0.15]); for (const x of [1539.6, 1541, 1543.8]) P.cars.push([...N([x, 1374.8]), Math.PI / 2, Math.floor(azar(x, 3) * 6)]);
})();
