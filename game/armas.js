// CHIPA CITY — armas que tiran algo que vuela (granada, molotov, misil), explosiones y partículas en 3D.
// Los datos de cada arma están en WEAPONS (game.js); las cosas que se rompen, en destruccion.js.
(function () {
  'use strict';
  const T = window.THREE, MOVIL = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  let C = null, X = null, scene = null; const D = () => window.DESTRUCCION;
  const tiros = [], fuegos = [], luces = [];

  // ---------------------------------------------------------------- partículas: dos mallas instanciadas, una con luz (humo, agua, cascotes) y otra que brilla
  const MAXP = MOVIL ? 260 : 700, PS = [], COL = {}; let opaca = null, brilla = null, cubos = null;
  const FUEGO = ['#fff6c8', '#ffd060', '#ff9430', '#e04a18', '#5a2a20'];
  function p3(tipo, x, y, z, vx, vy, vz, vida, tam, col) { if (!scene) return; if (PS.length >= MAXP) PS.splice(0, 1); PS.push({ tipo, x, y, z, vx, vy, vz, vida, max: vida, tam, col, g: rnd(0, 6) }); }
  const polvo = (x, y, z, n, r) => { for (let i = 0; i < (MOVIL ? n / 2 : n); i++) { const a = rnd(0, 6.28), v = rnd(4, 26); p3('humo', x + Math.cos(a) * rnd(0, r), y + Math.sin(a) * rnd(0, r), z + rnd(0, 4), Math.cos(a) * v, Math.sin(a) * v, rnd(2, 14), rnd(0.6, 1.3), rnd(1.8, 4.6), Math.random() < 0.5 ? '#b8ac98' : '#cfc5b2'); } };
  const gota = (x, y, z, vx, vy, vz) => p3('agua', x, y, z, vx, vy, vz, 3, rnd(0.8, 2.3), Math.random() < 0.3 ? '#dff2ff' : '#6fb4e8');
  const papel = (x, y, z, vx, vy) => p3('papel', x, y, z, vx + rnd(-45, 45), vy + rnd(-45, 45), rnd(20, 75), rnd(2.5, 5), rnd(1.2, 2), ['#f4f0e4', '#e8e4d8', '#e23c3c', '#2a6ad8', '#f0b020'][Math.floor(rnd(0, 5))]);
  const trozo = (x, y, z, col) => p3('cascote', x, y, z, rnd(-45, 45), rnd(-45, 45), rnd(15, 60), rnd(2, 5), rnd(0.7, 1.5), col);
  // el estallido que se ve: bola de fuego, humo, chispas y cascotes
  function estallido(x, y, z, r) {
    const k = r / 40, n = MOVIL ? 0.5 : 1;
    for (let i = 0; i < 26 * n * k; i++) { const a = rnd(0, 6.28), e = rnd(-0.3, 1), v = rnd(10, 80) * k; p3('fuego', x, y, z, Math.cos(a) * v, Math.sin(a) * v, e * v, rnd(0.3, 0.75), rnd(4, 9) * k); }
    for (let i = 0; i < 9 * n * k; i++) { const a = rnd(0, 6.28), v = rnd(4, 32); p3('humo', x + Math.cos(a) * 5, y + Math.sin(a) * 5, z + rnd(0, 8), Math.cos(a) * v, Math.sin(a) * v, rnd(16, 52), rnd(0.7, 1.5), rnd(3, 6.5) * k, Math.random() < 0.5 ? '#3a3638' : '#5a5456'); }
    for (let i = 0; i < 20 * n; i++) { const a = rnd(0, 6.28), v = rnd(60, 190); p3('chispa', x, y, z, Math.cos(a) * v, Math.sin(a) * v, rnd(10, 130), rnd(0.4, 1), 0.8); }
    for (let i = 0; i < 12 * n; i++) { const a = rnd(0, 6.28), v = rnd(30, 110); p3('cascote', x, y, z + 1, Math.cos(a) * v, Math.sin(a) * v, rnd(40, 130), rnd(1.5, 3), rnd(0.8, 2), Math.random() < 0.5 ? '#6a625a' : '#4a4642'); }
    luces.push({ x, y, z, t: 0.35, max: 0.35, r: r * 4 });
  }
  function moverP(dt) {
    for (let i = PS.length - 1; i >= 0; i--) {
      const p = PS[i]; p.vida -= dt; if (p.vida <= 0) { PS.splice(i, 1); continue; }
      const pesa = p.tipo === 'agua' || p.tipo === 'cascote' || p.tipo === 'chispa'; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (pesa) { p.vz -= 130 * dt; if (p.z < 0.4) { p.z = 0.4; if (p.tipo === 'agua') { if (p.max === 3) { p.vida = p.max = 0.3; p.vx *= 0.4; p.vy *= 0.4; p.vz = rnd(10, 32); p.tam *= 0.6; } else p.vz = 0; } else { p.vz *= -0.4; p.vx *= 0.55; p.vy *= 0.55; } } }
      else if (p.tipo === 'papel') { p.vx *= 1 - 1.8 * dt; p.vy *= 1 - 1.8 * dt; p.vz = Math.max(p.vz - 80 * dt, -9); if (p.z < 0.4) { p.z = 0.4; p.vx = p.vy = p.vz = 0; } else { p.x += Math.sin(p.vida * 5 + p.g) * 9 * dt; p.y += Math.cos(p.vida * 4 + p.g) * 9 * dt; } }
      else { const f = Math.exp(-(p.tipo === 'fuego' ? 4.5 : 1.8) * dt); p.vx *= f; p.vy *= f; p.vz = p.vz * f + (p.tipo === 'humo' ? 7 : 26) * dt; if (p.z < 1) p.z = 1; }
    }
    for (let i = luces.length - 1; i >= 0; i--) if ((luces[i].t -= dt) <= 0) luces.splice(i, 1);
  }

  // ---------------------------------------------------------------- explosión con daño
  function boom(x, y, z, o) {
    const { r, dano, mio, dx = 0, dy = 0 } = o, P = C.player;
    estallido(x, y, z, r); if (z < 16) X.scorch(x, y); X.temblor(clamp(r / 90, 0.2, 0.55)); X.sfxAt(x, y, v => { C.sfx.burst(1.1, 0.8 * v, 420); C.sfx.burst(0.25, 0.5 * v, 1800); });
    if (D()) D().onda(x, y, z, r, dano, dx, dy, mio);
    const H = C.poli && C.poli.heli; if (H && C.poli.danarHeli && Math.hypot(H.x - x, H.y - y) < r + 14 && Math.abs(H.z - z) < r + 10) C.poli.danarHeli(dano);
    if (z > r) return; // reventó en el aire
    let autos = false;
    for (const p of C.peds) if (!p.dead && !p.mission && Math.hypot(p.x - x, p.y - y) < r * 0.8 && Math.abs((p.z || 0) - z) < r) C.killPed(p, mio);
    for (const c of C.cars.slice()) {
      const d = Math.max(0, Math.hypot(c.x - x, c.y - y) - c.w / 2); if (d > r || Math.abs((c.z || 0) - z) > r) continue;
      if (mio) c.culpa = X.simT; if (c.mode === 'ai') X.toPhys(c); autos = true;
      const l = Math.hypot(c.x - x, c.y - y) || 1, k = (1 - d / r) * (c.l > 40 ? 30 : 130); c.vx += (c.x - x) / l * k; c.vy += (c.y - y) / l * k; c.spin = (c.spin || 0) + rnd(-4, 4) * (1 - d / r);
      C.damageCar(c, dano * (1 - 0.7 * d / r)); if (o.directo && d < r * 0.3 && c.burn > 0 && c !== P.car && !c.wreck) C.explode(c);
    }
    if (!P.car && !P.bus && !P.dead) { const d = Math.hypot(P.x - x, P.y - y); if (d < r && Math.abs((P.z || 0) - z) < r) X.herir(clamp(90 * (1 - d / r), 5, 85)); }
    X.polesNear(x, y, r * 0.7, p => { X.voltear(p, Math.atan2(p.y - y, p.x - x)); });
    if (mio && !autos) C.crime(0.8, 'explosion'); // si agarró autos, ya lo cuenta cada auto que explota
    for (const p of C.peds) if (!p.dead && !p.cop && !p.mission && Math.hypot(p.x - x, p.y - y) < 280) { p.state = 'flee'; p.flee = rnd(3, 6); p.fx = x; p.fy = y; p.t = 0; }
  }

  // ---------------------------------------------------------------- lo que vuela
  // puntería del lanzamisiles: además de los de siempre, los objetos rompibles y el helicóptero
  function blanco(a, best, bs) {
    const P = C.player, prueba = (o, R, w) => { const d = dist(o, P); if (d > R || d < 20) return; const off = Math.abs(angDif(Math.atan2(o.y - P.y, o.x - P.x), a)); if (off > 0.5) return; const s = (d + off * 130) * w; if (s < bs) { bs = s; best = o; } };
    if (D()) for (const o of D().objetos) if (!o.roto) o.alto > 45 ? prueba(o, 420, 0.6) : prueba(o, 230, 1.2);
    const H = C.poli && C.poli.heli; if (H) prueba(H, 420, 0.4);
    return best;
  }
  function tirar(tipo, x, y, a, b) {
    const P = C.player, ux = Math.cos(a), uy = Math.sin(a); let z = (P.z || 0) + 8;
    if (tipo === 'llama') return llama(a); if (tipo === 'filo') return filo(a);
    const [bx, by, bz] = caño(C.WEAPONS[P.weapon]), lx = x + ux * 6, ly = y + uy * 6; if (C.enAlto(P) || !C.solidPx(bx, by)) { x = bx; y = by; z = bz; } // pegado a una pared, sale del cuerpo
    const F = C.cam.fp; if (F && tipo !== 'misil') { // primera persona: sale para donde se mira, un poco hacia arriba
      const cae = tipo === 'cuarenta', v = cae ? 250 : tipo === 'dinamita' ? 120 : 165, p = Math.min(1.4, F.pitch + (cae ? 0.06 : 0.22)); if (cae) for (let i = 0; i < 5; i++) p3('humo', x, y, z, ux * rnd(10, 50), uy * rnd(10, 50), rnd(0, 9), rnd(0.3, 0.7), rnd(0.6, 1.2), '#c8c4bc');
      tiros.push({ tipo, x, y, z, vx: Math.cos(p) * v * ux, vy: Math.cos(p) * v * uy, vz: Math.sin(p) * v, g: 150, vida: tipo === 'granada' ? 1.9 : tipo === 'dinamita' ? 2.6 : 4, giro: 0 }); return;
    }
    if (tipo === 'misil') {
      if (F) { x = P.x + ux * 6; y = P.y + uy * 6; z = F.z; b = null; } // derecho a la mira
      tiros.push({ tipo, x, y, z, a, inc: F ? F.pitch : 0, vel: 130, vida: 3.2, blanco: b || null, humo: 0 });
      for (let i = 0; i < 7; i++) p3('humo', x - ux * 17, y - uy * 17, z, -ux * rnd(20, 70), -uy * rnd(20, 70), rnd(-3, 9), rnd(0.4, 0.9), rnd(2, 4), '#d8d4cc');
    } else { // en arco: cae cerca del blanco, o del auto que haya adelante, o a unos 25 metros
      if (!b) for (const c of C.cars) { const d = dist(c, P); if (!c.wreck && d > 24 && d < 200 && (!b || d < dist(b, P)) && Math.abs(angDif(Math.atan2(c.y - P.y, c.x - P.x), a)) < 0.12 + 9 / d) b = c; }
      const cae = tipo === 'cuarenta', d = b ? clamp(dist(b, P), 30, cae ? 230 : tipo === 'dinamita' ? 130 : 190) : cae ? 190 : tipo === 'dinamita' ? 80 : 125, t = cae ? 0.22 + d / 420 : 0.45 + d / 260, g = 150;
      if (cae) for (let i = 0; i < 5; i++) p3('humo', x + ux * 8, y + uy * 8, z, ux * rnd(10, 50), uy * rnd(10, 50), rnd(0, 9), rnd(0.3, 0.7), rnd(1.4, 2.8), '#c8c4bc');
      tiros.push({ tipo, x, y, z, vx: (lx + ux * (d - 6) - x) / t, vy: (ly + uy * (d - 6) - y) / t, vz: g * t / 2 - (z - (P.z || 0)) / t, g, vida: tipo === 'granada' ? t + 0.75 : tipo === 'dinamita' ? 2.6 : 4, giro: 0 });
    }
  }
  const techo = (x, y) => D() ? D().techo(x, y) : C.solidPx(x, y) ? 20 : 0;
  function autoEn(x, y, z) { for (const c of C.cars) { if (c === C.player.car || Math.abs(c.x - x) > 60 || Math.abs(c.y - y) > 60 || z > (c.z || 0) + (c.l > 28 ? 14 : 9) || z < (c.z || 0) - 2) continue; const u = Math.cos(c.a), v = Math.sin(c.a), dx = x - c.x, dy = y - c.y; if (Math.abs(dx * u + dy * v) < c.l / 2 + 1 && Math.abs(-dx * v + dy * u) < c.w / 2 + 1) return c; } return null; }
  function misil(m, dt) {
    m.vel = Math.min(430, m.vel + 620 * dt); const B = m.blanco && !m.blanco.roto && !m.blanco.wreck && !m.blanco.dead ? m.blanco : null;
    if (B) { // sube primero, para pasar por arriba de las casas, y después busca el blanco
      const d = Math.hypot(B.x - m.x, B.y - m.y), zb = B.mira || (B.hp !== undefined && B.z > 20 ? B.z : (B.z || 0) + 4), alto = zb > 20;
      const w = Math.atan2(B.y - m.y, B.x - m.x), e = alto && m.z < zb && d > 40 ? Math.max(Math.atan2(zb - m.z, d), 0.75) : Math.atan2(zb - m.z, d);
      m.a += clamp(angDif(w, m.a), -5 * dt, 5 * dt); m.inc += clamp(e - m.inc, -7 * dt, 7 * dt);
    }
    const n = Math.ceil(m.vel * dt / 3), s = m.vel * dt / n, ci = Math.cos(m.inc), ux = Math.cos(m.a) * ci, uy = Math.sin(m.a) * ci, uz = Math.sin(m.inc), alto = C.player.arriba || C.player.onBridge;
    for (let i = 0; i < n; i++) {
      m.x += ux * s; m.y += uy * s; m.z += uz * s;
      const obj = D() && D().objetos.find(o => !o.roto && Math.hypot(o.x - m.x, o.y - m.y) < o.r + 1 && m.z < o.alto && (m.z > o.mira - 14 || o === B)), c = autoEn(m.x, m.y, m.z), H = C.poli && C.poli.heli;
      if (obj || c || m.z < 0.6 || !alto && techo(m.x, m.y) > m.z || H && Math.hypot(H.x - m.x, H.y - m.y) < 12 && Math.abs(H.z - m.z) < 10 || C.peds.some(p => !p.dead && !p.mission && Math.abs(p.x - m.x) < 4 && Math.abs(p.y - m.y) < 4 && Math.abs((p.z || 0) + 6 - m.z) < 7)) {
        m.vida = 0; boom(m.x, m.y, Math.max(1, m.z), { r: 52, dano: 175, mio: true, dx: ux, dy: uy, directo: true }); return;
      }
    }
    m.humo -= dt; if (m.humo <= 0) { m.humo = 0.016; p3('humo', m.x - ux * 6, m.y - uy * 6, m.z - uz * 6, rnd(-5, 5), rnd(-5, 5), rnd(-3, 5), rnd(0.5, 1), rnd(1.3, 2.6), '#e4e0da'); p3('fuego', m.x - ux * 5, m.y - uy * 5, m.z - uz * 5, -ux * 40, -uy * 40, 0, 0.14, 2.4); if (!scene) X.parts.push({ x: m.x, y: m.y, vx: 0, vy: 0, life: 0.5, max: 0.5, kind: 'fire', size: 2 }); }
    if (m.vida - dt <= 0) { m.vida = 0; boom(m.x, m.y, m.z, { r: 52, dano: 175, mio: true, dx: ux, dy: uy }); }
  }
  function lanzada(m, dt) {
    const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt; m.vz -= m.g * dt; m.z += m.vz * dt; m.giro += dt * 9; let toca = false;
    const h = techo(nx, ny), pared = h > m.z + 1 && techo(m.x, m.y) <= m.z + 1 || !h && m.z < 10 && C.solidPx(nx, ny) && !C.solidPx(m.x, m.y) && C.tileAtPx(nx, ny) !== C.T.WATER;
    if (pared) { toca = true; m.vx *= -0.35; m.vy *= -0.35; } else { m.x = nx; m.y = ny; }
    const piso = (pared ? techo(m.x, m.y) : h) + 1; if (m.z < piso) { m.z = piso; toca = true; if (!h && C.tileAtPx(m.x, m.y) === C.T.WATER) { for (let i = 0; i < 14; i++) gota(m.x, m.y, 1, rnd(-22, 22), rnd(-22, 22), rnd(30, 80)); m.vida = 0; return; } if (m.vz < -30) X.sfxAt(m.x, m.y, v => C.sfx.blip(700, 0.05, 0.05 * v)); m.vz *= -0.36; m.vx *= 0.3; m.vy *= 0.3; }
    if (!scene) X.parts.push({ x: m.x, y: m.y, vx: 0, vy: 0, life: 0.05, max: 0.05, kind: 'flash', size: 3 });
    if (m.tipo === 'molotov') { if (Math.random() < 0.7) p3('fuego', m.x, m.y, m.z + 2, rnd(-6, 6), rnd(-6, 6), 12, 0.25, 1.5); if (toca || autoEn(m.x, m.y, m.z)) { m.vida = 0; prender(m.x, m.y, piso - 1); } }
    else if (m.tipo === 'cuarenta') { // revienta donde pega
      if (Math.random() < 0.6) p3('humo', m.x, m.y, m.z, 0, 0, 2, 0.4, 1.2, '#d8d4cc');
      if (toca || autoEn(m.x, m.y, m.z) || m.z < 14 + (C.player.z || 0) && C.peds.some(p => !p.dead && !p.mission && Math.hypot(p.x - m.x, p.y - m.y) < 5)) { m.vida = 0; boom(m.x, m.y, m.z + 1, { r: 38, dano: 95, mio: true, dx: m.vx, dy: m.vy }); }
    } else if (m.tipo === 'dinamita') { // la mecha: 2,6 segundos para correrse
      if (Math.random() < 0.8) p3('chispa', m.x, m.y, m.z + 3, rnd(-22, 22), rnd(-22, 22), rnd(15, 45), 0.25, 0.5); if (m.vida - dt <= 0) { m.vida = 0; boom(m.x, m.y, m.z + 1, { r: 82, dano: 230, mio: true }); }
    } else if (m.vida - dt <= 0) { m.vida = 0; boom(m.x, m.y, m.z + 1, { r: 44, dano: 80, mio: true }); }
  }
  // ---------------------------------------------------------------- fogonazo y vaina de las armas de bala
  // un punto adelante de la mano que tira, igual que en el modelo: d hacia adelante, 3,05 al costado, h de alto (con y hacia abajo, el costado es +sen, -cos)
  const punta = (p, d, h) => { const u = Math.cos(p.a), v = Math.sin(p.a), e = p._alto || 1; return [p.x + (u * d + v * 3.05) * e, p.y + (v * d - u * 3.05) * e, (p.z || 0) + h * e, u, v]; };
  const caño = w => { const [l, h] = window.ARSENAL.boca(w.id); if (C.cam.fp) return window.PRIMERA.boca(4 + l, 7.4 + h + (w.id === 'minigun' ? -1.6 : 0)); return punta(C.player, 4 + l, 7.4 + h + (w.id === 'minigun' ? -1.6 : 0)); };
  function fogonazo(w, a) {
    if (w.retro) X.temblor(w.retro); if (!scene) return; const [x, y, z, u, v] = caño(w), b = w.boca || 1, n = MOVIL ? 2 : 4, e = C.cam.fp ? 0.3 : 1; // e: desde los ojos el fogonazo se ve de muy cerca
    for (let i = 0; i < n; i++) { const q = rnd(20, 90) * b, d = rnd(-0.35, 0.35); p3('fuego', x, y, z, Math.cos(a + d) * q + (C.player.vx || 0), Math.sin(a + d) * q + (C.player.vy || 0), rnd(-8, 12), rnd(0.05, 0.11), rnd(1, 2) * b * e); }
    if (b > 1.1 && Math.random() < 0.6) p3('humo', x + u * 3, y + v * 3, z, u * 18, v * 18, rnd(3, 9), rnd(0.3, 0.6), rnd(1, 1.8) * b * e, '#b8b4ac');
    if (!w.sinVaina && (!MOVIL || Math.random() < 0.4)) p3('cascote', C.player.x + u * 5 + v * (e < 1 ? -2.4 : 3.4), C.player.y + v * 5 - u * (e < 1 ? -2.4 : 3.4), z, (v * rnd(18, 38) - u * 8) * (e < 1 ? -1 : 1), (-u * rnd(18, 38) - v * 8) * (e < 1 ? -1 : 1), e < 1 ? rnd(4, 12) : rnd(25, 45), rnd(0.8, 1.6), (w.pellets > 1 ? 0.75 : 0.5) * (e < 1 ? 0.3 : 1), w.pellets > 1 ? '#c8402e' : '#d8b24a');
    const l = luces.find(l => l.boca); if (l) { l.x = x; l.y = y; l.z = z; l.t = l.max; l.b = b; } else luces.push({ x, y, z, t: 0.05, max: 0.05, r: 90, boca: true, b });
  }
  // la minigun: los caños toman velocidad mientras se aprieta y la van perdiendo al soltar
  let vueltas = 0, rodar = 0, pide = false;
  function arrancar(w) { pide = true; return vueltas >= 1; }
  function girar(dt) { const w = C.WEAPONS[C.player.weapon]; vueltas = w.arranca && pide ? Math.min(1, vueltas + dt / w.arranca) : Math.max(0, vueltas - dt * 1.4); pide = false; if (vueltas > 0) { rodar += vueltas * dt * 34; if (!C.player.car && (zumbido -= dt) <= 0) { zumbido = 0.05; C.sfx.burst(0.07, 0.07 * vueltas, 500 + 1300 * vueltas); } } }
  let zumbido = 0;
  // ---------------------------------------------------------------- lanzallamas: un chorro que llega a unos 45 metros, lo frenan las paredes y deja el piso prendido
  let chorro = 0, delitoT = -9;
  function llama(a) {
    const P = C.player, [x, y, z] = caño(C.WEAPONS[P.weapon]), alto = C.enAlto(P), z0 = P.z || 0; let largo = 100;
    for (let d = 4; d < 100; d += 4) if (!alto && C.solidPx(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d)) { largo = d; break; }
    for (let i = 0; i < (MOVIL ? 2 : 4); i++) { const b = a + rnd(-0.13, 0.13), v = rnd(260, 330) * Math.min(1, (largo + 14) / 100); p3('fuego', x, y, z, Math.cos(b) * v, Math.sin(b) * v, rnd(-14, 6), rnd(0.42, 0.75), rnd(2.4, 5)); }
    if (Math.random() < 0.25) p3('humo', x + Math.cos(a) * largo * 0.8, y + Math.sin(a) * largo * 0.8, z + 6, rnd(-8, 8), rnd(-8, 8), rnd(14, 28), rnd(0.6, 1.2), rnd(2, 4), '#3a3638');
    if (!scene) for (let d = 10; d < largo; d += 14) X.parts.push({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.2, max: 0.25, kind: 'fire', size: 3 });
    const l = luces.find(l => l.llama); if (l) { l.t = l.max; l.x = P.x + Math.cos(a) * largo * 0.5; l.y = P.y + Math.sin(a) * largo * 0.5; } else luces.push({ x, y, z, t: 0.12, max: 0.12, r: 170, llama: true });
    const adentro = (o, m) => { const dx = o.x - P.x, dy = o.y - P.y, d = Math.hypot(dx, dy); return d < largo + m && Math.abs((o.z || 0) - z0) < 10 && (d < 12 || Math.abs(angDif(Math.atan2(dy, dx), a)) < 0.2 + m / Math.max(d, 1)); };
    for (const p of C.peds) if (!p.dead && !p.mission && adentro(p, 3)) { if (!C.poli.frena(p, { x: p.x, y: p.y, dmg: 9, owner: 'player' })) { C.killPed(p, true); for (let i = 0; i < 8; i++) p3('fuego', p.x, p.y, 4 + z0, rnd(-14, 14), rnd(-14, 14), rnd(8, 30), rnd(0.4, 0.9), rnd(1.6, 3)); } }
    for (const c of C.cars) if (!c.wreck && c !== P.car && adentro(c, c.w / 2)) { c.culpa = X.simT; C.damageCar(c, 2.2); if (c.cop && X.simT - delitoT > 1) { delitoT = X.simT; C.crime(0.4, 'tiroteo'); } }
    const fx = P.x + Math.cos(a) * largo, fy = P.y + Math.sin(a) * largo; if (largo < 100 && D()) D().bala(fx, fy, 7);
    if (--chorro <= 0) { chorro = 6; const q = Math.max(16, largo - 10), gx = P.x + Math.cos(a) * q, gy = P.y + Math.sin(a) * q, f = fuegos.find(f => f.chico && Math.hypot(f.x - gx, f.y - gy) < 14); if (f) f.t = Math.max(f.t, 3); else if (!alto && C.tileAtPx(gx, gy) !== C.T.WATER) { fuegos.push({ mio: true, chico: true, x: gx, y: gy, z: 0, t: 3.4, max: 3.4, r: 11, q: 0.2 }); X.scorch(gx, gy); if (fuegos.length > 16) fuegos.splice(fuegos.findIndex(f => f.chico), 1); } }
  }
  // ---------------------------------------------------------------- machete: un tajo hacia adelante
  function filo(a) {
    const P = C.player, z0 = P.z || 0; let dio = false; const toca = (o, r) => { const d = Math.hypot(o.x - P.x, o.y - P.y); return d < r && Math.abs((o.z || 0) - z0) < 8 && (d < 6 || Math.abs(angDif(Math.atan2(o.y - P.y, o.x - P.x), a)) < 1.1); };
    for (const p of C.peds) if (!p.dead && !p.mission && toca(p, 17)) { dio = true; if (!C.poli.frena(p, { x: p.x, y: p.y, dmg: 60, owner: 'player' })) C.killPed(p, true); }
    const hx = P.x + Math.cos(a) * 13, hy = P.y + Math.sin(a) * 13, c = autoEn(hx, hy, z0 + 5); if (c && !c.wreck) { dio = true; c.culpa = X.simT; C.damageCar(c, 9); for (let i = 0; i < 6; i++) p3('chispa', hx, hy, 6, rnd(-50, 50), rnd(-50, 50), rnd(20, 70), 0.3, 0.6); }
    if (D() && C.solidPx(hx, hy)) D().bala(hx, hy, 30); if (dio) C.sfx.blip(150, 0.06, 0.12);
  }
  // charco de fuego de la molotov
  function prender(x, y, z, mio = true) {
    fuegos.push({ mio, x, y, z, t: 9, max: 9, r: 21, q: 0 }); X.scorch(x, y); X.sfxAt(x, y, v => { C.sfx.burst(0.5, 0.4 * v, 2600); C.sfx.burst(0.9, 0.3 * v, 700); }); if (mio) C.crime(0.6, 'danios');
    for (let i = 0; i < 24; i++) { const a = rnd(0, 6.28), v = rnd(15, 70); p3('fuego', x, y, z + 2, Math.cos(a) * v, Math.sin(a) * v, rnd(5, 40), rnd(0.4, 0.8), rnd(2.5, 5)); }
  }
  function arder(f, dt) {
    f.t -= dt; const r = f.r * Math.min(1, f.t / 2, (f.max - f.t) * 4 + 0.3), n = MOVIL ? 1 : 2, P = C.player;
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), q = Math.sqrt(Math.random()) * r, x = f.x + Math.cos(a) * q, y = f.y + Math.sin(a) * q; p3('fuego', x, y, f.z + 1.5, rnd(-4, 4), rnd(-4, 4), rnd(14, 34), rnd(0.35, 0.7), rnd(2, 4.4)); if (Math.random() < 0.12) p3('humo', x, y, f.z + 12, rnd(-4, 4), rnd(-4, 4), rnd(12, 24), rnd(0.8, 1.6), rnd(2, 4), '#3a3638'); if (!scene) X.parts.push({ x, y, vx: 0, vy: -12, life: 0.4, max: 0.4, kind: 'fire', size: 2 }); }
    f.q -= dt; if (f.q > 0) return; f.q = 0.25;
    for (const p of C.peds) if (!p.dead && !p.mission && Math.hypot(p.x - f.x, p.y - f.y) < r && Math.abs((p.z || 0) - f.z) < 10 && !(p.resiste && C.poli.frena(p, { x: p.x, y: p.y, dmg: 8, owner: 'fuego' }))) C.killPed(p, f.mio);
    for (const c of C.cars) if (!c.wreck && Math.hypot(c.x - f.x, c.y - f.y) < r + c.w / 2 && Math.abs((c.z || 0) - f.z) < 10) { if (f.mio) c.culpa = X.simT; C.damageCar(c, 6); }
    if (!P.car && !P.bus && !P.dead && Math.hypot(P.x - f.x, P.y - f.y) < r && Math.abs((P.z || 0) - f.z) < 10) X.herir(5);
  }
  function paso(dt) {
    for (let i = tiros.length - 1; i >= 0; i--) { const m = tiros[i]; if (m.tipo === 'misil') misil(m, dt); else lanzada(m, dt); m.vida -= dt; if (m.vida <= 0) tiros.splice(tiros.indexOf(m), 1); }
    for (let i = fuegos.length - 1; i >= 0; i--) { arder(fuegos[i], dt); if (fuegos[i].t <= 0) fuegos.splice(i, 1); }
    girar(dt); C.player.dosManos = !!C.WEAPONS[C.player.weapon].dos; moverP(dt);
  }

  // ---------------------------------------------------------------- dibujo
  const color = h => COL[h] || (COL[h] = new T.Color(h)); let mT, qT, vA, vB, cA, eu;
  const modelos = { misil: [], granada: [], molotov: [], cuarenta: [], dinamita: [] }; let trazas = null;
  function build3d(A) {
    scene = A.scene; mT = new T.Matrix4(); qT = new T.Quaternion(); vA = new T.Vector3(); vB = new T.Vector3(); cA = new T.Color(); eu = new T.Euler();
    const inst = (geo, mat, n, sombra) => { const m = new T.InstancedMesh(geo, mat, n); m.setColorAt(0, new T.Color(1, 1, 1)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.castShadow = sombra; m.visible = false; scene.add(m); return m; };
    const bola = new T.IcosahedronGeometry(1, 1); bola.computeVertexNormals(); // facetada, como las copas de los árboles
    opaca = inst(bola, new T.MeshLambertMaterial(), MAXP, false); brilla = inst(bola, new T.MeshBasicMaterial(), MAXP, false); cubos = inst(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), MAXP, true); trazas = inst(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.9 }), 160, false);
  }
  function armar(tipo) {
    const g = new T.Group(), L = (geo, c, x, y, z) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, cil = (a, b, l) => { const q = new T.CylinderGeometry(a, b, l, 10); q.rotateZ(-Math.PI / 2); return q; };
    if (tipo === 'misil') { L(cil(1, 1, 8), 0x4f5d3a, 0, 0, 0); L(cil(0, 1.5, 3), 0xc8402e, 5.4, 0, 0); L(cil(1.5, 1.5, 1), 0xd8c060, 3.6, 0, 0); for (const k of [0, 1]) L(new T.BoxGeometry(2.4, k ? 0.3 : 4.6, k ? 4.6 : 0.3), 0x2e3626, -3.4, 0, 0); }
    else if (tipo === 'cuarenta') { L(cil(1.1, 1.1, 2), 0xd8b24a, -0.6, 0, 0); L(cil(0.5, 1.1, 1.4), 0x4f5d3a, 1.1, 0, 0); }
    else if (tipo === 'dinamita') { for (const [y, z] of [[0.5, 0], [-0.5, 0], [0, 0.85]]) L(cil(0.5, 0.5, 4.4), 0xc8402e, 0, y, z); L(new T.BoxGeometry(0.8, 2.1, 2), 0x1b1c20, 0, 0, 0.3); L(cil(0.15, 0.15, 1.6), 0xe8e0c8, 2.9, 0, 0.3); }
    else if (tipo === 'granada') { L(new T.IcosahedronGeometry(1.5, 1), 0x46573a, 0, 0, 0); L(cil(0.5, 0.5, 1.2), 0xb8b8a8, 1.7, 0, 0); }
    else { L(cil(1.1, 1.1, 3), 0x3f7a4a, 0, 0, 0); L(cil(0.45, 0.45, 2), 0x3f7a4a, 2.3, 0, 0); L(new T.BoxGeometry(1.2, 1, 1), 0xf0e4c8, 3.6, 0, 0); }
    scene.add(g); return g;
  }
  function frame(XF) {
    if (!scene) return; if (D()) D().dibujar(XF);
    const us = { misil: 0, granada: 0, molotov: 0, cuarenta: 0, dinamita: 0 };
    for (const m of tiros) { const l = modelos[m.tipo], g = l[us[m.tipo]] || (l.push(armar(m.tipo)), l[us[m.tipo]]); us[m.tipo]++; g.visible = true; g.position.set(m.x, -m.y, m.z);
      if (m.tipo === 'misil') { vA.set(Math.cos(m.a) * Math.cos(m.inc), -Math.sin(m.a) * Math.cos(m.inc), Math.sin(m.inc)); g.quaternion.setFromUnitVectors(vB.set(1, 0, 0), vA); XF.halo(m.x, m.y, m.z, 12, color('#ffb060'), 0.9); XF.addLight(m.x, m.y, 0, 90, 1.6, 0.9, 0.4, 0, 1, 0, 1, m.z); } else if (m.tipo === 'cuarenta') g.quaternion.setFromUnitVectors(vB.set(1, 0, 0), vA.set(m.vx, -m.vy, m.vz).normalize()); else g.rotation.set(0.4, m.giro, m.giro * 0.7); }
    for (const t in modelos) for (let i = us[t]; i < modelos[t].length; i++) modelos[t][i].visible = false;
    let a = 0, b = 0, c = 0;
    for (const p of PS) {
      const f = p.vida / p.max, luz = p.tipo === 'fuego' || p.tipo === 'chispa', cub = p.tipo === 'cascote' || p.tipo === 'papel'; let s = p.tam;
      if (p.tipo === 'humo') s *= Math.min(1, (1 - f) * 5 + 0.35) * (f < 0.45 ? f / 0.45 : 1) * (1.5 - f * 0.5); else if (p.tipo === 'fuego') s *= f < 0.6 ? f / 0.6 : 1; else if (p.tipo === 'agua') s *= p.max < 1 ? f : 1; else if (f < 0.2) s *= f * 5;
      if (s < 0.05) continue; const m = luz ? brilla : cub ? cubos : opaca, i = luz ? b++ : cub ? c++ : a++;
      qT.setFromEuler(eu.set(p.g + (cub ? p.vida * 7 : 0), p.g * 2, p.g)); vB.set(s, s, s); if (p.tipo === 'agua') { const v = clamp(Math.abs(p.vz) / 60, 1, 2); qT.identity(); vB.set(s * 0.8, s * 0.8, s * v); }
      if (p.tipo === 'papel') vB.set(s, s * 1.3, 0.12);
      mT.compose(vA.set(p.x, -p.y, p.z), qT, vB); m.setMatrixAt(i, mT); m.setColorAt(i, cA.copy(color(luz ? FUEGO[Math.min(4, Math.floor((1 - f) * (p.tipo === 'chispa' ? 3 : 5)))] : p.col)));
    }
    for (const [m, n] of [[opaca, a], [brilla, b], [cubos, c]]) { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    // la estela de cada bala
    const Z0 = C.cam.fp; let nt = 0; for (const b of X.balas) {
      if (nt >= 160) break; const v = Math.hypot(b.vx, b.vy) || 1, g = b.traza || 1, ux = b.vx / v, uy = b.vy / v, l = 5 + v * 0.012 * g, M = b.caño;
      let x1 = b.x, y1 = b.y, dz = 0, z1 = b.z !== undefined ? b.z : ((b.owner === 'player' ? C.player.z : b.owner && b.owner.z) || 0) + 7.8, x0 = x1 - ux * l, y0 = y1 - uy * l;
      if (M) { // sale de la punta del caño y a los 90 px ya va por donde corre la bala; nunca se dibuja por detrás de la punta
        if (!b.sale) { const d = (b.x - M[0]) * ux + (b.y - M[1]) * uy; b.sale = [b.x - ux * d, b.y - uy * d]; } // el punto de su recorrido que queda a la altura del caño
        const S = b.sale, d = (b.x - S[0]) * ux + (b.y - S[1]) * uy; if (d <= 0.5) continue;
        const en = q => { const k = Math.max(0, 1 - q / 90); return [S[0] + ux * q + (M[0] - S[0]) * k, S[1] + uy * q + (M[1] - S[1]) * k]; }; [x1, y1] = en(d); [x0, y0] = en(Math.max(0, d - l)); if (b.vz === undefined) z1 = M[2];
        else { const t = b.vz / v, al = q => b.z - t * (d - q) + (M[2] - (b.z - t * d)) * Math.max(0, 1 - q / 90); z1 = al(d); dz = z1 - al(Math.max(0, d - l)); } // con altura: la bala sube o baja
      }
      vA.set(x1 - x0, y0 - y1, dz); const L = vA.length(); qT.setFromUnitVectors(vB.set(1, 0, 0), vA.multiplyScalar(1 / L)); mT.compose(vA.set((x0 + x1) / 2, -(y0 + y1) / 2, z1 - dz / 2), qT, vB.set(L, (Z0 ? 0.12 : 0.35) * Math.sqrt(g), (Z0 ? 0.12 : 0.35) * Math.sqrt(g))); trazas.setMatrixAt(nt, mT); trazas.setColorAt(nt++, color(b.owner === 'player' ? '#fff0a8' : '#ffb090'));
    }
    trazas.count = nt; trazas.visible = nt > 0; if (nt) { trazas.instanceMatrix.needsUpdate = true; trazas.instanceColor.needsUpdate = true; }
    for (const l of luces) { const k = l.t / l.max;
      if (l.boca) { const w = C.WEAPONS[C.player.weapon]; if (!w.tira) [l.x, l.y, l.z] = caño(w); // va con el arma aunque camine
        XF.addLight(l.x, l.y, 0, l.r, 1.5 * k, 1 * k, 0.45 * k, 0, 1, 0, 1, 62); XF.halo(l.x, l.y, l.z, (C.cam.fp ? 1.8 : 7) * l.b, color('#ffd890'), 0.8 * k); continue; }
      if (l.llama) { XF.addLight(l.x, l.y, 0, l.r, 2.4 * k, 1.2 * k, 0.4 * k, 0, 1, 0, 1, 62); continue; }
      XF.addLight(l.x, l.y, 0, l.r, 3.4 * k, 2.1 * k, 0.9 * k, 0, 1, 0, 1, Math.max(62, l.z)) /* más de 60: ver lightMat, así no se corta en línea recta */; const h = l.r * 0.27; XF.halo(l.x, l.y, Math.max(l.z, h * 0.8), h, color('#ffc070'), k); /* que el piso no corte el halo */ }
    for (const f of fuegos) { const k = Math.min(1, f.t / 2) * (0.85 + Math.random() * 0.25); XF.addLight(f.x, f.y, f.z, f.chico ? 60 : 110, 2.2 * k, 1.1 * k, 0.35 * k, 0, 1, 0, 1, 12); }
  }
  // el arma en la mano: la palma está en (4, 3.05, 7.4), con x hacia adelante. Los modelos están en arsenal.js
  function mano(part, c, barra) {
    const P = C && C.player; if (!P) return false; const w = C.WEAPONS[P.weapon];
    if (w.id === 'machete') { // el tajo: de atrás a la derecha hacia adelante a la izquierda
      const k = P.cool > 0 && P.cool > w.rate - 0.24 ? 1 - (P.cool - w.rate + 0.24) / 0.24 : 1, golpe = k < 1, a = golpe ? 1.5 - k * 2.7 : 0.15, z = golpe ? 0.1 : 0.9, u = Math.cos(a), v = Math.sin(a), q = (r0, r1, g, h, col) => barra(4 + u * r0, 3.05 + v * r0, 7.4 + z * r0, 4 + u * r1, 3.05 + v * r1, 7.4 + z * r1, g, h, c(col));
      q(-0.9, 0.9, 0.7, 0.7, '#7a4a28'); q(0.9, 1.3, 0.9, 1, '#1b1c20'); q(1.3, 7.6, 0.25, 1.1, '#c6ccd2'); if (golpe) for (let i = 1; i < 5; i++) { const b = a + i * 0.16; barra(4 + Math.cos(b) * 5, 3.05 + Math.sin(b) * 5, 7.8, 4 + Math.cos(b) * 8, 3.05 + Math.sin(b) * 8, 7.9, 0.2, 0.2, c('#ffffff')); }
      return true;
    }
    const atras = w.tira ? 0 : -Math.max(0, Math.min(1, P.cool / Math.min(w.rate, 0.25))) * (w.retro ? 1.1 : 0.5); // patea hacia atrás
    const baja = w.id === 'minigun' ? -1.6 : 0;
    window.ARSENAL.dibujar(w.id, part, c, 4 + atras, 3.05, 7.4 + baja, 1, rodar);
    if (w.id === 'lanzallamas') { for (const s of [1, -1]) { part(-2.9, s * 1.35, 6.4, 2.3, 2.3, 5, c(s > 0 ? '#c8402e' : '#a83222')); part(-2.9, s * 1.35, 9.1, 1.2, 1.2, 0.6, c('#c6ccd2')); } barra(-1.8, 1.4, 5, 3, 2.9, 7, 0.4, 0.4, c('#1b1c20')); } // los tubos de la espalda y la manguera
    if (w.id === 'mag') for (let i = 0; i < 6; i++) part(5.2, 3.9 + i * 0.12, 6.6 - i * 0.55, 0.9, 0.35, 0.42, c('#d8b24a')); // la cinta de balas
    return true;
  }
  // las cajas de la calle: el arma, grande y girando, sobre un cajón con su color
  function cajas(D3, vis) {
    const t = performance.now() / 1000, L = C.WEAPONS;
    for (const k of X.pickups) {
      if (k.respawn > 0 || k.type.id === 'vida' || !vis(k.x, k.y)) continue; const z = k.z || 0, c = D3.colOf;
      D3.ent(k.x, k.y, z, 0); D3.part(0, 0, 0.9, 8.6, 6.4, 1.8, c('#3a2c20')); D3.part(0, 0, 2, 9, 6.8, 0.5, c(k.type.col)); D3.part(0, 0, 2.3, 7.6, 5.4, 0.3, c('#1a1c22'));
      D3.ent(k.x, k.y, z, t * 1.3 + k.x); const w = L.find(w => w.id === k.type.id), M = window.ARSENAL.MODELOS[w.id]; if (k.largo === undefined) { let a = 9, b = -9; for (const p of M) { a = Math.min(a, p[0] - p[2] / 2); b = Math.max(b, p[0] + p[2] / 2); } k.largo = b - a; k.medio = (a + b) / 2; }
      const s = clamp(13 / k.largo, 1, 1.9); window.ARSENAL.dibujar(w.id, D3.part, c, -k.medio * s, 0, 8.4 + Math.sin(t * 2.4 + k.y) * 0.8, s, t);
    }
  }
  // las armas están escondidas: patios, fondos y rincones lejos de la calle, a los que se llega caminando
  function esconder() {
    let s = 7331; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, TS = C.TS, MD = C.MD, W = MD.w, H = MD.h, t = C.T, [cx, cy, cw, ch] = MD.centro || [0, 0, W, H], p0 = MD.spawn, puestas = [];
    const libre = (x, y, m) => !C.solidPx(x - m, y - m) && !C.solidPx(x + m, y - m) && !C.solidPx(x - m, y + m) && !C.solidPx(x + m, y + m), pisa = q => q === t.GRASS || q === t.PARK || q === t.SIDE || q === 5 || q === 6 || q === 10 || q === 11 || q === 14;
    const RUMBOS = Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)]), l = window.ARSENAL.ORDEN.filter(id => id !== 'vida').map(id => X.PICK_TYPES.find(q => q.id === id)), CEN = MD.centro ? 130 : 60, TOT = MD.centro ? 210 : 60;
    // se llega a pie desde una calle, sin pasar por el agua
    const llega = (tx, ty) => {
      const visto = new Set([ty * W + tx]), cola = [[tx, ty]];
      for (let i = 0; i < cola.length && i < 5000; i++) {
        const [a, b] = cola[i]; if (C.tileAt(a, b) === t.ROAD) return true;
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = a + u, y = b + v, k = y * W + x; if (visto.has(k)) continue; visto.add(k); const q = C.tileAt(x, y); if ((q === t.ROAD || q === t.MEDIAN || pisa(q)) && libre((x + 0.5) * TS, (y + 0.5) * TS, 4) && libre((x + 0.5 - u / 2) * TS, (y + 0.5 - v / 2) * TS, 4)) cola.push([x, y]); }
      }
      return false;
    };
    for (let i = 0; i < 400000 && puestas.length < TOT; i++) {
      const c = puestas.length < CEN, tx = Math.floor(c ? cx + r() * cw : r() * W), ty = Math.floor(c ? cy + r() * ch : r() * H), q = C.tileAt(tx, ty); if (!pisa(q) || q === t.SIDE) continue;
      const x = (tx + 0.5) * TS, y = (ty + 0.5) * TS; if (Math.hypot(tx - p0[0], ty - p0[1]) < 70 || !libre(x, y, 6) || puestas.some(o => Math.hypot(o[0] - tx, o[1] - ty) < 45)) continue;
      let tapado = 0, calle = false; for (const [u, v] of RUMBOS) for (let d = 1; d < 11; d++) { const X1 = x + u * d * TS, Y1 = y + v * d * TS; if (C.solidPx(X1, Y1)) { tapado++; break; } if (d < 6 && C.tileAtPx(X1, Y1) === t.ROAD) calle = true; }
      if (calle || tapado < 5 || Math.max(techo(x, y + 14), techo(x, y + 28) - 10, techo(x, y + 48) - 24) > 14) continue; // que la cámara la vea desde el sur
      if (X.pickups.some(p => Math.hypot(p.x - x, p.y - y) < 30) || !llega(tx, ty)) continue;
      X.pickups.push({ x, y, type: l[puestas.length % l.length], respawn: 0 }); puestas.push([tx, ty]);
    }
  }
  function boot() {
    C = window.Chipa; X = C.motor; C.hooks.update.push(paso);
    const V = window.VEHICULOS; if (V) (V.escena = V.escena || []).push(cajas);
    for (let i = X.pickups.length - 1; i >= 0; i--) if (C.solidPx(X.pickups[i].x, X.pickups[i].y)) X.pickups.splice(i, 1); // las que quedaron adentro de algo
    esconder();
    // un lanzamisiles en la vereda más cercana a cada torre
    const tipo = X.PICK_TYPES.find(t => t.id === 'misil'); if (!D()) return;
    // la mejor vereda es la que queda cerca, sin un edificio alto en el medio y con la torre a la vista (la cámara mira desde el sur)
    for (const o of D().objetos) {
      if (o.alto < 45) continue; let m = null, mp = Infinity;
      for (let r = 6; r < 40; r++) for (let k = 0; k < 48; k++) {
        const u = Math.cos(k * 0.1309), v = Math.sin(k * 0.1309), x = o.x + u * r * 12, y = o.y + v * r * 12; if (r * 12 + (v < 0 ? 90 : 0) >= mp || C.tileAtPx(x, y) !== C.T.SIDE || C.solidPx(x, y) || X.pickups.some(p => Math.hypot(p.x - x, p.y - y) < 30)) continue;
        let h = 0; for (let q = 3; q < r; q++) h = Math.max(h, techo(o.x + u * q * 12, o.y + v * q * 12)); h = Math.max(h, techo(x, y + 20), techo(x, y + 45) - 15);
        const p = r * 12 + (v < 0 ? 90 : 0) + Math.max(0, h - 15) * 8; if (p < mp) { mp = p; m = [x, y]; }
      }
      if (m) { o.caja = m; X.pickups.push({ x: m[0], y: m[1], type: tipo, respawn: 0 }); }
    }
  }
  window.ARMAS = { caño, punta, build3d, frame, mano, tirar, blanco, fogonazo, arrancar, boom, estallido, polvo, gota, papel, trozo, prender, tiros, get particulas() { return PS.length; } };
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
