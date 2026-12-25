// CHIPA CITY — los corsos: público en las tribunas, desfile de comparsas y el juego de ritmo para bailar con ellas.
// La pista y las tribunas las arma zonas.js (ZONAS.corso). Acá va lo que se mueve: render3d.js llama a dibujar() en cada
// cuadro y game.js corre paso() por C.hooks. Desfilan de noche; de día, ENTER en el portal adelanta el reloj.
(function () {
  'use strict';
  const TS = 12, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const K = window.CORSOS = { t: 0, activo: false };
  // colores propios del juego (no son los vestuarios reales de cada comparsa)
  const GRUPOS = [
    { n: 'ARÁ BERÁ', c: ['#2aa8f0', '#f2f4f6', '#f4d040'], p: ['#2aa8f0', '#7fd4ff', '#ffffff'] },
    { n: 'SAPUCAY', c: ['#e8303a', '#f4c020', '#2a2a30'], p: ['#ff4a3a', '#ff9a20', '#ffe040'] },
    { n: 'COPACABANA', c: ['#2fa85a', '#f4e8c0', '#e85aa0'], p: ['#35d070', '#c8f060', '#ff70b0'] },
  ];
  const PIEL = ['#c89a70', '#a87850', '#e0b890', '#8a5c3c'], VEL = 21, LARGO = 520, BPM = 132, PASO = 60 / BPM;
  let C = null, Q = null, ciclo = 0, baile = null, saved = { record: 0 };
  const KEY = 'chipacity.corsos.v1';
  const cabeza = i => ((K.t * VEL + i * ciclo / GRUPOS.length) % ciclo) - 60;                 // dónde va la punta de cada comparsa
  const hora = () => C.vida ? C.vida.S.hora : 21, deNoche = () => { const h = hora(); return h >= 20 || h < 4; };
  const eje = (x, y) => [(x - Q.ax) * Q.ux + (y - Q.ay) * Q.uy, -(x - Q.ax) * Q.uy + (y - Q.ay) * Q.ux];

  // ---------------------------------------------------------------- dibujo. D: { ent, part, limb, pluma, colOf, halo, addLight, vis, K, t }
  function bailarin(D, x, y, a, f, g, tipo, o) {
    const s = Math.sin(f), b = Math.abs(Math.sin(f)) * 1.3, c = D.colOf, piel = c(o ? o.skin : PIEL[(tipo * 7 + (x | 0)) & 3]), c1 = c(o ? o.shirt : g.c[0]), c2 = c(g.c[1]), oro = c(g.c[2]);
    D.ent(x, y, b, a + s * 0.22);
    D.limb(0, 1.15, 3.9, 1.8, 1.8, 3.9, s * 0.6, piel); D.limb(0, -1.15, 3.9, 1.8, 1.8, 3.9, -s * 0.6, piel);
    D.part(0, 0, 4.5, 2.5, 4.4, 1.5, c1); D.part(0, 0, 5.9, 2, 3.7, 1.4, piel); D.part(0, 0, 7.1, 2.4, 4.3, 1.3, c1); D.part(0, 0, 8, 2.6, 4.6, 0.6, oro);
    if (tipo === 2) { D.limb(0, 3, 7.4, 1.4, 1.4, 3.4, -1.1 + s * 0.5, piel); D.limb(0, -3, 7.4, 1.4, 1.4, 3.4, -1.1 - s * 0.5, piel); D.part(3.6, 0, 5, 4, 5, 4, c2); D.part(3.6, 0, 7.1, 4.2, 5.2, 0.5, c1); } // tambor
    else { D.limb(0, 3, 7.4, 1.4, 1.4, 3.6, 2.5 + s * 0.5, piel); D.limb(0, -3, 7.4, 1.4, 1.4, 3.6, 2.5 - s * 0.5, piel); }
    D.part(0, 0, 9.5, 2.9, 2.9, 2.9, piel); D.part(0, 0, 11.2, 3.2, 3.4, 0.9, oro);
    const n = tipo === 0 ? 9 : 5, l = tipo === 0 ? 17 : tipo === 1 ? 9 : 5;                      // espaldar de plumas
    for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; D.pluma(tipo === 0 ? -1.8 : -0.4, u * 1.4, tipo === 0 ? 7 : 11, u * (tipo === 0 ? 1.45 : 0.9) + s * 0.08, l * (1 - 0.16 * Math.abs(u)), tipo === 0 ? 2.5 : 1.3, c(g.p[(i + tipo) % 3])); }
  }
  function carroza(D, s, g, i) {
    const [x, y] = Q.at(s, 0), a = Math.atan2(Q.uy, Q.ux), c = D.colOf, c1 = c(g.c[0]), c2 = c(g.c[1]), oro = c(g.c[2]); D.ent(x, y, 0, a);
    D.part(0, 0, 5, 96, 40, 7, c1); D.part(0, 0, 2, 92, 42, 3, c2); D.part(0, 0, 9, 90, 36, 1.4, oro);
    D.part(-22, 0, 14, 34, 26, 9, c2); D.part(-26, 0, 21, 22, 18, 6, c1); D.part(-28, 0, 25, 14, 12, 3, oro);
    for (let k = 0; k < 13; k++) { const u = k / 6 - 1; D.pluma(-40, u * 6, 12, u * 1.5, 46 - 14 * u * u, 5.4, c(g.p[k % 3])); }     // cola de pavo real
    D.part(42, 0, 15, 9, 15, 11, oro); D.part(47, 4, 17, 1.4, 3.6, 3, c('#ffffff')); D.part(47, -4, 17, 1.4, 3.6, 3, c('#ffffff')); D.part(47.6, 4, 17, 1, 1.4, 1.6, c('#141418')); D.part(47.6, -4, 17, 1, 1.4, 1.6, c('#141418')); D.part(47, 0, 12, 1.6, 7, 1.6, c('#d8202c')); // máscara
    for (let k = 0; k < 5; k++) D.pluma(41, (k - 2) * 2.6, 20, (k - 2) * 0.32, 11, 2.6, c(g.p[(k + 1) % 3]));
    for (let k = 0; k < 9; k++) for (const m of [-1, 1]) { const on = (k + Math.floor(D.t * 5)) % 3, q = Q.at(s - 44 + k * 11, m * 21); if (D.vis(q[0], q[1])) D.halo(q[0], q[1], 5, on ? 4.5 : 8, c(g.p[k % 3]), 0.35 + 0.6 * D.K); }
    if (D.K > 0.1) D.addLight(x, y, 6, 150, 1.9, 1.5, 1.2, 0, 1, 0, 1, 30);
    const [rx, ry] = Q.at(s - 26, 0); D.alto = 27; bailarin(D, rx, ry, a, D.t * TAU / PASO / 2 + i, g, 0); D.alto = 0;                  // la reina
    for (const m of [-1, 1]) { const [bx, by] = Q.at(s + 18, m * 11); D.alto = 10; bailarin(D, bx, by, a, D.t * TAU / PASO / 2 + m, g, 1); D.alto = 0; }
  }
  const PUB = ['#e8e8e0', '#d8343a', '#2a7ad0', '#f4c020', '#2f9a55', '#e87ab0', '#3a3a44', '#f08a30'];
  function publico(D) {
    Q.tramos.forEach(([s0, s1], i) => {
      const [mx, my] = Q.at((s0 + s1) / 2, 0); if (!D.cerca(mx, my, 420)) return;
      const h = i % 3 === 1 ? 3.2 : 4.4, n = Math.floor((s1 - s0) / 8.6);
      for (const m of [-1, 1]) for (let f = 0; f < Q.filas; f++) for (let k = 0; k < n; k++) {
        const u = hash(i * 100 + k, f, m + 5); if (u > 0.72) continue; const [x, y] = Q.at(s0 + (k + 0.5) * 8.6 + (u - 0.36) * 4, m * (Q.t0 + (f + 0.45) * Q.paso)); if (!D.vis(x, y)) continue;
        const v = hash(k, i, f * 3 + m), sal = v < 0.55 ? Math.abs(Math.sin(D.t * TAU / PASO / 2 + (v < 0.2 ? 0.6 : 0))) * 2.2 : 0;
        D.ent(x, y, (f + 1) * h + sal, Math.atan2(-Q.ux * m, Q.uy * m)); D.part(0, 0, 3.4, 2, 4, 6, D.colOf(PUB[(v * 80 | 0) % 8])); D.part(0, 0, 7.8, 2.6, 2.6, 2.6, D.colOf(PIEL[(u * 90 | 0) % 4]));
        if (v < 0.16) { D.part(0, 2.4, 9, 1.1, 1.1, 5, D.colOf(PIEL[(u * 90 | 0) % 4])); D.part(0, 2.6, 12, 0.6, 5, 3.4, D.colOf(PUB[(u * 70 | 0) % 8])); } // banderitas
      }
    });
  }
  K.dibujar = function (D) {
    if (!K.activo || !D.cerca((Q.ax + Q.bx) / 2, (Q.ay + Q.by) / 2, Q.l / 2 + 500)) return;
    publico(D); const a = Math.atan2(Q.uy, Q.ux), ph = D.t * TAU / PASO / 2;
    GRUPOS.forEach((g, i) => {
      const s = cabeza(i), va = (q, t) => { const p = Q.at(q, t); return q > -30 && q < Q.l + 30 && D.vis(p[0], p[1]) ? p : null; };
      let p = va(s, 0); if (p) { // estandarte con el nombre
        for (const m of [-1, 1]) { const q = Q.at(s, m * 17); bailarin(D, q[0], q[1], a, ph + m, g, 1); D.ent(q[0], q[1], 0, a); D.part(2.4, 0, 12, 0.7, 0.7, 24, D.colOf('#c8b890')); }
        K.cartel(D, i, p, a, g);
      }
      for (let f = 0; f < 6; f++) for (let k = -2; k <= 2; k++) { if (p = va(s - 34 - f * 21, k * 12.4 + (f & 1 ? 3 : -3))) bailarin(D, p[0], p[1], a, ph + f * 0.7, g, f === 0 || f === 3 ? 0 : 1); }
      if (va(s - 215, 0) || va(s - 265, 0) || va(s - 165, 0)) carroza(D, s - 215, g, i);
      for (let f = 0; f < 5; f++) for (let k = -2; k <= 2; k++) if (p = va(s - 295 - f * 16, k * 12)) bailarin(D, p[0], p[1], a, ph + k * 0.3, g, 2);
      for (let k = 0; k < 14; k++) { const u = (hash(k, i, 5) + D.t * 0.22) % 1, q = va(s - 30 - hash(k, i, 6) * 380, (hash(k, i, 7) - 0.5) * 60); if (q) { D.ent(q[0], q[1], 62 * (1 - u), D.t * 3 + k); D.part(0, 0, 0, 1.6, 1.1, 0.4, D.colOf(g.p[k % 3])); } } // papel picado
    });
    if (baile) { const p = C.player; bailarin(D, p.x, p.y, a, baile.pose, GRUPOS[baile.i], 0, p.spr.o || { skin: '#d8a878', shirt: '#30c0e8' }); }
  };

  // ---------------------------------------------------------------- batucada: secuencia de semicorcheas, más fuerte cerca de los tambores
  let sem = 0, nSem = 0; const SURDO = [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0], REP = [1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0];
  function musica(dt) {
    if ((sem += dt) < PASO / 4) return; sem -= PASO / 4; nSem = (nSem + 1) % 16; const o = C.player, [s, t] = eje(o.x, o.y); let v = 0;
    for (let i = 0; i < GRUPOS.length; i++) v = Math.max(v, 1 - Math.hypot(s - cabeza(i) + 325, t) / 900); if (baile) v = 1; if (v <= 0.03) return;
    if (SURDO[nSem]) C.sfx.burst(0.24, 0.55 * v, nSem === 8 ? 130 : 95); C.sfx.burst(0.04, (nSem % 4 === 0 ? 0.13 : 0.06) * v, 7000); if (REP[nSem]) C.sfx.burst(0.07, 0.14 * v, 1300 + (nSem % 3) * 420);
    if (nSem === 4 || nSem === 7 || nSem === 12) C.sfx.blip(nSem === 7 ? 830 : 660, 0.05, 0.035 * v);
  }

  // ---------------------------------------------------------------- bailar: apretar la flecha cuando llega al aro, al ritmo
  const DIR = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'], TECLA = { KeyA: 0, KeyW: 1, KeyS: 2, KeyD: 3 }, GLIFO = ['←', '↑', '↓', '→'], COL = ['#ff5a8a', '#ffd040', '#40d0ff', '#60e070'], DUR = 48;
  let ui = null, cx = null;
  function empezar(i) {
    const notas = []; for (let b = 6, n = 0; b * PASO < DUR - 2; b++, n++) { const dens = clamp(b / 70, 0.15, 0.8); if (hash(n, i, C.player.score) < 0.12) continue; notas.push({ t: b * PASO, d: (hash(n * 31 + 7, i * 17 + 3, C.player.score) * 4) | 0 }); if (hash(n, 9, i) < dens * 0.45) notas.push({ t: (b + 0.5) * PASO, d: (hash(n * 13 + 5, i * 29 + 1, C.player.score) * 4) | 0 }); }
    baile = { i, t: 0, notas, pts: 0, combo: 0, mejor: 0, bien: 0, pose: 0, golpe: 0, txt: '', txtT: 0, onda: 0.5 }; C.player.baile = true; C.showMsg('¡BAILÁ CON ' + GRUPOS[i].n + '!', 2.5, true); ui.style.display = 'block';
  }
  function terminar(cortado) {
    const b = baile; baile = null; C.player.baile = false; ui.style.display = 'none'; const [s] = eje(C.player.x, C.player.y), q = Q.at(clamp(s, 30, Q.l - 30), 0); C.player.x = q[0]; C.player.y = q[1];
    if (cortado) { C.showMsg('DEJASTE LA COMPARSA', 1.6); return; }
    const plata = Math.round(b.pts / 10) * 10, pc = b.bien / b.notas.length, nuevo = b.pts > saved.record; if (nuevo) { saved.record = b.pts; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* sin guardado */ } }
    C.player.score += plata; C.savePlayer(); C.showMsg((pc > 0.9 ? '¡REINA DE LA NOCHE!' : pc > 0.65 ? '¡APLAUSO, MEDALLA Y BESO!' : pc > 0.35 ? 'ZAFASTE, CHAMIGO' : 'DOS PIES IZQUIERDOS') + ' +$' + plata + (nuevo ? ' · RÉCORD' : ''), 4, true);
  }
  function tecla(e) {
    if (!baile) return false; if (e.code === 'Escape' || e.code === 'Enter') { if (baile.t > 1) terminar(true); return true; }
    const d = DIR.indexOf(e.code) >= 0 ? DIR.indexOf(e.code) : TECLA[e.code]; if (d === undefined) return false; if (e.repeat) return true;
    let m = null, bd = 0.17; for (const n of baile.notas) if (!n.ok && !n.mal && n.d === d && Math.abs(n.t - baile.t) < bd) { bd = Math.abs(n.t - baile.t); m = n; }
    if (m) { m.ok = true; baile.bien++; baile.combo++; baile.mejor = Math.max(baile.mejor, baile.combo); const per = bd < 0.07; baile.pts += Math.round((per ? 14 : 8) * (1 + Math.min(baile.combo, 40) / 40)); baile.txt = per ? '¡SAPUCAY!' : 'BIEN'; baile.txtT = 0.5; baile.golpe = 1; baile.onda = Math.min(1, baile.onda + 0.05); C.sfx.blip([523, 659, 784, 880][d], 0.09, 0.09); }
    else { baile.combo = 0; baile.txt = 'UY'; baile.txtT = 0.4; baile.onda = Math.max(0, baile.onda - 0.06); C.sfx.burst(0.06, 0.12, 300); }
    return true;
  }
  function pintar() {
    const b = baile, w = 520, h = 118, X = 92; cx.setTransform(2, 0, 0, 2, 0, 0); cx.clearRect(0, 0, w, h); cx.fillStyle = 'rgba(18,22,34,.86)'; cx.beginPath(); cx.roundRect(0, 0, w, h, 18); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fillRect(16, 34, w - 32, 50); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineWidth = 3; cx.strokeStyle = b.golpe > 0 ? '#ffffff' : 'rgba(255,255,255,.6)'; cx.beginPath(); cx.arc(X, 59, 22 + b.golpe * 5, 0, 7); cx.stroke();
    for (const n of b.notas) { const x = X + (n.t - b.t) * 190; if (n.ok || x < 20 || x > w - 24) continue; cx.globalAlpha = n.mal ? 0.25 : 1; cx.fillStyle = COL[n.d]; cx.beginPath(); cx.arc(x, 59, 18, 0, 7); cx.fill(); cx.fillStyle = '#10131c'; cx.font = '900 22px Arial'; cx.fillText(GLIFO[n.d], x, 60); } cx.globalAlpha = 1;
    cx.font = '700 15px Fredoka, system-ui, sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText(b.pts + ' puntos', 18, 18); cx.fillStyle = '#ffd84a'; if (b.combo > 2) cx.fillText('racha ' + b.combo, 128, 18); cx.textAlign = 'right'; cx.fillStyle = '#9fb0d0'; cx.fillText('récord ' + saved.record, w - 18, 18);
    cx.textAlign = 'left'; cx.fillStyle = '#9fb0d0'; cx.fillText('Público', 18, 101); cx.fillStyle = 'rgba(255,255,255,.14)'; cx.beginPath(); cx.roundRect(84, 95, 180, 12, 6); cx.fill(); cx.fillStyle = b.onda > 0.6 ? '#60e070' : b.onda > 0.3 ? '#ffd040' : '#ff5a5a'; cx.beginPath(); cx.roundRect(84, 95, 180 * Math.max(0.04, b.onda), 12, 6); cx.fill();
    cx.textAlign = 'right'; cx.fillStyle = '#ffffff'; cx.fillText(b.txtT > 0 ? b.txt : 'Flechas al ritmo · ENTER para salir', w - 18, 101);
  }

  // ---------------------------------------------------------------- cada paso
  let avisoT = 0, crono = 0;
  const junto = () => { const o = C.player; if (o.car || o.dead || o.para) return null; const [s, t] = eje(o.x, o.y); if (s < -120 || s > Q.l + 120 || Math.abs(t) > Q.w + 14) return null; if (!K.activo) return (s < 160 || s > Q.l - 160) ? { dia: true } : null;
    for (let i = 0; i < GRUPOS.length; i++) { const d = s - cabeza(i); if (d > -400 && d < 150 && cabeza(i) > 0 && cabeza(i) < Q.l - 60) return { i }; } return null; };
  function paso(dt) {
    K.t += dt; K.activo = deNoche(); const o = C.player.car || C.player; if (Math.abs(o.x - Q.ax) > 2600 || Math.abs(o.y - Q.ay) > 5600) { if (baile) terminar(true); return; }
    if (K.activo) musica(dt);
    if (baile) {
      const b = baile, p = C.player; if (p.dead || !K.activo) return terminar(true); b.t += dt; b.golpe = Math.max(0, b.golpe - dt * 5); b.txtT -= dt; b.pose = K.t * TAU / PASO / 2 + b.golpe * 0.6; b.onda = Math.max(0, b.onda - dt * 0.006);
      for (const n of b.notas) if (!n.ok && !n.mal && b.t - n.t > 0.17) { n.mal = true; b.combo = 0; b.onda = Math.max(0, b.onda - 0.05); }
      const s = Math.min(cabeza(b.i) + 30, Q.l - 20), q = Q.at(s, Math.sin(b.t * 0.7) * 14); p.x = q[0]; p.y = q[1]; p.vx = p.vy = 0; p.z = 0; p.a = Math.atan2(Q.uy, Q.ux); if ((crono -= dt) <= 0) { crono = 1 / 40; pintar(); }
      if (b.t > DUR || cabeza(b.i) > Q.l - 40) terminar(false); return;
    }
    if ((avisoT -= dt) <= 0) { avisoT = 1.2; const j = junto(); if (j) C.showMsg(j.dia ? 'ENTER · QUE EMPIECE LA NOCHE DE CORSOS' : 'ENTER · BAILAR CON ' + GRUPOS[j.i].n, 1.5); }
  }
  function interactuar() { if (baile) return true; const j = junto(); if (!j) return false; if (j.dia) { if (C.vida) C.vida.setHora(20.6); C.showMsg('¡ARRANCAN LOS CORSOS!', 3, true); } else empezar(j.i); return true; }
  function boot() {
    C = window.Chipa; Q = window.ZONAS && window.ZONAS.corso; if (!Q) return; ciclo = Q.l + LARGO + 60; K.GRUPOS = GRUPOS;
    try { Object.assign(saved, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* guardado roto: de cero */ }
    ui = document.createElement('canvas'); ui.id = 'v-baile'; ui.width = 1040; ui.height = 236; ui.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);width:min(520px,94vw);z-index:7;display:none;pointer-events:none'; document.body.appendChild(ui); cx = ui.getContext('2d');
    const st = document.createElement('style'); st.textContent = 'body.tc-on #v-baile { bottom: auto !important; top: 56px; }'; document.head.appendChild(st);
    const [x, y] = Q.at(0, 0); C.icons.push({ x, y, color: '#e04ab0', ch: '♪', name: 'Corsódromo' });
    C.hooks.update.push(paso); C.hooks.keydown.unshift(tecla); C.hooks.interact.unshift(interactuar);
    C.corsos = { empezar, get baile() { return baile; }, cabeza, saved };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
