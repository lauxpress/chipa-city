// CHIPA CITY — la entrada a Resistencia: la rotonda de Avellaneda y Sabín, al final de la Ruta 16. Hasta acá llega el mapa por ahora:
// el cartel dice PRÓXIMAMENTE. Adentro van las letras de la ciudad y tres esculturas inventadas (Resistencia es la ciudad de las esculturas).
// Se cuelga de PLAZAS como entradas.js. RESISTENCIA = { x, y, r, cartel: [x, y] } en px.
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS, P = MD && MD.poi && MD.poi.resistencia; if (!P || !L || !Z || !window.KIT3D) return;
  const TS = 12, X = t => (t + 0.5) * TS, C = [X(P[0]), X(P[1])], R = 196, CART = [C[0], C[1] - 62], T = (x, y) => [x / TS - 0.5, y / TS - 0.5];
  window.RESISTENCIA = { x: C[0], y: C[1], r: R, cartel: CART };
  const LETRAS = { R: '11110100011000111110101001001010001', E: '11111100001000011110100001000011111', S: '01111100001000001110000010000111110', I: '11111001000010000100001000010011111', T: '11111001000010000100001000010000100', N: '10001110011010110011100011000110001', C: '01111100001000010000100001000001111', A: '01110100011000111111100011000110001' };
  const TXT = 'RESISTENCIA', PX = 2.5, AL = 30, y0 = C[1] + 40, anchoL = 6.4 * PX; // las letras miran al sur, hacia la cámara
  const ESC = [[-105, -10, 0], [108, -14, 1], [0, 118, 2]];
  L.clear.push([P[0], P[1], 18]); for (const [a, b] of ESC) L.round.push([...T(C[0] + a, C[1] + b), 1]);
  L.walls.push([T(CART[0] - 92, CART[1]), T(CART[0] + 92, CART[1])], [T(C[0] - TXT.length * anchoL / 2, y0), T(C[0] + TXT.length * anchoL / 2, y0)]);
  L.lights.push([...T(C[0], C[1] - 20), 190, 1.3, 1.2, 1], [...T(C[0], y0 + 30), 130, 1.2, 0.9, 1.3]);

  const ground0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    ground0(g, ox, oy, size); const x = C[0] - ox, y = C[1] - oy; if (x < -260 || y < -260 || x > size + 260 || y > size + 260) return;
    const disco = (r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }; g.save(); disco(168, '#d9d5ca'); disco(164, '#5f9a44');
    g.fillStyle = 'rgba(40,90,30,.25)'; for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 160 * Math.sqrt((i + 0.5) / 90); g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 3, a, 0, 7); g.fill(); }
    for (let i = 0; i < 64; i++) { const a = i / 64 * 6.2832; g.fillStyle = ['#e8405a', '#f4c020', '#ffffff', '#c050d0'][i % 4]; for (const r of [150, 156]) { g.beginPath(); g.arc(x + Math.cos(a + r) * r, y + Math.sin(a + r) * r, 2.3, 0, 7); g.fill(); } }
    g.fillStyle = '#cfc8b8'; g.fillRect(x - 108, y + 22, 216, 40); g.strokeStyle = 'rgba(90,80,66,.35)'; g.lineWidth = 0.7; for (let k = -108; k <= 108; k += 12) { g.beginPath(); g.moveTo(x + k, y + 22); g.lineTo(x + k, y + 62); g.stroke(); } g.beginPath(); g.moveTo(x - 108, y + 42); g.lineTo(x + 108, y + 42); g.stroke();
    for (const [a, b] of ESC) { g.beginPath(); g.arc(x + a, y + b, 21, 0, 7); g.fillStyle = '#cfc8b8'; g.fill(); } g.restore();
  };

  const build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { Geo, rgb, mul, obox, prism8, quad4 } = A, g = Geo(); sale.push({ g });
    const bl = rgb('#f4f2ec'), gr = rgb('#8d9096'), ro = rgb('#d8343a'), hierro = rgb('#3a3d44');
    // letras de bloque
    [...TXT].forEach((ch, i) => { const m = LETRAS[ch], x0 = C[0] + (i - TXT.length / 2) * anchoL + PX * 0.7, col = [rgb('#2f7ac8'), rgb('#38a85c')][i % 2]; for (let f = 0; f < 7; f++) for (let c = 0; c < 5; c++) if (m[f * 5 + c] === '1') obox(g, x0 + (c + 0.5) * PX, y0, 1, 0, PX / 2, 3, 3 + (6 - f) * AL / 7, 3 + (7 - f) * AL / 7, mul(col, 1.15), col); });
    obox(g, C[0], y0, 1, 0, 94, 5, 0, 3, bl, mul(bl, 0.85));
    // esculturas: abrazo de mármol, espiral de chapa y arco de tres piezas
    for (const [a, b, q] of ESC) { const x = C[0] + a, y = C[1] + b; prism8(g, x, y, 11, 0, 5, bl, mul(bl, 0.85));
      if (q === 0) { for (const m of [-1, 1]) for (let i = 0; i < 12; i++) { const u = i / 12, v = (i + 1) / 12, f = t => [x + m * 6 * Math.cos(t * 3.4) * (1 - t * 0.3), y + Math.sin(t * 3.4) * 2, 5 + t * 34]; K.tubo(g, f(u), f(v), 3.4 - u * 1.6, bl, 7, 3.4 - v * 1.6); } }
      else if (q === 1) for (let i = 0; i < 30; i++) { const f = t => [x + Math.cos(t * 11) * (9 - t * 6), y + Math.sin(t * 11) * (9 - t * 6), 6 + t * 36]; K.tubo(g, f(i / 30), f((i + 1) / 30), 1.3, ro, 6); }
      else for (const [r, z, col] of [[13, 0, '#e8a020'], [8.6, 3, '#2f7ac8'], [4.4, 6, '#38a85c']]) for (let i = 0; i < 10; i++) { const f = t => [x + Math.cos(t * 3.1416) * r, y, 5 + z * 0 + Math.sin(t * 3.1416) * r * 2.1]; K.tubo(g, f(i / 10), f((i + 1) / 10), 1.7, rgb(col), 6); } }
    // el cartel grande
    const H = K.lienzo(184, 66, ({ g: d, W, H: h, LUZ }) => { const c = d.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#123a6a'); c.addColorStop(1, '#1f6a5a'); d.fillStyle = c; d.fillRect(0, 0, W, h); d.strokeStyle = '#ffffff'; d.lineWidth = 1.2; d.strokeRect(2.5, 2.5, W - 5, h - 5); d.textAlign = 'center'; d.fillStyle = '#ffffff'; d.font = '700 10.5px Fredoka, Arial, sans-serif'; d.fillText('BIENVENIDOS A RESISTENCIA', W / 2, 16); d.fillStyle = '#ffd84a'; d.font = '800 25px Fredoka, Arial, sans-serif'; d.fillText('PRÓXIMAMENTE', W / 2, 42, W - 14); d.fillStyle = '#d8ecf4'; d.font = '600 7px Fredoka, Arial, sans-serif'; d.fillText('LA CIUDAD DE LAS ESCULTURAS · CHACO', W / 2, 56); LUZ(0, W, 0, h, '#9a8a60'); });
    const c = Geo(); sale.push({ g: c, ...H }); const [x, y] = CART; for (const k of [-70, 0, 70]) obox(g, x + k, y - 2, 1, 0, 2, 2, 0, 24, hierro, hierro); obox(g, x, y - 1.6, 1, 0, 94, 1.2, 22, 92, gr, hierro); quad4(c, [x - 92, y, 24], [x + 92, y, 24], [x + 92, y, 90], [x - 92, y, 90], [1, 1, 1]);
    for (const [k, l] of [[-128, ['#74b4e4', '#ffffff', '#74b4e4']], [128, ['#ffffff', '#74b4e4', '#38a85c']]]) { const u = x + k, v = y + 14; prism8(g, u, v, 0.9, 0, 78, gr, gr); l.forEach((q, i) => obox(g, u + 13, v, 1, 0.12, 12, 0.25, 72 - (i + 1) * 5, 72 - i * 5, rgb(q), rgb(q))); }
    return sale;
  };
  function boot() { let visto = false; const G = window.Chipa; G.hooks.update.push(() => { const p = G.player; if (!visto && (p.x - C[0]) ** 2 + (p.y - C[1]) ** 2 < 420 * 420) { visto = true; G.showMsg('RESISTENCIA: PRÓXIMAMENTE', 4, true); } }); }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
