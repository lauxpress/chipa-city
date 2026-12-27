// CHIPA CITY — la Costanera: muro de defensa contra el río, balaustrada, paseo embaldosado, faroles, bancos y escollera.
// No hay coordenadas a mano: el trazado sale del mapa (la avenida y la orilla), así que sirve igual si el mapa crece.
// game.js llama a piso() ni bien descomprime los tiles; render3d.js llama a build3d() para levantar el volumen.
//   paseo alto  = del cordón de la avenida al muro (hasta ANCHO tiles, o hasta casi la orilla si el río está cerca)
//   terreno bajo = del muro al agua: barranca con yuyos y piedras, o playa
(function () {
  'use strict';
  const T = { ROAD: 1, SIDE: 2, GRASS: 3, WATER: 4, SAND: 5, PEAT: 6, PATH: 10, YARD: 11, BRIDGEW: 12, DIRT: 14 };
  const AVENIDA = /^Avenida Costanera/i, ANCHO = 8.5, ORILLA = 1.3, PASO = 2, LEJOS = 34;
  const BAJADAS = [[-27.46113, -58.83366]]; // escaleras obligadas (lat, lon): la boca del túnel
  const C = window.COSTANERA = { muros: [], piedras: [], bajadas: [], sombrillas: [], bancos: [] };
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

  C.piso = function (tileGet, tileSet, W, H, MD) {
    const L = window.LUGARES3D, E = MD.edges, N = MD.nodes, segs = [];
    for (let i = 0; i < E.length; i += 4) if (AVENIDA.test(MD.names[E[i + 3]] || '')) segs.push([N[2 * E[i]], N[2 * E[i] + 1], N[2 * E[i + 1]], N[2 * E[i + 1] + 1]]);
    if (!segs.length) return;
    let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const s of segs) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
    x0 = Math.max(0, Math.floor(x0 - LEJOS)); y0 = Math.max(0, Math.floor(y0 - LEJOS)); x1 = Math.min(W - 1, Math.ceil(x1 + LEJOS)); y1 = Math.min(H - 1, Math.ceil(y1 + LEJOS));
    const w = x1 - x0 + 1, h = y1 - y0 + 1, n = w * h, FAR = 9999, tl = new Uint8Array(n), da = new Int16Array(n).fill(FAR), dw = new Int16Array(n).fill(FAR);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) tl[y * w + x] = tileGet(x + x0, y + y0);
    const wet = t => t === T.WATER || t === T.BRIDGEW, suelo = t => t === T.GRASS || t === T.SAND || t === T.PATH || t === T.YARD || t === T.DIRT || t === T.SIDE;
    for (let k = 0; k < n; k++) if (wet(tl[k])) dw[k] = 0;
    for (const [ax, ay, bx, by] of segs) { // calzada de la avenida: tiles de calle a menos de 4 del eje
      const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
      for (let i = 0; i <= m; i++) { const cx = Math.round(ax + (bx - ax) * i / m) - x0, cy = Math.round(ay + (by - ay) * i / m) - y0;
        for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const X = cx + u, Y = cy + v; if (X >= 0 && Y >= 0 && X < w && Y < h && u * u + v * v <= 17 && tl[Y * w + X] === T.ROAD) da[Y * w + X] = 0; } }
    }
    const chamfer = d => { // distancia en tercios de tile
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + 3); if (y) { v = Math.min(v, d[i - w] + 3); if (x) v = Math.min(v, d[i - w - 1] + 4); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4); } d[i] = v; }
      for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = d[i]; if (!v) continue; if (x < w - 1) v = Math.min(v, d[i + 1] + 3); if (y < h - 1) { v = Math.min(v, d[i + w] + 3); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4); if (x) v = Math.min(v, d[i + w - 1] + 4); } d[i] = v; }
    };
    chamfer(da); chamfer(dw);
    // lado del río: lo que se alcanza desde la orilla sin cruzar calles ni edificios
    const rio = new Uint8Array(n), q = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (dw[k] === 3 && da[k] < LEJOS * 3 && suelo(tl[k])) { rio[k] = 1; q.push(k); } }
    while (q.length) { const k = q.pop(), x = k % w; if (x < 1 || x >= w - 1 || k < w || k >= n - w) continue; for (const j of [k - 1, k + 1, k - w, k + w]) if (!rio[j] && suelo(tl[j]) && da[j] < LEJOS * 3) { rio[j] = 1; q.push(j); } }
    // los lugares armados a mano (adoquín, muelles, edificios) cortan el muro
    const libre = new Uint8Array(n);
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const k = y * w + x; let ok = rio[k] || wet(tl[k]) ? 1 : 0;
      for (let v = -1; v <= 1 && ok; v++) for (let u = -1; u <= 1; u++) { const t = tl[k + v * w + u]; if (t === T.PEAT || t === 0 || t === 8) { ok = 0; break; } } libre[k] = ok; }
    const mano = new Uint8Array(n); for (const z of (L && L.zonas) || []) { // y las zonas calcadas a mano (L.zonas) no se tocan
      const zx = z.map(p => p[0]), zy = z.map(p => p[1]); for (let y = Math.max(y0, Math.floor(Math.min(...zy))); y <= Math.min(y1, Math.max(...zy)); y++) for (let x = Math.max(x0, Math.floor(Math.min(...zx))); x <= Math.min(x1, Math.max(...zx)); x++) {
        let d = 0; for (let k = 0, j = z.length - 1; k < z.length; j = k++) if ((z[j][1] > y) !== (z[k][1] > y) && x < z[j][0] + (y - z[j][1]) / (z[k][1] - z[j][1]) * (z[k][0] - z[j][0])) d ^= 1; if (d) { const k = (y - y0) * w + x - x0; mano[k] = 1; libre[k] = 0; } } }
    // f > 0: paseo alto. El muro es la línea f = 0
    let f = new Float32Array(n); for (let k = 0; k < n; k++) f[k] = Math.max(-4, Math.min(6, Math.min(ANCHO - da[k] / 3, dw[k] / 3 - ORILLA - 0.5)));
    for (let it = 0; it < 3; it++) { const g = f.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; g[k] = (f[k] * 4 + (f[k - 1] + f[k + 1] + f[k - w] + f[k + w]) * 2 + f[k - w - 1] + f[k - w + 1] + f[k + w - 1] + f[k + w + 1]) / 16; } f = g; }
    // pisos
    const set = (k, t) => { tl[k] = t; const y = (k / w) | 0; tileSet(x0 + k - y * w, y + y0, t); };
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x; if (mano[k] || !rio[k] || da[k] > (ANCHO + 1) * 3 && f[k] > 0) continue; const t = tl[k]; if (t === T.SIDE) continue;
      if (f[k] > -0.15) { if (f[k] < 3.1 && t !== T.SAND) set(k, T.SIDE); else if (t === T.PATH) set(k, T.GRASS); }
      else if (t !== T.SAND && libre[k] && dw[k] <= 5 && da[k] < 26 * 3) set(k, T.DIRT);
      if (libre[k] && f[k] < -0.4 && t !== T.SAND && dw[k] <= 6 && da[k] < 26 * 3) for (let i = 0; i < 2; i++) if (hash(x + x0, y + y0, 31 + i) < 0.62) C.piedras.push([x + x0 + hash(x, y, 33 + i) - 0.5, y + y0 + hash(x, y, 35 + i) - 0.5, 0.18 + hash(x, y, 37 + i) * 0.36, hash(x, y, 39 + i)]);
      if (t === T.SAND && f[k] < -1.5 && dw[k] > 9 && (x + x0) % 4 === 0 && (y + y0) % 4 === 0 && hash(x + x0, y + y0, 41) < 0.55) C.sombrillas.push([x + x0 + hash(x, y, 42) - 0.5, y + y0 + hash(x, y, 43) - 0.5]);
    }
    // línea del muro: marching squares y encadenado
    const nxt = new Map(), prv = new Map(), pts = new Map(), key = (a, b) => a < b ? a * n + b : b * n + a;
    const cut = (a, b) => { const k = key(a, b); if (!pts.has(k)) { const t = f[a] / (f[a] - f[b]), ax = a % w, ay = (a / w) | 0, bx = b % w, by = (b / w) | 0; pts.set(k, [ax + (bx - ax) * t + x0, ay + (by - ay) * t + y0]); } return k; };
    for (let y = 1; y < h - 2; y++) for (let x = 1; x < w - 2; x++) {
      const a = y * w + x, Q = [a, a + 1, a + w + 1, a + w]; if (!Q.every(k => libre[k]) || !Q.some(k => rio[k]) || Q.some(k => da[k] > (ANCHO + 3) * 3)) continue;
      const S = Q.map(k => f[k] > 0); let ent = null, sal = null, cn = 0;
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (S[i] !== S[j]) { cn++; if (S[i]) sal = cut(Q[i], Q[j]); else ent = cut(Q[i], Q[j]); } }
      if (cn === 2) { nxt.set(sal, ent); prv.set(ent, sal); } // recorriendo sal -> ent, el lado del paseo queda siempre a la misma mano
    }
    const done = new Set(), lineas = [], lado = (x, y) => { const X = Math.round(x) - x0, Y = Math.round(y) - y0; return X < 0 || Y < 0 || X >= w || Y >= h ? 0 : f[Y * w + X]; };
    for (const k0 of nxt.keys()) { if (done.has(k0)) continue; let k = k0; while (prv.has(k) && prv.get(k) !== k0) k = prv.get(k); const l = []; while (k !== undefined && !done.has(k)) { done.add(k); l.push(pts.get(k)); k = nxt.get(k); } if (l.length > 9) lineas.push(l); }
    const [S0, W0, N0, E0] = MD.bbox, mx = Math.cos((MD.lat0 || (S0 + N0) / 2) * Math.PI / 180) * 111320, baj = BAJADAS.map(([la, lo]) => [(lo - W0) * mx / MD.tileMeters, (N0 - la) * 110574 / MD.tileMeters]);
    for (const d of (L && L.defensas) || []) d.linea = d.R, lineas.push(d.linea); // muros con trazado propio: { R: polilínea, dentro: punto del lado del paseo }
    for (let l of lineas) {
      const propia = ((L && L.defensas) || []).find(d => d.linea === l);
      for (let it = 0; it < (propia ? 1 : 12); it++) l = l.map((p, i) => i && i < l.length - 1 ? [(l[i - 1][0] + 2 * p[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * p[1] + l[i + 1][1]) / 4] : p);
      let len = 0; const cum = [0]; for (let i = 1; i < l.length; i++) cum.push(len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); if (len < 8) continue;
      const m = Math.max(2, Math.round(len / PASO)), R = []; for (let k = 0, i = 1; k <= m; k++) { const s = len * k / m; while (i < l.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); R.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]); }
      // afuera (hacia el río): el lado donde f baja
      let v = 0; for (let k = 0; k < m; k++) { const a = R[k], b = R[k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; v += lado(cx - nx * 1.5, cy - ny * 1.5) - lado(cx + nx * 1.5, cy + ny * 1.5); }
      if (propia) { const i = m >> 2, a = R[i], b = R[i + 1]; v = (b[1] - a[1]) * (propia.dentro[0] - a[0]) - (b[0] - a[0]) * (propia.dentro[1] - a[1]); }
      const sg = v >= 0 ? 1 : -1, gaps = new Set(); let last = -14;
      const D = k => { const X = Math.round(R[k][0]) - x0, Y = Math.round(R[k][1]) - y0; return dw[Y * w + X] / 3; };
      for (let k = 2; k < m - 2; k++) { // escaleras: donde abajo hay lugar para caminar, cada ~65 m, y en las obligadas
        const ob = baj.some(b => Math.hypot(b[0] - R[k][0], b[1] - R[k][1]) < 9) && k - last > 5; if (ob || (!propia && k - last >= 28 && D(k) > 3.4)) { gaps.add(k); last = k; }
      }
      const muro = { R, sg, gaps }; C.muros.push(muro);
      let run = [R[0]]; const flush = () => { if (run.length > 1 && L) L.walls.push(run); };
      for (let k = 0; k < m; k++) if (gaps.has(k)) { flush(); run = [R[k + 1]]; } else run.push(R[k + 1]); flush();
      for (let k = 4; k < m - 1; k += 9) { const a = R[k], b = R[k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * sg, ny = (b[0] - a[0]) / d * sg; if (L && !gaps.has(k) && !gaps.has(k - 1)) L.globos.push([a[0] - nx * 0.75, a[1] - ny * 0.75]); if (!gaps.has(k + 4) && k + 5 < m) { const p = R[k + 4]; C.bancos.push([p[0] - nx * 1.7, p[1] - ny * 1.7, (b[0] - a[0]) / d, (b[1] - a[1]) / d]); } }
    }
  };
  // el muro no deja crecer árboles encima
  C.cerca = (() => { let G = null; return (tx, ty) => { if (!G) { G = new Set(); for (const m of C.muros) for (const p of m.R) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) G.add((Math.round(p[1]) + v) * 16384 + Math.round(p[0]) + u); } return G.has(Math.round(ty) * 16384 + Math.round(tx)); }; })();

  C.build3d = function (A) {
    const { TS, Geo, rgb, mul, quad4, obox, prism8, pyramid } = A, X = t => (t + 0.5) * TS, cells = new Map();
    const at = (x, y) => { const k = Math.floor(y / 900) * 4096 + Math.floor(x / 900); let g = cells.get(k); if (!g) cells.set(k, g = Geo()); return g; };
    const brick = rgb('#8f5a48'), stone = rgb('#a99f8d'), crema = rgb('#c9c3b4'), cremaD = rgb('#a49e90'), pied = [rgb('#7f766a'), rgb('#958a7a'), rgb('#6d655c'), rgb('#8d6a58')], wood = rgb('#7a5236'), iron = rgb('#3a3d44'), paja = rgb('#b8935a');
    for (const { R, sg, gaps } of C.muros) for (let k = 0; k + 1 < R.length; k++) {
      const ax = X(R[k][0]), ay = X(R[k][1]), bx = X(R[k + 1][0]), by = X(R[k + 1][1]), l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l, nx = -uy * sg, ny = ux * sg, cx = (ax + bx) / 2, cy = (ay + by) / 2, g = at(cx, cy);
      const P = (e, o, z) => [(e ? bx : ax) + nx * o, (e ? by : ay) + ny * o, z];
      if (gaps.has(k)) { // escalera hacia el río, con dos pilares
        for (let s = 0; s < 5; s++) obox(g, cx + nx * (2 + s * 3.2), cy + ny * (2 + s * 3.2), ux, uy, l / 2 - 1, 1.6, 0, 4 - s * 0.8, mul(stone, 1.12 - s * 0.05), mul(stone, 0.7));
        for (const e of [0, 1]) { const q = P(e, 0, 0); obox(g, q[0], q[1], ux, uy, 2.2, 2.2, 0, 9, crema, cremaD); prism8(g, q[0], q[1], 2, 9, 11.4, crema, cremaD); }
        continue;
      }
      const t = 0.94 + 0.12 * hash(cx, cy, 5); // paramento en talud: dos hiladas de ladrillo y piedra y el pie de hormigón
      quad4(g, P(0, 1.6, 2.4), P(1, 1.6, 2.4), P(1, 5.4, 1.5), P(0, 5.4, 1.5), mul(brick, t)); quad4(g, P(0, 5.4, 1.5), P(1, 5.4, 1.5), P(1, 9.6, 0.5), P(0, 9.6, 0.5), mul(brick, t * 0.86)); quad4(g, P(0, 9.6, 0.5), P(1, 9.6, 0.5), P(1, 12, 0.05), P(0, 12, 0.05), mul(stone, t * 0.9));
      obox(g, cx, cy, ux, uy, l / 2 + 0.4, 1.9, 0, 2.5, stone, mul(stone, 0.72));        // coronamiento
      obox(g, cx, cy, ux, uy, l / 2, 0.95, 6.2, 7.2, crema, cremaD);                       // pasamanos
      obox(g, ax, ay, ux, uy, 1.7, 1.7, 0, 8, crema, cremaD); obox(g, ax, ay, ux, uy, 2.1, 2.1, 8, 8.8, crema, cremaD); // pilar
      for (let i = 1; i < 6; i++) obox(g, ax + ux * l * i / 6, ay + uy * l * i / 6, ux, uy, 0.62, 0.62, 2.5, 6.2, crema, cremaD); // balaustres
    }
    for (const [x, y, r, s] of C.piedras) { const px = X(x), py = X(y), R = r * TS, a = s * 6.28; const c = pied[Math.floor(s * 4)]; obox(at(px, py), px, py, Math.cos(a), Math.sin(a), R, R * (0.6 + s * 0.35), 0, 1 + R * 0.55, mul(c, 1.05), mul(c, 0.72)); }
    for (const [x, y, ux, uy] of C.bancos) { const px = X(x), py = X(y), g = at(px, py); obox(g, px, py, ux, uy, 5, 1.4, 1.6, 2.2, wood, mul(wood, 0.8)); for (const s of [-1, 1]) obox(g, px + ux * 4 * s, py + uy * 4 * s, ux, uy, 0.5, 1.4, 0, 1.6, iron, iron); }
    for (const [x, y] of C.sombrillas) { const px = X(x), py = X(y), g = at(px, py); obox(g, px, py, 1, 0, 0.5, 0.5, 0, 8, wood, mul(wood, 0.8)); prism8(g, px, py, 7.4, 6.2, 7, mul(paja, 0.9), mul(paja, 0.6)); prism8(g, px, py, 4.6, 7, 8.2, paja, mul(paja, 0.75)); prism8(g, px, py, 1.8, 8.2, 9.2, mul(paja, 1.1), paja); }
    return [...cells.values()].filter(g => g.pos.length);
  };
})();
