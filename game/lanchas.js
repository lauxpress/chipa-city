// CHIPA CITY — el río: lanchas, cruceros, canoas y motos de agua que salen de los muelles, y botes de remo olímpico que salen de Regatas.
// Una lancha es un "auto" más de C.cars con c.agua = true: usa la física de game.js (carPhysics), pero lo sólido es la tierra firme (seco).
// Los modelos se registran en vehiculos.js; render3d.js los dibuja llamando a dibujar(). Las que navegan solas van con c.mode = 'agua'.
//   ↑ acelera (o rema)   ↓ marcha atrás   ← → timón   ENTER junto a la costa o a un muelle: bajar
(function () {
  'use strict';
  const V = window.VEHICULOS, M = V.M, TS = 12, AGUA = 4, PUENTE = 12, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), azar = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), MADERA = '#9a6a3c', TECA = '#c9a878', CREMA = '#ece4d2';
  let C = null;

  // ============================================================ MODELOS
  // casco abierto: est = [x, medio ancho, quilla, borda]; hasta la estación `cub` va el piso a la vista, y de ahí a la proa, cubierta
  function barco(k, est, o) {
    const g = o.borda || 0.7, col = o.color || '#ffffff', m = o.m === undefined ? M.PINTURA : o.m, L = est.length;
    const an = ([x, hw, zq, zb]) => [[x, hw, zb], [x, hw * 0.97, zb - (zb - zq) * 0.42], [x, hw * 0.62, zq + (zb - zq) * 0.14], [x, 0, zq]], esp = p => [p[0], -p[1], p[2]];
    for (let i = 0; i + 1 < L; i++) {
      const A = an(est[i]), B = an(est[i + 1]), [xa, ha, , za] = est[i], [xb, hb, , zb] = est[i + 1];
      for (const e of [p => p, esp]) { for (let j = 0; j < 3; j++) k.cuad(e(A[j]), e(B[j]), e(B[j + 1]), e(A[j + 1]), j === 0 ? (o.franja || col) : col, j === 0 && o.franja ? (o.mFranja === undefined ? 0 : o.mFranja) : m); }
      if (i >= o.cub) { k.cuad([xa, ha, za], [xb, hb, zb], [xb, -hb, zb], [xa, -ha, za], o.cubierta || '#f2f1ea'); continue; }
      const ia = Math.max(0, ha - g), ib = Math.max(0, hb - g);
      for (const e of [p => p, esp]) { k.cuad(e([xa, ha, za]), e([xb, hb, zb]), e([xb, ib, zb]), e([xa, ia, za]), o.canto || '#f6f5ef'); k.cuad(e([xa, ia, za]), e([xb, ib, zb]), e([xb, ib * 0.94, o.piso]), e([xa, ia * 0.94, o.piso]), o.dentro || CREMA); }
      k.cuad([xa, ia * 0.94, o.piso], [xb, ib * 0.94, o.piso], [xb, -ib * 0.94, o.piso], [xa, -ia * 0.94, o.piso], o.fondo || TECA);
      if (i === o.cub - 1) k.cuad([xb, ib, zb], [xb, -ib, zb], [xb, -ib * 0.94, o.piso], [xb, ib * 0.94, o.piso], o.dentro || CREMA);
    }
    const A = an(est[0]); for (let j = 0; j < 3; j++) k.cuad(A[j], A[j + 1], esp(A[j + 1]), esp(A[j]), col, m); // espejo de popa
    k.cuad([est[0][0], est[0][1] - g, est[0][3]], [est[0][0], -est[0][1] + g, est[0][3]], [est[0][0] + 0.1, -est[0][1] + g, o.piso], [est[0][0] + 0.1, est[0][1] - g, o.piso], o.dentro || CREMA);
  }
  const fueraBorda = (k, x, y, e = 1) => { k.pasar([[x - 2.6 * e, [[0.7 * e + y, 3.4], [0.6 * e + y, 5.6 * e], [-0.6 * e + y, 5.6 * e], [-0.7 * e + y, 3.4]]], [x - 0.4, [[1 * e + y, 3.2], [0.8 * e + y, 6 * e], [-0.8 * e + y, 6 * e], [-1 * e + y, 3.2]]]], '#22242a'); k.caja(x - 1.5 * e, y, 4.4, 4.8, 2.4 * e, 2 * e, '#c8202a'); k.caja(x - 1.4 * e, y, -1.4, 3.4, 1 * e, 0.6 * e, '#33363d'); };
  V.tipo('lancha', { w: 12, l: 33, maxv: 238, acc: 150, grip: 1.7, masa: 1.4, giro: 0.8, agua: true, ia: [70, 105], colores: ['#f2f3f1', '#f2f3f1', '#1e3a5a', '#c8303a', '#2a6aa8', '#25262b'], colores2: ['#c8303a', '#1e3a5a', '#2a8a9a', '#e8a020'], puesto: [-3.2, -2, 2.4], nombre: 'la lancha' }, k => {
    barco(k, [[-15, 5, -1, 4], [-6, 5.8, -1, 4.1], [3, 5.6, -1, 4.4], [9, 4, -0.9, 4.8], [13.4, 1.9, -0.3, 5.2], [16.4, 0.1, 1.4, 5.5]], { piso: 1.5, cub: 2, franja: '#ffffff', mFranja: M.PINTURA2 });
    for (const s of [1, -1]) k.vidrio([5, s * 4.2, 4.6], [5.8, 0, 4.8], [3.2, 0, 7.8], [2.6, s * 3.6, 7.4], '#4a7090'); k.tubo([2.5, 3.6, 7.4], [3.2, 0, 7.85], 0.16, V.CROMO, M.METAL, 4); k.tubo([2.5, -3.6, 7.4], [3.2, 0, 7.85], 0.16, V.CROMO, M.METAL, 4);
    k.caja(1.6, -2, 1.5, 4.8, 1.8, 3, '#e8e6de'); k.tubo([0.6, -2, 4.9], [0.4, -2, 5.1], 1, '#22242a', 0, 8); for (const y of [2, -2]) { k.caja(-3.2, y, 1.5, 3, 2.6, 2.8, '#f6f4ec'); k.caja(-4.5, y, 3, 5, 0.8, 2.8, '#f6f4ec'); } k.caja(-12, 0, 1.5, 3.4, 3.4, 8.4, '#f6f4ec'); k.caja(-13.6, 0, 3.4, 4.8, 0.8, 8.4, '#e2ded2');
    fueraBorda(k, -15, 0, 1.15); k.caja(16, 0, 5.5, 5.9, 0.8, 0.5, V.CROMO, M.METAL); k.tubo([9, 2.8, 5.1], [13.6, 1.2, 6.8], 0.14, V.CROMO, M.METAL, 4); k.tubo([9, -2.8, 5.1], [13.6, -1.2, 6.8], 0.14, V.CROMO, M.METAL, 4); k.tubo([13.6, 1.2, 6.8], [13.6, -1.2, 6.8], 0.14, V.CROMO, M.METAL, 4);
  });
  V.tipo('crucero', { w: 17, l: 56, maxv: 158, acc: 74, grip: 1.6, masa: 4.5, giro: 0.5, agua: true, ia: [55, 80], colores: ['#f4f5f3', '#f4f5f3', '#e8e4d8'], colores2: ['#1e3a5a', '#2a6aa8', '#7a2430', '#25262b'], puesto: [-7, -3, 6.6], nombre: 'el crucero' }, k => {
    barco(k, [[-26, 7.4, -1.4, 5.4], [-12, 8.2, -1.4, 5.6], [4, 8, -1.4, 6], [15, 5.8, -1.2, 6.6], [23, 2.6, -0.4, 7.2], [28, 0.1, 2, 7.7]], { piso: 2.4, cub: 1, franja: '#ffffff', mFranja: M.PINTURA2 });
    k.pasar([[-12, [[6.6, 5.6], [6, 9.6], [-6, 9.6], [-6.6, 5.6]]], [8, [[6.2, 6], [5.4, 9.6], [-5.4, 9.6], [-6.2, 6]]], [14.5, [[4.4, 6.5], [3.8, 7.4], [-3.8, 7.4], [-4.4, 6.5]]]], '#f8f8f5'); for (const s of [1, -1]) { for (let i = 0; i < 4; i++) k.vidrio([-10.4 + i * 4.4, s * 6.45, 7], [-6.8 + i * 4.4, s * 6.4, 7], [-6.8 + i * 4.4, s * 6.04, 9], [-10.4 + i * 4.4, s * 6.12, 9], '#1d3148'); k.tubo([12, s * 4.8, 8.6], [25, s * 1.4, 9.4], 0.18, V.CROMO, M.METAL, 4); for (let i = 0; i < 4; i++) k.tubo([12 + i * 4, s * (4.8 - i * 1.05), 6.5], [12 + i * 4, s * (4.8 - i * 1.05), 8.8 + i * 0.18], 0.14, V.CROMO, M.METAL, 4); }
    k.vidrio([14.4, 3.7, 7.5], [14.4, -3.7, 7.5], [8.1, -5.2, 9.6], [8.1, 5.2, 9.6], '#35536f'); k.vidrio([-1, 4.4, 9.7], [-1, -4.4, 9.7], [-3.2, -4, 12.4], [-3.2, 4, 12.4], '#4a7090'); k.caja(-3.4, -3, 9.6, 11.4, 1.4, 3, '#e8e6de'); for (const y of [3, -3]) k.caja(-8.4, y, 9.6, 11.6, 2.4, 3.4, '#f0ead8');
    for (const s of [1, -1]) for (const x of [-10.6, -2.6]) k.tubo([x, s * 5, 9.6], [x, s * 5, 16], 0.24, V.CROMO, M.METAL, 4); k.pasar([[-12, [[5.6, 16], [5, 16.7], [-5, 16.7], [-5.6, 16]]], [-1.6, [[5.6, 16], [5, 16.7], [-5, 16.7], [-5.6, 16]]]], '#ffffff', M.PINTURA2); k.tubo([-9, 0, 16.7], [-10, 0, 20], 0.2, '#d8dade', 0, 4);
    k.caja(-23.6, 0, 2.4, 4.4, 3.4, 11, '#f0ead8'); k.caja(-27.4, 0, 1, 1.6, 3.4, 13, TECA);
  });
  // la canoa del isleño, de madera y con motorcito
  V.tipo('canoa', { w: 7.4, l: 31, maxv: 118, acc: 74, grip: 1.8, masa: 0.6, giro: 0.95, agua: true, ia: [38, 56], colores: ['#3f7a5a', '#2a5f8a', '#b8863c', '#a83a2c', '#e4dcc4'], puesto: [-10.6, 0, 1.9], nombre: 'la canoa' }, k => {
    barco(k, [[-14.6, 2.4, -0.6, 3.2], [-8, 3.3, -0.8, 2.9], [2, 3.4, -0.8, 2.9], [9, 2.2, -0.5, 3.4], [15.4, 0.1, 1, 4.4]], { piso: 1.1, cub: 3, borda: 0.4, canto: '#8a5c32', dentro: '#a8784a', fondo: '#7e5530', cubierta: '#9a6a3c' });
    for (const x of [-10.6, -4, 2.6]) k.caja(x, 0, 2, 2.5, 1.6, 5.8, '#b5824e'); fueraBorda(k, -14.4, 0, 0.72); k.tubo([-14.4, 0, 4.3], [-11.8, 0.6, 4], 0.16, '#22242a', 0, 4); k.caja(-0.8, 0.8, 1.1, 2.6, 2.4, 2, '#e8e8e4'); k.caja(-0.8, 0.8, 2.6, 2.9, 2.6, 2.2, '#c8303a'); k.tubo([-9, -2.4, 2.9], [8, -1.6, 3.2], 0.18, '#c9a878', 0, 4);
  });
  V.tipo('motoagua', { w: 6.4, l: 17, maxv: 262, acc: 225, grip: 2.4, masa: 0.5, giro: 1.15, agua: true, ia: [90, 130], colores: ['#e8641c', '#1f9ac8', '#c8202a', '#5ac83a', '#f0c020'], colores2: ['#25262b', '#f2f3f1'], asiento: [-1.6, 4.4], nombre: 'la moto de agua' }, k => {
    k.pasar([[-8, [[2.6, 0.4], [2.7, 2], [1.4, 2.8], [-1.4, 2.8], [-2.7, 2], [-2.6, 0.4]]], [0, [[3, -0.2], [3.1, 2.1], [1.7, 3], [-1.7, 3], [-3.1, 2.1], [-3, -0.2]]], [5, [[2.2, 0.2], [2.3, 2.7], [1.2, 3.8], [-1.2, 3.8], [-2.3, 2.7], [-2.2, 0.2]]], [8.6, [[0.3, 1.8], [0.3, 3], [0.1, 3.4], [-0.1, 3.4], [-0.3, 3], [-0.3, 1.8]]]], '#ffffff', M.PINTURA2);
    k.pasar([[-0.4, [[1.1, 2.9], [0.7, 4.6], [-0.7, 4.6], [-1.1, 2.9]]], [2.6, [[1.7, 3], [1, 5.6], [-1, 5.6], [-1.7, 3]]], [7.4, [[0.5, 3], [0.3, 3.7], [-0.3, 3.7], [-0.5, 3]]]], '#ffffff', M.PINTURA); k.bloque(-6.4, 0.6, 1.1, 2.8, 4.5, '#1b1b20', 0, 0.35); k.tubo([1.8, 2.2, 6.2], [1.8, -2.2, 6.2], 0.24, '#22242a'); k.tubo([2.4, 0, 5.2], [1.8, 0, 6.2], 0.3, '#22242a');
    for (const s of [1, -1]) k.cuad([-7.6, s * 2.95, 1.2], [4.6, s * 2.75, 1.4], [4.6, s * 2.75, 2], [-7.6, s * 2.95, 1.8], '#ffffff', M.PINTURA);
  });
  // remo olímpico: single, doble, cuatro par y ocho con timonel. Los asientos van de popa a proa; el que marca el ritmo va a popa
  const PASO = 6.8, remo = (id, n, l, maxv, acc, nombre, timonel) => {
    const x0 = -(n - 1) * PASO / 2 + (timonel ? 2 : 0), as = Array.from({ length: n }, (_, i) => x0 + i * PASO), hw = n > 4 ? 1.9 : 1.5, f = l / 2;
    V.tipo(id, { w: 6, l, maxv, acc, grip: 6, masa: 0.3 + n * 0.12, giro: 0.62 - n * 0.03, agua: true, remo: as, uno: timonel, hw, timonel: timonel ? as[0] - 6.6 : null, ia: [maxv * 0.55, maxv * 0.72], colores: ['#f4f5f3', '#7ec8f0', '#f0c84a', '#f4f5f3'], nombre }, k => {
      const a = (timonel ? as[0] - 9 : as[0] - 6), b = as[n - 1] + 4.4; k.pasar([[-f, [[0.12, 1.1], [0.1, 1.5], [-0.1, 1.5], [-0.12, 1.1]]], [a, [[hw * 0.7, 0], [hw, 1.7], [-hw, 1.7], [-hw * 0.7, 0]]], [b, [[hw * 0.7, 0], [hw, 1.7], [-hw, 1.7], [-hw * 0.7, 0]]], [f - 0.8, [[0.12, 1.1], [0.1, 1.6], [-0.1, 1.6], [-0.12, 1.1]]]], '#ffffff', M.PINTURA);
      k.cuad([a + 0.8, hw * 0.72, 1.74], [b - 0.8, hw * 0.72, 1.74], [b - 0.8, -hw * 0.72, 1.74], [a + 0.8, -hw * 0.72, 1.74], '#3a3f48'); for (const s of [1, -1]) k.cuad([a, s * hw, 1.72], [b, s * hw, 1.72], [b, s * hw, 2.2], [a, s * hw, 2.2], '#ffffff', M.PINTURA); k.caja(f - 0.6, 0, 1, 1.8, 0.9, 0.7, '#f4f5f3');
      as.forEach((x, i) => { k.caja(x, 0, 1.75, 2.2, 1.6, 1.8, '#1f2127'); k.caja(x - 4.8, 0, 1.75, 2.9, 0.4, 2, '#c8303a'); for (const s of timonel ? [i % 2 ? 1 : -1] : [1, -1]) { const p = [x - 2.4, s * 4.4, 3]; k.tubo([x - 0.4, s * hw, 1.9], p, 0.16, '#d4d8de', M.METAL, 4); k.tubo([x - 4.2, s * hw, 1.9], p, 0.16, '#d4d8de', M.METAL, 4); } });
    });
  };
  remo('remo1', 1, 44, 92, 120, 'el single'); remo('remo2', 2, 54, 100, 126, 'el doble'); remo('remo4', 4, 70, 112, 132, 'el cuatro'); remo('remo8', 8, 96, 122, 138, 'el ocho con timonel', true);

  // ============================================================ FÍSICA: dónde se puede navegar, y la palada
  const mojado = t => t === AGUA || t === PUENTE;
  function seco(x, y) { return !mojado(C.tileAtPx(x, y)) || C.fijoPx(x, y); }
  function timon(c, dt, inp) {
    const f = V.FICHAS[c.type]; if (!f.remo || !inp) return inp && f.remo ? inp : inp && { ...inp, hb: false };
    // rema mientras se aprieta: el bote avanza a tirones, con el empuje en la pasada
    if (inp.thr || inp.brk) { const p0 = c.palada || 0; c.palada = (p0 + dt * (0.52 + 0.3 * clamp(Math.abs(c.vf) / f.maxv, 0, 1))) % 1; if (c.palada < p0 && C.player.car === c) C.sfx.burst(0.22, 0.05, 1500); }
    else if (c.palada > 0.44) c.palada = Math.min(0.995, c.palada + dt * 0.5);
    return { ...inp, hb: false, thr: inp.thr && c.palada < 0.44 };
  }
  // la orilla más cercana donde se puede hacer pie
  const pisable = (x, y) => !C.solidPx(x, y) && !C.solidPx(x + 3, y) && !C.solidPx(x - 3, y) && !C.solidPx(x, y + 3) && !C.solidPx(x, y - 3) && !mojado(C.tileAtPx(x, y));
  function orilla(c, hasta) {
    const ux = Math.cos(c.a), uy = Math.sin(c.a);
    for (let d = 3; d <= hasta; d += d < 60 ? 4 : 10) { const hl = c.l / 2, hw = c.w / 2 + d, n = Math.ceil(hl / 5); for (let i = -n; i <= n; i++) for (const s of [1, -1]) { const x = c.x + ux * hl * i / n - uy * hw * s, y = c.y + uy * hl * i / n + ux * hw * s; if (pisable(x, y)) return [x, y, d]; }
      for (const s of [1, -1]) for (const w of [-hw, 0, hw]) { const x = c.x + ux * (hl + d) * s - uy * w, y = c.y + uy * (hl + d) * s + ux * w; if (pisable(x, y)) return [x, y, d]; } }
    return null;
  }
  function bajar(c) {
    const P = C.player, fuego = c.burn > 0; if (Math.hypot(c.vx, c.vy) > 75 && !fuego) { C.showMsg('AFLOJÁ PARA BAJAR', 1); return; }
    const q = orilla(c, fuego ? 1500 : 36); if (!q) { C.showMsg('ACERCATE A LA COSTA O A UN MUELLE PARA BAJAR', 1.8); return; }
    if (q[2] > 36) C.showMsg('TE TIRASTE AL AGUA Y LLEGASTE NADANDO', 2.4); P.x = q[0]; P.y = q[1]; P.car = null; P.z = 0; c.mode = 'phys'; c.puestoT = 40; C.sfx.engine(false, 0, false); C.sfx.burst(0.3, 0.12, 1200);
  }

  // ============================================================ AMARRAS: las lanchas de los muelles
  // Todas se dibujan; cuando el jugador anda cerca, las que se alcanzan a pie pasan a ser lanchas de verdad.
  const amarras = [], HILO = [];
  const cabe = (x, y, a, l, w, m = 0) => { const ux = Math.cos(a), uy = Math.sin(a), hl = l / 2 + m, hw = w / 2 + m, n = Math.ceil(hl / 5); for (let i = -n; i <= n; i++) for (const s of [-1, 0, 1]) if (seco(x + ux * hl * i / n - uy * hw * s, y + uy * hl * i / n + ux * hw * s)) return false; return true; };
  const ficha = (x, y, a, type, i) => ({ x, y, a, type, i, l: V.FICHAS[type].l, w: V.FICHAS[type].w, color: V.FICHAS[type].colores[Math.floor(azar(i, 3) * V.FICHAS[type].colores.length)], color2: (V.FICHAS[type].colores2 || ['#e9eaea'])[Math.floor(azar(i, 4) * (V.FICHAS[type].colores2 || [1]).length)], car: null, ida: 0 });
  const encima = (q, l) => l.some(o => { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d > (o.l + q.l) / 2 + 3) return false; const p = (A, B) => { const n = Math.ceil(A.l / 6); for (let i = -n; i <= n; i++) { const t = A.l / 2 * i / n, dx = A.x + Math.cos(A.a) * t - B.x, dy = A.y + Math.sin(A.a) * t - B.y; if (Math.abs(dx * Math.cos(B.a) + dy * Math.sin(B.a)) < B.l / 2 + 2 && Math.abs(-dx * Math.sin(B.a) + dy * Math.cos(B.a)) < (A.w + B.w) / 2 + 1) return true; } return false; }; return p(q, o) || p(o, q); });
  function armarAmarras() {
    (C.MD.props.boats || []).forEach(([tx, ty, a, lm], i) => {
      const x = (tx + 0.5) * TS, y = (ty + 0.5) * TS, t = C.tileAtPx(x, y), agua = mojado(t), k = azar(i, 1); if (t === 6) return; // arriba de un muelle, no
      const type = lm > 8.5 ? 'crucero' : lm < 5.8 ? (k < 0.6 ? 'canoa' : 'motoagua') : k < 0.68 ? 'lancha' : k < 0.86 ? 'canoa' : 'motoagua';
      const q = ficha(x, y, a, type, i); q.agua = agua; if (encima(q, amarras)) { Object.assign(q, ficha(x, y, a, 'canoa', i), { agua }); if (encima(q, amarras)) { Object.assign(q, ficha(x, y, a, 'motoagua', i), { agua }); if (encima(q, amarras)) return; } }
      q.apta = agua && cabe(x, y, a, q.l * 0.86, q.w * 0.7) && !!orilla(q, 28) && !!salida(q); amarras.push(q);
    });
  }
  // busca lugar en el agua, pegado a la costa, lo más cerca posible de (x, y) y con salida despejada por la proa. rumbo: el que se prueba primero
  function atracar(x, y, type, hasta = 700, i = 0, rumbo = 0) {
    const f = V.FICHAS[type]; for (let r = 0; r < hasta; r += 10) for (let k = 0, n = Math.max(1, Math.round(r / 7)); k < n; k++) { const t = k / n * 6.2832, px = x + Math.cos(t) * r, py = y + Math.sin(t) * r; if (seco(px, py)) continue;
      for (let j = 0; j < (rumbo ? 1 : 24); j++) { const a = rumbo + j * Math.PI / 12; if (![0, 50, 100, 150, 200].every(s => cabe(px + Math.cos(a) * s, py + Math.sin(a) * s, a, f.l, f.w, f.remo ? 6 : 2))) continue; const q = ficha(px, py, a, type, i); if (encima({ ...q, w: q.w + (f.remo ? 14 : 4) }, amarras) || !orilla(q, 26) || !salida(q)) continue; q.agua = q.apta = true; return q; } }
    return null;
  }

  // ============================================================ RUTAS: por dónde se sale al río abierto
  // Grilla gruesa del agua alrededor de un embarcadero, con preferencia por lo hondo (lejos de la costa)
  const CEL = 24, RN = 260, mapas = new Map();
  function carta(x, y) {
    const k = Math.round(x / 1500) + ',' + Math.round(y / 1500); let m = mapas.get(k); if (m) return m; const x0 = Math.round(x / 1500) * 1500 - RN * CEL / 2, y0 = Math.round(y / 1500) * 1500 - RN * CEL / 2, d = new Uint8Array(RN * RN);
    for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const px = x0 + (i + 0.5) * CEL, py = y0 + (j + 0.5) * CEL; d[j * RN + i] = seco(px, py) || seco(px - 9, py) || seco(px + 9, py) || seco(px, py - 9) || seco(px, py + 9) ? 0 : 1; }
    const cola = []; for (let j = 0; j < RN * RN; j++) if (!d[j]) cola.push(j); const dist = new Uint8Array(RN * RN).fill(255); for (const j of cola) dist[j] = 0; // distancia a tierra, en celdas
    for (let h = 0; h < cola.length; h++) { const c = cola[h], i = c % RN, j = (c - i) / RN, v = dist[c] + 1; if (v > 12) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= RN || J >= RN) continue; const n = J * RN + I; if (dist[n] > v) { dist[n] = v; cola.push(n); } } }
    mapas.set(k, m = { x0, y0, dist, desde: new Map() }); return m;
  }
  const celda = (m, x, y) => { let b = -1, bd = 1e9; const ci = Math.floor((x - m.x0) / CEL), cj = Math.floor((y - m.y0) / CEL); for (let j = cj - 4; j <= cj + 4; j++) for (let i = ci - 4; i <= ci + 4; i++) if (i >= 0 && j >= 0 && i < RN && j < RN && m.dist[j * RN + i] > 0) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; b = j * RN + i; } } return b; };
  function arbol(m, c) { // caminos desde c a toda el agua conectada
    let t = m.desde.get(c); if (t) return t; const prev = new Int32Array(RN * RN).fill(-1), cos = new Float32Array(RN * RN).fill(1e9), cub = [[c]]; cos[c] = 0; prev[c] = c; const fin = [];
    for (let q = 0; q < cub.length && q < 6000; q++) for (const u of cub[q] || []) { if (Math.round(cos[u]) !== q) continue; fin.push(u); const i = u % RN, j = (u - i) / RN;
      for (const [a, b, l] of [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [-1, 1, 3], [1, -1, 3], [-1, -1, 3]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= RN || J >= RN) continue; const n = J * RN + I, d = m.dist[n]; if (!d || a && b && (!m.dist[j * RN + I] || !m.dist[J * RN + i])) continue; const v = cos[u] + l + (d < 5 ? (5 - d) * 2 : 0); if (v < cos[n]) { cos[n] = v; prev[n] = u; (cub[v] = cub[v] || []).push(n); } } }
    m.desde.set(c, t = { prev, cos, fin }); return t;
  }
  const PT = (m, c) => [m.x0 + (c % RN + 0.5) * CEL, m.y0 + (Math.floor(c / RN) + 0.5) * CEL];
  function salida(q) { const m = carta(q.x, q.y), c = celda(m, q.x, q.y); if (c < 0) return false; if (m.dist[c] > 6) return true; const t = m.abierto || (m.abierto = (() => { let b = -1; for (let i = 0; i < RN * RN; i++) if (m.dist[i] >= 9 && m.dist[i] < 200 || m.dist[i] === 255) { b = i; break; } return b < 0 ? { cos: new Float32Array(RN * RN).fill(1e9) } : arbol(m, b); })()); return t.cos[c] < 1e9; }
  // vuelta: sale, llega a dos puntos del río y vuelve corrido hacia un costado
  function vuelta(sx, sy, min, max) {
    const m = carta(sx, sy), c = celda(m, sx, sy); if (c < 0) return null; const t = arbol(m, c), l = t.fin.filter(n => { const [x, y] = PT(m, n), d = Math.hypot(x - sx, y - sy); return m.dist[n] >= 5 && d > min && d < max; }); if (!l.length) return null;
    const cam = fin => { const p = []; for (let n = fin; n !== c; n = t.prev[n]) p.push(PT(m, n)); p.push([sx, sy]); return p.reverse(); }, ida = cam(l[Math.floor(Math.random() * l.length)]);
    const suave = p => { const r = []; for (let i = 0; i < p.length; i++) { let x = 0, y = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(p.length - 1, i + 3); j++) { x += p[j][0]; y += p[j][1]; n++; } r.push(i < 2 || seco(x / n, y / n) ? p[i] : [x / n, y / n]); } return r; };
    const s = suave(ida), n = s.length, lado = Math.random() < 0.5 ? 1 : -1, r = [];
    for (let i = n - 1; i > 1; i--) { const a = s[i - 1], b = s[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 70 * lado * Math.min(1, (i - 1) / 8), x = b[0] - (b[1] - a[1]) / d * w, y = b[1] + (b[0] - a[0]) / d * w; r.push(seco(x, y) || seco(x + 20, y) || seco(x - 20, y) || seco(x, y + 20) || seco(x, y - 20) ? b : [x, y]); }
    return [...s, ...r, [sx, sy]];
  }

  // ============================================================ TRÁNSITO DEL RÍO
  const MUELLES = []; // { x, y, flota: [tipo, …], n, min, max }
  function armarMuelles() {
    const reg = C.ll2px ? N(1866, 1209) : null; armarAmarras();
    const aptas = amarras.filter(q => q.apta), grupos = []; for (const q of aptas) { let g = grupos.find(g => Math.hypot(g.x - q.x, g.y - q.y) < 700); if (!g) grupos.push(g = { x: q.x, y: q.y, l: [] }); g.l.push(q); }
    for (const g of grupos) MUELLES.push({ x: g.l[0].x, y: g.l[0].y, l: g.l, flota: ['lancha', 'lancha', 'canoa', 'crucero', 'motoagua', 'lancha'], n: g.l.length > 5 ? 4 : 2, min: 700, max: 2300, nombre: 'Lanchas' });
    // Regatas: los botes de remo, en la bajada
    const botes = []; ['remo8', 'remo4', 'remo2', 'remo1', 'remo1'].forEach((t, i) => { const q = botes[0] && atracar(reg[0], reg[1], t, 260, 100 + i, botes[0].a) || atracar(reg[0], reg[1], t, 700, 100 + i); if (q) { amarras.push(q); botes.push(q); } });
    if (botes.length) MUELLES.push({ x: botes[0].x, y: botes[0].y, l: botes, flota: ['remo8', 'remo1', 'remo4', 'remo2'], n: 3, min: 600, max: 1900, nombre: 'Remo de Regatas' });
    for (const m of MUELLES) C.icons.push({ x: m.x, y: m.y, color: m.nombre === 'Lanchas' ? '#2a8ac8' : '#7ec8f0', ch: '⚓', name: m.nombre });
  }
  const N = (x, y) => { const D = C.MD.despl || [0, 0]; return [(x + D[0] + 0.5) * TS, (y + D[1] - 909 + 0.5) * TS]; }; // de tiles del mapa ampliado a px
  const lejos = (o, r) => Math.hypot(o.x - C.cam.x, o.y - C.cam.y) > r;
  function visible(x, y, m) { const v = 620 / C.cam.zoom + m; return Math.abs(x - C.cam.x) < v && Math.abs(y - C.cam.y) < v; }
  function largar(m) {
    const type = m.flota[(m.i = (m.i || 0) + 1) % m.flota.length], f = V.FICHAS[type]; let l = null; const q = m.l[Math.floor(Math.random() * m.l.length)]; l = vuelta(q.x, q.y, m.min, m.max); if (!l) return;
    // si el muelle no se ve, sale de ahí; si se está mirando, aparece ya navegando fuera de cuadro
    let i = 0; if (visible(q.x, q.y, 60) || Math.random() < 0.6) { const o = l.map((p, k) => k).filter(k => k > 3 && k < l.length - 6 && !visible(l[k][0], l[k][1], 120)); if (!o.length) return; i = o[Math.floor(Math.random() * o.length)]; } else i = Math.min(3, l.length - 2);
    const [x, y] = l[i], [x2, y2] = l[i + 1], a = Math.atan2(y2 - y, x2 - x); if (!cabe(x, y, a, f.l, f.w) || C.cars.some(o => Math.hypot(o.x - x, o.y - y) < (o.l + f.l) / 2 + 20)) return;
    const c = C.makeCar(x, y, a, { type, mode: 'agua', npc: true }); c.agua = true; c.ruta = l; c.ri = i + 1; c.crucero = rand(...f.ia); c.spd = c.crucero * 0.6; c.muelle = m; c.palada = Math.random();
  }
  function navegar(c, dt) {
    const f = V.FICHAS[c.type], L = c.ruta; let p = L[c.ri]; const paso = 34 + c.l * 0.4;
    while (p && Math.hypot(p[0] - c.x, p[1] - c.y) < paso && c.ri < L.length) p = L[++c.ri]; if (p && c.ri > L.length - 5 && c.stuck > 1.5) p = null; // llegó y el lugar está ocupado: queda ahí
    if (!p) { c.mode = 'phys'; c.puestoT = 6; c.npc = false; c.vx = Math.cos(c.a) * c.spd; c.vy = Math.sin(c.a) * c.spd; return; }
    const d = dif(Math.atan2(p[1] - c.y, p[0] - c.x), c.a), cerca = Math.min(c.ri, L.length - c.ri); let v = c.crucero * (cerca < 7 ? 0.45 + cerca * 0.08 : 1) * (Math.abs(d) > 0.6 ? 0.5 : 1);
    const ux = Math.cos(c.a), uy = Math.sin(c.a), hay = o => { const dx = o.x - c.x, dy = o.y - c.y, s = dx * ux + dy * uy, t = -dx * uy + dy * ux; return s > 0 && s < 70 + c.spd + (o.l || 0) / 2 && Math.abs(t) < (c.w + (o.w || 6)) / 2 + 12 ? s - (c.l + (o.l || 0)) / 2 : 1e9; };
    let esq = 0; for (const o of C.cars) if (o !== c && o.agua && !o.wreck) { const g = hay(o); if (g < 1e9) { esq = 0.5; if (g < 22) v = Math.min(v, 10); } }
    if (f.remo) { c.palada = (c.palada + dt * (0.34 + 0.32 * c.spd / f.maxv)) % 1; v *= 1 + (c.palada < 0.44 ? 0.16 : -0.12); }
    c.spd += clamp(v - c.spd, -45 * dt, (f.remo ? 40 : 34) * dt); const giro = (f.remo ? 0.5 : 0.95) * f.giro * clamp(c.spd / 30, 0.25, 1), a0 = c.a; c.a += clamp(d + esq, -giro * dt, giro * dt);
    c.vf = c.spd; c.vx = Math.cos(c.a) * c.spd; c.vy = Math.sin(c.a) * c.spd; const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
    if (cabe(nx, ny, c.a, c.l * 0.9, c.w * 0.8)) { c.x = nx; c.y = ny; c.stuck = 0; } else { c.a = a0 + clamp(d, -dt, dt) * 0.5; if (!cabe(c.x, c.y, c.a, c.l * 0.9, c.w * 0.8)) c.a = a0; c.spd = Math.min(c.spd, 14); const q = L[Math.min(c.ri, L.length - 1)], e = Math.hypot(q[0] - c.x, q[1] - c.y) || 1, x = c.x + (q[0] - c.x) / e * 12 * dt, y = c.y + (q[1] - c.y) / e * 12 * dt; if (cabe(x, y, c.a, c.l * 0.8, c.w * 0.5)) { c.x = x; c.y = y; } c.stuck += dt; if (c.stuck > 5 && !visible(c.x, c.y, 80)) c.remove = true; }
  }
  let cada = 0, antes = null;
  function paso(dt) {
    const P = C.player; for (const c of C.cars) if (c.mode === 'agua') { if (c.burn > 0 || c.wreck) c.mode = 'phys'; else navegar(c, dt); }
    if (P.car !== antes) { antes = P.car; if (antes && antes.agua) { const t = C.stick.on; C.showMsg(V.FICHAS[antes.type].remo ? (t ? 'APUNTÁ CON EL JOYSTICK PARA REMAR' : 'MANTENÉ ↑ PARA REMAR · ← → TIMÓN') : (t ? 'JOYSTICK PARA NAVEGAR' : '↑ ACELERA · ↓ MARCHA ATRÁS · ENTER EN LA ORILLA PARA BAJAR'), 3.2); } }
    if ((cada -= dt) > 0) return; cada = 0.5;
    for (const q of amarras) if (q.apta) { const c = q.car; if (c) {
      if (c === P.car || c.wreck || c.hp < 100 || Math.hypot(c.x - q.x, c.y - q.y) > 12) { q.car = null; c.amarra = null; c.puestoT = 40; q.ida = 1; } else if (lejos(q, 1500)) { q.car = null; c.remove = true; }
    } else if (q.ida) { if (lejos(q, 1700)) q.ida = 0; } else if (!lejos(q, 1100)) { if (C.cars.some(o => o.agua && encima(q, [o]))) continue; const n = C.makeCar(q.x, q.y, q.a, { type: q.type, color: q.color, color2: q.color2 }); n.agua = true; n.amarra = q; q.car = n; } }
    for (const c of C.cars) if (c.agua && !c.amarra && c !== P.car) { if (c.mode === 'agua' ? lejos(c, 2300) : (c.puestoT = (c.puestoT || 0) - 0.5) <= 0 && !visible(c.x, c.y, 80) && !c.mission) c.remove = true; }
    for (const m of MUELLES) { if (lejos(m, 2000)) continue; let n = 0; for (const c of C.cars) if (c.muelle === m && c.mode === 'agua') n++; if (n < m.n) largar(m); }
  }

  // ============================================================ DIBUJO
  const PIEL = ['#c98a5c', '#a0673e', '#e0b088', '#8a5a38'], REMERA = ['#7ec8f0', '#7ec8f0', '#f4f5f3'];
  function sentado(D, x, y, z, camisa, piel, gorra) { const c = D.colOf; D.part(x, y, z + 2.2, 1.9, 3, 3.4, c(camisa)); D.part(x + 0.1, y, z + 5.1, 2, 2, 2.2, c(piel)); D.part(x - 0.15, y, z + 6.2, 2.3, 2.3, 0.8, c(gorra)); for (const s of [1, -1]) { D.barra(x + 0.2, y + s * 0.8, z + 0.6, x + 2.8, y + s * 0.9, z + 0.5, 1.1, 1.1, c('#2f3f63')); D.barra(x + 0.2, y + s * 1.7, z + 3.3, x + 2.7, y + s * 0.9, z + 2.4, 0.7, 0.7, c(piel)); } }
  // el remero mira a popa. p: 0 a 0,44 pasada (pala en el agua), después la vuelta con la pala en el aire
  function remeros(D, c, f) {
    const p = c.palada || 0, dr = p < 0.44, t = dr ? p / 0.44 : (p - 0.44) / 0.56, e = 0.5 - 0.5 * Math.cos(Math.PI * t), k = dr ? 1 - e : e, th = -0.62 + 1.5 * k, co = D.colOf; // k = 1: estirado a popa (ataque)
    const zp = dr ? 0.7 : 0.9 + 1.9 * Math.sin(Math.PI * Math.min(1, t * 1.05)), s0 = Math.sin(th), c0 = Math.cos(th);
    f.remo.forEach((x, i) => {
      const cad = x + 0.9 - 2.9 * k, hom = cad + 1.4 - 3 * k, zh = 6.2 - 0.3 * Math.abs(k - 0.5), piel = co(PIEL[(i * 3 + Math.round(c.l)) % 4]), rem = co(REMERA[c.type === 'remo2' ? 2 : 0]), xp = x - 2.4;
      D.barra(cad, 0, 2.4, hom, 0, zh, 2.9, 1.8, rem); D.part(hom - 0.4, 0, zh + 1.5, 1.8, 1.8, 2, piel); D.part(hom - 0.3, 0, zh + 2.6, 2.1, 2.1, 0.7, co(i % 3 ? '#2a1c14' : '#f4f5f3'));
      const rod = (cad + x - 4.8) / 2, zr = 3 + Math.max(0, 2.6 * k); for (const s of [1, -1]) { D.barra(cad, s * 0.7, 2.6, rod, s * 0.75, zr, 1, 1, co('#22345a')); D.barra(rod, s * 0.75, zr, x - 4.6, s * 0.7, 2.5, 0.8, 0.8, piel); }
      for (const s of f.uno ? [i % 2 ? 1 : -1] : [1, -1]) { // remo: del puño, por la chumacera, hasta la pala
        const dentro = f.uno ? 5.2 : 4, fuera = f.uno ? 13.5 : 11, hx = xp - s0 * dentro, hy = s * (4.4 - c0 * dentro), bx = xp + s0 * fuera, by = s * (4.4 + c0 * fuera), zm = 3.4 + (3.2 - zp) * 0.25;
        D.barra(hx, hy, zm, bx, by, zp, 0.34, 0.34, co('#e8e4d8')); D.barra(xp + s0 * (fuera - 0.6), s * (4.4 + c0 * (fuera - 0.6)), zp + 0.05, xp + s0 * (fuera + 3), s * (4.4 + c0 * (fuera + 3)), zp - 0.25, dr ? 0.35 : 1.5, dr ? 1.5 : 0.3, co('#2f8fd0'));
        for (const q of f.uno ? [0.7, -0.7] : [0]) D.barra(hom, f.uno ? q * 1.8 : s * 1.5, zh - 0.7, hx, f.uno ? hy + q : hy, zm, 0.65, 0.65, piel);
      }
    });
    if (f.timonel !== null) { D.part(f.timonel, 0, 4, 1.8, 2.6, 3, co('#f0c84a')); D.part(f.timonel, 0, 6.5, 1.8, 1.8, 2, co(PIEL[0])); D.part(f.timonel, 0, 7.6, 2.1, 2.1, 0.7, co('#c8303a')); }
  }
  function dibujar(D, c, mio, est) {
    const f = V.FICHAS[c.type], t = D.t, ph = c.l * 1.7 + (c.muelle ? c.crucero : c.amarra ? c.amarra.i : 3) * 1.3, v = Math.abs(c.vf || 0), g = !f.remo && !c.wreck ? clamp(v / f.maxv, 0, 1) : 0, ola = c.wreck ? 0 : f.remo ? 0.35 : 1, tri = !c.wreck && (mio && !c.wreck || c.mode === 'agua'), planea = Math.min(1, g * 2.2);
    const z = 0.1 + Math.sin(t * 1.4 + ph) * 0.3 * ola + planea * 0.7 + (g > 0.4 ? Math.sin(t * 11 + ph) * 0.18 : 0) - (c.wreck ? 1.6 : 0);
    D.modelo(c.type, c.x, c.y, z, c.a, Math.sin(t * 0.9 + ph) * 0.018 * ola + planea * (1 - 0.45 * g) * (c.l > 40 ? 0.035 : 0.075) + (c.wreck ? -0.12 : 0), Math.sin(t * 1.1 + ph) * 0.035 * ola * (1 - g * 0.6) + (c.banco || 0) + (c.wreck ? 0.25 : 0), est);
    if (tri) {
      if (f.remo) remeros(D, c, f); else if (f.puesto) { const [x, y, zp] = f.puesto; sentado(D, x, y, zp, mio ? (C.player.spr.o || { shirt: '#30c0e8' }).shirt : c.type === 'canoa' ? '#d8c8a0' : '#f0f0ea', PIEL[Math.round(ph) % 4], c.type === 'canoa' ? '#c9a24a' : '#25262b'); }
      else { const [x, z2] = f.asiento, mz = D.colOf; sentado(D, x, 0, z2, mio ? (C.player.spr.o || { shirt: '#30c0e8' }).shirt : '#e8641c', PIEL[Math.round(ph) % 4], '#25262b'); D.part(x, 0, z2 + 2.3, 2.3, 3.3, 2.4, mz('#f0c020')); }
    }
    // estela: dos bigotes que se abren desde la popa y la espuma del medio
    const E = c.estela || (c.estela = []), ux = Math.cos(c.a), uy = Math.sin(c.a), px = c.x - ux * c.l * 0.45, py = c.y - uy * c.l * 0.45, u = E[E.length - 1];
    if (v > 12 && (!u || Math.hypot(u[0] - px, u[1] - py) > (f.remo ? 13 : 8))) { E.push([px, py, c.a, t, f.remo ? 0.55 * Math.min(1, v / 70) : Math.min(1, v / 100)]); if (E.length > 34) E.shift(); }
    while (E.length && t - E[0][3] > 2.6) E.shift();
    for (const [x, y, a, t0, k] of E) { const q = (t - t0) / 2.6, s = c.w * 0.4 + q * 20 * Math.min(1, k + 0.3), al = k * (1 - q) * (1 - q); D.estela(x, y, a, 16, c.w * (0.9 + q), al * 0.62); for (const w of [1, -1]) D.estela(x + Math.sin(a) * s * w, y - Math.cos(a) * s * w, a, 14 + q * 8, 5 + q * 5, al * 0.7); }
    if (g > 0.2) for (const w of [1, -1]) D.estela(c.x + ux * c.l * 0.2 + uy * c.w * 0.62 * w, c.y + uy * c.l * 0.2 - ux * c.w * 0.62 * w, c.a, c.l * 0.6, 5, g * 0.8);
    if (f.remo && tri && v > 8) { const p = c.palada || 0; if (p < 0.5) for (const [i, x] of f.remo.entries()) for (const w of f.uno ? [i % 2 ? 1 : -1] : [1, -1]) { const th = 0.88 - 1.5 * p / 0.44, R = f.uno ? 14.5 : 12, X = x - 2.4 + Math.sin(th) * R, Y = w * (4.4 + Math.cos(th) * R); D.estela(c.x + ux * X + uy * Y, c.y + uy * X - ux * Y, c.a, 7, 6, 0.5 * (1 - p)); } }
    if (D.K > 0.05 && tri) D.halo(c.x + ux * c.l * 0.4, c.y + uy * c.l * 0.4, 7, 5, D.colOf('#fff6d8'), 0.6 * D.K);
  }
  const QUIETO = { a: '', b: '', oscuro: 1, faros: 0, freno: 0, baliza: 0 };
  function escena(D, vis) { // las amarradas que todavía no son lanchas de verdad, y las que están en seco
    if (!C) return; for (const q of amarras) { if (q.car || q.ida || !vis(q.x, q.y)) continue; QUIETO.a = q.color; QUIETO.b = q.color2; const o = q.agua ? 1 : 0, ph = q.l * 1.7 + q.i * 1.3; D.modelo(q.type, q.x, q.y, o ? 0.1 + Math.sin(D.t * 1.4 + ph) * 0.3 : 1.4, q.a, Math.sin(D.t * 0.9 + ph) * 0.018 * o, Math.sin(D.t * 1.1 + ph) * 0.035 * o, QUIETO); }
  }

  window.LANCHAS = { seco, timon, bajar, dibujar, escena, amarras, MUELLES, atracar, orilla };
  function boot() { C = window.Chipa; armarMuelles(); C.hooks.update.push(paso); }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
