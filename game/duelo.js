// CHIPA CITY — el duelo: todos contra todos entre los de una sala (online.js), en la zona de la plaza 25 de Mayo.
// La vida, las muertes, la tabla y el reloj los lleva el servidor (servidor/salas.js). Cada navegador cuenta:
//   · los tiros propios que pegan (contra el otro donde se lo ve en esta pantalla)
//   · lo que me hacen a mí las explosiones, los autos y salirme de la zona
// Mientras dura, la ciudad propia (autos, gente, cajas, misiones, plata y armas) se guarda aparte y vuelve igual al terminar.
// Los autos de la zona son los mismos para todos: c.k es su número y c.remoto, el id del jugador que lo maneja.
(function () {
  'use strict';
  const RADIO = 760, AUTOS = 10, MUERTE = 3, INMUNE = 2, ARSENAL = { pistola: Infinity, uzi: 90, escopeta: 12, granada: 2, misil: 1 };
  const TIPOS = ['sedan', 'pickup', 'sport', 'moto', 'suv', 'hatch', 'zcar', 'cuatri', 'fitito', 'camion'], PINTURA = ['#c8402e', '#e8e4da', '#2a6ad8', '#f0b020', '#2c2f36', '#3f8a4a', '#8a4ac8', '#d86a2a', '#7ac0e0', '#b8bcc4'];
  const COMO = { auto: 'lo pasó por arriba', misil: 'con un misil', granada: 'con una granada', escopeta: 'de un escopetazo', uzi: 'con la uzi', pistola: 'con la pistola', zona: 'se fue de la zona' };
  let C = null, P = null, X = null, on = false, D = null, pend = false, antes = null, autos = [], zona = { x: 0, y: 0, r: RADIO }, muro = null, ui = null, fin = null, boton = null, rojo = null;
  let reloj = 0, tick = 0, envio = 0, inmune = 0, afuera = 0, cuenta = 9, visto = 0, muriendo = 0; // en segundos de juego, salvo aclaración
  const golpes = new Map(), alauto = new Map(); let tiros = null;
  const O = () => window.ONLINE, di = o => O().mandar(o), ahora = () => performance.now(), num = Number.isFinite;
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const nombre = id => id === O().id ? 'Vos' : O().otros.has(id) ? O().otros.get(id).n : 'alguien', color = id => id === O().id ? '#ffffff' : O().otros.has(id) ? O().otros.get(id).color : '#cccccc';
  const mio = () => D && D.l.find(q => q[0] === O().id), juega = id => !!D && D.l.some(q => q[0] === id);
  const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // ================================================================ los autos de la zona: con la misma semilla, los mismos para todos
  function lugares(semilla) {
    // cualquier cuadra de la zona, sobre su carril: no hay tránsito que moleste
    const G = C.graph, l = []; for (const e of G.DRIVE_EDGES) { if (G.elen[e] < 60) continue; C.laneInfo(e); const s = G.elen[e] * 0.45, [x, y] = C.lanePoint(e, s, 0); if (Math.hypot(x - zona.x, y - zona.y) < RADIO - 70 && !C.solidPx(x, y)) l.push([x, y, Math.atan2(G.edy[e], G.edx[e])]); }
    l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const r = rng(semilla), o = [];
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    for (const p of l) if (o.length < AUTOS && o.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 130)) o.push(p);
    const g = Math.floor(r() * 10); return o.map((p, k) => ({ x: p[0], y: p[1], a: p[2], type: TIPOS[(k + g) % 10], color: PINTURA[(k * 3 + g) % 10] }));
  }
  function ponerAuto(k) {
    const q = autos[k].casa, c = C.makeCar(q.x, q.y, q.a, { type: q.type, color: q.color, color2: '#e9eaea' }); c.k = k; c.remoto = 0; c.sx = q.x; c.sy = q.y; c.tocado = -99; autos[k].c = c; autos[k].vuelve = 0; return c;
  }
  const sacar = (l, x) => { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); };
  function soltar(c) { if (!c.remoto) return; c.remoto = 0; if (!c.wreck) c.mode = 'phys'; c.vx = c.vy = c.spin = 0; c.sx = c.x; c.sy = c.y; }

  // ================================================================ entrar y salir
  const puedo = () => C.state === 'play' && !C.modal && !(C.missions && C.missions.active) && !P.bus && !P.para && !P.dead && !(P.car && (P.car.fly || P.car.agua));
  function entrar() {
    if (on || !D) return; if (!puedo()) return C.showMsg('TERMINÁ LO QUE ESTÁS HACIENDO Y ENTRÁ DESDE JUGAR CON AMIGOS', 3);
    pend = false; if (fin) fin.style.display = 'none'; C.savePlayer(); if (P.car) { P.car.vx = P.car.vy = 0; P.car.mode = 'phys'; P.x = P.car.x; P.y = P.car.y; }
    antes = { x: P.x, y: P.y, z: P.z, a: P.a, hp: P.hp, score: P.score, ammo: P.ammo, weapon: P.weapon, onBridge: P.onBridge, arriba: P.arriba, car: P.car, cars: C.cars.splice(0), peds: C.peds.splice(0), cajas: X.pickups.splice(0), marcas: C.markers.splice(0), gps: C.gps };
    C.clearPolice(); X.balas.length = 0; if (window.ARMAS) ARMAS.tiros.length = 0; C.gps = null; P.car = null; P.baile = 0; C.sfx.engine(false, 0, false); on = true; afuera = 0; golpes.clear(); alauto.clear(); tiros = null; cuenta = 9;
    zona.x = C.spawnPx.x; zona.y = C.spawnPx.y; autos = lugares(D.semilla).map(casa => ({ casa, c: null, vuelve: 0 })); autos.forEach((q, k) => ponerAuto(k));
    for (const [k, x, y, a] of D.autos || []) if (autos[k]) { const c = autos[k].c; c.x = c.sx = x; c.y = c.sy = y; c.a = a; }
    pared(true); di({ t: 'juego', on: true }); aparecer(); document.body.classList.add('en-duelo'); pintar();
  }
  function salir() { // vuelve todo como estaba
    if (!on) return; on = false; const A = antes; antes = null; di({ t: 'juego', on: false }); C.sfx.engine(false, 0, false);
    for (const o of O().otros.values()) o.ped.remoto = 0;
    C.cars.length = 0; for (const c of A.cars) C.cars.push(c); C.peds.length = 0; for (const p of A.peds) C.peds.push(p); X.pickups.length = 0; for (const p of A.cajas) X.pickups.push(p); C.markers.length = 0; for (const m of A.marcas) C.markers.push(m); C.gps = A.gps;
    X.balas.length = 0; if (window.ARMAS) ARMAS.tiros.length = 0; autos = []; P.car = null; P.dead = P.busted = false; P.para = null; for (const k of ['a', 'hp', 'score', 'ammo', 'weapon']) P[k] = A[k];
    C.teleport(A.x, A.y); for (const k of ['z', 'onBridge', 'arriba']) P[k] = A[k]; P.cool = 0; pared(false); document.body.classList.remove('en-duelo'); pintar();
  }
  function aparecer() { // en una vereda de la zona, lejos de los demás
    const otros = [...O().otros.values()].filter(o => o.listo && juega(o.id)); let m = null, mp = -1;
    for (let i = 0; i < 900 && (i < 300 || !m); i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (RADIO - 90), x = zona.x + Math.cos(a) * r, y = zona.y + Math.sin(a) * r; if (C.tileAtPx(x, y) !== C.T.SIDE || C.solidPx(x, y) || C.solidPx(x - 5, y - 5) || C.solidPx(x + 5, y - 5) || C.solidPx(x - 5, y + 5) || C.solidPx(x + 5, y + 5) || C.cars.some(c => Math.hypot(c.x - x, c.y - y) < 30)) continue;
      const p = Math.min(520, ...otros.map(o => Math.hypot(o.x - x, o.y - y))) + Math.random() * 60; if (p > mp) { mp = p; m = [x, y]; }
    }
    m = m || [zona.x, zona.y]; P.dead = P.busted = false; P.car = null; P.z = 0; P.onBridge = P.arriba = false; P.hp = 100; P.cool = 0; P.ammo = Object.fromEntries(C.WEAPONS.map(w => [w.id, ARSENAL[w.id] || 0])); P.weapon = C.WEAPONS.findIndex(w => w.id === 'uzi');
    C.teleport(...m); P.a = Math.atan2(zona.y - m[1], zona.x - m[0]); inmune = X.simT + INMUNE; afuera = 0;
  }
  function pared(si) {
    const R = window.__game.R3; if (!R || !window.THREE) return;
    if (!muro && si) {
      const g = new THREE.CylinderGeometry(RADIO, RADIO, 90, 96, 1, true); g.rotateX(Math.PI / 2);
      muro = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vP; void main() { float k = 1.0 - clamp((vP.z + 45.0) / 90.0, 0.0, 1.0); float r = step(0.5, fract((atan(vP.y, vP.x) * 121.0 + vP.z * 0.16))); gl_FragColor = vec4(1.0, 0.16, 0.26, k * (0.22 + 0.4 * r)); }' })); muro.renderOrder = 7; R.scene.add(muro);
    }
    if (muro) { muro.visible = si; muro.position.set(zona.x, -zona.y, 45); }
  }

  // ================================================================ cada paso del juego (lo llama game.js)
  function paso(dt) {
    const T = X.simT; for (let i = C.cars.length - 1; i >= 0; i--) if (C.cars[i].k === undefined) C.cars.splice(i, 1); // por si algo sumó tránsito o gente
    for (let i = C.peds.length - 1; i >= 0; i--) if (!C.peds[i].remoto) C.peds.splice(i, 1);
    for (const o of O().otros.values()) {
      const p = o.ped, v = o.e && o.e.v ? o.e.v.k : undefined, a = o.listo && juega(o.id); for (const q of autos) if (q.c && q.c.remoto === o.id && q.c.k !== v) soltar(q.c);
      const pie = a && o.c === p; if (pie) { p.remoto = o.id; if (!C.WEAPONS[p.weapon]) p.weapon = 0; p.dosManos = !!C.WEAPONS[p.weapon].dos; if (!C.peds.includes(p)) C.peds.push(p); } else if (p.remoto) { p.remoto = 0; sacar(C.peds, p); }
    }
    for (const q of autos) {
      const c = q.c; if (c.wreck) { if (!q.vuelve) q.vuelve = T + 20; else if (T > q.vuelve && !X.visible(q.casa.x, q.casa.y, 40)) { sacar(C.cars, c); ponerAuto(c.k); } continue; }
      if (c.remoto) { X.atropellar(c); continue; } // antes de que el auto me empuje a un costado
      if (c === P.car || P.car && Math.hypot(c.x - P.car.x, c.y - P.car.y) < 45) c.tocado = T;
      if (c !== P.car && T - c.tocado < 8 && Math.abs(c.vx) + Math.abs(c.vy) < 3 && Math.hypot(c.x - c.sx, c.y - c.sy) > 2) { c.sx = c.x; c.sy = c.y; di({ t: 'a', k: c.k, x: r1(c.x), y: r1(c.y), a: r2(c.a) }); }
    }
    const falta = D.ini - ahora(); if (falta > 0) { const s = Math.ceil(falta / 1000); if (s !== cuenta) { cuenta = s; C.showMsg('EL DUELO EMPIEZA EN ' + s, 1.2, true); C.sfx.blip(440, 0.12, 0.15); } inmune = T + INMUNE; }
    else if (cuenta) { cuenta = 0; C.showMsg('¡A LOS TIROS!', 1.4, true); C.sfx.blip(880, 0.4, 0.2); }
    // afuera de la zona: 3 segundos de gracia y después saca vida
    const lejos = Math.hypot(P.x - zona.x, P.y - zona.y) > RADIO; afuera = lejos && !P.dead ? afuera + dt : 0;
    if (lejos && !P.dead && (reloj -= dt) <= 0) { reloj = 0.5; C.showMsg('VOLVÉ A LA ZONA', 0.8, true); if (afuera > 3 && falta <= 0) { P.hp = Math.max(1, P.hp - 8); di({ t: 'd', a: O().id, q: 8, w: 'zona' }); flash(); } }
    if ((envio -= dt) <= 0) { envio = 0.1; vaciar(); }
  }
  const r1 = n => Math.round(n * 10) / 10, r2 = n => Math.round(n * 100) / 100, arma = () => C.WEAPONS[P.weapon].id;
  function vaciar() { // lo de la última décima de segundo, junto
    if (tiros) { di(tiros); tiros = null; }
    for (const [a, g] of golpes) di({ t: 'd', a, q: g.q, w: g.w }); golpes.clear(); for (const [k, g] of alauto) di({ t: 'g', k, q: g.q, w: g.w }); alauto.clear();
  }

  // ================================================================ lo que hago yo
  function tiro(w, a) { // fire() de game.js
    if (w.tira) return; // lo que vuela lo avisa lance()
    if (tiros && tiros.w === w.id) { tiros.n++; tiros.a = r2(a); } else { if (tiros) di(tiros); tiros = { t: 'f', w: w.id, a: r2(a), n: 1, x: r1(P.x), y: r1(P.y) }; }
  }
  function lance(tipo, x, y, a, bx, by) { di({ t: 'f', w: tipo, a: r2(a), n: 1, x: r1(x), y: r1(y), ...(num(bx) ? { bx: r1(bx), by: r1(by) } : {}) }); }
  const anotar = (m, k, q) => { const g = m.get(k); if (g) g.q += q; else m.set(k, { q, w: arma() }); if (ahora() - visto > 60) { visto = ahora(); C.sfx.blip(1250, 0.04, 0.12); } };
  const pegar = (id, q) => { if (D.ini < ahora()) anotar(golpes, id, q); };
  function alAuto(c, q) { if (c.remoto) anotar(alauto, c.k, q); else c.deQuien = { de: O().id, w: arma() }; }
  function estalle(x, y, z, r, q, w) { // una explosión en mi pantalla: si salió de un arma mía, la avisa
    if (!w) return { de: 0, w: 'explosion' }; for (const c of C.cars) if (Math.hypot(c.x - x, c.y - y) < r + 20) c.tocado = X.simT;
    di({ t: 'b', x: r1(x), y: r1(y), z: r1(z), r, q, w }); return { de: O().id, w };
  }
  const onda = (r, dano, d) => Math.max(5, (70 + dano * 0.4) * (1 - d / r) ** 0.7);
  function volar(c) { soltar(c); if (c.avisado) return; di({ t: 'b', x: r1(c.x), y: r1(c.y), z: 0, r: 1, q: 1, w: 'auto', c: c.k, de: c.deQuien ? c.deQuien.de : 0 }); }
  function herido(q, por) { // herir() y killPlayer() de game.js: acá solo se avisa; si me muero lo dice el servidor
    if (P.dead || X.simT < inmune || X.simT < muriendo) return; if (q >= 999) muriendo = X.simT + 0.5; P.hp = Math.max(1, P.hp - q); flash(); X.temblor(0.2); di({ t: 'd', a: O().id, q: Math.min(999, r1(q)), w: por ? por.w : '', de: por ? por.de : 0 });
  }
  function renacer() { aparecer(); di({ t: 'r' }); }

  // ================================================================ lo que avisa el servidor
  function recibir(m) {
    const yo = O().id, o = O().otros.get(m.id);
    if (m.t === 'duelo') { sala(m); C.showMsg('¡DUELO EN LA SALA!', 2, true); return true; }
    if (m.t === 'fin') { const l = m.l, estaba = on; D = null; pend = false; salir(); if (estaba) final(l, m.por); pintar(); O().cambio(); return true; }
    if (!'tabla h m r f b g a baja'.split(' ').includes(m.t)) return false;
    if (m.l && D) { D.l = m.l; pintar(); } if (!on) return true;
    if (m.t === 'h') { if (m.id === yo && !P.dead) { if (m.hp < P.hp - 0.5 || m.de !== yo) flash(); P.hp = m.hp; } }
    else if (m.t === 'm') {
      const g = m.de, v = m.id; aviso(g, v, m.w);
      if (v === yo) { P.bus = null; if (P.car) { const c = P.car; P.x = c.x; P.y = c.y; P.car = null; if (!c.wreck) c.mode = 'phys'; C.sfx.engine(false, 0, false); } P.dead = true; P.deadT = MUERTE; P.hp = 0; C.sfx.blip(110, 0.6, 0.2); X.temblor(0.4); C.showMsg(g ? 'TE BAJÓ ' + nombre(g).toUpperCase() : '¡SONASTE!', 2.8, true); }
      else if (g === yo) { P.hp = P.dead ? 0 : Math.min(100, P.hp + 30); C.showMsg('¡BAJASTE A ' + nombre(v).toUpperCase() + '!', 1.8, true); [660, 990].forEach((f, i) => setTimeout(() => C.sfx.blip(f, 0.12, 0.16), i * 90)); }
    } else if (m.t === 'f' && o) disparo(o, m);
    else if (m.t === 'b') {
      if (m.c === undefined) { if (window.ARMAS) ARMAS.boom(m.x, m.y, m.z, { r: m.r, dano: m.q, mio: false, por: { de: m.id, w: m.w } }); }
      else { const c = autos[m.c] && autos[m.c].c; if (c && !c.wreck && c !== P.car) { soltar(c); c.x = m.x; c.y = m.y; c.deQuien = { de: m.de || 0, w: 'auto' }; c.avisado = true; C.explode(c); } }
    } else if (m.t === 'g') { const c = P.car; if (c && c.k === m.k) { c.deQuien = { de: m.de, w: m.w }; C.damageCar(c, m.q); X.sfxAt(c.x, c.y, v => C.sfx.blip(900, 0.04, 0.1 * v)); } }
    else if (m.t === 'a') { const c = autos[m.k] && autos[m.k].c; if (c && !c.wreck && !c.remoto && c !== P.car) { c.x = c.sx = m.x; c.y = c.sy = m.y; c.a = m.a; c.vx = c.vy = c.spin = 0; c.tocado = -99; } }
    else if (m.t === 'baja') { const c = P.car; if (c && c.k === m.k) { P.car = null; c.mode = 'phys'; P.x = c.x + Math.sin(c.a) * (c.w / 2 + 7); P.y = c.y - Math.cos(c.a) * (c.w / 2 + 7); C.sfx.engine(false, 0, false); C.showMsg('TE GANARON EL AUTO', 1.5); } }
    return true;
  }
  function disparo(o, m) { // lo que tira otro: se ve y se oye, pero acá no lastima
    const w = C.WEAPONS.find(q => q.id === m.w), p = o.ped; if (!w || !num(m.x) || !num(m.y) || !num(m.a)) return; p.remoto = p.remoto || o.id; const z = o.z || 0;
    X.sfxAt(m.x, m.y, v => { C.sfx.burst(w.snd[0], w.snd[1] * v, w.snd[2]); });
    if (w.tira) { if (window.ARMAS && ['misil', 'granada'].includes(w.tira)) ARMAS.tirar(w.tira, m.x, m.y, m.a, num(m.bx) && num(m.by) ? { x: m.bx, y: m.by, z } : null, p); return; }
    const u = Math.cos(m.a), v = Math.sin(m.a), x = m.x + u * 6 - v * 2, y = m.y + v * 6 + u * 2;
    for (let j = 0; j < Math.min(3, m.n); j++) for (let i = 0; i < w.pellets; i++) { const a = m.a + (Math.random() * 2 - 1) * w.spread, s = w.vel || 560; X.balas.push({ x: x + u * j * 34, y: y + v * j * 34, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: w.vida || 0.55, dmg: 0, owner: p, pasa: 0, traza: w.traza || 1 }); }
    X.parts.push({ x: x + u * 3, y: y + v * 3, vx: 0, vy: 0, life: 0.06, max: 0.06, kind: 'flash', size: 3 });
  }
  function auto(o, k) { // online.js pregunta qué auto maneja o: el de la zona, que es el mismo para todos
    if (!on || !juega(o.id)) return null; const q = autos[k], c = q && q.c; if (!c || c.wreck || c === P.car || c.remoto && c.remoto !== o.id) return null;
    if (!c.remoto) { c.remoto = o.id; c.mode = 'remoto'; c.burn = 0; } return c;
  }
  function sala(d) { // al entrar a la sala, o cuando alguien lo arranca. Si puede, entra solo
    if (!d) { D = null; pend = false; salir(); return pintar(); }
    D = { semilla: d.semilla, ini: ahora() + d.falta, fin: ahora() + d.queda, meta: d.meta, l: d.l || [], autos: d.autos }; pend = true; tick = 0; pintar(); O().cambio();
    if (C.state === 'play') { if (puedo()) entrar(); else { pend = false; C.showMsg('HAY UN DUELO EN LA SALA · ENTRÁ DESDE JUGAR CON AMIGOS', 4); } }
  }
  const cortar = () => { D = null; pend = false; salir(); pintar(); };
  function fue(o) { sacar(C.peds, o.ped); for (const q of autos) if (q.c && q.c.remoto === o.id) soltar(q.c); }

  // ================================================================ lo que se lee
  function pintar() {
    if (!ui) return; ui.style.display = on && D ? '' : 'none'; if (!on || !D) { ui.querySelector('ul').textContent = ''; return; }
    const chico = document.body.classList.contains('tc-on'); // en el celular entran cuatro: los primeros y uno mismo
    const l = chico && D.l.length > 4 ? D.l.filter((q, i) => i < 3 || q[0] === O().id).concat(D.l.findIndex(q => q[0] === O().id) < 3 ? [D.l[3]] : []) : D.l;
    ui.querySelector('ol').innerHTML = l.map(q => '<li' + (q[0] === O().id ? ' class="yo"' : '') + '><i style="background:' + color(q[0]) + '"></i><span>' + esc(nombre(q[0])) + '</span><b>' + (q[1] | 0) + '</b></li>').join('');
  }
  function aviso(g, v, w) {
    const l = document.createElement('li'), c = id => '<b style="color:' + color(id) + '">' + esc(nombre(id)) + '</b>'; l.innerHTML = g ? c(g) + ' bajó a ' + c(v) + (COMO[w] ? ' <small>' + (w === 'auto' ? 'con un auto' : COMO[w]) + '</small>' : '') : c(v) + (w === 'zona' ? ' se fue de la zona' : ' sonó');
    if (v === O().id && g) l.innerHTML = c(g) + ' te bajó' + (COMO[w] ? ' <small>' + (w === 'auto' ? 'con un auto' : COMO[w]) + '</small>' : ''); else if (v === O().id) l.innerHTML = w === 'zona' ? 'Te fuiste de la zona' : 'Sonaste';
    else if (g === O().id) l.innerHTML = 'Bajaste a ' + c(v) + (COMO[w] ? ' <small>' + (w === 'auto' ? 'con un auto' : COMO[w]) + '</small>' : '');
    const u = ui.querySelector('ul'); u.append(l); while (u.children.length > (document.body.classList.contains('tc-on') ? 2 : 4)) u.firstChild.remove(); setTimeout(() => l.remove(), 5000);
  }
  function flash() { if (rojo) { rojo.style.transition = 'none'; rojo.style.opacity = 0.75; requestAnimationFrame(() => { rojo.style.transition = 'opacity .5s'; rojo.style.opacity = 0; }); } }
  function final(l, por) {
    const g = l[0], yo = O().id, solo = !g || l[1] && l[1][1] === g[1] && l[1][2] === g[2];
    fin.querySelector('h2').textContent = por === 'corte' ? 'Duelo terminado' : solo ? '¡Empate!' : g[0] === yo ? '¡Ganaste!' : 'Ganó ' + nombre(g[0]);
    fin.querySelector('table').innerHTML = '<tr><th></th><th>puntos</th><th>caídas</th></tr>' + l.map((q, i) => '<tr' + (q[0] === yo ? ' class="yo"' : '') + '><td>' + (i + 1) + '. ' + esc(nombre(q[0])) + '</td><td>' + (q[1] | 0) + '</td><td>' + (q[2] | 0) + '</td></tr>').join('');
    fin.style.display = ''; C.sfx.blip(g && g[0] === yo ? 784 : 330, 0.5, 0.2);
  }
  const empezar = () => { if (!O().otros.size) return C.showMsg('HACEN FALTA DOS EN LA SALA', 2.5); if (!D) di({ t: 'duelo', on: true }); };
  function menu(cerrar) { // los renglones que suma a la página de la sala
    if (!D) return [['Empezar un duelo', O().otros.size ? 'todos contra todos' : 'hacen falta dos', () => { cerrar(); empezar(); }]];
    return [on ? ['Salir del duelo', '', () => { cerrar(); salir(); }] : ['Entrar al duelo', '', () => { cerrar(); setTimeout(entrar, 50); }], ['Terminar el duelo', 'para todos', () => { cerrar(); di({ t: 'duelo', on: false }); }]];
  }
  const cartel = () => !D ? '' : on ? '⚔️ ' + mmss(D.fin - Math.max(ahora(), D.ini)) + ' · ' + ((mio() || [])[1] | 0) + ' de ' + D.meta : '⚔️ Hay un duelo · ' + mmss(D.fin - ahora());
  function cada() { // 4 veces por segundo, aunque el juego esté en pausa
    const O1 = O(); if (!O1) return; const jugando = C.state === 'play' && !C.modal && !C.paused && !C.mapaAbierto;
    boton.style.display = jugando && O1.estado === 'adentro' && O1.otros.size && !D && !(fin.style.display !== 'none') ? '' : 'none';
    if (D && !on && pend && C.state === 'play') { pend = false; if (puedo()) entrar(); }
    const f = document.getElementById('o-ficha'), t = cartel(); if (f && t && f.textContent !== t) f.textContent = t;
  }

  window.DUELO = { get on() { return on; }, get datos() { return D; }, get autos() { return autos.map(q => q.c); }, zona, paso, tiro, lance, pegar, alAuto, estalle, onda, volar, herido, renacer, recibir, sala, cortar, fue, auto, menu, cartel, empezar, entrar, salir };
  function boot() {
    C = window.Chipa; P = C.player; X = C.motor;
    const css = document.createElement('style'); css.textContent = `
      body.en-duelo :is(#score, #wanted, #hint, #bondi, #m-hud, #m-prompt, #v-clock, #v-job, #street, #baresand, .v-say) { visibility: hidden !important; }
      body.en-duelo .tc-b.vida { display: none; }
      #d-hud { position: fixed; z-index: 14; top: 12px; right: 14px; width: 190px; pointer-events: none; font: 700 15px/1.25 'Fredoka', system-ui, sans-serif; color: #fff; }
      #d-hud ol, #d-hud ul { list-style: none; margin: 0; padding: 0; } #d-hud ol { background: rgba(14,16,24,.72); border-radius: 12px; padding: 6px 10px; } #d-hud ol li { display: flex; align-items: center; gap: 7px; padding: 2px 0; }
      #d-hud ol i { width: 10px; height: 10px; border-radius: 50%; flex: none; } #d-hud ol span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; } #d-hud .yo span { font-weight: 700; } #d-hud ol b { font-size: 17px; color: #ffd84a; }
      #d-hud ul { margin-top: 8px; text-align: right; font-size: 14px; font-weight: 500; text-shadow: 0 1px 3px #000, 0 0 2px #000; } #d-hud ul b { font-weight: 700; } #d-hud small { opacity: .85; }
      #d-rojo { position: fixed; inset: 0; z-index: 13; pointer-events: none; opacity: 0; background: radial-gradient(ellipse at center, transparent 45%, rgba(220,20,40,.75) 100%); }
      #d-boton { position: fixed; z-index: 62; top: 54px; left: 50%; transform: translateX(-50%); padding: 7px 14px; font: 700 15px/1.2 'Fredoka', system-ui, sans-serif; color: #fff; background: #b8283c; border: 2px solid #fff; border-radius: 999px; cursor: pointer; white-space: nowrap; }
      #d-fin { position: fixed; z-index: 64; top: 50%; left: 50%; transform: translate(-50%, -50%); width: min(400px, calc(100vw - 32px)); max-height: calc(100vh - 24px); overflow: auto; box-sizing: border-box; padding: 16px 20px; border-radius: 16px; background: rgba(20,24,36,.96); border: 3px solid #f0c030; color: #fff; font: 500 17px/1.3 'Fredoka', system-ui, sans-serif; text-align: center; }
      #d-fin h2 { margin: 0 0 8px; font-size: 30px; color: #ffd84a; } #d-fin table { width: 100%; border-collapse: collapse; } #d-fin th { font-size: 13px; opacity: .7; font-weight: 500; } #d-fin td { padding: 5px 4px; border-top: 1px solid rgba(255,255,255,.15); } #d-fin td:first-child { text-align: left; } #d-fin .yo td { font-weight: 700; color: #ffd84a; }
      #d-fin button { font: 700 17px/1.2 'Fredoka', system-ui, sans-serif; margin: 14px 6px 0; padding: 10px 18px; border: 0; border-radius: 12px; cursor: pointer; background: #f0c030; color: #10131c; } #d-fin button + button { background: #3a4258; color: #fff; }
      body.tc-on #d-hud { top: 56px; right: 10px; width: 150px; font-size: 13px; } body.tc-on.en-duelo #minimap { top: auto; bottom: auto; left: 10px; right: auto; top: 176px; }
      body.tc-on #d-boton { top: 176px; left: 58px; transform: none; font-size: 12px; padding: 7px 10px; } @media (max-height: 520px) { body.tc-on #d-boton { top: 137px; left: 152px; } body.tc-on.en-duelo #minimap { top: 56px; } }`; document.head.appendChild(css);
    const div = (id, h) => { const d = document.createElement('div'); d.id = id; d.innerHTML = h; d.style.display = 'none'; document.body.appendChild(d); return d; };
    ui = div('d-hud', '<ol></ol><ul></ul>'); rojo = div('d-rojo', ''); rojo.style.display = ''; fin = div('d-fin', '<h2></h2><table></table><button>Otra vuelta</button><button>Cerrar</button>');
    const [otra, cierra] = fin.querySelectorAll('button'); otra.addEventListener('click', () => { fin.style.display = 'none'; empezar(); }); cierra.addEventListener('click', () => { fin.style.display = 'none'; });
    boton = document.createElement('button'); boton.id = 'd-boton'; boton.textContent = '⚔️ Armar un duelo'; boton.style.display = 'none'; document.body.appendChild(boton); boton.addEventListener('click', () => { boton.blur(); empezar(); });
    setInterval(cada, 250);
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
