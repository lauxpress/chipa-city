// CHIPA CITY — Edificio Lavalle: tres torres de tres pisos sobre cocheras, unidas por la caja de escaleras, y el jardín de la esquina.
// Hecho sobre fotos y satelital. La torre del frente es de ladrillo con fajas blancas y balcones; las de atrás, blancas con postigos verdes.
// Se cuelga de PLAZAS (ground y build3d) como casino.js. En la vereda para Limonacho (missions_sec.js).
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !Z.build3d) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = (x, y) => [x + DX, y + DY - 909], X = v => (v + 0.5) * TS, T = { BLOCK: 0, SIDE: 2, GRASS: 3, YARD: 11, DIRT: 14 };

  // ================================================================ planta
  // Marco propio, en px: s corre por Lavalle hacia el este y o entra en la manzana, hacia el sur. El origen es la punta oeste del frente.
  const A0 = N(1163.25, 2089.33), CU = 0.98743, SU = 0.15805, t = (s, o) => [A0[0] + (CU * s - SU * o) / TS, A0[1] + (SU * s + CU * o) / TS];
  const caja = (s0, s1, o0, o1) => [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(p => t(...p));
  const W = 122, F1 = [0, W, 0, 51], F2 = [-3, W, 68, 119], F3 = [-6, W - 1, 136, 188], NUCLEO = [51, 67], FONDO = 272, HB = 38, HF = 47; // HB: alero; HF: carga de ladrillo del frente
  const JAR = [-104, -6, 3, 66], CASA = [-100, -40, 68, 108]; // el jardín de la esquina y la casa de los arcos
  for (const q of [[1168, 2092], [1159.7, 2094.6], [1160.6, 2097.5], [1163.5, 2097.5], [1170, 2098], [1167, 2104], [1156, 2097]]) L.remove.push(N(...q)); // las siluetas del satélite que esto reemplaza

  const todo = [T.BLOCK, T.YARD, T.GRASS, 8, 9, 10, T.DIRT];
  L.tiles.push([caja(4, W - 8, 48, FONDO - 6), T.SIDE, todo], [caja(JAR[0], JAR[1], JAR[2], 110), T.GRASS, todo], [caja(-4, W + 2, -14, 4), T.SIDE, todo]);
  L.sembrados.push(caja(-8, W + 4, -16, FONDO), caja(JAR[0], JAR[1] + 4, -4, 112));
  const lisa = (h, wall, color, tex = 'losa') => ({ height: h * 0.3, storey: h * 0.3, wall, trim: wall, style: 'lisa', roof: { shape: 'flat', color, tex } }), cuerpo = (n, q, ficha) => { LM[n] = ficha; L.alta(n, 4, caja(...q)); };
  const blanco = '#ece9e0';
  cuerpo('Edificio Lavalle', F1, lisa(HB, blanco, '#b9b4a8')); cuerpo('Edificio Lavalle (torre del medio)', F2, lisa(HB, blanco, '#b9b4a8')); cuerpo('Edificio Lavalle (torre del fondo)', F3, lisa(HB, blanco, '#b9b4a8'));
  for (const [a, b] of [[51, 68], [119, 136]]) cuerpo('Edificio Lavalle (escalera)', [...NUCLEO, a, b], lisa(HB + 3, '#dcd8cd', '#a39e93'));
  cuerpo('Casa de los arcos', CASA, lisa(22, '#efece4', '#a2533c', 'teja'));

  // muros: medianeras de los patios y murete del jardín. walls frena a quien camina; round, a los autos
  const largo = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), en = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const MEDIANERA = [[[-6, 51], [-6, FONDO]], [[W, 51], [W, FONDO]], [[-6, FONDO], [W, FONDO]]], PUERTITA = [-40, -26];
  const MURETE = [[[JAR[0], JAR[3]], [JAR[0], JAR[2]]], [[JAR[0], JAR[2]], [PUERTITA[0], JAR[2]]], [[PUERTITA[1], JAR[2]], [JAR[1], JAR[2]]]];
  for (const [a, b] of [...MEDIANERA, ...MURETE]) { L.walls.push([t(...a), t(...b)]); const n = Math.ceil(largo(a, b) / 16); for (let i = 0; i <= n; i++) L.round.push([...t(...en(a, b, i / n)), 0.25]); }
  L.clear.push([...t(60, -8), 5.6], [...t(20, -8), 3], [...t(104, -8), 3]);
  const PORTAL = 79; // la puerta del edificio, medida sobre el frente
  L.lights.push([...t(PORTAL, -8), 60, 1.5, 1.3, 0.9], [...t(20, -8), 46, 0.9, 0.9, 0.8], [...t(60, 230), 70, 0.8, 0.85, 0.8]);
  for (const [s, o, r] of [[-88, 20, 1.5], [-60, 14, 1.8], [-18, 30, 1.7], [-90, 50, 1.6]]) MD.props.trees.push([...t(s, o), r, 0]);
  const px = (s, o) => { const q = t(s, o); return { x: X(q[0]), y: X(q[1]) }; }, ESPERA = [-11, -15]; // al costado del frente: la cámara normal mira desde el sur y la torre taparía a quien esté en la puerta
  L.clear.push([...t(...ESPERA), 3]); window.EDIFICIO_LAVALLE = { espera: px(...ESPERA), calle: px(40, -40) };

  // ================================================================ piso
  const piso0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size); const x = X(A0[0]) - ox, y = X(A0[1]) - oy; if (x > size + 160 || x < -200 || y > size + 60 || y < -340) return;
    g.save(); g.translate(x, y); g.transform(CU, SU, -SU, CU, 0, 0);
    const R = (s0, s1, o0, o1, c) => { g.fillStyle = c; g.fillRect(s0, o0, s1 - s0, o1 - o0); }, juntas = (s0, s1, o0, o1, d, c) => { g.strokeStyle = c; g.lineWidth = 0.5; g.beginPath(); for (let s = s0; s <= s1; s += d) { g.moveTo(s, o0); g.lineTo(s, o1); } for (let o = o0; o <= o1; o += d) { g.moveTo(s0, o); g.lineTo(s1, o); } g.stroke(); };
    R(-2, W, -13, 1, '#cdbfae'); juntas(-2, W, -13, 1, 5, 'rgba(90,60,40,.28)'); // vereda propia, de baldosa clara
    for (const [a, b] of [[4, 34], [51, 64], [82, 118]]) R(a, b, -13, 0, 'rgba(70,64,58,.22)'); // rampas de los tres portones, gastadas por las ruedas
    R(-6, W, 50, FONDO, '#a59b8b'); juntas(-6, W, 50, FONDO, 22, 'rgba(60,50,40,.3)');
    g.strokeStyle = '#e8e2d2'; g.lineWidth = 0.9; g.beginPath(); for (let s = 4; s <= W - 6; s += 16) { g.moveTo(s, 236); g.lineTo(s, FONDO - 4); } g.stroke(); // las cocheras del patio
    R(PUERTITA[0] + 2, PUERTITA[1] - 2, -2, CASA[2], '#c9b8a2'); g.restore();
  };

  // ================================================================ frentes dibujados
  const ladrillo = '#a5523f', faja = '#eeebe3', verde = '#24423a', oliva = '#b9b184';
  const PISOS = [11, 20.6, 30.2]; // arranque de cada piso
  const muroLadrillo = (d, s0, s1, z0, z1) => { d.R(s0, s1, z0, z1, ladrillo); const tono = ['#ad5a46', '#9a4a39', '#b5654f', '#a04f3d']; let k = 9; for (let z = z0, f = 0; z < z1; z += 0.62, f++) for (let s = s0 - (f % 2) * 0.9; s < s1; s += 1.8) { k = k * 16807 % 2147483647; const a = Math.max(s0, s + 0.07), b = Math.min(s1, s + 1.7); if (b > a) d.R(a, b, z + 0.06, Math.min(z1, z + 0.54), tono[k % 4]); } };
  const postigo = (d, s, w, z0, z1, abierta) => { d.R(s - w - 0.4, s + w + 0.4, z0 - 0.4, z1 + 0.4, faja); if (abierta) { d.vent(s, w, z0, z1, { hoja: '#2c353a', cruz: '#d8d8d2' }); d.R(s - w, s - w * 0.4, z0, z1, verde); } else d.R(s - w, s + w, z0, z1, verde); for (let z = z0 + 0.4; z < z1; z += 0.62) d.R(s - w, abierta ? s - w * 0.4 : s + w, z, z + 0.2, '#4c6d61'); if (!abierta) d.R(s - 0.12, s + 0.12, z0, z1, '#16302a'); };
  const reja = (d, s0, s1, z0, z1, paños) => { d.g.globalAlpha = 0.5; for (let s = s0; s < s1; s += 0.7) d.R(s, s + 0.14, z0, z1, '#3f6257'); for (let z = z0; z < z1; z += 0.7) d.R(s0, s1, z, z + 0.14, '#3f6257'); d.g.globalAlpha = 1; for (let i = 0; i <= paños; i++) { const s = s0 + (s1 - s0) * i / paños; d.R(s - 0.3, s + 0.3, z0, z1, verde); } for (const z of [z0, z0 + (z1 - z0) * 0.36, z1 - 2, z1 - 0.5]) d.R(s0, s1, z, z + 0.5, verde); };
  const auto = (d, s, w, col) => { const g = d.g, H = d.H; g.fillStyle = col; g.beginPath(); g.roundRect(s - w, H - 3.6, w * 2, 2.6, 0.8); g.fill(); g.beginPath(); g.moveTo(s - w * 0.62, H - 3.4); g.lineTo(s - w * 0.36, H - 5.4); g.lineTo(s + w * 0.42, H - 5.4); g.lineTo(s + w * 0.74, H - 3.4); g.fill(); d.R(s - w * 0.4, s + w * 0.5, 3.6, 5, '#28323a'); g.fillStyle = '#15161a'; for (const e of [-0.6, 0.6]) { g.beginPath(); g.arc(s + e * w, H - 1.2, 1.1, 0, 7); g.fill(); } };
  // frente de Lavalle, de este (izquierda) a oeste
  const VE = { par: [[7.5, 3], [15, 3]], chica: 25.6, balcon: [[26.5, 47.5], [50, 70]], rendija: [50.6, 72.4], cocina: 81.4, par2: [[94, 3.6], [105, 3.6]] };
  const frente = d => {
    const { H, g } = d; d.R(0, W, 0, 11, '#f1efe8'); muroLadrillo(d, 0, W, 11, H);
    PISOS.forEach((z, i) => { const a = z + 3, b = z + 8.2; d.R(0, W, b + 0.5, b + 1.8, faja); d.R(0, W, b + 0.2, b + 0.5, 'rgba(0,0,0,.25)');
      VE.par.forEach(([s, w], k) => postigo(d, s, w, a, b, (i + k) % 3 === 1)); VE.par2.forEach(([s, w], k) => postigo(d, s, w, a, b, i === 2 && k === 0));
      d.vent(VE.chica, 2, a + 1.8, b, { marco: '#d9c9b0', m: 0.4, hoja: '#33383a' }); for (const s of VE.rendija) { d.R(s - 1.8, s + 1.8, a - 0.2, b, '#5d6a63'); for (let q = a; q < b; q += 0.9) d.R(s - 1.8, s + 1.8, q, q + 0.35, '#2b3733'); } d.vent(VE.cocina, 2.9, a + 1.8, b, { marco: '#f2f2ee', m: 0.4, hoja: '#4a565c', cruz: '#f2f2ee' });
      // el fondo de los balcones, en sombra
      d.R(32, 46.6, z + 0.6, b, '#7d3e31'); d.vent(36.4, 2.6, z + 0.8, b - 0.4, { hoja: '#242a2c', luz: i === 1 }); postigo(d, 42.6, 2.6, a, b - 0.4); d.R(54.6, 69, z + 0.6, b, '#7d3e31'); postigo(d, 62.6, 4, z + 1, b - 0.4); });
    // planta baja: dos portones de cochera con malla, la puerta, los canteros, el portón ciego y la cochera grande
    for (const [a, b, n] of [[4, 22, 3], [24, 36, 2], [87, 118, 3]]) { d.R(a, b, 0.4, 9.6, '#23231f'); const br = g.createLinearGradient(0, H - 9.6, 0, H); br.addColorStop(0, 'rgba(0,0,0,.5)'); br.addColorStop(1, 'rgba(150,130,100,.4)'); g.fillStyle = br; g.fillRect(a, H - 9.6, b - a, 9.2); if (b - a > 20) auto(d, a + 19, 9.5, '#aaa79e'); else auto(d, (a + b) / 2, 5.4, n === 3 ? '#5a6472' : '#7c3a34'); reja(d, a, b, 0.4, 9.6, n); }
    d.R(39.6, 46.6, 0.6, 9.6, '#cfc4b2'); d.vent(43, 2.7, 0.8, 9, { marco: verde, m: 0.5, hoja: '#4b4238', cruz: verde, luz: 1 }); // la entrada
    d.vent(52, 2, 4, 8.8, { hoja: '#39423f', luz: 1 }); d.R(48, 56, 0, 3.4, '#8d9079'); d.R(47.8, 56.2, 3.4, 4, '#b0614c');
    d.R(58, 73.6, 0.4, 9.2, '#1d4a3c'); for (const s of [58, 62.6, 67.8, 73]) d.R(s, s + 0.5, 0.4, 9.2, '#143529'); for (const z of [0.6, 4.4, 7.6]) d.R(58, 73.6, z, z + 0.4, '#2d6351'); g.fillStyle = '#f2f0e8'; g.fillRect(64.6, H - 7.6, 2.6, 2.8); g.strokeStyle = '#e07a2a'; g.lineWidth = 0.4; g.beginPath(); g.arc(65.9, H - 6.4, 0.9, 0, 7); g.stroke(); d.texto('E', 65.9, 6.35, 1.4, '#222');
    for (const s of [2, 23, 38, 47.4, 56.8, 85.6, 119.6]) d.R(s - 1, s + 1, 0, 11, '#fbfaf5'); d.R(0, W, 10.7, 11, 'rgba(0,0,0,.3)');
    for (const s of [21.6, 88.6, 112]) d.R(s, s + 0.5, 11, H - 6, '#8f3f33'); // bajadas de agua
    d.R(0, W, H - 0.9, H, '#8a4435');
  };
  // caras de atrás: revoque blanco, postigos verdes y ventanitas de baño
  const fondo = (n, baja) => d => { const { W, H } = d, q = W / n; d.R(0, W, 0, H, blanco); d.R(0, W, 0, 1.2, '#c9c4b8'); let k = 5; for (let i = 0; i < 40; i++) { k = k * 16807 % 2147483647; const s = k % 1000 / 1000 * W; d.R(s, s + 0.5, H - 1 - (k >> 4) % 9, H - 1, 'rgba(90,85,70,.10)'); }
    if (baja) for (let i = 0; i < n; i++) { const s = (i + 0.5) * q; d.R(s - q * 0.42, s + q * 0.42, 0.4, 9.4, '#2b2a27'); if (i % 3 !== 1) auto(d, s, q * 0.32, ['#8b9096', '#6d2f2c', '#d8d6cf', '#34465c'][i % 4]); }
    PISOS.forEach((z, f) => { d.R(0, W, z - 0.4, z + 0.2, '#d6d2c6'); for (let i = 0; i < n; i++) { const s = (i + 0.5) * q; if (i % 3 === 1) { d.vent(s, 1.4, z + 5, z + 8, { marco: '#fbfaf5', m: 0.4, hoja: '#4b575c' }); continue; } postigo(d, s, 2.9, z + 3, z + 8, (i + f) % 4 === 0); } }); };
  const arcos = d => { const { W, H } = d; d.R(0, W, 0, H, '#efece4'); muroLadrillo(d, 0, W, H - 5, H); for (const s of [0, W / 3, W * 2 / 3, W]) muroLadrillo(d, Math.max(0, s - 2), Math.min(W, s + 2), 0, H - 4); for (let i = 0; i < 3; i++) { const s = (i + 0.5) * W / 3; d.arco(s, 7, 1, H - 3, '#f7f5ee'); d.vent(s, 3, i === 1 ? 1 : 5.6, 12.6, { marco: '#6b4530', m: 0.5, hoja: '#352c27', cruz: '#6b4530' }); } };
  const costado = d => { const { W, H } = d; d.R(0, W, 0, H, '#f1eee6'); d.R(0, W, 0, 2.4, '#a5523f'); for (const s of [W * 0.3, W * 0.72]) d.vent(s, 2.8, 6, 13, { marco: '#6b4530', m: 0.5, hoja: '#352c27', cruz: '#6b4530' }); };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), { rgb, mul, quad4, tri3, obox } = A, { tubo, cil, bola, cara, nueva } = Z.kit, m = nueva(), Q = (s, o, z = 0) => { const q = t(s, o); return [X(q[0]), X(q[1]), z]; };
    const B = (s0, s1, o0, o1, z0, z1, col, tapa) => { const c = Q((s0 + s1) / 2, (o0 + o1) / 2); obox(m, c[0], c[1], CU, SU, Math.abs(s1 - s0) / 2, Math.abs(o1 - o0) / 2, z0, z1, tapa || col, mul(col, 0.9)); };
    const cb = rgb(blanco), ch = rgb('#a5a196'), ch2 = rgb('#93806f'), lad = rgb('#a5523f'), ol = rgb(oliva), al = rgb('#f2f3f1'), gris = rgb('#8b8f90'), vd = rgb(verde), F = (a, b) => cara(t(...a), t(...b));
    const cuatro = q => { const [s0, s1, o0, o1] = q; return { n: F([s1, o0], [s0, o0]), s: F([s0, o1], [s1, o1]), o: F([s0, o0], [s0, o1]), e: F([s1, o1], [s1, o0]) }; };
    const aire = (f, s, z, o = 0.8) => { f.caja(m, s - 2.2, s + 2.2, o, o + 2.2, z, z + 3, al); f.caja(m, s - 0.4, s + 1.7, o + 2.2, o + 2.35, z + 0.5, z + 2.5, gris); };
    // el volumen de abajo se redondea a px enteros: el dibujo va 1 px afuera para que no lo tape
    const pinto = (f, H, d) => f.lamina(H, d, 0, f.W, 1);
    const antena = (s, o, z, r) => { const p = Q(s, o); tubo(m, [p[0], p[1], z], [p[0], p[1], z + 4], 0.35, 0.35, gris, 5); tubo(m, [p[0], p[1], z + 4], [p[0] - 1, p[1] - 1.6, z + 5.2], 0.4, r, al, 12, 2); };
    // techo de chapa a dos aguas con la cumbrera corrida, y los mojinetes blancos de los costados
    const techo = (s0, s1, o0, o1, oc, z, zc, c0, c1) => { const n = Math.round((s1 - s0) / 5); for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, k = i % 2 ? 1 : 0.93; quad4(m, Q(a, oc, zc), Q(b, oc, zc), Q(b, o0 - 0.6, z + 0.2), Q(a, o0 - 0.6, z + 0.2), mul(c0, k)); quad4(m, Q(a, o1 + 0.6, z + 0.2), Q(b, o1 + 0.6, z + 0.2), Q(b, oc, zc), Q(a, oc, zc), mul(c1, k)); }
      for (const s of [s0, s1]) { tri3(m, Q(s, o0, z), Q(s, o1, z), Q(s, oc, zc), cb); for (const [a, za, b, zb] of [[o0, z, oc, zc], [oc, zc, o1, z]]) for (const e of [-0.8, 0.8]) quad4(m, Q(s + e, a, za - 0.4), Q(s + e, b, zb - 0.4), Q(s + e, b, zb + 1.3), Q(s + e, a, za + 1.3), cb); quad4(m, Q(s - 0.8, o0, z + 1.3), Q(s + 0.8, o0, z + 1.3), Q(s + 0.8, oc, zc + 1.3), Q(s - 0.8, oc, zc + 1.3), cb); quad4(m, Q(s - 0.8, oc, zc + 1.3), Q(s + 0.8, oc, zc + 1.3), Q(s + 0.8, o1, z + 1.3), Q(s - 0.8, o1, z + 1.3), cb); } };

    // ---------------------------------------------------------------- torre del frente
    { const { n: f, s: b } = cuatro(F1); pinto(f, HF, frente); pinto(b, HB, fondo(9, true)); B(0, W, 0, 1.8, HB, HF, lad, rgb('#8a4435'));
      const n = 24; for (let i = 0; i < n; i++) quad4(m, Q(W * i / n, F1[3] + 0.6, HB + 0.3), Q(W * (i + 1) / n, F1[3] + 0.6, HB + 0.3), Q(W * (i + 1) / n, 1.8, HF - 2.4), Q(W * i / n, 1.8, HF - 2.4), mul(ch, i % 2 ? 1 : 0.94));
      for (const s of [0, W]) for (const e of [-0.8, 0.8]) quad4(m, Q(s + e, 0, HB - 0.4), Q(s + e, 51, HB - 0.4), Q(s + e, 51, HB + 1.2), Q(s + e, 0, HF), cb); for (const s of [0, W]) quad4(m, Q(s - 0.8, 0, HF), Q(s + 0.8, 0, HF), Q(s + 0.8, 51, HB + 1.2), Q(s - 0.8, 51, HB + 1.2), cb);
      // balcones de hormigón verdoso; los dos de arriba a la derecha están cerrados con vidrio
      PISOS.forEach((z, i) => VE.balcon.forEach(([a, c], k) => { const sal = 7.4; f.caja(m, a, c, 0, sal, z - 0.9, z, mul(ol, 1.05)); f.caja(m, a, c, sal - 0.8, sal, z - 0.9, z + 3.9, ol); for (const s of [a, c - 0.8]) f.caja(m, s, s + 0.8, 0, sal, z - 0.9, z + 3.9, ol); f.caja(m, a - 0.2, c + 0.2, sal - 1, sal + 0.2, z + 3.9, z + 4.3, mul(ol, 1.1)); for (const e of [0.24, 0.76]) f.caja(m, a + (c - a) * e - 0.2, a + (c - a) * e + 0.2, sal, sal + 1.4, z - 0.5, z - 0.1, gris);
        if (k && i) { const vi = rgb('#9fb6c2'), H = z + 8.6; f.caja(m, a + 0.4, c - 0.4, 0, sal - 0.5, z + 4.3, H, vi); for (let j = 0; j <= 3; j++) { const s = a + 0.2 + (c - a - 0.9) * j / 3; f.caja(m, s, s + 0.5, sal - 0.6, sal - 0.1, z + 4.3, H, al); } for (const q of [z + 4.3, H - 0.5]) f.caja(m, a + 0.2, c - 0.2, sal - 0.6, sal - 0.1, q, q + 0.5, al); f.caja(m, a, c, 0, sal, H, H + 1, ol); if (i === 2) aire(f, c - 6, z + 4.6, sal); }
        else if (!k) aire(f, c - 4.4, z + 5, 0.4); }));
      f.caja(m, 26.5, 47.5, 0, 7.4, PISOS[2] + 9.6, PISOS[2] + 12.6, ol); // la losa que tapa el último balcón
      for (const [s, z] of [[3.2, 13], [4.4, 25.4], [3.4, 36.2], [98, 11.6], [102, 21.6], [116, 15.6], [115, 37.4], [88, 38.2]]) aire(f, s, z); antena(4, 4, HF, 3.2);
      for (const s of [38, 47.4, 56.8]) f.caja(m, s - 1, s + 1, 0, 1.4, 0, 11, rgb('#fbfaf5')); f.caja(m, 39.4, 46.6, 0, 3.4, 0, 0.9, rgb('#b8a48f')); f.caja(m, 48.4, 55.8, 0.4, 3.4, 0, 3.2, rgb('#8d9079')); f.caja(m, 48.2, 56, 0.2, 3.6, 3.2, 3.8, rgb('#b0614c')); for (let i = 0; i < 6; i++) { const p = f.P(49.4 + i * 1.1, 4.4, 1.9); bola(m, p[0], p[1], p[2], 1 + (i % 3) * 0.25, rgb(i % 2 ? '#3f7a34' : '#5a9440')); }
    }
    // ---------------------------------------------------------------- torre del medio (dos mitades) y torre del fondo
    { const { n, s } = cuatro(F2), pinta = fondo(9, false); pinto(n, HB, pinta); pinto(s, HB, pinta); techo(F2[0], NUCLEO[0], F2[2], F2[3], 88, HB, HB + 7, rgb('#8b8a86'), ch2); techo(NUCLEO[1], F2[1], F2[2], F2[3], 88, HB, HB + 7, ch, ch); B(NUCLEO[0], NUCLEO[1], F2[2], F2[3], HB, HB + 3, rgb('#dcd8cd'), rgb('#a39e93')); for (const [a, z] of [[8, 14], [38, 24], [92, 34], [110, 14]]) { aire(n, a, z); aire(s, W - a, z); } antena(114, 74, HB + 2, 2.6); }
    { const { n, s } = cuatro(F3); pinto(n, HB, fondo(9, false)); pinto(s, HB, fondo(9, true)); techo(F3[0], F3[1], F3[2], F3[3], 158, HB, HB + 7, ch, rgb('#998a7b')); for (const [a, z] of [[10, 24], [40, 14], [66, 34], [94, 24], [112, 14]]) { aire(n, a, z); aire(s, W - a, z); } antena(2, 142, HB + 2, 2.6); }
    // el tanque de agua, sobre la escalera
    { const p = Q(59, 128); cil(m, p[0], p[1], 4.4, 4.4, HB + 5, HB + 13, al, 12); cil(m, p[0], p[1], 4.6, 1, HB + 13, HB + 14.4, al, 12); B(55, 63, 124, 132, HB + 3, HB + 5, gris); }
    for (const [a, b] of MEDIANERA) { const f = F(a, b); f.caja(m, 0, f.W, -0.9, 0.9, 0, 10, rgb('#d9d4c8')); f.caja(m, 0, f.W, -1.1, 1.1, 10, 10.6, rgb('#b8b2a4')); }

    // ---------------------------------------------------------------- la esquina: murete de ladrillo con pilares blancos, ligustros y la casa de los arcos
    for (const [a, b] of MURETE) { const f = F(a, b), n = Math.max(1, Math.round(f.W / 24)); f.caja(m, 0, f.W, -1.2, 1.2, 0, 3.4, lad); for (let s = 1; s < f.W; s += 1.4) f.caja(m, s, s + 0.25, -0.12, 0.12, 3.4, 9, vd); f.caja(m, 0, f.W, -0.2, 0.2, 8.4, 8.8, vd); for (let i = 0; i <= n; i++) { const c = f.W * i / n; f.caja(m, c - 1.7, c + 1.7, -1.7, 1.7, 0, 3.6, lad); f.caja(m, c - 1.6, c + 1.6, -1.6, 1.6, 3.6, 10, cb); f.caja(m, c - 2.1, c + 2.1, -2.1, 2.1, 10, 11, rgb('#b0614c')); } }
    { let k = 77; const az = () => (k = k * 16807 % 2147483647) / 2147483647, hoja = (s, o, r, z) => { const p = Q(s, o); bola(m, p[0], p[1], z, r, rgb(['#4c8a36', '#5e9c40', '#3f7a30', '#6daa48'][Math.floor(az() * 4)])); }; for (let s = JAR[0] + 5; s < JAR[1] - 2; s += 4.6) if (s < PUERTITA[0] - 3 || s > PUERTITA[1] + 3) hoja(s + az() * 2, JAR[2] + 5 + az() * 3, 3 + az() * 1.6, 5 + az() * 4); for (let o = JAR[2] + 8; o < JAR[3]; o += 4.8) { hoja(JAR[0] + 5 + az() * 2, o, 3 + az() * 1.6, 5 + az() * 4); } for (let i = 0; i < 12; i++) hoja(JAR[1] + az() * 3 - 1, 4 + i * 1.4, 2.6 + az() * 1.4, 3 + i * 1.2); }
    { const [s0, s1, o0, o1] = CASA, q = cuatro(CASA), tj = rgb('#a2533c'), H = 22, oc = (o0 + o1) / 2; pinto(q.n, H, arcos); for (const f of [q.s, q.o, q.e]) pinto(f, H, costado); const n = 16; for (let i = 0; i < n; i++) { const a = s0 - 3 + (s1 - s0 + 6) * i / n, b = s0 - 3 + (s1 - s0 + 6) * (i + 1) / n; quad4(m, Q(a, oc, H + 11), Q(b, oc, H + 11), Q(b, o0 - 4, H - 0.6), Q(a, o0 - 4, H - 0.6), mul(tj, i % 2 ? 1 : 0.92)); quad4(m, Q(a, o1 + 4, H - 0.6), Q(b, o1 + 4, H - 0.6), Q(b, oc, H + 11), Q(a, oc, H + 11), mul(tj, i % 2 ? 1 : 0.92)); } for (const s of [s0, s1]) tri3(m, Q(s, o0, H - 1), Q(s, o1, H - 1), Q(s, oc, H + 10.4), rgb('#efece4')); }
    // el cartel del edificio, sobre la puerta
    { const f = cuatro(F1).n; f.caja(m, 39.6, 46.4, 0.4, 1, 9.2, 11.6, vd); const antes = sale.length; f.lamina(2.4, d => { d.R(0, d.W, 0, 2.4, '#1d4a3c'); d.texto('EDIFICIO', d.W / 2, 1.75, 0.95, '#f3efdf', d.W - 0.6); d.texto('LAVALLE', d.W / 2, 0.75, 1.05, '#f3efdf', d.W - 0.6); }, 39.8, 46.2, 1.1); const h = sale[antes]; for (let i = 2; i < h.g.pos.length; i += 3) h.g.pos[i] += 9.2; }
    return sale;
  };
})();
