// CHIPA CITY — girar e inclinar la cámara para mirar los edificios desde cualquier lado.
// Arrastrar (mouse o dedo): a los costados gira, arriba y abajo inclina. X / C giran; V o la brújula vuelven a la vista de siempre.
// Mueve cam.giro y cam.tilt: render3d.js los dibuja y game.js los usa para que caminar y el minimapa acompañen.
(function () {
  'use strict';
  function boot() {
    const C = window.Chipa; if (!C || C.camara || !window.__game.R3) return; // el modo 2D no gira
    const cam = C.cam, G = Math.PI / 180, MIN = 12 * G, MAX = 52 * G, PI2 = Math.PI * 2, LS = 'chipacity.camara.v1';
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let giro = 0, tilt = cam.TILT0, usada = false; // adonde va; cam.giro y cam.tilt la siguen suave
    try { usada = localStorage.getItem(LS) === '1'; } catch (e) { /* sin storage */ }
    const uso = () => { if (!usada) { usada = true; try { localStorage.setItem(LS, '1'); } catch (e) { /* nada */ } } };
    // volver por el lado más corto
    const primera = () => C.primera && C.primera.activa;
    function volver() { if (primera()) { C.primera.centrar(); return; } cam.giro = Math.atan2(Math.sin(cam.giro), Math.cos(cam.giro)); giro = 0; tilt = cam.TILT0; }

    // ---------------------------------------------------------------- arrastrar sobre la ciudad
    const cv = document.getElementById('screen3d'); cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    let pid = null, px = 0, py = 0;
    cv.addEventListener('pointerdown', e => {
      if (C.primera && C.primera.activa && C.primera.conMouse) return; // primera.js captura el mouse
      if (pid !== null || C.state !== 'play' || C.modal || C.paused) return;
      pid = e.pointerId; px = e.clientX; py = e.clientY; cv.style.cursor = 'grabbing';
      try { cv.setPointerCapture(pid); } catch (_) { /* puntero sintético */ }
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      const k = 3.2 / Math.min(innerWidth, innerHeight); // cruzar el lado corto de la pantalla: media vuelta
      if (primera()) { C.primera.mirar(-(e.clientX - px) * k, (e.clientY - py) * k); px = e.clientX; py = e.clientY; return; }
      giro += (e.clientX - px) * k; tilt = clamp(tilt - (e.clientY - py) * k * 0.5, MIN, MAX); px = e.clientX; py = e.clientY; uso();
    });
    const soltar = e => { if (e.pointerId === pid) { pid = null; cv.style.cursor = 'grab'; } };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, soltar);

    // ---------------------------------------------------------------- brújula: aparece cuando la vista no es la normal
    const css = document.createElement('style');
    css.textContent = `#brujula { position: fixed; z-index: 62; width: 38px; height: 38px; margin: -12px 0 0 -12px; padding: 0; border-radius: 50%; display: none; cursor: pointer; touch-action: none;
      background: #1b2030; border: 3px solid #f0c030; box-shadow: 2px 3px 0 rgba(0,0,0,.45); } #brujula svg { display: block; width: 100%; height: 100%; }`;
    document.head.appendChild(css);
    const br = document.createElement('button'); br.id = 'brujula'; br.title = 'Volver a la vista normal (V)'; br.setAttribute('aria-label', br.title);
    br.innerHTML = '<svg viewBox="-16 -16 32 32"><path d="M0-13 5 0H-5Z" fill="#ff4060"/><path d="M0 13 5 0H-5Z" fill="#f4f0d8"/></svg>';
    br.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); volver(); });
    document.body.appendChild(br);
    const mini = document.getElementById('minimap'), aguja = br.firstChild;
    let visto = false;
    function brujula() {
      const v = primera() || Math.abs(cam.giro) > 0.02 || Math.abs(cam.tilt - cam.TILT0) > 0.02;
      if (v) {
        if (!visto) { const r = mini.getBoundingClientRect(); br.style.left = r.left + 'px'; br.style.top = r.top + 'px'; }
        aguja.style.transform = 'rotate(' + (-cam.giro / G).toFixed(1) + 'deg)';
      }
      if (v !== visto) { visto = v; br.style.display = v ? 'block' : 'none'; }
    }
    addEventListener('resize', () => { visto = false; });

    // ---------------------------------------------------------------- teclas y cuadro
    C.hooks.keydown.push(e => { if (e.code !== 'KeyV') return false; if (C.primera) { if (!e.repeat) C.primera.cambiar(); } else volver(); return true; });
    let aviso = 9;
    C.hooks.update.push(dt => {
      if (primera()) { brujula(); return; }
      const t = (C.isDown('KeyC') ? 1 : 0) - (C.isDown('KeyX') ? 1 : 0);
      if (t) { giro += t * 1.9 * dt; uso(); }
      // desde un avión ya se ve muchísimo: menos inclinación, para no dibujar media ciudad
      const tope = MAX - Math.max(0, 0.8 - cam.zoom) * 66 * G, k = Math.min(1, dt * 12);
      cam.giro += (giro - cam.giro) * k; cam.tilt += (Math.min(tilt, tope) - cam.tilt) * k;
      if (Math.abs(giro) > PI2) { const n = Math.trunc(giro / PI2) * PI2; giro -= n; cam.giro -= n; }
      if (giro === 0 && Math.abs(cam.giro) < 1e-4) cam.giro = 0;
      brujula();
      if (!usada && aviso > 0 && (aviso -= dt) <= 0 && !(C.missions && C.missions.active)) C.showMsg('ARRASTRÁ PARA GIRAR LA CÁMARA', 3);
    });
    C.camara = { volver, girar(g, t) { if (primera()) { C.primera.mirar(g, t); return; } giro += g; tilt = clamp(tilt + t, MIN, MAX); uso(); }, poner(g, t) { giro = g; if (t !== undefined) tilt = clamp(t, MIN, MAX); }, get girando() { return pid !== null; } };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
