// CHIPA CITY — pasear juntos: salas de hasta 8 personas que se ven caminar y manejar, con su nombre.
// Cada navegador sigue simulando su propia ciudad (tránsito, gente, policía, misiones, hora). Por la red va solo dónde está cada jugador.
// Los demás NO entran en C.cars ni en C.peds: viven acá, los dibuja render3d.js con cuadro(), y ni chocan ni reciben tiros.
// Salvo en un duelo (duelo.js): ahí sí se los puede atropellar y balear, y se comparten los autos de la zona.
// El servidor es servidor/salas.js (Cloudflare). Donde no hay servidor, la opción no aparece en el menú.
(function () {
  'use strict';
  // dirección del servidor para el sitio publicado en GitHub Pages, por ejemplo 'chipa-city.CUENTA.workers.dev'. Vacío: allá no hay modo online.
  const PUBLICO = '';
  const HOST = /\.workers\.dev$/.test(location.hostname) || location.port === '8787' ? location.host : PUBLICO;
  const CADA = 100, QUIETO = 1000, ATRASO = 170; // ms: entre avisos en movimiento y quieto; y cuánto atrás se dibuja a los demás, para que se muevan parejo
  const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODIGO = /^[A-HJ-NP-Z2-9]{6}$/, NOMBRE = 'chipacity.nombre.v1';
  const COLORES = ['#40d0ff', '#ffb020', '#7ee04a', '#ff6ac0', '#b48aff', '#ff7a4a', '#40e0b0', '#f0f060'];
  const MUERTO = 1, PARACAIDAS = 2, PAUSA = 4, FRENO = 8;
  const limpio = (s, n) => String(s || '').replace(/[\p{C}<>&"]/gu, '').trim().slice(0, n);
  const giro = d => Math.atan2(Math.sin(d), Math.cos(d));
  const azar = n => { const b = crypto.getRandomValues(new Uint8Array(n)); return Array.from(b, v => LETRAS[v & 31]).join(''); };
  let C = null, ws = null, sala = '', estado = '', yo = 0, max = 8, intento = 0, reloj = 0, capa = null, ficha = null, fallo = false, llegue = false, V3 = null, ultimo = '', tUltimo = 0, antes = 0;
  const otros = new Map(), clave = azar(20), DIB = { autos: [], gente: [] };

  const guardado = () => { try { return limpio(localStorage.getItem(NOMBRE), 16); } catch (e) { return ''; } };
  let nombre = guardado();
  const miNombre = () => nombre || GENTE.elegido.n;
  function pedirNombre() {
    const t = prompt('¿Con qué nombre te ven los demás? (hasta 16 letras)', miNombre()); if (t === null) return false;
    nombre = limpio(t, 16); try { localStorage.setItem(NOMBRE, nombre); } catch (e) { /* sin guardado */ } presentarse(); return true;
  }

  // ================================================================ conexión
  const mandar = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  let dicho = ''; // lo último que se presentó, para avisar si cambia el personaje
  function presentarse() { dicho = GENTE.elegido.id; mandar({ t: 'hola', n: miNombre(), p: dicho }); }
  const link = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('sala', sala); return u.href; };
  function direccion() { const u = new URL(location.href); if (sala) u.searchParams.set('sala', sala); else u.searchParams.delete('sala'); try { history.replaceState(null, '', u); } catch (e) { /* nada */ } }
  const cambio = () => {
    if (ficha) { const t = window.DUELO && DUELO.cartel() ? DUELO.cartel() : estado === 'adentro' ? '👥 Sala ' + sala + ' · ' + (otros.size + 1) + ' de ' + max : sala ? '👥 Conectando…' : fallo ? '👥 Sin conexión' : '👥 Jugar con amigos'; if (ficha.textContent !== t) ficha.textContent = t; }
    if (api.alCambiar) api.alCambiar();
  };
  function entrar(cod) { salir(); sala = cod; intento = 0; fallo = llegue = false; direccion(); conectar(); }
  function conectar() {
    clearTimeout(reloj); estado = intento ? 'reconectando' : 'conectando'; cambio();
    const w = ws = new WebSocket((location.protocol === 'http:' && HOST === location.host ? 'ws://' : 'wss://') + HOST + '/sala/' + sala + '?c=' + clave);
    w.onopen = () => { if (w === ws) { ultimo = ''; presentarse(); } };
    w.onmessage = e => { if (w !== ws) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } recibir(m); };
    w.onclose = e => {
      if (w !== ws) return; ws = null; if (window.DUELO) DUELO.cortar(); vaciar();
      if (e.code === 4001) { terminar(); C.showMsg('LA SALA ESTÁ LLENA', 3); return; }
      if (e.code === 4004) { terminar(); return; }
      if (intento >= (llegue ? 7 : 4)) { fallo = true; terminar(); C.showMsg('NO SE PUDO CONECTAR A LA SALA', 3); return; }
      if (estado === 'adentro') C.showMsg('SE CORTÓ LA CONEXIÓN · RECONECTANDO', 2.5);
      estado = 'reconectando'; cambio(); reloj = setTimeout(conectar, Math.min(20, 2 ** intento++) * 1000);
    };
  }
  function vaciar() { for (const o of otros.values()) o.el.remove(); otros.clear(); DIB.autos.length = DIB.gente.length = 0; }
  function terminar() { clearTimeout(reloj); if (window.DUELO) DUELO.cortar(); const w = ws; ws = null; if (w) w.close(1000); vaciar(); sala = estado = ''; direccion(); cambio(); }
  function salir() { if (sala) terminar(); }

  function sumar(m) {
    const j = GENTE.JUGADORES.find(q => q.id === m.p) || GENTE.JUGADORES[0]; let o = otros.get(m.id);
    if (!o) {
      o = { id: m.id, color: COLORES[(m.id - 1) % 8], q: [], des: null, x: 0, y: 0, z: 0, listo: false, ped: { x: 0, y: 0, z: 0, a: 0, vx: 0, vy: 0, anim: 0, dead: false }, auto: null, el: document.createElement('div') };
      o.el.className = 'o-nombre'; o.el.style.color = o.color; capa.appendChild(o.el); otros.set(m.id, o);
    }
    o.n = limpio(m.n, 16) || 'Vecino'; o.ped.spr = { o: j.o }; return o;
  }
  function recibir(m) {
    if (window.DUELO && DUELO.recibir(m)) return;
    if (m.t === 'vos') { yo = m.id; max = m.max; intento = 0; estado = 'adentro'; llegue = true; vaciar(); separar = m.otros.length > 0; for (const q of m.otros) sumar(q); C.showMsg(m.otros.length ? 'ENTRASTE A LA SALA · SON ' + (m.otros.length + 1) : 'SALA LISTA · PASÁ EL LINK', 3); if (window.DUELO) DUELO.sala(m.duelo); cambio(); }
    else if (m.t === 'hola') { const nuevo = !otros.has(m.id), o = sumar(m); if (nuevo) C.showMsg('ENTRÓ ' + o.n.toUpperCase(), 2); cambio(); }
    else if (m.t === 'chau') { const o = otros.get(m.id); if (!o) return; if (window.DUELO) DUELO.fue(o); o.el.remove(); otros.delete(m.id); C.showMsg('SE FUE ' + o.n.toUpperCase(), 2); cambio(); }
    else if (m.t === 'e') {
      const o = otros.get(m.id); if (!o || ![m.s, m.x, m.y, m.z, m.a].every(Number.isFinite)) return;
      // el reloj del otro contra el mío: vale el aviso que llegó más rápido, y se corrige de a poco si la red cambia
      const d = performance.now() - m.s; o.des = o.des === null || d < o.des || d > o.des + 3000 ? d : o.des + (d - o.des) * 0.004;
      const u = o.q[o.q.length - 1]; if (u && m.s <= u.s) { if (u.s - m.s < 3000) return; o.q.length = 0; }
      o.visto = performance.now(); o.q.push(m); if (o.q.length > 30) o.q.shift();
    }
  }

  // ================================================================ lo que se manda: un aviso cada 100 ms, o uno por segundo si no cambia nada
  function avisar() {
    if (estado !== 'adentro' || !ws || ws.readyState !== 1 || ws.bufferedAmount > 4000) return;
    if (dicho !== GENTE.elegido.id) presentarse();
    const P = C.player, v = P.car || P.bus, q = v || P, k = (P.dead ? MUERTO : 0) | (P.para ? PARACAIDAS : 0) | (C.paused || C.modal || document.hidden ? PAUSA : 0) | (v && v.brake ? FRENO : 0), r1 = n => Math.round(n * 10) / 10;
    const m = { x: r1(q.x), y: r1(q.y), z: r1(q.z || 0), a: Math.round(q.a * 100) / 100, k };
    if (v) m.v = { t: v.type, c: v.color, d: v.color2, ...(v.isBus ? { l: String(v.line), r: String(v.ramal || ''), i: v.dir } : {}), ...(v.k !== undefined ? { k: v.k } : {}) };
    if (window.DUELO && DUELO.on) m.w = P.weapon;
    const s = JSON.stringify(m), t = performance.now(); if (s === ultimo && t - tUltimo < QUIETO) return;
    ultimo = s; tUltimo = t; mandar({ t: 'e', s: Math.round(t), ...m });
  }

  // ================================================================ lo que se ve
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
  function vestirAuto(o, v) { // arma (o reusa) el vehículo de otro jugador
    const id = v.t + v.c + v.d + v.l + v.r + v.i; if (o.auto && o.auto.idv === id) return o.auto;
    const T = Object.hasOwn(C.VTYPE, v.t) ? C.VTYPE[v.t] : null, tipo = T ? v.t : 'sedan', f = T || C.VTYPE.sedan, F = VEHICULOS.FICHAS[tipo] || {};
    const c = { idv: id, type: tipo, color: hex(v.c, '#9aa0a8'), color2: hex(v.d, '#e9eaea'), w: f.w, l: f.l, maxv: f.maxv, x: 0, y: 0, z: 0, a: 0, vx: 0, vy: 0, vf: 0, hp: 100, burn: 0, mode: F.agua ? 'agua' : 'ai', agua: !!F.agua, fly: tipo === 'avion' || tipo === 'jet', gas: 1, ropa: o.ped.spr.o.shirt };
    if (tipo === 'bus') { const b = C.cars.find(q => q.isBus && String(q.line) === v.l && String(q.ramal || '') === v.r) || C.cars.find(q => q.isBus); if (b) Object.assign(c, { isBus: true, line: b.line, ramal: b.ramal, dir: v.i === 'REGRESO' ? 'REGRESO' : 'IDA' }); }
    return o.auto = c;
  }
  function mover(o, t, dt) {
    const q = o.q; o.listo = q.length > 0; if (!o.listo) return;
    const ts = t - o.des - ATRASO; while (q.length > 2 && q[1].s <= ts) q.shift();
    const A = q[0], B = q[1] || A; let x = A.x, y = A.y, z = A.z, a = A.a, E = A;
    if (B !== A) {
      if (Math.hypot(B.x - A.x, B.y - A.y) > 260 || !!A.v !== !!B.v) { if (ts >= B.s) E = B; x = E.x; y = E.y; z = E.z; a = E.a; } // se teletransportó, subió o bajó: sin deslizarse
      else {
        const d0 = Math.max(A.s, B.s - 250), k = Math.max(0, Math.min((ts - d0) / (B.s - d0), 1 + 200 / (B.s - d0))); // si estuvo quieto, arranca recién cerca del aviso nuevo; si se atrasa la red, sigue de largo un poquito
        x += (B.x - A.x) * k; y += (B.y - A.y) * k; z = Math.max(0, z + (B.z - A.z) * k); a += giro(B.a - A.a) * k; if (ts >= B.s) E = B;
      }
    }
    o.e = E; const c = E.v ? E.v.k !== undefined && window.DUELO && DUELO.auto(o, E.v.k) || vestirAuto(o, E.v) : o.ped, sal = o.c !== c || Math.hypot(x - o.x, y - o.y) > 200; o.c = c;
    const vx = sal || !dt ? 0 : (x - o.x) / dt, vy = sal || !dt ? 0 : (y - o.y) / dt, s = Math.min(1, dt * 12);
    c.vx = sal ? 0 : c.vx + (vx - c.vx) * s; c.vy = sal ? 0 : c.vy + (vy - c.vy) * s; o.x = c.x = x; o.y = c.y = y; o.z = c.z = z; c.a = a;
    if (E.v) { c.vf = c.vx * Math.cos(a) + c.vy * Math.sin(a); c.brake = !!(E.k & FRENO); if (c.k === undefined) c.wreck = !!(E.k & MUERTO); if (c.agua) c.palada = ((c.palada || 0) + dt * Math.min(1, Math.abs(c.vf) / 60)) % 1; }
    else { const v = Math.hypot(vx, vy); if (v > 4) c.anim += v * dt * 0.22; c.dead = !!(E.k & MUERTO); if (E.w !== undefined) c.weapon = E.w; if (E.k & PARACAIDAS) { c.para = c.para || { ab: 0 }; c.para.ab += dt; } else c.para = null; }
  }
  function carteles() {
    const r = window.__game.R3, ver = r && V3 && !C.modal && !C.paused && !C.mapaAbierto; capa.style.display = ver ? '' : 'none'; if (!ver) return;
    for (const o of otros.values()) {
      let ok = o.listo; if (ok) { V3.set(o.x, -o.y, o.z + (o.c === o.ped ? 17 : o.c.l > 40 ? 24 : 15)).project(r.camera); ok = V3.z < 1 && Math.abs(V3.x) < 1.05 && Math.abs(V3.y) < 1.05; }
      o.el.style.display = ok ? '' : 'none'; if (!ok) continue;
      const lejos = performance.now() - o.visto > 5000, t = o.n + (lejos ? ' · sin señal' : o.e.k & PAUSA ? ' · en pausa' : ''); if (o.el.textContent !== t) o.el.textContent = t;
      o.el.style.opacity = lejos ? 0.5 : 1; o.el.style.transform = 'translate(' + ((V3.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - V3.y) / 2 * innerHeight).toFixed(1) + 'px) translate(-50%,-100%)';
    }
  }
  function cuadro(t) { // la llama render3d.js antes de dibujar
    if (!otros.size) return null;
    const dt = Math.min(0.1, Math.max(0, (t - antes) / 1000)); antes = t; DIB.autos.length = DIB.gente.length = 0;
    for (const o of otros.values()) { mover(o, t, dt); if (o.listo && !(o.c.remoto && DUELO.on)) (o.c === o.ped ? DIB.gente : DIB.autos).push(o.c); }
    if (separar && C.state === 'play' && !(window.DUELO && DUELO.on)) correrse();
    return DIB;
  }

  // todos empiezan en la misma baldosa de la plaza: el que llega y queda encima de otro se corre un poco
  let separar = false;
  const libre = (x, y) => C.tileAtPx(x, y) !== C.T.WATER && [-4, 0, 4].every(i => [-4, 0, 4].every(j => !C.solidPx(x + i, y + j)));
  function correrse() {
    const P = C.player, l = [...otros.values()]; if (l.some(o => !o.listo)) return; separar = false;
    if (P.car || P.bus || P.para || P.dead || P.z > 1 || C.missions && C.missions.active) return;
    const lejos = (x, y) => l.every(o => Math.hypot(o.x - x, o.y - y) > 13); if (lejos(P.x, P.y)) return;
    for (let r = 16; r < 60; r += 8) for (let k = 0; k < 8; k++) { const x = P.x + Math.cos(k * Math.PI / 4) * r, y = P.y + Math.sin(k * Math.PI / 4) * r; if (libre(x, y) && lejos(x, y)) return C.teleport(x, y); }
  }

  // ================================================================ menú
  function irCon(o) {
    const P = C.player;
    if (C.missions && C.missions.active) return C.showMsg('TERMINÁ LA MISIÓN PRIMERO', 2);
    if (P.dead || P.car || P.bus || P.para) return C.showMsg('BAJATE PRIMERO', 2);
    if (!o.listo) return C.showMsg('TODAVÍA NO SE SABE DÓNDE ESTÁ', 2);
    if (o.z < 3) for (let r = 24; r < 90; r += 12) for (let k = 0; k < 12; k++) { const x = o.x + Math.cos(k * Math.PI / 6) * r, y = o.y + Math.sin(k * Math.PI / 6) * r; if (!libre(x, y)) continue; P.z = 0; P.onBridge = P.arriba = false; C.teleport(x, y); return C.showMsg('ESTÁS CON ' + o.n.toUpperCase(), 2); }
    C.showMsg('AHÍ NO SE PUEDE LLEGAR · PROBÁ EN UN RATO', 2.5);
  }
  async function compartir() {
    const url = link();
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'Chipa City', text: 'Vení a pasear por Chipa City', url }); return; } await navigator.clipboard.writeText(url); C.showMsg('LINK COPIADO · MANDÁSELO A TUS AMIGOS', 2.5); }
    catch (e) { if (e.name !== 'AbortError') prompt('Copiá este link y mandáselo a tus amigos:', url); }
  }
  function pagina(volver, dibujar, cerrar) {
    const V = ['Volver', '', volver], yoSoy = ['Mi nombre', limpio(miNombre(), 16), () => { pedirNombre(); dibujar(); }];
    if (!sala) return ['Jugar con amigos', [['Crear una sala', 'hasta 8 personas', () => { if (!nombre && !pedirNombre()) return; entrar(azar(6)); dibujar(); }],
      ['Entrar con un código', '', () => { const t = prompt('Código de la sala:'); if (t === null) return; const c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (CODIGO.test(c)) { entrar(c); cerrar(); } else { cerrar(); C.showMsg('ESE CÓDIGO NO ES VÁLIDO', 2); } }], yoSoy, V],
      (fallo ? '<p><b>No se pudo conectar.</b> Puede ser la red, sobre todo la de un trabajo o una escuela. Probá con los datos del celular.</p>' : '') + '<p>Paseen juntos por la ciudad: se ven caminar y manejar, con el nombre arriba.</p><p>El tránsito, la policía y las misiones son de cada uno.</p><p>Con dos o más en la sala se puede armar un <b>duelo</b>: todos contra todos, con armas, en la zona de la plaza.</p>'];
    return ['Sala ' + sala, [...(window.DUELO && estado === 'adentro' ? DUELO.menu(cerrar) : []), ['Invitar', 'pasar el link', () => { cerrar(); compartir(); }], ...(window.DUELO && DUELO.on ? [] : [...otros.values()]).map(o => ['Ir con ' + o.n, 'aparecer al lado', () => { cerrar(); irCon(o); }]), yoSoy, ['Salir de la sala', '', () => { salir(); dibujar(); }], V],
      estado === 'adentro' ? '<p>' + (otros.size ? 'Son <b>' + (otros.size + 1) + '</b> de ' + max + '.' : 'Todavía no entró nadie más.') + '</p><p>Para entrar desde otro aparato: abrir el link de Invitar, o tocar Jugar con amigos → Entrar con un código y escribir <b>' + sala + '</b>.</p>' : '<p>' + (estado === 'conectando' ? 'Conectando…' : 'Se cortó. Probando de nuevo…') + '</p>'];
  }

  const api = window.ONLINE = {
    get disponible() { return !!HOST; }, get sala() { return sala; }, get estado() { return estado; }, get id() { return yo; }, get link() { return sala ? link() : ''; },
    entrar, salir, cuadro, pagina, irCon, otros, mandar, cambio, alCambiar: null,
    lista: () => { const l = []; for (const o of otros.values()) if (o.listo) l.push(o); return l; },
  };
  function boot() {
    C = window.Chipa; if (!HOST) return; V3 = window.THREE ? new THREE.Vector3() : null;
    const css = document.createElement('style'); css.textContent = '#online { position: fixed; inset: 0; z-index: 15; pointer-events: none; overflow: hidden; } .o-nombre { position: absolute; left: 0; top: 0; white-space: nowrap; font: 700 15px/1.2 \'Fredoka\', system-ui, sans-serif; -webkit-text-stroke: 4px #10131c; paint-order: stroke fill; }'
      + '#o-ficha { position: fixed; z-index: 62; top: 12px; left: 50%; transform: translateX(-50%); padding: 7px 14px; font: 700 15px/1.2 \'Fredoka\', system-ui, sans-serif; color: #fff; background: rgba(27,32,48,.88); border: 2px solid #f0c030; border-radius: 999px; cursor: pointer; white-space: nowrap; }'
      + 'body.tc-on #o-ficha { top: 140px; left: 58px; transform: none; font-size: 12px; padding: 7px 10px; } @media (max-height: 520px) { body.tc-on #o-ficha { top: 101px; left: 152px; } }'
      + '#o-jugar { font: 700 clamp(16px, 2.2vw, 22px)/1.2 \'Fredoka\', system-ui, sans-serif; color: #10131c; background: #f0c030; border: 0; border-radius: 14px; padding: 12px 24px; cursor: pointer; }'; document.head.appendChild(css);
    ficha = document.createElement('button'); ficha.id = 'o-ficha'; ficha.style.display = 'none'; document.body.appendChild(ficha); cambio();
    ficha.addEventListener('click', () => { ficha.blur(); C.menu.abrir('online'); });
    setInterval(() => { ficha.style.display = C.state === 'play' && !C.modal && !C.paused && !C.mapaAbierto ? '' : 'none'; }, 200);
    capa = document.createElement('div'); capa.id = 'online'; document.body.appendChild(capa);
    setInterval(avisar, CADA); (function raf() { if (otros.size) carteles(); requestAnimationFrame(raf); })();
    const inv = (new URL(location.href).searchParams.get('sala') || '').toUpperCase(); const s = document.querySelector('#title .sub');
    if (!CODIGO.test(inv)) { // desde la portada, directo a armar la sala
      const b = document.createElement('button'); b.id = 'o-jugar'; b.textContent = '👥 JUGAR CON AMIGOS'; s.after(b);
      b.addEventListener('click', () => { b.remove(); setTimeout(() => C.menu.abrir('online'), 0); }); // el clic sigue hasta #title, que arranca el juego
      return;
    }
     if (s) s.textContent = 'Te esperan en la sala ' + inv;
    const t = setInterval(() => { if (C.state !== 'play') return; clearInterval(t); entrar(inv); if (!nombre) setTimeout(() => { if (sala) C.showMsg('PONETE UN NOMBRE: ESC → JUGAR CON AMIGOS', 4); }, 6000); }, 200);
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
