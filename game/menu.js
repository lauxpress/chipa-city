// CHIPA CITY — menú de pausa (ESC o P): seguir, minijuegos libres, opciones, guardar/cargar la partida, controles y créditos.
(function () {
  'use strict';
  function boot() {
    const C = window.Chipa; if (!C || C.menu) return;
    const KEYS = ['chipacity.partida.v1', 'chipacity.misiones.v1', 'chipa_vida_v1', 'chipacity.personaje.v1', 'chipa_clima_v1'], OPT = 'chipacity.opciones.v1';
    let O = { sonido: true, calidad: window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'media' : 'alta', cerca: false, futbol: 'tranquilo' };
    const CLIMAS = { auto: 'cambia solo', despejado: 'siempre despejado', nublado: 'siempre nublado', lluvia: 'siempre lluvia', tormenta: 'siempre tormenta', niebla: 'siempre niebla', norte: 'siempre viento norte' };
    const RITMO = { lento: 0.5, tranquilo: 0.65, rápido: 1 };
    try { Object.assign(O, JSON.parse(localStorage.getItem(OPT) || '{}')); } catch (e) { /* de fábrica */ }
    const saveO = () => { try { localStorage.setItem(OPT, JSON.stringify(O)); } catch (e) { /* nada */ } };
    const css = document.createElement('style');
    css.textContent = `
      #menu { position: fixed; inset: 0; z-index: 85; display: none; align-items: center; justify-content: center; background: rgba(8,10,18,.72); font: 600 17px/1.4 'Fredoka', system-ui, sans-serif; color: #fff; }
      #menu .caja { width: min(520px, 92vw); max-height: 90vh; overflow: auto; background: #1b2030; border-radius: 18px; padding: 20px 22px; border-top: 6px solid #f0c030; }
      #menu h2 { margin: 0 0 12px; font-size: 26px; color: #f0c030; }
      #menu button { display: flex; justify-content: space-between; gap: 12px; width: 100%; margin: 6px 0; padding: 11px 16px; font: inherit; color: #fff; text-align: left; background: #2a3148; border: 2px solid transparent; border-radius: 12px; cursor: pointer; }
      #menu button.sel, #menu button:hover { background: #3a4468; border-color: #f0c030; } #menu button small { opacity: .7; font-weight: 500; }
      #menu .foto { position: sticky; top: -20px; z-index: 1; text-align: center; background: #1b2030; padding: 4px 0 8px; } #menu .foto canvas { height: min(34vh, 260px); border-radius: 14px; }
      #menu p { margin: 6px 0; font-weight: 500; font-size: 15px; } #menu p b { color: #f0c030; }`;
    document.head.appendChild(css);
    const root = document.createElement('div'); root.id = 'menu'; document.body.appendChild(root);
    let open = false, page = 'main', sel = 0, items = [], borrar = 0;
    const R3 = () => window.__game && window.__game.R3;
    function apply() {
      const r = R3(); if (!r) return; r.setCalidad(O.calidad); r.usarPBR(!!O.pbr); // los niveles están en calidad.js; los materiales, en pbr.js
      dispatchEvent(new Event('resize'));
    }
    C.near = () => O.cerca;
    // los minijuegos sueltos usan las mismas opciones que en su misión (rival, dificultad, textos)
    const opt = (tipo, id) => { for (const m of window.MISSIONS || []) for (const s of m.steps || []) if (s.type === tipo && (tipo === 'futbol' || s.id === id)) return Object.assign({}, s.opts); return {}; };
    const jugar = f => () => { cerrar(); Promise.resolve(f()).then(r => { if (C.modal) C.closeModal(); C.showMsg(r && r.ok ? '¡GANASTE!' : 'OTRA VEZ SERÁ', 2); }).catch(e => { console.error(e); if (C.modal) C.closeModal(); }); };
    const MINI = [['Fútbol 5', 'cancha de barrio', () => C.futbol.play(opt('futbol'))], ['Pool en el Crash', 'bola 8', () => C.pool.play()], ['Básquet en Regatas', 'un minuto', () => C.basquet.play()], ['Truco en la Costanera', 'a 15 puntos', () => C.scenes.play('patagonia', opt('scene', 'patagonia'))],
      ...(window.LUGARES3D && window.LUGARES3D.jugarCanchita ? [['Canchita Costa Sur 1', 'fútbol 5 · 2 minutos', () => window.LUGARES3D.jugarCanchita(0)], ['Canchita Costa Sur 2', 'a tres goles', () => window.LUGARES3D.jugarCanchita(1)]] : []),
      ['Los túneles', 'laberinto', () => C.scenes.play('tunel', opt('scene', 'tunel'))], ['Las cuevas de la Higuera', 'tesoro', () => C.scenes.play('higuera', opt('scene', 'higuera'))],
      ['El archivo de Gobierno', 'sigilo', () => C.scenes.play('casa_gobierno', opt('scene', 'casa_gobierno'))], ['Tablero eléctrico', 'puzzle', () => C.scenes.play('trabajo', opt('scene', 'trabajo'))],
      ['El altar del Gauchito', 'acertijo', () => C.scenes.play('santuario', opt('scene', 'santuario'))]];
    function exportar() {
      C.savePlayer(); const o = { juego: 'chipa-city', version: 1, datos: {} }; for (const k of KEYS) { const v = localStorage.getItem(k); if (v) o.datos[k] = JSON.parse(v); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'chipa-city-partida.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    function importar() {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => {
        try { const o = JSON.parse(await i.files[0].text()); if (o.juego !== 'chipa-city' || !o.datos) throw new Error('formato'); recargar(() => { for (const k of KEYS) if (o.datos[k]) localStorage.setItem(k, JSON.stringify(o.datos[k])); }); }
        catch (e) { C.showMsg('ESE ARCHIVO NO ES UNA PARTIDA', 2.5); cerrar(); }
      };
      i.click();
    }
    function codigo() { const t = prompt('Código:'); if (t === null) return; cerrar(); if (!window.ARSENAL.codigo(t)) C.showMsg('ESE CÓDIGO NO EXISTE', 2); }
    // al salir de la página el juego guarda lo que tiene en memoria: se escribe después de ese guardado
    function recargar(f) { addEventListener('pagehide', f, { once: true }); location.reload(); }
    const PAGES = {
      main: () => ['Pausa', [['Seguir jugando', '', cerrar], ['Minijuegos', 'cuando quieras', () => ir('mini')], ['Personaje', GENTE.elegido.n, () => { ir('pers'); sel = GENTE.JUGADORES.indexOf(GENTE.elegido); dibujar(); }], ['Misiones', 'TAB', () => { cerrar(); tecla('Tab'); }], ['Cuaderno', 'G', () => { cerrar(); tecla('KeyG'); }],
        ['Mapa de la ciudad', 'M', () => { cerrar(); C.abrirMapa(); }], ...(PROPONER.activo ? [['Proponer un lugar', 'para sumar al juego', () => ir('prop')]] : []), ['Opciones', '', () => ir('opc')], ['Partida', 'guardar / cargar', () => ir('part')], ['Controles', '', () => ir('ctrl')], ...(window.ChipaMando ? [['Joystick', ChipaMando.conectado ? 'conectado' : 'USB o Bluetooth', () => ir('joy')]] : []), ['Créditos', '', () => ir('cred')]]],
      prop: () => ['Proponer un lugar', [['Proponer donde estoy', 'abre el formulario', () => PROPONER.abrir()], ['Volver', '', () => ir('main')]],
        '<p>¿Falta un lugar de Corrientes? Parate ahí, contanos qué es y pasanos fotos para modelarlo.</p><p>Estás ' + (PROPONER.punto().calle ? 'cerca de <b>' + PROPONER.punto().calle + '</b>' : 'en <b>' + PROPONER.punto().ll + '</b>') + '. Si el lugar es otro, lo cambiás en el formulario.</p><p>Se abre en Google Forms: para subir fotos hay que entrar con una cuenta de Google, y su nombre llega junto con las fotos.</p>'],
      mini: () => ['Minijuegos', [...(C.missions && C.missions.active ? [] : MINI.map(([n, d, f]) => [n, d, jugar(f)])), ['Volver', '', () => ir('main')]], C.missions && C.missions.active ? '<p>Terminá la misión primero.</p>' : ''],
      pers: () => ['Con quién jugás', [...GENTE.JUGADORES.map(j => [j.n, j === GENTE.elegido ? '✓ ' + j.d : j.d, () => { GENTE.elegir(j.id); dibujar(); }]), ['Volver', '', () => ir('main')]], '<div class="foto"></div>'],
      opc: () => ['Opciones', [['Sonido', O.sonido ? 'sí' : 'no', () => { O.sonido = !O.sonido; C.sfx.toggle(); saveO(); dibujar(); }],
        ...(C.radio ? [['Radio del auto', C.radio.nombre, () => { C.radio.siguiente(); dibujar(); }], ['Volumen de la radio', C.radio.volumen, () => { C.radio.subir(); dibujar(); }]] : []),
        ['Calidad gráfica', O.calidad, () => { O.calidad = { ultra: 'alta', alta: 'media', media: 'baja', baja: 'ultra' }[O.calidad]; saveO(); apply(); dibujar(); }],
        ...(R3() && R3().puedePBR ? [['Materiales realistas', O.pbr ? 'sí' : 'no · pide más equipo', () => { O.pbr = !O.pbr; saveO(); R3().usarPBR(O.pbr); dibujar(); }]] : []),
        ...(window.CLIMA.activo ? [['Clima', CLIMAS[O.clima] || CLIMAS.auto, () => { const k = Object.keys(CLIMAS); O.clima = k[(k.indexOf(O.clima || 'auto') + 1) % k.length]; window.CLIMA.fijar(O.clima); if (C.vida) C.vida.refrescar(); saveO(); dibujar(); }]] : []),
        ['Cámara', O.cerca ? 'cerca' : 'normal', () => { O.cerca = !O.cerca; saveO(); dibujar(); }],
        ...(C.primera ? [['Vista', C.primera.puesta ? 'primera persona' : 'desde arriba · V cambia', () => { C.primera.cambiar(); dibujar(); }], ...(C.primera.tactil ? [] : [['Velocidad del mouse', O.mouse || 'normal', () => { O.mouse = { baja: 'normal', normal: 'alta', alta: 'baja' }[O.mouse || 'normal']; saveO(); dibujar(); }]])] : []),
        ['Flecha guía', O.flecha === false ? 'no' : 'sí', () => { O.flecha = O.flecha === false; saveO(); dibujar(); }],
        ['Velocidad del fútbol', O.futbol, () => { O.futbol = { lento: 'tranquilo', tranquilo: 'rápido', rápido: 'lento' }[O.futbol] || 'tranquilo'; C.futbol.ritmo = RITMO[O.futbol]; saveO(); dibujar(); }],
        ['Contar mi visita', window.ChipaContador && ChipaContador.activo ? 'sí' : 'no', () => { if (window.ChipaContador) ChipaContador.activo = !ChipaContador.activo; dibujar(); }], ['Volver', '', () => ir('main')]]],
      part: () => ['Partida', [['Descargar mi partida', '.json', exportar], ['Cargar una partida', '.json', importar], ['Escribir un código', '', codigo], [borrar ? '¿Seguro? Se pierde todo' : 'Empezar de cero', borrar ? 'tocá de nuevo' : '', () => { if (!borrar) { borrar = 1; dibujar(); } else recargar(() => { for (const k of KEYS) localStorage.removeItem(k); }); }], ['Volver', '', () => ir('main')]],
        '<p>El juego se guarda solo en este navegador. Descargá la partida para llevarla a otro.</p>'],
      ctrl: () => ['Controles', [['Volver', '', () => ir('main')]], '<p><b>WASD / flechas</b> caminar hacia ese lado · manejar</p><p><b>Shift</b> correr · <b>Espacio</b> tirar (apunta solo) o freno de mano</p><p><b>Enter</b> subir, bajar, hablar, taller, picada</p><p><b>B</b> bocina · <b>R</b> radio del auto · <b>Q / E</b> o <b>1 a 7</b> cambiar arma (o tocá el arma de abajo a la izquierda)</p><p><b>T</b> changa · <b>G</b> cuaderno · <b>M</b> mapa · <b>TAB</b> misiones · <b>N</b> sonido</p><p><b>Arrastrar</b> con el mouse o el dedo: girar e inclinar la cámara · <b>X / C</b> girar · la brújula: volver a la vista normal</p><p><b>V</b> primera persona, a pie o manejando: el <b>mouse</b> mira y apunta, <b>clic</b> tira, <b>clic derecho</b> acerca la mira, la <b>ruedita</b> cambia de arma; <b>V</b> otra vez vuelve</p><p>En el mapa: <b>T</b> taller (arregla, pinta y despista a la cana), <b>P</b> picada, <b>H</b> hospital.</p>'],
      joy: () => {
        const J = ChipaMando, j = J.conectado, volver = ['Volver', '', () => ir('main')]; if (!j) return ['Joystick', [volver], '<p>No veo ningún joystick. Enchufalo a la compu y apretá cualquiera de sus botones: esta pantalla lo reconoce sola.</p>'];
        return ['Joystick', [['Configurar los botones', j.propio ? '✓ a tu medida' : 'uno por uno', () => J.configurar(() => { if (open) dibujar(); })], ['Configurar la palanca derecha', 'la mira', () => J.configurar(() => { if (open) dibujar(); }, ['RX', 'RY'])], ['Probar el joystick', '', () => J.probar(() => { if (open) dibujar(); })], ...(j.generico ? [['Mi joystick no tiene ANALOG', J.sinAnalog ? 'sí: los 4 botones miran, L1 sube y habla' : 'no', () => { J.sinAnalog = !J.sinAnalog; dibujar(); }]] : []), ...(j.propio ? [['Volver a los de fábrica', '', () => { J.deFabrica(); dibujar(); }]] : []), ['Vibración', J.vibra ? 'sí' : 'no', () => { J.vibra = !J.vibra; dibujar(); }], volver],
          '<p>Conectado: <b>' + j.nombre.replace(/[&<>"]/g, '') + '</b></p>' + (j.generico && !j.propio ? '<p>Es un modelo genérico: si algún botón no hace lo que dice acá, configuralo.</p>' : '') + J.ayuda()];
      },
      cred: () => ['Créditos', [['Volver', '', () => ir('main')]], '<p>Mapa © OpenStreetMap contributors (ODbL).</p><p>Edificios © Microsoft Global ML Building Footprints (ODbL).</p><p>Alturas: Google Open Buildings (CC BY 4.0).</p><p>Three.js (MIT) · Tipografía Fredoka (OFL).</p><p>Música de la radio: temas originales de Chipa City.</p><p>Los personajes de las misiones son inventados.</p><p>Contador de jugadores anónimo: abacus.jasoncameron.dev' + (window.ChipaContador && ChipaContador.total ? ' · van <b>' + ChipaContador.total + '</b>' : '') + '</p>'],
    };
    const tecla = code => setTimeout(() => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })); }, 30);
    function ir(p) { page = p; sel = 0; borrar = 0; dibujar(); }
    function dibujar() {
      const [t, its, extra] = PAGES[page](); items = its; sel = Math.min(sel, its.length - 1);
      root.innerHTML = '<div class="caja"><h2>' + t + '</h2>' + (extra || '') + its.map((i, k) => '<button data-k="' + k + '"' + (k === sel ? ' class="sel"' : '') + '><span>' + i[0] + '</span><small>' + i[1] + '</small></button>').join('') + '</div>';
      if (page === 'pers') { const j = GENTE.JUGADORES[sel] || GENTE.elegido, f = GENTE.foto(j.o, true, 360), v = root.querySelector('.foto'); if (f) v.appendChild(f); else v.remove(); }
    }
    function abrir() { if (open) return; C.cerrarMapa(); open = true; C.paused = true; root.style.display = 'flex'; ir('main'); }
    function cerrar() { if (!open) return; open = false; C.paused = false; root.style.display = 'none'; }
    root.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.k; items[sel][2](); } else if (e.target === root) cerrar(); });
    C.hooks.keydown.push(e => {
      if (open) {
        if (e.code === 'Escape' || e.code === 'KeyP') { if (page === 'main') cerrar(); else ir('main'); }
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % items.length; dibujar(); }
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel + items.length - 1) % items.length; dibujar(); }
        else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') items[sel][2]();
        const s = root.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
        return true;
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && !C.modal) { abrir(); return true; }
      return false;
    });
    for (const t of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(t, () => { if (open && page === 'joy') dibujar(); });
    addEventListener('blur', () => { if (C.state === 'play' && !C.modal && !window.__freeze && document.hidden) abrir(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && C.state === 'play' && !C.modal && !window.__freeze) abrir(); });
    if (!O.sonido) C.sfx.toggle();
    if (C.futbol) C.futbol.ritmo = RITMO[O.futbol] || 0.65;
    apply(); if (window.CLIMA.activo && O.clima && O.clima !== 'auto' && !/clima=/.test(location.hash)) window.CLIMA.fijar(O.clima);
    for (const h of C.reviveSpots().hospital) C.icons.push({ x: h.x, y: h.y, color: '#ff6a80', ch: 'H', name: h.name });
    C.menu = { abrir, cerrar, get abierto() { return open; }, opciones: O, MINI };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
