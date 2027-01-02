// CHIPA CITY — policía: delitos y testigos, estrellas, unidades por nivel, búsqueda, controles y helicóptero.
// game.js la arma con POLICIA.crear(G), pasándole lo que necesita del motor, y llama a paso(dt) una vez por paso.
//   crimen(n, tipo)   un delito: n es el "calor" que suma; el tipo dice hasta cuántas estrellas puede llevar y si necesita testigos
//   buscar(n)         n estrellas de una (lo usan las misiones)
//   nivel()           estrellas prendidas ahora
(function () {
  'use strict';
  // calor que hace falta para cada estrella
  const UMBRAL = [1, 4, 9, 16, 25];
  // techo: con ese delito solo, no se pasa de ahí. seguro: se enteran aunque no haya nadie mirando
  const DELITOS = {
    danios: { techo: 1 }, robo: { techo: 2 }, choque: { techo: 2, seguro: true }, homicidio: { techo: 3 },
    explosion: { techo: 4, seguro: true }, tiroteo: { techo: 4, seguro: true }, patrullero: { techo: 4, seguro: true },
    policia: { techo: 5, seguro: true }, grave: { techo: 5, seguro: true },
  };
  // unidades: gente que lleva, quiénes son, velocidad con la que persiguen y blindaje (divide el daño)
  const UNIDAD = {
    police: { dot: 2, rol: 'agente', caza: 182, blindaje: 1 },
    pol_moto: { dot: 1, rol: 'motorista', caza: 208, blindaje: 0.7 },
    pol_camioneta: { dot: 3, rol: 'agente', caza: 190, blindaje: 1.4 },
    pol_interceptor: { dot: 2, rol: 'agente', caza: 236, blindaje: 1.2 },
    pol_furgon: { dot: 4, rol: 'infante', caza: 170, blindaje: 2.2 },
    pol_gendarme: { dot: 3, rol: 'gendarme', caza: 208, blindaje: 1.7 },
    pol_blindado: { dot: 4, rol: 'gendarme', caza: 162, blindaje: 4 },
  };
  const COLOR = { police: '#ececec', pol_moto: '#f2f2f0', pol_camioneta: '#ececec', pol_interceptor: '#1c2a52', pol_furgon: '#22305c', pol_gendarme: '#4c5a34', pol_blindado: '#46532f' };
  // quién sale en cada nivel: cada lugar dice qué tipos lo pueden ocupar. busca: segundos sin que te vean para bajar una estrella
  const NIVEL = [null,
    { busca: 6, lugares: [['police', 'pol_moto']], aviso: '¡TE BUSCA LA POLICÍA!' },
    { busca: 7, lugares: [['police'], ['police'], ['pol_moto']], aviso: 'SALEN MÁS PATRULLEROS' },
    { busca: 8, lugares: [['police'], ['pol_camioneta'], ['pol_interceptor']], control: ['police', 'pol_camioneta'], aviso: 'INTERCEPTORES Y CONTROLES EN LA CALLE' },
    { busca: 9, lugares: [['pol_camioneta'], ['pol_interceptor'], ['pol_interceptor'], ['pol_furgon']], control: ['pol_camioneta', 'pol_furgon'], heli: true, aviso: 'SALE INFANTERÍA, CON HELICÓPTERO' },
    { busca: 11, lugares: [['pol_interceptor'], ['pol_interceptor'], ['pol_furgon'], ['pol_gendarme'], ['pol_blindado'], ['pol_blindado']], control: ['pol_blindado', 'pol_gendarme'], heli: true, aviso: 'LLEGÓ GENDARMERÍA' },
  ];
  // los de a pie: chaleco = daño que aguantan antes de caer
  const ROL = {
    agente: { chaleco: 0, dmg: 8, cad: [0.8, 1.4], rango: 170, punt: 0.12, vel: 44 },
    motorista: { chaleco: 0, dmg: 8, cad: [0.8, 1.4], rango: 170, punt: 0.12, vel: 48 },
    infante: { chaleco: 40, dmg: 7, cad: [0.45, 0.9], rango: 190, punt: 0.1, vel: 42 },
    gendarme: { chaleco: 66, dmg: 9, cad: [0.5, 1], rango: 215, punt: 0.08, vel: 42 },
  };
  const UNIFORME = {
    agente: { shirt: '#24357a', pants: '#14183a', skin: '#d8a878', hair: '#0e1430' }, motorista: { shirt: '#24357a', pants: '#1a1a22', skin: '#d8a878', hair: '#f0f0f0' },
    infante: { shirt: '#1a2038', pants: '#14161f', skin: '#c89468', hair: '#10131c' }, gendarme: { shirt: '#4c5a34', pants: '#3a4628', skin: '#d0a070', hair: '#3a4628' },
  };
  const ENTRE_TIROS = [9, 9, 0.6, 0.48, 0.38, 0.3]; // segundos entre un tiro y otro, sumando a todos los policías

  function crear(G) {
    const { cars, peds, player, cam, bullets, parts, rand, pick, clamp, dist2, solidPx, sfx, sfxAt, showMsg, VTYPE } = G;
    let calor = 0, nivel = 0, subeT = 0, bajaT = 0, visto = false, verT = 0, fijo = false, saleT = 0, ventajaT = 0, preso = false;
    let rafaga = 0, rafagaT = 0, tiroT = 0, controlT = 0, heliT = 0, heli = null, rondaT = 4, autoAntes = null, rastro = 0;
    const visto0 = { x: 0, y: 0 }; // último lugar donde te vieron: ahí van a buscarte
    const llamados = []; // delitos que alguien vio y está por denunciar
    const movil = () => player.car || player.bus, blanco = () => movil() || player; // en colectivo, de pasajero, también te siguen
    const objetivo = () => { let n = 0; while (n < 5 && calor >= UMBRAL[n]) n++; return n; };
    const cop = c => c.cop && !c.wreck;
    const libre = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6); for (let i = 1; i < n; i++) if (solidPx(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
    const alto = () => { const o = blanco(); return !!o.arriba || (o.z || 0) > 6; }; // arriba de un puente o volando los edificios de abajo no tapan
    const ve = (x, y, r) => { const T = blanco(), d = dist2(x, y, T.x, T.y); return d < r * r && (d < 60 * 60 || alto() || libre(x, y, T.x, T.y)); };

    // ---------------------------------------------------------------- delitos
    function teVeUnPolicia() {
      for (const c of cars) if (cop(c) && c.npc && ve(c.x, c.y, 300)) return true;
      for (const p of peds) if (p.cop && !p.dead && ve(p.x, p.y, 260)) return true;
      return false;
    }
    function testigo(ruido) { // un peatón cerca que lo vio, o un conductor que pasaba
      let mejor = null, bd = 240 * 240;
      for (const p of peds) { if (p.dead || p.cop || p.mission || p.stand || p.monstruo) continue; const d = dist2(p.x, p.y, player.x, player.y); if (d < bd && (ruido || libre(p.x, p.y, player.x, player.y))) { bd = d; mejor = p; } }
      if (mejor) return mejor;
      for (const c of cars) if (c.mode === 'ai' && c.npc && dist2(c.x, c.y, player.x, player.y) < 190 * 190) return c;
      return null;
    }
    function crimen(n, tipo = 'grave') {
      if (player.dead || window.Chipa && window.Chipa.motor.vacio) return; // con la ciudad vacía no hay a quién llamar
      const D = DELITOS[tipo] || DELITOS.grave;
      if (tipo === 'homicidio' || tipo === 'policia') { rafaga = rafagaT > 0 ? rafaga + 1 : 0; rafagaT = 10; n *= Math.min(2, 1 + rafaga * 0.2); } // una matanza sube más rápido
      if (D.seguro || nivel > 0 && visto || teVeUnPolicia()) return sumar(n, D.techo);
      const t = testigo(false); if (!t) return; // nadie vio nada
      if (nivel > 0) return sumar(n, D.techo); // ya te buscan: el aviso llega al toque
      const antes = llamados.length;
      llamados.push({ n, techo: D.techo, quien: t, t: antes ? Math.max(0.6, llamados[0].t) : rand(2, 3.2), x: player.x, y: player.y });
      if (!antes) showMsg('TE VIERON: ESTÁN LLAMANDO AL 911', 2);
    }
    function llamadosPaso(dt) {
      for (let i = llamados.length - 1; i >= 0; i--) {
        const l = llamados[i]; l.t -= dt;
        if (l.quien.dead || l.quien.wreck) { llamados.splice(i, 1); continue; } // no llegó a llamar
        if (l.t <= 0) { llamados.splice(i, 1); sumar(l.n, l.techo, l); }
      }
    }
    function sumar(n, techo, donde) {
      const tope = techo >= 5 ? 40 : UMBRAL[techo] - 0.01;
      if (calor < tope) calor = Math.min(tope, calor + n);
      visto0.x = donde ? donde.x : player.x; visto0.y = donde ? donde.y : player.y; bajaT = 0;
      if (nivel === 0 && objetivo() > 0) subir();
    }
    function subir() { // de a una estrella, así cada nivel se nota
      nivel++; subeT = 3.5; bajaT = 0; saleT = Math.min(saleT, nivel === 1 ? 1.2 : 0.4); if (nivel === 1) { visto = true; ventajaT = Math.max(ventajaT, 5); autoAntes = movil(); }
      if (nivel === 3) controlT = 8; if (nivel === 4) heliT = 5;
      sfx.blip(660, 0.2, 0.15); showMsg(NIVEL[nivel].aviso, 2.2);
    }
    function buscar(n) {
      n = clamp(n, 0, 5); if (n <= nivel) return;
      calor = Math.max(calor, UMBRAL[n - 1]); nivel = n; subeT = 3.5; bajaT = 0; visto = true; fijo = true; ventajaT = Math.max(ventajaT, 5); controlT = 14; heliT = 10; autoAntes = movil();
      visto0.x = player.x; visto0.y = player.y; sfx.blip(660, 0.2, 0.15); showMsg(NIVEL[n].aviso, 2.2);
    }
    function limpiar() {
      calor = 0; nivel = 0; bajaT = 0; visto = false; fijo = false; llamados.length = 0; heli = null; rafaga = 0; ventajaT = 0;
      for (let i = cars.length - 1; i >= 0; i--) if (cars[i].cop && cars[i] !== player.car && !cars[i].wreck) cars.splice(i, 1);
      for (let i = peds.length - 1; i >= 0; i--) if (peds[i].cop) peds.splice(i, 1);
      sfx.siren(0);
    }

    // ---------------------------------------------------------------- te ven, te buscan, te pierden
    function vista(dt) {
      verT -= dt;
      if (verT <= 0) {
        verT = 0.2; const r = 290 + nivel * 18; let v = ventajaT > 0; // la ventaja inicial no cuenta como escaparse
        if (!v) for (const c of cars) if (c.mode === 'cop' && !c.wreck && ve(c.x, c.y, r)) { v = true; break; }
        if (!v) for (const p of peds) if (p.cop && p.chase && !p.dead && ve(p.x, p.y, r)) { v = true; break; }
        if (!v && heli && !heli.cae && dist2(heli.x, heli.y, player.x, player.y) < 330 * 330) v = true; // desde arriba no hay pared que tape
        if (v !== visto) { visto = v; if (v) rastro = 0; }
      }
      if (visto) { visto0.x = player.x; visto0.y = player.y; bajaT = 0; autoAntes = movil(); return; }
      const q = dist2(player.x, player.y, visto0.x, visto0.y); // fuera de la zona donde buscan se enfría antes; quedarse donde te vieron casi no sirve
      bajaT += dt * (q > 650 * 650 ? 1.5 : q < 90 * 90 ? 0.35 : 1);
      if (movil() && movil() !== autoAntes) { autoAntes = movil(); if (!autoAntes.cop) { bajaT += NIVEL[nivel].busca * 0.4; showMsg('CAMBIASTE DE AUTO: LES CUESTA MÁS ENCONTRARTE', 2); } }
      if (bajaT > NIVEL[nivel].busca) {
        nivel--; bajaT = 0; calor = nivel ? UMBRAL[nivel - 1] : 0; if (!nivel) { fijo = false; llamados.length = 0; }
        showMsg(nivel ? 'BAJÓ LA PERSECUCIÓN' : '¡LOS PERDISTE!', 2);
      }
    }

    // ---------------------------------------------------------------- unidades
    function equipar(c, tipo, dentro) { const u = UNIDAD[tipo]; c.cop = true; c.crew = dentro ? u.dot : 0; c.blindaje = u.blindaje; c.ropa = UNIFORME[u.rol].shirt; c.casco = '#f4f4f0'; c.sprB = tipo === 'police' ? G.carSprite('police', COLOR.police, false, true) : c.spr; return c; }
    const cuenta = () => { // las que persiguen y las que tienen a su gente cerca, de a pie
      const l = []; for (const c of cars) if (cop(c) && c !== player.car && (c.mode === 'cop' || c.dotacion && c.dotacion.some(p => !p.dead && p.chase && peds.includes(p)))) l.push(c); return l;
    };
    function falta(l) { // qué tipo hay que mandar para completar el nivel, o null
      const quedan = l.map(c => c.type), faltan = [];
      for (const op of NIVEL[nivel].lugares) { const i = quedan.findIndex(t => op.includes(t)); if (i >= 0) quedan.splice(i, 1); else faltan.push(op); }
      if (!faltan.length) return null;
      if (l.length >= NIVEL[nivel].lugares.length) { // completo pero con unidades de antes: se releva una que no se vea
        const v = l.find(c => c.mode === 'cop' && quedan.includes(c.type) && !G.visible(c.x, c.y, 80)); if (!v) return null; v.remove = true; v.mode = 'phys';
      }
      return pick(pick(faltan));
    }
    function mandar(tipo) {
      for (let i = 0; i < 25; i++) {
        const ang = rand(Math.PI * 2), dd = rand(520, 900), q = G.enCalle(visto0.x + Math.cos(ang) * dd, visto0.y + Math.sin(ang) * dd); if (!q) continue;
        const [x, y, e, dx, dy] = q; if (G.visible(x, y, 60) || cars.some(o => dist2(o.x, o.y, x, y) < 38 * 38)) continue;
        let a = Math.atan2(dy, dx); if (dx * (visto0.x - x) + dy * (visto0.y - y) < 0) a += Math.PI;
        const c = G.makeCar(x, y, a, { type: tipo, color: COLOR[tipo], mode: 'cop', npc: true }); G.nivelar(c, e);
        if (G.carHits(x, y, a, c)) { cars.pop(); continue; }
        equipar(c, tipo, true); c.maxv = UNIDAD[tipo].caza + nivel * 3; c.vx = Math.cos(a) * 60; c.vy = Math.sin(a) * 60; return c;
      }
      return null;
    }
    function crearPie(x, y, rol = 'agente') {
      const s = UNIFORME[rol].spr || (UNIFORME[rol].spr = window.GENTE && window.GENTE.policia ? null : G.pedSprites(UNIFORME[rol], true));
      const p = G.makePed(x, y); p.spr = s || window.GENTE.policia(rol); p.cop = true; p.rol = rol; p.chaleco = ROL[rol].chaleco; p.chase = nivel > 0; p.cool = rand(0.6, 1.4); return p;
    }
    function bajar(c) { // se baja toda la dotación, por los costados y por atrás
      const fx = Math.cos(c.a), fy = Math.sin(c.a), rol = (UNIDAD[c.type] || UNIDAD.police).rol; let ult = null;
      c.npc = false; c.dotacion = (c.dotacion || []).filter(p => !p.dead && peds.includes(p)); c.subenT = 0;
      for (const [s, t] of [[0.1, 1], [0.1, -1], [-0.3, 1], [-0.3, -1], [-0.6, 0.3], [-0.6, -0.3]]) {
        if (c.crew <= 0) break;
        const lx = c.l * s - (Math.abs(s) > 0.5 ? 6 : 0), ly = Math.abs(t) === 1 ? t * (c.w / 2 + 6) : t * c.w, x = c.x + fx * lx - fy * ly, y = c.y + fy * lx + fx * ly;
        if (solidPx(x, y)) continue;
        const p = crearPie(x, y, rol); p.a = c.a; p.z = c.z || 0; p.onBridge = c.onBridge; p.movil = c; c.dotacion.push(p); c.crew--; ult = p;
      }
      c.crew = 0; return ult;
    }
    function autoPaso(c, dt) { // lo llama game.js para cada auto en modo 'cop'
      if (nivel === 0 || player.dead) { c.mode = 'phys'; c.leaving = true; return; }
      const T = blanco(), dT = Math.sqrt(dist2(c.x, c.y, T.x, T.y)), v = movil() ? Math.hypot(movil().vx, movil().vy) : 0;
      if (visto) {
        c.zona = null;
        if (c.crew > 0 && dT < 130 && Math.hypot(c.vx, c.vy) < 35 && v < 40) { bajar(c); c.mode = 'phys'; return; }
        if (!movil() && dT < 110) { G.carPhysics(c, dt, { thr: false, brk: c.vf > 0, steer: 0, hb: false }); return; } // a pie: frenan antes de pisarte
      }
      if (visto && nivel <= 2 && movil() && dT < 75 && c.vf > v + 25) { G.carPhysics(c, dt, { thr: false, brk: true, steer: 0, hb: false }); return; } // con pocas estrellas te siguen de cerca sin embestirte
      let mx, my, d = dT;
      if (visto) { // los rápidos te apuntan adelante, para cortarte el paso
        const k = movil() && nivel >= 4 && dT < 320 ? Math.min(0.7, dT / 320) : 0; mx = T.x + (T.vx || 0) * k; my = T.y + (T.vy || 0) * k;
      } else { // van a donde te vieron y después rastrillan alrededor
        if (!c.zona || dist2(c.x, c.y, c.zona[0], c.zona[1]) < 70 * 70 || (c.zonaT -= dt) < 0) {
          const q = c.zona ? G.enCalle(visto0.x + rand(-420, 420), visto0.y + rand(-420, 420)) : [visto0.x, visto0.y]; c.zona = q ? [q[0], q[1]] : [visto0.x, visto0.y]; c.zonaT = 9; c.path = null;
        }
        mx = c.zona[0]; my = c.zona[1]; d = Math.sqrt(dist2(c.x, c.y, mx, my));
      }
      G.perseguir(c, mx, my, d, dt);
      c.quietoT = Math.hypot(c.vx, c.vy) < 14 ? (c.quietoT || 0) + dt : 0;
      if (c.quietoT > 9 && !G.visible(c.x, c.y, 60)) { c.remove = true; c.mode = 'phys'; } // trabado donde nadie lo ve: sale otro
    }
    function piePaso(p, dt) { // los de a pie que te persiguen
      if (nivel === 0 || player.dead) { p.chase = false; return; }
      const R = ROL[p.rol] || ROL.agente, T = blanco(), d = Math.sqrt(dist2(p.x, p.y, T.x, T.y)), m = p.movil;
      let mx = visto ? T.x : visto0.x, my = visto ? T.y : visto0.y, vel = R.vel;
      const usable = m && !m.wreck && m.burn <= 0 && m !== player.car && m.mode === 'phys' && cars.includes(m); if (m && !usable && m.mode !== 'cop') p.movil = null;
      if (usable && (d > 250 || !visto)) { // te escapaste: vuelven al móvil
        mx = m.x; my = m.y; vel = 62;
        if (dist2(p.x, p.y, m.x, m.y) < (m.l / 2 + 12) ** 2) { p.remove = true; m.crew++; m.subenT = m.subenT || G.simT(); return; }
      }
      const dm = Math.hypot(mx - p.x, my - p.y); p.a = Math.atan2(my - p.y, mx - p.x);
      const alcance = movil() ? movil().l / 2 + 7 : 9, quieto = visto ? (vel === 62 ? 0 : alcance) : vel === 62 ? 0 : 20;
      if (dm > quieto) {
        const sx = Math.cos(p.a) * vel * dt, sy = Math.sin(p.a) * vel * dt; if (!solidPx(p.x + sx, p.y)) p.x += sx; if (!solidPx(p.x, p.y + sy)) p.y += sy; p.anim += vel * dt * 0.22;
      }
      if (d <= alcance && (!movil() || Math.hypot(movil().vx, movil().vy) < 15)) preso = true;
      p.cool -= dt;
      if (visto && nivel >= 2 && d < R.rango && d > 14 && p.cool <= 0 && tiroT <= 0) { // desde dos estrellas, tiran
        p.cool = rand(...R.cad); tiroT = ENTRE_TIROS[nivel]; p.a = Math.atan2(T.y - p.y, T.x - p.x); tirar(p, p.a + rand(-R.punt, R.punt), R.dmg, 0.5);
      }
    }
    function tirar(quien, a, dmg, vida) {
      bullets.push({ x: quien.x + Math.cos(a) * 6, y: quien.y + Math.sin(a) * 6, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, life: vida, dmg, owner: quien, caño: quien.rol && window.ARMAS ? window.ARMAS.punta(quien, 5.3, 7.4) : null });
      sfxAt(quien.x, quien.y, v => sfx.burst(0.1, 0.22 * v, 2800));
    }
    function frena(p, b) { // el chaleco para la bala
      if (p.resiste) { if (!p.resiste(b.dmg, b)) return false; G.sparks(b.x, b.y, 2); return true; } // monstruos: ver killPed en game.js
      if (!(p.chaleco > 0) || b.owner !== 'player') return false;
      p.chaleco -= b.dmg; G.sparks(b.x, b.y, 3); crimen(0.4, 'tiroteo'); return true;
    }
    function subirse() { // los que volvieron al móvil arrancan cuando están todos, o a los 3 segundos
      for (const c of cars) {
        if (!c.subenT || c.mode !== 'phys' || c.wreck || !c.crew) continue;
        const esperan = c.dotacion.some(p => !p.dead && !p.remove && peds.includes(p)); if (esperan && G.simT() - c.subenT < 3) continue;
        for (const p of c.dotacion) if (p.movil === c && !p.remove) p.movil = null;
        c.subenT = 0; c.dotacion = null; c.npc = true; c.control = false; c.mode = nivel ? 'cop' : 'phys'; c.leaving = !nivel; c.maxv = UNIDAD[c.type].caza + nivel * 3; c.path = null;
      }
    }

    // ---------------------------------------------------------------- controles: cortan la calle más adelante
    function ponerControl() {
      const c = player.car, v = c ? Math.hypot(c.vx, c.vy) : 0; if (!c || c.fly || c.z > 6 || v < 85) return false;
      const q = G.adelante(c.x, c.y, c.vx / v, c.vy / v, rand(620, 820)); if (!q) return false;
      const [x, y, e, dx, dy, medio] = q; if (G.visible(x, y, 50)) return false;
      const tipos = NIVEL[nivel].control, a = Math.atan2(dy, dx), n = medio > 17 ? 2 : 1, puestos = [];
      for (let i = 0; i < n; i++) {
        const o = n === 1 ? 0 : (i ? 1 : -1) * (medio * 0.5 + 2), t = tipos[i % tipos.length], px = x - dy * o + dx * i * 5, py = y + dx * o + dy * i * 5, ang = a + Math.PI / 2 + (i ? -0.22 : 0.22);
        if (cars.some(k => k.mode !== 'ai' && dist2(k.x, k.y, px, py) < 26 * 26)) continue;
        const m = G.makeCar(px, py, ang, { type: t, color: COLOR[t] }); G.nivelar(m, e); if (G.carHits(px, py, ang, m)) { cars.pop(); continue; }
        equipar(m, t, true); m.crew = 2; m.maxv = UNIDAD[t].caza + nivel * 3; m.control = true; bajar(m); puestos.push(m);
      }
      for (let i = cars.length - 1; i >= 0; i--) if (cars[i].mode === 'ai' && !cars[i].isBus && puestos.some(m => dist2(m.x, m.y, cars[i].x, cars[i].y) < 40 * 40)) cars.splice(i, 1);
      return puestos.length > 0;
    }

    // ---------------------------------------------------------------- helicóptero (nivel 4 y 5): te sigue desde arriba y tira de a ráfagas
    function heliPaso(dt) {
      if (!heli) {
        heliT -= dt; if (!NIVEL[nivel] || !NIVEL[nivel].heli || heliT > 0 || player.dead) return;
        const a = rand(Math.PI * 2); heli = { x: player.x + Math.cos(a) * 900, y: player.y + Math.sin(a) * 900, z: 130, a: a + Math.PI, vx: 0, vy: 0, hp: 170, nafta: 55, rotor: 0, orb: a, tiro: 3, rafaga: 0, arriba: true, spin: 0, cab: 0, banco: 0 };
      }
      const h = heli; h.rotor += dt * (h.cae ? 14 : 38);
      if (h.cae) { // derribado: gira, humea y se viene abajo
        h.cae += dt; h.z -= (20 + h.cae * 45) * dt; h.a += (3 + h.cae * 2) * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= 1 - 0.5 * dt; h.vy *= 1 - 0.5 * dt;
        if (rand() < 0.7) parts.push({ x: h.x + rand(-5, 5), y: h.y + rand(-5, 5), vx: rand(-14, 14), vy: rand(-24, 0), life: 1.1, max: 1.1, kind: rand() < 0.4 ? 'fire' : 'smoke', size: 3 });
        if (h.z <= 3) { heli = null; heliT = 40; const c = G.makeCar(h.x, h.y, h.a, { type: 'pol_heli', color: '#22305c' }); c.cop = true; c.crew = 0; c.culpa = G.simT(); G.explode(c); }
        return;
      }
      h.nafta -= dt; const seVa = nivel < 4 || h.nafta < 0 || player.dead;
      h.orb += dt * 0.35; const ox = visto ? player.x : visto0.x, oy = visto ? player.y : visto0.y;
      const mx = seVa ? h.x + Math.cos(h.a) * 400 : ox + Math.cos(h.orb) * 95, my = seVa ? h.y + Math.sin(h.a) * 400 : oy + Math.sin(h.orb) * 95;
      let dx = mx - h.x, dy = my - h.y; const d = Math.hypot(dx, dy) || 1, vm = Math.min(270, d * 1.6); dx /= d; dy /= d;
      h.vx += (dx * vm - h.vx) * Math.min(1, dt * 1.7); h.vy += (dy * vm - h.vy) * Math.min(1, dt * 1.7); h.x += h.vx * dt; h.y += h.vy * dt;
      const v = Math.hypot(h.vx, h.vy), mira = v > 60 ? Math.atan2(h.vy, h.vx) : Math.atan2(player.y - h.y, player.x - h.x), g = Math.atan2(Math.sin(mira - h.a), Math.cos(mira - h.a));
      h.a += clamp(g, -1.9 * dt, 1.9 * dt); h.cab += (Math.min(0.28, v / 900) - h.cab) * Math.min(1, dt * 2); h.banco += (clamp(g, -0.5, 0.5) * 0.5 - h.banco) * Math.min(1, dt * 2);
      h.z += ((seVa ? 210 : 84) + Math.sin(h.orb * 5) * 3 - h.z) * Math.min(1, dt * 0.8);
      h.ruido = (h.ruido || 0) - dt; if (h.ruido < 0) { h.ruido = 0.11; sfxAt(h.x, h.y, k => sfx.burst(0.07, 0.13 * k, 240)); }
      if (seVa && dist2(h.x, h.y, cam.x, cam.y) > 1000 * 1000) { heli = null; heliT = 30; return; }
      h.tiro -= dt; const dp = Math.hypot(player.x - h.x, player.y - h.y);
      if (visto && !seVa && dp < 200 && h.tiro <= 0) { tirar(h, Math.atan2(player.y - h.y, player.x - h.x) + rand(-0.13, 0.13), 5, 0.55); if (++h.rafaga >= (nivel >= 5 ? 5 : 3)) { h.rafaga = 0; h.tiro = nivel >= 5 ? 1.7 : 2.6; } else h.tiro = 0.12; }
    }
    function danarHeli(d) { if (!heli || heli.cae) return false; heli.hp -= d; crimen(0.4, 'tiroteo'); if (heli.hp <= 0) { heli.cae = 0.01; showMsg('¡BAJASTE EL HELICÓPTERO!', 2.5); } return true; }
    const balaHeli = b => { // la bala del jugador que pasa por el helicóptero
      if (!heli || heli.cae || b.owner !== 'player' || dist2(heli.x, heli.y, b.x, b.y) > 13 * 13) return false; G.sparks(b.x, b.y, 4); return danarHeli(b.dmg);
    };

    // ---------------------------------------------------------------- patrulla de ronda: algún auto del tránsito, lejos de la vista, pasa a ser un móvil
    function ronda(dt) {
      rondaT -= dt; if (rondaT > 0 || window.Chipa.motor.vacio) return; rondaT = 6;
      if (cars.some(c => c.cop && c.mode === 'ai') || rand() < 0.4) return;
      const c = cars.find(k => k.mode === 'ai' && !k.isBus && !k.route && !k.mission && !k.custom && k.npc && VTYPE[k.type] && !VTYPE[k.type].moto && k.l < 27 && !G.visible(k.x, k.y, 70)); if (!c) return;
      const t = rand() < 0.65 ? 'police' : 'pol_camioneta', V = VTYPE[t]; if (!V) return;
      Object.assign(c, { type: t, color: COLOR[t], spr: G.carSprite(t, COLOR[t]), w: V.w, l: V.l, maxv: V.maxv, acc: V.acc, grip: V.grip, maxSpd: 55 }); equipar(c, t, true);
    }
    function rondaPersigue() { // la ronda que te ve, y la que chocaste, se suman
      for (const c of cars) {
        if (!cop(c) || !c.npc || !c.crew || c === player.car || c.mode === 'cop' || c.leaving) continue;
        if (nivel > 0 && (c.mode === 'phys' || ve(c.x, c.y, 330))) { G.toPhys(c); c.mode = 'cop'; c.maxv = UNIDAD[c.type].caza + nivel * 3; }
        else if (c.mode === 'phys' && Math.hypot(c.vx, c.vy) < 6) c.leaving = true;
      }
    }

    // ---------------------------------------------------------------- un paso
    function paso(dt) {
      if (preso && !player.dead) { player.arrestT += dt; if (player.arrestT > (movil() ? 2 : 1)) G.bust(); } else player.arrestT = 0;
      rafagaT -= dt; tiroT -= dt; ventajaT -= dt; subeT -= dt; llamadosPaso(dt);
      for (let i = peds.length - 1; i >= 0; i--) if (peds[i].cop && peds[i].remove) peds.splice(i, 1);
      if (nivel > 0 && !player.dead) {
        vista(dt);
        if (nivel && !fijo && visto && ventajaT <= 0 && calor < UMBRAL[2]) calor = Math.min(UMBRAL[2], calor + dt * 0.06); // escaparse también suma, hasta tres estrellas
        if (nivel && nivel < objetivo() && subeT <= 0) subir();
      } else if (nivel === 0) { calor = Math.max(0, calor - dt * 0.05); }
      saleT -= dt;
      if (nivel > 0 && saleT <= 0 && !player.dead) { saleT = 3.4 - nivel * 0.35; const t = falta(cuenta()); if (t) mandar(t); }
      if (nivel > 0 && NIVEL[nivel].control && visto && (controlT -= dt) <= 0) controlT = ponerControl() ? 26 : 2;
      heliPaso(dt); subirse(); ronda(dt); rondaPersigue();
      for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (c.cop && c.mode === 'phys' && c !== player.car && !c.mission && dist2(c.x, c.y, cam.x, cam.y) > 1400 * 1400) cars.splice(i, 1); } // móviles abandonados lejos
      let cerca = Infinity; for (const c of cars) if (c.mode === 'cop') cerca = Math.min(cerca, dist2(c.x, c.y, cam.x, cam.y));
      sfx.siren(nivel > 0 ? clamp(1 - Math.sqrt(cerca) / 800, 0, 1) : 0);
    }
    return {
      crimen, buscar, limpiar, paso, autoPaso, piePaso, bajar, crearPie, frena, balaHeli, danarHeli, mandar, equipar,
      nivel: () => nivel, antes() { preso = false; },
      get heli() { return heli; }, get visto() { return nivel > 0 && visto; }, get zona() { return nivel > 0 && !visto ? visto0 : null; }, get calor() { return calor; }, get llamando() { return llamados.length > 0; },
      get baja() { return nivel ? clamp(bajaT / NIVEL[nivel].busca, 0, 1) : 0; }, // de 0 a 1, cuánto falta para que baje una estrella
      ventaja(s) { saleT = Math.max(saleT, s); ventajaT = s + 3; controlT = Math.max(controlT, s + 8); heliT = Math.max(heliT, s + 6); },
      _: { ponerControl, traerHeli() { heliT = 0; } },
    };
  }
  window.POLICIA = { crear, UNIDAD, NIVEL, ROL, COLOR, UMBRAL };
})();
