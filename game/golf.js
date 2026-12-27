// CHIPA CITY — Golf Club Corrientes, camino a Santa Ana (Ruta Provincial 43). El predio, el club house y las casas son los del mapa; los
// pares y los largos de los 18 hoyos, los de la tarjeta publicada (par 72). El recorrido, las lagunas y los búnkeres son diseño propio.
// Acá está la cancha (la usan la ciudad y la escena game/scenes/golf.js) y la entrada:
//   Chipa.golf.play({ hoyos: [18], rival, dificultad: 1..10, titulo, intro }) → Promise<{ ok, golpes, golpesRival, data }>
//   sin rival se juega contra la cancha: gana quien termina en el par o mejor. GOLF.entrada: [x, y] en px del mundo.
// Medidas en metros sobre un eje propio: x hacia el este y z hacia el sur, con el club en el (0, 0) y el fondo del predio en z = -1600.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS; if (!MD || !L || !Z || !Z.ground) return;
  const TS = 12, K = MD.tileMeters, [DX, DY] = MD.despl || [0, 909], CO = 0.963, SE = 0.27, OX = 6087 + DX, OY = 790 + DY - 909; // OX, OY: el club, en tiles
  const aTile = (x, z) => [OX + (CO * x - SE * z) / K, OY + (SE * x + CO * z) / K], aPx = (x, z) => { const t = aTile(x, z); return [(t[0] + 0.5) * TS, (t[1] + 0.5) * TS]; };
  const az = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, m = ([a, b]) => [a * K, -b * K];
  if (OX < 0 || OY < 0 || OX > MD.w || OY > MD.h) return;

  // ================================================================ los 18 hoyos.  Puntos en tiles: [este, norte] desde el club
  // [nombre, par, yardas, dificultad, salida, codos, green, medio ancho de la calle (m), lagunas, búnkeres]; lagunas y búnkeres: [este, norte, radio x, radio y] (m los radios)
  const H = [
    ['La Siesta', 4, 332, 9, [20, 14], [[15, 80]], [18, 149], 17, [], [[25, 143, 6, 4], [10, 110, 5, 8]]],
    ['El Irupé', 3, 163, 15, [10, 163], [], [14, 229], 13, [[12, 199, 22, 26]], [[22, 225, 5, 5]]],
    ['La Curva del Lapacho', 4, 351, 3, [18, 245], [[2, 318]], [6, 388], 16, [], [[13, 322, 6, 9], [-2, 382, 5, 5], [14, 392, 4, 6]]],
    ['La 12 en Obra', 5, 489, 1, [-15, 402], [[-34, 470], [-24, 545]], [-30, 601], 18, [], [[-29, 452, 3.4, 3], [-26, 463, 2.6, 3], [-29, 474, 3, 2.4], [-25, 485, 3.6, 3], [-20, 497, 2.6, 3], [-23, 508, 3, 3.6], [-18, 520, 3, 2.4], [-20, 533, 3.4, 3], [-18, 546, 2.6, 2.8], [-21, 558, 3.2, 3], [-38, 597, 5, 6]]],
    ['El Yacaré', 3, 141, 17, [-28, 617], [], [-15, 673], 12, [[-27, 668, 16, 20]], [[-7, 670, 5, 6]]],
    ['Santa Ana', 4, 352, 7, [8, 690], [[-2, 620]], [5, 547], 16, [], [[-9, 612, 5, 8], [13, 553, 5, 5], [-3, 543, 4, 6]]],
    ['El Puente', 5, 455, 5, [30, 533], [[26, 455]], [52, 350], 17, [[37, 412, 30, 13]], [[60, 354, 5, 7], [44, 345, 6, 4]]],
    ['El Chamamé', 4, 338, 11, [52, 334], [[60, 262]], [50, 197], 16, [], [[52, 266, 5, 9], [66, 240, 5, 7], [57, 193, 4, 5]]],
    ['El Carpincho', 4, 318, 13, [50, 181], [[42, 115]], [46, 52], 16, [[55, 78, 15, 24]], [[38, 55, 5, 6]]],
    ['El Surubí', 4, 370, 2, [73, 20], [[66, 96]], [77, 170], 15, [[79, 112, 14, 22]], [[70, 166, 5, 5], [84, 174, 4, 6]]],
    ['La Estiba', 5, 470, 10, [80, 186], [[72, 250], [82, 320]], [80, 377], 17, [], [[80, 256, 6, 10], [74, 318, 5, 8], [88, 372, 5, 5], [73, 381, 4, 5]]],
    ['La Correntinada', 5, 478, 6, [86, 393], [[80, 460], [90, 530]], [88, 587], 17, [[83, 566, 26, 9]], [[88, 466, 5, 9], [96, 583, 4, 6]]],
    ['La Isla del Pombero', 3, 146, 18, [84, 603], [], [72, 661], 0, [[72, 661, 34, 31]], []],
    ['El Viento Norte', 4, 373, 4, [50, 690], [[62, 612]], [58, 538], 15, [], [[55, 606, 5, 9], [66, 544, 5, 5], [50, 534, 5, 5]]],
    ['El Mbiguá', 4, 334, 14, [60, 522], [[70, 452]], [66, 386], 15, [[60, 440, 11, 26]], [[73, 390, 5, 5]]],
    ['La Chipacera', 4, 337, 12, [24, 392], [[30, 320]], [26, 255], 15, [], [[22, 316, 5, 7], [33, 260, 5, 5], [19, 251, 4, 5]]],
    ['El Ñandutí', 3, 155, 16, [24, 238], [], [27, 175], 13, [], [[20, 180, 5, 4], [26, 185, 5, 3.6], [34, 178, 4, 6], [31, 168, 5, 4], [21, 170, 4, 4]]],
    ['El Sapucay', 4, 349, 8, [30, 160], [[33, 92]], [6, 24], 16, [[18, 40, 17, 11]], [[-3, 27, 5, 7], [36, 86, 5, 9]]],
  ].map(([nombre, par, yd, si, tee, cod, gr, ancho, agua, bun], i) => {
    const h = { n: i + 1, nombre, par, si, yd, metros: yd * 0.9144, ancho, tee: m(tee), codos: cod.map(m), green: m(gr), agua: agua.map(([a, b, x, y], k) => ({ c: m([a, b]), rx: x, ry: y, s: i * 7 + k })), bunkers: bun.map(([a, b, x, y], k) => ({ c: m([a, b]), rx: x, ry: y, s: i * 11 + k + 3 })) };
    // el largo de la tarjeta manda: la salida se corre sobre su línea hasta que el hoyo mida lo que tiene que medir
    const l = [h.tee, ...h.codos, h.green]; let t = 0; for (let k = 1; k + 1 < l.length; k++) t += Math.hypot(l[k + 1][0] - l[k][0], l[k + 1][1] - l[k][1]); const a = l[0], b = l[1], d = Math.hypot(a[0] - b[0], a[1] - b[1]), q = (h.metros - t) / d; h.tee = [b[0] + (a[0] - b[0]) * q, b[1] + (a[1] - b[1]) * q];
    h.eje = curva([h.tee, ...h.codos, h.green]); h.gr = { c: h.green, rx: par === 3 ? 12.5 : 11.5 + az(i, 5) * 3, ry: 10 + az(i, 6) * 3, s: i * 5 + 1 }; h.falda = [az(i, 8) * 0.036 - 0.018, az(i, 9) * 0.036 - 0.018]; return h;
  });
  // línea suave por los puntos, con su distancia desde la salida: [x, z, metros]
  function curva(P) { const S = [], n = 14, q = i => P[Math.max(0, Math.min(P.length - 1, i))]; let d = 0; for (let i = 0; i + 1 < P.length; i++) for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t), x = f(0), z = f(1), u = S[S.length - 1]; if (u) d += Math.hypot(x - u[0], z - u[1]); S.push([x, z, d]); } return S; }
  // manchas de borde ondulado: k < 1 adentro
  const onda = (e, a) => 1 + 0.10 * Math.sin(3 * a + e.s) + 0.06 * Math.sin(5 * a + e.s * 2.3), kde = (e, x, z) => { const u = (x - e.c[0]) / e.rx, v = (z - e.c[1]) / e.ry; if (u * u + v * v > 9) return 9; return Math.hypot(u, v) / onda(e, Math.atan2(v, u)); };
  const borde = (e, k = 1, extra = 0, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28319, o = onda(e, a) * k; return [e.c[0] + Math.cos(a) * (e.rx * o + extra), e.c[1] + Math.sin(a) * (e.ry * o + extra)]; });
  const anchoEn = (h, d) => { const f = h.eje[h.eje.length - 1][2]; if (!h.ancho) return 0; const a = h.par === 3 ? f * 0.55 : 32; if (d < a || d > f + 4) return 0; return h.ancho * (0.92 + 0.16 * Math.sin(d / 27 + h.n)) * Math.min(1, 0.35 + (d - a) / 22) * Math.min(1, 0.62 + (f + 4 - d) / 60); };
  function alEje(h, x, z) { let b = 1e9, s = 0; const E = h.eje; for (let i = 0; i + 1 < E.length; i++) { const [ax, az2, d0] = E[i], [bx, bz, d1] = E[i + 1], dx = bx - ax, dz = bz - az2, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az2) * dz) / l)), d = Math.hypot(ax + dx * t - x, az2 + dz * t - z); if (d < b) { b = d; s = d0 + (d1 - d0) * t; } } return [b, s]; }
  for (const h of H) { const E = h.eje; h.caja = [Math.min(...E.map(p => p[0])) - 45, Math.min(...E.map(p => p[1])) - 45, Math.max(...E.map(p => p[0])) + 45, Math.max(...E.map(p => p[1])) + 45]; h.agua.forEach(e => { h.caja[0] = Math.min(h.caja[0], e.c[0] - e.rx * 1.4); h.caja[2] = Math.max(h.caja[2], e.c[0] + e.rx * 1.4); }); }
  const cerca = (x, z) => H.filter(h => x > h.caja[0] && z > h.caja[1] && x < h.caja[2] && z < h.caja[3]);
  // el alambrado del club, del mapa: [este, norte] en tiles
  const LIM = [[-86, -14], [-90, 80], [-86, 170], [-61, 436], [-39, 706], [103, 723], [101, 503], [105, 315], [109, -41]].map(m), adentro = (x, z) => { let d = false; for (let k = 0, j = LIM.length - 1; k < LIM.length; j = k++) if ((LIM[j][1] > z) !== (LIM[k][1] > z) && x < LIM[j][0] + (z - LIM[j][1]) / (LIM[k][1] - LIM[j][1]) * (LIM[k][0] - LIM[j][0])) d = !d; return d; };

  // ---- qué hay en un punto: agua, green, antegreen, bunker, tee, calle, rough o fuera
  function suelo(x, z) {
    if (!adentro(x, z)) return 'fuera'; let r = 'rough'; const l = cerca(x, z);
    for (const h of l) { const k = kde(h.gr, x, z); if (k < 1) return 'green'; if (k < 1.16) r = 'antegreen'; } if (r === 'antegreen') return r;
    for (const h of l) for (const e of h.bunkers) if (kde(e, x, z) < 1) return 'bunker'; for (const h of l) for (const e of h.agua) if (kde(e, x, z) < 1 && !(h.n === 13 && kde(h.gr, x, z) < 1.5)) return 'agua';
    for (const h of l) { if (Math.hypot(x - h.tee[0], z - h.tee[1]) < 4.6) return 'tee'; const [d, s] = alEje(h, x, z); if (d < anchoEn(h, s)) return 'calle'; } return r;
  }
  // ---- alturas: Corrientes es llana, así que son lomas suaves; los greens van en su plataforma y las lagunas, hundidas
  const base = (x, z) => 1.3 * Math.sin(x / 53 + 1) * Math.cos(z / 67) + 0.7 * Math.sin(x / 27 - z / 39) + 0.3 * Math.sin(x / 13 + z / 17), sv = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const h of H) { h.alto = base(...h.green) + 0.55; h.altoTee = base(...h.tee) + (h.n === 13 ? 3.6 : h.par === 3 ? 1.8 : 0.9); for (const e of h.agua) e.nivel = Math.min(...borde(e, 1.1, 0, 16).map(p => base(...p))) - 0.35; if (h.n === 13) h.alto = h.agua[0].nivel + 1; }
  function altura(x, z) {
    let y = base(x, z);
    for (const h of cerca(x, z)) {
      for (const e of h.agua) { const k = kde(e, x, z); if (k < 1.5) y += (e.nivel - 1.6 * sv(1.02, 0.6, k) - (k < 1.02 ? 0.02 : 0) - y) * sv(1.5, 1.0, k); }
      const k = kde(h.gr, x, z); if (k < 2) { const u = x - h.green[0], v = z - h.green[1], g = h.alto + u * h.falda[0] + v * h.falda[1] + 0.09 * Math.sin(u / 4.1 + h.n) * Math.cos(v / 4.7); y += (g - y) * sv(h.n === 13 ? 1.5 : 2, 1.1, k); }
      const d = Math.hypot(x - h.tee[0], z - h.tee[1]); if (d < 17) y += (h.altoTee - y) * sv(17, 6, d); for (const e of h.bunkers) { const q = kde(e, x, z); if (q < 1.12) y -= 0.55 * sv(1.12, 0.35, q) * Math.min(1, e.rx / 5 + 0.3); }
    }
    return y;
  }
  // ---- la arboleda, siempre la misma: [x, z, escala, tipo] tipo 0 copa, 1 lapacho, 2 palmera, 3 eucalipto
  const ARB = []; for (let i = 0; i < 5200 && ARB.length < 1150; i++) {
    const x = -200 + az(i, 1) * 445, z = 20 - az(i, 2) * 1645; if (!adentro(x, z) || !adentro(x + 5, z) || !adentro(x - 5, z)) continue; let ok = true;
    for (const h of cerca(x, z)) { const [d, s] = alEje(h, x, z), f = h.eje[h.eje.length - 1][2]; if (d < (s < 70 ? 9 + s * 0.12 : h.ancho + 7) || Math.hypot(x - h.green[0], z - h.green[1]) < 23 || s > f - 1 && d < 24 || h.agua.some(e => kde(e, x, z) < 1.25) || h.bunkers.some(e => kde(e, x, z) < 1.9)) { ok = false; break; } }
    if (!ok || Math.hypot(x, z) < 34 || ARB.some(a => (a[0] - x) ** 2 + (a[1] - z) ** 2 < 42)) continue; const t = az(i, 4); ARB.push([x, z, 0.85 + az(i, 3) * 0.75, t < 0.46 ? 0 : t < 0.64 ? 1 : t < 0.82 ? 2 : 3]);
  }

  // ================================================================ dibujo del piso, en metros.  fino: con las franjas y el labio de arena
  const camino = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const calle = (h, mas) => { const a = [], b = [], E = h.eje, f = E[E.length - 1][2]; for (let d = 0; d <= f + 4; d += 3) { const w = anchoEn(h, d); if (!w) continue; let i = 0; while (i + 2 < E.length && E[i + 1][2] < d) i++; const [x0, z0, d0] = E[i], [x1, z1, d1] = E[i + 1], t = Math.min(1.2, (d - d0) / (d1 - d0 || 1)), l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; a.push([x + nx * (w + mas), z + nz * (w + mas)]); b.push([x - nx * (w + mas), z - nz * (w + mas)]); } return a.length ? [...a, ...b.reverse()] : null; };
  function pintar(g, x0, z0, x1, z1, fino) {
    const l = H.filter(h => h.caja[0] < x1 && h.caja[2] > x0 && h.caja[1] < z1 && h.caja[3] > z0), P = fino ? { corte: '#5f8f3c', a: '#77ab48', b: '#669c3e', ante: '#6fa646', g1: '#8cc65a', g2: '#82bd52', barro: '#6a6a40', arena: '#ead9a8', labio: '#b79a62', tee: '#80b850' } : { corte: '#4d7a36', a: '#5a8a3e', b: '#527f38', ante: '#5d9040', g1: '#77a94c', g2: '#6fa147', barro: '#6a6a40', arena: '#c9b88a', labio: '#8a7850', tee: '#70a048' };
    for (const h of l) { const c = calle(h, 3); if (c) { camino(g, c); g.fillStyle = P.corte; g.fill(); } }
    for (const h of l) { const c = calle(h, 0); if (!c) continue; g.save(); camino(g, c); g.clip(); g.fillStyle = P.a; g.fillRect(h.caja[0], h.caja[1], h.caja[2] - h.caja[0], h.caja[3] - h.caja[1]);
      const E = h.eje; g.strokeStyle = P.b; g.lineWidth = 7; for (let k = -4; k <= 4; k += 1) { if (k % 2) continue; g.beginPath(); E.forEach((p, i) => { const q = E[Math.min(E.length - 1, i + 1)], o = E[Math.max(0, i - 1)], n = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, x = p[0] - (q[1] - o[1]) / n * k * 7, z = p[1] + (q[0] - o[0]) / n * k * 7; i ? g.lineTo(x, z) : g.moveTo(x, z); }); g.stroke(); } g.restore(); }
    for (const h of l) {
      for (const e of h.agua) { camino(g, borde(e, 1.12)); g.fillStyle = P.barro; g.fill(); if (!fino) { camino(g, borde(e)); g.fillStyle = '#3f6f86'; g.fill(); } }
      camino(g, borde(h.gr, 1.16)); g.fillStyle = P.ante; g.fill(); g.save(); camino(g, borde(h.gr)); g.clip(); g.fillStyle = P.g1; g.fillRect(h.green[0] - 30, h.green[1] - 30, 60, 60); g.fillStyle = P.g2; for (let k = -20; k < 20; k += 3) g.fillRect(h.green[0] + k, h.green[1] - 30, 1.5, 60); g.restore();
      for (const e of h.bunkers) { camino(g, borde(e, 1.08, 0.25)); g.fillStyle = P.labio; g.fill(); camino(g, borde(e)); g.fillStyle = P.arena; g.fill(); if (fino) { g.save(); camino(g, borde(e)); g.clip(); g.strokeStyle = 'rgba(170,140,90,.32)'; g.lineWidth = 0.06; for (let k = -e.ry * 1.3; k < e.ry * 1.3; k += 0.32) { g.beginPath(); for (let u = -8; u <= 8; u++) g.lineTo(e.c[0] + u, e.c[1] + k + Math.sin(u * 0.8 + e.s) * 0.35); g.stroke(); } g.restore(); } }
      const q = h.eje[1], a = Math.atan2(q[1] - h.tee[1], q[0] - h.tee[0]); g.save(); g.translate(h.tee[0], h.tee[1]); g.rotate(a); g.fillStyle = P.corte; g.fillRect(-6, -4.6, 11, 9.2); g.fillStyle = P.tee; g.fillRect(-5, -3.7, 9, 7.4); g.restore();
    }
  }

  // ================================================================ en la ciudad: el piso, el agua, los árboles y las banderas
  const T = { GRASS: 3, WATER: 4 }, PR = MD.props, tl = l => l.map(([x, z]) => aTile(x, z));
  const GOLF = window.GOLF = { H, LIM, ARB, adentro, suelo, altura, borde, kde, pintar, alEje, aPx, aTile, calle, metros: K, club: aPx(0, -4), entrada: aPx(30, 22) };
  L.sembrados.push(tl(LIM)); L.tiles.push([tl(LIM), T.GRASS, [0, 6, 9, 10, 11, 14]]);
  for (const h of H) for (const e of h.agua) L.tiles.push([tl(borde(e, 1.02)), T.WATER, [T.GRASS, 0, 9, 10, 11]]);
  if (H[12]) L.tiles.push([tl(borde(H[12].gr, 1.35)), T.GRASS, [T.WATER]]);
  for (const [x, z, e, t] of ARB) PR.trees.push([...aTile(x, z), 2.2 * e + 0.5, t === 2 ? 1 : t === 1 ? 3 : 0]);
  L.names.push([6087 + DX, 809 + DY - 909, 'Golf Club Corrientes']);
  if (window.LANDMARKS) window.LANDMARKS['Golf Club Corrientes'] = { height: 5.4, storey: 5.4, wall: '#efe9da', trim: '#2f6a44', style: 'colonial', roof: { shape: 'hip', color: '#a8573a', rise: 11, tex: 'teja' } };
  L.carteles.push({ x: aTile(38, 88)[0], y: aTile(38, 88)[1], a: 0.13, w: 96, z: 12, h: 13, t: 'GOLF CLUB CORRIENTES · 18 HOYOS', bg: '#1f5a3a', fg: '#fff3c4' });
  const caja = [aPx(-210, -1640), aPx(260, -1640), aPx(-210, 110), aPx(260, 110)], bx = [Math.min(...caja.map(p => p[0])), Math.min(...caja.map(p => p[1])), Math.max(...caja.map(p => p[0])), Math.max(...caja.map(p => p[1]))], s0 = Z.ground, E = TS / K;
  Z.ground = function (g, ox, oy, size) {
    s0(g, ox, oy, size); if (bx[2] < ox || bx[0] > ox + size || bx[3] < oy || bx[1] > oy + size) return;
    const c = [ox + size / 2, oy + size / 2], [X, Y] = [(c[0] / TS - 0.5 - OX) * K, (c[1] / TS - 0.5 - OY) * K], x = CO * X + SE * Y, z = -SE * X + CO * Y, R = size / E * 0.8; g.save(); const o = aPx(0, 0); g.translate(o[0] - ox, o[1] - oy); g.rotate(Math.atan2(SE, CO)); g.scale(E, E);
    pintarCiudad(g, x - R, z - R, x + R, z + R); g.restore();
  };
  const pintarCiudad = (g, ...r) => { const f0 = H.map(h => h.agua); H.forEach(h => { h.agua = []; }); pintar(g, ...r, false); H.forEach((h, i) => { h.agua = f0[i]; }); }; // el agua la dibujan los tiles
  const b0 = Z.build3d; Z.build3d = function (A) { const s = b0(A), k = window.KIT3D(A), g = A.Geo(), bl = A.rgb('#f4f4ee'); s.push({ g }); for (const h of H) { const [x, y] = aPx(...h.green), c = A.rgb(['#e03a3a', '#f0c030', '#2a7ad0'][h.n % 3]); k.tubo(g, [x, y, 0], [x, y, 9], 0.3, bl, 5); A.quad4(g, [x, y, 9], [x + 6, y + 1, 8.4], [x + 6, y + 1, 5.8], [x, y, 5.6], c); const t = aPx(...h.tee); for (const q of [-7, 7]) A.obox(g, t[0] + q, t[1], 1, 0, 0.7, 0.7, 0, 1.2, c, c); } return s; };

  // ================================================================ jugar
  addEventListener('load', () => {
    const C = window.Chipa; if (!C || !C.scenes || !C.vida) return; const V = C.vida, S = V.S.golf = V.S.golf || { rec: {}, vueltas: 0 }; if (!C.scenes.has('golf')) C.scenes.list.push({ id: 'golf', name: 'Golf Club Corrientes', view: 'tercera persona' });
    C.golf = { S, play(o) { return C.scenes.play('golf', o || {}).then(r => Object.assign(r, { golpes: r.data && r.data.golpes, golpesRival: r.data && r.data.golpesRival })); } };
    C.icons.push({ x: GOLF.entrada[0], y: GOLF.entrada[1], color: '#8ce070', ch: 'G', name: 'Golf Club Corrientes' });
    const P = C.player, cerca2 = r => !P.car && !P.bus && Math.hypot(P.x - GOLF.entrada[0], P.y - GOLF.entrada[1]) < r, libre = () => !C.modal && !(C.missions && C.missions.active) && !C.wantedLevel();
    const fin = r => { if (C.modal) C.closeModal(); const d = r && r.data || {}; if (d.quit) return r; if (d.premio) { P.score += d.premio; V.S.ganado += d.premio; } V.save(); C.showMsg((r && r.ok ? '¡GRAN VUELTA!' : 'LINDA VUELTA') + (d.texto ? ' · ' + d.texto : '') + (d.premio ? ' · +$' + d.premio : ''), 4); return r; };
    C.hooks.interact.push(car => { if (car || !cerca2(75) || !libre() || C.cars.some(q => !q.wreck && Math.hypot(q.x - P.x, q.y - P.y) < 24)) return false; C.golf.play().then(fin); return true; });
    let t = 0; C.hooks.update.push(dt => { t -= dt; if (t <= 0 && cerca2(90) && libre()) { t = 7; C.showMsg('ENTER: JUGAR AL GOLF', 2.6); } });
    if (C.menu) C.menu.MINI.push(['Golf en Santa Ana', '18 hoyos · par 72', () => C.golf.play().then(r => { const d = r.data || {}; if (d.premio) { P.score += d.premio; V.save(); } return r; })]);
  });
})();
