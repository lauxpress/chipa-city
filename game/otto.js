// CHIPA CITY — el puesto de Otto, el librero: en la Peatonal Junín, enfrente de la Plaza Vera. Mesas con libros, estantería, cajones y sombrilla.
// Se apoya en el marco de la cuadra que arma centro.js (PLAZAS.junin): s corre a lo largo de la Junín y o, del eje hacia la vereda sur, en tiles.
// O0 lo corre hacia el eje: contra la vereda sur lo taparían los techos, porque la cámara mira desde ahí.
// La misión está en missions_sec.js; el reparto (paso `libros`), en libros.js.
(function () {
  'use strict';
  const L = window.LUGARES3D, Z = window.PLAZAS, c = Z && Z.junin && Z.junin.find(q => q.plaza === 'n'); if (!L || !c || !Z.build3d) return;
  const TS = 12, X = t => (t + 0.5) * TS, S0 = 35.6, O0 = -1.1, q = (s, o) => c.q(S0 + s, o + O0), px = (s, o) => { const p = q(s, o); return { x: X(p[0]), y: X(p[1]) }; };
  const caja = (s0, s1, o0, o1) => [[s0, o0], [s1, o0], [s1, o1], [s0, o1], [s0, o0]].map(p => q(...p));
  window.OTTO = { espera: px(0.85, 0.25), puesto: px(0, 1.2), moto: Object.assign(px(2.9, -0.7), { a: c.ang }) }; // la motito queda en la peatonal, al lado del puesto: en la calle uno se subía al auto que pasaba

  L.walls.push(caja(-1.6, 1.6, 0.9, 1.5), [q(-1.6, 1.2), q(1.6, 1.2)], caja(-2.5, -2, 0.3, 1.6)); L.round.push([...q(-1, 1.2), 0.6], [...q(0, 1.2), 0.6], [...q(1, 1.2), 0.6], [...q(-2.2, 1), 0.6]);
  L.lights.push([...q(0, 0.8), 60, 1.5, 1.25, 0.8]);

  const azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const TAPAS = ['#b3262c', '#24508e', '#2f7a4c', '#d9a62a', '#6a3a7a', '#e9e1cc', '#c8602a', '#1f6a7a', '#2a2a30', '#a83a5a'];
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), { rgb, mul, obox, tri3 } = A, { cil, tubo, nueva } = Z.kit, m = nueva(), [u, v] = c.u, en = (s, o) => { const p = px(s, o); return [p.x, p.y]; };
    // cajas en px: centro (s, o) en tiles más un corrimiento (a, b) en px
    const B = (s, o, a, b, hl, hw, z0, z1, col, k = 0.86) => { const p = en(s, o); obox(m, p[0] + u * a - v * b, p[1] + v * a + u * b, u, v, hl, hw, z0, z1, col, mul(col, k)); };
    const mad = rgb('#8a5a34'), oscura = rgb('#5f3d24'), hoja = rgb('#f3ecd8'), tapa = i => rgb(TAPAS[Math.floor(azar(i, 3) * TAPAS.length)]);
    // un libro parado: el lomo y las hojas que asoman arriba
    const parado = (s, o, a, b, w, hw, z, h, i) => { const t = tapa(i); B(s, o, a, b, w, hw, z, z + h, t); B(s, o, a, b, w * 0.55, hw * 0.86, z + h, z + h + 0.12, hoja, 1); };
    // dos mesas con mantel verde y los libros en filas, como fichas
    for (const e of [-0.8, 0.8]) {
      B(e, 1.2, 0, 0, 9.2, 3.8, 5, 5.6, mad); B(e, 1.2, 0, 0, 9.4, 4, 5.3, 5.8, rgb('#2f6a4a')); for (const a of [-8, 8]) for (const b of [-3, 3]) B(e, 1.2, a, b, 0.45, 0.45, 0, 5, oscura);
      for (const f of [-2.2, 0.1, 2.4]) { let a = -8.4, i = Math.round(f * 10 + e * 90) + 200; while (a < 8) { const w = 0.32 + azar(i, 1) * 0.4; if (azar(i, 7) > 0.1) parado(e, 1.2, a + w, f, w, 0.95, 5.8, 1.9 + azar(i, 2) * 0.9, i); a += w * 2 + 0.06; i++; } }
    }
    // pilas acostadas en las puntas de las mesas
    for (const [s, b, n] of [[-1.5, 0.4, 5], [1.52, -0.6, 7]]) for (let i = 0; i < n; i++) B(s, 1.2, (azar(i, n) - 0.5) * 0.8, b, 1.7, 1.2, 5.8 + i * 0.6, 6.35 + i * 0.6, tapa(i * 7 + n));
    // la estantería, de costado: mira al puesto
    { const s = -2.25, o = 0.95, l = 7.4; B(s, o, -1.8, 0, 0.35, l, 0, 17, oscura); for (const b of [-l, l]) B(s, o, 0, b, 2, 0.4, 0, 17, mad); for (const z of [0.8, 6, 11.2, 16.6]) B(s, o, 0, 0, 2, l, z, z + 0.5, mad);
      for (const z of [1.3, 6.5, 11.7]) { let b = -l + 0.8, i = Math.round(z * 31); while (b < l - 0.9) { const w = 0.35 + azar(i, 1) * 0.4; if (azar(i, 5) > 0.08) { const t = tapa(i); B(s, o, 0.2, b + w, 1.5, w, z, z + 2.9 + azar(i, 2) * 1.2, t); } b += w * 2 + 0.05; i++; } } }
    // cajones de saldo en el piso
    for (const [s, o, z] of [[2.25, 1.35, 0], [2.3, 0.75, 0], [2.25, 1.35, 3.2]]) { const t = rgb('#c79a62'); B(s, o, 0, 0, 4, 2.6, z, z + 2.6, t); for (let i = 0; i < 9; i++) parado(s, o, -3.2 + i * 0.8, 0, 0.33, 1.7, z + 1.2, 2.2 + azar(i, s * 9) * 0.6, i * 3 + Math.round(o * 40) + z); }
    // la sombrilla, a gajos verdes y crema
    { const [x, y] = en(-1.05, 1.62), z = 24; cil(m, x, y, 2.2, 1.8, 0, 1.4, rgb('#77767a'), 10); cil(m, x, y, 0.45, 0.4, 1.4, z + 5, rgb('#d9d6cc'), 6); for (let i = 0; i < 10; i++) { const p = k => [x + Math.cos(k * 0.62832) * 11.5, y + Math.sin(k * 0.62832) * 11.5, z]; tri3(m, p(i), p(i + 1), [x, y, z + 5], rgb(i % 2 ? '#f1e8d0' : '#2f7a52')); } }
    // banquito con el termo y el mate
    B(1.75, 0.35, 0, 0, 2, 2, 3.4, 4, mad); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) B(1.75, 0.35, a, b, 0.3, 0.3, 0, 3.4, oscura);
    { const [x, y] = en(1.7, 0.35); cil(m, x, y, 0.75, 0.75, 4, 7, rgb('#b8262c'), 9); cil(m, x, y, 0.5, 0.4, 7, 7.8, rgb('#d8d8da'), 8); const [a, b] = en(1.82, 0.4); cil(m, a, b, 0.5, 0.65, 4, 5.3, rgb('#7a4a2a'), 8); tubo(m, [a, b, 5], [a + 0.5, b, 6.6], 0.12, 0.12, rgb('#d8d8da'), 4); }
    return sale;
  };
  { const p = q(0.8, 1.84); L.carteles.push({ x: p[0], y: p[1], a: c.ang, w: 24, z: 0.5, h: 6, t: 'LIBROS · OTTO', bg: '#5f3d24', fg: '#ffe9a8' }); }
})();
