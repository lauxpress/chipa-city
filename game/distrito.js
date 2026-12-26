// CHIPA CITY — la espalda del Marriott: Distrito Boulevard (entre Lavalle y Gral. Paz), la explanada de estacionamiento de enfrente
// con su esquina en obra, y el Complejo Costa Sur en la manzana siguiente, con sus dos canchitas de fútbol 5.
// Calcado de la satelital que pasó Lau: E(px, py) y S(px, py) llevan píxeles de esa captura a tiles del mapa ampliado (despl = [0, 909]).
// Se carga después de plazas.js y antes de game.js: suma la calle a la red vial, así que el tránsito también la usa.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, LM = window.LANDMARKS, Z = window.PLAZAS; if (!MD || !L || !LM || !Z || !Z.build3d) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, N = (x, y) => [x + DX, y + DY - 909], px = p => [X(p[0]), X(p[1])], P = MD.props;
  const T = { BLOCK: 0, ROAD: 1, SIDE: 2, GRASS: 3, OSMB: 8, PARK: 9, PATH: 10, YARD: 11, DIRT: 14 }, SUELO = [T.BLOCK, T.OSMB, T.GRASS, T.YARD, T.PATH, T.DIRT, T.PARK];
  const az = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], bil = (Q, u, v) => mezcla(mezcla(Q[0], Q[1], u), mezcla(Q[3], Q[2], u), v); // Q: NO, NE, SE, SO

  // ================================================================ la calle
  // EJE(y): x del eje del boulevard. Corre casi derecho; el hotel del juego está un poco más al este que en la foto y la calle lo respeta.
  const Y0 = 2026.93, Y1 = 2083.55, EJE = y => 756.2 - 2.6 * (y - Y0) / (Y1 - Y0), franja = (a, b, y0, y1) => [N(EJE(y0) + a, y0), N(EJE(y0) + b, y0), N(EJE(y1) + b, y1), N(EJE(y1) + a, y1)];
  // parte la cuadra que pasa por ese punto y devuelve el nodo nuevo; los colectivos que la recorren siguen de largo por las dos mitades
  function esquina([x, y]) {
    const n = MD.nodes, e = MD.edges, id = n.length / 2; let partidas = 0; n.push(x, y);
    for (let i = 0, k = e.length / 4; i < k; i++) {
      if (!(e[4 * i + 2] & 1)) continue; const a = e[4 * i], b = e[4 * i + 1], ax = n[2 * a], ay = n[2 * a + 1], dx = n[2 * b] - ax, dy = n[2 * b + 1] - ay, q = dx * dx + dy * dy; if (!q || Math.abs(ax - x) > 120 || Math.abs(ay - y) > 120) continue;
      const t = ((x - ax) * dx + (y - ay) * dy) / q; if (t < 0.02 || t > 0.98 || Math.hypot(ax + dx * t - x, ay + dy * t - y) > 0.4) continue;
      const nueva = e.length / 4; e.push(id, b, e[4 * i + 2], e[4 * i + 3]); e[4 * i + 1] = id; partidas++;
      for (const r of MD.routes || []) for (let j = r.edges.length - 1; j >= 0; j--) if (r.edges[j] === i) r.edges.splice(j + 1, 0, nueva);
    }
    return partidas ? id : -1;
  }
  const arriba = esquina(N(EJE(Y0), Y0)), abajo = esquina(N(EJE(Y1), Y1));
  if (arriba >= 0 && abajo >= 0) { MD.names.push('Distrito Boulevard'); const k = MD.names.length - 1; MD.edges.push(arriba, abajo, 3, k, abajo, arriba, 3, k); }
  else console.warn('distrito.js: no encontré Lavalle o Gral. Paz para conectar el boulevard');

  // ================================================================ la explanada (enfrente del hotel)
  const EXP = [N(760.2, 2031.4), N(781.6, 2033.9), N(774.1, 2082.5), N(757.8, 2080.6)], p = (u, v) => bil(EXP, u, v), E = (a, b) => { const v = (b - 160 - (a - 425) * 0.14) / 392; return p((a - 425 + 60 * v) / (215 + 20 * v), v); };
  const cuad = (f, u0, v0, u1, v1) => [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)];
  for (const q of [[771.5, 2074], [773, 2042], [775, 2045], [758.4, 2077.5], [754, 2067.5], [780, 2039], [756.6, 2040.5], [762.6, 2077.8], [759, 2064.5], [767.3, 2036], [758.5, 2068.5], [774.2, 2050], [750.2, 2035]]) L.remove.push(N(...q)); // casas genéricas que no existen
  L.tiles.push([franja(-4.6, 4.2, 2029.6, 2080.6), T.SIDE, SUELO], [franja(-7.5, -4, 2030, 2079), T.SIDE, [T.YARD, T.GRASS, T.PATH, T.DIRT]], [franja(-2.3, 2.3, 2027.5, 2083), T.ROAD, [...SUELO, T.SIDE]], [cuad(p, -0.03, 0, 1.03, 1.01), T.SIDE, SUELO]);
  const OBRA = cuad(p, 0, 0.012, 0.98, 0.225), PLAYA = cuad(p, 0.01, 0.24, 0.99, 0.985);
  L.tiles.push([cuad(p, -0.01, 0.005, 0.99, 0.232), T.DIRT, [T.SIDE]]); // tierra: nadie aparece caminando adentro del vallado
  L.sembrados.push(EXP, franja(-6.4, 4.4, 2029, 2081.5));
  // filas de cocheras: [v, u de comienzo, cuántas]; cada fila tiene autos de los dos lados
  const FILAS = [[0.4, 0.24, 6], [0.6, 0.27, 6], [0.8, 0.24, 6]], ANCHO = 2.12, LARGO = 2.5, dirU = (() => { const a = p(0, 0.5), b = p(1, 0.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })(), playones = MD.playones = MD.playones || [];
  const coch = ([v, u], s, t) => { const c = p(u, v); return [c[0] + dirU[0] * s - dirU[1] * t, c[1] + dirU[1] * s + dirU[0] * t]; };
  FILAS.forEach((f, i) => { for (let k = 0; k < f[2]; k++) for (const m of [-1, 1]) if (az(i * 20 + k, m + 3) < 0.55) playones.push([...coch(f, (k + 0.5) * ANCHO, m * LARGO / 2), Math.atan2(dirU[1], dirU[0]) + Math.PI / 2 * (az(k, i + m) < 0.5 ? 1 : -1)]); });
  const DARSENA = [2034, 2058]; for (let y = 2035.6, k = 0; y < 2057; y += 3, k++) if (az(k, 9) < 0.72) playones.push([...N(EJE(y) - 3.35, y), Math.atan2(56.6, -2.6)]);
  const CONTENEDORES = [0.585, 0.65, 0.715].map(v => p(0.115, v)), GARITA = p(0.93, 0.955), MOTOS = [0, 1, 2, 3, 4, 5].map(k => p(0.055 + (k % 2) * 0.05, 0.86 + k * 0.018)), BOCAS = [[0.44, 0.52], [0.8, 0.88]]; // BOCAS: entradas del lado del boulevard y de la otra calle
  const caja = (c, a, l, w) => { const u = Math.cos(a), v = Math.sin(a); return [[-l, -w], [l, -w], [l, w], [-l, w], [-l, -w]].map(([s, t]) => [c[0] + u * s - v * t, c[1] + v * s + u * t]); }, AU = Math.atan2(dirU[1], dirU[0]);
  for (const c of CONTENEDORES) L.walls.push(caja(c, AU, 1.5, 0.85)); L.walls.push(caja(GARITA, AU, 0.9, 0.8)); L.walls.push([...OBRA, OBRA[0]]);
  const MURETE = []; for (const u of [0.0, 1.0]) { let v = 0.235; for (const [a, b] of [...BOCAS, [0.99, 0.99]]) { MURETE.push([p(u, v), p(u, a)]); v = b; } } MURETE.push([p(0, 0.99), p(1, 0.99)]); for (const m of MURETE) L.walls.push(m);
  const TORRES = [p(0.5, 0.29), p(0.03, 0.54), p(0.97, 0.54), p(0.5, 0.7), p(0.03, 0.96), p(0.8, 0.97)]; for (const c of TORRES) { L.round.push([...c, 0.2]); L.bulbs.push([...c, 41]); L.lights.push([...c, 96, 1.3, 1.25, 1.05]); }
  for (let y = 2033, k = 0; y < 2080; y += 4.6, k++) P.trees.push([...N(EJE(y) + 3.3, y), 1.9 + az(k, 4) * 0.5, k % 4 === 2 ? 3 : 0]);
  for (let y = 2060.4, k = 0; y < 2080; y += 4.4, k++) P.trees.push([...N(EJE(y) - 3.4, y), 1.9 + az(k, 5) * 0.5, 0]);
  L.carteles.push({ x: p(0.5, 1)[0], y: p(0.5, 1)[1], a: AU, w: 62, z: 13, h: 12, t: 'ESTACIONAMIENTO', bg: '#1f4f9a', fg: '#ffffff' });

  // ================================================================ Complejo Costa Sur (la manzana siguiente, hasta Díaz de Vivar)
  const COS = [N(788.9, 2035.9), N(813.9, 2039.1), N(807.2, 2086.9), N(781.2, 2083.5)], c = (u, v) => bil(COS, u, v), S = (a, b) => { const v = (b - 200 - (a - 680) * 0.119) / 392; return c((a - 680 + 40 * v) / (210 - 2 * v), v); }, cajaS = (a0, b0, a1, b1) => [S(a0, b0), S(a1, b0), S(a1, b1), S(a0, b1)];
  for (const q of [[787.3, 2053], [791.6, 2047], [795.3, 2047.5], [792.4, 2053.2]]) L.remove.push(N(...q));
  const GIRO = Math.atan2(3.2, 25), CL = 7.5, CW = 3.8, SEP = 9.5, C1 = S(811, 283), C2 = [C1[0] - Math.sin(GIRO) * SEP, C1[1] + Math.cos(GIRO) * SEP];
  const K = (o, s, t) => [o[0] + Math.cos(GIRO) * s - Math.sin(GIRO) * t, o[1] + Math.sin(GIRO) * s + Math.cos(GIRO) * t];
  L.canchitas = [C1, C2]; // las usa vida.js para abrir el minijuego
  L.tiles.push([COS, T.GRASS, SUELO], [cajaS(664, 395, 884, 606), T.DIRT, SUELO], [cajaS(727, 247, 884, 392), T.SIDE, SUELO], [cajaS(664, 252, 760, 275), T.SIDE, SUELO]);
  for (const o of [C1, C2]) L.tiles.push([[K(o, -CL, -CW), K(o, CL, -CW), K(o, CL, CW), K(o, -CL, CW)], T.YARD, [T.SIDE, T.GRASS, T.DIRT]]); // adentro no pasea nadie: solo los que juegan
  L.sembrados.push([c(-0.05, -0.03), c(1.05, -0.03), c(1.05, 1.03), c(-0.05, 1.03)]);
  const chapa = (color, rise) => ({ shape: 'gable', color, rise, tex: 'chapa' });
  LM['Buffet Costa Sur'] = { height: 4.4, storey: 4.4, wall: '#e9e2d0', trim: '#1f7a4a', style: 'moderno', roof: { shape: 'flat', color: '#a9aaa6', tex: 'losa' }, parapet: '#1f7a4a' };
  LM['Vestuarios Costa Sur'] = { height: 4, storey: 4, wall: '#c98f6c', trim: '#efe6d2', style: 'ladrillo', roof: { shape: 'gable', color: '#9c4a36', rise: 8, tex: 'teja' } };
  LM['Galpón del corralón'] = { height: 6, storey: 6, wall: '#b9bcba', trim: '#8a9092', style: 'paneles', roof: chapa('#a7aeb0', 7) }; LM['Depósito del corralón'] = { height: 4.6, storey: 4.6, wall: '#c9c4b6', trim: '#8a8478', style: 'paneles', roof: chapa('#8f989c', 5) };
  L.alta('Buffet Costa Sur', 1, cajaS(674, 284, 723, 318)); L.alta('Vestuarios Costa Sur', 1, cajaS(690, 325, 723, 362)); L.alta('Depósito del corralón', 1, cajaS(668, 376, 706, 424)); L.alta('Galpón del corralón', 1, cajaS(656, 462, 700, 576)); L.alta('Depósito del corralón', 1, cajaS(704, 530, 730, 598));
  for (const [a, b, r, k] of [[700, 226, 4.6], [722, 212, 4], [744, 232, 4.4], [766, 216, 4.8], [790, 226, 4.2], [812, 222, 5], [836, 232, 4.2, 3], [704, 246, 3.4], [858, 228, 3], [684, 368, 3], [760, 588, 3.2], [836, 596, 3, 3]]) P.trees.push([...S(a, b), r, k || 0]);
  // el minijuego: en la 1 se juega por tiempo y en la 2 gana el primero que llega a tres. La pelota rebota en el alambrado.
  const RIVALES = [['Los del Corralón', { camiseta: '#e8b526', vivos: '#22242a' }], ['Pasaje Lavalle', { camiseta: '#d8402f', vivos: '#f2f2ea' }], ['Los de la Obra', { camiseta: '#f08020', vivos: '#22242a' }], ['Deportivo Achura', { camiseta: '#8040b0', vivos: '#f2f2ea' }]];
  let turno = Math.floor(Math.random() * RIVALES.length);
  L.jugarCanchita = i => {
    const [rival, ropa] = RIVALES[turno++ % RIVALES.length];
    return window.Chipa.futbol.play({ rival, jugadores: 5, minutos: 2, dificultad: i ? 5 : 4, titulo: i ? 'Canchita 2: a tres goles' : 'Canchita 1: fútbol 5', necesitaGanar: !i, objetivo: 'La pelota rebota en el alambrado: usalo',
      canchita: { nombre: 'COSTA SUR', trapos: ['COMPLEJO COSTA SUR', 'EL ÚLTIMO PAGA', 'HAY CHIPÁ'], goles: i ? 3 : 0 }, equipoJugador: { nombre: 'La Costa', camiseta: '#2a7ad0', vivos: '#f2f2ea', short: '#1f3a78' }, equipoRival: ropa,
      textos: { intro: 'Complejo Costa Sur', gol: '¡GOOOL, CHAMIGO!', ganaste: '¡Ganaron! Los otros pagan la cancha', perdiste: 'Perdieron... les toca pagar la cancha', empate: 'Empate: la cancha se paga a medias', golDeOro: '¡GOL DE ORO! El que la mete, gana' } });
  };
  // cerco de cada canchita, con la puerta en la punta oeste del pasillo que las separa
  const REDES = [[C1, 1], [C2, -1]].map(([o, m]) => [K(o, -CL + 2.6, m * CW), K(o, CL, m * CW), K(o, CL, -m * CW), K(o, -CL, -m * CW), K(o, -CL, m * CW), K(o, -CL + 1.1, m * CW)]); for (const r of REDES) L.walls.push(r);
  const ARCO = 0.72, arcos = []; for (const o of [C1, C2]) for (const m of [-1, 1]) { arcos.push([o, m]); L.walls.push([K(o, m * (CL - 0.75), -ARCO), K(o, m * (CL - 0.1), -ARCO), K(o, m * (CL - 0.1), ARCO), K(o, m * (CL - 0.75), ARCO)]); }
  // cerco de la manzana: portón sobre Díaz de Vivar (frente al pasillo) y entrada del buffet por el oeste
  const pv = K(C1, CL + 1, SEP / 2), vPorton = (pv[1] - COS[1][1]) / (COS[2][1] - COS[1][1]), CERCO = [[c(0, 0.115), c(0, 0), c(1, 0), c(1, vPorton - 0.03)], [c(1, vPorton + 0.03), c(1, 1), c(0, 1), c(0, 0.19)]]; for (const w of CERCO) L.walls.push(w);
  const FOCOS = []; for (const o of [C1, C2]) for (const [s, t] of [[-5, -CW - 0.35], [5, -CW - 0.35], [-5, CW + 0.35], [5, CW + 0.35]]) if (!(o === C2 && t < 0)) FOCOS.push([K(o, s, t), o === C1 && t > 0 ? 0 : t < 0 ? 1 : -1]);
  for (const [q] of FOCOS) { L.round.push([...q, 0.18]); L.bulbs.push([...q, 50]); } for (const o of [C1, C2]) for (const s of [-4.4, 0, 4.4]) L.lights.push([...K(o, s, 0), 74, 1.5, 1.6, 1.55]);
  L.lights.push([...S(738, 300), 60, 1.5, 1.2, 0.8]); L.bulbs.push([...S(727, 300), 13]);
  { const q = K(C2, 0, CW + 1.1); L.carteles.push({ x: q[0], y: q[1], a: GIRO, w: 104, z: 13, h: 15, t: 'COMPLEJO COSTA SUR · FÚTBOL 5', bg: '#14653c', fg: '#fff3c4' }); }
  const MESAS = [[738, 292], [738, 312], [740, 334], [738, 352]].map(q => S(...q)), PILAS = [[822, 402, 860, 424], [822, 434, 860, 462], [778, 474, 808, 500], [816, 474, 858, 500], [782, 512, 852, 536]].map(q => cajaS(...q)), MONTONES = [[752, 406, 11], [772, 418, 9], [748, 430, 8], [764, 556, 12], [800, 566, 9]].map(([a, b, r]) => [S(a, b), r]);
  for (const q of PILAS) L.walls.push([...q, q[0]]); for (const [q, r] of MONTONES) L.round.push([...q, r / 14]); for (const q of MESAS) L.round.push([...q, 0.3]);

  // ================================================================ piso
  const todos = [...EXP, ...COS, ...franja(-5, 4.4, 2027, 2084)].map(px), zona = [Math.min(...todos.map(q => q[0])) - 20, Math.min(...todos.map(q => q[1])) - 20, Math.max(...todos.map(q => q[0])) + 20, Math.max(...todos.map(q => q[1])) + 20], ground0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); if (zona[2] < ox || zona[0] > ox + size || zona[3] < oy || zona[1] > oy + size) return;
    const trazo = (l, cierra) => { g.beginPath(); l.forEach((q, i) => { const [x, y] = px(q); i ? g.lineTo(x - ox, y - oy) : g.moveTo(x - ox, y - oy); }); if (cierra) g.closePath(); }, pinta = (l, col) => { trazo(l, true); g.fillStyle = col; g.fill(); }, raya = (l, col, w) => { trazo(l); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
    const manchas = (Q, n, cols, r, sem) => { for (let i = 0; i < n; i++) { const [x, y] = px(bil(Q, az(i, sem), az(i, sem + 1))); if (x < ox - 30 || y < oy - 30 || x > ox + size + 30 || y > oy + size + 30) continue; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(x - ox, y - oy, r * (0.4 + az(i, sem + 2)), r * (0.25 + az(i, sem + 3) * 0.5), az(i, sem + 4) * 3, 0, 7); g.fill(); } };
    g.save(); g.lineCap = 'butt';
    // dársena de adoquín claro frente al hotel, con sus cajones
    const dars = franja(-4.35, -2.35, ...DARSENA); pinta(dars, '#99917f'); g.save(); trazo(dars, true); g.clip(); for (let y = DARSENA[0]; y < DARSENA[1]; y += 0.35) raya([N(EJE(y) - 4.4, y), N(EJE(y) - 2.3, y)], 'rgba(90,80,66,.28)', 0.5); g.restore(); for (let y = DARSENA[0] + 0.1; y <= DARSENA[1]; y += 3) raya([N(EJE(y) - 4.3, y), N(EJE(y) - 2.5, y)], '#f4f2ea', 1.1);
    // explanada: losas de hormigón con juntas, manchas de aceite y cocheras pintadas
    pinta(PLAYA, '#857f73'); g.save(); trazo(PLAYA, true); g.clip(); manchas(PLAYA, 60, ['rgba(255,250,236,.07)', 'rgba(60,52,42,.09)'], 34, 11);
    for (let i = 0; i <= 14; i++) raya([p(i / 14, 0.2), p(i / 14, 1)], 'rgba(64,58,50,.42)', 0.6); for (let i = 0; i <= 28; i++) raya([p(0, 0.22 + i * 0.0275), p(1, 0.22 + i * 0.0275)], 'rgba(64,58,50,.42)', 0.6);
    manchas(PLAYA, 34, ['rgba(60,54,48,.16)', 'rgba(60,54,48,.10)'], 9, 21); g.restore();
    for (const f of FILAS) { raya([coch(f, 0, 0), coch(f, f[2] * ANCHO, 0)], '#f6f4ec', 1.3); for (let k = 0; k <= f[2]; k++) raya([coch(f, k * ANCHO, -LARGO), coch(f, k * ANCHO, LARGO)], '#f6f4ec', 1.3); }
    for (const [u, v, s] of [[0.13, 0.5, 1], [0.93, 0.7, -1], [0.55, 0.5, 1], [0.55, 0.7, -1]]) { const o = p(u, v), d = v === 0.5 || v === 0.7 ? dirU : [0, 1], q = (a, b) => [o[0] + d[0] * a * s - d[1] * b, o[1] + d[1] * a * s + d[0] * b]; if (u > 0.2 && u < 0.9) { pinta([q(-1, -0.14), q(0.5, -0.14), q(0.5, -0.5), q(1.3, 0), q(0.5, 0.5), q(0.5, 0.14), q(-1, 0.14)], 'rgba(246,244,236,.85)'); } }
    // la esquina en obra: el pozo de tierra y la platea nueva de hormigón
    pinta(OBRA, '#93795a'); g.save(); trazo(OBRA, true); g.clip(); manchas(OBRA, 70, ['rgba(120,84,54,.35)', 'rgba(214,190,152,.35)', 'rgba(92,66,44,.28)'], 17, 31); g.restore(); pinta([p(0.1, 0.05), p(0.4, 0.04), p(0.45, 0.13), p(0.36, 0.19), p(0.12, 0.17)], 'rgba(84,58,38,.55)'); pinta(cuad(p, 0.55, 0.035, 0.94, 0.205), '#aaa496'); for (const u of [0.65, 0.745, 0.84]) raya([p(u, 0.035), p(u, 0.205)], 'rgba(110,100,86,.5)', 0.7); raya([p(0.55, 0.12), p(0.94, 0.12)], 'rgba(110,100,86,.5)', 0.7);
    // Costa Sur: tierra del corralón, veredas del complejo
    g.save(); trazo(COS, true); g.clip(); const cor = cajaS(664, 395, 884, 606); pinta(cor, '#8c7356'); g.save(); trazo(cor, true); g.clip(); manchas(cor, 110, ['rgba(196,170,132,.4)', 'rgba(104,82,58,.3)', 'rgba(110,132,72,.3)'], 16, 41); g.restore();
    pinta(cajaS(727, 247, 884, 392), '#989184'); pinta(cajaS(664, 252, 760, 275), '#989184'); manchas(cajaS(727, 247, 884, 392), 40, ['rgba(120,108,90,.14)', 'rgba(255,250,236,.14)'], 12, 51); g.restore();
    // canchitas de sintético
    [C1, C2].forEach((o, n) => {
      const [x, y] = px(o), l = CL * TS, w = CW * TS; if (x + l + 60 < ox || x - l - 60 > ox + size || y + l + 60 < oy || y - l - 60 > oy + size) return;
      g.save(); g.translate(x - ox, y - oy); g.rotate(GIRO); g.fillStyle = '#1f7038'; g.fillRect(-l, -w, 2 * l, 2 * w); const a = l - 9, b = w - 4, tono = n ? ['#2f9a58', '#288b4e'] : ['#3a9e42', '#328f3a']; // a, b: las líneas, adentro del cerco
      for (let i = 0; i < 10; i++) { g.fillStyle = tono[i % 2]; g.fillRect(-a + i * a / 5, -b, a / 5 + 0.2, 2 * b); }
      for (let i = 0; i < 260; i++) { g.fillStyle = i % 3 ? 'rgba(10,40,14,.16)' : 'rgba(210,255,190,.14)'; g.fillRect((az(i, n + 61) * 2 - 1) * l, (az(i, n + 63) * 2 - 1) * w, 1.4, 0.7); }
      g.strokeStyle = '#f4f6ee'; g.lineWidth = 1.2; g.strokeRect(-a, -b, 2 * a, 2 * b); g.beginPath(); g.moveTo(0, -b); g.lineTo(0, b); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * a, 0, 25, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); g.fillStyle = '#f4f6ee'; g.beginPath(); g.arc(s * (a - 20), 0, 1.1, 0, 7); g.fill(); }
      g.beginPath(); g.arc(0, 0, 1.4, 0, 7); g.fill(); g.restore();
    });
    g.restore();
  };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const { Geo, rgb, mul, quad4, tri3, obox, prism8 } = A, sale = build0(A), g = Geo(); sale.push({ g });
    const blanco = rgb('#f1efe8'), gris = rgb('#8f9498'), horm = rgb('#bdb6a8'), fierro = rgb('#4a4e55'), amar = rgb('#e8b526'), verde = rgb('#1f7a4a'), madera = rgb('#a87c4a'), tierra = rgb('#a5845c'), arena = rgb('#d8bf8e'), negro = rgb('#1d1f24');
    const barra = (a, b, w, z0, z1, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; obox(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2, w, z0, z1, col, mul(col, 0.8)); };
    const poste = (q, r, z, col, z0 = 0) => obox(g, q[0], q[1], 1, 0, r, r, z0, z, col, mul(col, 0.8));
    const lonja = (a, b, r, col) => { if (a[0] === b[0] && a[1] === b[1]) return poste(a, r, b[2], col, a[2]); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * r, ny = -(b[0] - a[0]) / l * r; quad4(g, [a[0], a[1], a[2] - r], [b[0], b[1], b[2] - r], [b[0], b[1], b[2] + r], [a[0], a[1], a[2] + r], col); quad4(g, [a[0] - nx, a[1] - ny, a[2]], [b[0] - nx, b[1] - ny, b[2]], [b[0] + nx, b[1] + ny, b[2]], [a[0] + nx, a[1] + ny, a[2]], col); };
    // alambrado romboidal: postes, caños y los hilos cruzados
    const alambrado = (pts, alto, paso, col, hilo) => { for (let i = 0; i + 1 < pts.length; i++) { const a = px(pts[i]), b = px(pts[i + 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / paso)), at = (d, z) => [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, z];
      for (let k = 0; k <= n; k++) poste(at(l * k / n, 0), 0.55, alto, col); barra(a, b, 0.35, alto - 0.7, alto, col); barra(a, b, 0.3, 0.6, 1.2, col); const m = Math.max(1, Math.round(l / hilo)), q = l / m, filas = Math.max(1, Math.round((alto - 1.2) / q)), h = (alto - 1.2) / filas; for (let k = 0; k < m; k++) for (let f = 0; f < filas; f++) { const z = 1 + f * h; lonja(at(k * q, z), at((k + 1) * q, z + h), 0.11, col); lonja(at((k + 1) * q, z), at(k * q, z + h), 0.11, col); } } };
    const techito = (cx, cy, r, z, h, col, n = 8) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; tri3(g, [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z], [cx + Math.cos(b) * r, cy + Math.sin(b) * r, z], [cx, cy, z + h], mul(col, 0.78 + 0.24 * Math.abs(Math.sin(a + 0.5)))); } };

    // ---- la explanada: murete, torres de luz, contenedores, motos, garita y barreras en las bocas
    for (const [a, b] of MURETE) barra(px(a), px(b), 1.1, 0, 3.4, horm);
    for (const q of TORRES) { const [x, y] = px(q); poste([x, y], 0.8, 40, gris); prism8(g, x, y, 2.2, 0, 2, horm, horm); for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { barra([x, y], [x + s * 5, y + t * 5], 0.4, 39.2, 40, gris); obox(g, x + s * 6, y + t * 6, 1, 0, 1.8, 1.8, 39, 40.4, rgb('#fff3cf'), fierro); } }
    CONTENEDORES.forEach((q, i) => { const [x, y] = px(q), a = AU, u = Math.cos(a), v = Math.sin(a); obox(g, x, y, u, v, 18, 10, 1, 14, blanco, rgb(['#e6e3da', '#dfe4e6', '#e9e2d2'][i])); obox(g, x, y, u, v, 18.6, 10.6, 13.4, 14.6, rgb('#f7f6f1'), rgb('#c8c6be')); for (const s of [-10, 0, 10]) { obox(g, x + u * s - v * 10.2, y + v * s + u * 10.2, u, v, s ? 3 : 2.4, 0.3, s ? 6 : 1.4, 11.4, s ? rgb('#4a6474') : rgb('#7a5a40'), s ? rgb('#4a6474') : rgb('#7a5a40')); obox(g, x + u * s + v * 10.2, y + v * s - u * 10.2, u, v, 3, 0.3, 6, 11.4, rgb('#4a6474'), rgb('#4a6474')); } obox(g, x + u * 10, y + v * 10, u, v, 3, 2.4, 14.6, 17, rgb('#c9ccd0'), gris); });
    MOTOS.forEach((q, i) => { const [x, y] = px(q), a = AU + 0.35, u = Math.cos(a), v = Math.sin(a), col = rgb(['#c8302a', '#22242a', '#2a62b0', '#22242a', '#d8d8d2', '#c8302a'][i]); for (const s of [-4.2, 4.2]) obox(g, x + u * s, y + v * s, u, v, 1.8, 0.5, 0, 3.6, negro, negro); obox(g, x, y, u, v, 3.6, 0.9, 2.4, 4.8, col, mul(col, 0.8)); obox(g, x - u * 1.8, y - v * 1.8, u, v, 2.4, 1, 4.8, 5.6, negro, negro); obox(g, x + u * 3.2, y + v * 3.2, u, v, 0.4, 2.2, 5.6, 6.4, fierro, fierro); });
    { const [x, y] = px(GARITA), u = dirU[0], v = dirU[1]; obox(g, x, y, u, v, 10, 9, 0, 5, rgb('#e6dfce'), rgb('#dcd4c0')); obox(g, x, y, u, v, 9.6, 8.6, 5, 10.6, rgb('#5a7886'), rgb('#6f93a4')); for (const s of [-1, 1]) for (const t of [-1, 1]) poste([x + u * s * 9.6 - v * t * 8.6, y + v * s * 9.6 + u * t * 8.6], 0.8, 11, blanco); obox(g, x, y, u, v, 13, 12, 11, 12.6, rgb('#1f4f9a'), rgb('#1a4384')); }
    for (const [a, b] of BOCAS) for (const u of [0, 1]) { const q = px(p(u, a + 0.006)), r = px(p(u, b - 0.006)); poste(q, 1.5, 7, amar); poste(r, 0.7, 5.4, fierro); const n = 8; for (let k = 0; k < n; k++) { const e = t => { const m = t * 0.9; return [q[0] + (r[0] - q[0]) * m * 0.32, q[1] + (r[1] - q[1]) * m * 0.32, 6 + m * 34]; }, s = e(k / n), w = e((k + 1) / n); lonja(s, w, 0.7, k % 2 ? rgb('#d8302a') : blanco); } } // barreras levantadas
    // ---- la obra: vallado de chapa, montones, armaduras de la platea, retroexcavadora y hormigonera
    { const Q = [...OBRA, OBRA[0]].map(px); for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 13); for (let k = 0; k < n; k++) { const e = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], porton = i === 0 && (k === 4 || k === 5); barra(e((k + 0.02) / n), e((k + 0.98) / n), 0.45, 0, porton ? 10 : 11, porton ? amar : k % 2 ? rgb('#d9dcdc') : rgb('#c3c8ca')); } }
      for (const [u, v, r, h, col] of [[0.09, 0.09, 13, 11, tierra], [0.2, 0.185, 11, 8, arena], [0.46, 0.06, 12, 10, tierra], [0.42, 0.185, 9, 7, rgb('#a9a49a')]]) { const [x, y] = px(p(u, v)); techito(x, y, r, 0, h, col, 9); techito(x + 5, y + 3, r * 0.7, 0, h * 0.62, mul(col, 1.06), 7); }
      for (const u of [0.58, 0.67, 0.76, 0.85, 0.92]) for (const v of [0.05, 0.12, 0.19]) { const [x, y] = px(p(u, v)); if (v < 0.1) obox(g, x, y, dirU[0], dirU[1], 2.4, 2.4, 0, 20, horm, mul(horm, 0.92)); for (const s of [-1.5, 1.5]) for (const t of [-1.5, 1.5]) poste([x + s, y + t], 0.22, v < 0.1 ? 27 : 13, rgb('#8a4a30')); }
      const [x, y] = px(p(0.29, 0.1)), a = 0.5, u = Math.cos(a), v = Math.sin(a), e = (s, t, z) => [x + u * s - v * t, y + v * s + u * t, z]; for (const t of [-5.4, 5.4]) { const o = e(0, t); obox(g, o[0], o[1], u, v, 10, 1.9, 0, 4, negro, fierro); } obox(g, x, y, u, v, 8, 6, 4, 9, amar, mul(amar, 0.85)); { const o = e(1, -2.4); obox(g, o[0], o[1], u, v, 4, 3.2, 9, 16, rgb('#4f6874'), rgb('#5f7f8e')); obox(g, o[0], o[1], u, v, 4.4, 3.6, 16, 17, amar, amar); } { const b0 = e(7, 2.4, 8), b1 = e(18, 2.4, 21), b2 = e(27, 2.4, 9); for (const k of [-0.7, 0, 0.7]) { lonja([b0[0], b0[1], b0[2] + k], [b1[0], b1[1], b1[2] + k], 1.1, amar); lonja([b1[0], b1[1], b1[2] + k], [b2[0], b2[1], b2[2] + k], 0.9, mul(amar, 0.9)); } obox(g, b2[0], b2[1], u, v, 2.6, 3, 4, 9, fierro, fierro); }
      const h = px(p(0.5, 0.15)); prism8(g, h[0], h[1], 3.4, 4, 10, rgb('#e07a28'), rgb('#d86c20')); for (const s of [-3, 3]) poste([h[0] + s, h[1]], 0.6, 5, fierro); }

    // ---- las canchitas: alambrado verde con red arriba, zócalo, arcos y torres de luz
    const cana = rgb('#2f7a50'); REDES.forEach(r => { alambrado(r, 17, 22, cana, 4.6); for (let i = 0; i + 1 < r.length; i++) barra(px(r[i]), px(r[i + 1]), 0.6, 0, 2.6, blanco); });
    for (const [o, m] of arcos) { const q = (s, t, z) => [...px(K(o, m * (CL - 0.1 - s), t)), z], hondo = 0.65, alto = 7.4; for (const t of [-ARCO, ARCO]) { const a = q(hondo, t, 0); poste(a, 0.65, alto, blanco); lonja(q(hondo, t, alto - 0.3), q(0, t, 1), 0.3, gris); } barra(q(hondo, -ARCO, 0), q(hondo, ARCO, 0), 0.6, alto - 1, alto + 0.2, blanco);
      for (let k = 0; k <= 8; k++) { const t = -ARCO + ARCO * k / 4; lonja(q(hondo, t, alto), q(0.05, t, alto * 0.86), 0.1, blanco); lonja(q(0.05, t, 0.4), q(0.05, t, alto * 0.86), 0.1, blanco); } for (let k = 0; k < 5; k++) lonja(q(0.05, -ARCO, 0.8 + k * 1.4), q(0.05, ARCO, 0.8 + k * 1.4), 0.1, blanco); for (const s of [0.2, 0.42]) lonja(q(s, -ARCO, alto * 0.95), q(s, ARCO, alto * 0.95), 0.1, blanco); }
    for (const [q, m] of FOCOS) { const [x, y] = px(q), u = Math.cos(GIRO), v = Math.sin(GIRO); poste([x, y], 0.85, 48, gris); barra([x - u * 8, y - v * 8], [x + u * 8, y + v * 8], 0.6, 47, 48.2, gris); for (const s of [-6, -2, 2, 6]) for (const d of m ? [m] : [-1, 1]) obox(g, x + u * s - v * d * 1.6, y + v * s + u * d * 1.6, u, v, 1.6, 0.9, 47.6, 51.4, rgb('#fff6dc'), rgb('#e9e4cf')); }
    // bancos de suplentes contra el cerco y las mesas del buffet, con sus sombrillas
    for (const [o, m] of [[C1, -1], [C2, 1]]) for (const s of [-2.6, 2.6]) { const [x, y] = px(K(o, s, m * (CW + 0.5))), u = Math.cos(GIRO), v = Math.sin(GIRO); obox(g, x, y, u, v, 11, 1.7, 2.6, 3.3, madera, mul(madera, 0.8)); for (const k of [-9, 9]) obox(g, x + u * k, y + v * k, u, v, 0.6, 1.4, 0, 2.6, fierro, fierro); }
    MESAS.forEach((q, i) => { const [x, y] = px(q); prism8(g, x, y, 3.6, 4, 4.7, blanco, gris); poste([x, y], 0.4, 13, gris); const col = i % 2 ? rgb('#d8402f') : verde; for (let k = 0; k < 8; k++) { const a = k * 0.7854, b = a + 0.7854; tri3(g, [x + Math.cos(a) * 8.6, y + Math.sin(a) * 8.6, 11], [x + Math.cos(b) * 8.6, y + Math.sin(b) * 8.6, 11], [x, y, 14.4], k % 2 ? col : blanco); } for (const a of [0.6, 2.2, 3.8, 5.3]) { const u = x + Math.cos(a) * 6, v = y + Math.sin(a) * 6; obox(g, u, v, Math.cos(a), Math.sin(a), 1.3, 1.3, 0, 2.8, blanco, gris); } });
    // toldo del buffet hacia las canchas
    { const a = px(S(723, 286)), b = px(S(723, 316)), h = px(S(733, 288)), f = px(S(733, 318)), n = 7; for (let k = 0; k < n; k++) { const e = (s, t, u, z) => [s[0] + (t[0] - s[0]) * u, s[1] + (t[1] - s[1]) * u, z]; quad4(g, e(a, b, k / n, 13), e(a, b, (k + 1) / n, 13), e(h, f, (k + 1) / n, 10), e(h, f, k / n, 10), k % 2 ? blanco : verde); } }
    // ---- el cerco de la manzana, y el corralón: encofrados amarillos apilados, montones y ladrillos
    for (const w of CERCO) alambrado(w, 10, 26, gris, 5.2); for (const [q, w] of [[c(1, vPorton - 0.03), 1], [c(1, vPorton + 0.03), 1], [c(0, 0.115), 1], [c(0, 0.19), 1]]) { const [x, y] = px(q); obox(g, x, y, 1, 0, 2.2 * w, 2.2 * w, 0, 15, verde, mul(verde, 0.85)); prism8(g, x, y, 2.2, 15, 18, rgb('#fff1c8'), rgb('#fff1c8')); }
    PILAS.forEach((q, i) => { const a = q.map(px), at = (u, v) => [a[0][0] + (a[1][0] - a[0][0]) * u + (a[3][0] - a[0][0]) * v, a[0][1] + (a[1][1] - a[0][1]) * u + (a[3][1] - a[0][1]) * v], n = i === 4 ? 16 : 9, alto = 3 + (i % 3) * 1.6; for (let f = 0; f < 3; f++) { const z = f * alto; for (const v of [0.1, 0.5, 0.9]) barra(at(0.02, v), at(0.98, v), 0.5, z, z + 0.8, mul(amar, 0.75)); for (let k = 0; k < n - f; k++) { const u = (k + 0.5 + f * 0.5) / n, col = mul(amar, 0.86 + az(k, i * 3 + f) * 0.3); barra(at(u, 0.02), at(u, 0.98), 0.8, z + 0.8, z + alto, col); } } });
    MONTONES.forEach(([q, r], i) => { const [x, y] = px(q); techito(x, y, r, 0, r * 0.62, [arena, rgb('#8f8a80'), rgb('#a5553c'), arena, rgb('#8f8a80')][i], 9); });
    for (let i = 0; i < 6; i++) { const [x, y] = px(S(716 + (i % 3) * 12, 440 + (i >> 1) * 16)), col = rgb(i % 2 ? '#b0593e' : '#a8a49a'); obox(g, x, y, dirU[0], dirU[1], 5, 4, 0, 5 + az(i, 3) * 3, col, mul(col, 0.85)); }
    return sale;
  };

  // ================================================================ la gente de las canchitas: un picado en la 1 y penales en la 2
  function gente() {
    const C = window.Chipa; if (!C || !C.pedSprites) return;
    const PIEL = ['#c98a5c', '#a0673e', '#e0b088', '#8a5a3a'], PELO = ['#1a1410', '#3a2a20', '#4a3020'], centro = px(C1), cerca2 = 900 * 900, u = [Math.cos(GIRO), Math.sin(GIRO)], mundo = (o, s, t) => { const q = px(o); return [q[0] + u[0] * s - u[1] * t, q[1] + u[1] * s + u[0] * t]; };
    const jugador = (i, camiseta, short) => ({ x: 0, y: 0, vx: 0, vy: 0, z: 0, a: 0, dead: true, stand: true, camina: true, vida: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: C.pedSprites({ shirt: camiseta, pants: short, skin: PIEL[i % 4], hair: PELO[i % 3], abajo: 'short', medias: camiseta, cuerpo: ['flaco', 'medio', 'grande', 'medio', 'alto'][i % 5], pelo: ['corto', 'rulos', 'rapado', 'cresta', 'afro'][(i * 3 + (camiseta === '#d8402f')) % 5], zapatos: ['#f0e040', '#1a1a1a', '#ff6a3a'][i % 3] }) });
    const LL = CL * TS - 12, WW = CW * TS - 7, BASE = [[-0.9, 0], [-0.5, -0.45], [-0.45, 0.5], [0.05, -0.3], [0.3, 0.35]];
    const eq = []; for (const m of [1, -1]) BASE.forEach(([s, t], i) => eq.push({ p: jugador(i + (m < 0 ? 2 : 0), i ? (m > 0 ? '#e8e8e0' : '#d8402f') : '#e8b526', m > 0 ? '#1f3a78' : '#22242a'), m, i, hs: s * m, ht: t * m, s: s * m * LL, t: t * m * WW, enfria: 0 }));
    const pen = [jugador(1, '#30b050', '#22242a'), jugador(3, '#2a7ad0', '#e8e8e0'), jugador(0, '#f08a30', '#22242a'), jugador(2, '#8040b0', '#e8e8e0')];
    const bocha = document.createElement('canvas'); bocha.width = bocha.height = 5; { const g = bocha.getContext('2d'); g.scale(0.8, 0.8); g.fillStyle = '#f6f6f0'; g.beginPath(); g.arc(2.5, 2.5, 2.4, 0, 7); g.fill(); g.fillStyle = '#1c1c22'; g.fillRect(2, 2, 1, 1); g.fillRect(0, 2, 1, 1); g.fillRect(3, 0, 1, 1); }
    const pelota = () => ({ x: 0, y: 0, vx: 0, vy: 0, z: 0, a: 0, dead: true, mission: true, vida: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: { frames: [bocha, bocha, bocha, bocha], dead: bocha } }), b1 = pelota(), b2 = pelota();
    const todosP = [...eq.map(e => e.p), ...pen, b1, b2], B = { s: 0, t: 0, vs: 40, vt: 10, dueno: null }, tiro = { t: 0, lado: 0, turno: 0, ataja: false }; let puesta = false;
    const poner = (q, o, s, t, a) => { const [x, y] = mundo(o, s, t); q.x = x; q.y = y; if (a !== undefined) q.a = a + GIRO; };
    C.hooks.update.push(dt => {
      const o = C.player.car || C.player, on = (o.x - centro[0]) ** 2 + (o.y - centro[1]) ** 2 < cerca2;
      if (on !== puesta) { puesta = on; if (!on) for (const q of todosP) { const k = C.peds.indexOf(q); if (k >= 0) C.peds.splice(k, 1); } }
      if (!on) return; for (const q of todosP) if (!C.peds.includes(q)) C.peds.push(q);
      // el picado: cada uno cuida su lugar, el más cercano de cada equipo va a la pelota y el que la tiene avanza, pasa o patea
      if (B.dueno) { const e = B.dueno; B.s += (e.s + e.m * 4 - B.s) * Math.min(1, dt * 12); B.t += (e.t - B.t) * Math.min(1, dt * 12); e.tiene -= dt; if (e.tiene <= 0) { const arco = e.m * e.s > LL * 0.25, q = eq.filter(f => f.m === e.m && f !== e && f.i)[Math.floor(Math.random() * 3)], ds = (arco ? e.m * (LL + 6) : q.s + e.m * 14) - B.s, dt2 = (arco ? (Math.random() - 0.5) * 24 : q.t) - B.t, l = Math.hypot(ds, dt2) || 1, v = arco ? 125 : 60 + l * 0.5; B.vs = ds / l * v; B.vt = dt2 / l * v; e.enfria = 0.7; B.dueno = null; } }
      else { B.s += B.vs * dt; B.t += B.vt * dt; const f = Math.exp(-0.7 * dt); B.vs *= f; B.vt *= f; if (Math.abs(B.t) > WW) { B.t = Math.sign(B.t) * WW; B.vt *= -0.7; } if (Math.abs(B.s) > LL) { if (Math.abs(B.t) < 9) { B.s = B.t = 0; B.vs = (Math.random() - 0.5) * 50; B.vt = 14; } else { B.s = Math.sign(B.s) * LL; B.vs *= -0.7; } } }
      for (const m of [1, -1]) { let mejor = null, md = 1e9; for (const e of eq) if (e.m === m && e.i) { const d = Math.hypot(e.s - B.s, e.t - B.t); if (d < md) { md = d; mejor = e; } }
        for (const e of eq) if (e.m === m) {
          let ts = (e.hs * LL) + (e.i ? B.s * 0.35 : 0), tt = e.i ? e.ht * WW + B.t * 0.25 : Math.max(-9, Math.min(9, B.t * 0.5)), v = 21; if (B.dueno === e) { ts = e.m * LL * 0.7; tt = e.t * 0.7; v = 31; } else if (e === mejor && !(B.dueno && B.dueno.m === m)) { ts = B.s; tt = B.t; v = 34; }
          const ds = ts - e.s, dq = tt - e.t, l = Math.hypot(ds, dq); if (l > 1.5) { const k = Math.min(1, v * dt / l); e.s += ds * k; e.t += dq * k; e.p.anim += v * dt * 0.2; e.p.a = Math.atan2(dq, ds) + GIRO; } else e.p.a = Math.atan2(B.t - e.t, B.s - e.s) + GIRO;
          e.enfria -= dt; if (B.dueno !== e && e.enfria <= 0 && Math.hypot(e.s - B.s, e.t - B.t) < 5 && !(B.dueno && (B.dueno.m === m || Math.random() > dt * 2.4))) { if (B.dueno) B.dueno.enfria = 0.8; B.dueno = e; e.tiene = 0.5 + Math.random() * 1.1; } } }
      for (let i = 0; i < eq.length; i++) { const e = eq[i]; for (let j = i + 1; j < eq.length; j++) { const f = eq[j], ds = e.s - f.s, dq = e.t - f.t, l = Math.hypot(ds, dq); if (l < 5 && l > 0.01) { const k = (5 - l) / l / 2; e.s += ds * k; e.t += dq * k; f.s -= ds * k; f.t -= dq * k; } } poner(e.p, C1, e.s, e.t); }
      poner(b1, C1, B.s, B.t); b1.z = B.dueno ? 0 : Math.min(3, Math.hypot(B.vs, B.vt) / 60);
      // penales en la canchita 2: patean por turno hacia el arco del este
      tiro.t += dt; if (tiro.t > 4.2) { tiro.t = 0; tiro.turno = (tiro.turno + 1) % 3; tiro.lado = Math.random() * 15 - 7.5; tiro.ataja = Math.random() < 0.4; }
      const q = tiro.t, corre = Math.min(1, Math.max(0, (q - 1) / 0.7)), vuelo = Math.min(1, Math.max(0, (q - 1.7) / 0.55)), punto = LL - 32; poner(pen[0], C2, LL - 1, (tiro.ataja ? tiro.lado : -tiro.lado * 0.8) * vuelo, Math.PI); if (vuelo > 0 && vuelo < 1) pen[0].anim += dt * 8;
      for (let k = 0; k < 3; k++) { const f = pen[k + 1]; if (k === tiro.turno) { poner(f, C2, punto - 26 + corre * 22, 0, 0); if (corre > 0 && corre < 1) f.anim += dt * 7; } else poner(f, C2, punto - 44, (k - 1) * 12 + 5, 0); }
      const fin = tiro.ataja ? LL - 4 : LL + 6; poner(b2, C2, punto + (fin - punto) * vuelo, tiro.lado * vuelo); b2.z = 5 * Math.sin(vuelo * 2.2);
    });
    C.costaSur = { eq, B, tiro };
  }
  if (window.Chipa && window.Chipa.hooks) gente(); else addEventListener('chipa-ready', gente);
})();
