// CHIPA CITY — las canchas de la ciudad, pintadas donde están de verdad y para jugar: básquet, tenis, pádel y una de fútbol por zona.
// Los datos (game/canchas_data.js) salen de tools/make_canchas.py, en lat/lon. Se carga después de los lugares hechos a mano y antes de
// game.js: pinta el piso (PLAZAS.ground), levanta arcos, aros y redes (PLAZAS.build3d) y, con el juego andando, abre el partido con ENTER.
// Ganar en canchas distintas suma en la Copa de los Barrios:  Chipa.copa  (se guarda en vida.S.canchas).
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, Z = window.PLAZAS, DATOS = window.CANCHAS_DATA; if (!MD || !L || !Z || !Z.ground || !DATOS) return;
  const TS = 12, M = TS / MD.tileMeters, MX = Math.cos(MD.lat0 * Math.PI / 180) * 111320 / MD.tileMeters, MY = 110574 / MD.tileMeters; // M: px por metro
  const az = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const inT = (z, x, y) => { let d = false; for (let k = 0, j = z.length - 1; k < z.length; j = k++) if ((z[j][1] > y) !== (z[k][1] > y) && x < z[j][0] + (y - z[j][1]) / (z[k][1] - z[j][1]) * (z[k][0] - z[j][0])) d = !d; return d; };
  // ya tienen su dibujo y su partido: Huracán y las de Costa Sur
  const HECHAS = [...(MD.props.pitches || []).map(q => [(q[0] + q[4]) / 2, (q[1] + q[5]) / 2]), ...(L.canchitas || []), ...(L.playon ? [L.playon] : [])];
  const T = 'futbol basquet tenis padel'.split(' '), CH = { futbol: ['F', 'FÚTBOL', '#7ee08a'], basquet: ['B', 'BÁSQUET', '#ffa45a'], tenis: ['T', 'TENIS', '#f0e060'], padel: ['P', 'PÁDEL', '#70c8f0'] };
  const LISTA = [];
  DATOS.forEach(([dep, nombre, lat, lon, a, l, w, piso], i) => {
    const tx = (lon - MD.bbox[1]) * MX, ty = (MD.bbox[2] - lat) * MY; if (tx < 6 || ty < 6 || tx > MD.w - 6 || ty > MD.h - 6 || HECHAS.some(h => Math.hypot(h[0] - tx, h[1] - ty) < 9) || (L.canchitas || []).some(h => Math.hypot(h[0] - tx, h[1] - ty) < 34) || T.indexOf(dep) < 0) return;
    const u = Math.cos(a), v = Math.sin(a), c = { id: lat.toFixed(4) + ',' + lon.toFixed(4), i, dep, nombre, x: (tx + 0.5) * TS, y: (ty + 0.5) * TS, a, u, v, l: l * M, w: w * M, lm: l, wm: w, piso, R: Math.hypot(l, w) / 2 * M };
    c.p = (s, t) => [c.x + u * s - v * t, c.y + v * s + u * t]; c.loc = (x, y) => { const dx = x - c.x, dy = y - c.y; return [dx * u + dy * v, dy * u - dx * v]; };
    const q = m => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => { const p = c.p(s * (c.l / 2 + m), t * (c.w / 2 + m)); return [p[0] / TS - 0.5, p[1] / TS - 0.5]; });
    c.aMano = piso === 'techada' || L.sembrados.some(z => inT(z, tx, ty)); // techada o en un lugar dibujado a mano: se juega, pero no se repinta
    if (!c.aMano) L.sembrados.push(c.zona = q(8)); LISTA.push(c);
  });

  // De fútbol queda una por zona (Lau: "el mapa es puro canchas de fútbol"): primero las de clubes, después las que tienen nombre propio y las más grandes; ninguna
  // a menos de SEPARA metros de otra. La dibujada a mano en Parque Mitre queda siempre. Las demás no se dibujan ni se juegan. Los datos quedan enteros: para que haya más o menos canchas, tocar SEPARA.
  const SEPARA = 550, FUTBOL = LISTA.filter(c => c.dep === 'futbol'), propio = c => c.nombre && !/^cancha( de)? *(f[uú]tbol|basquet|\d|$)/i.test(c.nombre), valor = c => (c.aMano && c.piso !== 'techada' ? 1e4 : 0) + (/club|c\.d\.s|boca unidos/i.test(c.nombre) ? 400 : propio(c) ? 200 : 0) + c.lm;
  const quedan = HECHAS.map(h => ({ x: (h[0] + 0.5) * TS, y: (h[1] + 0.5) * TS })), SACADAS = new Set();
  for (const c of [...FUTBOL].sort((p, q) => valor(q) - valor(p) || p.i - q.i)) if (valor(c) < 1e4 && quedan.some(o => Math.hypot(o.x - c.x, o.y - c.y) < SEPARA * M)) SACADAS.add(c); else quedan.push(c);
  for (const c of SACADAS) { LISTA.splice(LISTA.indexOf(c), 1); if (c.zona) L.sembrados.splice(L.sembrados.indexOf(c.zona), 1); }

  // ================================================================ el piso
  const CEM = [['#3d6478', '#9a4a38'], ['#44705a', '#a8803e'], ['#5c5078', '#b08c44'], ['#8e4a40', '#35546e'], ['#4c628a', '#b0aca0']];
  function pintar(g, c) {
    const { l, w, dep, i } = c, hl = l / 2, hw = w / 2, F = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
    const raya = (col, lw) => { g.strokeStyle = col; g.lineWidth = lw; }, caja = (x, y, a, b) => g.strokeRect(x, y, a, b), lin = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); }, arco = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
    const motas = (n, cols, r) => { for (let k = 0; k < n; k++) { g.fillStyle = cols[k % cols.length]; g.beginPath(); g.ellipse((az(k, i) * 2 - 1) * hl, (az(k, i + 7) * 2 - 1) * hw, r * (0.4 + az(k, i + 9)), r * (0.25 + 0.4 * az(k, i + 11)), az(k, i + 13) * 3, 0, 7); g.fill(); } };
    if (dep === 'futbol') {
      const tierra = c.piso === 'tierra' || !c.piso && c.lm < 75 && az(i, 3) < 0.3, sint = c.piso === 'sintetico' || !tierra && c.lm < 46 && az(i, 5) < 0.6;
      F(-hl - 6, -hw - 6, l + 12, w + 12, tierra ? '#7d6248' : sint ? '#235c38' : '#4a7a38'); const n = c.lm > 70 ? 14 : 10, tono = tierra ? ['#86694c', '#806448'] : sint ? ['#317a48', '#2a7040'] : ['#538a40', '#4a7e39'];
      for (let k = 0; k < n; k++) F(-hl + k * l / n, -hw, l / n + 0.3, w, tono[k % 2]);
      if (tierra) { motas(60, ['rgba(120,86,54,.22)', 'rgba(160,130,98,.25)', 'rgba(104,140,66,.35)'], c.w / 14); }
      else { motas(Math.round(c.R * 1.6), ['rgba(20,60,16,.12)', 'rgba(210,250,170,.10)'], 5); if (!sint) for (const s of [-1, 0, 1]) { const q = g.createRadialGradient(s * (hl - 9), 0, 2, s * (hl - 9), 0, c.w * (s ? 0.17 : 0.1)); q.addColorStop(0, 'rgba(168,128,84,' + (s ? 0.75 : 0.4) + ')'); q.addColorStop(1, 'rgba(168,128,84,0)'); g.fillStyle = q; g.fillRect(s * (hl - 9) - c.w / 4, -c.w / 4, c.w / 2, c.w / 2); } }
      const a = hl - 4, b = hw - 4, gr = c.lm > 70 ? 1.2 : 1; raya('rgba(246,247,240,' + (tierra ? 0.6 : 0.95) + ')', gr); caja(-a, -b, 2 * a, 2 * b); lin(0, -b, 0, b); arco(0, 0, Math.min(9.15 * M, b * 0.32), 0, 7);
      if (c.lm > 60) { const ea = Math.min(16.5 * M, a * 0.34), ew = Math.min(20.16 * M, b * 0.68); for (const s of [-1, 1]) { caja(s > 0 ? a - ea : -a, -ew, ea, 2 * ew); caja(s > 0 ? a - ea / 3 : -a, -ew * 0.45, ea / 3, ew * 0.9); g.save(); g.beginPath(); g.rect(s > 0 ? 0 : -a + ea, -b, a - ea, 2 * b); g.clip(); arco(s * (a - ea * 0.67), 0, ea * 0.55, 0, 7); g.restore(); } }
      else for (const s of [-1, 1]) arco(s * a, 0, b * 0.46, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2);
    } else if (dep === 'basquet') {
      const [p0, p1] = CEM[i % CEM.length], a = Math.min(hl - 3, 14 * M), b = Math.min(hw - 3, 7.5 * M); F(-hl - 3, -hw - 3, l + 6, w + 6, '#8f8b84'); F(-hl, -hw, l, w, p0); motas(26, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.06)'], 14);
      for (const s of [-1, 1]) F(s > 0 ? a - 5.8 * M : -a, -2.45 * M, 5.8 * M, 4.9 * M, p1); g.fillStyle = p1; g.beginPath(); g.arc(0, 0, 1.8 * M, 0, 7); g.fill();
      raya('#f6f3e8', 0.9); caja(-a, -b, 2 * a, 2 * b); lin(0, -b, 0, b); arco(0, 0, 1.8 * M, 0, 7); const R = Math.min(6.75 * M, b - 2);
      for (const s of [-1, 1]) { caja(s > 0 ? a - 5.8 * M : -a, -2.45 * M, 5.8 * M, 4.9 * M); arco(s * (a - 5.8 * M), 0, 1.8 * M, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); const h = a - 1.6 * M; lin(s * a, -R, s * h, -R); lin(s * a, R, s * h, R); arco(s * h, 0, R, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); }
    } else if (dep === 'tenis') {
      const polvo = c.piso === 'polvo' || az(i, 2) < 0.6; F(-hl, -hw, l, w, polvo ? '#9a5638' : '#3a5f50'); motas(40, polvo ? ['rgba(240,160,110,.16)', 'rgba(110,46,24,.12)'] : ['rgba(255,255,255,.05)'], 10);
      const a = Math.min(11.885 * M, hl - 6), b = Math.min(5.485 * M, hw - 5), s1 = b * 0.75, sv = a * 0.539; if (!polvo) F(-a, -b, 2 * a, 2 * b, '#3f5a86'); raya('#fbf8ee', 0.8); caja(-a, -b, 2 * a, 2 * b); lin(-a, -s1, a, -s1); lin(-a, s1, a, s1); lin(-sv, -s1, -sv, s1); lin(sv, -s1, sv, s1); lin(-sv, 0, sv, 0); lin(-a, 0, -a + 3, 0); lin(a, 0, a - 3, 0);
    } else {
      F(-hl - 2, -hw - 2, l + 4, w + 4, '#5d6468'); F(-hl, -hw, l, w, az(i, 4) < 0.7 ? '#35608f' : '#3a7350'); motas(20, ['rgba(255,240,200,.10)'], 9); raya('#f6f8fa', 0.8); const sv = 6.95 * M; lin(-sv, -hw, -sv, hw); lin(sv, -hw, sv, hw); lin(-sv, 0, sv, 0);
    }
  }
  const suelo0 = Z.ground;
  Z.ground = function (g, ox, oy, size) {
    suelo0(g, ox, oy, size);
    for (const c of LISTA) { if (c.aMano || c.x + c.R + 12 < ox || c.x - c.R - 12 > ox + size || c.y + c.R + 12 < oy || c.y - c.R - 12 > oy + size) continue; g.save(); g.translate(c.x - ox, c.y - oy); g.rotate(c.a); pintar(g, c); g.restore(); }
  };

  // ================================================================ el volumen: arcos, aros, redes y vidrios (10 px de alto = 3 m)
  const H = 10 / 3, build0 = Z.build3d;
  Z.build3d = function (A) {
    const sale = build0(A), K = window.KIT3D(A), { rgb, tubo, obox } = K, g = A.Geo(); sale.push({ g });
    const bl = rgb('#f4f4ee'), red = rgb('#c9d2d2'), gris = rgb('#5a6168'), nar = rgb('#f0641e'), vid = rgb('#a9c8d4'), osc = rgb('#20262c'), foco = rgb('#fff4d0'), azul = rgb('#2456a0');
    for (const c of LISTA) {
      if (c.aMano) continue; const P = (s, t, z) => [...c.p(s, t), z], hl = c.l / 2, hw = c.w / 2, tb = (a, b, r, col, n = 4) => tubo(g, a, b, r, col, n), caja = (s, t, a, b, z0, z1, col, tapa) => { const q = c.p(s, t); obox(g, q[0], q[1], c.u, c.v, a, b, z0, z1, tapa || col, col); };
      if (c.dep === 'futbol') {
        const gw = (c.lm > 70 ? 3.66 : 1.7) * M, z = 2.3 * H, d = (c.lm > 70 ? 2 : 1.1) * M;
        for (const s of [-1, 1]) { const x = s * (hl - 4), f = x + s * d; for (const t of [-gw, gw]) { tb(P(x, t, 0), P(x, t, z), 0.4, bl); tb(P(x, t, z), P(f, t, 0.2), 0.16, red, 3); } tb(P(x, -gw, z), P(x, gw, z), 0.4, bl); tb(P(f, -gw, 0.3), P(f, gw, 0.3), 0.16, red, 3); for (let k = 1; k < 6; k++) { const t = -gw + k * gw / 3; tb(P(x, t, z), P(f, t, 0.2), 0.09, red, 3); } for (const k of [0.33, 0.66]) tb(P(x + (f - x) * k, -gw, z * (1 - k)), P(x + (f - x) * k, gw, z * (1 - k)), 0.09, red, 3); }
        if (c.lm < 60 || az(c.i, 21) < 0.4) for (const s of [-0.55, 0.55]) for (const t of [-1, 1]) { const y = t * (hw + 5), h = c.lm < 60 ? 24 : 38; tb(P(s * hl, y, 0), P(s * hl, y, h), 0.55, gris); caja(s * hl, y - t * 1, 3, 0.8, h - 1, h + 2.4, osc, foco); }
      } else if (c.dep === 'basquet') {
        const a = Math.min(hl - 3, 14 * M); for (const s of [-1, 1]) { const x = s * (a + 3), b = s * (a - 1.2 * M); tb(P(x, 0, 0), P(x, 0, 3.4 * H), 0.8, azul, 6); tb(P(x, 0, 3.3 * H), P(b, 0, 3.3 * H), 0.5, azul); caja(b, 0, 0.35, 0.9 * M, 2.9 * H, 3.95 * H, bl); caja(b - s * 0.4, 0, 0.12, 0.3 * M, 3.05 * H, 3.5 * H, nar); const o = b - s * 0.45 * M, r = 0.3 * M; for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, e = q + Math.PI / 4; tb(P(o + Math.cos(q) * r, Math.sin(q) * r, 3.05 * H), P(o + Math.cos(e) * r, Math.sin(e) * r, 3.05 * H), 0.2, nar, 3); tb(P(o + Math.cos(q) * r, Math.sin(q) * r, 3.03 * H), P(o + Math.cos(q) * r * 0.6, Math.sin(q) * r * 0.6, 2.6 * H), 0.1, bl, 3); } }
      } else {
        const pd = c.dep === 'padel', b = pd ? hw : Math.min(6.4 * M, hw - 2), z = 0.95 * H; for (const t of [-b, b]) tb(P(0, t, 0), P(0, t, 1.1 * H), 0.4, osc); caja(0, 0, 0.18, b, 0.4, z, osc); caja(0, 0, 0.26, b, z, z + 0.4, bl);
        if (pd) { for (const s of [-1, 1]) { for (let k = 0; k <= 4; k++) tb(P(s * hl, -hw + k * hw / 2, 0), P(s * hl, -hw + k * hw / 2, 4 * H), 0.24, osc); for (const h of [0.15, 3, 4]) tb(P(s * hl, -hw, h * H), P(s * hl, hw, h * H), 0.2, h === 3 ? vid : osc, 3); for (const t of [-1, 1]) { for (const k of [1, 0.6, 0.18]) tb(P(s * hl * k, t * hw, 0), P(s * hl * k, t * hw, (k > 0.5 ? 4 : 3) * H), 0.24, osc); for (const h of [0.15, 3]) tb(P(s * hl, t * hw, h * H), P(s * hl * 0.18, t * hw, h * H), 0.2, osc, 3); } } }
        else for (const s of [-1, 1]) { for (let k = 0; k <= 6; k++) tb(P(s * hl, -hw + k * hw / 3, 0), P(s * hl, -hw + k * hw / 3, 3 * H), 0.22, gris, 3); for (const h of [0.2, 1.5, 3]) tb(P(s * hl, -hw, h * H), P(s * hl, hw, h * H), 0.14, gris, 3); }
      }
    }
    return sale;
  };

  // ================================================================ el partido y la copa
  const PREMIOS = [[3, 150, 'Ya te conocen en el potrero'], [8, 400, 'Te saludan desde los autos'], [15, 800, 'Figura de los barrios'], [30, 1500, 'Hay un trapo con tu cara'], [50, 3000, 'Leyenda de Corrientes'], [80, 8000, 'Le ganaste a media ciudad']];
  const EQ = [['Los del Fondo', '#e8b526', '#22242a'], ['La Banda del Tereré', '#2a9a5a', '#f2f2ea'], ['Defensores de la Siesta', '#8040b0', '#f2f2ea'], ['Atlético Chipá', '#f0c030', '#c8382e'], ['Sapucay FC', '#d8402f', '#f2f2ea'], ['Los Yacaré', '#2f7a3a', '#e8e040'], ['Unión Lapacho', '#e86aa0', '#f2f2ea'], ['Los Surubí', '#4a5a78', '#f0c030'], ['Pombero Juniors', '#22242a', '#e87a20'], ['Real Mbareté', '#f2f2ea', '#2a4aa0']];
  const TENISTAS = ['La Zurda Ayala', 'El Profe Romero', 'Pochi Alegre', 'La Máquina Sosa', 'Beto Drop', 'Nati Globo', 'El Muro Ojeda', 'Doña Volea'];
  function boot() {
    const C = window.Chipa, P = C.player, V = C.vida; if (!V || C.copa) return;
    const S = V.S.canchas = V.S.canchas || {}, ganadas = () => Object.values(S).filter(n => n > 0).length, total = () => new Set([...LISTA.map(c => c.id), ...Object.keys(S).filter(k => S[k] > 0)]).size, /* las que ganaste antes de sacar canchas siguen contando */ busy = () => C.modal || C.missions && C.missions.active || C.wantedLevel();
    for (const c of LISTA) { c.q = [c.x, c.y]; C.icons.push({ x: c.x, y: c.y, get color() { return S[c.id] ? '#ffd84a' : CH[c.dep][2]; }, ch: CH[c.dep][0], name: c.nombre || CH[c.dep][1] }); }
    const nombre = c => { if (c.nombre && !/^cancha/i.test(c.nombre)) return c.nombre; const s = C.streetName(c.x, c.y), t = s && (typeof s === 'string' ? s : s.name); return t ? 'Cancha de ' + t : 'Cancha del barrio'; };
    const dif = c => Math.min(10, 2 + Math.floor(az(c.i, 31) * 4) + Math.floor(ganadas() / 6) + (S[c.id] || 0));
    function jugar(c) {
      const [eq, cam, viv] = EQ[Math.floor(az(c.i, 41) * EQ.length)], d = dif(c), n = nombre(c);
      if (c.dep === 'futbol') { const chica = c.lm < 60; return C.futbol.play({ rival: eq, jugadores: c.lm > 75 ? 7 : 5, minutos: 2, dificultad: d, necesitaGanar: true, titulo: n, objetivo: 'Copa de los Barrios · dificultad ' + d, canchita: chica ? { nombre: n.toUpperCase(), trapos: ['COPA DE LOS BARRIOS', n.toUpperCase(), 'HAY CHIPÁ'], goles: 3 } : null, equipoJugador: { nombre: 'Tu barrio', camiseta: '#2a7ad0', vivos: '#f2f2ea', short: '#1f3a78' }, equipoRival: { camiseta: cam, vivos: viv }, textos: { intro: 'Copa de los Barrios' } }); }
      if (c.dep === 'basquet') return C.basquet.partido ? C.basquet.partido({ rival: eq, colores: [cam, viv], dificultad: d, titulo: n }) : C.basquet.play({ rival: eq, dificultad: d });
      const o = { rival: TENISTAS[Math.floor(az(c.i, 43) * TENISTAS.length)], dificultad: d, titulo: n, polvo: c.piso === 'polvo' || az(c.i, 2) < 0.6 }; return C.scenes.play(c.dep, o);
    }
    function gano(c) {
      const antes = ganadas(); S[c.id] = (S[c.id] || 0) + 1; const g = ganadas(), plata = 60 + dif(c) * 15; P.score += plata; V.S.ganado += plata; const pr = g > antes && PREMIOS.find(p => p[0] === g); if (pr) P.score += pr[1]; V.save();
      C.showMsg(pr ? '¡COPA DE LOS BARRIOS: ' + g + ' CANCHAS! ' + pr[2].toUpperCase() + ' · +$' + (plata + pr[1]) : '¡GANASTE! · +$' + plata + (g > antes ? ' · COPA: ' + g + '/' + total() : ''), pr ? 5 : 3);
    }
    const adentro = c => { const [s, t] = c.loc(P.x, P.y); return Math.abs(s) < c.l / 2 + (c.piso === 'techada' ? 70 : 18) && Math.abs(t) < c.w / 2 + (c.piso === 'techada' ? 70 : 18); }, cerca = () => LISTA.find(c => Math.abs(c.x - P.x) < c.R + 80 && Math.abs(c.y - P.y) < c.R + 80 && adentro(c));
    const lanzar = c => Promise.resolve(jugar(c)).then(r => { if (C.modal) C.closeModal(); if (r && r.ok) gano(c); else if (!(r && r.data && r.data.quit)) C.showMsg('OTRA VEZ SERÁ', 2); return r; }).catch(e => { console.error(e); if (C.modal) C.closeModal(); });
    C.hooks.interact.push(car => { if (car || P.car || P.bus || busy()) return false; const c = cerca(); if (!c || C.cars.some(q => !q.wreck && Math.hypot(q.x - P.x, q.y - P.y) < 24)) return false; lanzar(c); return true; });
    let t = 0, ult = null; C.hooks.update.push(dt => { t -= dt; if (t > 0) return; t = 0.4; const c = !P.car && !P.bus && !busy() ? cerca() : null; if (c && c !== ult) C.showMsg('ENTER: JUGAR AL ' + CH[c.dep][1] + ' · ' + nombre(c).toUpperCase() + (S[c.id] ? ' ★' + S[c.id] : ''), 2.8); ult = c; });
    // desde el menú: la cancha de ese deporte más cercana que todavía no ganaste
    const libre = dep => { const p = P.car || P, l = LISTA.filter(c => c.dep === dep).sort((a, b) => (S[a.id] ? 1e9 : 0) - (S[b.id] ? 1e9 : 0) || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); return l[0]; };
    C.copa = { LISTA, S, ganadas, lanzar, jugar, libre, nombre, dif, PREMIOS };
    if (C.menu) for (const [dep, n] of [['futbol', 'Copa de los Barrios: fútbol'], ['basquet', 'Copa de los Barrios: básquet'], ['tenis', 'Copa de los Barrios: tenis'], ['padel', 'Copa de los Barrios: pádel']]) if (libre(dep)) C.menu.MINI.push([n, LISTA.filter(c => c.dep === dep).length + ' canchas', () => { const c = libre(dep); return jugar(c).then(r => { if (r && r.ok) gano(c); return r; }); }]);
  }
  window.CANCHAS = { LISTA };
  addEventListener('load', () => { if (window.Chipa) boot(); }); // al final: usa vida.js, el menú y los minijuegos
})();
