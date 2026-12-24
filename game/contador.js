// CHIPA CITY — cuántas personas jugaron. Un contador anónimo: la primera vez que alguien juega en un navegador suma uno.
// No manda nombre, partida ni identificador; usa el servicio público abacus.jasoncameron.dev, que como toda página web ve la
// conexión. Solo cuenta en el sitio publicado (no en localhost). Se apaga en Opciones → "Contar mi visita".
(function () {
  'use strict';
  const URL0 = 'https://abacus.jasoncameron.dev/', K = 'chipa-city-corrientes/jugadores', FLAG = 'chipacity.contado.v1', NO = 'chipacity.nocontar.v1';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* nada */ } };
  const publico = /\.github\.io$/.test(location.hostname), api = { total: null, get activo() { return !get(NO); }, set activo(v) { set(NO, v ? null : '1'); } };
  window.ChipaContador = api; if (!publico || !api.activo) return;
  const pedir = a => fetch(URL0 + a + '/' + K, { referrerPolicy: 'no-referrer', credentials: 'omit' }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !isFinite(j.value)) return; api.total = j.value; const s = document.querySelector('#title .sub'); if (s && j.value > 1) s.textContent += ' · ' + j.value.toLocaleString('es-AR') + ' jugadores';
  }).catch(() => { /* sin red: no pasa nada */ });
  if (get(FLAG)) { pedir('get'); return; }
  const una = () => { if (!window.Chipa || Chipa.state !== 'play') return; clearInterval(t); set(FLAG, '1'); pedir('hit'); }; const t = setInterval(una, 1500);
})();
