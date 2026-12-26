// CHIPA CITY — la terraza del Paseo del Puerto y su escalera: blanca, de dos tramos, en la punta que da a las lanchas (foto de Lau).
// Arriba, baranda y la estructura de vigas blancas a cielo abierto. Se puede subir caminando: game.js le pregunta a TERRAZA.nivel la
// altura de cada persona. Se carga después de lugares.js. Medidas en tiles, sobre los mismos ejes con que lugares.js arma el Puerto.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D; if (!MD || !L) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], CO = 0.995, SE = 0.0998, ALTO = 16; // ALTO: 4,8 m, el techo del paseo (px)
  const tile = (u, v) => [1480 + CO * (u - 1480) - SE * (v - 464.5) + DX, 473 + SE * (u - 1480) + CO * (v - 464.5) + DY];
  const px = (u, v) => tile(u, v).map(t => (t + 0.5) * TS);
  const K = CO * CO + SE * SE, local = (x, y) => { const a = x / TS - 0.5 - DX - 1480, b = y / TS - 0.5 - DY - 473; return [1480 + (CO * a + SE * b) / K, 464.5 + (CO * b - SE * a) / K]; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // el techo: los lados largos no son del todo paralelos
  const O = 1470.6, E = 1491.4, norte = u => 449.6 - (u - O) * 0.048, sur = u => 456.4 - (u - O) * 0.019, M = 0.45; // M: hasta dónde deja llegar la baranda
  // la escalera, pegada a la punta: [desde, hasta, altura al sur, altura al norte], de arriba para abajo
  const U0 = 1491.7, U1 = 1493.5, V0 = 448.9, PASO = [V0, 450.6], TRAMOS = [[PASO[0], PASO[1], ALTO, ALTO], [PASO[1], 452.6, ALTO / 2, ALTO], [452.6, 453.5, ALTO / 2, ALTO / 2], [453.5, 455.5, 0, ALTO / 2]], PIE = 455.5;
  const altura = v => { for (const [a, b, z0, z1] of TRAMOS) if (v <= b) return z1 + (z0 - z1) * clamp((v - a) / (b - a), 0, 1); return 0; };
  const MESAS = [1474.2, 1478.6, 1485.6].flatMap(u => [451, 454.4].map(v => [u, v]));
  // por el costado de la escalera no se pasa: se entra solo por el pie
  L.walls.push([tile(U1 + 0.1, PIE), tile(U1 + 0.1, V0 - 0.1), tile(E, V0 - 0.1)]);

  const enTecho = (u, v) => u > O && u < E && v > norte(u) && v < sur(u), enEscalera = (u, v) => u > U0 - 0.2 && u < U1 && v > V0 && v < PIE - 0.2;
  const [CX, CY] = px(1482, 453), LEJOS = 190; // px: más allá de esto no hay nada que mirar
  // altura de alguien a pie (lo acomoda contra la baranda), o null si anda por el piso
  function nivel(e) {
    if (Math.abs(e.x - CX) > LEJOS || Math.abs(e.y - CY) > LEJOS) { e.arriba = false; return null; }
    let [u, v] = local(e.x, e.y);
    if (!e.arriba) { if (!enTecho(u, v) && !enEscalera(u, v)) return null; e.arriba = true; }
    const zonas = [[clamp(u, O + M, E - M), 0], [clamp(u, E - M, U0 + 0.3), clamp(v, PASO[0] + 0.3, PASO[1] - 0.3)], [clamp(u, U0 + 0.3, U1 - 0.3), Math.max(v, V0 + 0.3)]]; // techo, paso y escalera
    zonas[0][1] = clamp(v, norte(zonas[0][0]) + M, sur(zonas[0][0]) - M);
    let q = null, d = Infinity; for (const z of zonas) { const k = Math.hypot(z[0] - u, z[1] - v); if (k < d) { d = k; q = z; } }
    if (d > 1.5 || (q === zonas[2] && v > PIE)) { e.arriba = false; return null; } // lo llevaron a otro lado, o terminó de bajar
    if (q !== zonas[2]) for (const [a, b] of MESAS) { const x = q[0] - a, y = q[1] - b, k = Math.hypot(x, y); if (k < 0.5 && k > 0.01) { q[0] = a + x / k * 0.5; q[1] = b + y / k * 0.5; d = 1; } }
    if (d > 0) { [e.x, e.y] = px(q[0], q[1]); if (e.t !== undefined && e !== window.Chipa?.player) e.t = 0; } // el que paseaba, que pegue la vuelta
    return q === zonas[2] ? altura(q[1]) : ALTO;
  }
  const alto = (x, y) => { const [u, v] = local(x, y); return enTecho(u, v) ? ALTO : enEscalera(u, v) ? altura(v) : 0; }; // para las marcas de misión

  // A: las herramientas de lugares.js, con sus barras y barandas
  function build3d(A) {
    const { g, obox, prism8, quad4, rgb, mul, bar, rail } = A, blanco = rgb('#f4f4ef'), sombra = mul(blanco, 0.82), metal = rgb('#e4e7e8'), piso = rgb('#c9ccca'), madera = rgb('#7a5638');
    const caja = (u, v, mu, mv, z0, z1, c) => { const [x, y] = px(u, v); obox(g, x, y, CO, SE, mu * TS, mv * TS, z0, z1, c, mul(c, 0.84)); };
    const barra = (a, b, w, z0, z1, c) => bar(...px(...a), ...px(...b), w, z0, z1, c);
    // canto del techo y baranda, abierta donde llega la escalera
    const NO = [O, norte(O)], NE = [E, norte(E)], SEE = [E + 0.2, sur(E)], SO = [O, sur(O)], ab = PASO[1] - 0.1;
    for (const [a, b] of [[NO, NE], [NE, SEE], [SEE, SO], [SO, NO]]) barra(a, b, 1.6, ALTO - 1.6, ALTO + 0.5, blanco);
    rail([[E, ab], SEE, SO, NO, NE].map(p => px(p[0], p[1])), metal, 4.4, ALTO + 0.4);
    // columnas y vigas a cielo abierto
    const Z = ALTO + 15, N = 7, C = Array.from({ length: N + 1 }, (_, i) => { const u = O + 0.35 + (E - O - 0.5) * i / N; return [[u, norte(u) + 0.3], [u, sur(u) - 0.3]]; });
    for (const [a, b] of C) { for (const p of [a, b]) { const [x, y] = px(...p); obox(g, x, y, CO, SE, 1.1, 1.1, ALTO, Z, blanco, sombra); } barra(a, b, 0.9, Z - 2, Z, blanco); }
    for (const k of [0, 1]) barra(C[0][k], C[N][k], 1.2, Z - 2.2, Z + 0.3, blanco);
    MESAS.forEach((m, i) => { const [x, y] = px(...m); prism8(g, x, y, 3, ALTO + 2.4, ALTO + 3.2, madera, madera); prism8(g, x, y, 0.5, ALTO, ALTO + 8.4, blanco, blanco); prism8(g, x, y, 6, ALTO + 7.4, ALTO + 8.6, rgb(i % 3 ? '#c8402e' : '#f0eadc'), rgb('#a8362a')); });
    // la escalera: descansos, escalones y zancas
    const um = (U0 + U1) / 2, mu = (U1 - U0) / 2;
    for (const [a, b, z0, z1] of TRAMOS) {
      if (z0 === z1) { caja(um, (a + b) / 2, mu, (b - a) / 2, z0 - 1, z0, piso); continue; }
      const n = 7; for (let i = 0; i < n; i++) { const z = z1 + (z0 - z1) * (i + 0.5) / n; caja(um, a + (b - a) * (i + 0.5) / n, mu, (b - a) / n / 2 + 0.02, z - 0.7, z, i % 2 ? piso : mul(piso, 1.08)); }
      for (const u of [U0, U1]) { const s = (v, z) => [...px(u, v), z]; for (const [d, h, w] of [[-1.8, 0.6, 1], [2.3, 2.7, 0.95], [4, 4.6, 1]]) { const c = mul(metal, w); quad4(g, s(b, z0 + d), s(a, z1 + d), s(a, z1 + h), s(b, z0 + h), c); quad4(g, s(a, z1 + d), s(b, z0 + d), s(b, z0 + h), s(a, z1 + h), c); } // zanca, travesaño y pasamanos
        for (let i = 0; i <= 3; i++) { const v = a + (b - a) * i / 3, z = z1 + (z0 - z1) * i / 3; caja(u, v, 0.045, 0.045, z, z + 4.6, metal); } }
    }
    caja((E + U0) / 2, (PASO[0] + PASO[1]) / 2, (U0 - E) / 2 + 0.05, (PASO[1] - PASO[0]) / 2, ALTO - 1, ALTO, piso); // el paso al techo
    rail([[E, V0], [U1, V0], [U1, PASO[1]]].map(p => px(...p)), metal, 4.4, ALTO);
    for (const u of [U0, U1]) rail([[u, 452.6], [u, 453.5]].map(p => px(...p)), metal, 4.4, ALTO / 2);
    for (const [u, v, z] of [[U1, V0, ALTO], [U1, PASO[1], ALTO], [U1, 452.6, ALTO / 2], [U1, 453.5, ALTO / 2], [U0, 453.5, ALTO / 2]]) caja(u, v, 0.09, 0.09, 0, z - 0.5, metal);
  }
  window.TERRAZA = { nivel, alto, build3d, px, local, PIE: [(U0 + U1) / 2, PIE] };
})();
