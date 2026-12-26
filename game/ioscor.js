// CHIPA CITY — el complejo del IOSCor (Carrillo, Niveyro, Lavalle y Blas de la Vega): la base con parasoles verticales, que adentro es
// cochera, y las tres torres. La del auditorio va envuelta en lamas grises con un ventanal en la esquina; las otras dos son de vidrio
// azul y llevan los carteles IOSCOR e IPS. Hecho sobre la satelital y las fotos de Lau. Se engancha a PLAZAS como centro.js.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !window.KIT3D) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = (x, y) => [x + DX, y + DY - 909], X = t => (t + 0.5) * TS, px = p => [X(p[0]), X(p[1])], P = MD.props, T = { BLOCK: 0, SIDE: 2, GRASS: 3, OSMB: 8, YARD: 11 };
  // la manzana: b(s, t) con s de oeste a este (0 a 1) y t de Carrillo a Lavalle (0 a 1)
  const Q = [N(1101.2, 2048.7), N(1151.5, 2055.4), N(1148.8, 2079.9), N(1098.7, 2072.1)], me = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], b = (s, t) => me(me(Q[0], Q[1], s), me(Q[3], Q[2], s), t);
  const R = (s0, s1, t0, t1) => [b(s0, t0), b(s1, t0), b(s1, t1), b(s0, t1)];
  const ALTO = 8, ZB = ALTO * 10 / 3, SUR = 0.94, BASE = [b(0.29, 0.27), b(0.41, 0.27), b(0.41, 0.03), b(0.985, 0.03), b(0.985, SUR), b(0.29, SUR)]; // la base deja la plaza seca en la esquina noroeste
  const TORRES = { auditorio: [0.015, 0.29, 0.44, SUR + 0.015, 38], ioscor: [0.45, 0.64, 0.4, SUR - 0.03, 33], ips: [0.735, 0.925, 0.4, SUR - 0.03, 33] };
  for (const p of [[1130, 2054], [1105, 2068], [1124, 2070], [1142, 2073]]) L.remove.push(N(...p)); // el podio y las torres que venían del mapa
  const liso = (height, color) => ({ height, storey: height, wall: '#8d9296', trim: '#a4a9ac', style: 'lisa', roof: { shape: 'flat', color } });
  LM['IOSCor (base)'] = liso(ALTO, '#7f8488'); LM['IOSCor (torre auditorio)'] = liso(38, '#a59c90'); LM['IOSCor (torre IOSCor)'] = liso(33, '#a59c90'); LM['IOSCor (torre IPS)'] = liso(33, '#a59c90');
  L.alta('IOSCor (base)', 2, BASE); const pl = ([s0, s1, t0, t1]) => R(s0, s1, t0, t1); L.alta('IOSCor (torre auditorio)', 12, pl(TORRES.auditorio)); L.alta('IOSCor (torre IOSCor)', 11, pl(TORRES.ioscor)); L.alta('IOSCor (torre IPS)', 11, pl(TORRES.ips));
  // veredas anchas de baldosa clara, el cantero con palmeras sobre Lavalle y la plaza seca de Carrillo y Blas de la Vega
  const SUELO = [T.BLOCK, T.OSMB, T.GRASS, T.YARD]; L.tiles.push([R(-0.03, 1.03, -0.06, 1.05), T.SIDE, SUELO]);
  L.sembrados.push(R(-0.06, 1.05, -0.1, 1.1));
  const CANTERO = [0.05, 0.27, 0.12, 0.27], PALMAS = [0.4, 0.47, 0.54, 0.61, 0.68, 0.75, 0.82, 0.89].map(s => b(s, 0.985)), ARBOLES = [[0.09, 0.2, 3], [0.15, 0.18, 3.4], [0.22, 0.2, 3.2], [0.34, 0.12, 3], [-0.012, 0.3, 2.8], [-0.012, 0.52, 2.8], [-0.012, 0.74, 2.8]];
  for (const p of PALMAS) P.trees.push([...p, 2, 1, 1]); for (const [s, t, r] of ARBOLES) P.trees.push([...b(s, t), r, 0, 1]);
  { const c = R(CANTERO[0], CANTERO[1], CANTERO[2], CANTERO[3]); L.walls.push([...c, c[0]]); L.walls.push([b(0.33, 0.09), b(0.35, 0.09)]); }
  L.lights.push([...b(0.16, 0.34), 90, 1.25, 1.35, 1.45], [...b(0.12, 1.0), 90, 1.5, 1.25, 0.85], [...b(0.55, 1.0), 96, 1.1, 1.25, 1.45], [...b(0.83, 1.0), 96, 1.1, 1.25, 1.45], [...b(1.02, 0.5), 80, 1.1, 1.2, 1.3]);

  // ---- dibujos
  const emblema = (g, x, y) => { g.lineWidth = 1.3; g.beginPath(); g.arc(x - 12.6, y, 5.6, 0, 7); g.stroke(); for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x - 12.6 + k * 1.7, y - 0.3, 1.3, 3.4, k * 0.5, 0, 7); g.fill(); } }; // el logo, un sello redondo con dos hojas
  // vidrio espejado: cielo reflejado, montantes finos y una línea doble por piso; de noche quedan módulos prendidos
  function vidrio(sem, o = {}) { return ({ g, h, W, H, R, LUZ }) => {
    const az = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + sem * 17.3) * 43758.5453; return v - Math.floor(v); }, f = g.createLinearGradient(0, 0, W * 0.25, H); [[0, '#8fb4dc'], [0.35, '#6d97c8'], [0.62, '#86a9d2'], [0.8, '#4d739f'], [1, '#2f4c70']].forEach(([k, c]) => f.addColorStop(k, c)); g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = az(i, 1) * W, y = az(i, 2) * H * 0.85, r = 8 + az(i, 3) * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(236,243,250,.34)' : 'rgba(30,58,98,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(0, y * 0.55); g.scale(1, 0.45); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
    const PISO = 11.67, mod = 3.9, n = Math.round(W / mod), p = W / n, pisos = Math.round(H / PISO);
    for (let k = 0; k < pisos; k++) for (let i = 0; i < n; i++) { const a = az(i, k + 7); if (a > 0.72) R(i * p, (i + 1) * p, k * PISO, (k + 1) * PISO, a > 0.88 ? 'rgba(20,40,72,.2)' : 'rgba(230,240,252,.12)'); const of = Math.floor(i / 4); if (az(of, k + 31) < 0.34) LUZ(i * p + 0.3, (i + 1) * p - 0.3, k * PISO + 3.4, (k + 1) * PISO - 0.6, az(of, k + 60) < 0.5 ? '#c9b27a' : '#8fa0ac'); }
    for (let i = 0; i <= n; i++) R(i * p - 0.16, i * p + 0.16, 0, H, 'rgba(28,46,74,.62)'); for (let k = 0; k <= pisos; k++) { for (const e of [0, 2.7]) R(0, W, k * PISO + e, k * PISO + e + 0.4, 'rgba(24,42,70,.66)'); R(0, W, k * PISO + 0.4, k * PISO + 2.7, 'rgba(32,54,86,.2)'); }
    if (o.nichos) for (const [a, b2, z] of o.nichos) { R(a * W, b2 * W, H - z - 13, H - z, '#1c2630'); R(a * W, b2 * W, H - z - 13, H - z - 11.8, '#c9ced0'); LUZ(a * W + 1, b2 * W - 1, H - z - 10, H - z - 1, '#6f6a50'); }
    if (o.cartel) { const s = 15.5, y = 10.5; g.font = '900 ' + s + 'px "Arial Black", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; const w = Math.min(W - 24, g.measureText(o.cartel).width), x = o.lado > 0 ? W - w - 7 : 26; h.font = g.font; h.textBaseline = 'middle';
      for (const [d, c] of [[1.1, '#1b2733'], [0.55, '#59646c'], [0, '#eef1f1']]) { g.fillStyle = c; g.strokeStyle = c; g.fillText(o.cartel, x + d, y + d, w); emblema(g, x + d, y + d); }
      h.fillStyle = h.strokeStyle = '#ffffff'; h.fillText(o.cartel, x, y, w); emblema(h, x, y); }
  }; }
  // detrás de las lamas: chapa gris oscura, el ventanal de vidrio y la planta baja vidriada. V: ventanales [s0, s1, z0, z1]
  const fondo = (V, sem) => d => { const { R, LUZ, W, H, g } = d; R(0, W, 0, H, '#5d646a'); for (let z = 11.67; z < H; z += 11.67) R(0, W, z, z + 0.8, '#4b5258'); R(0, W, 0, 11, '#22303a'); for (let s = 0; s < W; s += 7) R(s, s + 0.5, 0, 11, '#8d969b'); LUZ(0, W, 1, 10, '#5c5644');
    for (const [a, b2, z0, z1] of V) { g.save(); g.beginPath(); g.rect(a, H - z1, b2 - a, z1 - z0); g.clip(); g.translate(a, H - z1); d.h.save(); d.h.beginPath(); d.h.rect(a, H - z1, b2 - a, z1 - z0); d.h.clip(); d.h.translate(a, H - z1); const w = b2 - a, H2 = z1 - z0, en = q => (x0, x1, y0, y1, c) => { q.fillStyle = c; q.fillRect(x0, H2 - y1, x1 - x0, y1 - y0); }; vidrio(sem)({ g, h: d.h, W: w, H: H2, R: en(g), LUZ: en(d.h) }); d.h.restore(); g.restore(); } };
  // la cochera: losas de hormigón y franjas abiertas
  const cochera = ({ R, LUZ, W, H }) => { R(0, W, 0, H, '#9fa3a4'); for (const z of [1.6, 13.6]) { R(0, W, z, z + 8.4, '#262b30'); LUZ(0, W, z + 5.4, z + 7.8, '#5a5b50'); for (let s = 6; s < W; s += 27) R(s, s + 3, z, z + 8.4, '#85898a'); for (let s = 14; s < W; s += 27) R(s, s + 8, z, z + 3, ['#6d3a38', '#41566e', '#b8bcbe', '#2f3336'][(s | 0) % 4]); } R(0, W, 10, 13.6, '#b4b7b6'); R(0, W, 22, H, '#b4b7b6'); };
  const macizo = ({ R, LUZ, W, H }) => { R(0, W, 0, H, '#6c7277'); for (let s = 0; s < W; s += 34) { R(s + 4, s + 26, 0, 9.4, '#1f2a32'); R(s + 14.6, s + 15.4, 0, 9.4, '#9aa3a7'); LUZ(s + 5, s + 25, 0.6, 8.6, '#6a624c'); } R(0, W, 9.4, 10.6, '#c7cbcc'); };
  const portal = ({ g, h, R, LUZ, W, H }) => { // el frente del auditorio: marco de piedra, el telón dorado detrás del vidrio y la A
    R(0, W, 0, H, '#8e8a84'); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(40,36,32,.09)'; g.beginPath(); g.ellipse((i * 37.7) % W, (i * 13.3) % H, 5, 2.4, i, 0, 7); g.fill(); } const a = 24; R(a, W - 3, 1.6, H - 3, '#2a2620'); const q = g.createLinearGradient(a, 0, W, 0); q.addColorStop(0, '#a8843a'); q.addColorStop(0.35, '#6e5526'); q.addColorStop(1, '#2c3a46'); g.fillStyle = q; g.fillRect(a + 0.6, 3.4, W - a - 4.2, H - 5.6); for (let s = a; s < W - 3; s += 2.2) R(s, s + 0.7, 2, H - 4, 'rgba(30,20,6,.2)'); for (let s = a; s < W - 3; s += 15) R(s, s + 0.5, 1.6, H - 3, '#14181c'); LUZ(a + 1, W - 4, 2, H - 4, '#c79a4a');
    g.fillStyle = '#f1f2f0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 15px "Arial Black", Arial, sans-serif'; g.fillText('A', 12, 11.5); g.font = '800 3.7px Arial, sans-serif'; g.fillText('AUDITORIO', 12, 21, 20); g.fillText('JULIÁN ZINI', 12, 25, 20); h.fillStyle = '#fff'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.font = '900 15px "Arial Black", Arial, sans-serif'; h.fillText('A', 12, 11.5); };

  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { rgb, mul, quad4, obox, prism8, tubo, baranda, losa, cara, doble, lienzo } = K, g = A.Geo(); sale.push({ g });
    const lama = rgb('#b4b9bc'), lama2 = rgb('#9da3a7'), ala = rgb('#cfd4d6'), horm = rgb('#a9acab'), claro = rgb('#b9b7ae'), chapa = rgb('#c3c9cb'), marron = rgb('#7d5f50'), grava = rgb('#8f7c6b'), oscuro = rgb('#3a4046'), granito = rgb('#8a8680');
    // los cuatro frentes de una planta [NO, NE, SE, SO] en px: sur, este, norte y oeste, siempre de izquierda a derecha vistos de afuera
    const frentes = q => { const [no, ne, se, so] = q.map(px); return { sur: cara(so, se), este: cara(se, ne), norte: cara(ne, no), oeste: cara(no, so) }; };
    const lamina = (lista, H, pinta, z0 = 0, o = 0.9) => { const m = A.Geo(); for (const f of lista) quad4(m, f.P(0, z0, o), f.P(f.W, z0, o), f.P(f.W, z0 + H, o), f.P(0, z0 + H, o), [1, 1, 1]); sale.push({ g: m, ...lienzo(lista[0].W, H, pinta, 1280) }); };
    // lamas de verdad, una por una: libres(s) dice de qué altura a qué altura va cada tramo
    const lamas = (f, paso, prof, tramos, col = lama) => { const n = Math.round(f.W / paso); for (let i = 0; i <= n; i++) { const s = Math.min(f.W - 0.5, Math.max(0.5, i * f.W / n)); for (const [z0, z1] of tramos(s, i)) if (z1 > z0) losa(g, f, s - 0.42, s + 0.42, 0.5, prof, z0, z1, i % 2 ? col : mul(col, 0.94), ala); } };

    // ================================================================ torres de vidrio
    const azotea = (q, H, sem) => { const c = k => px(k), [no, ne, se, so] = q.map(c), P2 = (s, t, z) => { const a = [no[0] + (ne[0] - no[0]) * s, no[1] + (ne[1] - no[1]) * s], d = [so[0] + (se[0] - so[0]) * s, so[1] + (se[1] - so[1]) * s]; return [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t, z]; }, ux = (ne[0] - no[0]), uy = (ne[1] - no[1]), l = Math.hypot(ux, uy), u = ux / l, v = uy / l, W = l, D = Math.hypot(so[0] - no[0], so[1] - no[1]);
      const cj = (s, t, hl, hw, z0, z1, col) => { const p = P2(s, t); obox(g, p[0], p[1], u, v, hl, hw, H + z0, H + z1, col, mul(col, 0.85)); };
      cj(0.5, 0.5, W / 2 - 3, D / 2 - 3, 0, 0.5, claro); cj(0.5, 0.07, W / 2 - 8, D * 0.055, 0.5, 0.8, grava); cj(0.5, 0.93, W / 2 - 8, D * 0.055, 0.5, 0.8, grava);
      cj(0.42, 0.42, W * 0.17, D * 0.16, 0.5, 13, marron); cj(0.42, 0.42, W * 0.18, D * 0.17, 12.4, 13.4, rgb('#94786a')); // la sala de máquinas
      for (let i = 0; i < 7; i++) cj(0.72 + (i % 2) * 0.1, 0.28 + (i >> 1) * 0.085, 4.6, 3.6, 0.6, 5.4, chapa); for (let i = 0; i < 7; i++) { const p = P2(0.72 + (i % 2) * 0.1, 0.28 + (i >> 1) * 0.085); prism8(g, p[0], p[1], 2.7, H + 5.4, H + 5.9, oscuro, oscuro); }
      const du = [[0.28, 0.66], [0.62, 0.66], [0.62, 0.78], [0.8, 0.78]]; for (let i = 0; i + 1 < du.length; i++) { const a = P2(...du[i]), d = P2(...du[i + 1]); K.barra(g, a, d, 3, H + 2, H + 6, chapa); } cj(0.42, 0.62, 3, D * 0.09, 2, 6.4, chapa); cj(0.8, 0.72, 8, 6, 0.5, 8, mul(chapa, 0.94)); cj(0.25, 0.76, 7, 5, 0.5, 6, mul(chapa, 1.05)); prism8(g, ...P2(0.25, 0.76).slice(0, 2), 3.4, H + 6, H + 7, oscuro, oscuro);
      // corona: la bandeja reticulada que vuela por afuera del borde
      const F = frentes(q); for (const f of Object.values(F)) { losa(g, f, -0.6, f.W + 0.6, -1.6, 0.7, H - 1, H + 3, claro); for (const o of [2.4, 5, 7.6]) tubo(g, f.P(-o, H + 2.4, o), f.P(f.W + o, H + 2.4, o), o > 7 ? 0.42 : 0.28, chapa, 4); const n = Math.round(f.W / 8); for (let i = 0; i <= n; i++) tubo(g, f.P(i * f.W / n, H + 2.2, 0.4), f.P(i * f.W / n, H + 2.4, 7.8), 0.3, chapa, 4); }
      for (const [s, t] of [[0.04, 0.04], [0.96, 0.05], [0.96, 0.95], [0.04, 0.95]]) tubo(g, P2(s, t, H), P2(s, t, H + 22 + (sem + s * 10) % 5), 0.32, ala, 4, 0.12); };
    { const H = 110, H0 = ZB; for (const [k, txt] of [['ioscor', 'IOSCOR'], ['ips', 'IPS']]) { const q = pl(TORRES[k]), F = frentes(q), s = k === 'ips' ? 3 : 1; lamina([F.sur], H - H0 + 2, vidrio(s, { cartel: txt, lado: -1 }), H0 - 2); lamina([F.norte], H - H0 + 2, vidrio(s + 5, { cartel: txt, lado: 1 }), H0 - 2); lamina([F.este, F.oeste], H - H0 + 2, vidrio(s + 9, k === 'ioscor' ? { nichos: [[0.12, 0.4, 6]] } : {}), H0 - 2); azotea(q, H, s); for (const f of Object.values(F)) losa(g, f, -0.9, 0.7, 0, 1.3, H0, H, oscuro); } }

    // ================================================================ la torre del auditorio
    { const H = 126.6, q = pl(TORRES.auditorio), F = frentes(q), S = F.sur, O = F.oeste, V = [44, 84], cerca = 0.4; // el ventanal dobla la esquina de Lavalle y Blas de la Vega
      const vs = [0, S.W * cerca, ...V], vo = [O.W * (1 - cerca), O.W, ...V], vs2 = [S.W * 0.74, S.W, 86, 106];
      lamina([S], H, fondo([vs, vs2], 21)); lamina([O], H, fondo([vo], 22)); lamina([F.norte], H, vidrio(23, { nichos: [[0.02, 0.3, 7], [0.86, 0.98, 7]] })); lamina([F.este], H, vidrio(24, { nichos: [[0.1, 0.34, 7]] }));
      const hueco = l => s => { const r = [[12, H - 9]]; let t = r; for (const [a, d, z0, z1] of l) if (s > a - 0.3 && s < d + 0.3) t = t.flatMap(([p, u]) => [[p, z0 - 1 + ((s * 7) % 3)], [z1 + 0.6, u]]); return t; };
      lamas(S, 3.4, 3.2, hueco([vs, vs2])); lamas(O, 3.4, 3.2, hueco([vo]));
      for (const [f, l] of [[S, [vs, vs2]], [O, [vo]]]) { losa(g, f, -1, f.W + 1, 0.3, 4.4, H - 9, H + 3.4, lama2, ala); losa(g, f, 0, f.W, 0.3, 1.2, 11, 12.2, ala); for (const [a, d, z0, z1] of l) { losa(g, f, a, d, 0.4, 1.9, z1, z1 + 0.8, ala); losa(g, f, a, d, 0.4, 1.9, z0 - 0.8, z0, ala); } }
      for (const f of [F.norte, F.este]) losa(g, f, -0.4, 1.2, 0, 1.6, 0, H, lama); azotea(q, H, 6);
      // el portal de piedra del auditorio, que sale hacia la vereda de Lavalle, y la entrada de Blas de la Vega
      const w = S.W * 0.64, z = 29, m = A.Geo(), a = 7; losa(g, S, a, a + w, 0, 5, 0, z, granito); losa(g, S, a, a + w, 0, 5.6, z, z + 1, mul(granito, 1.15)); quad4(m, S.P(a, 0, 5.2), S.P(a + w, 0, 5.2), S.P(a + w, z, 5.2), S.P(a, z, 5.2), [1, 1, 1]); sale.push({ g: m, ...lienzo(w, z, portal, 1024) });
      losa(g, O, O.W * 0.62, O.W * 0.9, 0, 5, 0, 12, granito); losa(g, O, O.W * 0.68, O.W * 0.84, 5, 5.3, 0, 9.4, oscuro); for (let i = 0; i < 6; i++) losa(g, O, O.W * (0.06 + i * 0.09), O.W * (0.06 + i * 0.09) + 1.4, 3.2, 4.6, 0, 12, ala); }

    // ================================================================ la base: cochera con parasoles, el escalón de la plaza y los accesos
    { const q = BASE.map(px), f = i => cara(q[(i + 1) % 6], q[i]), nort = f(2), este = f(3), sur = f(4), plazaN = f(0), plazaO = f(1), alto = ZB;
      lamina([este], alto, cochera); lamina([nort], alto, cochera); lamina([sur], alto, macizo); lamina([plazaN, plazaO], alto, macizo);
      const pico = s => 34 + Math.sin(s * 0.021) * 2.2; lamas(este, 5.2, 3.4, s => [[4, pico(s)]], ala); lamas(nort, 4.2, 3.2, s => [[11, pico(s)]]); lamas(sur, 3.3, 3.2, s => [[s % 68 < 30 && s > 30 ? 11 : 3, 37 - s * 0.012]]); lamas(plazaN, 3.4, 3.2, () => [[12, 35]]); lamas(plazaO, 3.4, 3.2, () => [[12, 35]]);
      for (const [c, z] of [[este, 4], [nort, 11], [sur, 10.4], [plazaN, 11.4], [plazaO, 11.4]]) { losa(g, c, 0, c.W, 0.3, 1.8, z, z + 0.8, lama2); losa(g, c, 0, c.W, 0.3, 1.7, 24.6, 25.6, lama2); }
      // techo de la base: cochera descubierta con autos, juntas blancas entre torres y la rampa de Niveyro
      const pt = (s, t, z) => [...px(b(s, t)), z], u = Math.atan2(sur.v, sur.u), blanco = rgb('#e8e8e2'); doble(g, pt(0.655, 0.06, alto + 0.5), pt(0.72, 0.06, alto + 0.5), pt(0.72, 0.9, alto + 0.5), pt(0.655, 0.9, alto + 0.5), horm, 1); for (const s of [0.425, 0.65, 0.725]) K.barra(g, pt(s, 0.05), pt(s, 0.92), 1, alto, alto + 3, blanco);
      for (let i = 0; i < 9; i++) { const s = 0.45 + i * 0.022; K.barra(g, pt(s, 0.08), pt(s, 0.27), 0.25, alto + 0.4, alto + 0.6, blanco); } for (let i = 0; i < 10; i++) { const s = 0.745 + i * 0.022; K.barra(g, pt(s, 0.08), pt(s, 0.27), 0.25, alto + 0.4, alto + 0.6, blanco); }
      const auto = (s, t, a, col) => { const m = K.marco(...px(b(s, t)), u + a), c = rgb(col), v = rgb('#26313a'); K.caja(g, m, 0, 0, 11, 4.6, alto + 1.2, alto + 4, c); K.caja(g, m, -1, 0, 6, 4, alto + 4, alto + 6.4, v, c); for (const e of [-7, 7]) for (const o of [-4.2, 4.2]) K.caja(g, m, e, o, 1.6, 0.6, alto + 0.4, alto + 2.6, v); };
      [[0.461, '#e6e8e8'], [0.483, '#7a2a28'], [0.527, '#a9aeb2'], [0.571, '#2f3a48'], [0.593, '#d8d4c8'], [0.756, '#c8ccce'], [0.8, '#34506e'], [0.822, '#e9eaea'], [0.888, '#8a8e92']].forEach(([s, c]) => auto(s, 0.175, Math.PI / 2, c)); auto(0.955, 0.2, Math.PI / 2, '#d9dcdd'); auto(0.955, 0.52, Math.PI / 2, '#b23a30');
      doble(g, pt(0.94, 0.62, alto + 0.6), pt(0.975, 0.62, alto + 0.6), pt(0.975, 0.9, alto - 5), pt(0.94, 0.9, alto - 5), oscuro, 1); for (let i = 0; i < 6; i++) { const p = pt(0.69, 0.14 + i * 0.13); prism8(g, p[0], p[1], 3, alto + 0.5, alto + 3.4, chapa, chapa); prism8(g, p[0], p[1], 2.1, alto + 3.4, alto + 3.8, oscuro, oscuro); }
      // sobre Carrillo, el nombre del complejo
      const m = A.Geo(), w = Math.min(170, nort.W * 0.5), s0 = nort.W - w - 14; quad4(m, nort.P(s0, 20, 4), nort.P(s0 + w, 20, 4), nort.P(s0 + w, 30, 4), nort.P(s0, 30, 4), [1, 1, 1]); sale.push({ g: m, ...lienzo(w, 10, ({ g: c, h, R, W, H }) => { R(0, W, 0, H, '#26313b'); for (const k of [c, h]) { k.fillStyle = k === c ? '#eef1f1' : '#fff'; k.font = '900 6.4px Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('CENTRO ADMINISTRATIVO', W / 2, H / 2 + 0.2, W - 10); } }, 1024) }); }

    // ================================================================ la plaza seca: cantero de granito, tótem, barandas verdes y bancos
    { const c = R(...CANTERO).map(px), tierra = rgb('#5f7f3e'); K.prisma(g, c, 0, 5, tierra, granito); for (let i = 0; i < 4; i++) K.barra(g, c[i], c[(i + 1) % 4], 1.2, 4.6, 5.8, mul(granito, 1.12));
      for (let i = 0; i < 16; i++) { const [x, y] = px(b(0.065 + (i % 8) * 0.026, i < 8 ? 0.15 : 0.245)); prism8(g, x, y, 3 + K.azar(i, 2) * 1.6, 5, 8.4 + K.azar(i, 3) * 3, rgb(i % 3 ? '#4f9a3c' : '#77b04a'), rgb('#3c7a30')); }
      const [x, y] = px(b(0.34, 0.09)), a = Math.atan2(Q[1][1] - Q[0][1], Q[1][0] - Q[0][0]); obox(g, x, y, Math.cos(a), Math.sin(a), 5, 1.4, 0, 21, rgb('#1d2126'), rgb('#1d2126')); for (let i = 0; i < 5; i++) obox(g, x, y, Math.cos(a), Math.sin(a), 3.6, 1.6, 7 + i * 2.4, 8 + i * 2.4, ala, ala); obox(g, x, y, Math.cos(a), Math.sin(a), 2, 1.7, 17, 19.6, rgb('#e9a23a'), rgb('#e9a23a'));
      const v = rgb('#8fb04a'); baranda(g, [b(0.44, -0.02), b(0.6, -0.02)].map(p => [...px(p), 0]), 5, v, v, 12); baranda(g, [b(0.7, -0.02), b(0.86, -0.02)].map(p => [...px(p), 0]), 5, v, v, 12);
      for (const [s, t] of [[0.08, 0.335], [0.15, 0.345], [0.22, 0.355]]) { const p = px(b(s, t)); obox(g, p[0], p[1], Math.cos(a), Math.sin(a), 11, 2.6, 0, 2.6, granito, mul(granito, 0.85)); } }
    // el cantero de las palmeras sobre Lavalle
    { const p = (s, t, z) => [...px(b(s, t)), z]; doble(g, p(0.36, 0.972, 0.5), p(0.93, 0.972, 0.5), p(0.93, 1.0, 0.5), p(0.36, 1.0, 0.5), rgb('#5f9a42'), 1); K.barra(g, p(0.36, 1.002), p(0.93, 1.002), 0.6, 0, 1.2, granito); }
    return sale;
  };
})();
