// CHIPA CITY — básquet en el playón de Regatas.  Chipa.basquet.play({ dificultad, rival }) → Promise<{ ok, puntos, rival }>
// 60 segundos, cinco posiciones. Mantené apretado (ESPACIO, mouse o dedo) para cargar y soltá. ↑ ↓ cambian el ángulo. Hay viento del río.
(function () {
  'use strict';
  const VW = 1000, VH = 560, SUELO = 470, ARO = { x: 846, y: 236, r: 25 }, TAB = 884, BR = 14, GR = 900;
  const LUG = [[610, 2], [500, 2], [400, 3], [300, 3], [200, 3]];
  function crear(C, o, fin) {
    const cv = document.createElement('canvas'); Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: 50, touchAction: 'none' }); document.body.appendChild(cv);
    const g = cv.getContext('2d'), rival = o.rival || 'El Remero', dif = Math.max(1, Math.min(10, o.dificultad || 5)), META = 10 + Math.round(dif * 1.6);
    let S, ox, oy, dpr; const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; S = Math.max(cv.width / VW, cv.height / VH); if (cv.height / S < VH * 0.86 || cv.width / S < VW * 0.86) S = Math.min(cv.width / VW, cv.height / VH); ox = (cv.width - VW * S) / 2; oy = (cv.height - VH * S) / 2; }; size();
    const beep = (f, d, v) => { try { C.sfx.blip(f, d, v || 0.08); } catch (e) { /* mudo */ } };
    let t = 60, pts = 0, rp = 0, pos = 0, tiros = 0, racha = 0, ang = 58, charge = -1, balls = [], wind = 0, msg = '', msgT = 0, over = false, raf = 0, last = performance.now(), dead = false, red = 0, cnt = 3.2, jump = 0, salto = 0; const plan = []; for (let i = 0; i < META; ) { const v = Math.random() < 0.6 ? 2 : 3; plan.push([60 - (plan.length + 0.6 + Math.random() * 0.6) * 60 / (META / 2.4), v]); i += v; }
    const nuevoViento = () => { wind = Math.round((Math.random() * 2 - 1) * (30 + dif * 6)); }; nuevoViento();
    const mano = () => [LUG[pos][0] + 12, SUELO - 92 - jump];
    function tirar(p) { const [x, y] = mano(), a = ang * Math.PI / 180, v = 420 + p * 640; balls.push({ x, y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, v: LUG[pos][1], rot: 0, oro: tiros % 3 === 2, toco: false }); salto = 0.35; beep(330, 0.06); charge = -1; if (++tiros % 3 === 0) { pos = (pos + 1) % LUG.length; nuevoViento(); } }
    function paso(b, dt) {
      const py = b.y; b.vy += GR * dt; b.vx += wind * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += dt * 7;
      const pego = (x, y, r, e) => { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d >= BR + r || !d) return; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = x + nx * (BR + r); b.y = y + ny * (BR + r); if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.toco = true; beep(500, 0.03, 0.06); } };
      pego(ARO.x - ARO.r, ARO.y, 2.5, 0.5); pego(ARO.x + ARO.r, ARO.y, 2.5, 0.5);
      if (b.x + BR > TAB && b.x < TAB + 14 && b.y > ARO.y - 92 && b.y < ARO.y + 14 && b.vx > 0) { b.x = TAB - BR; b.vx *= -0.55; b.toco = true; beep(220, 0.05, 0.08); }
      if (!b.in && py <= ARO.y && b.y > ARO.y && b.vy > 0 && Math.abs(b.x - ARO.x) < ARO.r - 4) { b.in = true; racha++; const v = b.v + (b.oro ? 1 : 0) + (racha >= 3 ? 1 : 0); pts += v; red = 0.5; msg = (b.toco ? '¡Adentro!' : '¡Limpia!') + ' +' + v + (racha >= 3 ? ' · racha ' + racha : ''); msgT = 1.2; beep(780, 0.08, 0.12); setTimeout(() => beep(1040, 0.12, 0.12), 80); }
      if (b.in && b.y < ARO.y + 50) { b.vx *= 0.9; }
      if (b.y > SUELO - BR) { if (!b.in && !b.f) { racha = 0; b.f = true; } b.y = SUELO - BR; b.vy *= -0.62; b.vx *= 0.8; b.n = (b.n || 0) + 1; }
      return (b.n || 0) < 4 && b.x > -60 && b.x < VW + 200;
    }
    const down = () => { if (over) { cerrar(); return; } if (cnt <= 0 && charge < 0) charge = 0; }, up = () => { if (charge >= 0 && !over) tirar(Math.min(1, charge)); };
    const held = {}, kd = e => { e.stopImmediatePropagation(); held[e.code] = true; if (e.code === 'Escape') { if (over) cerrar(); else { over = true; } } else if (over ? /Enter|Space/.test(e.code) && !e.repeat : e.code === 'Space' && !e.repeat) down(); e.preventDefault(); }, ku = e => { held[e.code] = false; if (e.code === 'Space') up(); };
    cv.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('resize', size);
    function cerrar() { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('pointerup', up); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('resize', size); cv.remove(); fin({ ok: pts > rp, puntos: pts, rival: rp }); }
    const txt = (s, x, y, f, c, al) => { g.font = f; g.textAlign = al || 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
    // ---------------------------------------------------------------- escena: el playón de Regatas visto de costado, con el Paraná atrás
    // El fondo se pinta una sola vez por tamaño de pantalla; en cada cuadro se dibujan reflejos, gente, tablero, jugador y pelotas.
    const X0 = () => -ox / S, WW = () => cv.width / S, Y0 = () => -oy / S;
    const piso = (x, z) => { const y = 470 + z * (z < 0 ? 28 : 62); return [500 + (x - 500) * (1 + (y - 470) / 420), y]; }; // z: -1 fondo de la cancha, 0 línea de tiro, 1 lado de acá
    const poli = (c, pts, col) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (col) { c.closePath(); c.fillStyle = col; c.fill(); } else c.stroke(); };
    const azar = k => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };
    let fondo = null;
    function pintarFondo() {
      fondo = document.createElement('canvas'); fondo.width = cv.width; fondo.height = cv.height; const c = fondo.getContext('2d'), x0 = X0(), ww = WW(), x1 = x0 + ww, y0 = Y0(), grad = (a, b, l) => { const q = c.createLinearGradient(0, a, 0, b); l.forEach(([p, col]) => q.addColorStop(p, col)); return q; };
      c.setTransform(S, 0, 0, S, ox, oy);
      // cielo de la tardecita
      c.fillStyle = grad(Math.min(0, y0), 322, [[0, '#2f6fb8'], [0.45, '#7fb0d8'], [0.75, '#f6cf9c'], [1, '#ffe6b4']]); c.fillRect(x0, y0, ww, 324 - y0);
      const sol = c.createRadialGradient(236, 268, 8, 236, 268, 250); sol.addColorStop(0, 'rgba(255,250,220,1)'); sol.addColorStop(0.1, 'rgba(255,236,170,.95)'); sol.addColorStop(0.16, 'rgba(255,214,140,.5)'); sol.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = sol; c.fillRect(x0, y0, ww, 324 - y0);
      for (let k = 0; k < 9; k++) { const cx = x0 + ww * azar(k + 3), cy = 110 + azar(k + 20) * 130, w = 60 + azar(k + 40) * 110; for (let i = 0; i < 7; i++) { const a = i / 6 * 2 - 1; c.fillStyle = 'rgba(255,' + (232 - i * 3) + ',' + (206 + i * 4) + ',.34)'; c.beginPath(); c.ellipse(cx + a * w * 0.7, cy + azar(k * 9 + i) * 8, w * 0.34, 7 + (1 - a * a) * 11 * azar(k + i * 5), 0, 0, 7); c.fill(); } }
      // costa del Chaco, lejos: dos fajas de monte bajo
      for (const [y, h, col] of [[321, 10, '#93a3a0'], [324, 7, '#66806f']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y); for (let x = x0; x <= x1 + 6; x += 6) c.lineTo(x, y - h * (0.45 + 0.55 * azar(Math.round(x / 6) + y))); c.lineTo(x1 + 6, y + 3); c.lineTo(x0, y + 3); c.fill(); }
      // río
      c.fillStyle = grad(322, 412, [[0, '#d9b48c'], [0.3, '#a89c8c'], [1, '#5d7a8c']]); c.fillRect(x0, 322, ww, 92); c.fillStyle = 'rgba(60,80,100,.14)'; for (let k = 0; k < 90; k++) { const q = azar(k + 90); c.fillRect(x0 + ww * azar(k), 326 + q * q * 82, 24 + q * 60, 1 + q * 1.2); }
      // marina del club: pontones y veleros amarrados, a la derecha
      c.fillStyle = '#8a6a4a'; c.fillRect(620, 384, x1 - 620, 5); c.fillStyle = '#6a4e36'; c.fillRect(620, 389, x1 - 620, 3); for (let x = 630; x < x1; x += 44) { c.fillStyle = '#5a4230'; c.fillRect(x, 372, 4, 26); c.fillStyle = '#e8e4da'; c.fillRect(x, 370, 4, 3); }
      for (const [x, y, e, m] of [[655, 380, 0.85, 1], [742, 383, 1, 0], [806, 379, 0.9, 1], [955, 382, 1.1, 1], [1050, 380, 0.9, 0], [560, 366, 0.5, 1], [96, 362, 0.45, 1]]) { c.save(); c.translate(x, y); c.scale(e, e); c.fillStyle = 'rgba(30,40,60,.25)'; c.beginPath(); c.ellipse(4, 6, 44, 4, 0, 0, 7); c.fill();
        poli(c, [[-40, -10], [44, -12], [32, 4], [-34, 4]], '#f6f3ea'); poli(c, [[-37, -3], [37, -4], [32, 4], [-34, 4]], '#2a5a9a'); poli(c, [[-16, -10], [-11, -20], [12, -20], [20, -11]], '#dfe6ea'); c.fillStyle = '#4a6a80'; c.fillRect(-8, -18, 17, 5);
        if (m) { c.strokeStyle = '#d8d8d4'; c.lineWidth = 2; poli(c, [[0, -12], [0, -98]]); c.lineWidth = 0.7; poli(c, [[-38, -10], [0, -97], [42, -12]]); poli(c, [[-32, -24], [0, -24], [0, -28], [-32, -27]], '#2a5a9a'); } c.restore(); }
      // barranca: pasto, arena y juncos
      c.fillStyle = '#d8c08c'; c.beginPath(); c.moveTo(x0, 402); for (let x = x0; x <= x1 + 20; x += 20) c.lineTo(x, 401 + 3 * Math.sin(x / 47)); c.lineTo(x1 + 20, 430); c.lineTo(x0, 430); c.fill();
      c.fillStyle = grad(408, 446, [[0, '#7fa04a'], [1, '#4f7a38']]); c.beginPath(); c.moveTo(x0, 412); for (let x = x0; x <= x1 + 14; x += 14) c.lineTo(x, 410 + 3 * azar(Math.round(x / 14))); c.lineTo(x1 + 14, 450); c.lineTo(x0, 450); c.fill();
      c.lineWidth = 1.3; for (let k = 0; k < 260; k++) { const x = x0 + ww * azar(k + 300), y = 412 + azar(k + 700) * 26, h = 4 + azar(k + 900) * 8; c.strokeStyle = ['#8fb052', '#5f8a3e', '#b0b860'][k % 3]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.6, x + (azar(k) - 0.5) * 6, y - h); c.stroke(); }
      // árboles que enmarcan: un lapacho florecido y un sauce
      const arbol = (x, y, e, cols, cae) => { c.strokeStyle = '#5a4030'; c.lineCap = 'round'; for (const [a, b, d, f, w] of [[0, 0, -4, -70, 13], [-3, -58, -44, -112, 7], [-2, -62, 36, -118, 7], [-4, -64, -6, -130, 6]]) { c.lineWidth = w * e; c.beginPath(); c.moveTo(x + a * e, y + b * e); c.quadraticCurveTo(x + (a + d) / 2 * e, y + (b + f) / 2 * e - 6, x + d * e, y + f * e); c.stroke(); }
        for (let k = 0; k < 150; k++) { const a = azar(k + x) * 6.28, r = Math.sqrt(azar(k + x + 50)), px = x + Math.cos(a) * r * 88 * e, py = y - 138 * e + Math.sin(a) * r * 52 * e, q = 9 + azar(k + 8) * 12; c.fillStyle = cols[py < y - 150 * e ? k % 2 : 1 + k % 3]; c.beginPath(); c.arc(px, py, q * e, 0, 7); c.fill(); if (cae && r > 0.6 && Math.sin(a) > -0.2) { c.strokeStyle = cols[k % 4]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + 5, py + 40 * e, px + 2, py + (50 + azar(k) * 46) * e); c.stroke(); } } c.lineCap = 'butt'; };
      arbol(32, 442, 1.25, ['#f7a8cc', '#ee86b6', '#d8629a', '#c04a86']); arbol(1010, 436, 1.05, ['#a8c060', '#86a84a', '#6a903e', '#527a34'], true);
      // alambrado con postes rojos
      c.strokeStyle = 'rgba(230,235,235,.26)'; c.lineWidth = 0.8; c.beginPath(); for (let x = x0 - 80; x < x1 + 80; x += 9) { c.moveTo(x, 360); c.lineTo(x + 80, 440); c.moveTo(x + 80, 360); c.lineTo(x, 440); } c.save(); c.beginPath(); c.rect(x0, 362, ww, 78); c.clip(); c.beginPath(); for (let x = x0 - 80; x < x1 + 80; x += 9) { c.moveTo(x, 360); c.lineTo(x + 80, 440); c.moveTo(x + 80, 360); c.lineTo(x, 440); } c.stroke(); c.restore();
      c.fillStyle = '#a83a2e'; c.fillRect(x0, 360, ww, 3); for (let x = Math.floor(x0 / 118) * 118 + 60; x < x1; x += 118) { c.fillStyle = '#b8402f'; c.fillRect(x, 356, 5, 88); c.fillStyle = '#d8685a'; c.fillRect(x, 356, 1.6, 88); }
      // piso: vereda, carpeta azul, bomba roja y líneas
      c.fillStyle = grad(438, 700, [[0, '#a7a49c'], [1, '#c4bfb2']]); c.fillRect(x0, 438, ww, 400); const e0 = x0 - 200, e1 = x1 + 200;
      poli(c, [piso(e0, -1), piso(1000, -1), piso(1000, 1), piso(e0, 1)], grad(440, 540, [[0, '#2f6596'], [1, '#2d78b4']])); poli(c, [piso(640, -0.62), piso(1000, -0.62), piso(1000, 0.62), piso(640, 0.62)], '#b8432f');
      c.strokeStyle = '#f2f0e6'; c.lineWidth = 2.6; poli(c, [piso(e0, -1), piso(1000, -1), piso(1000, 1), piso(e0, 1)]); poli(c, [piso(1000, -0.62), piso(640, -0.62), piso(640, 0.62), piso(1000, 0.62)]);
      const arco = (cx, rx, a, b) => { const l = []; for (let k = 0; k <= 28; k++) { const t2 = a + (b - a) * k / 28; l.push(piso(cx + Math.cos(t2) * rx, Math.sin(t2) * 0.92)); } poli(c, l); }; arco(900, 450, Math.PI / 2, Math.PI * 1.5); arco(640, 62, Math.PI / 2, Math.PI * 1.5);
      c.globalAlpha = 0.05; c.fillStyle = '#fff'; for (let k = 0; k < 500; k++) c.fillRect(x0 + ww * azar(k + 1100), 443 + azar(k + 1500) * 95, 1 + azar(k) * 5, 1); c.globalAlpha = 0.12; c.fillStyle = '#10243a'; for (let k = 0; k < 40; k++) c.fillRect(x0 + ww * azar(k + 2100), 446 + azar(k + 2500) * 88, 20 + azar(k) * 60, 0.8); c.globalAlpha = 1;
      const luz = c.createRadialGradient(236, 440, 10, 236, 470, 420); luz.addColorStop(0, 'rgba(255,214,150,.38)'); luz.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = luz; c.fillRect(x0, 440, ww, 200);
    }
    // ---- figuras: huesos con dos tramos y articulación calculada
    const codo = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy) || 0.01), an = Math.atan2(dy, dx), q = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * s; return [a[0] + Math.cos(an + q) * l1, a[1] + Math.sin(an + q) * l1]; };
    const tramo = (a, b, w0, w1, col) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, ux = Math.cos(an), uy = Math.sin(an); g.fillStyle = col; g.beginPath(); g.arc(a[0], a[1], w0, an, an + Math.PI); g.arc(b[0], b[1], w1, an + Math.PI, an + 2 * Math.PI); g.closePath(); g.fill(); g.strokeStyle = 'rgba(30,18,14,.35)'; g.lineWidth = 0.9; g.stroke(); g.strokeStyle = 'rgba(255,225,180,.3)'; g.lineWidth = w1 * 0.5; g.beginPath(); g.moveTo(a[0] - ux * w0 * 0.55, a[1] - uy * w0 * 0.55); g.lineTo(b[0] - ux * w1 * 0.55, b[1] - uy * w1 * 0.55); g.stroke(); };
    // p: { x, y (piso), k escala, agacha 0..1, salto px, manos [[dx, dy], [dx, dy]] respecto del pie, piel, pelo, remera, short, num, vincha }
    function figura(p) {
      const k = p.k || 1, z = p.agacha || 0, y = p.y - (p.salto || 0), aire = Math.min(1, (p.salto || 0) / 14), P = (dx, dy) => [p.x + dx * k, y + dy * k], osc = p.oscuro;
      g.fillStyle = 'rgba(10,20,40,' + (0.32 - aire * 0.14) + ')'; g.beginPath(); g.ellipse(p.x + 10 * k, p.y + 3, (30 - aire * 6) * k, 6 * k, 0, 0, 7); g.fill();
      const cad = P(-3 - z * 7, -50 + z * 15), hom = P(1 + z * 3, -84 + z * 19), pieA = P(-11 - aire * 3, -4 + aire * 5), pieB = P(10 - aire * 7, -4 + aire * 8);
      const pierna = (pie, s, col, som) => { const c2 = [cad[0] + s * 3 * k, cad[1]], r = codo(c2, pie, 25 * k, 25 * k, -1); tramo(r, pie, 5.4 * k, 3.6 * k, som ? osc : col); g.fillStyle = '#f4f4f0'; g.fillRect(pie[0] - 3.8 * k, pie[1] - 9 * k, 7.6 * k, 5 * k); tramo(c2, [c2[0] + (r[0] - c2[0]) * 0.86, c2[1] + (r[1] - c2[1]) * 0.86], 8.6 * k, 8.2 * k, som ? p.short2 : p.short);
        g.fillStyle = som ? '#c8c8c4' : '#f8f8f4'; g.beginPath(); g.moveTo(pie[0] - 6 * k, pie[1] + 4 * k); g.lineTo(pie[0] - 5.4 * k, pie[1] - 5 * k); g.lineTo(pie[0] + 3 * k, pie[1] - 5 * k); g.quadraticCurveTo(pie[0] + 12 * k, pie[1] - 1 * k, pie[0] + 12.5 * k, pie[1] + 4 * k); g.closePath(); g.fill(); g.fillStyle = p.zapa || '#d8402f'; g.fillRect(pie[0] - 6 * k, pie[1] + 2.4 * k, 18.5 * k, 2 * k); };
      const brazo = (m, s, som) => { const h2 = [hom[0] + s * 4 * k, hom[1] + 4 * k], q = P(m[0], m[1]), c2 = codo(h2, q, 19 * k, 19 * k, m[1] < -70 ? 1 : 1), d = Math.hypot(q[0] - h2[0], q[1] - h2[1]), f = Math.min(1, 37.9 * k / (d || 1)), mano2 = [h2[0] + (q[0] - h2[0]) * f, h2[1] + (q[1] - h2[1]) * f]; tramo(h2, c2, 5 * k, 4.2 * k, som ? osc : p.piel); tramo(c2, mano2, 4.2 * k, 3.2 * k, som ? osc : p.piel); g.fillStyle = som ? osc : p.piel; g.beginPath(); g.arc(mano2[0], mano2[1], 4.4 * k, 0, 7); g.fill(); };
      brazo(p.manos[1], 1, true); pierna(pieB, 1, p.piel, true); pierna(pieA, -1, p.piel, false);
      // torso con musculosa
      const n = Math.atan2(hom[1] - cad[1], hom[0] - cad[0]) + Math.PI / 2, ux = Math.cos(n), uy = Math.sin(n), T = (q, a, b) => [q[0] + ux * a * k - uy * b * k, q[1] + uy * a * k + ux * b * k];
      tramo([hom[0], hom[1]], T(hom, 2, -10), 4.6 * k, 4.4 * k, p.piel); // cuello
      g.beginPath(); const l = [T(cad, -10, 4), T(hom, -12.5, 6), T(hom, -8, -3), T(hom, 7, -3), T(hom, 12, 7), T(cad, 10, 4)]; l.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = p.remera; g.fill(); g.save(); g.clip(); g.fillStyle = p.remera2; const f1 = T(cad, -13, -8), f2b = T(cad, 13, -8); g.lineWidth = 6 * k; g.strokeStyle = p.remera2; g.beginPath(); g.moveTo(f1[0], f1[1]); g.lineTo(f2b[0], f2b[1]); g.stroke(); g.fillStyle = 'rgba(20,20,50,.16)'; g.beginPath(); [T(cad, 3, 6), T(hom, 5, -4), T(hom, 16, -4), T(cad, 16, 6)].forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); g.restore(); g.strokeStyle = 'rgba(20,20,40,.35)'; g.lineWidth = 0.9; g.stroke();
      if (p.num) { const q = T([(cad[0] + hom[0]) / 2, (cad[1] + hom[1]) / 2], -1, -2); g.save(); g.translate(q[0], q[1]); g.rotate(n); g.fillStyle = p.remera2; g.font = '900 ' + 14 * k + 'px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.num, 0, 0); g.textBaseline = 'alphabetic'; g.restore(); }
      // cabeza de tres cuartos, mirando a la derecha
      const h = T(hom, 5, -19); g.save(); g.translate(h[0], h[1]); g.scale(k * (p.mira || 1), k); g.rotate(p.cabeza || 0); g.fillStyle = p.piel; g.beginPath(); g.ellipse(0, 0, 10, 11.6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(8.6, -1.5); g.lineTo(12.2, 2.4); g.lineTo(8.4, 4); g.fill();
      if (p.barba) { g.fillStyle = p.pelo; g.beginPath(); g.moveTo(-5, 3); g.quadraticCurveTo(2, 7, 9.6, 4.6); g.quadraticCurveTo(9, 13, 2, 12.4); g.quadraticCurveTo(-4, 11, -5, 3); g.fill(); g.fillStyle = '#b8706a'; g.fillRect(5, 6, 4, 1.2); } else { g.strokeStyle = '#8a4a40'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(4.6, 6.2); g.quadraticCurveTo(7, 7.4, 8.8, 5.8); g.stroke(); }
      g.fillStyle = p.pelo; g.beginPath(); g.moveTo(-10.4, 3); g.quadraticCurveTo(-13, -13, 1, -13.4); g.quadraticCurveTo(11, -13, 9.8, -5); g.quadraticCurveTo(4, -8.6, -3.4, -6); g.lineTo(-4.4, 1.4); g.closePath(); g.fill(); if (p.vincha) { g.strokeStyle = p.vincha; g.lineWidth = 3; g.beginPath(); g.moveTo(-10.6, -3.4); g.quadraticCurveTo(0, -8.6, 10, -4.8); g.stroke(); }
      g.fillStyle = '#c99a72'; g.beginPath(); g.ellipse(-4.6, 2, 2.2, 3.2, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(6, -0.4, 2.3, 1.7, 0, 0, 7); g.fill(); g.fillStyle = '#241812'; g.beginPath(); g.arc(6.8, -0.4, 1.3, 0, 7); g.fill(); g.strokeStyle = p.pelo; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3.4, -3.6); g.lineTo(8.8, -3.4); g.stroke(); g.restore();
      brazo(p.manos[0], -1, false);
    }
    const PIEL = '#d9a27a', PIELO = '#b57f5c';
    const YO = { piel: PIEL, oscuro: PIELO, pelo: '#241a16', remera: '#f4f6f4', remera2: '#2a6ac0', short: '#2a5aa8', short2: '#1f4684', num: '7', vincha: '#d8402f', barba: true };
    const EL = { piel: '#c48a62', oscuro: '#a06c4a', pelo: '#3a2a20', remera: '#d8402f', remera2: '#f6e6c0', short: '#2a2a34', short2: '#1c1c24', num: '10', zapa: '#2a2a34' };
    // los del banco: miran el partido con el mate y festejan los dobles
    function banco() {
      g.fillStyle = 'rgba(10,20,40,.25)'; g.fillRect(446, 446, 152, 4); g.fillStyle = '#8a5a38'; g.fillRect(444, 424, 156, 5); g.fillStyle = '#6a4228'; g.fillRect(452, 429, 5, 18); g.fillRect(586, 429, 5, 18);
      [['#c98f68', '#3a2418', '#f0c040'], ['#e0b08a', '#6a4a30', '#3a9a6a'], ['#b97c56', '#1c1614', '#8a5ac0']].forEach(([pi, pe, re], i) => { const x = 470 + i * 52, f = msgT > 0 ? Math.abs(Math.sin(last / 90 + i * 2)) * 7 : Math.sin(last / 700 + i * 2) * 0.7, y = 424 - f;
        tramo([x - 4, y - 2], [x + 4, y - 1], 5, 4.6, '#3a4a68'); tramo([x + 5, 424], [x + 6, 443], 4.4, 3, '#3a4a68'); tramo([x - 4, 424], [x - 4, 443], 4.4, 3, '#33415c'); g.fillStyle = '#eee'; g.fillRect(x + 3, 442, 9, 4); g.fillRect(x - 8, 442, 9, 4); tramo([x, y - 25], [x, y - 5], 8, 7.6, re);
        if (msgT > 0) for (const s of [-1, 1]) { tramo([x + s * 6, y - 26], [x + s * 12, y - 38], 3, 2.6, pi); tramo([x + s * 12, y - 38], [x + s * 9, y - 50], 2.6, 2.4, pi); } else { tramo([x + 6, y - 25], [x + 10, y - 14], 3, 2.6, pi); tramo([x - 6, y - 25], [x - 8, y - 12], 3, 2.6, pi); if (i === 1) { tramo([x + 10, y - 14], [x + 14, y - 22], 2.6, 2.2, pi); g.fillStyle = '#6a3a1c'; g.beginPath(); g.arc(x + 15, y - 24, 3.6, 0, 7); g.fill(); g.strokeStyle = '#d8d8d8'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 15, y - 26); g.lineTo(x + 11, y - 34); g.stroke(); } }
        g.fillStyle = pi; g.beginPath(); g.ellipse(x + 1, y - 40, 7, 8.2, 0, 0, 7); g.fill(); g.fillStyle = pe; g.beginPath(); g.arc(x, y - 42, 8, Math.PI * 0.86, Math.PI * 2.02); g.quadraticCurveTo(x + 2, y - 44, x - 6, y - 38); g.fill(); g.fillStyle = '#241812'; g.fillRect(x + 1, y - 40.5, 1.6, 1.8); g.fillRect(x + 5, y - 40.5, 1.6, 1.8); });
    }
    const pelota = (x, y, rot, oro, R2) => {
      const q = g.createRadialGradient(x - R2 * 0.4, y - R2 * 0.45, R2 * 0.1, x, y, R2 * 1.05); q.addColorStop(0, oro ? '#fff2a8' : '#ffae66'); q.addColorStop(0.55, oro ? '#f0bc30' : '#e2702a'); q.addColorStop(1, oro ? '#a87410' : '#96400f');
      g.fillStyle = q; g.beginPath(); g.arc(x, y, R2, 0, 7); g.fill(); g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = 'rgba(50,20,8,.8)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-R2, 0); g.lineTo(R2, 0); g.moveTo(0, -R2); g.lineTo(0, R2); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * R2 * 1.25, 0, R2 * 0.95, s > 0 ? Math.PI - 0.95 : -0.95, s > 0 ? Math.PI + 0.95 : 0.95); g.stroke(); } g.restore();
    };
    function tablero(frente) { // el aro va en dos mitades para que la pelota pase por adentro
      const { x, y, r } = ARO;
      if (!frente) {
        g.fillStyle = 'rgba(10,20,40,.3)'; g.beginPath(); g.ellipse(TAB + 50, SUELO + 8, 44, 7, 0, 0, 7); g.fill(); g.fillStyle = '#2b3038'; g.fillRect(TAB + 38, 176, 12, SUELO - 170); g.fillStyle = '#4a525e'; g.fillRect(TAB + 38, 176, 4, SUELO - 170);
        g.fillStyle = '#2a5aa8'; g.fillRect(TAB + 34, SUELO - 92, 20, 96); g.fillStyle = '#4a7ac8'; g.fillRect(TAB + 34, SUELO - 92, 6, 96); g.strokeStyle = '#2b3038'; g.lineWidth = 6; poli(g, [[TAB + 44, 182], [TAB + 8, 204]]); g.lineWidth = 4; poli(g, [[TAB + 44, 226], [TAB + 8, 222]]);
        poli(g, [[TAB, y - 92], [TAB + 22, y - 104], [TAB + 22, y + 2], [TAB, y + 14]], 'rgba(214,232,244,.72)'); g.strokeStyle = '#f8f8f4'; g.lineWidth = 3.4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(TAB, y - 92); g.lineTo(TAB + 22, y - 104); g.lineTo(TAB + 22, y + 2); g.lineTo(TAB, y + 14); g.closePath(); g.stroke(); g.strokeStyle = '#d8402f'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(TAB + 6, y - 46); g.lineTo(TAB + 16, y - 51); g.lineTo(TAB + 16, y - 13); g.lineTo(TAB + 6, y - 8); g.closePath(); g.stroke(); poli(g, [[TAB, y + 6], [TAB + 22, y - 6], [TAB + 22, y + 2], [TAB, y + 14]], '#d8402f');
        g.strokeStyle = '#a83a14'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, r, 7, 0, Math.PI, 2 * Math.PI); g.stroke(); g.fillStyle = '#c8501c'; g.fillRect(x + r - 2, y - 3, TAB - x - r + 4, 6);
      }
      const n = red > 0 ? red / 0.5 : 0, est = 42 + n * 10 * Math.sin(red * 26), m = 13 + n * 5 * Math.cos(red * 22), al = frente ? 0.95 : 0.45, v = wind / 40; g.strokeStyle = 'rgba(255,255,255,' + al + ')'; g.lineWidth = 1.5; const A = frente ? 0 : Math.PI;
      const nudo = (a, f) => { const R2 = r + (m - r) * Math.pow(f, 0.7); return [x + Math.cos(a) * R2 + v * f * 5, y + Math.sin(a) * 7 * (1 - f * 0.45) + f * est]; };
      g.beginPath(); for (let i = 0; i <= 6; i++) for (let j2 = 0; j2 < 4; j2++) for (const s of [-1, 1]) { const a = A + Math.PI * (i + (j2 % 2) * 0.5) / 6, b = a + s * Math.PI / 12; if (a > A + Math.PI + 0.01 || b < A - 0.01 || b > A + Math.PI + 0.01) continue; const p = nudo(a, j2 / 4), q = nudo(b, (j2 + 1) / 4); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } g.stroke();
      if (frente) { g.strokeStyle = '#f0641e'; g.lineWidth = 4.6; g.beginPath(); g.ellipse(x, y, r, 7, 0, 0, Math.PI); g.stroke(); g.strokeStyle = 'rgba(255,220,170,.8)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y - 1.4, r, 7, 0, 0.5, Math.PI - 0.8); g.stroke(); }
    }
    let boteT = 0;
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0); if (!fondo || fondo.width !== cv.width || fondo.height !== cv.height) pintarFondo(); g.drawImage(fondo, 0, 0); g.setTransform(S, 0, 0, S, ox, oy); const x0 = X0(), ww = WW(), tt = last / 1000;
      for (let i = 0; i < 34; i++) { const f = i / 34, w = (6 + f * 46) * (0.5 + 0.5 * Math.sin(tt * 2.1 + i * 2.4)); g.fillStyle = 'rgba(255,238,190,' + (0.75 - f * 0.45) + ')'; g.fillRect(236 - w / 2 + Math.sin(i * 7 + tt * 1.3) * (4 + f * 22), 324 + f * f * 78, w, 1.1 + f * 1.5); } // el sol en el río
      g.strokeStyle = 'rgba(40,50,70,.7)'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const x = x0 + ((tt * 14 + i * 34) % (ww + 200)) - 100, y = 150 + i * 9 + Math.sin(tt + i) * 5, a = Math.sin(tt * 6 + i) * 4; g.beginPath(); g.moveTo(x - 8, y - a); g.quadraticCurveTo(x - 3, y - 3, x, y); g.quadraticCurveTo(x + 3, y - 3, x + 8, y - a); g.stroke(); } // garzas
      { const x = 958, y = 356, a = wind / 60; g.fillStyle = '#d8d8d4'; g.fillRect(x, y - 96, 2.4, 96); g.beginPath(); g.moveTo(x + 1, y - 95); const s = a < 0 ? -1 : 1, L2 = 10 + 30 * Math.min(1, Math.abs(a)), c2 = 22 * (1 - Math.min(1, Math.abs(a))); for (let k = 0; k <= 6; k++) g.lineTo(x + 1 + s * L2 * k / 6, y - 95 + c2 * k / 6 + Math.sin(tt * 7 - k) * 1.6 * k / 6); for (let k = 6; k >= 0; k--) g.lineTo(x + 1 + s * L2 * k / 6, y - 79 + c2 * k / 6 + Math.sin(tt * 7 - k) * 1.6 * k / 6); g.fillStyle = '#2a6ac0'; g.fill(); } // la bandera marca el viento
      banco();
      { const f = Math.sin(tt * 2.2) * 1.2, gol = plan.length && plan[0][0] > t - 0.4 && cnt <= 0 && !over; figura({ ...EL, x: 118, y: 458, k: 0.9, agacha: gol ? 0.7 : 0.08, manos: gol ? [[18, -104], [22, -100]] : [[-13, -52 + f], [18, -56 + f]] }); if (gol) pelota(136, 458 - 98, tt, false, 11); }
      tablero(false);
      for (const b of balls) { const h = Math.max(0, SUELO - b.y) / 400; g.fillStyle = 'rgba(10,20,40,' + Math.max(0.05, 0.3 - h * 0.3) + ')'; g.beginPath(); g.ellipse(b.x + h * 30, SUELO + 3, 13 + h * 10, 4, 0, 0, 7); g.fill(); (b.e = b.e || []).push([b.x, b.y]); if (b.e.length > 9) b.e.shift(); if (!b.n) b.e.forEach((q, i) => { g.fillStyle = (b.oro ? 'rgba(255,214,90,' : 'rgba(255,170,100,') + i * 0.022 + ')'; g.beginPath(); g.arc(q[0], q[1], BR * (0.4 + i * 0.06), 0, 7); g.fill(); }); pelota(b.x, b.y, b.rot, b.oro, BR); }
      tablero(true); for (const b of balls) if (b.y < ARO.y - 4 || b.x < ARO.x - 46) pelota(b.x, b.y, b.rot, b.oro, BR);
      // jugador: pica la pelota, se agacha al cargar, salta y acompaña el tiro con la muñeca
      const [mx, my] = mano(), px = LUG[pos][0], carga = charge >= 0, z = carga ? 0.35 + Math.min(1, charge) * 0.6 : salto > 0 ? 0 : 0.18, espera = !over && cnt <= 0, tiro = salto > 0; let manos, pb = null; boteT = carga || tiro ? 0 : boteT + 1 / 60;
      if (tiro) manos = [[25, -120], [18, -112]]; else if (carga) { pb = [mx + 8, my + 4]; manos = [[13, -84], [24, -88]]; } else if (over && pts > rp) manos = [[-14, -126 + Math.sin(tt * 9) * 4], [20, -126 - Math.sin(tt * 9) * 4]]; else { const f = Math.abs(Math.cos(tt * 5.2)); pb = [px + 27, SUELO - BR - f * 34]; manos = [[26, -50 - f * 13 + (1 - f) * 2], [15, -52]]; }
      figura({ ...YO, x: px, y: SUELO, agacha: z, salto: jump, manos, cabeza: carga || tiro ? -0.18 : 0 }); if (pb && !over) { if (!carga) { g.fillStyle = 'rgba(10,20,40,.25)'; g.beginPath(); g.ellipse(pb[0], SUELO + 3, 12, 3.6, 0, 0, 7); g.fill(); } pelota(pb[0], pb[1], carga ? 0 : tt * 2, tiros % 3 === 2, BR); }
      if (espera && carga) { const a = ang * Math.PI / 180, v = 420 + charge * 640; for (let k = 1; k < 9; k++) { const q = k * 0.05; g.fillStyle = 'rgba(255,255,255,' + (0.95 - k * 0.09) + ')'; g.beginPath(); g.arc(mx + Math.cos(a) * v * q, my - Math.sin(a) * v * q + GR * q * q / 2, 3.6 - k * 0.26, 0, 7); g.fill(); } }
      if (carga) { const h = Math.min(1, charge) * 104; g.fillStyle = 'rgba(12,18,32,.82)'; g.beginPath(); g.roundRect(px - 66, SUELO - 146, 18, 114, 9); g.fill(); const q = g.createLinearGradient(0, SUELO - 38, 0, SUELO - 142); q.addColorStop(0, '#5ad07a'); q.addColorStop(0.6, '#f4d03a'); q.addColorStop(1, '#f0502e'); g.fillStyle = q; g.beginPath(); g.roundRect(px - 62, SUELO - 37 - h, 10, h, 5); g.fill(); }
      // marcador
      const f2 = '600 19px Fredoka, sans-serif', xl = Math.max(x0, 0), xr = Math.min(x0 + ww, VW), cx = (xl + xr) / 2, F = '700 32px Fredoka, sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(12,20,38,.78)'; g.beginPath(); g.roundRect(cx - 215, 18, 430, 50, 14); g.fill(); g.fillStyle = t < 10 ? '#c8402e' : '#2a5aa8'; g.beginPath(); g.roundRect(cx - 44, 18, 88, 50, 10); g.fill();
      const lab = (s, x, y, f, c, al) => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); }; lab('Vos', cx - 198, 50, f2, '#cfe0f8', 'left'); lab(pts, cx - 60, 54, F, '#ffd84a', 'right'); lab(Math.ceil(Math.max(0, t)), cx, 54, F, '#fff', 'center'); lab(rp, cx + 60, 54, F, '#fff', 'left'); lab(rival, cx + 198, 50, f2, '#f8cfc4', 'right');
      txt('Viento ' + (wind ? (wind > 0 ? '→ ' : '← ') + Math.abs(wind) : 'calmo') + '   ·   Ángulo ' + Math.round(ang) + '° (↑ ↓)   ·   Vale ' + LUG[pos][1] + (tiros % 3 === 2 ? ' +1 pelota de oro' : ''), cx, 94, f2, '#fff'); txt('Mantené apretado para cargar y soltá · ESC sale', cx, 546, f2, '#fff');
      if (cnt > 0) txt(cnt > 0.4 ? String(Math.ceil(cnt - 0.2)) : '¡Dale!', cx, 260, '700 90px Fredoka, sans-serif', '#fff'); if (msgT > 0) txt(msg, cx, 160 - (1.2 - msgT) * 14, '700 40px Fredoka, sans-serif', '#ffd84a');
      if (over) { g.fillStyle = 'rgba(8,14,28,.82)'; g.beginPath(); g.roundRect(cx - 330, 180, 660, 180, 24); g.fill(); txt(pts > rp ? '¡Ganaste ' + pts + ' a ' + rp + '!' : pts === rp ? 'Empate en ' + pts : 'Ganó ' + rival + ' ' + rp + ' a ' + pts, cx, 274, '700 46px Fredoka, sans-serif', pts > rp ? '#ffd84a' : '#ffb0a8'); txt('Tocá o ENTER para salir', cx, 326, f2, '#fff'); }
    }
    function upd(dt) {
      if (salto > 0) { salto -= dt; jump = Math.sin(Math.max(0, salto) / 0.35 * Math.PI) * 24; } else jump = 0;
      if (msgT > 0) msgT -= dt; if (red > 0) red -= dt; balls = balls.filter(b => { for (let k = 0; k < 4; k++) if (!paso(b, dt / 4)) return false; return true; });
      if (over) return; if (cnt > 0) { cnt -= dt; return; } t -= dt; while (plan.length && plan[0][0] > t) rp += plan.shift()[1];
      if (held.ArrowUp) ang = Math.min(76, ang + dt * 30); if (held.ArrowDown) ang = Math.max(40, ang - dt * 30); if (charge >= 0) charge = Math.min(1, charge + dt * 0.62); if (t <= 0 && !balls.some(b => !b.n)) over = true; if (t <= 0) charge = -1;
    }
    function loop(now) { const dt = Math.min(0.033, (now - last) / 1000); last = now; upd(dt); g.save(); draw(); g.restore(); if (!dead) raf = requestAnimationFrame(loop); }
    raf = requestAnimationFrame(loop);
    return { cerrar, upd, tirar, get st() { return { pts, rp, t, pos, wind, over, ang }; }, set(v) { if ('pos' in v) pos = v.pos; if ('wind' in v) wind = v.wind; if ('cnt' in v) cnt = v.cnt; if ('ang' in v) ang = v.ang; }, balls: () => balls };
  }
  function boot() { const C = window.Chipa; let busy = null; C.basquet = { play(o) { if (busy) return busy; return busy = new Promise(res => { C.openModal(C.basquet); C.basquet.cancha = crear(C, o || {}, r => { busy = null; C.basquet.cancha = null; C.closeModal(); res(r); }); }); } }; }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
