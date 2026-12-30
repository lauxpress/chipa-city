// CHIPA CITY — servidor de salas para pasear juntos (Cloudflare Workers + Durable Objects).
// Cada sala es un objeto con su código. No simula nada ni guarda nada: recibe dónde está cada uno y se lo pasa a los demás.
//
//   navegador → servidor   { t:'hola', n: nombre, p: personaje }   al entrar, y otra vez si cambia de nombre o de personaje
//                          { t:'e', s, x, y, z, a, k, v }          dónde estoy (s: mi reloj en ms; k: señas; v: vehículo o nada)
//   servidor → navegador   { t:'vos', id, max, otros:[{id,n,p}] }  bienvenida
//                          { t:'hola', id, n, p } · { t:'e', id, … } · { t:'chau', id }
// Cierra con 4001 (sala llena), 4002 (mensajes raros o demasiados) o 4003 (mucho tiempo sin dar señales).
import { DurableObject } from 'cloudflare:workers';

const MAX = 8;
const CODIGO = /^\/sala\/([A-HJ-NP-Z2-9]{6})$/, POR_SEG = 25, CALLADO = 90e3;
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
function estado(m) {
  const s = num(m.s, 1e13), x = num(m.x, 1e6), y = num(m.y, 1e6), z = num(m.z, 1e5), a = num(m.a, 1e4);
  if (s === null || x === null || y === null || z === null || a === null) return null;
  const r = { t: 'e', s, x, y, z, a, k: (num(m.k, 255) || 0) & 255 }, v = m.v;
  if (v && typeof v === 'object') r.v = { t: corto(v.t, 20), c: corto(v.c, 9), d: corto(v.d, 9), l: corto(v.l, 12), r: corto(v.r, 12), i: corto(v.i, 8) };
  return r;
}

export class Sala extends DurableObject {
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
  irse(ws) { const f = this.ficha(ws); if (f.fuera) return; f.fuera = true; if (f.n) this.avisar({ t: 'chau', id: f.id }, ws); }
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
      if (nuevo) ws.send(JSON.stringify({ t: 'vos', id: f.id, max: MAX, otros: this.todos().filter(w => w !== ws && this.ficha(w).n).map(w => { const { id, n, p } = this.ficha(w); return { id, n, p }; }) }));
      this.avisar({ t: 'hola', id: f.id, n: f.n, p: f.p }, ws);
    } else if (m.t === 'e' && f.n) { const e = estado(m); if (e) { e.id = f.id; this.avisar(e, ws); } }
  }
  webSocketClose(ws, cod) { this.irse(ws); this.fichas.delete(ws); try { ws.close(cod >= 3000 || cod === 1000 ? cod : 1000); } catch { /* ya cerró */ } }
  webSocketError(ws) { this.irse(ws); this.fichas.delete(ws); }
}
