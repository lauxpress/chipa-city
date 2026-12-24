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
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#101722'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(S, 0, 0, S, ox, oy); const X0 = -ox / S, WW = cv.width / S, Y0 = -oy / S;
      const c = g.createLinearGradient(0, Y0, 0, 330); c.addColorStop(0, '#3f78c0'); c.addColorStop(0.7, '#f3b27a'); c.addColorStop(1, '#f7d9a0'); g.fillStyle = c; g.fillRect(X0, Y0, WW, 340 - Y0); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(250, 285, 34, 0, 7); g.fill();
      const r = g.createLinearGradient(0, 318, 0, 420); r.addColorStop(0, '#c98a62'); r.addColorStop(1, '#5a6f86'); g.fillStyle = r; g.fillRect(X0, 318, WW, 110); g.fillStyle = 'rgba(255,240,200,.35)'; for (let i = 0; i < 26; i++) g.fillRect(200 + Math.sin(i * 7 + last / 900) * 60 + i, 326 + i * 3.6, 60 - i, 1.4);
      g.strokeStyle = '#5b4a58'; g.lineWidth = 5; g.beginPath(); g.moveTo(X0, 300); g.lineTo(X0 + WW, 300); g.stroke(); g.lineWidth = 4; for (const x of [330, 560]) { g.beginPath(); g.moveTo(x - 20, 330); g.lineTo(x, 200); g.lineTo(x + 20, 330); g.stroke(); g.lineWidth = 1; for (let k = 1; k < 7; k++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, 206 + k * 5); g.lineTo(x + s * k * 17, 300); g.stroke(); } g.lineWidth = 4; }
      g.fillStyle = '#dcc48e'; g.fillRect(X0, 412, WW, 40); g.fillStyle = '#2f6fae'; g.fillRect(X0, 444, WW, 400); g.fillStyle = '#c8452e'; g.beginPath(); g.moveTo(640, 446); g.lineTo(980, 446); g.lineTo(1010, 520); g.lineTo(620, 520); g.fill(); g.strokeStyle = '#f4f4ee'; g.lineWidth = 3; g.beginPath(); g.moveTo(X0, 446); g.lineTo(X0 + WW, 446); g.stroke(); g.beginPath(); g.ellipse(846, 484, 400, 34, 0, 0, 7); g.stroke();
      // aro
      g.fillStyle = '#3a3f46'; g.fillRect(TAB + 30, 170, 10, SUELO - 150); g.fillRect(TAB + 6, 196, 30, 7); g.fillStyle = '#f6f6f2'; g.fillRect(TAB, ARO.y - 92, 7, 106); g.strokeStyle = '#d8302a'; g.lineWidth = 2; g.strokeRect(TAB, ARO.y - 44, 7, 34);
      const [mx, my] = mano(), px = LUG[pos][0], j = jump;
      // jugador
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(px, SUELO + 4, 24, 6, 0, 0, 7); g.fill(); const B = (x, y, w, h, c2) => { g.fillStyle = c2; g.fillRect(px + x, SUELO - y - j, w, h); }; B(-12, 34, 10, 34, '#d8a878'); B(3, 34, 10, 34, '#d8a878'); B(-14, 46, 28, 16, '#1f3f8a'); B(-14, 78, 28, 34, '#30c0e8'); B(-11, 102, 23, 23, '#d8a878'); B(-12, 106, 25, 8, '#1a1a1a'); B(4, 92, 3, 4, '#1a1a1a'); g.fillStyle = '#d8a878'; g.save(); g.translate(px + 8, SUELO - 74 - j); g.rotate(charge >= 0 ? -1.1 - charge * 0.5 : -1.2); g.fillRect(0, -4, 26, 8); g.restore();
      const ball = (x, y, rot, oro, R2) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = oro ? '#f4c93a' : '#e0702a'; g.beginPath(); g.arc(0, 0, R2, 0, 7); g.fill(); g.strokeStyle = '#4a2410'; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.moveTo(-R2, 0); g.lineTo(R2, 0); g.moveTo(0, -R2); g.lineTo(0, R2); g.stroke(); g.restore(); };
      if (!over && cnt <= 0) { ball(mx + 6, my, 0, tiros % 3 === 2, BR); const a = ang * Math.PI / 180, v = 420 + Math.max(0, charge) * 640; if (charge >= 0) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 1; k < 8; k++) { const q = k * 0.05; g.beginPath(); g.arc(mx + Math.cos(a) * v * q, my - Math.sin(a) * v * q + GR * q * q / 2, 3 - k * 0.25, 0, 7); g.fill(); } } }
      for (const b of balls) ball(b.x, b.y, b.rot, b.oro, BR);
      g.strokeStyle = '#f06a20'; g.lineWidth = 5; g.beginPath(); g.moveTo(ARO.x - ARO.r, ARO.y); g.lineTo(TAB, ARO.y); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; const nd = red > 0 ? 8 * Math.sin(red * 20) : 0; for (let k = 0; k <= 5; k++) { g.beginPath(); g.moveTo(ARO.x - ARO.r + k * 10, ARO.y); g.lineTo(ARO.x - 14 + k * 5.6 + nd, ARO.y + 40); g.stroke(); g.beginPath(); g.moveTo(ARO.x + ARO.r - k * 10, ARO.y); g.lineTo(ARO.x + 14 - k * 5.6 + nd, ARO.y + 40); g.stroke(); }
      // fuerza y ángulo
      if (charge >= 0) { g.fillStyle = 'rgba(10,12,20,.8)'; g.fillRect(px - 60, SUELO - 150, 16, 112); g.fillStyle = '#f0c030'; const h = Math.min(1, charge) * 108; g.fillRect(px - 58, SUELO - 40 - h, 12, h); }
      const F = '700 34px Fredoka, sans-serif', f2 = '600 20px Fredoka, sans-serif'; const xl = Math.max(X0, 0) + 24, xr = Math.min(X0 + WW, VW) - 24; txt('Vos ' + pts, xl, 56, F, '#ffd84a', 'left'); txt(rival + ' ' + rp, xr, 56, F, '#fff', 'right'); txt(Math.ceil(Math.max(0, t)) + ' s', 500, 56, F, t < 10 ? '#ff6a5a' : '#fff'); txt('Viento ' + (wind ? (wind > 0 ? '→ ' : '← ') + Math.abs(wind) : 'calmo') + '   Ángulo ' + Math.round(ang) + '° (↑ ↓)   Vale ' + LUG[pos][1] + (tiros % 3 === 2 ? ' +1 pelota de oro' : ''), 500, 90, f2, '#e8f0ff'); txt('Mantené apretado para cargar y soltá · ESC sale', 500, 546, f2, '#e8f0ff');
      if (cnt > 0) txt(cnt > 0.4 ? String(Math.ceil(cnt - 0.2)) : '¡Dale!', 500, 260, '700 90px Fredoka, sans-serif', '#fff'); if (msgT > 0) txt(msg, 500, 190, '700 40px Fredoka, sans-serif', '#ffd84a');
      if (over) { g.fillStyle = 'rgba(8,10,18,.8)'; g.fillRect(X0, 170, WW, 220); txt(pts > rp ? '¡Ganaste ' + pts + ' a ' + rp + '!' : pts === rp ? 'Empate en ' + pts : 'Ganó ' + rival + ' ' + rp + ' a ' + pts, 500, 270, '700 54px Fredoka, sans-serif', pts > rp ? '#ffd84a' : '#ffb0a8'); txt('Tocá o ENTER para salir', 500, 325, f2, '#fff'); }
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
