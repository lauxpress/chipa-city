// CHIPA CITY — el clima: una masa de aire que cambia sola mientras se juega, con las costumbres de Corrientes. El viento norte trae calor y
// humedad, la humedad termina en tormenta, y atrás del frente entra el viento sur, que despeja y refresca. De madrugada, con humedad, niebla.
//   CLIMA.V        lo que hay ahora, de 0 a 1 salvo temp (°C) y dir (hacia dónde sopla, en radianes del mapa: 0 este, +y sur)
//   CLIMA.fijar(e) deja siempre ese estado (un id de ESTADOS), o 'auto' para que cambie solo. Menú → Opciones → Clima
//   CLIMA.agarre   1 en seco; lo usan los autos al frenar y doblar (game.js)
//   CLIMA.caminar  cuánto apura el paso un vecino por la lluvia; CLIMA.paraguas(p) dice si lleva y de qué color
// Lo que se ve (gotas, charcos, relámpagos, nubes, niebla) lo dibuja clima3d.js. Un día dura 24 minutos: una hora de juego, un minuto.
// Para probar: #clima=tormenta al final de la dirección. Este archivo va antes de game.js.
(function () {
  'use strict';
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const S4 = Math.PI / 2;
  // dura: horas de juego · masa: cuánto corre la temperatura · hum: hacia dónde lleva la humedad del aire
  const ESTADOS = {
    despejado: { n: 'Despejado', i: '☀️', dura: [5, 11], nubes: 0.05, lluvia: 0, niebla: 0, viento: 0.25, elec: 0, polvo: 0, dir: 0.64, masa: 0, hum: 0.5 },
    algo: { n: 'Algo nublado', i: '🌤️', dura: [4, 8], nubes: 0.42, lluvia: 0, niebla: 0, viento: 0.35, elec: 0, polvo: 0, dir: 0.64, masa: 0, hum: 0.6 },
    norte: { n: 'Viento norte', i: '🥵', dura: [4, 7], nubes: 0.16, lluvia: 0, niebla: 0, viento: 0.72, elec: 0, polvo: 1, dir: S4, masa: 5, hum: 0.95 },
    nublado: { n: 'Nublado', i: '☁️', dura: [2, 5], nubes: 0.9, lluvia: 0, niebla: 0, viento: 0.35, elec: 0, polvo: 0, dir: 0.64, masa: -1, hum: 0.75 },
    garua: { n: 'Garúa', i: '🌦️', dura: [2, 4], nubes: 0.95, lluvia: 0.22, niebla: 0.12, viento: 0.2, elec: 0, polvo: 0, dir: 0.64, masa: -2, hum: 0.8 },
    lluvia: { n: 'Lluvia', i: '🌧️', dura: [2, 4.5], nubes: 1, lluvia: 0.62, niebla: 0.06, viento: 0.45, elec: 0.1, polvo: 0, dir: -0.5, masa: -3, hum: 0.7 },
    tormenta: { n: 'Tormenta', i: '⛈️', dura: [2, 3.5], nubes: 1, lluvia: 1, niebla: 0, viento: 1, elec: 1, polvo: 0, dir: -0.78, masa: -5, hum: 0.55 },
    sur: { n: 'Viento sur', i: '🍃', dura: [4, 8], nubes: 0.22, lluvia: 0, niebla: 0, viento: 0.66, elec: 0, polvo: 0, dir: -S4, masa: -7, hum: 0.2 },
    niebla: { n: 'Niebla', i: '🌫️', dura: [2, 4], nubes: 0.35, lluvia: 0, niebla: 1, viento: 0.06, elec: 0, polvo: 0, dir: 0.64, masa: -1, hum: 0.8 },
  };
  const MEDIA = [27.5, 27, 25.5, 22, 18.5, 16, 15.5, 17.5, 19.5, 22.5, 24.5, 26.5]; // temperatura media de cada mes en Corrientes
  const MES = new Date().getMonth(), CALOR = (MEDIA[MES] - 15.5) / 12; // 0 pleno invierno, 1 pleno verano: las tormentas son cosa del calor; la garúa, del frío
  // a qué puede pasar cada estado y con qué ganas (h: hora, u: humedad)
  const SIGUE = {
    despejado: (h, u) => ({ algo: 3, norte: 2.4, niebla: h > 2 && h < 6.5 ? 9 * Math.max(0, u - 0.4) : 0 }),
    algo: (h, u) => ({ despejado: 1.6, nublado: 2.6 * u, norte: 2, niebla: h > 2 && h < 6.5 ? 6 * Math.max(0, u - 0.4) : 0 }),
    norte: (h, u) => ({ tormenta: (1.5 + 3 * CALOR) * u, nublado: 1.4, algo: 0.6 }),
    nublado: (h, u) => ({ garua: (3 - 2 * CALOR) * u, lluvia: 2.6 * u, tormenta: 2 * CALOR * u, algo: 1.6 }),
    garua: (h, u) => ({ nublado: 2, lluvia: 1.2, algo: 0.8 }),
    lluvia: (h, u) => ({ garua: 1, nublado: 1.5, tormenta: 0.9 * CALOR, sur: 1.1 }),
    tormenta: () => ({ lluvia: 1.6, sur: 3 }),
    sur: () => ({ despejado: 4, algo: 1 }),
    niebla: () => ({ despejado: 3, algo: 2 }),
  };
  const V = { nubes: 0.05, lluvia: 0, niebla: 0, viento: 0.25, elec: 0, polvo: 0, dir: 0.64, temp: 25, masa: 0, hum: 0.55, suelo: 0, charcos: 0, rayo: 0, corte: 0 };
  const KEY = 'chipa_clima_v1';
  let est = 'despejado', resta = rnd(3, 6), modo = 'auto', enMision = false;
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && ESTADOS[o.est]) { est = o.est; resta = +o.resta || 1; for (const k of ['masa', 'hum', 'suelo', 'charcos']) if (isFinite(o[k])) V[k] = +o[k]; clavar(); }
  } catch (e) { /* sin guardado */ }
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify({ est, resta, masa: V.masa, hum: V.hum, suelo: V.suelo, charcos: V.charcos })); } catch (e) { /* lleno */ } };
  function clavar() { const E = ESTADOS[est]; for (const k of ['nubes', 'lluvia', 'niebla', 'viento', 'elec', 'polvo', 'dir']) V[k] = E[k]; } // sin transición

  const CLIMA = window.CLIMA = {
    V, ESTADOS, get estado() { return est; }, get modo() { return modo; }, rayos: [], activo: true,
    get agarre() { return 1 - 0.36 * V.suelo * (0.55 + 0.45 * V.lluvia) * (enMision ? 0.5 : 1); }, // en las misiones, la mitad: los relojes se ajustaron en seco
    get transito() { return 1 - 0.24 * V.lluvia - 0.22 * V.niebla; },
    get caminar() { return V.lluvia > 0.15 ? 1 + 1.1 * V.lluvia : 1; },
    get gente() { return 1 - 0.62 * V.lluvia; },
    paraguas(p) { if (V.lluvia < 0.1 || p.monstruo || p.cop || p.dead) return null; if (p.pgs === undefined) p.pgs = Math.random() < 0.55 ? pick(['#1f2430', '#c8323a', '#2f62b0', '#e0b030', '#2f8a5a', '#8a4aa0', '#e8e4da']) : null; return p.pgs; },
    cartel: () => ESTADOS[est].i + ' ' + Math.round(V.temp) + '°',
    paso, // (dt en segundos, hora): lo llama el juego; suelto sirve para probar (tools/probar_clima.js)
    poner(e) { if (!ESTADOS[e]) return; est = e; resta = rnd(...ESTADOS[e].dura); },
    fijar(e) { modo = ESTADOS[e] ? e : 'auto'; if (modo === 'auto') return; CLIMA.poner(e); V.masa = ESTADOS[e].masa; clavar(); V.suelo = ESTADOS[e].lluvia > 0 ? 1 : 0; V.charcos = ESTADOS[e].lluvia; },
    frase() { const l = FRASES[est]; return l && Math.random() < 0.45 ? pick(l) : null; },
  };
  const FRASES = {
    norte: ['Este viento norte trae agua.', 'Con el norte me duele la cabeza.', 'Ndeee, qué bochorno.', 'Me molestan los huesos: va a llover.'],
    nublado: ['Está para torta frita.', 'Entrá la ropa, por las dudas.', 'Se está armando, mirá.'],
    garua: ['Esto no moja, chamigo.', 'Garúa finita, la peor.', '¿Sale una torta frita?'],
    lluvia: ['¡Dejé la ropa afuera!', 'Lindo día para mate y torta frita.', 'Cuidado que resbala.', 'El patio ya es una laguna.'],
    tormenta: ['¡Qué refucilo!', '¿A ustedes también se les cortó?', '¡Tapá los espejos!', '¡Se viene el cielo abajo!', '¡Desenchufá la heladera!'],
    sur: ['Por fin refrescó.', 'Limpió lindo el viento sur.', 'Sacá la camperita.'],
    niebla: ['No se ve el puente.', 'Andá despacio, que no se ve nada.', 'Parece que el río se vino encima.'],
  };

  // ------------------------------------------------------------ la simulación
  function cambiar(h) {
    const op = SIGUE[est](h, V.hum); let t = 0; for (const k in op) t += op[k];
    let r = Math.random() * t, sig = est; for (const k in op) { r -= op[k]; if (r <= 0) { sig = k; break; } }
    CLIMA.poner(sig);
  }
  function paso(dt, h) { // dt en segundos reales; una hora de juego son 60
    const dh = dt / 60, E = ESTADOS[est], ir = (k, a, seg) => { V[k] += (a - V[k]) * (1 - Math.exp(-dt / seg)); };
    if (modo === 'auto') { resta -= dh; if (est === 'niebla' && h > 9.5 && h < 22) resta = Math.min(resta, 0); if (resta <= 0) cambiar(h);
      if (h > 3 && h < 6.5 && ['despejado', 'algo', 'nublado'].includes(est) && Math.random() < dh * 0.55 * Math.max(0, V.hum - 0.4)) CLIMA.poner('niebla'); } // sube del río antes de que aclare
    ir('nubes', E.nubes, 22); ir('viento', E.viento, 11); ir('niebla', E.niebla, 30); ir('polvo', E.polvo, 25); ir('elec', E.elec, 12);
    { const d = Math.atan2(Math.sin(E.dir - V.dir), Math.cos(E.dir - V.dir)); V.dir += d * (1 - Math.exp(-dt / 15)); }
    // primero se cierra el cielo y se levanta el viento; recién entonces cae el agua, a ráfagas
    const t = performance.now() / 1000, raf = E.lluvia ? 0.9 + 0.1 * Math.sin(t * 0.23) + 0.08 * Math.sin(t * 0.61 + 2) : 1;
    ir('lluvia', clamp(E.lluvia * raf * sst(0.55, 0.9, V.nubes), 0, 1), E.lluvia > V.lluvia ? 9 : 7); if (V.lluvia < 0.004) V.lluvia = 0;
    ir('hum', E.hum, 240); ir('masa', E.masa, E.masa < V.masa ? 25 : 90);
    const sol = sst(6, 9, h) * (1 - sst(16, 19.5, h)) * (1 - 0.8 * V.nubes);
    V.temp = MEDIA[MES] + V.masa - 5.2 * Math.cos((h - 3) / 12 * Math.PI) * (1 - 0.5 * V.nubes) - 2 * V.lluvia;
    // el suelo se moja rápido y se seca con el sol, el viento y el calor; los charcos tardan más en armarse y en irse
    const seca = (0.35 + 1.1 * sol + 0.6 * V.viento + 0.02 * Math.max(0, V.temp - 15)) * (V.lluvia > 0.02 ? 0 : 1);
    V.suelo = clamp(V.suelo + V.lluvia * dt / 7 - seca * dt / 170, 0, V.lluvia > 0.02 ? Math.max(V.suelo, Math.min(1, 0.55 + V.lluvia)) : 1);
    V.charcos = clamp(V.charcos + V.lluvia * dt / 34 - seca * dt / 300, 0, 1);
    if (V.niebla > 0.4) V.suelo = Math.max(V.suelo, 0.35 * V.niebla); // el rocío
  }
  // en el modo plano (#2d) no hay con qué dibujarlo: queda siempre despejado
  function apagar() { CLIMA.activo = false; est = 'despejado'; modo = 'despejado'; clavar(); V.suelo = V.charcos = 0; }

  // ------------------------------------------------------------ enganche con el juego
  function boot() {
    const C = window.Chipa; if (!C || C.clima) return; C.clima = CLIMA;
    const R3 = () => window.__game && window.__game.R3, P = C.player, SUAVE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!R3()) { apagar(); return; }
    const m = /clima=(\w+)/.exec(location.hash); if (m) CLIMA.fijar(m[1]);
    const hora = () => C.vida ? C.vida.S.hora : 12, apo = () => !!(C.zombies && C.zombies.activa);
    const truenos = []; let sig = 4, ant = est, guardaT = 5;
    function refucilo() {
      const cerca = Math.random() < 0.3; let km = rnd(0.5, 3.2), fuerza = 0.55;
      if (cerca && !(P.z > 200)) { // cae a la vista, nunca arriba del jugador
        const a = rnd(0, Math.PI * 2), d = rnd(110, 330), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * 0.8;
        km = 0.05; fuerza = 1; CLIMA.rayos.push({ x, y, t: 0, semilla: Math.random() * 1e6 | 0 });
        for (let i = 0; i < 14; i++) C.motor.parts.push({ x, y, vx: rnd(-70, 70), vy: rnd(-70, 70), life: rnd(0.2, 0.6), max: 0.6, kind: 'fire', size: 1 });
        for (const p of C.peds) if (!p.dead && !p.cop && !p.mission && !p.monstruo && Math.hypot(p.x - x, p.y - y) < 130) { p.state = 'flee'; p.flee = 3; p.fx = x; p.fy = y; p.t = 0; }
        if (V.corte <= 0 && !enMision && (hora() > 18.5 || hora() < 6.5) && Math.random() < 0.4) { V.corte = rnd(30, 55); if (C.vida && C.vida.libre()) C.vida.card('SE CORTÓ LA LUZ', 'Cayó un rayo en la línea', 'El barrio quedó a oscuras. En el grupo ya preguntan todos lo mismo: «¿a ustedes también se les cortó?»', 6); }
      }
      destellos.push({ t: 0, f: fuerza * (SUAVE ? 0.25 : 1), eco: rnd(0.1, 0.22) }); truenos.push({ t: km / 0.34 * 0.6, v: clamp(1.05 - km * 0.24, 0.25, 1), cerca: km < 0.2 });
    }
    const destellos = [];
    C.hooks.update.push(dt => {
      enMision = !!(C.missions && C.missions.active); paso(dt, hora());
      if (ant !== est) { ant = est; if (C.vida) C.vida.refrescar(); if (modo === 'auto' && !enMision && !C.motor.vacio && AVISO[est] && C.vida && C.vida.libre()) C.vida.card('EL TIEMPO', ESTADOS[est].n, AVISO[est], 5); }
      if (V.corte > 0 && (V.corte -= dt) <= 0) { V.corte = 0; if (C.vida && C.vida.libre()) C.showMsg('VOLVIÓ LA LUZ', 2); }
      if (V.elec > 0.06 && !apo() && (sig -= dt * V.elec) <= 0) { sig = rnd(3.5, 10); refucilo(); }
      let f = 0; for (let i = destellos.length - 1; i >= 0; i--) { const q = destellos[i]; q.t += dt; f = Math.max(f, q.f * Math.max(Math.exp(-q.t * 11), q.t > q.eco ? 0.6 * Math.exp(-(q.t - q.eco) * 7) : 0)); if (q.t > 1.2) destellos.splice(i, 1); }
      V.rayo = f < 0.01 ? 0 : f;
      for (let i = CLIMA.rayos.length - 1; i >= 0; i--) if ((CLIMA.rayos[i].t += dt) > 0.5) CLIMA.rayos.splice(i, 1);
      for (let i = truenos.length - 1; i >= 0; i--) if ((truenos[i].t -= dt) <= 0) { C.sfx.trueno(truenos[i].v, truenos[i].cerca); truenos.splice(i, 1); }
      if ((guardaT -= dt) <= 0) { guardaT = 5; if (modo === 'auto') guardar(); }
    });
    // el ruido de fondo: adentro de un auto la lluvia suena apagada, en el techo; en pausa o en otra pantalla, nada
    setInterval(() => {
      const k = C.state === 'play' && !C.modal && !C.paused && !apo() && !(P.z > 500) ? 1 : 0, adentro = P.car && !(C.VTYPE[P.car.type] || {}).moto || P.bus;
      C.sfx.ambiente('lluvia', k * Math.pow(V.lluvia, 0.7) * (adentro ? 0.13 : 0.17), adentro ? 900 : 5200, 250);
      const t = performance.now() / 1000, rf = 0.6 + 0.25 * Math.sin(t * 0.5) + 0.15 * Math.sin(t * 1.27);
      C.sfx.ambiente('viento', k * Math.max(0, V.viento - 0.42) * (adentro ? 0.16 : 0.34) * rf, 300 + 260 * rf, 90);
    }, 160);
    if (C.vida) C.vida.refrescar();
  }
  const AVISO = {
    norte: 'Sopla el norte: calor, humedad y polvo. Por acá se sabe lo que viene después.', tormenta: 'Se viene del sur. El asfalto mojado patina: frená antes.',
    sur: 'Pasó el frente. Entró el viento sur, limpio y fresco.', niebla: 'Subió la niebla del río. Manejá con cuidado.', lluvia: 'Se largó. El asfalto mojado patina: frená antes.',
  };
  addEventListener('load', boot);
})();
