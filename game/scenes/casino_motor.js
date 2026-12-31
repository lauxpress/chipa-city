// CHIPA CITY — reglas del casino, sin dibujo: mazo, póker, 21, ruleta, punto y banca, dados, rueda y tragamonedas.
// No depende de THREE ni del DOM: se carga en Node para probar pagos y ventajas (tools/probar_casino.js).
// Los premios se devuelven como lo que vuelve a tu mano, apuesta incluida: 0 es perder y lo mismo que apostaste es empatar.
(function () {
  'use strict';
  const NUM = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }, PALOS = ['pica', 'corazon', 'diamante', 'trebol'];
  const nombreCarta = c => NUM[c.r] || String(c.r);

  // ================================================================ mazo
  class Mazo {
    constructor(mazos, rnd) { this.n = mazos; this.rnd = rnd; this.mezclar(); }
    mezclar() {
      const c = this.c = []; for (let m = 0; m < this.n; m++) for (let s = 0; s < 4; s++) for (let r = 2; r < 15; r++) c.push({ r, s, id: r * 4 + s });
      for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    }
    get poco() { return this.c.length < this.n * 52 * 0.28; }
    sacar() { if (!this.c.length) this.mezclar(); return this.c.pop(); }
  }

  // ================================================================ póker: la mejor mano de 5 entre 5, 6 o 7 cartas
  const MANOS = ['carta alta', 'par', 'doble par', 'pierna', 'escalera', 'color', 'full', 'póker', 'escalera de color', 'escalera real'];
  const cnt = new Uint8Array(15), palo = new Uint8Array(4), mpal = new Uint16Array(4);
  const escalera = m => { if (m & 0x4000) m |= 2; for (let h = 14; h >= 5; h--) if ((m >> (h - 4) & 31) === 31) return h; return 0; };
  // número comparable: categoría · 15^5 + desempates
  function valor(cs) {
    cnt.fill(0); palo.fill(0); mpal.fill(0); let m = 0;
    for (const c of cs) { cnt[c.r]++; palo[c.s]++; mpal[c.s] |= 1 << c.r; m |= 1 << c.r; }
    const arma = (cat, ...k) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (k[i] || 0); return v; };
    let col = -1; for (let s = 0; s < 4; s++) if (palo[s] >= 5) col = s;
    if (col >= 0) { const h = escalera(mpal[col]); if (h) return arma(h === 14 ? 9 : 8, h); }
    let q = 0, t = 0, t2 = 0, p1 = 0, p2 = 0;
    for (let r = 14; r > 1; r--) { const n = cnt[r]; if (n === 4) q = q || r; else if (n === 3) { if (!t) t = r; else if (!t2) t2 = r; } else if (n === 2) { if (!p1) p1 = r; else if (!p2) p2 = r; } }
    const altas = (n, ...no) => { const l = []; for (let r = 14; r > 1 && l.length < n; r--) if (cnt[r] && !no.includes(r)) l.push(r); return l; };
    if (q) return arma(7, q, ...altas(1, q));
    if (t && (t2 || p1)) return arma(6, t, Math.max(t2, p1));
    if (col >= 0) { const l = []; for (let r = 14; r > 1 && l.length < 5; r--) if (mpal[col] >> r & 1) l.push(r); return arma(5, ...l); }
    const e = escalera(m); if (e) return arma(4, e);
    if (t) return arma(3, t, ...altas(2, t));
    if (p2) return arma(2, p1, p2, ...altas(1, p1, p2));
    if (p1) return arma(1, p1, ...altas(3, p1));
    return arma(0, ...altas(5));
  }
  const categoria = v => Math.floor(v / 759375);
  const nombreMano = cs => MANOS[categoria(valor(cs))];
  // las cinco cartas que arman la mano (para iluminarlas)
  function mejores(cs) {
    const v = valor(cs); if (cs.length <= 5) return cs.slice();
    const rec = (i, l) => { if (l.length === 5) return valor(l) === v ? l : null; if (i >= cs.length) return null; return rec(i + 1, l.concat(cs[i])) || rec(i + 1, l); }; return rec(0, []) || cs.slice(0, 5);
  }

  // ---------------------------------------------------------------- mesa de Texas hold'em sin límite
  // jugadores: [{ nombre, fichas, estilo }]; el 0 es quien juega. La escena pregunta `turno`, llama a actuar() y dibuja los eventos.
  class Holdem {
    constructor(jug, ciega, rnd) { this.j = jug.map((p, i) => Object.assign({ i }, p)); this.ciega = ciega; this.rnd = rnd; this.boton = Math.floor(rnd() * jug.length); this.manos = 0; }
    vivos() { return this.j.filter(p => p.enMano && !p.fuera); }
    sig(i, f) { for (let k = 1; k <= this.j.length; k++) { const p = this.j[(i + k) % this.j.length]; if (f(p)) return p.i; } return -1; }
    empezar() {
      this.manos++; this.mesa = []; this.calle = 0; this.fin = false; this.mazo = new Mazo(1, this.rnd);
      for (const p of this.j) { p.enMano = p.fichas > 0; p.fuera = false; p.puesto = 0; p.total = 0; p.cartas = []; p.hablo = false; }
      const con = p => p.enMano; this.boton = this.sig(this.boton, con); const n = this.vivos().length;
      const ch = n === 2 ? this.boton : this.sig(this.boton, con), gr = this.sig(ch, con); this.ch = ch; this.gr = gr;
      this._poner(this.j[ch], Math.round(this.ciega / 2)); this._poner(this.j[gr], this.ciega);
      this.apuesta = this.ciega; this.minSube = this.ciega;
      for (let k = 0; k < 2; k++) for (let q = 1, i = this.boton; q <= this.j.length; q++) { const p = this.j[(i + q) % this.j.length]; if (p.enMano) p.cartas.push(this.mazo.sacar()); }
      this.turno = this.sig(gr, p => this._puede(p)); if (this._cerrada()) this.turno = -1;
    }
    _poner(p, n) { n = Math.min(n, p.fichas); p.fichas -= n; p.puesto += n; p.total += n; return n; }
    _puede(p) { return p.enMano && !p.fuera && p.fichas > 0; }
    get pozo() { return this.j.reduce((s, p) => s + p.total, 0); }
    // ronda cerrada: todos hablaron e igualaron, o no queda contra quién apostar
    _cerrada() {
      if (this.vivos().length < 2) return true; const l = this.j.filter(p => this._puede(p)); if (!l.length) return true;
      if (l.length === 1 && l[0].puesto >= Math.max(...this.vivos().filter(p => p !== l[0]).map(p => p.puesto))) return true;
      return l.every(p => p.hablo && p.puesto === this.apuesta);
    }
    opciones(i) {
      const p = this.j[i], falta = Math.min(p.fichas, this.apuesta - p.puesto), tope = p.puesto + p.fichas, min = Math.min(tope, this.apuesta + this.minSube);
      const otros = this.vivos().some(q => q !== p && q.fichas > 0); return { falta, pasa: falta === 0, sube: tope > this.apuesta && otros && !p.hablo, min, tope };
    }
    // a: 'no' (se va), 'va' (pasa o paga) o 'sube' (hasta = total de la ronda)
    actuar(i, a, hasta) {
      const p = this.j[i], o = this.opciones(i), ev = { i, a, n: 0 }; if (i !== this.turno) throw new Error('no es su turno');
      if (a === 'sube' && !o.sube) a = 'va';
      if (a === 'no' && o.pasa) a = 'va';
      if (a === 'no') { p.fuera = true; ev.a = 'no'; } else if (a === 'va') { ev.n = this._poner(p, o.falta); ev.a = o.pasa ? 'pasa' : 'paga'; }
      else { hasta = Math.round(Math.max(o.min, Math.min(o.tope, hasta || o.min))); const d = hasta - this.apuesta; ev.n = this._poner(p, hasta - p.puesto); ev.a = this.apuesta ? 'sube' : 'apuesta'; ev.hasta = hasta;
        // una subida completa reabre la ronda; un "todo" corto solo obliga a igualar
        if (d >= this.minSube) { this.minSube = d; for (const q of this.j) q.hablo = false; } else ev.corto = true; this.apuesta = hasta; }
      p.hablo = true; ev.todo = p.enMano && !p.fuera && p.fichas === 0 && ev.n > 0;
      this.turno = this._cerrada() ? -1 : this.sig(i, q => this._puede(q) && (!q.hablo || q.puesto < this.apuesta)); return ev;
    }
    // con la ronda cerrada: reparte la calle siguiente. Devuelve las cartas nuevas, o null si la mano terminó
    avanzar() {
      for (const p of this.j) { p.puesto = 0; p.hablo = false; } this.apuesta = 0; this.minSube = this.ciega;
      if (this.vivos().length < 2 || this.calle === 3) { this.fin = true; return null; }
      this.calle++; this.mazo.sacar(); const n = this.calle === 1 ? 3 : 1, l = []; for (let k = 0; k < n; k++) l.push(this.mazo.sacar()); this.mesa.push(...l);
      this.turno = this.sig(this.boton, p => this._puede(p)); if (this._cerrada()) this.turno = -1; return l;
    }
    // reparte el pozo, con sus pozos aparte. Devuelve [{ i, n, mano, solo }]
    pagar() {
      const v = this.vivos(), gana = {}, solo = v.length === 1; if (!solo) for (const p of v) p.val = valor(p.cartas.concat(this.mesa));
      const niv = [...new Set(v.map(p => p.total))].sort((a, b) => a - b); let prev = 0;
      const reparte = (monto, c) => { if (!monto) return; const mx = Math.max(...c.map(p => solo ? 0 : p.val)), g = c.filter(p => solo || p.val === mx), q = Math.floor(monto / g.length); g.forEach((p, k) => { gana[p.i] = (gana[p.i] || 0) + q + (k < monto - q * g.length ? 1 : 0); }); };
      niv.forEach((n, k) => { const ult = k === niv.length - 1; reparte(this.j.reduce((s, p) => s + Math.max(0, (ult ? p.total : Math.min(p.total, n)) - prev), 0), v.filter(p => p.total >= n)); prev = n; });
      return Object.keys(gana).map(i => { const p = this.j[+i]; p.fichas += gana[i]; return { i: +i, n: gana[i], neto: gana[i] - p.total, mano: solo ? null : nombreMano(p.cartas.concat(this.mesa)), solo }; });
    }
  }
  // probabilidad de ganar contra n rivales, tirando m veces las cartas que faltan
  function equidad(mias, mesa, n, m, rnd) {
    const vistas = new Set(mias.concat(mesa).map(c => c.id)), res = []; for (let s = 0; s < 4; s++) for (let r = 2; r < 15; r++) if (!vistas.has(r * 4 + s)) res.push({ r, s, id: r * 4 + s });
    let g = 0; const usa = 5 - mesa.length + n * 2;
    for (let k = 0; k < m; k++) {
      for (let i = 0; i < usa; i++) { const j = i + Math.floor(rnd() * (res.length - i)); [res[i], res[j]] = [res[j], res[i]]; }
      const com = mesa.concat(res.slice(0, 5 - mesa.length)), yo = valor(mias.concat(com)); let q = 5 - mesa.length, emp = 1, pierde = false;
      for (let r = 0; r < n && !pierde; r++, q += 2) { const v = valor([res[q], res[q + 1], ...com]); if (v > yo) pierde = true; else if (v === yo) emp++; }
      if (!pierde) g += 1 / emp;
    }
    return g / m;
  }
  // rivales: estilo = { cauto: 0..1, bravo: 0..1, miente: 0..1 }
  function pensar(h, i) {
    const p = h.j[i], o = h.opciones(i), e = p.estilo || { cauto: 0.5, bravo: 0.5, miente: 0.1 }, r = h.rnd, riv = h.vivos().length - 1, pozo = h.pozo;
    let q = equidad(p.cartas, h.mesa, Math.min(riv, 3), 160, r) + (r() - 0.5) * 0.08; const justo = 1 / (Math.min(riv, 3) + 1), precio = o.falta / (pozo + o.falta || 1);
    if (o.falta > h.ciega * 4) q -= 0.05 + e.cauto * 0.09; // una apuesta grande dice algo
    const subir = k => { const base = h.apuesta + Math.max(h.minSube, Math.round((pozo + o.falta) * k / (h.ciega / 2)) * (h.ciega / 2)); return ['sube', o.tope - base < h.ciega * 3 ? o.tope : base]; };
    const fuerte = justo * (1.45 + e.cauto * 0.35);
    if (o.sube && q > fuerte && r() < 0.35 + e.bravo * 0.5) return q > 0.82 && r() < 0.3 ? ['sube', o.tope] : subir(0.45 + r() * 0.5);
    if (o.sube && o.pasa && h.calle > 0 && r() < e.miente * 0.6) return subir(0.5 + r() * 0.3);
    if (o.pasa) return ['va']; const pide = precio + e.cauto * 0.07 - 0.02;
    if (h.calle === 0 && o.falta <= h.ciega) return [q > justo * (0.72 + e.cauto * 0.35) ? 'va' : 'no'];
    return [q > pide && (o.falta < p.fichas * 0.5 || q > 0.45 + e.cauto * 0.12) ? 'va' : 'no'];
  }

  // ================================================================ 21
  const pts21 = cs => { let s = 0, a = 0; for (const c of cs) { s += c.r === 14 ? 11 : Math.min(10, c.r); if (c.r === 14) a++; } while (s > 21 && a) { s -= 10; a--; } return { n: s, blando: a > 0 }; };
  const es21 = cs => cs.length === 2 && pts21(cs).n === 21;
  // lo que vuelve por una mano ya jugada. dividida: el 21 con dos cartas ya no es blackjack
  function paga21(cs, banca, apuesta, dividida) {
    const y = pts21(cs).n, b = pts21(banca).n, bj = es21(cs) && !dividida, bb = es21(banca); if (y > 21) return 0;
    if (bj) return bb ? apuesta : apuesta + Math.floor(apuesta * 1.5); if (bb) return 0; return b > 21 || y > b ? apuesta * 2 : y === b ? apuesta : 0;
  }

  // ================================================================ ruleta de un cero. El paño va en medias celdas: así el mismo cursor
  // cae en plenos, medios, cuadros, calles y seisenas. Columnas en x = 1, 3 … 23; el cero en x < 0; filas en y = 1, 3, 5
  const RUEDA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), T36 = Array.from({ length: 36 }, (_, i) => i + 1);
  const AFUERA = [['1 al 18', n => n < 19], ['Par', n => n % 2 === 0], ['Rojo', n => ROJOS.has(n)], ['Negro', n => !ROJOS.has(n)], ['Impar', n => n % 2 === 1], ['19 al 36', n => n > 18]];
  function apuestaEn(x, y) {
    const mk = (x, y, nombre, nums) => ({ id: x + ',' + y, x, y, nombre, nums, paga: 36 / nums.length - 1 }), num = (c, f) => (c - 1) / 2 * 3 + (f + 1) / 2;
    if (y <= -2) { const k = Math.max(0, Math.min(5, Math.floor(x / 4))); return mk(k * 4 + 2, -3, AFUERA[k][0], T36.filter(AFUERA[k][1])); }
    if (y === -1) { const k = Math.max(0, Math.min(2, Math.floor(x / 8))); return mk(k * 8 + 4, -1, ['Primera', 'Segunda', 'Tercera'][k] + ' docena', T36.filter(n => Math.ceil(n / 12) === k + 1)); }
    if (x >= 24) { const f = y < 2 ? 1 : y < 4 ? 3 : 5; return mk(25, f, 'Columna del ' + (f + 1) / 2, T36.filter(n => (n - 1) % 3 === (f - 1) / 2)); }
    y = Math.max(0, Math.min(5, y));
    if (x < 0) return mk(-1, 3, 'Pleno al 0', [0]);
    if (x === 0) return y === 0 ? mk(0, 0, 'Cuadro 0-1-2-3', [0, 1, 2, 3]) : y % 2 ? mk(0, y, 'Medio 0-' + (y + 1) / 2, [0, (y + 1) / 2]) : mk(0, y, 'Calle 0-' + y / 2 + '-' + (y / 2 + 1), [0, y / 2, y / 2 + 1]);
    const cs = x % 2 ? [x] : [x - 1, x + 1]; if (y === 0) { const l = cs.flatMap(c => [num(c, 1), num(c, 3), num(c, 5)]); return mk(x, 0, (cs.length > 1 ? 'Seisena ' : 'Calle ') + l[0] + '-' + l[l.length - 1], l); }
    const l = cs.flatMap(c => (y % 2 ? [y] : [y - 1, y + 1]).map(f => num(c, f))); return mk(x, y, (l.length === 1 ? 'Pleno al ' : l.length === 2 ? 'Medio ' : 'Cuadro ') + l.join('-'), l);
  }
  const pagaRuleta = (ap, n) => ap.nums.includes(n) ? 36 / ap.nums.length : 0; // por peso apostado

  // ================================================================ punto y banca
  const ptsB = cs => cs.reduce((s, c) => s + (c.r === 14 ? 1 : c.r > 9 ? 0 : c.r), 0) % 10;
  function jugarBaccarat(sacar) {
    const P = [sacar()], B = [sacar()]; P.push(sacar()); B.push(sacar()); let p = ptsB(P), b = ptsB(B);
    if (p < 8 && b < 8) {
      let t = null; if (p < 6) { const c = sacar(); P.push(c); t = c.r === 14 ? 1 : c.r > 9 ? 0 : c.r; p = ptsB(P); }
      if (t === null ? b < 6 : b < 3 || b === 3 && t !== 8 || b === 4 && t > 1 && t < 8 || b === 5 && t > 3 && t < 8 || b === 6 && (t === 6 || t === 7)) { B.push(sacar()); b = ptsB(B); }
    }
    return { P, B, p, b, gana: p > b ? 'punto' : b > p ? 'banca' : 'empate' };
  }
  const pagaBaccarat = { punto: g => g === 'punto' ? 2 : g === 'empate' ? 1 : 0, banca: g => g === 'banca' ? 1.95 : g === 'empate' ? 1 : 0, empate: g => g === 'empate' ? 9 : 0 };

  // ================================================================ dados. punto = null al salir. Devuelve [cuánto vuelve por peso, sigue en la mesa]
  function pagaDados(ap, a, b, punto) {
    const s = a + b;
    if (ap === 'pase') { if (punto === null) return s === 7 || s === 11 ? [2, false] : s === 2 || s === 3 || s === 12 ? [0, false] : [0, true]; return s === punto ? [2, false] : s === 7 ? [0, false] : [0, true]; }
    if (ap === 'nopase') { if (punto === null) return s === 7 || s === 11 ? [0, false] : s === 2 || s === 3 ? [2, false] : s === 12 ? [1, false] : [0, true]; return s === 7 ? [2, false] : s === punto ? [0, false] : [0, true]; }
    if (ap === 'campo') return [s === 2 || s === 12 ? 3 : [3, 4, 9, 10, 11].includes(s) ? 2 : 0, false];
    if (ap === 'siete') return [s === 7 ? 5 : 0, false];
    if (ap === 'dobles') return [a === b ? 5 : 0, false]; return [0, false];
  }

  // ================================================================ rueda de la fortuna: 54 casilleros
  const FORTUNA = (() => { // reparte parejo: cada premio va lo más separado posible
    const n = 54, l = Array(n).fill(0); for (const [v, k] of [[45, 1], [20, 2], [10, 4], [5, 7], [2, 15], [1, 25]]) for (let i = 0; i < k; i++) { let p = Math.floor((i + 0.5) * n / k + v) % n; while (l[p]) p = (p + 1) % n; l[p] = v; } return l;
  })();

  // ================================================================ carrera de yacarés: seis corren y paga el que llega primero
  // la chance de cada uno es proporcional a 1 / (paga + 1): apostar a cualquiera vuelve lo mismo, 96 %
  const YACARES = [['Chamamé', 2], ['Siestero', 3], ['Pirá Pytá', 5], ['Don Lomo', 7], ['Mbarigüí', 9], ['Último Tren', 14]].map(([n, paga]) => ({ n, paga }));
  const correrYacares = rnd => { const q = YACARES.map((y, i) => i), o = []; while (q.length) { let r = rnd() * q.reduce((s, i) => s + 1 / (YACARES[i].paga + 1), 0), k = 0; while (k < q.length - 1 && (r -= 1 / (YACARES[q[k]].paga + 1)) > 0) k++; o.push(q.splice(k, 1)[0]); } return o; }; // orden de llegada
  const pagaYacare = (i, orden) => orden[0] === i ? YACARES[i].paga + 1 : 0;

  // ================================================================ tragamonedas: 5 rodillos, 3 filas, 10 líneas
  // 0 comodín · 1 estrella (tiros gratis) · 2 a 4 figuras · 5 a 8 A, K, Q, J
  const LINEAS = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1]];
  const TABLA = [[0, 0, 0, 50, 250, 1000], null, [0, 0, 0, 40, 125, 500], [0, 0, 0, 25, 90, 300], [0, 0, 0, 20, 65, 200], [0, 0, 0, 12, 35, 110], [0, 0, 0, 10, 28, 90], [0, 0, 0, 6, 20, 60], [0, 0, 0, 6, 18, 55]]; // por ficha de línea
  const PESOS = [1, 1, 2, 3, 3, 5, 5, 6, 6], RODILLOS = [0, 1, 2, 3, 4].map(k => {
    const l = []; PESOS.forEach((n, s) => { for (let i = 0; i < n + (s === 0 && k > 0 && k < 4 ? 1 : 0); i++) l.push(s); });
    let a = 7919 * (k + 3); const r = () => (a = a * 16807 % 2147483647) / 2147483647; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    // la estrella nunca queda dos veces en la misma ventana porque hay una sola por rodillo
    return l;
  });
  function pagaSlots(v) { // v[rodillo][fila]. Devuelve premios en fichas de línea
    const lin = []; let total = 0;
    LINEAS.forEach((L, k) => { let s = -1, n = 0; for (let c = 0; c < 5; c++) { const x = v[c][L[c]]; if (x === 1) break; if (x !== 0) { if (s < 0) s = x; else if (s !== x) break; } n++; }
      let w = 0; for (; w < 5 && v[w][L[w]] === 0; w++); const a = s > 0 ? TABLA[s][n] : 0, b = TABLA[0][w], g = Math.max(a, b); if (g) { lin.push({ k, n: b > a ? w : n, s: b > a ? 0 : s, g }); total += g; } });
    const est = v.flat().filter(x => x === 1).length; return { lineas: lin, total, estrellas: est, gratis: est >= 3 ? [0, 0, 0, 8, 12, 20][est] : 0 };
  }
  const girar = rnd => { const p = RODILLOS.map(r => Math.floor(rnd() * r.length)); return { p, v: p.map((q, k) => [0, 1, 2].map(f => RODILLOS[k][(q + f) % RODILLOS[k].length])) }; };

  const M = { Mazo, PALOS, nombreCarta, MANOS, valor, categoria, nombreMano, mejores, Holdem, equidad, pensar, pts21, es21, paga21, RUEDA, ROJOS, apuestaEn, pagaRuleta, ptsB, jugarBaccarat, pagaBaccarat, pagaDados, FORTUNA, YACARES, correrYacares, pagaYacare, LINEAS, TABLA, RODILLOS, pagaSlots, girar };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  if (typeof window !== 'undefined') window.ChipaCasino = M;
})();
