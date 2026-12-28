// CHIPA CITY — Parroquia Nuestra Señora de la Merced (Buenos Aires y 25 de Mayo) y su convento, sobre las fotos y la satelital de Lau.
// La iglesia va por Buenos Aires; el convento cierra una U contra ella y en el medio queda el patio interno.
// Se carga después de plazas.js y se engancha a su ground() y su build3d(). Los cuerpos y techos son edificios (L.alta); acá se les
// suma el pórtico, la torre, los contrafuertes y los frentes dibujados.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !Z.build3d) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = (x, y) => [x + DX, y + DY - 909], P = MD.props, MPX = 10 / 3;
  const T = { BLOCK: 0, SIDE: 2, GRASS: 3, YARD: 11 };

  // ================================================================ planta
  // Marco propio, en px: s corre por 25 de Mayo hacia el este y o entra por Buenos Aires hacia el sur, desde la esquina de la iglesia.
  const A0 = N(1399.1, 1496.3), CU = 0.995, SU = 0.0995, t = (s, o) => [A0[0] + (CU * s - SU * o) / TS, A0[1] + (SU * s + CU * o) / TS];
  const caja = (s0, s1, o0, o1) => [t(s0, o0), t(s1, o0), t(s1, o1), t(s0, o1)];
  const W = 74, NAVE = 60, OP = 34, ON = 240, OA = 306, OS = 336; // ancho del frente; ancho de la nave; fin del pórtico, de la nave, del ábside y de la sacristía
  const GAL = 102, PE = 192, ESTE = 282, F0 = 10, F1 = 48, S0 = 206, S1 = 284; // galería, patio (de GAL a PE y de F1 a S0) y alas del convento
  const Z0 = 164, Z1 = 185; // el zaguán: por ahí se entra caminando desde 25 de Mayo al patio
  const HP = 62, HN = 56, HB = 46, HL = 30, HG = 20, HF = 30, HW = 22;         // altos: pórtico, nave, ábside, capillas, galería, frente y alas del convento

  // lo que traía el mapa: la iglesia, el convento en L y tres galpones sueltos
  for (const [x, y] of [[1399, 1510], [1418, 1505], [1405, 1507], [1404, 1517], [1413, 1517]]) L.remove.push(N(x, y));
  L.tiles.push([caja(0, ESTE, 0, OS + 10), T.GRASS, [T.BLOCK, T.YARD, 8]], [caja(W, ESTE + 6, -4, F0 + 6), T.SIDE, [T.GRASS, T.YARD]], [caja(-24, 8, -4, OS + 30), T.SIDE, [T.GRASS, T.YARD]]);
  L.sembrados.push(caja(-20, ESTE + 4, -4, OS + 26));

  const nave = 'Iglesia Nuestra Señora de la Merced', M = h => h / MPX, pared = '#e3ddd0', trim = '#f4f0e5', rojo = '#a9563f', oxido = '#94594a';
  const alto = (h, roof, mas) => ({ height: M(h), storey: M(h), wall: pared, trim, style: 'lisa', roof, ...mas });
  LM[nave] = alto(HN - 3, { shape: 'gable', color: '#98a2aa', rise: 11, tex: 'chapa' });
  LM['La Merced (pórtico)'] = alto(4.6, { shape: 'flat', color: '#cfc8b8', tex: 'losa' });
  LM['La Merced (ábside)'] = alto(HB, { shape: 'flat', color: rojo, tex: 'losa' });
  LM['La Merced (sacristía)'] = alto(26, { shape: 'flat', color: '#a5a7a6', tex: 'losa' });
  LM['La Merced (capillas)'] = alto(HL, { shape: 'flat', color: rojo, tex: 'losa' });
  LM['La Merced (galería)'] = alto(HG, { shape: 'flat', color: '#b05a42', tex: 'losa' });
  LM['Convento de la Merced'] = alto(HF, { shape: 'flat', color: '#c9c6bd', tex: 'losa' });
  LM['Convento de la Merced (ala)'] = alto(HW, { shape: 'gable', color: oxido, rise: 10, tex: 'chapa' });
  LM['Convento de la Merced (ala clara)'] = alto(HW, { shape: 'gable', color: '#c9bdb0', rise: 9, tex: 'chapa' });
  L.alta(nave, 5, caja(4, NAVE - 4, OP, ON)); L.walls.push([t(1, OP), t(1, ON)]); // más angosta que el muro dibujado, para que el alero no asome
  L.alta('La Merced (pórtico)', 1, caja(0, W, 8, OP));
  L.alta('La Merced (ábside)', 4, caja(0, W, ON, OA)); L.alta('La Merced (sacristía)', 2, caja(0, W, OA, OS));
  L.alta('La Merced (capillas)', 3, caja(NAVE, W, OP, ON)); L.alta('La Merced (galería)', 2, caja(W, GAL, F1, S0));
  const CURVA = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [W + 26 - Math.cos(a) * 22, F0 + 22 - Math.sin(a) * 22]; }); // la esquina redonda contra la iglesia
  L.alta('Convento de la Merced', 3, [...CURVA.map(p => t(...p)), t(Z0, F0), t(Z0, F1), t(W, F1), t(W, F0 + 22)]); L.alta('Convento de la Merced', 3, caja(Z1, ESTE, F0, F1));
  L.tiles.push([caja(Z0, Z1, F0 - 4, F1 + 4), T.SIDE, [T.BLOCK, T.GRASS]]); L.round.push([...t((Z0 + Z1) / 2, F0 + 4), 0.3]); // el mojón frena a los autos
  const ALAS = [[F1, 100, 0], [100, 152, 1], [152, S0, 0]]; for (const [a, b, k] of ALAS) L.alta(k ? 'Convento de la Merced (ala clara)' : 'Convento de la Merced (ala)', 2, caja(PE, ESTE, a, b));
  L.alta('Convento de la Merced (ala)', 2, caja(W, ESTE, S0, S1));

  // arboleda: el patio, más tupido contra la galería y el ala sur, y la huerta del fondo
  for (const [s, o, r, k] of [[112, 66, 2.6, 0], [111, 122, 2.2, 0], [156, 128, 2.4, 0], [153, 150, 2.6, 0], [113, 164, 2.2, 0], [130, 188, 2.8, 0], [162, 187, 2.4, 0], [181, 160, 2, 0], [184, 88, 2, 1],
    [98, 312, 4.6, 0], [128, 326, 4.2, 0], [160, 306, 3.6, 0], [186, 322, 4.6, 0], [212, 308, 4, 0]]) P.trees.push([...t(s, o), r, k]);
  L.lights.push([...t(W / 2, -4), 92, 1.6, 1.3, 0.85], [...t(147, 130), 60, 1.2, 1, 0.65]);

  // ================================================================ piso del patio: tierra y pasto ralo, sendero de losas y el aljibe
  const X = v => (v + 0.5) * TS, piso0 = Z.ground, C0 = t(140, 130);
  Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size); const cx = X(C0[0]) - ox, cy = X(C0[1]) - oy; if (cx < -160 || cy < -160 || cx > size + 160 || cy > size + 160) return;
    g.save(); g.translate(X(A0[0]) - ox, X(A0[1]) - oy); g.transform(CU, SU, -SU, CU, 0, 0); 
    g.fillStyle = '#a89f8d'; g.fillRect(Z0 - 1, F0 - 3, Z1 - Z0 + 2, F1 - F0 + 4); g.strokeStyle = 'rgba(80,70,55,.4)'; g.lineWidth = 0.5; for (let o = F0 - 3; o < F1; o += 5) for (let i = 0; i < 3; i++) g.strokeRect(Z0 + i * 7, o, 7, 5);
    g.beginPath(); g.rect(GAL, F1, PE - GAL, S0 - F1); g.clip();
    let k = 11; const az = () => (k = k * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { g.fillStyle = ['rgba(150,128,84,.2)', 'rgba(120,112,60,.2)', 'rgba(166,140,96,.18)'][i % 3]; g.beginPath(); g.ellipse(GAL + az() * 90, F1 + az() * 158, 5 + az() * 13, 4 + az() * 9, az() * 3, 0, 7); g.fill(); }
    g.fillStyle = '#b9b09e'; g.fillRect(GAL, F1, 7, 158); g.fillRect(PE - 7, F1, 7, 158); g.fillRect(GAL, F1, 90, 7); g.fillRect(GAL, S0 - 7, 90, 7);
    g.strokeStyle = 'rgba(80,70,55,.35)'; g.lineWidth = 0.5; for (let o = F1; o < S0; o += 6) { g.strokeRect(GAL, o, 7, 6); g.strokeRect(PE - 7, o, 7, 6); } for (let s = GAL; s < PE; s += 6) { g.strokeRect(s, F1, 6, 7); g.strokeRect(s, S0 - 7, 6, 7); }
    g.fillStyle = '#c4bca9'; for (let i = 0; i < 9; i++) g.fillRect(143 + (i % 2) * 1.6, F1 + 10 + i * 5, 7, 3.8);
    g.restore();
  };
  const ALJ = [147, 102]; L.round.push([...t(...ALJ), 0.55]); { const o = Array.from({ length: 9 }, (_, i) => t(ALJ[0] + Math.cos(i * Math.PI / 4) * 6, ALJ[1] + Math.sin(i * Math.PI / 4) * 6)); L.walls.push(o); }

  // ================================================================ frentes dibujados
  const p = '#e3ddd0', cl = '#f4f0e5', som = 'rgba(70,60,40,.24)', gris = '#a7a39a', vid = '#35414a';
  // costado sobre Buenos Aires: arcos ciegos altos entre pilastras, cornisa y, arriba, el ático de ventanas chicas
  const costado = (n, atico) => d => {
    const { W, H } = d, paso = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 5, gris); d.R(0, W, 5, 6, cl);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * paso; d.arco(s, 5.6, 7, 35.6, cl); d.arco(s, 4.6, 7, 34.4, '#cfc7b6'); d.vent(s, 2.7, 17, 31, { arco: 1, marco: cl, m: 0.7, hoja: vid }); d.R(s - 3.6, s + 3.6, 15, 16.4, cl); if (atico) d.vent(s, 2.3, 45.4, 50.6, { marco: cl, m: 0.7, hoja: vid }); }
    for (let i = 0; i <= n; i++) { const s = Math.min(W - 1.3, Math.max(1.3, i * paso)); d.pilastra(s, 1.2, 6, 38, cl, som); if (atico) d.pilastra(s, 1, 43, 52, cl, som); }
    d.R(0, W, 38, 42.6, cl); d.R(0, W, 37.4, 38, som); d.R(0, W, 40, 40.4, som); if (atico) d.cornisa(H - 3, cl, 1.6); else d.R(0, W, H - 1, H, cl);
  };
  const claraboyas = n => d => { const { W, H } = d; d.R(0, W, 0, H, p); for (let i = 0; i < n; i++) { const s = (i + 0.5) * W / n; d.vent(s, 3, 6, 18, { arco: 1, marco: cl, hoja: vid }); } d.cornisa(H - 3, cl, 1.6); };
  // galería del convento hacia el patio: arcos sobre pilares, con la sombra adentro
  const arcada = n => d => { const { W, H } = d, q = W / n; d.R(0, W, 0, H, p); for (let i = 0; i < n; i++) { const s = (i + 0.5) * q, w = q / 2 - 1.7; d.arco(s, w + 0.8, 0, H - 4, cl); d.vent(s, w, 0, H - 5, { arco: 1, hoja: '#5a5146', ciega: 1 }); d.R(s - 1.6, s + 1.6, 0, 8.6, '#6a3f2a'); } d.R(0, W, H - 2.4, H, cl); d.R(0, W, H - 3, H - 2.4, som); };
  const lisoConVentanas = n => d => { const { W, H } = d, q = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 2.4, gris); for (let i = 0; i < n; i++) d.vent((i + 0.5) * q, 2.3, 7, 15.6, { marco: cl, m: 0.8, hoja: vid }); d.R(0, W, H - 2, H, cl); };
  // convento, sobre 25 de Mayo: ventanas altas entre pilastras
  const convento = n => d => {
    const { W, H } = d, q = W / n; d.R(0, W, 0, H, p); d.R(0, W, 0, 4.6, '#c4bdad'); d.R(0, W, 4.6, 5.4, cl);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * q; d.vent(s, 2.7, 8, 18.6, { marco: cl, m: 0.9, hoja: vid }); d.R(s - 4.2, s + 4.2, 20, 21, cl); d.R(s - 4.2, s + 4.2, 19.5, 20, som); d.R(s - 3.8, s + 3.8, 6.2, 7.2, cl); }
    for (let i = 0; i <= n; i++) d.pilastra(Math.min(W - 1.2, Math.max(1.2, i * q)), 1.1, 5.4, 23.4, cl, som); d.R(0, W, 23.4, 25, cl); d.cornisa(26.4, cl, 1.6);
  };
  const reloj = d => { const { g, W, H } = d, r = W / 2; for (const [k, c] of [[1, cl], [0.86, '#2f8f8c'], [0.6, '#dfe9e4'], [0.52, '#2f8f8c']]) { g.fillStyle = c; g.beginPath(); g.arc(r, H / 2, r * k, 0, 7); g.fill(); }
    g.strokeStyle = '#f6f2e2'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = i % 3 ? 0.4 : 0.8; g.beginPath(); g.moveTo(r + Math.cos(a) * r * 0.64, H / 2 + Math.sin(a) * r * 0.64); g.lineTo(r + Math.cos(a) * r * 0.82, H / 2 + Math.sin(a) * r * 0.82); g.stroke(); }
    g.strokeStyle = '#16201f'; g.lineCap = 'round'; for (const [a, l, w] of [[-2.2, 0.42, 1], [0.9, 0.7, 0.6]]) { g.lineWidth = w; g.beginPath(); g.moveTo(r, H / 2); g.lineTo(r + Math.cos(a) * r * l, H / 2 + Math.sin(a) * r * l); g.stroke(); } };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), { rgb, mul, quad4, tri3, obox } = A, { tubo, cil, bola, torneado, cara, baranda, timpano, figura, nueva } = Z.kit, m = nueva();
    const cr = rgb('#e3ddd0'), bl = rgb('#f4f0e5'), pied = rgb('#85837f'), osc = rgb('#3b352d'), hi = rgb('#22282a'), Q = (s, o, z) => { const q = t(s, o); return [X(q[0]), X(q[1]), z]; };
    const B = (s0, s1, o0, o1, z0, z1, col = cr, tapa) => { const c = Q((s0 + s1) / 2, (o0 + o1) / 2, 0); obox(m, c[0], c[1], CU, SU, Math.abs(s1 - s0) / 2, Math.abs(o1 - o0) / 2, z0, z1, tapa || col, mul(col, 0.93)); };
    const col = (s, o, r, z0, z1) => { const [x, y] = Q(s, o); torneado(m, x, y, [[r * 1.45, z0], [r * 1.45, z0 + 1], [r * 1.1, z0 + 2], [r, z0 + 3], [r * 0.86, z1 - 5.6], [r * 1.05, z1 - 5.2], [r * 1.1, z1 - 3.4], [r * 1.5, z1 - 1]], bl, 12); B(s - r * 1.55, s + r * 1.55, o - r * 1.55, o + r * 1.55, z1 - 1, z1, bl); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; bola(m, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, z1 - 2.6 - (i % 2) * 1.2, r * 0.3, mul(bl, 0.95)); } };
    // muro con un arco abierto. R(e, f, z): e a lo largo del muro, f en su espesor (0 a g)
    const arco = (R, e0, e1, g, z0, z1, c, w, zt) => { const zr = zt - w, n = 10, pt = i => { const a = Math.PI * i / n; return [c - Math.cos(a) * w, zr + Math.sin(a) * w]; };
      for (const f of [0, g]) { quad4(m, R(e0, f, z0), R(c - w, f, z0), R(c - w, f, z1), R(e0, f, z1), cr); quad4(m, R(c + w, f, z0), R(e1, f, z0), R(e1, f, z1), R(c + w, f, z1), cr); for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1); quad4(m, R(a[0], f, a[1]), R(b[0], f, b[1]), R(b[0], f, z1), R(a[0], f, z1), cr); } }
      for (const e of [c - w, c + w]) quad4(m, R(e, 0, z0), R(e, g, z0), R(e, g, zr), R(e, 0, zr), mul(cr, 0.86)); for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1); quad4(m, R(a[0], 0, a[1]), R(b[0], 0, b[1]), R(b[0], g, b[1]), R(a[0], g, a[1]), mul(cr, 0.84));
        const k = 1.16, a2 = [c + (a[0] - c) * k, zr + (a[1] - zr) * k], b2 = [c + (b[0] - c) * k, zr + (b[1] - zr) * k]; quad4(m, R(a[0], -0.5, a[1]), R(b[0], -0.5, b[1]), R(b2[0], -0.5, b2[1]), R(a2[0], -0.5, a2[1]), bl); } };
    const reja = (R, c, w, z0, z1) => { for (let e = -w + 0.8; e < w; e += 1.6) tubo(m, R(c + e, 2, z0), R(c + e, 2, z1 + (1 - Math.abs(e) / w) * 2.4), 0.22, 0.22, hi, 4); for (const z of [z0 + 1, z1 - 1]) tubo(m, R(c - w, 2, z), R(c + w, 2, z), 0.3, 0.3, hi, 4); };

    // ---------------------------------------------------------------- pórtico: tres arcos con reja entre columnas gigantes, y las dos caras laterales
    const ZP = 4.6, EJES = [14.5, 37, 59.5], COLS = [3.6, 25.4, 48.6, 70.4], FR = (e, f, z) => Q(e, 8 + f, z), OE = (e, f, z) => Q(f, e, z), ES = (e, f, z) => Q(W - f, e, z);
    for (const [i, c] of EJES.entries()) { const cen = i === 1; arco(FR, [0, 25.4, 48.6][i], [25.4, 48.6, W][i], 5, ZP, 50, c, cen ? 6.8 : 6, cen ? 34.6 : 31.4); reja(FR, c, cen ? 6.8 : 6, ZP, 17); }
    arco(OE, 8, OP, 5, ZP, 50, 22, 5.4, 30); reja(OE, 22, 5.4, ZP, 17); arco(ES, 8, OP, 5, ZP, 50, 22, 5.4, 30);
    B(0, W, OP - 3, OP, ZP, 50, mul(cr, 0.9)); for (const c of EJES) { B(c - 4.4, c + 4.4, OP - 3.6, OP - 3, ZP, 22, rgb('#5a3320')); B(c - 5.4, c + 5.4, OP - 3.5, OP - 3, 22, 24, bl); } B(4, W - 4, 12, OP - 2, 44, 50, mul(cr, 0.9)); // puertas y cielorraso
    for (let k = 0; k < 4; k++) B(4, W - 4, -4 + k * 3, 9, 0, 1.15 * (k + 1), rgb('#c9c5bb')); // escalinata, entre los pedestales de piedra
    for (const s of COLS) { B(s - 4.4, s + 4.4, -1.6, 8.4, 0, 11.6, pied); B(s - 4.8, s + 4.8, -2, 8.4, 11.6, 13, mul(pied, 1.12)); col(s, 3.6, 2.7, 13, 50); B(s - 3, s + 3, 7, 8.4, 13, 50, bl); }
    for (const s of [-1, W + 1]) for (const o of [11, OP - 3]) { B(s - 1.4, s + 1.4, o - 3, o + 3, 0, 13, pied); B(s - 0.8, s + 0.8, o - 2.2, o + 2.2, 13, 46, bl); B(s - 1.4, s + 1.4, o - 2.9, o + 2.9, 46, 50, bl); }
    // óculo del medio, y nichos con santos a los costados y sobre las caras laterales
    { const o = 8, disco = (r, f, c) => tubo(m, Q(37, o, 41.6), Q(37, o - f, 41.6), r, r, c, 18); disco(5.2, 0.8, bl); disco(3.9, 1, rgb('#3d4a52')); for (const a of [0, 1.05, 2.1]) tubo(m, Q(37 - Math.cos(a) * 3.8, o - 1.2, 41.6 - Math.sin(a) * 3.8), Q(37 + Math.cos(a) * 3.8, o - 1.2, 41.6 + Math.sin(a) * 3.8), 0.3, 0.3, bl, 4); }
    const nicho = (R, c) => { const zr = 43.6, n = 8, w = 3; for (const [k, f, tono] of [[1.32, -0.5, bl], [1, -0.7, mul(cr, 0.62)]]) { quad4(m, R(c - w * k, f, 34), R(c + w * k, f, 34), R(c + w * k, f, zr), R(c - w * k, f, zr), tono); for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n; tri3(m, R(c, f, zr), R(c - Math.cos(a) * w * k, f, zr + Math.sin(a) * w * k), R(c - Math.cos(b) * w * k, f, zr + Math.sin(b) * w * k), tono); } } };
    const santo = (q, z, h, a) => { const [x, y] = q, g = rgb('#d8d1c0'); torneado(m, x, y, [[h * 0.2, z], [h * 0.17, z + h * 0.3], [h * 0.13, z + h * 0.55]], mul(g, 0.94), 8); figura(m, x, y, z, h, g, a); };
    for (const c of [EJES[0], EJES[2]]) { nicho(FR, c); B(c - 4, c + 4, 5.4, 8, 32.6, 34, bl); santo(Q(c, 6.4), 34, 10.4, -1.47); } for (const [R, s, a] of [[OE, -1, 3.24], [ES, W + 1, 0.1]]) { nicho(R, 22); santo(Q(s, 22), 34, 10.4, a); B(s - 1.4, s + 1.4, 18, 26, 32.6, 34, bl); }
    // cornisamento, frontis del cuerpo central y balaustrada con sus pedestales
    B(0, W, 8, OP, 50, HP, cr, rgb('#c4bcac')); B(-1, W + 1, 0.4, OP, 50, 52.4, bl); B(-0.4, W + 0.4, 1.2, OP, 52.4, 57, cr); B(-2.4, W + 2.4, -1.6, OP + 1, 57, 58.6, bl); B(-3.4, W + 3.4, -2.8, OP + 1.4, 58.6, 60.4, bl); for (let s = 0; s < W; s += 2.6) B(s, s + 1.3, -1, 1, 55.8, 57, bl);
    B(21, 53, -3.4, 8, 50, 60.4, bl); { const F = (s, o, z) => Q(s, o, z), z = 60.4, a = 20, b = 54, h = 9.4; for (const [o, k, c] of [[-4.6, 0, bl], [-4.8, 3.4, mul(cr, 0.9)]]) tri3(m, F(a + k * 1.6, o, z + (k ? 1.2 : 0)), F(b - k * 1.6, o, z + (k ? 1.2 : 0)), F(37, o, z + h - k * 0.5), c); for (const [x, y] of [[a, 37], [b, 37]]) { const e = x < 37 ? -1.6 : 1.6; quad4(m, F(x + e, -5.6, z), F(x + e, 12, z), F(y, 12, z + h + 1), F(y, -5.6, z + h + 1), bl); quad4(m, F(x + e, -5.6, z), F(y, -5.6, z + h + 1), F(y, -5.6, z + h - 0.6), F(x, -5.6, z - 0.4), mul(bl, 0.94)); } }
    { const f = cara(t(W, 2), t(0, 2)), o = cara(t(1, 2), t(1, OP)), e = cara(t(W - 1, OP), t(W - 1, 2)); baranda(m, f, 7, 19, 0, 60.4, 67, bl); baranda(m, f, W - 19, W - 7, 0, 60.4, 67, bl); for (const q of [o, e]) baranda(m, q, 4, q.W - 4, 0, 60.4, 67, bl); }
    for (const [s, o] of [[3.6, 3.6], [W - 3.6, 3.6], [3.6, OP - 2], [W - 3.6, OP - 2]]) { B(s - 3.6, s + 3.6, o - 3.6, o + 3.6, 60.4, 67.4, cr); B(s - 4.2, s + 4.2, o - 4.2, o + 4.2, 67.4, 69, bl); if (o < 9) santo(Q(s, o), 69, 15, -1.47); }

    // ---------------------------------------------------------------- torre: cuerpo del reloj, campanario abierto y aguja con la cruz
    const TC = [37, 22], cubo = (r, z0, z1, c = cr) => B(TC[0] - r, TC[0] + r, TC[1] - r, TC[1] + r, z0, z1, c), LADOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    cubo(15, HP - 4, 92); cubo(15.8, 70, 71.4, bl); cubo(16.2, 91, 92.6, bl); cubo(17.4, 92.6, 94.4, bl); cubo(13.8, 94.4, 97.4, cr);
    for (const [a, b] of LADOS) { const R = (e, f, z) => Q(TC[0] + a * f - b * e, TC[1] + b * f + a * e, z), bar = (e0, e1, f0, f1, z0, z1, c) => { const u = R(e0, f0, 0), v = R(e1, f1, 0), w = Math.abs(a) ? [f1 - f0, e1 - e0] : [e1 - e0, f1 - f0]; obox(m, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2, CU, SU, Math.abs(w[0]) / 2, Math.abs(w[1]) / 2, z0, z1, c, mul(c, 0.93)); };
      for (const e of [-12.8, 12.8]) bar(e - 1.8, e + 1.8, 14.8, 15.8, 71.4, 91, bl);
      const i = TC[0] + a * 15 + b * 8, j = TC[1] + b * 15 - a * 8, k = TC[0] + a * 15 - b * 8, l = TC[1] + b * 15 + a * 8; cara(t(k, l), t(i, j)).lamina(16, d => { d.R(0, d.W, 0, d.H, p); reloj(d); }, 0, 16, 0.5);
      // la lámina arranca en el piso: se sube a la altura del reloj
      { const g = sale[sale.length - 1].g; for (let n = 2; n < g.pos.length; n += 3) g.pos[n] += 73.4; }
      arco((e, f, z) => R(e, 12.4 - f, z), -12.4, 12.4, 3, 97.4, 121, 0, 5.2, 115.4); for (const e of [-10, 10]) bar(e - 1.7, e + 1.7, 12.4, 13.3, 97.4, 120, bl); for (let n = -4; n <= 4; n += 2) tubo(m, R(n, 11.6, 97.4), R(n, 11.6, 102), 0.35, 0.35, bl, 5); tubo(m, R(-5.2, 11.6, 102.2), R(5.2, 11.6, 102.2), 0.55, 0.55, bl, 5); }
    { const [x, y] = Q(...TC); torneado(m, x, y, [[4.2, 104], [3.4, 106], [2.6, 110], [1.2, 112]], rgb('#8a7440'), 10); cil(m, x, y, 0.4, 0.4, 112, 119, hi, 5); }
    cubo(11.6, 119, 121, mul(cr, 0.8)); cubo(13.6, 120.4, 122, bl); cubo(14.8, 122, 123.8, bl); for (const a of [-1, 1]) for (const b of [-1, 1]) { const [x, y] = Q(TC[0] + a * 11.6, TC[1] + b * 11.6); torneado(m, x, y, [[1.6, 123.8], [1.6, 125.6], [0.8, 126.4], [1.5, 128.6], [0.2, 132]], bl, 7); }
    { const [x, y] = Q(...TC), pz = rgb('#a9a79f'); torneado(m, x, y, [[10.4, 123.8], [10.4, 128], [11.2, 129], [11.2, 130]], cr, 8); torneado(m, x, y, [[10, 130], [6.2, 141], [1.1, 158]], pz, 8); bola(m, x, y, 159, 1.6, bl); cil(m, x, y, 0.45, 0.45, 160, 171, hi, 5); B(TC[0] - 3.2, TC[0] + 3.2, TC[1] - 0.45, TC[1] + 0.45, 166.4, 167.4, hi); }

    // ---------------------------------------------------------------- nave: los costados, las capillas con sus contrafuertes y el ábside
    const NB = 12, PB = (ON - OP) / NB, oe = cara(t(0, OP), t(0, ON)), ob = cara(t(0, ON), t(0, OA));
    oe.lamina(HN, costado(NB, 1)); ob.lamina(HB, costado(4, 0)); for (const [f, n, h] of [[oe, NB, HN], [ob, 4, HB]]) { f.caja(m, 0, f.W, 0, 1, 0, 5, rgb('#b3aea3')); f.caja(m, 0, f.W, 0, 1.6, 38.4, 40, bl); f.caja(m, 0, f.W, 0, 2.4, 40.6, 42.4, bl); for (let i = 0; i <= n; i++) { const s = Math.min(f.W - 1.4, Math.max(1.4, i * f.W / n)); f.caja(m, s - 1.2, s + 1.2, 0, 1.2, 5, 38, bl); } if (h === HN) { f.caja(m, 0, f.W, -3, 1, h - 5, h - 1, cr); f.caja(m, 0, f.W, -3, 2.4, h - 2, h + 1, bl); } }
    const ee = cara(t(NAVE, ON), t(NAVE, OP)); { ee.lamina(HN - HL, claraboyas(8)); const g = sale[sale.length - 1].g; for (let n = 2; n < g.pos.length; n += 3) g.pos[n] += HL; } ee.caja(m, 0, ee.W, -3, 2, HN - 2, HN + 1, bl);
    for (let i = 0; i <= 8; i++) { const o = OP + 1.4 + (ON - OP - 2.8) * i / 8, w = 1.4; for (const k of [-w, w]) quad4(m, Q(NAVE, o + k, HL), Q(W + 2, o + k, HL), Q(W + 2, o + k, HL + 5), Q(NAVE, o + k, HN - 6), mul(bl, k > 0 ? 0.96 : 0.9)); quad4(m, Q(NAVE, o - w, HN - 6), Q(NAVE, o + w, HN - 6), Q(W + 2, o + w, HL + 5), Q(W + 2, o - w, HL + 5), bl); B(W - 1, W + 2.4, o - 1.8, o + 1.8, HG, HL + 6.4, bl); }
    { const f = cara(t(W, S0), t(W, F1)); f.caja(m, 0, f.W, -1.6, 1, HL - 1, HL + 2.6, bl); }
    { const n = 9, sc = 33, pt = (i, r, z) => { const a = Math.PI * i / n; return Q(sc - Math.cos(a) * 28 * r, ON + 3 + Math.sin(a) * 50 * r, z); }, ap = Q(sc, ON - 1, HN + 11), bco = rgb('#efeee8'); // techo blanco en abanico: nace en la cumbrera y cae hacia el sur
      for (let i = 0; i < n; i++) { quad4(m, pt(i, 1, HB), pt(i + 1, 1, HB), pt(i + 1, 1, HB + 7), pt(i, 1, HB + 7), cr); quad4(m, pt(i, 1.05, HB + 6), pt(i + 1, 1.05, HB + 6), pt(i + 1, 1.05, HB + 7.6), pt(i, 1.05, HB + 7.6), bl); tri3(m, pt(i, 1.05, HB + 7.6), pt(i + 1, 1.05, HB + 7.6), ap, mul(bco, i % 2 ? 1 : 0.93)); tubo(m, pt(i, 1.05, HB + 7.8), ap, 0.5, 0.3, mul(bl, 0.88), 4); } tubo(m, pt(n, 1.05, HB + 7.8), ap, 0.5, 0.3, mul(bl, 0.88), 4); }
    cara(t(0, OA), t(0, OS)).lamina(26, lisoConVentanas(2)); cara(t(0, OS), t(W, OS)).lamina(26, lisoConVentanas(4)); cara(t(W, OS), t(W, S1)).lamina(26, lisoConVentanas(3)); { const f = cara(t(0, OA), t(W, OA)); f.lamina(HB, d => { d.R(0, d.W, 0, d.H, p); for (const k of [0.2, 0.5, 0.8]) d.vent(k * d.W, 2.8, 30, 41, { arco: 1, marco: cl, hoja: vid }); }); f.caja(m, 0, f.W, 0, 1.6, HB - 2, HB, bl); }

    // ---------------------------------------------------------------- convento: frente a 25 de Mayo, patio con galería y fondo a la huerta
    for (const [a, b, n] of [[ESTE, Z1, 6], [Z0, W + 26, 4]]) { const f = cara(t(a, F0), t(b, F0)); f.lamina(HF, convento(n)); f.caja(m, 0, f.W, 0, 2.2, 26.4, 28, bl); f.caja(m, 0, f.W, 0, 0.9, 0, 4.6, rgb('#cbc4b4')); for (let i = 0; i <= n; i++) { const s = Math.min(f.W - 1.4, Math.max(1.4, i * f.W / n)); f.caja(m, s - 1.1, s + 1.1, 0, 1, 4.6, 26, bl); } }
    { const f = cara(t(Z1, F0), t(Z0, F0)), a = Z1 - Z0, c = a / 2; arco((e, h, z) => Q(Z0 + e, F0 - 1 + h, z), 0, a, 4, 0, 25, c, 7.6, 21.4); arco((e, h, z) => Q(Z0 + e, F1 + 0.6 - h, z), 0, a, 3, 0, 24, c, 7.6, 21.4); B(Z0, Z1, F0, F1, 23, HF, cr, rgb('#c9c6bd')); // portal con frontis curvo y el techo del zaguán
      f.caja(m, c - 11, c + 11, -4, 2.4, 25, HF + 6, cr); f.caja(m, c - 11.6, c + 11.6, -4, 3, 25, 26.6, bl); timpano(m, f, c, 11.6, -3.6, 3, HF + 6, 4.6, bl); timpano(m, f, c, 8.2, 3, 3.3, HF + 6.4, 2.8, mul(cr, 0.9)); for (const s of [Z0 + 0.7, Z1 - 0.7]) B(s - 0.4, s + 0.4, F0 + 3.4, F0 + 9, 0, 17, rgb('#5a3320')); }
    for (let i = 0; i < 5; i++) { const f = cara(t(...CURVA[i + 1]), t(...CURVA[i])); f.caja(m, -0.3, f.W + 0.3, 0, 2.2, 26.4, 28, bl); f.caja(m, -0.1, f.W + 0.1, 0, 0.9, 0, 4.6, rgb('#d3ccbc')); if (i % 2 === 0) { f.caja(m, f.W / 2 - 2.6, f.W / 2 + 2.6, 0, 0.5, 7, 20, bl); f.caja(m, f.W / 2 - 1.8, f.W / 2 + 1.8, 0, 0.7, 8, 19, rgb(vid)); } }
    for (const [a, b, h, n] of [[[GAL, S0], [GAL, F1], HG, 12], [[GAL, F1], [Z0, F1], HF, 5], [[Z1, F1], [PE, F1], HF, 1], [[PE, S0], [GAL, S0], HW, 7], [[PE, F1], [PE, S0], HW, 12]]) { const f = cara(t(...a), t(...b)); f.lamina(h, arcada(n)); f.caja(m, 0, f.W, 0, 1.6, h - 1.4, h + (h === HG ? 2.4 : 0), bl); for (let i = 0; i <= n; i++) { const s = Math.min(f.W - 1.2, Math.max(1.2, i * f.W / n)); f.caja(m, s - 1.1, s + 1.1, 0, 1.4, 0, h - 1.4, bl); } }
    cara(t(W, S1), t(ESTE, S1)).lamina(HW, lisoConVentanas(12)); cara(t(ESTE, S1), t(ESTE, F1)).lamina(HW, lisoConVentanas(12));
    // el aljibe del patio
    { const [x, y] = Q(...ALJ); torneado(m, x, y, [[6.2, 0], [6.2, 1.2], [4.6, 1.6], [4.6, 6], [5.2, 6.4], [5.2, 7.4]], bl, 12); cil(m, x, y, 3.8, 3.8, 7.3, 7.6, osc, 12); for (const k of [-4.4, 4.4]) tubo(m, Q(ALJ[0] + k, ALJ[1], 7), Q(ALJ[0] + k * 0.7, ALJ[1], 17), 0.4, 0.4, hi, 5); tubo(m, Q(ALJ[0] - 3.1, ALJ[1], 17), Q(ALJ[0] + 3.1, ALJ[1], 17), 0.45, 0.45, hi, 5); }
    // pretiles lisos en los techos planos
    const pretil = (q, h, a) => q.forEach((b, i) => { const c = q[(i + 1) % q.length], f = cara(t(...c), t(...b)); f.caja(m, -0.4, f.W + 0.4, -2, 0.6, h - 0.6, h + a, cr); f.caja(m, -0.8, f.W + 0.8, -2.4, 1.2, h + a, h + a + 0.9, bl); });
    pretil([[0, ON], [W, ON], [W, OA], [0, OA]], HB, 3.4); pretil([[0, OA], [W, OA], [W, OS], [0, OS]], 26, 2); pretil([...CURVA, [Z0, F0], [Z1, F0], [ESTE, F0], [ESTE, F1], [W, F1], [W, F0 + 22]], HF, 3.4);
    return sale;
  };
})();
