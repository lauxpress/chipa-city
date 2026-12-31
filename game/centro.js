// CHIPA CITY — el centro sobre fotos de Lau: Peatonal Junín (de Salta a Santa Fe), Poder Judicial y Museo de Arte Contemporáneo.
// Se carga después de plazas.js y usa sus herramientas (PLAZAS.lienzo y PLAZAS.kit); se engancha a su ground() y su build3d().
// Los locales llevan nombres inventados. La cámara gira: todos los frentes que dan a una calle van dibujados.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !Z.lienzo) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, N = (x, y) => [x + DX, y + DY - 909], P = MD.props;
  const T = { BLOCK: 0, SIDE: 2, GRASS: 3, PEAT: 6, PATH: 10, YARD: 11 };

  // ================================================================ PEATONAL JUNÍN: planta
  // Eje de OpenStreetMap; de línea a línea de edificación hay 6 tiles (13,5 m)
  const EJE = [[1442.3, 1665.6], [1489, 1669.5], [1498.1, 1670.6], [1547.4, 1676.3], [1598.1, 1681.4], [1650.8, 1686.6], [1708.4, 1692.2], [1766.6, 1698.4], [1806.3, 1702.3], [1823.1, 1704.3]];
  const eje = x => { let i = 0; while (i < EJE.length - 2 && EJE[i + 1][0] < x) i++; const [a, b] = [EJE[i], EJE[i + 1]]; return a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]); };
  const MEDIO = 2.6; // de eje a frente de los locales, en tiles
  // cada cuadra: extremos, y qué hay a cada lado (n: vereda norte, s: vereda sur). Ficha de un local:
  // [nombre, ancho relativo, alto en m, tipo, pared, fondo del cartel, letra]
  const V = '#f6f3ea', K = '#1c1c1e';
  const CUADRAS = [
    { x0: 1447.2, x1: 1485.6,
      n: [['Telas Yaguareté', 5, 8.4, 'viejo', '#d8cfbc', '#8a2f6a', V], ['Mburucuyá', 4, 9.6, 'panel', '#e9e8e4', '#5a3a8a', V], ['Casa Lapacho', 6, 11, 'viejo', '#e3d3a6', '#c8508a', V], ['Óptica Taraguí', 4, 8, 'moderno', '#f0eeea', '#d8487a', V], ['Zapatería El Paso', 5, 10, 'lamas', '#c9c6be', '#2a5a9a', V]],
      s: [['Bazar Ypacaraí', 6, 7.6, 'panel', '#e6dfd0', '#c8402e', V], ['Kiosco 25', 4, 6.4, 'viejo', '#d8d4ca', '#f0c030', K], ['Ñandutí Hogar', 7, 8, 'lamas', '#e9e3d6', '#2f7a4c', V], ['Marroquinería Sur', 5, 7, 'viejo', '#d9c7a8', '', '']] },
    { x0: 1492.6, x1: 1543.6, plaza: 'n',
      s: [['Mercería Piri', 5, 7, 'viejo', '#eceae4', '#c8302a', V], ['Cotillón Curuzú', 5, 8, 'panel', '#e6d9c0', '#f4f0e4', K], ['ARCOS', 9, 9.4, 'arcos', '#dcc68a', '', ''], ['Credi Porá', 5, 7.4, 'moderno', '#ece6da', '#d8286a', '#ffe23a'], ['Todo Porã', 5, 6.6, 'viejo', '#d9d4c8', '', ''], ['Súper Iverá', 7, 7.8, 'panel', '#e8e4da', '#2a8a4a', V]] },
    { x0: 1551.6, x1: 1594.4,
      n: [['MOROTĨ', 11, 12.4, 'marco', '#f2f1ee', K, V], ['Che Mitaí', 5, 10, 'panel', '#d9dde2', '#2a56b8', V], ['Yvytu Celulares', 6, 9.3, 'panel', '#d3322c', '#d3322c', V], ['Panchería Pyʼa', 4, 8.2, 'viejo', '#e8ddc4', '#f0b020', K]],
      s: [['Deportes Aguará', 7, 9, 'marco', '#5a6068', '#3a3f46', '#ff7a30'], ['Lagarto Jeans', 5, 8, 'moderno', '#e4e0d6', '#1c1c1e', V], ['Joyería Kuarahy', 4, 7, 'viejo', '#efe6d0', '', ''], ['Heladería Tatú', 6, 8, 'panel', '#dfe6ee', '#2a7ad0', '#ffe23a']] },
    { x0: 1601.6, x1: 1647.2,
      n: [['Ibirá Muebles', 6, 10.6, 'viejo', '#d9cdb4', '#f0c22e', '#b8281e'], ['Óptica Arandú', 5, 8.4, 'moderno', '#f2e9ea', '#e0607e', V], ['Kuñataí', 5, 11.4, 'vidrio', '#dfe3e6', '#8a3a9a', V], ['Plaza Moda', 7, 9.4, 'lamas', '#b9b4a8', '#e8702a', V], ['Dulce Amor', 4, 8, 'viejo', '#e9e2d2', '#9a3a8a', V]],
      s: [['Fotos Paraná', 5, 7.4, 'viejo', '#e3ddd0', '', ''], ['Pizzería Don Chipá', 7, 8.4, 'panel', '#ded8d6', '#ece6ea', '#b8862a'], ['Perfumería Jazmín', 5, 7, 'moderno', '#e8dfe2', '#7a4a9a', V], ['Acá Nomás', 6, 8, 'lamas', '#d8d2c4', '#2a2c30', V]] },
    { x0: 1654.8, x1: 1704,
      n: [['Casa Guaraní', 8, 11.6, 'viejo', '#e6d8b4', '#f4efe2', '#7a3a24'], ['Ropería Ysyry', 5, 9, 'panel', '#eceae6', '#2a8aa8', V], ['KUARÁ', 6, 10.6, 'marco', '#e8e6e2', K, '#ffcf4a'], ['Librería Tupí', 5, 8.2, 'viejo', '#d6dcd8', '#2f7a5a', V], ['Mundo Regalo', 5, 9.4, 'lamas', '#d8c2a0', '#c8302a', V]],
      s: [['El Peatón', 6, 8.6, 'viejo', '#d9a08e', '#2f8a48', V], ['Sandwichería Pora', 4, 7, 'moderno', '#e6e0d2', '', ''], ['Blanco y Algo', 7, 8, 'panel', '#eae7e0', '#4a5a9a', V], ['Calzados Ñu', 6, 7.4, 'viejo', '#dccfb8', '#c8502a', V]] },
    { x0: 1711.8, x1: 1761.6,
      n: [['Tienda Ñandú', 6, 9.6, 'lamas', '#c4beb0', '#1c1c1e', V], ['Yacaré Sport', 6, 10.8, 'vidrio', '#5c636b', '#2c3036', '#ff7a30'], ['Mimbre y Caña', 5, 8, 'viejo', '#e8d8b8', '#7a4a28', V], ['Amambay', 5, 9.8, 'panel', '#f0eeea', '#d03a5a', V], ['FARMACIA DEL LITORAL', 9, 8.6, 'farmacia', '#f4f6f4', '#1f9a56', V]],
      s: [['Colchones Kerai', 7, 8, 'panel', '#dcd8ce', '#2a4a9a', V], ['Relojería Ara', 4, 7, 'viejo', '#e6dcc6', '', ''], ['Gaming Pombero', 6, 8, 'lamas', '#cfd2d6', '#5a2a9a', '#7af0c0'], ['Bodegón Junín', 7, 7.6, 'viejo', '#e2c79c', '#7a2a24', V]] },
    { x0: 1769.6, x1: 1819, plaza: 's',
      n: [['Galería Cabral', 8, 11, 'viejo', '#e9dfc8', '#f4efe2', '#3a4a6a'], ['Bijou Panambí', 4, 8.4, 'moderno', '#f0eae6', '#e08a2a', V], ['Taragüí Hogar', 8, 10.4, 'panel', '#e4e6e8', '#c8302a', V], ['Café de la Plaza', 5, 8.6, 'viejo', '#d8b48a', '#4a2f22', '#f0e2c0'], ['Música Chamamé', 5, 9.6, 'lamas', '#cfc8ba', '#2a6a8a', V], ['Regalería Cuñá', 5, 8, 'moderno', '#ece8e2', '#8a4aa0', V]] },
  ];
  LM['Local (claro)'] = { height: 8, storey: 8, wall: '#e6e0d2', trim: '#f4f0e4', style: 'lisa', roof: { shape: 'flat', color: '#b4b0a6' } };
  const PISOS = [['#b4b0a6', 'losa'], ['#9fb0ba', 'chapa'], ['#c2b8a4', 'losa'], ['#a7a39b', 'chapa']]; let ficha = 0;
  const PX = m => m * 10 / 3; // metros de alto a px
  for (const c of CUADRAS) {
    const a = N(c.x0, eje(c.x0)), b = N(c.x1, eje(c.x1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    Object.assign(c, { a, u, l, ang: Math.atan2(u[1], u[0]), q: (s, o) => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o] }); // s: a lo largo; o: hacia el sur; en tiles
    const franja = (o0, o1, e = 0.8) => [c.q(-e, o0), c.q(l + e, o0), c.q(l + e, o1), c.q(-e, o1)];
    L.tiles.push([franja(-3.1, 3.1), T.PEAT, [T.SIDE, T.YARD, T.GRASS, T.PATH]]); L.sembrados.push(franja(-3.6, 3.6)); for (const [e0, e1] of [[-5, -0.8], [l + 0.8, l + 5]]) L.tiles.push([[c.q(e0, -4), c.q(e1, -4), c.q(e1, 4), c.q(e0, 4)], T.SIDE, [T.PEAT]]); c.borde = franja(-3, 3);
    for (const lado of ['n', 's']) if (c[lado]) {
      const total = c[lado].reduce((s, f) => s + f[1], 0); let s = 0;
      c[lado] = c[lado].map(f => { const w = f[1] / total * l, r = { nombre: f[0], s0: s, s1: s + w, h: PX(f[2]), tipo: f[3], pared: f[4], fondo: f[5], letra: f[6] }; s += w; return r; });
      for (const f of c[lado]) { const o0 = lado === 'n' ? -7.4 : MEDIO, o1 = lado === 'n' ? -MEDIO : 7.4, [color, tex] = PISOS[ficha++ % 4], id = 'Local Junín ' + ficha;
        LM[id] = { ...LM['Local (claro)'], height: f.h * 0.3, storey: f.h * 0.3, wall: f.pared, roof: { shape: 'flat', color, tex }, equipos: f.s1 - f.s0 > 7 && lado === 'n' };
        f.planta = [c.q(f.s0, o0), c.q(f.s1, o0), c.q(f.s1, o1), c.q(f.s0, o1)]; L.alta(id, 1, f.planta); L.tiles.pop(); } // sin tile propio: el piso de alrededor sigue siendo el que era
    }
  }
  delete LM['Local (claro)']; Z.junin = CUADRAS; // el puesto de Otto se ubica con el marco de su cuadra
  // la vereda sur se baja a dos pisos (en las fotos lo es casi toda): así la cámara, que mira desde el sur, no pierde la calle
  { const B = MD.buildings, x0 = X(N(1445, 0)[0]), x1 = X(N(1822, 0)[0]); let i = 0; while (i < B.length) { const n = B[i + 2]; let x = B[i + 3], y = B[i + 4], toca = false;
    for (let k = 0; ; k++) { if (x > x0 && x < x1 && B[i + 1] > 2) { const d = y / TS - 0.5 - DY + 909 - eje(x / TS - 0.5 - DX); if (d > 2.7 && d < 4.8) toca = true; } if (k === n - 1) break; x += B[i + 5 + k * 2]; y += B[i + 6 + k * 2]; } if (toca) B[i + 1] = 2; i += 5 + (n - 1) * 2; } }

  // ---- mobiliario: sobre la franja oscura del piso, que va zigzagueando de un lado al otro
  const PASO = 15, lado = k => (k % 2 ? 1 : -1) * 0.95; // cada 15 tiles la franja cambia de lado
  const M = { canteros: [], bancos: [], faroles: [], tachos: [], mesas: [], manteros: [], bicis: [], pizarras: [], bolardos: [] };
  CUADRAS.forEach((c, n) => {
    const tramos = Math.round(c.l / PASO), p = c.l / tramos; c.paso = p; c.tramos = tramos;
    for (let k = 0; k < tramos; k++) { const m = (k + 0.5) * p, o = lado(k + n), bar = (n === 3 && k === 1) || (n === 4 && k === 0) || (n === 5 && k === tramos - 1);
      if (bar) for (const s of [-3.4, 0, 3.4]) M.mesas.push([c, m + s, o * 0.7, n]);
      else { for (const s of [-3.3, 3.3]) M.canteros.push([c, m + s, o]); M.bancos.push([c, m - 1.1, o, n], [c, m + 1.1, o, n]); M.tachos.push([c, m + 5.1, o]); }
      M.faroles.push([c, k * p + 0.9, -o]); if (k % 2) M.faroles.push([c, m, -o * 1.9]);
      if ((k + n) % 3 === 0 && !bar) M.manteros.push([c, m + 1.6, -o * 1.9, k + n]); if ((k + n) % 3 === 1 && !bar) M.bicis.push([c, m - 5.4, o]); if (c.n) M.pizarras.push([c, m - 2.4, -2.1, k + n]); }
    for (const e of [-0.4, c.l + 0.4]) for (let o = -2.4; o <= 2.5; o += 1.2) M.bolardos.push([c, e, o]);
  });
  for (const [c, s, o] of M.canteros) { const q = c.q(s, o), r = 0.62; P.trees.push([q[0], q[1], 2, 1, 1]); L.walls.push([[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]].map(([a, b]) => c.q(s + a, o + b))); L.round.push([q[0], q[1], 0.6]); }
  for (const [c, s, o] of M.faroles) { const q = c.q(s, o); L.round.push([q[0], q[1], 0.15]); L.bulbs.push([q[0], q[1], 41]); }
  CUADRAS.forEach(c => { for (let k = 0; k < c.tramos; k++) L.lights.push([...c.q((k + 0.5) * c.paso, 0), 96, 1.5, 1.2, 0.8]); });

  // ================================================================ PODER JUDICIAL (9 de Julio y San Juan)
  // El bloque de vidrio en el aire sobre 9 de Julio, la pantalla de hormigón en la punta y la torre de ocho lados con parasoles
  L.remove.push(N(1541, 1606), N(1543, 1636));
  const pj = l => l.map(p => N(...p)), OCHO = pj([[1534.8, 1608.2], [1536.4, 1610.2], [1546.2, 1611], [1547.8, 1609.7], [1548.3, 1604.1], [1547, 1602.7], [1537, 1601.7], [1535.3, 1602.9]]);
  const VID = pj([[1535.4, 1615.4], [1545.6, 1616.3], [1545.9, 1612.9], [1535.7, 1612]]), PAN = pj([[1545.6, 1616.5], [1546.5, 1616.6], [1546.8, 1612.8], [1545.9, 1612.7]]);
  const HO = { trim: '#c4c8ca', roof: { shape: 'flat', color: '#8b8f90' } };
  LM['Poder Judicial de la Provincia de Corrientes'] = { ...HO, height: 38, storey: 3.45, wall: '#24282a', style: 'lisa', equipos: true };
  LM['Poder Judicial (vidrio)'] = { ...HO, base: 8, height: 38, storey: 3.75, wall: '#4a545c', style: 'lisa', equipos: true };
  LM['Poder Judicial (planta baja)'] = { ...HO, height: 8, storey: 4, wall: '#3c444a', style: 'vidrio' };
  LM['Poder Judicial (pantalla)'] = { ...HO, height: 43, storey: 43, wall: '#a9afb2', style: 'lisa' };
  LM['Poder Judicial (núcleo)'] = { ...HO, height: 40, storey: 40, wall: '#969c9e', style: 'lisa' };
  LM['Poder Judicial (puente)'] = { ...HO, height: 37, storey: 3.45, wall: '#5a6064', style: 'lisa' };
  L.tiles.push([pj([[1533.4, 1600.5], [1550, 1601], [1548.6, 1617], [1533.4, 1616]]), T.SIDE, [T.YARD, T.GRASS]]); L.sembrados.push(pj([[1533.4, 1597], [1550.6, 1597], [1549.4, 1618.4], [1533.2, 1617]]));
  L.alta('Poder Judicial de la Provincia de Corrientes', 11, OCHO); L.alta('Poder Judicial (vidrio)', 11, VID); L.tiles.pop();
  L.alta('Poder Judicial (planta baja)', 2, pj([[1535.7, 1614.2], [1541.6, 1614.7], [1541.9, 1612.2], [1535.9, 1611.8]])); L.alta('Poder Judicial (pantalla)', 12, PAN);
  L.alta('Poder Judicial (puente)', 11, pj([[1537.2, 1612.8], [1544.8, 1613.4], [1545, 1610.6], [1537.4, 1609.9]])); L.alta('Poder Judicial (núcleo)', 12, pj([[1539.5, 1602.2], [1545.2, 1602.6], [1545.5, 1598.2], [1540, 1597.9]]));
  P.flags.push([...N(1548.6, 1613.6), 9, '#9ccbe8']); L.lights.push([...N(1547.8, 1615), 70, 1.2, 1.2, 1.2]);

  // ================================================================ MUSEO DE ARTE CONTEMPORÁNEO (la esquina de enfrente)
  const MAC = pj([[1541.5, 1621], [1546.2, 1621.4], [1548.5, 1623.9], [1546.7, 1644.6], [1544.9, 1646.2], [1538.9, 1645.8]]);
  LM['Museo de Arte Contemporáneo de Corrientes'] = { height: 13.4, storey: 13.4, wall: '#e6e1d6', trim: '#f6f3ea', style: 'lisa', roof: { shape: 'flat', color: '#a5a39c', tex: 'losa' } };
  L.alta('Museo de Arte Contemporáneo de Corrientes', 4, MAC); L.sembrados.push(pj([[1540, 1619], [1551, 1620], [1549, 1647.6], [1537.6, 1647]]));
  L.tiles.push([pj([[1546, 1620.6], [1549.4, 1620.8], [1549.2, 1624.4], [1547.4, 1647.4], [1538.6, 1647.4], [1538.6, 1645]]), T.SIDE, [T.YARD, T.GRASS]]);
  const FAROLMAC = pj([[1549.4, 1628], [1548.8, 1635], [1548.2, 1642], [1544, 1619.9]]);
  for (const f of FAROLMAC) { L.round.push([...f, 0.15]); L.bulbs.push([...f, 24]); } for (const [x, y] of [[1549.4, 1622], [1549, 1631], [1548, 1640], [1543, 1647.4]]) L.lights.push([...N(x, y), 80, 1.9, 1.35, 0.7]);

  // ================================================================ piso de la peatonal
  let fan = null, ranura = null, laja = null; const S = 6;
  function tramas() {
    const hoja = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const g = c.getContext('2d'); g.scale(S, S); fn(g); return c; }; let n = 11; const az = () => (n = n * 16807 % 2147483647) / 2147483647;
    fan = hoja(32, 32, g => { // baldosa calcárea con abanicos
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 172 + az() * 14; g.fillStyle = `rgb(${v},${v - 8},${v - 24})`; g.fillRect(i * 8, j * 8, 8, 8); g.save(); g.beginPath(); g.rect(i * 8, j * 8, 8, 8); g.clip(); g.strokeStyle = 'rgba(92,80,62,.5)'; g.lineWidth = 0.42; const e = (i + j) % 2; for (let r = 1.6; r < 11; r += 1.6) { g.beginPath(); g.arc(i * 8 + (e ? 8 : 0), j * 8 + 8, r, 0, 7); g.stroke(); } g.restore(); g.strokeStyle = 'rgba(80,70,56,.45)'; g.lineWidth = 0.3; g.strokeRect(i * 8, j * 8, 8, 8); } });
    ranura = hoja(16, 16, g => { g.fillStyle = '#8a5a4e'; g.fillRect(0, 0, 16, 16); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.fillStyle = `rgba(${az() > 0.5 ? '255,220,200' : '40,10,10'},.07)`; g.fillRect(i * 8, j * 8, 8, 8); } g.fillStyle = 'rgba(50,24,20,.4)'; for (let k = 0.5; k < 16; k += 1.6) g.fillRect(k, 0, 0.55, 16); g.fillRect(0, 0, 16, 0.3); g.fillRect(0, 8, 16, 0.3); });
    laja = hoja(48, 24, g => { const C = ['#a39c86', '#8f9184', '#b09a80', '#9a8f7c', '#a7a596']; for (let j = 0; j < 4; j++) { let x = 0; while (x < 48) { const w = Math.min(48 - x, 5 + Math.floor(az() * 6)); g.fillStyle = C[Math.floor(az() * 5)]; g.fillRect(x, j * 6, w, 6); g.strokeStyle = 'rgba(50,44,36,.4)'; g.lineWidth = 0.35; g.strokeRect(x, j * 6, w, 6); x += w; } } });
  }
  const piso0 = Z.ground; Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size);
    for (const c of CUADRAS) {
      const xs = c.borde.map(p => X(p[0]) - ox), ys = c.borde.map(p => X(p[1]) - oy); if (Math.max(...xs) < 0 || Math.max(...ys) < 0 || Math.min(...xs) > size || Math.min(...ys) > size) continue;
      if (!fan) tramas(); const trama = t => { const p = g.createPattern(t, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / S)); return p; };
      const W = 3 * TS, l = c.l * TS, e = 0.8 * TS; g.save(); g.translate(X(c.a[0]) - ox, X(c.a[1]) - oy); g.rotate(c.ang);
      g.fillStyle = trama(fan); g.fillRect(-e, -W - (c.plaza === 'n' ? 11 : 0), l + 2 * e, 2 * W + (c.plaza ? 11 : 0)); g.strokeStyle = '#8d877a'; g.lineWidth = 1.4; for (const s of [-e, l + e]) { g.beginPath(); g.moveTo(s, -W); g.lineTo(s, W); g.stroke(); }
      const n = CUADRAS.indexOf(c), p = c.paso * TS, a = 9.5; g.beginPath(); // la franja de baldosa acanalada, con los cambios de lado en diagonal
      for (let k = 0; k < c.tramos; k++) { const o = lado(k + n) * TS; g.moveTo(k * p + 5, o - a); g.lineTo((k + 1) * p - 14, o - a); g.lineTo((k + 1) * p - 5, o + a); g.lineTo(k * p + 14, o + a); g.closePath(); } g.fillStyle = trama(ranura); g.fill(); g.strokeStyle = 'rgba(60,34,28,.5)'; g.lineWidth = 0.6; g.stroke();
      if (c.plaza) { const s = c.plaza === 'n' ? -1 : 1; g.fillStyle = trama(laja); g.fillRect(-e, s < 0 ? -W - 11 : W - 13, l + 2 * e, 24); g.fillStyle = '#a89c88'; g.fillRect(-e, s * (W - 13) - 0.5, l + 2 * e, 1); } // las lajas del lado de la plaza
      g.restore();
    }
  };

  // ================================================================ frentes dibujados
  const letrero = (d, t, s, z, alto, col, ancho, fuente = '900', fam = 'Arial, sans-serif') => { const g = d.g; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${fuente} ${alto}px ${fam}`; g.fillText(t, s, d.H - z, ancho); };
  const ROPA = ['#d8402e', '#f0b43a', '#2f7ab8', '#f4f0e6', '#3a3a44', '#d86a9a', '#4a9a6a', '#8a5ab0'];
  function local(d, f, a, b) {
    const { g, H } = d, w = b - a, c = (a + b) / 2, h = f.h; let k = Math.round(f.s0 * 7919 + 13); const az = () => (k = (k * 16807 + 11) % 2147483647) / 2147483647;
    d.R(a, b, 0, h + 3, f.pared); const sombra = (s0, s1, z0, z1, q = 0.2) => d.R(s0, s1, z0, z1, `rgba(0,0,0,${q})`);
    // planta baja: vidrieras con maniquíes, puerta y zócalo
    const vidriera = (s0, s1, z0, z1) => { d.vent((s0 + s1) / 2, (s1 - s0) / 2, z0, z1, { hoja: '#5c4a38', luz: 1, ciega: 1, marco: '#23262a', m: 0.6 }); g.fillStyle = 'rgba(255,214,150,.4)'; g.fillRect(s0, H - z1, s1 - s0, (z1 - z0) * 0.45); for (let s = s0 + 2.4; s < s1 - 1.6; s += 3.6 + az() * 2) { const q = ROPA[Math.floor(az() * 8)]; d.R(s - 1, s + 1, z0 + 2.6, z0 + 6.6, q); d.R(s - 0.7, s + 0.7, z0 + 0.6, z0 + 2.6, ROPA[Math.floor(az() * 8)]); g.fillStyle = '#e8c8a4'; g.beginPath(); g.arc(s, H - z0 - 7.4, 0.75, 0, 7); g.fill(); } g.fillStyle = 'rgba(220,240,250,.16)'; g.beginPath(); g.moveTo(s0, H - z0); g.lineTo(s0 + (z1 - z0) * 0.6, H - z1); g.lineTo(s0 + (z1 - z0) * 0.9, H - z1); g.lineTo(s0 + (z1 - z0) * 0.3, H - z0); g.fill(); };
    d.R(a, b, 0, 1.4, '#6a655c'); const pu = a + w * (0.3 + az() * 0.4), pw = 4.6; vidriera(a + 1.6, pu - pw, 1.6, 12.4); vidriera(pu + pw, b - 1.6, 1.6, 12.4); d.vent(pu, pw - 1, 0.4, 12.4, { hoja: '#8a6a44', luz: 1, cruz: '#2a2622' });
    if (f.fondo) { d.R(a + 0.6, b - 0.6, 13.6, 20.4, f.fondo); sombra(a + 0.6, b - 0.6, 13, 13.6, 0.35); letrero(d, f.nombre, c, 17, Math.min(6, w / f.nombre.length * 1.5), f.letra, w - 6); }
    const z = 22, alto = h - z - 2; // piso de arriba
    if (f.tipo === 'viejo') { const n = Math.max(2, Math.round(w / 17)), q = w / n, cl = 'rgba(255,255,255,.45)'; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * q; d.vent(s, 2.7, z, Math.min(h - 3.4, z + 11), { marco: '#f3ecdc', hoja: '#4a4a44', cruz: '#d8ccb4', arco: h > 34 }); g.strokeStyle = '#26241f'; g.lineWidth = 0.35; g.strokeRect(s - 4, H - z - 3.6, 8, 3.6); for (let e = -3.4; e < 4; e += 0.9) { g.beginPath(); g.moveTo(s + e, H - z); g.lineTo(s + e, H - z - 3.6); g.stroke(); } } for (let i = 0; i <= n; i++) d.R(Math.max(a, a + i * q - 0.9), Math.min(b, a + i * q + 0.9), 21, h, cl); d.R(a, b, h - 1.6, h + 0.4, '#f6efe0'); sombra(a, b, h - 2.2, h - 1.6, 0.3); for (let i = 0; i < 7; i++) sombra(a + az() * w, a + az() * w * 0.1 + a * 0, 0, 0, 0); for (let i = 0; i < 6; i++) { const s = a + az() * (w - 2); sombra(s, s + 0.8 + az(), h - 3 - az() * 6, h - 1.6, 0.08); } }
    else if (f.tipo === 'panel') { g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 0.35; for (let s = a + 10; s < b; s += 10) { g.beginPath(); g.moveTo(s, H - 21); g.lineTo(s, H - h); g.stroke(); } for (let e = 21; e < h; e += 6) { g.beginPath(); g.moveTo(a, H - e); g.lineTo(b, H - e); g.stroke(); } if (alto > 8) { d.R(a + w * 0.12, b - w * 0.12, z + 1, h - 3, f.fondo); letrero(d, f.nombre, c, (z + h - 2) / 2, Math.min(alto * 0.5, w / f.nombre.length * 1.3), f.letra, w * 0.68); } }
    else if (f.tipo === 'marco') { const n = Math.max(2, Math.round(w / 34)), q = w / n; for (let i = 0; i < n; i++) { const s = a + i * q; for (let r = 0; r < 2; r++) for (let e = 0; e < 4; e++) { const u = (q - 8) / 4, y0 = z + r * (alto / 2), v = 150 + az() * 80; d.R(s + 4 + e * u + 0.3, s + 4 + (e + 1) * u - 0.3, y0 + 0.4, y0 + alto / 2 - 0.4, `rgb(${v},${v - 16},${v - 30})`); d.R(s + 5 + e * u, s + 3 + (e + 1) * u, y0 + 1, y0 + 2 + az() * alto * 0.3, ROPA[Math.floor(az() * 8)]); } } for (let i = 0; i <= n; i++) for (const [z0, z1] of [[0, 13.4], [21, h + 3]]) d.R(Math.max(a, a + i * q - 2.4), Math.min(b, a + i * q + 2.4), z0, z1, '#17181a'); d.R(a, b, h - 1.2, h + 3, '#17181a'); }
    else if (f.tipo === 'lamas') { d.R(a + 1, b - 1, z, h - 1.4, 'rgba(40,40,44,.75)'); for (let e = z; e < h - 1.4; e += 1.5) d.R(a + 1, b - 1, e, e + 0.8, f.pared); for (let s = a + 12; s < b - 4; s += 12) d.R(s - 0.4, s + 0.4, z, h - 1, 'rgba(60,60,60,.8)'); }
    else if (f.tipo === 'vidrio') { const n = Math.round(w / 8), q = (w - 4) / n; for (let i = 0; i < n; i++) d.vent(a + 2 + (i + 0.5) * q, q / 2 - 0.3, z, h - 2, { hoja: '#3f5a68', cruz: '#c4ccd0' }); d.R(a, b, h - 1.6, h + 3, f.fondo); }
    else if (f.tipo === 'arcos') { d.R(a, b, 0, h + 3, f.pared); d.R(a, b, 0, 3, '#a89560'); const n = 5, q = w / n; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * q; d.arco(s, q * 0.4, 0.6, h - 5, '#efdfae'); d.arco(s, q * 0.32, 0.6, h - 7, '#9c8850'); d.vent(s, q * 0.2, 0.6, h - 11, { arco: 1, marco: '#efdfae', hoja: '#4a3426', luz: 1 }); } for (let i = 0; i <= n; i++) d.pilastra(Math.min(b - 1.6, Math.max(a + 1.6, a + i * q)), 1.5, 3, h - 2, '#efdfae'); d.R(a, b, h - 3, h + 3, '#efdfae'); }
    else if (f.tipo === 'farmacia') { d.R(a, b, 12.8, h + 1, '#fbfdfb'); d.R(a, b, h - 3, h + 3, f.fondo); d.R(a + 0.6, b - 0.6, 13.6, 14.4, f.fondo); letrero(d, f.nombre, c + 3, 17.4, 5.6, f.fondo, w - 40); letrero(d, '24 hs', b - 11, 17.4, 5, '#d8302a', 18); d.R(a + 5, a + 11, 16.3, 18.3, f.fondo); d.R(a + 7, a + 9, 14.8, 19.8, f.fondo); }
    else { const n = Math.max(2, Math.round(w / 14)), q = w / n; for (let i = 0; i < n; i++) d.vent(a + (i + 0.5) * q, q * 0.32, z, h - 3, { hoja: '#54646e', cruz: '#e8e8e4', marco: '#ffffff', m: 0.5 }); d.R(a, b, h - 1, h + 3, 'rgba(255,255,255,.4)'); }
    sombra(a, a + 0.5, 0, h + 3, 0.35);
  }
  // Poder Judicial: parasoles negros entre parantes blancos, el muro cortina con los aires y la pantalla con el nombre
  const parasoles = n => d => { const { W, H } = d; d.R(0, W, 0, H, '#1d2124'); const p = H / 11; for (let i = 0; i < n * 2; i++) for (let r = 0; r < 11; r++) if ((i * 7 + r * 5 + n) % 6 === 0) d.vent((i + 0.5) * W / n / 2, W / n / 5, r * p + p * 0.55, (r + 1) * p - 1.4, { hoja: '#39444a', ciega: 1, luz: 1 }); for (let z = 0; z < H; z += 1.25) d.R(0, W, z, z + 0.62, '#4b4744'); for (let r = 0; r <= 11; r++) d.R(0, W, r * p - 0.5, r * p + 0.5, '#b4b9bb'); for (let i = 0; i <= n; i++) d.R(Math.max(0, i * W / n - 0.8), Math.min(W, i * W / n + 0.8), 0, H, '#d4d8d9'); };
  function cortina(d) { const { W, H } = d, n = 20, m = 17, p = W / n, q = H / m; d.R(0, W, 0, H, '#8f9698'); let k = 5; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { k = k * 16807 % 2147483647; const v = 58 + k % 34; d.g.fillStyle = `rgb(${v},${v + 14},${v + 28})`; d.vent((i + 0.5) * p, p / 2 - 0.35, j * q + 0.35, (j + 1) * q - 0.35, { ciega: 1, hoja: `rgb(${v},${v + 14},${v + 26})` }); } d.R(0, W, H - 1.4, H, '#a99f88'); d.R(0, W, 0, 1.2, '#a99f88'); }
  function pantalla(d) { const { W, H, g } = d; d.R(0, W, 0, H, '#aab0b3'); g.strokeStyle = 'rgba(50,56,60,.45)'; g.lineWidth = 0.35; for (let z = 0; z < H; z += H / 12) { g.beginPath(); g.moveTo(0, H - z); g.lineTo(W, H - z); g.stroke(); } for (const e of [0.33, 0.67]) { g.beginPath(); g.moveTo(W * e, 0); g.lineTo(W * e, H); g.stroke(); } for (let i = 0; i < 9; i++) d.R(W * i / 9, W * i / 9 + 1.4, H - 30 - i % 4 * 14, H, 'rgba(60,66,70,.07)');
    letrero(d, 'PODER JUDICIAL', W / 2 + 0.3, 23.7, 5, 'rgba(30,34,38,.6)', W - 6); letrero(d, 'PODER JUDICIAL', W / 2, 24, 5, '#f4f5f4', W - 6); letrero(d, 'PROVINCIA DE CORRIENTES', W / 2 + 0.3, 18.7, 3.4, 'rgba(30,34,38,.6)', W - 5); letrero(d, 'PROVINCIA DE CORRIENTES', W / 2, 19, 3.4, '#f4f5f4', W - 5); d.R(W / 2 - 3, W / 2 + 3, 30, 38, '#c4b8ac'); d.florón(W / 2, 34, 2.1, '#9a8c80'); }
  function nucleo(d) { const { W, H, g } = d; d.R(0, W, 0, H, '#a2a8aa'); g.strokeStyle = 'rgba(50,56,60,.4)'; g.lineWidth = 0.35; for (let r = 1; r < 11; r++) { const z = r * H / 11; g.beginPath(); g.moveTo(0, H - z); g.lineTo(W, H - z); g.stroke(); if (W > 40) for (const e of [0.25, 0.5, 0.75]) d.vent(W * e, 3.6, z + 3, z + 7, { hoja: '#2f3a42' }); } }
  // Museo: piedra clara, arcos abajo y ventanas altas arriba, en tramos de tres (o seis) entre pilastras con balcón
  const macVanos = W => W > 150 ? ['v', 'v', 'v', 'B', 'v', 'v', 'v', 'v', 'v', 'v', 'B', 'v', 'v', 'v'] : W > 50 ? ['v', 'v', 'v'] : W > 34 ? ['P'] : ['v'];
  const museo = d => { const { W, H } = d, p = '#e4dfd3', cl = '#f8f5ec', os = '#b5aea0', V2 = macVanos(W), n = V2.length, m = W > 34 ? 5 : 3, q = (W - 2 * m) / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 6, '#8e8d8a'); d.R(0, W, 6, 7, cl); d.hilada(0, W, 8, 38, 2, 'rgba(90,80,60,.13)'); d.R(0, W, 21.6, 23, cl); d.R(0, W, 21.1, 21.6, 'rgba(0,0,0,.18)');
    V2.forEach((t, i) => { const s = m + (i + 0.5) * q;
      if (t === 'P') { d.vent(s, 4.4, 0.6, 14, { marco: cl, m: 1.6, hoja: '#1c1f22', luz: 1 }); d.vent(s, 4.4, 14.8, 18, { marco: cl, hoja: '#1c1f22', ciega: 1, luz: 1 }); d.vent(s, 4.2, 24, 35, { marco: cl, m: 1.4, hoja: '#28323a', luz: 1 }); for (const e of [-1, 1]) for (const r of [7.6, 11.4]) d.pilastra(s + e * r, 1.3, 7, 38, cl); }
      else if (t === 'B') { d.vent(s, 3.2, 7, 17.6, { marco: cl, m: 1.1, hoja: '#1f2326', luz: 1 }); d.vent(s, 2.9, 24, 35, { marco: cl, m: 1.1, hoja: '#222a30', luz: 1 }); for (const e of [-1, 1]) { d.pilastra(s + e * (q / 2 - 0.6), 1.2, 7, 38, cl); d.florón(s + e * (q / 2 - 0.6), 33.4, 1, os); } }
      else { d.arco(s, 4, 8.4, 20.4, cl); d.vent(s, 2.9, 8.6, 19, { arco: 1, hoja: '#1f2529', cruz: '#0e1113', luz: i % 2 }); d.florón(s, 20.2, 0.8, cl); d.vent(s, 2.5, 25, 35, { marco: cl, m: 0.8, hoja: '#232b31', cruz: '#0e1113' }); if (V2.length === 3 ? i === 1 : V2[i - 1] === 'v' && V2[i + 1] === 'v' && (i === 1 || i === n - 2)) d.fronton(s, 4.4, 36, 2, cl); } });
    for (const s of [1.6, W - 1.6]) d.pilastra(s, 1.5, 7, 38, cl); d.R(0, W, 38, 40, cl); d.cornisa(39.6, cl, 1.8); d.R(0, W, 41.4, H, p); for (let i = 0; i < Math.max(1, Math.round(W / 24)); i++) { const e = W / Math.max(1, Math.round(W / 24)); d.balaustres(i * e + 3, (i + 1) * e - 3, 41.8, H - 0.4, cl, os); } };
  const cristal = d => { const { W, H } = d, n = Math.max(2, Math.round(W / 9)), p = W / n; d.R(0, W, 0, H, '#15191c'); for (let i = 0; i < n; i++) d.vent((i + 0.5) * p, p / 2 - 0.35, 0.6, H - 0.4, { hoja: i % 3 ? '#35505f' : '#45616f', ciega: 1, luz: i % 4 !== 1 }); d.R(0, W, H * 0.62, H * 0.62 + 0.4, '#15191c'); };

  // ================================================================ volumen
  const base = Z.build3d; Z.build3d = function (A) {
    const sale = base(A), { Geo, rgb, mul, quad4, tri3, obox } = A, { tubo, cil, bola, torneado, cara, baranda, balcon, timpano } = Z.kit, g = Geo(); sale.push({ g });
    const px = ([x, y]) => [X(x), X(y)], blanco = rgb('#f5f2e9'), negro = rgb('#1b1d20'), gris = rgb('#7d8388'), madera = rgb('#7a4a34');
    // lámina entre dos alturas; trozos: [s0, s1, z0, z1, o] recorta el dibujo en varios planos
    const lamina = (f, z0, z1, pinta, trozos, o = 0.4, esc) => { const G2 = Geo(), W = f.W, H = z1 - z0, { c, n } = Z.lienzo(W, H, pinta, esc); for (const [a, b, u, v, q] of trozos || [[0, W, 0, H, o]]) quad4(G2, f.P(a, z0 + u, q), f.P(b, z0 + u, q), f.P(b, z0 + v, q), f.P(a, z0 + v, q), [1, 1, 1], [[a / W, u / H], [b / W, u / H], [b / W, v / H], [a / W, v / H]]); sale.push({ g: G2, dibujo: c, noche: n }); };
    const prisma = (pts, z0, z1, tapa, pared) => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; quad4(g, [...p, z0], [...q, z0], [...q, z1], [...p, z1], pared); tri3(g, [...p, z1], [...q, z1], [...c, z1], tapa); }); };

    const pretil = (pts, z, h, col) => pts.forEach((a, i) => { const f = cara(a, pts[(i + 1) % pts.length]); f.caja(g, 0, f.W, -0.9, 0.9, z - 0.5, z + h, col); });

    // ---------------------------------------------------------------- locales de la Junín
    for (const c of CUADRAS) {
      for (const q of [...(c.n || []), ...(c.s || [])]) if (c.s && c.s.includes(q)) pretil(q.planta, q.h, 2.6, mul(rgb(q.pared), 1.05)); else cara(q.planta[3], q.planta[2]).caja(g, 0, (q.s1 - q.s0) * TS, -1.2, 0.5, q.h - 0.5, q.h + 2.6, mul(rgb(q.pared), 1.05)); // al norte solo el frente: atrás hay edificios más altos
      for (const v of ['n', 's']) if (c[v]) { const o = v === 'n' ? -MEDIO : MEDIO, fila = v === 'n' ? c.n : c.s.slice().reverse(), izq = q => v === 'n' ? q.s0 : q.s1, der = q => v === 'n' ? q.s1 : q.s0, mitad = Math.ceil(fila.length / 2);
        for (const fs of [fila.slice(0, mitad), fila.slice(mitad)]) hilera(cara(c.q(izq(fs[0]), o), c.q(der(fs[fs.length - 1]), o)), fs, 1); // dos láminas por vereda
        for (const [q, e] of [[c[v][0], 0], [c[v][c[v].length - 1], 1]]) { const p = q.planta; hilera(e ? cara(p[2], p[1]) : cara(p[0], p[3]), [{ ...q, tipo: q.tipo === 'marco' ? 'panel' : q.tipo }], 0); } } // y el costado de los de las esquinas
      if (c.s) for (const q of c.s) if (q.fondo) { // en la vereda sur, el cartel de chapa sobre el techo, escrito de los dos lados
        const r = cara(c.q(q.s0, MEDIO + 0.7), c.q(q.s1, MEDIO + 0.7)), W = r.W, a = W * 0.16, b = W * 0.84, z = q.h + 4, h = 13; r.caja(g, a, b, -1.2, 0, z, z + h, rgb(q.fondo)); for (const s of [a + 3, b - 3]) { r.caja(g, s - 0.5, s + 0.5, -1, 0, q.h, z, gris); tubo(g, r.P(s, z + h * 0.6, 0), r.P(s, q.h, 9), 0.45, 0.45, gris, 4); }
        const cartel = d => { d.R(0, d.W, 0, d.H, q.fondo); d.g.strokeStyle = q.letra; d.g.lineWidth = 0.5; d.g.strokeRect(1, 1, d.W - 2, d.H - 2); letrero(d, q.nombre, d.W / 2, d.H / 2, Math.min(8, d.W / q.nombre.length * 1.55), q.letra, d.W - 6); };
        lamina({ W: b - a, P: (s, zz, o) => r.P(s + a, zz, o) }, z, z + h, cartel, null, 0.3, 4.5); lamina({ W: b - a, P: (s, zz, o) => r.P(b - s, zz, -1.2 - o) }, z, z + h, cartel, null, 0.3, 4.5); }
    }
    // una hilera de locales sobre la cara f: la lámina en varios planos y lo que sobresale; calle: con toldos y banderolas
    function hilera(f, fs, calle) {
      const total = fs.reduce((s, q) => s + q.s1 - q.s0, 0), H = Math.max(...fs.map(q => q.h)) + 3, tr = [], tramos = []; let u = 0; for (const q of fs) { const w = (q.s1 - q.s0) / total * f.W; tramos.push([q, u, u + w]); u += w; }
      for (const [q, a, b] of tramos) { if (q.tipo === 'arcos') { tr.push([a, b, 0, q.h + 3, 0.4]); if (calle) arcos({ ...f, W: b - a, P: (s, z, o) => f.P(s + a, z, o), caja: (g, s0, s1, ...r) => f.caja(g, s0 + a, s1 + a, ...r) }, q); continue; }
        const sal = q.tipo === 'viejo' ? 2.6 : q.tipo === 'marco' ? 6.4 : 4.4, col = rgb(q.tipo === 'farmacia' ? '#fbfdfb' : q.fondo || q.pared); tr.push([a, b, 0, 13, 0.4], [a, b, 21, q.h + (q.tipo === 'viejo' ? 0.4 : 3), 0.4]);
        f.caja(g, a + 0.6, b - 0.6, 0, sal, 13.6, 20.4, col); tr.push([a + 0.6, b - 0.6, 13.6, 20.4, sal + 0.15]); // el cartel, en su cajón
        if (q.tipo === 'marco') { const n = Math.max(2, Math.round((b - a) / 34)); for (let i = 0; i <= n; i++) { const s = Math.min(b - 2.4, Math.max(a + 2.4, a + i * (b - a) / n)); f.caja(g, s - 2.4, s + 2.4, 0, 5.4, 0, q.h + 4, negro); } f.caja(g, a, b, 0, 3, q.h, q.h + 3.4, negro); }
        else if (q.tipo === 'viejo') { f.caja(g, a, b, 0, 1.8, q.h - 1.4, q.h + 0.6, blanco); const n = Math.max(2, Math.round((b - a) / 17)); for (let i = 0; i < n; i++) f.caja(g, a + (i + 0.5) * (b - a) / n - 4.4, a + (i + 0.5) * (b - a) / n + 4.4, 0, 3, 20.8, 21.8, mul(rgb(q.pared), 0.9)); }
        else if (q.tipo === 'panel') f.caja(g, a + 0.5, b - 0.5, -2, 1, q.h + 2.6, q.h + 3.6, col);
        if (!calle) continue;
        if (q.tipo === 'viejo') for (let i = 0; i < 6; i++) { const u = a + 3 + (b - a - 6) * i / 6, v = u + (b - a - 6) / 6; quad4(g, f.P(u, 13.4, 0.6), f.P(v, 13.4, 0.6), f.P(v, 9.6, 8), f.P(u, 9.6, 8), i % 2 ? blanco : col); } // toldo a rayas
        { const s = b - 3, z = q.h * 0.62 + 6; f.caja(g, s - 0.6, s + 0.6, 1, 11, z, z + 7, col); f.caja(g, s - 0.8, s + 0.8, 0.4, 11.4, z + 7, z + 7.6, gris); } } // banderola
      lamina(f, 0, H, d => tramos.forEach(([q, a, b]) => local(d, q, a, b)), tr, 0.4, 4.5);
    }
    // el edificio amarillo de arcos frente a la Plaza Vera: cornisa, balaustrada, copones y el remate del medio
    function arcos(f, q) { const p = rgb('#dcc68a'), cl = rgb('#efdfae'), W = f.W, H = q.h, n = 7; f.caja(g, -0.6, W + 0.6, 0, 3, H - 3, H - 0.6, cl); f.caja(g, 0, W, -1.6, 1, H, H + 1, cl); baranda(g, f, 0, W, -0.3, H + 1, H + 5, cl); for (let i = 0; i <= n; i++) { const s = Math.min(W - 1.6, Math.max(1.6, i * W / n)); f.caja(g, s - 1.6, s + 1.6, 0, 2, 0, H, cl); f.caja(g, s - 1.5, s + 1.5, -1.8, 1.2, H, H + 5.6, cl); const [x, y] = f.P(s, 0, -0.3); torneado(g, x, y, [[1.3, H + 5.6], [0.6, H + 6.4], [1.7, H + 8.6], [0.3, H + 11]], p, 8); }
      f.caja(g, W / 2 - 12, W / 2 + 12, -1.8, 1.6, H, H + 8, p); timpano(g, f, W / 2, 10, -1.6, 1.8, H + 8, 6, cl); }

    // ---------------------------------------------------------------- mobiliario
    { const en = (c, s, o) => px(c.q(s, o)), caja = (c, s, o, a, b, z0, z1, col, k = 0.82) => { const [x, y] = en(c, s, o); obox(g, x, y, c.u[0], c.u[1], a, b, z0, z1, col, mul(col, k)); };
      const piedra = rgb('#b7a58e'), tierra = rgb('#5a4030'), verde = rgb('#2f6a3c'), hoja = rgb('#4a8a38');
      for (const [c, s, o] of M.canteros) { caja(c, s, o, 7.4, 7.4, 0, 4.6, piedra); caja(c, s, o, 7.8, 7.8, 4.6, 5.4, mul(piedra, 1.12)); caja(c, s, o, 6.2, 6.2, 5.4, 5.6, tierra); for (const [a, b] of [[-4, -4], [4, 3.6], [-3.6, 4], [4, -4]]) { const [x, y] = en(c, s + a / TS, o + b / TS); bola(g, x, y, 6.2, 1.7, hoja); } }
      for (const [c, s, o] of M.bancos) { for (const b of [-2, 0, 2]) caja(c, s, o + b / TS, 11, 0.85, 3, 3.8, madera); caja(c, s, o, 10.6, 0.5, 4.4, 8, madera); for (const e of [-8, 8]) caja(c, s + e / TS, o, 1.4, 2.4, 0, 3, rgb('#8d8a84')); }
      for (const [c, s, o] of M.tachos) { const [x, y] = en(c, s, o); cil(g, x, y, 1.9, 2.4, 1.6, 7, verde, 10); cil(g, x, y, 2.6, 2.6, 6.8, 7.4, mul(verde, 0.7), 10); caja(c, s + 0.24, o, 0.4, 0.4, 0, 8.6, rgb('#d8d8d4')); }
      // farol de caño gris con la linterna de vidrio en copa
      for (const [c, s, o] of M.faroles) { const [x, y] = en(c, s, o); cil(g, x, y, 1.8, 0.8, 0, 3, gris, 8); cil(g, x, y, 0.75, 0.6, 3, 36, gris, 8); tubo(g, [x, y, 36], [x, y, 42], 0.8, 3.2, rgb('#fbf1d2'), 4, 0); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; tubo(g, [x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, 36], [x + Math.cos(a) * 3.3, y + Math.sin(a) * 3.3, 42], 0.3, 0.3, gris, 4, 0); } cil(g, x, y, 3.8, 3.4, 42, 42.8, gris, 4); }
      const SILLA = ['#2a7ad0', '#f0b820', '#e8502e', '#2a7ad0'];
      for (const [c, s, o, n] of M.mesas) { const [x, y] = en(c, s, o), somb = rgb(n === 5 ? '#efece2' : '#22397a'); cil(g, x, y, 0.5, 0.5, 0, 19, rgb('#d8d8d4'), 6); cil(g, x, y, 5, 5, 6.4, 7, rgb('#f0eee8'), 12); for (let i = 0; i < 8; i++) { const t = k => (k + 0.5) * Math.PI / 4 + c.ang, r = 13.4, p = k => [x + Math.cos(t(k)) * r, y + Math.sin(t(k)) * r, 15.4]; tri3(g, p(i), p(i + 1), [x, y, 20.6], mul(somb, i % 2 ? 1.12 : 0.95)); quad4(g, p(i), p(i + 1), [p(i + 1)[0], p(i + 1)[1], 13.8], [p(i)[0], p(i)[1], 13.8], mul(somb, 0.85)); }
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, cx = Math.cos(a), cy = Math.sin(a), col = rgb(n === 3 ? '#26304a' : SILLA[i]), qx = x + cx * 9, qy = y + cy * 9; obox(g, qx, qy, cx, cy, 1.9, 1.9, 3.8, 4.5, col, mul(col, 0.8)); obox(g, qx + cx * 1.9, qy + cy * 1.9, cx, cy, 0.4, 1.9, 4.5, 8.6, col, mul(col, 0.8)); for (const e of [-1.4, 1.4]) for (const h of [-1.4, 1.4]) obox(g, qx + cx * e - cy * h, qy + cy * e + cx * h, cx, cy, 0.25, 0.25, 0, 3.8, gris, gris); } }
      // puestos: manta con ropa, y la sombrilla roja con el exhibidor de gorras
      for (const [c, s, o, n] of M.manteros) { let k = n * 97 + 5; caja(c, s, o, 11, 5.4, 0, 0.5, rgb(n % 2 ? '#3a4a7a' : '#8a3a4a')); for (let i = 0; i < 14; i++) { k = k * 16807 % 2147483647; caja(c, s + (-9 + (i % 7) * 3) / TS, o + (i < 7 ? -2.4 : 2.4) / TS, 1.2, 1.6, 0.5, 1.4 + k % 3 * 0.5, rgb(ROPA[k % 8])); }
        const [x, y] = en(c, s + 1.7, o); cil(g, x, y, 0.4, 0.4, 0, 16, blanco, 5); for (let i = 0; i < 8; i++) { const p = q => [x + Math.cos(q * Math.PI / 4) * 9, y + Math.sin(q * Math.PI / 4) * 9, 13.4]; tri3(g, p(i), p(i + 1), [x, y, 17], rgb(i % 2 ? '#c8281e' : '#dc3a2c')); } }
      for (const [c, s, o] of M.bicis) for (const e of [0, 0.55]) { const [x, y] = en(c, s, o + e), u = c.u, rueda = r => { for (let i = 0; i < 10; i++) { const p = q => [x + u[0] * (r + Math.cos(q * 0.62832) * 2.7), y + u[1] * (r + Math.cos(q * 0.62832) * 2.7), 2.9 + Math.sin(q * 0.62832) * 2.7]; tubo(g, p(i), p(i + 1), 0.28, 0.28, negro, 4, 0); } }, q = (r, z) => [x + u[0] * r, y + u[1] * r, z], col = rgb(e ? '#2a6a9a' : '#b8362a'); rueda(-4); rueda(4); for (const [a, b] of [[[-4, 2.9], [-1.4, 6.6]], [[-1.4, 6.6], [3, 6.8]], [[-1.4, 6.6], [-0.4, 2.6]], [[-0.4, 2.6], [3, 6.8]], [[3, 8.4], [4, 2.9]], [[-4, 2.9], [-0.4, 2.6]]]) tubo(g, q(...a), q(...b), 0.36, 0.36, col, 4); obox(g, ...q(-1.6, 0).slice(0, 2), u[0], u[1], 1.1, 0.6, 7, 7.7, negro, negro); obox(g, ...q(3, 0).slice(0, 2), u[0], u[1], 0.3, 2, 8.4, 8.9, negro, negro); }
      for (const [c, s, o, n] of M.pizarras) if (n % 2) { caja(c, s, o, 2.6, 0.5, 0, 7.4, rgb('#6a4a30')); caja(c, s, o + 0.05, 2.1, 0.3, 1, 6.8, rgb('#26302c')); } else { caja(c, s, o, 4, 1, 0, 9.6, rgb('#24262a')); for (let i = 0; i < 12; i++) caja(c, s + (-2.7 + (i % 4) * 1.8) / TS, o + 0.1, 0.7, 0.3, 1.4 + Math.floor(i / 4) * 2.7, 3.4 + Math.floor(i / 4) * 2.7, rgb(ROPA[(i * 5 + n) % 8])); }
      for (const [c, s, o] of M.bolardos) { const [x, y] = en(c, s, o); cil(g, x, y, 1.1, 0.9, 0, 5.4, gris, 7); bola(g, x, y, 5.6, 1.1, gris); } }

    // ---------------------------------------------------------------- Poder Judicial
    { const H = PX(38), acero = rgb('#c9cdce'), chapa = rgb('#aeb3b4'), oro = rgb('#a99f88');
      const [f0, f1] = [cara(VID[0], VID[1]), cara(PAN[1], PAN[2])], z0 = PX(8);
      for (let i = 0; i < 8; i++) { const a = OCHO[i], b = OCHO[(i + 1) % 8], f = cara(a, b); if (f.W < 6) continue; lamina(f, 0, H, parasoles(Math.max(1, Math.round(f.W / 26)))); // corona: marco de acero abierto por encima del techo
        const z1 = H + 13; f.caja(g, 0, f.W, 0, 1, z1 - 1, z1, acero); f.caja(g, 0, f.W, 0, 1, H, H + 1, acero); f.caja(g, -0.7, 0.7, 0, 1.6, 0, z1, acero); const n = Math.max(1, Math.round(f.W / 26)); for (let k = 0; k <= n; k++) { const s = k * f.W / n; tubo(g, f.P(s, z1, 0.5), f.P(s, H + 1, -9), 0.5, 0.5, acero, 4); if (k < n) { tubo(g, f.P(s, H + 1, 0.4), f.P(s + f.W / n, z1, 0.4), 0.4, 0.4, acero, 4); if (k % 2 === i % 2) for (let e = 2; e < 11; e += 2) f.caja(g, s + 1, s + f.W / n - 1, 0, 0.4, H + e, H + e + 0.7, chapa); } } }
      pretil(VID, H, 3, oro); pretil(OCHO, H, 1.4, gris); lamina(f0, z0, H, cortina); f0.caja(g, 0, f0.W, -40, 0.6, z0 - 1.4, z0, rgb('#5a5650')); { let k = 9; for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { k = k * 16807 % 2147483647; if (k % 100 < 42) continue; const s = 6 + i * (f0.W - 14) / 8 + (k >> 4) % 3, z = z0 + 5 + r * 13.6 + (i % 2) * 5; if (z < H - 8) { f0.caja(g, s - 2.4, s + 2.4, 0, 4.2, z, z + 4.4, rgb('#b9bdbc'), 0.8); f0.caja(g, s - 1.9, s + 1.9, 4.2, 4.4, z + 0.6, z + 3.8, rgb('#5d6365')); } } } // los aires
      { const f = cara(VID[1], VID[2]); void f; f0.caja(g, f0.W - 1.6, f0.W + 0.8, -30, 0.8, z0, H, oro); for (let r = 0; r < 16; r++) f0.caja(g, f0.W - 1.4, f0.W + 1, -3, 0.2, z0 + 1.4 + r * 6.2, z0 + 6 + r * 6.2, rgb('#6a5c46')); }
      lamina(cara(VID[3], VID[0]), z0, H, d => { d.R(0, d.W, 0, d.H, '#a99f88'); for (let k = 0; k < 16; k++) d.vent(d.W / 2, d.W / 2 - 3, 1.4 + k * 6.2, 6 + k * 6.2, { hoja: '#4a4a48', ciega: 1 }); });
      { const q = pj([[1539.5, 1602.2], [1540, 1597.9], [1545.5, 1598.2], [1545.2, 1602.6]]); for (let i = 0; i < 3; i++) lamina(cara(q[i + 1], q[i]), 0, PX(40), nucleo, null, 0.4, 4.5); }
      lamina(f1, 0, PX(43), pantalla); // la entrada: columnas, puerta de vidrio y escalones
      for (const s of [f0.W * 0.62, f0.W * 0.86]) f0.caja(g, s - 2, s + 2, -26, -22, 0, z0 - 1, chapa); f0.caja(g, f0.W * 0.62, f0.W * 0.98, -30, -29, 0.6, z0 - 2, rgb('#4f6a7c')); for (let k = 0; k < 6; k++) f0.caja(g, f0.W * (0.62 + k * 0.07) - 0.3, f0.W * (0.62 + k * 0.07) + 0.3, -29, -28.4, 0.6, z0 - 2, acero); f0.caja(g, f0.W * 0.58, f0.W * 0.99, -28, -6, 0, 0.9, rgb('#9a7a68'));
      { const f = cara(N(1545.1, 1612.9), N(1545.3, 1610.9)); for (let r = 0; r < 8; r++) { const z = z0 + 5 + r * 12; f.caja(g, -3, f.W + 5, 0, 9, z, z + 6.4, chapa, 0.92); for (const e of [2, 4.2]) f.caja(g, -3, f.W + 5, 9, 9.2, z + e, z + e + 0.4, gris); } } } // los parapetos metálicos que unen los dos cuerpos

    // ---------------------------------------------------------------- Museo de Arte Contemporáneo
    { const H = PX(13.4), cl = rgb('#f4f0e6'), p = rgb('#e4dfd3'), n = MAC.length, caras = MAC.slice(0, 5).map((a, i) => cara(MAC[(i + 1) % n], a)); // de afuera, izquierda a derecha
      const frentes = caras.map((f, i) => i); for (const i of frentes) { const f = caras[i]; lamina(f, 0, H + 1.4, museo); f.caja(g, -1, f.W + 1, 0, 3, 39.4, 41.4, cl); f.caja(g, 0, f.W, 0, 1.2, 0, 6, rgb('#8e8d8a')); f.caja(g, 0, f.W, 0, 1.4, 21.6, 23, cl); f.caja(g, 0, f.W, -2.4, 1, H + 0.6, H + 1.8, cl); for (const s of [1.6, f.W - 1.6]) f.caja(g, s - 1.6, s + 1.6, 0, 1.4, 6, 40, cl);
        if (f.W > 150) { const q = (f.W - 10) / 14; for (const k of [3, 10]) { const s = 5 + (k + 0.5) * q; balcon(g, f, s - 7, s + 7, 5, 23, cl); f.caja(g, s - 8, s + 8, -2.4, 1.6, H, H + 5, p); timpano(g, f, s, 6, -2, 2, H + 5, 5, cl); timpano(g, f, s, 3.6, 1.8, 2.3, H + 5, 3, p); for (const e of [-1, 1]) f.caja(g, s + e * (q / 2 - 0.6) - 1.2, s + e * (q / 2 - 0.6) + 1.2, 0, 1.6, 6, 39, cl); } } }
      lamina(cara(MAC[0], MAC[5]), 0, H, d => { d.R(0, d.W, 0, d.H, '#dcd7ca'); d.R(0, d.W, 0, 6, '#8e8d8a'); d.R(0, d.W, 38, 40, '#f1ede3'); for (let i = 0; i < 9; i++) d.vent((i + 0.5) * d.W / 9, 2.5, 25, 35, { marco: '#f1ede3', hoja: '#232b31' }); }, null, 0.4, 4); // la medianera, lisa: no hay foto de ese lado
      // la ochava: puerta con alero negro, balcón y el gran arco con el óculo
      { const f = caras[1], c = f.W / 2; balcon(g, f, c - 12, c + 12, 7, 23, cl); f.caja(g, c - 13, c + 13, 0, 10, 19, 19.8, negro); for (const s of [-11, 11]) f.caja(g, c + s - 0.3, c + s + 0.3, 0, 10, 19.8, 20.6, negro); f.caja(g, c - 15, c + 15, -5, 2.6, 41, H + 9, p); f.caja(g, c - 16, c + 16, -5.6, 3.6, H + 13, H + 15, cl); f.caja(g, c - 14, c + 14, -5, 2.4, H + 9, H + 13, p); timpano(g, f, c, 12.4, 1.4, 4.4, H - 5, 14.4, cl); timpano(g, f, c, 9.6, 4.2, 4.6, H - 5, 11.4, p); tubo(g, f.P(c, H, 4.4), f.P(c, H, 5.2), 4.2, 4.2, cl, 16); tubo(g, f.P(c, H, 5.2), f.P(c, H, 5.5), 2.9, 2.9, rgb('#b3ab9b'), 16); f.caja(g, c - 9, c + 9, 1, 8, 0, 1, rgb('#cfc8ba')); }
      // el piso nuevo: caja de vidrio retirada del borde, columnas finas y el techo negro volado
      const ctr = MAC.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]), corre = d => { const cs = MAC.map((a, i) => { const b = MAC[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]]; }); return cs.map(([b, v], i) => { const [a, u] = cs[(i + n - 1) % n], A0 = [a[0] - u[1] * d, a[1] + u[0] * d], B0 = [b[0] - v[1] * d, b[1] + v[0] * d], den = u[0] * v[1] - u[1] * v[0], t = ((B0[0] - A0[0]) * v[1] - (B0[1] - A0[1]) * v[0]) / den; return [A0[0] + u[0] * t, A0[1] + u[1] * t]; }); };
      const dentro = corre(1), borde = corre(0.6), alero = corre(0.45), zt = H + 23; for (let i = 0; i < n; i++) { const f = cara(dentro[(i + 1) % n], dentro[i]), b = cara(borde[(i + 1) % n], borde[i]); lamina(f, H - 1, zt, cristal, null, 0); const m = Math.max(1, Math.round(b.W / 20)); for (let k = 0; k <= m; k++) { b.caja(g, k * b.W / m - 0.6, k * b.W / m + 0.6, -0.6, 0.6, H, zt, negro); if (b.W > 30) tubo(g, b.P(k * b.W / m, zt - 3, 0), f.P(Math.min(f.W, Math.max(0, k * f.W / m)), zt - 3, 0), 0.4, 0.4, negro, 4); } }
      const oscuro = rgb('#343a40'), A2 = alero.map(px), C2 = px(ctr); prisma(A2, zt, zt + 1.6, oscuro, negro); const lomo = [[C2[0] + 5.6, C2[1] - 78, zt + 7], [C2[0] - 5.6, C2[1] + 78, zt + 7]]; // techo bajo a cuatro aguas, con la cumbrera a lo largo
      A2.forEach((a, i) => { const b = A2[(i + 1) % n], cerca = q => q[1] < C2[1] ? lomo[0] : lomo[1], u = cerca(a), v = cerca(b), col = mul(oscuro, [1.15, 1.05, 1, 0.95, 0.9, 1.25][i]); tri3(g, [...a, zt + 1.6], [...b, zt + 1.6], u, col); if (u !== v) tri3(g, [...b, zt + 1.6], v, u, col); });
      obox(g, C2[0] - 6, C2[1] + 10, -0.0866, 0.996, 34, 9, zt + 3, zt + 11, rgb('#4a5056'), rgb('#3a4046')); for (const e of [-20, 14]) cil(g, C2[0] - 6 - e * 0.09, C2[1] + 10 + e, 3, 3, zt + 11, zt + 14, rgb('#8d9499'), 10);
      for (const q of FAROLMAC) { const [x, y] = px(q); cil(g, x, y, 1.4, 0.7, 0, 3, negro, 8); cil(g, x, y, 0.6, 0.5, 3, 27, negro, 6); tubo(g, [x, y, 27], [x + 2.4, y, 29.4], 0.45, 0.45, negro, 5); tubo(g, [x + 2.4, y, 29.4], [x + 5, y, 27.6], 0.45, 0.45, negro, 5); cil(g, x + 5, y, 2.6, 0.6, 25, 27.6, negro, 10); bola(g, x + 5, y, 24.8, 1.4, rgb('#fbf1d2')); } }
    return sale;
  };
})();
