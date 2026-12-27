// CHIPA CITY — cine: la cámara de los diálogos, las tomas entre pasos y las pantallas de misión (ficha, álbum y tapa del diario).
// No conoce el guion: missions.js le dice qué mirar. Solo cambia la cámara DURANTE el dibujo (envuelve R3.render) y la devuelve,
// así el juego de abajo (minimapa, autos, controles) sigue igual.
//   CINE.charla(a, b, zoom)      la cámara baja y encuadra a dos que hablan ({x, y})
//   CINE.soltar()                vuelve sola a la cámara del juego
//   CINE.tomas(tomas, ayuda)     → Promise. toma: { x, y, zoom, giro, tilt, secs, a: {x, y, zoom, giro, tilt}, who, text, titulo, sub }
//                                giro y tilt en grados; ENTER pasa a la toma siguiente, ESC las saltea
//   CINE.foto()                  → Promise<canvas>: lo que se está viendo, sin carteles
//   CINE.diario({...}), CINE.album([...]), CINE.ficha({...})   → HTML
'use strict';
(() => {
  const C = window.Chipa; if (!C) return;
  const G = Math.PI / 180, cam = C.cam, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const angulo = d => Math.atan2(Math.sin(d), Math.cos(d)), suave = t => t * t * (3 - 2 * t);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CLAVES = ['x', 'y', 'zoom', 'giro', 'tilt'];
  const CINE = window.CINE = { on: false };

  // ============================================================ CÁMARA
  let vista = null, meta = null, mezcla = 0, antes = performance.now(), pedidos = [];
  const R3 = window.__game && window.__game.R3;
  if (R3) {
    const dibujar0 = R3.render;
    R3.render = () => {
      const ahora = performance.now(), dt = Math.min(0.1, (ahora - antes) / 1000); antes = ahora;
      if (vista && meta) { // persigue el encuadre
        const k = 1 - Math.exp(-dt * 4.2); mezcla = Math.min(1, mezcla + dt * 4);
        for (const q of CLAVES) vista[q] += (q === 'giro' ? angulo(meta.giro - vista.giro) : meta[q] - vista[q]) * k;
      } else if (vista && !CINE.on) { mezcla -= dt * 1.9; if (mezcla <= 0) vista = null; }
      if (vista) {
        const s = {}, k = suave(clamp(mezcla, 0, 1)); for (const q of CLAVES) { s[q] = cam[q]; cam[q] = q === 'giro' ? cam.giro + angulo(vista.giro - cam.giro) * k : lerp(cam[q], vista[q], k); }
        try { dibujar0(); } finally { for (const q of CLAVES) cam[q] = s[q]; }
      } else dibujar0();
      if (pedidos.length) { // la foto se saca en el mismo cuadro: después el navegador borra el lienzo
        const o = R3.renderer.domElement, c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d'), e = Math.max(960 / o.width, 540 / o.height), w = o.width * e, h = o.height * e;
        try { g.imageSmoothingQuality = 'high'; g.drawImage(o, (960 - w) / 2, (540 - h) / 2, w, h); } catch (err) { /* sin foto */ }
        const l = pedidos; pedidos = []; for (const f of l) f(c);
      }
    };
  }
  // giro (radianes) desde el que ningún edificio tapa el punto, lo más parecido posible al pedido
  const TAN = Math.tan(16 * G);
  function mirador(x, y, zoom, tilt, giro) {
    if (!R3) return giro;
    const D = 270 / zoom / 2 / TAN, lejos = D * Math.sin(tilt), sube = Math.cos(tilt) / Math.sin(tilt);
    const cerca = C.BLD.filter(b => b.maxx > x - lejos && b.minx < x + lejos && b.maxy > y - lejos && b.miny < y + lejos);
    if (!cerca.length) return giro;
    const adentro = (b, px, py) => { if (px < b.minx || px > b.maxx || py < b.miny || py > b.maxy) return false; let r = false; for (let k = 0, j = b.n - 1; k < b.n; j = k++) { const xi = b.pts[2 * k], yi = b.pts[2 * k + 1], xj = b.pts[2 * j], yj = b.pts[2 * j + 1]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) r = !r; } return r; };
    let mejor = giro, menos = Infinity;
    for (const d of [0, 25, -25, 50, -50, 80, -80, 115, -115, 150, -150, 180]) {
      const g = giro + d * G, s = Math.sin(g), c = Math.cos(g); let tapa = 0;
      for (const w of [-14, 0, 14]) for (let q = 8; q < lejos; q += 8) {
        const px = x - q * s + w * c, py = y + q * c + w * s, z = q * sube; if (z > 130) break;
        for (const b of cerca) if (b.floors * 10 > z && adentro(b, px, py)) { tapa++; break; }
      }
      const costo = tapa * 40 + Math.abs(d); if (costo < menos) { menos = costo; mejor = g; } if (!tapa) break;
    }
    return mejor;
  }
  let giroCharla = 0, ultima = null;
  CINE.charla = (a, b, zoom = 2.9) => {
    if (!R3) return;
    const p = b || a, x = (a.x + p.x) / 2, y = (a.y + p.y) / 2, tilt = 56 * G;
    if (!vista || !ultima || Math.hypot(ultima.x - x, ultima.y - y) > 90) giroCharla = mirador(x, y, zoom, tilt, cam.giro + 14 * G);
    ultima = { x, y };
    if (!vista) { vista = {}; for (const q of CLAVES) vista[q] = cam[q]; mezcla = 1; }
    // un pasito hacia el que habla, y un poco más abajo para que la caja de texto no tape a nadie
    const fx = lerp(x, a.x, 0.45), fy = lerp(y, a.y, 0.45), baja = 17 / zoom * 2.6;
    meta = { x: fx - Math.sin(giroCharla) * baja, y: fy + Math.cos(giroCharla) * baja, zoom, giro: giroCharla, tilt };
  };
  CINE.soltar = () => { meta = null; ultima = null; };

  // ============================================================ TOMAS
  const capa = document.createElement('div'); capa.id = 'cine'; capa.innerHTML = '<div class="cn-b a"></div><div class="cn-b b"></div><div class="cn-neg"></div><div class="cn-tit"><small></small><b></b><i></i></div><div class="cn-txt"></div><div class="cn-sal">ENTER sigue · ESC saltea</div>'; document.body.appendChild(capa);
  const $ = s => capa.querySelector(s), negro = $('.cn-neg'), tit = $('.cn-tit'), txt = $('.cn-txt');
  let corrida = null;
  capa.addEventListener('click', () => { if (corrida) corrida.sigue = true; });
  // corre con el reloj del juego (hooks.update): si el juego está en pausa, la toma espera
  function poner(t, u) { // u: 0..1 dentro de la toma
    const f = t.a || t, k = t.seco ? 1 : suave(u); vista = vista || {}; meta = null; mezcla = 1;
    const de = q => t[q] !== undefined ? t[q] : { zoom: 1.6, giro: 0, tilt: 50 }[q], al = q => f[q] !== undefined ? f[q] : de(q);
    for (const q of CLAVES) vista[q] = q === 'giro' ? t._g + (al('giro') - de('giro')) * G * k : q === 'tilt' ? clamp(lerp(de(q), al(q), k), 0, 66) * G : lerp(de(q), al(q), k);
    if (t.sigue) { const s = t.sigue; vista.x = s.x + (t.dx || 0); vista.y = s.y + (t.dy || 0); }
  }
  function arrancar(i) {
    const q = corrida, t = q.l[i]; if (q.i >= 0 && q.l[q.i].fin) q.l[q.i].fin();
    q.i = i; q.t = 0; q.sigue = false; if (!t) return terminar();
    if (t.empieza) t.empieza(t);
    t._g = t.fijo ? (t.giro || 0) * G : mirador((t.sigue || t).x, (t.sigue || t).y, t.zoom || 1.6, (t.tilt || 50) * G, (t.giro || 0) * G);
    tit.className = 'cn-tit' + (t.titulo ? ' on' : ''); if (t.titulo) { tit.children[0].textContent = t.arriba || ''; tit.children[1].textContent = t.titulo; tit.children[2].textContent = t.sub || ''; }
    txt.innerHTML = t.text ? (t.who ? `<b>${esc(t.who)}</b> ` : '') + esc(t.text) : ''; txt.style.opacity = t.text ? 1 : 0;
    if (t.sonido) t.sonido(); poner(t, 0);
  }
  function terminar() {
    const q = corrida; corrida = null; CINE.on = false; capa.classList.remove('on'); document.body.classList.remove('m-cine'); tit.className = 'cn-tit'; txt.innerHTML = '';
    negro.style.opacity = 0; vista = null; meta = null; q.res();
  }
  CINE.tomas = l => new Promise(res => {
    if (corrida) corrida.sigue = true;
    if (!R3 || !l.length) return res();
    corrida = { l, i: -1, t: 0, res }; CINE.on = true; capa.classList.add('on'); document.body.classList.add('m-cine'); negro.style.opacity = 1; arrancar(0);
  });
  CINE.saltar = () => { if (corrida) { const q = corrida; if (q.l[q.i] && q.l[q.i].fin) q.l[q.i].fin(); terminar(); } };
  C.hooks.update.push(dt => {
    const q = corrida; if (!q) return; const t = q.l[q.i], T = t.secs || 4; q.t += dt;
    if (t.cada) t.cada(dt, q.t);
    if (q.t > T || q.sigue) { arrancar(q.i + 1); if (!corrida) return; }
    const n = q.l[q.i], N = n.secs || 4; poner(n, clamp(q.t / N, 0, 1));
    // fundido corto en cada corte: tapa los pedazos de mapa que todavía se están armando
    const corte = q.i === 0 || !n.pegada, k = Math.max(corte ? 1 - (q.t - 0.12) / 0.4 : 0, q.i === q.l.length - 1 || !q.l[q.i + 1].pegada ? 1 - (N - q.t) / 0.28 : 0); negro.style.opacity = clamp(k, 0, 1);
    C.cam.x = vista.x; C.cam.y = vista.y; // que la calle tenga vida donde mira la toma
  });
  C.hooks.keydown.push(e => {
    if (!corrida) return false; if (/^F\d+$/.test(e.code) || e.metaKey || e.ctrlKey) return false;
    if (!e.repeat) { if (e.code === 'Escape' || e.code === 'Backspace') CINE.saltar(); else if (/Enter|Space/.test(e.code)) corrida.sigue = true; }
    return true;
  });

  // ============================================================ FOTO
  CINE.foto = () => new Promise(res => { if (!R3) return res(null); pedidos.push(res); setTimeout(() => { const i = pedidos.indexOf(res); if (i >= 0) { pedidos.splice(i, 1); res(null); } }, 600); });

  // ============================================================ PANTALLAS
  const MEDALLA = ['', 'bronce', 'plata', 'oro'];
  CINE.medalla = n => n ? `<span class="cn-med ${MEDALLA[n]}" title="Medalla de ${MEDALLA[n]}"></span>` : '';
  // tapa del diario. o: { n, titulo, bajada, plata, renglones: [[texto, monto]], metas: [[texto, cumplida]], medalla, nuevas: [], tiempo, repetida }
  CINE.diario = o => `<div class="cn-hoja"><div class="cn-cab"><span>EDICIÓN N.º ${1864 + o.n}</span><span>CORRIENTES · DE LA SIESTA PARA ACÁ</span><span>VALE UN CHIPÁ</span></div>` +
    `<div class="cn-logo">El Chamigo</div><h2>${esc(o.titulo)}</h2><div class="cn-cuerpo"><div class="cn-foto"></div><div class="cn-col"><p>${esc(o.bajada)}</p>` +
    `<div class="cn-plata">${o.plata < 0 ? '-' : '+'}$${Math.abs(o.plata)}</div>` + o.renglones.map(([t, m]) => `<div class="cn-ren"><span>${esc(t)}</span><span>${m ? (m < 0 ? '-$' : '+$') + Math.abs(m) : ''}</span></div>`).join('') + '</div></div>' +
    `<div class="cn-pie"><div class="cn-metas">${o.metas.map(([t, si]) => `<span class="${si ? 'si' : 'no'}">${si ? '✓' : '·'} ${esc(t)}</span>`).join('')}</div>${CINE.medalla(o.medalla)}</div>` +
    (o.nuevas.length ? `<div class="cn-nueva">${o.nuevas.length > 1 ? 'NUEVAS MISIONES' : 'NUEVA MISIÓN'}: ${esc(o.nuevas.join(' · '))}</div>` : '') + '<div class="cn-sigue">ENTER para seguir</div></div>';
  // álbum de figuritas. l: [{ n, titulo, estado, detalle, look, medalla, sel, acto }]
  CINE.album = (l, sel) => {
    let h = '', acto = '';
    for (const [i, f] of l.entries()) { if (f.acto !== acto) { h += (acto ? '</div>' : '') + `<div class="cn-acto">${esc(f.acto)}</div><div class="cn-grilla">`; acto = f.acto; }
      h += `<div class="cn-fig ${f.estado}${i === sel ? ' on' : ''}" data-i="${i}"><canvas data-f="${i}" width="192" height="192"></canvas>${f.estado === 'bloqueada' ? '<strong>?</strong>' : ''}<em>${f.n}</em>${CINE.medalla(f.medalla)}<span>${f.estado === 'bloqueada' ? '?' : esc(f.titulo)}</span></div>`; }
    return h + '</div>';
  };
  const css = document.createElement('style'); css.textContent = `
  #cine { position: fixed; inset: 0; z-index: 60; display: none; font-family: 'Fredoka', system-ui, sans-serif; color: #f4f0d8; overflow: hidden; } #cine.on { display: block; }
  .cn-b { position: absolute; left: 0; right: 0; height: 11vh; background: #07060a; } .cn-b.a { top: 0; animation: cnA .5s ease-out; } .cn-b.b { bottom: 0; animation: cnB .5s ease-out; }
  @keyframes cnA { from { transform: translateY(-100%); } } @keyframes cnB { from { transform: translateY(100%); } }
  .cn-neg { position: absolute; inset: 0; background: #07060a; } .cn-sal { position: absolute; right: 18px; bottom: 3.6vh; font-size: 13px; opacity: .55; }
  .cn-txt { position: absolute; left: 8vw; right: 8vw; bottom: 13vh; text-align: center; font-size: clamp(17px, 2.1vw, 28px); font-weight: 600; line-height: 1.35; text-shadow: 0 2px 0 #000, 0 0 12px rgba(0,0,0,.9); } .cn-txt b { color: #f0c030; }
  .cn-tit { position: absolute; left: 6vw; top: 50%; transform: translateY(-50%); opacity: 0; } .cn-tit.on { opacity: 1; animation: cnT 1s cubic-bezier(.2,.8,.2,1); } @keyframes cnT { from { opacity: 0; letter-spacing: .12em; } }
  .cn-tit small, .cn-tit i { display: block; font-style: normal; font-size: clamp(14px, 1.8vw, 24px); font-weight: 600; text-shadow: 0 2px 0 #000, 0 0 10px #000; } .cn-tit small { color: #30c0e8; }
  .cn-tit b { display: block; font-size: clamp(34px, 6.4vw, 92px); line-height: 1.02; color: #f0c030; -webkit-text-stroke: 8px #07060a; paint-order: stroke fill; margin: 4px 0 8px; max-width: 80vw; }
  body.m-cine .hud, body.m-cine #minimap, body.m-cine #m-hud, body.m-cine #m-banner, body.m-cine #m-sub, body.m-cine #baresand, body.m-cine #credit, body.m-cine #bondi, body.m-cine #v-clock, body.m-cine #v-card, body.m-cine #v-job, body.m-cine #msg, body.m-cine .v-say { visibility: hidden !important; }
  .cn-med { display: inline-block; width: 46px; height: 46px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff8 0 12%, transparent 30%), var(--m); border: 3px solid var(--b); box-shadow: 0 3px 0 rgba(0,0,0,.4), inset 0 0 0 4px var(--b); flex: none; }
  .cn-med.oro { --m: #f0b820; --b: #a86c08; } .cn-med.plata { --m: #c8d0d8; --b: #7a848e; } .cn-med.bronce { --m: #cc8248; --b: #7c4a22; }
  #m-diario { position: fixed; inset: 0; z-index: 65; display: flex; align-items: center; justify-content: center; background: rgba(7,6,10,.62); cursor: pointer; }
  .cn-hoja { width: min(820px, 94vw); max-height: 96vh; overflow: auto; background: #efe6cf; color: #221c14; padding: 14px 24px 12px; box-shadow: 0 18px 50px rgba(0,0,0,.6); transform: rotate(-1.4deg); animation: cnG .75s cubic-bezier(.2,.7,.2,1); font-family: Georgia, 'Times New Roman', serif; }
  @keyframes cnG { from { transform: rotate(-740deg) scale(.04); } }
  .cn-cab { display: flex; justify-content: space-between; gap: 10px; font: 700 11px system-ui, sans-serif; letter-spacing: .4px; border-bottom: 1px solid #221c14; padding-bottom: 4px; }
  .cn-logo { text-align: center; font-size: clamp(32px, 6vw, 60px); font-weight: 700; line-height: 1.05; border-bottom: 3px double #221c14; padding-bottom: 4px; }
  .cn-hoja h2 { font-size: clamp(22px, 3.7vw, 40px); line-height: 1.06; text-align: center; margin: 10px 0; text-wrap: balance; }
  .cn-cuerpo { display: grid; grid-template-columns: 1.45fr 1fr; gap: 16px; } .cn-foto { aspect-ratio: 16 / 9; background: #b8ac90; } .cn-foto canvas { width: 100%; height: 100%; object-fit: cover; display: block; filter: sepia(.28) contrast(1.06); }
  .cn-col p { margin: 0 0 8px; font-size: 16px; line-height: 1.36; } .cn-plata { font: 700 28px 'Fredoka', system-ui, sans-serif; color: #1c6a3c; } .cn-ren { display: flex; justify-content: space-between; gap: 8px; font: 500 12.5px system-ui, sans-serif; border-top: 1px dotted #8a7e66; padding: 3px 0; }
  .cn-pie { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 10px; border-top: 1px solid #221c14; padding-top: 8px; } .cn-metas { display: flex; flex-wrap: wrap; gap: 4px 16px; font: 600 14px 'Fredoka', system-ui, sans-serif; } .cn-metas .no { opacity: .5; } .cn-metas .si { color: #1c6a3c; }
  .cn-nueva { margin-top: 8px; font: 700 15px 'Fredoka', system-ui, sans-serif; background: #221c14; color: #f0c030; padding: 6px 10px; } .cn-sigue { text-align: center; font: 600 12px system-ui, sans-serif; opacity: .65; margin-top: 8px; }
  #m-list { width: min(900px, calc(100vw - 24px)); } #m-list .m-li-wrap { max-height: min(62vh, 620px); }
  .cn-acto { font-size: 14px; font-weight: 700; color: var(--accent); margin: 8px 0 6px; } .cn-grilla { display: grid; grid-template-columns: repeat(5, 1fr); gap: 9px; }
  .cn-fig strong { position: absolute; inset: 0 0 24px; display: flex; align-items: center; justify-content: center; font-size: 54px; color: rgba(255,255,255,.28); }
  .cn-fig { position: relative; background: #f4f0e0; border-radius: 9px; padding: 5px 5px 4px; color: #22303a; text-shadow: none; cursor: pointer; box-shadow: 0 3px 0 rgba(0,0,0,.35); } .cn-fig canvas { width: 100%; aspect-ratio: 1.25; object-fit: cover; object-position: 50% 30%; display: block; border-radius: 6px; background: #2b4468; }
  .cn-fig span:last-child { display: block; font-size: 12.5px; font-weight: 700; line-height: 1.12; text-align: center; padding-top: 4px; min-height: 30px; } .cn-fig em { position: absolute; left: 0; top: 0; background: #1f7a4c; color: #fff; font-style: normal; font-size: 13px; font-weight: 700; border-radius: 9px 0 9px 0; padding: 2px 8px; }
  .cn-fig .cn-med { position: absolute; right: 7px; top: 7px; width: 28px; height: 28px; border-width: 2px; box-shadow: inset 0 0 0 2px var(--b); } .cn-fig.bloqueada { background: #a9bcb0; } .cn-fig.bloqueada canvas { filter: brightness(0) opacity(.55); background: none; }
  .cn-fig.disponible { outline: 3px solid #ff9f3f; } .cn-fig.on { outline: 4px solid var(--accent); transform: translateY(-3px) scale(1.03); z-index: 1; }
  .cn-det { min-height: 44px; margin-top: 10px; font-size: 15px; line-height: 1.35; } .cn-det b { color: var(--accent); }
  @media (max-width: 720px) { .cn-cuerpo { grid-template-columns: 1fr; gap: 8px; } .cn-hoja { padding: 10px 12px; } .cn-cab span:nth-child(2) { display: none; } .cn-grilla { grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); } }
  @media (max-height: 520px) { .cn-logo { font-size: 26px; } .cn-hoja h2 { font-size: 20px; margin: 5px 0; } .cn-foto { aspect-ratio: 2.4; } .cn-cuerpo { grid-template-columns: 1.2fr 1fr; } .cn-col p { font-size: 13px; } .cn-plata { font-size: 20px; } }
  @media (prefers-reduced-motion: reduce) { .cn-hoja, .cn-tit.on, .cn-b { animation: none !important; } }`;
  document.head.appendChild(css);
})();
