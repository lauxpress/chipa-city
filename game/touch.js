// CHIPA CITY — controles táctiles (celular / tablet)
// Joystick a la izquierda + botones a la derecha. No toca la lógica del juego: cada control "aprieta" la misma tecla
// que el teclado (KeyboardEvent sintético), así funciona igual en la ciudad, las misiones, las escenas 3D y el fútbol.
// Aparece solo en pantallas táctiles (o con #touch en la URL). El botón 🎮 lo prende y apaga; se recuerda la elección.
'use strict';
(function () {
  const FORCE = /(^|[#&])touch\b/.test(location.hash);
  const TOUCH = FORCE || (window.matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
  if (!TOUCH) return;
  const LS = 'chipacity.touch.v1';
  let on = true;
  try { on = localStorage.getItem(LS) !== 'off'; } catch (e) { /* sin storage */ }

  // ---------------------------------------------------------------- teclas sintéticas
  const held = {};
  function key(code, down) {
    if (!!held[code] === down) return;
    held[code] = down;
    const k = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
    document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: k, bubbles: true, cancelable: true }));
  }
  const releaseAll = () => { for (const c in held) if (held[c]) key(c, false); const S = window.Chipa && Chipa.stick; if (S) S.on = false; };

  // ---------------------------------------------------------------- estilos
  const css = document.createElement('style');
  css.textContent = `
  #tc { position: fixed; inset: 0; z-index: 60; pointer-events: none; font-family: 'Fredoka', system-ui, sans-serif; font-weight: 700; }
  #tc * { -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
  #tc-stick { position: fixed; left: 0; bottom: 0; width: 50vw; height: 62vh; pointer-events: auto; touch-action: none; }
  #tc-base { position: fixed; width: 132px; height: 132px; margin: -66px 0 0 -66px; border-radius: 50%; display: none;
    background: radial-gradient(circle, rgba(0,0,0,.18) 55%, rgba(0,0,0,.35) 56%); border: 3px solid rgba(244,240,216,.55); }
  #tc-knob { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%;
    background: rgba(240,192,48,.85); border: 3px solid #000; box-shadow: 0 0 0 2px rgba(244,240,216,.8); }
  #tc-ghost { position: fixed; left: 34px; bottom: 34px; width: 110px; height: 110px; border-radius: 50%;
    border: 3px dashed rgba(244,240,216,.35); color: rgba(244,240,216,.5); font-size: 13px; display: flex; align-items: center;
    justify-content: center; text-align: center; line-height: 1.3; }
  #tc-btns { position: fixed; right: 14px; bottom: 18px; width: 200px; height: 190px; }
  .tc-b { position: absolute; pointer-events: auto; touch-action: none; border-radius: 50%; display: flex; align-items: center;
    justify-content: center; text-align: center; color: #fff; text-shadow: 2px 2px 0 #000; border: 3px solid #000;
    box-shadow: 0 0 0 2px rgba(244,240,216,.75), 3px 4px 0 rgba(0,0,0,.45); line-height: 1.15; }
  .tc-b.big { width: 84px; height: 84px; font-size: 15px; }
  .tc-b.a { right: 0; bottom: 40px; background: rgba(224,32,46,.82); }
  .tc-b.b { right: 96px; bottom: 0; background: rgba(32,64,176,.82); }
  .tc-b.sm { width: 52px; height: 42px; font-size: 10px; letter-spacing: -.2px; background: rgba(20,20,28,.72); border-radius: 12px; }
  .tc-b.sm.vida { background: rgba(31,122,76,.82); }
  .tc-b.down { filter: brightness(1.5); transform: scale(.93); }
  /* dos columnas para que entren los 8 botones; debajo del reloj (vida.js) y del minimapa */
  #tc-top { position: fixed; right: 12px; top: 222px; display: grid; grid-template-columns: 52px 52px; gap: 6px; }
  #tc-top .tc-b { position: static; }
  #tc-toggle { position: fixed; z-index: 61; left: 10px; top: 140px; width: 40px; height: 32px;
    border-radius: 8px; font-size: 18px; line-height: 1; pointer-events: auto; touch-action: none; background: rgba(20,20,28,.7);
    border: 2px solid rgba(244,240,216,.6); display: flex; align-items: center; justify-content: center; }
  #tc-toggle.off { opacity: .55; }
  body.tc-on { touch-action: none; overscroll-behavior: none; }
  /* lo que estaba abajo pasa arriba para dejar lugar a los controles */
  body.tc-on #hint { display: none; }
  /* top 124px: debajo de las estrellas y del reloj #v-clock de vida.js */
  body.tc-on #minimap { top: 124px; bottom: auto; right: 10px; width: 88px; height: 88px; }
  body.tc-on #weapon { left: 12px; bottom: 160px; white-space: nowrap; }
  body.tc-on #speed { left: 12px; transform: none; bottom: 218px; }
  /* el partido tapa todo con z-index 9000: los controles van arriba */
  body.en-futbol #tc { z-index: 9500; }
  body.tc-on .m-tap b { display: none; } body.m-failed:not(.en-futbol) #tc-top, body.m-failed.tc-on #speed { visibility: hidden; }
  body.tc-on #credit { left: 8px; transform: none; max-width: 46vw; font-size: 8px; text-align: left; }
  body.tc-on #baresand { left: 10px; bottom: auto; top: 102px; }
  body.tc-on #baresand img { height: 18px; }
  body.tc-on #m-prompt, body.tc-on #bondi, body.tc-on #m-sub, body.tc-on #m-dlg { bottom: 222px; left: 10px; right: 10px; }
  /* escenas 3D: los carteles se corren para no quedar debajo de los controles, y la ayuda de teclado no hace falta */
  body.tc-3d .cs3d-keys { display: none; }
  body.tc-3d .cs3d-mini { top: 76px !important; bottom: auto !important; width: 96px !important; height: 96px !important; }
  body.tc-3d .cs3d-barra { bottom: 272px !important; }
  body.tc-3d .cs3d-prompt, body.tc-3d .cs3d-dialog { bottom: 272px; }
  body.tc-3d #tc-top { top: auto; bottom: 216px; grid-template-columns: repeat(4, 52px); }
  body.tc-3d .cs3d-panel { top: 36%; }
  @media (max-height: 520px) { body.tc-3d #tc-top { bottom: 8px; grid-template-columns: repeat(4, 44px); } body.tc-3d .cs3d-panel { max-height: 74vh; max-width: 48vw; top: 45%; left: 46%; }
    body.tc-3d .cs3d-prompt { bottom: 62px; } body.tc-3d .cs3d-barra { bottom: 62px !important; width: 36vw !important; }
    body.tc-3d .cs3d-dialog { bottom: 60px; left: 156px; right: 224px; width: auto; transform: none; } }
  @media (max-width: 860px) { body.tc-on #m-hud { top: 184px; left: 10px; right: 124px; max-width: none; width: auto; } }
  @media (max-height: 520px) {
    #tc-stick { height: 100vh; width: 40vw; }
    /* celular acostado: botones chicos en 2 filas abajo, entre el joystick y los botones grandes */
    #tc-top { top: auto; bottom: 8px; right: auto; left: 156px; grid-template-columns: repeat(4, 44px); gap: 5px; }
    .tc-b.sm { width: 44px; height: 38px; font-size: 9px; }
    body.tc-on #minimap { top: 120px; right: 12px; width: 80px; height: 80px; }
    body.tc-on #m-hud { top: 56px; left: auto; right: 134px; max-width: calc(100vw - 390px); }
    body.tc-on #m-prompt, body.tc-on #bondi, body.tc-on #m-sub, body.tc-on #m-dlg { bottom: 104px; left: 170px; right: 230px; }
    body.tc-on #weapon { left: 12px; transform: none; bottom: 150px; } body.tc-on #speed { left: 130px; transform: none; bottom: 150px; }
    #tc-toggle { left: 104px; top: 101px; }
  }`;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- DOM
  const root = document.createElement('div'); root.id = 'tc';
  root.innerHTML = `<div id="tc-stick"><div id="tc-ghost">MOVER<br>ACÁ</div></div><div id="tc-base"><div id="tc-knob"></div></div>
    <div id="tc-btns"><div class="tc-b big a" data-i="0"></div><div class="tc-b big b" data-i="1"></div></div><div id="tc-top"></div>`;
  const toggle = document.createElement('div'); toggle.id = 'tc-toggle'; toggle.textContent = '🎮'; toggle.title = 'Controles táctiles';
  document.body.appendChild(root); document.body.appendChild(toggle);
  const $ = id => document.getElementById(id);
  const stick = $('tc-stick'), base = $('tc-base'), knob = $('tc-knob'), ghost = $('tc-ghost'), top = $('tc-top');
  const big = [...root.querySelectorAll('.tc-b.big')];

  // ---------------------------------------------------------------- joystick (aparece donde apoyás el pulgar)
  let sid = null, sx = 0, sy = 0;
  const DIRS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  function setDir(dx, dy) {
    const R = 54, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const nx = dx / R, ny = dy / R, dead = 0.32;
    key('ArrowLeft', nx < -dead); key('ArrowRight', nx > dead);
    key('ArrowUp', ny < -dead * 1.25); key('ArrowDown', ny > dead * 1.25);
    if (escena() && escena().correr) key('ShiftLeft', Math.hypot(nx, ny) > 1.05); // stick a fondo: correr
    // en la ciudad el juego usa el valor analógico: caminás / manejás hacia donde apunta el stick
    const S = window.Chipa && Chipa.stick;
    if (S) { S.on = true; S.x = nx * k; S.y = ny * k; }
  }
  const stickOff = () => { const S = window.Chipa && Chipa.stick; if (S) { S.on = false; S.x = S.y = 0; } };
  stick.addEventListener('pointerdown', e => {
    if (sid !== null) return;
    sid = e.pointerId; sx = e.clientX; sy = e.clientY; try { stick.setPointerCapture(sid); } catch (_) { /* puntero sintético */ }
    base.style.left = sx + 'px'; base.style.top = sy + 'px'; base.style.display = 'block'; ghost.style.display = 'none';
    setDir(0, 0); e.preventDefault();
  });
  stick.addEventListener('pointermove', e => { if (e.pointerId === sid) { setDir(e.clientX - sx, e.clientY - sy); e.preventDefault(); } });
  const stickUp = e => {
    if (e.pointerId !== sid) return;
    sid = null; base.style.display = 'none'; knob.style.transform = '';
    for (const c of DIRS) key(c, false);
    if (escena() && escena().correr) key('ShiftLeft', false);
    stickOff();
  };
  stick.addEventListener('pointerup', stickUp); stick.addEventListener('pointercancel', stickUp);

  // ---------------------------------------------------------------- botones (cambian según dónde estás)
  // [código, etiqueta]; la etiqueta puede ser función
  // escena 3D abierta (scenes.js): opciones que declaró al registrarse; `touch` cambia los botones y `correr` usa el stick a fondo como SHIFT
  function escena() { const s = window.__scenesCur; return s && !s._closed && window.Chipa && Chipa.modal ? s.def || {} : null; }
  const inCar = () => !!(window.Chipa && Chipa.player && Chipa.player.car);
  const enBondi = () => !!(window.Chipa && Chipa.player && Chipa.player.bus);
  const vuela = () => !!(inCar() && Chipa.player.car.fly), enAire = () => vuela() && Chipa.player.car.z > 0.5;
  const LAYOUTS = {
    world: { big: [['Space', () => vuela() ? 'SUBIR' : enBondi() ? 'RÁPIDO' : inCar() ? 'FRENO' : 'TIRO'], ['Enter', () => enAire() ? 'SALTAR' : enBondi() ? 'TIMBRE' : inCar() ? 'BAJARSE' : 'ENTRAR']],
             small: [['Tab', 'MISIÓN'], ['KeyM', 'MAPA'], ['KeyQ', () => vuela() ? 'BAJAR' : 'ARMA-'], ['KeyE', 'ARMA+'], ['Escape', 'MENÚ'],
             // vida.js: T empieza/deja una changa, G abre el cuaderno (solo en el modo normal)
             ['KeyT', 'CHANGA', 'vida'], ['KeyG', 'CUADERNO', 'vida'],
             // radio.js: cambia el tema (solo suena arriba de un auto)
             ['KeyR', 'RADIO', 'vida']] },
    scene: { big: [['Space', 'ACCIÓN'], ['Enter', 'OK']],
             small: [['KeyQ', '↺'], ['KeyE', '↻'], ['KeyH', 'AYUDA'], ['Escape', 'SALIR']] },
    futbol: { big: [['Space', 'PATEAR'], ['KeyX', 'PASE']],
              small: [['KeyC', 'BARRER'], ['KeyQ', 'CAMBIO'], ['Enter', 'OK'], ['Escape', 'PAUSA']] },
    title: { big: [['Enter', 'JUGAR'], ['Space', '']], small: [] },
  };
  let layout = null, smallEls = [];
  function context() {
    const CH = window.Chipa;
    if (!CH) return 'title';
    if (CH.futbol && CH.modal === CH.futbol) return 'futbol';
    const e = escena(); if (e && e.touch) { LAYOUTS.propia = e.touch; return 'propia'; }
    if (CH.modal) return 'scene';
    if (CH.state !== 'play') return 'title';
    return 'world';
  }
  function bindBtn(el, getCode) {
    let pid = null, code = null;
    el.addEventListener('pointerdown', e => {
      if (pid !== null) return;
      code = getCode(); if (!code) return;
      pid = e.pointerId; try { el.setPointerCapture(pid); } catch (_) { /* puntero sintético */ } el.classList.add('down');
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { /* nada */ }
      key(code, true); e.preventDefault(); e.stopPropagation();
    });
    const up = e => { if (e.pointerId !== pid) return; pid = null; el.classList.remove('down'); if (code) key(code, false); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  big.forEach((el, i) => bindBtn(el, () => layout && LAYOUTS[layout].big[i] && LAYOUTS[layout].big[i][0]));
  const lbl = l => typeof l === 'function' ? l() : l;
  function refresh() {
    const ctx = context(), en3d = !!escena();
    root.style.zIndex = en3d ? 9500 : ''; document.body.classList.toggle('tc-3d', en3d && on); // las escenas tapan todo con z-index 9000
    if (ctx !== layout) {
      layout = ctx; releaseAll();
      top.innerHTML = ''; smallEls = LAYOUTS[ctx].small.map(([code, l, extra]) => {
        const el = document.createElement('div'); el.className = 'tc-b sm' + (extra ? ' ' + extra : ''); el.textContent = lbl(l);
        bindBtn(el, () => code); top.appendChild(el); return el;
      });
    }
    const L = LAYOUTS[layout];
    big.forEach((el, i) => { const b = L.big[i]; const t = b ? lbl(b[1]) : ''; el.style.visibility = b && t ? '' : 'hidden'; if (el.textContent !== t) el.textContent = t; });
    smallEls.forEach((el, i) => { const t = lbl(L.small[i][1]); if (el.textContent !== t) el.textContent = t; });
  }

  // tocar el cuadro de diálogo de una misión lo avanza
  document.addEventListener('pointerdown', e => {
    if (!on || !e.target.closest) return;
    // en una elección se toca la opción que uno quiere (antes, tocar elegía la que estaba marcada)
    const op = e.target.closest('.m-opt'); if (op) { const c = 'Digit' + ([...op.parentNode.children].indexOf(op) + 1); key(c, true); setTimeout(() => key(c, false), 60); return; }
    if (e.target.closest('#m-dlg') && !document.querySelector('#m-dlg .m-opt')) { key('Space', true); setTimeout(() => key('Space', false), 60); }
    // el cuaderno de vida.js (G) tapa toda la pantalla: tocar el fondo oscuro lo cierra
    if (e.target.id === 'v-book') { key('KeyG', true); setTimeout(() => key('KeyG', false), 60); }
  });

  // ---------------------------------------------------------------- prender / apagar
  function apply() {
    root.style.display = on ? '' : 'none';
    toggle.classList.toggle('off', !on);
    document.body.classList.toggle('tc-on', on);
    if (!on) releaseAll();
    try { localStorage.setItem(LS, on ? 'on' : 'off'); } catch (e) { /* nada */ }
    dispatchEvent(new Event('resize'));
  }
  toggle.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    on = !on; apply();
    // pantalla completa la primera vez que se prenden (en celular ayuda mucho); si el navegador no deja, sigue igual
    if (on && !document.fullscreenElement && document.documentElement.requestFullscreen && !FORCE)
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  });
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  // evitar el menú contextual / zoom por doble toque sobre el juego
  document.addEventListener('contextmenu', e => { if (on) e.preventDefault(); });
  document.addEventListener('dblclick', e => { if (on) e.preventDefault(); }, { passive: false });

  apply(); refresh();
  setInterval(() => { if (on) refresh(); }, 150);
  window.ChipaTouch = { key, get on() { return on; }, set on(v) { on = !!v; apply(); } };
})();
