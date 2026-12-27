// CHIPA CITY — la Ruta 12 camino a Santa Ana: la mano izquierda habilitada (la usa el tránsito en los dos sentidos) y, a la derecha,
// la calzada nueva a medio terminar: tosca, paños de hormigón sueltos, pozos con agua, conos y máquinas paradas.
// El eje sale de build_map.py (MAPDATA.obra12). Se cuelga de PLAZAS como entradas.js; los pozos sacuden al auto con hooks.update.
//   RUTA12 = { obra: [[x, y], …] en px, de Corrientes a Santa Ana; w: medio ancho; largo; pozos: [{ x, y, r }]; en(s) -> { x, y, ux, uy } }
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS, O = MD && MD.obra12; if (!O || !L || !Z || !window.KIT3D) return;
  const TS = 12, X = t => (t + 0.5) * TS, E = []; for (let i = 0; i < O.eje.length; i += 2) E.push([X(O.eje[i]), X(O.eje[i + 1])]);
  const S = [0]; for (let i = 1; i < E.length; i++) S.push(S[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
  const LARGO = S[S.length - 1], W = O.w * TS, azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  function en(s) { // punto y dirección a s px del arranque
    let a = 0, b = S.length - 1; s = Math.max(0, Math.min(LARGO, s)); while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; }
    const l = S[b] - S[a] || 1, t = (s - S[a]) / l, ux = (E[b][0] - E[a][0]) / l, uy = (E[b][1] - E[a][1]) / l; return { x: E[a][0] + (E[b][0] - E[a][0]) * t, y: E[a][1] + (E[b][1] - E[a][1]) * t, ux, uy };
  }
  const caja = [Math.min(...E.map(p => p[0])), Math.min(...E.map(p => p[1])), Math.max(...E.map(p => p[0])), Math.max(...E.map(p => p[1]))];
  const lado = (s, t) => { const q = en(s); return [q.x - q.uy * t, q.y + q.ux * t]; }; // t > 0: a la derecha yendo a Santa Ana

  // calles que cruzan la obra (retornos y accesos): ahí hay asfalto y no se pone nada
  const cruces = [];
  { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of E) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const N = MD.nodes, G = MD.edges; for (let i = 0; i < G.length; i += 4) {
      const ax = X(N[2 * G[i]]), ay = X(N[2 * G[i] + 1]), bx = X(N[2 * G[i + 1]]), by = X(N[2 * G[i + 1] + 1]); if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(ay, by) < y0 || Math.min(ay, by) > y1) continue;
      for (let k = 0; k + 1 < E.length; k++) { const [px, py] = E[k], qx = E[k + 1][0] - px, qy = E[k + 1][1] - py, rx = bx - ax, ry = by - ay, d = qx * ry - qy * rx; if (Math.abs(d) < 1e-6) continue;
        const t = ((ax - px) * ry - (ay - py) * rx) / d, u = ((ax - px) * qy - (ay - py) * qx) / d; if (t < 0 || t > 1 || u < -0.05 || u > 1.05) continue; const s = S[k] + t * (S[k + 1] - S[k]); if (!cruces.some(c => Math.abs(c - s) < 30)) cruces.push(s); } } cruces.sort((a, b) => a - b); }
  const cruce = (s, m) => cruces.some(c => Math.abs(c - s) < m);

  // cosas grandes, siempre arrimadas a un borde para que se pueda pasar
  const cosas = []; for (let s = 420, i = 0; s < LARGO - 250; s += 300 + azar(i, 11) * 260, i++) if (!cruce(s, 110)) cosas.push({ s, m: azar(i, 12) < 0.5 ? -1 : 1, q: ['monton', 'caños', 'topadora', 'hierros', 'monton', 'aplanadora', 'vallas', 'retro'][i % 8], i });
  // pozos: siempre queda un paso de al menos un auto y medio
  const pozos = []; for (let s = 260, i = 0; s < LARGO - 150; s += 95 + azar(i, 1) * 130, i++) { if (cruce(s, 75) || cosas.some(c => Math.abs(c.s - s) < 46)) continue; const r = 8 + azar(i, 2) * 8, t = (azar(i, 3) * 2 - 1) * (W - r - 6), [x, y] = lado(s, t); pozos.push({ x, y, r, s, t, agua: azar(i, 4) < 0.55 }); }
  window.RUTA12 = { obra: E, w: W, largo: LARGO, pozos, en, lado, cruces, cerca: (x, y) => x > caja[0] - 60 && x < caja[2] + 60 && y > caja[1] - 60 && y < caja[3] + 60 };

  // tramos de unos 40 m: 0 tosca, 1 hormigón, 2 asfalto a medio tirar
  const PASO = 210, tipo = k => { const v = azar(k, 9); return v < 0.45 ? 0 : v < 0.75 ? 1 : 2; };
  for (const c of cosas) { const t = c.m * (W - 12); c.t = t; const R = { monton: 11, 'caños': 9, topadora: 10, aplanadora: 9, retro: 10, hierros: 6 }[c.q]; if (R) { const [x, y] = lado(c.s, t); L.round.push([x / TS - 0.5, y / TS - 0.5, R / TS]); } }
  for (let s = 0; s < LARGO; s += 40) { const [x, y] = lado(s, 0); L.clear.push([x / TS - 0.5, y / TS - 0.5, O.w + 1.2]); }
  // la curva de la obra en el minimapa se ve sola: son tiles de tierra

  const ground0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); const m = 90; if (caja[2] < ox - m || caja[0] > ox + size + m || caja[3] < oy - m || caja[1] > oy + size + m) return;
    // pedazo de la obra que cae en este paño
    let s0 = 1e9, s1 = -1e9; for (let i = 0; i < E.length; i++) if (E[i][0] > ox - m - 80 && E[i][0] < ox + size + m + 80 && E[i][1] > oy - m - 80 && E[i][1] < oy + size + m + 80) { s0 = Math.min(s0, S[i]); s1 = Math.max(s1, S[i]); } if (s1 < s0) return;
    s0 = Math.max(0, s0 - 80); s1 = Math.min(LARGO, s1 + 80);
    const paño = (a, b, t0, t1, col) => { g.beginPath(); for (let s = a; ; s = Math.min(b, s + 24)) { const p = lado(s, t0); g.lineTo(p[0] - ox, p[1] - oy); if (s >= b) break; } for (let s = b; ; s = Math.max(a, s - 24)) { const p = lado(s, t1); g.lineTo(p[0] - ox, p[1] - oy); if (s <= a) break; } g.closePath(); g.fillStyle = col; g.fill(); };
    const libre = (a, b, f) => { let p = a; for (const c of cruces) { if (c + 36 < a || c - 36 > b) continue; if (c - 36 > p) f(p, c - 36); p = Math.max(p, c + 36); } if (p < b) f(p, b); }; // saltea los cruces
    g.save(); g.lineCap = 'butt';
    libre(s0, s1, (a, b) => {
      paño(a, b, -W - 5, W + 5, '#8f7350'); paño(a, b, -W, W, '#b08d60');
      for (let s = Math.floor(a / 9) * 9; s < b; s += 9) { const k = Math.round(s / 9); if (s < a) continue; for (let j = 0; j < 5; j++) { const p = lado(s + azar(k, j) * 9, (azar(k, j + 20) * 2 - 1) * W), v = azar(k, j + 40); g.fillStyle = v < 0.4 ? 'rgba(120,92,60,.35)' : v < 0.75 ? 'rgba(206,176,130,.35)' : 'rgba(150,146,138,.55)'; g.beginPath(); g.ellipse(p[0] - ox, p[1] - oy, 1 + v * 4, 0.8 + v * 2, azar(k, j + 60) * 3, 0, 7); g.fill(); } }
      for (const t of [-17, -8, 11, 20]) paño(a, b, t - 1.7, t + 1.7, 'rgba(110,84,54,.3)'); // huellas
    });
    for (let k = Math.floor(s0 / PASO); k * PASO < s1; k++) { const q = tipo(k); if (!q) continue; const a = Math.max(0, k * PASO + azar(k, 5) * 50), b = Math.min(LARGO, (k + 1) * PASO - azar(k, 6) * 40), m0 = -W + 5, m1 = q === 2 && azar(k, 7) < 0.5 ? 2 : W - 5;
      libre(a, b, (c, d) => { if (d - c < 30) return; paño(c, d, m0, m1, q === 1 ? '#b9b7ae' : '#47474c');
        if (q === 1) { g.strokeStyle = 'rgba(70,68,62,.55)'; g.lineWidth = 0.9; for (let s = c + 26; s < d; s += 26) { const u = lado(s, m0), v = lado(s, m1); g.beginPath(); g.moveTo(u[0] - ox, u[1] - oy); g.lineTo(v[0] - ox, v[1] - oy); g.stroke(); } paño(c, d, -0.5, 0.5, 'rgba(70,68,62,.55)');
          for (let j = 0; j < 4; j++) { let p = lado(c + azar(k, j + 70) * (d - c), (azar(k, j + 80) * 2 - 1) * W * 0.8); g.strokeStyle = 'rgba(50,46,40,.6)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(p[0] - ox, p[1] - oy); for (let n = 0; n < 6; n++) { p = [p[0] + (azar(k + n, j + 90) - 0.5) * 16, p[1] + (azar(k + n, j + 95) - 0.5) * 16]; g.lineTo(p[0] - ox, p[1] - oy); } g.stroke(); } }
        else for (let s = c + 10; s < d - 20; s += 44) paño(s, s + 20, -0.9, 0.9, 'rgba(236,232,214,.5)'); }); }
    for (const p of pozos) { const x = p.x - ox, y = p.y - oy, r = p.r; if (x < -30 || y < -30 || x > size + 30 || y > size + 30) continue; const n = 14, boca = (k, c, dx = 0, dy = 0) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, q = r * k * (0.82 + 0.3 * azar(Math.round(p.s) + i, 33)); g.lineTo(x + dx + Math.cos(a) * q, y + dy + Math.sin(a) * q * 0.9); } g.closePath(); g.fillStyle = c; g.fill(); };
      boca(1.3, 'rgba(206,178,134,.8)'); boca(1.06, '#6d5236'); boca(0.92, '#3a2a1c', 0, -1); if (p.agua) { boca(0.76, '#5f6f6a', 0, 0.8); g.fillStyle = 'rgba(214,230,232,.55)'; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.05, r * 0.26, r * 0.1, -0.4, 0, 7); g.fill(); } else boca(0.6, '#241910', 0, -0.6); }
    g.restore();
  };

  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { Geo, rgb, mul, obox, prism8, quad4 } = A, N = 8, G = Array.from({ length: N }, () => Geo()), de = s => G[Math.min(N - 1, Math.floor(s / LARGO * N))]; for (const g of G) sale.push({ g });
    const nar = rgb('#f07020'), bl = rgb('#f2f0ea'), am = rgb('#e8b020'), neg = rgb('#26262a'), gris = rgb('#b4b2aa'), tierra = rgb('#a07a4c'), oxido = rgb('#8a4a2a');
    const m = (s, t) => { const q = en(s), p = lado(s, t); return K.marco(p[0], p[1], Math.atan2(q.uy, q.ux)); };
    const cono = (s, t) => { const [x, y] = lado(s, t), g = de(s); obox(g, x, y, 1, 0, 1.5, 1.5, 0, 0.35, neg, neg); prism8(g, x, y, 1.05, 0.35, 1.6, nar, nar); prism8(g, x, y, 0.8, 1.6, 2.4, bl, bl); prism8(g, x, y, 0.5, 2.4, 3.6, nar, nar); };
    const jersey = (s, t, a) => { const q = m(s, t), f = K.marco(q.x, q.y, q.a + a), g = de(s); K.caja(g, f, 0, 0, 7, 1.5, 0, 1.2, gris); K.caja(g, f, 0, 0, 7, 0.8, 1.2, 4, mul(gris, 1.08)); for (let i = -2; i <= 2; i += 2) K.caja(g, f, i * 2.4, 0, 1.2, 0.9, 2, 3.2, nar); };
    const rueda = (g, f, s, o, r, w) => K.tubo(g, f.p(s, o - w, r), f.p(s, o + w, r), r, neg, 10);
    for (const c of cosas) { const g = de(c.s), f = m(c.s, c.t);
      if (c.q === 'monton') { for (const [ds, dt, r, h] of [[0, 0, 13, 9], [10, 3, 8, 5.5], [-9, -2, 8, 5]]) { const n = 10, q = f.p(ds, dt); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, R = k => r * (0.85 + 0.25 * azar(c.i * 13 + k % n, 7)); A.tri3(g, [q[0] + Math.cos(a) * R(i), q[1] + Math.sin(a) * R(i), 0], [q[0] + Math.cos(b) * R(i + 1), q[1] + Math.sin(b) * R(i + 1), 0], [q[0], q[1], h], mul(tierra, 0.8 + 0.25 * Math.abs(Math.sin(a + 0.6)))); } } }
      else if (c.q === 'caños') for (const [o, z] of [[-3.6, 2.4], [1.2, 2.4], [6, 2.4], [-1.2, 6.5], [3.6, 6.5]]) { const a = f.p(-11, o, z), b = f.p(11, o, z); K.tubo(g, a, b, 2.4, gris, 10); K.tubo(g, f.p(-11.2, o, z), f.p(11.2, o, z), 1.8, neg, 8); }
      else if (c.q === 'hierros') { for (let k = 0; k < 9; k++) K.tubo(g, f.p(-15, -4 + k, 0.6 + (k % 3) * 0.6), f.p(15 - k % 4, -4 + k * 0.96, 0.6 + (k % 3) * 0.6), 0.35, oxido, 4); K.caja(g, f, -8, 0, 0.8, 5, 0, 0.5, rgb('#9a7a4a')); K.caja(g, f, 8, 0, 0.8, 5, 0, 0.5, rgb('#9a7a4a')); }
      else if (c.q === 'vallas') { for (const s of [-16, 0, 16]) jersey(c.s + s, c.t, 0); }
      else if (c.q === 'aplanadora') { K.tubo(g, f.p(8, -5, 3.6), f.p(8, 5, 3.6), 3.6, rgb('#8a8a8e'), 14); rueda(g, f, -7, -3.6, 3.4, 1.4); rueda(g, f, -7, 3.6, 3.4, 1.4); K.caja(g, f, -6, 0, 6, 3.4, 3.4, 7, am); K.caja(g, f, 4, 0, 6, 1, 3.4, 4.6, am); K.caja(g, f, -1, 0, 3, 3.2, 12.6, 13.2, am); for (const a of [-3.6, 1.6]) for (const b of [-2.8, 2.8]) K.caja(g, f, a, b, 0.3, 0.3, 6, 12.6, neg); }
      else { const retro = c.q === 'retro'; // topadora o retroexcavadora
        for (const o of [-4.4, 4.4]) { K.caja(g, f, 0, o, 8, 1.4, 0.8, 3.4, neg); K.caja(g, f, 0, o, 9, 1.3, 1.4, 2.8, neg); } K.caja(g, f, 0, 0, 7.5, 3.4, 2.4, 6.2, am); K.caja(g, f, -2.6, 0, 3, 3, 6.2, 11.6, rgb('#33424c')); K.caja(g, f, -2.6, 0, 3.4, 3.3, 11.6, 12.3, am); K.tubo(g, f.p(4, 1.6, 6), f.p(4, 1.6, 10.4), 0.45, neg, 6);
        if (retro) { K.tubo(g, f.p(3, 0, 6), f.p(13, 0, 13), 1.1, am, 5); K.tubo(g, f.p(13, 0, 13), f.p(17, 0, 4), 0.9, am, 5); K.caja(g, f, 17, 0, 1.8, 2, 1.4, 4.2, neg); } else { K.caja(g, f, 11.6, 0, 0.9, 7.4, 0.4, 5.6, rgb('#c8c4b8')); for (const o of [-4.4, 4.4]) K.tubo(g, f.p(2, o, 2.6), f.p(11, o, 2.4), 0.6, am, 5); } }
    }
    // conos en los pozos más grandes y balizando cada máquina; vallas en las dos puntas y a los lados de cada cruce
    pozos.forEach((p, i) => { if (p.r > 13 && i % 2) cono(p.s - p.r - 5, p.t); }); for (const c of cosas) for (const d of [-26, 24]) cono(c.s + d, c.t - c.m * 6);
    for (const s of [14, LARGO - 14]) for (const t of [-W + 9, W - 9]) jersey(s, t, Math.PI / 2); for (const c of cruces) for (const d of [-52, 52]) if (c + d > 60 && c + d < LARGO - 60) { cono(c + d, -W + 8); cono(c + d, W - 8); cono(c + d, W - 20); }
    // carteles de obra en las dos puntas y en el medio
    const hoja = K.lienzo(90, 46, ({ g, W: a, H: b, LUZ }) => { g.fillStyle = '#f2c21c'; g.fillRect(0, 0, a, b); g.strokeStyle = '#1c1c1c'; g.lineWidth = 1.2; g.strokeRect(1.5, 1.5, a - 3, b - 3); g.textAlign = 'center'; g.fillStyle = '#1c1c1c';
      g.font = '800 9px Arial, sans-serif'; g.fillText('AUTOVÍA RUTA 12', a / 2, 11.5); g.font = '700 5.4px Arial, sans-serif'; g.fillText('CALZADA EN CONSTRUCCIÓN', a / 2, 19); g.font = '700 5px Arial, sans-serif'; g.fillText('PLAZO DE OBRA: 24 MESES', a / 2, 27.5); g.strokeStyle = '#c8281c'; g.lineWidth = 1; g.beginPath(); g.moveTo(50, 26.4); g.lineTo(80, 25); g.stroke(); g.fillStyle = '#c8281c'; g.font = 'italic 800 6.6px "Comic Sans MS", cursive'; g.fillText('ya van 10 años, chamigo', a / 2, 37.5); g.fillStyle = '#1c1c1c'; g.font = '600 3.6px Arial, sans-serif'; g.fillText('DISCULPE LAS MOLESTIAS', a / 2, 43); LUZ(0, a, 0, b, '#6a5a20'); });
    const c = Geo(); sale.push({ g: c, ...hoja }); for (const s of [120, LARGO * 0.5, LARGO - 130]) { let q = s; while (cruce(q, 70)) q += 40; const p = lado(q, W + 16), a = 0.12, u = Math.cos(a), v = Math.sin(a), g = de(q); for (const k of [-30, 30]) obox(g, p[0] + u * k, p[1] + v * k, u, v, 1, 1, 0, 14, neg, neg); obox(g, p[0], p[1] - 0.7, u, v, 40, 0.5, 9, 50, neg, neg); quad4(c, [p[0] - u * 40, p[1] - v * 40 + 0.4, 9.2], [p[0] + u * 40, p[1] + v * 40 + 0.4, 9.2], [p[0] + u * 40, p[1] + v * 40 + 0.4, 50], [p[0] - u * 40, p[1] - v * 40 + 0.4, 50], [1, 1, 1]); }
    return sale;
  };

  // ---------------------------------------------------------------- manejar por la obra: el piso sacude y los pozos golpean
  function boot() {
    const C = window.Chipa, celdas = new Map(), k = (x, y) => Math.floor(x / 64) * 8192 + Math.floor(y / 64); for (const p of pozos) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = k(p.x + i * 64, p.y + j * 64); let l = celdas.get(q); if (!l) celdas.set(q, l = []); l.push(p); }
    let ultimo = null, cada = 0, avisado = false;
    C.hooks.update.push(dt => {
      const c = C.player.car; cada -= dt; if (!c || c.fly || c.agua || c.z > 2 || c.x < caja[0] - 60 || c.x > caja[2] + 60 || c.y < caja[1] - 60 || c.y > caja[3] + 60) { ultimo = null; return; }
      if (C.tileAtPx(c.x, c.y) !== 14) { ultimo = null; return; } const v = Math.hypot(c.vx, c.vy); // 14: tierra
      if (!avisado && v > 40) { avisado = true; C.showMsg('RUTA 12: CALZADA EN OBRA. ¡OJO CON LOS POZOS!', 3); }
      if (v > 60 && cada <= 0) { cada = 0.14; C.motor.temblor(Math.min(0.07, v / 3200)); }
      let p = null; for (const q of celdas.get(k(c.x, c.y)) || []) if ((q.x - c.x) ** 2 + (q.y - c.y) ** 2 < (q.r * 0.8 + 5) ** 2) p = q;
      if (p && p !== ultimo && v > 35) { const f = Math.min(1, v / 220) * p.r / 13; c.vx *= 1 - 0.5 * Math.min(1, f + 0.25); c.vy *= 1 - 0.5 * Math.min(1, f + 0.25); c.spin += (Math.random() - 0.5) * 2.4 * f; C.damageCar(c, 2 + 8 * f); C.motor.temblor(0.12 + 0.2 * f); C.sfx.burst(0.18, 0.4, 320); if (p.agua) C.sfx.burst(0.3, 0.18, 3000); }
      ultimo = p;
    });
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
