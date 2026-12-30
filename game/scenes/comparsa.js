// CHIPA CITY — la comparsa del escenario: reina, comparseras con espaldar de plumas y batucada, bailando a tiempo con la música.
// ChipaComparsa(st, o) → { paso(dt, t), musica(dt, vol), cerrar, aplaudir(), acto, alCambiar }. o: { y (alto del tablado), chica (menos gente y plumas) }.
// Tres actos, uno por comparsa: al terminar cada uno se cierra el telón (`telon` va de 0 abierto a 1 cerrado) y cambian los colores.
// Metros. El público está hacia +z. Los lugares del baile (FORMAS) suponen un tablado de 15 × 6 con pasarela hasta z = −3.
(function () {
  'use strict';
  const TAU = Math.PI * 2, BPM = 126, PULSO = 60 / BPM, LARGO = 72; // LARGO: pulsos que dura un acto
  // los mismos colores que en el corsódromo (corsos.js): son del juego, no los vestuarios reales
  const ACTOS = window.ChipaComparsaActos = [
    { n: 'ARÁ BERÁ', c: ['#1e90e8', '#f2f6fa', '#f4d040'] },
    { n: 'SAPUCAY', c: ['#f0342c', '#ff9a20', '#ffe040'] },
    { n: 'COPACABANA', c: ['#26c060', '#f8f0c8', '#ff5aa8'] },
  ];
  window.ChipaComparsa = function (st, o) {
    const T = window.THREE, { U } = window.ChipaScenes, Y = o.y || 1, n = o.chica ? 6 : 8, raiz = new T.Group(), C = { acto: 0, telon: 0, alCambiar: null }; st.scene.add(raiz);
    const mats = [0, 1, 2].map(k => U.mat({ color: ACTOS[0].c[k], emissive: ACTOS[0].c[k], ei: 0.32, rough: 0.7, flat: false })), oro = U.mat({ color: 0xf0c040, emissive: 0x7a4a00, metal: 0.5, rough: 0.3, ei: 0.7 }), pinta = () => mats.forEach((m, k) => { m.color.copy(U.C(ACTOS[C.acto].c[k])); m.emissive.copy(m.color); });

    // ---------------------------------------------------------------- plumas: todas las de un color van en una malla
    const junta = l => { const pos = [], nor = [], v = new T.Vector3(), nm = new T.Matrix3(); for (const [g0, m] of l) { const g = g0.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal; nm.getNormalMatrix(m); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; };
    const bola = st.track(new T.SphereGeometry(0.5, 7, 6)), pieza = (x, y, z, rx, rz, sx, sy, sz) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz, 'ZXY')), new T.Vector3(sx, sy, sz)); return [bola, m.multiply(new T.Matrix4().makeTranslation(0, 0.5, 0))]; };
    const vestir = (d, reina) => { // d: huesos de U.person. El espaldar va colgado del torso; la vincha, de la cabeza
      const L = [[], [], []], fila = (N, ab, l, w, y, z, k0, r0) => { for (let i = 0; i < N; i++) { const u = N > 1 ? i / (N - 1) * 2 - 1 : 0, a = -u * ab, ll = l * (1 - 0.14 * u * u); L[(i + k0) % 3].push(pieza(Math.sin(-a) * r0, y + Math.cos(a) * r0, z, -0.12, a, w, ll, 0.045)); } };
      const esp = new T.Group(), g = o.chica ? 0.7 : 1; esp.position.set(0, 0.42, -0.2); d.torso.add(esp);
      if (reina) { fila(Math.round(17 * g), 1.62, 1.5, 0.24, 0, -0.05, 0, 0.12); fila(Math.round(13 * g), 1.4, 1.02, 0.22, 0, 0, 1, 0.1); fila(9, 1.2, 0.6, 0.18, 0, 0.05, 2, 0.08); } else { fila(Math.round(11 * g), 1.45, 0.86, 0.2, 0, -0.02, 0, 0.1); fila(7, 1.2, 0.52, 0.17, 0, 0.03, 1, 0.08); }
      L.forEach((l, k) => { if (!l.length) return; const m = new T.Mesh(junta(l), mats[k]); m.castShadow = k === 0; esp.add(m); });
      const aro = new T.Mesh(new T.TorusGeometry(reina ? 0.2 : 0.16, 0.03, 6, 16), oro); esp.add(aro);
      // faldellín de plumas cortas y hombreras
      const F = [[], [], []]; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, q = pieza(0, 0, 0, 0, 0, 1, 1, 1)[1]; q.compose(new T.Vector3(Math.sin(a) * 0.21, 0.05, Math.cos(a) * 0.13), new T.Quaternion().setFromEuler(new T.Euler(2.62, a, 0, 'YXZ')), new T.Vector3(0.13, reina ? 0.4 : 0.32, 0.04)).multiply(new T.Matrix4().makeTranslation(0, 0.5, 0)); F[i % 2].push([bola, q]); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F[(i + 1) % 3].push(pieza(s * 0.28, 0.6, -0.02, 0, -s * (0.5 + i * 0.32), 0.09, 0.3, 0.05));
      F.forEach((l, k) => { if (l.length) d.torso.add(new T.Mesh(junta(l), mats[k])); }); const cin = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.05, 12), oro); cin.scale.z = 0.62; cin.position.y = 0.1; d.torso.add(cin);
      const P = [[], [], []]; for (let i = 0; i < (reina ? 7 : 5); i++) { const N = reina ? 6 : 4, u = i / N * 2 - 1; P[i % 3].push(pieza(u * 0.14, 0.36, 0, -0.1, -u * 0.8, 0.1, (reina ? 0.62 : 0.4) * (1 - 0.2 * u * u), 0.04)); } P.forEach((l, k) => { if (l.length) d.head.add(new T.Mesh(junta(l), mats[k])); }); const vin = new T.Mesh(new T.BoxGeometry(0.4, 0.09, 0.4), oro); vin.position.y = 0.35; d.head.add(vin);
      // corpiño y culote de lentejuelas, del color de la comparsa
      for (const [w, h, z, y, k] of [[0.44, 0.2, 0.27, 0.5, 0], [0.39, 0.17, 0.245, 0.32, 1], [0.38, 0.17, 0.245, 0.16, 0], [0.43, 0.14, 0.27, 0.02, 0]]) { const q = new T.Mesh(new T.BoxGeometry(w, h, z), mats[k]); q.position.y = y; q.castShadow = true; d.torso.add(q); } for (const y of [0.41, 0.235]) { const q = new T.Mesh(new T.BoxGeometry(0.43, 0.025, 0.268), oro); q.position.y = y; d.torso.add(q); }
      // pulseras y botas doradas
      for (const b of [d.armL, d.armR]) { const p = new T.Mesh(new T.BoxGeometry(0.16, 0.09, 0.16), oro); p.position.y = -0.46; b.add(p); } for (const b of [d.legL, d.legR]) { const p = new T.Mesh(new T.BoxGeometry(0.2, 0.26, 0.2), oro); p.position.y = -0.68; b.add(p); }
      return esp;
    };
    const PIEL = ['#c89a70', '#a87850', '#e0b890', '#8a5c3c'], PELO = ['#1a1014', '#3a1a0a', '#6a3a1a', '#1a1a1a'], PEIN = ['largo', 'melena', 'rulos', 'colita'];
    const nueva = (i, reina) => { const p = U.person({ skin: PIEL[i % 4], hair: PELO[(i * 3 + 1) % 4], pelo: reina ? 'largo' : PEIN[i % 4], figura: 'f', cuerpo: 'flaco', shirt: '#f6e8c0', pants: '#f0c848', arriba: 'musculosa', abajo: 'malla', zapatos: '#d8a030', aros: '#f0c040', labios: '#d02848' }), d = p.userData; raiz.add(p); return { p, d, esp: vestir(d, reina), i, reina, f: i * 0.13 }; };
    const reina = nueva(1, true), cuerpo = Array.from({ length: n }, (_, i) => nueva(i, false)), todas = [reina, ...cuerpo];

    // ---------------------------------------------------------------- dónde se para cada una: FORMAS[k](i) → [x, z]; i = −1 es la reina
    const m = (n - 1) / 2, FORMAS = [
      i => i < 0 ? [0, -10.7] : i % 2 ? [((i >> 1) - (n / 2 - 1) / 2) * 2.5 + 0.6, -13.6] : [((i >> 1) - (n / 2 - 1) / 2) * 2.5 - 0.6, -12.2],       // dos filas
      i => i < 0 ? [0, -12.4] : [(i - m) * 1.55, -10.9 - 0.12 * Math.abs(i - m)],                                                                  // una línea al frente
      i => i < 0 ? [0, -3.3] : [(i % 2 ? 1 : -1) * 0.78, -5.1 - (i >> 1) * 1.35],                                                                 // por la pasarela
      i => i < 0 ? [0, -11.6] : [Math.sin((i - m) / m * 1.5) * 3.9, -11.5 - Math.cos((i - m) / m * 1.5) * 2.1],                                    // media luna
    ], ORDEN = [0, 1, 2, 2, 3, 0, 2, 3, 1]; // cambia cada 8 pulsos; siempre cierra arriba del tablado
    // pasos: cada uno devuelve los ángulos según el pulso b
    const PASOS = [
      (b, i) => { const s = Math.sin(b * Math.PI); return { cz: s * 0.13, gy: s * 0.25, l: -0.2, lz: -2.35 - s * 0.35, r: -0.2, rz: 2.35 - s * 0.35, pl: Math.max(0, s) * -0.55, pr: Math.max(0, -s) * -0.55, y: Math.abs(s) * 0.05 }; },       // samba con los brazos arriba
      (b, i) => { const s = Math.sin(b * Math.PI), k = Math.sin(b * Math.PI / 2 - i * 0.7); return { cz: s * 0.1, gy: 0, l: 0, lz: -1.6 - k * 0.7, r: 0, rz: 1.6 - k * 0.7, pl: s * 0.3, pr: -s * 0.3, y: Math.abs(s) * 0.04 }; },              // ola de brazos
      (b, i) => { const s = Math.sin(b * Math.PI), g = (b % 4) / 4; return { cz: 0, gy: U.ease(Math.min(1, g * 1.35)) * TAU, l: 0, lz: -1.75, r: 0, rz: 1.75, pl: s * 0.4, pr: -s * 0.4, y: Math.abs(s) * 0.05 }; },                        // vuelta entera
      (b, i) => { const s = Math.sin(b * Math.PI), j = Math.abs(s); return { cz: 0, gy: s * 0.15, l: -0.25, lz: -2.75 + j * 0.65, r: -0.25, rz: 2.75 - j * 0.65, pl: -j * 0.25, pr: -j * 0.25, y: j * 0.13 }; },                             // palmas y saltito
      (b, i) => { const s = Math.sin(b * Math.PI), l = Math.sin(b * Math.PI / 2) > 0; return { cz: s * 0.15, gy: s * 0.3, l: 0, lz: l ? -2.7 : -0.75, r: 0, rz: l ? 0.75 : 2.7, pl: Math.max(0, s) * -0.7, pr: Math.max(0, -s) * -0.7, y: j2(s) }; }, // un brazo y el otro
    ], j2 = s => Math.abs(s) * 0.06;

    // ---------------------------------------------------------------- batucada: cuatro en los costados
    const bat = [[-6.3, -11.2, 'surdo'], [-6.4, -13.1, 'repique'], [6.3, -11.2, 'surdo'], [6.4, -13.1, 'repique']].map(([x, z, tipo], i) => { const p = U.person({ skin: PIEL[(i + 1) % 4], hair: '#1a1a1a', shirt: '#f6f2e8', pants: '#f6f2e8', arriba: 'camisa', gorro: 'sombrero', colGorro: '#f6f2e8', cinta: '#d8a030' }), d = p.userData, r = tipo === 'surdo' ? 0.31 : 0.2, h = tipo === 'surdo' ? 0.46 : 0.34; p.position.set(x, Y, z); p.rotation.y = -Math.sign(x) * 0.5; raiz.add(p); const g = new T.Group(); g.position.set(0, 0.08, 0.2 + r); d.torso.add(g); const c = new T.Mesh(new T.CylinderGeometry(r, r, h, 16), mats[0]); c.castShadow = true; g.add(c); for (const s of [-1, 1]) { const a = new T.Mesh(new T.CylinderGeometry(r * 1.05, r * 1.05, 0.045, 16), oro); a.position.y = s * h / 2; g.add(a); } const pa = new T.Mesh(new T.CylinderGeometry(r * 0.96, r * 0.96, 0.01, 16), U.mat({ color: 0xf4ecd8 })); pa.position.y = h / 2 + 0.028; g.add(pa); return { p, d, tipo, f: i }; });

    // ---------------------------------------------------------------- papel picado
    const NP = o.chica ? 60 : 170, papel = new T.InstancedMesh(new T.PlaneGeometry(0.07, 0.045), new T.MeshBasicMaterial({ side: T.DoubleSide }), NP), pp = Array.from({ length: NP }, () => ({ y: -9 })), pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(), pv = new T.Vector3(), uno = new T.Vector3(1, 1, 1), col = new T.Color(); papel.frustumCulled = false; raiz.add(papel); for (let i = 0; i < NP; i++) papel.setColorAt(i, col.set('#fff'));
    const tirar = (k, x0, x1, z0, z1) => { let q = 0; for (let i = 0; i < NP && q < k; i++) if (pp[i].y < 0) { q++; Object.assign(pp[i], { x: U.lerp(x0, x1, Math.random()), z: U.lerp(z0, z1, Math.random()), y: 5.6 + Math.random() * 1.6, v: 0.7 + Math.random() * 0.7, f: Math.random() * 9 }); papel.setColorAt(i, col.copy(U.C(ACTOS[C.acto].c[i % 3])).multiplyScalar(1.3)); } papel.instanceColor.needsUpdate = true; };
    let saluda = 0; C.aplaudir = () => { saluda = 2.6; tirar(80, -5, 5, -12, -2); };

    // ---------------------------------------------------------------- el show. b: pulso del acto. En los últimos se cierra el telón
    let b = 0; C.pulso = () => b; pinta();
    todas.forEach(q => { const [x, z] = FORMAS[0](q.reina ? -1 : q.i); q.p.position.set(x, Y, z); });
    C.paso = (dt, t) => {
      b += Math.max(0, dt) / PULSO; const cierra = LARGO, cambia = LARGO + 6, fin = LARGO + 9; if (b >= fin) b -= fin; else if (b >= cambia && !C.yaCambio) { C.yaCambio = true; C.acto = (C.acto + 1) % ACTOS.length; pinta(); if (C.alCambiar) C.alCambiar(ACTOS[C.acto]); } if (b < cierra) C.yaCambio = false;
      C.telon = U.damp(C.telon, b >= cierra ? 1 : 0, b >= cierra ? 2.6 : 1.8, dt); const w = Math.min(ORDEN.length - 1, Math.floor(b / 8)), F = FORMAS[b >= cierra ? 0 : ORDEN[w]], paso = PASOS[Math.floor(b / 8 + (Math.floor(b / 4) % 2) * 0.5) * 2 % 5 | 0]; if (saluda > 0) saluda -= dt;
      for (const q of todas) { const i = q.reina ? -1 : q.i, [x, z] = F(i), pos = q.p.position, dx = x - pos.x, dz = z - pos.z, l = Math.hypot(dx, dz), v = Math.min(l, 2.1 * dt) / (l || 1); pos.x += dx * v; pos.z += dz * v; const anda = l > 0.25, s = saluda > 0 ? PASOS[3](b, q.i) : anda ? PASOS[0](b + q.f, q.i) : q.reina ? PASOS[(Math.floor(b / 8) + 1) % 5](b, 0) : paso(b, q.i), d = q.d, D = (h, e, val, k = 13) => { h.rotation[e] = U.damp(h.rotation[e], val, k, dt); };
        q.p.position.y = Y + s.y; const gi = anda ? U.clamp(dx * 0.5, -0.9, 0.9) : s.gy; q.p.rotation.y = Math.abs(s.gy) > 0.5 && !anda ? s.gy : U.dampAngle(q.p.rotation.y, gi, 9, dt); D(d.torso, 'z', s.cz); D(d.armL, 'x', s.l); D(d.armL, 'z', s.lz); D(d.armR, 'x', s.r); D(d.armR, 'z', s.rz); D(d.legL, 'x', anda ? Math.sin(b * TAU / 2) * 0.55 : s.pl, 18); D(d.legR, 'x', anda ? -Math.sin(b * TAU / 2) * 0.55 : s.pr, 18); D(d.head, 'z', -s.cz * 0.8); q.esp.rotation.z = -s.cz * 0.7 + Math.sin(b * Math.PI + 0.7) * 0.05; q.esp.rotation.x = -0.05 - s.y * 0.8; }
      const ss = Math.floor(b * 4) % 16; for (const q of bat) { const g = q.tipo === 'surdo' ? Math.abs(Math.cos(b * Math.PI / 2 + (q.f > 1 ? 1.57 : 0))) : Math.abs(Math.cos(b * TAU + q.f)); q.d.armR.rotation.x = -0.75 - g * 0.6; q.d.armL.rotation.x = q.tipo === 'surdo' ? -0.7 : -0.75 - (1 - g) * 0.5; q.d.armR.rotation.z = -0.15; q.d.armL.rotation.z = 0.15; q.d.torso.rotation.z = Math.sin(b * Math.PI) * 0.06; q.d.torso.position.y = 0.9 + Math.abs(Math.sin(b * Math.PI)) * 0.03; q.d.head.rotation.x = Math.sin(b * TAU) * 0.06; }
      if (Math.random() < dt * (C.telon < 0.3 ? 5 : 0)) tirar(1, -6, 6, -13, -4); for (let i = 0; i < NP; i++) { const p = pp[i]; if (p.y < 0) { pm.makeTranslation(0, -9, 0); } else { p.y -= p.v * dt; pm.compose(pv.set(p.x + Math.sin(t * 1.4 + p.f) * 0.3, p.y, p.z + Math.cos(t * 1.1 + p.f) * 0.2), pq.setFromEuler(pe.set(t * 3 + p.f, t * 2 + p.f * 2, 0)), uno); if (p.y < Y * 0.5 + 0.1) p.y = -9; } papel.setMatrixAt(i, pm); } papel.instanceMatrix.needsUpdate = true;
    };

    // ---------------------------------------------------------------- música: batucada, bajo y una melodía de caña, en semicorcheas atadas al pulso del baile
    let ult = -1; const S = st.sfx, SURDO = [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 1, 2, 0, 0, 0], REP = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0], AGO = { 0: 880, 3: 880, 6: 660, 8: 880, 11: 660, 14: 660 }, AC = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], MEL = [[7, , 9, 7, , 4, , 7, 12, , 11, 9, , 7, , 4], [9, , 12, 9, , 5, , 9, 14, , 12, 9, , 5, , 9], [11, , 14, 11, , 7, , 11, 16, , 14, 11, , 7, , 2], [12, , 11, 9, , 7, , 4, 7, , , , 4, , 0, ,]], nota = (k, base) => base * Math.pow(2, k / 12);
    C.musica = (dt, vol, pan = 0) => { const s = Math.floor(b * 4); if (s === ult) return; ult = s; if (vol < 0.02) return; const k = s % 16, c = Math.floor(s / 16) % 4, cerr = b >= LARGO, base = [196, 220, 185][C.acto], v = vol * (cerr ? 0.6 : 1);
      if (SURDO[k]) S.noise(0.26, { freq: SURDO[k] === 1 ? 95 : 140, vol: 0.5 * v, pan }); if (cerr) { if (k % 2 === 0) S.noise(0.05, { freq: 1700, filter: 'bandpass', vol: 0.12 * v, pan }); return; }
      S.noise(0.03, { freq: 7000, filter: 'highpass', vol: (k % 4 ? 0.035 : 0.08) * v, pan }); if (REP[k]) S.noise(0.06, { freq: 1300 + (k % 3) * 420, filter: 'bandpass', vol: 0.11 * v, pan }); if (AGO[k]) S.tone(AGO[k], 0.05, { vol: 0.012 * v, pan });
      if (k % 4 === 0 || k === 6 || k === 14) S.tone(nota(AC[c][k === 6 ? 2 : k === 14 ? 1 : 0], base / 2), 0.2, { type: 'triangle', vol: 0.075 * v, pan }); if (k === 2 || k === 6 || k === 10 || k === 13) for (const q of AC[c]) S.tone(nota(q, base), 0.07, { type: 'triangle', vol: 0.022 * v, pan }); const q = MEL[c][k]; if (q !== undefined && Math.floor(b / 32) % 2 === 0 || q !== undefined && k < 8) S.tone(nota(q, base * 2), 0.15, { vol: 0.02 * v, pan });
    };
    return C;
  };
})();
