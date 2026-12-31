// CHIPA CITY — cosas que se rompen de verdad. Cada objeto rompible está armado desde el principio con las mismas piezas en las que
// se parte: entero se dibuja como una sola malla; al romperse, cada pieza pasa a ser un cuerpo rígido (vendor/cannon.min.js).
// Primero caen gajos grandes y, al golpear, los gajos se parten en piezas. El motor físico existe solo mientras hay escombros.
// Para sumar otro objeto: escribir su modelo en rompibles.js (una función que devuelve piezas) y una línea en SITIOS.
// Coordenadas de acá adentro: las de Three (x este, y norte = −y del mapa, z arriba), en px; las piezas, relativas al pie del objeto.
(function () {
  'use strict';
  const M = window.MAPDATA; if (!M) return;
  const TS = 12, [DX, DY] = M.despl || [0, 0], MOVIL = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  // [modelo, x, y, giro] en tiles del mapa original (como en lugares.js). Son patios y pastos libres: las ubicaciones de chapa son inventadas.
  const SITIOS = [['chapa', 1498, 580], ['chapa', 1531, 688], ['chapa', 1354, 769], ['chapa', 1819, 670], ['chapa', 1678, 856],
    ['chapa', 1912, 763], ['chapa', 1378, 1054], ['chapa', 1126, 973], ['chapa', 1693, 1084], ['chapa', 1492, 1114],
    // el surtidor va en la estación de 3 de Abril y Blas de la Vega; los demás, en veredas anchas, baldíos y frentes, también inventados
    ['kiosco', 1816, 801], ['kiosco', 1464, 466], ['kiosco', 1342, 457], ['kiosco', 935, 1022], ['kiosco', 787, 878], ['kiosco', 717, 1219],
    ['cartel', 2344, 1384], ['cartel', 1655, 440], ['cartel', 894, 1060], ['cartel', 1190, 626], ['cartel', 151, 508], ['cartel', 2142, 459], ['cartel', 448, 119], ['cartel', 2321, 1248], ['cartel', 1910, 316], ['cartel', 756, 1219], ['cartel', 1293, 1117], ['cartel', 848, 866], ['cartel', 1076, 660], ['cartel', 2451, 845],
    ['antena', 1956, 1548], ['antena', 2234, 558], ['antena', 308, 157], ['antena', 2294, 220], ['antena', 781, 1049], ['antena', 1704, 592],
    ['garrafas', 2112, 1532], ['garrafas', 1287, 623.67], ['garrafas', 1582, 875], ['garrafas', 1482, 1514.67], ['garrafas', 2107, 1232.67], ['garrafas', 915, 1586.67], ['garrafas', 2317, 662.33], ['garrafas', 1937, 573], ['garrafas', 814, 918],
    ['sandias', 527, 105], ['sandias', 2214, 730], ['sandias', 74, 439], ['sandias', 1849, 448], ['sandias', 2350, 311], ['sandias', 356, 212], ['sandias', 1011, 1554], ['sandias', 975, 710], ['sandias', 1263, 678],
    ['surtidor', 1107.92, 1116.42]];
  const LUG = window.LUGARES3D;
  for (const s of SITIOS) if (LUG) LUG.clear.push([s[1] + DX, s[2] + DY, s[0] === 'cartel' ? 3.4 : 2.6]); // sin árboles encima
  const G = 105, VIDA = MOVIL ? 20 : 45, REHACE = 150, MAXC = MOVIL ? 70 : 170; // gravedad en px/s², segundos de los escombros, segundos hasta que lo reconstruyen
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mul = (c, k) => c.map(v => v * k);
  const lcg = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- piezas: hexaedros, cara de afuera f[4] y cara de atrás b[4]
  const pieza = (f, b, col, o) => {
    const c = [0, 1, 2].map(k => (f[0][k] + f[1][k] + f[2][k] + f[3][k] + b[0][k] + b[1][k] + b[2][k] + b[3][k]) / 8);
    return Object.assign({ f, b, col, c, dentro: mul(col, 0.62) }, o);
  };
  const anillo = (n, r, z, giro = 0) => i => { const a = (i % n + giro) * 2 * Math.PI / n; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  // viga de sección cuadrada entre dos puntos
  function viga(A, B, w, col, o) {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), u = d.map(v => v / l), h = w / 2;
    let p = Math.abs(u[2]) > 0.95 ? [1, 0, 0] : [-u[1], u[0], 0]; const pl = Math.hypot(...p); p = p.map(v => v / pl);
    const q = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]];
    const e = (P, s, t) => [0, 1, 2].map(k => P[k] + p[k] * h * s + q[k] * h * t);
    return pieza([e(A, 1, -1), e(B, 1, -1), e(B, 1, 1), e(A, 1, 1)], [e(A, -1, -1), e(B, -1, -1), e(B, -1, 1), e(A, -1, 1)], col, o);
  }
  const bloque = (x0, x1, y0, y1, z0, z1, col, o) => pieza([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col, o);
  // cilindro macizo de 8 lados parado en c, o acostado según eje; sus caras se dibujan aparte y la caja de choque lo envuelve
  function cilindro(c, r, h, col, o, eje) {
    const E = eje || [0, 0, 1], u = E[2] ? [1, 0, 0] : [0, 0, 1], v = [E[1] * u[2] - E[2] * u[1], E[2] * u[0] - E[0] * u[2], E[0] * u[1] - E[1] * u[0]], P = (a, q, t) => [0, 1, 2].map(k => c[k] + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * q + E[k] * t);
    const caras = [], alt = [[r, 0], [r, h * 0.8], [r * 0.6, h]]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4; for (let j = 0; j < 2; j++) caras.push([[P(a, ...alt[j]), P(b, ...alt[j]), P(b, ...alt[j + 1]), P(a, ...alt[j + 1])], mul(col, j ? 1.05 : 0.95)]); caras.push([[P(a, r * 0.6, h), P(b, r * 0.6, h), P(b, 0.02, h), P(a, 0.02, h)], mul(col, 0.8)], [[P(a, 0.02, 0), P(b, 0.02, 0), P(b, r, 0), P(a, r, 0)], mul(col, 0.7)]); }
    const q = r * 0.8, f = s => [[-q, 0], [q, 0], [q, h], [-q, h]].map(([a, t]) => [0, 1, 2].map(k => c[k] + u[k] * a + v[k] * s * q + E[k] * t));
    return pieza(f(-1), f(1), col, Object.assign({ caras }, o));
  }
  function bola(c, r, col, o) {
    const caras = [], V = (i, j) => { const a = i * Math.PI / 5, b = -Math.PI / 2 + j * Math.PI / 5; return [c[0] + Math.sin(b) * r * 1.15, c[1] + Math.cos(b) * Math.cos(a) * r, c[2] + Math.cos(b) * Math.sin(a) * r]; };
    for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) caras.push([[V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)], col(i)]);
    const p = bloque(c[0] - r, c[0] + r, c[1] - r, c[1] + r, c[2] - r, c[2] + r, col(0), o); p.caras = caras; p.esfera = r; return p;
  }
  // gira un modelo entero alrededor del eje vertical (antes de armar las mallas)
  function girar(d, a) {
    if (!a) return d; const c = Math.cos(a), s = Math.sin(a), g = v => { const x = v[0], y = v[1]; v[0] = x * c - y * s; v[1] = x * s + y * c; }, ya = new Set(), una = v => { if (!ya.has(v)) { ya.add(v); g(v); } };
    for (const p of d.P) { p.f.forEach(una); p.b.forEach(una); una(p.c); for (const [q] of p.caras || []) q.forEach(una); }
    for (const l of [d.choca, d.faros || [], d.luz ? [d.luz] : []]) l.forEach(una); return d;
  }
  // cilindro hueco partido en paños irregulares: las juntas de adentro se corren al azar, pero cada una es la misma para los paños
  // vecinos; por eso entero cierra perfecto y roto no parece una grilla
  function pared(P, n, filas, r, z0, z1, gr, color, R, o) {
    const J = []; for (let j = 0; j <= filas; j++) J.push(Array.from({ length: n }, () => j && j < filas ? (R() - 0.5) * (z1 - z0) / filas * 0.7 : 0));
    const V = (i, j, q) => { const a = i * 2 * Math.PI / n; return [Math.cos(a) * q, Math.sin(a) * q, z0 + (z1 - z0) * j / filas + J[j][i % n]]; };
    for (let j = 0; j < filas; j++) for (let i = 0; i < n; i++) P.push(pieza([V(i, j, r), V(i + 1, j, r), V(i + 1, j + 1, r), V(i, j + 1, r)], [V(i, j, r - gr), V(i + 1, j, r - gr), V(i + 1, j + 1, r - gr), V(i, j + 1, r - gr)], color(i, j), o));
  }
  // disco o cono en gajos, de radio r1 (z1) a r0 (z0)
  function tapa(P, n, m, r0, z0, r1, z1, gr, color, o) {
    const A = anillo(n, r0, z0), B = anillo(n, r1, z1), baja = v => [v[0], v[1], v[2] - gr];
    for (let i = 0; i < n; i += m) { const f = [A(i), A(i + m), B(i + m), B(i)]; P.push(pieza(f, f.map(baja), color(i), o)); }
  }
  const MODELOS = {
    // tanque de chapa sobre cuatro patas arriostradas, con pasarela y escalera
    chapa(sem) {
      const R = lcg(sem + 7), P = [], H = 50, r = 12, cie = rgb(['#8fbfd8', '#e4e2da', '#b9c7a4'][sem % 3]), bl = rgb('#ecebe4'), hie = rgb('#8b8f96'), oxi = rgb('#a5673f');
      const T = { zona: 'tanque', dentro: rgb('#7d6a5e') }, pata = (k, z) => { const a = Math.PI / 4 + k * Math.PI / 2, q = 12.4 - z / H * 3.4; return [Math.cos(a) * q, Math.sin(a) * q, z]; };
      const chapa = c => { const k = 0.93 + R() * 0.12; return R() < 0.13 ? c.map((v, i) => (v * 0.6 + oxi[i] * 0.4) * k) : mul(c, k); };
      pared(P, 12, 3, r, H + 1, H + 20, 1, (i, j) => chapa(j === 1 ? cie : bl), R, T);
      tapa(P, 12, 2, r - 0.4, H + 1.4, 0.8, H + 1.4, 1.2, () => chapa(hie), T); tapa(P, 12, 1, r + 1, H + 19.6, 2.2, H + 27, 0.9, i => mul(cie, i % 2 ? 0.86 : 0.95), T); tapa(P, 12, 6, 2.8, H + 26.6, 0.3, H + 29.4, 1, () => mul(cie, 0.75), T);
      tapa(P, 12, 2, r + 4, H, r - 1, H, 1, () => mul(hie, 0.8), T);
      const CH = { zona: 'chico' }; { const a = anillo(12, r + 3.8, H + 4.4); for (let i = 0; i < 12; i += 2) { P.push(viga(a(i), a(i + 2), 0.5, mul(hie, 1.15), CH)); P.push(viga([a(i)[0], a(i)[1], H], a(i), 0.5, mul(hie, 1.1), CH)); } }
      for (let k = 0; k < 4; k++) {
        for (let j = 0; j < 3; j++) P.push(viga(pata(k, H * j / 3), pata(k, H * (j + 1) / 3 - (j === 2 ? 1 : 0)), 2, mul(hie, 0.95 + R() * 0.1), { zona: 'pata', pata: k }));
        for (let j = 0; j < 3; j++) { const a = H * j / 3 + (j ? 0 : 1.5), b = H * (j + 1) / 3; P.push(viga(pata(k, b - 1), pata(k + 1, b - 1), 0.9, mul(hie, 0.88), CH)); P.push(viga(pata(k, a), pata(k + 1, b - 1), 0.6, mul(hie, 0.8), CH), viga(pata(k + 1, a), pata(k, b - 1), 0.6, mul(hie, 0.8), CH)); }
      }
      for (let j = 0; j < 2; j++) P.push(viga([0, 0, H * j / 2], [0, 0, H * (j + 1) / 2], 2.4, mul(cie, 0.8), { zona: 'pata', pata: 4 }));
      for (let j = 0; j < 4; j++) for (const s of [-1, 1]) P.push(viga([s, -14.6, H * j / 4 + 1], [s, -14.6, H * (j + 1) / 4 + 1], 0.45, mul(hie, 1.1), CH)); // escalera
      for (let z = 3; z < H; z += 3.5) P.push(viga([-1, -14.6, z], [1, -14.6, z], 0.4, mul(hie, 1.1), { zona: 'chico', solido: 0 }));
      return { P, alto: H + 28, mira: H + 10, r: r + 1, vida: 100, choca: [0, 1, 2, 3].map(k => { const p = pata(k, 0); return [p[0], p[1], 2]; }), agua: [H + 2, H + 19, r - 2], ruido: 'chapa', nombre: 'EL TANQUE' };
    },
    // el tanque de hormigón de la vieja cárcel (La Unidad): el zócalo queda siempre
    hormigon(sem) {
      const R = lcg(sem + 31), P = [], h = rgb('#b4aa9c'), T = { zona: 'tanque', dentro: rgb('#8a8176') }, c = k => () => mul(h, k * (0.96 + R() * 0.08));
      pared(P, 16, 2, 16, 62, 75, 2.6, c(1), R, T); tapa(P, 16, 2, 16.6, 62.2, 1, 62.2, 2.4, c(0.86), T); tapa(P, 16, 2, 17.2, 77, 1, 77, 2, c(1.1), T); tapa(P, 16, 4, 5, 79, 1, 79, 2, c(1), T);
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, x = Math.cos(a) * 10, y = Math.sin(a) * 10; for (let j = 0; j < 4; j++) P.push(viga([x, y, 12 + j * 12], [x, y, 24 + j * 12 - (j === 3 ? 0.2 : 0)], 2.8, c(0.98)(), { zona: 'pata', pata: k })); }
      for (const z of [28, 45]) { const a = anillo(6, 10, z); for (let i = 0; i < 6; i++) P.push(viga(a(i), a(i + 1), 2.2, c(0.92)(), { zona: 'pata', pata: i })); }
      for (let j = 0; j < 3; j++) P.push(viga([0, 0, 12 + j * 16], [0, 0, 28 + j * 16], 3, c(0.8)(), { zona: 'pata', pata: 6 }));
      const Z = []; tapa(Z, 16, 1, 12.8, 12, 0.5, 12, 0.6, c(1), {}); pared(Z, 16, 1, 12.4, 0, 12, 2, c(0.9), R, {});
      return { P, zocalo: Z, alto: 78, mira: 69, r: 17, vida: 160, chocaFijo: [[0, 0, 12.6]], choca: [], agua: [63, 75, 13], ruido: 'hormigon', nombre: 'EL TANQUE DE LA UNIDAD' };
    },
  };

  if (window.ROMPIBLES) Object.assign(MODELOS, window.ROMPIBLES.modelos({ pieza, viga, bloque, cilindro, bola, rgb, mul, lcg }));

  // ---------------------------------------------------------------- mallas
  const DIB = new Map(); // dibujos de los paños: una textura por diseño, compartida por todos los pedazos
  function matDib(d) {
    let m = DIB.get(d.k); if (m) return m; const cv = document.createElement('canvas'); cv.width = d.w; cv.height = d.h; d.f(cv.getContext('2d'), d.w, d.h);
    const t = new T.CanvasTexture(cv); t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 4; m = new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }); DIB.set(d.k, m); return m;
  }
  let T = null, scene = null, mat = null, C = null, X = null; const objetos = [];
  function malla(ps, centro) { // centro: posiciones relativas a ese punto
    const pos = [], col = [], [cx, cy, cz] = centro || [0, 0, 0];
    const cara = (q, c) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0] - cx, q[i][1] - cy, q[i][2] - cz); col.push(c[0], c[1], c[2]); } };
    for (const { f, b, col: c, dentro, caras } of ps) { if (caras) { for (const [q, k] of caras) cara(q, k); continue; } cara(f, c); cara([b[1], b[0], b[3], b[2]], dentro); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cara([f[j], f[i], b[i], b[j]], mul(c, 0.86)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
    const dib = new Map(); for (const p of ps) if (p.dib) { let l = dib.get(p.dib.k); if (!l) dib.set(p.dib.k, l = []); l.push(p); }
    for (const l of dib.values()) { // el dibujo va pegado apenas por delante de la cara
      const q3 = [], uv = []; for (const p of l) { const n = [0, 1, 2].map(k => p.f[0][k] - p.b[0][k]), h = 0.12 / Math.hypot(...n); for (const i of [0, 1, 2, 0, 2, 3]) { q3.push(p.f[i][0] + n[0] * h - cx, p.f[i][1] + n[1] * h - cy, p.f[i][2] + n[2] * h - cz); uv.push(...p.uv[i]); } }
      const d = new T.BufferGeometry(); d.setAttribute('position', new T.Float32BufferAttribute(q3, 3)); d.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); d.computeVertexNormals(); const h = new T.Mesh(d, matDib(l[0].dib)); h.receiveShadow = true; m.add(h);
    }
    return m;
  }
  function build3d(A) {
    T = window.THREE; scene = A.scene; mat = A.mat;
    const poner = (tipo, tx, ty, k, a) => {
      const d = girar(MODELOS[tipo](k + 1), -(a || 0)), o = { tipo, d, x: (tx + 0.5) * TS, y: (ty + 0.5) * TS, mira: d.mira, r: d.r, alto: d.alto, vida: d.vida, roto: false, t: 0, solidos: [] };
      for (const m of [o.malla = malla(d.P), d.zocalo && malla(d.zocalo)]) if (m) { m.position.set(o.x, -o.y, 0); m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); scene.add(m); }
      objetos.push(o);
    };
    SITIOS.forEach(([t, x, y, a], k) => poner(t, x + DX, y + DY, k, a));
    if (LUG && LUG.tanqueU) poner('hormigon', LUG.tanqueU[0], LUG.tanqueU[1], 0);
    if (LUG && LUG.torreAguas) poner('torre', LUG.torreAguas[0], LUG.torreAguas[1], 0); // aguas.js
  }
  const ocupar = o => { o.solidos = []; for (const [x, y, r] of o.d.choca) o.solidos.push(...X.solidDisco(o.x + x, o.y - y, r)); };

  // ---------------------------------------------------------------- alturas de los edificios, para que los pedazos caigan sobre los techos
  const CEL = 128; let grilla = null;
  function techo(x, y) {
    if (!grilla) {
      grilla = new Map(); const LM = window.LANDMARKS || {};
      for (const b of C.BLD) { const l = b.name && LM[b.name], h = l ? (l.base > 0 ? 0 : l.height * 10 / 3) : b.floors * 10; if (!h) continue;
        for (let gy = Math.floor(b.miny / CEL); gy <= Math.floor(b.maxy / CEL); gy++) for (let gx = Math.floor(b.minx / CEL); gx <= Math.floor(b.maxx / CEL); gx++) { const k = gy * 4096 + gx; let q = grilla.get(k); if (!q) grilla.set(k, q = []); q.push([b, h]); } }
    }
    let z = 0; const l = grilla.get(Math.floor(y / CEL) * 4096 + Math.floor(x / CEL)); if (!l) return 0;
    for (const [b, h] of l) {
      if (h <= z || x < b.minx || x > b.maxx || y < b.miny || y > b.maxy) continue;
      let d = false; const p = b.pts; for (let i = 0, j = b.n - 1; i < b.n; j = i++) { const yi = p[2 * i + 1], yj = p[2 * j + 1]; if ((yi > y) !== (yj > y) && x < (p[2 * j] - p[2 * i]) * (y - yi) / (yj - yi) + p[2 * i]) d = !d; }
      if (d) z = h;
    }
    return z;
  }

  // ---------------------------------------------------------------- mundo físico
  const PISO = 1, GRANDE = 2, CHICO = 4, AUTO = 8;
  let W = null, cuerpos = [], porPartir = [], autos = new Map(), pie = null, ruidoT = 0, golpes = 0; const Q = window.CANNON;
  const v3 = a => new Q.Vec3(a[0], a[1], a[2]);
  function mundo() {
    if (W) return W;
    W = new Q.World({ gravity: new Q.Vec3(0, 0, -G), allowSleep: true }); W.broadphase = new Q.SAPBroadphase(W); W.solver.iterations = MOVIL ? 4 : 7;
    W.defaultContactMaterial.friction = 0.55; W.defaultContactMaterial.restitution = 0.16; W.defaultContactMaterial.contactEquationStiffness = 5e6; W.defaultContactMaterial.contactEquationRelaxation = 4;
    W.addBody(new Q.Body({ mass: 0, shape: new Q.Plane(), collisionFilterGroup: PISO, collisionFilterMask: -1 }));
    pie = new Q.Body({ type: Q.Body.KINEMATIC, shape: new Q.Sphere(3.4), collisionFilterGroup: AUTO, collisionFilterMask: GRANDE | CHICO }); pie.allowSleep = false; pie.pie = true; W.addBody(pie);
    return W;
  }
  function apagar() { W = null; cuerpos = []; porPartir = []; autos.clear(); pie = null; }
  // los edificios de alrededor, como cajas: se mide la altura en una grilla de 8 px y se juntan las celdas iguales en rectángulos
  function rodear(o) {
    const D = 8, N = o.d.entorno || 34, x0 = o.x - N * D / 2, y0 = o.y - N * D / 2, h = [], us = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h.push(techo(x0 + (i + 0.5) * D, y0 + (j + 0.5) * D));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, z = h[k]; if (us[k] || !z) continue;
      let w = 1, a = 1; while (i + w < N && h[k + w] === z && !us[k + w]) w++;
      fila: while (j + a < N) { for (let q = 0; q < w; q++) if (h[k + a * N + q] !== z || us[k + a * N + q]) break fila; a++; }
      for (let q = 0; q < a; q++) us.fill(1, k + q * N, k + q * N + w);
      const b = new Q.Body({ mass: 0, shape: new Q.Box(new Q.Vec3(w * D / 2, a * D / 2, z / 2)), collisionFilterGroup: PISO, collisionFilterMask: -1 }); b.position.set(x0 + (i + w / 2) * D, -(y0 + (j + a / 2) * D), z / 2); b.de = o; W.addBody(b);
    }
    if (o.d.zocalo && !o.d.fuga) { const b = new Q.Body({ mass: 0, shape: new Q.Box(new Q.Vec3(9.5, 9.5, 6)), collisionFilterGroup: PISO, collisionFilterMask: -1 }); b.position.set(o.x, -o.y, 6); b.de = o; W.addBody(b); }
  }
  // caja que envuelve a la pieza, algo más chica para que las vecinas no se empujen al separarse
  const m4 = () => new T.Matrix4();
  function caja(p) {
    if (p.caja) return p.caja; if (p.esfera) return p.caja = { forma: new Q.Sphere(p.esfera * 0.94), q: new Q.Quaternion(), masa: p.esfera ** 3 * 0.12 }; const { f, b } = p, V = (a, c) => new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const media = (a, c, d, e) => V(a, c).add(V(d, e)).multiplyScalar(0.5), ex = media(f[0], f[1], f[3], f[2]), ey = media(f[0], f[3], f[1], f[2]), lx = ex.length(), x = ex.clone().normalize(), ly = ey.addScaledVector(x, -ey.dot(x)).length(), y = ey.normalize(), z = x.clone().cross(y);
    const cf = [0, 1, 2].map(k => (f[0][k] + f[1][k] + f[2][k] + f[3][k]) / 4), cb = [0, 1, 2].map(k => (b[0][k] + b[1][k] + b[2][k] + b[3][k]) / 4), lz = Math.abs(V(cb, cf).dot(z));
    const q = new T.Quaternion().setFromRotationMatrix(m4().makeBasis(x, y, z)), md = [lx, ly, lz].map(v => Math.max(0.5, v * 0.44));
    return p.caja = { forma: new Q.Box(v3(md)), q: new Q.Quaternion(q.x, q.y, q.z, q.w), masa: p.masa || Math.max(0.4, lx * ly * lz * 0.02) };
  }
  // ps: [{ p, m (malla), off }]; todas las piezas nacen derechas, por eso la rotación de cada una va en la forma y no en el cuerpo
  function cuerpo(ps, pos, q, vel, giro, vida) {
    const chico = ps.every(e => e.p.zona === 'chico');
    const b = new Q.Body({ mass: ps.reduce((s, e) => s + caja(e.p).masa, 0), position: pos, velocity: vel, angularVelocity: giro, linearDamping: 0.04, angularDamping: 0.12, allowSleep: true, sleepSpeedLimit: 2.2, sleepTimeLimit: 0.5,
      collisionFilterGroup: chico ? CHICO : GRANDE, collisionFilterMask: chico ? PISO | AUTO : PISO | GRANDE | AUTO });
    if (q) b.quaternion.copy(q);
    const entera = ps[0].p.zona === 'arbol' && ps.some(e => e.p.tramo !== ps[0].p.tramo); // agarrada del pie: con las patas de abajo tocando el piso quedaría parada, o se apoyaría despacio sin quebrarse
    for (const e of ps) if ((!e.p.fino && !(entera && e.p.tramo < 3)) || ps.length === 1) { const k = caja(e.p); b.addShape(k.forma, e.off, k.q); } // dentro de un gajo, las varillas no chocan
    if (!b.shapes.length) { const k = caja(ps[0].p); b.addShape(k.forma, ps[0].off, k.q); }
    b.ps = ps; b.nace = X.simT; b.vida = vida; b.rad = b.boundingRadius; b.addEventListener('collide', choque); W.addBody(b); cuerpos.push(b); return b;
  }
  function choque(e) {
    const b = e.target, o = e.body, v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (o.auto && v > 25 && b.mass > 2 && !o.auto.wreck && X.simT > (o.golpeT || 0)) { o.golpeT = X.simT + 0.4; if (b.mio) o.auto.culpa = X.simT; C.damageCar(o.auto, clamp(v * b.mass * 0.02, 4, 70)); }
    if (b.ps.length === 1 && b.ps[0].p.jugo && v > 42 && !b.parte) { b.parte = true; porPartir.push(b); return; } // sandía al piso
    if (v < 22) return;
    if (b.ps.length > 1 && !b.parte && (o.type === Q.Body.STATIC ? v > 34 : o.ps && v > 75 && X.simT - b.nace > 0.5)) { b.parte = true; porPartir.push(b); }
    golpes = Math.max(golpes, v * Math.min(1, b.mass / 6)); b.ruido = o.ps ? b.ruido : v; b.tierra = v > 34;
  }
  function partir(b) {
    if (!cuerpos.includes(b)) return;
    if (b.ps.length === 1) { const p = b.position; for (let i = 0; i < 9; i++) window.ARMAS.trozo(p.x, -p.y, p.z + 0.5, i % 4 ? '#e8304a' : i % 8 ? '#2c6a30' : '#f4f0d8'); X.sfxAt(p.x, -p.y, v => C.sfx.burst(0.09, 0.25 * v, 520)); quitar(b); return; }
    quitar(b, true);
    const c = b.position, w = b.angularVelocity;
    // un gajo grande se parte primero en dos o tres, y esos recién en piezas
    const tramos = new Set(b.ps.map(e => e.p.tramo)), grupos = tramos.size > 1 ? [...tramos].map(t => b.ps.filter(e => e.p.tramo === t)) : b.ps.length > 9 && b.ps[0].p.tramo === undefined ? (() => { const n = 3, a0 = Math.random() * 6.28, l = Array.from({ length: n }, () => []); for (const e of b.ps) l[Math.floor((Math.atan2(e.off.y, e.off.x + 0.01) + a0 + 6.2832) / 6.2832 * n) % n].push(e); return l.filter(g => g.length); })() : b.ps.map(e => [e]);
    for (const g of grupos) {
      const m = new Q.Vec3(); for (const e of g) m.vadd(e.off, m); m.scale(1 / g.length, m);
      const r = b.quaternion.vmult(m), v = b.velocity.vadd(w.cross(r)), l = r.length() || 1;
      v.x = v.x * 0.8 + r.x / l * rnd(4, 26); v.y = v.y * 0.8 + r.y / l * rnd(4, 26); v.z = Math.abs(v.z) * rnd(0.05, 0.3);
      const n = cuerpo(g.map(e => ({ ...e, off: e.off.vsub(m) })), c.vadd(r), b.quaternion, v, new Q.Vec3(w.x + rnd(-3, 3), w.y + rnd(-3, 3), w.z + rnd(-2, 2)), b.vida); n.mio = b.mio; n.roca = b.roca;
    }
  }
  function quitar(b, quedan) { if (b.bisagra) { W.removeConstraint(b.bisagra); b.bisagra = null; } W.removeBody(b); const i = cuerpos.indexOf(b); if (i >= 0) cuerpos.splice(i, 1); if (!quedan) for (const e of b.ps) { scene.remove(e.m); e.m.geometry.dispose(); for (const h of e.m.children) h.geometry.dispose(); } }

  // ---------------------------------------------------------------- romper un objeto. (x, y, z): dónde pegó; (dx, dy): hacia dónde empuja, en el mapa
  function romper(o, x, y, z, dx, dy, mio, auto) { // auto: velocidad del que lo atropelló
    if (o.roto) return; o.roto = true; o.t = 0; o.malla.visible = false; X.solidClear(o.solidos); o.solidos = [];
    mundo(); rodear(o);
    while (cuerpos.length > MAXC * 0.5) quitar(cuerpos[0]); // si ya hay mucho tirado, se va lo más viejo
    const l = Math.hypot(dx, dy) || 1, D = [dx / l, -dy / l], I = [x - o.x, -(y - o.y), clamp(z, 4, o.alto)], base = new Q.Vec3(o.x, -o.y, 0), grupos = new Map(), roca = o.d.ruido === 'hormigon';
    for (const p of o.d.P) {
      if (p.adorno || MOVIL && p.zona === 'chico' && Math.random() < 0.6) continue;
      const m = malla([p], p.c); scene.add(m);
      const d = Math.hypot(p.c[0] - I[0], p.c[1] - I[1], p.c[2] - I[2]), chica = o.alto < 30, suelto = p.zona === 'chico' || chica || d < (o.d.rad || 12) + (p.zona === 'tanque' ? 3 : 0); // lo chico se desarma directo
      const k = suelto ? 's' + grupos.size : p.zona === 'arbol' ? 'a' : p.zona === 'pata' ? 'p' + p.pata : 't' + Math.floor((Math.atan2(p.c[1], p.c[0]) + Math.PI) / 6.2832 * 2.999);
      let g = grupos.get(k); if (!g) grupos.set(k, g = { ps: [], suelto, d, pata: p.zona === 'pata', arbol: p.zona === 'arbol' }); g.ps.push({ p, m });
    }
    for (const g of grupos.values()) {
      const c = [0, 1, 2].map(k => g.ps.reduce((s, e) => s + e.p.c[k], 0) / g.ps.length), R = Math.hypot(c[0], c[1]) || 1, vel = new Q.Vec3(), giro = new Q.Vec3(); for (const e of g.ps) e.off = new Q.Vec3(e.p.c[0] - c[0], e.p.c[1] - c[1], e.p.c[2] - c[2]);
      if (g.suelto) { // lo que agarró la explosión sale volando
        const q = g.ps[0].p; if (auto) { const s = 0.45 + Math.random() * 0.5; vel.set(D[0] * auto * s + rnd(-22, 22), D[1] * auto * s + rnd(-22, 22), rnd(8, 30 + auto * 0.25)); giro.set(rnd(-7, 7), rnd(-7, 7), rnd(-6, 6)); }
        else if (q.zona === 'garrafa') { const a = rnd(0, 6.28), s = rnd(15, 55); vel.set(Math.cos(a) * s, Math.sin(a) * s, rnd(50, 130)); giro.set(rnd(-14, 14), rnd(-14, 14), rnd(-5, 5)); }
        else {
        const f = 1 / (1 + g.d / 14), e = [0, 1, 2].map(k => (c[k] - I[k]) / (g.d || 1)); vel.set(e[0] * 95 * f + D[0] * 55 * f + rnd(-16, 16), e[1] * 95 * f + D[1] * 55 * f + rnd(-16, 16), Math.abs(e[2]) * 50 * f + rnd(5, 45)); giro.set(rnd(-7, 7), rnd(-7, 7), rnd(-5, 5)); }
      } else if (g.arbol) { // cae entera, girando sobre el pie
        const w = 0.42; g.pie = 3; vel.set(D[0] * (c[2] - 3) * w, D[1] * (c[2] - 3) * w, 0); giro.set(-D[1] * w, D[0] * w, 0);
      } else { // las patas caen girando sobre el pie y el tanque se vuelca hacia donde iba el golpe
        const u = g.pata ? [D[0] * 0.6 + c[0] / R * 0.7, D[1] * 0.6 + c[1] / R * 0.7] : [D[0] + c[0] / R * 0.35, D[1] + c[1] / R * 0.35], w = g.pata ? rnd(0.35, 0.7) : rnd(0.5, 0.9), k = g.pata ? c[2] * w : rnd(22, 32);
        vel.set(u[0] * k, u[1] * k, g.pata ? 0 : rnd(2, 12)); giro.set(-u[1] * w, u[0] * w, rnd(-0.3, 0.3));
      }
      const b = cuerpo(g.ps, base.vadd(v3(c)), null, vel, giro, VIDA + rnd(0, 6)); b.mio = mio; b.roca = roca;
      if (g.pie) { b.bisagra = new Q.PointToPointConstraint(b, new Q.Vec3(-c[0], -c[1], g.pie - c[2]), W.bodies[0], new Q.Vec3(o.x, -o.y, g.pie)); W.addConstraint(b.bisagra); } // el pie queda agarrado hasta que se quiebra
    }
    if (o.d.agua) o.agua = { t: 1.5, x: o.x, y: o.y, D };
    const F = window.ARMAS; F.polvo(o.x, o.y, Math.min(o.mira, 70), roca ? 16 : 5, 12); F.polvo(o.x, o.y, 3, roca ? 10 : 6, 16); o.fugas = null;
    for (let i = 0; i < (o.d.papeles || 0) * (MOVIL ? 0.5 : 1); i++) F.papel(o.x + rnd(-9, 9), o.y + rnd(-6, 6), rnd(3, 13), D[0] * (auto || 40) * 0.5, -D[1] * (auto || 40) * 0.5);
    if (o.d.explota) for (let i = 0; i < o.d.explota.veces; i++) mechas.push({ o, t: i ? 0.12 + i * rnd(0.16, 0.34) : 0.05, i, mio });
    const madera = o.d.ruido === 'madera'; X.temblor(o.alto > 45 ? 0.5 : 0.25); X.sfxAt(o.x, o.y, v => { if (madera) { C.sfx.burst(0.35, 0.5 * v, 900); C.sfx.burst(0.12, 0.5 * v, 2400); return; } C.sfx.burst(roca ? 1.6 : 1.1, 0.7 * v, roca ? 260 : 1500); if (!roca) for (const [f, t] of [[196, 0], [147, 120], [110, 300]]) setTimeout(() => C.sfx.blip(f, 0.5, 0.09 * v), t); });
    if (mio) { C.crime(o.alto > 45 ? 2 : 0.7, auto || o.alto <= 45 ? 'danios' : 'explosion'); C.showMsg('¡SE VINO ABAJO ' + o.d.nombre + '!', 2.6); }
  }
  // onda expansiva: daña lo que está entero y empuja lo que ya está roto
  function onda(x, y, z, radio, dano, dx, dy, mio) {
    if (!C) return;
    for (const o of objetos) {
      if (o.roto) continue; const h = Math.hypot(o.x - x, o.y - y), d = Math.max(0, h - o.r); if (d > radio) continue;
      o.vida -= dano * (1 - 0.7 * d / radio); if (o.vida <= 0) romper(o, x, y, z, dx || o.x - x, dy || o.y - y, mio);
      else if (o.d.fuga && dano * (1 - 0.7 * d / radio) > 40) { for (let i = 0; i < 4; i++) chorro(o, x - (dx || 0), y - (dy || 0), 14); if (mio) C.showMsg('LA TORRE CRUJE: UN GOLPE MÁS', 2.2); } // la grande aguanta más de uno
    }
    for (const b of cuerpos) {
      const ex = b.position.x - x, ey = b.position.y + y, ez = b.position.z - z + 4, d = Math.hypot(ex, ey, ez); if (d > radio * 1.3 || b.edad < 0.1) continue;
      const k = (1 - d / (radio * 1.3)) * (b.ps[0].p.tramo !== undefined && b.ps.length > 9 ? 0 : 65) / Math.sqrt(Math.max(1, b.mass * 0.4)) / (d || 1); b.wakeUp(); b.velocity.x += ex * k; b.velocity.y += ey * k; b.velocity.z += Math.abs(ez) * k + 20; b.angularVelocity.x += rnd(-4, 4); b.angularVelocity.y += rnd(-4, 4);
    }
  }

  function chorro(o, x, y, t) { const l = o.fugas = o.fugas || []; if (l.length > 5) l.shift(); l.push({ a: Math.atan2(y - o.y, x - o.x) + rnd(-0.7, 0.7), z: rnd(o.d.agua[0] + 2, o.d.agua[1] - 3), t }); }
  // tiros: lo endeble se gasta a balazos; al tanque le salen chorros
  function bala(x, y, dano) {
    if (!C) return;
    for (const o of objetos) {
      if (o.roto || Math.abs(o.x - x) > o.r + 8 || Math.abs(o.y - y) > o.r + 8) continue;
      if (o.d.agua) { if (o.tipo === 'chapa' || o.d.fuga) { chorro(o, C.player.x, C.player.y, 9); X.sfxAt(x, y, v => C.sfx.blip(rnd(240, 330), 0.25, 0.09 * v)); } return; }
      o.vida -= dano * (o.d.balas || 0); if (o.vida <= 0) romper(o, x, y, 6, o.x - C.player.x, o.y - C.player.y, true); return;
    }
  }
  // un auto que viene fuerte se lo lleva puesto; se mira un paso antes de que lo frene lo sólido
  function atropellar(dt) {
    for (const c of C.cars) {
      if (c.mode === 'ai' || (c.z || 0) > 6) continue; const v = Math.hypot(c.vx || 0, c.vy || 0); if (v < 40) continue;
      for (const o of objetos) {
        if (o.roto || v < o.d.choque || Math.abs(o.x - c.x) > 60 || Math.abs(o.y - c.y) > 60) continue;
        const u = Math.cos(c.a), w = Math.sin(c.a), px = c.x + c.vx * dt * 1.5, py = c.y + c.vy * dt * 1.5;
        const toca = o.d.choca.some(([x, y, r]) => { const dx = o.x + x - px, dy = o.y - y - py, a = Math.max(0, Math.abs(dx * u + dy * w) - c.l / 2), b = Math.max(0, Math.abs(-dx * w + dy * u) - c.w / 2); return Math.hypot(a, b) < r + 2.5; }); if (!toca || (o.x - c.x) * c.vx + (o.y - c.y) * c.vy < 0) continue;
        const mio = c === C.player.car; romper(o, c.x + u * c.l / 2, c.y + w * c.l / 2, 4, c.vx, c.vy, mio, v); if (mio) c.culpa = X.simT; C.damageCar(c, 4 + v * 0.05); c.vx *= o.d.frena; c.vy *= o.d.frena; c.spin = (c.spin || 0) + rnd(-0.8, 0.8); break;
      }
    }
  }
  const mechas = []; // explosiones que faltan de lo que tenía gas o nafta
  function quemar(dt) {
    for (let i = mechas.length - 1; i >= 0; i--) {
      const m = mechas[i], { o } = m, E = o.d.explota; if ((m.t -= dt) > 0) continue; mechas.splice(i, 1);
      const a = rnd(0, 6.28), s = m.i ? rnd(8, 34) : 0, x = o.x + Math.cos(a) * s, y = o.y + Math.sin(a) * s; window.ARMAS.boom(x, y, m.i ? rnd(4, 26) : 6, { r: E.r * (m.i ? 0.6 : 1), dano: E.dano * (m.i ? 0.5 : 1), mio: m.mio });
      if (E.fuego && !m.i) for (let k = 0; k < 4; k++) { const b = k * 1.57 + a; window.ARMAS.prender(o.x + Math.cos(b) * 24, o.y + Math.sin(b) * 24, 0, m.mio); }
    }
  }
  // cajas de edificios que ya no tienen ningún pedazo cerca
  let barreT = 0;
  function barrer() { const viejas = W.bodies.filter(b => b.de && !cuerpos.some(q => Math.abs(q.position.x - b.de.x) < 260 && Math.abs(q.position.y + b.de.y) < 260)); for (const b of viejas) W.removeBody(b); }

  // ---------------------------------------------------------------- cada paso
  const charcos = [];
  function charco(x, y, r) {
    let c = charcos.find(q => q.t <= 0); if (!c) { if (charcos.length > 5) return; c = { m: new T.Mesh(new T.CircleGeometry(1, 22), new T.MeshLambertMaterial({ color: 0x6f9fc4, transparent: true, opacity: 0.5, depthWrite: false })) }; c.m.receiveShadow = true; scene.add(c.m); charcos.push(c); }
    c.t = 40; c.r = r; c.k = 0; c.m.visible = true; c.m.position.set(x, -y, 0.45); c.m.rotation.z = rnd(0, 6);
  }
  function paso(dt) {
    atropellar(dt); quemar(dt);
    for (const o of objetos) {
      if (o.fugas) { for (const f of o.fugas) { f.t -= dt; if (!MOVIL || Math.random() < 0.5) { const u = Math.cos(f.a), v = Math.sin(f.a), k = 20 + f.t * 4; const q = o.d.fuga ? (o.d.fuga + 1) / Math.max(Math.abs(u), Math.abs(v)) : 13; window.ARMAS.gota(o.x + u * q, o.y + v * q, f.z, u * k + rnd(-3, 3), v * k + rnd(-3, 3), rnd(-2, 6)); } } o.fugas = o.fugas.filter(f => f.t > 0); if (!o.fugas.length) o.fugas = null; }
      if (o.agua) { // los litros que tenía adentro
        const a = o.agua, F = window.ARMAS, [z0, z1, r] = o.d.agua; a.t -= dt; const n = (MOVIL ? 3 : 8) * (o.d.caudal || 1) * Math.max(0.2, a.t / 1.5), av = (1.5 - a.t) * 20, baja = 52 * (1.5 - a.t) ** 2;
        for (let k = 0; k < n; k++) { const g = rnd(0, 6.28), q = Math.sqrt(Math.random()) * r; F.gota(a.x + a.D[0] * av + Math.cos(g) * q, a.y - a.D[1] * av + Math.sin(g) * q, Math.max(6, rnd(z0, z1) - baja), Math.cos(g) * 28 + a.D[0] * 26, Math.sin(g) * 28 - a.D[1] * 26, rnd(-40, 14)); }
        if (a.t < 0.7 && !a.ch) { a.ch = true; charco(a.x + a.D[0] * 18, a.y - a.D[1] * 18, o.d.fuga ? 105 : 34); X.sfxAt(a.x, a.y, v => C.sfx.burst(1.3, 0.4 * v, 1100)); }
        if (a.t <= 0) o.agua = null;
      }
      if (!o.roto) continue; o.t += dt;
      if (o.t > REHACE && !X.visible(o.x, o.y, 260) && !cuerpos.length) { o.roto = false; o.vida = o.d.vida; o.malla.visible = true; ocupar(o); }
    }
    for (const c of charcos) if (c.t > 0) { c.t -= dt; c.k = Math.min(1, c.k + dt * 0.7); const s = c.r * (1 - (1 - c.k) ** 2) * Math.min(1, c.t / 12); c.m.scale.set(s, s * 0.8, 1); if (c.t <= 0) c.m.visible = false; }
    if (!W) return;
    // los autos cercanos y el jugador empujan los escombros
    const P = C.player, cerca = new Set(); let cx = 0, cy = 0; for (const b of cuerpos) { cx += b.position.x; cy -= b.position.y; } cx /= cuerpos.length || 1; cy /= cuerpos.length || 1;
    for (const c of C.cars) {
      if (Math.abs(c.x - cx) > 170 || Math.abs(c.y - cy) > 170 || (c.z || 0) > 12 || cerca.size > 11) continue; cerca.add(c);
      let b = autos.get(c); if (!b) { b = new Q.Body({ type: Q.Body.KINEMATIC, shape: new Q.Box(new Q.Vec3(c.l / 2, c.w / 2, 3.6)), collisionFilterGroup: AUTO, collisionFilterMask: GRANDE | CHICO }); b.allowSleep = false; b.auto = c; autos.set(c, b); W.addBody(b); b.ax = c.x; b.ay = c.y; }
      b.position.set(c.x, -c.y, 3.8 + (c.z || 0)); b.quaternion.setFromAxisAngle(new Q.Vec3(0, 0, 1), -c.a); b.velocity.set(clamp((c.x - b.ax) / dt, -260, 260), clamp(-(c.y - b.ay) / dt, -260, 260), 0); b.ax = c.x; b.ay = c.y;
    }
    for (const [c, b] of autos) if (!cerca.has(c)) { W.removeBody(b); autos.delete(c); }
    if (P.car || P.bus || P.dead || (P.z || 0) > 12) pie.position.set(0, 0, -500); else { pie.position.set(P.x, -P.y, 3.6); pie.velocity.set(P.vx || 0, -(P.vy || 0), 0); }
    if ((barreT -= dt) <= 0) { barreT = 2; barrer(); }
    golpes = 0; W.step(1 / 60);
    for (const b of porPartir) partir(b); porPartir.length = 0;
    while (cuerpos.length > MAXC) quitar(cuerpos.find(b => b.ps[0].p.zona === 'chico') || cuerpos[0]);
    for (let i = cuerpos.length - 1; i >= 0; i--) {
      const b = cuerpos[i], p = b.position; b.vida -= dt; b.edad = (b.edad || 0) + dt;
      if (b.tierra) { b.tierra = false; if (Math.random() < 0.35) window.ARMAS.polvo(p.x, -p.y, Math.max(1, p.z - 3), b.roca ? 3 : 1, 5); }
      if (!(p.z > -60) || Math.abs(p.x - cx) > 900) { quitar(b); continue; } // se escapó del mundo
      if (b.vida < 2.5) { // se van hundiendo
        if (b.type !== Q.Body.KINEMATIC) { b.type = Q.Body.KINEMATIC; b.mass = 0; b.updateMassProperties(); b.collisionFilterMask = 0; b.wakeUp(); b.angularVelocity.set(0, 0, 0); b.velocity.set(0, 0, -5); }
        if (b.vida <= 0) quitar(b); continue;
      }
      if (b.sleepState === Q.Body.SLEEPING) continue;
      // lo que cae encima de alguien
      if (b.mass > 2 && p.z < 16 && b.velocity.z < -22) {
        const r2 = (3 + b.rad * 0.8) ** 2; for (const q of C.peds) if (!q.dead && (q.x - p.x) ** 2 + (q.y + p.y) ** 2 < r2) C.killPed(q, b.mio);
        if (!P.car && !P.bus && !P.dead && (P.z || 0) < 8 && (P.x - p.x) ** 2 + (P.y + p.y) ** 2 < r2 && X.simT > (P.golpeT || 0)) { P.golpeT = X.simT + 1; X.herir(clamp(b.mass * 3, 15, 55)); }
      }
    }
    ruidoT -= dt; if (golpes > 24 && ruidoT <= 0) { ruidoT = 0.07; const g = Math.min(1, golpes / 110), roca = cuerpos.some(b => b.roca); X.sfxAt(cx, cy, v => { C.sfx.burst(0.1 + g * 0.3, g * 0.4 * v, roca ? 340 : 1300); if (!roca) C.sfx.blip(rnd(140, 420), 0.12 + g * 0.2, 0.06 * g * v); }); if (golpes > 70) X.temblor(0.12); }
    if (!cuerpos.length) apagar();
  }
  const pT = window.THREE && new THREE.Vector3();
  function luces(XF) { // de noche: reflectores de los carteles, luz de los puestos y la baliza de las antenas
    for (const o of objetos) {
      if (o.roto || !XF.vis(o.x, o.y)) continue; const d = o.d;
      if (d.baliza && XF.K > 0.1 && performance.now() % 1600 < 800) XF.halo(o.x, o.y, d.baliza, 9, XF.red, 0.9 * XF.K);
      if (XF.K <= 0.1) continue; for (const [x, y, z] of d.faros || []) XF.halo(o.x + x, o.y - y, z - 11, 5, XF.led, 0.5 * XF.K); if (d.faros) XF.addLight(o.x, o.y + 10, 0, 90, 1.6, 1.4, 1.1, 0, 1, 0, 1, 24);
      if (d.luz) { XF.halo(o.x + d.luz[0], o.y - d.luz[1], d.luz[2], 7, XF.warm, 0.6 * XF.K); XF.addLight(o.x + d.luz[0], o.y - d.luz[1], 0, 70, 1.8, 1.2, 0.7, 0, 1, 0, 1, 12); }
    }
    const e = XF.K * 0.75; for (const [k, m] of DIB) if (m.nocheK !== e && /^aviso/.test(k)) { m.nocheK = e; if (!m.emissiveMap) { m.emissiveMap = m.map; m.needsUpdate = true; } m.emissive.setScalar(e); }
  }
  function dibujar(XF) {
    luces(XF); // copia las posiciones del motor a las mallas
    for (const b of cuerpos) { if (b.quieto && b.sleepState === Q.Body.SLEEPING) continue; const q = b.quaternion;
      for (const e of b.ps) { e.m.quaternion.set(q.x, q.y, q.z, q.w); pT.set(e.off.x, e.off.y, e.off.z).applyQuaternion(e.m.quaternion); e.m.position.set(b.position.x + pT.x, b.position.y + pT.y, b.position.z + pT.z); }
      b.quieto = b.sleepState === Q.Body.SLEEPING; }
  }
  function boot() {
    C = window.Chipa; X = C.motor; if (!objetos.length) return;
    for (const o of objetos) { for (const [x, y, r] of o.d.chocaFijo || []) X.solidDisco(o.x + x, o.y - y, r); ocupar(o); }
    paso.enDuelo = true; C.hooks.update.push(paso);
  }
  window.DESTRUCCION = { build3d, dibujar, onda, bala, romper, techo, objetos, get cuerpos() { return cuerpos; }, get mundo() { return W; } };
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
