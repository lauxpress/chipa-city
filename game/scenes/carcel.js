// CHIPA CITY — escena "carcel": la fuga de La Unidad. Escape room en el pabellón viejo: candado de números, velas de San La Muerte,
// caños que cantan un chamamé y, al final, el patio con el reflector y el portón de letras. Los números, el orden, la melodía y la
// palabra cambian en cada partida. No se pierde: que te agarre el Sereno cuesta tiempo. Todo lo del pabellón es ficción.
'use strict';
ChipaScenes.register('carcel', {
  fov: 46, smooth: true, correr: true, touch: { big: [['Space', 'USAR'], ['Enter', 'OK']], small: [['KeyQ', '↺'], ['KeyE', '↻'], ['KeyH', 'AYUDA'], ['Escape', 'SALIR']] },
  create(st, opts) {
    const T = THREE, { U } = ChipaScenes, C = U.C, scene = st.scene, SND = st.sfx;
    const seed = U.o(opts, 'seed', Date.now() % 1e6), r = U.rng(seed), dif = U.diff(opts);
    const pick = a => U.pick(r, a), ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    st.post.exposure.value = 1.12; st.post.vig.value = 0.55; st.post.bloom.value = 0.8; st.post.bloomThr.value = 0.9; st.renderer.setClearColor(C('#05060c'));
    // ---- lo que cambia en cada partida
    const N = { velas: ri(3, 7), cintas: ri(2, 6), palos: ri(1, 9) }; while (N.cintas === N.velas) N.cintas = ri(2, 6);
    const COLV = { roja: '#e02a20', blanca: '#f4f0e4', negra: '#2a2630', verde: '#2f9a4c' }, ORDEN = U.shuffle(r, Object.keys(COLV));
    const PAL = pick(['ROJO', 'VELA', 'LUNA', 'RIOS', 'CRUZ']), MEL = Array.from({ length: 5 }, () => ri(0, 4)); for (let i = 1; i < 5; i++) if (MEL[i] === MEL[i - 1]) MEL[i] = (MEL[i] + ri(1, 4)) % 5;
    const FREQ = [262, 330, 392, 440, 523];
    const S = { notas: {}, celda: false, altar: false, llave: false, taller: false, canos: false, patio: false, fin: false, pena: 0, mel: [], visto: 0, pistas: {} };

    // ============================================================ dibujos
    const F = (g, px, w) => { g.font = (w || 600) + ' ' + px + 'px Fredoka, system-ui, sans-serif'; };
    const vela = (g, x, y, h, col, lit) => { g.fillStyle = col; g.beginPath(); g.roundRect(x - 6, y - h, 12, h, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - 4, y - h + 2, 3, h - 4); if (lit) { const q = g.createRadialGradient(x, y - h - 10, 1, x, y - h - 10, 26); q.addColorStop(0, 'rgba(255,200,90,.7)'); q.addColorStop(1, 'rgba(255,140,30,0)'); g.fillStyle = q; g.fillRect(x - 26, y - h - 36, 52, 52); g.fillStyle = '#ffd86a'; g.beginPath(); g.moveTo(x, y - h - 20); g.quadraticCurveTo(x + 7, y - h - 6, x, y - h - 1); g.quadraticCurveTo(x - 7, y - h - 6, x, y - h - 20); g.fill(); } };
    // el Gauchito: cruz roja atrás, vincha, pañuelo colorado, camisa celeste, boleadoras. (x, y) = pies, s = escala
    function gauchito(g, x, y, s, velas, cintas) {
      g.save(); g.translate(x, y); g.scale(s, s); const R = (c, a, b, w, h, q) => { g.fillStyle = c; g.beginPath(); g.roundRect(a, b, w, h, q || 0); g.fill(); };
      R('#b81e18', -9, -262, 18, 262, 3); R('#b81e18', -92, -214, 184, 18, 3); R('#d8342a', -9, -262, 6, 262, 2); R('#d8342a', -92, -214, 184, 6, 2);
      for (let i = 0; i < cintas; i++) { const cx = (i % 2 ? 1 : -1) * (34 + Math.floor(i / 2) * 22); g.fillStyle = '#ff4a38'; g.beginPath(); g.moveTo(cx - 6, -198); g.lineTo(cx + 6, -198); g.quadraticCurveTo(cx + 13, -172, cx + 5, -150); g.lineTo(cx, -156); g.lineTo(cx - 6, -149); g.quadraticCurveTo(cx + 3, -174, cx - 6, -198); g.fill(); R('#8a120e', cx - 7, -202, 14, 7, 2); }
      R('#1a1210', -27, -186, 54, 62, 18); R('#e8e0cc', -22, -56, 20, 50, 5); R('#e8e0cc', 2, -56, 20, 50, 5); R('#2a1a12', -23, -10, 22, 11, 3); R('#2a1a12', 1, -10, 22, 11, 3);
      R('#6aa4d8', -30, -128, 60, 66, 9); R('#6aa4d8', -45, -126, 17, 54, 8); R('#6aa4d8', 28, -126, 17, 54, 8); R('#c88a5a', -44, -76, 15, 14, 6); R('#c88a5a', 29, -76, 15, 14, 6);
      R('#1a1a1e', -30, -68, 60, 13, 3); for (let k = -24; k < 26; k += 9) R('#e8c850', k, -64, 5, 5, 2.5);
      R('#c88a5a', -17, -178, 34, 44, 13); R('#e02a20', -20, -176, 40, 9, 3); R('#1a1210', -14, -150, 28, 6, 3); R('#1a1210', -11, -163, 6, 5, 2); R('#1a1210', 5, -163, 6, 5, 2); R('#1a1210', -28, -170, 11, 50, 6); R('#1a1210', 17, -170, 11, 50, 6);
      g.fillStyle = '#e02a20'; g.beginPath(); g.moveTo(-22, -132); g.lineTo(22, -132); g.lineTo(0, -96); g.fill();
      g.strokeStyle = '#7a5a34'; g.lineWidth = 3; g.beginPath(); g.moveTo(36, -66); g.quadraticCurveTo(52, -44, 44, -26); g.moveTo(36, -66); g.quadraticCurveTo(66, -46, 62, -30); g.stroke(); R('#4a3a2a', 37, -28, 14, 14, 7); R('#4a3a2a', 55, -32, 14, 14, 7);
      g.restore(); for (let i = 0; i < velas; i++) vela(g, x + (i - (velas - 1) / 2) * 30 * s, y + 26 * s, (22 + (i * 7) % 16) * s, '#d8261e', true);
    }
    // San La Muerte: la talla chiquita, de hueso, con guadaña y capa
    function sanLa(g, x, y, s) {
      g.save(); g.translate(x, y); g.scale(s, s); const b = '#efe6cc', o = '#1a1410', R = (c, a, d, w, h, q) => { g.fillStyle = c; g.beginPath(); g.roundRect(a, d, w, h, q || 0); g.fill(); };
      g.fillStyle = '#2a1c34'; g.beginPath(); g.moveTo(0, -178); g.bezierCurveTo(52, -176, 40, -110, 58, 0); g.lineTo(-58, 0); g.bezierCurveTo(-40, -110, -52, -176, 0, -178); g.fill(); g.strokeStyle = '#c8a040'; g.lineWidth = 3; g.stroke();
      R(b, -5, -112, 10, 70, 3); for (let k = 0; k < 5; k++) { g.strokeStyle = b; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -104 + k * 11, 21 - k * 2, 5, 0, 0.1, Math.PI - 0.1); g.stroke(); } R(b, -17, -48, 34, 12, 6); R(b, -14, -38, 7, 36, 3); R(b, 7, -38, 7, 36, 3);
      g.strokeStyle = b; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -106); g.lineTo(-36, -82); g.lineTo(-22, -66); g.moveTo(20, -106); g.lineTo(38, -90); g.lineTo(46, -108); g.stroke();
      g.fillStyle = b; g.beginPath(); g.ellipse(0, -142, 21, 23, 0, 0, 7); g.fill(); R(b, -12, -128, 24, 14, 4); R(o, -13, -148, 10, 12, 5); R(o, 3, -148, 10, 12, 5); g.fillStyle = o; g.beginPath(); g.moveTo(0, -136); g.lineTo(4, -129); g.lineTo(-4, -129); g.fill(); for (let k = -9; k < 10; k += 4.5) R(o, k, -124, 1.4, 8);
      g.strokeStyle = '#7a5230'; g.lineWidth = 5; g.beginPath(); g.moveTo(50, 0); g.lineTo(44, -186); g.stroke(); g.fillStyle = '#c4ccd4'; g.beginPath(); g.moveTo(44, -186); g.quadraticCurveTo(-4, -208, -36, -168); g.quadraticCurveTo(2, -186, 44, -170); g.fill();
      g.fillStyle = '#e8c040'; g.beginPath(); g.moveTo(-16, -163); g.lineTo(-18, -180); g.lineTo(-8, -171); g.lineTo(0, -184); g.lineTo(8, -171); g.lineTo(18, -180); g.lineTo(16, -163); g.fill(); g.restore();
    }
    const muro = (g, w, h, c, sd) => { const q = U.rng(sd || 5); g.fillStyle = c || '#a89f8c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${q() < 0.5 ? '60,50,40' : '230,220,200'},${0.03 + q() * 0.06})`; g.beginPath(); g.ellipse(q() * w, q() * h, 6 + q() * 40, 3 + q() * 20, q() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(40,30,24,.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { let x = q() * w, y = q() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += (q() - 0.5) * 46, y += q() * 26); g.stroke(); } };
    const raya = (g, t, x, y, px, col, a) => { g.save(); g.translate(x, y); g.rotate(a || 0); g.font = '700 ' + px + 'px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'; g.textAlign = 'center'; g.fillStyle = col || '#5a1612'; g.fillText(t, 0, 0); g.restore(); };
    const papel = (g, w, h) => { g.fillStyle = '#e8d9b0'; g.beginPath(); g.moveTo(6, 10); g.lineTo(w * 0.4, 3); g.lineTo(w - 5, 9); g.lineTo(w - 9, h * 0.6); g.lineTo(w - 3, h - 8); g.lineTo(w * 0.5, h - 3); g.lineTo(5, h - 10); g.closePath(); g.fill(); g.strokeStyle = 'rgba(90,60,20,.35)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(90,60,20,.13)'; for (let y = 60; y < h - 20; y += 34) { g.beginPath(); g.moveTo(24, y); g.lineTo(w - 24, y); g.stroke(); } };
    const pie = (g, w, h, t) => { F(g, 15); g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(w / 2 - 170, h - 32, 340, 25, 8); g.fill(); g.fillStyle = '#f4f0d8'; g.fillText(t || 'ESPACIO para dejar de mirar', w / 2, h - 14); };
    const RN = ['I', 'II', 'III', 'IV'];
    const nota = (i, lineas) => st.panel(500, 380, (g) => { papel(g, 500, 380); g.fillStyle = '#7a1a12'; F(g, 26, 700); g.textAlign = 'left'; g.fillText(RN[i], 30, 48); lineas.forEach((l, k) => { g.font = '600 21px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'; g.textAlign = 'center'; g.fillStyle = '#3a2a1c'; g.fillText(l, 250, 86 + k * 34); }); g.strokeStyle = '#c0281e'; g.lineWidth = 5; g.beginPath(); g.ellipse(250, 296, 34, 30, 0.1, 0, 7); g.stroke(); g.fillStyle = '#c0281e'; F(g, 42, 700); g.fillText(PAL[i], 250, 311); pie(g, 500, 380); }).then(() => { if (!S.notas[i]) { S.notas[i] = 1; hud(); SND.tone(784, 0.12, { type: 'triangle', vol: 0.07 }); } });

    // ============================================================ texturas y piezas
    const tx = (w, h, fn, rx, ry) => U.texS(U.canvas(w, h, fn), rx, ry), std = o => new T.MeshStandardMaterial(Object.assign({ roughness: 0.95 }, o));
    const ladr = tx(256, 256, (g, w, h) => { g.fillStyle = '#57463c'; g.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < h; y += 16, k++) for (let x = -(k % 2) * 16; x < w; x += 32) { const c = pick(['#8e4a36', '#9a5540', '#7e4030', '#a06048', '#86483a']); g.fillStyle = c; g.fillRect(x + 1, y + 1, 30, 14); if (x < 0) g.fillRect(x + w + 1, y + 1, 30, 14); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 1, y + 1, 30, 3); } });
    const reboT = tx(256, 256, (g, w, h) => { muro(g, w, h, '#9aa08e', 9); g.fillStyle = '#4e6a5c'; g.fillRect(0, h * 0.56, w, h * 0.44); g.fillStyle = '#2e3f37'; g.fillRect(0, h * 0.55, w, 3); for (let k = 0; k < 40; k++) { g.fillStyle = pick(['rgba(150,156,138,.8)', 'rgba(60,50,40,.35)']); g.beginPath(); g.ellipse(r() * w, h * (0.58 + r() * 0.4), 2 + r() * 8, 1 + r() * 6, r() * 3, 0, 7); g.fill(); } });
    const pisoT = tx(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#6a6258' : '#5a534b'; g.fillRect(x * 64, y * 64, 64, 64); } for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(20,16,12,${r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, r() * 14, r() * 9, r() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } });
    const pastoT = tx(256, 256, (g, w, h) => { g.fillStyle = '#59503c'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { g.fillStyle = pick(['#4c5a34', '#5e6a3c', '#6b5f46', '#483f30']); g.fillRect(r() * w, r() * h, 2, 3 + r() * 4); } });
    const M = { reb: (rx, ry) => { const t = reboT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return std({ map: t }); }, lad: (rx, ry) => { const t = ladr.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return std({ map: t }); } };
    const hierro = std({ color: C('#3a3f46'), metalness: 0.6, roughness: 0.5 }), madera = std({ color: C('#6a4628') }), chapa = std({ color: C('#6c7a80'), metalness: 0.5, roughness: 0.55 }), tela = std({ color: C('#7a7a5e') }), ladM = std({ map: ladr });
    const box = (w, h, d, m, x, y, z, p) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (p || scene).add(b); return b; };
    const col = new U.Collider(null, 1), H = 3.1, HF = 2.25;
    const pared = (x0, z0, x1, z1, h, kind, op) => { const w = Math.abs(x1 - x0) || 0.3, d = Math.abs(z1 - z0) || 0.3, l = Math.max(w, d), m = kind === 'lad' ? M.lad(l / 2.6, h / 2.6) : M.reb(l / 3, 1); const b = box(w, h, d, m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2); if (h > 1.4) box(w + 0.06, 0.07, d + 0.06, std({ color: C('#2c2622') }), (x0 + x1) / 2, h + 0.03, (z0 + z1) / 2); const c = col.box(b.position.x - w / 2, b.position.z - d / 2, b.position.x + w / 2, b.position.z + d / 2); c.opaque = op !== false; return b; };
    const reja = (x, z, eje, ancho, alto) => { const g = new T.Group(); g.position.set(x, 0, z); if (eje === 'z') g.rotation.y = Math.PI / 2; scene.add(g); const n = Math.round(ancho / 0.2); for (let i = 0; i <= n; i++) { const c = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, alto, 6), hierro); c.position.set(-ancho / 2 + i * ancho / n, alto / 2, 0); c.castShadow = true; g.add(c); } for (const y of [0.1, alto * 0.45, alto - 0.05]) box(ancho, 0.07, 0.06, hierro, 0, y, 0, g); g.userData.col = eje === 'z' ? col.box(x - 0.12, z - ancho / 2, x + 0.12, z + ancho / 2) : col.box(x - ancho / 2, z - 0.12, x + ancho / 2, z + 0.12); return g; };
    const abrir = g => { g.userData.col.on = false; g.userData.abre = 0.001; SND.noise(0.8, { freq: 1800, sweep: 300, vol: 0.14, filter: 'bandpass' }); SND.tone(90, 0.5, { type: 'sawtooth', vol: 0.07, slide: 0.6, delay: 0.1 }); };
    const cuadro = (w, h, px, fn, x, y, z, ry, em) => { const t = U.texS(U.canvas(Math.round(w * px), Math.round(h * px), fn)); const m = new T.Mesh(new T.PlaneGeometry(w, h), std({ map: t, transparent: true, emissive: em ? new T.Color(1, 1, 1) : new T.Color(0, 0, 0), emissiveMap: em ? t : null, emissiveIntensity: em || 0 })); m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; scene.add(m); return m; };

    // ============================================================ el pabellón: celdas al norte, pasillo, taller, y el patio al este
    const piso = new T.Mesh(new T.PlaneGeometry(27, 11), std({ map: pisoT })); pisoT.repeat.set(9, 3.6); piso.rotation.x = -Math.PI / 2; piso.position.set(13, 0, -1); piso.receiveShadow = true; scene.add(piso);
    const pasto = new T.Mesh(new T.PlaneGeometry(26, 24), std({ map: pastoT })); pastoT.repeat.set(8, 8); pasto.rotation.x = -Math.PI / 2; pasto.position.set(39, -0.01, 1); pasto.receiveShadow = true; scene.add(pasto);
    pared(-0.2, -4.4, 17.6, -4.4, H); pared(17.6, -6.2, 26, -6.2, H); pared(17.6, -6.2, 17.6, 0, H); pared(-0.2, -4.4, -0.2, 4.1, H); pared(-0.2, 4.1, 26, 4.1, 0.75, '', false);
    for (const x of [4.8, 5.9, 10.7, 11.8, 16.6]) pared(x, -4.4, x, 0, H);
    const PU = [2.4, 8.3, 14.2, 21.8]; { let x = -0.2; for (const p of PU) { pared(x, 0, p - 0.65, 0, HF); x = p + 0.65; } pared(x, 0, 26, 0, HF); } // el frente de las celdas va más bajo, para ver adentro
    pared(26, -6.2, 26, 1.2, H, 'lad'); pared(26, 2.8, 26, 4.1, H, 'lad');
    const R8 = reja(PU[0], 0, 'x', 1.3, 2.2), R5 = reja(PU[1], 0, 'x', 1.3, 2.2), R3 = reja(PU[2], 0, 'x', 1.3, 2.2), RT = reja(PU[3], 0, 'x', 1.3, 2.2), RP = reja(26, 2, 'z', 1.6, 2.6);
    for (const g of [R5, R3]) { g.userData.col.on = false; g.userData.abre = 1; }
    // camastros, balde, mesada, estantes
    const camastro = (x, z) => { box(2, 0.1, 0.85, hierro, x, 0.42, z); box(1.95, 0.16, 0.8, tela, x, 0.55, z); box(0.4, 0.12, 0.6, std({ color: C('#c8c0a8') }), x - 0.72, 0.68, z); for (const a of [-0.9, 0.9]) for (const b of [-0.35, 0.35]) box(0.05, 0.42, 0.05, hierro, x + a, 0.21, z + b); col.box(x - 1, z - 0.43, x + 1, z + 0.43); };
    camastro(1.1, -3.75); camastro(9.4, -0.75 - 3); camastro(13, -3.75);
    for (const [x, z] of [[4.3, -3.9], [10.2, -0.6], [16.1, -3.9]]) { const b = new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.36, 12), chapa); b.position.set(x, 0.18, z); b.castShadow = true; scene.add(b); }
    box(3, 0.1, 0.8, madera, 19.4, 0.92, -5.6); for (const x of [18.1, 20.7]) box(0.12, 0.9, 0.7, madera, x, 0.45, -5.6); col.box(17.8, -6.1, 20.9, -5.2);
    const radio = new T.Group(); radio.position.set(19.1, 0.97, -5.6); scene.add(radio); box(0.8, 0.5, 0.35, std({ color: C('#7a4426'), roughness: 0.5 }), 0, 0.25, 0, radio); box(0.42, 0.34, 0.02, std({ color: C('#c8a86a') }), -0.14, 0.26, 0.18, radio); const dial = box(0.2, 0.12, 0.02, new T.MeshBasicMaterial({ color: new T.Color(0.6, 0.4, 0.1) }), 0.24, 0.34, 0.185, radio);
    // los cinco caños del taller
    const canos = FREQ.map((f, i) => { const h = 2.7 - i * 0.32, m = std({ color: C(['#c84a3a', '#d8902e', '#d8c83a', '#3aa85c', '#3a78c8'][i]), metalness: 0.55, roughness: 0.35, emissive: C(['#c84a3a', '#d8902e', '#d8c83a', '#3aa85c', '#3a78c8'][i]), emissiveIntensity: 0 }), c = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, h, 14), m), x = 21.7 + i * 0.9; c.position.set(x, h / 2 + 0.1, -5.85); c.castShadow = true; scene.add(c); box(0.36, 0.06, 0.2, hierro, x, h * 0.6, -6, null); cuadro(0.3, 0.3, 160, g => { g.fillStyle = '#f4f0d8'; F(g, 40, 700); g.textAlign = 'center'; g.fillText(i + 1, 24, 38); }, x, 2.95, -6.03); return { x, z: -5.35, m, glow: 0, i }; }); col.box(21.4, -6.1, 25.6, -5.65);

    // ---- murales y rayas de los presos
    const pinta = (x, y, z, w, h, fn, ry) => cuadro(w, h, 180, (g, W, HH) => fn(g, W, HH), x, y, z, ry);
    const murG = (g, w, h) => { g.save(); g.scale(w / 420, h / 380); gauchito(g, 210, 316, 1, N.velas, N.cintas); raya(g, 'GAUCHITO GIL', 210, 34, 26, '#a81a14'); g.restore(); };
    pinta(3.7, 1.55, -4.22, 2, 1.8, murG);
    const palotes = (g, x0, y0, n, col) => { g.strokeStyle = col; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const gr = Math.floor(i / 5), k = i % 5, x = x0 + gr * 118; g.beginPath(); if (k < 4) { g.moveTo(x + k * 20, y0 + (k % 2) * 4); g.lineTo(x + k * 20 + 3, y0 + 70); } else { g.moveTo(x - 14, y0 + 58); g.lineTo(x + 78, y0 + 8); } g.stroke(); } };
    pinta(-0.03, 1.6, -2.3, 1.5, 0.95, (g, w, h) => { g.save(); g.scale(w / 380, h / 240); palotes(g, 84, 92, N.palos, '#3a1a14'); raya(g, 'AÑOS ACÁ', 190, 52, 28, '#3a1a14'); g.restore(); }, Math.PI / 2);
    pinta(8.3, 1.75, -4.22, 2.1, 2.2, (g, w, h) => { g.save(); g.scale(w / 380, h / 400); g.fillStyle = '#4a1418'; g.beginPath(); g.moveTo(60, 390); g.lineTo(60, 150); g.quadraticCurveTo(190, -20, 320, 150); g.lineTo(320, 390); g.fill(); g.strokeStyle = '#c8a040'; g.lineWidth = 5; g.stroke(); sanLa(g, 190, 350, 1.35); g.restore(); });
    pinta(14.7, 1.75, -4.22, 2.6, 1.7, (g, w, h) => { g.save(); g.scale(w / 520, h / 340); versos().forEach((l, i) => raya(g, l, 260, 62 + i * 58, 25, '#2a1a3a', -0.02)); g.restore(); });
    const GRAF = [[0.9, 2.2, 0.18, 'Mamá, ya vuelvo'], [4.1, 1.9, 0.18, 'GRACIAS GAUCHITO'], [6.7, 1.5, 0.18, '8 de enero, todos a Mercedes'], [10.3, 2.1, 0.18, 'San La Muerte, no te olvides de mí'], [12.4, 1.4, 0.18, 'Aguante el chamamé'], [16.4, 2, 0.18, 'Faltan 3… mentira, 30'], [18.6, 1.6, 0.18, 'El Sereno no duerme pero no ve de costado'], [24.2, 1.9, 0.18, 'El que canta se escapa un rato']];
    GRAF.forEach(([x, y, z, t], i) => pinta(x, 1.2 + (y - 1.4) * 0.5, z, 2.3, 0.72, (g, w, h) => { F(g, 26); const m = t.length > 24 ? [t.slice(0, t.lastIndexOf(' ', 22)), t.slice(t.lastIndexOf(' ', 22) + 1)] : [t]; m.forEach((l, k) => raya(g, l, w / 2, h / 2 + (k - (m.length - 1) / 2) * 40 + 12, Math.min(36, 400 / l.length * 1.7), ['#7a1a14', '#22304a', '#2a2a22'][i % 3], (i % 2 ? 1 : -1) * 0.04)); }));
    // altares chiquitos en el pasillo: el rojo del Gauchito pide y da
    const AL = { x: 11.25, z: 0.45 }; box(0.9, 0.6, 0.45, std({ color: C('#b8221a') }), AL.x, 0.3, 0.42); box(0.7, 0.75, 0.3, std({ color: C('#c82a20') }), AL.x, 0.97, 0.35); cuadro(0.56, 0.64, 240, (g, w, h) => { g.fillStyle = '#f0c868'; g.fillRect(0, 0, w, h); gauchito(g, w / 2, h - 12, 0.5, 0, 0); }, AL.x, 0.97, 0.51, 0, 0.35); col.box(AL.x - 0.45, 0.1, AL.x + 0.45, 0.66);
    const llamas = [], velita = (x, y, z, h, c, on) => { const m = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, h, 10), std({ color: C(c), roughness: 0.6 })); m.position.set(x, y + h / 2, z); scene.add(m); const f = st.flame({ w: 0.1, h: 0.17, bright: 3, grid: 24 }); f.position.set(x, y + h, z); f.visible = on !== false; scene.add(f); llamas.push(f); return f; };
    for (const q of [-0.36, -0.2, 0.24, 0.37]) velita(AL.x + q, 0.6, 0.58, 0.1 + r() * 0.12, '#d8261e');
    for (const x of [3.05, 3.35, 4.05, 4.35]) velita(x, 0, -4.0, 0.12 + r() * 0.12, '#d8261e');
    // cintas rojas en las rejas
    const cintaM = std({ color: C('#e0261c'), side: T.DoubleSide }), cintas = []; for (const g of [R8, R5, R3, RT, RP]) for (let k = 0; k < 5; k++) { const c = new T.Mesh(new T.PlaneGeometry(0.06, 0.34).translate(0, -0.17, 0), cintaM); c.position.set(-0.5 + k * 0.24 + r() * 0.1, 1.25 + r() * 0.8, 0.05); c.userData.ph = r() * 6; g.add(c); cintas.push(c); }
    // la mesa de San La Muerte con las cuatro velas
    box(1.7, 0.75, 0.55, madera, 8.3, 0.375, -3.85); box(1.8, 0.03, 0.62, std({ color: C('#3a1a44') }), 8.3, 0.765, -3.85); col.box(7.4, -4.2, 9.2, -3.5);
    const VC = Object.keys(COLV).map((c, i) => ({ c, f: velita(7.7 + i * 0.4, 0.78, -3.72, 0.3, COLV[c], false) }));

    // ============================================================ el patio
    pared(26, -10, 26, -6.2, 4.2, 'lad'); pared(26, 4.1, 26, 12, 4.2, 'lad'); pared(26, -10, 51, -10, 4.6, 'lad'); pared(51, -10, 51, -0.6, 4.6, 'lad'); pared(51, 3.6, 51, 12, 4.6, 'lad'); pared(26, 12, 51, 12, 0.7, 'lad', false);
    for (let x = 27; x < 51; x += 1.5) box(0.8, 0.6, 0.34, ladM, x, 4.9, -10); for (let z = -9; z < 12; z += 1.5) if (z < -1 || z > 4) box(0.34, 0.6, 0.8, ladM, 51, 4.9, z);
    const tapas = [[30.5, 5.2, 2.4, 1], [33.8, -1.8, 1, 3], [38, 6.4, 3, 1], [39.4, -4.6, 2.6, 1], [43, 1.2, 1, 3.4], [46.6, 6.6, 1, 2.6], [46.8, -4.6, 1, 2.6]];
    for (const [x, z, w, d] of tapas) { box(w, 1.7, d, ladM, x, 0.85, z); box(w + 0.1, 0.1, d + 0.1, std({ color: C('#d8cfb8') }), x, 1.74, z); const c = col.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2); c.opaque = true; }
    // panóptico con el reflector
    const torre = new T.Group(); torre.position.set(39, 0, -13.5); scene.add(torre); { const t = new T.Mesh(new T.CylinderGeometry(1.7, 2, 8, 8), M.lad(5, 3)); t.position.y = 4; torre.add(t); const c = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 1.3, 8), std({ color: C('#1c2430'), emissive: C('#c88a30'), emissiveIntensity: 0.5 })); c.position.y = 8.6; torre.add(c); const q = new T.Mesh(new T.ConeGeometry(2.6, 1.6, 8), std({ color: C('#5a2a22') })); q.position.y = 10; torre.add(q); }
    const foco = new T.SpotLight(0xfff0d0, 9, 60, 0.11, 0.35, 0.6); foco.position.set(39, 8.6, -11.4); scene.add(foco, foco.target); const haz = new T.Mesh(new T.ConeGeometry(1, 1, 24, 1, true).translate(0, -0.5, 0), new T.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); scene.add(haz); const charco = new T.Mesh(new T.RingGeometry(1.78, 1.9, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(charco);
    // el portón
    const porton = new T.Group(); porton.position.set(51, 0, 1.5); scene.add(porton); for (const q of [-1, 1]) { const h = new T.Group(); h.position.z = q * 2.05; porton.add(h); const m = box(0.22, 3.7, 2, std({ color: C('#4a3022') }), 0, 1.85, -q * 1.02, h); m.castShadow = true; for (const y of [0.6, 1.9, 3.2]) box(0.27, 0.12, 2, hierro, 0, y, -q * 1.02, h); porton.userData[q] = h; } const colP = col.box(50.8, -0.6, 51.2, 3.6); colP.opaque = true; box(0.6, 0.9, 5.2, M.lad(2, 0.4), 51, 4.2, 1.5);
    const alba = new T.Mesh(new T.PlaneGeometry(60, 26), new T.MeshBasicMaterial({ map: U.texS(U.canvas(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#141a34'); q.addColorStop(0.55, '#5a3a5a'); q.addColorStop(0.8, '#e8804a'); q.addColorStop(1, '#ffc878'); g.fillStyle = q; g.fillRect(0, 0, w, h); })), fog: false })); alba.rotation.y = -Math.PI / 2; alba.position.set(74, 8, 1); scene.add(alba);

    // ============================================================ luces
    const luna = new T.DirectionalLight(C('#8aa4e8'), 0.75); luna.position.set(8, 22, 12); luna.castShadow = true; luna.shadow.mapSize.set(2048, 2048); Object.assign(luna.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 60 }); luna.shadow.bias = -0.0006; luna.shadow.normalBias = 0.03; scene.add(luna, luna.target); scene.add(new T.HemisphereLight(C('#7484b8'), C('#4a3a2c'), 0.42));
    const luz = (x, y, z, c, i, d) => { const l = new T.PointLight(C(c), i, d, 1.7); l.position.set(x, y, z); scene.add(l); st.addFlicker(l, i, r() * 50, 0.8); return l; };
    luz(3.6, 0.9, -3.4, '#ff8a3a', 1.9, 6.5); luz(AL.x, 1.2, 1.4, '#ff7a34', 2, 8); const luzA = luz(8.3, 1.5, -3, '#b070ff', 1.1, 6), luzT = luz(20.6, 2.2, -4, '#ffb25a', 1.7, 9); luz(14.2, 1.7, -2.4, '#ffa050', 1.1, 5.5); luz(48.6, 2.4, 1.5, '#ff7a34', 1.5, 7);

    // ============================================================ el jugador y el Sereno
    const pl = U.person({ shirt: '#d8d2c0', pants: '#6a6a62', hair: '#1a1a1a' }); pl.position.set(2.6, 0, -1.6); scene.add(pl);
    const ctl = st.thirdPerson({ obj: pl, collider: col, radius: 0.27, speed: 3, run: 1.5, dist: 9.4, pitch: 0.86, lookH: 0.9, bounds: [0, -9.7, 53, 11.6] });
    const se = U.person({ shirt: '#5a6a7a', pants: '#3a4450', hair: '#c8c8c8', skin: '#a8b4bc', hat: '#2a323a' }); se.position.set(24, 0, 2.2); scene.add(se); se.traverse(o => { if (o.material && !Array.isArray(o.material)) { o.material.transparent = true; o.material.opacity = 0.82; o.material.emissive = C('#304a60'); } });
    const farol = new T.SpotLight(C('#ffd890'), 5, 9, 0.5, 0.5, 1); scene.add(farol, farol.target); const cono = new T.Mesh((() => { const s = new T.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 16; i++) { const a = -0.46 + i * 0.92 / 16; s.lineTo(Math.cos(a) * 5.4, Math.sin(a) * 5.4); } return new T.ShapeGeometry(s).rotateX(-Math.PI / 2); })(), new T.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.16, depthWrite: false })); cono.position.y = 0.03; scene.add(cono);
    const G = { dir: -1, wait: 0, a: Math.PI, ojo: 0, fuera: false };
    const pasos = dt => { G.pt = (G.pt || 0) - dt; if (G.pt < 0) { G.pt = 0.52; const d = Math.abs(se.position.x - pl.position.x); if (pl.position.x < 26 && !G.fuera) SND.noise(0.06, { freq: 700, vol: 0.09 / (1 + d * 0.25), pan: U.clamp((se.position.x - pl.position.x) / 10, -1, 1) }); } };

    // ============================================================ textos
    function versos() { return ['Primero mirá las cuatro:', 'La ' + ORDEN[1] + ' va pegada atrás de la ' + ORDEN[0] + '.', 'La ' + ORDEN[2] + ' no abre ni cierra.', 'Con la ' + ORDEN[3] + ' se despide.', '— para el Santito'] ; }
    const cronometro = () => { const s = Math.floor(st.t + S.pena); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const hud = () => { S.hudT = -1; };
    const obj = t => st.objective('<b>La fuga de La Unidad</b><br>' + t);
    const LETR = () => 'NOTAS ' + RN.map((n, i) => S.notas[i] ? '<b style="color:#ff7a6a">' + PAL[i] + '</b>' : '<span style="opacity:.45">' + n + '</span>').join(' ');
    st.titleCard('La fuga de La Unidad', 'Entraste a ver el pabellón que nadie restauró. La reja se cerró sola.', 5);
    st.showKeys(['[WASD ↑↓←→] caminar', '[SHIFT] correr', '[Q E] girar la cámara', '[ESPACIO] mirar · usar'], 12); obj('Abrí la reja de la celda 8');

    async function pista() {
      const P = !S.celda ? ['celda', ['La nota del camastro dice en qué orden van los números.', 'Contá las velas del mural, después las cintas de la cruz y al final los palotes.', `Es ${N.velas}, ${N.cintas}, ${N.palos}.`]] : !S.altar ? ['altar', ['En la celda 3 hay un verso para el Santito.', 'La que "no abre ni cierra" va en el medio, y dos van pegadas.', 'Va: ' + ORDEN.join(', ') + '.']] : !S.taller ? ['llave', ['La llave del Santito abre el taller, al fondo del pasillo.']] : !S.canos ? ['canos', ['La radio del taller toca una melodía de cinco notas.', 'Cada nota prende un caño. Golpealos en ese orden.', 'Va: ' + MEL.map(n => n + 1).join(', ') + '.']] : ['porton', ['El portón pide las letras de las cuatro notas, de la I a la IV.', 'Hay notas en la celda 8, en la mesa del Santito, en la celda 3 y en la mesada del taller.', 'La palabra es ' + PAL + '.']];
      const k = S.pistas[P[0]] = Math.min(P[1].length, (S.pistas[P[0]] || 0) + 1); S.pena += 20; SND.tone(523, 0.3, { type: 'triangle', vol: 0.06 }); await st.say('Gauchito Gil', P[1][k - 1] + (k < P[1].length ? ' Si no alcanza, volvé a pedir.' : ''), { pitch: 260 });
    }
    // candado: n ruedas con sus alfabetos. ← → cambian de rueda, ↑ ↓ giran, ESPACIO prueba
    async function candado(ruedas, clave, titulo) {
      const v = ruedas.map(() => 0); let sel = 0, res = null, tiem = 0;
      await st.panel(520, 330, (g, t) => {
        g.fillStyle = '#23262c'; g.beginPath(); g.roundRect(0, 0, 520, 330, 18); g.fill(); g.strokeStyle = '#8a6a34'; g.lineWidth = 6; g.stroke(); F(g, 23, 700); g.textAlign = 'center'; g.fillStyle = '#f0c030'; g.fillText(titulo, 260, 44);
        const n = ruedas.length, sh = t < tiem ? Math.sin(t * 60) * 5 : 0; ruedas.forEach((R, i) => { const x = 260 + (i - (n - 1) / 2) * 104 + sh; const q = g.createLinearGradient(0, 74, 0, 244); q.addColorStop(0, '#4a3a1c'); q.addColorStop(0.5, '#e2c680'); q.addColorStop(1, '#4a3a1c'); g.fillStyle = q; g.beginPath(); g.roundRect(x - 42, 74, 84, 170, 12); g.fill(); g.strokeStyle = i === sel ? '#ffd84a' : '#1a1410'; g.lineWidth = i === sel ? 5 : 3; g.stroke(); g.fillStyle = '#1c140a'; F(g, 62, 700); g.fillText(R[v[i]], x, 181); g.globalAlpha = 0.35; F(g, 32, 700); g.fillText(R[(v[i] + R.length - 1) % R.length], x, 110); g.fillText(R[(v[i] + 1) % R.length], x, 236); g.globalAlpha = 1; if (i === sel) { g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(x - 11, 70); g.lineTo(x + 11, 70); g.lineTo(x, 57); g.moveTo(x - 11, 248); g.lineTo(x + 11, 248); g.lineTo(x, 261); g.fill(); } });
        F(g, 16); g.fillStyle = '#e8e0cc'; g.fillText('↑ ↓ giran · ← → cambian de rueda · ESPACIO prueba · Q deja', 260, 302);
      }, code => {
        const L = ruedas.length; if (/Left|KeyA/.test(code)) sel = (sel + L - 1) % L; else if (/Right|KeyD/.test(code)) sel = (sel + 1) % L; else if (/Up|KeyW/.test(code)) v[sel] = (v[sel] + ruedas[sel].length - 1) % ruedas[sel].length; else if (/Down|KeyS/.test(code)) v[sel] = (v[sel] + 1) % ruedas[sel].length; else if (/^Digit/.test(code) && ruedas[sel].includes(code.slice(5))) { v[sel] = ruedas[sel].indexOf(code.slice(5)); sel = Math.min(L - 1, sel + 1); } else if (code === 'KeyQ') return true;
        else if (/Space|Enter/.test(code)) { if (ruedas.map((R, i) => R[v[i]]).join('') === clave) { res = true; return true; } tiem = st.t + 0.35; SND.tone(120, 0.25, { type: 'square', vol: 0.09 }); return false; } SND.noise(0.03, { freq: 3500, vol: 0.09 }); return false;
      }); return res;
    }
    const DIG = '0123456789'.split(''), ALF = PAL.split('').map((l, i) => { const q = U.rng(seed + i * 7), a = new Set([l]); while (a.size < 7) a.add('ABCDEGILMNOPRSTUVZ'[Math.floor(q() * 18)]); return U.shuffle(q, [...a]); });
    const encontro = t => { [523, 659, 784].forEach((f, i) => SND.tone(f, 0.3, { type: 'triangle', vol: 0.08, delay: i * 0.1 })); st.toast(t, 3); };

    async function sonar() { S.sonando = true; dial.material.color.setRGB(3, 2, 0.6); SND.noise(0.5, { freq: 1800, vol: 0.05 }); for (const [k, n] of MEL.entries()) { if (st.done) return; canos[n].glow = 1; SND.tone(FREQ[n], 0.5, { type: 'triangle', vol: 0.12 }); SND.tone(FREQ[n] * 2, 0.4, { type: 'sine', vol: 0.04 }); await espera(k === 4 ? 0.7 : 0.62); } dial.material.color.setRGB(0.6, 0.4, 0.1); S.sonando = false; }
    const esperas = [], espera = s => new Promise(res => esperas.push({ t: s, res }));
    function golpear(c) {
      c.glow = 1; SND.tone(FREQ[c.i], 0.7, { type: 'triangle', vol: 0.13 }); SND.tone(FREQ[c.i] * 2.76, 0.3, { type: 'sine', vol: 0.05 }); if (S.canos || S.sonando) return; S.mel.push(c.i); const k = S.mel.length - 1;
      if (S.mel[k] !== MEL[k]) { S.mel = []; SND.noise(0.4, { freq: 300, vol: 0.2, delay: 0.15 }); st.toast('Así no era. Escuchá la radio de nuevo.', 2, '#ff9a80'); return; }
      if (S.mel.length < 5) return; S.canos = true; G.fuera = true; sapucay(); setTimeout(() => { if (st.done) return; abrir(RP); encontro('¡Todo el pabellón contesta el sapucay!<br><span style="font-size:.7em;color:#f4f0d8">El Sereno salió corriendo y dejó abierta la reja del patio</span>'); }, 900); obj('Cruzá el patio sin que te vea el reflector');
    }
    const sapucay = () => { for (let k = 0; k < 4; k++) { SND.tone(620 + k * 60, 0.9, { type: 'sawtooth', vol: 0.035, slide: 1.9, delay: k * 0.22, pan: (k % 2 ? 1 : -1) * 0.6 }); SND.tone(1200 + k * 50, 0.5, { type: 'triangle', vol: 0.03, slide: 0.6, delay: 0.8 + k * 0.2 }); } };
    async function altar() {
      if (S.altar) { if (!S.notas[1]) return nota(1, ['El Santito es chiquito,', 'pero abre puertas grandes.']); return st.say('', 'Las cuatro velas siguen prendidas. El Santito parece conforme.'); }
      await st.panel(440, 440, (g) => { muro(g, 440, 440, '#4a3238', 3); sanLa(g, 220, 330, 1.45); Object.keys(COLV).forEach((c, i) => vela(g, 80 + i * 93, 402, 44, COLV[c], false)); pie(g, 440, 440, 'ESPACIO: prender las velas'); });
      const q = []; while (q.length < 4) { const l = Object.keys(COLV).filter(c => !q.includes(c)); const a = await st.choose('San La Muerte', '¿Qué vela prendés ' + ['primero', 'después', 'tercera', 'última'][q.length] + '?', l.map(c => 'La ' + c).concat(['Dejarlo así'])); if (st.done) return; if (a >= l.length) { VC.forEach(v => { v.f.visible = false; }); return; } q.push(l[a]); VC.find(v => v.c === l[a]).f.visible = true; SND.noise(0.25, { freq: 3000, sweep: 900, vol: 0.08 }); }
      if (q.join() !== ORDEN.join()) { await espera(0.5); VC.forEach(v => { v.f.visible = false; }); SND.noise(0.7, { freq: 500, sweep: 150, vol: 0.16 }); st.toast('Se apagaron todas juntas.', 2.4, '#c8a0ff'); return; }
      S.altar = S.llave = true; luzA.color.set(C('#ffb060')); encontro('Se abrió un cajoncito<br><span style="font-size:.7em;color:#f4f0d8">Tenés la llave del taller y otra nota</span>'); obj('Entrá al taller, al fondo del pasillo'); await espera(0.8); return nota(1, ['El Santito es chiquito,', 'pero abre puertas grandes.']);
    }
    const mirarG = () => st.panel(460, 430, (g) => { muro(g, 460, 430, '#a89f8c', 4); gauchito(g, 230, 330, 1.12, N.velas, N.cintas); raya(g, 'GAUCHITO GIL', 230, 34, 25, '#a81a14'); pie(g, 460, 430); });
    const IT = [
      { x: 1.3, z: -2.9, r: 1.1, t: 'revisar el camastro', f: () => nota(0, ['El candado quiere tres números:', 'primero lo que arde,', 'después lo que se ata,', 'y al final lo que se aguanta.']) },
      { x: 3.7, z: -3.5, r: 1.1, t: 'mirar al Gauchito', f: mirarG },
      { x: 0.5, z: -2.0, r: 0.95, t: 'mirar los palotes', f: () => st.panel(420, 260, (g) => { muro(g, 420, 260, '#9aa08e', 8); palotes(g, 104, 100, N.palos, '#3a1a14'); raya(g, 'AÑOS ACÁ', 210, 58, 28, '#3a1a14'); pie(g, 420, 260); }) },
      { x: 2.4, z: -0.5, r: 1, on: () => !S.celda, t: 'probar el candado', f: async () => { if (await candado([DIG, DIG, DIG], '' + N.velas + N.cintas + N.palos, 'Celda 8')) { S.celda = true; abrir(R8); encontro('¡Clac! Se abrió la reja'); obj('Buscá cómo entrar al taller. Ojo con el Sereno'); setTimeout(() => { if (!st.done) st.toast('<span style="font-size:.75em;color:#f4f0d8">Hay un sereno que anda desde antes que cerraran esto. Si te alumbra, a la celda. Metete en una puerta cuando pase.</span>', 6); }, 3200); } } },
      { x: 8.3, z: -3.1, r: 1.35, t: 'acercarte al Santito', f: altar },
      { x: 14.7, z: -3.6, r: 1.3, t: 'leer la pared', f: () => st.panel(560, 370, (g) => { muro(g, 560, 370, '#a7a493', 6); versos().forEach((l, i) => raya(g, l, 280, 66 + i * 54, 25, '#2a1a3a', -0.015)); pie(g, 560, 370); }) },
      { x: 13, z: -2.9, r: 1.0, t: 'levantar el colchón', f: () => nota(2, ['Al caño no lo mires: escuchalo.', 'La radio del taller', 'todavía sabe la canción.']) },
      { x: AL.x, z: 1.1, r: 1, t: 'pedirle una mano al Gauchito (+20 s)', f: pista },
      { x: 21.8, z: 0.5, r: 1, on: () => !S.taller, t: 'abrir el taller', f: () => { if (!S.llave) { SND.tone(130, 0.2, { type: 'square', vol: 0.06 }); return st.say('', 'Cerrado con llave. En el ojo de la cerradura hay cera de vela.'); } S.taller = true; abrir(RT); obj('Averiguá qué abre la reja del patio'); } },
      { x: 19.1, z: -4.8, r: 1, t: 'prender la radio', f: () => { if (!S.sonando) { S.mel = []; sonar(); } } },
      { x: 20.5, z: -4.8, r: 0.8, t: 'revisar la mesada', f: () => nota(3, ['Con las cuatro letras, en fila,', 'el portón te deja ir.', 'Decile gracias al salir.']) },
      ...canos.map(c => ({ x: c.x, z: -5.2, r: 0.62, t: 'golpear el caño ' + (c.i + 1), f: () => golpear(c) })),
      { x: 50, z: 1.5, r: 1.7, t: 'probar el portón', f: async () => { if (await candado(ALF, PAL, 'Portón · cuatro letras')) salir(); } },
    ];
    function salir() { S.fin = true; colP.on = false; porton.userData.abre = 0.001; foco.intensity = 0; haz.visible = charco.visible = false; sapucay(); SND.noise(1.6, { freq: 500, sweep: 120, vol: 0.2 }); obj('¡Salí!'); st.toast('¡El portón!', 3); }
    const atrapar = (x, z, t) => { if (S.caido) return; S.caido = true; S.pena += 30; SND.whistle({ vol: 0.12 }); st.flash(0xfff0c0, 0.8); st.busy++; st.fadeTo(1, 0.45).then(() => { pl.position.set(x, 0, z); ctl.vel.set(0, 0, 0); ctl.first = true; if (x < 26) { se.position.x = 24; G.dir = -1; } st.toast(t + '<br><span style="font-size:.7em;color:#f4f0d8">+30 segundos</span>', 2.6, '#ff9a80'); return st.fadeTo(0, 0.5); }).then(() => { st.busy--; S.caido = false; }); };
    const viento = SND.loop({ freq: 240, vol: 0.03 }); let gT = 0;

    return {
      debug: { S, N, ORDEN, PAL, MEL, ALF, pl, se, G, IT, ctl, salir, golpear, canos, foco: () => charco.position },
      update(dt, t) {
        ctl.update(dt); const p = pl.position; viento.set(p.x > 26 ? 0.05 : 0.025);
        for (let i = esperas.length - 1; i >= 0; i--) if ((esperas[i].t -= dt) <= 0) esperas.splice(i, 1)[0].res();
        for (const g of [R8, R5, R3, RT, RP]) if (g.userData.abre) { g.userData.abre = Math.min(1, g.userData.abre + dt * 1.4); const u = U.ease(g.userData.abre), a = g === RP ? 0.8 : 0.65; g.position.x = (g.userData.x0 = g.userData.x0 === undefined ? g.position.x : g.userData.x0) + (g === RP ? 0 : u * a * 2); g.userData.z0 = g.userData.z0 === undefined ? g.position.z : g.userData.z0; g.position.z = g.userData.z0 + (g === RP ? -u * a * 2 : 0.2 * Math.min(1, u * 4)); }
        cintas.forEach(c => { c.rotation.x = Math.sin(t * 1.7 + c.userData.ph) * 0.2; });
        for (const c of canos) { c.glow = Math.max(0, c.glow - dt * 1.8); c.m.emissiveIntensity = c.glow * 2.2; }
        // la luna y sus sombras siguen al jugador
        luna.target.position.set(p.x, 0, p.z - 1); luna.position.set(p.x + 5, 20, p.z + 10);
        // el Sereno: ida y vuelta por el pasillo, para y mira
        if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0) G.dir = -G.dir; } else { const v = G.fuera ? 5 : 1.35 + dif * 0.06; if (G.fuera) G.dir = 1; se.position.x += G.dir * v * dt; if (!G.fuera && (se.position.x < 1 && G.dir < 0 || se.position.x > 24.6 && G.dir > 0)) G.wait = 1.6; if (se.position.x > 25.6) se.visible = false; }
        U.animPerson(se, G.wait > 0 ? 0 : 1.6, dt); pasos(G.wait > 0 ? 0 : dt); G.a = U.dampAngle(G.a, G.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 5, dt); se.rotation.y = G.a; se.userData.armR.rotation.x = -1.1;
        const fx = Math.sin(G.a), fz = Math.cos(G.a); farol.position.set(se.position.x + fx * 0.4, 1.3, se.position.z); farol.target.position.set(se.position.x + fx * 5, 0.4, se.position.z + fz * 5); farol.visible = cono.visible = se.visible; cono.position.set(se.position.x, 0.03, se.position.z); cono.rotation.y = G.a - Math.PI / 2;
        const libre = !st.busy && !S.caido && !S.fin; let visto = false;
        if (libre && se.visible && !G.fuera && p.z > 0.15 && p.x < 26) { const dx = p.x - se.position.x, dz = p.z - se.position.z, d = Math.hypot(dx, dz); visto = (d < 5.4 && (dx * fx + dz * fz) / d > 0.89) || d < 0.7; }
        G.ojo = visto ? G.ojo + dt : Math.max(0, G.ojo - dt * 2); cono.material.color.set(G.ojo > 0 ? 0xff5030 : 0xffd070); if (visto && G.ojo - dt <= 0) SND.tone(880, 0.15, { type: 'square', vol: 0.08 }); if (G.ojo > 0.42) { G.ojo = 0; atrapar(2.4, -1.6, '—¡A la celda!'); }
        // el reflector del patio: recorrido fijo, siempre igual, para poder aprenderlo
        if (!S.fin) { gT += dt * (0.4 + dif * 0.012); const cx = 38.4 + Math.sin(gT) * 9.6, cz = 1.2 + Math.sin(gT * 1.7 + 0.6) * 6.4; charco.position.set(cx, 0.04, cz); foco.target.position.set(cx, 0, cz); const o = foco.position, L = Math.hypot(cx - o.x, o.y, cz - o.z); haz.position.copy(o); haz.scale.set(1.9, L, 1.9); haz.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(cx - o.x, -o.y, cz - o.z).normalize());
          const tapado = tapas.some(([x, z, w, d]) => { for (let k = 1; k < 24; k++) { const u = k / 24, X = o.x + (p.x - o.x) * u, Y = o.y + (0.9 - o.y) * u, Z = o.z + (p.z - o.z) * u; if (Y < 1.75 && Math.abs(X - x) < w / 2 && Math.abs(Z - z) < d / 2) return true; } return false; });
          const en = libre && p.x > 26.6 && !tapado && Math.hypot(p.x - cx, p.z - cz) < 1.9; S.ojo = en ? (S.ojo || 0) + dt : Math.max(0, (S.ojo || 0) - dt * 2); charco.material.color.set(S.ojo > 0 ? 0xff4020 : 0xffe08a); if (en && S.ojo - dt <= 0) SND.tone(880, 0.15, { type: 'square', vol: 0.08 }); if (S.ojo > 0.45) { S.ojo = 0; atrapar(27, 2, 'Te agarró el reflector'); } }
        if (porton.userData.abre) { porton.userData.abre = Math.min(1, porton.userData.abre + dt * 0.6); const u = U.ease(porton.userData.abre); for (const q of [-1, 1]) porton.userData[q].rotation.y = q * u * 1.5; if (p.x > 51.6 && !S.listo) { S.listo = true; const s = Math.round(st.t + S.pena); st.finish({ ok: true, score: Math.max(200, 2000 - s * 2), message: 'Afuera. La 3 de Abril está amaneciendo.', data: { segundos: s, notas: Object.keys(S.notas).length } }); } }
        ctl.dist = U.damp(ctl.dist, p.x > 26.5 ? 12.5 : 9.4, 2, dt);
        if (Math.floor(st.t + S.pena) !== S.hudT) { S.hudT = Math.floor(st.t + S.pena); st.status(cronometro() + '<br>' + LETR() + (S.llave && !S.taller ? '<br>LLAVE DEL TALLER' : '')); }
        const it = st.busy || S.fin ? null : st.nearest(IT.filter(i => !i.on || i.on()), p.x, p.z); st.prompt(it ? '<b>[ESPACIO]</b> ' + it.t : null); if (it && st.action()) { st.hits.Space = st.hits.Enter = false; it.f(); }
      },
    };
  },
});
