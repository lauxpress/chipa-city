// CHIPA CITY — piezas del casino: cartas, fichas, crupier, cámara, carteles, botones y la ronda de apuestas.
// Sigue el modelo del truco del Patagonia (scenes/patagonia.js): cartas de píxel de 40×60, mesa en primera persona y botones a la derecha.
// ChipaCasinoPiezas(st, plata) devuelve K, lo que usan casino_sala.js (el salón) y casino_juegos.js (los juegos).
(function () {
  'use strict';
  window.ChipaCasinoPiezas = function (st, plata) {
    const T = window.THREE, { U } = window.ChipaScenes, M = window.ChipaCasino, SND = st.sfx, cam = st.camera, TY = 0.76;
    const K = { st, U, M, T, TY, rnd: Math.random }, $p = n => '$' + Math.round(n).toLocaleString('es-AR'); K.$ = $p;

    // ================================================================ tiempo
    const esperas = [], anims = [];
    K.esperar = s => new Promise(r => esperas.push({ t: st.t + s, r }));
    K.anim = (dur, f, demora = 0) => new Promise(r => anims.push({ t: -demora, dur, f, r }));
    const suave = U.ease;

    // ================================================================ texturas: píxel nítido de cerca y suave de lejos
    K.tex = (w, h, f, o = {}) => { const c = U.canvas(w, h, f), t = U.tex(c, { repeat: !!o.repeat }); t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.userData = { c }; return t; };
    K.matTex = (t, luz = 0.2, o = {}) => U.mat(Object.assign({ map: t, emissive: 0xffffff, emissiveMap: t, ei: luz, rough: 0.9 }, o));
    const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; K.R = R;
    K.fieltro = (g, w, h, col, r = U.rng(5)) => { R(g, col, 0, 0, w, h); for (let i = 0; i < w * h / 14; i++) R(g, U.shade(col, 0.9 + r() * 0.22), Math.floor(r() * w), Math.floor(r() * h), 1, 1); };

    // ================================================================ naipes franceses, 40×60 como los del truco
    const PIP = { pica: ['....k....', '...kkk...', '..kkkkk..', '.kkkkkkk.', 'kkkkkkkkk', 'kkkkkkkkk', '.kk.k.kk.', '....k....', '...kkk...'], corazon: ['.rr...rr.', 'rrrr.rrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....', '.........'],
      diamante: ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'], trebol: ['...kkk...', '..kkkkk..', '..kkkkk..', '.kk.k.kk.', 'kkkkkkkkk', 'kkkkkkkkk', '.kk.k.kk.', '....k....', '...kkk...'] };
    const LET = { 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], 1: ['1', '1', '1', '1', '1'], 0: ['111', '101', '101', '101', '111'], J: ['001', '001', '001', '101', '111'], Q: ['111', '101', '101', '111', '001'], K: ['101', '101', '110', '101', '101'], A: ['111', '101', '111', '101', '101'] };
    const tinta = s => s === 1 || s === 2 ? '#c02820' : '#1a1a26';
    const pinta = (g, s, x, y, e = 1, inv) => { const f = PIP[M.PALOS[s]]; g.fillStyle = tinta(s); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (f[j][i] !== '.') g.fillRect(x + i * e, y + (inv ? 8 - j : j) * e, e, e); };
    const letra = (g, t, x, y, c, e = 2) => { g.fillStyle = c; for (const ch of t) { const f = LET[ch]; f.forEach((l, j) => [...l].forEach((b, i) => { if (b === '1') g.fillRect(x + i * e, y + j * e, e, e); })); x += (f[0].length + 1) * e; } };
    const FILAS = { 2: [[1, 0], [1, 4]], 3: [[1, 0], [1, 2], [1, 4]], 4: [[0, 0], [2, 0], [0, 4], [2, 4]], 5: [[0, 0], [2, 0], [1, 2], [0, 4], [2, 4]], 6: [[0, 0], [2, 0], [0, 2], [2, 2], [0, 4], [2, 4]], 7: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2], [0, 4], [2, 4]], 8: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2], [1, 3], [0, 4], [2, 4]], 9: [[0, 0], [2, 0], [0, 1.33], [2, 1.33], [1, 2], [0, 2.67], [2, 2.67], [0, 4], [2, 4]], 10: [[0, 0], [2, 0], [1, 0.67], [0, 1.33], [2, 1.33], [0, 2.67], [2, 2.67], [1, 3.33], [0, 4], [2, 4]] };
    const papel = g => { R(g, '#2a1a10', 0, 0, 40, 60); R(g, '#f8f2e0', 1, 1, 38, 58); R(g, '#e2d8c0', 1, 57, 38, 2); for (const [x, y] of [[0, 0], [39, 0], [0, 59], [39, 59]]) g.clearRect(x, y, 1, 1); for (const [x, y] of [[1, 1], [38, 1], [1, 58], [38, 58]]) R(g, '#2a1a10', x, y, 1, 1); };
    const cara = c => U.canvas(40, 60, g => {
      papel(g); const col = tinta(c.s), n = M.nombreCarta(c); letra(g, n, 3, 4, col); pinta(g, c.s, 3, 16, 1);
      if (c.r === 14) { pinta(g, c.s, 11, 27, 3); return; }
      if (c.r < 11) { for (const [i, j] of FILAS[c.r]) pinta(g, c.s, 13 + i * 7.5 | 0, 4 + j * 10.5 | 0, 1, j > 2); return; }
      // figuras: el gaucho, la reina del carnaval y el rey, con la ropa del color del palo
      const ropa = ['#2a48a8', '#c83028', '#d8902a', '#2a7a4a'][c.s], os = U.shade(ropa, 0.7), piel = '#e0b088'; R(g, U.mix('#f8f2e0', ropa, 0.16), 13, 4, 24, 52);
      R(g, piel, 20, 17, 10, 10); R(g, '#2a1a10', 22, 21, 1, 1); R(g, '#2a1a10', 27, 21, 1, 1); R(g, '#a04838', 23, 25, 4, 1); R(g, ropa, 16, 29, 18, 27); R(g, os, 16, 42, 18, 2); R(g, '#f0c030', 23, 42, 4, 2); R(g, os, 14, 31, 3, 14); R(g, os, 33, 31, 3, 14); R(g, piel, 14, 45, 3, 3); R(g, piel, 33, 45, 3, 3);
      if (c.r === 11) { R(g, '#3a2418', 14, 13, 22, 2); R(g, '#3a2418', 19, 8, 12, 5); R(g, '#c83028', 19, 27, 12, 3); R(g, '#c83028', 24, 30, 3, 3); R(g, '#2a1a10', 21, 24, 8, 1); }
      else if (c.r === 12) { ['#e84a8a', '#f0c030', '#3aa0c8', '#f0c030', '#e84a8a'].forEach((q, i) => R(g, q, 17 + i * 3, 5 + Math.abs(i - 2) * 2, 3, 10)); R(g, '#f0c030', 18, 14, 14, 3); R(g, '#2a1a10', 18, 17, 2, 12); R(g, '#2a1a10', 30, 17, 2, 12); R(g, '#f8e888', 21, 30, 8, 2); }
      else { R(g, '#f0c030', 18, 12, 14, 5); for (const x of [18, 24, 30]) R(g, '#f0c030', x, 8, 2, 4); R(g, '#c83028', 24, 13, 2, 2); R(g, '#e8e4dc', 20, 24, 10, 5); R(g, '#a04838', 23, 25, 4, 1); R(g, '#f8f8f0', 16, 29, 18, 3); }
      pinta(g, c.s, 27, 46, 1);
    });
    const dorsoT = U.tex(U.canvas(40, 60, g => { papel(g); R(g, '#5a1a6a', 3, 3, 34, 54); for (let y = 3; y < 57; y++) for (let x = 3; x < 37; x++) if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) R(g, '#d8a030', x, y, 1, 1); R(g, '#f0c030', 12, 21, 16, 18); R(g, '#5a1a6a', 13, 22, 14, 16); letra(g, 'A', 15, 24, '#f0c030', 3.4); }), { repeat: false, mips: false });
    const CW = 0.085, CH = 0.128, geoC = new T.PlaneGeometry(CW, CH), geoB = new T.PlaneGeometry(CW + 0.012, CH + 0.012), matD = U.mat({ map: dorsoT, emissive: 0xffffff, emissiveMap: dorsoT, ei: 0.14, rough: 0.7 }), caras = {}, brilloC = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.9, 0.5), transparent: true, opacity: 0.85, depthWrite: false });
    const matCara = c => caras[c.id] || (caras[c.id] = (() => { const t = U.tex(cara(c), { repeat: false, mips: false }); return U.mat({ map: t, emissive: 0xffffff, emissiveMap: t, ei: 0.22, rough: 0.7 }); })());
    K.giro = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
    K.plana = (vista = true, a = 0) => K.giro(vista ? -Math.PI / 2 : Math.PI / 2, 0, a); // acostada en la mesa, boca arriba o boca abajo
    const mazoM = [];
    K.carta = (padre, c, pos, q, esc = 1.35) => {
      let m = mazoM.find(x => !x.visible); if (!m) { m = new T.Group(); const f = new T.Mesh(geoC, matD), b = new T.Mesh(geoC, matD), l = new T.Mesh(geoB, brilloC); b.rotation.y = Math.PI; b.position.z = -0.0006; l.position.z = -0.0012; f.castShadow = b.castShadow = f.receiveShadow = b.receiveShadow = true; m.add(f, b, l); m.userData = { f, l }; mazoM.push(m); }
      padre.add(m); m.userData.c = c; m.userData.f.material = matCara(c); m.userData.l.visible = false; m.userData.id = (m.userData.id || 0) + 1; m.position.copy(pos); m.quaternion.copy(q); m.scale.setScalar(esc); m.visible = true; return m;
    };
    K.moverCarta = (m, pos, q, dur = 0.38, o = {}) => { const id = m.userData.id, tk = m.userData.tk = (m.userData.tk || 0) + 1; let p0, q0, s0; if (!o.mudo) K.anim(0.01, () => {}, (o.demora || 0) + dur * 0.6).then(() => { if (m.userData.id === id) SND.noise(0.07, { freq: 2600, filter: 'highpass', vol: 0.2 }); });
      return K.anim(dur, k => { if (m.userData.id !== id || m.userData.tk !== tk) return; if (!p0) { p0 = m.position.clone(); q0 = m.quaternion.clone(); s0 = m.scale.x; } const e = suave(k); m.position.lerpVectors(p0, pos, e); m.position.y += Math.sin(k * Math.PI) * (o.arco === undefined ? 0.07 : o.arco); m.quaternion.slerpQuaternions(q0, q, e); m.scale.setScalar(U.lerp(s0, o.esc || s0, e)); }, o.demora); };
    K.guardar = l => { for (const m of l) if (m) { m.visible = false; m.userData.l.visible = false; } };
    K.brillar = (m, si = true) => { m.userData.l.visible = si; };

    // ================================================================ fichas
    const FICHAS = K.FICHAS = [[10, '#3a78c8'], [50, '#c83028'], [100, '#22242c'], [500, '#7a3a9a'], [1000, '#e0a020'], [5000, '#1f8a5a']], geoF = new T.CylinderGeometry(0.026, 0.026, 0.0075, 14), matF = {};
    const corto = v => v >= 1000 ? v / 1000 + 'K' : String(v), dibF = (v, col, s) => U.canvas(s, s, g => { const c = s / 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const d = Math.hypot(x + 0.5 - c, y + 0.5 - c) / c, a = Math.atan2(y + 0.5 - c, x + 0.5 - c); if (d > 1) continue; R(g, d > 0.7 ? (Math.floor((a + Math.PI) / Math.PI * 6) % 2 ? '#f4ecd4' : col) : d > 0.62 ? U.shade(col, 0.6) : U.mix(col, '#f4ecd4', 0.1), x, y, 1, 1); } U.text(g, corto(v), c, c - s * 0.17, { size: Math.round(s * (corto(v).length > 2 ? 0.32 : 0.4)), align: 'center', color: v === 1000 ? '#2a1a10' : '#ffffff', thr: 90 }); });
    const matDeFicha = v => matF[v] || (matF[v] = (() => { const col = FICHAS.find(f => f[0] === v)[1], t = K.tex(32, 32, g => g.drawImage(dibF(v, col, 32), 0, 0)), l = K.tex(48, 4, g => { for (let x = 0; x < 48; x++) R(g, Math.floor(x / 4) % 2 ? '#f4ecd4' : col, x, 0, 1, 4); R(g, 'rgba(0,0,0,.4)', 0, 3, 48, 1); }), a = K.matTex(t, 0.2); return [K.matTex(l, 0.14), a, a]; })());
    K.enFichas = n => { const l = []; for (let i = FICHAS.length - 1; i >= 0; i--) while (n >= FICHAS[i][0]) { l.push(FICHAS[i][0]); n -= FICHAS[i][0]; } return l; };
    // una pila: grupo con las fichas que suman n (hasta 12 a la vista)
    K.pila = (padre, n, x, z, y = TY) => { const g = new T.Group(); g.position.set(x, y, z); padre.add(g); g.userData.n = -1; K.cambiarPila(g, n); return g; };
    K.cambiarPila = (g, n) => { if (g.userData.n === n) return; g.userData.n = n; const l = K.enFichas(n).slice(0, 12); while (g.children.length > l.length) g.remove(g.children[g.children.length - 1]); l.forEach((v, i) => { let m = g.children[i]; if (!m) { m = new T.Mesh(geoF, matDeFicha(v)); m.castShadow = m.receiveShadow = true; g.add(m); } m.material = matDeFicha(v); m.position.set(((i * 37) % 5 - 2) * 0.0007, 0.004 + i * 0.0077, ((i * 53) % 5 - 2) * 0.0007); m.rotation.y = i * 1.7; }); };
    K.moverPila = (g, x, z, dur = 0.45, demora = 0) => { let p; return K.anim(dur, k => { if (!p) { p = g.position.clone(); SND.tone(1900, 0.03, { type: 'triangle', vol: 0.03 }); } const e = suave(k); g.position.x = U.lerp(p.x, x, e); g.position.z = U.lerp(p.z, z, e); g.position.y = p.y + Math.sin(k * Math.PI) * 0.03; }, demora); };
    K.sacarPila = g => { if (g && g.parent) g.parent.remove(g); };
    K.clic = () => { SND.tone(2100, 0.025, { type: 'triangle', vol: 0.05 }); SND.tone(2700, 0.03, { type: 'triangle', vol: 0.035, delay: 0.035 }); };

    // ================================================================ carteles, con el estilo del truco
    if (!document.getElementById('cz-css')) { const s = document.createElement('style'); s.id = 'cz-css'; s.textContent = `
      .cz-btns { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 7px; z-index: 3; }
      .cz-btn { font: inherit; margin: 0; font-size: 15px; min-width: 176px; text-align: left; padding: 8px 10px; background: rgba(14,10,8,.82); color: #f4f0d8; border: 2px solid #8a6a3a; box-shadow: 3px 3px 0 #000; cursor: pointer; touch-action: manipulation; }
      .cz-btn b { color: #f0c030; font-weight: normal; display: inline-block; min-width: 26px; margin-right: 4px; }
      .cz-btn:hover:not([disabled]) { border-color: #f0c030; background: rgba(40,28,10,.9); } .cz-btn[disabled] { opacity: .28; cursor: default; }
      .cz-btn.hot { border-color: #f0c030; animation: czpulso .9s steps(2) infinite; } @keyframes czpulso { 50% { border-color: #ff7040; } }
      .cz-plata { position: absolute; top: 14px; right: 14px; background: rgba(14,10,8,.8); border: 2px solid #8a6a3a; box-shadow: 4px 4px 0 #000; padding: 8px 12px; font-size: 13px; text-align: right; pointer-events: none; line-height: 1.5; min-width: 118px; }
      .cz-plata b { color: #f0c030; font-weight: normal; font-size: 21px; display: block; } .cz-plata i { font-style: normal; color: #9ad0ff; }
      .cz-globo { position: absolute; z-index: 2; top: 11%; right: 59%; max-width: min(400px, 34vw); background: #f4ecd4; color: #1a1008; border: 3px solid #1a1008; box-shadow: 4px 4px 0 #000; padding: 9px 14px; font-size: clamp(12px, 1.3vw, 15px); line-height: 1.5; text-align: center; opacity: 0; transition: opacity .15s; pointer-events: none; }
      .cz-globo span { color: #8a2a10; font-size: 13px; display: block; } .cz-globo:after { content: ''; position: absolute; right: -20px; top: 50%; border: 9px solid transparent; border-left-color: #1a1008; transform: translateY(-50%); }
      .cz-banda { position: absolute; top: 37%; left: 0; right: 0; text-align: center; font-size: clamp(24px, 5vw, 56px); color: #f0c030; opacity: 0; pointer-events: none; text-shadow: 4px 4px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0 0 18px rgba(255,160,40,.6); }
      .cz-info { position: absolute; left: 16px; bottom: 16px; font-size: 14px; line-height: 1.75; pointer-events: none; max-width: 34vw; } .cz-info b { color: #f0c030; font-weight: normal; }
      .cz-lema { position: absolute; bottom: 104px; right: 16px; max-width: 46vw; text-align: right; text-shadow: 2px 2px 0 #000; font-size: clamp(14px, 1.7vw, 19px); color: #f8e0a0; opacity: 0; transition: opacity .15s; pointer-events: none; }
      .cz-fichas { position: absolute; bottom: 14px; right: 14px; display: none; gap: 9px; background: rgba(14,10,8,.7); border: 2px solid #8a6a3a; box-shadow: 4px 4px 0 #000; padding: 7px 11px; }
      .cz-fichas div { cursor: pointer; text-align: center; font-size: 11px; color: #bba; opacity: .72; touch-action: manipulation; } .cz-fichas canvas { width: 44px; height: 44px; image-rendering: pixelated; display: block; border-radius: 50%; } .cz-fichas .on { opacity: 1; color: #f0c030; } .cz-fichas .on canvas { box-shadow: 0 0 0 3px #f0c030; } .cz-fichas .no { opacity: .25; }
      .cz-et { position: absolute; left: 0; top: 0; white-space: nowrap; font-size: 13px; line-height: 1.25; text-align: center; background: rgba(14,10,8,.78); border: 2px solid #8a6a3a; padding: 2px 8px; pointer-events: none; } .cz-et b { color: #f0c030; font-weight: normal; } .cz-et.viva { border-color: #f0c030; } .cz-et.gris { opacity: .45; }
      body.cz-mesa #tc { display: none !important; } body.cz-mesa .cs3d-keys { display: none; }
      @media (max-width: 760px) { .cz-btns { right: 8px; left: 8px; top: auto; bottom: 10px; transform: none; flex-direction: row; flex-wrap: wrap; gap: 6px; justify-content: center; } .cz-btn { min-width: 0; font-size: 14px; padding: 10px 11px; } .cz-btn b { display: none; } .cz-fichas { bottom: 112px; right: 50%; transform: translateX(50%); gap: 7px; padding: 6px 8px; } .cz-fichas canvas { width: 38px; height: 38px; } .cz-lema { bottom: 180px; left: 0; right: 0; max-width: none; text-align: center; padding: 0 10px; } .cz-info { bottom: auto; top: 84px; left: 12px; max-width: 58vw; font-size: 12px; line-height: 1.5; } .cz-globo { top: 150px; right: auto; left: 12px; max-width: 60vw; } .cz-globo:after { display: none; } .cz-plata { top: 8px; right: 8px; font-size: 11px; min-width: 0; } .cz-plata b { font-size: 17px; } .cz-et { font-size: 11px; padding: 1px 5px; } body.cz-mesa .cs3d-obj { max-width: 54vw; } }
      @media (max-height: 520px) { .cz-btn { font-size: 13px; padding: 5px 9px; min-width: 150px; min-height: 0 !important; line-height: 20px; } .cz-btns { gap: 4px; top: 76px; transform: none; } .cz-fichas { bottom: 6px; padding: 4px 8px; } .cz-fichas canvas { width: 34px; height: 34px; } .cz-lema { bottom: 8px; right: 296px; max-width: 30vw; font-size: 13px; } .cz-info { font-size: 12px; line-height: 1.4; bottom: 8px; max-width: 26vw; } .cz-plata { padding: 4px 9px; top: 6px; } .cz-plata b { font-size: 16px; } }`; document.head.appendChild(s); }
    const el = (c, h) => { const e = document.createElement('div'); e.className = c; if (h) e.innerHTML = h; st.root.appendChild(e); return e; };
    const cajaP = el('cz-plata t'), globo = el('cz-globo'), banda = el('cz-banda'), info = el('cz-info t'), lema = el('cz-lema t'), cajaB = el('cz-btns'), cajaF = el('cz-fichas t');
    let globoT = 0, bandaT = 0, lemaT = 0, apostado = 0;
    const ver = (e, si) => { e.style.opacity = si ? 1 : 0; };
    K.dibPlata = () => { cajaP.innerHTML = 'FICHAS<b>' + $p(plata.saldo) + '</b>' + (apostado ? '<i>en juego ' + $p(apostado) + '</i>' : ''); }; K.enJuego = n => { apostado = n; K.dibPlata(); };
    Object.defineProperty(K, 'saldo', { get: () => plata.saldo }); K.mover = n => { plata.mover(n); K.dibPlata(); }; K.fijar = n => K.mover(Math.round(n) - plata.saldo); K.dibPlata();
    K.info = h => { info.innerHTML = h || ''; }; K.lema = (h, s = 2) => { lema.innerHTML = h; ver(lema, !!h); lemaT = h ? s : 0; };
    K.banda = (t, col = '#f0c030', s = 1.3) => { banda.textContent = t; banda.style.color = col; ver(banda, true); bandaT = s; banda.style.transition = 'none'; banda.style.transform = 'scale(1.25)'; requestAnimationFrame(() => { banda.style.transition = 'transform .25s, opacity .2s'; banda.style.transform = 'scale(1)'; }); };
    K.decir = (quien, t, s) => { globo.innerHTML = '<span>' + quien.toUpperCase() + '</span>' + t; ver(globo, true); globoT = s || Math.max(1.6, 0.9 + t.length * 0.045); for (let k = 0; k < Math.min(8, t.length / 5); k++) SND.tone(170 + Math.random() * 60, 0.05, { type: 'square', vol: 0.025, delay: k * 0.07 }); return K.esperar(Math.min(globoT, 0.35 + t.length * 0.02)); };
    K.gana = (n, grande) => { const l = grande ? [523, 659, 784, 1046, 1318, 1568] : [659, 784, 1046]; l.forEach((f, i) => SND.tone(f, 0.18, { type: 'square', vol: 0.055, delay: i * 0.09 })); }; K.pierde = () => [330, 262].forEach((f, i) => SND.tone(f, 0.22, { type: 'triangle', vol: 0.06, delay: i * 0.13 }));
    // etiquetas pegadas a un punto de la mesa
    const ets = {}, v3 = new T.Vector3(); K.et = (id, h, g, x, y, z, clase = '') => { let e = ets[id]; if (!h) { if (e) { e.d.remove(); delete ets[id]; } return; } if (!e) e = ets[id] = { d: el('cz-et t') }; if (e.h !== h) e.d.innerHTML = e.h = h; e.d.className = 'cz-et t ' + clase; Object.assign(e, { g, p: [x, y, z] }); };
    K.sinEts = () => { for (const id in ets) K.et(id); };

    // ================================================================ cámara: dentro del marco de la mesa (o del salón, con g = null)
    const cT = { g: null, p: new T.Vector3(), l: new T.Vector3(), fov: 58, v: 5 }, mira = new T.Vector3(), q3 = new T.Vector3(); K.camara = (g, p, l, fov = 58, v = 4.5) => { cT.g = g; cT.p.set(...p); cT.l.set(...l); cT.fov = fov; cT.v = v; K.camLibre = false; }; K.camLibre = true;
    K.mirarDesde = l => { mira.copy(l); }; let respiro = 0;
    const camPaso = dt => { if (K.camLibre) return; respiro += dt; v3.copy(cT.p); v3.y += Math.sin(respiro * 0.9) * 0.004; v3.x += Math.sin(respiro * 0.6) * 0.004; q3.copy(cT.l); if (innerWidth < innerHeight) { v3.sub(q3).multiplyScalar(1.28).add(q3); } if (cT.g) { cT.g.updateWorldMatrix(true, false); cT.g.localToWorld(v3); cT.g.localToWorld(q3); } const k = 1 - Math.exp(-cT.v * dt); cam.position.lerp(v3, k); mira.lerp(q3, k); cam.lookAt(mira); const f = U.damp(cam.fov, innerWidth < innerHeight ? Math.min(80, cT.fov * 1.25) : cT.fov, cT.v, dt); if (Math.abs(f - cam.fov) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } };
    K.camYa = () => { const v = cT.v; cT.v = 1e6; camPaso(1); cT.v = v; };

    // ================================================================ crupier: el rival del truco, parado
    K.crupier = (g, look, x, z, o = {}) => {
      const p = U.person(Object.assign({ shirt: '#1c1c26', pants: '#16161c', arriba: 'traje', corbata: '#b02a3a' }, look)), d = p.userData, A = { p, d, modo: 'quieto', t: 0, dur: 0, sentado: o.sentado, f: Math.random() * 9 }; p.position.set(x, o.sentado ? -0.42 : 0, z); p.rotation.y = o.mira || 0; g.add(p); if (o.sentado) d.legL.rotation.x = d.legR.rotation.x = -Math.PI / 2;
      A.hacer = (m, dur = 0.7) => { A.modo = m; A.t = 0; A.dur = dur; }; const D = (q, e, v, dt) => { q.rotation[e] = U.damp(q.rotation[e], v, 10, dt); };
      A.paso = (dt, t) => { A.t += dt; const k = A.dur ? Math.min(1, A.t / A.dur) : 1, s = Math.sin(k * Math.PI); let l = -0.85, lz = 0.3, r = -0.85, rz = -0.3, hx = 0.2, hy = Math.sin(t * 0.5 + A.f) * 0.12;
        if (A.modo === 'da') { r = -0.85 - s * 0.6; rz = -0.3 + s * 0.35; hx = 0.3; } else if (A.modo === 'habla') { hx = 0.02 + Math.sin(t * 9) * 0.04; hy = Math.sin(t * 2.3) * 0.08; } else if (A.modo === 'piensa') { hx = 0.34 + Math.sin(t * 1.1 + A.f) * 0.03; hy = Math.sin(t * 0.7 + A.f) * 0.05; r = -1.25; } else if (A.modo === 'junta') { l = -1 - s * 0.4; r = -1 - s * 0.4; lz = 0.3 - s * 0.5; rz = -0.3 + s * 0.5; hx = 0.3; } else if (A.modo === 'festeja') { l = r = -2.5 - Math.sin(t * 12) * 0.2; hx = -0.15; }
        if (A.dur && A.t >= A.dur) { A.modo = 'quieto'; A.dur = 0; } D(d.armL, 'x', l, dt); D(d.armL, 'z', lz, dt); D(d.armR, 'x', r, dt); D(d.armR, 'z', rz, dt); D(d.head, 'x', hx, dt); D(d.head, 'y', hy, dt); d.torso.position.y = 0.9 + Math.sin(t * 1.6 + A.f) * 0.006; }; return A;
    };

    // ================================================================ pedir una acción: botones, teclas y toque sobre la mesa. Una sola a la vez
    let ped = null, firma = '';
    // def: { a, key (lo que se ve), code (tecla o lista), t (texto), off, hot, f (acción que no responde el pedido) }
    K.pedir = (defs, o = {}) => new Promise(r => { ped = { defs: typeof defs === 'function' ? defs : () => defs, o, r }; firma = ''; pintarB(); }); Object.defineProperty(K, 'pidiendo', { get: () => ped });
    const hacer = d => { if (!d || d.off || !ped || st.busy) return; if (d.f) { d.f(); pintarB(); return; } const p = ped; ped = null; pintarB(); p.r(d.a); };
    function pintarB() { const l = ped ? ped.defs().filter(Boolean) : [], f = JSON.stringify(l.map(d => [d.key, d.t, !!d.off, !!d.hot])); if (f === firma) return; firma = f; cajaB.innerHTML = ''; for (const d of l) { const b = document.createElement('button'); b.className = 'cz-btn t' + (d.hot ? ' hot' : ''); b.innerHTML = '<b>' + d.key + '</b>' + d.t; b.disabled = !!d.off; b.dataset.a = d.a || ''; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hacer(ped && ped.defs().filter(Boolean).find(q => q.key === d.key && q.t === d.t)); }); cajaB.appendChild(b); } }
    K.pintarB = pintarB; K.cancelar = () => { ped = null; pintarB(); };
    const teclas = () => { if (!ped || st.busy) return; for (const d of ped.defs().filter(Boolean)) if (st.hit(...[].concat(d.code || []))) { hacer(d); return; } if (ped && ped.o.flecha) { const x = (st.hit('ArrowRight', 'KeyD') ? 1 : 0) - (st.hit('ArrowLeft', 'KeyA') ? 1 : 0), y = (st.hit('ArrowUp', 'KeyW') ? 1 : 0) - (st.hit('ArrowDown', 'KeyS') ? 1 : 0); if (x || y) ped.o.flecha(x, y); } if (ped && ped.o.num) for (let i = 0; i < 9; i++) if (st.hit('Digit' + (i + 1), 'Numpad' + (i + 1))) ped.o.num(i); };
    const rayo = new T.Raycaster(), pt = new T.Vector2(), pl = new T.Plane(), ptoque = (e, tipo) => { if (!ped || !ped.o.toca || st.busy || e.target.closest && e.target.closest('.cz-btns, .cz-fichas, .cs3d-dialog, .cs3d-confirm')) return; const r = st.root.querySelector('canvas.cs3d-gl').getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); cam.updateMatrixWorld(); rayo.setFromCamera(pt, cam); pl.set(new T.Vector3(0, 1, 0), -TY); const h = rayo.ray.intersectPlane(pl, new T.Vector3()); if (h) { ped.o.g.worldToLocal(h); ped.o.toca(h.x, h.z, tipo); } };
    st.root.addEventListener('pointerdown', e => ptoque(e, e.button === 2 ? 'saca' : 'pone')); st.root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ptoque(e, 'mira'); }); st.root.addEventListener('contextmenu', e => e.preventDefault());

    // ================================================================ ronda de apuestas, igual para todas las mesas
    let ficha = 0; FICHAS.forEach(([v, col], i) => { const d = document.createElement('div'); d.appendChild(dibF(v, col, 24)); d.append(String(i + 1)); d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); elegirF(i); }); cajaF.appendChild(d); });
    const elegirF = i => { if (i < FICHAS.length) { ficha = i; K.clic(); pintarF(); } }, pintarF = () => [...cajaF.children].forEach((d, i) => { d.className = (i === ficha ? 'on' : '') + (FICHAS[i][0] > plata.saldo ? ' no' : ''); });
    const cursor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: new T.Color(1.2, 0.9, 0.2), transparent: true, opacity: 0.34, depthWrite: false })); cursor.rotation.x = -Math.PI / 2; cursor.visible = false; cursor.renderOrder = 3;
    K.TOPE = 20000;
    // o: { m (mesa), en(x, z) → lugar, mueve(lugar, dx, dy) → lugar, ini, verbo, antes (última apuesta), fijas (siguen en la mesa), marca(lugar) }
    // lugar: { id, x, z, w, h, nombre, paga }. Devuelve { ap: { id: { l, n } }, total } o null si se levanta
    K.apostar = async o => {
      const { m } = o, ap = {}, fijas = o.fijas || {}, total = () => Object.values(ap).reduce((s, a) => s + a.n, 0), pilas = m.pilas; let cur = o.ini || Object.values(o.lugares)[0], raton = false; while (ficha > 0 && FICHAS[ficha][0] > plata.saldo) ficha--;
      cajaF.style.display = 'flex'; m.g.add(cursor); cursor.visible = true;
      const ver = () => { cursor.position.set(cur.x, TY + 0.006, cur.z); cursor.scale.set(cur.w, cur.h, 1); if (o.marca) o.marca(cur); const a = ap[cur.id] || fijas[cur.id]; K.lema(cur.nombre + ' · paga ' + cur.paga + ' a 1' + (a ? ' · <b style="color:#f0c030;font-weight:normal">' + $p(a.n) + '</b>' : ''), 1e9); };
      const pinta = id => { const n = ap[id] ? ap[id].n : 0, l = ap[id] && ap[id].l; if (n) { if (!pilas[id]) pilas[id] = K.pila(m.g, n, l.px === undefined ? l.x : l.px, l.pz === undefined ? l.z : l.pz); else K.cambiarPila(pilas[id], n); } else if (!fijas[id]) { K.sacarPila(pilas[id]); delete pilas[id]; } K.enJuego(total() + Object.values(fijas).reduce((s, a) => s + a.n, 0)); ver(); pintarF(); };
      const poner = (l, n = FICHAS[ficha][0]) => { if (!l || fijas[l.id] || o.traba && o.traba(l)) { K.lema(l && o.traba && o.traba(l) || 'Esa apuesta ya está en juego.', 1e9); return false; } n = Math.min(n, K.TOPE - (ap[l.id] ? ap[l.id].n : 0)); if (n <= 0) { K.lema('El tope por lugar es ' + $p(K.TOPE) + '.', 1e9); return false; } if (total() + n > plata.saldo) { K.lema('No te alcanzan las fichas.', 1e9); SND.tone(180, 0.12, { vol: 0.05 }); return false; } ap[l.id] = ap[l.id] || { l, n: 0 }; ap[l.id].n += n; K.clic(); pinta(l.id); return true; };
      const sacar = l => { if (!l || !ap[l.id]) return; delete ap[l.id]; K.clic(); pinta(l.id); }, borrar = () => { for (const id of Object.keys(ap)) { delete ap[id]; pinta(id); } }, repetir = () => { borrar(); for (const a of Object.values(o.antes || {})) if (!fijas[a.l.id] && !(o.traba && o.traba(a.l))) if (!poner(a.l, a.n)) break; };
      ver(); K.enJuego(Object.values(fijas).reduce((s, a) => s + a.n, 0)); pintarF();
      const r = await K.pedir(() => { const t = total(), hay = t > 0 || Object.keys(fijas).length > 0; return [
        { key: '↵', code: ['Enter', 'NumpadEnter'], t: 'PONER ' + $p(FICHAS[ficha][0]), off: plata.saldo - t < FICHAS[ficha][0], f: () => poner(cur) }, { a: 'ya', key: '␣', code: 'Space', t: o.verbo, off: !hay, hot: hay },
        { key: 'R', code: 'KeyR', t: 'REPETIR', off: !o.antes || t > 0 || plata.saldo < 10, f: repetir }, { key: 'C', code: ['KeyC', 'Backspace', 'Delete'], t: 'BORRAR', off: !t, f: borrar }, o.extra, { a: 'fuera', key: 'X', code: 'KeyX', t: 'LEVANTARSE', off: Object.keys(fijas).length > 0 }]; },
      { g: m.g, num: elegirF, flecha: (x, y) => { const l = o.mueve(cur, x, y); if (l && l.id !== cur.id) { cur = l; SND.tone(700, 0.03, { vol: 0.03 }); ver(); } }, toca: (x, z, tipo) => { const l = o.en(x, z); if (!l) return; const otro = l.id !== cur.id; cur = l; if (tipo === 'pone') poner(l); else if (tipo === 'saca') sacar(l); else if (otro) ver(); } });
      if (r === 'fuera') borrar(); cajaF.style.display = 'none'; cursor.visible = false; K.lema(''); if (o.marca) o.marca(null);
      if (r === 'fuera') { K.enJuego(0); return null; } K.mover(-total()); return { ap, total: total() };
    };
    // de una lista de lugares: el que está bajo el punto y el vecino hacia un lado
    K.deLista = L => ({ lugares: L, en: (x, z) => Object.values(L).find(l => Math.abs(x - l.x) < l.w / 2 && Math.abs(z - l.z) < l.h / 2), mueve: (c, dx, dy) => { let b = null, bd = 1e9; for (const l of Object.values(L)) { const ax = l.x - c.x, az = l.z - c.z, d = dx ? ax * dx : -az * dy, e = Math.abs(dx ? az : ax); if (l !== c && d > 0.03 && d + e * 1.6 < bd) { bd = d + e * 1.6; b = l; } } return b; } });
    // el crupier paga o se lleva cada pila: vuelve[id] = lo que vuelve (apuesta incluida). Devuelve lo cobrado
    K.pagar = async (m, ap, vuelve, casa = [0, -0.4]) => {
      let cobra = 0; const pag = []; m.c.hacer('junta', 0.9); for (const id in ap) { const v = vuelve[id] || 0; cobra += v; const g = m.pilas[id]; delete m.pilas[id]; if (!g) continue; if (!v) K.moverPila(g, ...casa, 0.45).then(() => K.sacarPila(g)); else { const e = v - ap[id].n, x = g.position.x, z = g.position.z; if (e > 0) { const q = K.pila(m.g, e, ...casa); pag.push(q); K.moverPila(q, x + 0.055, z, 0.45, 0.35); } pag.push(g); } }
      await K.esperar(pag.length ? 1.15 : 0.6); pag.forEach((g, i) => K.moverPila(g, m.mio[0], m.mio[1], 0.4, i * 0.05)); if (pag.length) await K.esperar(0.5 + pag.length * 0.05); pag.forEach(K.sacarPila); K.enJuego(0); if (cobra) K.mover(cobra); return cobra;
    };
    K.cierre = (cobra, puso) => { const n = cobra - puso; if (n > 0) { K.banda('+' + $p(n), '#9ad0ff'); K.gana(n, n > puso * 5); } else if (n < 0) { K.lema(cobra ? 'Recuperás ' + $p(cobra) + '.' : 'Se la lleva la casa.', 1.8); K.pierde(); } else K.lema('Quedás igual.', 1.6); };

    // ================================================================ por cuadro
    K.paso = (dt, t) => {
      for (let i = esperas.length - 1; i >= 0; i--) if (t >= esperas[i].t) esperas.splice(i, 1)[0].r();
      for (const a of anims.slice()) { a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.dur); a.f(k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.r(); } }
      if (globoT > 0 && (globoT -= dt) <= 0) ver(globo, false); if (bandaT > 0 && (bandaT -= dt) <= 0) ver(banda, false); if (lemaT > 0 && (lemaT -= dt) <= 0) ver(lema, false);
      teclas(); if (ped) pintarB(); camPaso(dt); cursor.material.opacity = 0.28 + Math.sin(t * 6) * 0.1;
      for (const id in ets) { const e = ets[id]; v3.set(...e.p); if (e.g) e.g.localToWorld(v3); v3.project(cam); const r = st.root.getBoundingClientRect(), v = v3.z < 1; e.d.style.display = v ? '' : 'none'; if (v) { const w = e.d.offsetWidth / 2, x = U.clamp((v3.x + 1) / 2 * r.width, w + 6, r.width - w - 6); e.d.style.transform = `translate(${Math.round(x - w)}px, ${Math.round((1 - v3.y) / 2 * r.height - e.d.offsetHeight / 2)}px)`; } }
    };
    return K;
  };
})();
