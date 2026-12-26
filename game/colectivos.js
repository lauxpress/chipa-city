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
  const DISENO = {
    101: { base: '#f4f3ee', franja: '#2f8fd0', extra: '#c8282a', techo: '#f4f3ee', dibujo: 'ola' },
    102: { base: '#f4f3ee', franja: '#2c9a58', extra: '#c8282a', techo: '#f4f3ee', dibujo: 'diagonal' },
    103: { base: '#c8282a', franja: '#1f3f8c', extra: '#f4f3ee', techo: '#f4f3ee', dibujo: 'ola' },
    104: { base: '#c8282a', franja: '#f4f3ee', extra: '#8c1518', techo: '#f4f3ee', dibujo: 'franjas' },
    105: { base: '#f4f3ee', franja: '#c8282a', extra: '#8c1518', techo: '#f4f3ee', dibujo: 'diagonal' },
    106: { base: '#f4f3ee', franja: '#ee7a1c', extra: '#c8282a', techo: '#f4f3ee', dibujo: 'franjas' },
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
  function paradas({ graph: { nx, ny, ea, edx, edy, elen }, edgeProf, stopDist, esVereda, maneja, ocupado, enPuente, solido, add, hash }) {
    const nueva = e => {
      if (PARADAS.has(e)) return PARADAS.get(e);
      PARADAS.set(e, null); if (elen[e] < 150 || enPuente(e)) return null;
      const p = edgeProf(e); if (!p) return null;
      const ux = edx[e], uy = edy[e], rx = -uy, ry = ux, fin = elen[e] - Math.max(30, stopDist(e)) - 36;
      for (let s = fin; s > 60; s -= 14) {
        const cx = nx[ea[e]] + ux * s, cy = ny[ea[e]] + uy * s; let d = Math.max(4, p.c + p.h - 8), k = 0;
        while (k < 30 && maneja(cx + rx * (d + k), cy + ry * (d + k))) k++;
        if (k >= 30) continue; d += k + 4;
        const x = cx + rx * d, y = cy + ry * d;
        if (!esVereda(x, y) || solido(x, y) || ocupado(x, y, 15)) continue;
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
    C.colectivoParado = q => { // ya abrió la puerta: suben todos
      if (!q.gente) return; for (const p of q.gente) { const i = C.peds.indexOf(p); if (i >= 0) C.peds.splice(i, 1); } q.gente = null; q.vuelve = reloj + 25;
    };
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
        const tc = d.techo === '#c8282a' ? '#f4f3ee' : '#c8282a'; g.save(); g.translate(735, 634); g.rotate(Math.PI / 2); txt(line === 'AERO' ? 'AERO' : line, 0, ramal ? -30 : 0, 118, line === 'AERO' ? '#1d4e8f' : tc, 'center', 212); if (ramal) txt(ramal, 0, 66, 78, '#22262c'); g.restore();
      }
      { const [x, y, w, h] = HOJA.frente; if (!noche) { B(d.base, x, y, w, h); B(d.franja === d.base ? d.extra : d.franja, x, y + 158, w, 22); B('#15181d', x + 6, y + 8, w - 12, 136, 16); }
        if (!noche) { vidrio(x + 16, y + 46, w - 32, 92, 10); B('#0b0c0e', x + 18, y + 14, w - 36, 32, 4); g.strokeStyle = '#0c0e10'; g.lineWidth = 3; for (const s of [70, 150]) { g.beginPath(); g.moveTo(x + s, y + 138); g.lineTo(x + s + 46, y + 80); g.stroke(); } }
        txt(nom, x + 24, y + 31, 28, LUZ, 'left', 76); txt(a, x + w - 24, y + 31, 20, LUZ, 'right', 128);
        for (const s of [16, w - 66]) { if (!noche) B('#2a2d32', x + s - 4, y + 186, 58, 34, 10); B('#fff6d8', x + s, y + 190, 50, 26, 8); }
        if (!noche) { B('#1b1e22', x + 86, y + 192, w - 172, 20, 5); B('#f4f3ee', x + 100, y + 224, 62, 18, 2); txt('CHP 104', x + 131, y + 234, 14, '#1b1e22'); } }
      { const [x, y, w, h] = HOJA.cola; if (!noche) { B(d.base, x, y, w, h); B(d.franja === d.base ? d.extra : d.franja, x, y + 120, w, 70); B('#15181d', x + 28, y + 26, w - 56, 78, 10); }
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
  window.COLECTIVOS = { DISENO, diseno, nombre, PARADAS, paradas, paraEn, modelo, dibujarParada, cartel };
})();
