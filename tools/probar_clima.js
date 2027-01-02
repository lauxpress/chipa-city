// Corre el clima de Chipa City sin el juego y muestra cuánto dura cada estado, cada cuánto llueve y cuánto tarda en secarse la calle.
//   node tools/probar_clima.js [mes 1-12] [días]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const mes = (+process.argv[2] || new Date().getMonth() + 1) - 1, dias = +process.argv[3] || 400;
const ventana = { addEventListener() {} };
class Fecha extends Date { getMonth() { return mes; } }
let ms = 0;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'game', 'clima.js'), 'utf8'), { window: ventana, Math, JSON, isFinite, Object, Date: Fecha, performance: { now: () => ms }, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {} });
const C = ventana.CLIMA, V = C.V, dt = 0.25, t = {}, pasa = {}; let n = 0, llueve = 0, moja = 0, tmin = 99, tmax = -99, ant = C.estado, lluvias = 0, antes = 0, seco = null, secas = [], salto = 0, prev = { ...V };
for (let s = 0; s < dias * 1440; s += dt) {
  ms = s * 1000; const h = (s / 60) % 24; C.paso(dt, h); n++; t[C.estado] = (t[C.estado] || 0) + 1; tmin = Math.min(tmin, V.temp); tmax = Math.max(tmax, V.temp);
  for (const k in V) { if (!isFinite(V[k]) || (!['dir', 'temp', 'masa'].includes(k) && (V[k] < 0 || V[k] > 1))) throw new Error(k + ' fuera de rango: ' + V[k]); if (k !== 'dir' && s > 1) salto = Math.max(salto, Math.abs(V[k] - prev[k])); } prev = { ...V };
  if (C.estado !== ant) { const k = ant + ' → ' + C.estado; pasa[k] = (pasa[k] || 0) + 1; ant = C.estado; }
  if (V.lluvia > 0.05) { llueve++; if (antes <= 0.05) lluvias++; seco = null; } else if (antes > 0.05) seco = s; antes = V.lluvia;
  if (V.suelo > 0.05) moja++; else if (seco !== null) { secas.push(s - seco); seco = null; }
}
const pc = x => (100 * x / n).toFixed(1) + '%';
console.log('mes ' + (mes + 1) + ', ' + dias + ' días de juego (24 minutos cada uno)'); for (const k of Object.keys(C.ESTADOS)) console.log('  ' + C.ESTADOS[k].n.padEnd(14) + pc(t[k] || 0));
console.log('llueve ' + pc(llueve) + ' del tiempo, una lluvia cada ' + (dias * 24 / lluvias).toFixed(0) + ' minutos · piso mojado ' + pc(moja) + ' · tarda en secarse ' + (secas.reduce((a, b) => a + b, 0) / secas.length / 60).toFixed(1) + ' minutos');
console.log('temperatura de ' + tmin.toFixed(0) + '° a ' + tmax.toFixed(0) + '° · mayor salto en un cuarto de segundo: ' + salto.toFixed(3));
if (process.argv[4]) console.log(pasa);
