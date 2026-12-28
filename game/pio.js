// CHIPA CITY — Colegio Pío XI: el cerco de toda la manzana, la entrada verde sobre la avenida Costanera y el jardín de Don Bosco.
// Sobre las fotos de Lau: al frente, murete de ladrillo con pilares y reja verde; en las otras tres calles, murete bajo con alambre
// tejido y postes de hormigón con la punta doblada. Los edificios están en lugares.js. Se cuelga de PLAZAS como fundacional.js.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS; if (!MD || !L || !Z || !window.KIT3D) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, N = (x, y) => [x + DX, y + DY], px = p => [X(p[0]), X(p[1])];
  const T = { SIDE: 2, GRASS: 3, YARD: 11, DIRT: 14 }, mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], largo = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // ================================================================ planta
  // las cuatro esquinas del terreno, sobre el borde de adentro de la vereda: la avenida es el lado NO - SO
  const NO = N(848.6, 820.7), NE = N(927, 827.2), SE = N(920.3, 874.9), SO = N(817.4, 864.9);
  // P(s, n): sobre la línea de la avenida, s hacia el sur y n hacia adentro, desde el medio de la entrada
  const LF = largo(NO, SO), U = [(SO[0] - NO[0]) / LF, (SO[1] - NO[1]) / LF], V = [U[1], -U[0]], ENT = 24.4, G = mezcla(NO, SO, ENT / LF), P = (s, n) => [G[0] + U[0] * s + V[0] * n, G[1] + U[1] * s + V[1] * n];
  const MEDIA = 3.2, HOJA = 1.45; // medio ancho de la entrada y cuánto tapa cada hoja corrediza, a medio abrir
  const LS = largo(SO, SE), PS = mezcla(SO, SE, 43.5 / LS), US = [(SE[0] - SO[0]) / LS, (SE[1] - SO[1]) / LS], VS = [US[1], -US[0]], MS = 1.5, S = (s, n) => [PS[0] + US[0] * s + VS[0] * n, PS[1] + US[1] * s + VS[1] * n]; // el portón del patio, al sur
  const REJAS = [[P(-MEDIA, 0), NO], [P(MEDIA, 0), SO]], ALAMBRE = [[NO, NE], [NE, SE], [SE, S(MS, 0)], [S(-MS, 0), SO]];
  for (const w of [...REJAS, ...ALAMBRE, [P(-MEDIA, 0), P(HOJA - MEDIA, 0)], [P(MEDIA, 0), P(MEDIA - HOJA, 0)]]) L.walls.push(w);
  for (const s of [-1, 1]) L.round.push([...P(s * MEDIA, 0), 0.35], [...S(s * MS, 0), 0.25]);
  for (const [a, b] of [...REJAS, ...ALAMBRE]) { const n = Math.ceil(largo(a, b) / 1.5); for (let i = 0; i <= n; i++) L.clear.push([...mezcla(a, b, i / n), 1.1]); } // ningún tronco sobre el cerco

  L.sinPiletas = [...(L.sinPiletas || []), [NO, NE, SE, SO]];

  const BOSCO = N(844.6, 846.6), RA = 5.6, RC = 3.7, ronda = (c, r, n = 28) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 6.28319) * r, c[1] + Math.sin(i / n * 6.28319) * r]);
  const cinta = (a, b, w) => { const l = largo(a, b), x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; return [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]; };
  const PUERTA = N(849, 845.4), PLAYON = [P(-MEDIA, 0), P(MEDIA, 0), P(4.4, 8), P(-5.6, 8)], VEREDA = [P(-4.1, -2.1), P(4.1, -2.1), P(MEDIA, 0), P(-MEDIA, 0)], SENDA = [N(847.6, 842.4), N(852, 838.4), N(855.6, 835.6)], ENTRA = S(0, 3);
  const eje = Math.atan2(PUERTA[1] - BOSCO[1], PUERTA[0] - BOSCO[0]), boca = P(-0.83, 7), FAROLES = [P(-1.95, 7.7), P(0.3, 7.7), N(847.4, 842.9)];
  { const suelo = [T.YARD, T.GRASS, T.DIRT, 0, 8], pon = (q, t, l = suelo) => L.tiles.push([q, t, l]);
    pon([N(855, 854.8), N(864, 855.6), N(884, 857.4), N(894.6, 858.4), N(893.4, 871.4), N(854, 867.4)], T.DIRT, [T.YARD, T.GRASS]); // el patio de tierra, alrededor de la cancha
    pon(PLAYON, T.SIDE); pon(ronda(BOSCO, RA - 0.5), T.SIDE); pon(ronda(BOSCO, RC), T.GRASS, [T.SIDE]); pon(cinta(boca, BOSCO, 1.2), T.SIDE); pon(cinta(BOSCO, PUERTA, 1.2), T.SIDE);
    pon([S(-MS, 0), S(MS, 0), ENTRA, S(-MS, 3)], T.DIRT); }
  L.clear.push([...BOSCO, 6.6], [...P(0, 1), 5], [...P(0, 5), 5], [...S(0, 1), 2.6]);
  { const q = ronda(BOSCO, 0.75, 8); L.walls.push([...q, q[0]]); L.round.push([...BOSCO, 0.8]); for (const f of FAROLES) L.round.push([...f, 0.15]); }
  for (const f of FAROLES) { L.bulbs.push([...f, 13.4]); L.lights.push([...f, 40, 1.1, 1, 0.75]); } for (const s of [-1, 1]) L.bulbs.push([...P(s * MEDIA, 0), 18.6]); L.lights.push([...P(0, -0.8), 74, 1.4, 1.3, 1]);

  // ================================================================ piso
  const ground0 = Z.ground, centro = px(P(0, 6)), pie = px(S(0, 0));
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); const cerca = (c, r) => c[0] > ox - r && c[1] > oy - r && c[0] < ox + size + r && c[1] < oy + size + r;
    const via = (l, cierra = true) => { g.beginPath(); l.forEach((p, i) => { const [x, y] = px(p); i ? g.lineTo(x - ox, y - oy) : g.moveTo(x - ox, y - oy); }); if (cierra) g.closePath(); }, pinta = (l, c) => { via(l); g.fillStyle = c; g.fill(); }, raya = (l, c, w, cierra = false) => { via(l, cierra); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const piso = '#a8a294', junta = 'rgba(72,66,56,.45)', ladrillo = '#a4543f';
    g.save(); g.lineJoin = 'round';
    if (cerca(pie, 90)) pinta([S(-MS, -2.1), S(MS, -2.1), S(MS, 0), S(-MS, 0)], piso);
    if (cerca(centro, 260)) {
      raya(SENDA, '#8f897b', 15); raya(SENDA, piso, 13.4);
      pinta([P(-MEDIA - 0.5, 0), P(MEDIA + 0.5, 0), P(MEDIA + 1.1, 1.2), P(5, 8), P(4.4, 10), P(-5.6, 10), P(-6.2, 8), P(-MEDIA - 1.1, 1.2)], piso); pinta(ronda(BOSCO, RA + 0.1), piso); pinta(VEREDA, '#b3ad9f');
      // juntas del hormigón y las dos rayas amarillas que abren hacia la calle
      for (const [a, b] of [[P(0, -2.1), P(0, 7.6)], [P(-3.4, 3.8), P(3.8, 3.8)], [P(0, 0), P(-3.8, -2.1)], [P(0, 0), P(3.8, -2.1)]]) raya([a, b], junta, 0.7);
      for (const s of [-1, 1]) raya([P(s * 1.7, 0.1), P(s * 3.1, -2)], '#e8c83a', 1.3); raya([P(-MEDIA, 0), P(MEDIA, 0)], '#5d5f5c', 1);
      // el óvalo de césped con cordón de ladrillo, partido por el sendero que va de la entrada a la puerta
      raya(ronda(BOSCO, RC), ladrillo, 2.6, true); pinta(ronda(BOSCO, RC - 0.05), '#6da544'); for (const [a, b] of [[boca, BOSCO], [BOSCO, PUERTA]]) { const m = mezcla(a, b, a === boca ? 0.06 : 0.8); raya([a === boca ? m : a, a === boca ? b : m], ladrillo, 18); } for (const [a, b] of [[boca, BOSCO], [BOSCO, PUERTA]]) raya([a, b], piso, 15);
      pinta(ronda(BOSCO, 1.75), ladrillo); pinta(ronda(BOSCO, 1.55), '#4d7a34');
    }
    g.restore();
  };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { rgb, mul, quad4, obox, prism8, tubo, barra, lienzo, azar, cara } = K, g = A.Geo(), gl = A.Geo(); sale.push({ g });
    const verde = rgb('#1f6b48'), verde2 = rgb('#185539'), horm = rgb('#b1aea0'), horm2 = rgb('#9ba08d'), tapa = rgb('#b9a898'), teja = rgb('#8f4a38'), hilo = rgb('#a3abad'), blanco = rgb('#f3f1ea'), luz = rgb('#fff6dc');
    // paño de ladrillo de 24 x 3, que se repite a lo largo del murete y alrededor de los pilares
    const AN = 24, AL = 3, muroLad = lienzo(AN, AL, ({ g: c }) => { c.fillStyle = '#8d8274'; c.fillRect(0, 0, AN, AL); for (let f = 0; f < 4; f++) for (let k = -1; k < 11; k++) { const t = azar(k, f + 3); c.fillStyle = ['#ad5b42', '#b9674b', '#a04f3a', '#c07355'][Math.floor(t * 4)]; c.fillRect(k * 2.4 + (f % 2) * 1.2 + 0.1, f * 0.75 + 0.08, 2.2, 0.6); } });
    const ladrillos = (a, b, z0, z1, o) => { const f = cara(a, b); for (let z = z0; z < z1 - 0.01; z += AL) { const zt = Math.min(z1, z + AL), v = (zt - z) / AL; for (let s = 0; s < f.W - 0.01; s += AN) { const e = Math.min(f.W, s + AN), u = (e - s) / AN, c = 0.94 + 0.06 * azar(s, z); quad4(gl, f.P(s, z, o), f.P(e, z, o), f.P(e, zt, o), f.P(s, zt, o), [c, c, c], [[0, 0], [u, 0], [u, v], [0, v]]); } } };
    const murete = (a, b, alto) => { ladrillos(a, b, 0, alto, 1); ladrillos(b, a, 0, alto, 1); barra(g, a, b, 1.3, alto, alto + 0.5, tapa); };
    const pilar = (c, d, r, alto) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [c[0] + (d[0] * s - d[1] * t) * r, c[1] + (d[1] * s + d[0] * t) * r]); for (let i = 0; i < 4; i++) ladrillos(q[(i + 1) % 4], q[i], 0, alto, 0); obox(g, c[0], c[1], d[0], d[1], r + 0.5, r + 0.5, alto, alto + 0.9, tapa, mul(teja, 0.9)); };
    const dir = (a, b) => { const l = largo(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    // barrotes entre dos puntos; techo(t) da el alto a lo largo del paño
    const barrotes = (a, b, z0, techo, paso, rieles) => { const l = largo(a, b), d = dir(a, b), n = Math.max(2, Math.round(l / paso)); for (let i = 0; i <= n; i++) { const c = mezcla(a, b, i / n); obox(g, c[0], c[1], d[0], d[1], 0.36, 0.36, z0, techo(i / n) + 0.7, verde, verde2); }
      for (const z of rieles) barra(g, a, b, 0.42, z, z + 0.55, verde); for (let i = 0; i < n; i++) { const p = mezcla(a, b, i / n), q = mezcla(a, b, (i + 1) / n); tubo(g, [...p, techo(i / n)], [...q, techo((i + 1) / n)], 0.38, verde, 4); } };

    // ---- el frente: pilares de ladrillo cada 4 metros; el paño pegado a la entrada sube en curva hasta el pilar grande
    for (const [a, b] of REJAS) { const p = px(a), q = px(b), l = largo(p, q), d = dir(p, q), n = Math.round(l / 22); murete(p, q, 3); for (let i = 0; i < n; i++) { const s = mezcla(p, q, i / n), e = mezcla(p, q, (i + 1) / n); barrotes(s, e, 3.4, i ? () => 9 : t => 9 + 4.6 * (1 - t) ** 2.4, 2.75, [4.2]); pilar(e, d, 1.9, 9.6); } }
    // ---- la entrada: dos pilares con farol, la viga verde con el nombre de los dos lados y las hojas corredizas a medio abrir
    { const a = px(P(-MEDIA, 0)), b = px(P(MEDIA, 0)), d = dir(a, b), W = largo(a, b), Z0 = 13.2, Z1 = 19.6; for (const c of [a, b]) { pilar(c, d, 3.2, 15.4); prism8(g, c[0], c[1], 1, 16.3, 17.2, horm, horm); prism8(g, c[0], c[1], 1.9, 17.2, 19.6, luz, luz); prism8(g, c[0], c[1], 1.1, 19.6, 20.6, blanco, blanco); }
      const viga0 = mezcla(a, b, 3.6 / W), viga1 = mezcla(a, b, 1 - 3.6 / W), f = cara(viga0, viga1), H = Z1 - Z0; barra(g, viga0, viga1, 1.3, Z0, Z1, verde); for (const c of [viga0, viga1]) { obox(g, c[0], c[1], d[0], d[1], 0.9, 1.7, 0, Z1 + 1.6, verde, verde2); }
      const letrero = lienzo(f.W, H, ({ g: c, h, W: w }) => { c.fillStyle = '#1f6b48'; c.fillRect(0, 0, w, H); c.fillStyle = 'rgba(0,0,0,.2)'; for (const y of [H * 0.33, H * 0.66]) c.fillRect(0, y, w, 0.15); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, 0, w, 0.3);
        for (const [q, col] of [[c, '#f6f5ee'], [h, '#8a8a80']]) { q.fillStyle = col; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 4.6px Arial, sans-serif'; q.fillText('CASA SALESIANA PÍO XI', w / 2, 2.35, w - 6); q.font = '800 1.9px Arial, sans-serif'; q.fillText('OBRA DE DON BOSCO', w / 2, 5.3, w * 0.6); } });
      const gc = A.Geo(); for (const k of [f, cara(viga1, viga0)]) quad4(gc, k.P(0, Z0, 1.5), k.P(k.W, Z0, 1.5), k.P(k.W, Z1, 1.5), k.P(0, Z1, 1.5), [1, 1, 1]); sale.push({ g: gc, ...letrero });
      for (const s of [-1, 1]) { const c = px(P(s * (MEDIA - 0.35), 0.12)), e = px(P(s * (MEDIA - HOJA), 0.12)); barrotes(c, e, 0.6, () => 12.2, 2.5, [0.7, 4.6, 8.4]); for (const q of [c, e]) obox(g, q[0], q[1], d[0], d[1], 0.6, 0.6, 0, 12.8, verde, verde2); } }

    // ---- las otras tres calles: murete, postes de hormigón con la punta doblada hacia adentro y el tejido romboidal
    for (const [A0, B0] of ALAMBRE) { const a = px(A0), b = px(B0), l = largo(a, b), d = dir(a, b), o = [-d[1], d[0]], n = Math.round(l / 25), m = Math.round(l / 3.6), at = (i, z) => [...mezcla(a, b, i / m), z], h = 2.9; murete(a, b, 3);
      for (let i = 0; i <= n; i++) { const [x, y] = mezcla(a, b, i / n); obox(g, x, y, d[0], d[1], 0.85, 0.85, 3, 9.6, horm, mul(horm, 0.86)); tubo(g, [x, y, 9.4], [x + o[0] * 1.9, y + o[1] * 1.9, 11.8], 0.8, horm, 4); }
      const fino = (p, q) => { const w = 0.17; quad4(g, [p[0], p[1], p[2] - w], [q[0], q[1], q[2] - w], [q[0], q[1], q[2] + w], [p[0], p[1], p[2] + w], hilo); };
      for (let i = 0; i < m; i++) for (let f = 0; f < 2; f++) { const z = 3.5 + f * h; fino(at(i, z), at(i + 1, z + h)); fino(at(i, z + h), at(i + 1, z)); } tubo(g, at(0, 9.3), at(m, 9.3), 0.22, hilo, 4); }
    // ---- el portón del patio: pilares de hormigón con sombrero de ladrillo y las dos hojas verdes abiertas hacia adentro
    for (const s of [-1, 1]) { const c = px(S(s * MS, 0)), e = px(S(s * (MS + 0.1), 1.35)); obox(g, c[0], c[1], US[0], US[1], 2.1, 2.1, 0, 11.6, horm2, mul(horm2, 0.88)); obox(g, c[0], c[1], US[0], US[1], 2.7, 2.7, 11.6, 12.7, teja, mul(teja, 0.85)); barrotes(c, e, 0.6, () => 9.4, 2.5, [0.7, 5]); }

    // ---- el jardín: Don Bosco de blanco sobre su pedestal de ladrillo, las flores y los faroles de ladrillo quebrados
    { const [x, y] = px(BOSCO), c = Math.cos(eje), s = Math.sin(eje), rosca = (r0, r1, z0, z1, col, n = 12) => { const p = (i, r, z) => { const a = i / n * 6.28319; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; for (let i = 0; i < n; i++) { quad4(g, p(i, r0, z0), p(i + 1, r0, z0), p(i + 1, r1, z1), p(i, r1, z1), mul(col, 0.88 + 0.12 * Math.cos(i / n * 6.28319 + 0.8))); A.tri3(g, p(i, r1, z1), p(i + 1, r1, z1), [x, y, z1], col); } };
      prism8(g, x, y, 5.6, 0, 6.4, tapa, rgb('#a4543f')); prism8(g, x, y, 6, 6.4, 7.2, blanco, tapa); obox(g, x - c * 5.3, y - s * 5.3, c, s, 0.3, 2.4, 2, 5.4, rgb('#2c2a28'), rgb('#2c2a28')); // la placa mira a la entrada
      rosca(3.7, 2.7, 7.2, 14, blanco); rosca(3.5, 2, 14, 18.4, blanco); rosca(1.1, 1, 18.4, 19.2, blanco); rosca(1.2, 1.6, 19.2, 20.4, blanco); rosca(1.6, 0.8, 20.4, 21.9, blanco); tubo(g, [x - c * 2.6 - s * 2.4, y - s * 2.6 + c * 2.4, 14.8], [x - c * 3.6, y - s * 3.6, 15.6], 0.7, blanco, 5); tubo(g, [x - c * 2.6 + s * 2.4, y - s * 2.6 - c * 2.4, 14.8], [x - c * 3.6, y - s * 3.6, 15.6], 0.7, blanco, 5);
      for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 8.4 + azar(i, 4) * 9.4; if (Math.abs(Math.sin(a - eje)) * r < 6.4 && r > 9) continue; const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r, m = 1 + azar(i, 7) * 0.9; prism8(g, u, v, m, 0, 1.5 + m, rgb(['#3f7a34', '#4c8a3c', '#e0c23a', '#d8587a'][i % 4]), rgb('#3f7a34')); } }
    const rojo = rgb('#a9573f'); FAROLES.forEach((f, i) => { const [x, y] = px(f), k = i === 0 ? -1 : 1, d = [U[0] * k, U[1] * k], q = (o, z) => [x + d[0] * o, y + d[1] * o, z]; tubo(g, q(-1.6, 0), q(-1.6, 5.6), 0.95, rojo, 4); tubo(g, q(-1.6, 5.4), q(0, 7.8), 0.95, rojo, 4); tubo(g, q(0, 7.6), q(0, 11.8), 0.95, rojo, 4); prism8(g, x, y, 1.3, 11.8, 12.4, blanco, luz); prism8(g, x, y, 1.8, 12.4, 14.4, luz, luz); prism8(g, x, y, 1.1, 14.4, 15.1, luz, luz); });
    sale.push({ g: gl, ...muroLad }); return sale;
  };
})();
