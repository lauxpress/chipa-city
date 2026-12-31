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
    const s = sala(), a = await abrir(s, 'A'), b = await abrir(s, 'B'); a.di('{{'); for (let i = 0; i < 60; i++) b.di(E(i)); await esperar(300);
    assert.equal(a.fin, 4002); assert.equal(b.fin, 4002);
  },
  async 'códigos y orígenes ajenos quedan afuera'() {
    const h = base.replace(/^ws/, 'http'); assert.equal((await fetch(h + '/sala/abc')).status, 404); assert.equal((await fetch(h + '/sala/ABCDEF')).status, 426);
    const w = new WebSocket(base + '/sala/ABCDEF', { headers: { Origin: 'https://otra.example' } }); assert.equal(await new Promise(r => { w.onopen = () => r('entró'); w.onerror = () => r('no'); }), 'no');
  },
};
Promise.all(Object.entries(pruebas).map(async ([n, f]) => { try { await f(); console.log('✓ ' + n); return 0; } catch (e) { console.log('✗ ' + n + '\n  ' + e.message); return 1; } })).then(r => process.exit(r.includes(1) ? 1 : 0));
