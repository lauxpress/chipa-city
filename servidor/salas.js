// CHIPA CITY — servidor de salas para pasear juntos y para el duelo (Cloudflare Workers + Durable Objects).
// Cada sala es un objeto con su código. No simula la ciudad ni guarda nada en disco: recibe dónde está cada uno y se lo pasa a los demás.
// En el duelo, además, lleva la cuenta: vida, muertes, tabla y reloj. Qué le pegó a quién lo dice cada navegador (ver game/duelo.js).
//
//   navegador → servidor   { t:'hola', n: nombre, p: personaje }   al entrar, y otra vez si cambia de nombre o de personaje
//                          { t:'e', s, x, y, z, a, k, v }          dónde estoy (s: mi reloj en ms; k: señas; v: vehículo o nada)
//   servidor → navegador   { t:'vos', id, max, otros:[{id,n,p}] }  bienvenida
//                          { t:'hola', id, n, p } · { t:'e', id, … } · { t:'chau', id }
//   duelo, navegador → servidor
//     duelo {on, meta, min}  arrancarlo o cortarlo        juego {on}  entrar o salir      r  renacer
//     d {a, q, w, de}  le saqué q de vida a a (o a mí mismo: de dice por culpa de quién)   g {k, q, w}  le pegué al auto k, que maneja otro
//     f {w, a, n, x, y, bx, by}  tiré         b {x, y, z, r, q, w, c, de}  explotó algo (c: el auto que voló)       a {k, x, y, a}  dejé corrido el auto k
//   duelo, servidor → navegador
//     duelo {semilla, falta, queda, meta, l, autos}       tabla {l:[[id, puntos, muertes, vida], …]}       h {id, hp, de, w}  quedó con hp
//     m {id, de, w, l}  murió       r {id}  renació       fin {l, por}       baja {k}  ese auto ya lo maneja otro       f, b, g y a pasan con el id de quien los mandó
// Cierra con 4001 (sala llena), 4002 (mensajes raros o demasiados) o 4003 (mucho tiempo sin dar señales).
import { DurableObject } from 'cloudflare:workers';

const MAX = 8;
const CODIGO = /^\/sala\/([A-HJ-NP-Z2-9]{6})$/, POR_SEG = 60, CALLADO = 90e3;
const AUTOS = 12, META = 15, MINUTOS = 5, CUENTA = 5e3, INMUNE = 2e3, CREDITO = 6e3; // duelo: cuántos autos hay, a cuántos puntos y en cuánto tiempo termina, y milisegundos de cada cosa
const origenOk = (o, host) => { try { const u = new URL(o); return u.host === host || u.host === 'lauxpress.github.io' || u.hostname === 'localhost' || u.hostname === '127.0.0.1'; } catch { return false; } };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = CODIGO.exec(u.pathname);
    if (!m) return u.pathname.startsWith('/sala/') ? new Response('Esa sala no existe', { status: 404 }) : env.JUEGO.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Acá se entra desde el juego', { status: 426 });
    if (!origenOk(req.headers.get('Origin'), u.host)) return new Response('No', { status: 403 });
    return env.SALAS.getByName(m[1]).fetch(req);
  },
};

// ---- lo que llega se rearma campo por campo: a los demás no les pasa nada que no esté acá
const num = (v, l) => typeof v === 'number' && Number.isFinite(v) ? Math.max(-l, Math.min(l, v)) : null;
const corto = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}<>&"]/gu, '').trim().slice(0, n) : '';
const entero = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
function estado(m) {
  const s = num(m.s, 1e13), x = num(m.x, 1e6), y = num(m.y, 1e6), z = num(m.z, 1e5), a = num(m.a, 1e4);
  if (s === null || x === null || y === null || z === null || a === null) return null;
  const r = { t: 'e', s, x, y, z, a, k: (num(m.k, 255) || 0) & 255 }, v = m.v;
  if (v && typeof v === 'object') r.v = { t: corto(v.t, 20), c: corto(v.c, 9), d: corto(v.d, 9), l: corto(v.l, 12), r: corto(v.r, 12), i: corto(v.i, 8), ...(entero(v.k, AUTOS) ? { k: v.k } : {}) };
  const w = num(m.w, 99); if (w !== null) r.w = Math.abs(w) | 0; // el arma que tiene en la mano
  return r;
}

export class Sala extends DurableObject {
  duelo = null; // { semilla, ini, fin, meta, autos: Map(k → {x, y, a, de}) }. Vive en memoria: mientras se juega llegan avisos todo el tiempo y el objeto no se duerme
  // ficha de cada conexión: { id, c, n, p, visto, seg, cant }. id, c, n y p sobreviven si Cloudflare duerme el objeto
  fichas = new Map();
  ficha(ws) {
    let f = this.fichas.get(ws);
    if (!f) this.fichas.set(ws, f = { ...ws.deserializeAttachment(), visto: Date.now(), seg: 0, cant: 0 });
    return f;
  }
  todos() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && !this.ficha(w).fuera); }
  avisar(o, menos) { const t = JSON.stringify(o); for (const w of this.todos()) if (w !== menos && this.ficha(w).n) try { w.send(t); } catch { /* se está yendo */ } }
  echar(ws, cod, por) { this.irse(ws); try { ws.close(cod, por); } catch { /* ya estaba cerrada */ } }
  irse(ws) { const f = this.ficha(ws); if (f.fuera) return; f.fuera = true; this.dejar(f); if (f.n) this.avisar({ t: 'chau', id: f.id }, ws); }
  barrer() { const h = Date.now(); for (const w of this.todos()) if (h - this.ficha(w).visto > CALLADO) this.echar(w, 4003, 'sin señales'); }

  async fetch(req) {
    const [cliente, ws] = Object.values(new WebSocketPair());
    const c = corto(new URL(req.url).searchParams.get('c'), 24); // cada pestaña trae su clave: si se le cortó y vuelve, su lugar viejo se libera
    this.barrer(); if (c) for (const w of this.todos()) if (this.ficha(w).c === c) this.echar(w, 4004, 'volvió a entrar');
    const hay = this.todos();
    if (hay.length >= MAX) { ws.accept(); ws.close(4001, 'sala llena'); return new Response(null, { status: 101, webSocket: cliente }); }
    this.ctx.acceptWebSocket(ws);
    const usados = new Set(hay.map(w => this.ficha(w).id)); let id = 1; while (usados.has(id)) id++;
    ws.serializeAttachment({ id, c, n: '', p: '' });
    return new Response(null, { status: 101, webSocket: cliente });
  }
  webSocketMessage(ws, txt) {
    const f = this.ficha(ws), h = Date.now(); if (f.fuera) return;
    if (h - f.seg > 1000) { f.seg = h; f.cant = 0; if (h - (this.barrido || 0) > 15e3) { this.barrido = h; this.barrer(); } }
    f.visto = h; if (++f.cant > POR_SEG || typeof txt !== 'string' || txt.length > 500) return this.echar(ws, 4002, 'demasiado');
    let m; try { m = JSON.parse(txt); } catch { return this.echar(ws, 4002, 'no se entiende'); }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hola') {
      const nuevo = !f.n; f.n = corto(m.n, 16) || 'Vecino'; f.p = corto(m.p, 16);
      ws.serializeAttachment({ id: f.id, c: f.c, n: f.n, p: f.p });
      if (nuevo) ws.send(JSON.stringify({ t: 'vos', id: f.id, max: MAX, otros: this.todos().filter(w => w !== ws && this.ficha(w).n).map(w => { const { id, n, p } = this.ficha(w); return { id, n, p }; }), ...(this.duelo ? { duelo: this.contar(h) } : {}) }));
      this.avisar({ t: 'hola', id: f.id, n: f.n, p: f.p }, ws);
    } else if (!f.n) return;
    else if (m.t === 'e') {
      const e = estado(m); if (!e) return; e.id = f.id; f.x = e.x; f.y = e.y;
      if (this.duelo && f.juega) this.volante(ws, f, e);
      this.avisar(e, ws);
    } else if (m.t === 'duelo') this.arrancar(m, h);
    else if (this.duelo) this.jugada(ws, f, m, h);
    if (this.duelo && h > this.duelo.fin) this.terminar('tiempo');
  }

  // ================================================================ duelo
  jugadores() { return this.todos().map(w => this.ficha(w)).filter(f => f.juega); }
  lista() { return this.jugadores().map(f => [f.id, f.pun, f.mue, f.hp]).sort((a, b) => b[1] - a[1] || a[2] - b[2] || a[0] - b[0]); }
  contar(h) { const d = this.duelo; return { t: 'duelo', semilla: d.semilla, falta: Math.max(0, d.ini - h), queda: Math.max(0, d.fin - h), meta: d.meta, l: this.lista(), autos: [...d.autos].map(([k, q]) => [k, q.x, q.y, q.a]) }; }
  arrancar(m, h) {
    if (!m.on) { if (this.duelo) this.terminar('corte'); return; }
    if (this.duelo) return;
    const min = num(m.min, 10) || MINUTOS, meta = entero(m.meta, 51) && m.meta || META;
    for (const w of this.todos()) this.ficha(w).juega = false;
    this.duelo = { semilla: Math.floor(Math.random() * 1e9), ini: h + CUENTA, fin: h + CUENTA + Math.max(0.05, Math.abs(min)) * 60e3, meta, autos: new Map() };
    this.avisar(this.contar(h));
  }
  terminar(por) { this.avisar({ t: 'fin', l: this.lista(), por }); this.duelo = null; for (const w of this.todos()) this.ficha(w).juega = false; }
  dejar(f) { if (!f.juega) return; f.juega = false; if (!this.duelo) return; for (const q of this.duelo.autos.values()) if (q.de === f.id) q.de = 0; this.avisar({ t: 'tabla', l: this.lista() }); }
  volante(ws, f, e) { // cada auto lo maneja uno solo: el primero que avisó
    const A = this.duelo.autos, k = e.v ? e.v.k : undefined; for (const [i, q] of A) if (q.de === f.id && i !== k) q.de = 0;
    if (k === undefined) return; const q = A.get(k);
    if (q && q.de && q.de !== f.id && this.jugadores().some(o => o.id === q.de)) { delete e.v; ws.send(JSON.stringify({ t: 'baja', k })); return; }
    A.set(k, { x: e.x, y: e.y, a: e.a, de: f.id });
  }
  jugada(ws, f, m, h) {
    const D = this.duelo;
    if (m.t === 'juego') {
      if (!m.on) return this.dejar(f);
      if (!f.juega) { Object.assign(f, { juega: true, hp: 100, pun: 0, mue: 0, inm: Math.max(h, D.ini) + INMUNE, muerto: 0, atk: null }); this.avisar({ t: 'tabla', l: this.lista() }); }
      return;
    }
    if (!f.juega) return;
    const x = num(m.x, 1e6), y = num(m.y, 1e6), q = num(m.q, 999), w = corto(m.w, 14);
    if (m.t === 'r') { if (f.hp <= 0 && h - f.muerto > 2000) { f.hp = 100; f.inm = h + INMUNE; f.atk = null; this.avisar({ t: 'r', id: f.id }); } }
    else if (m.t === 'a') { const a = num(m.a, 1e4), o = D.autos.get(m.k); if (!entero(m.k, AUTOS) || x === null || y === null || a === null || o && o.de) return; D.autos.set(m.k, { x, y, a, de: 0 }); this.avisar({ t: 'a', k: m.k, x, y, a }, ws); }
    else if (m.t === 'b') { // una explosión: cada uno calcula lo suyo en su pantalla
      const z = num(m.z, 1e4), r = num(m.r, 90); if ([x, y, z, r, q].includes(null) || h < D.ini) return;
      const o = { t: 'b', id: f.id, x, y, z, r: Math.abs(r), q: Math.min(230, Math.abs(q)), w }; if (entero(m.c, AUTOS)) { o.c = m.c; D.autos.delete(m.c); } if (entero(m.de, 9)) o.de = m.de; this.avisar(o, ws);
    } else if (m.t === 'f') {
      const o = { t: 'f', id: f.id, w, a: num(m.a, 1e4), n: Math.min(8, Math.abs(num(m.n, 8) || 1)), x, y, bx: num(m.bx, 1e6), by: num(m.by, 1e6) }; if (o.a !== null && x !== null && y !== null) this.avisar(o, ws);
    } else if (m.t === 'g') { // al que maneja le avisa que le pegaron al auto
      const a = D.autos.get(m.k); if (!a || !a.de || a.de === f.id || q === null || h < D.ini) return;
      const v = this.todos().find(o => this.ficha(o).id === a.de); if (v && this.ficha(v).inm < h) { this.ficha(v).atk = { id: f.id, h, w }; v.send(JSON.stringify({ t: 'g', k: m.k, q: Math.abs(q), w, de: f.id })); }
    } else if (m.t === 'd') this.danio(f, m, q, w, h);
  }
  danio(f, m, q, w, h) {
    const J = this.jugadores(), v = J.find(o => o.id === m.a), D = this.duelo; if (!v || q === null || q <= 0 || v.hp <= 0 || h < D.ini) return;
    const propio = v === f; if (v.inm > h && !(propio && w === 'zona')) return;
    if (!propio && (f.hp <= 0 && h - f.muerto > 3000 || Math.hypot((f.x || 0) - (v.x || 0), (f.y || 0) - (v.y || 0)) > 600)) return; // las balas que ya salieron valen aunque el que tiró haya muerto
    let de = propio ? entero(m.de, 9) ? m.de : 0 : f.id, con = w;
    if (de && de !== v.id) v.atk = { id: de, h, w }; else if (!de && v.atk && h - v.atk.h < CREDITO) { de = v.atk.id; con = v.atk.w; } // se fue o se estrelló escapando: el punto es del último que le pegó
    v.hp = Math.max(0, Math.round((v.hp - q) * 10) / 10);
    if (v.hp > 0) return this.avisar({ t: 'h', id: v.id, hp: v.hp, de, w });
    v.muerto = h; v.mue++; const g = de !== v.id && J.find(o => o.id === de); if (g) { g.pun++; if (g.hp > 0) g.hp = Math.min(100, g.hp + 30); } else if (de === v.id) v.pun = Math.max(0, v.pun - 1);
    this.avisar({ t: 'm', id: v.id, de: g ? g.id : 0, w: con, l: this.lista() });
    if (g && g.pun >= D.meta) this.terminar('meta');
  }
  webSocketClose(ws, cod) { this.irse(ws); this.fichas.delete(ws); try { ws.close(cod >= 3000 || cod === 1000 ? cod : 1000); } catch { /* ya cerró */ } }
  webSocketError(ws) { this.irse(ws); this.fichas.delete(ws); }
}
