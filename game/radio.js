// CHIPA CITY — la radio de los autos: temas originales de aire correntino (los genera tools/make_musica.py).
// Suena mientras el jugador va arriba de un auto; se calla en pausa, en las escenas y minijuegos, y con el sonido apagado.
// Usa <audio> común y no WebAudio, así también anda abriendo index.html con doble clic (file://).
(function () {
  'use strict';
  const TEMAS = [
    ['chipa_caliente', 'Chipá caliente', 'chamamé'],
    ['puente_al_anochecer', 'Puente al anochecer', 'rasguido doble'],
    ['vals_del_lapacho', 'Vals del lapacho', 'vals'],
    ['siesta_en_la_costanera', 'Siesta en la Costanera', 'chamamé canción'],
  ];
  const VOL = { baja: 0.18, media: 0.36, alta: 0.65 }, LS = 'chipacity.radio.v1';
  function boot() {
    const C = window.Chipa; if (!C || C.radio) return;
    let O = { on: true, tema: 0, vol: 'media' };
    try { Object.assign(O, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { /* de fábrica */ }
    if (!VOL[O.vol]) O.vol = 'media';
    if (!TEMAS[O.tema]) O.tema = 0;
    const save = () => { try { localStorage.setItem(LS, JSON.stringify(O)); } catch (e) { /* sin guardado */ } };

    const css = document.createElement('style');
    css.textContent = `
      #radio { position: fixed; z-index: 20; left: 50%; bottom: 54px; transform: translate(-50%, 8px); opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; white-space: nowrap;
        padding: 7px 16px; border-radius: 12px; background: rgba(20,24,38,.88); border-left: 5px solid #f0c030; color: #fff; font: 600 15px/1.3 'Fredoka', system-ui, sans-serif; }
      #radio.ver { opacity: 1; transform: translate(-50%, 0); } #radio b { color: #f0c030; } #radio small { opacity: .75; font-weight: 500; }
      body.m-talking #radio { visibility: hidden; }
      body.tc-on #radio { bottom: auto; top: 139px; left: 58px; transform: none; font-size: 13px; padding: 6px 10px; } /* al lado del botón 🎮 */`;
    document.head.appendChild(css);
    const cartel = document.createElement('div'); cartel.id = 'radio'; document.body.appendChild(cartel);
    let cartelT = 0;
    function anunciar() {
      const [, t, g] = TEMAS[O.tema];
      cartel.innerHTML = O.on ? '♪ <b>' + t + '</b> <small>· ' + g + '</small>' : '♪ Radio apagada';
      cartel.classList.add('ver'); cartelT = performance.now() + 3500;
    }

    let au = null, vol = 0, auto = null, espera = 0;
    function cargar() { // recién se baja cuando hace falta
      if (!au) { au = new Audio(); au.preload = 'auto'; au.addEventListener('ended', () => { O.tema = (O.tema + 1) % TEMAS.length; save(); cargar(); if (auto) anunciar(); }); }
      au.src = 'musica/' + TEMAS[O.tema][0] + '.mp3';
    }
    const suena = () => O.on && !!C.player.car && !(C.VTYPE[C.player.car.type] || {}).remo && !C.player.dead && C.state === 'play' && !C.modal && !C.paused && !C.sfx.muted && !document.hidden;
    // R recorre los temas y termina en "apagada"
    function siguiente() {
      if (!O.on) { O.on = true; O.tema = 0; } else if (O.tema === TEMAS.length - 1) O.on = false; else O.tema++;
      save(); espera = 0; if (O.on) cargar(); else if (au) au.pause();
    }
    let antes = performance.now();
    setInterval(() => {
      const now = performance.now(), dt = Math.min(0.3, (now - antes) / 1000); antes = now;
      if (cartelT && now > cartelT) { cartelT = 0; cartel.classList.remove('ver'); }
      const car = C.state === 'play' ? C.player.car : null, si = suena();
      if (car !== auto) { // al subir a otro auto se sigue escuchando la misma radio donde había quedado
        auto = car;
        if (car && O.on && !C.sfx.muted) anunciar(); else { cartelT = 0; cartel.classList.remove('ver'); }
      }
      const meta = si ? VOL[O.vol] : 0;
      vol = meta > vol ? Math.min(meta, vol + dt * 0.9) : Math.max(meta, vol - dt * 1.8);
      if (si && !au) cargar();
      if (!au) return;
      au.volume = vol;
      if (si && au.paused && now > espera) {
        const p = au.play();
        // sin permiso todavía o sin conexión: se vuelve a probar en unos segundos
        if (p) p.catch(e => { if (e.name !== 'AbortError') espera = performance.now() + 3000; });
      } else if (!si && vol === 0 && !au.paused) au.pause();
    }, 60);
    document.addEventListener('visibilitychange', () => { if (document.hidden && au) { vol = 0; au.pause(); } });

    C.hooks.keydown.push(Object.assign(e => {
      if (e.code !== 'KeyR' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !C.player.car) return false;
      siguiente(); anunciar(); return true;
    }, { enDuelo: true }));
    C.radio = {
      TEMAS, siguiente, get audio() { return au; },
      get nombre() { return O.on ? TEMAS[O.tema][1] : 'apagada'; }, get volumen() { return O.vol; },
      subir() { O.vol = { baja: 'media', media: 'alta', alta: 'baja' }[O.vol]; save(); },
    };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
