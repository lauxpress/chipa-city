// CHIPA CITY — Casino y Hotel de Turismo (Costanera, Entre Ríos y Pellegrini), sobre la satelital y las fotos de Lau.
// Es un solo predio: el casino va en la punta y el hotel, con su pileta y su torre, hacia Entre Ríos.
// Se carga después de plazas.js y se engancha a su ground() y su build3d(). Los cuerpos y techos son edificios (L.alta); acá se
// les suman los frentes dibujados y el detalle.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !Z.build3d) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = (x, y) => [x + DX, y + DY - 909], P = MD.props, MPX = 10 / 3;
  const T = { BLOCK: 0, SIDE: 2, GRASS: 3, WATER: 4, YARD: 11, DIRT: 14 };

  // ================================================================ planta
  // Marco propio, en px: s corre por Pellegrini hacia el este y o baja de la Costanera hacia Pellegrini.
  const A0 = N(1131.47, 1476.62), CU = 0.99636, SU = 0.08523, t = (s, o) => [A0[0] + (CU * s - SU * o) / TS, A0[1] + (SU * s + CU * o) / TS];
  const poli = q => q.map(p => t(...p)), caja = (s0, s1, o0, o1) => poli([[s0, o0], [s1, o0], [s1, o1], [s0, o1]]);
  const PS = 514; // línea de edificación sobre Pellegrini
  const CURVA = [[100, 467], [143, 434], [225, 381], [280, 355], [335, 341]], XE = 427; // frente curvo a la Costanera, de la punta a la entrada
  const CERCO = [[728, 192], [760, 173], [800, 143], [840, 104], [880, 72], [920, 33], [945, 8], [975, -38], [986, -58], [1106, -62]]; // verja del hotel sobre la Costanera
  const PIL = [738, 797, 247, 383], TOR = [1006, 1104, 236, 356];

  for (const q of [[5710, 2628.5], [5744, 2609.2], [5742, 2614.8], [5729.9, 2607.4], [5729, 2612], [5741.7, 2628.6], [5731, 2637], [5684, 2632]]) L.remove.push(q);
  const BORDE = [[30, 500], [72, 456], [100, 425], [143, 390], [225, 334], [280, 312], [335, 292], [433, 270]]; // cordón de la Costanera
  const LOTEC = poli([...BORDE, [540, 256], [640, 220], [728, 190], [728, PS + 10], [30, PS + 10]]), FRENTE = poli([...BORDE, [433, 330], [433, PS + 10], [30, PS + 10]]), PELL = caja(425, 728, 505, PS + 10), LOTEH = poli([...CERCO, [1106, PS + 2], [728, PS + 2]]);
  const TODO = [T.BLOCK, T.SIDE, T.WATER, T.YARD, 8, 10, T.DIRT];
  L.tiles.push([LOTEC, T.GRASS, [T.BLOCK, T.YARD, 8]], [LOTEH, T.GRASS, TODO]);
  L.sembrados.push(LOTEC, LOTEH);

  const M = h => h / MPX, gris = '#a69d90', blanco = '#efe9dc', teja = '#b5563c';
  const alto = (h, wall, roof, mas) => ({ height: M(h), storey: M(h), wall, trim: wall, style: 'lisa', roof, ...mas }), plano = (color, tex = 'losa') => ({ shape: 'flat', color, tex }), aguas = rise => ({ shape: 'gable', color: teja, rise, tex: 'teja' });
  const HC = 62, HE = 56, HB = 30, HT = 140;
  const cuerpo = (n, pisos, pts, ficha) => { LM[n] = ficha; L.alta(n, pisos, pts); };
  cuerpo('Casino', 4, poli([...CURVA, [335, PS], [100, PS]]), alto(HC, gris, plano('#8f8b84'), { equipos: true }));
  cuerpo('Casino (entrada)', 4, poli([[335, 341], [XE, 337], [433, PS], [335, PS]]), alto(HE, gris, plano('#99958c')));
  cuerpo('Casino (salones)', 2, caja(433, 722, 428, PS), alto(HB, '#d2cabd', plano('#8d8f8e'), { equipos: true }));
  cuerpo('Casino (sala)', 2, caja(433, 645, 325, 428), alto(34, '#c9c0b2', plano('#98463a', 'chapa')));
  cuerpo('Casino (servicio)', 1, poli([[433, 312], [540, 292], [645, 284], [645, 325], [433, 325]]), alto(20, '#bdb5a8', plano('#a9adaf', 'chapa')));
  cuerpo('Casino (anexo)', 1, caja(645, 703, 308, 415), alto(20, '#c9c0b2', plano('#9fa3a6', 'chapa')));
  cuerpo('Hotel de Turismo', 13, caja(...TOR), alto(HT, '#c8bca8', plano('#96938c')));
  const CASAS = [['restaurante', 932, 1035, 72, 149, 15, 14], ['galería norte', 932, 975, 149, 236, 18, 12], ['pabellón norte', 878, 932, 200, 270, 15, 12], ['casa central', 932, 1006, 236, 420, 23, 14], ['casa del gablete', 868, 932, 356, 412, 32, 14], ['ala sur', 932, 1002, 420, PS - 4, 21, 14], ['ala este', 1006, 1104, 360, 420, 17, 13]];
  for (const [n, s0, s1, o0, o1, h, r] of CASAS) cuerpo('Hotel de Turismo (' + n + ')', 2, caja(s0, s1, o0, o1), alto(h, blanco, aguas(r)));

  // veredas del casino y solados del hotel: van después de los edificios, que solo se apoyan sobre pasto
  const DECK = [724, 822, 212, 410], PATIO = [822, 932, 270, 356];
  L.tiles.push([FRENTE, T.SIDE, [T.GRASS]], [PELL, T.SIDE, [T.GRASS]], [caja(...DECK), T.SIDE, [T.GRASS]], [caja(...PATIO), T.SIDE, [T.GRASS]]);
  const SENDA = [[880, 78], [905, 110], [905, 200], [850, 215], [850, 300]]; // de la verja al patio de la fuente
  for (let i = 0; i + 1 < SENDA.length; i++) { const [a, b] = [SENDA[i], SENDA[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[1] - a[1]) / l * 8, v = (b[0] - a[0]) / l * 8; L.tiles.push([poli([[a[0] + u, a[1] - v], [b[0] + u, b[1] - v], [b[0] - u, b[1] + v], [a[0] - u, a[1] + v]]), T.SIDE, [T.GRASS]]); }

  // lo que frena a quien camina: la pileta, el agua del frente del casino, las verjas (con sus portones abiertos) y la fuente
  const muro = (...q) => L.walls.push(poli(q)), corre = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * d, -(b[0] - a[0]) / l * d]; };
  muro([PIL[0], PIL[2]], [PIL[1], PIL[2]], [PIL[1], PIL[3]], [PIL[0], PIL[3]], [PIL[0], PIL[2]]);
  const FOSO = CURVA.slice(1).map((p, i, q) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], [u, v] = corre(a, b, 17); return [p[0] + u, p[1] + v]; }); // borde de afuera del agua
  muro(CURVA[1], ...FOSO, CURVA[4]);
  const PORTON = 4; // tramo de la verja donde está la entrada peatonal, frente al restaurante
  const TRAMOS = CERCO.slice(1).map((b, i) => [CERCO[i], b]), medio = ([a, b], k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const VERJA = []; TRAMOS.forEach((q, i) => { if (i === PORTON - 1) VERJA.push([q[0], medio(q, 0.55)]); else if (i === PORTON) VERJA.push([medio(q, 0.4), q[1]]); else VERJA.push(q); });
  const HIERRO = [[[1106, -62], [1106, 150]], [[1106, 176], [1106, 232]], [[1106, 424], [1106, PS]], [[1106, PS], [1008, PS]], [[928, PS], [736, PS]]];
  for (const q of [...VERJA, ...HIERRO]) muro(...q); muro([728, 192], [728, 415]);
  const FUE = [866, 313]; L.round.push([...t(...FUE), 0.9]);

  // palmeras y árboles, según la satelital
  for (const [s, o, r, k] of [[165, 409, 1.5, 1], [196, 389, 1.5, 1], [240, 364, 1.4, 1], [262, 353, 1.4, 1], [300, 339, 1.4, 1], [60, 500, 2, 0], [84, 478, 1.8, 0], [712, 285, 2.6, 0], [716, 436, 0, 0],
    [735, 222, 1.9, 1], [812, 222, 1.9, 1], [812, 400, 1.9, 1], [838, 262, 2, 1], [838, 372, 2, 1], [858, 362, 1.8, 1], [832, 190, 3, 0], [860, 160, 3.2, 0], [815, 170, 2.6, 0], [770, 205, 1.8, 1], [880, 128, 1.9, 1], [925, 62, 1.9, 1],
    [760, 440, 3.2, 0], [805, 470, 3.4, 0], [850, 440, 3, 0], [895, 470, 3.2, 0], [760, 490, 2.6, 0], [1030, 470, 3.2, 0], [1078, 455, 3, 0], [1050, 500, 2.4, 0], [970, 20, 3, 0], [1070, 90, 2.8, 0], [1080, 200, 2.2, 0], [990, 185, 2, 3]]) if (r) P.trees.push([...t(s, o), r, k]);
  for (const [s, o] of [[730, 268], [730, 310], [730, 352], [810, 262], [810, 306], [810, 348]]) P.parasols.push([...t(s, o), 1.5]);
  const luz = (s, o, r, a, b, c) => L.lights.push([...t(s, o), r, a, b, c]);
  luz(382, 318, 90, 1.7, 1.35, 0.8); luz(375, 526, 90, 1.7, 1.35, 0.8); luz(210, 372, 80, 1.3, 1.2, 0.9); luz(75, 498, 70, 1.6, 1.1, 0.6); luz(768, 315, 100, 0.8, 1.35, 1.6); luz(885, 313, 80, 1.5, 1.2, 0.7); luz(890, 80, 70, 1.4, 1.15, 0.7); luz(1112, 296, 70, 1.4, 1.2, 0.8); luz(560, 526, 80, 1.3, 1.1, 0.7);

  // ================================================================ piso
  const X = v => (v + 0.5) * TS, piso0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    piso0(g, ox, oy, size); const x = X(A0[0]) - ox, y = X(A0[1]) - oy; if (x > size + 60 || x < -1180 || y > size + 80 || y < -640) return;
    g.save(); g.translate(x, y); g.transform(CU, SU, -SU, CU, 0, 0);
    const R = (s0, s1, o0, o1, c) => { g.fillStyle = c; g.fillRect(s0, o0, s1 - s0, o1 - o0); }, traza = q => { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); };
    const juntas = (s0, s1, o0, o1, d, c) => { g.strokeStyle = c; g.lineWidth = 0.5; g.beginPath(); for (let s = s0; s <= s1; s += d) { g.moveTo(s, o0); g.lineTo(s, o1); } for (let o = o0; o <= o1; o += d) { g.moveTo(s0, o); g.lineTo(s1, o); } g.stroke(); };
    // vereda rosada del casino, con la terraza de la punta más oscura
    g.save(); traza([[46, 493], [72, 474], [100, 446], [143, 412], [225, 358], [280, 334], [335, 320], [433, 296], [433, 340], [100, 470], [100, PS + 4], [46, PS + 4]]); g.closePath(); g.clip(); R(40, 440, 290, 530, '#c9a08c'); juntas(40, 440, 290, 530, 6, 'rgba(110,60,45,.3)'); R(40, 100, 440, 530, '#8d7a6c'); juntas(40, 100, 440, 530, 8, 'rgba(50,35,30,.35)'); g.restore();
    // el hotel: senda, patio de la fuente, solárium y pileta
    g.lineJoin = 'round'; for (const [w, c] of [[17, '#9a8a78'], [15, '#c9b8a2']]) { g.strokeStyle = c; g.lineWidth = w; traza(SENDA); g.stroke(); }
    R(PATIO[0], PATIO[1], PATIO[2], PATIO[3], '#a89c90'); juntas(PATIO[0], PATIO[1], PATIO[2], PATIO[3], 8, 'rgba(70,55,50,.3)');
    g.fillStyle = '#e6dcc6'; g.beginPath(); g.roundRect(DECK[0] + 2, DECK[2], DECK[1] - DECK[0] - 2, DECK[3] - DECK[2], 14); g.fill(); g.save(); g.clip(); juntas(DECK[0], DECK[1], DECK[2], DECK[3], 7, 'rgba(120,100,70,.22)'); g.restore();
    const [a, b, c, d] = PIL, ag = g.createLinearGradient(0, c, 0, d); ag.addColorStop(0, '#7fd3e6'); ag.addColorStop(1, '#2f9fcc'); R(a - 3, b + 3, c - 3, d + 3, '#f4f1e8'); R(a - 1.2, b + 1.2, c - 1.2, d + 1.2, '#2c6fae'); g.fillStyle = ag; g.fillRect(a, c, b - a, d - c);
    g.save(); g.beginPath(); g.rect(a, c, b - a, d - c); g.clip(); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 0.8; for (let i = 0; i < 46; i++) { const u = a + (i * 37 % 59), v = c + (i * 53 % 136); g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + 4, v - 3, u + 8, v); g.quadraticCurveTo(u + 11, v + 2, u + 14, v - 1); g.stroke(); } g.restore();
    g.restore();
  };

  // ================================================================ frentes dibujados
  const cl = '#c2b9ab', osc = '#81786c', oro = '#cdb878', vid = '#3b5f8c', som = 'rgba(40,32,24,.28)', bronce = '#a8884a';
  const estrias = (d, s0, s1, z0, z1) => { for (let s = s0; s < s1; s += 2.4) d.R(s, s + 0.7, z0, z1, som); };
  const vidriera = (d, s, w, z0, z1, o) => { d.vent(s, w, z0, z1, { marco: '#d8cfa6', m: 0.6, hoja: vid, cruz: '#cfc394', ...o }); for (let e = -w + w / 2; e < w - 0.5; e += w / 2) d.R(s + e - 0.15, s + e + 0.15, z0, z1, '#cfc394'); };
  // frente a la Costanera: tres hileras de vidrio unidas por paños dorados y parapeto estriado
  const costa = (n, frontis) => d => {
    const { W, H } = d, q = W / n; d.R(0, W, 0, H, gris); d.R(0, W, 0, 3, osc);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * q, w = Math.min(8, q * 0.3);
      if (frontis) { d.arco(s, w + 1.6, 3, 38, cl); vidriera(d, s, w, 3, 36, { arco: 1 }); vidriera(d, s, w * 0.8, 42, 50); }
      else { d.R(s - w - 0.6, s + w + 0.6, 3, 52.6, oro); vidriera(d, s, w, 3, 13); vidriera(d, s, w, 19, 36); vidriera(d, s, w, 41, 52); d.R(s - w, s + w, 15.8, 16.2, som); d.R(s - w, s + w, 38.4, 38.8, som); } }
    d.R(0, W, 54, 55.4, cl); d.R(0, W, 53.5, 54, som); estrias(d, 1, W, 56, H - 1.4); d.R(0, W, H - 1.4, H, cl);
  };
  const entradaN = d => { const { W, H } = d; d.R(0, W, 0, H, gris); for (const s of [W * 0.28, W * 0.7]) { vidriera(d, s, 14, 26, 41); d.vent(s, 15, 1, 14, { marco: bronce, hoja: '#1c1714', cruz: bronce, luz: 1 }); } for (let i = 0; i < 5; i++) vidriera(d, (i + 0.5) * W / 5, W / 10 - 1, 45, 52); d.R(0, W, 42.6, 43.6, cl); d.R(0, W, H - 2, H, cl); };
  const pellegrini = d => { // costado largo: pilastras, ventanas arriba y planta baja casi ciega
    const { W, H } = d, n = 6, q = (W - 24) / n; d.R(0, W, 0, H, gris); d.R(0, W, 0, 2, osc); d.R(0, W, 14.6, 16.4, cl); d.R(0, W, 14, 14.6, som);
    for (let i = 0; i < n; i++) { const s = 24 + (i + 0.5) * q; if (i % 3 === 0) { d.vent(s, 4, 0.6, 11.6, { marco: cl, hoja: bronce, cruz: '#6d5526', ciega: 1 }); d.hilada(s - 4, s + 4, 1.4, 11, 1.2); } else d.vent(s, 3.6, 5, 11, { marco: cl, hoja: '#2f3a42' });
      d.R(s - 6, s + 6, 36, 53.4, cl); d.R(s - 5, s + 5, 37, 41, oro); vidriera(d, s, 5, 42, 52.4); for (const z of [20, 25, 30]) d.R(s - q * 0.36, s + q * 0.36, z, z + 0.7, som); }
    d.R(0, W, 55, 56.2, cl); d.R(0, W, 54.5, 55, som); d.R(0, W, H - 1.4, H, cl);
  };
  const entradaS = d => { const { W, H } = d; d.R(0, W, 0, H, '#b5ac9f'); d.arco(W * 0.42, 22, 23, 52, cl); d.arco(W * 0.42, 20, 23, 50, '#c9c1b4'); for (const z of [28, 35, 42]) for (const s of [6, W - 12, W - 26]) d.R(s - 5, s + 6, z, z + 0.8, som); for (const s of [14, 39, 64]) { d.vent(s, 10, 0.6, 13, { marco: bronce, hoja: '#1c1714', cruz: bronce, luz: 1 }); } d.R(0, W, H - 2, H, cl); };
  const punta = d => { const { W, H } = d; d.R(0, W, 0, H, gris); vidriera(d, W * 0.36, 7, 38, 51); d.vent(W * 0.4, 9, 1, 13, { marco: bronce, hoja: '#1c1714', luz: 1 }); d.R(0, W, 55, 56.4, cl); d.R(0, W, H - 1.4, H, cl); };
  const salones = d => { const { W, H } = d, n = 11, q = W / n, p = '#d2cabd'; d.R(0, W, 0, H, p); d.R(0, W, 0, 4, '#bdb4a6'); for (let i = 0; i < n; i++) { const s = (i + 0.5) * q; d.arco(s, q / 2 - 1.6, 4, 14.4, '#e2dbcf'); d.vent(s, q / 2 - 2.4, 4, 13.4, { arco: 1, hoja: '#2a2724', ciega: 1 }); for (let e = -q / 2 + 3; e < q / 2 - 2.4; e += 1.3) d.R(s + e, s + e + 0.4, 4, 9, '#0f0f10'); d.R(s - q / 2 + 2.4, s + q / 2 - 2.4, 8.7, 9.2, '#0f0f10'); d.vent(s, q / 2 - 1.8, 19, 25, { marco: '#a39a8c', hoja: '#3a4238', cruz: '#a08c50' }); } d.R(0, W, 16, 16.8, som); d.R(0, W, H - 1.6, H, '#e2dbcf'); };
  const liso = (p, n, z0, z1) => d => { const { W, H } = d; d.R(0, W, 0, H, p); d.R(0, W, 0, 2, '#9c9386'); for (let i = 0; i < n; i++) d.vent((i + 0.5) * W / n, 3, z0, z1, { marco: '#e6dfd0', hoja: '#33404a' }); d.R(0, W, H - 1.2, H, '#ded6c8'); };
  // muro cortina de la torre: paños bronce con algunos azules y piezas prendidas de noche
  const cortina = d => { const { W, H, g } = d, nc = 20, nf = Math.round(H / 10.4), a = W / nc, b = H / nf; let k = 7; const az = () => (k = k * 16807 % 2147483647) / 2147483647; d.R(0, W, 0, H, '#54524e');
    for (let f = 0; f < nf; f++) for (let c = 0; c < nc; c++) { const r = az(), s = c * a, z = f * b; d.R(s + 0.25, s + a - 0.25, z + 2.6, z + b - 0.3, r < 0.14 ? '#35588c' : r < 0.5 ? '#6f6a60' : r < 0.8 ? '#5f6468' : '#7d7668'); d.R(s + 0.25, s + a - 0.25, z + 0.3, z + 2.2, '#48484a'); }
    const br = g.createLinearGradient(0, 0, W, H); br.addColorStop(0, 'rgba(150,190,225,.36)'); br.addColorStop(0.5, 'rgba(120,150,180,.06)'); br.addColorStop(1, 'rgba(20,25,35,.2)'); g.fillStyle = br; g.fillRect(0, 0, W, H); };
  const prender = (hoja, W, H) => { const h = hoja.noche.getContext('2d'), nf = Math.round(H / 10.4), a = W / 20, b = H / nf; let k = 41; h.fillStyle = '#ffdc9c'; for (let f = 0; f < nf; f++) for (let c = 0; c < 20; c += 2) { k = k * 16807 % 2147483647; if (k % 100 < 34) for (const e of [0, 1]) h.fillRect((c + e) * a + 0.3, H - (f + 1) * b + 0.4, a - 0.6, b - 3); } };
  const casa = (n, filas) => d => { const { W, H } = d; d.R(0, W, 0, H, blanco); d.R(0, W, 0, 5, '#a9654e'); for (let s = 0, i = 0; s < W; s += 4, i++) { d.R(s, s + 3.6, i % 2 ? 0 : 0.4, i % 2 ? 2.4 : 2.8, ['#b8735a', '#9d5b46', '#c28268'][i % 3]); d.R(s + 1, s + 4.4, 3, 4.8, ['#a7644e', '#c28268', '#94523e'][i % 3]); } for (const [z0, z1] of filas) for (let i = 0; i < n; i++) d.vent((i + 0.5) * W / n, 2.6, z0, z1, { marco: '#7a4a2c', m: 0.6, hoja: '#2c343a', cruz: '#7a4a2c' }); };

  // letras corpóreas: trazos sobre una grilla de 4 x 6
  const ABC = { C: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]], A: [[[0, 0], [2, 6], [4, 0]], [[0.8, 2.2], [3.2, 2.2]]], S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3.2], [3, 2.8], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]], I: [[[2, 0], [2, 6]], [[1, 0], [3, 0]], [[1, 6], [3, 6]]], N: [[[0, 0], [0, 6], [4, 0], [4, 6]]], O: [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]], T: [[[2, 0], [2, 6]], [[0, 6], [4, 6]]], E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]], L: [[[0, 6], [0, 0], [4, 0]]] };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), { Geo, rgb, mul, quad4, tri3, obox } = A, { tubo, cil, bola, torneado, cara, nueva } = Z.kit, m = nueva();
    // lo que brilla de noche: una malla con su propia máscara, blanca de día
    const uni = c => { const k = document.createElement('canvas'); k.width = k.height = 4; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 4, 4); return k; }, neon = Geo(); sale.push({ g: neon, dibujo: uni('#fff'), noche: uni('#ffe9c0') });
    const cg = rgb(gris), cc = rgb(cl), co = rgb(osc), hi = rgb('#26282b'), bl = rgb('#f4f2ec'), pied = rgb('#b06a52'), Q = (s, o, z = 0) => { const q = t(s, o); return [X(q[0]), X(q[1]), z]; };
    const B = (s0, s1, o0, o1, z0, z1, col, tapa) => { const c = Q((s0 + s1) / 2, (o0 + o1) / 2); obox(m, c[0], c[1], CU, SU, Math.abs(s1 - s0) / 2, Math.abs(o1 - o0) / 2, z0, z1, tapa || col, mul(col, 0.92)); };
    const F = (a, b) => cara(t(...a), t(...b)); // a queda a la izquierda, mirando el frente desde afuera
    const lam = (f, H, pinta, z = 0, s0 = 0, s1 = f.W, o = 0.35) => { f.lamina(H, pinta, s0, s1, o); const h = sale[sale.length - 1]; if (z) for (let n = 2; n < h.g.pos.length; n += 3) h.g.pos[n] += z; return h; };
    const letras = (f, txt, s, z, alto, o, col, g = neon, r = alto * 0.085) => { const e = alto / 6; [...txt].forEach((c, i) => { for (const tr of ABC[c]) for (let k = 0; k + 1 < tr.length; k++) for (const p of [0, r]) tubo(g, f.P(s + (i * 5.6 + tr[k][0]) * e, z + tr[k][1] * e, o + p), f.P(s + (i * 5.6 + tr[k + 1][0]) * e, z + tr[k + 1][1] * e, o + p), r, r, col, 4, 2); }); };
    const ancho = (txt, alto) => ((txt.length - 1) * 5.6 + 4) * alto / 6;
    const remate = (x, y, r, z0, z1) => { cil(m, x, y, r, r, z0, z1, cc, 10); torneado(m, x, y, [[r * 1.4, z1], [r * 1.4, z1 + 1.6], [r * 0.9, z1 + 2.2], [r * 0.9, z1 + 5], [r * 1.3, z1 + 5.4], [r * 0.9, z1 + 7], [0.2, z1 + 8.4]], co, 8); };
    const reja = (a, b, z0, z1, paso = 3) => { const f = F(b, a), n = Math.max(1, Math.round(f.W / paso)); for (const z of [z0 + 1, z1 - 1]) f.caja(m, 0, f.W, -0.3, 0.3, z - 0.3, z + 0.3, hi); for (let i = 0; i <= n; i++) { const p = f.P(f.W * i / n, 0, 0); obox(m, p[0], p[1], 1, 0, 0.22, 0.22, z0, z1 + 0.8, hi, hi); } };

    // ---------------------------------------------------------------- casino: frente curvo, columnas con remate, frontis y agua al pie
    const SEG = CURVA.slice(1).map((b, i) => F(b, CURVA[i])), nv = [1, 3, 2, 2];
    SEG.forEach((f, i) => { lam(f, HC, costa(nv[i], i === 1)); f.caja(m, -0.4, f.W + 0.4, -2, 1.2, HC - 1, HC + 3, cc); f.caja(m, 0, f.W, 0, 1.4, 54, 55.6, cc);
      for (let k = i ? 1 : 0; k <= nv[i]; k++) { const [x, y] = f.P(f.W * k / nv[i], 0, 0.6); remate(x, y, 2, 0, HC + 4); } });
    { const f = SEG[1], c = f.W / 2, w = 30, z = HC + 3; for (const o of [2.4, -2.4]) tri3(m, f.P(c - w, z, o), f.P(c + w, z, o), f.P(c, z + 13, o), cg); for (const e of [-1, 1]) quad4(m, f.P(c + e * (w + 1.5), z - 0.6, 3.2), f.P(c + e * (w + 1.5), z - 0.6, -3), f.P(c, z + 14, -3), f.P(c, z + 14, 3.2), cc); f.caja(m, c - w, c + w, -2, 2.6, z - 9, z, cg); letras(f, 'CASINO', c - ancho('CASINO', 6) / 2, z - 7.6, 6, 3, rgb('#d8702c')); }
    { const q = [CURVA[1], ...FOSO, CURVA[4]], ag = rgb('#7cc6d4'); for (let i = 0; i < 4; i++) { const a = CURVA[i + 1], b = CURVA[Math.min(4, i + 2)]; if (i < 3) quad4(m, Q(...a, 1.8), Q(...b, 1.8), Q(...FOSO[i + 1], 1.8), Q(...FOSO[i], 1.8), i % 2 ? ag : mul(ag, 1.04)); }
      for (let i = 0; i + 1 < q.length; i++) { const f = F(q[i + 1], q[i]); f.caja(m, -0.6, f.W + 0.6, -1.4, 1.4, 0, 3.4, pied); reja(q[i], q[i + 1], 3.4, 9.4, 9); } }
    // las dos entradas con marquesina y las letras CASINO
    const marquesina = (f, s0, s1, sale2, z, alto) => { f.caja(m, s0, s1, 0, sale2, z, z + 1, rgb('#cbb9a4')); f.caja(m, s0 - 0.6, s1 + 0.6, 0, sale2 + 0.6, z + 1, z + 6, hi); const l = ancho('CASINO', alto); letras(f, 'CASINO', (s0 + s1 - l) / 2, z + 3, alto, sale2 + 1.4, bl); for (let s = s0 + 6; s < s1; s += 12) { const p = f.P(s, z - 0.2, sale2 / 2); bola(neon, p[0], p[1], p[2], 0.8, bl); } };
    { const f = F([XE, 337], CURVA[4]); lam(f, HE, entradaN); f.caja(m, 0, f.W, -2, 1, HE - 1, HE + 2.6, cc); marquesina(f, 4, f.W - 8, 19, 15.6, 12); const p = f.P(f.W * 0.49, 0, 1); cil(m, p[0], p[1], 2.4, 2.4, 22, 44, cc, 10); cil(m, p[0], p[1], 3.4, 3.4, 44, 49, cc, 10); for (const s of [3, f.W - 7]) { const q = f.P(s, 0, 19); cil(m, q[0], q[1], 1.9, 1.9, 0, 34, rgb('#4b4d52'), 10); cil(m, q[0], q[1], 2.8, 2.8, 28, 34, rgb('#3c3e43'), 10); } f.caja(m, 6, f.W - 9, 0, 17, 0, 1.2, rgb('#7d5b4f')); }
    { const f = F([335, PS], [433, PS]); lam(f, HE, entradaS); f.caja(m, 0, f.W, -2, 1, HE - 1, HE + 2.6, cc); marquesina(f, 2, f.W - 10, 14, 15.6, 12); for (const s of [27, 77]) { const p = f.P(s, 0, 2); cil(m, p[0], p[1], 2.2, 2.2, 0, 15.6, cc, 10); cil(m, p[0], p[1], 2, 2, 22, 52, cc, 10); } }
    // costado de Pellegrini con sus faroles de jaula, y el balcón redondo de la esquina
    const farolon = (x, y, z0, z1, r) => { cil(neon, x, y, r * 0.82, r * 0.82, z0, z1, rgb('#e9ece6'), 10); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; tubo(m, [u, v, z0], [u, v, z1], 0.3, 0.3, hi, 4); } for (let z = z0; z <= z1 + 0.1; z += (z1 - z0) / Math.max(2, Math.round((z1 - z0) / 6))) cil(m, x, y, r * 1.08, r * 1.08, z - 0.35, z + 0.35, hi, 10); torneado(m, x, y, [[0.3, z0 - r * 1.2], [r * 0.7, z0 - r * 0.7], [r * 1.05, z0]], hi, 10); torneado(m, x, y, [[r * 1.05, z1], [r * 0.7, z1 + r * 0.7], [0.3, z1 + r * 1.2]], hi, 10); };
    { const f = F([100, PS], [335, PS]); lam(f, HC, pellegrini); f.caja(m, 0, f.W, -2, 1.2, HC - 1, HC + 2, cc); f.caja(m, 0, f.W, 0, 1.6, 14.6, 16.4, cc); const q = (f.W - 24) / 6; for (let i = 0; i <= 6; i++) { const s = Math.min(f.W - 2, 24 + i * q); f.caja(m, s - 2, s + 2, 0, 1.8, 0, HC, cg); if (i < 6) { const p = f.P(s + q / 2, 0, 3.4); farolon(p[0], p[1], 22, 32, 2.4); } }
      const [x, y] = f.P(12, 0, 0); cil(m, x, y, 12, 12, 16.4, 18, cc, 20); cil(m, x, y, 12.4, 12.4, 18, 23, cg, 20); cil(m, x, y, 7, 7, 49, 55, cc, 16); cil(m, x, y, 3.4, 3.4, 0, 16.4, cc, 12); }
    // la punta: jaula de hierro de la escalera, ascensor de vidrio y el cartel arriba
    { const f = F(CURVA[0], [100, PS]); lam(f, HC, punta); f.caja(m, 0, f.W, -2, 1.2, HC - 1, HC + 3, cc); const [x, y] = f.P(28, 0, 0), R = 15; for (const z of [18, 28, 38, 48]) cil(m, x, y, R - 1.4, R - 1.4, z, z + 1.8, z > 20 ? cc : hi, 20); cil(m, x, y, 5, 5, 0, 18, co, 10); cil(m, x, y, 7, 7, 19, 55, rgb('#4a4d52'), 12); cil(m, x, y, R + 1, R + 1, 55, 59, hi, 20); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28319, u = x + Math.cos(a) * R, v = y + Math.sin(a) * R; tubo(m, [u, v, 17], [u, v, 56], 0.4, 0.4, hi, 4); }
      const [ax, ay] = f.P(10, 0, 9); farolon(ax, ay, 16, 58, 4.6); cil(m, ax, ay, 1.4, 1.4, 0, 12, hi, 8);
      const cartel = d => { const { W, H, g } = d; d.R(0, W, 0, H, '#93a04a'); for (let s = 0; s < W; s += 2.6) d.R(s, s + 0.4, 0, H, 'rgba(50,60,20,.4)'); for (const [s, z, a] of [[W / 2 - 6, H * 0.3, -0.3], [W / 2 + 6, H * 0.3, 0.35]]) { g.save(); g.translate(s, H - z); g.rotate(a); g.fillStyle = '#c22a2e'; g.beginPath(); g.roundRect(-3.6, -3.6, 7.2, 7.2, 1.4); g.fill(); g.fillStyle = '#fff'; for (const [u, v] of [[-1.7, -1.7], [1.7, 1.7], [0, 0], [-1.7, 1.7], [1.7, -1.7]]) { g.beginPath(); g.arc(u, v, 0.7, 0, 7); g.fill(); } g.restore(); } d.texto('SUERTE', W / 2, H * 0.76, 6, '#fdf6dc', W * 0.8); };
      B(99, 131, 484, 513, HC, HC + 4, co); B(98, 132, 483, 514, HC + 4, HC + 22, rgb('#7d8a3c'), hi); for (const [a, b] of [[[98, 483], [98, 514]], [[98, 514], [132, 514]], [[132, 483], [98, 483]], [[132, 514], [132, 483]]]) { const h = lam(F(a, b), 18, cartel, HC + 4), n = h.noche.getContext('2d'); n.save(); n.setTransform(1, 0, 0, 1, 0, 0); n.globalAlpha = 0.6; n.drawImage(h.dibujo, 0, 0, h.noche.width, h.noche.height); n.restore(); } }
    // terraza de la punta: canteros con verde, pérgola y mesas
    { const q = [[100, 448], [74, 476], [48, 495], [48, PS - 2], [92, PS - 2]]; for (let i = 0; i + 1 < q.length; i++) { const f = F(q[i], q[i + 1]); f.caja(m, 0, f.W, -3, 0, 0, 4.4, rgb('#c3a08c')); f.caja(m, 0.4, f.W - 0.4, -2.6, 0.4, 4.4, 6.6, rgb('#5f8f35')); }
      for (const [s, o] of [[56, 497], [70, 506], [84, 494], [90, 506]]) { const [x, y] = Q(s, o); cil(m, x, y, 2.4, 2.4, 4, 4.5, hi, 8); cil(m, x, y, 0.4, 0.4, 0, 4, hi, 5); for (const [u, v] of [[4, 0], [-4, 0]]) { B(s + u - 1.1, s + u + 1.1, o + v - 1.1, o + v + 1.1, 2.2, 2.6, hi); B(s + u * 1.3 - 0.2, s + u * 1.3 + 0.2, o - 1.1, o + 1.1, 0, 5.4, hi); } }
      for (const [s, o] of [[84, 464], [98, 450], [116, 441], [98, 474]]) { const [x, y] = Q(s, o); cil(m, x, y, 0.7, 0.7, 0, 15, hi, 6); } quad4(m, Q(82, 463, 15), Q(98, 447, 15), Q(120, 438, 16), Q(100, 476, 16), rgb('#7a4438')); }

    // ---------------------------------------------------------------- casino: salones de Pellegrini, sala con paneles solares y fondos
    { const f = F([433, PS], [722, PS]); lam(f, HB, salones); f.caja(m, 0, f.W, 0, 3, 14.6, 17.4, rgb('#d9d1c4')); f.caja(m, 0, f.W, -2, 0.8, HB - 0.6, HB + 2.4, rgb('#ddd5c8')); f.caja(m, 2, 22, 0, 4, 0, 13, rgb('#3a3432')); lam(F([722, PS], [722, 428]), HB, liso('#d2cabd', 4, 17, 25)); lam(F([722, 428], [645, 428]), HB, liso('#d2cabd', 3, 17, 25)); }
    lam(F([645, 284], [540, 292]), 20, liso('#bdb5a8', 5, 9, 15)); lam(F([540, 292], [433, 312]), 20, liso('#bdb5a8', 5, 9, 15)); lam(F([703, 308], [645, 308]), 20, liso('#c9c0b2', 3, 8, 15)); lam(F([703, 415], [703, 308]), 20, liso('#c9c0b2', 5, 8, 15));
    for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) { const s = 452 + c * 14, o = 340 + r * 16, az = rgb((r + c) % 4 ? '#1e2836' : '#263447'); quad4(m, Q(s, o + 11, 35), Q(s + 13, o + 11, 35), Q(s + 13, o, 39), Q(s, o, 39), az); quad4(m, Q(s, o + 5.6, 37.1), Q(s + 13, o + 5.6, 37.1), Q(s + 13, o + 5.2, 37.3), Q(s, o + 5.2, 37.3), rgb('#8fa0b0')); }
    for (const [s, o] of [[350, 420], [372, 420], [394, 440], [350, 460], [455, 415], [500, 414], [550, 414], [600, 414]]) { B(s - 6, s + 6, o - 4, o + 4, s < 433 ? HE : 34, (s < 433 ? HE : 34) + 6, rgb('#c9cbca')); const [x, y] = Q(s, o); cil(m, x, y, 3, 3, (s < 433 ? HE : 34) + 6, (s < 433 ? HE : 34) + 6.6, hi, 10); }

    // ---------------------------------------------------------------- hotel: la torre
    { const [s0, s1, o0, o1] = TOR, be = rgb('#c8bca8'), bv = rgb('#f1eee6'), Zc = 24, HV = HT - Zc;
      for (const [a, b] of [[[s0, o0], [s0, o1]], [[s1, o1], [s1, o0]]]) { const f = F(a, b), h = lam(f, HV, cortina, Zc, 0, f.W, 1.2); prender(h, f.W, HV); f.caja(m, 0, f.W, 0, 1, Zc - 1.6, Zc, hi);
        for (const s of [f.W * 0.2, f.W * 0.82]) f.caja(m, s - 2, s + 2, 0, 4.4, 0, HT + 12, bv); f.caja(m, -2, f.W + 2, 1, 4.4, HT + 8, HT + 12, bv); }
      // las caras ciegas: hormigón con juntas y el vidrio que dobla en las esquinas
      for (const [a, b] of [[[s1, o0], [s0, o0]], [[s0, o1], [s1, o1]]]) { const f = F(a, b), l = 13; for (const [u, v] of [[0, l], [f.W - l, f.W]]) lam(f, HV, d => { d.R(0, d.W, 0, d.H, '#44566a'); for (let z = 0; z < d.H; z += 10.55) { d.R(0, d.W, z, z + 1.4, '#2f3942'); } for (let s = 0; s <= d.W; s += 4.3) d.R(s, s + 0.3, 0, d.H, '#2f3942'); }, Zc, u, v, 0.8);
        f.caja(m, l, f.W - l, 0, 2.4, 0, HT + 5, be); for (let z = 12; z < HT; z += 12.6) f.caja(m, l, f.W - l, 2.4, 2.55, z, z + 0.4, mul(be, 0.76)); }
      for (const o of [o0 + 1, o1 - 1]) B(s0 - 4.4, s1 + 4.4, o - 1.6, o + 1.6, HT + 8.6, HT + 12, bv); // el marco abierto de la azotea
      B(s0 + 26, s1 - 24, o0 + 34, o1 - 30, HT, HT + 11, be, rgb('#b8b4aa')); B(s0 + 34, s0 + 50, o0 + 12, o0 + 24, HT, HT + 5, rgb('#c9cbca'));
      const w = F([s0, o0], [s0, o1]), e = F([s1, o1], [s1, o0]); for (const f of [w, e]) letras(f, 'HOTEL', f.W * 0.24, HT + 12.6, 9, 3, rgb('#f6efdc'));
      e.caja(m, 30, 92, 0, 12, 18, 21, hi); for (const s of [32, 90]) e.caja(m, s - 1, s + 1, 10, 12, 0, 18, bv); lam(e, 17, d => { d.R(0, d.W, 0, 17, '#4a453e'); for (let i = 0; i < 6; i++) d.vent((i + 0.5) * d.W / 6, 4.4, 0.6, 14, { hoja: '#2b3338', luz: 1 }); }, 0, 30, 92); } // la entrada, sobre Entre Ríos

    // ---------------------------------------------------------------- hotel: las casas de teja alrededor de la pileta
    for (const [, s0, s1, o0, o1, h] of CASAS) { const filas = h > 30 ? [[8, 14], [20, 27]] : h > 20 ? [[8, 14], [16.4, 21]] : [[7, 12.6]]; for (const [a, b] of [[[s0, o0], [s0, o1]], [[s1, o1], [s1, o0]], [[s1, o0], [s0, o0]], [[s0, o1], [s1, o1]]]) { const f = F(a, b), n = Math.max(2, Math.round(f.W / 17)); if (a[0] === 1104 || b[0] === s0 && s0 === 1006 && o0 === 236) { if (s0 !== 1006) continue; } lam(f, h, casa(n, filas)); } }
    { const f = F([932, 272], [932, 354]), tj = rgb(teja), mad = rgb('#5b3a26'); quad4(m, f.P(0, 15.4, 0), f.P(f.W, 15.4, 0), f.P(f.W, 9.6, 21), f.P(0, 9.6, 21), tj); quad4(m, f.P(0, 14.6, 0), f.P(f.W, 14.6, 0), f.P(f.W, 9, 21), f.P(0, 9, 21), mad); for (let s = 2; s < f.W; s += 3.4) tubo(m, f.P(s, 15.7, 0), f.P(s, 9.9, 21), 0.5, 0.5, mul(tj, 1.12), 4); // la galería que mira a la pileta
      for (let i = 0; i <= 5; i++) { const s = 1.5 + i * (f.W - 3) / 5; f.caja(m, s - 0.9, s + 0.9, 18, 19.8, 0, 9.8, mad); if (i < 5 && i !== 2) { const s2 = s + (f.W - 3) / 5; f.caja(m, s, s2, 18.4, 19.2, 4.4, 5.2, bl); for (let e = s + 1.8; e < s2; e += 2) f.caja(m, e - 0.3, e + 0.3, 18.5, 19.1, 0, 4.4, bl); } } }
    for (const [s, o, z] of [[1008, 84, 38], [944, 180, 34], [946, 440, 40], [1060, 404, 36]]) { B(s - 3, s + 3, o - 3, o + 3, 14, z - 3, pied); B(s - 3.8, s + 3.8, o - 3.8, o + 3.8, z - 3, z - 1.6, rgb('#d8cfbc')); B(s - 2, s + 2, o - 2, o + 2, z - 1.6, z, hi); } // chimeneas

    // ---------------------------------------------------------------- pileta, reposeras y la fuente del patio
    { const [a, b, c, d] = PIL, bo = rgb('#f3efe4'); B(a - 3, b + 3, c - 3, c, 0, 1, bo); B(a - 3, b + 3, d, d + 3, 0, 1, bo); B(a - 3, a, c, d, 0, 1, bo); B(b, b + 3, c, d, 0, 1, bo); B(a + 20, b - 20, c - 13, c - 2, 0, 3, bo, rgb('#86d3e4')); for (const s of [a + 6, b - 6]) for (const e of [-1.6, 1.6]) { tubo(m, Q(s + e, d + 2, 0), Q(s + e, d + 1, 5), 0.3, 0.3, rgb('#c9d0d4'), 5); tubo(m, Q(s + e, d + 1, 5), Q(s + e, d - 3, 1), 0.3, 0.3, rgb('#c9d0d4'), 5); }
      for (let i = 0; i < 12; i++) { const der = i % 2, s = der ? 806 : 727, o = 262 + (i >> 1) * 20, az = rgb('#2f62b0'), k = der ? 1 : -1; B(s, s + 9, o - 2.2, o + 2.2, 1.6, 2.4, i % 3 ? az : bl); const q0 = der ? s + 9 : s, q1 = q0 + k * 3.6; quad4(m, Q(q0, o - 2.2, 2.4), Q(q0, o + 2.2, 2.4), Q(q1, o + 2.2, 6), Q(q1, o - 2.2, 6), i % 3 ? az : bl); for (const e of [0.6, 8.4]) B(s + e - 0.3, s + e + 0.3, o - 2, o + 2, 0, 1.6, bl); }
      const [x, y] = Q(...FUE), pd = rgb('#d9d2c2'); tubo(m, [x, y, 0], [x, y, 3], 11, 11, pd, 4); tubo(m, [x, y, 3], [x, y, 3.2], 9.4, 9.4, rgb('#79c3d6'), 4); torneado(m, x, y, [[3, 3], [2, 6], [1.4, 9], [4.4, 11], [4.4, 12]], pd, 10); cil(m, x, y, 0.5, 0.2, 12, 17, rgb('#dff2f8'), 6); }

    // ---------------------------------------------------------------- verja: muro de piedra colorada con reja negra sobre la Costanera, reja sola en las otras calles
    for (const [a, b] of VERJA) { const f = F(b, a), n = Math.max(1, Math.round(f.W / 5)); f.caja(m, 0, f.W, -1.3, 1.3, 0, 6, mul(pied, 0.94)); for (let i = 0; i < n; i++) f.caja(m, i * f.W / n + 0.3, (i + 1) * f.W / n - 0.3, 1.3, 1.6, i % 2 ? 0.6 : 3, i % 2 ? 2.8 : 5.6, rgb(['#c58066', '#a45a44', '#b8735a'][i % 3])); reja(a, b, 6, 12); for (const p of [a, b]) { B(p[0] - 1.8, p[0] + 1.8, p[1] - 1.8, p[1] + 1.8, 0, 13.6, pied); B(p[0] - 2.2, p[0] + 2.2, p[1] - 2.2, p[1] + 2.2, 13.6, 14.6, rgb('#d8cfbc')); } }
    for (const [a, b] of HIERRO) { const f = F(b, a); f.caja(m, 0, f.W, -1, 1, 0, 2.6, pied); reja(a, b, 2.6, 13); for (const p of [a, b]) { B(p[0] - 1.8, p[0] + 1.8, p[1] - 1.8, p[1] + 1.8, 0, 15, rgb('#b9a78c')); B(p[0] - 2.2, p[0] + 2.2, p[1] - 2.2, p[1] + 2.2, 15, 16, rgb('#d8c8aa')); } }
    { const f = F([728, 192], [728, 415]); f.caja(m, 0, f.W, -1, 1, 0, 11, rgb('#cfc5b4')); } // medianera entre el casino y la pileta
    // juegos de los chicos, en la esquina de la Costanera
    { const s = 1030, o = -15, ro = rgb('#d23a2e'), am = rgb('#e8c02e'), az = rgb('#2f66b8'); for (const [u, v] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) { const [x, y] = Q(s + u, o + v); cil(m, x, y, 0.6, 0.6, 0, 16, az, 6); } B(s - 6, s + 6, o - 6, o + 6, 6.4, 7.2, am); { const c = [[-7, -7], [7, -7], [7, 7], [-7, 7]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; tri3(m, Q(s + a[0], o + a[1], 16), Q(s + b[0], o + b[1], 16), Q(s, o, 23), i % 2 ? ro : mul(ro, 0.86)); } } quad4(m, Q(s + 6, o - 2.4, 7), Q(s + 6, o + 2.4, 7), Q(s + 22, o + 2.4, 0.6), Q(s + 22, o - 2.4, 0.6), ro); for (const e of [-2.6, 2.6]) tubo(m, Q(s + 6, o + e, 8), Q(s + 22, o + e, 1.4), 0.5, 0.5, am, 5); }
    return sale;
  };

  // ================================================================ entrar: el salón es la escena scenes/casino.js
  // Chipa.casino.abrir(o) pone la puerta de un casino en la ciudad: { id (escena), nombre, aviso, desc, puertas: [[x, y] en px] }. La usa también casino_centenario.js
  addEventListener('load', () => {
    const C = window.Chipa; if (!C || !C.scenes || !C.vida) return; const V = C.vida, S = V.S.casino = V.S.casino || { cort: 0, neto: 0 }, G = C.player;
    const libre = () => !C.modal && !(C.missions && C.missions.active) && !C.wantedLevel();
    // se apuesta con la plata del juego, en el momento: si se corta en el medio, lo apostado ya salió del bolsillo. La cortesía de la caja es una sola entre todos los casinos
    const entrar = id => { let neto = 0; return C.scenes.play(id, { saldo: G.score, alMover: n => { neto += n; G.score = Math.max(0, G.score + n); C.savePlayer(); }, cortesia: () => { if (S.cort > 0) return 0; S.cort = 24; V.save(); return 300; } }).then(r => { S.neto += neto; if (neto > 0) V.S.ganado += neto; V.save(); C.savePlayer(); return Object.assign(r || {}, { neto }); }); };
    const abrir = ({ id, nombre, aviso, desc, puertas }) => {
      const cerca = r => !G.car && !G.bus && puertas.some(q => Math.hypot(G.x - q[0], G.y - q[1]) < r), play = () => entrar(id); C.icons.push({ x: puertas[0][0], y: puertas[0][1], color: '#e070ff', ch: '$', name: nombre });
      C.hooks.interact.push(car => { if (car || !cerca(34) || !libre() || C.cars.some(q => !q.wreck && Math.hypot(q.x - G.x, q.y - G.y) < 24)) return false; play().then(r => { if (C.modal) C.closeModal(); C.showMsg(r.neto > 0 ? 'SALISTE GANANDO $' + r.neto.toLocaleString('es-AR') : r.neto < 0 ? 'DEJASTE $' + (-r.neto).toLocaleString('es-AR') + ' EN EL CASINO' : 'SALISTE HECHO', 4); }); return true; });
      let av = 0; C.hooks.update.push(dt => { av -= dt; if (av <= 0 && cerca(48) && libre()) { av = 6; C.showMsg(aviso, 2.6); } });
      if (C.menu) C.menu.MINI.push([nombre, desc, play]); return play;
    };
    C.hooks.update.push(dt => { if (S.cort > 0) S.cort -= dt / 60; }); // cort: horas de juego hasta la próxima cortesía de la caja
    const PUERTAS = [t(382, 322), t(384, 527)].map(q => [(q[0] + 0.5) * TS, (q[1] + 0.5) * TS]); C.casino = { S, PUERTAS, abrir };
    C.casino.play = abrir({ id: 'casino', nombre: 'Casino de la Costa', aviso: 'ENTER: ENTRAR AL CASINO', desc: 'slots, 21, ruleta, póker y más', puertas: PUERTAS });
  });
})();
