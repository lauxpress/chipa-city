// CHIPA CITY — joystick / gamepad (USB o Bluetooth) en la compu, con la Gamepad API del navegador.
// Como touch.js, "aprieta" las mismas teclas que el teclado, así sirve en la ciudad, las misiones, las escenas 3D y los minijuegos.
// Lo analógico va aparte: caminar por Chipa.stick, manejar por Chipa.stick.mando { giro, gas, freno } y las escenas por ChipaMando.eje().
// Los joysticks que el navegador reconoce ("standard": Xbox, PlayStation y parecidos) andan solos. Los genéricos arrancan con el orden
// más común y, si no coincide, se configuran desde el menú (Joystick → Configurar los botones); queda guardado por modelo.
'use strict';
(function () {
  if (!navigator.getGamepads) return;
  const LS = 'chipacity.mando.v1';
  let G = { mapas: {}, vibra: true };
  try { Object.assign(G, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { /* de fábrica */ }
  const guardar = () => { try { localStorage.setItem(LS, JSON.stringify(G)); } catch (e) { /* sin storage */ } };
  const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------------------------------------------------------------- leer el aparato y llevarlo a nombres propios
  // botones por posición: A abajo, B derecha, X izquierda, Y arriba (como en un Xbox)
  const BOT = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SEL', 'START', 'L3', 'R3', 'UP', 'DOWN', 'LEFT', 'RIGHT'];
  const b = i => ({ b: i }), eje = (i, d) => ({ a: i, d });
  const ESTANDAR = { A: b(0), B: b(1), X: b(2), Y: b(3), LB: b(4), RB: b(5), LT: b(6), RT: b(7), SEL: b(8), START: b(9), L3: b(10), R3: b(11), UP: b(12), DOWN: b(13), LEFT: b(14), RIGHT: b(15),
    LX: eje(0, 1), LY: eje(1, 1), RX: eje(2, 1), RY: eje(3, 1) };
  // el genérico USB de dos palancas: △ ○ ✕ □ son 1 2 3 4 y la cruz es un solo eje (el 9) con ocho posiciones
  const generico = p => Object.assign({}, ESTANDAR, { A: b(2), X: b(3), Y: b(0) }, p.axes.length > 9 ? { UP: { h: 9, k: [7, 0, 1] }, RIGHT: { h: 9, k: [1, 2, 3] }, DOWN: { h: 9, k: [3, 4, 5] }, LEFT: { h: 9, k: [5, 6, 7] } } : {},
    p.axes.length > 5 ? { RX: eje(2, 1), RY: eje(5, 1) } : {});
  // en los genéricos la palanca derecha cae en los ejes 2-5, 2-3 o 3-4 según el aparato y el sistema, mezclada con gatillos (que descansan en una punta).
  // Se descubre mirando cuáles se mueven; también vale si al configurarlo esa palanca quedó salteada
  const vistosEjes = {};
  function observar(p) {
    const t = performance.now(), o = vistosEjes[p.id] || (vistosEjes[p.id] = p.axes.map(v => ({ r: v, gat: Math.abs(v) > 0.9, vivo: false, punta: t, medio: t, mas: false, menos: false })));
    p.axes.forEach((v, i) => { const q = o[i]; if (!q) return; if (Math.abs(v) < 0.97) q.punta = t; if (Math.abs(v) > 0.2) q.medio = t; if (t - q.punta > 4000) q.gat = true; else if (t - q.medio > 400) q.gat = false; if (Math.abs(v - q.r) > 0.4) q.vivo = true;
      if (Math.abs(q.r) < 0.3 && Math.abs(v) <= 1.05) { if (v > 0.4) q.mas = true; if (v < -0.4) q.menos = true; } });
    return o;
  }
  // un botón configurado con la palanca derecha: el eje descansa en el medio y va para los dos lados. Se suelta ese botón, que la palanca es para mirar.
  // Si dos botones comparten el eje son los gatillos de algunos mandos viejos, y quedan como están
  function despejar(m, o) {
    let cambio = false; for (const n of BOT) { const q = m[n]; if (!q || q.a === undefined || q.de !== undefined || q.a < 2 || !o[q.a] || !o[q.a].mas || !o[q.a].menos) continue;
      if (BOT.some(k => k !== n && m[k] && m[k].a === q.a)) continue; delete m[n]; cambio = true; }
    return cambio;
  }
  function palancaDer(p, m, o) {
    const usado = i => Object.entries(m).some(([n, q]) => q && n !== 'RX' && n !== 'RY' && (q.a === i || q.h === i));
    const l = []; for (let i = 2; i < Math.min(o.length, 9); i++) if (o[i].vivo && !o[i].gat && !usado(i) && Math.abs(p.axes[i]) <= 1.05) l.push(i);
    if (l.length > 1) return { RX: eje(l[0], 1), RY: eje(l[1], 1) };
    if (l.length) return l[0] === 2 || l[0] === 3 && (o[2].gat || usado(2)) ? { RX: eje(l[0], 1), RY: null } : { RX: null, RY: eje(l[0], 1) };
    return null;
  }
  function mapaDe(p) {
    const o = observar(p), g = G.mapas[p.id]; if (g && despejar(g, o)) guardar(); if (g ? g.RX && g.RY : p.mapping === 'standard') return g || ESTANDAR;
    const m = g || generico(p), d = palancaDer(p, m, o); return d ? Object.assign({}, m, d) : g ? m : Object.assign({}, m, { RX: null, RY: null });
  }
  const boton = (p, i) => { const q = p.buttons[i]; return q ? Math.max(q.value || 0, q.pressed ? 1 : 0) : 0; };
  function valor(p, m) { // cuánto está apretado (0 a 1), o cuánto se movió la palanca (-1 a 1)
    if (!m) return 0;
    if (m.b !== undefined) return boton(p, m.b);
    if (m.h !== undefined) { const v = p.axes[m.h]; if (v === undefined || v < -1.05 || v > 1.05) return 0; const k = (v + 1) * 3.5; return Math.abs(k - Math.round(k)) < 0.12 && m.k.includes(Math.round(k)) ? 1 : 0; }
    const v = p.axes[m.a] || 0; if (m.de !== undefined) return clamp((v - m.de) / (m.a1 - m.de), 0, 1); // gatillo que es un eje: de su reposo a su tope
    return clamp(v * m.d, -1, 1);
  }
  const zona = (x, y, z) => { const d = Math.hypot(x, y); if (d < z) return [0, 0]; const k = Math.min(1, (d - z) / (0.94 - z)) / d; return [x * k, y * k]; };
  function leer(p) {
    const m = mapaDe(p), e = {}; for (const n of BOT) e[n] = Math.max(0, valor(p, m[n]));
    [e.LX, e.LY] = zona(valor(p, m.LX), valor(p, m.LY), 0.2); [e.RX, e.RY] = zona(valor(p, m.RX), valor(p, m.RY), 0.24); return e;
  }

  // ---------------------------------------------------------------- cómo se llama cada botón en ese aparato
  const PS = { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', SEL: 'SELECT', START: 'START' };
  const XB = { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', SEL: 'SELECT', START: 'START' };
  const NIN = { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', SEL: '−', START: '+' };
  const nombres = p => !p ? XB : /057e|nintendo/i.test(p.id) ? NIN : /054c|playstation|dualshock|dualsense|wireless controller/i.test(p.id) || p.mapping !== 'standard' && !/xbox|xinput|045e/i.test(p.id) ? PS : XB;
  const corto = p => p.id.replace(/\s*\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || 'Joystick';

  // ---------------------------------------------------------------- teclas sintéticas (dos botones pueden compartir una tecla)
  const cuenta = {}, puesta = {}; // tecla → cuántos la aprietan; botón → tecla que apretó
  function key(code, down) {
    const n = cuenta[code] || 0; cuenta[code] = Math.max(0, n + (down ? 1 : -1)); if (down ? n > 0 : n !== 1) return;
    document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code, bubbles: true, cancelable: true }));
  }
  const toque = code => { key(code, true); setTimeout(() => key(code, false), 50); };
  const poner = (n, code) => { if (puesta[n] === code) return; if (puesta[n]) key(puesta[n], false); puesta[n] = code || null; if (code) key(code, true); };
  const soltarTodo = () => { for (const n in puesta) poner(n, null); };

  // ---------------------------------------------------------------- qué hace cada botón según dónde estás: [tecla, etiqueta]
  const CRUZ = { UP: ['KeyG', 'cuaderno'], LEFT: ['Tab', 'misiones'], RIGHT: ['KeyT', 'changa'] }, MENU = { START: ['KeyP', 'menú'] };
  const T = {
    titulo: { A: ['Enter', 'jugar'], START: ['Enter', ''] },
    pie: { A: ['Enter', 'subir · hablar · entrar'], X: ['Space', ''], RT: ['Space', 'tirar'], B: ['ShiftLeft', 'correr'], Y: ['Enter', ''], LB: ['KeyQ', ''], RB: ['KeyE', 'arma'], L3: ['ShiftLeft', ''], ...CRUZ, ...MENU },
    auto: { RT: [null, 'acelera'], LT: [null, 'frena'], A: ['Space', 'freno de mano'], Y: ['Enter', 'bajarse'], B: ['KeyB', 'bocina'], X: ['Space', ''], RB: ['Space', ''], DOWN: ['KeyR', ''], ...CRUZ, ...MENU },
    avion: { RT: [null, 'acelera'], LT: [null, 'frena'], A: ['Space', 'subir'], X: ['ShiftLeft', 'bajar'], Y: ['Enter', 'salir · saltar'], ...MENU },
    bus: { A: ['Space', 'adelantar'], Y: ['Enter', 'timbre'], ...MENU },
    ui: { A: ['Enter', 'aceptar'], B: ['Escape', 'volver'], X: ['KeyR', ''], START: ['Escape', ''] },
    cine: { A: ['Enter', 'seguir'], B: ['Escape', 'saltear'], START: ['Escape', ''] },
    menu: { A: ['Enter', 'elegir'], B: ['Escape', 'volver'], START: ['KeyP', ''] },
    mapa: { RT: [null, 'acercar'], LT: [null, 'alejar'], A: ['Enter', 'dónde estoy'], B: ['Escape', 'cerrar'], START: ['Escape', ''], SEL: ['KeyM', ''] },
    baile: { X: ['ArrowLeft', '←'], Y: ['ArrowUp', '↑'], A: ['ArrowDown', '↓'], B: ['ArrowRight', '→'], START: ['Escape', 'salir'] },
    futbol: { A: ['KeyX', 'pase'], X: ['Space', 'patear'], RT: ['Space', ''], B: ['KeyC', 'barrer'], Y: ['KeyQ', 'cambiar jugador'], LB: ['KeyQ', ''], START: ['Escape', 'pausa'] },
    futbolOk: { A: ['Enter', 'seguir'], X: ['Space', ''], START: ['Escape', ''] },
    pool: { A: ['Space', 'mantené y soltá'], LB: ['ShiftLeft', 'fino'], START: ['Escape', 'salir'] },
    basquet: { A: ['Space', 'mantené y soltá'], START: ['Escape', 'salir'] },
    seguro: { A: ['Enter', 'sí, salir'], B: ['Escape', 'no, seguir'] },
    nada: {},
  };
  const tablas = new Map(); // las escenas se arman con lo que declaran para el celular (def.touch)
  function tablaEscena(def) {
    if (tablas.has(def)) return tablas.get(def);
    const t = { A: ['Space', 'acción'] }, tc = def.touch, gira = !tc || tc.small.some(q => q[1] === '↺'), lbl = l => String(typeof l === 'function' ? l() : l).toLowerCase();
    if (tc) {
      t.A = [tc.big[0][0], lbl(tc.big[0][1])];
      const libres = ['X', 'Y', 'RB', 'LB']; for (const q of [...tc.big.slice(1), ...tc.small]) if (q[0] && !/Escape|KeyH/.test(q[0]) && !/[↺↻]/.test(lbl(q[1]))) t[libres.shift()] = [q[0], lbl(q[1])];
    } else t.X = ['Enter', 'ok'];
    if (gira) { t.LB = ['KeyQ', '']; t.RB = ['KeyE', 'girar']; }
    if (def.correr) t.RT = t.L3 = ['ShiftLeft', 'correr'];
    t.SEL = ['KeyH', 'ayuda']; t.B = ['Escape', 'salir']; t.START = ['Escape', '']; t.gira = gira; tablas.set(def, t); return t;
  }
  const visible = el => !!el && getComputedStyle(el).display !== 'none';
  function contexto() {
    const C = window.Chipa; if (asis) return 'nada'; if (!C) return 'nada';
    if (C.modal) {
      if (C.futbol && C.modal === C.futbol) { const M = C.futbol._dbg && C.futbol._dbg.M; return M && (M.paused || /intro|full/.test(M.phase)) ? 'futbolOk' : 'futbol'; }
      if (C.pool && C.modal === C.pool) return 'pool'; if (C.basquet && C.modal === C.basquet) return 'basquet';
      const s = window.__scenesCur; if (!s || s._closed || !s.def) return 'nada';
      if (visible(s.hud.confirm)) return 'seguro';
      return 'escena';
    }
    if (C.state !== 'play') return 'titulo';
    if (C.menu && C.menu.abierto) return 'menu';
    const cl = document.body.classList; if (cl.contains('m-cine')) return 'cine'; if (cl.contains('m-talking') || cl.contains('m-failed') || $('v-book') && $('v-book').style.display === 'flex') return 'ui';
    if ($('bigmap').style.display === 'block') return 'mapa';
    const P = C.player; return P.baile ? 'baile' : P.bus ? 'bus' : P.car ? P.car.fly ? 'avion' : 'auto' : 'pie';
  }
  const tabla = () => ctx === 'escena' ? tablaEscena(window.__scenesCur.def) : T[ctx];

  // ---------------------------------------------------------------- mesas con botones en pantalla (truco y casino): LB / RB elige, X aprieta
  let foco = '', hayMesa = false;
  const botones = () => ctx === 'escena' ? [...window.__scenesCur.root.querySelectorAll('.pt-btn:not(:disabled), .cz-btn:not(:disabled)')].filter(e => e.offsetParent) : [];
  const enFoco = l => l.find(e => e.textContent === foco) || l.find(e => e.classList.contains('hot')) || l[0];
  function marcar(l) { const f = activo && l.length ? enFoco(l) : null; for (const e of document.querySelectorAll('.mando-foco')) if (e !== f) e.classList.remove('mando-foco'); if (f) { f.classList.add('mando-foco'); f.dataset.mando = nombres(elegir()).X; } if (hayMesa !== !!l.length) { hayMesa = !!l.length; if (activo) leyenda(); } }
  const apretar = el => { const o = { bubbles: true, cancelable: true, button: 0 }; el.dispatchEvent(el.classList.contains('cz-btn') ? new PointerEvent('pointerdown', o) : new MouseEvent('mousedown', o)); };
  // devuelve true si el botón ya quedó atendido acá
  function enMesa(n, l) {
    if (n === 'LB' || n === 'RB') { const i = l.indexOf(enFoco(l)); foco = l[(i + (n === 'RB' ? 1 : l.length - 1)) % l.length].textContent; return true; }
    if (n === 'X') { apretar(enFoco(l)); return true; }
    if (!l[0].classList.contains('cz-btn')) return false;
    const fichas = [...window.__scenesCur.root.querySelectorAll('.cz-fichas > div')];
    if (n === 'Y') { if (fichas.length && fichas[0].offsetParent) toque('Digit' + ((fichas.findIndex(d => /\bon\b/.test(d.className)) + 1) % fichas.length + 1)); return true; }
    if (n === 'A') { if (l.some(e => e.textContent.startsWith('↵'))) toque('Enter'); else apretar(enFoco(l)); return true; }
    return false;
  }

  // ---------------------------------------------------------------- cada cuadro
  let ctx = 'nada', cual = null, activo = false, antes = {}, E = null, rep = null, selT = 0, giroListo = true, apunta = false, eraSin = false, rampa = 0.2, prev = performance.now(), temblo = 0, mia = false, sonidoAviso = false;
  const APRETADO = 0.4;
  function elegir() { // el último joystick que se tocó
    const l = [...navigator.getGamepads()].filter(p => p && p.connected && p.buttons.length > 3 && p.axes.length > 1); if (!l.length) return null;
    const usa = p => p.buttons.some(q => q.pressed), yo = l.find(p => p.index === cual), otro = l.find(p => p !== yo && usa(p));
    if (otro && !(yo && usa(yo))) { cual = otro.index; antes = {}; return otro; }
    return yo || l[0];
  }
  function prender(v) { if (activo === v) return; activo = v; document.body.classList.toggle('mando', v); if (!v) { restaurar(); quieto(); } leyenda(); }
  function quieto() { const S = window.Chipa && Chipa.stick; soltarTodo(); E = null; rep = null; if (S) { S.mando = null; if (mia) { S.on = false; S.x = S.y = 0; mia = false; } } }
  function cuadro(now) {
    requestAnimationFrame(cuadro);
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    const p = document.hasFocus() || window.__mandoPrueba ? elegir() : null;
    if (!p) { if (E) quieto(); return; }
    if (asis) { asis.paso(p, now); return; }
    const C = window.Chipa, e = E = leer(p), c = contexto();
    if (c !== ctx) { soltarTodo(); ctx = c; rep = null; selT = 0; leyenda(); }
    // joysticks sin ANALOG: en primera persona los cuatro botones son la palanca derecha (arranca suave y acelera), y LB / L1 hace de ENTER
    const sinAn = G.sinAnalog && G.sinAnalog[p.id] && (c === 'pie' || c === 'auto') && C.primera && C.primera.activa;
    if (sinAn !== eraSin) { eraSin = sinAn; soltarTodo(); for (const n of BOT) antes[n] = true; }
    if (sinAn) { const x = (e.B > 0.5) - (e.X > 0.5), y = (e.A > 0.5) - (e.Y > 0.5), h = Math.hypot(x, y); rampa = h ? Math.min(0.85, rampa + dt * 1.1) : 0.2; if (h) { e.RX = x / h * rampa; e.RY = y / h * rampa; } e.A = e.B = e.X = e.Y = 0; }
    if (!activo && (BOT.some(n => e[n] > APRETADO) || Math.hypot(e.LX, e.LY) > 0.5 || Math.hypot(e.RX, e.RY) > 0.25)) prender(true);
    if (!activo) return;
    const t = tabla(), mesa = botones(); if (enCiudad()) digital(p, now);
    // botones
    for (const n of BOT) {
      const on = e[n] > (antes[n] ? APRETADO - 0.12 : APRETADO); if (on === !!antes[n]) continue; antes[n] = on;
      if (!on) { poner(n, null); if (n === 'SEL' && selT && enCiudad()) { if (now - selT < 700) toque('KeyM'); selT = 0; } continue; }
      if (n === 'SEL' && enCiudad()) { selT = now; continue; }
      if (n === 'R3' && C.camara && enCiudad()) { toque('KeyV'); continue; }
      if (mesa.length && enMesa(n, mesa)) continue;
      const q = sinAn && n === 'LB' ? 'Enter' : t[n] && t[n][0]; if (q) poner(n, q);
    }
    if (selT && now - selT > 700 && enCiudad()) { selT = 0; if (C.missions && C.missions.active) toque('Escape'); } // SELECT mantenido: abandonar la misión (pregunta antes)
    marcar(mesa);
    // palancas
    const S = C && C.stick, L = Math.hypot(e.LX, e.LY), anda = ctx === 'pie', maneja = ctx === 'auto' || ctx === 'avion';
    if (S) {
      if (anda && L > 0) { S.on = true; S.x = e.LX; S.y = e.LY; mia = true; } else if (mia) { S.on = false; S.x = S.y = 0; mia = false; }
      S.mando = maneja ? { giro: Math.sign(e.LX) * Math.abs(e.LX) ** 1.4, gas: e.RT > 0.06 ? e.RT : 0, freno: e.LT > 0.06 ? e.LT : 0 } : null;
    }
    if (ctx === 'mapa' && C.mapa) { // palanca o cruz recorren, gatillos acercan y alejan
      const x = e.RIGHT - e.LEFT || e.LX, y = e.DOWN - e.UP || e.LY, zm = e.RT - e.LT; if (x || y) C.mapa.mover(x * 1100 * dt, y * 1100 * dt); if (Math.abs(zm) > 0.06) C.mapa.zoom(Math.exp(zm * 2.6 * dt), undefined, undefined, true);
    }
    if (!anda && !maneja && ctx !== 'mapa') flechas(e, now); else for (const n of ['fx', 'fy']) poner(n, null);
    const fp = C && C.primera && C.primera.activa;
    if ((anda || maneja) && fp) { // en primera persona es la mira: suave cerca del centro para afinar, rápida a fondo, y más lenta con el acercamiento
      const d = Math.hypot(e.RX, e.RY), k = d && d ** 0.8 * C.primera.F.fov / 64 * C.primera.sens * dt; if (d) C.primera.mirar(e.RX * k * 3, -e.RY * k * 2);
    } else if ((anda || maneja) && C.camara && (e.RX || e.RY)) C.camara.girar(e.RX * 2.4 * dt, -e.RY * 0.8 * dt);
    const ap = !!fp && anda && e.LT > APRETADO; if (ap !== apunta) { apunta = ap; if (C.primera) C.primera.F.apunta = ap; }
    if (ctx === 'escena') { if (Math.abs(e.RX) < 0.3) giroListo = true; else if (giroListo && t.gira && !mesa.length && Math.abs(e.RX) > 0.6) { giroListo = false; toque(e.RX < 0 ? 'KeyQ' : 'KeyE'); } }
    // vibra con los choques y las explosiones
    const tb = C && C.motor ? C.motor.sacudon : 0; if (tb > temblo + 0.08 && !C.modal) vibrar(p, clamp(tb * 1.8, 0.2, 1), 120 + tb * 400); temblo = tb;
    traducir();
  }
  // los genéricos con ANALOG apagado mandan la palanca derecha como los botones 0 a 3; en diagonal aprieta dos vecinos juntos, y así se reconoce
  let avisoT = -1e9;
  function digital(p, now) {
    if (p.mapping === 'standard' || now - avisoT < 25000 || G.sinAnalog && G.sinAnalog[p.id] || (vistosEjes[p.id] || []).some((q, i) => i > 1 && i < 9 && q.vivo && !q.gat)) return;
    if ([0, 1, 2, 3].some(i => boton(p, i) > 0.5 && boton(p, (i + 1) % 4) > 0.5)) { avisoT = now; decir('PARA MIRAR CON LA PALANCA DERECHA, APRETÁ ANALOG O MODE EN EL JOYSTICK (SI NO TIENE: MENÚ → JOYSTICK)', 8); }
  }
  const enCiudad = () => ctx === 'pie' || ctx === 'auto' || ctx === 'avion' || ctx === 'bus';
  function vibrar(p, f, ms) { if (G.vibra && p.vibrationActuator && p.vibrationActuator.playEffect) try { p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * 0.7 }).catch(() => {}); } catch (e) { /* no vibra */ } }
  // en menús la palanca y la cruz son flechas, y mantenidas repiten
  function flechas(e, now) {
    const x = e.RIGHT - e.LEFT || e.LX, y = e.DOWN - e.UP || e.LY, z = 0.5, menu = ctx === 'ui' || ctx === 'menu';
    let fx = Math.abs(x) > z ? (x < 0 ? 'ArrowLeft' : 'ArrowRight') : null, fy = Math.abs(y) > z ? (y < 0 ? 'ArrowUp' : 'ArrowDown') : null;
    if (menu || ctx === 'baile' || botones().length) { if (Math.abs(x) > Math.abs(y)) fy = null; else fx = null; }
    const f = fx || fy; if (!menu) rep = null; else if (!f) rep = null; else if (!rep || rep.f !== f) rep = { f, t: now + 420 }; else if (now > rep.t) { rep.t = now + 110; poner('fx', null); poner('fy', null); }
    poner('fx', fx); poner('fy', fy);
  }

  // ---------------------------------------------------------------- en pantalla: qué hace cada botón, y ENTER / ESPACIO / ESC con el nombre del botón
  const css = document.createElement('style');
  css.textContent = `
  #mando-ayuda { position: fixed; z-index: 9600; left: 50%; bottom: 8px; transform: translateX(-50%); max-width: calc(100vw - 340px); padding: 5px 14px; border-radius: 999px; pointer-events: none; opacity: 0; transition: opacity .4s;
    background: rgba(18,22,34,.86); color: #f4f0d8; font: 600 14px/1.7 'Fredoka', system-ui, sans-serif; text-align: center; }
  #mando-ayuda.ciudad { left: 14px; bottom: 126px; transform: none; padding: 7px 10px; border-radius: 14px; font-size: 13px; text-align: left; } #mando-ayuda.ciudad span { display: block; margin: 1px 0; }
  #mando-ayuda.on { opacity: 1; } #mando-ayuda span { white-space: nowrap; margin: 0 7px; }
  #mando-ayuda b, #mando-asis b.q { display: inline-block; min-width: 20px; padding: 0 5px; margin-right: 5px; border-radius: 8px; background: #f0c030; color: #10131c; font-size: 12px; line-height: 20px; text-align: center; }
  body.mando #hint, body.mando .cs3d-keys { visibility: hidden; }
  .mando-foco { outline: 3px solid #fff !important; outline-offset: 2px; } .cz-btn.mando-foco, .pt-btn.mando-foco { overflow: visible; }
  body.mando .cz-btn b, body.mando .pt-btn b { visibility: hidden; position: relative; }
  body.mando .mando-foco::before { content: attr(data-mando); position: absolute; margin-left: -34px; min-width: 20px; line-height: 20px; border-radius: 8px; background: #f0c030; color: #10131c; font-size: 12px; font-weight: 700; text-align: center; }
  #mando-ayuda.alto { bottom: auto; top: 8px; }
  #mando-asis .que { opacity: .35; transition: opacity .15s; } #mando-asis.listo .que { opacity: 1; }
  #mando-asis { position: fixed; inset: 0; z-index: 9700; display: flex; align-items: center; justify-content: center; background: rgba(8,10,18,.82); color: #fff; font: 500 17px/1.45 'Fredoka', system-ui, sans-serif; text-align: center; }
  #mando-asis .caja { width: min(480px, 92vw); padding: 24px; border-radius: 18px; background: #1b2030; border-top: 6px solid #f0c030; }
  #mando-asis h2 { margin: 0 0 6px; color: #f0c030; font-size: 24px; } #mando-asis .que { font-size: 25px; font-weight: 700; min-height: 2.9em; display: flex; align-items: center; justify-content: center; }
  #mando-asis .barra { height: 8px; border-radius: 4px; background: #2a3148; overflow: hidden; margin: 6px 0 14px; } #mando-asis .barra i { display: block; height: 100%; background: #f0c030; }
  #mando-asis button { font: inherit; color: #fff; background: #2a3148; border: 0; border-radius: 12px; padding: 9px 16px; margin: 0 4px; cursor: pointer; }`;
  document.head.appendChild(css);
  const pie = document.createElement('div'); pie.id = 'mando-ayuda'; document.body.appendChild(pie);
  let pieT = 0;
  function leyenda() {
    clearTimeout(pieT); if (!activo || ctx === 'nada') { pie.className = ''; return; }
    const N = nombres(elegir()), t = tabla(); let l = Object.keys(N).filter(n => t[n] && t[n][1]).map(n => [N[n], t[n][1]]);
    if (ctx === 'escena' && botones().length) l = [...(document.querySelector('.cz-btn') ? [[N.A, 'poner ficha / seguir'], [N.Y, 'cambiar ficha']] : [[N.A, 'jugar la carta']]), [N.LB + ' ' + N.RB, 'elegir botón'], [N.X, 'apretarlo'], [N.B, 'salir']];
    if (enCiudad()) l.push([N.SEL, 'mapa']); if (ctx === 'mapa') l.unshift(['PALANCA', 'recorrer']);
    pie.innerHTML = l.map(([n, q]) => '<span><b>' + n + '</b>' + q + '</span>').join(''); pie.className = enCiudad() ? 'ciudad on' : ctx === 'pool' ? 'alto on' : 'on';
    pieT = setTimeout(() => { pie.classList.remove('on'); }, enCiudad() ? 9000 : 6000);
  }
  const DONDE = '#cine, #m-hud, #v-card, #v-job, #m-prompt, #bondi, #msg, #title .start, #m-fail .m-keys, #m-card .m-keys, #m-list .m-keys, #m-confirm .m-keys, #m-dlg, .cs3d-prompt, .cs3d-confirm', cambios = new Map(), vistos = new WeakMap();
  function nombreTecla(code) {
    const t = tabla() || {}, N = nombres(elegir()); if (code === 'Tab') return enCiudad() ? 'CRUZ ←' : null;
    const n = Object.keys(N).find(k => t[k] && t[k][0] === code) || (/Enter|Space/.test(code) ? 'A' : code === 'Escape' ? 'B' : null); return n && N[n];
  }
  const TECLAS = { ENTER: 'Enter', ESPACIO: 'Space', ESC: 'Escape', TAB: 'Tab', '[S]': 'Enter', '[N]': 'Escape', 'R:': 'KeyR' };
  function traducir() {
    for (const el of document.querySelectorAll(DONDE)) {
      const tx = el.textContent; if (vistos.get(el) === tx + ctx || !tx) continue;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) {
        const o = cambios.has(n) && cambios.get(n)[1] === n.data ? cambios.get(n)[0] : n.data;
        const d = o.replace(/\b(ENTER|ESPACIO|ESC|TAB)\b|\[S\]|\[N\]|^R:/g, m => { const q = nombreTecla(TECLAS[m]); return q ? '[' + q + ']' + (m === 'R:' ? ':' : '') : m; }).replace(/\((\[[^\]]+\])\)/g, '$1');
        if (d !== n.data) { n.data = d; cambios.set(n, [o, d]); }
      }
      vistos.set(el, el.textContent + ctx);
    }
    if (cambios.size > 60) for (const n of cambios.keys()) if (!n.isConnected) cambios.delete(n);
  }
  function restaurar() { for (const [n, [o, d]] of cambios) if (n.data === d) n.data = o; cambios.clear(); for (const el of document.querySelectorAll(DONDE)) vistos.delete(el); for (const e of document.querySelectorAll('.mando-foco')) e.classList.remove('mando-foco'); }

  // ---------------------------------------------------------------- configurar los botones de a uno
  const PASOS = [['A', 'Apretá el botón de <b class="q">ABAJO</b> (✕ o A)'], ['B', 'El de la <b class="q">DERECHA</b> (○ o B)'], ['X', 'El de la <b class="q">IZQUIERDA</b> (□ o X)'], ['Y', 'El de <b class="q">ARRIBA</b> (△ o Y)'],
    ['LB', 'Atrás, a la izquierda, el de arriba (L1)'], ['RB', 'Atrás, a la derecha, el de arriba (R1)'], ['LT', 'Atrás, a la izquierda, el de abajo (L2)'], ['RT', 'Atrás, a la derecha, el de abajo (R2)'], ['SEL', 'SELECT'], ['START', 'START'],
    ['LX', 'Llevá la palanca izquierda a la <b class="q">DERECHA</b>'], ['LY', 'La palanca izquierda para <b class="q">ABAJO</b>'], ['RX', 'La palanca derecha a la <b class="q">DERECHA</b>'], ['RY', 'La palanca derecha para <b class="q">ABAJO</b>'],
    ['UP', 'La cruz para <b class="q">ARRIBA</b>'], ['RIGHT', 'La cruz a la <b class="q">DERECHA</b>'], ['DOWN', 'La cruz para <b class="q">ABAJO</b>'], ['LEFT', 'La cruz a la <b class="q">IZQUIERDA</b>']];
  let asis = null;
  const ANALOG = 'Tu joystick está mandando la palanca como si fueran botones. Apretá el botón <b class="q">ANALOG</b> o <b class="q">MODE</b> del joystick (suele prender una luz) y probá de nuevo.';
  // solo: configurar nada más que esas palancas, dejando el resto como está
  function configurar(alTerminar, solo) {
    const p0 = elegir(); if (!p0 || asis) return false; const id = p0.id, actual = Object.assign({}, mapaDe(p0)); quieto();
    const el = document.createElement('div'); el.id = 'mando-asis'; document.body.appendChild(el);
    let i = 0, m = solo ? actual : {}, base = null, soltar = true, ult = null, quietoT = 0, aviso = false; const pasos = solo ? PASOS.filter(q => solo.includes(q[0])) : PASOS; if (solo) for (const n of solo) delete m[n];
    const cerrar = ok => { if (ok) { G.mapas[id] = m; guardar(); } el.remove(); removeEventListener('keydown', tecla, true); asis = null; antes = {}; for (const n of BOT) antes[n] = true; if (alTerminar) alTerminar(ok); };
    const sigue = () => { i++; soltar = true; aviso = false; quietoT = 0; if (i >= pasos.length) cerrar(true); else dibujar(); };
    const saltar = () => { delete m[pasos[i][0]]; sigue(); };
    const tecla = e => { if (!e.isTrusted) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') cerrar(false); else if (e.code === 'Space') saltar(); };
    const dibujar = () => { el.innerHTML = '<div class="caja"><h2>Configurar el joystick</h2><div class="barra"><i style="width:' + i / pasos.length * 100 + '%"></i></div><div class="que"><div>' + pasos[i][1] + '</div></div><p>' + (aviso ? ANALOG : 'Si tu joystick no lo tiene, saltealo.') + '</p><button data-q="s">Saltear (ESPACIO)</button><button data-q="c">Cancelar (ESC)</button></div>'; };
    el.addEventListener('click', e => { const q = e.target.closest('button'); if (q) q.dataset.q === 's' ? saltar() : cerrar(false); });
    addEventListener('keydown', tecla, true);
    const usado = q => Object.values(m).some(o => o.b !== undefined ? o.b === q.b : q.b === undefined && o.a === q.a && o.d === q.d && o.h === q.h && String(o.k) === String(q.k));
    asis = { paso(p, now) {
      if (p.id !== id) return; el.classList.toggle('listo', !soltar); const ej = [...p.axes], apr = p.buttons.findIndex((q, k) => boton(p, k) > 0.6), pal = /^[LR][XY]$/.test(pasos[i][0]);
      // se espera a que esté todo suelto y quieto, y eso es el reposo de cada eje
      if (soltar) { if (!ult || apr >= 0 || ej.some((v, k) => Math.abs(v - ult[k]) > 0.08)) { ult = ej; quietoT = now; } else if (now - quietoT > (base ? 140 : 350) && (!base || ej.every((v, k) => Math.abs(v - base[k]) < 0.35))) { if (!base) base = ej; soltar = false; } return; }
      if (pal && apr >= 0) { if (!aviso && /^R/.test(pasos[i][0])) { aviso = true; dibujar(); } return; }
      let q = null; if (!pal && apr >= 0) q = b(apr);
      else { let k = -1, d = 0; ej.forEach((v, j) => { const w = Math.abs(v - base[j]); if (w > d && w > (Math.abs(base[j]) > 1.05 ? 0.2 : 0.6)) { d = w; k = j; } }); // la cruz de un solo eje descansa fuera de -1 a 1
        if (k >= 0) { const v = ej[k], hat = Math.abs(base[k]) > 1.05;
          if (hat) { const o = Math.round((v + 1) * 3.5); if (!pal && /^(UP|DOWN|LEFT|RIGHT)$/.test(pasos[i][0]) && o % 2 === 0) q = { h: k, k: [(o + 7) % 8, o, (o + 1) % 8] }; }
          else if (pal || Math.abs(base[k]) < 0.5) q = eje(k, Math.sign(v - base[k]));
          else q = { a: k, de: base[k], a1: base[k] < 0 ? 1 : -1 }; } }
      if (!q) return; if (!pal && q.d && [m.LX, m.LY].some(o => o && o.a === q.a)) { saltar(); return; } // la cruz es la misma palanca: joysticks sin analógico
      if (pal && /^R/.test(pasos[i][0])) for (const n of BOT) if (m[n] && m[n].a === q.a) delete m[n]; // la palanca le gana al botón que la estaba usando
      if (usado(q)) { soltar = true; return; } m[pasos[i][0]] = q; sigue();
    } };
    dibujar(); return true;
  }

  // ---------------------------------------------------------------- probar: lo que manda el joystick y lo que entiende el juego
  function probar(alTerminar) {
    const p0 = elegir(); if (!p0 || asis) return false; quieto(); const el = document.createElement('div'); el.id = 'mando-asis'; el.className = 'listo'; document.body.appendChild(el);
    el.innerHTML = '<div class="caja"><h2>Probar el joystick</h2><p class="id"></p><p class="ejes"></p><p class="bots"></p><div class="que"><div></div></div><p>Mové la palanca derecha: tiene que decir MIRA.</p><p class="av"></p><button>Cerrar (ESC)</button></div>';
    const $$ = c => el.querySelector(c), HACE = { A: 'A / ✕', B: 'B / ○', X: 'X / □ · tira', Y: 'Y / △', RT: 'RT / R2 · tira', LT: 'LT / L2 · acerca', LB: 'LB / L1', RB: 'RB / R1', SEL: 'SELECT', START: 'START', L3: 'L3', R3: 'R3', UP: 'cruz ↑', DOWN: 'cruz ↓', LEFT: 'cruz ←', RIGHT: 'cruz →' };
    const cerrar = () => { el.remove(); removeEventListener('keydown', tecla, true); asis = null; for (const n of BOT) antes[n] = true; if (alTerminar) alTerminar(); };
    const tecla = e => { if (!e.isTrusted) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape') cerrar(); };
    $$('button').addEventListener('click', cerrar); addEventListener('keydown', tecla, true);
    asis = { paso(p) {
      const e = leer(p), ap = p.buttons.map((q, i) => boton(p, i) > 0.4 ? i : -1).filter(i => i >= 0), l = [];
      if (e.LX || e.LY) l.push('CAMINAR'); if (e.RX || e.RY) l.push('MIRA ' + (Math.abs(e.RX) > Math.abs(e.RY) ? e.RX > 0 ? '→' : '←' : e.RY > 0 ? '↓' : '↑')); for (const n of BOT) if (e[n] > APRETADO) l.push(HACE[n]);
      $$('.id').textContent = p.id + ' · ' + (G.mapas[p.id] ? 'a tu medida' : p.mapping || 'genérico');
      $$('.ejes').textContent = 'Ejes: ' + p.axes.map((v, i) => i + ': ' + v.toFixed(1)).join(' · '); $$('.bots').textContent = 'Botones: ' + (ap.join(', ') || 'ninguno');
      $$('.que div').textContent = l.join(' + ') || '—';
      const palanca = p.mapping !== 'standard' && !p.axes.slice(2).some((v, i) => vistosEjes[p.id] && vistosEjes[p.id][i + 2] && vistosEjes[p.id][i + 2].vivo); $$('.av').innerHTML = palanca ? 'Si al mover la palanca derecha se prenden botones, apretá <b class="q">ANALOG</b> o <b class="q">MODE</b> en el joystick.' : '';
    } };
    return true;
  }

  // ---------------------------------------------------------------- quién está jugando: el joystick o el teclado
  const mano = e => { if (!e.isTrusted) return; if (activo && !asis) prender(false); if (window.Chipa && Chipa.sfx && Chipa.state === 'play') Chipa.sfx.init(); }; // el navegador recién deja sonar después de una tecla o un clic
  addEventListener('keydown', mano, true); addEventListener('pointerdown', mano, true);
  addEventListener('blur', quieto);
  const decir = (t, s) => { if (window.Chipa && Chipa.state === 'play' && !Chipa.modal) Chipa.showMsg(t, s); };
  addEventListener('gamepadconnected', e => { decir(e.gamepad.mapping === 'standard' || G.mapas[e.gamepad.id] ? 'JOYSTICK CONECTADO' : 'JOYSTICK CONECTADO · SI LOS BOTONES NO COINCIDEN: MENÚ → JOYSTICK', 4); });
  addEventListener('gamepaddisconnected', e => {
    if (e.gamepad.index !== cual && cual !== null) return; cual = null; const jugaba = activo; quieto(); antes = {}; prender(false); decir('SE DESCONECTÓ EL JOYSTICK', 4);
    if (jugaba && window.Chipa && Chipa.menu && Chipa.state === 'play' && !Chipa.modal) Chipa.menu.abrir();
  });
  setInterval(() => { const C = window.Chipa; if (activo && !sonidoAviso && C && C.state === 'play' && navigator.userActivation && !navigator.userActivation.hasBeenActive) { sonidoAviso = true; setTimeout(() => { if (!navigator.userActivation.hasBeenActive) decir('TOCÁ UNA TECLA O HACÉ CLIC PARA PRENDER EL SONIDO', 5); }, 6000); } }, 1000);

  window.ChipaMando = {
    get activo() { return activo; }, get contexto() { return ctx; }, configurar, probar,
    // la palanca izquierda para las escenas y el fútbol: { x→derecha, y→abajo }, o null si no se está usando
    eje() { if (!activo || !E || ctx !== 'escena' && ctx !== 'futbol') return null; const x = E.RIGHT - E.LEFT || E.LX, y = E.DOWN - E.UP || E.LY; return Math.hypot(x, y) > 0.05 ? { x, y } : null; },
    get conectado() { const p = elegir(); return p ? { nombre: corto(p), propio: !!G.mapas[p.id], generico: p.mapping !== 'standard' } : null; },
    deFabrica() { const p = elegir(); if (p) { delete G.mapas[p.id]; guardar(); } },
    get sinAnalog() { const p = elegir(); return !!(p && G.sinAnalog && G.sinAnalog[p.id]); }, set sinAnalog(v) { const p = elegir(); if (p) { (G.sinAnalog || (G.sinAnalog = {}))[p.id] = !!v; guardar(); } },
    get vibra() { return G.vibra; }, set vibra(v) { G.vibra = !!v; guardar(); const p = elegir(); if (v && p) vibrar(p, 0.7, 200); },
    // para el menú: qué hace cada botón, con los nombres de este joystick
    ayuda() { const N = nombres(elegir()), n = k => '<b>' + N[k] + '</b>';
      return '<p><b>Palanca izquierda</b> caminar (a fondo, corre) · doblar</p><p><b>Palanca derecha</b> girar la cámara; apretada, cambia a primera persona, y ahí mueve la mira. LT / L2 acerca</p>' +
        '<p>A pie: ' + n('A') + ' subir, hablar, entrar · ' + n('RT') + ' o ' + n('X') + ' tirar · ' + n('LB') + ' ' + n('RB') + ' cambiar arma</p>' +
        '<p>Manejando: ' + n('RT') + ' acelera · ' + n('LT') + ' frena · ' + n('A') + ' freno de mano · ' + n('B') + ' bocina · ' + n('Y') + ' bajarse</p>' +
        '<p>En avión: ' + n('A') + ' subir · ' + n('X') + ' bajar</p>' +
        '<p><b>Cruz</b> ↑ cuaderno · ← misiones · → changa · ↓ radio</p><p>' + n('SEL') + ' mapa (mantenido, abandona la misión) · ' + n('START') + ' este menú</p>'; },
  };
  requestAnimationFrame(cuadro);
})();
