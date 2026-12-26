// CHIPA CITY — misiones que se encuentran: no están en la lista ni en el mapa hasta que pasás cerca y te cruzás con alguien.
//   La fuga (La Unidad) · El dorado (Arazaty) · La Luz Mala (cementerio) · Gran Premio del Chango (Centenario) · El caminante (anda por ahí)
// Las encontradas quedan en el mapa (★), en el cuaderno (G) y en el menú de minijuegos. Se guardan en vida.S.secretas.
// Los lugares salen de MD.poi / MD.places / BLD; si el mapa todavía no llega hasta uno, esa misión queda abierta en el menú.
(function () {
  'use strict';
  function boot() {
    const C = window.Chipa; if (!C || C.secretas || !C.vida) return;
    const { TS, player: P, MD } = C, VI = C.vida, S = VI.S.secretas = Object.assign({ vista: {}, hecha: {}, mejor: {}, saludos: 0 }, VI.S.secretas), d2 = (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2, pick = a => a[Math.floor(Math.random() * a.length)], pos = () => P.car || P;
    const beep = (f, d) => { try { C.sfx.blip(f, d || 0.1, 0.12); } catch (e) { /* mudo */ } }, fanfarria = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.16), i * 110));
    // ------------------------------------------------------------ dónde está cada una
    const enMapa = (x, y) => x > 40 && y > 40 && x < MD.w * TS - 40 && y < MD.h * TS - 40;
    const lugar = (poi, nombres, ll) => { let q = VI.poiXY(poi); for (const n of nombres) q = q || VI.bldXY(n) || VI.placeXY(n); if (!q && ll) q = C.ll2px(...ll); return q && enMapa(q[0], q[1]) ? VI.nearWalk(q[0], q[1], 60) : null; };
    const arbol = (x, y) => ((MD.props && MD.props.trees) || []).some(t => d2((t[0] + 0.5) * TS, (t[1] + 0.5) * TS, x, y) < 40 * 40 || (Math.abs((t[0] + 0.5) * TS - x) < 26 && (t[1] + 0.5) * TS > y && (t[1] + 0.5) * TS - y < 60));
    const unidad = () => { const b = C.BLD.find(b => b.name === 'La Unidad (portón)'); if (!b) return null; const x = (b.minx + b.maxx) / 2; for (let y = b.maxy + 6; y < b.maxy + 200; y += 6) for (let k = 0; k < 24; k++) { const u = x + (k % 2 ? 1 : -1) * k * 6; if (C.tileAtPx(u, y) === C.T.SIDE && !C.solidPx(u, y) && !arbol(u, y)) return [u, y]; } return VI.nearWalk(x, b.maxy + 20, 20); };
    const ARENA = 5, orilla = () => { // la arena de Arazaty más cercana al agua
      const q = VI.placeXY('Paseo Arazaty'); if (!q) return null; let m = null, md = 1e9; for (let j = -140; j <= 140; j++) for (let i = -140; i <= 60; i++) { const x = q[0] + i * TS, y = q[1] + j * TS, t = C.tileAtPx(x, y); if (t !== ARENA || C.solidPx(x, y)) continue; if (![[-5, 0], [-4, 3], [0, 5], [-4, -3]].some(([a, b]) => C.tileAtPx(x + a * TS, y + b * TS) === C.T.WATER)) continue; const d = i * i + j * j; if (d < md) { md = d; m = [x, y]; } } return m; };
    const L = [
      { id: 'carcel', name: 'La fuga de La Unidad', ch: '★', at: unidad(), premio: 800, desc: 'escape de la cárcel', pista: 'En la vieja cárcel hay un pabellón que nunca restauraron.', quien: 'Un sereno viejo', voz: ['Psst… ¿querés ver el pabellón viejo?', 'De noche se escuchan llaves, chamigo.'], look: { shirt: '#5a6a7a', pants: '#3a4450', hair: '#d8d8d8', skin: '#c89a70', cuerpo: 'flaco', arriba: 'campera', tela2: '#2a323a', gorro: 'quepis', colGorro: '#2a323a', extras: ['bigote', 'baston'] }, play: () => C.scenes.play('carcel', { dificultad: 4 }) },
      { id: 'pesca', name: 'El dorado', ch: '★', at: orilla(), premio: 600, desc: 'pesca al atardecer', pista: 'En la arena de Arazaty hay un pescador que mira el puente.', quien: 'Don Ramón', voz: ['¿Vos sabés lo que es un dorado de quince kilos?', 'Vení, que está por caer el sol.'], look: { shirt: '#d8cfb4', pants: '#4a4436', hair: '#d8d8d8', skin: '#a8744a', arriba: 'chaleco', chaleco: '#6a6a48', gorro: 'sombrero', colGorro: '#c8a860', botas: true, zapatos: '#2a3a2a', extras: ['bigote', 'mate'] }, play: () => C.scenes.play('pesca', { dificultad: 3 }) },
      { id: 'cementerio', name: 'La Luz Mala', ch: '★', at: lugar('cementerio', ['Cementerio San Juan Bautista', 'Cementerio'], null), premio: 800, desc: 'noche en el cementerio', pista: 'Cerca del cementerio se escuchan tambores.', quien: 'Una mujer de blanco', voz: ['¿Escuchás los tambores, mi hijo?', 'Hay algo verde allá adentro que no es nuestro.'], look: { shirt: '#fbfaf6', pants: '#fbfaf6', hair: '#fbfaf6', skin: '#6a4430', figura: 'f', gorro: 'panuelo', colGorro: '#fbfaf6', abajo: 'vestido', largo: 3.4, tela2: '#3a8ad0', aros: '#f0c030' }, play: () => C.scenes.play('cementerio', { dificultad: 4 }) },
      { id: 'changos', name: 'Gran Premio del Chango', ch: '★', at: lugar('centenario', ['Centenario Shopping', 'Shopping Centenario'], null), premio: 700, desc: 'carrera en el Centenario', pista: 'En el estacionamiento del Centenario los changos van demasiado rápido.', quien: 'La Abuela Turbo', voz: ['¿Te animás a una vuelta, nene?', '¡Traé tu carrito y no llores!'], look: { shirt: '#d84a8a', pants: '#5a4a7a', hair: '#ececec', skin: '#e0b48a', figura: 'f', cuerpo: 'bajo', pelo: 'rulos', arriba: 'campera', tela2: '#f0d040', gorro: 'vincha', colGorro: '#40d0e0', extras: ['negros'], zapatos: '#40d0e0' }, play: () => C.scenes.play('changos', { dificultad: 4 }) },
      { id: 'caminante', name: 'El caminante', ch: '★', at: null, premio: 500, desc: '', pista: 'Dicen que hay un hombre que camina la ciudad entera, todos los días, en bóxer.' },
    ];
    const de = id => L.find(l => l.id === id), nHechas = () => L.filter(l => S.hecha[l.id]).length, guardar = () => VI.save();
    const pagar = n => { P.score += n; beep(990, 0.08); };
    // ------------------------------------------------------------ menú de minijuegos e íconos: solo lo encontrado
    function registrar(l) {
      if (l.reg || !l.play) return; l.reg = true;
      C.menu.MINI.push([l.name, l.desc, () => jugar(l, true)]); if (l.at) C.icons.push({ x: l.at[0], y: l.at[1], color: '#ffd84a', ch: l.ch, name: l.name });
    }
    function ver(l) { if (S.vista[l.id]) return; S.vista[l.id] = 1; registrar(l); guardar(); fanfarria(); VI.card('MISIÓN ENCONTRADA · ' + Object.keys(S.vista).length + '/' + L.length, l.name, l.quien + ' te hace señas. Acercate a pie y apretá ENTER.', 7); }
    function premiar(l) {
      const nueva = !S.hecha[l.id]; S.hecha[l.id] = 1; guardar(); if (!nueva) { pagar(100); return '+$100'; } pagar(l.premio); fanfarria();
      if (nHechas() === L.length) setTimeout(() => { pagar(2500); VI.card('LAS CINCO SECRETAS · +$2500', 'Baqueano de verdad', 'Encontraste todo lo que Corrientes no le cuenta a cualquiera.', 9); }, 7500); return '+$' + l.premio;
    }
    async function jugar(l, menu) {
      const r = await l.play(); if (C.modal) C.closeModal(); const d = (r && r.data) || {};
      if (r && r.ok) { const q = l.id === 'carcel' ? d.segundos : l.id === 'changos' ? d.tiempo : null; let extra = ''; if (q) { if (!S.mejor[l.id] || q < S.mejor[l.id]) { S.mejor[l.id] = q; extra = ' Tu mejor tiempo: ' + tiempo(q) + '.'; } else extra = ' Tardaste ' + tiempo(q) + '.'; } const p = premiar(l); setTimeout(() => VI.card('SECRETA ' + nHechas() + '/' + L.length + ' · ' + p, l.name, ({ carcel: 'Saliste por el portón, como nadie en cien años.', pesca: 'Tres dorados y los tres de vuelta al río.', cementerio: 'La Mãe te regaló una cinta blanca.', changos: 'El chango de oro es tuyo.' })[l.id] + extra, 8), 300); }
      else if (!d.quit && !menu) C.showMsg(((r && r.reason) || 'OTRA VEZ SERÁ').toUpperCase(), 3); return r;
    }
    const tiempo = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
    // ------------------------------------------------------------ quien te espera en cada lugar
    // el signo va arriba de un cartelito alto y transparente: el juego apoya en el piso todo lo que está en peds
    const signo = VI.sprite(12, 38, g => { g.fillStyle = '#1a1208'; g.beginPath(); g.roundRect(3, 0, 6, 12, 3); g.roundRect(3, 13, 6, 5, 2); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.roundRect(4, 1, 4, 10, 2); g.roundRect(4, 14, 4, 3, 1.5); g.fill(); });
    const vecino = (x, y, look) => ({ x, y, vx: 0, vy: 0, z: 0, a: Math.PI / 2, dead: true, stand: true, vida: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: C.pedSprites(look) });
    for (const l of L) if (l.at) { l.p = vecino(l.at[0], l.at[1], l.look); l.sig = Object.assign(vecino(l.at[0], l.at[1] - 0.5, l.look), { stand: false, mission: true, spr: { frames: [signo, signo, signo, signo], dead: signo } }); l.dice = 3; }
    for (const l of L) if (S.vista[l.id] || (l.play && !l.at)) registrar(l);
    const poner = p => { if (!C.peds.includes(p)) C.peds.push(p); }, sacar = p => { const k = C.peds.indexOf(p); if (k >= 0) C.peds.splice(k, 1); };

    // ------------------------------------------------------------ el caminante: personaje inventado. Va por la ciudad de esquina en esquina,
    // siempre a pie y siempre en bóxer. No se lo puede lastimar ni asustar; los autos lo esquivan porque va pegado al cordón.
    const G = C.graph, CA = Object.assign(vecino(0, 0, { shirt: '#b87a50', pants: '#b87a50', skin: '#b87a50', hair: '#6a6258' }), { camina: true, boxer: '#3a78c8' }), cam = { e: -1, dir: 1, s: 0, fuera: 0, pausa: 0, sal: 0 };
    const FR = ['Buenas, buenas.', 'Hoy hice la costanera ida y vuelta.', '¿Calor? Por eso.', 'Caminando se piensa mejor.', 'La ciudad se conoce con los pies, chamigo.', 'Saludos a tu vieja.', 'No tengo apuro. Nunca tuve.'];
    const INC = []; for (const e of G.DRIVE_EDGES) { (INC[G.ea[e]] = INC[G.ea[e]] || []).push([e, 1]); (INC[G.eb[e]] = INC[G.eb[e]] || []).push([e, -1]); }
    const BR = window.__game && window.__game.bridgeAt, enPuente = e => [0.1, 0.5, 0.9].some(k => { const x = G.nx[G.ea[e]] + G.edx[e] * G.elen[e] * k, y = G.ny[G.ea[e]] + G.edy[e] * G.elen[e] * k; return C.tileAtPx(x, y) === C.T.WATER || (BR && BR(x, y)); }), sirve = e => G.elen[e] > 20 && !enPuente(e);
    function ubicar(lo, hi) { const o = pos(), ok = G.DRIVE_EDGES.filter(e => { const d = d2(o.x, o.y, G.nx[G.ea[e]], G.ny[G.ea[e]]); return d > lo * lo && d < hi * hi && sirve(e); }); if (!ok.length) return; cam.e = pick(ok); cam.dir = 1; cam.s = Math.min(20, G.elen[cam.e] / 2); cam.fuera = 0; const q = lado(cam.e, cam.s, 1); CA.x = q[0]; CA.y = q[1]; }
    const lado = (e, s, dir) => { const x = G.nx[G.ea[e]] + G.edx[e] * s, y = G.ny[G.ea[e]] + G.edy[e] * s, nx = -G.edy[e] * dir, ny = G.edx[e] * dir; let u = 10; while (u < 60 && C.tileAtPx(x + nx * u, y + ny * u) === C.T.ROAD) u += 3; u += 4; while (u > 8 && C.solidPx(x + nx * u, y + ny * u)) u -= 3; return [x + nx * u, y + ny * u]; }; // por la vereda de su mano
    function caminante(dt) {
      const o = pos(); if (cam.e < 0) { ubicar(1100, 2600); return; }
      const d = Math.sqrt(d2(o.x, o.y, CA.x, CA.y)); if (d > 1500) { cam.fuera += dt; if (cam.fuera > 75) { ubicar(750, 1500); return; } } else cam.fuera = 0; // si te alejaste, reaparece por el barrio donde andás
      cam.pausa = Math.max(0, cam.pausa - dt); cam.sal = Math.max(0, cam.sal - dt);
      if (cam.pausa <= 0) {
        cam.s += 17 * dt * cam.dir; const L0 = G.elen[cam.e]; if (cam.dir > 0 ? cam.s >= L0 - 6 : cam.s <= 6) { const n = cam.dir > 0 ? G.eb[cam.e] : G.ea[cam.e], op = (INC[n] || []).filter(([e]) => e !== cam.e && sirve(e)), q = op.length ? pick(op) : [cam.e, -cam.dir]; cam.e = q[0]; cam.dir = q[1]; cam.s = cam.dir > 0 ? 7 : G.elen[cam.e] - 7; }
        const q = lado(cam.e, cam.s, cam.dir), dx = q[0] - CA.x, dy = q[1] - CA.y, l = Math.hypot(dx, dy); if (l > 0.01) { const v = Math.min(l, (l > 60 ? 40 : 24) * dt); CA.x += dx / l * v; CA.y += dy / l * v; const a = Math.atan2(dy, dx); CA.a += Math.atan2(Math.sin(a - CA.a), Math.cos(a - CA.a)) * Math.min(1, dt * 7); CA.anim += v * 0.24; }
      } else CA.a += Math.atan2(Math.sin(Math.atan2(P.y - CA.y, P.x - CA.x) - CA.a), Math.cos(Math.atan2(P.y - CA.y, P.x - CA.x) - CA.a)) * Math.min(1, dt * 7);
      if (d < 900) poner(CA); else sacar(CA);
      if (d < 150 && cam.sal <= 0) { cam.sal = 9; VI.say(CA, pick(FR), 3); }
      if (d < 75 && !S.vista.caminante && !C.modal && VI.libre()) { // con cruzártelo alcanza: es el reconocimiento
        S.vista.caminante = 1; cam.pausa = 4; const q = premiar(de('caminante')); VI.say(CA, '¡Epa! ¿Qué hacés, chamigo?', 4); VI.card('RECONOCIMIENTO · ' + q, 'Te cruzaste con el caminante', 'Sol, lluvia o siesta, él camina. Dicen que el que lo ve tiene suerte todo el día. Cuando lo cruces de nuevo, saludalo con ENTER.', 9);
      }
    }
    const saludar = () => { if (d2(P.x, P.y, CA.x, CA.y) > 34 * 34 || !C.peds.includes(CA)) return false; cam.pausa = 3; if (cam.dia !== Math.floor(performance.now() / 6e5)) { cam.dia = Math.floor(performance.now() / 6e5); S.saludos++; P.hp = 100; pagar(50); guardar(); C.showMsg('EL CAMINANTE TE DIO SUERTE · +$50 · +VIDA', 2.4); } VI.say(CA, pick(FR), 3); return true; };

    // ------------------------------------------------------------ ciclo y entrada
    C.hooks.interact.unshift(car => {
      if (car || C.modal || !VI.libre()) return false; if (saludar()) return true;
      const l = L.find(l => l.at && d2(P.x, P.y, l.at[0], l.at[1]) < 36 * 36); if (!l) return false; ver(l); jugar(l).catch(e => { console.error(e); if (C.modal) C.closeModal(); }); return true;
    });
    let lento = 0, aviso = 0;
    C.hooks.update.push(dt => {
      caminante(dt); aviso -= dt; const o = pos();
      lento -= dt; if (lento > 0) return; lento = 0.3;
      for (const l of L) { if (!l.p) continue; const d = d2(o.x, o.y, l.at[0], l.at[1]); if (d < 850 * 850) { poner(l.p); if (!S.hecha[l.id]) poner(l.sig); else sacar(l.sig); } else { sacar(l.p); sacar(l.sig); continue; }
        if (d < 260 * 260) { l.p.a = Math.atan2(o.y - l.p.y, o.x - l.p.x); l.dice -= 0.3; if (l.dice <= 0) { l.dice = 6 + Math.random() * 4; VI.say(l.p, pick(l.voz), 3.4); } if (!S.vista[l.id] && VI.libre()) ver(l); }
        if (d < 46 * 46 && !P.car && !P.bus && aviso <= 0 && VI.libre()) { aviso = 5; C.showMsg('ENTER: ' + l.name.toUpperCase(), 2.4); } }
    });
    // ------------------------------------------------------------ cuaderno
    const libro = () => '<h3>SECRETAS · ' + nHechas() + '/' + L.length + '</h3>' + L.map(l => '<div class="l' + (S.hecha[l.id] ? '' : ' no') + '"><b>' + (S.vista[l.id] || (l.play && !l.at) ? l.name : '???') + (S.hecha[l.id] ? ' ✓' : '') + '</b>' + (S.hecha[l.id] ? (l.id === 'caminante' ? 'Lo saludaste ' + S.saludos + (S.saludos === 1 ? ' vez.' : ' veces.') : S.mejor[l.id] ? 'Mejor tiempo: ' + tiempo(S.mejor[l.id]) + '.' : 'Hecha.') : l.pista + (l.play && !l.at ? ' Por ahora se juega desde Minijuegos.' : '')) + '</div>').join('') + (C.pool ? '<h3>POOL EN EL CRASH</h3><div class="l">' + C.pool.RIV.map((r, i) => (VI.S.pool || 0) > i ? '✓ ' + r[0] : i === C.pool.nivel ? 'Ahora: <b style="display:inline">' + r[0] + '</b>' : '???').join(' · ') + '</div>' : '');
    C.secretas = { L, S, CA, cam, ubicar, libro, ver, jugar };
  }
  if (window.Chipa && window.Chipa.menu) boot(); else addEventListener('chipa-ready', () => setTimeout(boot, 0));
})();
