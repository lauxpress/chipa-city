// CHIPA CITY — zonas que salen de los datos del mapa: medias sombras de los playones, el aeropuerto y el corsódromo.
// Se carga después de lugares.js y antes de game.js. ground() pinta el piso de cada chunk, build3d() levanta el volumen una
// sola vez, frame() prende las luces y mapa() dibuja la pista en el minimapa. Volar está en avion.js; el desfile, en corsos.js.
(function () {
  'use strict';
  const MD = window.MAPDATA, TS = 12, X = v => (v + 0.5) * TS, [DX, DY] = MD.despl || [0, 0], N = (x, y, ...r) => [x + DX, y + DY - 909, ...r]; // N: tiles medidos con despl = [0, 909]
  const Z = window.ZONAS = {};

  // Media sombra: parantes de caño con brazo, y paños de tela tensada que cuelgan un poco en el medio.
  // Un estacionamiento techado no es un edificio: se ve el auto de costado y se camina por abajo.
  function mediaSombra(A, g, q) {
    const { obox, quad4, rgb, mul } = A, P = [0, 2, 4, 6].map(i => [X(q[i]), X(q[i + 1])]);
    const L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), B = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
    if (L < 6 || B < 6) return;
    const ux = (P[1][0] - P[0][0]) / L, uy = (P[1][1] - P[0][1]) / L, vx = (P[2][0] - P[1][0]) / B, vy = (P[2][1] - P[1][1]) / B;
    const at = (s, t) => [P[0][0] + ux * s + vx * t, P[0][1] + uy * s + vy * t];
    const HI = 14.5, LO = 12.2, steel = rgb('#c9ccd0'), tela = [rgb('#4f6b58'), rgb('#587563')];
    const n = Math.max(1, Math.round(L / 30)), m = B > 42 ? 2 : 1, dl = L / n, db = B / m;   // un paño cada dos cocheras
    for (let j = 0; j < m; j++) {
      const t0 = j * db + 0.8, t1 = (j + 1) * db - 0.8, tm = (t0 + t1) / 2;
      for (let i = 0; i <= n; i++) {
        const c = at(i * dl, tm); obox(g, c[0], c[1], ux, uy, 0.55, 0.55, 0, HI, steel, mul(steel, 0.8));   // parante central
        obox(g, c[0], c[1], vx, vy, (t1 - t0) / 2, 0.4, HI - 1, HI - 0.3, steel, mul(steel, 0.75));             // travesaño
      }
      for (let i = 0; i < n; i++) {
        const s0 = i * dl + 0.5, s1 = (i + 1) * dl - 0.5, sm = (s0 + s1) / 2, col = tela[i % 2];
        for (const [ta, tb, za, zb, k] of [[t0, tm, LO, HI, 1], [tm, t1, HI, LO, 0.86]]) {                       // dos aguas
          const f = (s, t, z) => { const p = at(s, t); return [p[0], p[1], z]; };
          quad4(g, f(s0, ta, za), f(sm, ta, za - 0.9), f(sm, tb, zb - 0.9), f(s0, tb, zb), mul(col, k));
          quad4(g, f(sm, ta, za - 0.9), f(s1, ta, za), f(s1, tb, zb), f(sm, tb, zb - 0.9), mul(col, k * 0.94));
        }
      }
    }
  }

  // ================================================================ aeropuerto
  const AE = MD.aeropuerto || {}, pares = q => { const r = []; for (let i = 0; i + 1 < (q || []).length; i += 2) r.push([X(q[i]), X(q[i + 1])]); return r; };
  const caja = P => P.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  const L = window.LUGARES3D, LM = window.LANDMARKS || {}, M = v => v * TS / (MD.tileMeters || 2.25);
  if (AE.pista && AE.pista.length) {
    // la pista real tiene 2 km casi rectos: se usa la recta entre cabeceras (02 al sur, 20 al norte)
    const P = pares(AE.pista), a = P[0], b = P[P.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    Z.pista = { ax: a[0], ay: a[1], bx: b[0], by: b[1], l, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, w: M(22.5) };
    Z.rodajes = (AE.rodajes || []).map(q => { const p = pares(q); return { p, b: caja(p) }; });
    Z.plataforma = (AE.plataforma || []).map(q => { const p = pares(q); return { p, b: caja(p) }; });
    Z.puestos = { avion: [N(4961, 741, Math.PI), N(4961.6, 732, Math.PI), N(4962.4, 723, Math.PI)], jet: [N(4999, 736, Math.PI + 0.12)] };
    Z.torre = N(5004.6, 763.6); Z.manga = N(4943, 700);
    if (L) {
      LM['Aeropuerto Piragine Niveyro'] = { height: 9, storey: 4.5, wall: '#e8ecee', trim: '#2a5a8a', style: 'vidrio', roof: { shape: 'flat', color: '#c4ccd2' }, parapet: '#2a5a8a', equipos: true };
      LM['Hangar del aeropuerto'] = { height: 9, storey: 9, wall: '#aeb8be', trim: '#d8b03c', style: 'paneles', roof: { shape: 'gable', color: '#7f8f9c', rise: 14, tex: 'chapa' } };
      L.names.push(N(4978, 765, 'Aeropuerto Piragine Niveyro', 14), N(4946, 753, 'Hangar del aeropuerto', 8), N(4994, 692, 'Hangar del aeropuerto ', 8));
      LM['Hangar del aeropuerto '] = LM['Hangar del aeropuerto'];
      L.round.push([...Z.torre, 0.9]);
      L.carteles.push({ x: 4978 + DX, y: 774.6 + DY - 909, a: 0.1, w: 150, z: 37, h: 15, t: 'AEROPUERTO DE CORRIENTES', bg: '#1d3f66', fg: '#ffffff' });
    }
  }
  const linea = (g, p, ox, oy) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0] - ox, q[1] - oy) : g.moveTo(q[0] - ox, q[1] - oy)); };
  function pisoAeropuerto(g, ox, oy, size) {
    const R = Z.pista, toca = (b, m) => b[2] + m > ox && b[0] - m < ox + size && b[3] + m > oy && b[1] - m < oy + size;
    if (!toca([Math.min(R.ax, R.bx), Math.min(R.ay, R.by), (5110 + DX) * TS, Math.max(R.ay, R.by)], 200)) return;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const q of Z.plataforma) if (toca(q.b, 10)) { // hormigón en paños
      linea(g, q.p, ox, oy); g.closePath(); g.fillStyle = '#a3a5a4'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(60,62,64,.35)'; g.lineWidth = 0.8; g.beginPath();
      for (let x = Math.floor(ox / 40) * 40; x < ox + size + 40; x += 40) { g.moveTo(x - ox, 0); g.lineTo(x - ox, size); } for (let y = Math.floor(oy / 40) * 40; y < oy + size + 40; y += 40) { g.moveTo(0, y - oy); g.lineTo(size, y - oy); } g.stroke(); g.restore();
    }
    for (const [w, c] of [[M(24), '#8f9088'], [M(18), '#55565a']]) for (const q of Z.rodajes) if (toca(q.b, 90)) { linea(g, q.p, ox, oy); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    // pista: banquina, asfalto, bordes blancos, eje, umbrales y zona de toque
    g.save(); g.translate(R.ax - ox, R.ay - oy); g.rotate(Math.atan2(R.uy, R.ux));
    const x0 = Math.max(-60, (ox + size / 2 - R.ax) * R.ux + (oy + size / 2 - R.ay) * R.uy - size), x1 = Math.min(R.l + 60, x0 + 2 * size), ver = (a, b) => b > x0 && a < x1;
    if (x1 > x0) {
      const w = R.w, box = (a, b, y, h, c) => { if (ver(a, b)) { const u = Math.max(a, x0), v = Math.min(b, x1); g.fillStyle = c; g.fillRect(u, y, v - u, h); } };
      box(-60, R.l + 60, -w - 14, 2 * w + 28, '#8a8b84'); box(-60, R.l + 60, -w, 2 * w, '#404247');
      box(300, 1500, -30, 60, 'rgba(18,18,20,.28)'); box(R.l - 1500, R.l - 300, -30, 60, 'rgba(18,18,20,.28)'); // caucho de los aterrizajes
      const bl = '#eeeee6'; box(0, R.l, -w + 5, 3, bl); box(0, R.l, w - 8, 3, bl);
      for (let k = 420; k < R.l - 420; k += 260) box(k, k + 160, -1.6, 3.2, bl);
      for (const s of [0, 1]) { const f = (a, b) => s ? [R.l - b, R.l - a] : [a, b];
        for (let i = 0; i < 6; i++) for (const m of [-1, 1]) box(...f(30, 190), m > 0 ? 18 + i * 15.5 : -18 - i * 15.5 - 9, 9, bl);
        for (const m of [-1, 1]) box(...f(1300, 1540), m > 0 ? 40 : -64, 24, bl);
        const c = s ? R.l - 270 : 270; if (ver(c - 60, c + 60)) { g.save(); g.translate(c, 0); g.rotate(s ? -Math.PI / 2 : Math.PI / 2); g.fillStyle = bl; g.font = '900 84px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s ? '20' : '02', 0, 4); g.restore(); }
      }
    }
    g.restore();
    g.strokeStyle = '#e8c22e'; g.lineWidth = 1.8; for (const q of Z.rodajes) if (toca(q.b, 20)) { linea(g, q.p, ox, oy); g.stroke(); }
    for (const k in Z.puestos) for (const [x, y, a] of Z.puestos[k]) { const l = k === 'jet' ? 110 : 34, px = X(x) - ox, py = X(y) - oy; g.beginPath(); g.moveTo(px - Math.cos(a) * l * 0.4, py - Math.sin(a) * l * 0.4); g.lineTo(px + Math.cos(a) * l * 1.3, py + Math.sin(a) * l * 1.3); g.stroke(); }
    g.restore();
  }
  function aeropuerto3d(A, g) {
    const { obox, prism8, rgb, mul, quad4 } = A, w = rgb('#f0f2f2'), az = rgb('#2a5a8a'), vid = rgb('#2f4a60');
    { const [tx, ty] = Z.torre, x = X(tx), y = X(ty); // torre de control
      prism8(g, x, y, 9, 0, 74, w, mul(w, 0.94)); prism8(g, x, y, 9.4, 40, 44, az, az); prism8(g, x, y, 15, 74, 77, w, w); prism8(g, x, y, 13.4, 77, 88, vid, vid); prism8(g, x, y, 16, 88, 91, w, w); prism8(g, x, y, 0.8, 91, 108, rgb('#c83a2a'), rgb('#c83a2a')); }
    { const [tx, ty] = Z.manga, x = X(tx), y = X(ty); obox(g, x, y, 1, 0, 0.7, 0.7, 0, 32, w, w); // manga de viento
      for (let i = 0; i < 5; i++) { const c = i % 2 ? w : rgb('#e8602a'), r = 3.6 - i * 0.45, u = 0.8, v = 0.6; obox(g, x + u * (4 + i * 6), y + v * (4 + i * 6), u, v, 3, r, 29 - i * 0.8 - r, 29 - i * 0.8 + r, c, mul(c, 0.85)); } }
    // cerco perimetral del lado de la terminal y luces de borde de pista (balizas)
    const R = Z.pista; for (let k = 0; k <= R.l; k += 320) for (const s of [-1, 1]) prism8(g, R.ax + R.ux * k - R.uy * s * (R.w + 9), R.ay + R.uy * k + R.ux * s * (R.w + 9), 1.1, 0, 2.6, rgb('#fff6d0'), rgb('#d8b03c'));
  }

  // ================================================================ corsódromo Nolo Alías
  // La pista sale de OpenStreetMap: 640 m rectos. A los costados, tribunas y palcos; en el sur, el portal.
  const CO = MD.corsodromo || {};
  if (CO.eje) {
    const [a, b, c, d] = CO.eje.map(X), l = Math.hypot(c - a, d - b);
    Z.corso = { ax: a, ay: b, bx: c, by: d, l, ux: (c - a) / l, uy: (d - b) / l, w: M(6.5), at(s, t) { return [this.ax + this.ux * s - this.uy * t, this.ay + this.uy * s + this.ux * t]; } };
    const C = Z.corso; C.filas = 5; C.t0 = C.w + 9; C.paso = 8; C.hueco = 420; // un pasillo para la gente cada 420 px
    C.tramos = []; for (let s = 150; s + 200 < l; s += C.hueco) C.tramos.push([s, Math.min(s + C.hueco - 60, l - 60)]);
    if (L) for (const [s0, s1] of C.tramos) for (const m of [-1, 1]) for (const t of [C.t0, C.t0 + C.filas * C.paso]) { // la tribuna choca
      const p = C.at(s0, m * t), q = C.at(s1, m * t); L.walls.push([[p[0] / TS - 0.5, p[1] / TS - 0.5], [q[0] / TS - 0.5, q[1] / TS - 0.5]]); }
  }
  const GAL = ['#d8343a', '#2f9a55', '#e0a020', '#7a4ac0', '#2a7ac0'];
  function pisoCorso(g, ox, oy, size) {
    const C = Z.corso, m = 160; if (Math.max(C.ax, C.bx) + m < ox || Math.min(C.ax, C.bx) - m > ox + size || Math.max(C.ay, C.by) + m < oy || Math.min(C.ay, C.by) - m > oy + size) return;
    g.save(); g.translate(C.ax - ox, C.ay - oy); g.rotate(Math.atan2(C.uy, C.ux));
    const e = C.t0 + C.filas * C.paso + 22; g.fillStyle = '#b9b3a6'; g.fillRect(-30, -e, C.l + 60, 2 * e);          // veredón
    g.fillStyle = '#c9c4b8'; g.fillRect(-60, -C.w - 5, C.l + 120, 2 * C.w + 10); g.fillStyle = '#54545a'; g.fillRect(-60, -C.w, C.l + 120, 2 * C.w);
    const col = ['#e8343a', '#f4c020', '#2fa05a', '#2a7ad0', '#b04ad0'];                                              // guarda de colores en los bordes
    for (let k = 0; k * 12 < C.l; k++) { g.fillStyle = col[k % 5]; g.fillRect(k * 12, -C.w + 1.5, 9, 3); g.fillRect(k * 12, C.w - 4.5, 9, 3); }
    g.fillStyle = '#f0f0e8'; for (const s of [6, C.l - 10]) g.fillRect(s, -C.w, 4, 2 * C.w);
    g.restore();
  }
  function corso3d(A, geo) {
    const { obox, prism8, quad4, rgb, mul } = A, C = Z.corso, hor = rgb('#c4c2ba'), gris = rgb('#8a8f96'), out = [];
    const asientos = ['#d8343a', '#f4c020', '#2a7ad0', '#2f9a55', '#e87a20'].map(rgb);
    C.tramos.forEach(([s0, s1], i) => {
      const g = geo(); out.push(g);
      for (const m of [-1, 1]) {
        const palco = i % 3 === 1, h = palco ? 3.2 : 4.4, ls = (s1 - s0) / 2;
        for (let f = 0; f < C.filas; f++) { const [x, y] = C.at((s0 + s1) / 2, m * (C.t0 + (f + 0.5) * C.paso)); obox(g, x, y, C.ux, C.uy, ls, C.paso / 2, 0, (f + 1) * h, hor, mul(hor, 0.78));
          for (let k = 0; k < 6; k++) { const s = s0 + (k + 0.5) * (s1 - s0) / 6, [px, py] = C.at(s, m * (C.t0 + (f + 0.68) * C.paso)); obox(g, px, py, C.ux, C.uy, ls / 6 - 3, 1.5, (f + 1) * h, (f + 1) * h + 1.1, asientos[(k + i + f) % 5], mul(asientos[(k + i + f) % 5], 0.8)); } }
        { const [x, y] = C.at((s0 + s1) / 2, m * (C.t0 - 2)); obox(g, x, y, C.ux, C.uy, ls, 0.5, 0, 6, gris, gris); }        // baranda
        if (palco) { // palcos techados
          const t = C.t0 + C.filas * C.paso, c = asientos[i % 5]; for (let k = 0; k <= 6; k++) for (const q of [C.t0 + 1, t]) { const [x, y] = C.at(s0 + (s1 - s0) * k / 6, m * q); obox(g, x, y, 1, 0, 0.6, 0.6, 0, 32, gris, gris); }
          const P = (s, q, z) => [...C.at(s, m * q), z]; for (let k = 0; k < 6; k++) { const a = s0 + (s1 - s0) * k / 6, b = s0 + (s1 - s0) * (k + 1) / 6; quad4(g, P(a, C.t0 - 3, 32), P(b, C.t0 - 3, 32), P(b, t + 4, 35), P(a, t + 4, 35), k % 2 ? rgb('#f2f0ea') : c); }
        }
      }
    });
    const g = geo(); out.push(g); C.torres = [];                                                                           // torres de luz con parlantes
    for (let s = 120; s < C.l; s += C.hueco) for (const m of [-1, 1]) { const [x, y] = C.at(s, m * (C.t0 + 6)); C.torres.push([x, y, 58, -C.uy * -m, C.ux * -m]); obox(g, x, y, C.ux, C.uy, 1.4, 1.4, 0, 58, gris, mul(gris, 0.8)); obox(g, x, y, C.ux, C.uy, 9, 1.4, 54, 62, rgb('#f8f4e0'), rgb('#6a6e76')); obox(g, x, y, C.ux, C.uy, 3.6, 3, 24, 36, rgb('#26262c'), rgb('#1c1c22')); }
    for (const [s, h] of [[-26, 62], [C.l + 26, 62]]) {                                                                    // los dos portales, con máscara y plumas
      const ro = rgb('#d8343a'), am = rgb('#f4c020'), az = rgb('#2a7ad0'), ver = rgb('#2f9a55'), vi = rgb('#8a3cc0');
      for (const m of [-1, 1]) { const [x, y] = C.at(s, m * (C.w + 8)); obox(g, x, y, C.ux, C.uy, 5, 5, 0, h, ro, mul(ro, 0.85)); for (let k = 0; k < 5; k++) { const c = [am, az, ver, vi, ro][k]; obox(g, x - C.uy * m * k * 1.8, y + C.ux * m * k * 1.8, C.ux, C.uy, 1, 1.2, h, h + 24 - k * 3.4, c, mul(c, 0.85)); } }
      const [x, y] = C.at(s, 0); obox(g, x, y, C.ux, C.uy, 3, C.w + 8, h - 14, h, am, mul(am, 0.85));
    }
    CO.galpones.forEach(([n, tx, ty], i) => { const x = X(tx), y = X(ty), c = rgb(GAL[i % 5]); obox(g, x, y, C.ux, C.uy, 40, 1, 30, 40, c, c); });
    return out;
  }
  if (L && CO.eje) { const C = Z.corso, a = Math.atan2(C.ux, -C.uy); // carteles de frente a la cámara (que mira desde el sur)
    for (const s of [-26, C.l + 26]) { const [x, y] = C.at(s, 0); L.carteles.push({ x: x / TS - 0.5, y: y / TS - 0.2, a: a > Math.PI / 2 || a < -Math.PI / 2 ? a + Math.PI : a, w: 84, z: 50, h: 15, t: 'CORSOS CORRENTINOS', bg: '#7a1f8a', fg: '#ffe040' }); } }

  // ================================================================ ganchos
  Z.ground = function (g, cxp, cyp, size) { if (Z.pista) pisoAeropuerto(g, cxp, cyp, size); if (Z.corso) pisoCorso(g, cxp, cyp, size); };
  // ¿ese punto es pista, rodaje o corsódromo? (ahí no crecen árboles)
  Z.ocupa = function (x, y) {
    const cerca = (R, m, e) => { const s = (x - R.ax) * R.ux + (y - R.ay) * R.uy; return s > -e && s < R.l + e && Math.abs(-(x - R.ax) * R.uy + (y - R.ay) * R.ux) < m; };
    if (Z.corso && cerca(Z.corso, Z.corso.t0 + Z.corso.filas * Z.corso.paso + 26, 50)) return true;
    if (!Z.pista || x < (4600 + DX) * TS || x > (5100 + DX) * TS || y > (1200 + DY - 909) * TS) return false;
    if (cerca(Z.pista, Z.pista.w + 60, 200)) return true;
    for (const q of Z.rodajes) { if (x < q.b[0] - 90 || x > q.b[2] + 90 || y < q.b[1] - 90 || y > q.b[3] + 90) continue;
      for (let i = 0; i + 1 < q.p.length; i++) { const [a, b] = q.p[i], dx = q.p[i + 1][0] - a, dy = q.p[i + 1][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); if ((x - a - dx * t) ** 2 + (y - b - dy * t) ** 2 < 80 * 80) return true; } }
    return false;
  };
  // la pista en el minimapa y en el mapa grande: k = píxeles por tile, (x0, y0) = tile de la esquina
  Z.mapa = function (g, x0, y0, k) {
    const f = v => v / TS - 0.5; g.save(); g.scale(k, k); g.translate(-x0, -y0); g.lineCap = 'butt';
    if (Z.pista) { const R = Z.pista; g.strokeStyle = '#8a8a96'; g.lineWidth = Math.max(5, 1 / k); for (const q of Z.rodajes) { g.beginPath(); q.p.forEach((p, i) => i ? g.lineTo(f(p[0]), f(p[1])) : g.moveTo(f(p[0]), f(p[1]))); g.stroke(); }
      g.strokeStyle = '#33343c'; g.lineWidth = Math.max(18, 2 / k); g.beginPath(); g.moveTo(f(R.ax), f(R.ay)); g.lineTo(f(R.bx), f(R.by)); g.stroke(); g.strokeStyle = '#e8e8e0'; g.lineWidth = Math.max(1.4, 0.5 / k); g.setLineDash([14, 9]); g.stroke(); g.setLineDash([]); }
    if (Z.corso) { const C = Z.corso; for (const [w, c] of [[18, '#d8343a'], [6, '#f4c020']]) { g.strokeStyle = c; g.lineWidth = Math.max(w, 1 / k); g.beginPath(); g.moveTo(f(C.ax), f(C.ay)); g.lineTo(f(C.bx), f(C.by)); g.stroke(); } }
    g.restore();
  };
  // de noche: balizas de la pista, torre y reflectores del corso. F: { halo, addLight, K, warm, led, red, vis }
  Z.frame = function (F) {
    if (F.K < 0.1) return; const R = Z.pista, C = Z.corso;
    if (R) for (let k = 0; k <= R.l; k += 160) for (const s of [-1, 1]) { const x = R.ax + R.ux * k - R.uy * s * (R.w + 9), y = R.ay + R.uy * k + R.ux * s * (R.w + 9); if (F.vis(x, y)) F.halo(x, y, 3, 7, k < 80 || k > R.l - 80 ? F.red : F.led, 0.9 * F.K); }
    if (R) { const x = X(Z.torre[0]), y = X(Z.torre[1]); if (F.vis(x, y)) F.halo(x, y, 108, 9, F.red, 0.9 * F.K); }
    if (C && C.torres) for (const [x, y, z, dx, dy] of C.torres) if (F.vis(x, y)) { F.halo(x, y, z, 12, F.led, 0.8 * F.K); F.addLight(x + dx * 30, y + dy * 30, 0, 190, 2.1, 1.95, 1.6, 0, 1, 0, 1, z); }
  };

  // A: { TS, Geo, rgb, mul, quad4, obox, prism8, pyramid }. Devuelve una malla por zona, para que la cámara descarte lo que no ve.
  Z.build3d = function (A) {
    const out = [], grupos = new Map();
    for (const q of (MD.props && MD.props.shades) || []) {
      const k = Math.floor(q[0] / 128) + ',' + Math.floor(q[1] / 128); if (!grupos.has(k)) grupos.set(k, A.Geo());
      mediaSombra(A, grupos.get(k), q);
    }
    for (const g of grupos.values()) if (g.pos.length) out.push(g);
    if (Z.pista) { const g = A.Geo(); aeropuerto3d(A, g); out.push(g); }
    if (Z.corso) out.push(...corso3d(A, A.Geo));
    return out;
  };
})();
