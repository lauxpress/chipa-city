// CHIPA CITY — primera persona: la cámara en los ojos del personaje, a pie y manejando (autos, motos, camiones y colectivos). Tecla V.
// El mouse queda capturado: mirar es apuntar, clic tira, clic derecho acerca, la ruedita cambia de arma. Sin captura se mira arrastrando o con X / C.
// Mientras está prendida, cam.fp lleva dónde están los ojos y hacia dónde miran: render3d.js dibuja desde ahí y game.js camina y tira para ese lado.
// En diálogos, aviones, lanchas, de pasajero y al caer herido se vuelve sola a la cámara de siempre, y después sigue.
//   PRIMERA.dibujar(D)  lo que solo se ve desde adentro: el arma y las manos, o el tablero y la trompa del vehículo
//   PRIMERA.boca(d, h)  la punta del caño en el mundo (armas.js)
(function () {
  'use strict';
  const T = window.THREE, G = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const OJO = 7.5, TALLA = 0.8; // los pisos miden 10 px: con la gente al 80 % las puertas y los autos quedan a escala

  // ============================================================ EL VEHÍCULO POR DENTRO
  // de cada modelo salen solas las medidas de la cabina (por dónde están los vidrios) y la carrocería sin techo ni vidrios, que es lo que se ve al manejar
  const cabinas = new Map();
  function cabina(c) {
    if (cabinas.has(c.type)) return cabinas.get(c.type);
    const V = window.VEHICULOS, f = V.FICHAS[c.type], g = f && V.malla(f ? c.type : ''), k = { moto: !!(f && f.moto), malla: null, fov: 66, pitch: -3 * G };
    if (k.moto) { const [x, z] = f.asiento; k.ojo = [x - 0.4, 0, z + 4.1]; k.asiento = [x, z]; k.fov = 74; k.pitch = -11 * G; }
    else if (!g) Object.assign(k, { x0: 14, x1: 28, xt: 27, z0: 7.5, z1: 14.5, hw: 6.4, ojo: [21.6, 3.4, 9.8] }); // el colectivo
    else {
      let x0 = 99, x1 = -99, z0 = 99, z1 = -99, xt = -99; const P = g.pos, n = g.mat.length, vid = i => g.mat[i] === V.M.VIDRIO;
      for (let i = 0; i < n; i++) if (vid(i)) { x0 = Math.min(x0, P[3 * i]); x1 = Math.max(x1, P[3 * i]); z0 = Math.min(z0, P[3 * i + 2]); z1 = Math.max(z1, P[3 * i + 2]); }
      for (let i = 0; i < n; i++) if (vid(i) && P[3 * i + 2] > z1 - 0.35) xt = Math.max(xt, P[3 * i]);
      const hw = f.w / 2 - 0.5; Object.assign(k, { x0, x1, xt, z0, z1, hw, ojo: [x1 - Math.min(6, (x1 - x0) * 0.72), hw * 0.47, z0 + Math.min(2.1, (z1 - z0) * 0.6)] });
      const pos = [], col = [], tinte = []; // la carrocería: lo que no llega a los vidrios, y lo que está atrás de la cabina
      for (let i = 0; i < n; i += 3) {
        const z = Math.max(P[3 * i + 2], P[3 * i + 5], P[3 * i + 8]), x = Math.max(P[3 * i], P[3 * i + 3], P[3 * i + 6]); if (vid(i) || z > z0 + 0.3 && x > x0 - 0.4) continue;
        for (let j = 0; j < 9; j++) { pos.push(P[3 * i + j]); col.push(g.col[3 * i + j]); } tinte.push(g.mat[i]);
      }
      k.malla = { pos, col, tinte };
    }
    cabinas.set(c.type, k); return k;
  }
  let trompa = null, trompaDe = '';
  function carroceria(c, k, D) { // una sola malla, la del vehículo que se maneja
    const id = c.type + c.color + c.color2; if (trompa && trompaDe !== id) { D.scene.remove(trompa); trompa.geometry.dispose(); trompa.material.dispose(); trompa = null; }
    if (!k.malla) return;
    if (!trompa) {
      const { pos, col, tinte } = k.malla, g = new T.BufferGeometry(), q = Float32Array.from(col), A = new T.Color(c.color), B = new T.Color(c.color2 || '#e9eaea'), M = window.VEHICULOS.M;
      tinte.forEach((m, t) => { const C = m === M.PINTURA ? A : m === M.PINTURA2 ? B : null; if (C) for (let j = 0; j < 9; j += 3) { q[t * 9 + j] *= C.r; q[t * 9 + j + 1] *= C.g; q[t * 9 + j + 2] *= C.b; } });
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(q, 3)); g.computeVertexNormals();
      const m = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 46, specular: 0x3a3a3a }), n = v => v.toFixed(2);
      m.onBeforeCompile = sh => { // el hueco de la cabina: los modelos son macizos hasta la altura de los vidrios
        sh.vertexShader = 'varying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLoc = position;');
        sh.fragmentShader = 'varying vec3 vLoc;\n' + sh.fragmentShader.replace('void main() {', `void main() { if (vLoc.x > ${n(k.x0 + 0.2)} && vLoc.x < ${n(k.x1 - 0.5)} && abs(vLoc.y) < ${n(k.hw - 0.1)} && vLoc.z > ${n(k.z0 - 3.2)}) discard;`);
      }; m.customProgramCacheKey = () => 'trompa' + c.type;
      trompa = new T.Mesh(g, m); trompa.castShadow = trompa.receiveShadow = true; trompa.frustumCulled = false; trompa.matrixAutoUpdate = false; D.scene.add(trompa); trompaDe = id;
    }
    trompa.visible = true; trompa.matrix.copy(D.mE); trompa.matrixWorldNeedsUpdate = true;
  }
  function interior(D, k, giro, ropa, piel, v, maxv) {
    const c = D.colOf, { part, barra } = D, NE = c('#1d1e23'), GR = c('#34363d'), TE = c('#4a4640'), CL = c('#8d8a82'), [ex, ey, ez] = k.ojo, { x0, x1, xt, z0, z1, hw } = k, noche = D.K, xw = ex + 2.7, zw = z0 - 0.15;
    part(x1 - 1, 0, z0 - 0.55, 2.4, hw * 2, 0.9, GR); part(x1 - 2, 0, z0 - 1.5, 1.2, hw * 2, 1.9, NE); // tablero
    part(x1 - 2.3, ey, z0 + 0.02, 1, 2.5, 0.42, NE); // capucha de los relojes
    for (const s of [0.62, -0.62]) { const X = x1 - 2.83; part(X, ey + s, z0 - 0.32, 0.06, 0.92, 0.56, c('#e8e4d4'), 0.5 + noche); const a = 2.3 - (s > 0 ? clamp(v / maxv, 0, 1) : clamp(v / maxv * 2.4 % 1, 0.1, 1)) * 2.6; barra(X - 0.06, ey + s, z0 - 0.5, X - 0.06, ey + s + Math.cos(a) * 0.36, z0 - 0.5 + Math.sin(a) * 0.36, 0.05, 0.06, c('#e03020')); }
    part(x1 - 2.65, 0, z0 - 0.75, 0.1, 1.9, 0.5, c('#101218')); part(x1 - 2.71, 0, z0 - 0.72, 0.04, 1.4, 0.16, c('#50d8a0'), 0.7 + noche * 0.6); // radio
    // parantes, techo y puertas
    for (const s of [1, -1]) {
      barra(x1 - 0.1, s * (hw - 0.05), z0 - 0.2, xt, s * (hw - 0.55), z1, 0.3, 0.3, GR); barra(ex - 1.7, s * hw, z0 - 0.2, ex - 1.5, s * (hw - 0.5), z1, 0.3, 0.7, GR); barra(x0 + 0.2, s * hw, z0 - 0.2, x0 + 1.6, s * (hw - 0.5), z1, 0.3, 0.9, GR);
      part((x0 + x1) / 2 - 0.4, s * (hw + 0.1), z0 - 1.5, x1 - x0 - 0.8, 0.4, 2.9, TE); part(ex + 0.6, s * (hw - 0.2), z0 - 0.75, 2.6, 0.4, 0.3, NE); part((x0 + xt) / 2, s * (hw - 0.45), z1, xt - x0 - 1, 0.35, 0.35, GR);
    }
    part((x0 + xt) / 2 + 0.3, 0, z1 + 0.25, xt - x0 - 1, hw * 2 - 0.9, 0.2, CL); part(xt - 0.1, 0, z1 + 0.08, 0.3, hw * 2 - 1.1, 0.2, GR);
    part(xt + 0.9, 0, z1 - 0.38, 0.16, 1.5, 0.4, NE); part(xt + 0.8, 0, z1 - 0.38, 0.05, 1.36, 0.28, c('#8fa6ba'), 0.9 - noche * 0.5); // espejo
    part((x0 + x1) / 2, 0, z0 - 3, x1 - x0, hw * 2, 0.3, NE); // piso
    for (const s of [1, -1]) if (s < 0 || x1 - x0 > 8) { part(ex - 1.9, s * ey, z0 - 0.6, 0.7, 2.5, 3.4, NE); part(ex - 1.9, s * ey, z0 + 1.45, 0.5, 1.3, 0.8, NE); part(ex - 0.5, s * ey, z0 - 2.2, 2.6, 2.5, 0.7, NE); }
    if (x1 - x0 > 11) part(x0 + 2.4, 0, z0 - 0.9, 0.8, hw * 1.8, 2.8, NE);
    // volante, inclinado, con las manos agarradas: gira con el auto
    const R = 1.25, en = (a, r = R) => [xw - Math.sin(a) * r * 0.42, ey + Math.cos(a) * r, zw + Math.sin(a) * r * 0.9], n = 14, g0 = giro * 1.9; // a la derecha, como las agujas del reloj: el ángulo crece de la izquierda hacia arriba
    for (let i = 0; i < n; i++) { const a = en(g0 + i * 2 * Math.PI / n), b = en(g0 + (i + 1.15) * 2 * Math.PI / n); barra(...a, ...b, 0.17, 0.17, NE); }
    for (const a of [0, Math.PI, -Math.PI / 2]) barra(...en(0, 0), ...en(g0 + a), 0.14, 0.2, GR); part(xw, ey, zw, 0.3, 0.6, 0.5, GR);
    for (const s of [1, -1]) { const m = en(g0 + (s > 0 ? 0.25 : Math.PI - 0.25), R + 0.02), codo = [ex + 0.5, ey + s * 2, ez - 2.9]; barra(...codo, lerp(codo[0], m[0], 0.62), lerp(codo[1], m[1], 0.62), lerp(codo[2], m[2], 0.62), 0.62, 0.62, c(ropa)); barra(lerp(codo[0], m[0], 0.55), lerp(codo[1], m[1], 0.55), lerp(codo[2], m[2], 0.55), ...m, 0.46, 0.46, c(piel)); part(m[0], m[1], m[2], 0.5, 0.5, 0.55, c(piel), 1.04); }
  }
  function enMoto(D, k, ropa, piel) { const [x, z] = k.asiento, c = D.colOf; for (const s of [1, -1]) { D.barra(x + 0.6, s * 1.7, z + 2.9, x + 2, s * 2.1, z + 1.7, 0.55, 0.55, c(ropa)); D.barra(x + 2, s * 2.1, z + 1.7, x + 3.4, s * 1.7, z + 1.1, 0.48, 0.48, c(piel)); D.part(x + 3.4, s * 1.7, z + 1.1, 0.7, 0.8, 0.6, c('#25262b')); } }

  function boot() {
    const C = window.Chipa, g = window.__game; if (!C || C.primera || !g || !g.R3) return; // el modo 2D no la tiene
    const P = C.player, cam = C.cam, R3 = g.R3, cv = document.getElementById('screen3d'), $ = id => document.getElementById(id), tactil = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    const F = { x: 0, y: 0, z: 0, fx: 0, fy: -1, giro: 0, pitch: 0, fov: 64, ojo: OJO, talla: TALLA, tira: false, apunta: false };
    let puesta = false, giro = 0, pitch = 0, quietoT = 9, antesCar = null, prev = null, antes = performance.now(), pega = 0, volante = 0, bambo = 0, subeZ = null;

    // ---------------------------------------------------------------- pantalla
    const css = document.createElement('style');
    css.textContent = `
      #pp-mira { position: fixed; left: 50%; top: 50%; width: 26px; height: 26px; margin: -13px 0 0 -13px; z-index: 12; pointer-events: none; display: none; filter: drop-shadow(0 0 1px #000) drop-shadow(0 1px 1px rgba(0,0,0,.7)); }
      #pp-lente { position: fixed; inset: 0; z-index: 11; pointer-events: none; display: none; background: radial-gradient(circle at 50% 50%, transparent 0 38vh, #05060a 38.6vh); }
      #pp-lente::before, #pp-lente::after { content: ''; position: absolute; background: rgba(0,0,0,.8); } #pp-lente::before { left: 50%; top: 12vh; bottom: 12vh; width: 1.5px; margin-left: -.75px; } #pp-lente::after { top: 50%; left: calc(50% - 38vh); width: 76vh; height: 1.5px; margin-top: -.75px; }
      #pp-clic { position: fixed; left: 50%; top: 62%; transform: translateX(-50%); z-index: 24; display: none; pointer-events: none; padding: 8px 16px; border-radius: 12px; background: rgba(10,8,16,.8); border: 2px solid #f0c030; color: #f4f0d8; font: 600 16px/1.3 'Fredoka', system-ui, sans-serif; text-align: center; }`;
    document.head.appendChild(css);
    const poner = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
    const mira = poner('pp-mira', '<svg viewBox="-13 -13 26 26"><g stroke="#fffbe6" stroke-width="2" stroke-linecap="round"><path d="M0-11V-5M0 11V5M-11 0H-5M11 0H5"/></g><circle r="1.3" fill="#ffd030"/></svg>'), lente = poner('pp-lente', ''), clic = poner('pp-clic', 'HACÉ CLIC PARA MIRAR CON EL MOUSE');
    const ver = (e, v) => { const d = v ? 'block' : 'none'; if (e.style.display !== d) e.style.display = d; };

    // ---------------------------------------------------------------- cuándo vale
    const charla = () => { const l = document.body.classList; return l.contains('m-cine') || l.contains('m-talking') || l.contains('m-failed'); };
    const vehiculo = () => !P.car || !P.car.fly && !P.car.agua && !P.car.wreck;
    const sePuede = () => C.state === 'play' && !C.modal && !P.dead && !P.bus && !P.para && !P.baile && vehiculo() && !charla();
    const abierta = e => !!e && getComputedStyle(e).display !== 'none';
    const libre = () => !C.paused && !abierta($('bigmap')) && !abierta($('title')) && !abierta($('v-book')) && !document.querySelector('#arsenal.abierto') && !window.__freeze; // nada que necesite el puntero
    function cambiar(v = !puesta) {
      if (v === puesta) return; puesta = v;
      if (v) { giro = P.car ? 0 : cam.giro; pitch = P.car ? cabina(P.car).pitch : 0; if (!P.car) giro = P.a + Math.PI / 2; antesCar = P.car; if (!sePuede()) C.showMsg('PRIMERA PERSONA: A PIE O EN VEHÍCULO DE TIERRA', 2.5); else if (!tactil) C.showMsg(P.car ? 'PRIMERA PERSONA · V VUELVE' : 'CLIC TIRA · CLIC DERECHO APUNTA · V VUELVE', 3); revisar(); if (cam.fp) capturar(); }
      else { soltar(); revisar(); C.camara.volver(); }
    }
    function revisar() {
      const v = puesta && sePuede(); if (!v) F.tira = F.apunta = false;
      if (v !== !!cam.fp) { cam.fp = v ? F : null; prev = null; subeZ = null; if (v) colocar(0); else { if (trompa) trompa.visible = false; C.camara.volver(); } }
      return v;
    }
    const SENS = { baja: 0.6, normal: 1, alta: 1.6 };
    function mirar(dx, dy) { giro += dx; pitch = clamp(pitch + dy, -80 * G, 80 * G); quietoT = 0; if (P.car) { giro = clamp(giro, -150 * G, 150 * G); pitch = clamp(pitch, -50 * G, 40 * G); } }
    function centrar() { pitch = P.car ? cabina(P.car).pitch : 0; if (P.car) giro = 0; }

    // ---------------------------------------------------------------- captura del mouse
    let propio = -1e9, quiso = 0, fallo = false, pedido = false;
    const captura = () => document.pointerLockElement === cv;
    function capturar() { if (tactil || captura() || pedido && performance.now() - quiso < 4000 || !cv.requestPointerLock) return; quiso = performance.now(); pedido = true; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { fallo = true; pedido = false; }); } catch (e) { fallo = true; pedido = false; } } // un pedido a la vez: el navegador puede tardar en contestar
    function soltar() { F.tira = F.apunta = false; if (captura()) { propio = performance.now(); document.exitPointerLock(); } }
    document.addEventListener('pointerlockerror', () => { fallo = true; pedido = false; });
    document.addEventListener('pointerlockchange', () => {
      pedido = false;
      if (captura()) { fallo = false; return; }
      F.tira = F.apunta = false; if (performance.now() - propio < 800 || !cam.fp || !libre()) return; // lo soltamos nosotros
      fallo = true;
      // el navegador se queda con el primer ESC (suelta el mouse) y no se lo pasa al juego: se lo damos nosotros
      if (document.hasFocus()) { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true })); } else if (C.menu) C.menu.abrir();
    });
    setInterval(() => { if (captura() && !(cam.fp && libre())) soltar(); }, 120); // con el mapa abierto no se dibuja el mundo, así que no alcanza con mirarlo en cada cuadro
    document.addEventListener('mousemove', e => {
      if (!captura() || !cam.fp) return; if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return; // algunos navegadores tiran un salto al capturar
      const k = 0.0023 * F.fov / 64 * (SENS[C.menu && C.menu.opciones.mouse] || 1); mirar(e.movementX * k, -e.movementY * k);
    });
    document.addEventListener('mousedown', e => {
      if (!cam.fp) return; if (!captura()) { if (e.target === cv && libre()) { e.preventDefault(); capturar(); } return; }
      e.preventDefault(); if (e.button === 0) F.tira = !P.car; else if (e.button === 2) F.apunta = true;
    });
    addEventListener('mouseup', e => { if (e.button === 0) F.tira = false; else if (e.button === 2) F.apunta = false; });
    addEventListener('blur', () => { F.tira = F.apunta = false; });
    cv.addEventListener('contextmenu', e => { if (puesta) e.preventDefault(); });
    let rueda = 0; addEventListener('wheel', e => { if (!cam.fp || !captura() || P.car || performance.now() - rueda < 110) return; rueda = performance.now(); const code = e.deltaY > 0 ? 'KeyE' : 'KeyQ'; for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })); }, { passive: true });

    // ---------------------------------------------------------------- cada paso del juego y cada cuadro
    const suj = () => P.car || P;
    C.hooks.update.push(dt => {
      if (!revisar()) return; const o = suj(); prev = { o, x: o.x, y: o.y, z: o.z || 0, a: o.a };
      if (P.car !== antesCar) { giro = P.car ? 0 : giroDe(antesCar) + giro; pitch = P.car ? cabina(P.car).pitch : 0; antesCar = P.car; prev = null; subeZ = null; }
      const t = (C.isDown('KeyC') ? 1 : 0) - (C.isDown('KeyX') ? 1 : 0); if (t) mirar(t * 2.3 * dt, 0);
      quietoT += dt; if (P.car) { const v = Math.hypot(P.car.vx, P.car.vy); if (quietoT > 1.4 && v > 30) { const k = Math.min(1, dt * 3); giro -= giro * k; pitch += (cabina(P.car).pitch - pitch) * k; } // al rato vuelve a mirar el camino
        const J = C.stick && C.stick.mando, s = clamp((C.isDown('ArrowRight', 'KeyD') ? 1 : 0) - (C.isDown('ArrowLeft', 'KeyA') ? 1 : 0) + (J ? J.giro : 0), -1, 1); volante += (s - volante) * Math.min(1, dt * 7); }
      else {
        for (const q of C.peds) { // con los ojos ahí, atravesar a alguien es meterse en su cara: se lo esquiva
          const dx = P.x - q.x, dy = P.y - q.y, d = Math.hypot(dx, dy); if (q.dead || d > 6 || Math.abs((q.z || 0) - (P.z || 0)) > 6) continue;
          const u = d > 0.1 ? dx / d : -F.fx, v = d > 0.1 ? dy / d : -F.fy, x = q.x + u * 6, y = q.y + v * 6; if (C.enAlto(P) || ![[3, 3], [3, -3], [-3, 3], [-3, -3]].some(e => C.solidPx(x + e[0], y + e[1]))) { P.x = x; P.y = y; }
        }
        // contra una pared el arma se recoge, para que no la atraviese
        let m = 0; if (!C.enAlto(P)) for (let d = 4; d <= 9; d += 1.5) if (C.solidPx(P.x + F.fx * d, P.y + F.fy * d)) { m = 1 - (d - 4) / 7; break; } pega += (m - pega) * Math.min(1, dt * 12); }
      cam.giro = mundo(); // caminar y el minimapa usan este giro
    });
    const giroDe = c => (c ? c.a : P.a) + Math.PI / 2, mundo = () => P.car ? P.car.a + Math.PI / 2 + giro : giro;
    const pose = { x: 0, y: 0, z: 0, a: 0 };
    function colocar(dt) { // dónde están los ojos en este cuadro
      const o = suj(), k = C.paused ? 1 : C.motor.resto, p = prev && prev.o === o && Math.hypot(o.x - prev.x, o.y - prev.y) < 40 ? prev : null, z = o.z || 0;
      pose.x = p ? lerp(p.x, o.x, k) : o.x; pose.y = p ? lerp(p.y, o.y, k) : o.y; pose.z = p ? lerp(p.z, z, k) : z; pose.a = p ? p.a + dif(o.a, p.a) * k : o.a;
      const arma = C.WEAPONS[P.weapon], lejos = F.apunta && !P.car, fov = P.car ? cabina(P.car).fov : lejos ? arma.id === 'mira' ? 13 : 40 : 64; F.fov += (fov - F.fov) * Math.min(1, dt * 14);
      if (P.car) {
        const q = cabina(o), [lx, ly, lz] = q.ojo, u = Math.cos(pose.a), v = Math.sin(pose.a); F.giro = pose.a + Math.PI / 2 + giro;
        const y = ly * clamp(Math.cos(giro), 0.2, 1); // al mirar para atrás se corre hacia el medio
        F.x = pose.x + u * lx + v * y; F.y = pose.y + v * lx - u * y; F.z = pose.z + lz + (o.cabeceo || 0) * lx;
      } else {
        const anda = Math.hypot(P.vx, P.vy); bambo += (Math.min(1, anda / 86) - bambo) * Math.min(1, dt * 8); subeZ = subeZ === null || Math.abs(subeZ - pose.z) > 12 ? pose.z : subeZ + (pose.z - subeZ) * Math.min(1, dt * 14); // los escalones, de a poco
        F.giro = giro; F.x = pose.x; F.y = pose.y; F.z = subeZ + OJO + Math.sin(P.anim * Math.PI) * 0.16 * bambo;
      }
      F.pitch = pitch; F.fx = Math.sin(F.giro); F.fy = -Math.cos(F.giro); cam.giro = F.giro;
    }
    const dibujar0 = R3.render;
    R3.render = () => {
      const t = performance.now(), dt = Math.min(0.1, (t - antes) / 1000); antes = t; const v = revisar();
      if (v) colocar(dt); if (trompa && !(v && P.car)) trompa.visible = false;
      dibujar0();
      if (!puesta) { ver(mira, false); ver(lente, false); ver(clic, false); return; }
      const ok = v && libre(), zoom = ok && !P.car && F.apunta && C.WEAPONS[P.weapon].id === 'mira' && F.fov < 20;
      if (captura() && !ok) soltar(); else if (ok && !captura() && !fallo && t - quiso > 700 && !tactil && document.hasFocus() && !document.body.classList.contains('mando')) capturar(); // después de un diálogo o del mapa, sigue solo
      ver(mira, ok && !P.car && !zoom); ver(lente, zoom); ver(clic, ok && !captura() && fallo && !tactil && !document.body.classList.contains('mando'));
    };

    // ---------------------------------------------------------------- lo que se ve desde adentro
    const mv = new T.Matrix4(), corre = new T.Matrix4(), va = new T.Vector3();
    function efectos(D) { // chispas, humo, fuego y cajas de vida, que en la otra cámara van en una lámina acostada
      for (const p of C.motor.parts) { const f = clamp(p.life / p.max, 0, 1), d = Math.hypot(p.x - F.x, p.y - F.y); if (d > 700 || d < 3) continue;
        const fu = p.kind === 'fire', hu = p.kind === 'smoke', s = hu ? p.size * 0.6 + (1 - f) * 2.2 : fu ? p.size * (0.5 + f * 0.6) : p.kind === 'hoja' ? 0.6 : 0.3; D.marco(p.x, p.y, (p.z !== undefined ? p.z : 5) + (fu || hu ? (1 - f) * 9 : 0), p.life * 5, p.life * 3); D.part(0, 0, 0, s, s, s, D.colOf(fu ? ['#7a1a10', '#d04818', '#f09028', '#fff0a0'][Math.min(3, Math.floor(f * 4))] : hu ? '#4a464a' : p.kind === 'hoja' ? '#5a9a40' : '#ffe690'), fu || p.kind === 'spark' ? 1.5 : 1); }
      for (const k of C.motor.pickups) if (k.type.id === 'vida' && !(k.respawn > 0) && Math.hypot(k.x - F.x, k.y - F.y) < 700) { const t = performance.now() / 1000; D.marco(k.x, k.y, (k.z || 0) + 3.4 + Math.sin(t * 2.5) * 0.4, t * 1.4); D.part(0, 0, 0, 3.4, 3.4, 3.4, D.colOf('#f4f4f0')); for (const r of [[3.5, 2.2, 0.8], [3.5, 0.8, 2.2], [2.2, 3.5, 0.8], [0.8, 3.5, 2.2]]) D.part(0, 0, 0, ...r, D.colOf('#e02030'), 1.2); }
    }
    function dibujar(D) {
      efectos(D); const o = P.spr.o || {}, piel = o.skin || '#d8a878', ropa = o.shirt || '#30c0e8', manga = /remera|musculosa|nada/.test(o.arriba || 'remera') ? piel : ropa;
      if (P.car) {
        const c = P.car, k = cabina(c); D.marco(pose.x, pose.y, pose.z, pose.a, c.cabeceo, k.moto ? 0 : c.banco);
        if (k.moto) { if (trompa) trompa.visible = false; D.modelo(c.type, pose.x, pose.y, pose.z, pose.a, 0, 0, { a: c.color, b: c.color2, oscuro: 1, faros: 0.35 + D.K * 1.3, freno: 0, baliza: 0 }); D.marco(pose.x, pose.y, pose.z, pose.a); enMoto(D, k, ropa, manga); }
        else { carroceria(c, k, D); interior(D, k, volante, ropa, manga, Math.abs(c.vf || 0), C.VTYPE[c.type] && C.VTYPE[c.type].maxv || 200); }
        return;
      }
      const w = C.WEAPONS[P.weapon]; if (F.apunta && w.id === 'mira' && F.fov < 30) { mv.copy(D.camara(1)).multiply(corre.makeTranslation(0, -3.05, -8.2)); return; }
      // el arma: se dibuja chica y cerca de los ojos, así no se mete en las paredes. La palma del modelo está en (4, 3,05, 7,4)
      const S = 0.5, zu = clamp((64 - F.fov) / 24, 0, 1), hom = w.id === 'misil', paso = P.anim * Math.PI, x = 6.2 - pega * 3 + (w.dos ? 0 : 1), der = lerp(2.7, hom ? 1.8 : 0, zu), baja = lerp(2.9, w.dos ? 1.5 : 1.3, zu) + pega * 2.4;
      D.camara(S); D.mE.multiply(corre.makeTranslation(x - 4, -der - 3.05 + Math.cos(paso * 0.5) * 0.16 * bambo * (1 - zu), -baja - 7.4 + Math.abs(Math.sin(paso * 0.5)) * 0.2 * bambo * (1 - zu))); mv.copy(D.mE);
      const c = D.colOf; window.ARMAS.mano(D.part, c, D.barra);
      const mano = (y0, z0, X, Y, Z) => { D.barra(-1.5, y0, z0, lerp(-1.5, X, 0.55), lerp(y0, Y, 0.55), lerp(z0, Z, 0.55), 1.25, 1.25, c(ropa)); D.barra(lerp(-1.5, X, 0.5), lerp(y0, Y, 0.5), lerp(z0, Z, 0.5), X, Y, Z, 0.95, 0.95, c(manga)); D.part(X + 0.2, Y, Z, 1.15, 1.05, 1.1, c(o.guantes || piel), 1.03); };
      mano(1.9, 3.6, 3.8, 3.05, 6.8); if (w.dos) mano(6.4, 3.4, 7, 3.25, 6.85);
    }
    function boca(d, h) { va.set(d, 3.05, h).applyMatrix4(mv); return [va.x, -va.y, va.z, F.fx, F.fy]; }

    C.primera = { get sens() { return SENS[C.menu && C.menu.opciones.mouse] || 1; }, cambiar, centrar, mirar, get activa() { return !!cam.fp; }, get puesta() { return puesta; }, get conMouse() { return !tactil && !!cv.requestPointerLock; }, tactil, F, _: { cabina, poner(a, b) { giro = a; pitch = b; } } };
    window.PRIMERA = { dibujar, boca };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
