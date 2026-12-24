// Zonas que salen de los datos del mapa y no de coordenadas a mano: medias sombras de los playones.
// Se carga después de map.js y antes de render3d.js, que llama a build3d una vez al armar el mundo.
(function () {
  'use strict';
  const MD = window.MAPDATA, TS = 12, X = v => (v + 0.5) * TS;
  const Z = window.ZONAS = {};

  // Media sombra: parantes de caño con brazo, y paños de tela tensada que cuelgan un poco en el medio.
  // Un estacionamiento techado no es un edificio: se ve el auto de costado y se camina por abajo.
  function mediaSombra(A, g, q) {
    const { obox, quad4, rgb, mul } = A, P = [0, 2, 4, 6].map(i => [X(q[i]), X(q[i + 1])]);
    const L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), B = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
    if (L < 6 || B < 6) return;
    const ux = (P[1][0] - P[0][0]) / L, uy = (P[1][1] - P[0][1]) / L, vx = (P[2][0] - P[1][0]) / B, vy = (P[2][1] - P[1][1]) / B;
    const at = (s, t) => [P[0][0] + ux * s + vx * t, P[0][1] + uy * s + vy * t];
    const HI = 14.5, LO = 12.2, steel = rgb('#c9ccd0'), tela = [rgb('#4f6b58'), rgb('#587563')];
    const n = Math.max(1, Math.round(L / 30)), m = B > 42 ? 2 : 1, dl = L / n, db = B / m;   // un paño cada dos cocheras
    for (let j = 0; j < m; j++) {
      const t0 = j * db + 0.8, t1 = (j + 1) * db - 0.8, tm = (t0 + t1) / 2;
      for (let i = 0; i <= n; i++) {
        const c = at(i * dl, tm); obox(g, c[0], c[1], ux, uy, 0.55, 0.55, 0, HI, steel, mul(steel, 0.8));   // parante central
        obox(g, c[0], c[1], vx, vy, (t1 - t0) / 2, 0.4, HI - 1, HI - 0.3, steel, mul(steel, 0.75));             // travesaño
      }
      for (let i = 0; i < n; i++) {
        const s0 = i * dl + 0.5, s1 = (i + 1) * dl - 0.5, sm = (s0 + s1) / 2, col = tela[i % 2];
        for (const [ta, tb, za, zb, k] of [[t0, tm, LO, HI, 1], [tm, t1, HI, LO, 0.86]]) {                       // dos aguas
          const f = (s, t, z) => { const p = at(s, t); return [p[0], p[1], z]; };
          quad4(g, f(s0, ta, za), f(sm, ta, za - 0.9), f(sm, tb, zb - 0.9), f(s0, tb, zb), mul(col, k));
          quad4(g, f(sm, ta, za - 0.9), f(s1, ta, za), f(s1, tb, zb), f(sm, tb, zb - 0.9), mul(col, k * 0.94));
        }
      }
    }
  }

  // A: { TS, Geo, rgb, mul, quad4, obox, prism8, pyramid }. Devuelve una malla por zona, para que la cámara descarte lo que no ve.
  Z.build3d = function (A) {
    const out = [], grupos = new Map();
    for (const q of (MD.props && MD.props.shades) || []) {
      const k = Math.floor(q[0] / 128) + ',' + Math.floor(q[1] / 128); if (!grupos.has(k)) grupos.set(k, A.Geo());
      mediaSombra(A, grupos.get(k), q);
    }
    for (const g of grupos.values()) if (g.pos.length) out.push(g);
    return out;
  };
})();
