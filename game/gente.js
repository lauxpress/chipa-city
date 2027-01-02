// CHIPA CITY — la gente: cuerpos, peinados, ropa y objetos de todos los que andan a pie.
// Un aspecto es un objeto: { skin, hair, shirt, pants } y, si se quiere, lo de más abajo (cuerpo, pelo, arriba, abajo, gorro, extras…).
// armar(o) lo convierte una sola vez en una lista de piezas; la usan la ciudad (instancias, vía render3d.js), las escenas 3D
// (grupo, vía U.person en scenes.js) y los retratos (foto). Medidas en px del mundo: 12 px de alto, x = adelante, y = costado, z = arriba.
//
//   cuerpo  medio · flaco · grande · alto · bajo · nene          figura  'f' marca cintura y cadera
//   pelo    corto · largo · melena · rodete · colita · trenzas · rulos · rizado · revuelto · afro · calva · rapado · cresta
//   arriba  remera · musculosa · camisa · floreada · campera · traje · delantal · chaleco · guardapolvo · ambo · rayas · poncho · overol · antibalas · nada
//   abajo   pantalon · short · pollera · vestido · bombacha · malla · boxer        tela2  segundo color de la prenda
//   gorro   gorra · gorraatras · sombrero · boina · casco · panuelo · vincha · capucha · quepis · plumas        colGorro
//   extras  mochila · cartera · bolsa · maletin · anteojos · negros · barba · bigote · mate · baston · auriculares · acordeon · camara · caja · panuelito · estetoscopio
//   bestia  true: lobizón (hocico, orejas, garras, lomo y cola; con cuerpo 'bestia')        blanco  color del blanco del ojo
//   aro     color de un arito en una sola oreja        bigote  alto del bigote (0.35 = tupido)
//   paso    velocidad al caminar (1 = normal)
(function () {
  'use strict';
  const T = window.THREE, TAU = Math.PI * 2;
  const pick = a => a[Math.floor(Math.random() * a.length)], prob = p => Math.random() < p;
  const G = window.GENTE = { talla: 1 };
  const cols = new Map();
  const col = (hex, k = 1) => { const id = hex + k; let c = cols.get(id); if (!c) { c = new T.Color(hex).multiplyScalar(k); cols.set(id, c); } return c; };

  // ================================================================ huesos: [padre, x, y, z]; y de los brazos depende del ancho
  const RAIZ = 0, PIE1 = 1, PIE2 = 2, CAN1 = 3, CAN2 = 4, BRA1 = 5, BRA2 = 6, ANT1 = 7, ANT2 = 8, CAB = 9;
  const CUERPOS = { // alto total, ancho de hombros, espesor, panza, cabeza
    medio: [1, 1, 1, 0, 1], flaco: [1.03, 0.86, 0.9, 0, 0.96], grande: [1.08, 1.22, 1.2, 1, 1], alto: [1.13, 0.98, 1, 0, 0.94], bajo: [0.9, 1.06, 1.08, 0.7, 1.04], nene: [0.72, 0.84, 0.94, 0, 1.24], bestia: [1.6, 1.34, 1.35, 0, 1.12],
  };

  // ================================================================ un aspecto → piezas
  const hechos = new WeakMap();
  function armar(o) {
    let m = hechos.get(o); if (m) return m;
    const [alto, W, D, panza, cab] = CUERPOS[o.cuerpo] || CUERPOS.medio, f = o.figura === 'f', P = [];
    const skin = o.skin || '#d8a878', hair = o.hair || '#1a1a1a', shirt = o.shirt || '#30c0e8', pants = o.pants || '#2a3a6a', arr = o.arriba || 'remera', aba = o.abajo || 'pantalon';
    const ex = o.extras || [], hay = e => ex.includes(e), t2 = o.tela2 || '#f2f2ee', zap = o.zapatos || o.shoes || '#2a2420';
    // formas: c caja biselada · b bola · l cilindro · k cono truncado (más ancho abajo)
    const p = (hueso, forma, x, y, z, sx, sy, sz, c, k = 1, rx = 0, ry = 0, cara = false) => {
      const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)), new T.Vector3(sx, sy, sz));
      P.push({ hueso, forma, M, col: col(c, k), cara });
    };
    // ---- piernas
    const corto = aba === 'short' || aba === 'malla' || aba === 'boxer', falda = aba === 'pollera' || aba === 'vestido';
    const lw = aba === 'bombacha' ? 2.5 : 1.85 * (0.4 + 0.6 * W), telaP = aba === 'boxer' ? (o.boxer || '#3a78c8') : pants;
    for (const [mu, ca] of [[PIE1, CAN1], [PIE2, CAN2]]) {
      p(mu, 'c', 0, 0, -0.95, lw + 0.05, lw, 2.1, falda || corto ? skin : telaP);
      if (corto) p(mu, 'c', 0, 0, aba === 'malla' ? -0.3 : -0.65, lw + 0.35, lw + 0.25, aba === 'malla' ? 0.8 : 1.7, telaP);
      p(ca, 'c', 0, 0, -0.75, lw - (aba === 'bombacha' ? 0 : 0.2), lw - (aba === 'bombacha' ? 0 : 0.2), 1.7, falda || corto ? skin : telaP);
      if (o.medias) p(ca, 'c', 0, 0, -0.95, lw, lw, 1.1, o.medias);
      if (aba === 'bombacha' || o.botas) p(ca, 'c', 0, 0, -1.15, lw - 0.35, lw - 0.35, 1.3, zap);
      if (o.descalzo) p(ca, 'c', 0.35, 0, -1.65, 2.3, 1.5, 0.6, skin, 0.95); else { p(ca, 'c', 0.42, 0, -1.55, 2.6, 1.75, 0.8, zap); p(ca, 'c', 0.42, 0, -1.88, 2.7, 1.85, 0.25, o.suela || '#e8e6e0'); }
    }
    // ---- torso
    const tw = 4.6 * W, td = 2.35 * D, desnudo = arr === 'nada', base = desnudo ? skin : arr === 'traje' || arr === 'campera' ? shirt : arr === 'overol' ? t2 : shirt;
    p(RAIZ, 'c', 0, 0, 6.75, td, tw, 2.1, base);
    p(RAIZ, 'c', 0, 0, 5.1, td * 0.95, tw * (f ? 0.82 : 0.95), 1.7, arr === 'musculosa' && f && o.ombligo ? skin : base);
    p(RAIZ, 'c', 0, 0, 4.2, td * 0.98, tw * (f ? 0.98 : 0.93), 1, falda ? (aba === 'vestido' ? shirt : pants) : telaP);
    if (panza && arr !== 'rayas') p(RAIZ, 'b', 0.5 * D, 0, 5.3, td + 0.7 * panza, tw * 0.96, 3 + 0.3 * panza, arr === 'chaleco' ? o.chaleco || '#f07818' : base);
    if (f && !desnudo) p(RAIZ, 'c', td * 0.42, 0, 6.65, 0.9, tw * 0.74, 1.1, base, 1.02);
    if (!falda && !corto && arr !== 'guardapolvo' && !panza) p(RAIZ, 'c', 0, 0, 4.72, td + 0.12, tw * (f ? 0.9 : 0.97), 0.35, aba === 'bombacha' ? '#b02a2a' : '#2a201a');
    p(RAIZ, 'l', 0, 0, 7.75, 1.5, 1.5, 0.6, skin, 0.92);
    if (falda) { const l = o.largo || (aba === 'vestido' ? 2.9 : 2.7); p(RAIZ, 'k', 0, 0, 4.8 - l / 2, 3.9 * D + 0.6, tw + 1.3, l + 0.2, aba === 'vestido' ? shirt : pants); if (o.tela2) p(RAIZ, 'l', 0, 0, 4.8 - l, 3.9 * D + 0.7, tw + 1.4, 0.4, t2); }
    // ---- prendas
    const fr = td / 2, frente = (y, z, sy, sz, c, g = 0.16) => p(RAIZ, 'c', fr + (panza && arr !== 'rayas' && z < 6.4 ? 0.75 : 0.03), y, z, g, sy, sz, c);
    if (arr === 'camisa' || arr === 'floreada') { frente(0, 6.2, 0.3, 3, shirt === '#f2f2ee' ? '#c8ccd4' : '#f2f2ee'); p(RAIZ, 'c', 0.5, 0, 7.75, 1.6, 2.4, 0.4, shirt, 1.08); if (o.corbata) { frente(0, 6.3, 0.75, 2.5, o.corbata, 0.3); } }
    if (arr === 'floreada') for (let i = 0; i < 7; i++) { const y = ((i * 0.37) % 1 - 0.5) * tw * 0.85, z = 4.9 + (i * 0.61 % 1) * 2.7; frente(y, z, 0.7, 0.7, i % 2 ? t2 : '#f0d040', 0.2); p(RAIZ, 'c', -fr, -y, z, 0.2, 0.7, 0.7, i % 2 ? t2 : '#f0d040'); }
    if (arr === 'traje') { frente(0, 6.6, 1.5, 2.3, '#f2f2ee'); frente(0, 6.5, 0.6, 2.4, o.corbata || '#a02a2a', 0.34); p(RAIZ, 'c', 0, 0, 4.4, td + 0.35, tw * 0.98, 1.5, shirt); frente(0, 4.9, 0.3, 0.3, '#1a1a1a', 0.5); }
    if (arr === 'campera') { frente(0, 6.2, 1, 3.2, t2); p(RAIZ, 'c', 0, 0, 4.7, td + 0.35, tw + 0.1, 0.7, shirt, 0.75); p(RAIZ, 'c', -0.2, 0, 7.8, 2.3, 2.9, 0.6, shirt, 0.85); }
    if (arr === 'delantal') { frente(0, 5.4, tw * 0.7, 3.6, t2, 0.35); p(RAIZ, 'c', fr + 0.3, 0, 3.3, 0.3, tw * 0.8, 2.4, t2); p(RAIZ, 'c', -fr - 0.05, 0, 4.9, 0.3, 1.8, 0.9, t2); }
    if (arr === 'chaleco' || arr === 'antibalas') { const c = arr === 'chaleco' ? '#f07818' : '#15171f'; p(RAIZ, 'c', 0, 0, 6.2, td + 0.5 + panza, tw * 0.94, 3.1, o.chaleco || c); if (arr === 'chaleco') { p(RAIZ, 'c', 0, 0, 5.7, td + 0.62 + panza, tw * 0.95, 0.5, '#f4f4a0'); for (const s of [1, -1]) p(RAIZ, 'c', 0, s * tw * 0.27, 6.9, td + 0.62 + panza, 0.5, 1.9, '#f4f4a0'); } else { for (const s of [-1, 0, 1]) p(RAIZ, 'c', fr + 0.35, s * tw * 0.27, 5.3, 0.6, 0.95, 1, '#2a2e3a'); p(RAIZ, 'c', -fr - 0.27, 0, 6.8, 0.12, tw * 0.6, 0.8, '#f2f2ee'); } }
    if (arr === 'guardapolvo') { p(RAIZ, 'c', 0, 0, 3.6, td + 0.6, tw + 0.2, 2.7, shirt); frente(0, 5, 0.25, 5, '#c8ccd4', 0.75); frente(tw * 0.24, 6.7, 0.9, 0.8, '#dfe3ea'); }
    if (arr === 'ambo') { frente(0, 7.3, 1.1, 0.9, skin); frente(-tw * 0.24, 6.6, 0.9, 0.7, '#f2f2ee'); p(RAIZ, 'c', 0, 0, 4.4, td + 0.3, tw * 0.98, 1.2, shirt); }
    if (arr === 'rayas') for (const s of [-1, 0, 1]) p(RAIZ, 'c', 0, s * tw * 0.31, 6.2, td + 0.08 + panza, tw * 0.16, 3.05, t2);
    if (arr === 'poncho') { p(RAIZ, 'k', 0, 0, 6.2, td + 3.4, tw + 3.4, 3.2, shirt); p(RAIZ, 'l', 0, 0, 5, td + 3.5, tw + 3.5, 0.4, t2); p(RAIZ, 'l', 0, 0, 5.8, td + 3, tw + 3, 0.35, '#1a1a1a'); }
    if (arr === 'overol') { frente(0, 5.7, tw * 0.64, 2.3, pants, 0.3); for (const s of [1, -1]) p(RAIZ, 'c', 0, s * tw * 0.27, 7, td + 0.3, 0.6, 1.8, pants); p(RAIZ, 'c', 0, 0, 4.8, td + 0.2 + panza, tw * 0.98, 1, pants); }
    if (o.vivo) frente(tw * 0.0, 6.6, tw * 0.6, 0.55, o.vivo); // franja o estampa del pecho
    if (hay('panuelito')) { p(RAIZ, 'c', 0.2, 0, 7.75, 2.2, 2.7, 0.55, o.colPanuelo || '#d02a2a'); frente(0, 7, 0.8, 1.3, o.colPanuelo || '#d02a2a', 0.4); }
    if (hay('estetoscopio')) { for (const s of [1, -1]) frente(s * 0.8, 7, 0.22, 1.7, '#1a1a22', 0.3); frente(0.8, 6, 0.6, 0.6, '#c8d0d8', 0.35); }
    if (o.placa) frente(tw * 0.25, 6.9, 0.6, 0.6, '#f0c020', 0.4);
    // ---- brazos
    const by = tw / 2 + 0.72, bw = 1.45 * (0.5 + 0.5 * W), manga = desnudo || arr === 'musculosa' || o.sinMangas ? 0 : o.manga !== undefined ? o.manga : ['campera', 'traje', 'guardapolvo'].includes(arr) || (arr === 'camisa' && o.corbata) ? 2 : 1;
    const telaM = arr === 'overol' ? t2 : shirt;
    for (const [br, an] of [[BRA1, ANT1], [BRA2, ANT2]]) {
      p(br, 'c', 0, 0, -0.75, bw, bw, 2.1, manga === 2 ? telaM : skin); if (manga === 1) p(br, 'c', 0, 0, -0.35, bw + 0.25, bw + 0.25, 1.5, telaM);
      p(an, 'c', 0, 0, -0.7, bw - 0.12, bw - 0.12, 1.7, manga === 2 ? telaM : skin); p(an, 'c', 0, 0, -1.65, bw - 0.1, bw, 0.75, o.guantes || skin);
    }
    // ---- cabeza (relativa al cuello, z = 7.6)
    const q = (forma, x, y, z, sx, sy, sz, c, k, rx, ry, cara) => p(CAB, forma, x, y, z, sx, sy, sz, c, k, rx, ry, cara);
    q('c', 0, 0, 1.6, 3.1, 3.1, 3.1, skin, 1, 0, 0, true); for (const s of [1, -1]) q('c', 0, s * 1.62, 1.5, 0.7, 0.35, 0.8, skin, 0.94);
    if (!o.negros && !hay('negros')) for (const s of [1, -1]) { q('c', 1.54, s * 0.75, 1.75, 0.12, 0.85, 0.75, o.blanco || '#ffffff', 1, 0, 0, true); q('c', 1.59, s * 0.68, 1.72, 0.14, 0.48, 0.68, o.ojos || '#1a1a22', 1, 0, 0, true); q('c', 1.6, s * 0.75, 2.32, 0.14, 0.9, 0.22, hair, 0.85, 0, 0, true); }
    q('c', 1.7, 0, 1.25, 0.4, 0.55, 0.6, skin, 0.93); q('c', 1.56, 0, 0.62, 0.1, f ? 0.95 : 1.1, 0.26, f ? (o.labios || '#b8404a') : '#8a4a3a', 1, 0, 0, true);
    if (f && o.aros) for (const s of [1, -1]) q('b', 0.1, s * 1.9, 0.85, 0.45, 0.45, 0.55, o.aros);
    if (o.aro) q('b', 0.1, 1.85, 0.95, 0.35, 0.3, 0.4, o.aro); // uno solo, de cualquier figura
    if (hay('barba')) { q('c', 0.55, 0, 0.35, 2.3, 3.3, 1.05, hair); q('c', 1.68, 0, 0.62, 0.2, 1.1, 0.26, '#8a4a3a'); }
    if (hay('bigote')) q('c', 1.68, 0, 0.92, 0.3, 1.5, o.bigote || 0.35, hair);
    if (hay('anteojos') || hay('negros')) { const n = hay('negros'); for (const s of [1, -1]) { q('c', 1.72, s * 0.76, 1.75, 0.12, 1.2, 0.95, '#1a1a22'); q('c', 1.76, s * 0.76, 1.75, 0.12, 0.9, 0.65, n ? '#2a3448' : '#bfe0f0'); q('c', 0.8, s * 1.62, 1.85, 1.9, 0.14, 0.2, '#1a1a22'); } q('c', 1.72, 0, 1.85, 0.12, 0.5, 0.2, '#1a1a22'); }
    // ---- pelo
    const gor = o.gorro, tapa = gor && gor !== 'vincha' && gor !== 'plumas', pl = tapa && { cresta: 'rapado', rodete: 'corto', afro: 'melena', rizado: 'corto', revuelto: 'corto', rulos: f ? 'melena' : 'corto' }[o.pelo] || o.pelo || 'corto';
    const casquete = (k = 1) => { if (!tapa) { q('c', -0.15, 0, 3.15, 3.35, 3.35, 0.8, hair, k); q('c', 1.45, 0, 2.85, 0.45, 3.15, 0.45, hair, k); } q('c', -1.45, 0, 2.05, 0.6, 3.35, 2.2, hair, k); for (const s of [1, -1]) q('c', -0.55, s * 1.58, 2.45, 1.9, 0.3, 1.2, hair, k); };
    if (pl === 'corto') { casquete(); if (!tapa && o.jopo) q('c', 0.9, 0, 3.65, 1.7, 2.7, 0.75, hair, 1.08); }
    else if (pl === 'revuelto') { // corto y despeinado: mechones torcidos arriba, flequillo desparejo y patillas
      casquete(); for (const [x, y, z, sx, sy, sz, k, rx, ry] of [[0.7, -0.9, 3.65, 1.9, 1.3, 0.9, 1.25, 0.25, 0.2], [0.8, 0.45, 3.8, 2, 1.4, 1, 1, -0.2, 0.3], [0.5, 1.4, 3.5, 1.8, 0.9, 0.9, 1.3, -0.45, 0], [-0.8, -0.7, 3.75, 1.7, 1.7, 0.9, 1, 0.2, -0.25], [-0.8, 0.9, 3.7, 1.7, 1.5, 0.9, 1.2, -0.3, -0.2],
        [1.65, -1, 2.75, 0.4, 0.9, 0.85, 1, 0.3, 0], [1.68, 0.05, 2.9, 0.4, 0.9, 0.7, 1.25, 0.35, 0], [1.65, 1.05, 2.8, 0.4, 0.8, 0.9, 1, -0.3, 0]]) q('c', x, y, z, sx, sy, sz, hair, k, rx, ry);
      for (const s of [1, -1]) { q('c', -0.3, s * 1.75, 2.6, 2.1, 0.45, 1.3, hair, 1.15, s * -0.12); q('c', -0.9, s * 1.72, 1.6, 1, 0.35, 1.3, hair); } }
    else if (pl === 'largo') { casquete(); q('c', -1.55, 0, 0.7, 0.95, 3.5, 4.4, hair); for (const s of [1, -1]) q('c', -0.65, s * 1.7, 1.1, 1.6, 0.5, 3.6, hair, 0.94); }
    else if (pl === 'melena') { casquete(); q('c', -1.35, 0, 1.35, 1.2, 4, 2.9, hair); for (const s of [1, -1]) q('c', -0.15, s * 1.85, 1.35, 2.5, 0.65, 2.5, hair, 0.95); }
    else if (pl === 'rodete') { casquete(); q('b', -1.1, 0, 3.75, 1.9, 1.9, 1.8, hair, 0.95); }
    else if (pl === 'colita') { casquete(); q('c', -1.95, 0, 2.6, 0.7, 0.9, 0.8, o.colGomita || '#e04a8a'); q('c', -2.45, 0, 1.25, 1, 1.15, 3.1, hair, 0.96, 0, 0.25); }
    else if (pl === 'trenzas') { casquete(); for (const s of [1, -1]) { q('c', -0.7, s * 1.95, 0.5, 0.85, 0.85, 2.9, hair); q('c', -0.7, s * 1.95, -0.85, 0.95, 0.95, 0.4, o.colGomita || '#f0c030'); } }
    else if (pl === 'rulos') { if (tapa) q('b', -0.6, 0, 1.7, 3.9, 4.5, 2.8, hair); else { q('b', -0.65, 0, 2.7, 4, 4.3, 3.2, hair); for (const s of [1, -1]) { q('b', -0.5, s * 1.7, 1.9, 2.3, 1.7, 2.2, hair, 0.93); q('b', 0.7, s * 0.8, 3.5, 1.9, 1.9, 1.5, hair, 1.08); } } }
    else if (pl === 'rizado') { // rulos marcados: muchas bolitas sueltas sobre el casquete
      casquete(); for (let i = 0; i < 26; i++) { const h = 1 - (i + 0.5) / 26, r = Math.sqrt(1 - h * h), a = i * 2.39996, x = Math.cos(a) * r, y = Math.sin(a) * r; if (x > 0.45 && h < 0.5) continue; q('b', -0.25 + x * 2, y * 2.1, 1.7 + h * 2.5, 1.35, 1.35, 1.3, hair, i % 3 ? 1 : 1.9); }
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) q('b', -1.5 + i * 0.75, s * 1.9, 1.5 + (i % 2) * 0.5, 1.2, 1, 1.3, hair, i % 2 ? 1.9 : 1); }
    else if (pl === 'afro') { q('b', -0.75, 0, 2.7, 4.7, 5.4, tapa ? 3 : 4.6, hair); }
    else if (pl === 'calva') { q('c', -1.4, 0, 1.7, 0.6, 3.35, 1.3, hair); for (const s of [1, -1]) q('c', -0.5, s * 1.6, 1.95, 1.8, 0.35, 0.9, hair); if (!tapa) q('c', -0.1, 0, 3.2, 2.5, 2.5, 0.3, skin, 1.08); }
    else if (pl === 'rapado') { if (!tapa) q('c', -0.15, 0, 2.95, 3.2, 3.2, 0.6, hair, 1.35); q('c', -1.4, 0, 2.1, 0.4, 3.2, 1.8, hair, 1.35); }
    else if (pl === 'cresta') { q('c', -0.15, 0, 2.95, 3.2, 3.2, 0.5, hair, 1.35); q('c', -0.2, 0, 3.7, 3.2, 0.9, 1.5, o.colCresta || hair); }
    if (o.bestia) { // lobizón: hocico con colmillos, orejas en punta, melena en el lomo, manos con garras y cola
      const osc = '#15110f', dien = '#f4ecd8';
      q('c', 2.35, 0, 1.15, 2, 1.7, 1.05, skin, 1.12); q('c', 2.1, 0, 0.35, 1.7, 1.4, 0.45, skin, 0.85, 0, 0.16); q('c', 3.35, 0, 1.55, 0.45, 0.85, 0.5, osc); q('c', 2.2, 0, 0.68, 1.8, 1.45, 0.2, '#7a1c1c');
      for (const s of [1, -1]) { q('k', 3, s * 0.6, 0.4, 0.3, 0.3, 0.75, dien, 1, Math.PI); q('k', 2.7, s * 0.55, 0.75, 0.26, 0.26, 0.55, dien); q('k', -0.3, s * 1.25, 4, 0.9, 1.2, 2.3, skin, 1, s * -0.25); q('k', 0.05, s * 1.25, 3.9, 0.4, 0.7, 1.6, '#8a5a50', 1, s * -0.25); q('c', 1.65, s * 0.8, 2.3, 0.35, 1.25, 0.4, osc, 1, s * 0.3); q('c', 0.2, s * 1.9, 0.7, 1.9, 0.7, 1.9, hair, 0.85, s * 0.25); }
      p(RAIZ, 'b', -0.5, 0, 7.3, 3.9, tw * 1.08, 2.9, hair, 0.85); for (let i = 0; i < 5; i++) p(RAIZ, 'k', -td / 2 - 0.35, (i % 2 - 0.5) * 0.9, 8 - i * 0.85, 1.1, 1.3, 1.7, hair, 0.72, 0, -0.9);
      p(RAIZ, 'c', td / 2, 0, 6.5, 0.7, tw * 0.55, 1.9, skin, 1.3); p(RAIZ, 'c', -td / 2 - 0.9, 0, 3.7, 2.6, 0.9, 0.9, hair, 0.9, 0, -0.5); p(RAIZ, 'b', -td / 2 - 2.5, 0, 2.9, 2.3, 1.4, 1.5, hair, 0.8, 0, -0.5);
      for (const an of [ANT1, ANT2]) { p(an, 'c', 0, 0, -1.9, bw + 0.35, bw + 0.35, 1, skin, 0.8); for (const s of [-1, 0, 1]) p(an, 'k', 0.35, s * 0.5, -2.75, 0.32, 0.32, 1.2, dien, 1, Math.PI); } for (const br of [BRA1, BRA2]) p(br, 'b', 0, 0, -0.1, bw + 0.9, bw + 0.9, 1.9, skin, 0.9);
      for (const ca of [CAN1, CAN2]) for (const s of [-1, 0, 1]) p(ca, 'k', 1.75, s * 0.5, -1.75, 0.3, 0.3, 0.8, dien, 1, 0, Math.PI / 2);
    }
    // ---- gorros
    const cg = o.colGorro || '#c83a3a';
    if (gor === 'gorra' || gor === 'gorraatras') { const s = gor === 'gorra' ? 1 : -1; q('c', -0.05, 0, 3.15, 3.5, 3.5, 1.3, cg); q('c', s * 2.2, 0, 2.7, 1.9, 2.9, 0.3, cg, 0.75); q('c', s * 1.72, 0, 3.2, 0.12, 1.1, 0.7, '#f2f2ee'); q('b', 0, 0, 3.85, 0.6, 0.6, 0.4, cg, 0.75); }
    else if (gor === 'sombrero') { q('l', 0, 0, 2.85, 6.6, 6.2, 0.35, cg, 0.95); q('k', 0, 0, 3.7, 3.9, 3.7, 1.7, cg); q('l', 0, 0, 3.15, 4, 3.8, 0.45, o.cinta || '#3a2418'); }
    else if (gor === 'boina') { q('b', -0.25, 0.15, 3.2, 4.4, 4.5, 1.6, cg); q('b', -0.25, 0.15, 4, 0.5, 0.5, 0.5, cg, 0.8); }
    else if (gor === 'casco') { q('b', -0.1, 0, 2.85, 4.1, 3.9, 3.2, cg); q('l', 0.25, 0, 2.75, 4.9, 4.3, 0.3, cg, 0.9); q('c', -0.1, 0, 4.2, 3, 0.6, 0.5, cg, 1.08); }
    else if (gor === 'panuelo') { q('b', -0.25, 0, 2.65, 3.9, 3.8, 2.5, cg); q('c', -1.6, 0, 1.5, 0.7, 2.6, 2.6, cg, 0.92); }
    else if (gor === 'vincha') q('c', 0, 0, 2.6, 3.35, 3.4, 0.5, cg);
    else if (gor === 'capucha') { q('c', -0.45, 0, 3.2, 3.4, 3.9, 0.9, cg); q('c', -1.7, 0, 1.6, 0.8, 3.9, 3.6, cg); for (const s of [1, -1]) q('c', -0.4, s * 1.85, 1.6, 2.7, 0.5, 3.4, cg, 0.94); }
    else if (gor === 'quepis') { q('c', 0, 0, 3.05, 3.45, 3.45, 0.7, cg, 0.85); q('l', 0.1, 0, 3.65, 4.2, 4.2, 0.6, cg); q('c', 1.95, 0, 2.75, 1.2, 2.9, 0.25, '#0c0e16'); q('c', 1.85, 0, 3.3, 0.3, 0.8, 0.8, '#f0c020'); }
    else if (gor === 'plumas') { q('c', 0, 0, 3.1, 3.5, 3.6, 0.8, '#f0c020'); q('b', 1.75, 0, 3.4, 0.7, 0.9, 0.9, '#40d0e0'); const c = o.plumas || [cg, t2]; for (let i = -3; i <= 3; i++) { const a = i * 0.36, l = 5.4 - Math.abs(i) * 0.5; q('c', -0.5, -Math.sin(a) * (l / 2 + 0.6), 3.3 + Math.cos(a) * l / 2, 0.4, 1.15, l, c[(i + 4) % c.length], 1, a); } }
    if (hay('auriculares')) { q('c', -0.1, 0, tapa ? 4 : 3.75, 0.7, 3.7, 0.35, '#1a1a22'); for (const s of [1, -1]) { q('c', -0.1, s * 1.95, 2.8, 0.5, 0.35, 2.1, '#1a1a22'); q('l', -0.1, s * 1.95, 1.6, 1.4, 0.8, 1.4, o.colAuri || '#e04040'); } }
    // ---- lo que llevan
    const pose = Object.assign({}, o.pose);
    if (hay('mochila')) { const c = o.colMochila || '#3a5ab0'; p(RAIZ, 'c', -fr - 0.95, 0, 6, 1.9, tw * 0.74, 3.2, c); p(RAIZ, 'c', -fr - 1.95, 0, 5.3, 0.5, tw * 0.5, 1.5, c, 0.8); for (const s of [1, -1]) p(RAIZ, 'c', 0, s * tw * 0.33, 6.7, td + 0.35, 0.5, 2.3, c, 0.8); }
    if (hay('caja')) { p(RAIZ, 'c', -fr - 2.1, 0, 6.6, 4, 4.8, 4.4, o.colMochila || '#e8382a'); p(RAIZ, 'c', -fr - 2.1, 0, 8.9, 4.1, 4.9, 0.3, '#2a2a30'); p(RAIZ, 'c', -fr - 4.15, 0, 6.8, 0.15, 3, 1.4, '#f2f2ee'); }
    if (hay('cartera')) { const c = o.colCartera || '#8a3a2a'; p(RAIZ, 'c', 0.1, -by - 0.75, 4.3, 2.1, 0.9, 1.7, c); p(RAIZ, 'c', 0.1, -by * 0.52, 6.4, 0.3, 0.3, 5.2, c, 0.8, -0.72); }
    if (hay('acordeon')) { const c = o.colAcordeon || '#a8202a'; p(RAIZ, 'c', fr + 1.1, 1.9, 5.9, 1.9, 1.3, 3, c); p(RAIZ, 'c', fr + 1.1, -1.9, 5.9, 1.9, 1.3, 3, c); for (let i = -2; i <= 2; i++) p(RAIZ, 'c', fr + 1.1, i * 0.52, 5.9, 1.6, 0.3, 2.7, i % 2 ? '#f2f2ee' : '#1a1a22'); p(RAIZ, 'c', fr + 2.1, -1.9, 5.9, 0.15, 0.6, 2.4, '#ffffff'); pose.a1 = pose.a2 = -0.45; pose.c1 = pose.c2 = -1.25; }
    if (hay('camara')) { p(RAIZ, 'c', fr + 0.5, 0, 5.9, 0.9, 1.7, 1.1, '#1a1a22'); p(RAIZ, 'l', fr + 1.1, 0, 5.9, 0.7, 0.8, 0.8, '#5a6070', 1, 0, Math.PI / 2); }
    if (hay('bolsa')) { const c = o.colBolsa || '#f0f0e8'; p(ANT2, 'c', 0, 0, -3.2, 2.2, 1.1, 2.2, c); p(ANT2, 'c', 0, 0, -2, 1, 0.3, 0.5, c, 0.85); p(ANT2, 'b', 0.4, 0, -2.1, 0.9, 0.8, 0.9, '#4a9a3a'); }
    if (hay('maletin')) { p(ANT2, 'c', 0, 0, -3, 3.2, 0.9, 2.1, o.colMaletin || '#4a2e1c'); p(ANT2, 'c', 0, 0, -1.95, 1, 0.3, 0.3, '#1a1a1a'); }
    if (hay('baston')) { p(ANT1, 'l', 0.3, 0, -2.9, 0.4, 0.4, 4.6, '#6a4428', 1, 0, 0.3); pose.a1 = -0.25; pose.c1 = -0.25; }
    if (hay('mate')) { p(ANT1, 'k', 0.9, 0, -1.7, 0.9, 1.1, 1.1, '#6a3a1c', 1, 0, Math.PI / 2 + Math.PI); p(ANT1, 'c', 1.5, 0, -1.9, 1.5, 0.2, 0.2, '#d8dce4', 1, 0, 0.35); pose.a1 = -0.55; pose.c1 = -1.35;
      p(RAIZ, 'l', 0.8, -by + 0.1, 5.6, 1.35, 1.35, 3.4, o.colTermo || '#c8ccd4', 1, 0, 0.5); p(RAIZ, 'l', 1.7, -by + 0.1, 7.2, 1.1, 1.1, 0.7, '#1a1a22', 1, 0, 0.5); pose.a2 = -0.35; pose.c2 = -0.9; }
    m = { P, alto: alto * (o.escala || 1), by, cab, pose }; hechos.set(o, m); return m;
  }
  // los aspectos viejos (hat, glasses, beard, mustache, headband, style) siguen valiendo
  G.normal = o => {
    if (!o || o.listo) return o || {}; if (o._n) return o._n; const n = Object.assign({}, o), ex = (o.extras || []).slice(); n.listo = true;
    if (o.hat && !o.gorro) { n.gorro = 'sombrero'; n.colGorro = o.hat; } if (o.headband && !n.gorro) { n.gorro = 'vincha'; n.colGorro = o.headband; }
    if (o.glasses) ex.push('anteojos'); if (o.beard) ex.push('barba'); if (o.mustache) ex.push('bigote');
    if (o.style !== undefined && !o.pelo) n.pelo = ['corto', 'largo', 'cresta', 'calva'][o.style] || 'corto';
    n.extras = ex; Object.defineProperty(o, '_n', { value: n, enumerable: false }); return n;
  };

  // ================================================================ formas
  function biselada(b = 0.11) { // cubo de lado 1 con las aristas matadas
    const h = 0.5, i = h - b, S = [1, -1], pos = [], nor = [];
    const v = (e, s) => s.map((k, j) => k * (j === e ? h : i)), tri = (a, b2, c) => {
      const u = [0, 1, 2].map(j => b2[j] - a[j]), w = [0, 1, 2].map(j => c[j] - a[j]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const fuera = n[0] * (a[0] + b2[0] + c[0]) + n[1] * (a[1] + b2[1] + c[1]) + n[2] * (a[2] + b2[2] + c[2]) > 0; if (!fuera) { [b2, c] = [c, b2]; n = n.map(x => -x); }
      const l = Math.hypot(...n); pos.push(...a, ...b2, ...c); for (let k = 0; k < 3; k++) nor.push(n[0] / l, n[1] / l, n[2] / l); };
    const quad = (a, b2, c, d) => { tri(a, b2, c); tri(a, c, d); };
    for (let e = 0; e < 3; e++) for (const s of S) { const m = (x, y) => { const r = [0, 0, 0]; r[e] = s; r[(e + 1) % 3] = x; r[(e + 2) % 3] = y; return v(e, r); }; quad(m(1, 1), m(1, -1), m(-1, -1), m(-1, 1)); }
    for (let e = 0; e < 3; e++) for (const s of S) for (const t of S) { const f = (e + 1) % 3, g = (e + 2) % 3, m = (cara, x) => { const r = [0, 0, 0]; r[e] = x; r[f] = s; r[g] = t; return v(cara, r); }; quad(m(f, 1), m(f, -1), m(g, -1), m(g, 1)); }
    for (const x of S) for (const y of S) for (const z of S) tri(v(0, [x, y, z]), v(1, [x, y, z]), v(2, [x, y, z]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  let geos = null;
  const formas = () => geos || (geos = { c: biselada(), b: new T.SphereGeometry(0.5, 10, 7).toNonIndexed(), l: new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2).toNonIndexed(), k: new T.CylinderGeometry(0.37, 0.5, 1, 12).rotateX(Math.PI / 2).toNonIndexed() });

  // ================================================================ en la ciudad: una malla instanciada por forma
  const CUPO = { c: 7000, b: 900, l: 1200, k: 500 }, malla = {}, usados = {};
  const E = new T.Matrix4(), H = Array.from({ length: 10 }, () => new T.Matrix4()), W2 = new T.Matrix4(), L2 = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), va = new T.Vector3(), vs = new T.Vector3(), UNO = new T.Vector3(1, 1, 1),
    EY = new T.Vector3(0, 1, 0), EZ = new T.Vector3(0, 0, 1), EX = new T.Vector3(1, 0, 0), ct = new T.Color();
  let reloj = 0;
  G.iniciar = scene => {
    for (const k in CUPO) { const m = malla[k] = new T.InstancedMesh(formas()[k], new T.MeshLambertMaterial(), CUPO[k]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, ct.setRGB(1, 1, 1)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor.setUsage(T.DynamicDrawUsage); scene.add(m); usados[k] = 0; }
  };
  G.cuadro = t => { reloj = t; for (const k in usados) usados[k] = 0; };
  G.fin = () => { for (const k in usados) { const m = malla[k], n = m.count = usados[k]; if (!n) continue; m.instanceMatrix.updateRange.count = n * 16; m.instanceColor.updateRange.count = n * 3; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } };
  const poner = (forma, M, c, k) => { const i = usados[forma]; if (i >= CUPO[forma]) return; malla[forma].setMatrixAt(i, M); malla[forma].setColorAt(i, k === 1 ? c : ct.copy(c).multiplyScalar(k)); usados[forma]++; };
  const hueso = (i, padre, x, y, z, ry, rx, s) => { qa.setFromAxisAngle(EY, ry); if (rx) qa.multiply(qb.setFromAxisAngle(EX, rx)); L2.compose(va.set(x, y, z), qa, s ? vs.set(s, s, s) : UNO); H[i].multiplyMatrices(padre, L2); };
  // p: quien camina (x, y, z, a, anim…) · gun: brazo estirado para tirar
  G.dibujar = (p, o0, gun) => {
    const o = p.boxer ? (p._ob = p._ob || Object.assign({}, G.normal(o0), { arriba: 'nada', abajo: 'boxer', boxer: p.boxer, cuerpo: 'medio', extras: ['barba'], pelo: 'corto', zapatos: '#e8e8e8' })) : G.normal(o0), m = armar(o), caido = p.dead && !p.stand;
    // el juego avanza 60 veces por segundo y la pantalla puede dibujar más seguido: un cuadro sin paso nuevo no quiere decir que esté parado
    if (p._la !== undefined && p._la !== p.anim) p._andaT = reloj; p._la = p.anim; const anda = reloj - p._andaT < 0.1;
    const f = p.anim * Math.PI / 2, corre = !p.dead && (Math.hypot(p.vx || 0, p.vy || 0) > 70 || p.state === 'flee' || (o.paso || 1) > 1.6), mueve = anda && !(p.dead && !p.camina), am = mueve ? (corre ? 1.05 : 0.62) : 0, sw = Math.sin(f) * am, k = caido ? 0.8 : 1;
    const nino = 2.2 + ((p.x * 7 + p.y * 13) % 5 + 5) % 5 * 0.2, bob = mueve ? Math.abs(Math.cos(f)) * (corre ? 0.7 : 0.3) : caido ? 0 : Math.sin(reloj * nino) * 0.06;
    qa.setFromAxisAngle(EZ, -p.a); if (caido) qa.multiply(qb.setFromAxisAngle(EY, -Math.PI / 2)); else if (corre && mueve) qa.multiply(qb.setFromAxisAngle(EY, 0.14));
    if (p.inclina && !caido) qa.multiply(qb.setFromAxisAngle(EY, p.inclina)); const alto = p._alto = m.alto * (p.escala || 1) * G.talla; // talla: en primera persona la gente va a escala de las puertas
    E.compose(va.set(p.x, -p.y, (p.z || 0) + (p.salto || 0) + (caido ? 1.6 : bob)), qa, vs.set(alto, alto, alto)); H[0].copy(E);
    const P = m.pose, dobla = v => mueve ? Math.max(0, v) * (corre ? 1.5 : 0.8) : 0, c = Math.cos(f), estira = caido ? 0.35 : 0;
    hueso(PIE1, E, 0, 1.12, 3.95, sw, estira * 0.5); hueso(PIE2, E, 0, -1.12, 3.95, -sw, -estira * 0.5);
    hueso(CAN1, H[PIE1], 0, 0, -1.95, dobla(-c), 0); hueso(CAN2, H[PIE2], 0, 0, -1.95, dobla(c), 0);
    const codo = corre && mueve ? -1.5 : -0.18, baila = p.baila ? Math.sin(reloj * 6 + nino * 9) : 0;
    const a1 = gun ? -1.45 : p.garras ? -2.3 : p.saluda ? -2.7 : P.a1 !== undefined ? P.a1 : -sw * 0.9 - baila * 0.5, a2 = gun && p.dosManos ? -1.35 : p.garras ? -2.1 : P.a2 !== undefined ? P.a2 : sw * 0.9 + baila * 0.5;
    hueso(BRA1, E, 0, gun ? 3.05 : m.by, 7.5, a1, gun ? 0 : 0.07 + estira * 3); hueso(BRA2, E, 0, -m.by, 7.5, a2, gun && p.dosManos ? 0.75 : -0.07 - estira * 3);
    hueso(ANT1, H[BRA1], 0, 0, -1.7, gun ? 0 : p.saluda ? -0.3 + Math.sin(reloj * 8) * 0.35 : P.c1 !== undefined ? P.c1 : codo, 0); hueso(ANT2, H[BRA2], 0, 0, -1.7, P.c2 !== undefined ? P.c2 : codo, 0);
    hueso(CAB, E, 0, 0, 7.6, (corre && mueve ? -0.1 : 0) - (caido ? 0 : p.inclina || 0), 0, m.cab); if (!mueve && !caido) H[CAB].multiply(W2.makeRotationZ(Math.sin(reloj * 0.7 + nino * 11) * 0.22));
    for (const t of m.P) { W2.multiplyMatrices(H[t.hueso], t.M); poner(t.forma, W2, t.col, k); }
    if (p.aro) aro(p, m.alto);
  };
  G.cuerpo = E; // dónde quedó el último dibujado, con su inclinación y su tamaño: el arma se apoya ahí para no soltarse de la mano
  // quien da una misión: aro que gira en el piso y un signo de admiración que flota
  function aro(p, alto) {
    const c = col(p.aro), viva = p.aro !== '#9aa0a8';
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + reloj * 0.9; qa.setFromAxisAngle(EZ, a + Math.PI / 2); W2.compose(va.set(p.x + Math.cos(a) * 10, -p.y + Math.sin(a) * 10, (p.z || 0) + 0.5), qa, vs.set(2.9, 1.1, 0.7)); poner('c', W2, c, i % 2 ? 1.15 : 0.8); }
    if (!viva) return; const z = (p.z || 0) + 12.6 * alto + 1.6 + Math.sin(reloj * 3) * 0.7; qa.setFromAxisAngle(EZ, reloj * 1.6);
    W2.compose(va.set(p.x, -p.y, z + 3), qa, vs.set(1.7, 1.7, 3.6)); poner('c', W2, c, 1.3); W2.compose(va.set(p.x, -p.y, z), qa, vs.set(1.7, 1.7, 1.4)); poner('c', W2, c, 1.3);
  }

  // ================================================================ en las escenas 3D: una malla por hueso, en metros, mirando a +z
  // Devuelve { hueso: BufferGeometry } con colores por vértice; pivotes iguales a los de U.person. Sin la cara, que la pinta la escena.
  const PIV = { [RAIZ]: [0, 0, 3.9, 0.168], [PIE1]: [0, 0, 0, 0.228], [PIE2]: [0, 0, 0, 0.228], [BRA1]: [0, 0, 0, 0.172], [BRA2]: [0, 0, 0, 0.172], [CAB]: [0, 0, 0, 0.122] };
  // articulada: además devuelve canL, canR, antL y antR sueltas, con rodillas y codos (la usan los deportes, deporte3d.js)
  G.geometrias = (o0, conCara, articulada) => {
    const m = armar(G.normal(o0)), S = {}, v = new T.Vector3(), n = new T.Vector3(), N = new T.Matrix3(), M = new T.Matrix4(), J = articulada ? {} : { [CAN1]: [PIE1, -1.95], [CAN2]: [PIE2, -1.95], [ANT1]: [BRA1, -1.7], [ANT2]: [BRA2, -1.7] };
    for (const t of m.P) {
      if (t.cara && !conCara) continue; const j = J[t.hueso], h = j ? j[0] : t.hueso, [, , z0, kz] = PIV[h] || PIV[h === CAN1 || h === CAN2 ? PIE1 : BRA1]; M.copy(t.M); if (j) M.premultiply(W2.makeTranslation(0, 0, j[1]));
      const doblez = j && m.pose[t.hueso === ANT1 ? 'c1' : t.hueso === ANT2 ? 'c2' : '']; if (doblez) M.copy(t.M).premultiply(W2.makeRotationY(doblez * 0.6)).premultiply(L2.makeTranslation(0, 0, j[1]));
      const lin = t.col.clone().convertSRGBToLinear(), g = formas()[t.forma], A = g.attributes.position, B = g.attributes.normal, s = S[h] = S[h] || { pos: [], nor: [], col: [] }; N.getNormalMatrix(M);
      for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M); n.fromBufferAttribute(B, i).applyMatrix3(N).normalize(); s.pos.push(v.y * 0.116, (v.z - z0) * kz, v.x * 0.116); s.nor.push(n.y, n.z, n.x); s.col.push(lin.r, lin.g, lin.b); }
    }
    const R = {}; for (const [k, h] of [['torso', RAIZ], ['legL', PIE2], ['legR', PIE1], ['armL', BRA2], ['armR', BRA1], ['head', CAB], ...(articulada ? [['canL', CAN2], ['canR', CAN1], ['antL', ANT2], ['antR', ANT1]] : [])]) { const s = S[h], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(s.col, 3)); R[k] = g; }
    R.pose = m.pose; R.alto = m.alto; R.by = m.by * 0.116; R.cab = m.cab; return R;
  };

  // ================================================================ retratos: una foto del modelo, para los diálogos y el menú
  let est = null; const fotos = new Map(), FZ = { [RAIZ]: 0, [PIE1]: 3.95, [PIE2]: 3.95, [CAN1]: 2, [CAN2]: 2, [BRA1]: 7.5, [BRA2]: 7.5, [ANT1]: 5.8, [ANT2]: 5.8, [CAB]: 7.6 };
  G.foto = (o0, entero, tam = 160) => {
    const R3 = window.__game && window.__game.R3; if (!R3 || !R3.renderer) return null;
    const o = G.normal(o0), id = JSON.stringify(o) + (entero ? 1 : 0) + tam; if (fotos.has(id)) return fotos.get(id);
    if (!est) { est = { sc: new T.Scene(), cam: new T.PerspectiveCamera(24, 1, 1, 200) }; est.sc.background = new T.Color('#2b4468'); est.sc.add(new T.HemisphereLight(0xdfeaff, 0x8a7058, 0.75)); const l = new T.DirectionalLight(0xfff0d8, 0.62); l.position.set(20, 14, 22); est.sc.add(l); est.cam.up.set(0, 0, 1); est.mat = new T.MeshLambertMaterial({ vertexColors: true }); }
    const m = armar(o), pos = [], nor = [], cs = [], v = new T.Vector3(), n = new T.Vector3(), N = new T.Matrix3(), M = new T.Matrix4(), Q = m.pose;
    for (const t of m.P) {
      const an = t.hueso === ANT1 || t.hueso === ANT2, br = an || t.hueso === BRA1 || t.hueso === BRA2, s = [PIE1, CAN1, BRA1, ANT1].includes(t.hueso) ? 1 : [PIE2, CAN2, BRA2, ANT2].includes(t.hueso) ? -1 : 0;
      M.copy(t.M); if (t.hueso === CAB) M.premultiply(W2.makeScale(m.cab, m.cab, m.cab));
      if (br) { const c = Q[s > 0 ? 'c1' : 'c2'], a = Q[s > 0 ? 'a1' : 'a2']; if (an) M.premultiply(W2.makeRotationY(c !== undefined ? c : -0.18)).premultiply(L2.makeTranslation(0, 0, -1.7)); M.premultiply(W2.makeRotationY(a || 0)).premultiply(W2.makeRotationX(0.07 * s)).premultiply(L2.makeTranslation(0, s * m.by, 7.5)); }
      else M.premultiply(L2.makeTranslation(0, s * 1.12, FZ[t.hueso]));
      const g = formas()[t.forma], A = g.attributes.position, B = g.attributes.normal; N.getNormalMatrix(M);
      for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M).multiplyScalar(m.alto); n.fromBufferAttribute(B, i).applyMatrix3(N).normalize(); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); cs.push(t.col.r, t.col.g, t.col.b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
    const me = new T.Mesh(g, est.mat); est.sc.add(me);
    if (entero) { est.cam.position.set(34, 13, 14); est.cam.lookAt(0, 0, 6.4); if (o.gorro === 'plumas') { est.cam.position.set(42, 16, 17); est.cam.lookAt(0, 0, 8); } } else { const z = 9.1 * m.alto; est.cam.position.set(20, 6, z + 1.5); est.cam.lookAt(0, 0, z - 0.2); }
    const r = R3.renderer, S = tam * 2, rt = new T.WebGLRenderTarget(S, S), px = new Uint8Array(S * S * 4), antes = r.getRenderTarget(), sombra = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(rt); r.clear(); r.render(est.sc, est.cam); r.readRenderTargetPixels(rt, 0, 0, S, S, px); r.setRenderTarget(antes); r.shadowMap.autoUpdate = sombra; est.sc.remove(me); g.dispose(); rt.dispose();
    const a = document.createElement('canvas'); a.width = a.height = S; const ga = a.getContext('2d'), im = ga.createImageData(S, S); for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); ga.putImageData(im, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = tam; const gc = c.getContext('2d'); gc.imageSmoothingQuality = 'high'; gc.drawImage(a, 0, 0, tam, tam); if (fotos.size > 80) fotos.clear(); fotos.set(id, c); return c;
  };

  // ================================================================ quiénes andan por la calle
  const PIEL = ['#f0c8a0', '#e0b088', '#d8a878', '#c08a60', '#a87850', '#8a5a3a', '#6a4430'], PELO = ['#2a1a10', '#1a1a1a', '#1a1a1a', '#5a3a20', '#3a2418', '#a87830', '#8a3a1c'], CANAS = ['#d8d8d8', '#ececec', '#a8a8a8'], VIVOS = ['#d84040', '#4070d8', '#40a860', '#e8c040', '#8848c0', '#e07830', '#40b8c8', '#e86aa0', '#f2f2ee', '#303038'],
    JEAN = ['#2a3a6a', '#3a4a7a', '#22242e', '#5a6a8a', '#4a4034'], CLARO = ['#f2f2ee', '#c8dcf0', '#f0e0c8', '#e0c8e0', '#c8e4d0'], F = ['largo', 'colita', 'melena', 'rodete', 'rulos', 'trenzas', 'largo', 'afro'], V = ['corto', 'corto', 'rapado', 'rulos', 'corto', 'afro', 'cresta'];
  const quien = (f = prob(0.5), mayor) => ({ skin: pick(PIEL), hair: pick(mayor ? CANAS : PELO), figura: f ? 'f' : undefined, pelo: pick(f ? F : V), jopo: prob(0.4), aros: f && prob(0.6) ? pick(['#f0c030', '#f2f2ee', '#e04a8a']) : undefined, colGomita: pick(VIVOS), zapatos: pick(['#2a2420', '#e8e6e0', '#c83a3a', '#3a4a7a', '#4a3020']) });
  const con = (...a) => Object.assign(...a);
  const TIPOS = {
    joven: () => { const q = quien(false); return con(q, { shirt: pick(VIVOS), pants: pick(JEAN), cuerpo: pick(['medio', 'flaco', 'alto']), arriba: pick(['remera', 'remera', 'campera', 'camisa', 'musculosa']), tela2: pick(VIVOS), abajo: prob(0.35) ? 'short' : 'pantalon', vivo: prob(0.3) ? pick(VIVOS) : undefined, gorro: prob(0.4) ? pick(['gorra', 'gorraatras', 'capucha']) : undefined, colGorro: pick(VIVOS), extras: [prob(0.3) && 'mochila', prob(0.2) && 'auriculares', prob(0.2) && 'barba', prob(0.2) && 'negros'].filter(Boolean), colMochila: pick(VIVOS) }); },
    piba: () => { const q = quien(true), ab = pick(['pantalon', 'short', 'pollera', 'vestido', 'vestido']); return con(q, { shirt: pick(VIVOS), pants: pick([...JEAN, '#d84a8a', '#f2f2ee']), cuerpo: pick(['medio', 'flaco', 'bajo']), arriba: pick(['remera', 'musculosa', 'campera']), sinMangas: ab === 'vestido', ombligo: prob(0.3), tela2: pick(CLARO), abajo: ab, extras: [prob(0.5) && 'cartera', prob(0.2) && 'negros', prob(0.15) && 'auriculares'].filter(Boolean), colCartera: pick(VIVOS) }); },
    vecina: () => con(quien(true, true), { pelo: pick(['rodete', 'rulos', 'melena']), shirt: pick(['#c86a8a', '#7a5ab0', '#4a8a9a', '#d88a4a', '#f0e0c8']), pants: pick(['#5a4a7a', '#7a4a4a', '#3a5a5a', '#2a2a3a']), cuerpo: pick(['bajo', 'bajo', 'medio']), arriba: pick(['camisa', 'delantal', 'floreada']), tela2: pick(CLARO), abajo: pick(['pollera', 'vestido', 'pollera']), largo: 3, extras: [pick(['cartera', 'bolsa']), prob(0.5) && 'anteojos'].filter(Boolean), paso: 0.7 }),
    jubilado: () => con(quien(false, true), { pelo: pick(['calva', 'calva', 'corto']), shirt: pick([...CLARO, '#8a7a5a', '#6a8a6a']), pants: pick(['#5a5040', '#4a4a4a', '#3a3a4a']), cuerpo: pick(['bajo', 'medio', 'grande', 'flaco']), arriba: pick(['camisa', 'camisa', 'campera']), gorro: prob(0.55) ? pick(['boina', 'sombrero', 'boina']) : undefined, colGorro: pick(['#4a4034', '#2a2a30', '#6a5a40', '#d8c8a0']), extras: [prob(0.5) && 'baston', prob(0.5) && 'bigote', prob(0.5) && 'anteojos'].filter(Boolean), paso: 0.6 }),
    escolar: () => { const f = prob(0.5); return con(quien(f), { pelo: f ? pick(['trenzas', 'colita', 'melena']) : pick(['corto', 'rulos']), cuerpo: 'nene', shirt: '#f6f6f2', pants: pick(JEAN), arriba: 'guardapolvo', extras: ['mochila'], colMochila: pick(VIVOS), paso: 1.15 }); },
    nene: () => con(quien(), { cuerpo: 'nene', shirt: pick(VIVOS), pants: pick(VIVOS), tela2: '#f2f2ee', arriba: pick(['remera', 'rayas']), abajo: 'short', gorro: prob(0.3) ? 'gorra' : undefined, colGorro: pick(VIVOS), paso: 1.4 }),
    oficina: () => { const f = prob(0.5); return con(quien(f), f ? { pelo: pick(['rodete', 'melena', 'largo']), shirt: pick(CLARO), pants: pick(['#22242e', '#4a4a5a', '#6a3a4a']), arriba: 'camisa', manga: 2, abajo: pick(['pollera', 'pantalon']), extras: ['cartera', prob(0.4) && 'anteojos'].filter(Boolean) } : { pelo: pick(['corto', 'calva']), shirt: pick(['#2a2e40', '#4a4a52', '#5a4a3a']), pants: '#2a2e3a', arriba: pick(['traje', 'camisa']), corbata: pick(['#a02a2a', '#2a5aa0', '#c8a030', '#2a7a4a']), extras: ['maletin'], zapatos: '#1a1614' }); },
    obrero: () => con(quien(false), { shirt: pick(['#4a6a9a', '#8a8a80', '#5a5a5a']), pants: pick(['#3a4a6a', '#5a5040']), cuerpo: pick(['medio', 'grande']), arriba: 'chaleco', gorro: 'casco', colGorro: pick(['#f0c020', '#f2f2ee', '#3a7ac8']), botas: true, zapatos: '#6a4a28', extras: prob(0.4) ? ['bigote'] : [] }),
    salud: () => { const f = prob(0.6), c = pick(['#4ab0a8', '#5a8ad0', '#c87aa8', '#f2f2ee']); return con(quien(f), { shirt: c, pants: c, arriba: 'ambo', zapatos: '#f2f2ee', extras: prob(0.7) ? ['estetoscopio'] : ['mate'] }); },
    gaucho: () => con(quien(false, prob(0.4)), { shirt: pick(['#f2f2ee', '#c8b890', '#7a9ab8']), pants: pick(['#4a4034', '#2a2a30', '#8a7a5a']), arriba: prob(0.25) ? 'poncho' : 'camisa', tela2: '#f0e0b0', abajo: 'bombacha', gorro: pick(['sombrero', 'sombrero', 'boina']), colGorro: pick(['#2a2420', '#8a6a40', '#d8c8a0']), zapatos: '#3a2418', extras: ['panuelito', prob(0.6) && 'bigote'].filter(Boolean), colPanuelo: pick(['#d02a2a', '#3a7ac8', '#2a2a30']), paso: 0.85 }),
    musiquero: () => con(quien(false, prob(0.5)), { shirt: '#f2f2ee', pants: '#2a2420', arriba: 'camisa', abajo: 'bombacha', gorro: 'sombrero', colGorro: '#2a2420', zapatos: '#2a1a10', extras: ['panuelito', 'acordeon', 'bigote'], colAcordeon: pick(['#a8202a', '#2a4aa0', '#2a7a4a']), paso: 0.6 }),
    corredor: () => { const f = prob(0.5); return con(quien(f), { pelo: f ? 'colita' : pick(['corto', 'rapado']), shirt: pick(['#f0f040', '#ff6a3a', '#40e0a0', '#40b0ff', '#ff5aa8']), pants: '#22242e', cuerpo: 'flaco', arriba: 'musculosa', abajo: 'short', ombligo: f, gorro: prob(0.6) ? 'vincha' : undefined, colGorro: '#f2f2ee', medias: '#f2f2ee', zapatos: pick(['#ff5a3a', '#40e0a0', '#f2f2ee']), extras: prob(0.4) ? ['auriculares'] : [], paso: 2.1 }); },
    matero: () => con(prob(0.5) ? TIPOS.joven() : TIPOS.piba(), { extras: ['mate'], abajo: 'short', gorro: undefined, colTermo: pick(['#c8ccd4', '#2a7a4a', '#c83a3a', '#3a3a44']), paso: 0.7 }),
    playa: () => { const f = prob(0.5); return con(quien(f), { shirt: pick(VIVOS), pants: pick(VIVOS), cuerpo: pick(['medio', 'grande', 'flaco', 'bajo']), arriba: f ? 'musculosa' : 'nada', ombligo: true, abajo: f ? 'malla' : 'short', descalzo: true, gorro: prob(0.4) ? pick(['sombrero', 'gorra']) : undefined, colGorro: '#e8d8a0', extras: prob(0.6) ? ['negros'] : [], paso: 0.8 }); },
    hincha: () => con(quien(prob(0.3)), { shirt: pick(['#d02a2a', '#2a5ac8', '#f2f2ee', '#2a8a4a']), tela2: pick(['#f2f2ee', '#22242e', '#f0c030']), pants: '#22242e', arriba: 'rayas', cuerpo: pick(['medio', 'grande', 'flaco']), abajo: pick(['short', 'pantalon']), gorro: prob(0.4) ? 'gorraatras' : undefined }),
    turista: () => con(quien(), { shirt: pick(['#e85a3a', '#2a9ac8', '#3aa86a', '#c84a9a']), tela2: '#f2f2ee', pants: '#d8c8a0', cuerpo: pick(['grande', 'medio', 'alto']), arriba: 'floreada', abajo: 'short', gorro: 'sombrero', colGorro: '#ece0b8', medias: '#f2f2ee', extras: ['camara', prob(0.6) && 'negros'].filter(Boolean), paso: 0.75 }),
    reparto: () => con(quien(false), { shirt: '#e8382a', pants: '#22242e', arriba: 'campera', tela2: '#f2f2ee', gorro: 'casco', colGorro: pick(['#e8382a', '#22242e', '#f0c020']), extras: ['caja'], paso: 1.3 }),
    fiesta: () => { const f = prob(0.6); return con(quien(f), f ? { shirt: pick(['#d02a5a', '#22242e', '#e8c040', '#6a3ad0', '#40c8c0']), abajo: 'vestido', largo: 2.2, sinMangas: true, extras: ['cartera'], aros: '#f0c030', zapatos: '#c83a5a' } : { shirt: pick(['#22242e', '#6a2a4a', '#f2f2ee', '#2a3a6a']), pants: '#22242e', arriba: 'camisa', jopo: true, extras: prob(0.3) ? ['barba'] : [] }); },
    mecanico: () => con(quien(false), { shirt: '#3a5a8a', pants: '#3a5a8a', tela2: pick(['#c8c8c0', '#8a3a3a']), arriba: 'overol', cuerpo: pick(['grande', 'medio']), gorro: prob(0.5) ? 'gorraatras' : undefined, colGorro: '#2a2a30', extras: prob(0.5) ? ['barba'] : [] }),
  };
  G.TIPOS = TIPOS;
  // cuánto pesa cada tipo según el lugar y la hora
  const MEZCLA = {
    dia: { joven: 5, piba: 6, vecina: 4, jubilado: 3, escolar: 2, nene: 1, oficina: 3, obrero: 1.4, salud: 1, gaucho: 0.9, musiquero: 0.3, corredor: 0.4, matero: 1.2, hincha: 1.2, turista: 0.8, reparto: 0.8, mecanico: 1 },
    costa: { joven: 4, piba: 5, vecina: 1, jubilado: 1.4, nene: 1.4, corredor: 5, matero: 5, playa: 3, turista: 2, hincha: 1, musiquero: 0.4 },
    noche: { joven: 6, piba: 6, fiesta: 6, hincha: 1.4, reparto: 1.6, matero: 0.8, jubilado: 0.5, musiquero: 0.5, salud: 0.6 },
  };
  const BOLSA = new Map(); // unos cuantos de cada tipo, para no fabricar sprites sin fin
  G.tipo = (zona = 'dia') => { const M = MEZCLA[zona]; let s = 0; for (const k in M) s += M[k]; s *= Math.random(); for (const k in M) if ((s -= M[k]) <= 0) return k; return 'joven'; };
  G.alguien = zona => { const t = G.tipo(zona), o = TIPOS[t](); o.tipo = t; return o; };
  // sprites para un peatón nuevo en (x, y)
  G.vecino = (zona, hacer) => { const t = G.tipo(zona); let b = BOLSA.get(t); if (!b) BOLSA.set(t, b = []); if (b.length < 7) { const o = TIPOS[t](); o.tipo = t; b.push(hacer(o)); return b[b.length - 1]; } return pick(b); };

  // ---- la cana, por rol (la usa policia.js): agente, motorista, infante, gendarme. Cuatro de cada uno; devuelve lo mismo que pedSprites
  const CANA = {}, ROL = {
    agente: i => ({ shirt: '#24357a', pants: '#14183a', arriba: i > 1 ? 'antibalas' : 'camisa', placa: i < 2, gorro: i === 2 ? 'gorra' : 'quepis', colGorro: '#14183a', extras: [['negros'], [], ['bigote'], []][i] }),
    motorista: i => ({ shirt: '#1c2440', pants: '#14161e', arriba: 'campera', tela2: '#f0f060', gorro: 'casco', colGorro: '#f2f2ee', guantes: '#14161e', extras: i % 2 ? [] : ['negros'] }),
    infante: () => ({ shirt: '#1c2030', pants: '#1c2030', arriba: 'antibalas', manga: 2, gorro: 'casco', colGorro: '#12141c', guantes: '#12141c', extras: ['negros'] }),
    gendarme: i => ({ shirt: '#5a6238', pants: '#4a5230', arriba: 'antibalas', chaleco: '#3a4226', manga: 2, gorro: 'casco', colGorro: '#48502e', guantes: '#2a2e1e', extras: i % 2 ? [] : ['negros'] }),
  };
  G.policia = rol => {
    const r = ROL[rol] ? rol : 'agente', i = Math.floor(Math.random() * 4), L = CANA[r] = CANA[r] || [];
    return L[i] || (L[i] = window.Chipa.pedSprites(con(quien(i % 2 === 1), { pelo: i % 2 ? 'rodete' : 'rapado', jopo: false, aros: undefined, cuerpo: ['medio', 'medio', 'grande', 'alto'][i], botas: true, zapatos: '#0e0f14', suela: '#0e0f14' }, ROL[r](i)), true));
  };

  // ================================================================ con quién se juega (menú → Personaje)
  const JUG = G.JUGADORES = [
    { id: 'pibe', n: 'El Pibe', d: 'el de siempre', o: { shirt: '#30c0e8', pants: '#2a3a6a', skin: '#d8a878', hair: '#1a1a1a', jopo: true, vivo: '#f2f2ee', zapatos: '#e8e6e0', suela: '#c83a3a' } },
    { id: 'yami', n: 'Yami', d: 'corre la Costanera a las seis', o: { shirt: '#ff4a9a', pants: '#22242e', skin: '#c08a60', hair: '#2a1a10', figura: 'f', pelo: 'colita', colGomita: '#40e0d0', arriba: 'campera', tela2: '#f2f2ee', zapatos: '#40e0d0', aros: '#f2f2ee' } },
    { id: 'hilario', n: 'Don Hilario', d: 'bajó del campo a hacer un trámite', o: { shirt: '#f2f2ee', pants: '#4a4034', skin: '#a87850', hair: '#8a8a8a', arriba: 'camisa', abajo: 'bombacha', gorro: 'sombrero', colGorro: '#3a2a20', cinta: '#c83a3a', zapatos: '#3a2418', extras: ['panuelito', 'bigote'] } },
    { id: 'porota', n: 'Nona Porota', d: 'jubilada, chipacera, temible', o: { shirt: '#8a5ab8', pants: '#5a3a7a', tela2: '#f4ecd8', skin: '#e0b088', hair: '#ececec', figura: 'f', cuerpo: 'bajo', pelo: 'rodete', arriba: 'delantal', abajo: 'pollera', extras: ['anteojos', 'cartera'], aros: '#f0c030', zapatos: '#5a3a2a' } },
    { id: 'beto', n: 'Beto Tuerca', d: 'mecánico de la 3 de Abril', o: { shirt: '#3a5a8a', pants: '#3a5a8a', tela2: '#c83a3a', skin: '#8a5a3a', hair: '#1a1a1a', cuerpo: 'grande', arriba: 'overol', gorro: 'gorraatras', colGorro: '#2a2a30', extras: ['barba'], zapatos: '#3a2a20' } },
    { id: 'caro', n: 'Caro', d: 'sale de guardia y no duerme', o: { shirt: '#3ab0a0', pants: '#3ab0a0', skin: '#f0c8a0', hair: '#8a3a1c', figura: 'f', pelo: 'melena', arriba: 'ambo', extras: ['estetoscopio'], zapatos: '#f2f2ee' } },
    { id: 'luz', n: 'Luz', d: 'pasista, ensaya todo el año', o: { shirt: '#e8306a', pants: '#e8306a', tela2: '#f0c030', skin: '#8a5a3a', hair: '#1a1a1a', figura: 'f', cuerpo: 'flaco', pelo: 'largo', arriba: 'musculosa', ombligo: true, abajo: 'malla', gorro: 'plumas', plumas: ['#e8306a', '#f0c030', '#40d0e0'], aros: '#f0c030', zapatos: '#f0c030', botas: true } },
    { id: 'rolo', n: 'Rolo', d: 'acordeonista de bailanta', o: { shirt: '#c83a2a', pants: '#22242e', tela2: '#f0d040', skin: '#c08a60', hair: '#2a1a10', pelo: 'rulos', arriba: 'floreada', extras: ['negros', 'bigote'], colAcordeon: '#2a4aa0', zapatos: '#f2f2ee' } },
    { id: 'tano', n: 'El Diez', d: 'crack de potrero, dice él', o: { shirt: '#f2f2ee', pants: '#c8282a', tela2: '#c8282a', skin: '#6a4430', hair: '#1a1a1a', cuerpo: 'flaco', pelo: 'cresta', colCresta: '#f0d040', arriba: 'rayas', abajo: 'short', medias: '#f2f2ee', zapatos: '#f0e040' } },
    { id: 'inge', n: 'La Inge', d: 'de obra, con casco propio', o: { shirt: '#5a7ab0', pants: '#4a4034', skin: '#d8a878', hair: '#3a2418', figura: 'f', pelo: 'trenzas', colGomita: '#f07818', arriba: 'chaleco', gorro: 'casco', colGorro: '#f0c020', botas: true, zapatos: '#6a4a28' } },
  ];
  const LLAVE = 'chipacity.personaje.v1'; let elegido = JUG[0];
  try { elegido = JUG.find(j => j.id === JSON.parse(localStorage.getItem(LLAVE) || '""')) || JUG[0]; } catch (e) { /* el de siempre */ }
  Object.defineProperty(G, 'elegido', { get: () => elegido });
  G.elegir = id => { elegido = JUG.find(j => j.id === id) || JUG[0]; try { localStorage.setItem(LLAVE, JSON.stringify(elegido.id)); } catch (e) { /* sin guardado */ } const C = window.Chipa; if (C) C.player.spr = C.pedSprites(elegido.o, true); };
  // para las escenas: el personaje elegido, o la ropa propia de la escena si se juega con el de siempre
  G.enEscena = def => elegido === JUG[0] ? def : elegido.o;
})();
