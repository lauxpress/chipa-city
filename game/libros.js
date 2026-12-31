// CHIPA CITY — paso `libros` de las misiones: repartir libros por la ciudad (la misión de Otto, en missions_sec.js).
//   { type: 'libros', libros: [{ id, t, a }], entregas: [{ who, at, look, zona, libro: id, pide, gracias, no }], propina }
// Cada lector espera en el cordón de la calle más cercana a `at` y dice qué busca sin nombrar el libro: hay que elegir cuál darle.
// Se reparte en el orden que se quiera (la flecha va al más cercano). Los golpes con el vehículo gastan los libros; si se arruinan, se falla,
// pero lo ya entregado queda entregado al reintentar.
'use strict';
(() => {
  const C = window.Chipa, M = C && C.missions && C.missions.motor; if (!M) return;
  const { STEPS, ACCION, waitTick, setBar, hideBar, say, banner, dialog, lineObjs, choose, failRun, rPerson, rMarker, rUnmark, clamp, m2px, pick } = M;
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), QUEJAS = ['(Uno de los libros se quejó. Era de los de tapa dura.)', '(Se salió una página. La metés donde te parece.)', '(Con cuidado: son usados, no usados por vos.)'];
  let memoria = null; // lo entregado en esta corrida, para no repetirlo si se reintenta desde el punto de control

  STEPS.libros = (st, run, paso) => {
    if (!(memoria && run.retry && run.from === paso && memoria.id === run.m.id)) memoria = { id: run.m.id, hechas: new Set(), propinas: [], errados: 0 };
    const Q = memoria, r = m2px(st.r || 13), base = st.propina || 300; let estado = 100, hp = null, auto = null, charla = false, actual = null, quejas = 0;
    run.vehicle = null; // se reparte en lo que sea: la motito es un préstamo, no una obligación
    const L = st.entregas.map((e, i) => {
      const at = C.missions.resolveAt(e.at, C.player), dp = C.missions.snapDrive(at[0], at[1]), [x, y] = M.curbSpot(dp), p = rPerson(run, x, y, e.look, { a: Math.atan2(dp.y - y, dp.x - x) }); p.who = e.who;
      const o = { e, i, x, y, p, hecho: Q.hechas.has(i) }; if (!o.hecho) { p.aro = '#f0c030'; o.mk = rMarker(run, x, y, '#f0c030', e.who + ' · ' + e.zona, 10); o.mk.persona = true; } return o;
    });
    const quedan = () => L.filter(o => !o.hecho), libro = id => st.libros.find(b => b.id === id);
    async function entregar(o) {
      charla = true; hideBar(); o.p.saluda = false; const e = o.e, buenos = quedan().map(q => q.e.libro).filter(id => id !== e.libro); let fallo = false;
      // tres para elegir: el que va y dos de los que todavía llevás (o de los que ya entregaste, si quedan pocos)
      const otros = []; for (const l of [buenos, st.libros.map(b => b.id).filter(id => id !== e.libro && !buenos.includes(id))]) while (otros.length < 2 && l.length) otros.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]);
      let ops = [e.libro, ...otros].sort(() => Math.random() - 0.5);
      await dialog(lineObjs(e.pide.slice(0, -1), e.who, e.look, run)); if (M.activa !== run) return;
      for (;;) {
        const k = await choose(e.pide[e.pide.length - 1], ops.map(id => ({ text: `${libro(id).t}, de ${libro(id).a}` })), e.who, e.look); if (M.activa !== run) return;
        if (ops[k] === e.libro) break;
        fallo = true; Q.errados++; C.sfx.blip(200, 0.2, 0.12); ops = ops.filter((_, i) => i !== k); await dialog(lineObjs(e.no || 'No, ese no es. Fijate bien, che.', e.who, e.look, run)); if (M.activa !== run) return;
      }
      await dialog(lineObjs(e.gracias, e.who, e.look, run)); if (M.activa !== run) return;
      const plata = Math.round(base * (0.4 + 0.6 * estado / 100) * (fallo ? 0.4 : 1) / 10) * 10; Q.hechas.add(o.i); Q.propinas.push({ label: 'PROPINA DE ' + e.who.toUpperCase(), money: plata });
      o.hecho = true; rUnmark(run, o.mk); o.p.aro = null; actual = null; [660, 880].forEach((f, i) => setTimeout(() => C.sfx.blip(f, 0.12, 0.12), i * 110));
      banner(`<small>${M.esc(libro(e.libro).t).toUpperCase()} · ENTREGADO</small><br>PROPINA $${plata}`, 2.4, 'small'); charla = false;
    }
    return waitTick(run, dt => {
      if (charla) return false; const P = C.player, v = P.car, yo = v || P, F = quedan();
      run.stats.errados = Q.errados; run.stats.libros = Math.round(estado); run.extra = `LIBROS ${L.length - F.length}/${L.length} · COMO NUEVOS ${Math.round(estado)}%`;
      if (!F.length) { run.bonus.push(...Q.propinas); return true; }
      // golpes: cada choque los gasta un poco
      if (v !== auto) { auto = v; hp = v ? v.hp : null; }
      if (v && v.hp < hp - 1.5) { estado = Math.max(0, estado - (hp - v.hp) * 0.45 / (1 + run.fallos * 0.4)); if (quejas <= 0) { quejas = 6; say('', pick(QUEJAS), 2.6); } if (estado <= 0) { failRun(run, 'Los libros quedaron hechos papel picado. Otto no te dijo nada, y eso fue peor.'); return false; } }
      quejas -= dt; hp = v ? v.hp : null;
      // la flecha va al más cercano; no cambia de destino por una diferencia chica
      const c = F.reduce((a, b) => d(yo, b) < d(yo, a) ? b : a); if (!actual || actual.hecho || d(yo, c) < d(yo, actual) * 0.6) actual = c;
      for (const o of F) { const q = d(yo, o); o.p.saluda = q < 260; o.mk.color = o === actual ? '#80e060' : '#f0c030'; o.p.aro = o.mk.color; if (q < 160) o.p.a = Math.atan2(yo.y - o.y, yo.x - o.x); }
      run.hint = `LLEVALE SU LIBRO A ${actual.e.who.toUpperCase()}\n${actual.e.zona.toUpperCase()}`; run.target = actual; const q = d(yo, actual);
      if (q < r && !P.bus) { if (Math.hypot(yo.vx || 0, yo.vy || 0) < 14 || !v) entregar(actual).catch(e => { console.error('[libros]', e); charla = false; }); else run.override = { hint: 'FRENÁ AL LADO DE ' + actual.e.who.toUpperCase(), target: actual }; }
      return false;
    });
  };
  ACCION.add('libros');
})();
