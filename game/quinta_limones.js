// CHIPA CITY — Quinta Los Limones, en Santa Ana (Caseros casi Resistencia): la quinta de Limonacho. Casa de campo con galería, pileta, horno de
// barro y el limonar. La ubicación y la planta (casa, pileta, entrada) salen de la satelital; el detalle es inventado.
// Se cuelga de PLAZAS como casino.js. La misión está en missions_sec.js y el paso `limones`, en misiones_pasos.js.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !Z.build3d) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = (x, y) => [x + DX, y + DY - 909], X = v => (v + 0.5) * TS, T = { BLOCK: 0, SIDE: 2, GRASS: 3, YARD: 11, DIRT: 14 };

  // ================================================================ planta
  // Marco propio, en px: s corre por Caseros hacia el este y o entra en el terreno, hacia el sur. El origen es la esquina noroeste.
  const CU = 0.9844, SU = 0.176, A0 = N(9435.88, 973.87), t = (s, o) => [A0[0] + (CU * s - SU * o) / TS, A0[1] + (SU * s + CU * o) / TS], caja = (s0, s1, o0, o1) => [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(p => t(...p));
  if (A0[0] > MD.w - 40 || A0[1] < 10) return; // un mapa más chico no llega hasta acá
  const W = 352, H = 238, CASA = [103, 167, 20, 56], PIL = [128, 164, 82, 102], POR = [184, 212], SENDA = [[198, -8], [198, 66], [120, 68]], CALLE = [[198, 60], [204, 224]];
  L.remove.push(N(9446.6, 979.2), N(9436.2, 974.3));
  const LOTE = caja(0, W, 0, H); L.tiles.push([LOTE, T.GRASS, [T.BLOCK, T.YARD, 8, 9, 10, T.DIRT]]); L.sembrados.push(LOTE);
  LM['Quinta Los Limones'] = { height: 4.8, storey: 4.8, wall: '#f3e7c4', trim: '#f3e7c4', style: 'lisa', roof: { shape: 'flat', color: '#9aa0a2', tex: 'chapa' } }; L.alta('Quinta Los Limones', 1, caja(...CASA));

  // el limonar: hileras a los dos lados del camino
  const ARB = []; for (const s of [232, 268, 304, 336]) for (const o of [34, 74, 114, 154, 196]) ARB.push([s, o]); for (const s of [30, 66, 102, 138, 172]) for (const o of [146, 186, 222]) ARB.push([s, o]);
  const azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  ARB.forEach((a, i) => { a[0] += (azar(i, 1) - 0.5) * 7; a[1] += (azar(i, 2) - 0.5) * 7; L.round.push([...t(...a), 0.2]); });
  for (const [s, o, r, k] of [[14, 14, 3, 0], [44, 12, 2.6, 0], [74, 16, 2.6, 3], [20, 60, 3.2, 0], [16, 100, 3, 0], [58, 98, 2.8, 0], [226, 10, 2.4, 0], [340, 10, 2.8, 0], [10, 228, 2.6, 0], [180, 116, 2, 1], [86, 104, 2, 1]]) MD.props.trees.push([...t(s, o), r, k]);

  // alambrado con el portón abierto: walls frena a quien camina y round, a los autos
  const largo = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), en = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const CERCO = [[[0, 0], [POR[0], 0]], [[POR[1], 0], [W, 0]], [[W, 0], [W, H]], [[W, H], [0, H]], [[0, H], [0, 0]]];
  for (const [a, b] of CERCO) { L.walls.push([t(...a), t(...b)]); const n = Math.ceil(largo(a, b) / 16); for (let i = 0; i <= n; i++) L.round.push([...t(...en(a, b, i / n)), 0.2]); }
  { const [a, b, c, d] = PIL; L.walls.push([...caja(a, b, c, d), t(a, c)]); } const HORNO = [84, 60], MESA = [186, 84]; L.round.push([...t(...HORNO), 0.6], [...t(...MESA), 0.6]);
  L.clear.push([...t(198, -6), 3.4]); L.lights.push([...t(135, 66), 80, 1.5, 1.2, 0.75], [...t(198, 4), 60, 1.4, 1.2, 0.8], [...t(146, 92), 50, 0.6, 1.1, 1.3]);
  const px = (s, o) => { const q = t(s, o); return { x: X(q[0]), y: X(q[1]) }; };
  window.QUINTA_LIMONES = { entrada: px(198, 30), arboles: ARB.map(a => px(...a)), gansa: px(120, 122), dentro: (x, y) => { const q = px(0, 0), a = x - q.x, b = y - q.y, s = CU * a + SU * b, o = CU * b - SU * a; return s > 5 && s < W - 5 && o > 5 && o < H - 5; } };

  // ================================================================ piso
  const piso0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size); const x = X(A0[0]) - ox, y = X(A0[1]) - oy; if (x > size + 60 || x < -W - 20 || y > size + 20 || y < -H - 80) return;
    g.save(); g.translate(x, y); g.transform(CU, SU, -SU, CU, 0, 0); g.lineCap = g.lineJoin = 'round';
    const R = (s0, s1, o0, o1, c) => { g.fillStyle = c; g.fillRect(s0, o0, s1 - s0, o1 - o0); }, via = (q, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
    for (const q of [SENDA, CALLE]) { via(q, 21, '#a5673f'); via(q, 18, '#bd7d50'); } for (const e of [-4.5, 4.5]) via([[198 + e, -8], [198 + e, 60], [204 + e, 220]], 2.4, 'rgba(120,66,36,.45)'); // tierra colorada con las huellas
    for (const [s, o] of ARB) { g.fillStyle = 'rgba(150,96,58,.75)'; g.beginPath(); g.arc(s, o, 9, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = '#ecd02e'; g.beginPath(); g.arc(s + (azar(i, s) - 0.5) * 18, o + (azar(i, o) - 0.5) * 18, 0.9, 0, 7); g.fill(); } }
    R(CASA[0] - 4, CASA[1] + 4, CASA[3], CASA[3] + 17, '#b5654a'); g.strokeStyle = 'rgba(70,25,15,.3)'; g.lineWidth = 0.5; g.beginPath(); for (let s = CASA[0]; s <= CASA[1]; s += 5) { g.moveTo(s, CASA[3]); g.lineTo(s, CASA[3] + 17); } for (let o = CASA[3]; o <= CASA[3] + 15; o += 5) { g.moveTo(CASA[0] - 4, o); g.lineTo(CASA[1] + 4, o); } g.stroke(); // la galería
    R(PIL[0] - 7, PIL[1] + 7, PIL[2] - 5, PIL[3] + 7, '#d9cdb6'); R(PIL[0], PIL[1], PIL[2], PIL[3], '#4fb4cc'); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(PIL[0] + 4, PIL[2] + 4 + i * 4); g.quadraticCurveTo(PIL[0] + 18, PIL[2] + 1 + i * 4, PIL[1] - 4, PIL[2] + 4 + i * 4); g.stroke(); }
    g.restore();
  };

  // ================================================================ volumen
  const mad = '#6b4428', pared = d => { const { W, H } = d; d.R(0, W, 0, H, '#f3e7c4'); d.R(0, W, 0, 3, '#7f9a55'); const n = Math.max(2, Math.round(W / 17)); for (let i = 0; i < n; i++) { const s = (i + 0.5) * W / n; if (n === 4 && i === 1) d.vent(s, 3, 0.6, 11, { marco: mad, hoja: '#4a2f1d', cruz: mad, luz: 1 }); else { d.vent(s, 2.6, 5, 11, { marco: mad, hoja: '#2f393c', cruz: mad }); for (const e of [-1, 1]) d.R(s + e * 4.1 - 1.1, s + e * 4.1 + 1.1, 4.6, 11.4, '#5f8a3e'); } } };
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), { rgb, mul, quad4, tri3, obox } = A, { tubo, cil, bola, torneado, cara, nueva } = Z.kit, m = nueva(), Q = (s, o, z = 0) => { const q = t(s, o); return [X(q[0]), X(q[1]), z]; };
    const B = (s0, s1, o0, o1, z0, z1, col, tapa) => { const c = Q((s0 + s1) / 2, (o0 + o1) / 2); obox(m, c[0], c[1], CU, SU, Math.abs(s1 - s0) / 2, Math.abs(o1 - o0) / 2, z0, z1, tapa || col, mul(col, 0.9)); }, F = (a, b) => cara(t(...a), t(...b)), C = (s, o, r, z0, z1, col, n = 8, r2 = r) => { const p = Q(s, o); cil(m, p[0], p[1], r, r2, z0, z1, col, n); };
    const ma = rgb(mad), cl = rgb('#f3e7c4'), am = rgb('#f2d62c'), hoja = ['#2f6b2c', '#3b7d33', '#46893a', '#2a5f2a'].map(c => rgb(c));
    // la casa: cuatro caras, techo de chapa a dos aguas que baja sobre la galería, y la chimenea
    { const [s0, s1, o0, o1] = CASA, z = 16, zc = 25, oc = 38, og = o1 + 18, zg = 11.4, ch = rgb('#a9afb0'); for (const f of [F([s1, o0], [s0, o0]), F([s0, o1], [s1, o1]), F([s0, o0], [s0, o1]), F([s1, o1], [s1, o0])]) f.lamina(z, pared);
      const n = 16; for (let i = 0; i < n; i++) { const a = s0 - 3 + (s1 - s0 + 6) * i / n, b = s0 - 3 + (s1 - s0 + 6) * (i + 1) / n, c = mul(ch, i % 2 ? 1 : 0.9); quad4(m, Q(a, oc, zc), Q(b, oc, zc), Q(b, o0 - 4, z - 1), Q(a, o0 - 4, z - 1), c); quad4(m, Q(a, o1, z + 0.6), Q(b, o1, z + 0.6), Q(b, oc, zc), Q(a, oc, zc), c); quad4(m, Q(a, og, zg), Q(b, og, zg), Q(b, o1, z + 0.6), Q(a, o1, z + 0.6), mul(c, 0.96)); }
      for (const s of [s0, s1]) tri3(m, Q(s, o0, z - 0.4), Q(s, o1, z - 0.4), Q(s, oc, zc - 0.4), cl); for (let i = 0; i <= 4; i++) C(s0 + (s1 - s0) * i / 4, og - 2, 0.9, 0, zg, ma, 6); B(s0 - 2, s1 + 2, og - 2.6, og - 1.4, zg - 1, zg, ma); B(114, 119, 28, 33, 18, 30, rgb('#a9573f'), rgb('#2a2624'));
      // la hamaca paraguaya, entre dos postes de la galería
      const h = i => { const k = i / 8; return Q(s0 + 1 + 15 * k, og - 5, 7 - Math.sin(Math.PI * k) * 4); }; for (let i = 0; i < 8; i++) { const a = h(i), b = h(i + 1); quad4(m, [a[0] - 0.6, a[1] - 2, a[2] + 0.6], [b[0] - 0.6, b[1] - 2, b[2] + 0.6], [b[0] + 0.6, b[1] + 2, b[2] + 0.4], [a[0] + 0.6, a[1] + 2, a[2] + 0.4], rgb(i % 2 ? '#d8483a' : '#f0e6cc')); } }
    // limoneros: tronco corto, copa de varias bolas y los limones asomando
    ARB.forEach(([s, o], i) => { const p = Q(s, o), g = 0.9 + azar(i, 5) * 0.3; cil(m, p[0], p[1], 1.1, 0.7, 0, 7, ma, 6); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + i, r = k ? 3.4 * g : 0; bola(m, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, (k ? 9 : 12.4) * g, (k ? 4 : 4.8) * g, hoja[(i + k) % 4]); }
      for (let k = 0; k < 13; k++) { const a = k * 2.4 + i, e = azar(i, k + 9), r = (6.7 - e * 1.6) * g; bola(m, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, (6.6 + e * 8) * g, 0.85, am); } });
    // alambrado de postes y cinco hilos
    for (const [a, b] of CERCO) { const n = Math.round(largo(a, b) / 15); for (let i = 0; i <= n; i++) C(...en(a, b, i / n), i % 4 ? 0.5 : 0.9, 0, i % 4 ? 7 : 8.4, ma, 5); for (const z of [1.6, 3, 4.4, 5.8, 6.8]) tubo(m, Q(...a, z), Q(...b, z), 0.14, 0.14, rgb('#9aa0a0'), 3); }
    // la entrada: dos troncos, el travesaño con el cartel y la tranquera abierta
    { const [a, b] = POR; for (const s of [a, b]) { C(s, 0, 1.6, 0, 22, ma, 8); } tubo(m, Q(a - 4, 0, 21), Q(b + 4, 0, 21), 1.2, 1.2, ma, 7, 2); for (const s of [a + 3, b - 3]) tubo(m, Q(s, 0, 21), Q(s, 0, 18), 0.2, 0.2, rgb('#4a4a48'), 4); B(a + 1.4, b - 1.4, -0.7, 0.7, 12, 18.4, rgb('#8a5a34'));
      const letrero = d => { const { W, H, g } = d; d.R(0, W, 0, H, '#8a5a34'); for (let z = 1.6; z < H; z += 1.6) d.R(0, W, z, z + 0.15, 'rgba(50,25,10,.45)'); for (const s of [2.2, W - 2.2]) { g.fillStyle = '#f2d62c'; g.beginPath(); g.ellipse(s, H / 2, 1.5, 1.05, -0.4, 0, 7); g.fill(); g.fillStyle = '#4c8a36'; g.beginPath(); g.ellipse(s + 1, H / 2 - 1.2, 0.9, 0.4, -0.5, 0, 7); g.fill(); } d.texto('QUINTA', W / 2, H * 0.72, 1.9, '#fbf3d6'); d.texto('LOS LIMONES', W / 2, H * 0.3, 2.3, '#fbf3d6', W - 8.4); };
      for (const f of [F([b - 1.4, 0], [a + 1.4, 0]), F([a + 1.4, 0], [b - 1.4, 0])]) { const k = sale.length; f.lamina(6.4, letrero, 0, f.W, 0.85); const h = sale[k]; for (let i = 2; i < h.g.pos.length; i += 3) h.g.pos[i] += 12; }
      const f = F([a + 1, 2], [a + 1, 25]); for (const z of [1.6, 3.6, 5.6, 7.4]) f.caja(m, 0, f.W, -0.3, 0.3, z, z + 0.7, rgb('#b98a58')); for (const s of [0, f.W / 2, f.W - 0.8]) f.caja(m, s, s + 0.8, -0.4, 0.4, 0.8, 8.4, rgb('#b98a58')); }
    // horno de barro, mesa con bancos, pila de cajones con limones y el espantapájaros
    { const p = Q(...HORNO), ba = rgb('#b9825a'); B(HORNO[0] - 6, HORNO[0] + 6, HORNO[1] - 6, HORNO[1] + 6, 0, 4, rgb('#a9573f')); torneado(m, p[0], p[1], [[6, 4], [5.8, 6.4], [4.6, 9], [2.4, 10.8], [0.2, 11.4]], ba, 12); B(HORNO[0] - 1.8, HORNO[0] + 1.8, HORNO[1] + 4.6, HORNO[1] + 6.1, 4, 7.4, rgb('#2a1c16')); }
    { const [s, o] = MESA, c = rgb('#a87848'); B(s - 7, s + 7, o - 3, o + 3, 4.6, 5.3, c); for (const e of [-5, 5]) B(s + e - 0.5, s + e + 0.5, o - 2, o + 2, 0, 4.6, ma); for (const e of [-5.4, 5.4]) { B(s - 7, s + 7, o + e - 1.1, o + e + 1.1, 2.5, 3, c); for (const k of [-5, 5]) B(s + k - 0.4, s + k + 0.4, o + e - 0.8, o + e + 0.8, 0, 2.5, ma); } C(s - 2, o, 1.1, 5.3, 8, rgb('#dfeff0'), 8); C(s - 2, o, 0.95, 5.5, 7.4, rgb('#eedb5a'), 8); C(s + 3, o + 0.6, 0.6, 5.3, 6.6, rgb('#6a3a1c'), 7); }
    for (const [s, o, z] of [[222, 60, 0], [222, 67, 0], [222, 63, 4], [214, 176, 0], [221, 180, 0]]) { const c = rgb('#c79a62'); B(s - 3.4, s + 3.4, o - 2.4, o + 2.4, z, z + 3.4, c, mul(c, 0.6)); for (let i = 0; i < 8; i++) { const p = Q(s - 2.4 + (i % 4) * 1.6, o - 1.1 + (i >> 2) * 2.1); bola(m, p[0], p[1], z + 3.4, 0.95, am); } }
    { const [s, o] = [286, 94], p = Q(s, o); C(s, o, 0.4, 0, 14, ma, 5); tubo(m, Q(s - 6, o, 10), Q(s + 6, o, 10), 0.4, 0.4, ma, 5); B(s - 2.4, s + 2.4, o - 1.1, o + 1.1, 5.6, 11, rgb('#3a6ab0')); for (const e of [-1, 1]) B(s + e * 4.2 - 1.8, s + e * 4.2 + 1.8, o - 0.8, o + 0.8, 9.2, 11, rgb('#c8443a')); bola(m, p[0], p[1], 13, 1.9, rgb('#d8b878')); cil(m, p[0], p[1], 3.4, 3.4, 14, 14.5, rgb('#c8a050'), 10); cil(m, p[0], p[1], 1.9, 1.4, 14.5, 16.6, rgb('#c8a050'), 10); }
    // la pileta, con su borde y la escalerita
    { const [a, b, c, d] = PIL, bo = rgb('#efe9da'); B(a - 2, b + 2, c - 2, c, 0, 1.4, bo); B(a - 2, b + 2, d, d + 2, 0, 1.4, bo); B(a - 2, a, c, d, 0, 1.4, bo); B(b, b + 2, c, d, 0, 1.4, bo); for (const e of [90, 94]) tubo(m, Q(b + 1.6, e, 1), Q(b - 1, e, 4.4), 0.3, 0.3, rgb('#c9d0d4'), 5); }
    return sale;
  };
})();
