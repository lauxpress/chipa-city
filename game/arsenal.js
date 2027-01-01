// CHIPA CITY — el arsenal: datos, modelo y caja de cada arma, y la fila de armas que aparece al cambiar.
// Para sumar un arma: una línea en ARMAS y su modelo en MODELOS. La caja de la calle, el ícono y el cambio con Q / E salen solos.
// Lo que vuela, quema o explota se maneja en armas.js; las balas, en game.js.
(function () {
  'use strict';
  // grupo: con qué número se elige · rate: segundos entre tiros · vida: segundos de vuelo de la bala · vel: px/s · alcance: hasta dónde apunta sola
  // pasa: a cuántos atraviesa · retro: cuánto sacude · boca: fogonazo · snd y snd2: [duración, volumen, frecuencia] · da: cuánto trae la caja
  const GRUPOS = ['PISTOLAS', 'SUBFUSILES', 'ESCOPETAS', 'FUSILES', 'PESADAS', 'EXPLOSIVOS', 'CUERPO A CUERPO'];
  const ARMAS = [
    { id: 'pistola', name: 'PISTOLA', grupo: 0, rate: 0.32, dmg: 26, spread: 0.03, pellets: 1, retro: 0, boca: 0.7, snd: [0.12, 0.25, 3200] },
    { id: 'revolver', name: 'REVÓLVER .357', grupo: 0, rate: 0.55, dmg: 75, spread: 0.012, pellets: 1, vida: 0.65, retro: 0.12, boca: 1.3, snd: [0.26, 0.5, 2300], snd2: [0.4, 0.3, 420], sinVaina: true, da: 24, letra: 'R', col: '#d8b24a' },
    { id: 'uzi', name: 'UZI', grupo: 1, rate: 0.085, dmg: 14, spread: 0.09, pellets: 1, boca: 0.7, snd: [0.08, 0.2, 4000], da: 90, letra: 'U', col: '#3fa0ff' },
    { id: 'fmk3', name: 'FMK-3', grupo: 1, rate: 0.11, dmg: 21, spread: 0.055, pellets: 1, boca: 0.8, snd: [0.09, 0.24, 2700], da: 80, letra: 'F', col: '#5a86c8' },
    { id: 'mp5', name: 'MP5', grupo: 1, rate: 0.075, dmg: 18, spread: 0.035, pellets: 1, vida: 0.62, boca: 0.6, snd: [0.07, 0.18, 3300], da: 90, letra: 'P', col: '#4ac0d8' },
    { id: 'escopeta', name: 'ESCOPETA', grupo: 2, rate: 0.8, dmg: 22, spread: 0.22, pellets: 6, retro: 0.12, boca: 1.5, snd: [0.3, 0.4, 1400], da: 14, letra: 'E', col: '#ff9f3f' },
    { id: 'recortada', name: 'RECORTADA', grupo: 2, rate: 1.05, dmg: 27, spread: 0.4, pellets: 14, vida: 0.24, alcance: 120, retro: 0.24, boca: 2.2, snd: [0.4, 0.55, 1100], snd2: [0.5, 0.35, 300], da: 12, letra: 'C', col: '#d87a3a' },
    { id: 'auto12', name: 'ESCOPETA AUTOMÁTICA', grupo: 2, rate: 0.24, dmg: 17, spread: 0.19, pellets: 5, vida: 0.4, retro: 0.1, boca: 1.4, snd: [0.2, 0.36, 1600], da: 32, letra: 'A', col: '#ffbf5a' },
    { id: 'ar', name: 'FUSIL AR-15', grupo: 3, rate: 0.1, dmg: 30, spread: 0.028, pellets: 1, vida: 0.7, vel: 640, alcance: 230, boca: 1, snd: [0.12, 0.32, 3000], da: 90, letra: 'A', col: '#a8b0b8' },
    { id: 'ak', name: 'AK-47', grupo: 3, rate: 0.125, dmg: 36, spread: 0.05, pellets: 1, vida: 0.7, vel: 600, alcance: 220, retro: 0.05, boca: 1.2, snd: [0.15, 0.38, 1700], da: 75, letra: 'K', col: '#c08a4a' },
    { id: 'fusil', name: 'FUSIL FAL', grupo: 3, rate: 0.19, dmg: 52, spread: 0.016, pellets: 1, vida: 0.8, vel: 680, alcance: 260, pasa: 1, retro: 0.08, boca: 1.3, snd: [0.18, 0.42, 2000], snd2: [0.3, 0.22, 380], da: 60, letra: 'F', col: '#8fd05a' },
    { id: 'mira', name: 'RIFLE CON MIRA', grupo: 3, rate: 1.3, dmg: 170, spread: 0, pellets: 1, vida: 0.6, vel: 1050, alcance: 430, pasa: 4, retro: 0.2, boca: 1.6, traza: 4, snd: [0.35, 0.5, 1900], snd2: [0.8, 0.3, 320], da: 12, letra: 'M', col: '#6a9a5a' },
    { id: 'mag', name: 'AMETRALLADORA MAG', grupo: 4, rate: 0.085, dmg: 40, spread: 0.06, pellets: 1, vida: 0.8, vel: 640, alcance: 250, pasa: 1, retro: 0.08, boca: 1.4, peso: 0.7, snd: [0.13, 0.4, 1500], da: 120, letra: 'M', col: '#8a9a6a' },
    { id: 'minigun', name: 'MINIGUN', grupo: 4, rate: 0.034, dmg: 26, spread: 0.075, pellets: 1, vida: 0.7, vel: 700, alcance: 250, retro: 0.1, boca: 1.3, peso: 0.5, arranca: 0.55, snd: [0.06, 0.3, 2100], da: 300, letra: 'G', col: '#e05a5a' },
    { id: 'lanzallamas', name: 'LANZALLAMAS', grupo: 4, rate: 0.05, tira: 'llama', alcance: 96, peso: 0.8, snd: [0.16, 0.13, 900], da: 200, letra: 'L', col: '#ff5a1a' },
    { id: 'granada', name: 'GRANADA', grupo: 5, rate: 0.9, tira: 'granada', snd: [0.05, 0.1, 900], da: 5, letra: 'G', col: '#5a8a4a' },
    { id: 'molotov', name: 'MOLOTOV', grupo: 5, rate: 0.9, tira: 'molotov', snd: [0.05, 0.1, 700], da: 5, letra: 'M', col: '#ff6a2a' },
    { id: 'dinamita', name: 'DINAMITA', grupo: 5, rate: 1.1, tira: 'dinamita', snd: [0.12, 0.14, 5000], da: 4, letra: 'D', col: '#c83a2a' },
    { id: 'lanzagranadas', name: 'LANZAGRANADAS', grupo: 5, rate: 0.5, tira: 'cuarenta', alcance: 230, retro: 0.12, snd: [0.2, 0.42, 700], da: 12, letra: 'L', col: '#7a9a4a' },
    { id: 'misil', name: 'LANZAMISILES', grupo: 5, rate: 1.3, tira: 'misil', snd: [0.5, 0.5, 600], da: 4, letra: 'T', col: '#c04ae0' },
    { id: 'machete', name: 'MACHETE', grupo: 6, rate: 0.42, tira: 'filo', alcance: 60, unica: true, snd: [0.1, 0.16, 5200], da: 1, letra: 'X', col: '#c8d0d8' },
  ];

  // ---------------------------------------------------------------- modelos: [x, z, largo, alto, ancho, color, y, brillo], con la palma en (0, 0), x hacia adelante y z hacia arriba
  const N = '#1b1c20', G = '#3b3f46', P = '#8a9098', A = '#c6ccd2', M = '#7a4a28', O = '#94602f', V = '#4f5d3a', VO = '#2e3626', L = '#d8b24a', R = '#c8402e';
  const MODELOS = {
    pistola: [[0.8, 0.4, 2.6, 0.8, 0.7, N], [0, -0.3, 0.8, 1.3, 0.6, G]],
    revolver: [[2.3, 0.75, 3.4, 0.55, 0.5, P], [2.3, 0.3, 2.8, 0.35, 0.4, G], [0.5, 0.45, 1.3, 1.25, 1.15, A], [-0.5, 0.45, 0.9, 1, 0.6, P], [-0.8, -0.55, 0.8, 1.6, 0.7, M], [-0.95, 1.05, 0.4, 0.5, 0.3, G], [3.8, 1.15, 0.3, 0.3, 0.2, N], [0.3, -0.5, 0.9, 0.2, 0.3, G]],
    uzi: [[1, 0.4, 3.6, 1.1, 0.9, N], [0.6, -0.8, 0.8, 2.2, 0.7, G], [3.2, 0.5, 1.2, 0.4, 0.4, G], [1, 1.1, 0.5, 0.4, 0.5, G]],
    fmk3: [[1.4, 0.5, 5.4, 1, 1, G], [4.6, 0.5, 1.2, 0.5, 0.5, N], [0.2, -0.9, 0.9, 2.8, 0.7, N], [2.4, -0.2, 2, 0.7, 0.9, N], [-2.6, 0.9, 3, 0.25, 0.3, P], [-4, 0.2, 0.3, 1.7, 0.9, P], [2.2, 1.2, 0.5, 0.5, 0.4, N]],
    mp5: [[1.2, 0.5, 4.4, 1.1, 0.8, N], [4, 0.4, 2, 0.9, 0.9, G], [5.6, 0.5, 1.4, 0.4, 0.4, N], [2.2, -0.7, 0.7, 1.6, 0.5, G], [2.6, -1.6, 0.7, 1, 0.5, G], [0, -0.7, 0.8, 1.4, 0.6, N], [-2.4, 0.4, 3, 0.8, 0.6, N], [-3.9, 0.1, 0.4, 1.6, 0.7, G], [4.8, 1.2, 0.3, 0.5, 0.5, N], [-0.6, 1.2, 0.5, 0.4, 0.5, N]],
    escopeta: [[2.4, 0.5, 6.4, 0.6, 0.6, N], [2.4, -0.05, 5, 0.5, 0.5, G], [2.6, -0.15, 2.4, 0.8, 0.95, M], [-1.8, 0.1, 2.8, 1.2, 0.8, M], [0, 0.35, 1.8, 1, 0.75, G]],
    recortada: [[2, 0.55, 4, 0.6, 0.6, G, 0.33], [2, 0.55, 4, 0.6, 0.6, G, -0.33], [1.6, 0, 2.2, 0.6, 1.2, M], [-0.3, 0.4, 1.4, 1.1, 1.2, A], [-1.5, -0.2, 1.4, 1, 0.8, O], [-2.1, -0.7, 0.9, 0.9, 0.8, O], [4.05, 0.55, 0.15, 0.4, 1, N]],
    auto12: [[1.6, 0.5, 5.2, 1.4, 1, N], [5.4, 0.7, 2.6, 0.7, 0.7, G], [2.2, -1.1, 1.9, 1.9, 1.3, G], [2.2, -1.1, 0.7, 2.1, 1.1, N], [0, -0.7, 0.8, 1.5, 0.7, N], [-2.6, 0.4, 3.4, 0.9, 0.7, N], [-4.2, 0, 0.5, 1.9, 0.8, G], [1.6, 1.5, 3, 0.5, 0.4, G], [6.9, 0.7, 0.5, 0.95, 0.95, N]],
    ar: [[1, 0.5, 3.6, 1.2, 0.8, N], [4, 0.6, 3, 1, 1, G], [6.6, 0.6, 2.8, 0.4, 0.4, N], [8, 0.6, 0.6, 0.65, 0.65, G], [1.7, -0.9, 0.9, 1.9, 0.5, P], [-0.1, -0.7, 0.8, 1.4, 0.6, N], [-1.6, 0.6, 1.8, 0.5, 0.5, G], [-3.3, 0.3, 2, 1.3, 0.7, N], [0.8, 1.6, 2.4, 0.35, 0.4, G], [5.4, 1.4, 0.3, 0.9, 0.3, N], [0.8, 1.35, 0.4, 0.4, 0.3, N]],
    ak: [[1, 0.5, 3.6, 1.1, 0.8, N], [4, 0.45, 2.4, 0.9, 0.95, O], [4, 1, 2.6, 0.4, 0.5, M], [6.5, 0.6, 3, 0.4, 0.4, G], [7.6, 1.1, 0.3, 0.9, 0.3, N], [1.8, -0.6, 0.9, 1.2, 0.55, G], [2.2, -1.5, 0.9, 1.1, 0.55, G], [2.8, -2.2, 0.9, 0.8, 0.55, G], [-0.2, -0.7, 0.7, 1.4, 0.6, O], [-2.6, 0.1, 3.4, 1, 0.7, O], [-4.2, -0.1, 0.4, 1.5, 0.7, N]],
    fusil: [[1, 0.5, 4, 1.2, 0.85, G], [4.7, 0.45, 3.4, 1, 1, M], [8, 0.6, 3.6, 0.42, 0.42, N], [10, 0.6, 1, 0.65, 0.65, G], [6.4, 1.2, 0.4, 0.9, 0.3, N], [1.7, -0.9, 1.3, 1.9, 0.6, N], [-0.2, -0.7, 0.8, 1.4, 0.6, N], [-3, 0, 3.8, 1.3, 0.8, M], [-5, -0.1, 0.4, 1.6, 0.8, N], [1.4, 1.5, 2.6, 0.3, 0.3, N]],
    mira: [[1, 0.4, 4, 0.9, 0.8, G], [3.8, 0, 4, 0.8, 0.9, V], [7.6, 0.5, 6, 0.42, 0.42, N], [10.8, 0.5, 0.9, 0.75, 0.75, G], [1.2, 1.7, 3.6, 0.8, 0.8, N], [3.1, 1.7, 0.4, 1.15, 1.15, '#4a90d8', 0, 1.4], [-0.6, 1.7, 0.5, 1, 1, G], [1.2, 1.1, 0.5, 0.6, 0.4, G], [-0.4, -0.5, 0.9, 1.4, 0.7, V], [-2.9, 0, 4, 1.2, 0.8, V], [-5, 0, 0.5, 1.7, 0.8, N], [6, -0.8, 0.3, 1.8, 0.3, N, 0.7], [6, -0.8, 0.3, 1.8, 0.3, N, -0.7]],
    mag: [[1, 0.6, 5, 1.7, 1.2, N], [6, 0.9, 5.4, 0.7, 0.7, G], [6, 0.1, 4.6, 0.4, 0.4, P], [9, 0.9, 0.9, 1, 1, N], [1.6, 1.7, 2.4, 0.5, 1.2, G], [3.9, 1.8, 0.4, 0.9, 0.5, M], [1.6, -0.9, 1.6, 1.4, 1.6, V, 1.1], [1.6, 0.4, 0.8, 0.5, 1.7, L, 1], [-0.2, -0.7, 0.8, 1.3, 0.6, N], [-3, 0.4, 3.2, 1.4, 0.8, M], [7.6, -0.6, 0.3, 2, 0.3, G, 0.8], [7.6, -0.6, 0.3, 2, 0.3, G, -0.8]],
    minigun: [[-0.4, -0.6, 3.6, 2.4, 2.2, G], [-2.6, -0.6, 1, 1.9, 1.8, N], [1.7, -0.6, 0.6, 2.6, 2.6, N], [7.2, -0.6, 0.5, 2.3, 2.3, P], [0, 1, 3, 0.4, 0.4, N], [-1.2, 0.7, 0.4, 0.7, 0.4, N], [1.1, 0.7, 0.4, 0.7, 0.4, N], [-0.6, -2.7, 2.6, 1.8, 2.4, V], [0.3, -1.8, 0.8, 1.2, 1.2, L, 0.6]], // los caños, que giran, los pone dibujar()
    lanzallamas: [[2, 0.4, 5.6, 0.9, 0.9, G], [5.6, 0.4, 1.8, 1.4, 1.4, N], [6.7, 0.4, 0.5, 1.7, 1.7, R], [6.6, -0.6, 0.6, 0.4, 0.4, '#ffb040', 0, 1.8], [3, -0.6, 0.8, 1.4, 0.6, N], [-0.1, -0.6, 0.8, 1.4, 0.6, N], [1, 1.1, 1.6, 0.5, 0.5, R], [-1.6, 0.1, 1.4, 0.4, 0.4, N]],
    granada: [[0.6, 0.2, 1.6, 1.8, 1.5, V], [0.6, 1.4, 0.7, 0.7, 0.7, '#b8b8a8']],
    molotov: [[0.6, 0.6, 1.4, 2.4, 1.4, '#3f7a4a'], [0.6, 2.4, 0.7, 1.4, 0.7, '#3f7a4a'], [0.6, 3.5, 0.9, 1, 0.9, '#ffb040', 0, 1.6]],
    dinamita: [[0.6, 0.6, 0.8, 3, 0.8, R, 0.45], [0.6, 0.6, 0.8, 3, 0.8, R, -0.45], [1.3, 0.6, 0.8, 3, 0.8, '#a83222'], [0.8, 0.6, 1.8, 0.5, 1.9, N], [0.8, 2.6, 0.25, 1.2, 0.25, '#e8e0c8'], [0.8, 3.4, 0.6, 0.6, 0.6, '#ffd070', 0, 1.9]],
    lanzagranadas: [[1.8, 0.2, 2.4, 2.2, 2.2, G], [1.8, 0.2, 2, 2.5, 1.1, VO], [1.8, 0.2, 2, 1.1, 2.5, VO], [4.6, 0.7, 3.4, 1.2, 1.2, V], [6.4, 0.7, 0.4, 1.5, 1.5, N], [0, -0.6, 0.8, 1.5, 0.7, N], [4.2, -0.6, 0.8, 1.5, 0.7, N], [-1.8, 0.4, 2.8, 0.7, 0.6, N], [-3.3, 0.1, 0.5, 1.7, 0.8, N], [2, 1.7, 0.5, 0.6, 0.4, N]],
    misil: [[-1.6, 2, 13, 1.7, 1.7, V], [5.2, 2, 1.4, 2.2, 2.2, VO], [-8.4, 2, 1.4, 2.3, 2.3, VO], [6.4, 2, 1.2, 1.3, 1.3, R], [0, 0.6, 0.8, 1.8, 0.7, N]],
    machete: [[0, 0, 1.8, 0.7, 0.7, M], [1.1, 0, 0.4, 1, 0.8, N], [4, 0.1, 5.6, 1, 0.25, A], [6.6, 0.3, 1.4, 1.3, 0.25, A]],
  };
  for (const w of ARMAS) w.dos = !!(w.grupo && w.grupo < 5 && !['uzi'].includes(w.id) || ['misil', 'lanzagranadas'].includes(w.id)); // las largas se agarran con las dos manos

  // dibuja un modelo con part(x, y, z, largo, ancho, alto, color, brillo). (ox, oy, oz): dónde queda la palma; s: escala
  function dibujar(id, part, c, ox, oy, oz, s = 1, giro = 0) {
    for (const [x, z, l, h, w, col, y = 0, k] of MODELOS[id]) part(ox + x * s, oy + y * s, oz + z * s, l * s, w * s, h * s, c(col), k);
    if (id === 'minigun') for (let i = 0; i < 6; i++) { const a = giro + i * 1.0472; part(ox + 4.8 * s, oy + Math.cos(a) * 0.8 * s, oz + (-0.6 + Math.sin(a) * 0.8) * s, 6.4 * s, 0.42 * s, 0.42 * s, c(i % 2 ? P : G)); }
  }
  const boca = id => { let m = 0, z = 0; for (const p of MODELOS[id]) if (p[0] + p[2] / 2 > m) { m = p[0] + p[2] / 2; z = p[1]; } return [m, z]; }; // la punta del caño

  // ---------------------------------------------------------------- cajas de la calle
  const LETRAS = { A: '010101111101101', C: '111100100100111', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '111100101101111', K: '101101110101101', L: '100100100100111', M: '101111111101101', P: '110101110100100', R: '110101110101101', T: '111010010010010', U: '101101101101111', X: '101101010101101' };
  const cajas = player => [...ARMAS.filter(w => w.da).map(w => ({ id: w.id, col: w.col, glyph: LETRAS[w.letra], give: () => { if (w.unica) { player.ammo[w.id] = 1; return w.name; } player.ammo[w.id] += w.da; return w.name + ' +' + w.da; } })),
    { id: 'vida', col: '#ff4f6f', glyph: '000010111010000', give: () => { player.hp = Math.min(100, player.hp + 50); return 'VIDA +50'; } }];
  // en qué orden se esconden por el mapa (armas.js)
  const ORDEN = ['uzi', 'escopeta', 'vida', 'fusil', 'granada', 'vida', 'revolver', 'molotov', 'vida', 'misil', 'ar', 'vida', 'recortada', 'lanzallamas', 'vida', 'ak', 'dinamita', 'vida', 'mp5', 'mag', 'vida', 'mira', 'lanzagranadas', 'vida', 'fmk3', 'auto12', 'vida', 'machete', 'minigun', 'vida'];

  // ---------------------------------------------------------------- el código: se escribe jugando, como los de antes, o en ESC → Partida
  const CODIGOS = { herramientasprofesionales() { for (const w of ARMAS) if (w.da) C.player.ammo[w.id] = w.unica ? 1 : Math.max(C.player.ammo[w.id] || 0, w.da * 6); C.savePlayer(); C.showMsg('¡HERRAMIENTAS PROFESIONALES!', 1.8); setTimeout(() => mostrar(3), 2000); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => C.sfx.blip(f, 0.12, 0.12), i * 90)); },
    cienlucas() { C.player.score += 100000; C.savePlayer(); C.showMsg('¡CIEN LUCAS! +$100.000', 2.5); [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => C.sfx.blip(f, 0.1, 0.12), i * 80)); } };
  const limpio = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  function codigo(t) { const f = CODIGOS[limpio(t)]; if (!f || !C || C.state !== 'play') return false; f(); return true; }
  // desde la segunda letra las teclas no le llegan al juego: si no, al escribir se abrirían el mapa, la radio o una changa
  let escrito = '', ultima = 0;
  addEventListener('keydown', e => {
    if (!C || C.state !== 'play' || C.modal || e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key) || e.target.closest && e.target.closest('input, textarea')) { if (!/^Shift|^CapsLock/.test(e.key)) escrito = ''; return; }
    if (e.repeat) { if (escrito.length > 1) e.stopImmediatePropagation(); return; }
    const t = performance.now(); if (t - ultima > 2500) escrito = ''; ultima = t; const antes = escrito; escrito += e.key.toLowerCase();
    if (!Object.keys(CODIGOS).some(k => k.startsWith(escrito))) { escrito = Object.keys(CODIGOS).some(k => k[0] === e.key.toLowerCase()) ? e.key.toLowerCase() : ''; return; }
    if (!antes) return; e.stopImmediatePropagation(); e.preventDefault();
    if (escrito.length === 3) { const a = document.getElementById('title'); if (a) a.style.display = 'none'; } // la H del principio abre la ayuda
    if (codigo(escrito)) escrito = '';
  }, true);

  // ---------------------------------------------------------------- la fila de armas
  const iconos = {};
  function icono(id) { // de costado, con el mismo modelo
    if (iconos[id]) return iconos[id]; const E = 4; let x0 = 9, x1 = -9, z0 = 9, z1 = -9; const l = [...MODELOS[id]]; if (id === 'minigun') l.push([4.8, -0.1, 6.4, 0.4, 0, P], [4.8, -0.65, 6.4, 0.4, 0, G], [4.8, -1.2, 6.4, 0.4, 0, P]);
    for (const [x, z, a, h] of l) { x0 = Math.min(x0, x - a / 2); x1 = Math.max(x1, x + a / 2); z0 = Math.min(z0, z - h / 2); z1 = Math.max(z1, z + h / 2); }
    const c = document.createElement('canvas'); c.width = (x1 - x0) * E + 6; c.height = (z1 - z0) * E + 6; const g = c.getContext('2d'), caja = ([x, z, a, h], b) => g.fillRect((x - a / 2 - x0) * E + 3 - b, (z1 - z - h / 2) * E + 3 - b, a * E + b * 2, h * E + b * 2);
    g.fillStyle = 'rgba(244,240,216,.95)'; for (const p of l) caja(p, 2); // borde claro, para que lo negro se lea sobre fondo oscuro
    for (const p of l) { g.fillStyle = p[5]; caja(p, 0); } return iconos[id] = c.toDataURL();
  }
  let C = null, fila = null, tapa = 0, abierto = false, visto = -1;
  function css() {
    const s = document.createElement('style'); s.textContent = `
    #weapon { cursor: pointer; pointer-events: auto; }
    #weapon img { height: 20px; max-width: 74px; vertical-align: -4px; margin-right: 7px; object-fit: contain; }
    #arsenal { position: fixed; left: 50%; top: 84px; transform: translate(-50%, -12px); z-index: 62; display: flex; gap: 6px; padding: 8px; border-radius: 14px; background: rgba(14,16,24,.8); border: 2px solid #000;
      box-shadow: 0 0 0 2px rgba(244,240,216,.35); opacity: 0; pointer-events: none; transition: opacity .15s, transform .15s; font: 700 11px/1.2 'Fredoka', system-ui, sans-serif; color: #f4f0d8; width: max-content; max-width: calc(100vw - 20px); box-sizing: border-box; }
    #arsenal.on { opacity: 1; transform: translate(-50%, 0); } #arsenal.abierto { pointer-events: auto; flex-wrap: wrap; justify-content: center; top: 50%; transform: translate(-50%, -50%); max-height: 86vh; overflow: auto; background: rgba(14,16,24,.94); }
    body.tc-on #weapon { z-index: 61; }
    #arsenal .gr { display: flex; flex-direction: column; gap: 4px; min-width: 50px; } #arsenal .gr > small { text-align: center; opacity: .65; font-size: 11px; }
    #arsenal .ar { width: 62px; height: 34px; border-radius: 8px; background: rgba(244,240,216,.1); display: flex; flex-direction: column; align-items: center; justify-content: center; }
    #arsenal .ar img { max-width: 52px; max-height: 17px; object-fit: contain; } #arsenal .ar i { font-style: normal; font-size: 9px; opacity: .85; }
    #arsenal .ar.sel { background: rgba(240,192,48,.9); color: #14161e; box-shadow: 0 0 0 2px #000; }
    #arsenal.abierto .ar { width: 92px; height: 54px; cursor: pointer; } #arsenal.abierto .ar img { max-width: 80px; max-height: 26px; } #arsenal.abierto .ar i { font-size: 10px; }
    @media (max-width: 760px) { #arsenal:not(.abierto) .gr:not(.act) { display: none; } #arsenal:not(.abierto) .gr.act { flex-direction: row; align-items: center; } #arsenal.on:not(.abierto) { top: 96px; } #arsenal.abierto .ar { width: 78px; height: 48px; } #arsenal.abierto .ar img { max-width: 68px; } }
    @media (max-height: 520px) { #arsenal:not(.abierto) .gr:not(.act) { display: none; } #arsenal:not(.abierto) .gr.act { flex-direction: row; align-items: center; } #arsenal.on:not(.abierto) { top: 46px; } }`;
    document.head.appendChild(s);
  }
  const tengo = i => C.player.ammo[ARMAS[i].id] > 0;
  const balas = w => { const a = C.player.ammo[w.id]; return w.unica ? '' : a === Infinity ? '∞' : a; };
  function armarFila() {
    fila.innerHTML = GRUPOS.map((n, g) => { const l = ARMAS.map((w, i) => i).filter(i => ARMAS[i].grupo === g && tengo(i)); if (!l.length) return ''; const act = ARMAS[C.player.weapon].grupo === g, ver = abierto || act ? l : l.slice(0, 1); // cerrada, del resto de los grupos se ve solo la primera
      return `<div class="gr${act ? ' act' : ''}"><small>${g + 1}</small>${ver.map(i => `<div class="ar${i === C.player.weapon ? ' sel' : ''}" data-i="${i}"><img src="${icono(ARMAS[i].id)}" alt=""><i>${abierto ? ARMAS[i].name + ' ' : ''}${balas(ARMAS[i])}</i></div>`).join('')}</div>`; }).join('');
  }
  function mostrar(seg = 1.8) { if (!fila) return; tapa = seg; armarFila(); fila.classList.add('on'); }
  function abrir(v) { if (!fila || v && (C.state !== 'play' || C.modal || C.player.car || C.player.bus || C.player.dead)) return; abierto = v; fila.classList.toggle('abierto', v); if (v) mostrar(9); else { tapa = 0; fila.classList.remove('on'); } }
  // con el número se elige el grupo; apretándolo de nuevo, la siguiente del mismo grupo
  function elegir(g) {
    const l = ARMAS.map((w, i) => i).filter(i => ARMAS[i].grupo === g && tengo(i)); if (!l.length) return; const k = l.indexOf(C.player.weapon); C.player.weapon = l[(k + 1) % l.length]; mostrar();
  }
  function boot() {
    C = window.Chipa; css(); fila = document.createElement('div'); fila.id = 'arsenal'; document.body.appendChild(fila); visto = C.player.weapon;
    document.getElementById('weapon').addEventListener('pointerdown', e => { if (C.player.car) return; e.preventDefault(); e.stopPropagation(); abrir(!abierto); });
    fila.addEventListener('pointerdown', e => { const a = e.target.closest('.ar'); e.stopPropagation(); if (!abierto) return; e.preventDefault(); if (a) C.player.weapon = visto = +a.dataset.i; abrir(false); });
    C.hooks.update.push(Object.assign(dt => {
      if (C.player.weapon !== visto) { visto = C.player.weapon; if (!C.player.car) mostrar(); }
      if (abierto && (C.player.car || C.player.bus || C.player.dead)) abrir(false);
      if (tapa > 0 && (tapa -= dt) <= 0) abrir(false);
    }, { enDuelo: true }));
  }
  window.ARSENAL = { ARMAS, GRUPOS, MODELOS, ORDEN, cajas, dibujar, boca, icono, elegir, mostrar, abrir, balas, codigo };
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot, { once: true });
})();
