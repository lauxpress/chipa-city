// CHIPA CITY — lobizones. En las afueras hay paisanos solos, parados lejos de las casas; quien se les acerca los ve convertirse.
// Son duros: 2400 de vida, se reponen si los dejan tranquilos y atacan a los saltos (se agachan antes: ahí hay que correrse de costado).
// Usan la base de los monstruos de game.js (p.monstruo, p.ia, p.resiste); el cuerpo es `bestia: true` en gente.js.
//   Chipa.lobizones   { lista, VIDA }: cada uno con su puesto (x, y), su peatón (p) y lo que está haciendo (fase)
(function () {
  'use strict';
  const VIDA = 2400, GOLPE = 200, PREMIO = 5000, VUELVE = 24 * 60; // vida · explosión o atropello · plata · segundos hasta que aparece otro en ese puesto (un día de juego)
  // puestos: campo abierto, al costado de una ruta o de un camino de tierra (lat, lon)
  const PUESTOS = [
    [-27.41674, -58.71482], [-27.41907, -58.68740], [-27.43515, -58.65047], [-27.42541, -58.75928], // Ruta 12 y el camino del norte
    [-27.46050, -58.72338], [-27.48166, -58.71455], // camino a Santa Ana y Ruta 5
    [-27.50139, -58.71986], [-27.51947, -58.72232], [-27.51355, -58.69359], [-27.50739, -58.67623], [-27.51526, -58.66152], [-27.52723, -58.67098], [-27.53761, -58.68644], // los caminos del sudeste
    [-27.52901, -58.76422], [-27.50230, -58.76610], [-27.53537, -58.82419], [-27.54201, -58.81326], [-27.46239, -58.76648], // el sur y las afueras
  ];
  const PAISANOS = [
    { skin: '#c08a60', hair: '#2a1a10', shirt: '#e8e0cc', pants: '#3a3a44', cuerpo: 'flaco', arriba: 'camisa', abajo: 'bombacha', botas: true, gorro: 'sombrero', colGorro: '#2a2420', extras: ['panuelito', 'bigote'], colPanuelo: '#a02020' },
    { skin: '#a87850', hair: '#1a1a1a', shirt: '#6a2a2a', pants: '#4a4034', cuerpo: 'alto', arriba: 'poncho', tela2: '#1a1a22', abajo: 'bombacha', botas: true, gorro: 'boina', colGorro: '#22242e', extras: ['barba'] },
    { skin: '#8a5a3a', hair: '#1a1a1a', shirt: '#4a6a8a', pants: '#5a5040', cuerpo: 'medio', arriba: 'camisa', abajo: 'bombacha', botas: true, pelo: 'revuelto', extras: ['panuelito', 'barba'], colPanuelo: '#1a1a22' },
    { skin: '#d8a878', hair: '#a8a8a8', shirt: '#c8b890', pants: '#2a2a30', cuerpo: 'flaco', arriba: 'chaleco', chaleco: '#3a2a20', abajo: 'pantalon', gorro: 'sombrero', colGorro: '#8a7048', extras: ['barba'] },
  ];
  const PELAJE = ['#3a2c24', '#2a2a30', '#4a3626', '#56504a'];
  const AVISO = ['Siga viaje, patrón… hágame caso.', 'No se me arrime, chamigo.', 'Somos siete hermanos. Yo soy el último.', '¿Qué hace por acá tan solo?', 'Váyase. Hoy no ando bien.'], CAMBIO = ['¡Le dije que no se arrimara!', '¡Ya es tarde, chamigo!', 'Séptimo… hijo… varón…', '¡Corra!'];
  function boot() {
    const C = window.Chipa; if (!C || C.lobizones) return;
    const P = C.player, X = C.motor, T = C.T, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const look = o => C.pedSprites(o), rumbo = a => Math.atan2(Math.sin(a), Math.cos(a));
    const quien = () => P.car || P.bus || P, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const enMision = () => !!(C.missions && C.missions.active) || !!(C.zombies && C.zombies.activa);
    const alcanzable = () => !P.dead && !P.para && (quien().z || 0) < 14; // ni en avión, ni en paracaídas, ni arriba de un puente
    const libre = (x, y) => [[0, 0], [5, 5], [-5, 5], [5, -5], [-5, -5]].every(([a, b]) => !C.solidPx(x + a, y + b)) && C.tileAtPx(x, y) !== T.ROAD;
    const lugar = (x, y) => { for (let r = 0; r < 20; r++) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = [x + Math.cos(a) * r * 12, y + Math.sin(a) * r * 12]; if (libre(...q)) return q; } return null; };
    const lista = []; PUESTOS.forEach(([la, lo], i) => { const q = lugar(...C.ll2px(la, lo)); if (q) lista.push({ i, x: q[0], y: q[1], p: null, fase: 'paisano', t: 0, hp: VIDA, espera: 0 }); });
    const L3 = window.LUGARES3D; if (L3 && L3.clear) for (const l of lista) L3.clear.push([l.x / 12 - 0.5, l.y / 12 - 0.5, 13]); // un claro sin árboles, para que se lo vea desde el camino
    const ropa = lista.map(l => { const o = PAISANOS[l.i % 4], pelo = PELAJE[l.i % 4]; return { h: look(o), b: look({ bestia: true, cuerpo: 'bestia', skin: pelo, hair: pelo, shirt: pelo, pants: o.pants, arriba: 'nada', abajo: 'short', descalzo: true, pelo: 'melena', ojos: '#ff3018', blanco: '#ffd040' }) }; });

    // ---------------------------------------------------------------- sonidos
    const gruñe = l => X.sfxAt(l.p.x, l.p.y, v => { C.sfx.burst(0.45, 0.5 * v, 260); C.sfx.blip(58, 0.3, 0.12 * v); });
    const aulla = l => { const x = l.p.x, y = l.p.y; X.sfxAt(x, y, v => { C.sfx.blip(210, 0.5, 0.1 * v); setTimeout(() => C.sfx.blip(400, 0.9, 0.09 * v), 420); setTimeout(() => C.sfx.blip(330, 0.7, 0.05 * v), 1250); }); };
    const polvo = (p, n) => { if (window.ARMAS) window.ARMAS.polvo(p.x, p.y, 1, n, 5); };

    // ---------------------------------------------------------------- persona ↔ bestia
    const pone = (l, fase, t) => { l.fase = fase; l.t = t; };
    function nace(l) {
      const p = l.p = C.makePed(l.x, l.y, PAISANOS[l.i % 4]); p.spr = ropa[l.i].h; p.a = rnd(-3, 3); p.vx = p.vy = 0; p.monstruo = true; p.radio = 9; p.lobizon = l; l.hp = VIDA; l.aviso = false; l.sigue = l.sinVer = l.daño = 0; l.herido = -9; l.firme = l.pausa = 0; pone(l, 'paisano', rnd(2, 5));
      p.ia = (q, dt) => paso(l, q, dt); p.resiste = (d, bala) => golpe(l, d, bala);
    }
    function cambia(l) {
      const p = l.p; pone(l, 'cambia', 2.2); p.vx = p.vy = 0; C.vida.say(p, pick(CAMBIO), 1.6); aulla(l); X.temblor(0.25);
      for (const q of C.peds) if (!q.dead && !q.cop && !q.mission && !q.monstruo && dist(q, p) < 260) { q.state = 'flee'; q.flee = 6; q.fx = p.x; q.fy = p.y; q.t = 0; }
    }
    function persona(l) { const p = l.p; p.spr = ropa[l.i].h; p.escala = 1; p.inclina = 0; p.garras = 0; p.vx = p.vy = 0; l.hp = VIDA; l.aviso = false; l.sinVer = 0; polvo(p, 10); pone(l, 'paisano', 3); }
    function golpe(l, d, bala) { // true: aguantó
      const p = l.p, ahora = X.simT; if (l.hp <= 0) return false;
      if (l.fase === 'paisano') { if (enMision()) return true; cambia(l); return true; } // el que le tira a la persona la despierta
      if (!bala) { if (ahora < l.pausa) return true; l.pausa = ahora + 0.6; d = GOLPE; } // explosiones y atropellos: avisan en cada paso
      if (l.fase === 'cambia') d *= 0.4;
      l.hp -= d; l.herido = ahora; l.daño += d;
      if (l.hp <= 0) { muere(l); return false; }
      if (!bala || l.daño > 330 && ahora > l.firme) { l.daño = 0; l.firme = ahora + 3; /* que ni la ametralladora lo tenga siempre doblado */ if (l.fase !== 'cambia') { pone(l, 'aturdido', bala ? 0.7 : 1); p.garras = 0; gruñe(l); } // se dobla un momento: es el respiro para recargar o correr
        if (!bala) { const o = P.car && dist(P.car, p) < 40 ? P.car : null; if (o) { const v = Math.hypot(o.vx, o.vy); C.damageCar(o, clamp(v * 0.07, 4, 16)); o.vx *= 0.45; o.vy *= 0.45; } } }
      return true;
    }
    function muere(l) { // al morir vuelve a ser el paisano que era
      const p = l.p; p.spr = ropa[l.i].h; p.escala = 1; p.inclina = 0; p.garras = 0; p.vx = p.vy = 0; polvo(p, 22); aulla(l); l.espera = X.simT + VUELVE; pone(l, 'muerto', 0);
      const S = C.vida.S; S.lobizones = (S.lobizones || 0) + 1; C.vida.save(); P.score += PREMIO;
      C.vida.card('LOBIZÓN · +$' + PREMIO.toLocaleString('es-AR'), S.lobizones === 1 ? 'Volteaste a un lobizón' : 'Van ' + S.lobizones + ' lobizones', 'Era un paisano nomás. En el campo dicen que el séptimo hijo varón no tiene la culpa.', 7);
    }

    // ---------------------------------------------------------------- moverse: derecho al rumbo y, si hay algo sólido, por el costado que quede libre
    function anda(l, p, a, vel, dt) {
      for (const g of [0, 0.5, 1, 1.5, 2.1]) for (const s of g ? [l.lado || 1, -(l.lado || 1)] : [1]) {
        const b = a + g * s, ux = Math.cos(b), uy = Math.sin(b); if (C.solidPx(p.x + ux * 7, p.y + uy * 7) || C.solidPx(p.x + ux * vel * dt, p.y + uy * vel * dt)) continue;
        if (g) l.lado = s; p.a += clamp(rumbo(b - p.a), -9 * dt, 9 * dt); p.vx = ux * vel; p.vy = uy * vel; p.x += p.vx * dt; p.y += p.vy * dt; p.anim += vel * dt * 0.15; return true;
      }
      p.vx = p.vy = 0; return false;
    }
    const mira = (p, o, dt) => { p.a += clamp(rumbo(Math.atan2(o.y - p.y, o.x - p.x) - p.a), -7 * dt, 7 * dt); };
    function muerde(l, p) { // el zarpazo del salto
      const c = P.car || P.bus; l.pego = true; gruñe(l); X.temblor(0.3);
      if (c) { const a = Math.atan2(c.y - p.y, c.x - p.x); C.damageCar(c, 13); if (c.mode === 'phys') { c.vx += Math.cos(a) * 35; c.vy += Math.sin(a) * 35; } C.sfx.burst(0.2, 0.5, 1500); } else X.herir(24);
    }
    function paso(l, p, dt) {
      const o = quien(), d = dist(p, o), auto = o !== P, toca = auto ? o.l / 2 + 6 : 11; l.t -= dt; l.daño = Math.max(0, l.daño - 60 * dt);
      if (l.fase === 'paisano') {
        p.vx = p.vy = 0; const lejos = Math.hypot(l.x - p.x, l.y - p.y);
        if (alcanzable() && !enMision()) {
          if (d < 190 && !l.aviso) { l.aviso = true; C.vida.say(p, pick(AVISO), 3); }
          if (d < (auto ? 125 : 85)) { cambia(l); return; }
          if (d < 190) { mira(p, o, dt); return; }
        }
        if (lejos > 45) anda(l, p, Math.atan2(l.y - p.y, l.x - p.x), 14, dt); // camina de a ratos alrededor de su puesto
        else if (l.t < -3) { l.t = rnd(3, 8); l.va = rnd(-3.1, 3.1); } else if (l.t < 0 && l.va !== undefined) anda(l, p, l.va, 12, dt);
        return;
      }
      if (l.fase === 'cambia') { // tiembla, crece y se le va la ropa
        const k = 1 - Math.max(0, l.t) / 2.2; p.a += Math.sin(l.t * 60) * 0.06; p.escala = k < 0.55 ? 1 + k * 0.25 : 0.8 + (k - 0.55) * 0.44; p.inclina = k * 0.3; p.garras = k > 0.75 ? 1 : 0;
        if (k >= 0.55 && p.spr !== ropa[l.i].b) { p.spr = ropa[l.i].b; polvo(p, 26); gruñe(l); X.temblor(0.35); }
        if (l.t <= 0) { p.escala = 1; p.garras = 0; C.showMsg('¡ES EL LOBIZÓN!', 2); pone(l, 'acecha', 0.8); l.giro = Math.random() < 0.5 ? 1 : -1; } return;
      }
      if (X.simT - l.herido > 8) l.hp = Math.min(VIDA, l.hp + 40 * dt); // si lo dejan, se repone
      l.sinVer = !alcanzable() || d > 620 || enMision() ? l.sinVer + dt : 0;
      if (l.sinVer > (enMision() ? 0 : 4)) { persona(l); return; }
      p.inclina += ((l.fase === 'salta' ? 0.75 : l.fase === 'agacha' ? 0.6 : 0.3) - p.inclina) * Math.min(1, dt * 10); p.z = 0;
      if (!alcanzable()) { p.vx = p.vy = 0; return; }
      if (l.fase === 'aturdido') { p.vx = p.vy = 0; p.a += Math.sin(l.t * 30) * 0.03; if (l.t <= 0) pone(l, 'acecha', rnd(0.2, 0.6)); return; }
      if (l.fase === 'agacha') { mira(p, o, dt); p.vx = p.vy = 0; p.garras = 1; if (l.t <= 0) { l.a = Math.atan2(o.y + (auto ? o.vy : 0) * 0.25 - p.y, o.x + (auto ? o.vx : 0) * 0.25 - p.x); p.a = l.a; l.pego = false; l.dura = clamp((d + 22) / 250, 0.2, 0.55); pone(l, 'salta', l.dura); gruñe(l); } return; }
      if (l.fase === 'salta') { // va derecho: si te corriste, pasa de largo
        const v = 250, x = p.x + Math.cos(l.a) * v * dt, y = p.y + Math.sin(l.a) * v * dt; p.vx = Math.cos(l.a) * v; p.vy = Math.sin(l.a) * v; p.salto = Math.sin(Math.PI * clamp(1 - l.t / l.dura, 0, 1)) * 7;
        if (C.solidPx(x, y)) l.t = 0; else { p.x = x; p.y = y; } if (!l.pego && dist(p, o) < toca) { muerde(l, p); l.t = Math.min(l.t, 0.05); }
        if (l.t <= 0) { p.salto = 0; p.garras = 0; polvo(p, 8); pone(l, 'repone', l.pego ? 0.9 : 0.75); } return;
      }
      if (l.fase === 'repone') { p.vx = p.vy = 0; if (l.t <= 0) { l.giro = Math.random() < 0.5 ? 1 : -1; pone(l, 'acecha', rnd(0.7, 1.6)); } return; }
      // acecha: se acerca más rápido que alguien corriendo, da vueltas y salta
      const a = Math.atan2(o.y - p.y, o.x - p.x), cerca = d < 105 + (auto ? 30 : 0);
      if (cerca && l.t <= 0) { pone(l, 'agacha', 0.42); return; }
      if (cerca) { anda(l, p, a + l.giro * (d < 60 ? 1.9 : 1.35), 74, dt); return; }
      anda(l, p, a, auto ? 135 : 98, dt);
    }

    // ---------------------------------------------------------------- aparecer y desaparecer
    let revisa = 0;
    C.hooks.update.push(dt => {
      if ((revisa -= dt) > 0) return; revisa = 0.4; const o = quien();
      for (const l of lista) {
        const vivo = l.p && C.peds.includes(l.p); if (l.p && !vivo) l.p = null; // el juego saca a quien quedó lejos
        if (vivo) { if (enMision() && l.fase === 'paisano' && !X.visible(l.p.x, l.p.y, 40)) { C.peds.splice(C.peds.indexOf(l.p), 1); l.p = null; } continue; }
        if (X.simT < l.espera || enMision() || Math.hypot(l.x - o.x, l.y - o.y) > 850 || (o.z || 0) > 60 || X.visible(l.x, l.y, 30)) continue; // nunca aparece delante de los ojos
        nace(l);
      }
    });

    // ---------------------------------------------------------------- la vida, arriba de la cabeza
    const css = document.createElement('style'); css.textContent = `.lobi { position: fixed; display: none; transform: translate(-50%, -100%); width: 104px; text-align: center; pointer-events: none; z-index: 4; color: #fff; font: 800 11px/1.3 system-ui, sans-serif; letter-spacing: 1px; text-shadow: 0 1px 3px #000, 0 0 2px #000; }
      .lobi i { display: block; height: 7px; border-radius: 4px; background: rgba(12,10,16,.8); border: 1px solid rgba(255,255,255,.55); overflow: hidden; } .lobi i b { display: block; height: 100%; background: linear-gradient(90deg, #a01818, #ff5030); }`; document.head.appendChild(css);
    const barras = [], V = window.THREE ? new window.THREE.Vector3() : null;
    function cartel() {
      requestAnimationFrame(cartel); const R3 = window.__game && window.__game.R3; let n = 0;
      if (R3 && V && !C.modal && C.state === 'play') for (const l of lista) {
        if (!l.p || l.p.dead || l.fase === 'paisano' || l.fase === 'cambia') continue;
        V.set(l.p.x, -l.p.y, (l.p.z || 0) + (l.p.salto || 0) + 23).project(R3.camera); if (V.z > 1 || Math.abs(V.x) > 1 || Math.abs(V.y) > 1) continue;
        let e = barras[n]; if (!e) { e = barras[n] = document.createElement('div'); e.className = 'lobi'; e.innerHTML = 'LOBIZÓN<i><b></b></i>'; document.body.appendChild(e); }
        e.style.display = 'block'; e.style.left = (V.x + 1) / 2 * innerWidth + 'px'; e.style.top = (1 - V.y) / 2 * innerHeight + 'px'; e.querySelector('b').style.width = Math.max(0, l.hp / VIDA * 100) + '%'; n++;
      }
      for (; n < barras.length; n++) barras[n].style.display = 'none';
    }
    cartel();
    const VH = window.VEHICULOS, rojo = window.THREE && new window.THREE.Color('#ff3018'); // de noche le brillan los ojos
    const leña = window.THREE && ['#4a3222', '#1c1816', '#8a8680'].map(c => new window.THREE.Color(c)), fuego = window.THREE && new window.THREE.Color('#ff9a40');
    if (VH) (VH.escena = VH.escena || []).push((D, vis) => { // el fogón del puesto: de noche se ve de lejos
      for (const l of lista) { const x = l.x + 22, y = l.y - 6; if (X.simT < l.espera || !vis(x, y)) continue; for (let k = 0; k < 3; k++) { D.ent(x, y, 0, k * 1.05); D.part(0, 0, 0.9, 9, 1.5, 1.5, leña[k === 1 ? 1 : 0]); } for (let k = 0; k < 7; k++) { D.ent(x, y, 0, k * 0.9); D.part(6, 0, 0.7, 2, 2.2, 1.5, leña[2]); }
        D.halo(x, y, 2.5, 5 + Math.sin(D.t * 11 + l.i) * 0.6, fuego, 0.75); D.halo(x, y, 21, 24 + Math.sin(D.t * 9 + l.i) * 2, fuego, 0.4 * D.K); }
      if (D.K > 0.05) for (const l of lista) if (l.p && !l.p.dead && l.p.spr === ropa[l.i].b && vis(l.p.x, l.p.y)) { const r = 5 + l.p.inclina * 14, u = Math.cos(l.p.a), v = Math.sin(l.p.a); for (const s of [1.2, -1.2]) D.halo(l.p.x + u * r - v * s, l.p.y + v * r + u * s, 16.3 - l.p.inclina * 5 + (l.p.salto || 0), 2.6, rojo, 0.9 * D.K); } });
    C.lobizones = { lista, VIDA };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
