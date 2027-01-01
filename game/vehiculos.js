// CHIPA CITY — la flota: fichas (tamaño, velocidad, peso) y modelos 3D en baja poligonal de todos los vehículos.
// Se carga antes de render3d.js y game.js. Para sumar uno, desde cualquier archivo:
//
//   VEHICULOS.tipo('ambulancia', { w: 12, l: 27, maxv: 200, acc: 150, grip: 8, masa: 1.8, nombre: 'la ambulancia' }, k => {
//     k.auto({ ... });            // o a mano con k.bloque, k.caja, k.rueda, k.vidrio, k.faro, k.baliza…
//   });
//   Chipa.makeCar(x, y, a, { type: 'ambulancia', color: '#f4f4f0' });
//
// Ficha: w, l (px; 1 m = 5,33 px), maxv, acc, grip (menos = derrapa más), masa (sedán = 1), giro (1 = normal), moto (lleva piloto en `asiento`), destella (balizas ámbar),
//   ia [mín, máx] velocidad en el tránsito, transito y parado (peso en el sorteo), colores y colores2 (la segunda pintura).
// Modelo: x = adelante, y = izquierda, z = arriba, en px, con el centro del vehículo en el origen y el piso en z = 0.
// Cada cara lleva un material: con M.PINTURA toma el color del auto (c.color) y con M.PINTURA2 el segundo (c.color2).
(function () {
  'use strict';
  const M = { FIJO: 0, PINTURA: 1, PINTURA2: 2, FARO: 3, TRASERA: 4, BALIZA_A: 5, BALIZA_B: 6, AMBAR: 7, VIDRIO: 8, METAL: 9 };
  const FICHAS = {}, MODELOS = {}, armados = new Map();
  const cache = new Map(), rgb = h => { let c = cache.get(h); if (!c) cache.set(h, c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); return c; };
  const NEGRO = '#17171c', PLASTICO = '#2c2d33', VIDRIO = '#22354c', PARABRISAS = '#35536f', CROMO = '#c3c8cf', LLANTA = '#b4b9c0';

  // ============================================================ KIT
  function Kit() {
    const pos = [], col = [], mat = [], k = { pos, col, mat, M };
    const v = (p, c, m) => { pos.push(p[0], p[1], p[2]); col.push(c[0], c[1], c[2]); mat.push(m); };
    // color '#rrggbb'; en las caras pintadas es un tono que se multiplica por el color del auto ('#ffffff' = tal cual)
    k.tri = (a, b, c, color, m = 0) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1e-4) return; // sin superficie: sin normal
      const q = rgb(color); v(a, q, m); v(b, q, m); v(c, q, m);
    };
    k.cuad = (a, b, c, d, color, m = 0) => { k.tri(a, b, c, color, m); k.tri(a, c, d, color, m); };
    // caja: centro en x, y; de z0 a z1
    k.caja = (x, y, z0, z1, lx, ly, color, m = 0) => k.bloque(x - lx / 2, x + lx / 2, ly / 2, z0, z1, color, m, 0, y);
    // bloque con las aristas de arriba y las puntas biseladas (ch)
    k.bloque = (x0, x1, hw, z0, z1, color, m = 0, ch = 0.5, y = 0) => {
      const an = i => [[y + hw - i, z0], [y + hw - i, z1 - ch - i * 0.4], [y + hw - ch - i, z1 - i * 0.4], [y - hw + ch + i, z1 - i * 0.4], [y - hw + i, z1 - ch - i * 0.4], [y - hw + i, z0]];
      k.pasar(ch ? [[x0, an(ch)], [x0 + ch, an(0)], [x1 - ch, an(0)], [x1, an(ch)]] : [[x0, an(0)], [x1, an(0)]], color, m);
    };
    // superficie que pasa por varios anillos [x, [[y, z], …]] y se tapa en las dos puntas
    k.pasar = (an, color, m = 0) => {
      for (let i = 0; i + 1 < an.length; i++) { const [xa, A] = an[i], [xb, B] = an[i + 1]; for (let j = 0; j < A.length; j++) { const n = (j + 1) % A.length; k.cuad([xa, ...A[j]], [xb, ...B[j]], [xb, ...B[n]], [xa, ...A[n]], color, m); } }
      for (const [x, A] of [an[0], an[an.length - 1]]) for (let j = 1; j + 1 < A.length; j++) k.tri([x, ...A[0]], [x, ...A[j]], [x, ...A[j + 1]], color, m);
    };
    // carrocería: estaciones [x, medio ancho, z de abajo, z de arriba, hombro (cuánto se mete arriba)]
    k.casco = (est, color = '#ffffff', m = M.PINTURA) => k.pasar(est.map(([x, hw, z0, z1, hb = 0.7]) => {
      const zh = z1 - Math.min(0.9, (z1 - z0) * 0.3), zb = z0 + Math.min(0.6, (z1 - z0) * 0.2);
      return [x, [[hw * 0.92, z0], [hw, zb], [hw, zh], [hw - hb, z1], [0, z1 + 0.12], [-hw + hb, z1], [-hw, zh], [-hw, zb], [-hw * 0.92, z0]]];
    }), color, m);
    k.disco = (x, y, z, r, color, m = 0, n = 10, z0 = -1e9) => { // en el plano del costado
      for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n, p = t => [x + Math.cos(t) * r, y, Math.max(z0, z + Math.sin(t) * r)]; k.tri([x, y, z], p(a), p(b), color, m); }
    };
    k.tubo = (a, b, r, color, m = 0, n = 5) => { // caño entre dos puntos
      const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d) || 1, u = d.map(q => q / l), h = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let s = cr(u, h); const ls = Math.hypot(...s); s = s.map(q => q / ls); const t = cr(u, s);
      const at = (p, i) => { const w = i * 2 * Math.PI / n; return [0, 1, 2].map(j => p[j] + (s[j] * Math.cos(w) + t[j] * Math.sin(w)) * r); };
      for (let i = 0; i < n; i++) { k.cuad(at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), color, m); if (r > 0.4) { k.tri(a, at(a, i), at(a, i + 1), color, m); k.tri(b, at(b, i), at(b, i + 1), color, m); } }
    };
    // rueda: y es la cara de afuera; ancho hacia adentro
    k.rueda = (x, y, r, an = 1.7, llanta = LLANTA, n = 12) => {
      const s = Math.sign(y) || 1, y1 = y - s * an;
      for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n, p = (t, yy, q = r) => [x + Math.cos(t) * q, yy, r + Math.sin(t) * q];
        k.cuad(p(a, y), p(b, y), p(b, y1), p(a, y1), NEGRO); k.cuad(p(a, y), p(b, y), p(b, y, r * 0.62), p(a, y, r * 0.62), '#202026'); k.tri([x, y1, r], p(a, y1), p(b, y1), NEGRO);
        k.tri([x, y - s * 0.12, r], p(a, y - s * 0.12, r * 0.64), p(b, y - s * 0.12, r * 0.64), i % 2 ? llanta : '#7e848c', M.METAL); }
    };
    k.pasarruedas = (x, hw, r) => { for (const s of [1, -1]) k.disco(x, s * (hw + 0.03), r, r * 1.2, '#101015', 0, 12, r * 0.55); };
    k.vidrio = (a, b, c, d, color = VIDRIO) => k.cuad(a, b, c, d, color, M.VIDRIO);
    k.faro = (x, y, z, ly = 2, lz = 1, m = M.FARO) => { const s = Math.sign(x) || 1; k.bloque(x - 0.45, x + 0.45, ly / 2, z - lz / 2, z + lz / 2, m === M.FARO ? '#fff6d8' : m === M.AMBAR ? '#ff9a20' : '#d8242a', m, 0, y); return s; };
    // barra de balizas (roja y azul); se prende sola cuando el auto es de la policía y persigue
    k.baliza = (x, z, ancho = 7, lx = 1.6, lz = 1) => { k.caja(x, 0, z, z + 0.35, lx + 0.5, ancho + 0.4, PLASTICO); k.caja(x, ancho * 0.29, z + 0.35, z + 0.35 + lz, lx, ancho * 0.38, '#e81c24', M.BALIZA_A); k.caja(x, -ancho * 0.29, z + 0.35, z + 0.35 + lz, lx, ancho * 0.38, '#2458ff', M.BALIZA_B); k.caja(x, 0, z + 0.35, z + 0.2 + lz, lx * 0.8, ancho * 0.18, '#e8e8e8'); };
    k.letras = (txt, x, y, z, alto, color, o = {}) => { // texto de 3x5 en cuadraditos. o.lado: 1 o -1 = puerta; sin lado = acostado en el techo o el capó
      const u = alto / 5, n = txt.length * 4 - 1, L = o.lado; [...txt].forEach((ch, q) => { const g = LETRAS[ch]; if (!g) return; for (let i = 0; i < 15; i++) if (g[i] === '1') {
        const s = (q * 4 + i % 3 - n / 2) * u, h = (2.5 - Math.floor(i / 3)) * u;
        if (L) { const X = t => x - L * t; k.cuad([X(s), y, z + h], [X(s + u), y, z + h], [X(s + u), y, z + h - u], [X(s), y, z + h - u], color); }
        else k.cuad([x + h, y - s, z], [x + h, y - s - u, z], [x + h - u, y - s - u, z], [x + h - u, y - s, z], color); } });
    };
    // cabina: vidrios alrededor, techo pintado y parantes. xs = [base atrás, techo atrás, techo adelante, base adelante]
    k.cabina = (xs, z0, z1, w0, w1, o = {}) => {
      const [a, b, c, d] = xs, m = o.m === undefined ? M.PINTURA : o.m, tono = o.tono || '#ffffff', te = 0.55, P = (x, w, z) => s => [x, s * w, z], A = P(a, w0, z0), B = P(b, w1, z1), C = P(c, w1, z1), D = P(d, w0, z0);
      k.vidrio(D(1), D(-1), C(-1), C(1), PARABRISAS); k.vidrio(A(1), A(-1), B(-1), B(1), o.ciega ? '#1b1b20' : VIDRIO);
      for (const s of [1, -1]) k.vidrio(A(s), D(s), C(s), B(s));
      k.pasar([[b - 0.25, [[w1 - 0.5, z1 - 0.1], [w1 - 0.6, z1 + te * 0.6], [-w1 + 0.6, z1 + te * 0.6], [-w1 + 0.5, z1 - 0.1]]], [b + 0.7, [[w1 + 0.08, z1 - 0.1], [w1 - 0.6, z1 + te], [-w1 + 0.6, z1 + te], [-w1 - 0.08, z1 - 0.1]]],
        [c - 0.7, [[w1 + 0.08, z1 - 0.1], [w1 - 0.6, z1 + te], [-w1 + 0.6, z1 + te], [-w1 - 0.08, z1 - 0.1]]], [c + 0.3, [[w1 - 0.4, z1 - 0.1], [w1 - 0.6, z1 + te * 0.5], [-w1 + 0.6, z1 + te * 0.5], [-w1 + 0.4, z1 - 0.1]]]], tono, m);
      const e = 0.07, H = (x0, x1, t) => x0 + (x1 - x0) * t; // parantes: tiras sobre el vidrio del costado
      const par = (xa, xb, g) => { for (const s of [1, -1]) k.cuad([xa - g, s * (w0 + e), z0], [xa + g, s * (w0 + e), z0], [xb + g, s * (w1 + e), z1], [xb - g, s * (w1 + e), z1], tono, m); };
      par(a + 0.4, b + 0.4, o.atras || 0.45); par(d - 0.35, c - 0.35, 0.35);
      for (const t of o.parantes || [0.52]) par(H(a, d, t), H(b, c, t), 0.32);
      for (const s of [1, -1]) k.caja(d - 0.9, s * (w0 + 0.75), z0 + 0.1, z0 + 1.1, 0.7, 1.2, tono, m); // espejos
    };
    // auto completo a partir de unas pocas medidas (lo que se omite sale de L y W)
    k.auto = o => {
      const L = o.l, hw = o.w / 2 - 0.35, r = o.r || 1.75, z0 = o.z0 || 1.15, zc = o.capo || 4.5, zm = o.cintura || zc + 0.35, zb = o.baul || zm, f = L / 2, xd = o.ejeD || L * 0.31, xt = o.ejeT || -L * 0.31, cab = o.cabina, u = o.punta === undefined ? 0.86 : o.punta;
      k.casco([[-f, hw * 0.88, z0 + 0.5, zb - 0.5, 0.5], [-f + 0.9, hw, z0, zb, 0.6], [cab[0], hw, z0, zm, 0.6], [cab[3], hw, z0, zm, 0.6], [f - 2.2, hw * 0.98, z0, zc, 0.8], [f - 0.7, hw * 0.94, z0, zc - 0.45, 0.8], [f, hw * u, z0 + 0.5, zc - 1.2, 0.5]]);
      k.cabina(cab, zm - 0.05, o.techo || zm + 2.7, hw - 0.6, hw - (o.meteTecho || 1.25), o);
      for (const x of [xt, xd]) { k.pasarruedas(x, hw, r); for (const s of [1, -1]) k.rueda(x, s * (hw + 0.22), r, 1.8, o.llanta); }
      for (const [x, n] of [[f, 1], [-f, -1]]) { k.bloque(x - 0.55, x + 0.45, hw * (n > 0 ? u : 0.9) + 0.25, z0 + 0.15, z0 + 1.05, o.paragolpes || '#ffffff', o.paragolpes ? (o.paragolpes === CROMO ? M.METAL : 0) : M.PINTURA, 0.25); k.caja(x + n * 0.3, 0, z0 + 0.35, z0 + 0.95, 0.5, 2.4, '#e9ecee'); } // patente
      const zf = o.zFaro || zc - 1.05, yf = hw * u * 0.72;
      if (o.redondos) for (const s of [1, -1]) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4; k.tri([f + 0.25, s * yf, zf], [f + 0.2, s * yf + Math.cos(a) * 0.85, zf + Math.sin(a) * 0.85], [f + 0.2, s * yf + Math.cos(b) * 0.85, zf + Math.sin(b) * 0.85], '#fff6d8', M.FARO); } }
      else for (const s of [1, -1]) k.faro(f - 0.2, s * yf, zf, o.faroAncho || 2.3, o.faroAlto || 0.85);
      k.caja(f, 0, zf - 0.45, zf + 0.35, 0.5, hw * u * 0.8, '#15161b');                                         // parrilla
      if (o.cromado) k.caja(f + 0.1, 0, zf - 0.1, zf + 0.08, 0.5, hw * u * 0.8, CROMO, M.METAL);
      for (const s of [1, -1]) k.faro(-f + 0.3, s * hw * 0.68, zb - 1.15, o.traAncho || 1.9, o.traAlto || 0.9, M.TRASERA);
      for (const s of [1, -1]) for (const x of o.puertas || [(cab[0] + cab[3]) / 2 - 0.2]) { // junta y manija de cada puerta
        k.cuad([x - 0.09, s * (hw + 0.03), z0 + 0.7], [x + 0.09, s * (hw + 0.03), z0 + 0.7], [x + 0.09, s * (hw + 0.03), zm - 0.8], [x - 0.09, s * (hw + 0.03), zm - 0.8], '#17171c');
        k.caja(x + 0.9, s * (hw + 0.05), zm - 1.45, zm - 1.15, 0.9, 0.2, PLASTICO); }
      for (const s of [1, -1]) k.cuad([xt + r * 1.25, s * (hw + 0.02), z0 + 0.05], [xd - r * 1.25, s * (hw + 0.02), z0 + 0.05], [xd - r * 1.25, s * (hw + 0.02), z0 + 0.65], [xt + r * 1.25, s * (hw + 0.02), z0 + 0.65], '#24252b'); // zócalo
      k.hw = hw; return k;
    };
    return k;
  }
  const LETRAS = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111',
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '111101101101111',
    P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', X: '101101010101101', Y: '101101010010010', Z: '111001010100111' };

  // ============================================================ REGISTRO
  function tipo(id, ficha, modelo) { FICHAS[id] = Object.assign({ grip: 8, masa: 1, giro: 1 }, FICHAS[id], ficha); if (modelo) { MODELOS[id] = modelo; armados.delete(id); } return FICHAS[id]; }
  // geometría lista de un modelo: { pos, col, mat } sin índices, tres puntas por triángulo
  function malla(id) { let g = armados.get(id); if (!g && MODELOS[id]) { const k = Kit(); MODELOS[id](k); armados.set(id, g = { pos: k.pos, col: k.col, mat: k.mat }); } return g || null; }
  const sorteo = campo => { let l = null, s = 0; return () => { if (!l) { l = Object.entries(FICHAS).filter(e => e[1][campo] > 0).map(([id, f]) => [id, s += f[campo]]); } const r = Math.random() * s; return (l.find(e => r < e[1]) || l[0])[0]; }; };
  const enTransito = sorteo('transito'), enCordon = sorteo('parado');
  const COLORES = ['#e9eaea', '#e9eaea', '#e9eaea', '#b9bec5', '#b9bec5', '#7d838c', '#4a4e57', '#25262b', '#25262b', '#b3262c', '#b3262c', '#24508e', '#2f6fb5', '#7a2430', '#2f5d46', '#c9b48a', '#d8742a', '#dcb53a', '#3f9aa8'];
  const uno = l => l[Math.floor(Math.random() * l.length)];
  const color = id => uno((FICHAS[id] || {}).colores || COLORES), color2 = id => { const l = (FICHAS[id] || {}).colores2; return l ? uno(l) : '#e9eaea'; };

  // dibujo plano visto de arriba (modo 2D): los triángulos del modelo, de abajo hacia arriba
  const planos = new Map();
  function sprite(id, col = '#9aa0a8', roto = false, flash = false, col2 = '#e9eaea') {
    const key = id + col + col2 + roto + flash; if (planos.has(key)) return planos.get(key);
    const g = malla(id), f = FICHAS[id], cv = document.createElement('canvas'); let hx = f.l / 2, hy = f.w / 2; for (let i = 0; i < g.pos.length; i += 3) { hx = Math.max(hx, Math.abs(g.pos[i])); hy = Math.max(hy, Math.abs(g.pos[i + 1])); }
    const W = cv.width = Math.ceil(hy * 2), H = cv.height = Math.ceil(hx * 2), c = cv.getContext('2d'), P = [rgb(col), rgb(col2)], T = [];
    for (let i = 0, n = g.mat.length; i < n; i += 3) T.push(i); const z = i => (g.pos[i * 3 + 2] + g.pos[i * 3 + 5] + g.pos[i * 3 + 8]) / 3; T.sort((a, b) => z(a) - z(b));
    for (const i of T) {
      const p = g.pos, q = i * 3, m = g.mat[i], ax = p[q + 3] - p[q], ay = p[q + 4] - p[q + 1], az = p[q + 5] - p[q + 2], bx = p[q + 6] - p[q], by = p[q + 7] - p[q + 1], bz = p[q + 8] - p[q + 2], nz = Math.abs(ax * by - ay * bx), l = Math.hypot(ay * bz - az * by, az * bx - ax * bz, nz) || 1;
      if (nz < 0.02) continue; const t = (0.55 + 0.45 * nz / l) * (roto ? 0.3 : 1), tinte = m === 1 ? P[0] : m === 2 ? P[1] : m === 5 && flash || m === 6 && !flash ? [0.4, 0.4, 0.4] : [1, 1, 1];
      c.fillStyle = c.strokeStyle = `rgb(${[0, 1, 2].map(j => Math.round(255 * g.col[q + j] * tinte[j] * t)).join()})`; c.lineWidth = 0.4; c.beginPath(); for (let j = 0; j < 3; j++) c.lineTo(W / 2 - p[q + j * 3 + 1], H / 2 - p[q + j * 3]); c.closePath(); c.fill(); c.stroke();
    }
    planos.set(key, cv); return cv;
  }

  // ============================================================ RENDER: una malla instanciada por modelo (la usa render3d.js)
  // pbr(): lo que crea pbr.js, si los materiales realistas están prendidos; esos autos van en mallas aparte, con su material
  function flota(T, scene, pbr) {
    const mat = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 46, specular: 0x5a5a5a });
    const vertice = sh => {
      sh.vertexShader = 'attribute float aMat; attribute vec3 aColA, aColB; attribute vec4 aEst; varying float vEmi, vBri;\n' + sh.vertexShader.replace('#include <color_vertex>', `
        vColor = color; vEmi = 0.0; vBri = 0.05; int mt = int(aMat + 0.5);
        if (mt == 1) { vColor *= aColA; vBri = 0.32; } else if (mt == 2) { vColor *= aColB; vBri = 0.2; } else if (mt == 3) vEmi = aEst.y; else if (mt == 4) vEmi = aEst.z;
        else if (mt == 5) vEmi = aEst.w > 0.5 && aEst.w < 1.5 ? 2.2 : 0.0; else if (mt == 6) vEmi = aEst.w > 1.5 && aEst.w < 2.5 ? 2.2 : 0.0; else if (mt == 7) vEmi = aEst.w > 2.5 ? 1.6 : 0.0; else if (mt == 8) vBri = 0.55; else if (mt == 9) vBri = 0.6;
        vColor *= aEst.x; vBri *= aEst.x * aEst.x;`);
    };
    mat.onBeforeCompile = sh => {
      vertice(sh);
      sh.fragmentShader = 'varying float vEmi, vBri;\n' + sh.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength = vBri;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vEmi;');
      if (window.CALIDAD) CALIDAD.auto(sh); // reflejo del cielo en la chapa
    };
    let matP = null; const matPBR = () => matP || (PB => matP = PB.nuevo({ vertexColors: true }, 'auto', sh => {
      vertice(sh); sh.vertexShader = 'varying float vMat, vOsc;\n' + sh.vertexShader.replace('vEmi = 0.0;', 'vEmi = 0.0; vMat = aMat; vOsc = aEst.x;');
      sh.fragmentShader = 'varying float vEmi, vBri, vMat, vOsc;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vEmi;'); PB.sombreador(sh, 'auto');
    }))(pbr());
    const L = new Map(), cTmp = new Map(), col = h => { let c = cTmp.get(h); if (!c) cTmp.set(h, c = new T.Color(h)); return c; };
    const AT = [['aColA', 3], ['aColB', 3], ['aEst', 4]];
    function lote(clave, cap = 16) {
      const esP = clave.startsWith('p|'), g = malla(esP ? clave.slice(2) : clave); if (!g) return null; const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(g.col, 3)); geo.setAttribute('aMat', new T.Float32BufferAttribute(g.mat, 1)); geo.computeVertexNormals();
      for (const [n, k] of AT) geo.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(cap * k), k).setUsage(T.DynamicDrawUsage));
      const m = new T.InstancedMesh(geo, esP ? matPBR() : mat, cap); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return { m, cap, n: 0 };
    }
    return {
      tiene: id => !!MODELOS[id],
      reset() { for (const l of L.values()) l.n = 0; },
      // e: { a, b: colores '#rrggbb', oscuro, faros, freno, baliza (0 apagada, 1 roja, 2 azul, 3 ámbar) }
      poner(id, matriz, e, realista) {
        if (realista) id = 'p|' + id;
        let l = L.get(id); if (!l) { l = lote(id); if (!l) return; L.set(id, l); }
        if (l.n >= l.cap) { const v = l, g = v.m.geometry; l = lote(id, v.cap * 2); l.m.instanceMatrix.array.set(v.m.instanceMatrix.array); for (const [n] of AT) l.m.geometry.attributes[n].array.set(g.attributes[n].array); l.n = v.n; scene.remove(v.m); g.dispose(); v.m.dispose(); L.set(id, l); }
        const i = l.n++, A = l.m.geometry.attributes; l.m.setMatrixAt(i, matriz); const a = col(e.a || '#9aa0a8'), b = col(e.b || '#e9eaea');
        A.aColA.setXYZ(i, a.r, a.g, a.b); A.aColB.setXYZ(i, b.r, b.g, b.b); A.aEst.setXYZW(i, e.oscuro === undefined ? 1 : e.oscuro, e.faros || 0, e.freno || 0, e.baliza || 0);
      },
      finish() { for (const l of L.values()) { l.m.count = l.n; l.m.visible = l.n > 0; if (!l.n) continue; l.m.instanceMatrix.needsUpdate = true; for (const [n] of AT) l.m.geometry.attributes[n].needsUpdate = true; } },
    };
  }

  window.VEHICULOS = { M, FICHAS, MODELOS, tipo, malla, sprite, flota, color, color2, azar: transito => transito ? enTransito() : enCordon(), Kit, LETRAS, CROMO, PLASTICO,
    escena: [] }; // funciones (D, visible) que se llaman en cada cuadro para dibujar cosas sueltas: D.modelo(id, x, y, z, a, cabeceo, banco, { a, b, faros, freno, baliza })

  // ============================================================ LOS AUTOS
  tipo('sedan', { w: 11, l: 22.5, maxv: 200, acc: 150, ia: [55, 85], transito: 20, parado: 20, nombre: 'el auto' }, k => {
    k.auto({ l: 22.5, w: 11, cabina: [-8.2, -5.4, 1.6, 5.2], capo: 4.45, cintura: 4.75, baul: 4.8, techo: 7.45, puertas: [-1.4, 2.7] });
  });
  tipo('hatch', { w: 10.4, l: 19, maxv: 188, acc: 152, grip: 8.5, masa: 0.85, giro: 1.08, ia: [55, 85], transito: 20, parado: 21, nombre: 'el auto' }, k => {
    k.auto({ l: 19, w: 10.4, cabina: [-8.8, -7.2, 1.6, 4.9], capo: 4.5, cintura: 4.8, techo: 7.7, atras: 0.9, puertas: [-1.6, 2.6], r: 1.7 });
    k.caja(-8.7, 0, 7.55, 7.95, 1.3, 7.4, '#ffffff', M.PINTURA); // alerón del techo
  });
  // el chiquito de los sesenta, redondeado y con motor atrás
  tipo('fitito', { w: 8.6, l: 16, maxv: 132, acc: 98, grip: 7.5, masa: 0.55, giro: 1.2, ia: [40, 60], transito: 3, parado: 5, colores: ['#e8dfc4', '#9cc9c4', '#c8443a', '#5b8fc0', '#e9eaea', '#d8b44a', '#8fb27a'], nombre: 'el fitito' }, k => {
    const hw = 3.9; k.casco([[-8, 2.7, 1.8, 3.4, 0.9], [-7, 3.6, 1.2, 4.7, 1.2], [-4.6, hw, 1.1, 5.1, 0.8], [3.2, hw, 1.1, 4.9, 0.8], [5.4, 3.7, 1.1, 4.4, 1.2], [7.2, 3.2, 1.2, 3.6, 1.1], [8, 2.3, 1.7, 2.9, 0.7]]);
    k.cabina([-5.6, -3.4, 1.4, 3.9], 4.9, 7.6, 3.3, 2.6, { parantes: [0.4] });
    for (const x of [-4.7, 4.9]) { k.pasarruedas(x, hw, 1.5); for (const s of [1, -1]) k.rueda(x, s * (hw + 0.15), 1.5, 1.4, CROMO); }
    for (const x of [7.9, -7.9]) k.bloque(x - 0.4, x + 0.4, 3.3, 1.5, 2.1, CROMO, M.METAL, 0.2);
    for (const s of [1, -1]) { k.faro(7.2, s * 2.35, 3.2, 1.5, 1.4); k.faro(-7.55, s * 2.6, 3.1, 0.9, 1.1, M.TRASERA); k.cuad([1.3, s * 3.93, 1.7], [1.5, s * 3.93, 1.7], [1.5, s * 3.93, 4], [1.3, s * 3.93, 4], '#17171c'); }
    for (let i = 0; i < 4; i++) k.caja(-6.2, 0, 4.86 + i * 0.02, 4.96, 0.25 + i * 0.01, 3, '#2a2a30');
  });
  // el sedán cuadrado de los setenta: largo, pesado y con cola que se va
  tipo('clasico', { w: 11.2, l: 25, maxv: 190, acc: 128, grip: 5.6, masa: 1.25, giro: 0.92, ia: [50, 75], transito: 6, parado: 8, colores: ['#e8dfc4', '#7a2430', '#2f5d46', '#5c7fa8', '#8a6a44', '#e9eaea', '#3a4a3c', '#b8752e'], colores2: ['#e9e6da', '#25262b'], nombre: 'el clásico' }, k => {
    k.auto({ l: 25, w: 11.2, cabina: [-6.6, -5.1, 1.7, 3.7], capo: 4.75, cintura: 4.95, baul: 4.85, techo: 7.55, punta: 0.96, redondos: true, cromado: true, paragolpes: CROMO, llanta: CROMO, puertas: [-1.6], r: 1.8, meteTecho: 1.05, m: M.PINTURA2, traAncho: 2.6, traAlto: 0.6 });
    for (const s of [1, -1]) k.cuad([-11.4, s * 5.2, 3.35], [11, s * 5.2, 3.35], [11, s * 5.2, 3.6], [-11.4, s * 5.2, 3.6], CROMO, M.METAL); // moldura
    k.caja(8, 0, 4.7, 4.95, 6, 0.4, '#ffffff', M.PINTURA);
  });
  tipo('rural', { w: 11, l: 25, maxv: 188, acc: 134, grip: 7.6, masa: 1.15, giro: 0.97, ia: [52, 80], transito: 5, parado: 6, nombre: 'la rural' }, k => {
    k.auto({ l: 25, w: 11, cabina: [-11.8, -10.6, 2, 5.6], capo: 4.5, cintura: 4.8, techo: 7.6, parantes: [0.28, 0.62], puertas: [-0.6, 3.4], atras: 0.7 });
    for (const s of [1, -1]) k.tubo([-9.8, s * 3.4, 8.5], [0.6, s * 3.4, 8.5], 0.2, CROMO, M.METAL, 4); for (const x of [-7, -2]) k.caja(x, 0, 8.1, 8.5, 0.6, 7, '#3a3c42'); // portaequipaje
  });
  tipo('suv', { w: 11.6, l: 23.5, maxv: 196, acc: 145, grip: 7.4, masa: 1.35, giro: 0.96, ia: [55, 85], transito: 11, parado: 11, nombre: 'la camioneta' }, k => {
    k.auto({ l: 23.5, w: 11.6, z0: 1.75, r: 2.1, cabina: [-10.6, -9.2, 1.7, 5], capo: 5.5, cintura: 5.8, techo: 8.8, parantes: [0.26, 0.6], puertas: [-1.6, 2.8], atras: 0.9, paragolpes: PLASTICO, faroAlto: 0.7, punta: 0.92 });
    for (const s of [1, -1]) { k.tubo([-8.4, s * 4, 9.7], [0.8, s * 4, 9.7], 0.22, CROMO, M.METAL, 4); k.cuad([-9, s * 5.52, 1.75], [9, s * 5.52, 1.75], [9, s * 5.52, 2.6], [-9, s * 5.52, 2.6], PLASTICO); }
  });
  const caja = (k, x0, x1, hw, z0, z1) => { // caja de carga abierta
    k.cuad([x0 + 0.6, hw - 0.7, z0], [x1, hw - 0.7, z0], [x1, -hw + 0.7, z0], [x0 + 0.6, -hw + 0.7, z0], '#33343a'); for (let i = 1; i < 6; i++) k.caja((x0 + x1) / 2, (i / 6 - 0.5) * 2 * (hw - 0.8), z0, z0 + 0.12, x1 - x0 - 0.8, 0.25, '#1f2025');
    for (const s of [1, -1]) k.bloque(x0, x1, 0.4, z0 - 1.6, z1, '#ffffff', M.PINTURA, 0.12, s * (hw - 0.4)); k.bloque(x0, x0 + 0.8, hw - 0.1, z0 - 1.6, z1, '#ffffff', M.PINTURA, 0.12);
  };
  const chata = (k, o) => { // base común de las pickups: trompa, cabina y caja
    const hw = o.hw, f = o.l / 2, zp = o.r * 2 + 0.12; k.casco([[-f + 0.4, hw, o.z0, zp, 0.2], [o.corte, hw, o.z0, zp, 0.2]]);
    k.casco([[o.corte, hw, o.z0, o.zc + 0.3, 0.5], [o.cab[3], hw, o.z0, o.zc + 0.3, 0.6], [f - 1.4, hw * 0.98, o.z0, o.zc, 0.7], [f, hw * 0.92, o.z0 + 0.5, o.zc - 0.8, 0.5]]);
    k.cabina(o.cab, o.zc + 0.25, o.techo, hw - 0.6, hw - 1.15, { parantes: o.parantes || [], atras: 0.5 }); caja(k, -f, o.corte - 0.3, hw, zp + 0.05, o.zc + 0.2);
    for (const x of o.ejes) { k.pasarruedas(x, hw, o.r); for (const s of [1, -1]) k.rueda(x, s * (hw + 0.25), o.r, 2, o.llanta); }
    k.bloque(f - 0.5, f + 0.5, hw * 0.95, o.z0 + 0.1, o.z0 + 1.2, o.para || CROMO, M.METAL, 0.25); k.bloque(-f - 0.4, -f + 0.2, hw * 0.9, o.z0 + 0.1, o.z0 + 0.8, o.para || CROMO, M.METAL, 0.2);
    k.caja(f, 0, o.zc - 1.9, o.zc - 0.8, 0.5, hw * 1.1, '#15161b'); k.caja(f + 0.1, 0, o.zc - 1.45, o.zc - 1.2, 0.5, hw * 1.1, CROMO, M.METAL);
    for (const s of [1, -1]) { k.faro(f - 0.1, s * hw * 0.74, o.zc - 1.3, 1.8, 1.1); k.faro(-f + 0.1, s * (hw - 0.5), zp + 0.7, 0.8, 1.5, M.TRASERA); for (const x of o.puertas) { k.cuad([x - 0.09, s * (hw + 0.03), o.z0 + 0.6], [x + 0.09, s * (hw + 0.03), o.z0 + 0.6], [x + 0.09, s * (hw + 0.03), o.zc - 0.4], [x - 0.09, s * (hw + 0.03), o.zc - 0.4], '#17171c'); k.caja(x + 0.9, s * (hw + 0.05), o.zc - 1.1, o.zc - 0.8, 0.9, 0.2, PLASTICO); } }
  };
  tipo('pickup', { w: 11, l: 24, maxv: 172, acc: 128, grip: 7, masa: 1.25, ia: [50, 80], transito: 7, parado: 7, nombre: 'la camioneta' }, k => chata(k, { l: 24, hw: 5.1, z0: 1.5, zc: 4.9, techo: 7.8, corte: -1.4, cab: [-1.2, -0.5, 2.3, 4.6], ejes: [-7.4, 7.6], r: 1.95, puertas: [0.4] }));
  tipo('doblecab', { w: 11.8, l: 26, maxv: 190, acc: 142, grip: 7.2, masa: 1.55, giro: 0.92, ia: [55, 85], transito: 9, parado: 7, colores: ['#e9eaea', '#e9eaea', '#b9bec5', '#4a4e57', '#25262b', '#b3262c', '#7a5a3a', '#24508e'], nombre: 'la doble cabina' }, k => {
    chata(k, { l: 26, hw: 5.5, z0: 2, zc: 5.6, techo: 8.7, corte: -4, cab: [-3.8, -3, 2.8, 5.4], parantes: [0.46], ejes: [-8.2, 8.3], r: 2.25, puertas: [-2.2, 2], para: PLASTICO });
    for (const s of [1, -1]) { k.tubo([-4.2, s * 4.3, 6.4], [-4.8, s * 4.3, 8.9], 0.3, CROMO, M.METAL); k.tubo([-4.8, s * 4.3, 8.9], [-8.6, s * 4.8, 6.2], 0.26, CROMO, M.METAL); } k.tubo([-4.8, 4.3, 8.9], [-4.8, -4.3, 8.9], 0.3, CROMO, M.METAL); // barra antivuelco
  });
  // furgones: una caja sola con la trompa corta. o.ventanas: [desde, hasta] de cada vidrio del costado
  const furgon = (k, o) => {
    const hw = o.w / 2 - 0.35, f = o.l / 2, z0 = o.z0 || 1.4, r = o.r || 1.8, zt = o.alto, m = M.PINTURA, xf = f - (o.trompa || 3.2);
    k.casco([[-f, hw * 0.97, z0, zt - 0.3, 0.6], [-f + 0.7, hw, z0, zt, 0.8], [xf - 2.6, hw, z0, zt, 0.8], [xf - 1.4, hw, z0, zt - 0.6, 0.8]]);
    k.casco([[xf - 1.4, hw, z0, o.cintura, 0.4], [xf + 1, hw, z0, o.cintura - 0.1, 0.6], [f - 0.7, hw * 0.96, z0, o.cintura - 0.9, 0.8], [f, hw * 0.88, z0 + 0.5, o.cintura - 1.7, 0.5]]);
    const p = (x, y, z) => [x, y, z], y1 = hw - 0.75; k.vidrio(p(xf + 1, y1, o.cintura - 0.1), p(xf + 1, -y1, o.cintura - 0.1), p(xf - 1.6, -y1, zt - 0.5), p(xf - 1.6, y1, zt - 0.5), PARABRISAS);
    for (const s of [1, -1]) { k.tri(p(xf + 1, s * y1, o.cintura - 0.1), p(xf - 1.6, s * (hw - 0.1), o.cintura - 0.1), p(xf - 1.6, s * y1, zt - 0.5), VIDRIO, M.VIDRIO);
      for (const [a, b] of o.ventanas) k.vidrio(p(a, s * (hw + 0.05), o.cintura), p(b, s * (hw + 0.05), o.cintura), p(b, s * (hw + 0.05), zt - 1.3), p(a, s * (hw + 0.05), zt - 1.3));
      k.caja(xf, s * (hw + 0.7), o.cintura + 0.2, o.cintura + 1.7, 0.6, 0.9, PLASTICO); k.faro(f - 0.2, s * hw * 0.68, o.cintura - 1.9, 1.8, 1.1); k.faro(-f, s * (hw - 0.55), z0 + 2.4, 0.8, 2, M.TRASERA); }
    k.vidrio(p(-f - 0.06, y1, o.cintura), p(-f - 0.06, -y1, o.cintura), p(-f - 0.06, -y1, zt - 1.6), p(-f - 0.06, y1, zt - 1.6)); k.cuad(p(-f - 0.1, 0.1, z0 + 0.6), p(-f - 0.1, -0.1, z0 + 0.6), p(-f - 0.1, -0.1, zt - 0.8), p(-f - 0.1, 0.1, zt - 0.8), '#17171c');
    for (const x of [-f * 0.62, f * 0.62]) { k.pasarruedas(x, hw, r); for (const s of [1, -1]) k.rueda(x, s * (hw + 0.22), r, 1.8); }
    for (const x of [f, -f]) { k.bloque(x - 0.5, x + 0.4, hw * 0.92, z0, z0 + 1, PLASTICO, 0, 0.25); k.caja(x + Math.sign(x) * 0.3, 0, z0 + 0.25, z0 + 0.85, 0.4, 2.4, '#e9ecee'); } k.caja(f, 0, o.cintura - 2.2, o.cintura - 1.6, 0.5, hw, '#15161b');
    k.hw = hw; return k;
  };
  tipo('utilitario', { w: 10.6, l: 21.5, maxv: 168, acc: 122, grip: 7.6, masa: 1.1, ia: [50, 78], transito: 6, parado: 6, colores: ['#e9eaea', '#e9eaea', '#b9bec5', '#7d838c', '#b3262c', '#dcb53a'], nombre: 'el utilitario' }, k => furgon(k, { l: 21.5, w: 10.6, alto: 9, cintura: 5.3, trompa: 4.4, ventanas: [[1.6, 4.6]] }));
  tipo('furgon', { w: 11.8, l: 28, maxv: 158, acc: 104, grip: 7.2, masa: 1.9, giro: 0.88, ia: [48, 74], transito: 5, colores: ['#e9eaea', '#e9eaea', '#b9bec5', '#4a4e57'], nombre: 'el furgón' }, k => {
    furgon(k, { l: 28, w: 11.8, alto: 11.4, cintura: 6.1, r: 1.95, ventanas: [[6.3, 9]] }); for (const s of [1, -1]) for (const z of [4.4, 7.2]) k.cuad([-12.6, s * 5.6, z], [5.4, s * 5.6, z], [5.4, s * 5.6, z + 0.22], [-12.6, s * 5.6, z + 0.22], '#c9cccf', M.PINTURA);
  });
  tipo('escolar', { w: 11.8, l: 28, maxv: 145, acc: 96, grip: 7.4, masa: 2, giro: 0.88, ia: [42, 60], transito: 2, colores: ['#f08a1c'], nombre: 'la combi escolar' }, k => {
    furgon(k, { l: 28, w: 11.8, alto: 10.6, cintura: 6, r: 1.95, ventanas: [[6.3, 9], [1.9, 5.7], [-2.5, 1.3], [-6.9, -3.1], [-12.4, -7.5]] });
    for (const s of [1, -1]) { k.cuad([-13.2, s * 5.61, 3.3], [9, s * 5.61, 3.3], [9, s * 5.61, 5.3], [-13.2, s * 5.61, 5.3], '#f4f4ee'); k.letras('ESCOLAR', -2, s * 5.66, 4.3, 1.5, '#17171c', { lado: s }); } k.caja(7.4, 0, 10.6, 11.6, 1.2, 6, '#f4f4ee');
  });

  // camiones: cabina cuadrada y lo que lleve atrás
  const cabinaCamion = (k, x0, x1, hw, z0, z1, m = M.PINTURA, tono = '#ffffff') => {
    const zv = z0 + (z1 - z0) * 0.5; k.pasar([[x0, [[hw, z0], [hw, z1 - 0.7], [hw - 0.7, z1], [-hw + 0.7, z1], [-hw, z1 - 0.7], [-hw, z0]]], [x1 - 0.9, [[hw, z0], [hw, z1 - 0.7], [hw - 0.7, z1], [-hw + 0.7, z1], [-hw, z1 - 0.7], [-hw, z0]]], [x1, [[hw * 0.96, z0], [hw * 0.96, zv], [hw * 0.9, zv + 0.2], [-hw * 0.9, zv + 0.2], [-hw * 0.96, zv], [-hw * 0.96, z0]]]], tono, m);
    k.vidrio([x1 + 0.05, hw - 0.7, zv + 0.35], [x1 + 0.05, -hw + 0.7, zv + 0.35], [x1 - 0.8, -hw + 0.9, z1 - 0.5], [x1 - 0.8, hw - 0.9, z1 - 0.5], PARABRISAS);
    for (const s of [1, -1]) { const y = s * (hw + 0.05), xa = x0 + 1.4, xb = x1 - 1.1; k.vidrio([xa, y, zv + 0.1], [xb, y, zv + 0.1], [xb - 0.4, y, z1 - 1.1], [xa, y, z1 - 1.1]); k.cuad([xa - 0.5, y, z0 + 0.5], [xa - 0.3, y, z0 + 0.5], [xa - 0.3, y, z1 - 1], [xa - 0.5, y, z1 - 1], '#17171c'); k.caja(x1 - 0.2, s * (hw + 1), zv + 0.4, z1 - 0.8, 0.6, 1.1, PLASTICO);
      k.faro(x1 - 0.05, s * hw * 0.72, z0 + 1.3, 1.9, 1.1); k.faro(x1 - 0.1, s * hw * 0.92, z0 + 1.3, 0.6, 0.9, M.AMBAR); }
    k.caja(x1, 0, z0 + 0.9, zv - 0.5, 0.4, hw * 1.05, '#1a1b20'); for (let i = 0; i < 3; i++) k.caja(x1 + 0.1, 0, z0 + 1.2 + i * 0.8, z0 + 1.45 + i * 0.8, 0.4, hw, CROMO, M.METAL); k.bloque(x1 - 0.5, x1 + 0.6, hw + 0.1, z0 - 0.9, z0 + 0.4, PLASTICO, 0, 0.3);
  };
  const chasis = (k, x0, x1, hw, r, ejes, z) => { for (const s of [1, -1]) k.caja((x0 + x1) / 2, s * hw * 0.45, z - 1.1, z, x1 - x0, 1, '#25262b'); for (const [x, dual] of ejes) for (const s of [1, -1]) { k.rueda(x, s * hw, r, dual ? 2.8 : 1.9, '#9ea3ab'); if (dual) k.caja(x, s * (hw - 1.3), r * 2 + 0.2, r * 2 + 0.45, r * 2.6, 2.6, NEGRO); }
    for (const s of [1, -1]) k.faro(x0 + 0.2, s * hw * 0.7, z - 0.3, 1.8, 0.9, M.TRASERA); k.caja(x0 + 0.1, 0, z - 1.6, z - 1, 0.5, hw * 1.8, '#c8202a'); k.caja((x0 + x1) / 2 + 2, hw * 0.75, z - 2, z - 0.4, 4, 1.8, '#8a9098', M.METAL); };
  tipo('flete', { w: 12.6, l: 34, maxv: 138, acc: 88, grip: 7.4, masa: 2.4, giro: 0.8, ia: [42, 64], transito: 4, colores: ['#24508e', '#b3262c', '#e9eaea', '#2f5d46', '#d8742a'], nombre: 'el fletero' }, k => { // camión chico con barandas de madera
    cabinaCamion(k, 8.4, 16.6, 5.6, 2.6, 10.6); chasis(k, -16.6, 9, 5.9, 2.2, [[-9.4, true], [12.4]], 3.9); k.caja(-4.4, 0, 3.9, 4.5, 24.4, 12.2, '#6e4a2c');
    for (const s of [1, -1]) { for (const z of [5, 6.5, 8]) k.caja(-4.4, s * 5.9, z, z + 0.95, 24.2, 0.35, z === 6.5 ? '#a87840' : '#94673a'); for (let x = -16; x <= 7.4; x += 4.6) k.caja(x, s * 6.1, 4.2, 9.2, 0.7, 0.4, '#5a3c22'); } for (const x of [-16.5, 7.7]) for (const z of [5, 6.5, 8]) k.caja(x, 0, z, z + 0.95, 0.35, 11.8, '#94673a');
    const c = ['#c8a06a', '#8f9a5a', '#b98a4e', '#d8c39a', '#a0522d']; for (let i = 0; i < 9; i++) k.caja(-14 + (i % 5) * 4.6, i > 4 ? 2.6 : -2.6, 4.5, 6.2 + (i * 7 % 5) * 0.7, 4, 4.6, c[i % 5]); // la carga
  });
  tipo('camion', { w: 13.6, l: 44, maxv: 124, acc: 72, grip: 7.8, masa: 3.4, giro: 0.68, ia: [40, 60], transito: 3, colores: ['#e9eaea', '#b3262c', '#24508e', '#dcb53a', '#2f5d46'], colores2: ['#e9eaea', '#e9eaea', '#d9d2bf', '#3a78b8', '#c8402f'], nombre: 'el camión' }, k => { // furgón cerrado de reparto
    cabinaCamion(k, 13.4, 21.6, 6.1, 2.8, 11.6); chasis(k, -21.6, 14, 6.3, 2.35, [[-13.4, true], [17.4]], 4.2); k.bloque(-21.8, 12.6, 6.6, 4.3, 15, '#ffffff', M.PINTURA2, 0.35);
    for (const s of [1, -1]) { for (let x = -19; x < 12; x += 3.4) k.cuad([x, s * 6.63, 4.8], [x + 0.25, s * 6.63, 4.8], [x + 0.25, s * 6.63, 14.4], [x, s * 6.63, 14.4], '#d2d4d6', M.PINTURA2); k.cuad([-21.4, s * 6.66, 7], [12.2, s * 6.66, 7], [12.2, s * 6.66, 8.2], [-21.4, s * 6.66, 8.2], '#ffffff', M.PINTURA); }
    k.cuad([-21.86, 0.12, 4.8], [-21.86, -0.12, 4.8], [-21.86, -0.12, 14.4], [-21.86, 0.12, 14.4], '#33343a'); k.pasar([[8.8, [[4, 15], [4, 17.2], [-4, 17.2], [-4, 15]]], [12.6, [[4, 15], [4, 15.4], [-4, 15.4], [-4, 15]]]], '#dfe2e4'); // equipo de frío
  });

  // deportivos
  const deportivo = (k, o) => {
    const l = o.l, f = l / 2, hw = 5.25, z0 = 0.85, r = 1.8; k.casco([[-f, hw * 0.88, z0 + 0.7, 3.9, 0.5], [-f + 1.2, hw, z0, 4.4, 0.8], [-6.8, hw + 0.12, z0, 4.5, 1], [-3, hw - 0.1, z0, 4.2, 0.8], [3.6, hw - 0.1, z0, 3.9, 0.8], [7, hw + 0.1, z0, 3.8, 1.1], [f - 1.2, hw * 0.9, z0, 2.9, 1], [f, hw * 0.62, z0 + 0.3, 2, 0.6]]);
    k.cabina([-7.4, -3.2, 0.4, 4.4], 4.1, 6.5, hw - 0.9, hw - 1.9, { parantes: [0.4], atras: 0.8, ...o.techo });
    for (const x of [-7.2, 7.1]) { k.pasarruedas(x, hw + 0.1, r); for (const s of [1, -1]) k.rueda(x, s * (hw + 0.35), r, 2.2, o.llanta || '#d4d8de', 14); }
    for (const s of [1, -1]) { k.faro(f - 1.3, s * 3.5, 2.85, 1.7, 0.45); k.faro(-f + 0.25, s * 3.3, 3.4, 2.6, 0.5, M.TRASERA); k.cuad([-4.6, s * 5.32, 2.2], [-2.8, s * 5.32, 1.8], [-2.8, s * 5.32, 3.2], [-4.6, s * 5.32, 3.4], '#101015'); k.tubo([-f - 0.3, s * 1.6, 1.4], [-f + 0.8, s * 1.6, 1.4], 0.42, CROMO, M.METAL, 6); k.cuad([1.3, s * 5.18, 1.4], [1.5, s * 5.18, 1.4], [1.5, s * 5.18, 3.3], [1.3, s * 5.18, 3.3], '#17171c'); }
    k.caja(f - 0.5, 0, z0 + 0.4, z0 + 1, 0.9, 5.4, '#101015'); k.bloque(f - 1.6, f + 0.3, 4.2, z0 - 0.1, z0 + 0.3, '#1b1c21', 0, 0.1); k.bloque(-f - 0.2, -f + 1, 4.6, z0, z0 + 0.9, '#1b1c21', 0, 0.2);
  };
  tipo('sport', { w: 11, l: 23, maxv: 258, acc: 208, grip: 9, masa: 0.95, giro: 1.1, ia: [80, 110], transito: 5, parado: 6, colores: ['#c8202a', '#dcb53a', '#e9eaea', '#2458b8', '#e8641c', '#1f9a7a', '#25262b', '#7a3cb0'], nombre: 'el deportivo' }, k => {
    deportivo(k, { l: 23 }); for (const s of [1, -1]) { k.caja(-10, s * 3.6, 4.3, 5.7, 0.7, 0.4, PLASTICO); k.cuad([4.6, s * 0.5, 4.08], [10.2, s * 0.5, 3.25], [10.2, s * 1.4, 3.22], [4.6, s * 1.4, 4.06], '#f4f4f0'); } k.bloque(-11, -9, 5, 5.7, 6, '#ffffff', M.PINTURA, 0.1);
  });
  // el negro con la Z dorada
  tipo('zcar', { w: 11, l: 23, maxv: 288, acc: 242, grip: 10, masa: 1, giro: 1.12, ia: [85, 115], transito: 0.6, parado: 0.6, colores: ['#141417'], nombre: 'el auto negro' }, k => {
    deportivo(k, { l: 23, llanta: '#d8a820' }); k.bloque(-11.2, -9.2, 4.9, 4.5, 4.95, '#ffffff', M.PINTURA, 0.1); for (const s of [1, -1]) k.cuad([-9, s * 5.4, 1.5], [9, s * 5.4, 1.5], [9, s * 5.4, 1.8], [-9, s * 5.4, 1.8], '#e0b020', M.METAL);
    const z = 7.12, q = (x, y) => [x, y, z], o = '#f0c020'; k.cuad(q(0, 1.7), q(0, -1.7), q(-0.7, -1.7), q(-0.7, 1.7), o); k.cuad(q(-2.7, 1.7), q(-2.7, -1.7), q(-3.4, -1.7), q(-3.4, 1.7), o); k.cuad(q(-0.7, -0.8), q(-0.7, -1.7), q(-2.7, 0.8), q(-2.7, 1.7), o);
  });

  // dos ruedas. El piloto es un modelo aparte ('_piloto') que se dibuja si alguien maneja
  const ruedaMoto = (k, x, r, an, llanta = '#8d939b') => { const n = 12; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, b = a + 2 * Math.PI / n, p = (t, y, q) => [x + Math.cos(t) * q, y, r + Math.sin(t) * q]; k.cuad(p(a, an, r), p(b, an, r), p(b, -an, r), p(a, -an, r), NEGRO); for (const s of [an, -an]) { k.cuad(p(a, s, r), p(b, s, r), p(b, s, r * 0.68), p(a, s, r * 0.68), '#202026'); if (i % 3 === 0) k.tri([x, s * 0.6, r], p(a, s * 0.6, r * 0.7), p(b, s * 0.6, r * 0.7), llanta, M.METAL); } } };
  tipo('moto', { w: 5, l: 12, maxv: 232, acc: 230, grip: 6, masa: 0.35, giro: 1.2, moto: true, ia: [70, 100], transito: 9, parado: 4, colores: ['#c8202a', '#2458b8', '#25262b', '#1f9a4a', '#e8641c', '#e9eaea'], asiento: [-0.9, 4.6], nombre: 'la moto' }, k => {
    ruedaMoto(k, 4.2, 1.75, 0.5); ruedaMoto(k, -4.2, 1.75, 0.65); k.tubo([4.2, 0.7, 1.75], [2.6, 0.7, 5], 0.2, CROMO, M.METAL); k.tubo([4.2, -0.7, 1.75], [2.6, -0.7, 5], 0.2, CROMO, M.METAL); k.tubo([2.3, 1.9, 5.3], [2.3, -1.9, 5.3], 0.2, PLASTICO);
    k.casco([[-1, 0.8, 1.6, 4.3, 0.3], [0.6, 1.25, 1.5, 5, 0.5], [2.4, 1, 2.6, 4.9, 0.5], [3.9, 0.6, 3.4, 4.6, 0.3]]); k.casco([[-5.6, 0.5, 4.5, 5.2, 0.2], [-3.4, 0.85, 3.6, 4.7, 0.3], [-1, 0.9, 3.4, 4.5, 0.3]]); k.bloque(-3.6, -0.6, 0.85, 4.4, 4.9, '#1b1b20', 0, 0.2);
    k.caja(0.2, 0, 1.1, 2.6, 2.6, 1.7, '#5a5f67', M.METAL); k.tubo([-4.9, -0.9, 2.3], [-0.4, -0.9, 1.4], 0.32, CROMO, M.METAL); k.vidrio([2.9, 0.8, 5], [2.9, -0.8, 5], [2.2, -0.6, 6.1], [2.2, 0.6, 6.1], PARABRISAS); k.faro(3.9, 0, 4.2, 1, 0.8); k.faro(-5.5, 0, 4.9, 0.9, 0.5, M.TRASERA);
  });
  // la motito de 110, la reina de la ciudad
  tipo('motito', { w: 4.6, l: 10.6, maxv: 138, acc: 135, grip: 7, masa: 0.25, giro: 1.35, moto: true, ia: [50, 75], transito: 17, parado: 7, colores: ['#c8202a', '#25262b', '#2458b8', '#b9bec5', '#dcb53a', '#7a2430'], asiento: [-1.2, 4.3], nombre: 'la motito' }, k => {
    ruedaMoto(k, 3.8, 1.6, 0.35); ruedaMoto(k, -3.6, 1.6, 0.35); k.tubo([3.8, 0.5, 1.6], [2.5, 0.5, 5], 0.17, CROMO, M.METAL); k.tubo([3.8, -0.5, 1.6], [2.5, -0.5, 5], 0.17, CROMO, M.METAL); k.tubo([2.3, 1.8, 5.5], [2.3, -1.8, 5.5], 0.17, PLASTICO);
    k.pasar([[1.4, [[1.3, 2], [0.9, 4.8], [-0.9, 4.8], [-1.3, 2]]], [2.6, [[1.1, 2.2], [0.6, 5.2], [-0.6, 5.2], [-1.1, 2.2]]]], '#ffffff', M.PINTURA); k.casco([[-4.6, 0.5, 3.6, 4.5, 0.2], [-2.4, 0.9, 2.4, 4.2, 0.3], [0.6, 0.55, 2, 3, 0.2], [1.6, 0.5, 2, 3.4, 0.2]]);
    k.bloque(-4.2, -0.4, 0.95, 4.1, 4.6, '#1b1b20', 0, 0.2); k.caja(-0.2, 0, 1.1, 2.1, 1.8, 1.2, '#6a7078', M.METAL); k.tubo([-4.4, -0.8, 1.9], [-0.4, -0.8, 1.2], 0.26, CROMO, M.METAL); k.faro(3, 0, 5.1, 1, 0.8); k.faro(-4.7, 0, 4.1, 0.9, 0.5, M.TRASERA); for (const s of [1, -1]) k.tubo([-5, s * 0.6, 4.7], [-3, s * 0.6, 4.7], 0.12, CROMO, M.METAL, 4);
  });
  tipo('cuatri', { w: 7.6, l: 11.5, maxv: 158, acc: 165, grip: 5.4, masa: 0.5, giro: 1.15, moto: true, ia: [50, 75], transito: 2, parado: 1.5, colores: ['#c8202a', '#1f9a4a', '#2458b8', '#dcb53a'], asiento: [-0.8, 4.8], nombre: 'el cuatri' }, k => {
    for (const x of [3.7, -3.7]) { for (const s of [1, -1]) k.rueda(x, s * 3.7, 1.75, 1.9, '#c3c8cf', 10); k.tubo([x, 3, 1.75], [x, -3, 1.75], 0.25, '#3a3c42'); }
    for (const x of [3.7, -3.7]) for (const s of [1, -1]) k.pasar([[x - 2.1, [[s * 1, 3.4], [s * 3.7, 3], [s * 3.7, 3.3], [s * 1, 3.8]]], [x, [[s * 1, 4], [s * 3.8, 4], [s * 3.8, 4.3], [s * 1, 4.4]]], [x + 2.1, [[s * 1, 3.4], [s * 3.7, 3.1], [s * 3.7, 3.4], [s * 1, 3.8]]]], '#ffffff', M.PINTURA);
    k.casco([[-4.6, 1.1, 2.2, 4.2, 0.3], [0.6, 1.2, 1.6, 4.6, 0.4], [3.4, 1.4, 2, 4.8, 0.5], [5, 1, 2.4, 3.8, 0.3]]); k.bloque(-3.4, 0.4, 1.15, 4.4, 5, '#1b1b20', 0, 0.25); k.tubo([1.8, 2, 6], [1.8, -2, 6], 0.2, PLASTICO); k.tubo([1.8, 0, 4.6], [1.8, 0, 6], 0.25, PLASTICO); for (const s of [1, -1]) { k.faro(4.8, s * 0.9, 3.8, 0.9, 0.7); k.tubo([5.6, s * 1.4, 1.8], [5.2, s * 1.2, 4], 0.18, CROMO, M.METAL, 4); } k.tubo([5.6, 1.4, 2.6], [5.6, -1.4, 2.6], 0.2, CROMO, M.METAL, 4); k.faro(-4.7, 0, 3.9, 1.4, 0.5, M.TRASERA);
  });
  // el que maneja la moto: PINTURA = remera, PINTURA2 = casco. El origen es el asiento
  MODELOS._piloto = k => {
    k.casco([[-1.1, 1.5, 0.1, 3.4, 0.4], [0.3, 1.7, 0, 4.2, 0.6], [1.2, 1.4, 1.2, 4.1, 0.5]]); for (const s of [1, -1]) { k.tubo([0, s * 1, 0.4], [2.5, s * 1.3, 0.1], 0.62, '#2f3f63'); k.tubo([2.5, s * 1.3, 0.1], [1.5, s * 1.2, -2.6], 0.5, '#2f3f63'); k.caja(1.9, s * 1.2, -3.1, -2.5, 1.7, 0.9, '#22222a'); k.tubo([0.6, s * 1.6, 3.5], [1.8, s * 2, 2], 0.45, '#ffffff', M.PINTURA); k.tubo([1.8, s * 2, 2], [3.3, s * 1.6, 1.3], 0.38, '#c08a5c'); }
    k.pasar([[-1.1, [[0.7, 4.9], [0.7, 6.5], [-0.7, 6.5], [-0.7, 4.9]]], [-0.4, [[1.3, 4.4], [0.7, 7.2], [-0.7, 7.2], [-1.3, 4.4]]], [1.2, [[1.2, 4.5], [0.7, 7.1], [-0.7, 7.1], [-1.2, 4.5]]], [1.9, [[0.7, 4.7], [0.6, 6.4], [-0.6, 6.4], [-0.7, 4.7]]]], '#ffffff', M.PINTURA2);
    k.vidrio([1.96, 0.85, 5.3], [1.96, -0.85, 5.3], [1.75, -0.8, 6.4], [1.75, 0.8, 6.4], '#1a2636');
  };

  // ============================================================ SERVICIO Y MISIONES
  tipo('remis', { w: 11, l: 22.5, maxv: 200, acc: 150, ia: [55, 85], transito: 4, colores: ['#e9eaea', '#e9eaea', '#b9bec5', '#25262b'], nombre: 'el remís' }, k => {
    k.auto({ l: 22.5, w: 11, cabina: [-8.2, -5.4, 1.6, 5.2], capo: 4.45, cintura: 4.75, baul: 4.8, techo: 7.45, puertas: [-1.4, 2.7] });
    k.caja(-1.8, 0, 8, 8.3, 2, 6.4, '#2050c0'); k.pasar([[-2.6, [[3, 8.3], [2.8, 10], [-2.8, 10], [-3, 8.3]]], [-1, [[3, 8.3], [2.8, 10], [-2.8, 10], [-3, 8.3]]]], '#f8f8f4', M.FARO); // cartel del techo
    for (const [x, d] of [[-0.95, -1], [-2.65, 1]]) { const u = 0.27, t = 'REMIS'; [...t].forEach((ch, q) => { for (let i = 0; i < 15; i++) if (LETRAS[ch][i] === '1') { const s = d * (q * 4 + i % 3 - 9.5) * u, h = 9.85 - Math.floor(i / 3) * u; k.cuad([x, s, h], [x, s + d * u, h], [x, s + d * u, h - u], [x, s, h - u], '#c82828'); } }); }
    for (const s of [1, -1]) { k.cuad([-6, s * 5.2, 2.6], [5, s * 5.2, 2.6], [5, s * 5.2, 3.7], [-6, s * 5.2, 3.7], '#2050c0'); k.letras('REMIS', -0.6, s * 5.24, 3.15, 0.95, '#f8f8f4', { lado: s }); }
  });
  tipo('police', { w: 11, l: 22.5, maxv: 212, acc: 162, masa: 1.1, colores: ['#eef0f2'], nombre: 'el patrullero' }, k => {
    k.auto({ l: 22.5, w: 11, cabina: [-8.2, -5.4, 1.6, 5.2], capo: 4.45, cintura: 4.75, baul: 4.8, techo: 7.45, puertas: [-1.4, 2.7] }); k.baliza(-1.6, 8, 7.4);
    for (const s of [1, -1]) { k.cuad([-10, s * 5.2, 2.3], [10, s * 5.2, 2.3], [10, s * 5.2, 3.5], [-10, s * 5.2, 3.5], '#1c46a8'); k.cuad([-10, s * 5.2, 2.05], [10, s * 5.2, 2.05], [10, s * 5.2, 2.25], [-10, s * 5.2, 2.25], '#dcb53a'); k.letras('POLICIA', -0.4, s * 5.24, 2.9, 1.05, '#f8f8f4', { lado: s }); }
    k.cuad([5.6, 3.4, 4.95], [5.6, -3.4, 4.95], [8.8, -3.4, 4.74], [8.8, 3.4, 4.74], '#1c46a8'); for (const s of [1, -1]) k.tubo([11.7, s * 2, 1.4], [11.7, s * 2, 3.8], 0.28, PLASTICO); k.tubo([11.7, 2, 3.4], [11.7, -2, 3.4], 0.28, PLASTICO); // defensa
  });
  // el recolector: cabina adelantada, caja compactadora con nervios y tolva con estribos
  tipo('basurero', { destella: true, w: 14.6, l: 46, maxv: 122, acc: 78, grip: 8.6, masa: 4, giro: 0.7, ia: [32, 46], transito: 1, colores: ['#f0efe9'], nombre: 'el camión de la basura' }, k => {
    const N = '#ee7a1c', V = '#2f8a4a'; cabinaCamion(k, 14, 22.6, 6.6, 2.9, 12.4); k.cuad([14.2, 6.7, 4.2], [22, 6.7, 4.2], [22, 6.7, 5.4], [14.2, 6.7, 5.4], N); k.cuad([14.2, -6.7, 4.2], [22, -6.7, 4.2], [22, -6.7, 5.4], [14.2, -6.7, 5.4], N);
    chasis(k, -20, 15, 6.7, 2.5, [[-12.6, true], [-7, true], [18]], 4.6); k.caja(18.6, 0, 12.4, 13, 1.4, 5, PLASTICO); k.caja(18.6, 1.7, 13, 14, 1.2, 1.4, '#ff9a20', M.AMBAR); k.caja(18.6, -1.7, 13, 14, 1.2, 1.4, '#ff9a20', M.AMBAR);
    k.pasar([[-14.6, [[6.6, 4.7], [7, 6.4], [7, 13.4], [5.6, 15.4], [-5.6, 15.4], [-7, 13.4], [-7, 6.4], [-6.6, 4.7]]], [12.8, [[6.6, 4.7], [7, 6.4], [7, 13.4], [5.6, 15.4], [-5.6, 15.4], [-7, 13.4], [-7, 6.4], [-6.6, 4.7]]]], '#ffffff', M.PINTURA);
    for (let x = -12.6; x < 12.8; x += 4.2) k.pasar([[x, [[6.8, 4.8], [7.35, 6.4], [7.35, 13.5], [5.8, 15.75], [-5.8, 15.75], [-7.35, 13.5], [-7.35, 6.4], [-6.8, 4.8]]], [x + 0.8, [[6.8, 4.8], [7.35, 6.4], [7.35, 13.5], [5.8, 15.75], [-5.8, 15.75], [-7.35, 13.5], [-7.35, 6.4], [-6.8, 4.8]]]], '#dcdbd5', M.PINTURA);
    for (const s of [1, -1]) { k.cuad([-14.4, s * 7.05, 8], [12.6, s * 7.05, 8], [12.6, s * 7.05, 10.8], [-14.4, s * 7.05, 10.8], V); k.letras('LIMPIA', -1, s * 7.55, 9.4, 2.2, '#f8f8f4', { lado: s }); }
    k.pasar([[-22.8, [[6.7, 3.4], [6.7, 7.4], [-6.7, 7.4], [-6.7, 3.4]]], [-19.6, [[7, 3.2], [7, 14], [-7, 14], [-7, 3.2]]], [-14.6, [[7, 4.4], [7, 15.2], [-7, 15.2], [-7, 4.4]]]], N); // tolva
    k.cuad([-22.9, 5.4, 4.6], [-22.9, -5.4, 4.6], [-19.8, -5.4, 13], [-19.8, 5.4, 13], '#1a1a1e'); for (let i = 0; i < 6; i++) k.caja(-22.9, -5.6 + i * 2.25, 3.3, 4.4, 0.5, 1.1, i % 2 ? '#17171c' : '#f0d020');
    for (const s of [1, -1]) { k.caja(-23.2, s * 4.6, 2.2, 2.6, 2, 3.4, PLASTICO); k.tubo([-22.2, s * 7.2, 4.4], [-20.2, s * 7.2, 10.6], 0.28, '#f0d020'); k.faro(-20.6, s * 6.2, 12.6, 1.2, 1, M.AMBAR); } k.caja(-19.9, 0, 5, 6.6, 1, 3.6, '#24262b'); k.caja(-20.2, 1, 5.4, 7.6, 1.6, 2, '#2c3a30');
  });
  // la camioneta con hidroelevador de la DPEC
  tipo('dpec', { destella: true, w: 12.6, l: 30, maxv: 168, acc: 116, grip: 7.6, masa: 2.1, giro: 0.88, colores: ['#f2f3f1'], nombre: 'la camioneta de la DPEC' }, k => {
    const A = '#1a4aa8', Y = '#f0b81c'; cabinaCamion(k, 5.4, 14.6, 5.7, 2.5, 10.4); chasis(k, -14.6, 6, 5.9, 2.1, [[-8.4, true], [10.6]], 3.9); k.bloque(-14.8, 4.8, 6, 3.9, 6.6, '#ffffff', M.PINTURA, 0.3);
    for (const s of [1, -1]) { for (const [a, b] of [[-14.2, -10.6], [-6.2, -1.2], [-0.8, 4.4]]) { k.cuad([a, s * 6.04, 4.4], [b, s * 6.04, 4.4], [b, s * 6.04, 6.1], [a, s * 6.04, 6.1], '#dfe2e2'); k.caja((a + b) / 2, s * 6.05, 5.1, 5.4, 1, 0.3, PLASTICO); } k.cuad([5.6, s * 5.8, 3.4], [14, s * 5.8, 3.4], [14, s * 5.8, 4.5], [5.6, s * 5.8, 4.5], A); k.letras('DPEC', 8.6, s * 5.84, 5.6, 1.5, A, { lado: s });
      for (const x of [-13.4, 3.4]) { k.caja(x, s * 5.6, 1.5, 4, 0.9, 0.9, Y); } }
    k.caja(8, 0, 10.4, 10.8, 1.4, 7, PLASTICO); for (const s of [1, -1]) k.caja(8, s * 2.2, 10.8, 11.7, 1.2, 1.8, '#ff9a20', M.AMBAR);
    k.caja(-1.6, 0, 6.6, 8.2, 4, 4, '#3a3c42'); k.tubo([-1.6, 0, 8.2], [-1.6, 0, 9.4], 1.3, Y, 0, 8); // torreta y brazo plegado
    k.pasar([[-13.6, [[0.8, 9.2], [0.8, 10.6], [-0.8, 10.6], [-0.8, 9.2]]], [-1, [[0.95, 8.8], [0.95, 10.4], [-0.95, 10.4], [-0.95, 8.8]]]], Y); k.pasar([[-13.8, [[0.6, 10.7], [0.6, 11.8], [-0.6, 11.8], [-0.6, 10.7]]], [2.4, [[0.6, 11.4], [0.6, 12.5], [-0.6, 12.5], [-0.6, 11.4]]]], '#e8e9e6');
    k.pasar([[2.2, [[1.9, 10.8], [2.1, 14], [-2.1, 14], [-1.9, 10.8]]], [5.6, [[1.9, 10.8], [2.1, 14], [-2.1, 14], [-1.9, 10.8]]]], Y); k.cuad([2.7, 1.7, 14.04], [5.1, 1.7, 14.04], [5.1, -1.7, 14.04], [2.7, -1.7, 14.04], '#2a2a2e'); // barquilla
    for (const y of [3.4, 5]) k.tubo([-13.6, y, 7.4], [3.8, y, 7.4], 0.2, CROMO, M.METAL, 4); for (let x = -12.6; x < 3.6; x += 1.9) k.tubo([x, 3.4, 7.4], [x, 5, 7.4], 0.16, CROMO, M.METAL, 4); // escalera
    for (let i = 0; i < 3; i++) k.disco(-9 + i * 3.4, -4.4, 7.6, 1.1, i % 2 ? '#2a2a2e' : '#7a4a28', 0, 10); for (const s of [1, -1]) k.caja(-12.6, s * 4.4, 6.6, 7.8, 1.2, 1.2, '#f06a1c');
  });
})();
