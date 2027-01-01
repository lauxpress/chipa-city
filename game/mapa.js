// CHIPA CITY — el mapa de la ciudad (M): uno solo, de Resistencia a Santa Ana, que se recorre arrastrando con el mouse o el dedo y se acerca
// con la ruedita, dos dedos, + / − o los gatillos del joystick (mando.js usa Chipa.mapa.mover, zoom y centrar).
// game.js lo crea con MAPA_CIUDAD({...}), lo abre y lo cierra, y mientras está abierto le pasa todas las teclas. El mundo queda en pausa.
// Medidas: el centro (cx, cy) va en tiles y la escala z en píxeles CSS por tile. De lejos dibuja una imagen reducida (lejos()); de cerca le
// pone encima cuadros de LADO tiles a 1 px por tile, que se arman de a poco. Los carteles se reparten una sola vez por escala, para toda la
// ciudad y no para lo que se ve: así no saltan de lugar al arrastrar.
'use strict';
window.MAPA_CIUDAD = function ({ W, H, TS, MD, lejos, cuadro, iconos, marcas, jugador, camino, calles }) {
  const cv = document.getElementById('bigmap'), g = cv.getContext('2d'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LADO = 256, ABRE = 0.8, ZMAX = 6, FUENTE = 'Fredoka, system-ui, sans-serif';
  let abierto = false, cx = 0, cy = 0, z = ABRE, zv = ABRE, ancla = null, sucio = false, prev = 0, vw = 1, vh = 1, dpr = 1, encima = null;

  // ---------------------------------------------------------------- botones y ayuda
  const css = document.createElement('style');
  css.textContent = `
  #bigmap { z-index: 90; background: #16202e; cursor: grab; touch-action: none; } #bigmap.lleva { cursor: grabbing; }
  #mapa-ui { position: fixed; inset: 0; z-index: 91; display: none; pointer-events: none; font: 600 13px/1.4 'Fredoka', system-ui, sans-serif; color: #f4f0d8; }
  #mapa-ui button { position: absolute; right: calc(16px + env(safe-area-inset-right, 0px)); width: 46px; height: 46px; padding: 0; border: 3px solid #10131c; border-radius: 14px; background: #1b2030; color: #f4f0d8; pointer-events: auto;
    cursor: pointer; touch-action: manipulation; display: flex; align-items: center; justify-content: center; } #mapa-ui button:hover { background: #2a3148; } #mapa-ui button:active { background: #f0c030; color: #10131c; }
  #mapa-ui svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; }
  #mapa-ui p { position: absolute; margin: 0; left: 50%; transform: translateX(-50%); padding: 5px 14px; border-radius: 12px; background: rgba(18,22,34,.86); text-align: center; }
  #mapa-ui .ayuda { top: 14px; width: max-content; max-width: calc(100vw - 150px); } #mapa-ui .fuente { bottom: 8px; width: max-content; max-width: calc(100vw - 100px); font-size: 10px; padding: 2px 10px; opacity: .85; }
  body.mando #mapa-ui .ayuda { display: none; } body.mando #mapa-ui .fuente { bottom: 50px; }`;
  document.head.appendChild(css);
  const ui = document.createElement('div'); ui.id = 'mapa-ui';
  const tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  ui.innerHTML = '<p class="ayuda">' + (tactil ? 'Arrastrá para moverte · Con dos dedos, acercá o alejá' : 'Ruedita: acercar y alejar · Arrastrá para moverte · M: volver al juego') + '</p>' +
    '<p class="fuente">Mapa © OpenStreetMap contributors · Edificios © Microsoft (ODbL) · Google Open Buildings (CC BY 4.0)</p>';
  const boton = (pos, nombre, d, f) => {
    const b = document.createElement('button'); b.style.cssText = pos; b.title = nombre; b.setAttribute('aria-label', nombre); b.tabIndex = -1; b.innerHTML = '<svg viewBox="0 0 24 24">' + d + '</svg>';
    b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', f); ui.appendChild(b); // sin foco: si no, ENTER lo volvería a apretar
  };
  boton('top:14px', 'Cerrar el mapa', '<path d="M5 5 19 19M19 5 5 19"/>', () => api.alCerrar());
  boton('bottom:128px', 'Acercar', '<path d="M12 4V20M4 12H20"/>', () => zoom(1.7));
  boton('bottom:76px', 'Alejar', '<path d="M4 12H20"/>', () => zoom(1 / 1.7));
  boton('bottom:24px', 'Ir a donde estoy', '<circle cx="12" cy="12" r="6"/><path d="M12 1V6M12 18V23M1 12H6M18 12H23"/>', () => centrar());
  document.body.appendChild(ui);

  // ---------------------------------------------------------------- mirar: moverse y acercar
  const zmin = () => Math.min(vw / W, vh / H);
  function acomodar() { // que no se vaya del mapa; si entra entero, al medio
    z = clamp(z, zmin(), ZMAX); zv = clamp(zv, zmin(), ZMAX); const mx = vw / 2 / z, my = vh / 2 / z;
    cx = mx * 2 >= W ? W / 2 : clamp(cx, mx, W - mx); cy = my * 2 >= H ? H / 2 : clamp(cy, my, H - my); sucio = true;
  }
  function mover(dx, dy) { cx += dx / z; cy += dy / z; ancla = null; acomodar(); } // en píxeles de pantalla
  // cambia la escala sin mover lo que está en (x, y) de la pantalla; sin punto, el centro
  function zoom(f, x = vw / 2, y = vh / 2, ya) {
    zv = clamp(zv * f, zmin(), ZMAX); ancla = { x, y, tx: cx + (x - vw / 2) / z, ty: cy + (y - vh / 2) / z }; sucio = true; if (ya) escalar(zv);
  }
  function escalar(n) { z = n; if (ancla) { cx = ancla.tx - (ancla.x - vw / 2) / z; cy = ancla.ty - (ancla.y - vh / 2) / z; } acomodar(); }
  function centrar() { const j = jugador(); cx = j.x / TS; cy = j.y / TS; if (zv < ABRE) zv = z = ABRE; else z = zv; ancla = null; acomodar(); }

  cv.addEventListener('wheel', e => {
    e.preventDefault(); if (!abierto || dedos.size) return;
    const d = clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -240, 240); zoom(Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0024)), e.clientX, e.clientY); // ctrlKey: pellizco en el touchpad
  }, { passive: false });
  const dedos = new Map(); // punteros apoyados: uno arrastra, dos también acercan
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button > 1 || dedos.size > 1) return; e.preventDefault(); dedos.set(e.pointerId, [e.clientX, e.clientY]); cv.classList.add('lleva'); zv = z; ancla = null; mirar(e.clientX, e.clientY);
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* puntero sintético */ }
  });
  cv.addEventListener('pointermove', e => {
    const p = dedos.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') mirar(e.clientX, e.clientY); return; }
    const o = [...dedos.entries()].find(([id]) => id !== e.pointerId), n = [e.clientX, e.clientY];
    if (!o) mover(p[0] - n[0], p[1] - n[1]);
    else { const q = o[1], a = Math.hypot(p[0] - q[0], p[1] - q[1]), b = Math.hypot(n[0] - q[0], n[1] - q[1]); mover((p[0] - n[0]) / 2, (p[1] - n[1]) / 2); if (a > 8 && b > 8) zoom(b / a, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2, true); }
    dedos.set(e.pointerId, n);
  });
  const soltar = e => { if (dedos.delete(e.pointerId) && !dedos.size) cv.classList.remove('lleva'); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, soltar);
  cv.addEventListener('dblclick', e => zoom(2, e.clientX, e.clientY));
  // el nombre del lugar que está debajo del mouse, o del que se tocó
  function mirar(x, y) {
    let m = null, md = 16; const ver = (q, name) => { const d = Math.hypot(vw / 2 + (q.x / TS - cx) * z - x, vh / 2 + (q.y / TS - cy) * z - y); if (name && d < md) { md = d; m = { x: q.x, y: q.y, name }; } };
    for (const i of iconos) ver(i, i.name); for (const q of marcas) ver(q, q.label);
    if ((m && m.name) !== (encima && encima.name) || m && (m.x !== encima.x || m.y !== encima.y)) { encima = m; sucio = true; }
  }

  // ---------------------------------------------------------------- teclas
  const puestas = new Set(), DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const MAS = ['Equal', 'NumpadAdd', 'BracketRight'], MENOS = ['Minus', 'NumpadSubtract', 'Slash'];
  function tecla(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault();
    if (e.code === 'KeyM' || e.code === 'Escape') { if (!e.repeat) api.alCerrar(); } else if (e.code === 'Space' || e.code === 'Enter') centrar();
    else if (e.key === '+' || e.key !== '-' && MAS.includes(e.code)) zoom(1.4); else if (e.key === '-' || MENOS.includes(e.code)) zoom(1 / 1.4); else if (DIR[e.code]) puestas.add(e.code);
  }
  addEventListener('keyup', e => puestas.delete(e.code)); addEventListener('blur', () => puestas.clear());

  // ---------------------------------------------------------------- de cerca: cuadros a 1 px por tile
  const cuadros = new Map(), TOPE = 200;
  function detalle(ox, oy, s) { // devuelve si faltan cuadros
    const x0 = Math.max(0, Math.floor(-ox / s / LADO)), y0 = Math.max(0, Math.floor(-oy / s / LADO)), x1 = Math.min(Math.ceil(W / LADO) - 1, Math.floor((cv.width - ox) / s / LADO)), y1 = Math.min(Math.ceil(H / LADO) - 1, Math.floor((cv.height - oy) / s / LADO));
    const faltan = [], mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!cuadros.has(y * 1000 + x)) faltan.push([x, y]);
    faltan.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
    const t = performance.now(); while (faltan.length && performance.now() - t < 7) { const [x, y] = faltan.shift(); cuadros.set(y * 1000 + x, cuadro(x * LADO, y * LADO, LADO)); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = y * 1000 + x, c = cuadros.get(k); if (!c) continue; cuadros.delete(k); cuadros.set(k, c); // el último usado, al final
      const X = Math.round(ox + x * LADO * s), Y = Math.round(oy + y * LADO * s); g.drawImage(c, X, Y, Math.round(ox + (x + 1) * LADO * s) - X, Math.round(oy + (y + 1) * LADO * s) - Y);
    }
    for (const k of cuadros.keys()) { if (cuadros.size <= TOPE) break; cuadros.delete(k); }
    return faltan.length > 0;
  }

  // ---------------------------------------------------------------- carteles: lugares, íconos y calles, repartidos sin que se pisen
  const SIEMPRE = /^(Aeropuerto|Corsódromo|Cementerio|Shopping|Santa Ana|Plaza 25|Laguna|Puente|Rotonda de Res|Puerto Ant|Barrio Santa)/, MEDIO = /^(Plaza |Parque|Hospital|Catedral|Iglesia|Universidad)/;
  const escalas = new Map(), anchos = new Map();
  function ancho(t, f) { const k = f + t; let w = anchos.get(k); if (w === undefined) { g.font = f; anchos.set(k, w = g.measureText(t).width); } return w; }
  const radio = s => s < 0.3 ? 4 : s < 0.6 ? 6 : 8.5; // de lejos los íconos son puntitos
  function carteles(s) {
    const n = Math.floor(Math.log2(s) * 2 + 1e-6); if (escalas.has(n)) return escalas.get(n);
    const e = 2 ** (n / 2), L = [], ocupa = new Map(), CEL = 64;
    // cada cartel ocupa un renglón de circulitos: sirve igual derecho que inclinado
    const puntos = (x, y, w, a, r) => { const l = [], m = Math.max(0, w / 2 - r), k = Math.ceil(m / r); for (let i = -k; i <= k; i++) { const d = k ? m * i / k : 0; l.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r]); } return l; };
    const celda = (x, y) => Math.floor(x / CEL) + ',' + Math.floor(y / CEL);
    const libre = l => l.every(([x, y, r]) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of ocupa.get(celda(x + i * CEL, y + j * CEL)) || []) if (Math.hypot(q[0] - x, q[1] - y) < q[2] + r) return false; return true; });
    const ocupar = l => { for (const p of l) { const k = celda(p[0], p[1]); if (!ocupa.has(k)) ocupa.set(k, []); ocupa.get(k).push(p); } };
    const poner = (t, x, y, f, color, a = 0) => { const w = ancho(t, f), l = puntos(x, y, w + 8, a, 8); if (!libre(l)) return false; ocupar(l); L.push({ t, x: x / e, y: y / e, f, color, a, w }); return true; };
    const nombre = (t, x, y) => { const f = '600 12px ' + FUENTE, m = ancho(t, f) / 2 + 6; poner(t, W * e > m * 2 ? clamp(x * e, m, W * e - m) : x * e, Math.max(y * e, 12), f, '#fff6d0'); };
    const lugares = r => { for (const [t, x, y] of MD.places) if (r(t)) nombre(t, x, y); };
    lugares(t => SIEMPRE.test(t));
    if (e >= 0.5) for (const i of iconos) ocupar([[i.x / TS * e, i.y / TS * e, 8]]);
    if (e >= 0.35) lugares(t => !SIEMPRE.test(t) && MEDIO.test(t));
    if (e >= 1.4) for (const i of iconos) if (i.name) { const x = i.x / TS * e, y = i.y / TS * e; poner(i.name, x, y + 17, '600 11px ' + FUENTE, i.color) || poner(i.name, x, y - 17, '600 11px ' + FUENTE, i.color); }
    if (e >= 1.4) lugares(t => !SIEMPRE.test(t) && !MEDIO.test(t));
    if (e >= 0.5) {
      const f = '600 11px ' + FUENTE, puestos = new Map();
      for (const c of listaCalles()) {
        if (!c.ave && e < 1.4) break; const w = ancho(c.t, f); if (c.largo * e < w * 1.1 || c.l * e < w * (c.ave ? 0.1 : 0.3)) continue; // ni calles más cortas que su nombre, ni enganches de esquina
        const ya = puestos.get(c.t) || []; if (ya.some(q => Math.hypot(q[0] - c.x * e, q[1] - c.y * e) < 380)) continue;
        if (poner(c.t, c.x * e, c.y * e, f, c.ave ? '#ffe9a8' : '#ffffff', c.a)) { ya.push([c.x * e, c.y * e]); puestos.set(c.t, ya); }
      }
    }
    escalas.set(n, L); return L;
  }
  let CALLES = null;
  function listaCalles() { // tramos con nombre: primero avenidas y rutas, y adentro de cada grupo el tramo más largo
    if (CALLES) return CALLES; const largo = new Map(), l = calles(); for (const c of l) largo.set(c.t, (largo.get(c.t) || 0) + c.l);
    for (const c of l) { c.largo = largo.get(c.t); c.ave = c.ave || /^(Avenida|Av\.|Ruta|Autov[ií]a|Costanera)/.test(c.t); if (c.a > Math.PI / 2) c.a -= Math.PI; else if (c.a <= -Math.PI / 2) c.a += Math.PI; }
    return CALLES = l.sort((a, b) => b.ave - a.ave || b.l - a.l);
  }

  // ---------------------------------------------------------------- dibujar
  function texto(t, x, y, f, color) { g.font = f; g.lineWidth = 3; g.strokeStyle = 'rgba(16,19,28,.9)'; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); }
  function dibujar() {
    const s = z * dpr, ox = cv.width / 2 - cx * s, oy = cv.height / 2 - cy * s; sucio = false;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#16202e'; g.fillRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = true; g.drawImage(lejos(), Math.round(ox), Math.round(oy), Math.round(W * s), Math.round(H * s));
    if (s > Math.max(0.6, Math.sqrt(cv.width * cv.height / 8e6))) { g.imageSmoothingEnabled = s < 2; if (detalle(ox, oy, s)) sucio = true; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const X = v => vw / 2 + (v - cx) * z, Y = v => vh / 2 + (v - cy) * z, se = (x, y, m) => x > -m && y > -m && x < vw + m && y < vh + m;
    const gps = camino(); if (gps && gps.length > 1) { g.beginPath(); for (const q of gps) g.lineTo(X(q[0] / TS), Y(q[1] / TS)); g.strokeStyle = '#10131c'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#ffd030'; g.lineWidth = 4; g.stroke(); }
    const C = carteles(z), r = radio(z);
    for (const c of C) if (c.a) { const x = X(c.x), y = Y(c.y); if (se(x, y, c.w)) { g.save(); g.translate(x, y); g.rotate(c.a); texto(c.t, 0, 0, c.f, c.color); g.restore(); } }
    for (const i of iconos) {
      const x = X(i.x / TS), y = Y(i.y / TS); if (!se(x, y, 12)) continue;
      g.fillStyle = '#10131c'; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill(); g.fillStyle = i.color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (r > 8) { g.fillStyle = '#10131c'; g.font = '700 11px system-ui, sans-serif'; g.fillText(i.ch, x, y + 0.5); }
    }
    for (const c of C) if (!c.a) { const x = X(c.x), y = Y(c.y); if (se(x, y, c.w)) texto(c.t, x, y, c.f, c.color); }
    for (const m of marcas) { const x = X(m.x / TS), y = Y(m.y / TS); if (!se(x, y, 12)) continue; g.fillStyle = '#10131c'; g.fillRect(x - 8, y - 8, 16, 16); g.fillStyle = m.color || '#ffd030'; g.fillRect(x - 5.5, y - 5.5, 11, 11); }
    g.save(); if (window.ONLINE) for (const o of window.ONLINE.lista()) { const x = X(o.x / TS), y = Y(o.y / TS); if (!se(x, y, 12)) continue; g.fillStyle = '#10131c'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = o.color; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); g.font = '700 14px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineWidth = 4; g.strokeStyle = '#10131c'; g.strokeText(o.n, x, y - 13); g.fillStyle = '#fff'; g.fillText(o.n, x, y - 13); } g.restore();
    const j = jugador(); g.save(); g.translate(X(j.x / TS), Y(j.y / TS)); g.rotate(j.a); g.beginPath(); g.moveTo(14, 0); g.lineTo(-10, 10); g.lineTo(-5, 0); g.lineTo(-10, -10); g.closePath();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ff4060'; g.fill(); g.restore();
    if (encima) { const f = '600 14px ' + FUENTE, w = ancho(encima.name, f) + 20, x = clamp(X(encima.x / TS), w / 2 + 6, Math.max(w / 2 + 6, vw - w / 2 - 6)), y0 = Y(encima.y / TS), y = y0 < 60 ? y0 + 28 : y0 - 28; g.fillStyle = '#1b2030'; g.fillRect(x - w / 2, y - 14, w, 28); g.font = f; g.fillStyle = '#fff'; g.fillText(encima.name, x, y + 1); }
  }
  function medir() { dpr = devicePixelRatio || 1; vw = innerWidth; vh = innerHeight; const w = Math.round(vw * dpr), h = Math.round(vh * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } acomodar(); }
  function paso(now) {
    if (!abierto) return; const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000)); prev = now;
    let dx = 0, dy = 0; for (const k of puestas) { dx += DIR[k][0]; dy += DIR[k][1]; } if (dx || dy) mover(dx * 900 * dt, dy * 900 * dt);
    if (Math.abs(zv / z - 1) > 0.002) escalar(z * (zv / z) ** Math.min(1, dt * 14)); else if (z !== zv) escalar(zv);
    if (sucio) dibujar(); requestAnimationFrame(paso);
  }
  addEventListener('resize', () => { if (abierto) medir(); });
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { anchos.clear(); escalas.clear(); sucio = true; });
  const api = {
    alCerrar: null, tecla, mover, zoom, centrar, get vista() { return { cx, cy, z, zmin: zmin() }; },
    abrir() { if (abierto) return; abierto = true; cv.style.display = ui.style.display = 'block'; escalas.clear(); encima = null; z = zv = ABRE; medir(); centrar(); dibujar(); prev = performance.now(); requestAnimationFrame(paso); },
    cerrar() { abierto = false; cv.style.display = ui.style.display = 'none'; puestas.clear(); dedos.clear(); cv.classList.remove('lleva'); cuadros.clear(); }, // los cuadros se rehacen rápido: no quedan ocupando memoria
  };
  return api;
};
