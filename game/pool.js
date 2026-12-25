// CHIPA CITY — pool (bola 8) en el Crash Pool Bar.  Chipa.pool.play({ dificultad: 1..10, rival }) → Promise<{ ok, metidas }>
// Mouse: apuntás moviendo, mantenés apretado para cargar y soltás. Teclado: ← → apuntan (Shift: fino), ESPACIO carga.
// ↑ ↓ dan efecto (corrido o retroceso). Si el otro hace falta, acomodás la blanca donde quieras.
// Sin rival en las opciones se juega la escalera del Crash: tres rivales, cada uno mejor que el anterior (se guarda en vida.S.pool).
// Táctil: arrastrá para apuntar y tirá de la barra de fuerza de la derecha.
(function () {
  'use strict';
  const TW = 1000, TH = 500, R = 12, PK = 24, COL = ['', '#f2c230', '#2456c8', '#d8302a', '#6a2f9a', '#e8782a', '#1f8a4c', '#8a2430', '#16161a'];
  const POCK = [[0, 0], [TW / 2, -7], [TW, 0], [0, TH], [TW / 2, TH + 7], [TW, TH]];
  const EF = [TW + 71, TH + 34];
  function crear(C, o, fin) {
    const cv = document.createElement('canvas'); Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: 50, touchAction: 'none', cursor: 'crosshair' }); document.body.appendChild(cv);
    const g = cv.getContext('2d'), rival = o.rival || 'El Zurdo Medina', dif = Math.max(1, Math.min(10, o.dificultad || 5));
    let S = 1, ox = 0, oy = 0, dpr = 1; const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; S = Math.min(cv.width / (TW + 210), cv.height / (TH + 230)); ox = (cv.width - TW * S) / 2; oy = (cv.height - TH * S) / 2 + 18 * S; }; size();
    const beep = (f, d, v) => { try { C.sfx.blip(f, d, v || 0.08); } catch (e) { /* mudo */ } };
    const B = [{ n: 0, x: 250, y: TH / 2 }], order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; let k = 0;
    for (let c = 0; c < 5; c++) for (let r = 0; r <= c; r++) B.push({ n: order[k++], x: 700 + c * (R * 1.76), y: TH / 2 + (r - c / 2) * (R * 2.04) });
    for (const b of B) { b.vx = b.vy = 0; b.in = false; }
    const W = B[0]; let turn = 0, group = [null, null], ang = 0, charge = -1, moving = false, first = null, potted = [], msg = o.intro || 'Rompés vos', msgT = o.intro ? 4 : 3, over = null, think = 0, aiAim = null, raf = 0, last = performance.now(), drag = false, bar = false, dead = false, stroke = 0, metidas = 0, efecto = 0, coloca = false, tiroA = 0;
    const kind = n => n === 8 ? 8 : n < 8 ? 'lisas' : 'rayadas', left = t => group[t] ? B.filter(b => !b.in && b.n && b.n !== 8 && kind(b.n) === group[t]).length : 7;
    const say = (t, s) => { msg = t; msgT = s || 2.6; };
    function shoot(a, p, ef) { const v = 120 + p * 1500; tiroA = a; W.ef = ef || 0; efecto = 0; W.vx = Math.cos(a) * v; W.vy = Math.sin(a) * v; moving = true; first = null; potted = []; charge = -1; stroke = 0; beep(240 + p * 200, 0.05, 0.12); }
    function step(dt) {
      const n = 6, h = dt / n;
      for (let s = 0; s < n; s++) {
        for (const b of B) { if (b.in) continue; b.x += b.vx * h; b.y += b.vy * h; const v = Math.hypot(b.vx, b.vy); if (v > 0) { const q = Math.max(0, v - (115 + v * 0.42) * h) / v; b.vx *= q; b.vy *= q; } }
        for (const b of B) {
          if (b.in) continue;
          if (POCK.some(([x, y]) => (b.x - x) ** 2 + (b.y - y) ** 2 < PK * PK)) { b.in = true; b.vx = b.vy = 0; potted.push(b.n); beep(150, 0.14, 0.14); continue; }
          const boca = POCK.some(([x, y]) => (b.x - x) ** 2 + (b.y - y) ** 2 < (PK + 7) ** 2); if (boca) continue;
          if (b.x < R && b.vx < 0) { b.x = R; b.vx *= -0.8; } if (b.x > TW - R && b.vx > 0) { b.x = TW - R; b.vx *= -0.8; } if (b.y < R && b.vy < 0) { b.y = R; b.vy *= -0.8; } if (b.y > TH - R && b.vy > 0) { b.y = TH - R; b.vy *= -0.8; }
        }
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          const a = B[i], b = B[j]; if (a.in || b.in) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d === 0) continue;
          const nx = dx / d, ny = dy / d, ov = (2 * R - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
          const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) continue; const J = v * 0.97; a.vx -= J * nx; a.vy -= J * ny; b.vx += J * nx; b.vy += J * ny; if (i === 0 && !first) { first = b.n; const q = W.ef * v * 0.62; a.vx += Math.cos(tiroA) * q; a.vy += Math.sin(tiroA) * q; } if (v > 40) beep(900 + Math.random() * 200, 0.02, Math.min(0.1, v / 6000));
        }
      }
      if (B.every(b => b.in || Math.abs(b.vx) + Math.abs(b.vy) < 3)) { for (const b of B) b.vx = b.vy = 0; moving = false; resolve(); }
    }
    const free = (x, y) => x > R && x < TW - R && y > R && y < TH - R && !B.some(b => b.n && !b.in && (b.x - x) ** 2 + (b.y - y) ** 2 < 4 * R * R);
    function resolve() {
      const me = turn, scratch = potted.includes(0), had = group[me], before = had ? left(me) + potted.filter(n => n && n !== 8 && kind(n) === had).length : 7;
      let foul = scratch || !first || had && (before > 0 ? kind(first) !== had : first !== 8) || !had && first === 8;
      if (potted.includes(8)) { const win = had && before === 0 && !foul; end(win ? me : 1 - me, win ? (me ? rival + ' metió la 8' : '¡Metiste la 8!') : (me ? rival + ' metió la 8 antes de tiempo' : 'Metiste la 8 antes de tiempo')); return; }
      const cols = potted.filter(n => n && n !== 8); if (!me) metidas += cols.length;
      if (!group[0] && cols.length && !foul) { group[me] = kind(cols[0]); group[1 - me] = group[me] === 'lisas' ? 'rayadas' : 'lisas'; say((me ? rival + ' va' : 'Vas') + ' con las ' + group[me]); }
      const good = !foul && cols.some(n => !had || kind(n) === had);
      if (scratch) { W.in = false; W.x = 250; W.y = TH / 2; for (let i = 0; i < 40 && !free(W.x, W.y); i++) W.y = R * 2 + (i * 53) % (TH - 4 * R); }
      if (foul) { say(scratch ? 'Se fue la blanca' : !first ? 'No tocó ninguna' : 'Tocó primero la que no era'); }
      if (!good) { turn = 1 - turn; if (!foul && !msgT) say(turn ? 'Tira ' + rival : 'Te toca'); } coloca = foul && turn === 0; if (coloca) say(rival + ' hizo falta: acomodá la blanca', 3); think = 1; aiAim = null; ang = Math.atan2(TH / 2 - W.y, 700 - W.x);
    }
    function end(w, t) { over = { w, t }; beep(w ? 160 : 880, 0.4, 0.15); }
    const clear = (x0, y0, x1, y1, skip) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l; return !B.some(b => { if (b.in || skip.includes(b)) return false; const t = (b.x - x0) * ux + (b.y - y0) * uy; if (t < 0 || t > l) return false; return Math.abs(-(b.x - x0) * uy + (b.y - y0) * ux) < 2 * R - 1; }); };
    function ai() {
      const mine = B.filter(b => b.n && !b.in && (group[1] ? (left(1) ? kind(b.n) === group[1] : b.n === 8) : b.n !== 8)); let best = null;
      for (const b of mine) for (const [px, py] of POCK) {
        const d = Math.hypot(px - b.x, py - b.y), ux = (px - b.x) / d, uy = (py - b.y) / d, gx = b.x - ux * 2 * R, gy = b.y - uy * 2 * R, dc = Math.hypot(gx - W.x, gy - W.y), cut = ((gx - W.x) * ux + (gy - W.y) * uy) / (dc || 1);
        if (cut < 0.25 || !clear(b.x, b.y, px, py, [b, W]) || !clear(W.x, W.y, gx, gy, [b, W])) continue; const sc = cut * 2 - d / 900 - dc / 1400; if (!best || sc > best.sc) best = { sc, a: Math.atan2(gy - W.y, gx - W.x), p: Math.min(0.85, 0.16 + (d + dc) / 2000 / Math.max(0.4, cut)) };
      }
      if (!best && mine.length) { const b = mine.sort((a, c) => Math.hypot(a.x - W.x, a.y - W.y) - Math.hypot(c.x - W.x, c.y - W.y)).find(b => clear(W.x, W.y, b.x, b.y, [b, W])) || mine[0]; best = { a: Math.atan2(b.y - W.y, b.x - W.x), p: 0.45 }; }
      const e = (11 - dif) * 0.0052; best.a += (Math.random() + Math.random() - 1) * e; return best;
    }
    // ---- entrada
    const toT = e => [(e.clientX * dpr - ox) / S, (e.clientY * dpr - oy) / S], mio = () => !over && !moving && turn === 0; const poner = (x, y) => { x = Math.max(R + 1, Math.min(TW - R - 1, x)); y = Math.max(R + 1, Math.min(TH - R - 1, y)); if (free(x, y)) { W.x = x; W.y = y; } }, soltar = () => { coloca = false; ang = Math.atan2(TH / 2 - W.y, 700 - W.x); beep(420, 0.05); };
    const down = e => { const [x, y] = toT(e); if (over) { cerrar(); return; } if (!mio()) return; if (coloca) { poner(x, y); if (e.pointerType !== 'touch') soltar(); else drag = true; return; } if (Math.hypot(x - EF[0], y - EF[1]) < 34) { efecto = Math.max(-1, Math.min(1, (EF[1] - y) / 20)); return; } if (x > TW + 40) { bar = true; charge = 0; return; } drag = true; ang = Math.atan2(y - W.y, x - W.x); if (e.pointerType !== 'touch') { charge = 0; stroke = 1; } };
    const mv = e => { const [x, y] = toT(e); if (!mio()) return; if (coloca) { if (drag || e.pointerType !== 'touch') poner(x, y); return; } if (bar) { charge = Math.max(0, Math.min(1, (y - 20) / (TH - 60))); return; } if (charge < 0 && (drag || e.pointerType !== 'touch')) ang = Math.atan2(y - W.y, x - W.x); };
    const up = () => { if (coloca) { if (drag) soltar(); drag = false; return; } if (mio() && charge > 0.03 && (bar || stroke)) shoot(ang, charge, efecto); else charge = -1; drag = bar = false; stroke = 0; };
    const held = {}, kd = e => { e.stopImmediatePropagation(); if (e.code === 'Escape') { over ? cerrar() : (over = { w: 1, t: 'Dejaste la mesa' }); } else if (over && !e.repeat && /Enter|Space/.test(e.code)) cerrar(); else { held[e.code] = true; if (coloca && mio()) { if (/Space|Enter/.test(e.code) && !e.repeat) soltar(); } else if (e.code === 'Space' && mio() && !e.repeat) { charge = 0; stroke = 2; } } e.preventDefault(); };
    const ku = e => { held[e.code] = false; if (e.code === 'Space' && stroke === 2) up(); };
    cv.addEventListener('pointerdown', down); addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('resize', size);
    function cerrar() { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('resize', size); cv.remove(); fin({ ok: !!over && over.w === 0, metidas }); }
    // ---- dibujo
    const bola = (x, y, n, r) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + r * 0.3, y + r * 0.35, r, 0, 7); g.fill(); g.fillStyle = n === 0 || n > 8 ? '#f6f3ea' : COL[n]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (n > 8) { g.save(); g.clip(); g.fillStyle = COL[n - 8]; g.fillRect(x - r, y - r * 0.55, 2 * r, r * 1.1); g.restore(); } if (n) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.46, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '700 ' + r * 0.7 + 'px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y + 0.5); } g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.4, r * 0.22, 0, 7); g.fill(); };
    // el salón del Crash visto desde arriba: piso de cemento gastado, mesas de madera con asientos rojos, las bochas del bowling y el neón violeta de la barra
    function salon() {
      const n = g.createRadialGradient(TW + 260, -40, 20, TW + 260, -40, 420); n.addColorStop(0, 'rgba(120,60,255,.5)'); n.addColorStop(1, 'rgba(120,60,255,0)'); g.fillStyle = n; g.fillRect(TW - 200, -480, 900, 900);
      const caja = (x, y, w, h, c, q = 5) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x + 6, y + 7, w, h, q); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };
      for (const [x, y] of [[-260, 20], [-260, 300], [TW + 140, 20], [TW + 140, 300]]) { for (const dy of [-46, 126]) for (const dx of [4, 60]) caja(x + dx, y + dy, 46, 38, '#a81f24'); caja(x, y, 110, 118, '#b98a4c'); g.fillStyle = 'rgba(80,45,15,.35)'; for (let k = 16; k < 110; k += 18) g.fillRect(x + k, y, 1.5, 118); }
      ['#8a1c34', '#c42a30', '#1f8a56', '#8a1c34', '#1f8a56', '#c42a30'].forEach((c, k) => { const x = -224 + (k % 2) * 40, y = TH + 50 + (k >> 1) * 40, r = 18; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - 6, y - 6, 4.5, 0, 7); g.fill(); });
    }
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0); const bg = g.createRadialGradient(cv.width / 2, cv.height / 2, 50, cv.width / 2, cv.height / 2, cv.width * 0.7); bg.addColorStop(0, '#5a5650'); bg.addColorStop(0.6, '#2a2826'); bg.addColorStop(1, '#0c0b0e'); g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(S, 0, 0, S, ox, oy);
      salon();
      g.fillStyle = '#5a2f1a'; g.beginPath(); g.roundRect(-44, -44, TW + 88, TH + 88, 22); g.fill(); g.fillStyle = '#7a4526'; g.beginPath(); g.roundRect(-36, -36, TW + 72, TH + 72, 16); g.fill();
      g.fillStyle = '#0f6a5c'; g.fillRect(-14, -14, TW + 28, TH + 28); const f = g.createRadialGradient(TW / 2, TH / 2, 60, TW / 2, TH / 2, 640); f.addColorStop(0, '#2fc0a0'); f.addColorStop(1, '#158a76'); g.fillStyle = f; g.fillRect(0, 0, TW, TH);
      g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(250, 0); g.lineTo(250, TH); g.stroke(); g.fillStyle = '#050505'; for (const [x, y] of POCK) { g.beginPath(); g.arc(x, y, PK, 0, 7); g.fill(); }
      const a = turn ? (aiAim ? aiAim.a : null) : ang;
      if (coloca && mio()) { g.strokeStyle = '#ffd84a'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.beginPath(); g.arc(W.x, W.y, R + 9 + Math.sin(last / 160) * 2, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 1.5; }
      if (!moving && !over && a !== null && !coloca) {
        const ux = Math.cos(a), uy = Math.sin(a); let t = 1e9, hit = null; for (const b of B) { if (!b.n || b.in) continue; const dx = b.x - W.x, dy = b.y - W.y, l = dx * ux + dy * uy, d2 = dx * dx + dy * dy - l * l; if (l > 0 && d2 < 4 * R * R) { const q = l - Math.sqrt(4 * R * R - d2); if (q < t) { t = q; hit = b; } } }
        const tw = Math.min(ux > 0 ? (TW - R - W.x) / ux : ux < 0 ? (R - W.x) / ux : 1e9, uy > 0 ? (TH - R - W.y) / uy : uy < 0 ? (R - W.y) / uy : 1e9); if (tw < t) { t = tw; hit = null; }
        const hx = W.x + ux * t, hy = W.y + uy * t;
        if (!turn) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(W.x, W.y); g.lineTo(hx, hy); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(hx, hy, R, 0, 7); g.stroke(); if (hit) { const nx = (hit.x - hx) / (2 * R), ny = (hit.y - hy) / (2 * R); g.strokeStyle = '#ffd84a'; g.beginPath(); g.moveTo(hit.x, hit.y); g.lineTo(hit.x + nx * 60, hit.y + ny * 60); g.stroke(); } }
        const back = R + 8 + Math.max(0, charge) * 90; g.strokeStyle = '#d8b07a'; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(W.x - ux * back, W.y - uy * back); g.lineTo(W.x - ux * (back + 330), W.y - uy * (back + 330)); g.stroke(); g.strokeStyle = '#3a6ad0'; g.beginPath(); g.moveTo(W.x - ux * back, W.y - uy * back); g.lineTo(W.x - ux * (back + 6), W.y - uy * (back + 6)); g.stroke(); g.lineWidth = 1.5;
      }
      for (const b of B) if (!b.in) bola(b.x, b.y, b.n, R);
      // barra de fuerza
      g.fillStyle = '#1a1420'; g.beginPath(); g.roundRect(TW + 58, 20, 26, TH - 40, 10); g.fill(); const p = Math.max(0, charge); g.fillStyle = p > 0.75 ? '#e8364a' : p > 0.4 ? '#f0c030' : '#3fbf6a'; g.beginPath(); g.roundRect(TW + 61, 23, 20, (TH - 46) * p, 8); g.fill();
      // efecto: dónde le pega el taco a la blanca
      g.fillStyle = '#f6f3ea'; g.beginPath(); g.arc(EF[0], EF[1], 25, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(EF[0] - 25, EF[1]); g.lineTo(EF[0] + 25, EF[1]); g.stroke(); g.fillStyle = '#d8302a'; g.beginPath(); g.arc(EF[0], EF[1] - efecto * 17, 5.5, 0, 7); g.fill();
      g.textBaseline = 'alphabetic'; g.font = '700 27px Fredoka, sans-serif'; g.textAlign = 'left'; g.fillStyle = turn ? '#8a7f8f' : '#ffd84a'; g.fillText('Vos' + (group[0] ? ' · ' + group[0] + ' · faltan ' + (left(0) || 'la 8') : ''), -30, -62); g.textAlign = 'right'; g.fillStyle = turn ? '#ffd84a' : '#8a7f8f'; g.fillText(rival + (group[1] ? ' · ' + group[1] + ' · faltan ' + (left(1) || 'la 8') : ''), TW + 30, -62);
      g.textAlign = 'center'; g.fillStyle = '#e8dfe4'; g.font = '600 19px Fredoka, sans-serif'; g.fillText(coloca ? 'Mové la blanca y hacé clic (o flechas y ESPACIO) para dejarla' : 'Mové para apuntar · mantené apretado y soltá · ↑ ↓ efecto · ESC sale', TW / 2, TH + 76);
      if (msgT > 0 && !over) { g.font = '700 34px Fredoka, sans-serif'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(msg, TW / 2, TH / 2 - 60); g.fillStyle = '#fff'; g.fillText(msg, TW / 2, TH / 2 - 60); }
      if (over) { g.fillStyle = 'rgba(8,6,12,.8)'; g.fillRect(-60, 130, TW + 120, 240); g.fillStyle = over.w ? '#e8a0a8' : '#ffd84a'; g.font = '700 58px Fredoka, sans-serif'; g.fillText(over.w ? 'Ganó ' + rival : '¡Ganaste!', TW / 2, 235); g.fillStyle = '#fff'; g.font = '600 24px Fredoka, sans-serif'; g.fillText(over.t + ' · tocá o ENTER para salir', TW / 2, 290); }
    }
    function loop(now) {
      const dt = Math.min(0.033, (now - last) / 1000); last = now; if (msgT > 0) msgT -= dt;
      if (!over) {
        if (moving) step(dt);
        else if (turn) { think -= dt; if (!aiAim) { if (think < 0.4) aiAim = ai(); } else { charge = Math.max(0, aiAim.p * (1 - Math.max(0, think) / 0.4)); if (think <= -0.25) { const q = aiAim; shoot(q.a, q.p); aiAim = null; } } }
        else if (coloca) { const q = dt * (held.ShiftLeft ? 90 : 320); if (held.ArrowLeft || held.ArrowRight) poner(W.x + (held.ArrowRight ? q : -q), W.y); if (held.ArrowUp || held.ArrowDown) poner(W.x, W.y + (held.ArrowDown ? q : -q)); }
        else { if (held.ArrowUp) efecto = Math.min(1, efecto + dt * 1.6); if (held.ArrowDown) efecto = Math.max(-1, efecto - dt * 1.6); if (held.ArrowLeft) ang -= dt * (held.ShiftLeft ? 0.15 : 1); if (held.ArrowRight) ang += dt * (held.ShiftLeft ? 0.15 : 1); if (stroke) charge = Math.min(1, charge + dt * 0.75); }
      }
      draw(); if (!dead) raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return { B, ai, shoot, get coloca() { return coloca; }, poner, soltar, step, cerrar, get st() { return { turn, group, over, moving, metidas }; }, sim(t) { for (let i = 0; i < t * 60 && moving; i++) step(1 / 60); } };
  }
  function boot() {
    const C = window.Chipa; let busy = null;
    // la escalera del Crash: ganarle a uno habilita al siguiente
    const RIV = [['El Zurdo Medina', 3, 'Arrancás con el Zurdo. Le erra a las largas.'], ['La Colo Benítez', 6, 'La Colo no perdona las fáciles.'], ['El Dueño del Crash', 9, 'El Dueño. Nadie le ganó en su mesa.']];
    const nivel = () => Math.min(RIV.length - 1, (C.vida && C.vida.S.pool) || 0);
    C.pool = { RIV, get nivel() { return nivel(); }, play(o) {
      if (busy) return busy; const esc = !(o && o.rival), n = nivel(), q = Object.assign(esc ? { rival: RIV[n][0], dificultad: RIV[n][1], intro: RIV[n][2] } : {}, o);
      return busy = new Promise(res => { C.openModal(C.pool); C.pool.mesa = crear(C, q, r => { busy = null; C.pool.mesa = null; C.closeModal(); if (esc && r.ok && C.vida) { C.vida.S.pool = Math.max(C.vida.S.pool || 0, n + 1); C.vida.save(); r.siguiente = RIV[n + 1] && RIV[n + 1][0]; r.campeon = n === RIV.length - 1; } res(r); }); });
    } };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
