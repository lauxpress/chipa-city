// CHIPA CITY — el Monumento Fundacional del Paseo Iberá, al lado de la bajada del puente: la columna blanca sobre su pedestal, la media
// ronda de columnas con balaustrada y la terraza de ladrillo. Modelado sobre las fotos de Lau. Se cuelga de PLAZAS como entradas.js.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS; if (!MD || !L || !Z) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, C = [858.4 + DX, 2002.4 + DY - 909], GIRO = -0.38; // GIRO: de la toma satelital al mapa
  const pol = (a, r, c = C) => [c[0] + Math.cos(a + GIRO) * r, c[1] + Math.sin(a + GIRO) * r], RR = 7.6, A0 = 2.16, A1 = 5.32, NC = 13; // la media ronda, abierta hacia el puente
  const ronda = Array.from({ length: NC }, (_, i) => pol(A0 + (A1 - A0) * i / (NC - 1), RR)), ABIERTO = [4, 8]; // dos huecos para entrar
  // la terraza alargada que sale de la columna, con la punta redonda. T(s, w): s a lo largo, w a lo ancho
  const AT = 0.66 + GIRO, T = (s, w) => [C[0] + Math.cos(AT) * s - Math.sin(AT) * w, C[1] + Math.sin(AT) * s + Math.cos(AT) * w], LT = 8.4, WT = 1.7;
  const punta = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 8; return T(LT + Math.cos(a) * WT, Math.sin(a) * WT); }), terraza = [T(0, -WT), ...punta, T(0, WT)], borde = [T(3.4, -WT), ...punta, T(3.4, WT)];
  L.clear.push([...C, 9.6], [...T(7, 0), 5]); L.round.push([...C, 1.5]);
  const cuadro = 1.25; L.walls.push([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => T(a * cuadro, b * cuadro)), borde);
  for (let i = 0; i + 1 < NC; i++) if (!ABIERTO.includes(i)) L.walls.push([ronda[i], ronda[i + 1]]);
  for (const a of [2.4, 3, 3.6, 4.2, 4.8]) MD.props.trees.push([...pol(a, 5.2), 2, 1]);
  L.lights.push([...C, 90, 1.5, 1.4, 1.15]); for (const i of [1, 6, 11]) L.bulbs.push([...ronda[i], 15]);
  MD.places.push(['Monumento Fundacional', ...C]);

  const ground0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); const cx = X(C[0]) - ox, cy = X(C[1]) - oy; if (cx < -150 || cy < -150 || cx > size + 150 || cy > size + 150) return;
    const via = l => { g.beginPath(); l.forEach((p, i) => i ? g.lineTo(X(p[0]) - ox, X(p[1]) - oy) : g.moveTo(X(p[0]) - ox, X(p[1]) - oy)); };
    g.save(); g.lineJoin = 'round'; via(ronda); g.strokeStyle = '#c9c4b6'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#a8604a'; g.lineWidth = 8.6; g.stroke();
    via(terraza); g.closePath(); g.strokeStyle = '#d8d3c6'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#9c5644'; g.fill(); g.clip(); g.strokeStyle = 'rgba(70,32,24,.35)'; g.lineWidth = 0.4; for (let k = -160; k < 160; k += 3) { g.beginPath(); g.moveTo(cx - 160, cy + k); g.lineTo(cx + 160, cy + k); g.stroke(); } g.restore();
    g.save(); g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fillStyle = '#c9c4b6'; g.fill(); g.beginPath(); g.arc(cx, cy, 23, 0, 7); g.fillStyle = '#a8604a'; g.fill(); g.restore();
  };

  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const { Geo, rgb, mul, quad4, tri3, obox } = A, sale = build0(A), g = Geo(); sale.push({ g });
    const px = p => [X(p[0]), X(p[1])], blanco = rgb('#f1efe8'), sombra = rgb('#cfccc2'), hierro = rgb('#2f3236'), c = Math.cos(AT), s = Math.sin(AT);
    const cil = (x, y, r0, r1, z0, z1, col, n = 10) => { const p = (i, r, z) => { const a = i / n * 6.28319; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; for (let i = 0; i < n; i++) { quad4(g, p(i, r0, z0), p(i + 1, r0, z0), p(i + 1, r1, z1), p(i, r1, z1), mul(col, 0.9 + 0.1 * Math.cos(i / n * 6.28319 + 0.8))); tri3(g, p(i, r1, z1), p(i + 1, r1, z1), [x, y, z1], col); } };
    const [x, y] = px(C), caja = (a, z0, z1, col = blanco) => obox(g, x, y, c, s, a, a, z0, z1, col, mul(col, 0.88));
    // pedestal escalonado, fuste que se afina, capitel y la figura oscura arriba
    caja(15, 0, 1.6, rgb('#b06a54')); caja(12.4, 1.6, 3.6); caja(10.6, 3.6, 5); caja(8.4, 5, 15); caja(9.4, 15, 16.4); caja(7.2, 16.4, 18.2); for (const m of [-1, 1]) obox(g, x + c * 8.5 * m, y + s * 8.5 * m, c, s, 0.2, 4, 7.4, 12.6, hierro, hierro);
    cil(x, y, 6, 5.4, 18.2, 20.4, blanco, 14); cil(x, y, 4.9, 3.7, 20.4, 60, blanco, 14); cil(x, y, 3.8, 5.8, 60, 62.6, blanco, 14); caja(5.8, 62.6, 64.2); cil(x, y, 3.4, 2.4, 64.2, 66, sombra); cil(x, y, 1.1, 0.8, 66, 71, hierro, 6); cil(x, y, 0.95, 0.5, 71, 73, hierro, 6); obox(g, x, y, c, s, 0.5, 2.3, 69, 70, hierro, hierro);
    // columnas de la ronda con su dado, capitel y balaustrada
    const poste = (p, H) => { const [u, v] = px(p); obox(g, u, v, c, s, 2.6, 2.6, 0, 1, rgb('#b06a54'), rgb('#8a4c3c')); obox(g, u, v, c, s, 2.1, 2.1, 1, 6.4, blanco, sombra); if (H) { cil(u, v, 1.35, 1.05, 6.4, H, blanco, 8); obox(g, u, v, c, s, 1.9, 1.9, H, H + 1.3, blanco, sombra); } };
    const baranda = (p, q) => { const a = px(p), b = px(q), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; obox(g, mx, my, ux, uy, l / 2, 0.9, 0, 1.2, blanco, sombra); obox(g, mx, my, ux, uy, l / 2, 1, 4.8, 5.8, blanco, sombra); const n = Math.max(2, Math.round(l / 2.6)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; obox(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ux, uy, 0.55, 0.55, 1.2, 4.8, blanco, sombra); } };
    ronda.forEach((p, i) => { poste(p, 21); if (i + 1 < NC && !ABIERTO.includes(i)) baranda(p, ronda[i + 1]); });
    for (const i of [1, 6, 11]) { const [u, v] = px(ronda[i]); obox(g, u, v + 2, c, s, 0.9, 0.9, 13.4, 16.6, hierro, hierro); } // los faroles colgados
    for (let i = 0; i + 1 < borde.length; i++) baranda(borde[i], borde[i + 1]); for (const i of [0, 1, 5, 9, 10]) poste(borde[i], 0);
    return sale;
  };
})();
