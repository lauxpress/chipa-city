// CHIPA CITY — lo que comparten las escenas de casino: entrar al salón, caminarlo, sentarse a jugar y salir.
// ChipaCasinoEscena(id, lugar) registra la escena. lugar: { sala (función que arma el salón), nombre, sub (bajada de la entrada), salir
// (cartel de la puerta), calle (dónde manda la cajera a despejarse), sitio [x, z] (dónde arranca), pos0, mira0 (la vista de la entrada) }.
// opts: saldo (con cuánta plata entra), alMover(n) (se llama en cada apuesta y cada premio: la ciudad guarda ahí mismo),
// cortesia() (lo que regala la caja a quien quedó sin nada; 0 si ya lo usó). Devuelve data.neto. Los archivos: ver `con` en scenes.js.
(function () {
  'use strict';
  const COMO = { blackjack: 'JUGAR AL 21', ruleta: 'JUGAR A LA RULETA', dados: 'TIRAR LOS DADOS', baccarat: 'JUGAR A PUNTO Y BANCA', holdem: "JUGAR AL TEXAS HOLD'EM", fortuna: 'GIRAR LA RUEDA', yacares: 'APOSTAR A LOS YACARÉS', show: 'VER EL SHOW', caja: 'HABLAR CON LA CAJERA' };
  window.ChipaCasinoEscena = (id, lugar) => window.ChipaScenes.register(id, {
    fov: 60, noHelpKey: false, correr: true,
    touch: { big: [['Space', 'JUGAR'], ['', '']], small: [['KeyQ', '↺'], ['KeyE', '↻'], ['KeyH', 'AYUDA'], ['Escape', 'SALIR']] },
    create(st, opts) {
      const T = window.THREE, { U } = window.ChipaScenes, cam = st.camera, SND = st.sfx, ini = Math.max(0, Math.floor(opts.saldo === undefined ? 1000 : opts.saldo));
      const baja = (() => { try { return (JSON.parse(localStorage.getItem('chipacity.opciones.v1') || '{}') || {}).calidad === 'baja'; } catch (e) { return false; } })();
      const plata = { saldo: ini, mover(n) { if (!n) return; this.saldo += n; if (opts.alMover) opts.alMover(n); } }, K = window.ChipaCasinoPiezas(st, plata), S = lugar.sala(K, baja), J = window.ChipaCasinoJuegos(K, S);
      cam.near = 0.2; cam.far = 70; cam.updateProjectionMatrix(); // cerca y lejos justos: si no, lo que va pegado a la pared parpadea
      const yo = U.jugador({ skin: '#d8a878', hair: '#2a1a10', shirt: '#2a68b8', pants: '#2a2a3a' }); yo.position.set(lugar.sitio[0], 0, lugar.sitio[1]); yo.rotation.y = Math.PI; st.scene.add(yo);
      const ctl = st.thirdPerson({ obj: yo, collider: S.choque, radius: 0.3, speed: 3.6, dist: 4.9, pitch: 0.3, lookH: 1.35, camYaw: 0, bounds: S.limite, face: Math.PI }); let modo = 'entra', tE = 0; if (S.fijo) st.seeThrough(S.fijo.material, 1.1);
      const dedo = matchMedia('(pointer: coarse)').matches, ayuda = () => st.showKeys(dedo ? ['Palanca: caminar · arrastrá: girar la cámara', 'JUGAR: sentarse', 'En las mesas: elegí la ficha y tocá', 'el lugar donde la querés poner'] : ['[WASD] o flechas: caminar · [SHIFT] correr', '[Q E] o arrastrar: girar la cámara', '[ENTER] sentarse a jugar', 'En las mesas: [1 a 6] elige la ficha,', 'flechas o mouse para el lugar, [ENTER] la pone'], 12);

      // ---------------------------------------------------------------- sentarse y levantarse
      const donde = new T.Vector3(); async function jugar(p) {
        modo = 'mesa'; st.prompt(null); st.objective(''); document.body.classList.add('cz-mesa'); donde.copy(yo.position); yo.visible = false; st.seeTarget = null; K.mirarDesde(donde.clone().setY(1.35)); if (p.tipo === 'slots') { S.foco.target.position.set(p.px, 0.8, p.pz); S.foco.position.set(p.x + Math.sin(p.giro) * 0.4, 3, p.z + Math.cos(p.giro) * 0.4); } else if (S.mesas[p.tipo]) S.alumbrar(S.mesas[p.tipo].g);
        SND.tone(520, 0.08, { type: 'triangle', vol: 0.06 }); try { await J[p.tipo](S.mesas[p.tipo], p); } catch (e) { console.error('casino', p.tipo, e); K.lema('Esta mesa se cerró por un problema.', 3); }
        if (st.done) return; const m = S.mesas[p.tipo]; if (m) { for (const k in m.pilas) K.sacarPila(m.pilas[k]); m.pilas = {}; } K.cancelar(); K.sinEts(); K.info(''); K.enJuego(0); document.body.classList.remove('cz-mesa'); yo.position.copy(donde); yo.visible = true; K.camLibre = true; cam.fov = 60; cam.updateProjectionMatrix(); modo = 'camina'; meta();
      }
      const meta = () => st.objective('<b>' + lugar.nombre.toUpperCase() + '</b><br>' + (plata.saldo < 10 ? 'Te quedaste sin fichas: pasá por la caja.' : 'Acercate a una mesa o a una máquina.'));
      async function caja() {
        modo = 'habla'; const n = plata.saldo < 100 ? (opts.cortesia ? opts.cortesia() : 300) : 0, neto = plata.saldo - ini; if (n) K.mover(n); S.cajera.hacer('habla', 3); K.camLibre = true;
        await st.say('Cajera', n ? 'Se nota que viene golpeado. Le dejo ' + K.$(n) + ' en fichas, atención de la casa. Una sola vez por día, ¿eh?' : plata.saldo < 100 ? 'Hoy ya le di su cortesía. Dese una vuelta por ' + lugar.calle + ' y vuelva mañana.' : neto > 0 ? 'Va ganando ' + K.$(neto) + '. Si me permite un consejo: retirarse a tiempo también es ganar.' : neto < 0 ? 'Va perdiendo ' + K.$(-neto) + '. No corra atrás de la plata, que ella corre más rápido.' : 'Las fichas son su misma plata: lo que gana se lo lleva puesto.'); modo = 'camina'; meta();
      }
      const salir = () => { const neto = plata.saldo - ini; modo = 'sale'; st.finish({ ok: neto > 0, score: Math.max(0, neto), message: false, data: { neto, salio: true } }); };
      const usar = p => { if (p.ocupada) { K.lema('Esa máquina está ocupada.', 1.6); return; } if (p.tipo === 'caja') caja(); else if (p.tipo === 'puerta') salir(); else jugar(p); };
      st.onEscape = () => { if (modo !== 'mesa' || !K.pidiendo) return false; const d = K.pidiendo.defs().filter(Boolean).find(q => q.a === 'fuera' || q.a === 0 && q.key === 'X'); if (!d || d.off) return false; st.hits.KeyX = true; return true; };

      // ---------------------------------------------------------------- girar la cámara arrastrando
      let pid = null, px = 0, py = 0; const cv = st.root.querySelector('canvas.cs3d-gl'); cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', e => { if (modo === 'camina') { pid = e.pointerId; px = e.clientX; py = e.clientY; } }); const mueve = e => { if (e.pointerId !== pid) return; ctl.camYawT -= (e.clientX - px) * 0.006; ctl.pitch = U.clamp(ctl.pitch + (e.clientY - py) * 0.004, 0.08, 0.85); px = e.clientX; py = e.clientY; }, suelta = e => { if (e.pointerId === pid) pid = null; }; addEventListener('pointermove', mueve); addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);

      // ---------------------------------------------------------------- ambiente: murmullo, agua, maquinitas lejanas y un chamamé lento
      SND.loop({ freq: 520, filter: 'bandpass', q: 0.8, vol: 0.022 }); SND.loop({ freq: 1500, filter: 'bandpass', q: 0.6, vol: 0.012 }); let mt = 0, mi = 0, jt = 2; const ES = [196, 220, 247, 262, 294, 330, 349, 392, 440, 494, 523], AC = [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]];
      const musica = dt => { if ((mt -= dt) <= 0) { mt = 0.24; const a = AC[Math.floor(mi / 12) % 4], b = mi % 6; if (b === 0) SND.tone(ES[a[0]] / 2, 0.4, { type: 'triangle', vol: 0.02 }); if (b === 3) SND.tone(ES[a[1]] / 2, 0.3, { type: 'triangle', vol: 0.014 }); if (b && Math.random() < 0.5) SND.tone(ES[a[(b + mi) % 3]] * (Math.random() < 0.25 ? 2 : 1), 0.2, { type: 'triangle', vol: 0.009 }); mi++; } if ((jt -= dt) <= 0) { jt = 1.5 + Math.random() * 4; const f = 600 + Math.random() * 700, p = Math.random() * 1.6 - 1; for (let i = 0; i < 4; i++) SND.tone(f * [1, 1.25, 1.5, 2][i], 0.07, { type: 'square', vol: 0.007, delay: i * 0.08, pan: p }); } };

      // ---------------------------------------------------------------- entrada: la vista de la foto y después al hombro
      const { mira0 } = lugar, pos0 = innerWidth < innerHeight ? lugar.pos0.map((v, i) => mira0[i] + (v - mira0[i]) / 1.28) : lugar.pos0; // en vertical K.camara se aleja 1,28 y se iría atrás de la pared
      cam.position.set(...pos0); K.mirarDesde(new T.Vector3(...mira0)); K.camara(null, pos0, mira0, 66, 1.2); cam.fov = 66; K.camYa(); yo.visible = false; st.titleCard(lugar.nombre, lugar.sub, 3.6); const listo = () => { modo = 'camina'; yo.visible = true; K.camLibre = true; ctl.first = true; cam.fov = 60; cam.updateProjectionMatrix(); meta(); ayuda(); };
      const q = new T.Vector3();
      return {
        update(dt, t) {
          if (modo === 'entra') { tE += dt; K.camara(null, [pos0[0] - tE * 0.12, pos0[1] - tE * 0.1, pos0[2] - tE * 0.25], mira0, 66, 3); if (tE > 4.6 || tE > 0.6 && st.hit('Enter', 'Space', 'Escape')) { listo(); st.hits = {}; } }
          else if (modo === 'camina') { ctl.update(dt); const c = cam.position, h = yo.position; q.copy(st.seeTarget); let k = 1; for (const [e, l] of [['x', S.X - 0.35], ['z', S.Z - 0.35]]) { const d = c[e] - q[e]; if (Math.abs(c[e]) > l && d) k = Math.min(k, (Math.sign(c[e]) * l - q[e]) / d); } if (k < 1) c.lerpVectors(q, c, Math.max(0.12, k)); c.y = Math.min(c.y, S.techo(c.x, c.z));  cam.lookAt(q); h.y = U.damp(h.y, S.piso(h.x, h.z), 14, dt);
            S.foco.target.position.set(h.x, 0.8, h.z); S.foco.position.set(h.x + 0.3, 3.2, h.z + 0.6); const p = st.nearest(S.puestos, h.x, h.z); st.prompt(p && !st.busy ? '<b>ENTER</b> ' + (p.ocupada ? 'MÁQUINA OCUPADA' : p.tipo === 'puerta' ? lugar.salir : COMO[p.tipo] || p.nombre) : null); if (p && st.action()) usar(p); }
          else if (modo === 'habla') { U.animPerson(yo, 0, dt); }
          { const u = st.post, m = modo === 'mesa' ? 1 : 0; u.bloomThr.value = U.damp(u.bloomThr.value, m ? 1.25 : 0.85, 5, dt); u.bloom.value = U.damp(u.bloom.value, m ? 0.6 : 1.05, 5, dt); S.foco.intensity = U.damp(S.foco.intensity, m ? 0.75 : 1.7, 5, dt); } // en la mesa, menos resplandor: las cartas se tienen que leer
          K.paso(dt, t); S.paso(dt, t); if (S.musica) S.musica(dt, modo === 'camina' ? yo.position : cam.position, modo === 'mesa'); else musica(dt);
        },
        idle(dt, t) { S.paso(dt, t); },
        dispose() { document.body.classList.remove('cz-mesa'); removeEventListener('pointermove', mueve); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', suelta); },
        debug: { K, S, J, plata, ctl, yo, jugar: id => jugar(id === 'slots' ? S.maquinas.find(m => !m.ocupada) : S.puestos.find(p => p.tipo === id)), maquina: n => jugar(S.maquinas[n]), listo, get modo() { return modo; } },
      };
    },
  });
})();
