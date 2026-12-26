// CHIPA CITY — Club de Regatas, del lado del río: la bajada de botes, la sede celeste con la terraza del restaurante, el edificio
// blanco de la torre, el puentecito de madera y la gente en la playa. Modelado sobre la foto de Lau; el estadio está en lugares.js.
// Se carga después de plazas.js y antes de game.js, y se cuelga de PLAZAS como entradas.js. Tiles del mapa ampliado (despl = [0, 909]).
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, N = (x, y) => [x + DX, y + DY - 909], T = { BLOCK: 0, SIDE: 2, GRASS: 3, SAND: 5, OSMB: 8, PATH: 10, YARD: 11 }, P = MD.props;
  const az = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  // ---- planta. F(s, o): s corre por el frente al río de oeste a este; o entra hacia la calle
  const F = (s, o) => N(1857.5 + 0.961 * s - 0.276 * o, 1224.4 + 0.276 * s + 0.961 * o), rect = (s0, s1, o0, o1) => [F(s0, o0), F(s1, o0), F(s1, o1), F(s0, o1)];
  const RAMPA = [[1859, 1213.2], [1862.6, 1211.6], [1867.4, 1208.8], [1871.6, 1215.6], [1873.4, 1228.6], [1858.2, 1224.4]].map(p => N(...p)), ORILLA = RAMPA.slice(0, 3);
  for (const p of [[1856.4, 1236.8], [1864.2, 1238.9], [1867.6, 1232.6], [1860, 1226.4]]) L.remove.push(N(...p)); // las cuatro casas genéricas que había
  const plano = { style: 'lisa', roof: { shape: 'flat', color: '#b9b7b0' } };
  LM['Regatas (sede)'] = { ...plano, height: 4.2, storey: 4.2, wall: '#bfe2ee', trim: '#f4f6f6', roof: { shape: 'flat', color: '#a5583f', tex: 'losa' } };
  LM['Regatas (restaurante)'] = { ...plano, height: 8, storey: 4, wall: '#d9cfb8', trim: '#f4f2ea', parapet: '#eceae2' };
  LM['Regatas (edificio)'] = { ...plano, height: 14.4, storey: 3.6, wall: '#e9e6da', trim: '#f4f2ea', parapet: '#e2dfd2', equipos: true };
  LM['Regatas (torre)'] = { ...plano, height: 19, storey: 19, wall: '#e4e0d2', trim: '#e4e0d2', parapet: '#d8d4c6' };
  const SEDE = rect(0, 15.6, 0, 2.6), RESTO = rect(0, 15.6, 2.6, 6.2), EDIF = rect(3.4, 14.4, 6.4, 12.4), TORRE = rect(14.5, 16.1, 7.6, 10.4);
  L.tiles.push([RAMPA, T.SIDE, [T.GRASS, T.YARD, T.PATH, T.BLOCK, T.OSMB]], [rect(-0.6, 16.8, 0, 13), T.SIDE, [T.GRASS, T.YARD, T.BLOCK, T.OSMB]]);
  L.alta('Regatas (sede)', 1, SEDE); L.alta('Regatas (restaurante)', 2, RESTO); L.alta('Regatas (edificio)', 4, EDIF); L.alta('Regatas (torre)', 5, TORRE);
  L.sembrados.push([...RAMPA.slice(0, 5), F(17, 13), F(-1, 13), RAMPA[5]]);
  for (const [x, y, r, k] of [[1855.4, 1220.4, 4.8, 0], [1852, 1226, 4.4, 0], [1848, 1227, 4.6, 0], [1843, 1228.6, 4.2, 0], [1838, 1229.6, 4.6, 0], [1833, 1230.4, 4.2, 0], [1874.6, 1222, 4.6, 0]]) P.trees.push([...N(x, y), r, k]);
  for (const p of [F(0.8, -0.9), F(2, -0.8), F(15.4, -0.9)]) P.trees.push([...p, 2, 1, 1]);
  // botes sobre la rampa: [x, y, giro, tipo]; 0 bote de madera, 1 bote blanco de paseo, 2 lancha
  const BOTES = [[1862, 1217.4, -2.05, 1], [1864.2, 1217.2, -2.05, 0], [1866.8, 1217.4, -2.05, 0], [1869.4, 1218.4, -2.0, 2]].map(([x, y, a, k]) => [...N(x, y), a, k]);
  for (const [x, y, a] of BOTES) { const u = Math.cos(a) * 1.6, v = Math.sin(a) * 1.6; L.walls.push([[x - u, y - v], [x + u, y + v]]); }
  const LUCES = [0.6, 4.4, 8.2, 12, 15.2].map(s => F(s, 0.35)); for (const p of LUCES) L.bulbs.push([...p, 25]); L.lights.push([...F(4, 1), 62, 1.6, 1.25, 0.7], [...F(12, 1), 62, 1.6, 1.25, 0.7]);

  // ---- piso: hormigón gastado con los rieles amarillos donde apoyan los botes
  const cx = RAMPA.map(p => X(p[0])), cy = RAMPA.map(p => X(p[1])), caja = [Math.min(...cx), Math.min(...cy), Math.max(...cx), Math.max(...cy)], ground0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); if (caja[2] < ox || caja[0] > ox + size || caja[3] < oy || caja[1] > oy + size) return;
    g.save(); g.beginPath(); RAMPA.forEach((p, i) => i ? g.lineTo(X(p[0]) - ox, X(p[1]) - oy) : g.moveTo(X(p[0]) - ox, X(p[1]) - oy)); g.closePath(); g.fillStyle = '#917f6b'; g.fill(); g.clip();
    for (let i = 0; i < 90; i++) { g.fillStyle = ['rgba(120,98,76,.16)', 'rgba(214,196,168,.2)', 'rgba(92,80,66,.13)'][i % 3]; g.beginPath(); g.ellipse(caja[0] + az(i, 1) * (caja[2] - caja[0]) - ox, caja[1] + az(i, 2) * (caja[3] - caja[1]) - oy, 4 + az(i, 3) * 15, 2 + az(i, 4) * 6, az(i, 5) * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,58,46,.45)'; g.lineWidth = 0.6; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(X(N(1857, 0)[0]) - ox, X(N(0, 1211 + i * 3)[1]) - oy); g.lineTo(X(N(1875, 0)[0]) - ox, X(N(0, 1213 + i * 3)[1]) - oy); g.stroke(); }
    g.strokeStyle = '#d8ae34'; g.lineWidth = 1.1; for (let i = 0; i < 9; i++) { const [a, b] = N(1859.6 + i * 1.2, 1221 + i * 0.12); g.setLineDash([5, 1.6]); g.beginPath(); g.moveTo(X(a) - ox, X(b) - oy); g.lineTo(X(a) - 26 - ox + i * 2, X(b) - 78 - i * 5 - oy); g.stroke(); }
    g.setLineDash([]); g.restore();
  };

  // ---- frentes: lienzos en px del mundo, z = 0 abajo; la segunda hoja es la máscara de ventanas encendidas
  function lienzo(W, H, pinta) { const S = Math.min(6, 2048 / W), hoja = () => { const c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const g = c.getContext('2d'); g.scale(S, S); return [c, g]; }, [c, g] = hoja(), [n, h] = hoja(); h.fillStyle = '#000'; h.fillRect(0, 0, W, H);
    const R = (a, b, z0, z1, col) => { g.fillStyle = col; g.fillRect(a, H - z1, b - a, z1 - z0); }; pinta({ R, W, H, vent(a, b, z0, z1, luz) { R(a - 0.5, b + 0.5, z0 - 0.5, z1 + 0.5, '#f2f2ee'); R(a, b, z0, z1, '#27333c'); R(a, b, z1 - (z1 - z0) * 0.35, z1, '#50656f'); for (let s = a + 3; s < b - 1; s += 3) R(s, s + 0.35, z0, z1, '#d8dcdc'); if (luz) { h.fillStyle = '#ffdc9c'; h.fillRect(a, H - z1, b - a, z1 - z0); } } }); return { c, n }; }
  function sede({ R, W, H, vent }) { R(0, W, 0, H, '#c4e6f1'); R(0, W, 0, 5, '#2a78ba'); R(0, W, H - 1.4, H, '#f6f8f8'); const n = Math.max(1, Math.round(W / 26)), p = W / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) * p; if (i % 3 === 1) { R(s - 7, s + 7, 0, 11, '#f4f6f6'); R(s - 6.2, s + 6.2, 0, 10.4, '#1f2a30'); for (const e of [-6.2, 2.2]) { R(s + e, s + e + 4, 0, 10.4, '#eef2f2'); for (let k = 0; k < 4; k++) R(s + e + 0.4 + k, s + e + 0.9 + k, 0.6, 9.8, '#a8b4b8'); } } else vent(s - 4.6, s + 4.6, 5.6, 10.6, i % 2); } }
  function resto({ R, W, H, vent }) { R(0, W, 0, H, '#d9cfb8'); R(0, W, 0, 14, '#c4e6f1'); R(0, W, 0, 5, '#2a78ba'); const n = Math.max(1, Math.round(W / 15)), p = W / n; for (let i = 0; i < n; i++) vent(i * p + 1.2, (i + 1) * p - 1.2, 15.2, 23.4, 1); R(0, W, H - 2, H, '#f1efe8'); }
  function edificio({ R, W, H, vent }) { R(0, W, 0, H, '#e6e2d5'); for (let k = 0; k < 4; k++) { const z = k * 12; R(0, W, z, z + 0.7, '#c9c4b4'); vent(4, W - 4, z + 4.4, z + 9.2, k % 2 || W < 80); for (let s = W / 3; s < W - 5; s += W / 3) R(s - 1.6, s + 1.6, z + 3, z + 10.6, '#e6e2d5'); } for (let i = 0; i < 9; i++) R(az(i, 7) * W, az(i, 7) * W + 0.8, H - 5 - az(i, 8) * 7, H, 'rgba(90,86,74,.22)'); }

  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const { Geo, rgb, mul, quad4, tri3, obox } = A, sale = build0(A), g = Geo(); sale.push({ g });
    const px = p => [X(p[0]), X(p[1])], blanco = rgb('#f3f4f2'), madera = rgb('#8a3f1f'), azul = rgb('#1f3a78'), gris = rgb('#8f9690');
    const tubo = (a, b, r, col, n = 6) => { const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d) || 1, w = d.map(v => v / l), h = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = cr(w, h), k = Math.hypot(...u0), u = u0.map(v => v / k), v = cr(w, u), pt = (c, i) => { const t = (i + 0.5) / n * 6.28319; return [0, 1, 2].map(q => c[q] + (u[q] * Math.cos(t) + v[q] * Math.sin(t)) * r); }; for (let i = 0; i < n; i++) { quad4(g, pt(a, i), pt(a, i + 1), pt(b, i + 1), pt(b, i), mul(col, i % 2 ? 1 : 0.9)); tri3(g, pt(b, i), pt(b, i + 1), b, col); } };
    // frentes de los cuatro lados: la esquina izquierda, vista desde afuera, es la siguiente de la lista
    const vestir = (Q, H, pinta, z0 = 0) => { for (let i = 0; i < 4; i++) { const [bx, by] = px(Q[i]), [ax, ay] = px(Q[(i + 1) % 4]), W = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / W * -0.4, ny = (bx - ax) / W * -0.4, m = Geo(), { c, n } = lienzo(W, H, pinta), f = (x, y, z) => [x - nx, y - ny, z]; quad4(m, f(ax, ay, z0), f(bx, by, z0), f(bx, by, z0 + H), f(ax, ay, z0 + H), [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); sale.push({ g: m, dibujo: c, noche: n }); } };
    vestir(SEDE, 14, sede); vestir(RESTO, 26.6, resto); vestir(EDIF, 48, edificio);
    const linea = (a, b, fn, paso) => { const [x0, y0] = px(a), [x1, y1] = px(b), l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / paso)); for (let i = 0; i <= n; i++) fn(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / l, (y1 - y0) / l, l / 2]; };
    // la terraza: baranda blanca, globos, mesas, y el toldo claro con parantes delante del restaurante
    for (const [a, b] of [[F(0, 0.1), F(15.6, 0.1)], [F(0.08, 0.1), F(0.08, 2.6)], [F(15.5, 0.1), F(15.5, 2.6)]]) { const q = linea(a, b, (x, y) => obox(g, x, y, 1, 0, 0.35, 0.35, 14, 19, blanco, mul(blanco, 0.85)), 7); for (const z of [15.4, 16.8, 18.4]) obox(g, q[0], q[1], q[2], q[3], q[4], 0.28, z, z + 0.5, blanco, mul(blanco, 0.85)); }
    for (const p of LUCES) { const [x, y] = px(p); tubo([x, y, 14], [x, y, 23.6], 0.35, blanco); obox(g, x, y, 0.7, 0.7, 1.3, 1.3, 23.6, 26.2, blanco, blanco); }
    { const A0 = [F(-0.1, 1.3), F(15.7, 1.3), F(15.7, 2.7), F(-0.1, 2.7)].map(px), z = [24.4, 24.4, 27, 27]; quad4(g, ...A0.map((p, i) => [...p, z[i]]), rgb('#efeadb')); linea(F(0.2, 1.4), F(15.4, 1.4), (x, y) => tubo([x, y, 14], [x, y, 24.4], 0.4, blanco, 4), 22); }
    for (let i = 0; i < 6; i++) { const [x, y] = px(F(1.6 + i * 2.5, 0.95)); obox(g, x, y, 0.96, 0.28, 2, 2, 16.6, 17.2, blanco, mul(blanco, 0.8)); tubo([x, y, 14], [x, y, 16.6], 0.4, gris, 4); for (const s of [-3.4, 3.4]) { obox(g, x + s, y + s * 0.28, 0.96, 0.28, 0.9, 0.9, 14, 15.6, blanco, mul(blanco, 0.75)); } }
    { const [x, y] = px(F(5, 9)); tubo([x, y, 48], [x, y, 92], 0.4, rgb('#c8ccd0'), 4); }
    // el murete de la orilla, el flotante gris y los pilotes
    for (let i = 0; i + 1 < ORILLA.length; i++) { const q = linea(ORILLA[i], ORILLA[i + 1], () => 0, 9); obox(g, q[0], q[1], q[2], q[3], q[4], 1.4, 0, 1.3, rgb('#8d7d6a'), rgb('#6a5c4c')); }
    for (const [x, y, a, b] of [[1865.6, 1206.6, 11, 9]]) { const [u, v] = px(N(x, y)), c = 0.86, s = -0.5; obox(g, u, v, c, s, a, b, 0, 2.4, rgb('#7d8f86'), rgb('#4a5650')); obox(g, u, v, c, s, a - 1, b - 1, 2.4, 2.6, rgb('#8fa197'), rgb('#8fa197')); obox(g, u, v, c, s, 0.6, b - 1, 2.6, 2.8, rgb('#d8c9a0'), rgb('#d8c9a0')); }
    for (let i = 0; i < 9; i++) { const [x, y] = px(N(1849 - i * 1.15, 1209.6 - i * 0.5)); const h = 9 - i * 0.7; tubo([x, y, 0], [x, y, h], 0.9, rgb('#4f3f30'), 6); }
    // el puentecito blanco que baja de la barranca al agua
    { const a = px(N(1856.9, 1219.2)), b = px(N(1856.4, 1208.4)), n = 22, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = 6.4 - 4.6 * t; obox(g, x, y, ux, uy, l / n / 2 - 0.35, 8, z, z + 0.7, i % 2 ? rgb('#e4e2d8') : rgb('#d2cec0'), rgb('#9a958a')); if (i % 5 === 0) for (const s of [-6, 6]) tubo([x - uy * s, y + ux * s, 0], [x - uy * s, y + ux * s, z], 0.7, rgb('#5a4a38'), 5); } }
    // cascos: cubierta y dos costados que se juntan en las puntas
    const casco = (x, y, a, l, w, h, col, dentro, z0 = 1) => { const c = Math.cos(a), s = Math.sin(a), p = (u, v, z) => [x + c * u - s * v, y + s * u + c * v, z0 + z], K = [-1, -0.7, -0.2, 0.35, 0.75, 1], an = [0.04, 0.6, 1, 0.95, 0.55, 0.02], al = [1.35, 1.05, 1, 1, 1.12, 1.5]; for (let i = 0; i < 5; i++) for (const m of [-1, 1]) { const u0 = K[i] * l, u1 = K[i + 1] * l; quad4(g, p(u0 * 0.94, m * an[i] * w * 0.45, 0), p(u1 * 0.94, m * an[i + 1] * w * 0.45, 0), p(u1, m * an[i + 1] * w, h * al[i + 1]), p(u0, m * an[i] * w, h * al[i]), mul(col, m > 0 ? 0.95 : 0.8)); quad4(g, p(u0 * 0.93, 0, h * 0.45), p(u1 * 0.93, 0, h * 0.45), p(u1 * 0.96, m * an[i + 1] * w * 0.82, h * al[i + 1]), p(u0 * 0.96, m * an[i] * w * 0.82, h * al[i]), dentro); } return p; };
    for (const [tx, ty, a, k] of BOTES) { const [x, y] = px([tx, ty]), c = Math.cos(a), s = Math.sin(a); for (const e of [-9, 9]) obox(g, x + c * e, y + s * e, -s, c, 4.4, 0.5, 0, 1.2, rgb('#d8ae34'), rgb('#a07f20'));
      if (k === 2) { const p = casco(x, y, a, 17, 7, 5.6, blanco, rgb('#c9d2d6')); for (const m of [-1, 1]) quad4(g, p(-15, m * 5.4, 3.6), p(12, m * 5.6, 3.6), p(12, m * 6.4, 4.8), p(-15, m * 6, 4.8), rgb('#2a6fb4')); const q = p(1, 0, 0); obox(g, q[0], q[1], c, s, 2.4, 3.2, 3, 8, rgb('#9fc4d6'), blanco); }
      else { casco(x, y, a, k ? 20 : 22, k ? 2.8 : 3.2, 2.9, k ? blanco : madera, k ? rgb('#7fb0cc') : rgb('#c98a50')); for (let e = -10; e <= 10; e += 5) obox(g, x + c * e, y + s * e, -s, c, 2.2, 0.5, 3, 3.5, rgb('#d8a868'), rgb('#a87840')); } }
    // las cuatro guarderías de lona azul, al borde de la rampa
    for (let i = 0; i < 4; i++) { const [x, y] = px(N(1859.9 + i * 0.1, 1222.4 - i * 1.9)), p = (u, v, z) => [x + u, y + v, z]; quad4(g, p(-6, -9, 0), p(-6, 9, 0), p(0, 9, 7), p(0, -9, 7), azul); quad4(g, p(6, -9, 0), p(6, 9, 0), p(0, 9, 7), p(0, -9, 7), mul(azul, 1.3)); for (const v of [-9, 9]) tri3(g, p(-6, v, 0), p(6, v, 0), p(0, v, 7), mul(azul, 0.8)); }
    // gente al sol: reposeras y toallas entre las sombrillas
    const piel = ['#c98a5c', '#a0673e', '#e0b088'].map(rgb), malla = ['#d8342c', '#1f6fb4', '#e8b83a', '#3f8a5c', '#e86a9c', '#f3f4f2'].map(rgb);
    for (let i = 0; i < 34; i++) { const t = az(i, 21), [x, y] = px(N(1822 + t * 34, 1219.5 - t * 4 + az(i, 22) * 9)), a = az(i, 23) * 0.8 - 1.9, c = Math.cos(a), s = Math.sin(a), q = (u, z) => [x + c * u, y + s * u, z], pi = piel[i % 3], ma = malla[i % 6];
      if (i % 3 === 2) { obox(g, x, y, c, s, 1, 1.9, 7, 10.4, i % 2 ? pi : ma, mul(i % 2 ? pi : ma, 0.85)); obox(g, x, y, c, s, 1.1, 2, 4, 7, ma, mul(ma, 0.85)); for (const e of [-2.4, 2.4]) obox(g, x - s * e, y + c * e, c, s, 0.6, 0.5, 5.6, 10, pi, mul(pi, 0.85)); for (const e of [-0.9, 0.9]) obox(g, x - s * e, y + c * e, c, s, 0.8, 0.7, 0, 4, pi, mul(pi, 0.85)); obox(g, x, y, c, s, 1.3, 1.3, 10.4, 12.4, pi, pi); obox(g, x, y, c, s, 1.4, 1.4, 12.4, 13.4, rgb('#2a1c14'), rgb('#2a1c14')); continue; } // de pie
      obox(g, x, y, c, s, 6, 2.4, 0.2, i % 2 ? 1.8 : 0.5, i % 2 ? blanco : malla[(i + 2) % 6], gris); const z = i % 2 ? 1.8 : 0.5; obox(g, ...q(1.4, 0).slice(0, 2), c, s, 3.4, 1.1, z, z + 1.4, pi, mul(pi, 0.85)); obox(g, ...q(-0.6, 0).slice(0, 2), c, s, 1.3, 1.5, z, z + 1.7, ma, mul(ma, 0.85)); obox(g, ...q(-4, 0).slice(0, 2), c, s, 1.1, 1.1, z, z + 2, rgb('#3a261a'), pi); }
    return sale;
  };
})();
