// CHIPA CITY — caja de herramientas para levantar lugares a mano: caños, cajas, barandas, planchas y cascos de barco.
// La usan piletas.js, ioscor.js y puerto.js. KIT3D(A) recibe lo que render3d.js le pasa a PLAZAS.build3d y devuelve los pinceles.
// Todo va en px del mundo: 12 px = 2,25 m en el piso, y en altura 10 px = 3 m.
(function () {
  'use strict';
  const azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  // hoja de dibujo con su máscara de luces de noche; en el celular va más chica para no comer memoria
  const CHICO = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 0.6 : 1;
  function lienzo(W, H, pinta, max = 1536) {
    const S = Math.min(5, max / Math.max(W, H)) * CHICO, hoja = () => { const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(W * S)); c.height = Math.max(8, Math.round(H * S)); const g = c.getContext('2d'); g.scale(c.width / W, c.height / H); return [c, g]; };
    const [c, g] = hoja(), [n, h] = hoja(); h.fillStyle = '#000'; h.fillRect(0, 0, W, H);
    const en = q => (a, b, z0, z1, col) => { q.fillStyle = col; q.fillRect(a, H - z1, b - a, z1 - z0); };
    pinta({ g, h, W, H, R: en(g), LUZ: en(h) }); return { dibujo: c, noche: n };
  }
  // un marco propio: origen en px y ángulo; p(s, o, z) da el punto
  const marco = (x, y, a) => { const u = Math.cos(a), v = Math.sin(a); return { x, y, a, u, v, p: (s, o, z = 0) => [x + u * s - v * o, y + v * s + u * o, z] }; };
  // cara de una pared, de A a B vista de afuera de izquierda a derecha; o crece hacia afuera
  const cara = (A, B) => { const W = Math.hypot(B[0] - A[0], B[1] - A[1]), u = (B[0] - A[0]) / W, v = (B[1] - A[1]) / W; return { W, u, v, a: Math.atan2(v, u), P: (s, z, o = 0) => [A[0] + u * s - v * o, A[1] + v * s + u * o, z] }; };

  window.KIT3D = function ({ Geo, rgb, mul, quad4, tri3, obox, prism8 }) {
    const K = { Geo, rgb, mul, quad4, tri3, obox, prism8, azar, lienzo, marco, cara };
    // el material del volumen liso ya se ve de los dos lados: con una cara alcanza
    K.doble = (g, a, b, c, d, col) => quad4(g, a, b, c, d, col); K.tri2 = (g, a, b, c, col) => tri3(g, a, b, c, col);
    K.tubo = (g, a, b, r, col, n = 6, r2 = r) => {
      const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d) || 1, w = d.map(v => v / l), h = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const u0 = cr(w, h), k = Math.hypot(...u0), u = u0.map(v => v / k), v = cr(w, u), pt = (c, i, R) => { const t = (i + 0.5) / n * 6.28319; return [0, 1, 2].map(q => c[q] + (u[q] * Math.cos(t) + v[q] * Math.sin(t)) * R); };
      for (let i = 0; i < n; i++) { quad4(g, pt(a, i, r), pt(a, i + 1, r), pt(b, i + 1, r2), pt(b, i, r2), mul(col, i % 2 ? 1 : 0.92)); if (n > 4) { tri3(g, pt(b, i, r2), pt(b, i + 1, r2), b, col); tri3(g, pt(a, i + 1, r), pt(a, i, r), a, mul(col, 0.8)); } }
    };
    // caja sobre un marco: centro (s, o), medio largo y medio ancho
    K.caja = (g, m, s, o, hl, hw, z0, z1, col, tapa) => { const c = m.p(s, o); obox(g, c[0], c[1], m.u, m.v, hl, hw, z0, z1, tapa || col, mul(col, 0.88)); };
    K.barra = (g, a, b, w, z0, z1, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; obox(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2, w, z0, z1, col, mul(col, 0.85)); };
    // caja contra una cara: de s0 a s1 y de o0 a o1
    K.losa = (g, f, s0, s1, o0, o1, z0, z1, col, tapa) => { const c = f.P((s0 + s1) / 2, 0, (o0 + o1) / 2); obox(g, c[0], c[1], f.u, f.v, Math.abs(s1 - s0) / 2, Math.abs(o1 - o0) / 2, z0, z1, tapa || col, mul(col, 0.9)); };
    // prisma de base convexa
    K.prisma = (g, q, z0, z1, tapa, lado) => { const n = q.length, cx = q.reduce((s, p) => s + p[0], 0) / n, cy = q.reduce((s, p) => s + p[1], 0) / n; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; K.doble(g, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], mul(lado, 0.82 + 0.18 * Math.abs(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) + 0.6))), 1); K.tri2(g, [a[0], a[1], z1], [b[0], b[1], z1], [cx, cy, z1], tapa, 1); } };
    // baranda por una lista de puntos [x, y, z]
    K.baranda = (g, pts, alto, poste, caño, paso = 11, medios = [0.55]) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / paso)); for (const k of [1, ...medios]) K.tubo(g, [a[0], a[1], a[2] + alto * k], [b[0], b[1], b[2] + alto * k], k === 1 ? 0.34 : 0.24, caño, 4); for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; obox(g, x, y, (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0.42, 0.42, z, z + alto + 0.3, poste, mul(poste, 0.8)); } } };
    // casco de barco: E son las estaciones [posición -1..1, medio ancho 0..1, borda 0..], h el alto; devuelve el marco con la cubierta puesta
    K.casco = (g, m, l, w, h, E, { obra, fondo, cubierta, franja, z = 0 }) => {
      const q = (i, k, f) => { const [s, a, b] = E[i], alto = h * b; return m.p(s * l * (f < 0.3 ? 0.965 : 1), k * a * w * (f < 0.3 ? 0.8 : f < 0.8 ? 0.96 : 1), z + alto * f); };
      for (let i = 0; i + 1 < E.length; i++) for (const k of [-1, 1]) { const c = k > 0 ? 1 : 0.86; for (const [f0, f1, col] of [[0, 0.36, fondo], [0.36, 0.86, obra], [0.86, 1, franja || obra]]) K.doble(g, q(i, k, f0), q(i + 1, k, f0), q(i + 1, k, f1), q(i, k, f1), mul(col, c), 0.9); }
      const d = 0.9; for (let i = 0; i + 1 < E.length; i++) K.doble(g, q(i, -1, d), q(i + 1, -1, d), q(i + 1, 1, d), q(i, 1, d), i % 2 ? cubierta : mul(cubierta, 1.04), 1);
      for (const i of [0, E.length - 1]) if (E[i][1] > 0.05) K.doble(g, q(i, -1, 0), q(i, 1, 0), q(i, 1, 1), q(i, -1, 1), mul(obra, 0.8), 0.9);
      return q;
    };
    return K;
  };
})();
