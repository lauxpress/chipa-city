// CHIPA CITY — la camioneta amarilla del símbolo de biohazard y las olas de zombies (misión s04_zombies, en missions_sec.js).
// La camioneta está siempre estacionada, pero cada tanto amanece en otra calle del barrio donde andás (☣ en el mapa). Subirse abre la misión.
//   ZOMBIES.subir() / bajar()   entrar y salir de la camioneta (los llama la misión)
//   paso `oleadas`              { total }: prende el mundo post apocalíptico, larga las olas y lo apaga al terminar
//   Chipa.zombies.activa        true mientras dura
// Los zombies son peatones con `monstruo`, `ia` y `resiste` (ver killPed en game.js). Persiguen por un campo de distancias desde el jugador, así rodean manzanas.
(function () {
  'use strict';
  const V = window.VEHICULOS, MOVIL = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ================================================================ el modelo: un furgón 4x4 amarillo con el símbolo en el techo y los costados
  const AMA = '#f2c21a', NEG = '#15151a';
  // símbolo de riesgo biológico en un plano: P(u, v, capa) → punto 3D; r = radio del cartel
  function simbolo(k, r, P) {
    const e = r / 30, TAU = Math.PI * 2;
    const anillo = (cu, cv, r0, r1, col, capa, a0 = 0, a1 = TAU, n = 22) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, q = (t, s) => P((cu + Math.cos(t) * s) * e, (cv + Math.sin(t) * s) * e, capa); r0 > 0 ? k.cuad(q(a, r0), q(a, r1), q(b, r1), q(b, r0), col) : k.tri(q(0, 0), q(a, r1), q(b, r1), col); } };
    // medialuna: entre el círculo de afuera (centro a 11, radio 15) y el hueco (centro a 15, radio 10,5), abierta en la punta
    const luna = (dir, mas, col, capa) => { const n = 20, A = 0.24, c = Math.cos(dir), s = Math.sin(dir), q = (t, ce, ra) => { const x = ce + Math.cos(t) * ra, y = Math.sin(t) * ra; return P((x * c - y * s) * e, (x * s + y * c) * e, capa); };
      for (let i = 0; i < n; i++) { const a = A + (TAU - 2 * A) * i / n, b = A + (TAU - 2 * A) * (i + 1) / n; k.cuad(q(a, 15, 10.5 - mas), q(a, 11, 15 + mas), q(b, 11, 15 + mas), q(b, 15, 10.5 - mas), col); } };
    anillo(0, 0, 0, 31, NEG, 0); anillo(0, 0, 0, 28.6, '#ffd42a', 1);
    const D = [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3]; for (const a of D) luna(a, 0, NEG, 2);
    anillo(0, 0, 9, 14.6, '#ffd42a', 3); for (const a of D) { luna(a, 0, NEG, 3.5); anillo(Math.cos(a) * 15, Math.sin(a) * 15, 0, 10.5, '#ffd42a', 4); }
    anillo(0, 0, 10, 13.4, NEG, 5, 0, TAU, 30); anillo(0, 0, 0, 3, '#ffd42a', 6);
  }
  V.tipo('biohazard', { destella: true, w: 12.6, l: 30, maxv: 150, acc: 100, grip: 7.4, masa: 9, giro: 0.88, colores: [AMA], nombre: 'la camioneta amarilla' }, k => {
    V.MODELOS.furgon(k);
    const hw = 5.62, t = 11.5;
    for (const s of [1, -1]) {
      for (let i = 0; i < 11; i++) { const x = -13 + i * 2; if (Math.abs(x + 8.7) < 2.4) continue; k.cuad([x, s * hw, 1.7], [x + 1, s * hw, 1.7], [x + 2, s * hw, 3.3], [x + 1, s * hw, 3.3], NEG); } // franja de peligro
      simbolo(k, 3.5, (u, v, c) => [-3.4 - s * u, s * (hw + 0.06 + c * 0.03), 7.1 + v]);
      k.letras('BIOHAZARD', -3.2, s * (hw + 0.1), 2.5, 1.05, '#ffffff', { lado: s });
      k.tubo([-12, s * 4.6, 12.3], [5, s * 4.6, 12.3], 0.28, V.PLASTICO); for (const x of [-11, -3, 4]) k.tubo([x, s * 4.6, 11.2], [x, s * 4.6, 12.3], 0.25, V.PLASTICO);
    }
    simbolo(k, 4.3, (u, v, c) => [-3.6 + v, -u, t + 0.05 + c * 0.05]);                                    // en el techo: es lo que se ve desde la cámara
    k.caja(5.4, 0, 11, 11.6, 1.5, 7, V.PLASTICO); for (const y of [-2.4, 2.4]) k.caja(5.4, y, 11.6, 12.8, 1.3, 1.9, '#ff9a20', V.M.AMBAR);
    k.caja(-11.4, 0, 11.4, 12.9, 2.6, 5.4, '#3b3f46'); k.tubo([-9, 4, 11.4], [-9, 4, 19], 0.16, NEG); k.caja(-9, 4, 18.6, 19.3, 0.6, 0.6, '#e03a2a'); // equipo y antena
    k.tubo([14.7, 4.4, 2], [14.7, 4.4, 5.2], 0.32, NEG); k.tubo([14.7, -4.4, 2], [14.7, -4.4, 5.2], 0.32, NEG); k.tubo([14.7, 4.4, 5.2], [14.7, -4.4, 5.2], 0.32, NEG); k.tubo([14.7, 4.4, 3.4], [14.7, -4.4, 3.4], 0.32, NEG); // defensa
  });

  function boot() {
    const C = window.Chipa, M = C && C.missions && C.missions.motor; if (!M || C.zombies || !C.vida) return;
    const X = C.motor, G = C.graph, P = C.player, TS = C.TS, VI = C.vida, ID = 's04_zombies', R3 = window.__game.R3, T = window.THREE;
    const busy = new Set(); for (const r of C.MD.routes || []) for (const e of r.edges || []) busy.add(e); // no se estaciona en el camino de un colectivo

    // ================================================================ dónde está estacionada
    let van = null, quieta = 0, calle = ''; const MUEVE = 240;                                            // segundos de juego en cada lugar (cuatro horas del reloj)
    const fits = (x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a); for (let i = -1; i <= 1; i += 0.25) for (const j of [-1, 0, 1]) if (C.solidPx(x + c * i * l / 2 - s * j * w / 2, y + s * i * l / 2 + c * j * w / 2)) return false; return true; };
    function lugarPara(min, max) { // un cordón en la calle, a la altura del piso, con lugar alrededor para moverse
      const o = P.car || P;
      for (let k = 0; k < 4000; k++) {
        const e = pick(G.DRIVE_EDGES), L = G.elen[e]; if (L < 100 || busy.has(e)) continue;
        const s = rnd(36, L - 36), ux = G.edx[e], uy = G.edy[e], x = G.nx[G.ea[e]] + ux * s, y = G.ny[G.ea[e]] + uy * s, q = Math.hypot(x - o.x, y - o.y); if (q < min || q > max) continue;
        if (C.tileAtPx(x, y) !== C.T.ROAD || window.__game.bridgeAt(x, y)) continue;
        let m = 0; while (m < 60 && C.tileAtPx(x - uy * m, y + ux * m) === C.T.ROAD) m += 2; if (m < 15 || m >= 60) continue;
        const px = x - uy * (m - 8), py = y + ux * (m - 8), a = Math.atan2(uy, ux); if (!fits(px, py, a, 34, 14) || X.visible(px, py, 60)) continue;
        if (C.cars.some(c => c !== van && Math.hypot(c.x - px, c.y - py) < 36 && c.mode !== 'ai') || campo(px, py, 40).lista.length < 1500) continue;
        return [px, py, a];
      }
      return null;
    }
    function mudar() {
      const p = lugarPara(1100, 4200) || lugarPara(700, 9000); quieta = MUEVE; if (!p) return false;
      if (!van || van.wreck || !C.cars.includes(van)) { van = C.makeCar(p[0], p[1], p[2], { type: 'biohazard', color: AMA }); van.mission = true; van.blindaje = 1e9; van.kind = 'biohazard'; }
      M.clearSpot(p[0], p[1], 36, van); Object.assign(van, { x: p[0], y: p[1], a: p[2], vx: 0, vy: 0, spin: 0, hp: 100, z: 0, mode: 'phys' });
      calle = C.streetName(p[0], p[1]) || ''; return true;
    }
    const mia = () => { const r = M.activa, f = C.missions.failed; return r && r.m.id === ID || f && f.m.id === ID; };
    const alLado = o => { if (!van) return 1e9; const c = Math.cos(van.a), s = Math.sin(van.a), dx = o.x - van.x, dy = o.y - van.y; return Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - van.l / 2), Math.max(0, Math.abs(-dx * s + dy * c) - van.w / 2)); };

    // ================================================================ camino hacia el jugador: distancia en tiles, con las paredes y el agua afuera
    const vecinos = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const pasa = (tx, ty) => { const x = (tx + 0.5) * TS, y = (ty + 0.5) * TS; return C.tileAt(tx, ty) !== C.T.WATER && !C.solidPx(x, y) && !C.solidPx(x - 3, y - 3) && !C.solidPx(x + 3, y - 3) && !C.solidPx(x - 3, y + 3) && !C.solidPx(x + 3, y + 3); };
    function campo(x, y, R) {
      const W = R * 2 + 1, x0 = Math.floor(x / TS) - R, y0 = Math.floor(y / TS) - R, D = new Int16Array(W * W).fill(-1), lista = []; let c = R * W + R; D[c] = 0; lista.push(c);
      for (let i = 0; i < lista.length; i++) { c = lista[i]; const tx = c % W, ty = (c / W) | 0; for (let k = 0; k < 4; k++) { const u = tx + vecinos[k][0], v = ty + vecinos[k][1]; if (u < 0 || v < 0 || u >= W || v >= W) continue; const n = v * W + u; if (D[n] !== -1) continue; if (!pasa(x0 + u, y0 + v)) { D[n] = -2; continue; } D[n] = D[c] + 1; lista.push(n); } }
      return { W, x0, y0, D, lista };
    }
    let F = null, campoT = 0;
    const libre = (a, b) => { const l = d(a, b), n = Math.ceil(l / 6); for (let i = 1; i < n; i++) if (C.solidPx(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
    function rumbo(z) {
      const q = d(z, P); if (q < 60 && libre(z, P) || !F) return Math.atan2(P.y - z.y, P.x - z.x);
      const tx = Math.floor(z.x / TS) - F.x0, ty = Math.floor(z.y / TS) - F.y0, W = F.W, en = (u, v) => u < 0 || v < 0 || u >= W || v >= W ? -1 : F.D[v * W + u], aca = en(tx, ty); let m = aca > 0 ? aca : 1e9, b = null;
      for (const [u, v] of vecinos) { const e = en(tx + u, ty + v); if (e < 0 || e >= m || u && v && (en(tx + u, ty) < 0 || en(tx, ty + v) < 0)) continue; m = e; b = [u, v]; }
      if (!b) return Math.atan2(P.y - z.y, P.x - z.x);
      return Math.atan2((F.y0 + ty + b[1] + 0.5) * TS + z.oy - z.y, (F.x0 + tx + b[0] + 0.5) * TS + z.ox - z.x);
    }

    // ================================================================ zombies
    const CLASE = {
      comun: { hp: 46, vel: [30, 42], dano: 7, cada: 1, radio: 9 },
      rapido: { hp: 30, vel: [62, 72], dano: 6, cada: 0.8, radio: 9 },
      grande: { hp: 420, vel: [27, 31], dano: 22, cada: 1.5, radio: 14 },
    };
    let ROPA = null; const PIEL = ['#7f9a6c', '#8a9a7a', '#6f8a66', '#94a07c', '#7a8c84'], POSE = { a1: -1.45, a2: -1.3, c1: -0.12, c2: -0.2 };
    const mugre = h => '#' + new T.Color(h || '#888888').lerp(new T.Color('#4a4232'), 0.45).getHexString();
    function ropero() { // se fabrican una vez: la misma gente de la ciudad, pero ya no
      if (ROPA) return ROPA; const uno = (tipo, mas) => { const o = window.GENTE.TIPOS[tipo](); return C.pedSprites(Object.assign(o, { skin: pick(PIEL), hair: mugre(o.hair), shirt: mugre(o.shirt), pants: mugre(o.pants), extras: (o.extras || []).filter(e => ['mochila', 'barba', 'bigote', 'estetoscopio'].includes(e)), pose: POSE }, mas)); };
      ROPA = { comun: ['joven', 'piba', 'vecina', 'jubilado', 'oficina', 'obrero', 'salud', 'gaucho', 'hincha', 'turista', 'fiesta', 'mecanico', 'joven', 'piba'].map(t => uno(t, { paso: 0.8 })), rapido: ['corredor', 'corredor', 'playa', 'reparto'].map(t => uno(t, { paso: 2 })), grande: [0, 1].map(() => uno('mecanico', { cuerpo: 'grande', escala: 1.5, arriba: 'musculosa', gorro: undefined, pelo: 'calva', paso: 0.7 })) };
      return ROPA;
    }
    const Z = []; let activa = false, run = null, guardado = null, autos = [], chatarra = [], fuegos = [], trastos = [], grupo = null, bondis = [], gemidoT = 0, niebla = 0;
    function nace(tipo, ola, flojo) {
      if (!F || !F.lista.length) return false; const l = F.lista, W = F.W; let p = null;
      for (let k = 0; k < 90; k++) { // de los lugares desde donde se llega caminando: lejos y sin que se lo vea aparecer
        const c = l[Math.floor(l.length * (k < 60 ? rnd(0.2, 0.7) : rnd(0.2, 1)))], x = (F.x0 + c % W + 0.5) * TS, y = (F.y0 + ((c / W) | 0) + 0.5) * TS, q = Math.hypot(x - P.x, y - P.y);
        if (q < 230 || X.visible(x, y, 24) && k < 75) continue; p = [x, y]; break;
      }
      if (!p) return false;
      const K = CLASE[tipo], z = C.makePed(p[0], p[1]); z.spr = pick(ropero()[tipo]);
      Object.assign(z, { monstruo: true, zombi: tipo, K, hp: K.hp * (1 + ola * 0.04), vel: rnd(...K.vel) * (1 + ola * 0.02) * (1 - 0.06 * flojo), dano: K.dano * (1 - 0.13 * flojo), pega: 0, mareo: 0, ox: rnd(-3, 3), oy: rnd(-3, 3), lejos: 1e9, trabado: 0, rodeo: 0, lado: 1, mide: 0.5, mx: 0, my: 0, a: rnd(0, 6.28), ia, resiste });
      Z.push(z); return true;
    }
    function resiste(dano, bala) {
      this.hp -= dano; if (this.hp <= 0) return false;
      if (this.zombi !== 'grande') { this.mareo = 0.14; if (bala && bala.vx) { const l = Math.hypot(bala.vx, bala.vy), x = this.x + bala.vx / l * 2.5, y = this.y + bala.vy / l * 2.5; if (!C.solidPx(x, y)) { this.x = x; this.y = y; } } }
      return true;
    }
    function ia(z, dt) {
      z.pega -= dt; if (z.mareo > 0) { z.mareo -= dt; return; }
      const q = d(z, P), cerca = q < z.K.radio && X.sameLevel(z, P), a = rumbo(z) + (z.rodeo > 0 ? z.lado * 1.5 : 0); z.rodeo -= dt; z.a += Math.atan2(Math.sin(a - z.a), Math.cos(a - z.a)) * Math.min(1, dt * 8);
      if (cerca) { if (z.pega <= 0 && !P.dead) { z.pega = z.K.cada; if (run) run.stats.mordidas = (run.stats.mordidas || 0) + 1; X.herir(z.dano); X.sfxAt(z.x, z.y, v => C.sfx.burst(0.14, 0.4 * v, 700)); } return; }
      let mx = Math.cos(a) * z.vel, my = Math.sin(a) * z.vel; z.vx = mx; z.vy = my;
      for (const o of Z) { if (o === z || o.dead) continue; const dx = z.x - o.x, dy = z.y - o.y, l = dx * dx + dy * dy; if (l < 64 && l > 0.01) { const r = Math.sqrt(l); mx += dx / r * (8 - r) * 5; my += dy / r * (8 - r) * 5; } } // que no caminen uno adentro del otro
      if (!C.solidPx(z.x + mx * dt, z.y)) z.x += mx * dt; if (!C.solidPx(z.x, z.y + my * dt)) z.y += my * dt; empuja(z, 3); z.anim += z.vel * dt * 0.22;
      if ((z.mide -= dt) <= 0) { z.mide = 0.5; if (Math.hypot(z.x - z.mx, z.y - z.my) < z.vel * 0.12 && q > z.K.radio) { z.rodeo = rnd(0.4, 1); z.lado = Math.random() < 0.5 ? 1 : -1; } z.mx = z.x; z.my = z.y; } // se frenó contra un auto: lo rodea
      z.trabado += dt; if (z.trabado > 7) { const e = F ? F.D[(Math.floor(z.y / TS) - F.y0) * F.W + Math.floor(z.x / TS) - F.x0] : 0; if (!(e >= 0) || e * TS > z.lejos - 20 && q > 60) z.perdido = true; z.lejos = e * TS; z.trabado = 0; }
    }
    function empuja(e, r) { for (const o of trastos) { const dx = e.x - o.x, dy = e.y - o.y, l = Math.hypot(dx, dy), m = o.r + r; if (l < m && l > 0.01) { const x = o.x + dx / l * m, y = o.y + dy / l * m; if (!C.solidPx(x, y)) { e.x = x; e.y = y; } } } }

    // ================================================================ el mundo post apocalíptico
    const css = document.createElement('style'); css.textContent = `#zb-negro,#zb-ceniza{position:fixed;inset:0;pointer-events:none}#zb-negro{z-index:24;background:#0b0903;opacity:0;transition:opacity .45s}
      #zb-ceniza{z-index:4;display:none;animation:zb-cae 14s linear infinite}
      @keyframes zb-cae{to{background-position:-320px 640px,460px 920px}}`; document.head.appendChild(css);
    const capa = id => { const e = document.createElement('div'); e.id = id; document.body.appendChild(e); return e; }, negro = capa('zb-negro'), ceniza = capa('zb-ceniza');
    const copos = (w, n) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = w; for (let i = 0; i < n; i++) { const k = Math.random(); g.globalAlpha = rnd(0.35, 0.85); g.fillStyle = k < 0.55 ? '#e2dac0' : k < 0.88 ? '#2a241a' : '#ff9a40'; g.beginPath(); g.ellipse(rnd(4, w - 4), rnd(4, w - 4), rnd(0.7, 2), rnd(0.6, 1.3), rnd(0, 3), 0, 7); g.fill(); } return `url(${c.toDataURL()})`; };
    ceniza.style.backgroundImage = copos(320, 16) + ',' + copos(460, 22);
    let fundiendo = 0; const fundido = f => { fundiendo++; negro.style.opacity = 1; setTimeout(() => { try { f(); } finally { setTimeout(() => { if (--fundiendo <= 0) negro.style.opacity = 0; }, 180); } }, 480); };

    // barricadas de bolsas de arena, tambores y cruces: una sola malla, armada alrededor de la camioneta
    function armarTrastos() {
      const pos = [], col = [], c = new T.Color();
      const caja = (x, y, z, a, lx, ly, lz, h) => { c.set(h); const g = new T.BoxGeometry(lx, ly, lz).toNonIndexed(), p = g.attributes.position, ca = Math.cos(-a), sa = Math.sin(-a); for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); pos.push(x + u * ca - v * sa, -y + u * sa + v * ca, z + p.getZ(i)); col.push(c.r, c.g, c.b); } g.dispose(); };
      const tambor = (x, y, h, f) => { c.set(h); const g = new T.CylinderGeometry(2.1, 2.1, 6, 10).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(x + p.getX(i), -y + p.getZ(i), 3 + p.getY(i)); col.push(c.r, c.g, c.b); } g.dispose(); caja(x, y, 3, rnd(0, 3), 4.1, 4.1, 0.9, NEG); trastos.push({ x, y, r: 2.4 }); if (f) fuegos.push({ x, y, z: 6, k: 0.6 }); };
      const sitios = [...enCalles(4, 50, 230, 34), ...enCalles(MOVIL ? 9 : 18, 150, 700)];
      sitios.forEach(([x, y, a], n) => {
        if (n % 3 < 2) { const g = a + Math.PI / 2 + rnd(-0.3, 0.3), ux = Math.cos(g), uy = Math.sin(g); for (let f = 0; f < 3; f++) for (let i = 0; i < 5 - f; i++) { const u = (i - (4 - f) / 2) * 4.3; caja(x + ux * u, y + uy * u, 1 + f * 1.7, g + rnd(-0.1, 0.1), 4.2, 2.5, 1.8, pick(['#8a7a56', '#7c6e4e', '#96865f'])); } for (const u of [-8, -4, 0, 4, 8]) trastos.push({ x: x + ux * u, y: y + uy * u, r: 2.2 });
          caja(x + ux * 11, y + uy * 11, 6, g, 0.7, 0.7, 12, '#4a3a28'); caja(x + ux * 11, y + uy * 11, 10, g + Math.PI / 2, 0.5, 7, 3.2, pick(['#f2c21a', '#b3262c'])); }
        else { tambor(x, y, '#f2c21a', false); tambor(x + 5, y + 1.5, '#5a4a3a', true); tambor(x + 1, y + 5, '#b8871a', false); }
      });
      // mugre suelta que no frena: cascotes, cajas, bolsas de basura, papeles
      for (let i = 0; i < (MOVIL ? 140 : 320); i++) { const e = pick(CERCA), s = rnd(4, G.elen[e] - 4), o = rnd(-24, 24), x = G.nx[G.ea[e]] + G.edx[e] * s - G.edy[e] * o, y = G.ny[G.ea[e]] + G.edy[e] * s + G.edx[e] * o; if (C.solidPx(x, y) || C.tileAtPx(x, y) === C.T.WATER || Math.hypot(x - van.x, y - van.y) > 620) continue;
        const k = Math.random(), a = rnd(0, 3); if (k < 0.45) for (let j = 0; j < 4; j++) { const l = rnd(0.8, 2.6); caja(x + rnd(-5, 5), y + rnd(-5, 5), l * 0.25, rnd(0, 3), l, l * rnd(0.6, 1), l * 0.6, pick(['#6a6258', '#7c7266', '#585048'])); }
        else if (k < 0.62) { caja(x, y, 1.2, a, 3.2, 2.6, 2.4, '#1c1c20'); caja(x + 2.4, y + 1.2, 0.9, a + 1, 2.4, 2.2, 1.8, '#26262b'); } else if (k < 0.75) caja(x, y, 1.3, a, 3.4, 2.8, 2.6, '#8a6a44'); else for (let j = 0; j < 3; j++) caja(x + rnd(-7, 7), y + rnd(-7, 7), 0.25, rnd(0, 3), 1.7, 1.2, 0.12, pick(['#d8d2c0', '#c8c0aa', '#a89a80'])); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; return m;
    }
    function enCalles(n, min, max, sep = 60) { // puntos sueltos del asfalto, desparramados alrededor de la camioneta
      const l = []; for (let k = 0; k < 9000 && l.length < n; k++) { const e = pick(CERCA), s = rnd(10, G.elen[e] - 10), o = rnd(-9, 9), x = G.nx[G.ea[e]] + G.edx[e] * s - G.edy[e] * o, y = G.ny[G.ea[e]] + G.edy[e] * s + G.edx[e] * o, q = d({ x, y }, van);
        if (q < min || q > max || !fits(x, y, 0, 26, 26) || C.tileAtPx(x, y) === C.T.WATER || C.cars.some(c => Math.hypot(c.x - x, c.y - y) < 34) || l.some(p => Math.hypot(p[0] - x, p[1] - y) < sep) || Math.hypot(x - P.x, y - P.y) < 30) continue; l.push([x, y, Math.atan2(G.edy[e], G.edx[e])]); } return l; }
    let CERCA = [];
    function encender() {
      activa = true; X.vacio = true; C.clearPolice(); R3.apocalipsis(1); ceniza.style.display = 'block'; niebla = 0; C.showMsg('', 0.01);
      bondis = C.cars.filter(c => c.mode === 'ai' && c.isBus); for (let i = C.cars.length - 1; i >= 0; i--) if (C.cars[i].mode === 'ai' && C.cars[i] !== P.car) C.cars.splice(i, 1);
      CERCA = G.DRIVE_EDGES.filter(e => Math.hypot((G.nx[G.ea[e]] + G.nx[G.eb[e]]) / 2 - van.x, (G.ny[G.ea[e]] + G.ny[G.eb[e]]) / 2 - van.y) < 900 && G.elen[e] > 24); fuegos = []; trastos = [];
      if (CERCA.length) {
        for (const [x, y, a] of [...enCalles(5, 60, 280, 44), ...enCalles(MOVIL ? 8 : 16, 200, 800)]) { const c = C.makeCar(x, y, a + rnd(-1.2, 1.2), { type: pick(['sedan', 'hatch', 'rural', 'pickup', 'suv', 'clasico', 'furgon']) }); c.wreck = true; c.hp = 0; c.mission = true; chatarra.push(c); if (Math.random() < 0.55) fuegos.push({ x, y, z: 4, k: 1 }); }
        grupo = armarTrastos(); R3.scene.add(grupo);
      }
      C.sfx.burst(1.6, 0.5, 200); [0, 700, 1400].forEach(t => setTimeout(() => C.sfx.blip(300, 0.6, 0.1), t));
    }
    function apagar() {
      if (!activa) return; activa = false; run = null; X.vacio = false; R3.apocalipsis(0); ceniza.style.display = 'none';
      for (const z of Z) { const i = C.peds.indexOf(z); if (i >= 0) C.peds.splice(i, 1); } Z.length = 0; for (const c of chatarra) { const i = C.cars.indexOf(c); if (i >= 0) C.cars.splice(i, 1); } chatarra = []; fuegos = []; trastos = []; F = null;
      for (const b of bondis) if (!C.cars.includes(b)) C.cars.push(b); bondis = []; if (grupo) { R3.scene.remove(grupo); grupo.geometry.dispose(); grupo.material.dispose(); grupo = null; }
      devolver(); quieta = Math.min(quieta, 25);
    }
    // lo que gastaste o te prestaron queda allá: volvés con las armas que tenías
    const devolver = () => { if (!guardado) return; Object.assign(P.ammo, guardado.ammo); P.weapon = guardado.weapon; guardado = null; C.savePlayer(); };
    addEventListener('pagehide', () => devolver());

    // ================================================================ las olas
    // cuántos de cada clase trae la ola n (desde 1): 8, 12, 18, 26, 36, 48, 62
    const ola = n => { const t = Math.round(4 + n * 3.1 + n * n * 0.75), grande = n < 4 ? 0 : n - 3 - (n > 5 ? 1 : 0), rapido = n < 3 ? 0 : Math.round(t * (0.12 + n * 0.02)); return { t, grande, rapido }; };
    const CAJA = [null, [['uzi', 120], ['escopeta', 14]], [['uzi', 120], ['revolver', 24]], [['ak', 150], ['escopeta', 20]], [['ar', 210], ['molotov', 4]], [['auto12', 90], ['uzi', 150], ['granada', 5]], [['mag', 280], ['auto12', 60], ['molotov', 4]], [['minigun', 600], ['lanzallamas', 200], ['granada', 5]]];
    const nombre = id => C.WEAPONS.find(w => w.id === id).name;
    let memoria = null; // hasta qué ola llegaste, para reintentar desde ahí
    M.STEPS.oleadas = (st, r, paso) => {
      const total = st.total || 7, flojo = Math.min(4, r.fallos); if (!(memoria && r.retry && r.from === paso)) memoria = { n: 1, muertos: 0 };
      let n = memoria.n, fase = 'entra', t = 0, cola = [], sale = 0, abrio = false, fin = false; r.vehicle = null; if (!van || van.wreck) mudar(); if (P.car) bajar();
      if (!guardado) guardado = { ammo: Object.assign({}, P.ammo), weapon: P.weapon }; const MAX = MOVIL ? 20 : 34;
      const descanso = s => { fase = 'descanso'; t = s; abrio = false; };
      const largar = () => { const o = ola(n); fase = 'ola'; cola = Array(o.t).fill('comun'); for (let i = 0; i < o.rapido; i++) cola[i] = 'rapido'; cola.sort(() => Math.random() - 0.5); for (let i = 0; i < o.grande; i++) cola.splice(Math.floor(cola.length * (0.35 + 0.6 * Math.random())), 0, 'grande'); sale = 0; abatidos = 0; deLaOla = cola.length;
        M.banner(`<small>OLA ${n} DE ${total}</small><br>VIENEN ${deLaOla}`, 2.6, n >= 4 ? 'red' : ''); C.sfx.blip(180, 0.7, 0.16); setTimeout(() => C.sfx.blip(140, 0.9, 0.16), 420); };
      let abatidos = 0, deLaOla = 0;
      fundido(() => { if (M.activa !== r) return; encender(); run = r; run.stats.mordidas = run.stats.mordidas || 0; if (n > 1) for (let i = 1; i < n; i++) darCaja(i, true); descanso(16); });
      function darCaja(i, callado) { for (const [id, k] of CAJA[Math.min(i, CAJA.length - 1)]) P.ammo[id] = Math.max(P.ammo[id] || 0, 0) + k; if (callado) return; P.hp = 100; const g = CAJA[Math.min(i, CAJA.length - 1)][0][0]; P.weapon = C.WEAPONS.findIndex(w => w.id === g); [520, 660, 880].forEach((f, j) => setTimeout(() => C.sfx.blip(f, 0.12, 0.12), j * 90)); M.banner(`<small>LA CAMIONETA TE CURÓ Y TE DEJÓ</small><br>${CAJA[Math.min(i, CAJA.length - 1)].map(q => nombre(q[0])).join(' · ')}`, 2.6, 'small'); }
      return M.waitTick(r, dt => {
        if (fin) return !activa; if (!activa) return false; if (P.car || P.bus) return false;
        for (let i = Z.length - 1; i >= 0; i--) { const z = Z[i]; if (z.dead) { if (!z.contado) { z.contado = 5; abatidos++; memoria.muertos++; } else if ((z.contado -= dt) <= 0) { const k = C.peds.indexOf(z); if (k >= 0) C.peds.splice(k, 1); Z.splice(i, 1); } }
          else if (z.perdido || !C.peds.includes(z)) { const k = C.peds.indexOf(z); if (k >= 0) { if (X.visible(z.x, z.y, 10)) { z.perdido = false; continue; } C.peds.splice(k, 1); } Z.splice(i, 1); cola.push(z.zombi); } } // se trabó o quedó lejísimos: entra otro
        const vivos = Z.reduce((s, z) => s + !z.dead, 0), lejos = d(P, van); r.target = null; r.stats.zombies = memoria.muertos;
        // la niebla quema lejos de la camioneta
        if (lejos > 820) { r.override = { hint: 'LA NIEBLA QUEMA: VOLVÉ A LA CAMIONETA', target: van }; if (lejos > 930 && (niebla -= dt) <= 0) { niebla = 0.8; X.herir(7); } }
        if (fase === 'descanso') {
          t -= dt; r.hint = abrio ? `PREPARATE: VIENE LA OLA ${n}` : 'ANDÁ A LA CAMIONETA: TE CURA Y TE DA ARMAS'; if (!abrio) r.target = van; r.extra = `OLA ${n}/${total} EN ${Math.max(0, Math.ceil(t))} s`;
          if (!abrio && alLado(P) < 14) { abrio = true; darCaja(n); t = Math.min(t, 6); } if (t <= 0) largar(); return false;
        }
        if (fase !== 'ola') return false;
        if ((sale -= dt) <= 0 && cola.length && vivos < Math.min(MAX, 8 + n * 4)) { sale = Math.max(0.22, 0.95 - n * 0.1); if (nace(cola[cola.length - 1], n, flojo)) cola.pop(); }
        const quedan = cola.length + vivos; r.hint = `OLA ${n} DE ${total}: RESISTÍ`; r.extra = `QUEDAN ${quedan} · ABATIDOS ${memoria.muertos}`; M.setBar('OLA ' + n, 1 - quedan / deLaOla, '#c8e03a');
        if (quedan <= 4 && vivos && lejos <= 820) r.target = Z.filter(z => !z.dead).reduce((a, b) => d(P, b) < d(P, a) ? b : a); // los últimos se marcan
        if (quedan > 0) return false;
        M.hideBar(); n++; memoria.n = Math.min(n, total);
        if (n <= total) { M.banner(`<small>OLA ${n - 1} DE ${total}</small><br>¡AGUANTASTE!`, 2.4); C.sfx.blip(660, 0.2, 0.14); descanso(18); return false; }
        fin = true; r.hint = 'AGUANTASTE LAS ' + total; r.extra = ''; r.bonus.push({ label: memoria.muertos + ' ZOMBIES', money: memoria.muertos * 10 }); C.sfx.burst(1.2, 0.4, 300); fundido(() => { P.hp = 100; apagar(); }); return false;
      });
    };
    M.ACCION.add('oleadas');

    // ================================================================ subir, bajar y el ciclo
    function subir() { if (!van || van.wreck) mudar(); P.car = van; van.mode = 'player'; van.vx = van.vy = 0; C.sfx.blip(330, 0.08); }
    function bajar() {
      const c = P.car; if (!c) return; c.mode = 'phys'; c.vx = c.vy = 0; P.car = null; C.sfx.engine(false, 0, false);
      const s = Math.sin(c.a), k = Math.cos(c.a); for (const [l, f] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const x = c.x + s * l * (c.w / 2 + 7) + k * f * (c.l / 2 + 7), y = c.y - k * l * (c.w / 2 + 7) + s * f * (c.l / 2 + 7); if (!C.solidPx(x, y)) { P.x = x; P.y = y; P.a = c.a; return; } }
    }
    C.hooks.interact.unshift(car => {
      if (activa) { if (!car && C.cars.some(c => !c.wreck && Math.hypot(c.x - P.x, c.y - P.y) < c.l / 2 + 14)) C.showMsg('NO ARRANCA NINGUNO', 1.2); return true; }
      if (car || P.bus || C.modal || alLado(P) > 15) return false;
      if (C.missions.active) { C.showMsg('ESTÁ CERRADA. TERMINÁ LA MISIÓN PRIMERO', 2); return true; }
      if (!VI.libre()) { C.showMsg(C.wantedLevel() ? 'CON LA POLICÍA ENCIMA NO ABRE' : 'TERMINÁ LO QUE ESTÁS HACIENDO PRIMERO', 2); return true; }
      return C.missions.ofrecer(ID);
    });
    let lento = 0, aviso = 0;
    C.hooks.update.push(dt => {
      if (activa) {
        // la ciudad está vacía: lo que otros archivos ponen (puestos, filas, vecinos) no se ve ni se toca. Lo vuelven a poner solos al terminar
        for (let i = C.peds.length - 1; i >= 0; i--) if (!C.peds[i].monstruo) C.peds.splice(i, 1);
        if ((campoT -= dt) <= 0) { campoT = 0.35; F = campo(P.x, P.y, 66); } if (!P.car) empuja(P, 3);
        for (const f of fuegos) if (Math.random() < 0.35 && Math.hypot(f.x - C.cam.x, f.y - C.cam.y) < 600) X.parts.push({ x: f.x + rnd(-4, 4), y: f.y + rnd(-5, 3), vx: rnd(-8, 8), vy: rnd(-30, -6), life: rnd(0.3, 0.8), max: 0.8, kind: Math.random() < 0.75 ? 'fire' : 'smoke', size: 2 });
        if ((gemidoT -= dt) <= 0) { const v = Z.filter(z => !z.dead); gemidoT = rnd(0.5, 1.6) * (v.length > 12 ? 0.6 : 1); if (v.length) { const z = pick(v); X.sfxAt(z.x, z.y, k => { C.sfx.burst(rnd(0.3, 0.7), 0.3 * k, rnd(160, 380)); C.sfx.blip(rnd(48, 80), rnd(0.25, 0.5), 0.07 * k); }); } }
        if (M.activa !== run && run && !P.dead) { const r = run; run = null; fundido(() => { if (!run || run === r) apagar(); }); } // se falló o se abandonó
      }
      if (P.car && P.car === van && !M.activa) bajar(); // nadie la maneja
      quieta -= dt; aviso -= dt; if ((lento -= dt) > 0 || activa || mia()) return; lento = 0.4; const o = P.car || P;
      if (!van || van.wreck || !C.cars.includes(van)) { if (quieta <= 0 || !van) mudar(); return; }
      van.hp = 100; van.burn = 0; const q = d(o, van);
      if ((quieta <= 0 && q > 620 || q > 7000) && !X.visible(van.x, van.y, 80)) { mudar(); return; }
      if (q < 60 && !P.car && !P.bus && aviso <= 0 && VI.libre() && !C.missions.active) { aviso = 5; C.showMsg('ENTER: SUBIR A LA CAMIONETA AMARILLA', 2.4); }
    });
    C.icons.push({ get x() { return van ? van.x : -1e5; }, get y() { return van ? van.y : -1e5; }, color: '#f2c21a', ch: '☣', name: 'Camioneta amarilla' });

    // luces: los fuegos, la baliza y los ojos
    const ROJO = new T.Color('#ff3a1a'), FUEGO = new T.Color('#ff8a30'), AMBAR = new T.Color('#ffa020');
    Z3.frame = XF => {
      if (!activa) return; const r = 0.85 + Math.random() * 0.3;
      for (const f of fuegos) if (XF.vis(f.x, f.y)) { XF.addLight(f.x, f.y, 0, 110 * (0.6 + f.k * 0.4), 2.4 * r, 1.15 * r, 0.35 * r, 0, 1, 0, 1, 26); XF.halo(f.x, f.y, f.z + 3, 15 * f.k, FUEGO, 0.45 * r); }
      if (van) { XF.addLight(van.x, van.y, 0, 150, 1.9, 1.5, 0.7, 0, 1, 0, 1, 24); if ((performance.now() / 350 | 0) % 2) XF.halo(van.x + Math.cos(van.a) * 5.4, van.y + Math.sin(van.a) * 5.4, 13, 14, AMBAR, 0.7); }
      XF.addLight(P.x, P.y, 0, 90, 0.75, 0.72, 0.6, 0, 1, 0, 1, 20);
      for (const z of Z) if (!z.dead && XF.vis(z.x, z.y)) { const k = z.zombi === 'grande' ? 1.5 : 1, c = Math.cos(z.a), s = Math.sin(z.a); for (const l of [0.75, -0.75]) XF.halo(z.x + c * 1.9 * k - s * l * k, z.y + s * 1.9 * k + c * l * k, (z.z || 0) + 9.5 * k, 1.5 * k, ROJO, 0.9); }
    };
    Object.assign(Z3, { subir, bajar, donde: () => 'en una camioneta amarilla estacionada' + (calle ? ', ahora por ' + calle : ' en algún lado') });
    C.zombies = { get activa() { return activa; }, get van() { return van; }, get fuegos() { return fuegos; }, Z, mudar, ola };
  }
  const Z3 = window.ZOMBIES = { frame() {}, subir() {}, bajar() {}, donde: () => 'en una camioneta amarilla estacionada' };
  if (window.Chipa && window.Chipa.vida && window.Chipa.missions) boot(); else addEventListener('chipa-ready', () => setTimeout(boot, 0));
})();
