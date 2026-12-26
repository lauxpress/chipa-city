// CHIPA CITY — la bajada del Puente General Belgrano (murales, torres de luz, carteles, estatua del General Alvear) y la Rotonda
// Poncho Verde con el Monumento a la Fundación. Modelado a mano sobre las fotos de Lau; los murales son dibujos propios.
// Se carga después de plazas.js y antes de game.js, y se cuelga de PLAZAS: ground() pinta el piso y build3d() suma mallas.
// Las coordenadas son tiles del mapa ampliado (despl = [0, 909]); N() las corre si el mapa se vuelve a correr.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS; if (!MD || !L || !Z) return;
  const TS = 12, HPM = TS / MD.tileMeters, [DX, DY] = MD.despl || [0, 0], X = t => (t + 0.5) * TS, N = (x, y) => [x + DX, y + DY - 909];
  const T = { BLOCK: 0, SIDE: 2, GRASS: 3, PEAT: 6, OSMB: 8, PATH: 10, YARD: 11 }, P = MD.props;
  const az = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================================================================ ROTONDA PONCHO VERDE: planta
  // Calcada de la toma satelital (px de la captura) y encajada en la isla que dejan las calles del juego
  const R = (x, y) => N(2186 + (x - 622) * 0.0385, 1633.7 + (y - 577) * 0.0392), RR = l => l.map(p => R(...p));
  const curva = (l, n = 2) => { for (let k = 0; k < n; k++) l = l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return l; };
  const ISLA = curva([[205, 400], [230, 295], [295, 210], [400, 170], [500, 167], [605, 190], [705, 240], [805, 316], [895, 416], [965, 516], [1016, 620], [1040, 740], [1015, 855], [943, 940], [850, 985], [740, 990], [618, 955], [497, 880], [386, 773], [296, 652], [235, 530]]);
  const ICE = [622, 577], anillo = k => ISLA.map(([x, y]) => [ICE[0] + (x - ICE[0]) * k, ICE[1] + (y - ICE[1]) * k]);
  const EXPLANADA = [[395, 762], [520, 905], [600, 790], [680, 690], [745, 800], [905, 690], [870, 640], [985, 545], [905, 418], [800, 372], [700, 480], [612, 600], [512, 469], [444, 545], [552, 652]]; // la franja que cruza la plaza y sus dos ensanches
  const BANDA = [[395, 762], [520, 905], [890, 520], [790, 390]], LADRILLO = [[552, 648], [444, 545], [512, 469], [612, 594]], GRADAS = [[680, 658], [819, 560], [895, 685], [735, 800]];
  // la proa del monumento: del extremo sudoeste de la base (B2) a la punta y al extremo noreste (B1)
  const PROA = [[612, 598], [578, 553], [545, 506], [517, 462], [497, 425], [489, 402], [500, 388], [528, 388], [574, 397], [628, 412], [684, 432], [735, 455]];
  const CRUZ = [630, 800], RC = 1.75; // el anillo de piedra con la cruz: el escudo de la ciudad
  L.sembrados.push(RR(anillo(1.05)));
  L.tiles.push([RR(anillo(0.99)), T.GRASS, [T.PATH, T.YARD, T.SIDE]], [RR([[440, 762], [520, 850], [870, 520], [795, 420]]), T.SIDE, [T.GRASS]], [RR(GRADAS), T.SIDE, [T.GRASS]], [RR(LADRILLO), T.SIDE, [T.GRASS]]);
  const cerrar = l => [...l, l[0]];
  L.walls.push(cerrar(RR(PROA)));
  { const [cx, cy] = R(...CRUZ), o = Array.from({ length: 17 }, (_, i) => [cx + Math.cos(i / 16 * 6.2832) * RC, cy + Math.sin(i / 16 * 6.2832) * RC]); L.walls.push(o); L.round.push([cx, cy, RC]); }
  L.walls.push(cerrar(RR(GRADAS)));
  { const [cx, cy] = R(540, 430); L.round.push([cx, cy, 1.4]); }
  const planta = (l, r, k) => { for (const [x, y] of l) P.trees.push([...R(x, y), r, k]); };
  planta([[318, 222], [430, 196], [300, 330], [268, 405], [335, 268], [392, 268], [440, 250], [470, 292], [505, 315], [570, 315], [625, 330], [663, 372], [612, 385], [704, 305], [780, 356], [272, 480], [300, 560], [335, 600], [362, 545], [385, 610], [420, 650], [325, 690], [400, 705], [455, 672], [245, 350], [818, 958], [540, 215]], 2, 1);
  planta([[901, 598], [872, 640]], 4.6, 0); planta([[930, 780]], 5, 0); planta([[985, 700]], 3.2, 0);
  for (const [x, y] of [[470, 780], [560, 700], [700, 540], [800, 470], [860, 480], [640, 640], [720, 880], [360, 420]]) L.globos.push(R(x, y));
  L.lights.push([...R(520, 420), 88, 1.7, 1.45, 1.05], [...R(630, 800), 60, 1.6, 1.3, 0.8], [...R(690, 600), 110, 1.3, 1.15, 0.85]);
  MD.places.push(['Rotonda Poncho Verde', ...R(640, 600)]);

  // ================================================================ BAJADA DEL PUENTE: planta
  // Q pasa de la captura satelital (px) al mapa: está girada unos 7 grados
  const Q = (x, y) => { x -= 1195; y -= 320; return N(938.7 + 0.267 * (0.9925 * x - 0.122 * y), 2007.8 + 0.267 * (0.122 * x + 0.9925 * y)); };
  const B = MD.bridges && MD.bridges.find(b => b.pylons), ESTRIBO = 35, PIE = 8; // m desde el final del tablero hasta donde empieza el muro con murales, a la altura del Monumento Fundacional; más atrás va sobre columnas. PIE: el arranque en diagonal
  if (B) { B.estribo = ESTRIBO; // lo leen puente.js y game.js. El muro no se atraviesa: sigue los dos bordes del tablero y cierra en el estribo (puente.js lo dibuja en el mismo lugar)
    const p = []; for (let i = 0; i < B.pts.length; i += 2) p.push([B.pts[i], B.pts[i + 1]]); if (p[0][0] > p[p.length - 1][0]) p.reverse();
    const lados = [[], []]; let d = 0;
    for (let i = p.length - 1; i > 0 && d < ESTRIBO + PIE; i--) { const a = p[i], b = p[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = l * MD.tileMeters, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      for (let s = 0; s < m; s += 4) { const q = d + s; if (q > ESTRIBO + PIE * 0.6) continue; const x = a[0] + ux * s / MD.tileMeters, y = a[1] + uy * s / MD.tileMeters, w = B.w / 2 + 0.1; lados[0].push([x - uy * w, y + ux * w]); lados[1].push([x + uy * w, y - ux * w]); } d += m; }
    if (lados[0].length > 1) L.walls.push([...lados[0], ...lados[1].reverse()]);
  }
  const TORRES = [[745, 455], [812, 456], [1177, 450], [1025, 269], [1145, 248], [1273, 256], [1080, 347], [1232, 326]].map(p => Q(...p));
  TORRES.push(N(721.6, 1968.6), N(758.7, 1974), N(798.8, 1980.3), N(870.2, 2037.4), N(898.5, 2041.2)); // las tres primeras son las del Paseo Arazaty; todas con la base en el pasto, nunca en la calzada
  for (const [x, y] of TORRES) { L.round.push([x, y, 0.5]); L.lights.push([x, y, 150, 1.5, 1.5, 1.4]); for (let i = 0; i < 3; i++) L.bulbs.push([x + Math.cos(i * 2.09) * 0.5, y + Math.sin(i * 2.09) * 0.5, 118]); }
  L.pergolas.push([...Q(440, 303), ...Q(453, 348), 2.2], [...Q(640, 336), ...Q(692, 344), 2.2], [...Q(463, 416), ...Q(490, 422), 2]);
  // el parterre de Alvear es corto: sale de la senda de la Costanera, se ensancha en el monumento y termina ahí nomás; después la avenida sigue sin parterre
  const ALV = N(734, 1959.66), GB = 0.146, CORTE = 741;
  { const [x0, y0] = N(720, 1950), [x1, y1] = N(776, 1970), [xc] = N(CORTE, 0), dentro = (x, y) => x > x0 && x < x1 && y > y0 && y < y1, i = (MD.canteros || []).findIndex(q => { for (let k = 0; k < q.length; k += 2) if (!dentro(q[k], q[k + 1])) return false; return q.length > 0; });
    if (i >= 0) MD.canteros[i] = [[720.6, 1956.57], [720.37, 1956.66], [720.3, 1956.81], [720.09, 1958.68], [720.12, 1958.84], [720.31, 1958.97], [730, 1960.4], [732, 1960.88], [734, 1961.32], [737, 1961.82], [739, 1961.98], [740.2, 1961.76], [740.9, 1961.2], [741, 1960.5], [740.7, 1959.8], [739.8, 1959.2], [737, 1958.42], [734, 1957.98], [732, 1957.86], [730, 1957.81]].flatMap(p => N(...p));
    L.tiles.push([[N(CORTE, 1956), N(776, 1956), N(776, 1969), N(CORTE, 1969)], 1, [13]]);
    const queda = (x, y) => !(dentro(x, y) && x > xc - 3) && (x - ALV[0]) ** 2 + (y - ALV[1]) ** 2 > 16, filtra = (l, n) => { const r = []; for (let k = 0; k < (l || []).length; k += n) if (queda(l[k], l[k + 1])) r.push(...l.slice(k, k + n)); return r; };
    MD.mpalms = filtra(MD.mpalms, 2); MD.mlamps = filtra(MD.mlamps, 4); }
  L.round.push([...ALV, 1.4]); { const w = 1.45; L.walls.push([[-w, -w], [w, -w], [w, w], [-w, w], [-w, -w]].map(([a, b]) => [ALV[0] + a, ALV[1] + b])); } L.clear.push([...ALV, 5]);
  MD.places.push(['Monumento al General Alvear', ...ALV]);
  L.lights.push([...ALV, 70, 1.6, 1.4, 1]);

  // ================================================================ piso de la rotonda
  let texP = null, texL = null;
  const trama = () => { const S = 6, h = (w, a, f) => { const c = document.createElement('canvas'); c.width = w * S; c.height = a * S; const g = c.getContext('2d'); g.scale(S, S); f(g); c.S = S; return c; };
    texP = h(32, 32, g => { g.fillStyle = '#8f887c'; g.fillRect(0, 0, 32, 32); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 158 + az(i, j) * 16; g.fillStyle = `rgb(${v},${v - 6},${v - 17})`; g.fillRect(i * 8 + 0.15, j * 8 + 0.15, 7.7, 7.7); } });
    texL = h(24, 24, g => { g.fillStyle = '#6d4236'; g.fillRect(0, 0, 24, 24); for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { const v = 0.88 + az(i + 9, j) * 0.24; g.fillStyle = `rgb(${156 * v},${92 * v},${74 * v})`; g.fillRect(i * 4 + (j % 2) * 2 + 0.12, j * 2 + 0.12, 3.76, 1.76); } }); };
  const caja = (l => [Math.min(...l.map(p => X(p[0]))), Math.min(...l.map(p => X(p[1]))), Math.max(...l.map(p => X(p[0]))), Math.max(...l.map(p => X(p[1])))])(RR(ISLA));
  const ground0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); if (caja[2] < ox || caja[0] > ox + size || caja[3] < oy || caja[1] > oy + size) return;
    if (!texP) trama(); g.save(); g.lineJoin = 'round';
    const via = l => { g.beginPath(); RR(l).forEach((p, i) => i ? g.lineTo(X(p[0]) - ox, X(p[1]) - oy) : g.moveTo(X(p[0]) - ox, X(p[1]) - oy)); g.closePath(); };
    const pat = (c, a) => { const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().translate(X(R(...ICE)[0]) - ox, X(R(...ICE)[1]) - oy).rotate(a).scale(1 / c.S)); return p; }, piedra = pat(texP, -45), ladri = pat(texL, 45);
    via(anillo(0.94)); g.clip();
    via(anillo(0.8)); g.strokeStyle = '#8a8478'; g.lineWidth = 12.4; g.stroke(); g.strokeStyle = pat(texP, 0); g.lineWidth = 10.6; g.stroke(); // el sendero que da la vuelta
    via(EXPLANADA); g.strokeStyle = '#8a8478'; g.lineWidth = 2; g.stroke(); g.fillStyle = piedra; g.fill(); via(BANDA); g.fillStyle = 'rgba(255,248,230,.13)'; g.fill();
    via(LADRILLO); g.fillStyle = ladri; g.fill(); g.strokeStyle = '#6d5a4e'; g.lineWidth = 1; g.stroke(); via(GRADAS); g.fillStyle = ladri; g.fill();
    g.restore();
  };

  // ================================================================ murales y carteles: lienzos en unidades del mundo, con z = 0 abajo
  function lienzo(W, H, S, pinta) { const c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const g = c.getContext('2d'); g.scale(S, S); g.lineJoin = g.lineCap = 'round'; pinta(g, W, H); return c; }
  let negro = null; const noche = () => negro || (negro = lienzo(2, 2, 1, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }));
  const pol = (g, col, ...p) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const ov = (g, col, x, y, a, b, r = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  const lin = (g, col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const manchas = (g, x0, x1, y0, y1, cols, n, r, s) => { for (let i = 0; i < n; i++) { g.globalAlpha = 0.55; ov(g, cols[i % cols.length], x0 + az(i, s) * (x1 - x0), y0 + az(i, s + 1) * (y1 - y0), r * (1 + az(i, s + 2) * 2.2), r * (0.4 + az(i, s + 3) * 0.6), az(i, s + 4) * 3); } g.globalAlpha = 1; };
  const persona = (g, x, y, h, ropa, pant, piel = '#8a5434', sombrero, pelo = '#1d1512') => { const u = h / 10; lin(g, pant, u * 1.5, x - u * 0.8, y - u * 4.4, x - u * 1.1, y - u * 0.3); lin(g, pant, u * 1.5, x + u * 0.8, y - u * 4.4, x + u * 1.1, y - u * 0.3); pol(g, ropa, x - u * 1.7, y - u * 4, x - u * 1.9, y - u * 7.8, x + u * 1.9, y - u * 7.8, x + u * 1.7, y - u * 4); ov(g, piel, x, y - u * 8.9, u * 1.05, u * 1.25); if (sombrero) { ov(g, sombrero, x, y - u * 9.7, u * 2, u * 0.45); ov(g, sombrero, x, y - u * 10, u * 1.05, u * 0.75); } else ov(g, pelo, x, y - u * 9.7, u * 1.1, u * 0.6); };
  const palmera = (g, x, y, h, t = '#6a4a2c', c = '#2f7a3c') => { lin(g, t, h * 0.06, x, y, x + h * 0.05, y - h); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.strokeStyle = i % 2 ? c : '#4d9a4a'; g.lineWidth = h * 0.05; g.beginPath(); g.moveTo(x + h * 0.05, y - h); g.quadraticCurveTo(x + Math.cos(a) * h * 0.25, y - h + Math.sin(a) * h * 0.15 - h * 0.1, x + Math.cos(a) * h * 0.42, y - h + Math.sin(a) * h * 0.22 + h * 0.08); g.stroke(); } };
  const lapacho = (g, x, y, h, c) => { lin(g, '#4a3226', h * 0.09, x, y, x, y - h * 0.6); lin(g, '#4a3226', h * 0.05, x, y - h * 0.45, x + h * 0.22, y - h * 0.75); for (let i = 0; i < 26; i++) ov(g, i % 3 ? c : '#f4b6d2', x + (az(i, 61) - 0.5) * h * 0.95, y - h * 0.8 + (az(i, 62) - 0.5) * h * 0.42, h * 0.09, h * 0.07); };
  const juntas = (g, W, H) => { g.strokeStyle = 'rgba(20,16,12,.13)'; g.lineWidth = 0.16; for (let y = 2.6; y < H; y += 2.6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 7; x < W; x += 13) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } const s = g.createLinearGradient(0, H - 3, 0, H); s.addColorStop(0, 'rgba(30,24,20,0)'); s.addColorStop(1, 'rgba(30,24,20,.6)'); g.fillStyle = s; g.fillRect(0, H - 3, W, 3); };
  // el paño alto: rayos de sol, el prócer del uniforme azul con su medalla, la sirena del río y el pescador
  function granaderos(g, W, H) {
    const c = g.createLinearGradient(0, 0, W, 0); c.addColorStop(0, '#2c5f8c'); c.addColorStop(0.35, '#3f86a8'); c.addColorStop(0.7, '#2a7f84'); c.addColorStop(1, '#355f94'); g.fillStyle = c; g.fillRect(0, 0, W, H); manchas(g, 0, W, 0, H, ['#1f4a78', '#5fa3b8', '#2f8f86', '#173a5c'], 150, 2, 5);
    for (let i = 0; i < 9; i++) pol(g, ['#f0b93c', '#e08a2c', '#f6d57a'][i % 3], 8, 3, 34 + i * 6, -1, 40 + i * 6, -1); pol(g, '#e59a30', 0, 0, 78, 0, 60, 6, 22, 5);                               // rayos
    pol(g, '#1c3f8e', 24, H, 31, 11, 40, 8.6, 58, 9.4, 70, 13, 78, H); pol(g, '#17306c', 48, H, 52, 9.6, 58, 9.4, 70, 13, 78, H); pol(g, '#e6b23a', 38.6, 8.8, 41, 14, 45.4, 9, 43, 7.6); pol(g, '#c8372c', 40.4, 8.4, 42, 12, 44.4, 8.6); // casaca y cuello
    for (const x of [30.5, 68]) { pol(g, '#e6b23a', x - 5, 12.6, x, 9.6, x + 5, 12.2, x, 14.2); for (let i = -4; i < 5; i++) lin(g, '#f7d77c', 0.5, x + i * 1.1, 13.2, x + i * 1.2, 16.4); }
    ov(g, '#c98a5c', 42.4, 5.4, 3.3, 4); pol(g, '#1d1714', 39, 4.6, 39.4, 1.2, 43, 0.2, 46, 1.6, 45.9, 5, 45, 6.6, 44.6, 2.8, 41, 2.6, 39.9, 5.6); lin(g, '#3a2018', 0.35, 40.4, 4.7, 41.8, 4.5); lin(g, '#3a2018', 0.35, 43, 4.5, 44.3, 4.7); lin(g, '#8c5434', 0.4, 42.3, 5, 42, 6.8, 42.8, 6.9); lin(g, '#7a3428', 0.4, 41.4, 8, 43.4, 8);
    { const st = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 1.5 : 3; st.push(57 + Math.cos(a) * r, 15 + Math.sin(a) * r); } pol(g, '#f3c65a', ...st); ov(g, '#fff3cc', 57, 15, 1, 1); } lin(g, '#d8d8dc', 0.9, 20, 20, 36, 14.4); ov(g, '#c98a5c', 35.6, 15, 2.6, 1.9, -0.3); for (let i = 0; i < 4; i++) lin(g, '#a8683e', 0.4, 34 + i * 1.1, 14, 34.6 + i * 1.1, 16.2);
    for (let k = 0; k < 5; k++) { g.strokeStyle = ['#8fd0d8', '#4aa0b4', '#e8f3ee', '#2f7f9c', '#74c0c4'][k]; g.lineWidth = 0.8; g.beginPath(); for (let x = 82; x < W; x += 2) g.lineTo(x, 15.2 + k * 1.3 + Math.sin(x * 0.17 + k) * 0.9); g.stroke(); }                       // el río
    const grupo = (x, k, f) => { g.save(); g.translate(x, 21); g.scale(k, k); g.translate(-x, -21); f(); g.restore(); }; // el muro baja hacia la derecha: las figuras también
    grupo(104, 0.8, () => { ov(g, '#b06a44', 100, 6, 2, 2.3); pol(g, '#2a1a14', 98, 5, 99, 3, 103, 3.4, 106, 9, 104, 14, 102.4, 7); pol(g, '#b06a44', 97.4, 8.4, 103, 8.4, 102, 14, 98.6, 14); lin(g, '#b06a44', 1.4, 98, 9, 92, 6, 89, 1.6); lin(g, '#b06a44', 1.4, 102.6, 9, 108, 11, 113, 8.8); g.strokeStyle = '#2f9a7c'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(100.3, 14); g.bezierCurveTo(102, 20, 112, 19, 117, 15); g.stroke(); pol(g, '#5cc09a', 116, 16, 123, 11.6, 121, 16, 124, 19); }); // la sirena
    for (const [x, y, s] of [[131, 18, 1], [88, 19.4, 0.7], [147, 19, 0.8]]) { ov(g, '#e8a52c', x, y, 4 * s, 1.5 * s); pol(g, '#d0761e', x + 3.4 * s, y, x + 6.4 * s, y - 1.8 * s, x + 6.4 * s, y + 1.8 * s); ov(g, '#1a1410', x - 2.6 * s, y - 0.4 * s, 0.3, 0.3); } // dorados
    grupo(160, 0.62, () => { pol(g, '#7a4a2a', 150, 14.4, 178, 14.4, 173, 17.6, 155, 17.6); persona(g, 160, 15, 11, '#e9e2d0', '#4a5a7a', '#8a5434', '#d8b060'); lin(g, '#3a2a1c', 0.5, 162, 9, 176, 1.4); lin(g, '#e8e4d8', 0.2, 176, 1.4, 179, 15); }); // el pescador
    lapacho(g, 180, 21, 10, '#d8508e'); palmera(g, 190, 21, 8); manchas(g, 174, W, 18, H, ['#3f8a3c', '#9ab83c', '#2a6a3a'], 40, 1.6, 20); juntas(g, W, H);
  }
  // el paño que se afina: la carreta, el guitarrero y el acordeón, la madre, el cosechero y la paloma. Todo pasa abajo de la baranda
  function pueblo(g, W, H) {
    const c = g.createLinearGradient(0, 6, 0, H); c.addColorStop(0, '#3b8fc0'); c.addColorStop(0.55, '#e0a04a'); c.addColorStop(1, '#8c3f28'); g.fillStyle = c; g.fillRect(0, 0, W, H); manchas(g, 0, W, 9, H, ['#d8752c', '#b8442c', '#e8c05a', '#6a3a5c', '#2f6f8c'], 170, 1.7, 40);
    g.fillStyle = '#f4f2ea'; pol(g, '#f4f2ea', 10, 12.6, 18, 9.6, 22, 11.6, 30, 8.6, 25, 13.4, 19, 14.6); pol(g, '#dfe6ea', 18, 11.4, 21, 6.8, 25.4, 6.4, 23, 12);                    // paloma
    g.strokeStyle = '#3a2418'; for (const x of [47, 61]) { g.lineWidth = 0.9; g.beginPath(); g.arc(x, 17.6, 3, 0, 7); g.stroke(); g.lineWidth = 0.4; for (let i = 0; i < 4; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(x - Math.cos(a) * 3, 17.6 - Math.sin(a) * 3); g.lineTo(x + Math.cos(a) * 3, 17.6 + Math.sin(a) * 3); g.stroke(); } } pol(g, '#7a4a28', 42, 16, 66, 16, 66, 14, 42, 14); g.fillStyle = '#d8a850'; g.beginPath(); g.ellipse(54, 14, 11.4, 5.4, 0, Math.PI, 0); g.fill(); for (let i = -2; i < 3; i++) { g.strokeStyle = '#a87628'; g.lineWidth = 0.45; g.beginPath(); g.ellipse(54, 14, Math.abs(i) * 4.4 + 1.6, 5.4, 0, Math.PI, 0); g.stroke(); } // carreta
    ov(g, '#e9e0cc', 77, 16, 5, 2.6); ov(g, '#e9e0cc', 83, 14.4, 1.9, 1.5); lin(g, '#cfc4ac', 0.9, 74, 18, 74, 20.8); lin(g, '#cfc4ac', 0.9, 80, 18, 80, 20.8); lin(g, '#f8f4e8', 0.5, 83, 13.4, 85.4, 11.8); lin(g, '#5a3a22', 0.5, 66, 15, 74, 15);
    persona(g, 100, 21, 11.4, '#b8342c', '#26344e', '#8a5434', '#2a1c16'); ov(g, '#c07a34', 99, 15.4, 2, 1.7); ov(g, '#c07a34', 101.6, 14.6, 1.5, 1.3); lin(g, '#5a3420', 0.7, 102.6, 14.2, 107, 12.2);                                                         // guitarra
    persona(g, 116, 21, 11, '#f0ead8', '#5c4632', '#a0673e', '#c8a058'); pol(g, '#8c1f28', 112.6, 16.4, 112.6, 13, 119.6, 13, 119.6, 16.4); for (let i = 0; i < 5; i++) lin(g, '#f2dcc0', 0.3, 113.8 + i * 1.2, 13, 113.8 + i * 1.2, 16.4);                               // acordeón
    pol(g, '#2f62a8', 130, 21, 134, 13, 140, 13, 145, 21); ov(g, '#a0673e', 137, 11.6, 1.6, 1.9); pol(g, '#1d1512', 135, 11.6, 135.6, 9.4, 139, 9.6, 139.6, 15, 138.2, 11); ov(g, '#e8dcc4', 139.6, 16.2, 2.6, 1.5, -0.3); ov(g, '#a0673e', 141.6, 15.2, 0.8, 0.8);       // madre
    persona(g, 157, 21, 8.8, '#efe6cc', '#7a4630', '#8a5434'); pol(g, '#a8743a', 153.4, 13.2, 160.6, 13.2, 159.4, 14.4, 154.6, 14.4); for (let i = 0; i < 5; i++) ov(g, '#e8622c', 154.4 + i * 1.3, 12.8, 0.8, 0.7);                                                          // canasto
    persona(g, 172, 21, 8, '#c8442e', '#26344e', '#8a5434', '#d8b060'); persona(g, 181, 21, 7.4, '#e8c03a', '#5c4632'); lapacho(g, 194, 21, 9, '#d8508e'); persona(g, 206, 21, 6.6, '#efe6cc', '#2f6f9c', '#8a5434', '#c8a058'); palmera(g, 217, 21, 7);
    for (let i = 0; i < 16; i++) { const x = 224 + i * 6; pol(g, ['#e8b83a', '#c8442e', '#3f8a5c', '#2f6f9c'][i % 4], x, 21, x + 3, 17.4 - (i % 2), x + 6, 21); } manchas(g, 165, W, 16, H, ['#4f9a3c', '#e8c03a', '#2a6a4a', '#d85a34'], 70, 1.2, 80); juntas(g, W, H);
  }
  // el arranque del muro: camalotes y hojas que se arremolinan en el agua, y arriba el cielo azul y rojo con los juncos blancos
  function camalotes(g, W, H) {
    g.fillStyle = '#2456a8'; g.fillRect(0, 0, W, H); manchas(g, 0, W, 0, H * 0.55, ['#8e2f2a', '#2f6fc4', '#a63a30', '#1d468e'], 90, 3, 200); pol(g, '#7d2c28', 0, 0, W * 0.3, 0, W * 0.22, H * 0.5, 0, H * 0.7);
    g.fillStyle = '#3f6f86'; g.fillRect(0, H * 0.62, W, H * 0.38); manchas(g, 0, W, H * 0.6, H, ['#2f62a0', '#5f8a4a', '#a86a34', '#8a3a30'], 120, 2, 220);
    for (let i = 0; i < 95; i++) { const x = az(i, 231) * W, y = H * (0.62 + az(i, 232) * 0.36), l = 5 + az(i, 233) * 9, a = (az(i, 234) - 0.5) * 1.1; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = ['#e6c84a', '#8fbfe0', '#d8a03c', '#f0e6b0', '#5f9a4c'][i % 5]; g.lineWidth = 0.7; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-l, k * 0.7); g.quadraticCurveTo(0, -2.4 + k * 1.6, l, k * 0.6); g.stroke(); } g.restore(); }
    for (let i = 0; i < 34; i++) { const x = 14 + az(i, 241) * (W - 20), h = H * (0.35 + az(i, 242) * 0.42); g.strokeStyle = i % 4 ? '#efe9d2' : '#c8402e'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(x, H * 0.72); g.quadraticCurveTo(x + (az(i, 243) - 0.5) * 6, H * 0.72 - h * 0.6, x + (az(i, 244) - 0.5) * 11, H * 0.72 - h); g.stroke(); }
    for (const [x, y, k] of [[46, 0.7, 1], [96, 0.74, 1.3], [150, 0.68, 1.1], [205, 0.75, 1]]) { for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.4; ov(g, i % 2 ? '#a88ad0' : '#c9b2e8', x + Math.cos(a) * 2.6 * k, H * y + Math.sin(a) * 2.6 * k, 1.6 * k, 0.8 * k, a); } ov(g, '#f0d860', x, H * y - 0.6, 0.8, 0.8); } // la flor del camalote
    pol(g, '#f2f0e6', 118, H * 0.42, 126, H * 0.3, 131, H * 0.36, 140, H * 0.27, 134, H * 0.42, 127, H * 0.47); juntas(g, W, H);
  }
  // el paño verde del pajonal, con la placa y el mate
  function pajonal(g, W, H) {
    g.fillStyle = '#5f8f5c'; g.fillRect(0, 0, W, H); manchas(g, 0, W, 0, H, ['#7aa86a', '#4a7a4c', '#86b07a'], 60, 3, 260); for (let i = 0; i < 90; i++) { const x = az(i, 271) * W, h = H * (0.25 + az(i, 272) * 0.5); lin(g, ['#2f5a34', '#b8c87a', '#3f7a44', '#c8562e'][i % 4], 0.45, x, H, x + (az(i, 273) - 0.5) * 7, H - h); }
    pol(g, '#7a3324', W * 0.2, H * 0.2, W * 0.8, H * 0.24, W * 0.8, H * 0.9, W * 0.2, H * 0.86); g.fillStyle = '#e6c890'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 4.6px Georgia, serif'; g.fillText('CORRIENTES', W * 0.45, H * 0.38, W * 0.42); g.font = '700 3.6px Georgia, serif'; g.fillText('TIENE PAYÉ', W * 0.45, H * 0.6, W * 0.4);
    ov(g, '#c8843c', W * 0.71, H * 0.62, 3.2, 3.6); ov(g, '#4a2a1a', W * 0.71, H * 0.5, 2.4, 0.8); lin(g, '#e0e0dc', 0.6, W * 0.715, H * 0.52, W * 0.745, H * 0.3); juntas(g, W, H);
  }
  // el paño final, que baja con la curva hasta el piso: fiesta, carnaval y costa. alto(x) es lo que queda de muro en cada punto
  function fiesta(g, W, H, alto) {
    const c = g.createLinearGradient(0, 0, W, 0); [['#2f6fa8', 0], ['#d8a03c', 0.18], ['#3f86a8', 0.38], ['#a8462e', 0.58], ['#2f7f6c', 0.8], ['#c8842c', 1]].forEach(([a, b]) => c.addColorStop(b, a)); g.fillStyle = c; g.fillRect(0, 0, W, H); manchas(g, 0, W, 4, H, ['#5fa3c8', '#e8c05a', '#b8442c', '#2f6f8c', '#7a3a6c', '#4f9a4c'], 320, 2, 300);
    const col = ['#b8342c', '#efe6cc', '#2f62a8', '#e8b83a', '#3f8a5c', '#a03a7c'], pie = ['#8a5434', '#a0673e', '#6a3a22'];
    for (let x = 12, i = 0; x < W - 60; i++) { const h = alto(x), t = h * 0.62, n = i % 6; if (h < 3.4) break;
      if (n === 0) { ov(g, '#b86f30', x + t * 0.5, H - t * 0.45, t * 0.42, t * 0.5, 0.4); ov(g, '#3a1d10', x + t * 0.5, H - t * 0.45, t * 0.12, t * 0.12); lin(g, '#5a3420', t * 0.12, x + t * 0.7, H - t * 0.8, x + t * 1.1, H - t * 1.35); }                                  // guitarra
      else if (n === 1 || n === 4) { persona(g, x + t * 0.3, H - 0.6, t, col[i % 6], '#26344e', pie[i % 3], '#d8b060'); persona(g, x + t * 0.85, H - 0.6, t * 0.92, col[(i + 2) % 6], '#7a2a3c', pie[(i + 1) % 3]); pol(g, col[(i + 3) % 6], x + t * 0.5, H - 0.5, x + t * 0.75, H - t * 0.5, x + t * 0.95, H - t * 0.5, x + t * 1.25, H - 0.5); } // la pareja que baila
      else if (n === 2) { for (let k = 0; k < 11; k++) { const a = -Math.PI + k * Math.PI / 10; ov(g, col[k % 6], x + t * 0.6 + Math.cos(a) * t * 0.5, H - t * 0.62 + Math.sin(a) * t * 0.5, t * 0.24, t * 0.08, a); } persona(g, x + t * 0.6, H - 0.6, t * 0.85, '#e8b83a', '#a03a7c', pie[i % 3]); }                       // carnaval
      else if (n === 3) { pol(g, '#7a4a2a', x, H - t * 0.45, x + t * 1.5, H - t * 0.45, x + t * 1.2, H - t * 0.1, x + t * 0.25, H - t * 0.1); pol(g, '#f0e8d0', x + t * 0.75, H - t * 1.25, x + t * 0.75, H - t * 0.5, x + t * 1.3, H - t * 0.5); for (let k = 0; k < 3; k++) lin(g, '#cfe6ee', 0.5, x - t * 0.2, H - t * (0.05 + k * 0.05), x + t * 1.7, H - t * (0.08 + k * 0.05)); } // canoa
      else palmera(g, x + t * 0.5, H, t * 1.2);
      x += t * 1.55 + 3; }
    juntas(g, W, H);
  }
  // columnas: cuatro caras distintas en una sola tira
  function columnas(g, W, H) {
    const w = W / 4; for (let i = 0; i < 4; i++) { g.save(); g.translate(i * w, 0); g.beginPath(); g.rect(0, 0, w, H); g.clip(); g.fillStyle = ['#2f7f9c', '#c8782c', '#2a6a58', '#7a3a5c'][i]; g.fillRect(0, 0, w, H); manchas(g, 0, w, 0, H, [['#8fd0d8', '#1f4f7c'], ['#f0c050', '#a8402c'], ['#8fc04a', '#1c4a4a'], ['#e88a5c', '#40285c']][i], 40, 1.7, i * 9 + 3);
      if (i === 0) { persona(g, w / 2, H - 2, H * 0.62, '#e8dcc0', '#26344e', '#8a5434', '#d8b060'); } if (i === 1) { palmera(g, w / 2, H, H * 0.7); ov(g, '#f8e08a', w * 0.74, H * 0.14, 2, 2); } if (i === 2) { lin(g, '#e8c03a', 1.4, w * 0.2, H, w * 0.5, H * 0.55, w * 0.8, H * 0.2); for (let k = 0; k < 6; k++) ov(g, '#e8543a', w * (0.25 + az(k, 3) * 0.5), H * (0.15 + k * 0.13), 1.5, 0.9, k); } if (i === 3) { ov(g, '#f0d8a0', w / 2, H * 0.36, 3, 4); pol(g, '#2f8f6c', w * 0.2, H, w * 0.5, H * 0.5, w * 0.8, H); }
      const s = g.createLinearGradient(0, H * 0.86, 0, H); s.addColorStop(0, 'rgba(30,24,20,0)'); s.addColorStop(1, 'rgba(30,24,20,.7)'); g.fillStyle = s; g.fillRect(0, 0, w, H); g.restore(); }
  }
  // el relieve de la fundación: figuras blancas talladas con el borde a picos
  function relieve(g, W, H) {
    g.fillStyle = '#8f5648'; g.fillRect(0, 0, W, H); for (let j = 0; j < 8; j++) for (let i = -1; i < W / 5; i++) { const v = 0.82 + az(i + 3, j + 5) * 0.34; g.fillStyle = `rgb(${148 * v},${88 * v},${74 * v})`; g.fillRect(i * 5 + (j % 2) * 2.5 + 0.1, j * H / 8 + 0.1, 4.8, H / 8 - 0.2); }
    const b = []; for (let i = 0; i <= 30; i++) b.push(6 + (W - 12) * i / 30, (i % 2 ? 3.4 : 1) + az(i, 7)); for (let i = 1; i < 6; i++) b.push(W - (i % 2 ? 7.6 : 3.4), 2 + (H - 4) * i / 6); for (let i = 30; i >= 0; i--) b.push(6 + (W - 12) * i / 30, H - (i % 2 ? 3.6 : 1.2) - az(i, 9)); for (let i = 5; i > 0; i--) b.push(i % 2 ? 7.6 : 3.4, 2 + (H - 4) * i / 6); pol(g, '#e9e7e1', ...b);
    for (let i = 0; i < 11; i++) { const x = 14 + (W - 28) * i / 10, h = H * (0.6 + az(i, 11) * 0.14), y = H - 4; for (const [d, a, q, p] of [[0.7, '#8f8c86', '#8f8c86', '#8f8c86'], [0, '#f6f5f0', '#cfcdc6', '#fbfaf6']]) persona(g, x + d, y + d * 0.5, h, a, q, p, i % 3 === 1 ? (d ? '#8f8c86' : '#dad8d0') : 0, d ? '#8f8c86' : '#c9c6be'); lin(g, '#a9a69f', 0.35, x - 1.2, y - h * 0.7, x - 1, y - h * 0.44); lin(g, '#a9a69f', 0.35, x + 1, y - h * 0.68, x + 0.8, y - h * 0.44); if (i % 4 === 2) lin(g, '#b4b1aa', 0.7, x + 3, y, x + 3, y - h * 1.12); if (i === 5) { lin(g, '#fff', 1.1, x + 4.4, y, x + 4.4, y - h * 1.2); lin(g, '#fff', 1.1, x + 2.2, y - h * 0.92, x + 6.6, y - h * 0.92); } }
  }
  const cartel = l => (g, W, H) => { g.fillStyle = '#1f6b46'; g.fillRect(0, 0, W, H); g.strokeStyle = '#eef4ee'; g.lineWidth = 0.7; g.strokeRect(1, 1, W - 2, H - 2); g.fillStyle = '#f4f8f4'; g.textAlign = 'center'; g.textBaseline = 'middle'; const a = (H - 4) / l.length; l.forEach((t, i) => { g.font = '700 ' + a * 0.8 + 'px Arial, sans-serif'; g.fillText(t, W / 2, 2 + a * (i + 0.55), W - 6); }); };

  // ================================================================ volumen
  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const { Geo, rgb, mul, quad4, tri3, obox } = A, sale = build0(A), g = Geo(), g2 = Geo(); sale.push({ g }, { g: g2 }); // g: rotonda; g2: bajada del puente
    const lamina = (c, q) => { const m = Geo(); for (const [a, b, d, e, uv, k] of q) quad4(m, a, b, d, e, [k || 1, k || 1, k || 1], uv); sale.push({ g: m, dibujo: c, noche: noche() }); };
    function tubo(g, a, b, r0, r1, col, n = 8, tapa = 1) { // cono truncado entre dos puntos cualesquiera
      const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d) || 1, w = d.map(v => v / l), h = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = cr(w, h), k = Math.hypot(...u0), u = u0.map(v => v / k), v = cr(w, u);
      const pt = (c, r, i) => { const t = (i + 0.5) / n * 6.28319; return [0, 1, 2].map(q => c[q] + (u[q] * Math.cos(t) + v[q] * Math.sin(t)) * r); };
      for (let i = 0; i < n; i++) { quad4(g, pt(a, r0, i), pt(a, r0, i + 1), pt(b, r1, i + 1), pt(b, r1, i), col); if (tapa && r1 > 0.05) tri3(g, pt(b, r1, i), pt(b, r1, i + 1), b, col); if (tapa > 1) tri3(g, pt(a, r0, i + 1), pt(a, r0, i), a, col); } }
    const cil = (g, x, y, r0, r1, z0, z1, col, n = 12) => tubo(g, [x, y, z0], [x, y, z1], r0, r1, col, n), bola = (g, x, y, z, r, col) => { for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + k * Math.PI / 4, b = a + Math.PI / 4; cil(g, x, y, r * Math.cos(a), r * Math.cos(b), z + r * Math.sin(a), z + r * Math.sin(b), col, 8); } };
    const px = p => [X(p[0]), X(p[1])], r = (x, y) => px(R(x, y)), blanco = rgb('#ece9e0'), laja = ['#9c5f50', '#8a5044', '#a86e5c', '#7d483e', '#94604f'].map(rgb);

    // ---------------------------------------------------------------- monumento a la Fundación: la proa de piedra, que sube desde la base hasta la punta
    { const O = PROA.map(p => r(...p)), n = O.length, largo = [0]; for (let i = 1; i < n; i++) largo.push(largo[i - 1] + Math.hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1]));
      const pic = 6, alto = i => 2 + 20 * Math.pow(i <= pic ? largo[i] / largo[pic] : (largo[n - 1] - largo[i]) / (largo[n - 1] - largo[pic]), 0.85);
      const cen = r(612, 480), nor = O.map((p, i) => { const a = O[Math.max(0, i - 1)], b = O[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let u = (b[1] - a[1]) / l, v = -(b[0] - a[0]) / l; if (u * (p[0] - cen[0]) + v * (p[1] - cen[1]) < 0) { u = -u; v = -v; } return [u, v]; });
      const F = (i, o, z) => [O[i][0] + nor[i][0] * o, O[i][1] + nor[i][1] * o, z], tal = [], i0 = 2, i1 = 9; // el relieve ocupa la punta, de i0 a i1
      for (let i = 0; i + 1 < n; i++) { const h0 = alto(i), h1 = alto(i + 1), c = laja[i % 5];
        for (let k = 0; k < 3; k++) for (const t of [0, 0.5]) { const m = (a, b, s) => a.map((v, q) => v + (b[q] - v) * s), z = (h, e) => h * e / 3, o = e => 0.35 * 22 * (1 - e / 3) * 0.62, a = F(i, o(k), z(h0, k)), b = F(i + 1, o(k), z(h1, k)), d = F(i + 1, o(k + 1), z(h1, k + 1)), e = F(i, o(k + 1), z(h0, k + 1)); quad4(g, m(a, b, t), m(a, b, t + 0.5), m(e, d, t + 0.5), m(e, d, t), mul(laja[(i * 3 + k * 2 + t * 4) % 5 | 0], 0.92 + az(i, k) * 0.16)); } // talud de lajas
        quad4(g, F(i, 0, h0), F(i + 1, 0, h1), F(i + 1, -4, h1), F(i, -4, h0), mul(c, 1.16)); quad4(g, F(i, -4, h0), F(i + 1, -4, h1), F(i + 1, -4, h1 - 4), F(i, -4, h0 - 4), mul(c, 0.8));                                      // coronamiento
        if (i >= i0 && i < i1) { const w = largo[i1] - largo[i0], u0 = (largo[i] - largo[i0]) / w, u1 = (largo[i + 1] - largo[i0]) / w, D = o => 0.35 * 22 * 0.62 * (1 - o) + 0.5; tal.push([F(i, D(0.04), h0 * 0.04), F(i + 1, D(0.04), h1 * 0.04), F(i + 1, D(0.94), h1 * 0.94), F(i, D(0.94), h0 * 0.94), [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]]); } }
      lamina(lienzo(118, 22, 10, relieve), tal);
      // el relleno: explanada de ladrillo en subida y, contra la punta, el pasto donde están el fundador y la columna
      const M = 14, lado = (t, m) => { const L0 = m ? largo[pic] : largo[n - 1] - largo[pic], d = m ? t * L0 : largo[n - 1] - t * L0; let i = 1; while (i < n - 1 && largo[i] < d) i++; const k = (d - largo[i - 1]) / (largo[i] - largo[i - 1]), a = F(i - 1, -3.6, 0), b = F(i, -3.6, 0); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, zp = t => 0.7 + 15 * Math.pow(t, 0.95);
      for (let i = 0; i < M; i++) { const t0 = i / M, t1 = (i + 1) / M, a = lado(t0, 1), b = lado(t0, 0), c = lado(t1, 0), d = lado(t1, 1); quad4(g, [...a, zp(t0)], [...b, zp(t0)], [...c, zp(t1)], [...d, zp(t1)], t0 < 0.56 ? mul(rgb('#96574a'), i % 2 ? 1 : 0.93) : rgb('#5f9440')); }
      { const a = lado(0, 1), b = lado(0, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); obox(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2 + 2, 1.2, 0, 1.6, laja[2], laja[1]); }
      // la columna y el fundador: sombrero de ala, jubón, gregüescos y botas, con la mano tendida
      const [ox, oy] = r(522, 428); obox(g, ox, oy, 0.7, 0.7, 2.1, 2.1, 10, 43, blanco, mul(blanco, 0.88)); cil(g, ox, oy, 2.7, 0.1, 43, 45.6, blanco, 4);
      const [ex, ey] = r(556, 416), an = 2.45, c = Math.cos(an), s = Math.sin(an), z0 = 17, K = 2.15, E = (u, v, w) => [ex + (c * u - s * v) * K, ey + (s * u + c * v) * K, z0 + w * K], t = (a, b, r0, r1, m = 1, k = 8) => tubo(g, E(...a), E(...b), r0 * K, r1 * K, mul(blanco, m), k, 2); obox(g, ex, ey, c, s, 4.6, 4.2, 9, z0, rgb('#b0a68e'), rgb('#948a74'));
      for (const v of [-0.8, 0.8]) { const pie = v < 0 ? 0.9 : -0.6; t([pie, v, 0], [pie * 0.7, v, 3], 0.55, 0.62, 0.93); t([pie + 0.3, v, 0.25], [pie + 1.2, v, 0.2], 0.45, 0.35, 0.9, 6); t([pie * 0.7, v, 3], [0, v * 0.8, 5.2], 0.6, 0.95); } t([0, 0, 4.7], [0, 0, 6.2], 1.7, 1.35, 0.95); t([0, 0, 6], [0.1, 0, 9], 1.15, 1.55); t([0.1, 0, 9], [0.1, 0, 9.6], 1.5, 0.5);
      t([0.1, 1.5, 8.9], [0.9, 2.1, 7], 0.6, 0.5); t([0.9, 2.1, 7], [2.3, 2, 5.6], 0.5, 0.42, 1, 6); t([2.3, 2, 5.6], [3.2, 1.9, 5], 0.3, 0.4, 0.96, 6); t([0.1, -1.5, 8.9], [-0.9, -2.3, 7.4], 0.6, 0.5); t([-0.9, -2.3, 7.4], [0.2, -1.4, 6.6], 0.45, 0.36, 1, 6);
      { const p = E(0.2, 0, 10.5); bola(g, p[0], p[1], p[2], 0.95 * K, blanco); } t([0.2, 0, 11], [0.2, 0, 11.2], 1.75, 1.7, 0.96, 12); t([0.1, 0, 11.2], [0.1, 0, 12.2], 1.1, 0.7, 0.98); t([-0.5, -1.4, 6.2], [-2.4, -1.7, 2.6], 0.18, 0.1, 0.8, 5); }

    // ---------------------------------------------------------------- el anillo de la cruz: fuente de piedra con lenguas de fuego adelante, y las dos palmeras del escudo
    { const [x, y] = r(...CRUZ), RQ = RC * TS, n = 26, p = (a, o, z) => [x + Math.cos(a) * o, y + Math.sin(a) * o, z], h = a => 5 + 6 * (0.5 - 0.5 * Math.sin(a)); // más alto atrás (norte), para que se vea la cruz
      for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, c = mul(laja[i * 3 % 5], 1), frente = Math.sin((a + b) / 2) > 0.62; if (frente) { const m = (a + b) / 2; if (i % 2) { tubo(g, p(m, RQ - 2, 0), p(m, RQ + 0.6, 7.4), 2.6, 0.3, mul(c, 1.08), 5); } else tubo(g, p(m, RQ, 0), p(m, RQ - 1.4, 5), 2.4, 0.4, c, 5); continue; }
        quad4(g, p(a, RQ + 2.4, 0), p(b, RQ + 2.4, 0), p(b, RQ, h(b)), p(a, RQ, h(a)), mul(c, 0.95)); quad4(g, p(a, RQ - 2.6, h(a)), p(b, RQ - 2.6, h(b)), p(b, RQ, h(b)), p(a, RQ, h(a)), mul(c, 1.15)); quad4(g, p(a, RQ - 5, 0.4), p(b, RQ - 5, 0.4), p(b, RQ - 2.6, h(b)), p(a, RQ - 2.6, h(a)), mul(c, 0.84)); }
      for (let i = 0; i < 16; i++) tri3(g, [x, y, 0.7], p(i / 16 * 6.283, RQ - 4, 0.7), p((i + 1) / 16 * 6.283, RQ - 4, 0.7), rgb('#5a8f3e'));
      const cr = rgb('#efe8d4'), cs = mul(cr, 0.86); obox(g, x, y, 1, 0, 1.4, 1.2, 0, 23, cr, cs); obox(g, x, y, 1, 0, 6, 1.2, 15.6, 18.2, cr, cs); obox(g, x, y, 1, 0, 2.6, 1.3, 22, 24.4, cr, cs);
      for (const s of [-1, 1]) { const bx = x + s * 9.4, by = y - 1, hoja = [rgb('#3f8a3a'), rgb('#57a046')]; tubo(g, [bx, by, 0], [bx + s * 0.8, by, 36], 1.7, 1.1, rgb('#8b8074'), 7); for (let k = 0; k < 10; k++) { const a = k * 0.6283 + s, q = (o, z) => [bx + s * 0.8 + Math.cos(a) * o, by + Math.sin(a) * o, z], w = 1.5, u = -Math.sin(a) * w, v = Math.cos(a) * w, V = [q(0.5, 36), q(6, 39), q(11, 36), q(14, 30)]; for (let i = 0; i < 3; i++) { const f = i === 2 ? 0.1 : 1, e = i ? 1 : 0.5; quad4(g, [V[i][0] - u * e, V[i][1] - v * e, V[i][2]], [V[i][0] + u * e, V[i][1] + v * e, V[i][2]], [V[i + 1][0] + u * f, V[i + 1][1] + v * f, V[i + 1][2]], [V[i + 1][0] - u * f, V[i + 1][1] - v * f, V[i + 1][2]], hoja[k % 2]); } } } }

    // ---------------------------------------------------------------- gradas, muretes, bancos y cercos verdes
    { const [a, b, c, d] = GRADAS.map(p => r(...p)), m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; const esc = 6;
      for (let i = 0; i < esc; i++) { const t0 = i / esc, t1 = (i + 1) / esc, z0 = 0.5 + i * 1.1, z1 = z0 + 1.1, p = m(a, d, t0), q = m(b, c, t0), e = m(b, c, t1), f = m(a, d, t1), P3 = (p, z) => [...p, z]; quad4(g, P3(p, z1), P3(q, z1), P3(e, z1), P3(f, z1), mul(laja[2], i % 2 ? 1.12 : 0.98)); { const w = 0.16, v = m(p, f, w), y = m(q, e, w); quad4(g, P3(p, z1 + 0.1), P3(q, z1 + 0.1), P3(y, z1 + 0.1), P3(v, z1 + 0.1), rgb('#6a3c32')); } for (const [u, v, k] of [[p, q, 0.8], [q, e, 0.7], [e, f, 0.75], [f, p, 0.9]]) quad4(g, P3(u, 0), P3(v, 0), P3(v, z1), P3(u, z1), mul(laja[1], k)); }
      const muro = (p, q, w, h, col) => { const u = r(...p), v = r(...q), l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; obox(g, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (v[0] - u[0]) / l, (v[1] - u[1]) / l, l / 2, w, 0, h, mul(col, 1.12), mul(col, 0.82)); };
      muro([745, 462], [776, 490], 1.6, 5, laja[0]); muro([776, 490], [802, 470], 1.6, 5, laja[3]); muro([444, 545], [552, 650], 1.1, 2.6, laja[1]); muro([552, 650], [435, 742], 1.1, 2.6, laja[4]); muro([735, 806], [800, 875], 1.1, 2.6, laja[0]);
      for (const [p, q] of [[[500, 690], [525, 715]], [[840, 460], [862, 484]], [[430, 735], [452, 758]], [[600, 700], [622, 676]]]) muro(p, q, 2, 2.4, rgb('#b9b1a1'));
      const verde = rgb('#4a8434'), I = anillo(0.885), n = I.length; for (let i = 0; i < n; i += 2) { const p = I[i], q = I[(i + 1) % n], e = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (Math.hypot(e[0] - 455, e[1] - 835) < 105 || Math.hypot(e[0] - 890, e[1] - 445) < 105) continue; const c2 = [p[0] + (q[0] - p[0]) * 0.85, p[1] + (q[1] - p[1]) * 0.85]; muro(p, c2, 2, 4 + az(i, 2), mul(verde, 0.9 + az(i, 4) * 0.2)); } }

    // ================================================================ bajada del puente
    { const M = window.PUENTE3D && window.PUENTE3D.murales; if (M && M.lados.length) { // cada lado: tramos { a, b: [x, y], za, zb, da, db }, da = px desde el estribo
        const H = M.alto, L0 = M.total || M.largo, e = H / 21, alto = d => { let z = 0; for (const t of M.lados.find(q => !q.inv).tramos) if (d >= t.da && d <= t.db) z = Math.max(z, t.za); return z; };
        const PAÑOS = [[0, 230, camalotes], [230, 330, pajonal], [330, 560, (g, w) => { g.scale(e, e); granaderos(g, w / e, 21); }], [560, 900, (g, w) => { g.scale(e, e); pueblo(g, w / e, 21); }], [900, Math.max(960, L0), (g, w, h) => fiesta(g, w, h, x => alto(900 + x))]].filter(p => p[0] < L0);
        PAÑOS.forEach(([p0, p1, pinta], k) => { const cara = [], W = p1 - p0, u = d => Math.min(1, Math.max(0, (d - p0) / W)); // del lado norte se ve al revés: se espeja el recorrido, no el dibujo
          for (const { tramos, inv } of M.lados) for (const t of tramos) { const q = (t.da + t.db) / 2; if (q < p0 || (q >= p1 && k < PAÑOS.length - 1)) continue; const v = d => inv ? 1 - u(d) : u(d); cara.push([[...t.a, 0], [...t.b, 0], [...t.b, t.zb], [...t.a, t.za], [[v(t.da), 0], [v(t.db), 0], [v(t.db), t.zb / H], [v(t.da), t.za / H]], inv ? 0.9 : 1]); }
          if (cara.length) lamina(lienzo(W, H, Math.min(8, 2048 / W), pinta), cara); });
        if (M.columnas.length) for (const [h0, h1, HC] of [[0, 24, 18], [24, 999, 40]]) { const cs = M.columnas.filter(q => q[2] >= h0 && q[2] < h1); if (cs.length) lamina(lienzo(72, HC, 10, columnas), cs.map(([a, b, z, k, s]) => [[...a, 0], [...b, 0], [...b, z], [...a, z], [[k / 4, 0], [(k + 1) / 4, 0], [(k + 1) / 4, 1], [k / 4, 1]], s])); } } }
    // torres de iluminación: fuste blanco con la base azul y la corona de reflectores
    { const w = rgb('#e6e6e2'), az2 = rgb('#24306e'), os = rgb('#4a4e54'); for (const t of TORRES) { const [x, y] = px(t); cil(g2, x, y, 4.6, 3, 0, 2, rgb('#8fa3b4')); cil(g2, x, y, 2.5, 2.4, 2, 13, az2); cil(g2, x, y, 2.4, 1.3, 13, 120, w); cil(g2, x, y, 5.6, 7.4, 116, 118, os); cil(g2, x, y, 7.4, 7.4, 118, 119, mul(os, 1.3)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, u = Math.cos(a), v = Math.sin(a); obox(g2, x + u * 8.6, y + v * 8.6, u, v, 1.1, 1.5, 114.6, 117.6, os, rgb('#cfd4d6')); } } }
    // pórticos verdes: a = hacia dónde va el tránsito que los lee
    const portico = (p, a, med, carteles) => { const [x, y] = px(p), ux = Math.cos(a), uy = Math.sin(a), rx = -uy, ry = ux, ox = rgb('#8a6a58'), Pp = (s, z, o = 0) => [x + rx * s + ux * o, y + ry * s + uy * o, z > 20 ? z + 20 : z]; // la calzada pasa elevada (rampas.js)
      for (const s of [-1, 1]) for (const o of [-6, 6]) tubo(g2, Pp(s * med, 0, o), Pp(s * (med - 2), 34, o * 0.2), 1, 0.8, ox, 6); for (const z of [30, 35]) for (const o of [-1.4, 1.4]) tubo(g2, Pp(-med, z, o), Pp(med, z, o), 0.5, 0.5, ox, 5); const n = Math.round(med / 3); for (let i = 0; i < n; i++) { const q = s => -med + 2 * med * s / n; tubo(g2, Pp(q(i), i % 2 ? 30 : 35, -1.4), Pp(q(i + 1), i % 2 ? 35 : 30, -1.4), 0.35, 0.35, ox, 4); }
      for (const [s, w, h, l] of carteles) { const f = -2.4, c = lienzo(w, h, 12, cartel(l)); lamina(c, [[Pp(s - w / 2, 26, f), Pp(s + w / 2, 26, f), Pp(s + w / 2, 26 + h, f), Pp(s - w / 2, 26 + h, f), [[0, 0], [1, 0], [1, 1], [0, 1]]]]); quad4(g2, Pp(s - w / 2, 26, f + 0.5), Pp(s + w / 2, 26, f + 0.5), Pp(s + w / 2, 26 + h, f + 0.5), Pp(s - w / 2, 26 + h, f + 0.5), rgb('#7f8890')); } };
    portico(N(905, 2037), 0.09, 40, [[-16, 26, 13, ['AV. COSTANERA', '↖']], [15, 26, 15, ['AV. 3 DE ABRIL', 'RUTA 12  ↓']]]);
    { // el cartel verde del control, antes del paso bajo nivel, a la derecha de los que entran al puente
      const [x, y] = px(N(946.8, 1999.4)), rx = 0.377, ry = 0.926, e = (s, z, o) => [x + rx * s + ry * o, y + ry * s - rx * o, z], ac = rgb('#a9adb0'), q = (o, m) => [e(-10 * m, 8, o), e(10 * m, 8, o), e(10 * m, 21, o), e(-10 * m, 21, o)];
      tubo(g2, e(0, 0, 0), e(0, 20, 0), 0.7, 0.7, ac, 6); lamina(lienzo(20, 13, 14, cartel(['CONTROL', 'SECCIÓN PUENTE'])), [[...q(1, -1), [[0, 0], [1, 0], [1, 1], [0, 1]]]]); quad4(g2, ...q(0.8, 1), rgb('#7f8890')); }
    { // el cartel de la Costanera: columna curva en la vereda sur y el tablero sobre la calzada, para el que viene desde el río
      const [x, y] = px(N(747.6, 1968.8)), a = 0.2, rx = -Math.sin(a), ry = Math.cos(a), p = (s, z, o = 0) => [x + rx * s + ry * o, y + ry * s - rx * o, z], ac = rgb('#a9adb0'); tubo(g2, p(0, 0), p(0, 30), 1.7, 1.4, ac); tubo(g2, p(0, 30), p(-5, 37), 1.4, 1.2, ac); tubo(g2, p(-5, 37), p(-38, 39), 1.2, 1, ac);
      const e = (s, z, o) => p(s, z, o); lamina(lienzo(34, 19, 12, cartel(['↑ RESISTENCIA', 'AV. 3 DE ABRIL ↗', 'RUTA 12 ↗'])), [[e(-40, 27, -1.8), e(-6, 27, -1.8), e(-6, 46, -1.8), e(-40, 46, -1.8), [[0, 0], [1, 0], [1, 1], [0, 1]]]]); quad4(g2, e(-40, 27, -1.3), e(-6, 27, -1.3), e(-6, 46, -1.3), e(-40, 46, -1.3), rgb('#7f8890')); }

    // ---------------------------------------------------------------- General Carlos María de Alvear: figura blanca de pie sobre el pedestal de granito rosado, mirando al este
    { const [x, y] = px(ALV), c = Math.cos(GB), s = Math.sin(GB), gr = rgb('#a8766a'), B2 = (u, v, a, b, z0, z1, col) => obox(g2, x + c * u - s * v, y + s * u + c * v, c, s, a, b, z0, z1, mul(col, 1.1), mul(col, 0.86)); // cuerpo del pedestal
      B2(0, 0, 17, 14, 0, 3.4, rgb('#9c4f40')); B2(0, 0, 16, 13, 3.4, 4.2, gr); B2(0, 0, 13, 10.4, 4.2, 6, gr); B2(0, 0, 10.6, 8.4, 6, 8, gr);
      const Pq = (u, v, z) => [x + c * u - s * v, y + s * u + c * v, z], tronco = (a0, b0, a1, b1, z0, z1, col) => { const q = (a, b, z) => [Pq(a, b, z), Pq(-a, b, z), Pq(-a, -b, z), Pq(a, -b, z)], p = q(a0, b0, z0), r2 = q(a1, b1, z1); for (let i = 0; i < 4; i++) quad4(g2, p[i], p[(i + 1) % 4], r2[(i + 1) % 4], r2[i], mul(col, [0.96, 0.84, 0.78, 0.9][i])); quad4(g2, ...r2, mul(col, 1.1)); };
      tronco(7.6, 6.8, 5.4, 4.8, 8, 30, gr); B2(0, 0, 6.6, 6, 30, 31.6, gr); B2(0, 0, 5.2, 4.6, 31.6, 35, gr); B2(0, 0, 6, 5.4, 35, 36.2, gr); const br = rgb('#4a4640'); for (const m of [-1, 1]) for (let i = 0; i < 18; i++) { const a = i / 9 * Math.PI, p = Pq(Math.cos(a) * 3, m * 6.7, 17 - Math.sin(a) * 3), q = Pq(Math.cos(a + 0.35) * 3, m * 6.7, 17 - Math.sin(a + 0.35) * 3); tubo(g2, p, q, 0.6, 0.6, br, 5); } { const a = Pq(7.2, 0, 15); bola(g2, a[0], a[1], a[2], 2.6, br); }
      const w = rgb('#f4f2ec'), K = 1.9, t = (a, b, r0, r1, m = 1, k = 8) => { const e = q => Pq(q[0] * K, q[1] * K, 36.2 + q[2] * K); tubo(g2, e(a), e(b), r0 * K, r1 * K, mul(w, m), k, 2); };
      for (const v of [-0.7, 0.7]) { t([v * 0.4, v, 0], [0, v, 5], 0.55, 0.75, 0.94); t([v * 0.4 + 0.2, v, 0.2], [v * 0.4 + 1.2, v, 0.2], 0.45, 0.35, 0.9, 6); } t([-0.3, 0, 3], [0, 0, 6], 1.5, 1.2, 0.97); t([0, 0, 5.6], [0.1, 0, 9], 1.15, 1.6); t([0.1, 0, 9], [0.1, 0, 10], 1.3, 0.55); t([0.1, 1.6, 8.8], [-0.2, 2.1, 6.6], 0.55, 0.45); t([-0.2, 2.1, 6.6], [0.8, 1.9, 4.8], 0.45, 0.4); t([0.1, -1.6, 8.8], [0.2, -2.2, 6.8], 0.55, 0.45); t([0.2, -2.2, 6.8], [1.5, -1.2, 7], 0.42, 0.38); { const p = Pq(0.2 * K, 0, 36.2 + 10.9 * K); bola(g2, p[0], p[1], p[2], 1.05 * K, w); }
      const [mx, my] = Pq(23, 5, 0); obox(g2, mx, my, c, s, 1.4, 1.8, 0, 6, blanco, mul(blanco, 0.85)); for (let i = 0; i < 12; i++) { const p = Pq(19 + az(i, 1) * 5, -8 + az(i, 2) * 12, 0); tubo(g2, [p[0], p[1], 0], [p[0] + az(i, 3) * 3 - 1.5, p[1], 3 + az(i, 4) * 3], 1.5, 0.3, rgb(['#6a4038', '#5f8a3c', '#8a6a3c'][i % 3]), 5); } }
    return sale;
  };
})();
