// CHIPA CITY — pasos nuevos de las misiones (se suman a los de missions.js por Chipa.missions.motor)
//   ruta12   manejar por la mano sin terminar de la Ruta 12 con una carga frágil: pozos, choques y conos
//   acoso    llegar a un lugar con autos que te embisten (o aguantar hasta frenarlos a todos)
//   foto     sacarle una foto a alguien sin que te vea: acercarse por fuera de su cono y quedarse quieto
//   romper   llevarse puestos los carteles de obra
//   vuelo    pasar por aros a distinta altura y saltar en paracaídas
//   rio      perseguir una lancha y mantenerse pegado hasta que alguien salte
//   corso    bailar con una comparsa y que el público responda
//   golf     partido en el Golf Club (Chipa.golf, si está)
//   viaje    elipsis: una toma y aparecés sobre la ruta, a `antes` metros del destino (para no manejar 10 km de campo)
//   limones  sacudir limoneros y juntar lo que cae, con una gansa que no quiere visitas
//   campana  tocar la campana a tiempo con el vaivén
// Los objetivos son lat/lon o nombres de MISSION_PLACES / MAPDATA.poi, nunca px fijos: el mapa puede crecer.
'use strict';
(() => {
  const C = window.Chipa, M = C && C.missions && C.missions.motor; if (!M) return;
  const { STEPS, ACCION, waitTick, setBar, hideBar, say, banner, failRun, rProp, rPerson, rMarker, rUnmark, ring, unring, m2px, px2m, clamp, rand, pick } = M;
  const T = window.THREE, R3 = window.__game && window.__game.R3, CINE = window.CINE, G = C.graph, TS = C.TS;
  const donde = (at, o) => C.missions.resolveAt(at, o || C.player), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ============================================================ MALLAS propias en el mundo (y para abajo: en 3D va -y)
  const MALLAS = [];
  function malla(run, o, x, y, z = 0) { if (!R3 || !T) return null; o.position.set(x, -y, z); o.traverse(q => { if (q.isMesh && !q.userData.plano) q.castShadow = true; q.receiveShadow = true; }); R3.scene.add(o); MALLAS.push({ run, o }); return o; }
  function sacar(o) { const i = MALLAS.findIndex(q => q.o === o); if (i < 0) return; MALLAS.splice(i, 1); R3.scene.remove(o); o.traverse(q => { if (q.geometry && !q.userData.comun) q.geometry.dispose(); }); }
  const mats = {}, mat = (c, o) => { const k = c + JSON.stringify(o || 0); return mats[k] || (mats[k] = new T.MeshLambertMaterial(Object.assign({ color: new T.Color(c) }, o))); };
  const plano = (c, op = 1) => { const k = 'b' + c + op; return mats[k] || (mats[k] = new T.MeshBasicMaterial({ color: new T.Color(c), transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); };
  const caja = (w, l, h, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, l, h), mat(c)); m.position.set(x, y, z); return m; };
  function manchon(r, rnd, jag) { const s = new T.Shape(), n = 13; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r * (1 - jag * (i % n ? rnd() : 0)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new T.ShapeGeometry(s); }
  // un pozo: el borde de tosca, la tierra colorada y el agua que quedó de la última lluvia
  function pozo(r, rnd) {
    const g = new T.Group(), capa = (rr, c, z, jag, op) => { const m = new T.Mesh(manchon(rr, rnd, jag), plano(c, op)); m.position.z = z; m.userData.plano = true; m.renderOrder = 2 + z; g.add(m); };
    capa(r * 1.22, '#8d8578', 0.5, 0.2, 0.9); capa(r, '#6a3a22', 0.6, 0.18); capa(r * 0.8, '#2c1710', 0.7, 0.16); if (rnd() < 0.55) capa(r * 0.52, '#5d8397', 0.8, 0.14, 0.85); return g;
  }
  function cono() { const g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(0.35, 1.7, 5.4, 9), mat('#ff6a1a')); c.rotation.x = Math.PI / 2; c.position.z = 3; const b = new T.Mesh(new T.CylinderGeometry(0.85, 1.25, 1.3, 9), mat('#f4f4ee')); b.rotation.x = Math.PI / 2; b.position.z = 3.4; g.add(c, b, caja(4, 4, 0.5, '#2a2a2e', 0, 0, 0.3)); return g; }
  const textura = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
  function cartel(texto, sub) {
    const g = new T.Group(), t = textura(768, 320, (q, w, h) => { q.fillStyle = '#f2c21a'; q.fillRect(0, 0, w, h); q.fillStyle = '#1c1c20'; for (let i = -1; i < 14; i++) { q.beginPath(); q.moveTo(i * 64, h); q.lineTo(i * 64 + 32, h); q.lineTo(i * 64 + 64, h - 34); q.lineTo(i * 64 + 32, h - 34); q.fill(); } q.textAlign = 'center'; q.font = '900 92px Fredoka, system-ui, sans-serif'; q.fillText(texto, w / 2, 136, w - 40); q.font = '700 44px Fredoka, system-ui, sans-serif'; q.fillText(sub, w / 2, 218, w - 60); });
    const cara = new T.Mesh(new T.BoxGeometry(1.2, 44, 18), [new T.MeshLambertMaterial({ map: t }), new T.MeshLambertMaterial({ map: t }), mat('#8a8a88'), mat('#8a8a88'), mat('#8a8a88'), mat('#8a8a88')]);
    // las caras del cubo miran a ±x: se acomoda la textura para que se lea derecha con z para arriba
    const uv = cara.geometry.attributes.uv; const poner = (i, l) => l.forEach(([u, v], k) => uv.setXY(i * 4 + k, u, v)), P = cara.geometry.attributes.position;
    for (const i of [0, 1]) poner(i, [0, 1, 2, 3].map(k => { const y = P.getY(i * 4 + k), z = P.getZ(i * 4 + k); return [i ? 0.5 - y / 44 : 0.5 + y / 44, 0.5 + z / 18]; }));
    cara.position.z = 19; g.add(cara, caja(1.4, 1.4, 12, '#6a6a68', 0, 15, 6), caja(1.4, 1.4, 12, '#6a6a68', 0, -15, 6)); g.userData.cara = cara; return g;
  }
  // pedazos que saltan y caen solos
  const ESQ = [];
  function esquirlas(run, x, y, cols, n = 18, f = 1) { for (let i = 0; i < n; i++) { const m = malla(run, caja(rand(1, 5), rand(1, 6), rand(0.4, 1.2), pick(cols)), x, y, rand(6, 24)); if (m) ESQ.push({ m, vx: rand(-60, 60) * f, vy: rand(-60, 60) * f, vz: rand(30, 95), g: rand(-6, 6), t: rand(2.4, 4) }); } }
  C.hooks.update.push(dt => {
    for (let i = MALLAS.length - 1; i >= 0; i--) if (M.activa !== MALLAS[i].run) sacar(MALLAS[i].o);
    for (let i = ESQ.length - 1; i >= 0; i--) { const e = ESQ[i], p = e.m.position; if (!e.m.parent || (e.t -= dt) <= 0) { sacar(e.m); ESQ.splice(i, 1); continue; } if (p.z > 0.6) { p.x += e.vx * dt; p.y += e.vy * dt; p.z = Math.max(0.6, p.z + e.vz * dt); e.vz -= 170 * dt; e.m.rotation.x += e.g * dt; e.m.rotation.y += e.g * dt * 0.7; } }
  });
  const quitarAuto = (run, c) => { run.cars.delete(c); if (c === C.player.car) return; const i = C.cars.indexOf(c); if (i >= 0) C.cars.splice(i, 1); };
  const autoMision = (run, x, y, a, o) => { const c = C.makeCar(x, y, a, o); c.mission = true; run.cars.add(c); return c; };

  // ============================================================ CAMINO: una polilínea que se recorre por distancia
  function camino(p) {
    const q = [p[0]]; for (const v of p) { const u = q[q.length - 1]; if (Math.hypot(v[0] - u[0], v[1] - u[1]) > 6) q.push(v); } const S = [0]; for (let i = 1; i < q.length; i++) S.push(S[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const K = { p: q, l: S[S.length - 1], en(s, lado = 0) { s = clamp(s, 0, K.l); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const l = S[b] - S[a] || 1, ux = (q[b][0] - q[a][0]) / l, uy = (q[b][1] - q[a][1]) / l, t = s - S[a]; return { x: q[a][0] + ux * t - uy * lado, y: q[a][1] + uy * t + ux * lado, a: Math.atan2(uy, ux) }; },
      // dónde cae un punto: s a lo largo y t de costado. Busca cerca de s0 para no saltar a otro tramo
      cae(x, y, s0) { let m = { s: 0, t: 1e9 }; for (let i = 0; i + 1 < q.length; i++) { if (s0 !== undefined && (S[i + 1] < s0 - 900 || S[i] > s0 + 1500)) continue; const l = S[i + 1] - S[i] || 1, ux = (q[i + 1][0] - q[i][0]) / l, uy = (q[i + 1][1] - q[i][1]) / l, t = clamp((x - q[i][0]) * ux + (y - q[i][1]) * uy, 0, l), dx = x - q[i][0] - ux * t, dy = y - q[i][1] - uy * t, c = Math.hypot(dx, dy); if (c < Math.abs(m.t)) m = { s: S[i] + t, t: c * (Math.sign(-dx * uy + dy * ux) || 1) }; } return m; } };
    return K;
  }
  // la mano sin terminar de la Ruta 12 (la arma el mapa en window.RUTA12); si no está, el trazado de la ruta que hay
  function ruta12() {
    const R = window.RUTA12; if (R && R.obra && R.obra.length > 1) return { k: camino(R.obra), w: (R.w || 20) * 2, pozos: R.pozos || [], obra: true };
    const a = donde([-27.4795, -58.7834]), b = donde([-27.4470, -58.7487]), e = C.nearestDriveEdge(a[0], a[1]), f = C.nearestDriveEdge(b[0], b[1]), l = e >= 0 && f >= 0 && (M.routeEdges(e, G.ea[f]) || M.routeEdges(e, G.eb[f])); if (!l) return null;
    return { k: camino(l.map(i => [G.nx[G.ea[i]], G.ny[G.ea[i]]]).concat([[G.nx[G.eb[l[l.length - 1]]], G.ny[G.eb[l[l.length - 1]]]]])), w: 34, pozos: [], obra: false };
  }
  C.missions.ruta12 = ruta12;
  if (!(window.MAPDATA.poi || {}).ruta12_obra) { const r = ruta12(); if (r) { const p = r.k.en(120); window.MISSION_PLACES.ruta12_obra = C.px2ll(p.x, p.y); const q = r.k.en(r.k.l * 0.5); window.MISSION_PLACES.ruta12_medio = C.px2ll(q.x, q.y); const f = r.k.en(r.k.l - 40); window.MISSION_PLACES.ruta12_fin = C.px2ll(f.x, f.y); } }

  STEPS.ruta12 = (st, run) => {
    const R = ruta12(); if (!R) return Promise.resolve(); const { k, w } = R, largo = Math.min(k.l, st.largo || 26000), rnd = azar(1865 + run.fallos * 7), facil = Math.min(4, run.fallos);
    let carga = 100, hp = null, s = 0, t0 = 0, cool = 0, afuera = 0, vivoT = 6, lejosMax = 0, rg = null, dicho = 0, gomero = false; const L = [], frases = (st.frases || []).slice();
    // lo que hay en el camino, sorteado de una vez: siempre queda un hueco por donde pasar
    const paso = (st.cada || 330) * (1 + facil * 0.18), ancho = w / 2 - 4;
    for (let q = 520, n = 0; q < largo - 420; q += paso * (0.72 + rnd() * 0.56), n++) {
      const c = rnd(), libre = (rnd() * 2 - 1) * ancho * 0.72;
      if (c < 0.52) { for (const lado of [-0.8, -0.27, 0.27, 0.8]) if (Math.abs(lado * ancho - libre) > 12 && rnd() < 0.8) L.push({ tipo: 'pozo', s: q + (rnd() - 0.5) * 60, lado: lado * ancho, r: 6 + rnd() * 5 }); }
      else if (c < 0.8) { const lado = libre > 0 ? -1 : 1; L.push({ tipo: 'choque', s: q, lado: lado * ancho * 0.55, a: rnd() * 6.28, b: rnd() * 6.28 }); for (let i = 0; i < 3; i++) L.push({ tipo: 'cono', s: q - 46 - i * 13, lado: lado * ancho * (0.9 - i * 0.28) }); }
      else { const lado = rnd() < 0.5 ? -1 : 1; for (let i = 0; i < 6; i++) L.push({ tipo: 'cono', s: q + i * 15, lado: lado * ancho * (1 - i * 0.2) }); L.push({ tipo: 'pozo', s: q + 130, lado: lado * ancho * -0.5, r: 9 }); }
    }
    // con la obra del mapa los pozos y las máquinas ya están (y pegan solos): acá se suman nada más que choques, donde quede media calzada libre
    if (R.obra) {
      const N = R.pozos.map(p => { const c = k.cae(p.x, p.y); return { tipo: 'pozo', s: c.s, lado: c.t, r: p.r, hecho: true }; }), despejado = (q, m) => { if (N.some(o => Math.abs(o.s - q) < 52 + o.r && o.lado * m > -o.r - 2)) return false; for (let a = -60; a <= 60; a += 12) for (const f of [0.25, 0.55, 0.85]) { const p = k.en(q + a, m * ancho * f); if (C.solidPx(p.x, p.y)) return false; } return true; };
      L.length = 0; for (let q = 700, n = 0; q < largo - 600; q += 40) { const m = rnd() < 0.5 ? 1 : -1, lado = despejado(q, m) ? -m : despejado(q, -m) ? m : 0; if (!lado) continue; L.push({ tipo: 'choque', s: q, lado: lado * ancho * 0.6, a: rnd() * 6.28, b: rnd() * 6.28 }); for (let i = 0; i < 3; i++) L.push({ tipo: 'cono', s: q - 52 - i * 14, lado: lado * ancho * (0.9 - i * 0.24) }); n++; q += (rnd() * 500 + 700) * (1 + facil * 0.25); }
      L.push(...N);
    }
    L.sort((a, b) => a.s - b.s);
    const fin = k.en(largo - 40), dano = (n, por) => { carga -= n * (1 - facil * 0.12); if (cool <= 0) { cool = 2.6; if (frases.length) { const f = frases.shift(); frases.push(f); say(st.who, f, 2.6); } } run.stats.carga = Math.max(0, Math.round(carga)); if (carga <= 0) failRun(run, st.onRoto || por); };
    run.timeLeft = Math.round(largo / (st.ritmo || 90) * (1 + facil * 0.2)); run.stats.carga = 100; run.hint = st.hint;
    const poner = o => {
      const p = k.en(o.s, o.lado); o.x = p.x; o.y = p.y; o.on = true;
      if (o.tipo === 'pozo') o.m = o.hecho ? null : malla(run, pozo(o.r, rnd), p.x, p.y);
      else if (o.tipo === 'cono') o.m = malla(run, cono(), p.x, p.y);
      else { M.clearSpot(p.x, p.y, 40, C.player.car); o.c = [[0, 0, o.a], [Math.cos(o.b) * 19, Math.sin(o.b) * 19, o.b]].map(([x, y, a]) => { const c = autoMision(run, p.x + x, p.y + y, a, { type: pick(['sedan', 'pickup', 'sedan', 'suv']) }); c.hp = 24; return c; }); }
    };
    const quitar = o => { o.on = false; if (o.m) sacar(o.m); o.m = null; if (o.c) for (const c of o.c) quitarAuto(run, c); o.c = null; };
    return waitTick(run, dt => {
      const v = M.inVehicle(run); cool -= dt; run.target = null;
      if (!v) return false; if (hp === null) hp = v.hp; const vel = Math.hypot(v.vx, v.vy), c = k.cae(v.x, v.y, t0 ? s : undefined);
      // hasta que no entra a la obra, lo lleva a la entrada
      if (!t0) { const e = k.en(60); if (!rg) rg = ring(run, e.x, e.y, 34, '#ff9f3f', 'Entrada a la obra'); run.target = e; run.override = { hint: st.hintEntrada || 'METETE POR LA MANO SIN TERMINAR DE LA RUTA 12', target: e }; if (run.timeLeft != null) run.timeLeft += dt; if (Math.abs(c.t) < w * 0.7 && c.s < largo * 0.4) { t0 = 1; s = c.s; unring(run, rg); rg = ring(run, fin.x, fin.y, 36, '#80e060', st.destino || 'Santa Ana'); hp = v.hp; } return false; }
      s = c.s; run.target = k.en(Math.min(largo, s + 260));
      for (const o of L) { if (!o.on && !o.ya && o.s > s - 200 && o.s < s + 1150) poner(o); else if (o.on && (o.s < s - 480 || o.s > s + 1500)) { quitar(o); o.ya = o.s < s; }
        if (!o.on || o.tocado || Math.abs(o.s - s) > 60) continue; const q = Math.hypot(o.x - v.x, o.y - v.y);
        if (o.tipo === 'pozo' && q < o.r + 4 && !(v.z > 2)) { o.tocado = true; if (o.hecho) { if (vel > 40) { run.stats.pozos = (run.stats.pozos || 0) + 1; dano(1 + clamp(vel / 190, 0, 1) * 2.2, 'La carga quedó en un pozo de la 12. Como el presupuesto.'); if (M.activa !== run) return false; } } else if (vel > 62) { const f = clamp((vel - 40) / 190, 0.15, 1); C.motor.temblor(0.25 + f * 0.3); C.sfx.burst(0.25, 0.4, 260); C.damageCar(v, 3 + f * 5); hp = v.hp; v.vx *= 0.66; v.vy *= 0.66; v.spin = (v.spin || 0) + rand(-0.5, 0.5) * f; run.stats.pozos = (run.stats.pozos || 0) + 1; dano(3 + f * 7, 'La carga quedó en un pozo de la 12. Como el presupuesto.'); if (M.activa !== run) return false; } }
        else if (o.tipo === 'cono' && q < 9 && vel > 20) { o.tocado = true; if (o.m) { const m = o.m; o.m = null; ESQ.push({ m, vx: v.vx * 0.8 + rand(-20, 20), vy: -v.vy * 0.8 + rand(-20, 20), vz: 55, g: 7, t: 3 }); m.position.z = 1; } C.sfx.burst(0.08, 0.2, 1500); }
      }
      if (v.hp < hp - 1.5) { const n = hp - v.hp; v.hp += n * 0.45; // la chata aguanta: lo frágil es la carga
        dano(n * (R.obra ? 0.32 : 0.7), 'Chocaste tanto que la carga pidió la baja.'); if (M.activa !== run) return false; } hp = v.hp;
      // un choque que pasa adelante tuyo: uno que se cruza sin mirar desde la banquina
      if ((vivoT -= dt) <= 0 && vel > 90 && s < largo - 900) { vivoT = rand(9, 15) * (1 + facil * 0.3); const l = rnd() < 0.5 ? -1 : 1, p = k.en(s + vel * 2 + 90, l * (w / 2 + 34)), q = k.en(s + vel * 2 + 120, -l * 6); if (!C.solidPx(p.x, p.y)) { const a = Math.atan2(q.y - p.y, q.x - p.x), z = autoMision(run, p.x, p.y, a, { type: pick(['sedan', 'pickup']) }); z.vx = Math.cos(a) * 125; z.vy = Math.sin(a) * 125; z.spin = l * 1.4; z.hp = 30; C.sfx.blip(392, 0.4, 0.12); C.sfx.blip(494, 0.4, 0.1); L.push({ tipo: 'choque', s: s + vel * 2 + 90, lado: 0, on: true, x: p.x, y: p.y, c: [z] }); } }
      // la mano asfaltada está cortada
      if (Math.abs(c.t) > w / 2 + 26) { afuera += dt; run.override = { hint: `POR AHÍ ESTÁ CORTADO: VOLVÉ A LA OBRA ${Math.max(0, Math.ceil(12 - afuera))}`, target: k.en(s + 40) }; if (afuera > 12) { failRun(run, st.onAfuera || 'Gendarmería te mandó de vuelta: "La mano buena es para el que inaugura".'); return false; } } else afuera = Math.max(0, afuera - dt * 2);
      if (st.gomeria && !gomero && s / largo > 0.5) { gomero = true; v.hp = Math.min(100, v.hp + 45); C.sfx.blip(700, 0.12, 0.12); banner('<small>GOMERÍA DE CAMPAÑA</small><br>AUTO +45%', 2, 'small'); say(st.gomeria[0], st.gomeria[1], 4); }
      if (st.hitos && dicho < st.hitos.length && s / largo > st.hitos[dicho][0]) { say(st.hitos[dicho][1], st.hitos[dicho][2], 4); dicho++; }
      lejosMax = Math.max(lejosMax, s); setBar((st.carga || 'CARGA').toUpperCase() + ' ' + Math.max(0, Math.round(carga)) + '%', carga / 100, carga > 60 ? '#80e060' : carga > 30 ? '#f0c030' : '#ff4060');
      run.extra = `FALTAN ${((largo - s) * (px2m(1)) / 1000).toFixed(1)} km · ${run.stats.pozos || 0} POZOS COMIDOS`;
      if (largo - s < 70 || d(v, fin) < 60) { hideBar(); for (const o of L) if (o.on) quitar(o); unring(run, rg); run.bonus.push({ label: `${st.carga || 'CARGA'} AL ${Math.round(carga)}%`, money: Math.round(carga * (st.bonus || 8) / 10) * 10 }); banner(`<small>LLEGASTE CON LA CARGA AL</small><br>${Math.round(carga)}%`, 2.4, 'small'); return true; }
      return false;
    });
  };

  // ============================================================ ACOSO: te embisten
  // conductor simple: de lejos sigue las calles, de cerca va derecho
  function conducir(c, o, dt, vmax) {
    const q = c.ia || (c.ia = { v: 0, t: 0, l: [], x: c.x, y: c.y, quieto: 0, atras: 0 }), lejos = d(c, o); let tx = o.x + (o.vx || 0) * 0.35, ty = o.y + (o.vy || 0) * 0.35;
    if (lejos > 230) { if ((q.t -= dt) <= 0) { q.t = 0.9; q.l = (C.findPath(c.x, c.y, o.x, o.y) || []).map(n => [G.nx[n], G.ny[n]]); while (q.l.length > 1 && Math.hypot(q.l[1][0] - q.l[0][0], q.l[1][1] - q.l[0][1]) > Math.hypot(q.l[1][0] - c.x, q.l[1][1] - c.y)) q.l.shift(); } while (q.l.length && Math.hypot(q.l[0][0] - c.x, q.l[0][1] - c.y) < 34) q.l.shift(); if (q.l.length) [tx, ty] = q.l[0]; }
    const g = dif(Math.atan2(ty - c.y, tx - c.x), c.a); q.v = Math.hypot(c.vx, c.vy);
    if (q.atras > 0) { q.atras -= dt; c.a -= clamp(g, -1, 1) * 1.6 * dt; c.vx = -Math.cos(c.a) * 60; c.vy = -Math.sin(c.a) * 60; return lejos; }
    c.a += clamp(g, -1, 1) * 3 * dt * clamp(q.v / 60, 0.35, 1); const v = Math.min(vmax * (Math.abs(g) > 0.9 ? 0.42 : Math.abs(g) > 0.4 ? 0.72 : 1), q.v + 170 * dt), lat = -c.vx * Math.sin(c.a) + c.vy * Math.cos(c.a);
    c.vx = Math.cos(c.a) * v - Math.sin(c.a) * lat * 0.9; c.vy = Math.sin(c.a) * v + Math.cos(c.a) * lat * 0.9;
    if ((q.quieto += dt) > 0.9) { if (Math.hypot(c.x - q.x, c.y - q.y) < 12 && lejos > 40) q.atras = 0.8; q.quieto = 0; q.x = c.x; q.y = c.y; }
    return lejos;
  }
  function aparecer(run, st, o) { // en una calle, fuera de cuadro y detrás de donde vas
    const a = (o.a || 0) + Math.PI; for (let i = 0; i < 26; i++) { const b = a + (i % 2 ? 1 : -1) * i * 0.13, r = 330 + (i % 5) * 45, e = C.nearestDriveEdge(o.x + Math.cos(b) * r, o.y + Math.sin(b) * r); if (e < 0) continue; const x = o.x + Math.cos(b) * r, y = o.y + Math.sin(b) * r, s = clamp((x - G.nx[G.ea[e]]) * G.edx[e] + (y - G.ny[G.ea[e]]) * G.edy[e], 0, G.elen[e]), [px, py] = C.lanePoint(e, s, 1), q = Math.hypot(px - o.x, py - o.y); if (q < 240 || q > 700 || C.solidPx(px, py)) continue;
      M.clearSpot(px, py, 40, C.player.car); const c = autoMision(run, px, py, Math.atan2(o.y - py, o.x - px), Object.assign({ type: st.kind || 'doblecab', color: st.color || '#1c1c22' })); c.hp = st.aguante || 70; return c; }
    return null;
  }
  STEPS.acoso = (st, run) => {
    const fin = st.at ? donde(st.at) : null, p = fin ? (st.mode === 'any' ? { x: fin[0], y: fin[1] } : C.missions.snapDrive(fin[0], fin[1])) : null, r = m2px(st.r || 16), total = Math.max(1, (st.total || 4) - run.fallos), max = Math.max(1, (st.n || 2) - (run.fallos > 1 ? 1 : 0));
    const L = []; let salidos = 0, caidos = 0, t = 0, falta = 0.6, hablo = 0; const frases = (st.frases || []).slice(); if (p) ring(run, p.x, p.y, Math.min(r, 60), '#80e060', st.destino || 'Destino');
    return waitTick(run, dt => {
      t += dt; hablo -= dt; const P = C.player, o = P.car || P; run.hint = st.hint || 'SACÁTELOS DE ENCIMA'; run.target = p;
      for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c.wreck || c.burn > 0 || c.hp <= 0 || !C.cars.includes(c)) { L.splice(i, 1); caidos++; falta = 2.2; C.sfx.blip(660, 0.1, 0.1); banner(`<small>UNO MENOS</small><br>${caidos}/${total}`, 1.3, 'small'); continue; }
        const lejos = conducir(c, o, dt, clamp(lejosV(o) + 40, 130, st.vmax || 235)); if (lejos > 950) { L.splice(i, 1); quitarAuto(run, c); salidos--; continue; }
        if (lejos < 60 && hablo <= 0 && frases.length) { hablo = 7; const f = frases.shift(); frases.push(f); say(st.who || 'Patota', f, 2.8); } }
      if ((falta -= dt) <= 0 && L.length < max && salidos < total) { falta = 2.4; const c = aparecer(run, st, o); if (c) { L.push(c); salidos++; c.mk = rMarker(run, c.x, c.y, '#ff4060', st.nombre || 'Patota', 10); } }
      for (const c of [...run.cars]) if (c.mk) { if (L.includes(c)) { c.mk.x = c.x; c.mk.y = c.y; } else { rUnmark(run, c.mk); c.mk = null; } }
      run.stats.patotas = caidos; run.extra = `${st.nombre || 'PATOTA'}: ${caidos}/${total} AFUERA`;
      if (st.mode !== 'any' && !M.inVehicle(run)) return false;
      if (p) { if (d(o, p) < r) { if (st.frenarTodos && caidos < total) { run.override = { hint: 'PRIMERO SACATE A TODOS DE ENCIMA' }; return false; } for (const c of L) { c.vx *= 0.2; c.vy *= 0.2; } return true; } return false; }
      return caidos >= total;
    });
    function lejosV(o) { return Math.hypot(o.vx || 0, o.vy || 0); }
  };

  // ============================================================ FOTO sin que te vea
  const polaroid = document.createElement('div'); polaroid.id = 'm-polaroid'; polaroid.style.cssText = 'position:fixed;z-index:62;right:7vw;top:14vh;width:min(380px,64vw);background:#f6f2e6;padding:12px 12px 10px;box-shadow:0 14px 34px rgba(0,0,0,.55);transform:rotate(4deg);display:none;font-family:Fredoka,system-ui,sans-serif;font-weight:700;color:#22201c;text-align:center;font-size:17px'; document.body.appendChild(polaroid);
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:61;background:#fff;opacity:0;pointer-events:none;transition:opacity .5s'; document.body.appendChild(flash);
  const seVe = (a, b) => { const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(l / 8); for (let i = 1; i < n; i++) if (C.fijoPx(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
  STEPS.foto = (st, run) => {
    const L = (st.blancos || []).map(b => {
      const q = donde(b.at), [x, y] = C.missions.snapWalk(q[0] + (b.dx || 0), q[1] + (b.dy || 0)), V = [[x, y], ...(b.ronda || [[70, 0]]).map(([a, c]) => C.missions.snapWalk(x + a, y + c))], p = rPerson(run, x, y, b.look || M.lookFor(b.who, null, run));
      const o = { b, p, V, i: 1, espera: 1, gira: 0, alerta: 0, prog: 0, mk: rMarker(run, x, y, '#ff9f3f', b.label || b.who, 10) }; if (R3) { const g = new T.Mesh(new T.CircleGeometry(135, 22, -0.62, 1.24), plano('#ff4a3a', 0.2)); g.userData.plano = true; g.renderOrder = 3; o.cono = malla(run, g, x, y, 0.9); } return o;
    });
    let hechas = 0, pillado = 0, pausa = null; const tope = 3 + run.fallos; run.hint = st.hint || 'ACERCATE SIN QUE TE VEA Y QUEDATE QUIETO PARA SACAR LA FOTO';
    return waitTick(run, dt => {
      if (pausa) { pausa.t -= dt; if (!pausa.foto && pausa.t < 1.9) { pausa.foto = true; flash.style.transition = 'none'; flash.style.opacity = 1; C.sfx.burst(0.05, 0.4, 5000); CINE.foto().then(c => { setTimeout(() => { flash.style.transition = 'opacity .5s'; flash.style.opacity = 0; }, 40); polaroid.innerHTML = ''; if (c) { c.style.cssText = 'width:100%;display:block;margin-bottom:8px'; polaroid.appendChild(c); } polaroid.appendChild(document.createTextNode(pausa ? pausa.o.b.titulo || '' : '')); polaroid.style.display = 'block'; }); }
        if (pausa.t <= 0) { const o = pausa.o; pausa = null; polaroid.style.display = 'none'; CINE.soltar(); if (o.b.linea) say(o.b.linea[0], o.b.linea[1], 4); return hechas >= L.length; } return false; }
      const P = C.player, yo = P.car || P, quieto = Math.hypot(yo.vx || 0, yo.vy || 0) < 9; let cerca = null, bd = 1e9;
      for (const o of L) { if (o.ok) continue; const p = o.p, q = d(p, yo); if (q < bd) { bd = q; cerca = o; }
        // camina su ronda; al llegar se para, mira para los costados y sigue
        if (o.miro > 0) { o.miro -= dt; p.a += clamp(dif(Math.atan2(yo.y - p.y, yo.x - p.x), p.a), -3 * dt, 3 * dt); } else if (o.espera > 0) { o.espera -= dt; p.a += Math.sin(o.espera * 2.1 + o.i) * dt * 1.5; } else { p.walking = true; const [x, y] = o.V[o.i % o.V.length]; if (M.walkTo(p, x, y, dt, 17)) { o.i++; o.espera = rand(2, 4); } }
        const ve = q < 132 && Math.abs(dif(Math.atan2(yo.y - p.y, yo.x - p.x), p.a)) < 0.62 && !P.bus && seVe(p, yo); o.alerta = clamp(o.alerta + dt * (ve ? 1.7 - q / 130 : -0.4), 0, 1); o.ve = ve;
        if (o.cono) { o.cono.position.set(p.x, -p.y, 0.9); o.cono.rotation.z = -p.a; o.cono.material = plano(ve ? '#ff2a2a' : '#ffb03a', ve ? 0.34 : 0.2); }
        o.mk.x = p.x; o.mk.y = p.y;
        if (o.alerta >= 1) { o.alerta = 0; o.miro = 2; o.prog = 0; pillado++; run.stats.pillado = pillado; C.sfx.blip(220, 0.3, 0.14); say(o.b.who, pick(st.enojos || ['¡Eh! ¿Qué mirás?', '¿Vos me estás siguiendo?']), 2.4); if (pillado >= tope) { failRun(run, st.onFail || 'Te vieron tantas veces que ya te saludan.'); return false; } } }
      if (!cerca) return true; run.target = cerca.p; run.extra = `FOTOS ${hechas}/${L.length} · TE VIERON ${pillado}/${tope}`; const a = cerca.p, puede = bd < 150 && bd > 26 && !cerca.ve && seVe(a, yo);
      if (cerca.alerta > 0.05) { setBar(cerca.ve ? '¡TE ESTÁ MIRANDO! SALÍ DE LA LUZ' : 'SE CALMA…', cerca.alerta, '#ff4060'); cerca.prog = 0; }
      else if (puede && quieto) { cerca.prog += dt / 1.5; setBar('ENFOCANDO… NO TE MUEVAS', cerca.prog, '#80e060'); if (cerca.prog >= 1) { hideBar(); cerca.ok = true; hechas++; rUnmark(run, cerca.mk); if (cerca.cono) sacar(cerca.cono); pausa = { o: cerca, t: 3.6 }; CINE.charla(a, a, 3.4); } }
      else { hideBar(); cerca.prog = Math.max(0, cerca.prog - dt); if (bd < 210) run.override = { hint: cerca.ve ? 'TE VE: PONETE A SUS ESPALDAS' : puede ? 'AHORA: QUEDATE QUIETO' : 'ACERCATE POR DONDE NO MIRA', target: a }; }
      return false;
    });
  };

  // ============================================================ ROMPER carteles de obra
  STEPS.romper = (st, run) => {
    const L = (st.carteles || []).map((c, i) => { const q = donde(c.at), dp = C.missions.snapDrive(q[0] + (c.dx || 0), q[1] + (c.dy || 0)), m = R3 && malla(run, cartel(c.texto || 'PRÓXIMAMENTE', c.sub || ''), dp.x, dp.y); if (m) m.rotation.z = -dp.a; M.clearSpot(dp.x, dp.y, 40, C.player.car); return { x: dp.x, y: dp.y, a: dp.a, m, c, mk: rMarker(run, dp.x, dp.y, '#ff9f3f', c.sub || 'Cartel', 12) }; });
    let hechos = 0; const total = L.length; run.hint = st.hint || 'LLEVATE PUESTOS LOS CARTELES'; const boom = C.explode; let golpes = [];
    const cerrar = v => { C.explode = boom; return v; }; C.explode = (...a) => { if (a[0] && isFinite(a[0].x)) golpes.push(a[0]); return boom(...a); };
    return waitTick(run, () => {
      const P = C.player, o = P.car || P, v = Math.hypot(o.vx || 0, o.vy || 0); let cerca = null, bd = 1e9;
      for (const q of L) { if (q.ok) continue; const l = d(q, o); if (l < bd) { bd = l; cerca = q; }
        const lx = (o.x - q.x) * Math.cos(q.a) + (o.y - q.y) * Math.sin(q.a), ly = -(o.x - q.x) * Math.sin(q.a) + (o.y - q.y) * Math.cos(q.a);
        if ((P.car && v > 55 && Math.abs(lx) < o.l / 2 + 6 && Math.abs(ly) < 22 + o.w / 2) || golpes.some(g => Math.hypot(g.x - q.x, g.y - q.y) < 60)) {
          q.ok = true; hechos++; rUnmark(run, q.mk); if (q.m) sacar(q.m); C.motor.temblor(0.5); C.sfx.burst(0.5, 0.6, 700); C.sfx.blip(130, 0.3, 0.2); esquirlas(run, q.x, q.y, ['#f2c21a', '#1c1c20', '#8a8a88'], 22); esquirlas(run, q.x, q.y, ['#7ac07a', '#3c9a5a', '#d8e8c8'], st.plata ? 26 : 0, 0.8);
          if (P.car) { o.vx *= 0.7; o.vy *= 0.7; } if (q.c.linea) say(q.c.linea[0], q.c.linea[1], 3.6); banner(`<small>${M.esc(q.c.sub || 'CARTEL ABAJO')}</small><br>${hechos}/${total}`, 1.7, 'small'); } }
      golpes = []; run.target = cerca; run.extra = `CARTELES ${hechos}/${total}`; if (cerca && bd < 120 && P.car && v < 55) run.override = { hint: '¡CON ENVIÓN! ACELERÁ Y PASALO POR ARRIBA', target: cerca }; if (cerca && !P.car && bd < 60) run.override = { hint: 'A PIE NO: CON UN AUTO O CON ALGO QUE EXPLOTE', target: cerca };
      return hechos >= total ? cerrar(true) : false;
    }).then(cerrar);
  };

  // ============================================================ VUELO
  STEPS.vuelo = (st, run) => {
    const VM = 4, techo = q => { const f = window.AVION && AVION.TIPO[q]; return ((f && f.techo) || AVION.TECHO) - 8; }, tipo = st.kind || 'avion', max = techo(tipo);
    const A = (st.aros || []).map(a => { const q = donde(a.at); return { x: q[0] + (a.dx || 0), y: q[1] + (a.dy || 0), z: Math.min(max, (a.alto <= 1 ? a.alto * max : a.alto * VM)), a }; }); let i = 0, m = null, mk = null, giro = 0; const S = st.salto && (q => ({ x: q[0], y: q[1] }))(donde(st.salto.at)); let salto = false;
    const poner = () => { if (m) sacar(m); m = null; if (mk) rUnmark(run, mk); const q = A[i] || S; mk = q ? rMarker(run, q.x, q.y, A[i] ? '#f0c030' : '#80e060', A[i] ? 'Aro ' + (i + 1) : 'Salto', 40) : null; if (!A[i] || !R3) return; const u = A[i - 1] || C.player, g = new T.Group(), an = Math.atan2(-(q.y - u.y), q.x - u.x); for (const [R, t, c] of [[78, 5, '#f0c030'], [68, 2, '#ffffff']]) { const o = new T.Mesh(new T.TorusGeometry(R, t, 8, 40), new T.MeshBasicMaterial({ color: new T.Color(c) })); g.add(o); } g.rotation.order = 'ZYX'; g.rotation.set(0, Math.PI / 2, an); m = malla(run, g, q.x, q.y, q.z); };
    poner(); return waitTick(run, dt => {
      const P = C.player, c = P.car; giro += dt; if (m) { const e = 1 + Math.sin(giro * 4) * 0.03; m.scale.set(e, e, e); }
      if (i >= A.length && !S) { if (mk) rUnmark(run, mk); return true; }
      if (S && i >= A.length) { run.target = S; const q = d(P, S), r = m2px(st.salto.r || 40);
        if (P.para) { salto = true; run.hint = st.salto.hintAire || 'GUIÁ EL PARACAÍDAS HASTA EL PUNTO'; return false; }
        if (!c || !c.fly) { run.hint = st.salto.hintPie || 'LLEGÁ AL PUNTO MARCADO'; if (q < r) { run.stats.salto = salto; return true; } return false; }
        run.hint = st.salto.hint || 'SOBREVOLÁ EL PUNTO Y SALTÁ (ENTER)'; run.extra = `ALTURA ${Math.round(c.z / VM)} m · FALTAN ${Math.round(px2m(q))} m`; if (q < 520 && c.z > 60) run.override = { hint: '¡AHORA! ENTER PARA SALTAR', target: S }; return false; }
      if (!c || !c.fly || c.wreck) { if (P.para) { run.override = { hint: 'TE FALTARON AROS: VOLVÉ A LA PISTA POR OTRO AVIÓN' }; return false; } let b = null, bd = 1e12; for (const q of C.cars) if (q.fly && !q.wreck && (q.type === tipo || !st.kind)) { const l = d(q, P); if (l < bd) { bd = l; b = q; } } const pu = !b && window.ZONAS && ZONAS.puestos && ZONAS.puestos[tipo]; run.override = { hint: st.hintSubir || 'SUBITE A LA AVIONETA (ENTER)', target: b || (pu ? { x: (pu[0][0] + 0.5) * TS, y: (pu[0][1] + 0.5) * TS } : null) }; if (run.timeLeft != null) run.timeLeft += dt; return false; }
      const q = A[i], dz = c.z - q.z, l = d(c, q); run.target = q; run.hint = q.a.hint || st.hint || 'PASÁ POR LOS AROS'; run.extra = `ARO ${i + 1}/${A.length} · VAS A ${Math.round(c.z / VM)} m · EL ARO ESTÁ A ${Math.round(q.z / VM)} m ${dz < -34 ? '<b>▲ SUBÍ</b>' : dz > 34 ? '<b>▼ BAJÁ</b>' : '<b>✓</b>'}`;
      if (l < 82 && Math.abs(dz) < 62) { i++; C.sfx.blip(660 + i * 90, 0.14, 0.14); C.sfx.blip(990 + i * 90, 0.2, 0.1); banner(`<small>ARO</small><br>${i}/${A.length}`, 1.1, 'small'); if (q.a.linea) say(q.a.linea[0], q.a.linea[1], 4); poner(); }
      return false;
    });
  };

  // ============================================================ RÍO: persecución en lancha
  const CEL = 44;
  function porAgua(P) { // camino por el agua que pasa por los puntos, lejos de la orilla
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 -= 900; y0 -= 900; x1 += 900; y1 += 900; const W = Math.ceil((x1 - x0) / CEL), H = Math.ceil((y1 - y0) / CEL), seco = LANCHAS.seco, w = new Uint8Array(W * H), hondo = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) w[j * W + i] = seco(x0 + (i + 0.5) * CEL, y0 + (j + 0.5) * CEL) ? 0 : 1;
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) { let k = 1; for (let b = -2; b <= 2 && k; b++) for (let a = -2; a <= 2; a++) if (!w[(j + b) * W + i + a]) { k = 0; break; } hondo[j * W + i] = k; }
    const cel = ([x, y]) => { const i0 = Math.floor((x - x0) / CEL), j0 = Math.floor((y - y0) / CEL); let m = -1, bd = 1e9; for (let r = 0; r < 34 && m < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= W || j >= H || !hondo[j * W + i]) continue; const q = a * a + b * b; if (q < bd) { bd = q; m = j * W + i; } } return m; };
    let r = []; for (let k = 0; k + 1 < P.length; k++) { const a = cel(P[k]), b = cel(P[k + 1]); if (a < 0 || b < 0) return null; const prev = new Int32Array(W * H).fill(-1), q = [a]; prev[a] = a; for (let i = 0; i < q.length && prev[b] < 0; i++) { const u = q[i]; for (const n of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (hondo[u + n] && prev[u + n] < 0) { prev[u + n] = u; q.push(u + n); } } if (prev[b] < 0) return null; const l = []; for (let n = b; n !== a; n = prev[n]) l.push(n); l.push(a); r = r.concat(l.reverse().map(n => [x0 + (n % W + 0.5) * CEL, y0 + (Math.floor(n / W) + 0.5) * CEL])); }
    return r.map((p, i) => { let x = 0, y = 0, n = 0; for (let j = Math.max(0, i - 4); j <= Math.min(r.length - 1, i + 4); j++) { x += r[j][0]; y += r[j][1]; n++; } return [x / n, y / n]; });
  }
  STEPS.rio = (st, run) => {
    const ruta = window.LANCHAS && porAgua(st.por.map(q => donde(q))); if (!ruta || ruta.length < 6) { console.warn('[misiones] sin camino por el agua'); return M.notice(run, 'EL RÍO ESTÁ MUY BAJO: SE ESCAPARON SOLOS', 2.5); }
    const aLaIda = camino(ruta), [x, y] = ruta[2], a = Math.atan2(ruta[3][1] - y, ruta[3][0] - x), c = C.makeCar(x, y, a, { type: st.kind || 'crucero', color: st.color, mode: 'phys', npc: true }); Object.assign(c, { agua: true, mission: true, hp: 400, crucero: 0, spd: 0, palada: 0 }); run.cars.add(c);
    const mk = rMarker(run, x, y, '#ff4060', st.nombre || 'La lancha', 14); let sale = false, pegado = 0, tira = 4, lejosT = 0, hablo = 5; const B = [], hace = (st.pegado || 9) * (1 - 0.12 * Math.min(4, run.fallos)), frases = (st.frases || []).slice(); let esp = null;
    return waitTick(run, dt => {
      const P = C.player, v = P.car; mk.x = c.x; mk.y = c.y;
      if (!v || !v.agua || v.wreck) {
        if (!sale) { let b = null, bd = 1e12; for (const q of LANCHAS.amarras) if (q.apta && !/^remo/.test(q.type) && !q.ida) { const l = d(q, P); if (l < bd) { bd = l; b = q; } } if (!b || bd > 1500) { if (!esp) { const o = LANCHAS.orilla({ x, y, a, l: 33, w: 12 }, 1200); esp = { x: ruta[0][0], y: ruta[0][1] }; if (o) esp = { x: o[0], y: o[1] }; } } run.target = b || esp; run.hint = st.hintSubir || 'SUBITE A UNA LANCHA EN EL MUELLE (ENTER)'; if (run.timeLeft != null) run.timeLeft += dt; return false; }
        run.override = { hint: 'VOLVÉ A UNA LANCHA', target: c }; lejosT += dt; if (lejosT > 25) failRun(run, st.onFail || 'Se fueron río arriba y vos en la orilla.'); return false; }
      if (!sale) { sale = true; c.mode = 'agua'; c.ruta = ruta; c.ri = 3; c.npc = true; if (st.sale) say(st.sale[0], st.sale[1], 3.4); }
      const l = d(v, c); run.target = c; run.hint = st.hint || 'PEGATE A LA LANCHA'; hablo -= dt;
      c.crucero = l < 90 ? 118 : l < 260 ? 138 : l < 620 ? 112 : 74; if (c.mode !== 'agua' && !c.wreck) { c.mode = 'agua'; }
      // van tirando tambores para que choques
      if ((tira -= dt) <= 0 && l < 420) { tira = rand(2.6, 4.4); const o = R3 && malla(run, (() => { const g = new T.Group(), m = new T.Mesh(new T.CylinderGeometry(4, 4, 9, 12), mat(pick(['#c8303a', '#2a6aa8', '#e8a020']))); m.rotation.z = Math.PI / 2; g.add(m); return g; })(), c.x - Math.cos(c.a) * 34, c.y - Math.sin(c.a) * 34, 2); if (o) B.push({ o, x: c.x - Math.cos(c.a) * 34, y: c.y - Math.sin(c.a) * 34, t: 14 }); C.sfx.burst(0.15, 0.2, 500); if (hablo <= 0 && frases.length) { hablo = 6; const f = frases.shift(); frases.push(f); say(st.who, f, 3); } }
      for (let i = B.length - 1; i >= 0; i--) { const q = B[i]; q.t -= dt; q.o.position.z = 2 + Math.sin(q.t * 3) * 0.8; q.o.rotation.z += dt * 0.6; const h = Math.hypot(q.x - v.x, q.y - v.y) < 15; if (h) { C.damageCar(v, 11); v.vx *= 0.45; v.vy *= 0.45; C.motor.temblor(0.4); C.sfx.burst(0.3, 0.5, 400); run.stats.tambores = (run.stats.tambores || 0) + 1; } if (h || q.t < 0) { sacar(q.o); B.splice(i, 1); } }
      const cerca = l < 78 + run.fallos * 10; pegado = clamp(pegado + dt * (cerca ? 1 : -0.35), 0, hace); setBar(cerca ? st.barra || '¡AGUANTALA PEGADA!' : 'ACERCATE MÁS', pegado / hace, '#80e060'); run.extra = `DISTANCIA ${Math.round(px2m(l))} m`;
      if (l > 1100) { lejosT += dt; run.override = { hint: `¡SE TE VAN! ${Math.ceil(9 - lejosT)}`, target: c }; if (lejosT > 9) { failRun(run, st.onFail || '¡Se perdieron entre las islas!'); return false; } } else lejosT = 0;
      if (c.ri >= ruta.length - 4) { c.ruta = ruta.reverse(); c.ri = 3; } // llegó al final: pega la vuelta
      if (pegado >= hace) { hideBar(); rUnmark(run, mk); c.mode = 'phys'; c.vx *= 0.3; c.vy *= 0.3; for (const q of B) sacar(q.o); return true; } return false;
    });
  };
  C.missions.porAgua = porAgua;

  // ============================================================ VIAJE: corta camino entre dos lugares lejanos
  STEPS.viaje = async (st, run) => {
    const a = donde(st.desde), b = donde(st.at), e = C.nearestDriveEdge(a[0], a[1]), f = C.nearestDriveEdge(b[0], b[1]), l = M.routeEdges(e, G.ea[f]) || M.routeEdges(e, G.eb[f]), P = C.player; if (!l || !l.length || P.dead) return;
    let falta = m2px(st.antes || 2500), i = l.length - 1; while (i > 0 && falta > G.elen[l[i]]) falta -= G.elen[l[i--]];
    const [x, y] = C.lanePoint(l[i], clamp(G.elen[l[i]] - falta, 0, G.elen[l[i]]), 1), ang = Math.atan2(G.edy[l[i]], G.edx[l[i]]);
    await CINE.tomas([{ x: b[0], y: b[1], zoom: 0.62, tilt: 58, giro: 20, secs: 4.6, a: { x: b[0], y: b[1], zoom: 0.8, giro: 0 }, text: st.text || 'Un rato después…' }]); if (M.activa !== run) return;
    M.clearSpot(x, y, 60, P.car); let c = P.car && !P.car.fly && !P.car.agua ? P.car : null; if (P.car && !c) P.car = null; C.teleport(x, y);
    if (!c) { c = autoMision(run, x, y, ang, { type: st.auto || 'sedan' }); P.car = c; c.mode = 'player'; }
    Object.assign(c, { x, y, a: ang, vx: Math.cos(ang) * 60, vy: Math.sin(ang) * 60 }); P.x = x; P.y = y; if (c.hp < 70) c.hp = 70;
  };

  // ============================================================ LIMONES
  // Pararse al lado de un limonero lo sacude y caen limones; se juntan pisándolos. La gansa corre a quien ande por el limonar:
  // si te alcanza, se te caen dos (quedan en el piso, se pueden volver a juntar).
  function gansa() { const g = new T.Group(), b = (r, c, x, z, l = 1, h = 1) => { const m = new T.Mesh(new T.SphereGeometry(r, 9, 7), mat(c)); m.scale.set(l, 1, h); m.position.set(x, 0, z); g.add(m); return m; }; b(2.3, '#f6f5ee', 0, 3.4, 1.4, 0.95); b(0.95, '#f6f5ee', -3.2, 4.4, 1.3, 0.8); g.add(caja(1, 1, 4.6, '#f6f5ee', 2.7, 0, 6.6)); b(1.1, '#f6f5ee', 3, 9, 1.15); g.add(caja(1.6, 0.8, 0.6, '#f08a24', 4.7, 0, 8.8)); for (const e of [-1, 1]) { g.add(caja(0.3, 0.3, 0.4, '#1a1a1a', 3.7, e * 0.85, 9.4)); const p = caja(0.5, 0.5, 2, '#f08a24', 0, e * 0.9, 1); p.userData.pata = e; g.add(p); const al = caja(3.6, 0.5, 2, '#e4e3da', -0.4, e * 2.3, 4); al.userData.ala = e; g.add(al); } return g; }
  STEPS.limones = (st, run) => {
    const Q = window.QUINTA_LIMONES; if (!Q) return Promise.resolve();
    const pide = Math.max(6, (st.pide || 12) - run.fallos * 2), P = C.player, n = Math.min(Q.arboles.length, Math.ceil(pide / 3) + 2), piso = [], rnd = azar(731 + run.fallos * 31);
    // árboles sorteados, separados entre sí
    const A = []; for (let k = 0; A.length < n && k < 400; k++) { const q = Q.arboles[Math.floor(rnd() * Q.arboles.length)]; if (A.every(a => d(a, q) > (k < 200 ? 62 : 20))) A.push({ x: q.x, y: q.y, prog: 0, listo: false }); }
    for (const a of A) a.rg = ring(run, a.x, a.y, 13, '#d8e03a', 'Limonero');
    let lleva = 0, aviso = 0; const G0 = { x: Q.gansa.x, y: Q.gansa.y, a: 0, t: 0, calma: 3, grito: 0, m: malla(run, gansa(), Q.gansa.x, Q.gansa.y) }, vel = st.vel || 50;
    const cae = (x, y, r0, r1) => { const a = rand(0, 6.283), r = rand(r0, r1), q = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }; if (C.solidPx(q.x, q.y)) { q.x = x + Math.cos(a) * 5; q.y = y + Math.sin(a) * 5; } q.z = 9; q.vz = rand(8, 26); q.t = 0; const o = new T.Mesh(new T.SphereGeometry(1.5, 8, 6), mat('#f4d92a', { emissive: 0x4a3c00 })); o.scale.set(1.25, 1, 1); q.m = malla(run, o, x, y, 9); q.x0 = x; q.y0 = y; piso.push(q); };
    return waitTick(run, dt => {
      const pie = !P.car && !P.bus, quieto = pie && Math.hypot(P.x - (run.lx || 0), P.y - (run.ly || 0)) < 30 * dt; run.lx = P.x; run.ly = P.y;
      if (!pie) run.override = { hint: 'Los limones se juntan a pie: bajate (ENTER)' };
      // sacudir
      let cerca = null, bd = 1e9; for (const a of A) if (!a.listo) { const q = d(P, a); if (q < bd) { bd = q; cerca = a; } }
      if (cerca && pie && bd < 19) {
        if (quieto) { cerca.prog += dt; setBar('SACUDIENDO EL LIMONERO…', cerca.prog / 1.3, '#d8e03a'); if (cerca.prog >= 1.3) { cerca.listo = true; unring(run, cerca.rg); hideBar(); C.sfx.burst(0.25, 0.25, 700); for (let i = 0; i < 4; i++) cae(cerca.x, cerca.y, 11, 24); } } else { hideBar(); run.override = { hint: 'Quedate quieto para sacudir el limonero' }; }
      } else hideBar();
      // los que cayeron
      for (let i = piso.length - 1; i >= 0; i--) { const q = piso[i]; q.t += dt; const k = Math.min(1, q.t / 0.45); q.vz -= 120 * dt; q.z = Math.max(1.4, q.z + q.vz * dt); if (q.z <= 1.4 && q.vz < -20) q.vz *= -0.4; if (q.m) { q.m.position.set(q.x0 + (q.x - q.x0) * k, -(q.y0 + (q.y - q.y0) * k), q.z); q.m.rotation.z += dt * 2 * (1 - k); }
        if (k === 1 && pie && d(P, q) < 9) { lleva++; piso.splice(i, 1); if (q.m) sacar(q.m); C.sfx.blip(700 + lleva * 25, 0.07, 0.1); } }
      // la gansa
      const g = G0, dp = d(g, P), adentro = pie && Q.dentro(P.x, P.y); g.calma -= dt; g.grito -= dt; aviso -= dt; g.t += dt;
      const va = adentro && g.calma <= 0 && dp < 330 ? P : g.calma > 0 && dp < 60 ? { x: g.x * 2 - P.x, y: g.y * 2 - P.y } : d(g, Q.gansa) > 14 ? Q.gansa : null;
      if (va) { const a = Math.atan2(va.y - g.y, va.x - g.x), v = (va === P ? vel * (1 - 0.1 * Math.min(4, run.fallos)) : 26) * dt; g.a += clamp(dif(a, g.a), -4 * dt, 4 * dt); const x = g.x + Math.cos(g.a) * v, y = g.y + Math.sin(g.a) * v; if (!C.solidPx(x, g.y)) g.x = x; if (!C.solidPx(g.x, y)) g.y = y; }
      if (va === P && g.grito <= 0) { g.grito = rand(2.4, 4); C.sfx.blip(310, 0.09, 0.14); setTimeout(() => C.sfx.blip(240, 0.14, 0.14), 100); }
      if (adentro && g.calma <= 0 && dp < 9) { g.calma = 5; const k = Math.min(2, lleva); lleva -= k; for (let i = 0; i < k; i++) cae(P.x, P.y, 14, 26); C.sfx.burst(0.2, 0.3, 1200); banner(`<small>¡TE PICÓ POCHA!</small><br>${k ? 'SE TE CAYERON ' + k + ' LIMONES' : 'Y ESO QUE NO LLEVABAS NADA'}`, 1.8, 'small'); run.stats.picotazos = (run.stats.picotazos || 0) + 1; }
      if (g.m) { g.m.position.set(g.x, -g.y, 0); g.m.rotation.z = -g.a; const f = va ? Math.sin(g.t * 16) : 0; for (const o of g.m.children) { if (o.userData.pata) o.position.x = f * o.userData.pata * 1.1; if (o.userData.ala) o.rotation.x = va === P ? o.userData.ala * (0.5 + 0.4 * Math.sin(g.t * 22)) : 0; } }
      // si se acabaron los árboles y no alcanza, vuelven a cargar
      if (!cerca && !piso.length && lleva < pide) for (const a of A.slice(0, 2)) { a.listo = false; a.prog = 0; a.rg = ring(run, a.x, a.y, 13, '#d8e03a', 'Limonero'); }
      let pr = null, bp = 1e9; for (const q of piso) { const z = d(P, q); if (z < bp) { bp = z; pr = q; } }
      run.hint = st.hint || 'SACUDÍ LOS LIMONEROS MARCADOS Y JUNTÁ LO QUE CAE'; run.extra = `LIMONES ${Math.min(lleva, pide)}/${pide}`; run.target = pr && bp < 70 ? pr : cerca || pr;
      return lleva >= pide;
    });
  };

  // ============================================================ CORSO
  STEPS.corso = (st, run) => {
    let b = null, espera = 0; const pide = clamp((st.pide || 0.5) - run.fallos * 0.1, 0.2, 1); run.hint = st.hint || 'BAILÁ: FLECHAS AL RITMO';
    if (!C.corsos) return Promise.resolve(); const largar = () => { for (let i = 0; i < 8; i++) { let h; try { h = C.corsos.cabeza(i); } catch (e) { break; } if (isFinite(h) && h > 60 && h < 900) { C.corsos.empezar(i); return; } } };
    { const h = C.vida ? C.vida.S.hora : 21; if (h < 20 && h > 4 && C.vida.setHora) C.vida.setHora(20.7); } const pista = donde('corsodromo'); run.target = { x: pista[0], y: pista[1] };
    return waitTick(run, dt => { espera += dt; const q = C.corsos.baile; if (q) { b = q; run.extra = `PÚBLICO ${Math.round(q.bien / Math.max(1, q.notas.filter(n => n.ok || n.mal).length) * 100)}% · PEDÍS ${Math.round(pide * 100)}%`; return false; }
      if (!b) { if (espera > 1 && (espera % 1) < dt) largar(); run.extra = 'ESPERÁ LA COMPARSA…'; if (espera > 40) return true; return false; }
      const vistas = b.notas.filter(n => n.ok || n.mal).length, r = b.bien / Math.max(1, vistas); run.stats.baile = r; if (vistas < b.notas.length * 0.5) { failRun(run, 'Dejaste la comparsa por la mitad. Las plumas no perdonan.'); return false; } if (r < pide) { failRun(run, st.onFail || 'La tribuna bostezó. Dos pies izquierdos.'); return false; } return true; });
  };

  // ============================================================ GOLF
  STEPS.golf = async (st, run) => { const o = Object.assign({}, st.opts); o.dificultad = Math.max(1, (o.dificultad || 3) - run.fallos); o.empateGana = run.fallos > 0; const r = await M.external(run, st, 'golf', q => q.play(o), 'GOLF'); if (r && M.activa === run) run.stats.golf = [r.golpes, r.golpesRival]; };

  // ============================================================ CAMPANA
  const LC = document.createElement('canvas'); LC.id = 'm-campana'; LC.width = 1040; LC.height = 640; LC.style.cssText = 'position:fixed;left:50%;bottom:15vh;transform:translateX(-50%);width:min(520px,92vw);z-index:33;display:none;cursor:pointer'; document.body.appendChild(LC); const lx = LC.getContext('2d');
  let toque = null; const tan = (f, v = 0.2) => { for (const [k, a, t] of [[1, 1, 2.6], [2.01, 0.55, 1.9], [2.76, 0.4, 1.3], [5.4, 0.16, 0.5]]) C.sfx.blip(f * k, t, v * a); };
  C.missions.tan = tan;
  LC.addEventListener('click', () => { if (toque) toque(); }); C.hooks.keydown.push(e => { if (!toque || !/^(Space|Enter|NumpadEnter)$/.test(e.code)) return false; if (!e.repeat) toque(); return true; });
  STEPS.campana = (st, run) => {
    const N = st.veces || 7; let n = 0, t = 0, brillo = 0, mal = 0, usado = -1, ang = 0; LC.style.display = 'block'; const P = C.player; run.hint = st.hint || 'TOCÁ CUANDO LA CAMPANA LLEGA A LA PUNTA (ESPACIO)';
    toque = () => { const w = 1.75 + n * 0.09, f = Math.sin(t * w), lado = Math.floor(t * w / Math.PI); if (Math.abs(f) > 0.8 - run.fallos * 0.05 && lado !== usado) { usado = lado; n++; brillo = 1; tan(196 * [1, 1.125, 1.25, 1.333, 1.5, 1.667, 2][(n - 1) % 7]); C.motor.temblor(0.12); if (st.voces && st.voces[n - 1]) say(st.voces[n - 1][0], st.voces[n - 1][1], 2.4); } else { mal++; C.sfx.burst(0.08, 0.2, 240); } };
    const cerrar = v => { toque = null; LC.style.display = 'none'; return v; };
    const vig = setInterval(() => { if (M.activa !== run) { clearInterval(vig); cerrar(); } }, 200);
    return waitTick(run, dt => {
      const w = 1.75 + n * 0.09; t += dt; brillo = Math.max(0, brillo - dt * 1.4); ang = Math.sin(t * w) * 0.62; P.vx = P.vy = 0; run.extra = `CAMPANADAS ${n}/${N}`; run.stats.campanaMal = mal;
      const g = lx, W = 1040, H = 640; g.clearRect(0, 0, W, H); g.save(); g.translate(W / 2, 60); const punta = Math.abs(ang) > 0.62 * 0.8;
      g.strokeStyle = 'rgba(12,10,16,.8)'; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, 440, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62); g.stroke(); for (const s of [1, -1]) { g.strokeStyle = punta && Math.sign(ang) === s ? '#80ff90' : '#f0c030'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 440, Math.PI / 2 + s * 0.5, Math.PI / 2 + s * 0.62, s < 0); g.stroke(); }
      g.rotate(-ang); g.fillStyle = '#3a2418'; g.fillRect(-9, -40, 18, 90); g.shadowColor = 'rgba(255,214,110,' + brillo + ')'; g.shadowBlur = 90 * brillo; const gr = g.createLinearGradient(-150, 0, 150, 0); gr.addColorStop(0, '#6a4210'); gr.addColorStop(0.35, '#e8b850'); gr.addColorStop(0.55, '#fff0b0'); gr.addColorStop(0.75, '#b87e24'); gr.addColorStop(1, '#583408'); g.fillStyle = gr; g.beginPath(); g.moveTo(-52, 60); g.quadraticCurveTo(0, 14, 52, 60); g.bezierCurveTo(88, 120, 78, 230, 150, 310); g.quadraticCurveTo(0, 350, -150, 310); g.bezierCurveTo(-78, 230, -88, 120, -52, 60); g.fill(); g.shadowBlur = 0; g.strokeStyle = 'rgba(70,38,6,.65)'; g.lineWidth = 6; for (const y of [96, 268, 286]) { g.beginPath(); g.moveTo(-64 - (y - 96) * 0.36, y); g.quadraticCurveTo(0, y + 26, 64 + (y - 96) * 0.36, y); g.stroke(); } g.fillStyle = 'rgba(70,38,6,.8)'; g.font = '700 26px Georgia, serif'; g.textAlign = 'center'; g.fillText('LO DE TODOS', 0, 190); g.fillStyle = '#4a2c0c'; g.beginPath(); g.arc(-Math.cos(t * w) * 40, 352, 24, 0, 7); g.fill(); g.restore();
      for (let i = 0; i < N; i++) { g.beginPath(); g.arc(W / 2 + (i - (N - 1) / 2) * 62, 596, 19, 0, 7); g.fillStyle = i < n ? '#f0c030' : 'rgba(12,10,16,.75)'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#f4f0d8'; g.stroke(); }
      return n >= N && brillo < 0.25 ? cerrar(true) : false;
    }).then(cerrar);
  };

  for (const k of ['ruta12', 'acoso', 'foto', 'romper', 'vuelo', 'rio', 'corso', 'golf', 'campana', 'limones']) ACCION.add(k);
})();
