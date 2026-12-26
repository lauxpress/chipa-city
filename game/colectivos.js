// CHIPA CITY — colectivos: los recorridos (recorridos.js), el diseño de cada línea, las paradas y el modelo 3D.
// Se carga después de map.js y antes de distrito.js, que parte dos calles y corrige los recorridos que pasan por ahí.
//   COLECTIVOS.DISENO     colores por línea (también los usa el sprite del modo plano, en game.js)
//   COLECTIVOS.paradas()  arma las paradas sobre los recorridos (lo llama game.js cuando ya están los faroles)
//   COLECTIVOS.modelo()   lo usa render3d.js: una malla por colectivo visible, con el dibujo de su línea y ramal
(function () {
  'use strict';
  const MD = window.MAPDATA; if (!MD) return;
  const RC = window.RECORRIDOS;
  if (RC && RC.tramos === MD.edges.length / 4) MD.routes = RC.routes;
  else if (RC) console.warn('colectivos.js: recorridos.js es de otro mapa; correr tools/make_recorridos.py');

  // base: chapa; franja: color de la línea; techo; dibujo: cómo va pintado el costado. La familia roja y blanca es la de los
  // colectivos de Corrientes; el color que distingue a cada línea es invención del juego.
  // 101 a 106 siguen fotos de coches reales (2005; la 102, una pintura de 2016), sin logos de empresa. 108, 109, 110 y AERO son inventados.
  // frente / cola: color de esa cara si no es el de base; alto: hasta dónde sube el zócalo, medido desde abajo.
  const DISENO = {
    101: { base: '#f4f3ee', franja: '#7fbcd6', extra: '#2f7fb8', techo: '#f4f3ee', dibujo: 'zocalo', alto: 104 },
    102: { base: '#c3c6c8', franja: '#d8202c', extra: '#f4f3ee', techo: '#d8202c', dibujo: 'cenefa', frente: '#d8202c', cola: '#d8202c' },
    103: { base: '#f4f3ee', franja: '#96223a', extra: '#27356e', techo: '#96223a', dibujo: 'franja', frente: '#96223a', cola: '#96223a' },
    104: { base: '#f4f3ee', franja: '#b3243c', extra: '#b3243c', techo: '#f4f3ee', dibujo: 'zocalo', alto: 46 },
    105: { base: '#f4f3ee', franja: '#d42a34', extra: '#2b3170', techo: '#f4f3ee', dibujo: 'tricolor', frente: '#d42a34', cola: '#2b3170' },
    106: { base: '#f4f3ee', franja: '#cf2a30', extra: '#f2c93a', techo: '#f4f3ee', dibujo: 'zocalo', alto: 104, frente: '#cf2a30' },
    108: { base: '#c8282a', franja: '#f0b428', extra: '#f4f3ee', techo: '#c8282a', dibujo: 'diagonal' },
    109: { base: '#f4f3ee', franja: '#d02a2a', extra: '#3a3f4a', techo: '#e8e8e4', dibujo: 'franjas' },
    110: { base: '#7c1a2c', franja: '#e6c25a', extra: '#f4f3ee', techo: '#f4f3ee', dibujo: 'ola' },
    AERO: { base: '#1d4e8f', franja: '#5fc0e8', extra: '#ffffff', techo: '#f4f3ee', dibujo: 'ola' },
  };
  const diseno = l => DISENO[l] || DISENO[104];
  const nombre = (l, r) => l === 'AERO' ? 'AEROBUS' : l + (r ? ' ' + r : '');
  const cartel = {}; // 108A → a dónde va, en cada sentido
  for (const r of MD.routes || []) if (r.name) {
    const p = r.name.replace(/\(.*?\)/g, '').split(/ \/ | - /).map(s => s.trim().replace(/VIV\./, ' VIV.')).filter(Boolean);
    cartel[r.line + r.ramal + r.dir] = r.dir === 'IDA' ? p[p.length - 1] : p[0];
  }

  // ================================================================ paradas
  // Una cada ~250 m por recorrido. Si otra línea ya tiene parada en la misma cuadra, se comparte. Van pasando la mitad de la
  // cuadra, sobre la vereda de la derecha, donde la vereda alcanza y no hay otra columna.
  const PARADAS = new Map(); // tramo → { e, s, x, y, a, lineas }
  function paradas({ graph: { nx, ny, ea, edx, edy, elen }, edgeProf, lanePoint, stopDist, esVereda, esCantero, maneja, ocupado, enPuente, solido, add, hash }) {
    const nueva = e => {
      if (PARADAS.has(e)) return PARADAS.get(e);
      PARADAS.set(e, null); if (elen[e] < 150 || enPuente(e)) return null;
      const p = edgeProf(e); if (!p) return null;
      const ux = edx[e], uy = edy[e], rx = -uy, ry = ux, fin = elen[e] - Math.max(30, stopDist(e)) - 36;
      // en las avenidas con colectora no hay vereda al lado del carril: la parada va en el cantero que las separa
      for (const cantero of [false, true]) for (let s = fin; s > 60; s -= 14) {
        const cx = nx[ea[e]] + ux * s, cy = ny[ea[e]] + uy * s; let d = cantero ? 16 : Math.max(4, p.c + p.h - 8), k = 0;
        while (k < 30 && maneja(cx + rx * (d + k), cy + ry * (d + k))) k++;
        if (k >= 30) continue; d += k + 4;
        const x = cx + rx * d, y = cy + ry * d, [lx, ly] = lanePoint(e, s, 1); if ((x - lx) ** 2 + (y - ly) ** 2 > 46 * 46) continue; // el colectivo quedaría lejos del poste
        if (!(cantero ? esCantero : esVereda)(x, y) || solido(x, y) || ocupado(x, y, 15)) continue;
        // refugio: hace falta vereda libre a lo largo de los 26 px que mide, y lugar para pasar por atrás
        let refugio = hash(Math.round(x), Math.round(y), 61) < 0.7;
        for (let t = -32; t <= 0 && refugio; t += 4) for (const o of [0, 4, 8]) { const X = x + ux * t + rx * o, Y = y + uy * t + ry * o; if (maneja(X, Y) || solido(X, Y)) refugio = false; }
        if (refugio && ocupado(x - ux * 16 + rx * 4, y - uy * 16 + ry * 4, 20)) refugio = false;
        const q = { e, s: s - 22, x, y, a: Math.atan2(uy, ux), lineas: new Set(), refugio };
        PARADAS.set(e, q); add({ x, y, ux: -rx, uy: -ry, kind: 'parada', parada: q }); return q;
      }
      return null;
    };
    for (const r of MD.routes || []) {
      let d = 900;
      for (const e of r.edges) {
        const ya = PARADAS.get(e);
        if (d + elen[e] > (ya ? 760 : 1250)) { const q = nueva(e); if (q) { q.lineas.add(r.line + r.ramal); d = 0; continue; } }
        d += elen[e];
      }
    }
    for (const [e, q] of PARADAS) if (!q) PARADAS.delete(e);
    return PARADAS;
  }
  const paraEn = (c, e) => { const q = PARADAS.get(e); return q && q.lineas.has(c.line + c.ramal) ? q : null; };

  // ---- gente esperando: aparece cuando la parada está cerca y sube cuando para el colectivo
  addEventListener('chipa-ready', () => {
    const C = window.Chipa, L = [...PARADAS.values()], grilla = new Map(), G = 900, k = (x, y) => Math.floor(y / G) * 4096 + Math.floor(x / G); let t = 0, reloj = 0;
    for (const q of L) { const i = k(q.x, q.y); if (!grilla.has(i)) grilla.set(i, []); grilla.get(i).push(q); }
    C.paradas = L;
    const gente = q => {
      const n = 1 + Math.floor(Math.random() * 3), ux = Math.cos(q.a), uy = Math.sin(q.a), l = [];
      for (let i = 0; i < n; i++) {
        const s = -6 - i * 6.5 - Math.random() * 2, o = q.refugio ? 3.5 : 1 + Math.random() * 3, x = q.x + ux * s - uy * o, y = q.y + uy * s + ux * o;
        if (C.solidPx(x, y)) continue;
        l.push({ x, y, vx: 0, vy: 0, z: 0, a: q.a - Math.PI / 2 + (Math.random() - 0.5) * 1.2, dead: true, stand: true, vida: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: C.pedSprites(C.randomOutfit()) });
      }
      return l;
    };
    C.hooks.update.push(dt => {
      reloj += dt; if ((t -= dt) > 0) return; t = 0.5;
      const o = C.cam, cerca = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of grilla.get(k(o.x + i * G, o.y + j * G)) || []) if ((q.x - o.x) ** 2 + (q.y - o.y) ** 2 < 850 * 850) cerca.push(q);
      for (const q of cerca) {
        const lejos = (q.x - o.x) ** 2 + (q.y - o.y) ** 2 > 420 * 420;
        if (!q.gente && lejos && reloj > (q.vuelve || 0)) q.gente = gente(q); // nunca aparecen a la vista
        if (q.gente) for (const p of q.gente) if (!C.peds.includes(p)) C.peds.push(p);
      }
    });
    C.colectivoParado = (q, c) => { // ya abrió la puerta: suben todos
      if (!C.player.car && !C.player.bus && (q.x - C.player.x) ** 2 + (q.y - C.player.y) ** 2 < 70 * 70) c.stopT = 7; // te espera
      if (!q.gente) return; for (const p of q.gente) { const i = C.peds.indexOf(p); if (i >= 0) C.peds.splice(i, 1); } q.gente = null; q.vuelve = reloj + 25;
    };
  });

  // ================================================================ viajar de pasajero
  // En la parada, ENTER elige qué línea esperar; con el colectivo frenado, ENTER del lado de la puerta paga el boleto y sube.
  // Arriba, ENTER toca el timbre y se baja en la parada siguiente (o en el momento, si está frenado) y ESPACIO adelanta el viaje.
  // El jugador queda en player.bus; el colectivo lo sigue manejando el tráfico (updateAI).
  const BOLETO = 20, viaje = { tomar: () => false, paso() {} };
  addEventListener('chipa-ready', () => {
    const C = window.Chipa, P = C.player, g = C.graph, ui = document.getElementById('bondi'), d2 = (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2;
    const destino = (l, r, dir) => cartel[l + r + dir] || 'CENTRO', html = t => String(t).replace(/[<&]/g, ''), cartelito = c => `<span class="ln">${nombre(c.line, c.ramal)} → ${html(destino(c.line, c.ramal, c.dir))}</span>`;
    let q = null, lineas = [], sel = 0, esperaT = 0, buscoT = 0, pedida = false, linea = null, lineaT = 0, prox = '', clave = '';
    const mostrar = h => { if (h !== clave) { clave = h; ui.innerHTML = h; ui.style.display = h ? 'block' : 'none'; } };

    // calle de la parada y la que cruza en la esquina que sigue
    const esquina = p => {
      const a = C.streetName(p.x, p.y), n = g.eb[p.e];
      for (const e of g.out[n]) { const b = C.streetName(g.nx[n] + g.edx[e] * Math.min(60, g.elen[e] * 0.6), g.ny[n] + g.edy[e] * Math.min(60, g.elen[e] * 0.6)); if (b && b !== a) return ((a ? a + ' y ' : '') + b).replace(/ \(.*?\)/g, ''); }
      return a || 'la próxima';
    };
    const proxima = c => { for (let i = c.ri; i < c.route.length; i++) { const p = paraEn(c, c.route[i]); if (p && c.enParada !== p.e && (i > c.ri || c.s < p.s + 4)) return p; } return null; };

    // ---- espera: qué líneas paran acá y cuál viene
    const rutasDe = p => MD.routes.filter((r, i, l) => p.lineas.has(r.line + r.ramal) && r.edges.includes(p.e) && l.findIndex(o => o.line === r.line && o.ramal === r.ramal && o.edges.includes(p.e)) === i);
    const falta = (c, r) => { // px que le faltan para llegar a la parada, o null si ya pasó
      let d = -c.s; for (let i = c.ri; i < c.route.length; i++) { if (c.route[i] === q.e) { d += q.s; return d > -4 ? d : null; } d += g.elen[c.route[i]]; if (d > 9000) return null; }
      return null;
    };
    const libres = r => C.cars.filter(c => c.isBus && c.mode === 'ai' && c.route && !c.mission && c.line === r.line && c.ramal === r.ramal);
    const enCamino = r => { let m = null; for (const c of libres(r)) { const d = falta(c, r); if (d !== null && (!m || d < m.d)) m = { c, d }; } return m; };
    // si no viene ninguno cerca, el más lejano de esa línea aparece unas cuadras antes, donde no se lo ve
    const acercar = r => {
      const l = libres(r).sort((a, b) => d2(b.x, b.y, P.x, P.y) - d2(a.x, a.y, P.x, P.y)), c = l[0]; if (!c) return;
      const vuelta = MD.routes.find(o => o.line === r.line && o.ramal === r.ramal && o.dir !== r.dir);
      let i = r.edges.indexOf(q.e), d = q.s, ruta = r;
      for (let n = 0; n < 80; n++) {
        if (--i < 0) { if (ruta !== r || !vuelta) return; ruta = vuelta; i = ruta.edges.length - 1; }
        const e = ruta.edges[i]; d += g.elen[e]; if (d < 700 || g.elen[e] < 60) continue; if (d > 3000) return;
        if (C.ponerBus(c, ruta, i, g.elen[e] * 0.4)) return;
      }
    };
    const paradaCerca = () => { let m = null, b = 46 * 46; for (const p of C.paradas) { const d = d2(p.x, p.y, P.x, P.y); if (d < b) { b = d; m = p; } } return m; };
    // colectivo frenado con la puerta (el costado derecho) hacia el jugador
    const abierto = () => {
      let m = null, b = 1e9;
      for (const c of C.cars) {
        if (!c.isBus || c.mode !== 'ai' || !c.route || c.mission || c.wreck || c.burn > 0 || c.spd > 4 || Math.abs((c.z || 0) - (P.z || 0)) > 8) continue;
        const dx = P.x - c.x, dy = P.y - c.y, f = Math.cos(c.a), s = Math.sin(c.a), lon = Math.abs(dx * f + dy * s), der = -dx * s + dy * f, lim = c.stopT > 0 ? 44 : 24;
        if (der > 0 && der < c.w / 2 + lim && lon < c.l / 2 + 12 && der + lon < b) { b = der + lon; m = c; }
      }
      return m;
    };

    // ENTER a pie, cuando no había otra cosa para hacer. auto: el que se robaría
    viaje.tomar = auto => {
      const c = abierto();
      if (c) {
        if (C.wantedLevel() > 0) { C.showMsg('EL CHOFER NO TE ABRE: TE BUSCA LA CANA', 2.5); return true; }
        const paga = P.score >= BOLETO; if (paga) P.score -= BOLETO;
        P.bus = c; P.arriba = false; pedida = false; linea = null; lineaT = 0; prox = ''; c.stopT = Math.min(c.stopT || 0, 1.2);
        C.showMsg(paga ? `BOLETO: −$${BOLETO}` : 'NO TE ALCANZA: EL CHOFER TE HACE LA GAUCHADA', 2); C.sfx.blip(880, 0.08, 0.1); C.sfx.blip(1180, 0.12, 0.08); return true;
      }
      if (auto || !q || lineas.length < 2) return false;
      sel = (sel + 1) % lineas.length; esperaT = 0; buscoT = 0; C.sfx.blip(520, 0.06, 0.08); return true;
    };
    const bajar = (c, msg) => {
      const f = Math.cos(c.a), s = Math.sin(c.a), alto = C.enAlto(c); let x, y, ok = false;
      const probar = (lado, d, k) => { const o = lado * (c.w / 2 + d); x = c.x + f * k - s * o; y = c.y + s * k + f * o; return alto ? d < 8 : [[-3, -3], [3, -3], [-3, 3], [3, 3]].every(v => !C.solidPx(x + v[0], y + v[1])); };
      // primero la vereda de la derecha; si no hay, cualquier lugar libre pegado al colectivo
      for (let d = 6; d <= 46 && !ok; d += 4) for (const k of [18, 0, -14]) if (probar(1, d, k) && (C.tileAtPx(x, y) === C.T.SIDE || C.tileAtPx(x, y) === C.T.MEDIAN)) { ok = true; break; }
      for (const l of [1, -1]) for (let d = 6; d <= 30 && !ok; d += 6) for (const k of [18, 0, -18]) if (probar(l, d, k)) { ok = true; break; }
      if (!ok) return false;
      P.bus = null; P.x = x; P.y = y; P.vx = P.vy = 0; P.a = c.a + Math.PI / 2; P.onBridge = c.onBridge; P.arriba = false; P.z = c.z || 0;
      if (C.gps === linea) C.gps = null; linea = null; mostrar(''); C.sfx.engine(false, 0, false); if (msg) C.showMsg(msg, 2.2); return true;
    };
    viaje.paso = (dt, enter) => {
      const c = P.bus;
      if (P.car || !C.cars.includes(c) || c.mode === 'player') { P.bus = null; if (C.gps === linea) C.gps = null; C.sfx.engine(!!P.car, 0, false); return; }
      P.x = c.x; P.y = c.y; P.vx = c.vx; P.vy = c.vy; P.z = c.z || 0; P.a = c.a; P.onBridge = c.onBridge; C.sfx.engine(true, c.spd * 0.8, false);
      const v = Math.hypot(c.vx, c.vy), quieto = v < 4;
      if (c.burn > 0) { bajar(c, '¡SE PRENDE FUEGO! TODOS ABAJO'); return; }
      if (c.mode !== 'ai') { if (v < 25 && (enter || c.hp < 25 || !c.npc)) bajar(c, c.hp < 25 ? 'SE ROMPIÓ EL COLECTIVO' : ''); return; } // lo chocaron: enseguida sigue
      if (C.wantedLevel() > 0) { if (quieto) { bajar(c, 'EL CHOFER TE HIZO BAJAR: TE BUSCA LA CANA'); return; } c.stopT = Math.max(c.stopT || 0, 0.5); }
      if (enter) { if (quieto && !C.enAlto(c)) { if (bajar(c)) return; } else { pedida = !pedida; if (pedida) { C.sfx.blip(1320, 0.18, 0.12); C.sfx.blip(1060, 0.3, 0.1); } } }
      if (pedida && c.stopT > 0 && quieto && !C.enAlto(c) && bajar(c)) return;
      if ((lineaT -= dt) <= 0) {
        lineaT = 0.5; const p = proxima(c); prox = p ? esquina(p) : 'fin del recorrido';
        const l = [[c.x, c.y]]; for (let i = c.ri; i < c.route.length; i++) { const n = g.eb[c.route[i]]; l.push([g.nx[n], g.ny[n]]); }
        if (!C.gps || C.gps === linea) C.gps = l; linea = l; // una misión activa muestra su propio camino
      } else if (!C.gps) C.gps = linea;
      mostrar(cartelito(c) + `<small>Próxima parada: ${html(prox)}</small>` + (pedida ? '<b>PARADA SOLICITADA</b>' : quieto ? '<b>ENTER</b> bajar acá' : '<b>ENTER</b> timbre') + ' · <b>ESPACIO</b> adelantar');
    };

    C.hooks.update.push(dt => {
      if (P.bus) { if (P.dead) P.bus = null; else return; }
      if (P.car || P.dead || P.para || P.baile) { q = null; mostrar(''); return; }
      const c = abierto(), otro = document.getElementById('m-prompt'), tapado = otro && otro.offsetParent !== null && otro.textContent;
      if ((buscoT -= dt) <= 0) {
        buscoT = 0.5; const p = paradaCerca();
        if (p !== q) { q = p; esperaT = 0; sel = 0; lineas = p ? rutasDe(p) : []; if (p) { const d = lineas.map(r => (enCamino(r) || { d: 1e9 }).d); sel = Math.max(0, d.indexOf(Math.min(...d))); } }
        if (q && lineas.length) { const r = lineas[sel]; r.viene = enCamino(r); if (esperaT > 1 && (!r.viene || r.viene.d > 2600)) acercar(r); }
      }
      if (q) esperaT += dt;
      if (tapado || C.modal) { mostrar(''); return; }
      if (c) { mostrar(cartelito(c) + `<small><b>ENTER</b> subir por la puerta · boleto $${BOLETO}</small>`); return; }
      if (!q || !lineas.length) { mostrar(''); return; }
      const r = lineas[sel], s = r.viene ? Math.max(5, Math.round(r.viene.d / 42 / 5) * 5) : 0;
      mostrar(cartelito(r) + `<small>${r.viene ? (r.viene.d < 160 ? 'Está llegando' : s < 90 ? `Llega en unos ${s} segundos` : `Llega en unos ${Math.round(s / 60)} minutos`) : 'Esperando que venga'}</small>` + (lineas.length > 1 ? `<b>ENTER</b> esperar otra línea (${sel + 1} de ${lineas.length})` : ''));
    });
    viaje.estado = () => ({ q, lineas, sel, pedida, prox });
  });

  // ================================================================ modelo 3D
  // Carrocería urbana de 11 m con piso bajo: frente panorámico inclinado, puertas a la derecha, cartel de ruta luminoso, aire en
  // el techo, espejos y ruedas en volumen. Local: x = adelante, y = izquierda (la y del mapa va invertida), z = arriba, en px.
  const LARGO = 58, ANCHO = 14, PISO = 1.7, ALTO = 15.2;
  function modelo(T, scene, { smooth, smoothK = 1 }) {
    const S = 1024, HL = LARGO / 2, HW = ANCHO / 2;
    // hoja de dibujo (1024 × 1024): costado derecho, costado izquierdo, techo, frente y cola
    const HOJA = { der: [0, 0, 1024, 250], izq: [0, 256, 1024, 250], techo: [0, 512, 1024, 244], frente: [0, 762, 262, 262], cola: [270, 762, 262, 262], liso: [560, 800, 60, 60], goma: [640, 800, 60, 60], llanta: [720, 780, 120, 120], gris: [860, 800, 60, 60] };
    const uv = (z, u, v) => { const [x, y, w, h] = HOJA[z]; return [(x + 1 + u * (w - 2)) / S, 1 - (y + 1 + v * (h - 2)) / S]; };

    // ---- geometría (compartida por todos)
    const pos = [], tex = [], col = [];
    const tri = (a, b, c, k) => { for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); tex.push(p[3][0], p[3][1]); col.push(k, k, k); } };
    const cuad = (a, b, c, d, k = 1) => { tri(a, b, c, k); tri(a, c, d, k); };
    const caja = (x, y, z, sx, sy, sz, zona, k = 1) => {
      const [a, b, c] = [sx / 2, sy / 2, sz / 2], P = (i, j, l, u, v) => [x + i * a, y + j * b, z + l * c, uv(zona, u, v)];
      cuad(P(-1, -1, 1, 0, 1), P(1, -1, 1, 1, 1), P(1, 1, 1, 1, 0), P(-1, 1, 1, 0, 0), k); cuad(P(1, -1, -1, 0, 1), P(1, 1, -1, 1, 1), P(1, 1, 1, 1, 0), P(1, -1, 1, 0, 0), k);
      cuad(P(-1, 1, -1, 0, 1), P(-1, -1, -1, 1, 1), P(-1, -1, 1, 1, 0), P(-1, 1, 1, 0, 0), k); cuad(P(-1, -1, -1, 0, 1), P(1, -1, -1, 1, 1), P(1, -1, 1, 1, 0), P(-1, -1, 1, 0, 0), k); cuad(P(1, 1, -1, 0, 1), P(-1, 1, -1, 1, 1), P(-1, 1, 1, 1, 0), P(1, 1, 1, 0, 0), k);
    };
    // contorno en planta: esquinas redondeadas adelante y atrás; el frente se recuesta hacia arriba
    const CX = [], N = 5, R = 2.6;
    for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2; CX.push([HL - R + Math.sin(t) * R * 0.8 + 0.5 * Math.sin(t), HW - R + Math.cos(t) * R]); } // de costado izquierdo a frente
    const media = [[-HL, HW - 1.6], [-HL + 1.2, HW], ...CX]; // mitad izquierda, de atrás hacia adelante
    const anillo = z => {
      const f = (z - PISO) / (ALTO - PISO), arriba = Math.max(0, f - 0.36) / 0.64, techo = Math.max(0, f - 0.93) / 0.07, m = media.map(([x, y]) => [x > 0 ? x - (x > HL - R ? arriba * 1.9 * ((x - HL + R) / R) : 0) - techo * (x > HL - 1 ? 0.8 : 0) : x + techo * 0.5, y - techo * 0.9]);
      return [...m, ...m.slice().reverse().map(([x, y]) => [x, -y])].map(p => [p[0], p[1], z]);
    };
    const niveles = [PISO, 6.4, ALTO - 0.95, ALTO - 0.25], M = media.length, A = niveles.map(anillo), V = z => 1 - (z - PISO) / (ALTO - PISO);
    const nFrente = M - 4; // desde acá el contorno mira para adelante
    for (let n = 0; n + 1 < A.length; n++) {
      const a = A[n], b = A[n + 1], va = V(niveles[n]), vb = V(niveles[n + 1]);
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length, p = a[i], q = a[j], r = b[j], s = b[i];
        const zona = i === a.length - 1 ? 'cola' : i >= nFrente && i < a.length - 1 - nFrente ? 'frente' : i < M ? 'izq' : 'der';
        const U = w => zona === 'cola' ? (w[1] + HW) / ANCHO * -1 + 1 : zona === 'frente' ? (w[1] + HW) / ANCHO : zona === 'izq' ? (HL - w[0]) / LARGO : (w[0] + HL) / LARGO, c = (u) => Math.min(1, Math.max(0, u));
        cuad([...p, uv(zona, c(U(p)), va)], [...q, uv(zona, c(U(q)), va)], [...r, uv(zona, c(U(r)), vb)], [...s, uv(zona, c(U(s)), vb)]);
      }
    }
    { const a = A[A.length - 1], c = [0, 0, ALTO + 0.05], t = p => uv('techo', (p[0] + HL) / LARGO, 0.5 - p[1] / ANCHO); // techo, apenas abombado
      for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length]; tri([...p, t(p)], [...q, t(q)], [...c, t(c)], 1); }
      const b = A[0]; for (let i = 1; i + 1 < b.length; i++) tri([...b[0], uv('goma', 0.5, 0.5)], [...b[i + 1], uv('goma', 0.5, 0.5)], [...b[i], uv('goma', 0.5, 0.5)], 0.5); }
    // ruedas con llanta, un poco afuera de la chapa
    for (const x of [HL - 13.4, -HL + 14.2]) for (const s of [1, -1]) {
      const r = 2.75, y1 = s * (HW + 0.18), y0 = s * (HW - 2), W = 14, C = i => [Math.cos(i / W * 6.28319), Math.sin(i / W * 6.28319)];
      for (let i = 0; i < W; i++) {
        const [c, e] = C(i), [f, g] = C(i + 1), P = (a, b, y, z) => [x + a * r, y, r + b * r, z === 'llanta' ? uv('llanta', 0.5 + a * 0.5, 0.5 - b * 0.5) : uv('goma', 0.5, 0.5)];
        cuad(P(c, e, y0, 'goma'), P(f, g, y0, 'goma'), P(f, g, y1, 'goma'), P(c, e, y1, 'goma'), 0.9); tri(P(c, e, y1, 'llanta'), P(f, g, y1, 'llanta'), [x, y1 + s * 0.1, r, uv('llanta', 0.5, 0.5)], 1);
      }
    }
    caja(-HL + 17, 0, ALTO + 0.75, 13, 9, 1.7, 'gris'); caja(-HL + 17, 0, ALTO + 1.7, 11, 7, 0.3, 'gris', 0.8); // aire acondicionado
    caja(-1, 0, ALTO + 0.2, 4, 4, 0.5, 'gris', 0.92); 
    caja(HL + 0.35, 0, 2.5, 0.9, ANCHO - 3.4, 1.7, 'gris', 0.45); caja(-HL - 0.25, 0, 2.4, 0.7, ANCHO - 1.6, 1.6, 'gris', 0.45); // paragolpes
    for (const s of [1, -1]) { caja(HL - 1, s * (HW - 0.9), ALTO - 1.5, 3.4, 0.4, 0.4, 'goma'); caja(HL + 0.7, s * (HW - 0.5), ALTO - 3, 0.5, 1.4, 2.8, 'goma'); } // espejos colgantes
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();

    // ---- dibujo de cada línea y ramal (k: escala; noche: solo lo que se prende)
    function hoja(line, ramal, dir, noche) {
      const E = (noche ? 0.25 : 1) * smoothK, c = document.createElement('canvas'); c.width = c.height = Math.round(S * E); const g = c.getContext('2d'); g.scale(E, E);
      const d = diseno(line), nom = nombre(line, ramal), a = cartel[line + ramal + dir] || 'CENTRO';
      const B = (col, x, y, w, h, r = 0) => { g.fillStyle = col; if (r && g.roundRect) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); };
      const txt = (s, x, y, px, col, al = 'center', max) => { g.font = '900 ' + px + 'px "Arial Narrow", Arial, sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, max); };
      const LUZ = '#ffb430', INT = '#c9b88f';
      g.fillStyle = noche ? '#000' : d.base; g.fillRect(0, 0, S, S);
      const vidrio = (x, y, w, h, r = 6) => {
        if (noche) { B(INT, x, y, w, h, r); return; }
        B('#15181d', x - 3, y - 3, w + 6, h + 6, r + 2); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#5f7f96'); q.addColorStop(0.45, '#2c3f4f'); q.addColorStop(1, '#1b2832'); g.fillStyle = q; g.fillRect(x, y, w, h);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(x + w * 0.2, y); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.2, y + h); g.lineTo(x - w * 0.1, y + h); g.fill(); g.restore();
      };
      const pintura = (y0, espejo) => { // el diseño del costado; u = 0 en la cola
        if (noche) return; g.save(); g.beginPath(); g.rect(0, y0, S, 250); g.clip(); g.translate(espejo ? S : 0, y0); if (espejo) g.scale(-1, 1);
        if (d.dibujo === 'franjas') { B(d.franja, 0, 150, S, 26); B(d.extra, 0, 182, S, 8); }
        else if (d.dibujo === 'diagonal') { for (const [x, w, k] of [[60, 230, d.franja], [310, 34, d.extra], [362, 16, d.franja]]) { g.fillStyle = k; g.beginPath(); g.moveTo(x, 250); g.lineTo(x + w, 250); g.lineTo(x + w + 150, 0); g.lineTo(x + 150, 0); g.fill(); } B(d.franja, 0, 214, S, 12); }
        else if (d.dibujo === 'zocalo') { B(d.franja, 0, 250 - d.alto, S, d.alto); B(d.extra, 0, 240 - d.alto, S, 5); }
        else if (d.dibujo === 'cenefa') { B(d.franja, 0, 0, S, 36); B('#15181d', 0, 128, S, 8); B(d.extra, 0, 136, S, 7); g.fillStyle = d.franja; g.beginPath(); g.moveTo(0, 0); g.lineTo(34, 0); g.lineTo(34, 128); g.lineTo(0, 170); g.fill(); g.beginPath(); g.moveTo(S, 0); g.lineTo(984, 0); g.lineTo(984, 128); g.lineTo(S, 190); g.fill(); }
        else if (d.dibujo === 'franja') { B(d.franja, 0, 132, S, 66); B(d.extra, 0, 202, S, 6); }
        else if (d.dibujo === 'tricolor') { g.fillStyle = d.extra; g.beginPath(); g.moveTo(0, 0); g.lineTo(410, 0); g.lineTo(290, 250); g.lineTo(0, 250); g.fill(); g.fillStyle = d.franja; g.beginPath(); g.moveTo(S, 0); g.lineTo(870, 0); g.lineTo(750, 250); g.lineTo(S, 250); g.fill(); }
        else { g.fillStyle = d.extra; g.beginPath(); g.moveTo(0, 96); g.bezierCurveTo(300, 90, 420, 236, S, 186); g.lineTo(S, 250); g.lineTo(0, 250); g.fill(); g.fillStyle = d.franja; g.beginPath(); g.moveTo(0, 116); g.bezierCurveTo(290, 108, 420, 250, S, 206); g.lineTo(S, 250); g.lineTo(0, 250); g.fill(); }
        g.restore(); const s = g.createLinearGradient(0, y0 + 190, 0, y0 + 250); s.addColorStop(0, 'rgba(30,22,16,0)'); s.addColorStop(1, 'rgba(30,22,16,.42)'); g.fillStyle = s; g.fillRect(0, y0 + 190, S, 60); // tierra colorada en los bajos
      };
      const X = LARGO / S, rueda = [(LARGO - 13.4) / X, 14.2 / X].map(Math.round); // centros de las ruedas medidos desde la cola
      const costado = (y0, der) => { // der: u = 0 en la cola; izq: u = 0 en el frente
        pintura(y0, !der); const at = (x, w) => der ? x : S - x - w; // x medido desde la cola
        const puertas = der ? [[868, 92], [452, 112]] : [];
        if (!noche) B('#15181d', at(34, 950), y0 + 36, 950, 92, 10); // faja negra de ventanillas
        for (let x = 44; x < 960; x += 104) { if (puertas.some(([p, w]) => x + 94 > p - 4 && x < p + w + 4)) { const p = puertas.find(([q, w]) => x + 94 > q - 4 && x < q + w + 4)[0]; if (p - 8 - x > 34) vidrio(at(x, p - 8 - x), y0 + 42, p - 8 - x, 80); continue; } const w = Math.min(94, 974 - x); vidrio(at(x, w), y0 + 42, w, 80); if (!noche) B('rgba(10,12,16,.85)', at(x, w), y0 + 64, w, 3); }
        for (const [p, w] of puertas) { if (!noche) B('#1a1d22', p - 5, y0 + 30, w + 10, 206, 8); vidrio(p, y0 + 38, w / 2 - 3, 186); vidrio(p + w / 2 + 3, y0 + 38, w / 2 - 3, 186); if (!noche) { B('#e8c030', p + w / 2 - 9, y0 + 120, 3, 50); B('#e8c030', p + w / 2 + 6, y0 + 120, 3, 50); } }
        if (!noche) {
          for (const x of rueda) { g.fillStyle = '#101114'; g.beginPath(); g.arc(at(x, 0), y0 + 232, 62, Math.PI, 0); g.fill(); }
          B('rgba(0,0,0,.28)', 0, y0 + 141, S, 2); for (let x = 150; x < 1000; x += 118) B('rgba(0,0,0,.16)', at(x, 2), y0 + 143, 2, 92);
          B('rgba(255,255,255,.4)', 0, y0 + 13, S, 4); for (const x of [120, 420, 660, 940]) B('#ff9a20', at(x, 12), y0 + 206, 12, 6);
          const claro = (h => (parseInt(h.slice(1, 3), 16) * 3 + parseInt(h.slice(3, 5), 16) * 6 + parseInt(h.slice(5, 7), 16)) / 10 > 140)(d.base), px = der ? 660 : S - 660;
          B(claro ? 'rgba(255,255,255,.94)' : '#f4f3ee', px - 74, y0 + 148, 148, 44, 6); txt(nom, px, y0 + 171, 38, d.base === '#f4f3ee' ? (d.franja === '#f4f3ee' ? '#c8282a' : d.franja) : d.base, 'center', 138);
        }
        const lx = der ? 716 : S - 716 - 118; if (!noche) B('#0b0c0e', lx, y0 + 10, 118, 24, 4); txt(nom, lx + 59, y0 + 23, 22, LUZ, 'center', 108); // cartel lateral
      };
      costado(0, true); costado(256, false);
      if (!noche) { // techo: número grande, legible desde la cámara
        B(d.techo, 0, 512, S, 244); for (let x = 40; x < S; x += 62) B('rgba(0,0,0,.09)', x, 512, 3, 244); B(d.franja === d.techo ? d.base : d.franja, 0, 512, S, 16); B(d.franja === d.techo ? d.base : d.franja, 0, 740, S, 16);
        const tc = d.techo === '#f4f3ee' || d.techo === '#e8e8e4' ? '#c8282a' : '#f4f3ee'; g.save(); g.translate(735, 634); g.rotate(Math.PI / 2); txt(line === 'AERO' ? 'AERO' : line, 0, ramal ? -30 : 0, 118, line === 'AERO' ? '#1d4e8f' : tc, 'center', 212); if (ramal) txt(ramal, 0, 66, 78, tc === '#f4f3ee' ? '#f0c23a' : '#22262c'); g.restore();
      }
      { const [x, y, w, h] = HOJA.frente; if (!noche) { B(d.frente || d.base, x, y, w, h); B(d.franja === (d.frente || d.base) ? d.extra : d.franja, x, y + 158, w, 22); B('#15181d', x + 6, y + 8, w - 12, 136, 16); }
        if (!noche) { vidrio(x + 16, y + 46, w - 32, 92, 10); B('#0b0c0e', x + 18, y + 14, w - 36, 32, 4); g.strokeStyle = '#0c0e10'; g.lineWidth = 3; for (const s of [70, 150]) { g.beginPath(); g.moveTo(x + s, y + 138); g.lineTo(x + s + 46, y + 80); g.stroke(); } }
        txt(nom, x + 24, y + 31, 28, LUZ, 'left', 76); txt(a, x + w - 24, y + 31, 20, LUZ, 'right', 128);
        for (const s of [16, w - 66]) { if (!noche) B('#2a2d32', x + s - 4, y + 186, 58, 34, 10); B('#fff6d8', x + s, y + 190, 50, 26, 8); }
        if (!noche) { B('#1b1e22', x + 86, y + 192, w - 172, 20, 5); B('#f4f3ee', x + 100, y + 224, 62, 18, 2); txt('CHP 104', x + 131, y + 234, 14, '#1b1e22'); } }
      { const [x, y, w, h] = HOJA.cola; if (!noche) { B(d.cola || d.base, x, y, w, h); B(d.cola ? d.base : d.franja === d.base ? d.extra : d.franja, x, y + 120, w, 70); B('#15181d', x + 28, y + 26, w - 56, 78, 10); }
        vidrio(x + 34, y + 32, w - 68, 66, 6); if (!noche) { B('#0b0c0e', x + 84, y + 6, w - 168, 24, 4); for (let i = 0; i < 6; i++) B('rgba(0,0,0,.4)', x + 60, y + 134 + i * 9, w - 120, 4); } txt(nom, x + w / 2, y + 19, 22, LUZ, 'center', 88);
        for (const s of [8, w - 30]) { B(noche ? '#a01010' : '#d82020', x + s, y + 126, 22, 44, 5); if (!noche) { B('#ff9a20', x + s, y + 172, 22, 16, 4); B('#f0f0ea', x + s, y + 190, 22, 12, 3); } } }
      if (!noche) { B(d.base, 545, 785, 90, 90); B('#17171b', 636, 785, 70, 90); B('#c4c8cb', 855, 785, 90, 90); B('#17171b', 712, 772, 136, 136); g.translate(780, 840); for (const [r, k] of [[42, '#8e949a'], [36, '#d6dade'], [15, '#6a7076'], [9, '#c8282a']]) { g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); } g.fillStyle = '#2a2d32'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(Math.cos(i * 0.785) * 26, Math.sin(i * 0.785) * 26, 4, 0, 7); g.fill(); } }
      return c;
    }
    // materiales: se arman la primera vez que se ve ese ramal y se tiran los que hace más que no aparecen
    const mats = new Map(), MAX = 14; let turno = 0, usadas = 0; const mallas = [];
    function material(c, roto) {
      const k = c.line + '|' + c.ramal + '|' + (c.dir || 'IDA') + (roto ? 'x' : ''); let m = mats.get(k);
      if (!m) {
        m = new T.MeshLambertMaterial({ map: smooth(hoja(String(c.line), c.ramal || '', c.dir || 'IDA', false)), vertexColors: true, side: T.DoubleSide });
        if (roto) m.color.setRGB(0.24, 0.21, 0.2); else { m.emissiveMap = smooth(hoja(String(c.line), c.ramal || '', c.dir || 'IDA', true)); m.emissive.setRGB(1, 0.94, 0.8); }
        mats.set(k, m);
        if (mats.size > MAX) { let v = null; for (const [q, o] of mats) if (o !== m && o.turno < turno - 2 && (!v || o.turno < v[1].turno)) v = [q, o]; if (v) { mats.delete(v[0]); v[1].map.dispose(); if (v[1].emissiveMap) v[1].emissiveMap.dispose(); v[1].dispose(); } }
      }
      m.turno = turno; return m;
    }
    return {
      empezar() { turno++; usadas = 0; for (const m of mallas) m.visible = false; },
      poner(c, noche) {
        let m = mallas[usadas]; if (!m) { m = mallas[usadas] = new T.Mesh(geo); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); } usadas++;
        m.material = material(c, c.wreck); if (!c.wreck) m.material.emissiveIntensity = 0.12 + noche * 0.95;
        m.position.set(c.x, -c.y, (c.z || 0) + (c.wreck ? -0.6 : 0)); m.rotation.z = -c.a; m.visible = true;
      },
    };
  }
  // parada: poste con el cartel de las líneas y, donde entra, un refugio con techo verde y banco. Local: x = hacia la calle.
  function dibujarParada(p, { part, colOf, noche, halo }) {
    const q = p.parada, V = colOf('#1f7a4c'), G = colOf('#5d646e'), B = colOf('#f2f2ee'), A = colOf('#2050c0'), VI = colOf('#9cc4d4');
    // cartel con la P de cara al que viene (y local: hacia atrás), y abajo una chapita cada tres líneas
    part(0, 0, 7, 0.9, 0.9, 14, G); part(0, 0, 13.6, 5.4, 0.7, 5.4, A); part(1, 0.4, 13.6, 0.9, 0.3, 3.8, B);
    for (const z of [15.1, 13.4]) part(-0.2, 0.4, z, 1.8, 0.3, 0.8, B); part(-1, 0.4, 14.25, 0.8, 0.3, 2.4, B);
    for (let i = 0; i < Math.min(3, Math.ceil(q.lineas.size / 3)); i++) { part(0, 0, 10 - i * 1.5, 4.4, 0.5, 1.2, B); part(0, 0.3, 10 - i * 1.5, 3.2, 0.2, 0.5, colOf('#c8282a')); }
    if (!q.refugio) return;
    // x local hacia el cordón, y local a lo largo de la vereda, atrás del poste
    const y = 17;
    part(-4, y, 13.2, 9.5, 27, 0.9, V); part(-4, y, 13.9, 8.3, 25.6, 0.5, V, 1.2); part(0.7, y, 12.6, 0.4, 27, 1.8, B); // techo y cenefa
    for (const s of [-12, 12]) { part(-7.6, y + s, 6.4, 0.8, 0.8, 12.8, G); part(-7.7, y + s / 2, 6.8, 0.25, 11, 8.6, VI, 0.9); }
    part(-6, y, 3.6, 2.6, 18, 0.6, colOf('#8a6038')); for (const s of [-7, 7]) part(-6, y + s, 1.7, 1.6, 0.8, 3.4, G);
    part(-3.6, y - 12.6, 6.6, 5.6, 0.7, 9.2, colOf('#e8c030')); part(-3.6, y - 12.7, 6.6, 4.8, 0.9, 8.2, B, noche > 0.3 ? 1.25 : 1); // chupete con el mapa del recorrido
    if (noche > 0.12) halo(p.x - p.ux * 3.6 + p.uy * y, p.y - p.uy * 3.6 - p.ux * y, 12, 9, colOf('#ffe3b4'), 0.5 * noche);
  }
  window.COLECTIVOS = { DISENO, viaje, diseno, nombre, PARADAS, paradas, paraEn, modelo, dibujarParada, cartel };
})();
