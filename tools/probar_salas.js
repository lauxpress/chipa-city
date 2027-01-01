// Prueba el servidor de salas con conexiones de verdad. Primero, en otra consola: npx wrangler dev --port 8787
// Uso: node tools/probar_salas.js [ws://localhost:8787]   (Node 22 o más nuevo)
const base = process.argv[2] || 'ws://localhost:8787', assert = require('node:assert'), LENTO = /localhost/.test(base) ? 1 : 6; // por internet se espera más
const esperar = ms => new Promise(r => setTimeout(r, ms * LENTO));
const sala = () => 'T' + Array.from({ length: 5 }, () => 'ABCDEFGH23456789'[Math.random() * 16 | 0]).join('');
function abrir(cod, nombre, clave = '') {
  return new Promise(res => {
    const w = new WebSocket(base + '/sala/' + cod + '?c=' + clave, { headers: { Origin: 'http://localhost:8787' } }), j = { w, m: [], fin: null, di: o => w.send(typeof o === 'string' ? o : JSON.stringify(o)), de: t => j.m.filter(q => q.t === t) };
    w.onmessage = e => j.m.push(JSON.parse(e.data)); w.onclose = e => { j.fin = e.code; res(j); }; w.onerror = () => res(j);
    w.onopen = () => { if (nombre) j.di({ t: 'hola', n: nombre, p: 'pibe' }); setTimeout(() => res(j), 150 * LENTO); };
  });
}
const E = (x = 1, mas = {}) => ({ t: 'e', s: 5, x, y: 2, z: 0, a: 1, k: 0, ...mas });
const pruebas = {
  async 'dos se ven, y solo en su sala'() {
    const s = sala(), a = await abrir(s, 'Ana'), b = await abrir(s, 'Beto'), c = await abrir(sala(), 'Otro');
    assert.equal(b.de('vos')[0].otros[0].n, 'Ana'); assert.equal(a.de('hola')[0].n, 'Beto');
    a.di(E(77, { v: { t: 'sedan', c: '#ff0000', d: '#ffffff' } })); await esperar(200);
    assert.equal(b.de('e')[0].x, 77); assert.equal(b.de('e')[0].v.t, 'sedan'); assert.equal(a.de('e').length, 0); assert.equal(c.de('e').length, 0);
    b.w.close(); await esperar(200); assert.equal(a.de('chau').length, 1);
  },
  async 'limpia lo que llega'() {
    const s = sala(), a = await abrir(s, '<img src=x onerror=1>'), b = await abrir(s, 'B');
    assert.ok(!/[<>"&]/.test(b.de('vos')[0].otros[0].n)); assert.ok(b.de('vos')[0].otros[0].n.length <= 16);
    a.di(E(1, { raro: 'x', v: { t: '<b>', c: 5 } })); a.di(E('hola')); a.di({ t: 'nada' }); a.di('null'); await esperar(200);
    assert.equal(b.de('e').length, 1); assert.equal(b.de('e')[0].raro, undefined); assert.equal(b.de('e')[0].v.t, 'b'); assert.equal(a.fin, null);
  },
  async 'entran ocho y el noveno no; al irse uno se libera'() {
    const s = sala(), l = []; for (let i = 0; i < 8; i++) l.push(await abrir(s, 'J' + i));
    assert.equal(new Set(l.map(j => j.de('vos')[0].id)).size, 8);
    const n = await abrir(s, 'Nueve'); await esperar(100); assert.equal(n.fin, 4001);
    l[3].w.close(); await esperar(200); const d = await abrir(s, 'Diez'); assert.equal(d.de('vos')[0].id, 4);
  },
  async 'el que vuelve con su clave no queda duplicado'() {
    const s = sala(), a = await abrir(s, 'Ana'), b = await abrir(s, 'Beto', 'CLAVE'), b2 = await abrir(s, 'Beto', 'CLAVE'); await esperar(200);
    assert.equal(b.fin, 4004); assert.equal(b2.de('vos')[0].otros.length, 1); assert.equal(a.de('chau').length, 1);
  },
  async 'corta al que manda basura o demasiado'() {
    const s = sala(), a = await abrir(s, 'A'), b = await abrir(s, 'B'); a.di('{{'); for (let i = 0; i < 120; i++) b.di(E(i)); await esperar(300);
    assert.equal(a.fin, 4002); assert.equal(b.fin, 4002);
  },
  async 'duelo: cuenta, vida, puntos y final'() {
    const s = sala(), a = await abrir(s, 'Ana'), b = await abrir(s, 'Beto'), c = await abrir(s, 'Mira'), A = a.de('vos')[0].id, B = b.de('vos')[0].id;
    a.di({ t: 'juego', on: true }); a.di({ t: 'duelo', on: true, meta: 2, min: 1 }); await esperar(200); const d = b.de('duelo')[0]; assert.ok(d.falta > 3000 && d.meta === 2 && d.semilla >= 0);
    for (const j of [a, b]) { j.di({ t: 'juego', on: true }); j.di(E(100)); } a.di({ t: 'd', a: B, q: 50, w: 'uzi' }); await esperar(200);
    assert.deepEqual(a.de('tabla').at(-1).l.map(q => q[3]), [100, 100]); assert.equal(b.de('h').length, 0); // en la cuenta regresiva no vale
    const tarde = await abrir(s, 'Tarde'); assert.equal(tarde.de('vos')[0].duelo.l.length, 2); tarde.w.close();
    a.di(E(100, { w: 2, v: { t: 'sedan', c: '#ff0000', d: '#ffffff', k: 3 } })); await esperar(100); b.di(E(100, { v: { t: 'sedan', c: '#ff0000', d: '#ffffff', k: 3 } })); await esperar(100); // el mismo auto no lo manejan dos
    assert.equal(b.de('baja')[0].k, 3); assert.equal(b.de('e').at(-1).v.k, 3); assert.equal(a.de('e').at(-1).v, undefined); b.di(E(100));
    await new Promise(r => setTimeout(r, d.falta + 2300)); // cuenta regresiva y los 2 segundos sin daño
    a.di({ t: 'd', a: B, q: 60, w: 'uzi' }); c.di({ t: 'd', a: B, q: 60, w: 'uzi' }); a.di({ t: 'd', a: B, q: 'x' }); await esperar(200); assert.equal(b.de('h').at(-1).hp, 40); // el que mira no lastima
    b.di({ t: 'g', k: 3, q: 9, w: 'uzi' }); await esperar(150); assert.equal(a.de('g')[0].de, B);
    b.di({ t: 'd', a: B, q: 999, w: '' }); await esperar(200); assert.equal(a.de('m')[0].de, A); assert.deepEqual(a.de('m')[0].l[0].slice(0, 3), [A, 1, 0]); // se estrelló escapando: el punto es de Ana
    a.di({ t: 'd', a: B, q: 60, w: 'uzi' }); b.di({ t: 'r' }); await esperar(150); assert.equal(b.de('r').length, 0); await new Promise(r => setTimeout(r, 2200)); b.di({ t: 'r' }); await esperar(100); assert.equal(b.de('r').length, 1);
    a.di({ t: 'd', a: B, q: 100, w: 'uzi' }); await esperar(100); assert.equal(a.de('m').length, 1); await new Promise(r => setTimeout(r, 2100));
    b.di(E(5000)); a.di({ t: 'd', a: B, q: 100, w: 'uzi' }); await esperar(150); assert.equal(a.de('m').length, 1); b.di(E(100)); await esperar(100); // demasiado lejos
    a.di({ t: 'd', a: B, q: 100, w: 'misil' }); await esperar(200); assert.equal(c.de('fin')[0].por, 'meta'); assert.equal(c.de('fin')[0].l[0][1], 2);
  },
  async 'duelo: termina solo por tiempo y el que se va sale de la tabla'() {
    const s = sala(), a = await abrir(s, 'Ana'), b = await abrir(s, 'Beto'); a.di({ t: 'duelo', on: true, min: 0.02 }); await esperar(100); a.di({ t: 'juego', on: true }); b.di({ t: 'juego', on: true }); await esperar(100); assert.equal(a.de('tabla').at(-1).l.length, 2);
    b.w.close(); await esperar(150); assert.equal(a.de('tabla').at(-1).l.length, 1); await new Promise(r => setTimeout(r, 8200)); a.di(E(1)); await esperar(150); assert.equal(a.de('fin')[0].por, 'tiempo');
  },
  async 'códigos y orígenes ajenos quedan afuera'() {
    const h = base.replace(/^ws/, 'http'); assert.equal((await fetch(h + '/sala/abc')).status, 404); assert.equal((await fetch(h + '/sala/ABCDEF')).status, 426);
    const w = new WebSocket(base + '/sala/ABCDEF', { headers: { Origin: 'https://otra.example' } }); assert.equal(await new Promise(r => { w.onopen = () => r('entró'); w.onerror = () => r('no'); }), 'no');
  },
};
Promise.all(Object.entries(pruebas).map(async ([n, f]) => { try { await f(); console.log('✓ ' + n); return 0; } catch (e) { console.log('✗ ' + n + '\n  ' + e.message); return 1; } })).then(r => process.exit(r.includes(1) ? 1 : 0));
