// CHIPA CITY — aviones: rodaje, despegue, vuelo, aterrizaje y salto en paracaídas.
// Un avión es un "auto" más de C.cars (c.fly = ficha), así entran solas la entrada con ENTER, los choques y la cámara.
// game.js deriva acá la física (paso), y el salto (caer); render3d.js lo dibuja con c.banco (alabeo) y c.cabeceo.
//   ↑ acelera   ↓ frena   ← → dobla   ESPACIO sube   SHIFT baja   ENTER en el aire: salta con paracaídas
(function () {
  'use strict';
  const TS = 12, M = v => v * TS / 2.25, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), VM = 4; // VM: px de altura por metro
  const TIPO = {
    // techo: altura máxima en px (4 px = 1 m): la avioneta queda debajo de las nubes; el de línea las pasa (altura.js)
    // despega: velocidad para levantar la trompa; gira: rad/s en el aire; sube: px/s
    avion: { w: 12, l: 46, ala: 30, techo: 500, maxv: 540, acc: 0.13, despega: 165, gira: 0.95, sube: 62, hp: 60, nombre: 'AVIONETA' },
    jet: { w: 18, l: 176, ala: 88, techo: 4000, maxv: 640, acc: 0.1, despega: 255, gira: 0.5, sube: 74, hp: 160, nombre: 'AVIÓN DE LÍNEA' },
  };
  const A = window.AVION = { TIPO };
  let C = null, techos = null;

  // ---------------------------------------------------------------- altura del edificio que hay en un punto
  function techoEn(x, y) {
    if (!techos) {
      techos = new Map();
      for (const b of C.BLD) if (b.floors > 2 || b.name) for (let j = Math.floor(b.miny / 256); j <= Math.floor(b.maxy / 256); j++) for (let i = Math.floor(b.minx / 256); i <= Math.floor(b.maxx / 256); i++) {
        const k = j * 8192 + i; let l = techos.get(k); if (!l) techos.set(k, l = []); l.push(b); }
    }
    let h = 0;
    for (const b of techos.get(Math.floor(y / 256) * 8192 + Math.floor(x / 256)) || []) {
      if (x < b.minx || x > b.maxx || y < b.miny || y > b.maxy) continue;
      let inn = false; for (let k = 0, j = b.n - 1; k < b.n; j = k++) { const xi = b.pts[2 * k], yi = b.pts[2 * k + 1], xj = b.pts[2 * j], yj = b.pts[2 * j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inn = !inn; }
      if (!inn) continue; const lm = b.name && (window.LANDMARKS || {})[b.name]; h = Math.max(h, lm && lm.height ? lm.height * VM : b.floors * 10);
    }
    return h;
  }
  A.techoEn = techoEn;
  const choca = (c, z) => { if (z > 700) return false; const f = TIPO[c.type], ux = Math.cos(c.a), uy = Math.sin(c.a);
    for (const [s, t] of [[c.l / 2, 0], [0, 0], [-c.l / 2, 0], [0, f.ala], [0, -f.ala]]) if (techoEn(c.x + ux * s - uy * t, c.y + uy * s + ux * t) > z) return true; return false; };

  // ---------------------------------------------------------------- física. inp: null si va solo (sin piloto)
  A.paso = function (c, dt, inp) {
    const f = TIPO[c.type]; let v = Math.hypot(c.vx, c.vy); if (c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a) < 0) v = -v;
    c.gas = c.gas || 0; c.vz = c.vz || 0; c.banco = c.banco || 0; c.cabeceo = c.cabeceo || 0;
    const aire = c.z > 0, vivo = inp && !c.wreck && c.hp > 0;
    if (vivo) { if (inp.thr) c.gas = Math.min(1, c.gas + dt * 0.9); else if (inp.brk) c.gas = Math.max(aire ? 0.42 : 0, c.gas - dt * (aire ? 0.6 : 2.5)); else if (!aire && v < f.despega * 0.5) c.gas = Math.max(0, c.gas - dt * 0.5); }
    else c.gas = aire ? 0.35 : 0;
    const arriba = clamp((c.z - 500) / 2500, 0, 1), maxv = f.maxv * (1 + 0.45 * arriba), sube = f.sube * (1 + 2.6 * clamp((c.z - 300) / 1500, 0, 1)); // muy alto rinde más
    v += (c.gas * maxv - v) * f.acc * dt * (c.gas * maxv > v ? 1.15 : aire ? 1.6 : 1);
    if (!aire && (!vivo || inp.brk)) v = v > 0 ? Math.max(0, v - 150 * dt) : v;
    if (!aire && vivo && inp.brk && v < 2) v = Math.max(-22, v - 40 * dt); else if (!aire && v < 0 && !(vivo && inp.brk)) v = Math.min(0, v + 60 * dt);
    const steer = vivo ? inp.steer : 0;
    c.a += steer * dt * (aire ? f.gira : (c.type === 'jet' ? 0.7 : 1.5) * clamp(v / 40, -1, 1) * (1 - 0.7 * clamp(v / f.despega, 0, 1)));
    // sustentación: sube con ESPACIO, baja con SHIFT; suelto, mantiene la altura
    const alza = clamp((v - f.despega * 0.92) / (f.despega * 0.25), 0, 1); let vz;
    if (!vivo) vz = -70 - c.z * 0.12; else if (v < f.despega * 0.62) vz = -80 - c.z * 0.12;
    else vz = inp.up ? sube * alza : inp.down ? -sube * 0.95 : aire ? 0 : 0;
    if (vivo && aire && vz < 0 && v >= f.despega * 0.62) vz = Math.max(vz, -14 - c.z * 0.55);          // cerca del piso el planeo se suaviza
    if (c.z >= f.techo) { vz = Math.min(vz, 0); if (vivo && inp.up && !(c.aviso > 0)) { C.showMsg(c.type === 'jet' ? 'ALTURA MÁXIMA: ' + f.techo / VM + ' m' : 'LA AVIONETA NO SUBE MÁS: EL DE LÍNEA PASA LAS NUBES', 2.4); c.aviso = 12; } }
    c.vz += (vz - c.vz) * Math.min(1, dt * 2.4); if (!aire && c.vz < 0) c.vz = 0;
    c.vx = Math.cos(c.a) * v; c.vy = Math.sin(c.a) * v; c.vf = v;
    c.banco += ((aire ? steer * 0.62 : 0) - c.banco) * Math.min(1, dt * 3.2);
    c.cabeceo += ((aire ? clamp(c.vz / 260, -0.24, 0.26) : inp && inp.up && v > f.despega * 0.8 ? 0.08 : 0) - c.cabeceo) * Math.min(1, dt * 3);
    const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt, nz = Math.max(0, Math.min(f.techo, c.z + c.vz * dt));
    const W = C.MD.w * TS, H = C.MD.h * TS, m = 260;                                                   // borde del mapa: el avión pega la vuelta
    if (aire && (nx < m || ny < m || nx > W - m || ny > H - m)) {
      const q = Math.atan2(H / 2 - c.y, clamp(c.x, W * 0.1, W * 0.9) - c.x), d = Math.atan2(Math.sin(q - c.a), Math.cos(q - c.a)); c.a += clamp(d, -2.2 * dt, 2.2 * dt); c.banco += (Math.sign(d) * 0.6 - c.banco) * dt * 4;
      if (vivo && !(c.aviso > 0)) { C.showMsg('FIN DEL MAPA: PEGÁS LA VUELTA', 1.6); c.aviso = 3; }
    }
    c.aviso = Math.max(0, (c.aviso || 0) - dt);
    if (aire) {
      c.x = clamp(nx, 40, W - 40); c.y = clamp(ny, 40, H - 40);
      if (choca(c, nz)) return estrella(c);
      if (nz <= 0) { // toca el piso
        c.z = 0; const solido = C.solidPx(c.x, c.y);
        if (solido || !vivo) return estrella(c);
        c.vz = 0; C.sfx.burst(0.25, 0.25, 900); if (c.player || C.player.car === c) aterrizo(c);
      } else c.z = nz;
    } else if (golpe(c, nx, ny)) {
      if (Math.abs(v) > 130) return estrella(c);
      if (Math.abs(v) > 40) { C.damageCar(c, Math.abs(v) * 0.12); C.sfx.burst(0.2, 0.3, 700); }
      c.vx *= -0.2; c.vy *= -0.2;
    } else { c.x = nx; c.y = ny; c.z = nz; if (nz > 0 && C.player.car === c) despego(c); }
  };
  const golpe = (c, x, y) => { const ux = Math.cos(c.a), uy = Math.sin(c.a), f = TIPO[c.type]; for (const [s, t] of [[c.l / 2, 0], [c.l / 4, c.w / 2], [c.l / 4, -c.w / 2], [-c.l / 2, 0], [0, f.ala * 0.8], [0, -f.ala * 0.8]]) if (C.solidPx(x + ux * s - uy * t, y + uy * s + ux * t)) return true; return false; };
  function estrella(c) { c.z = Math.max(0, c.z); c.hp = 0; c.burn = 0; c.vx = c.vy = c.vz = 0; c.gas = 0; c.banco = 0; c.roto = 25; C.explode(c); c.z = 0; }

  // ---------------------------------------------------------------- saltar
  A.saltar = function (c) {
    const p = C.player; if (c.z < 60) { C.showMsg('MUY BAJO PARA SALTAR', 1.2); return true; }
    p.car = null; c.mode = 'phys'; p.x = c.x - Math.cos(c.a) * (c.l / 2 + 10); p.y = c.y - Math.sin(c.a) * (c.l / 2 + 10); p.z = c.z; p.a = c.a;
    p.para = { t: 0, ab: 0, vx: c.vx * 0.5, vy: c.vy * 0.5 }; C.sfx.engine(false, 0, false); C.sfx.burst(0.5, 0.25, 1400); C.showMsg(p.z > ABRE ? '¡CAÍDA LIBRE!' : '¡PARACAÍDAS! LAS FLECHAS TE LLEVAN', 2.2); return true;
  };
  const ABRE = 420; // de muy alto cae libre y el paracaídas se abre solo a esta altura
  A.caer = function (dt, mx, my) { // el jugador colgado del paracaídas
    const p = C.player, q = p.para, l = Math.hypot(mx, my) || 1; q.t += dt; const libre = p.z > ABRE; if (!libre) { if (!q.ab && q.t > 1) { C.sfx.burst(0.5, 0.25, 1400); C.showMsg('¡PARACAÍDAS! LAS FLECHAS TE LLEVAN', 2.2); } q.ab += dt; }
    q.vx += (mx / l * 74 + 8 - q.vx) * Math.min(1, dt * 1.6); q.vy += (my / l * 74 + 4 - q.vy) * Math.min(1, dt * 1.6);
    const W = C.MD.w * TS, H = C.MD.h * TS; p.x = clamp(p.x + q.vx * dt, 20, W - 20); p.y = clamp(p.y + q.vy * dt, 20, H - 20); p.vx = q.vx; p.vy = q.vy;
    if (mx || my) p.a = Math.atan2(my, mx); p.z -= (libre ? Math.min(330, 60 + q.t * 150) : q.ab < 0.8 ? 60 : 30) * dt;
    if (p.z > 0) return;
    p.z = 0; p.para = null; p.vx = p.vy = 0;
    if (C.solidPx(p.x, p.y)) { // cayó en un techo o en el agua: queda en el lugar pisable más cercano
      for (let r = 6; r < 1400; r += 6) for (let k = 0; k < 24; k++) { const x = p.x + Math.cos(k * 0.2618) * r, y = p.y + Math.sin(k * 0.2618) * r; if (!C.solidPx(x, y) && !C.solidPx(x + 4, y) && !C.solidPx(x - 4, y)) { p.x = x; p.y = y; C.showMsg(r > 200 ? '¡AL AGUA! SALISTE NADANDO' : '¡ATERRIZAJE DE ONCE!', 2); return; } }
    } else C.showMsg('¡LLEGASTE ENTERO!', 1.6);
  };

  // ---------------------------------------------------------------- vuelo de bautismo: cinco postales desde el aire y volver a la pista
  let S = null, vuelo = null, marcas = [];
  const POSTALES = [['el corsódromo', 'corsodromo'], ['el Puente Belgrano', null], ['la Costanera', 'patagonia'], ['la laguna Soto', null], ['Santa Ana', 'santa_ana']];
  function lugar(n, poi) {
    const MD = C.MD; if (poi && MD.poi[poi]) return MD.poi[poi].map(v => (v + 0.5) * TS);
    if (/Puente/.test(n)) { const g = window.__game, b = g.BRIDGES.find(b => b.pylons); if (b) { const q = g.bridgePoint(b, b.L / 2); return [q.x, q.y]; } }
    const q = MD.places.find(q => new RegExp(n.replace(/^la /, ''), 'i').test(q[0])); return q ? [(q[1] + 0.5) * TS, (q[2] + 0.5) * TS] : null;
  }
  const limpiar = () => { for (const m of marcas) { const i = C.markers.indexOf(m); if (i >= 0) C.markers.splice(i, 1); } marcas = []; };
  function marcar() { limpiar(); const s = vuelo && vuelo.l[vuelo.i]; if (vuelo) { const q = s ? s[1] : pistaCerca(); marcas = [{ x: q[0], y: q[1], color: '#40c8ff', label: s ? s[0].toUpperCase() : 'LA PISTA', r: 40 }]; C.markers.push(...marcas); } }
  const pistaCerca = () => { const R = window.ZONAS.pista; return [(R.ax + R.bx) / 2, (R.ay + R.by) / 2]; };
  function despego(c) {
    if (vuelo || S.bautismo) return; const l = POSTALES.map(([n, p]) => [n, lugar(n, p)]).filter(q => q[1]); if (!l.length) return;
    vuelo = { l, i: 0 }; marcar(); C.showMsg('VUELO DE BAUTISMO: PASÁ SOBRE ' + l[0][0].toUpperCase(), 4);
  }
  function aterrizo(c) {
    const R = window.ZONAS.pista, s = (c.x - R.ax) * R.ux + (c.y - R.ay) * R.uy, t = Math.abs(-(c.x - R.ax) * R.uy + (c.y - R.ay) * R.ux), enPista = s > -80 && s < R.l + 80 && t < R.w + 20;
    if (vuelo && vuelo.i >= vuelo.l.length && enPista) { vuelo = null; limpiar(); S.bautismo = 1; guardar(); C.player.score += 2500; C.savePlayer(); C.showMsg('¡BAUTISMO DE VUELO CUMPLIDO! +$2500', 4, true); return; }
    C.showMsg(enPista ? 'ATERRIZAJE EN PISTA' : '¡ATERRIZASTE DONDE PUDISTE!', 2);
  }
  const KEY = 'chipacity.vuelo.v1', guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin guardado */ } };

  // ---------------------------------------------------------------- cada paso: tablero, postales y reposición
  let tab = null, tabKey = '', cada = 0;
  function tablero(c) {
    const f = TIPO[c.type], aire = c.z > 0.5, v = Math.abs(c.vf || 0), nudos = Math.round(v * 0.675), t = window.Chipa.stick.on || !!window.Chipa.stick.mando;
    const ayuda = aire ? (t ? 'SUBIR / BAJAR con los botones' : 'ESPACIO sube · SHIFT baja · ENTER salta') : v > f.despega ? '¡YA PODÉS! ' + (t ? 'SUBIR' : 'ESPACIO') + ' PARA DESPEGAR' : v > 30 ? 'Tomá velocidad en la pista: ' + Math.round(f.despega * 0.675) + ' km/h' : (t ? 'JOYSTICK' : '↑') + ' acelera · seguí la línea amarilla hasta la pista';
    const k = [Math.round(c.z / VM), nudos, Math.round(c.gas * 100), ayuda].join('|'); if (k === tabKey) return; tabKey = k;
    tab.innerHTML = '<b>' + Math.round(c.z / VM) + '<small> m</small></b><b>' + nudos + '<small> km/h</small></b><b>' + Math.round((c.gas || 0) * 100) + '<small>% gas</small></b><i>' + ayuda + '</i>';
  }
  function poner() { // que siempre haya aviones en sus puestos; no repone delante del jugador
    const P = window.ZONAS && window.ZONAS.puestos; if (!P) return; const o = C.player.car || C.player;
    for (const tipo in P) P[tipo].forEach(([tx, ty, a], i) => {
      const id = tipo + i, x = (tx + 0.5) * TS, y = (ty + 0.5) * TS; if (C.cars.some(c => c.puesto === id && !c.wreck)) return;
      if (A.listo && (x - o.x) ** 2 + (y - o.y) ** 2 < 1500 * 1500) return;
      const c = C.makeCar(x, y, a, { type: tipo, color: tipo === 'jet' ? '#f2f4f6' : ['#d8343a', '#2a6ac8', '#e8a020'][i % 3] }); c.fly = TIPO[tipo]; c.hp = 100; c.puesto = id; c.gas = 0; });
    A.listo = true;
  }
  function paso(dt) {
    const c = C.player.car, vol = c && c.fly; if (tab) tab.style.display = vol ? 'block' : 'none'; if (vol) tablero(c);
    if ((cada -= dt) <= 0) { cada = 2; poner(); for (const q of C.cars) if (q.fly) { if (q.wreck && (q.roto -= 2) <= 0) q.remove = true; else if (!q.wreck && q !== c && q.z > 0.5 && (q.x - C.cam.x) ** 2 + (q.y - C.cam.y) ** 2 > 1300 * 1300) q.remove = true; } }
    if (vuelo && (!vol || C.player.dead)) { if (!C.player.para && !(c && c.fly)) { vuelo = null; limpiar(); } }
    else if (vuelo && vuelo.i < vuelo.l.length && c.z > 20) { const q = vuelo.l[vuelo.i][1]; if ((c.x - q[0]) ** 2 + (c.y - q[1]) ** 2 < 330 * 330) { vuelo.i++; C.player.score += 200; C.sfx.blip(660, 0.2, 0.15); const n = vuelo.l[vuelo.i]; C.showMsg('+$200 · AHORA ' + (n ? n[0].toUpperCase() : 'VOLVÉ Y ATERRIZÁ EN LA PISTA'), 3.5); marcar(); } }
  }
  function boot() {
    C = window.Chipa; if (!window.ZONAS || !window.ZONAS.pista) return;
    S = {}; try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* guardado roto: de cero */ }
    const css = document.createElement('style'); css.textContent = `#v-avion { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 6; display: none; pointer-events: none; padding: 8px 18px; border-radius: 14px; background: rgba(18,22,34,.86); color: #fff; font: 700 13px/1.3 'Fredoka', system-ui, sans-serif; text-align: center; white-space: nowrap; }
      #v-avion b { font-size: 22px; margin: 0 9px; } #v-avion small { font-size: 12px; color: #9fd8ff; } #v-avion i { display: block; font-style: normal; color: #ffd84a; } body.tc-on #v-avion { bottom: auto; top: 10px; padding: 5px 10px; } body.tc-on #v-avion b { font-size: 16px; margin: 0 5px; }`;
    document.head.appendChild(css); tab = document.createElement('div'); tab.id = 'v-avion'; document.body.appendChild(tab);
    const [x, y] = C.MD.poi.aeropuerto; C.icons.push({ x: (x + 0.5) * TS, y: (y + 0.5) * TS, color: '#40a8e0', ch: '✈', name: 'Aeropuerto' });
    C.hooks.update.push(paso); C.avion = { TIPO, poner, get vuelo() { return vuelo; } };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
