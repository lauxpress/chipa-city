// CHIPA CITY — piletas flotantes del Club de Regatas: dos recuadros de pasarela de madera sobre flotadores celestes, con el río adentro.
// No llevan andariveles ni agua turquesa: se nada en el Paraná. Calcado de la satelital y la foto de noche que pasó Lau.
// Se caminan: PLAZAS y TERRAZA ya existen, así que nivel() se suma a TERRAZA.nivel, que es lo que game.js le pregunta por cada peatón.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS, TE = window.TERRAZA; if (!MD || !L || !Z || !window.KIT3D) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], ESC = 0.0585; // ESC: tiles por píxel de la satelital
  // F(s, t): s a lo largo de las dos piletas (de oeste a este), t hacia la playa, en píxeles de la satelital
  const C0 = 0.947, S0 = -0.321, OX = 1802.7 + DX, OY = 1208.85 + DY - 909, F = (s, t) => [OX + ESC * (C0 * s - S0 * t), OY + ESC * (S0 * s + C0 * t)], X = t => (t + 0.5) * TS, px = (s, t) => F(s, t).map(X);
  const inv = (x, y) => { const a = (x / TS - 0.5 - OX) / ESC, b = (y / TS - 0.5 - OY) / ESC; return [C0 * a + S0 * b, -S0 * a + C0 * b]; };
  const ALTO = 4.2, PIE = 1.2, G = 15, LARGO = 181, ANCHO = 90; // cubierta a 1,2 m del agua; G: ancho de la pasarela
  // [s0, s1, t0, t1]: los dos recuadros, las balsas, el descanso y la planchada
  const POOLS = [[0, LARGO], [LARGO, LARGO * 2]], LADOS = POOLS.flatMap(([a, b], i) => [[a, b, 0, G], [a, b, ANCHO - G, ANCHO], ...(i ? [] : [[a, a + G, 0, ANCHO]]), [b - G, b + (i ? 0 : G), 0, ANCHO]]);
  const BALSAS = [[60, 104, 92, 134], [106, 150, 92, 134], [152, 196, 92, 134], [198, 238, 92, 134], [240, 312, 92, 114], [60, 106, 136, 178]], MEDIO = [64, 104, 218, 256], T1 = 350, SECO = 312, PASO = [77, 92, 176, T1];
  const ZONAS = [...LADOS, ...BALSAS, MEDIO, PASO];
  const planchada = t => ALTO - (ALTO - PIE) * Math.max(0, Math.min(1, (t - 256) / (T1 - 256)));

  // ---- caminar por arriba
  const [CX, CY] = px(180, 150), LEJOS = 260, M = 4;
  function nivel(e) {
    const [s, t] = inv(e.x, e.y), enPaso = s > PASO[0] - 3 && s < PASO[1] + 3;
    if (!e.arriba) { if (!(enPaso && t > SECO && t < T1)) return null; e.arriba = true; }
    if (t > SECO && (!enPaso || t > T1)) { e.arriba = false; return null; } // ya está en la arena
    let q = null, d = Infinity;
    for (const [a, b, c, f] of ZONAS) { const x = Math.max(a + M, Math.min(b - M, s)), y = Math.max(c - M, Math.min(f + (f === T1 ? 0 : M), t)), junto = Math.max(c + M, Math.min(f - M, t)), z = f === ANCHO || f === G ? junto : y, k = Math.hypot(x - s, z - t); if (k < d) { d = k; q = [x, z]; } }
    if (d > 60) { e.arriba = false; return null; } // lo llevaron a otro lado
    if (d > 0) { [e.x, e.y] = px(q[0], q[1]); if (e.t !== undefined && e !== window.Chipa?.player) e.t = 0; }
    return planchada(q[1]);
  }
  if (TE) { const n0 = TE.nivel; TE.nivel = e => Math.abs(e.x - CX) < LEJOS && Math.abs(e.y - CY) < LEJOS ? nivel(e) : n0(e); }

  // ---- planta: la arena llega limpia hasta la planchada, y las luces
  L.clear.push([...F(84, 330), 2.4]);
  const FAROLES = [[8, 45], [354, 45], [181, 82], [64, 132]];
  for (const f of FAROLES) L.bulbs.push([...F(...f), ALTO + 21]); L.lights.push([...F(90, 60), 80, 1.1, 1.25, 1.3], [...F(270, 60), 80, 1.1, 1.25, 1.3], [...F(120, 130), 70, 1.3, 1.25, 1.05]);

  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { rgb, mul, quad4, obox, prism8, tubo, baranda, barra, doble, azar } = K, g = A.Geo(); sale.push({ g });
    const cel = rgb('#2f95d6'), cel2 = rgb('#54aee0'), blanco = rgb('#eef2f2'), ama = rgb('#f0c02c'), gris = rgb('#aab2b4'), oxido = rgb('#8a5a40'), sombra = rgb('#2b2f30'), MAD = ['#b3a996', '#a59b88', '#bfb5a1', '#978d7b', '#aca38f'].map(rgb);
    const P = (s, t, z) => [...px(s, t), z], piso = z => (s, t) => P(s, t, z);
    // tablas atravesadas al largo del tramo, con las juntas a la vista y alguna más gastada
    let semilla = 0;
    function tablas([a, b, c, f], z = () => ALTO, tabla = 3.1) {
      const alargado = b - a > f - c, l = alargado ? b - a : f - c, n = Math.round(l / tabla); semilla++;
      const q = [[a, c], [b, c], [b, f], [a, f]].map(([s, t]) => P(s, t, z(t) - 0.35)); doble(g, ...q, sombra, 1);
      for (let i = 0; i < n; i++) { const k0 = i * l / n + 0.22, k1 = (i + 1) * l / n - 0.22, h = azar(i, semilla), e = h > 0.9 ? 0.7 : 0, col = mul(MAD[Math.floor(h * 5)], 0.94 + azar(i, semilla + 9) * 0.12), r = alargado ? [[a + k0, c - e], [a + k1, c - e], [a + k1, f + e], [a + k0, f + e]] : [[a - e, c + k0], [b + e, c + k0], [b + e, c + k1], [a - e, c + k1]]; doble(g, ...r.map(([s, t]) => P(s, t, z(t))), col, 1); }
    }
    const viga = (s0, t0, s1, t1, z0, z1, col) => barra(g, P(s0, t0), P(s1, t1), 0.5, z0, z1, col);
    const borde = ([a, b, c, f], col = cel) => { viga(a, c, b, c, ALTO - 1.3, ALTO - 0.1, col); viga(a, f, b, f, ALTO - 1.3, ALTO - 0.1, col); viga(a, c, a, f, ALTO - 1.3, ALTO - 0.1, col); viga(b, c, b, f, ALTO - 1.3, ALTO - 0.1, col); };
    // flotador: tambor celeste acostado, con sus zunchos y la línea de verdín
    const tambor = (s0, t0, s1, t1, r = 1.9) => { const a = P(s0, t0, 1.1), b = P(s1, t1, 1.1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 34)); tubo(g, a, b, r, cel, 10); for (let i = 0; i <= n; i++) { const m = i / n, q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, 1.1], u = (b[0] - a[0]) / l * 0.35, v = (b[1] - a[1]) / l * 0.35; tubo(g, [q[0] - u, q[1] - v, 1.1], [q[0] + u, q[1] + v, 1.1], r + 0.2, cel2, 10); } };
    for (const l of LADOS) { const [a, b] = l, corto = l[3] - l[2] > b - a, c = corto ? G : l[2], f = corto ? ANCHO - G : l[3], z = [a, b, c, f]; tablas(z); borde(z); if (b - a > f - c) for (const t of [c + 3, f - 3]) tambor(a + 2, t, b - 2, t); else for (const s of [a + 3, b - 3]) tambor(s, c + 2, s, f - 2); }
    for (const z of [...BALSAS, MEDIO]) { tablas(z); borde(z); const [a, b, c, f] = z; for (const s of [a + 4, b - 4]) tambor(s, c + 1, s, f - 1, 2.2); }
    tablas([PASO[0], PASO[1], 178, 218]); tablas([PASO[0], PASO[1], 256, T1], planchada);
    // la planchada: dos costados de caño celeste cruzados, como una cercha baja
    for (const [t0, t1] of [[178, 218], [256, T1]]) for (const s of [PASO[0], PASO[1]]) { const n = Math.round((t1 - t0) / 13), q = (i, h) => { const t = t0 + (t1 - t0) * i / n; return P(s, t, planchada(t) + h); }; for (const h of [-0.6, 5]) tubo(g, q(0, h), q(n, h), 0.45, cel, 5); for (let i = 0; i <= n; i++) { tubo(g, q(i, -0.6), q(i, 5), 0.38, cel, 4); if (i < n) { tubo(g, q(i, 0), q(i + 1, 5), 0.2, blanco, 3); tubo(g, q(i, 5), q(i + 1, 0), 0.2, blanco, 3); } } }
    // barandas: postes celestes y dos caños blancos, por afuera de los recuadros y de las balsas
    const B = l => baranda(g, l.map(([s, t]) => P(s, t, ALTO)), 4.6, cel, blanco, 11, [0.5]);
    const E = LARGO * 2; B([[58, ANCHO - 0.5], [0.6, ANCHO - 0.5], [0.6, 0.6], [E - 0.6, 0.6], [E - 0.6, ANCHO - 0.5], [313, ANCHO - 0.5]]);
    B([[60.5, 93], [60.5, 177.5], [75, 177.5]]); B([[94, 177.5], [105.5, 177.5], [105.5, 133.5], [237.5, 133.5], [237.5, 114], [311.5, 113.5], [311.5, 93]]); B([[64.5, 219], [64.5, 255.5], [76, 255.5]]); B([[93, 255.5], [103.5, 255.5], [103.5, 218.5], [94, 218.5]]);
    // del lado de adentro, tramos cortos y las escaleritas amarillas para salir del agua
    for (const [a, b] of POOLS) { const s0 = a + G, s1 = b - G; B([[s0 + 22, G], [s0 + 62, G]]); B([[s1 - 60, ANCHO - G], [s1 - 24, ANCHO - G]]);
      for (const [s, t, k] of [[s0 + 12, ANCHO - G, -1], [s1 - 12, ANCHO - G, -1], [s1 - 40, G, 1], [s0 + 76, G, 1]]) { for (const e of [-2.6, 2.6]) { tubo(g, P(s + e, t - k * 2, ALTO + 3.6), P(s + e, t + k * 1.6, ALTO + 3.6), 0.34, ama, 4); tubo(g, P(s + e, t - k * 2, ALTO), P(s + e, t - k * 2, ALTO + 3.6), 0.34, ama, 4); tubo(g, P(s + e, t + k * 1.6, ALTO + 3.6), P(s + e, t + k * 1.6, -1), 0.34, ama, 4); } for (const z of [0.6, 2.4]) tubo(g, P(s - 2.6, t + k * 1.6, z), P(s + 2.6, t + k * 1.6, z), 0.3, ama, 4); } }
    // los pórticos de las cabeceras: dos caños celestes y el cartelón gris, ya despintado
    for (const [a, b] of POOLS) for (const s of [a + (a ? G + 3 : 6), b - (a ? 6 : 1)]) { for (const t of [20, 70]) { tubo(g, P(s, t, 0.5), P(s, t, ALTO + 17), 0.62, cel, 6); prism8(g, ...px(s, t), 0.9, ALTO + 17, ALTO + 18.6, blanco, blanco); } const u = P(s, 20), v = P(s, 70); barra(g, u, v, 0.35, ALTO + 11.6, ALTO + 15.2, gris); barra(g, u, v, 0.45, ALTO + 15.2, ALTO + 15.8, cel); barra(g, u, v, 0.45, ALTO + 11, ALTO + 11.6, cel); }
    // guinche en A sobre la balsa grande, salvavidas, bancos y sogas
    { const q = P(110, 128, ALTO), r = P(122, 128, ALTO), c = P(116, 128, ALTO + 13), d = P(116, 140, ALTO + 11); for (const p of [q, r, P(116, 116, ALTO)]) tubo(g, p, c, 0.5, cel, 5); tubo(g, c, d, 0.5, cel, 5); tubo(g, d, [d[0], d[1], 3], 0.12, sombra, 3); obox(g, ...P(116, 122).slice(0, 2), C0, S0, 2, 1.5, ALTO, ALTO + 2.6, cel, mul(cel, 0.8)); }
    for (const [s, t] of [[1, 45], [120, 1], [262, 1], [361, 45], [105, 160]]) { const [x, y] = px(s, t), n = 10, eje = s < 2 || s > 360 || s === 105; for (let i = 0; i < n; i++) { const f = k => { const w = k / n * 6.2832, c = Math.cos(w) * 1.7; return [x + (eje ? -S0 * c : C0 * c), y + (eje ? C0 * c : S0 * c), ALTO + 2.8 + Math.sin(w) * 1.7]; }; tubo(g, f(i), f(i + 1), 0.55, i % 5 < 2 ? blanco : rgb('#ee6a24'), 5); } }
    for (const [s, t] of [[172, 104], [214, 104], [128, 100]]) { const [x, y] = px(s, t); for (const z of [2.2, 4.6]) obox(g, x, y + (z > 3 ? -1.2 : 0), C0, S0, 8, z > 3 ? 0.3 : 1.5, ALTO + z - 0.5, ALTO + z + (z > 3 ? 1 : 0), blanco, mul(blanco, 0.8)); for (const e of [-6, 6]) obox(g, x + C0 * e, y + S0 * e, C0, S0, 0.4, 1.3, ALTO, ALTO + 2, gris, gris); }
    for (const [s, t, r] of [[78, 120, 2.2], [70, 226, 1.8], [288, 104, 2]]) for (let i = 0; i < 14; i++) { const f = k => { const w = k / 14 * 12.566; return [...px(s + Math.cos(w) * r * (1.4 - k / 40) * 1.6, t + Math.sin(w) * r * (1.4 - k / 40) * 1.6), ALTO + 0.4]; }; tubo(g, f(i), f(i + 1), 0.24, rgb('#d8cfb4'), 3); }
    for (const f of FAROLES) { const [x, y] = px(...f); tubo(g, [x, y, ALTO], [x, y, ALTO + 20], 0.5, gris, 6); obox(g, x, y, C0, S0, 4, 0.5, ALTO + 20, ALTO + 20.6, gris, gris); for (const e of [-3.4, 3.4]) obox(g, x + C0 * e, y + S0 * e, C0, S0, 1.2, 0.8, ALTO + 19.2, ALTO + 20.8, ama, rgb('#fff3c8')); }
    // el apoyo de la planchada en la arena y los pilotes con la marca del agua
    { const [x, y] = px(84.5, T1 - 2); obox(g, x, y, C0, S0, 7, 2.4, 0, 1.1, rgb('#a9a294'), rgb('#8a8478')); }
    for (const [s, t] of [[-5, 6], [-5, 84], [E + 5, 6], [E + 5, 84], [181, -6], [58, 238], [110, 238]]) { const [x, y] = px(s, t); tubo(g, [x, y, -1], [x, y, 9.5], 1.1, oxido, 8); tubo(g, [x, y, 9.5], [x, y, 10.6], 1.3, blanco, 8, 0.6); }
    return sale;
  };
  Z.piletas = { F, px, nivel, PIE: F(84.5, T1 + 8) };
})();
