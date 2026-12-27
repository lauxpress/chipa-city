// CHIPA CITY — escena "campanario": el campanario de la capilla de Santa Ana, al atardecer. Cuatro campanas, cuatro sogas y la melodía
// que dejó Fray Benicio. Suena, y hay que repetirla tirando de las sogas en orden. Tres vueltas, cada una más larga.
// El campanario y la melodía son inventados para el juego. opts: dificultad, titulo, intro, objetivo, npc {name, look}, textoGana, textoPierde
'use strict';
ChipaScenes.register('campanario', {
  fov: 50, smooth: true, correr: true, touch: { big: [['Space', 'TIRAR'], ['Enter', 'OK']], small: [['KeyR', 'OÍR'], ['KeyQ', '↺'], ['KeyE', '↻'], ['Escape', 'SALIR']] },
  create(st, opts) {
    const T = THREE, { U } = ChipaScenes, C = U.C, scene = st.scene, SND = st.sfx, r = U.rng(U.o(opts, 'seed', Date.now() % 1e6)), dif = U.diff(opts), NPC = opts.npc || { name: 'Ramona', look: {} };
    st.post.exposure.value = 1.08; st.post.vig.value = 0.6; st.post.bloom.value = 0.8; st.post.bloomThr.value = 0.95; st.post.gain.value.setRGB(1.04, 0.98, 0.9); st.renderer.setClearColor(C('#f0935a')); scene.fog = new T.Fog(C('#e89a68'), 30, 120);
    const std = o => new T.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, o)), tx = (w, h, fn, rx, ry) => U.texS(U.canvas(w, h, fn), rx, ry), col = new U.Collider(null, 1);
    const box = (w, h, d, m, x, y, z, p) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (p || scene).add(b); return b; };

    // ============================================================ el pueblo, abajo y a lo lejos
    { const cielo = new T.Mesh(new T.SphereGeometry(110, 32, 18), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 p; void main(){ float h = p.y; vec3 c = mix(vec3(0.95,0.38,0.12), vec3(0.32,0.13,0.30), smoothstep(-0.02,0.42,h)); c = mix(c, vec3(0.06,0.06,0.20), smoothstep(0.35,0.95,h)); float s = max(0.0, dot(p, normalize(vec3(-0.75,0.10,-0.65)))); c += vec3(1.0,0.55,0.18)*pow(s, 40.0)*0.9 + vec3(2.4,1.7,0.9)*smoothstep(0.9985,0.9992,s); gl_FragColor = vec4(c, 1.0); }' })); scene.add(cielo);
      const prado = new T.Mesh(new T.CircleGeometry(110, 40), std({ color: C('#5d6b32') })); prado.rotation.x = -Math.PI / 2; prado.position.y = -13; scene.add(prado);
      const techos = [std({ color: C('#a85a3a') }), std({ color: C('#b8b0a0') }), std({ color: C('#8a4a34') })], pared = [std({ color: C('#e8d8b8') }), std({ color: C('#d8b890') }), std({ color: C('#c8d0c0') })], copa = [std({ color: C('#3d5a28') }), std({ color: C('#50702f') }), std({ color: C('#b0508a') })], tronco = std({ color: C('#4a3422') });
      for (let i = 0; i < 70; i++) { const a = r() * 6.28, R = 13 + r() * 60, x = Math.cos(a) * R, z = Math.sin(a) * R; if (i % 3 === 0) { const w = 3 + r() * 3, d = 3 + r() * 3; box(w, 2.6, d, U.pick(r, pared), x, -11.7, z); const t = new T.Mesh(new T.ConeGeometry(Math.max(w, d) * 0.78, 1.5, 4), U.pick(r, techos)); t.rotation.y = Math.PI / 4; t.position.set(x, -9.7, z); scene.add(t); } else { const h = 2 + r() * 3, c = new T.Mesh(new T.IcosahedronGeometry(1.5 + r() * 1.4, 1), U.pick(r, copa)); c.position.set(x, -11 + h, z); c.scale.y = 0.8; scene.add(c); const q = new T.Mesh(new T.CylinderGeometry(0.2, 0.3, h + 2, 6), tronco); q.position.set(x, -12.5 + h / 2, z); scene.add(q); } } }

    // ============================================================ el campanario: piso de quebracho, pilares encalados, arcos y tirantes
    const tabla = tx(512, 512, (g, w, h) => { for (let y = 0; y < 8; y++) { const c = U.pick(r, ['#6e4428', '#7a4c2c', '#64391f', '#74482c']); g.fillStyle = c; g.fillRect(0, y * 64, w, 63); g.fillStyle = 'rgba(20,8,2,.5)'; g.fillRect(0, y * 64 + 61, w, 3); for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(30,14,6,.25)'; g.fillRect(r() * w, y * 64 + r() * 60, 40 + r() * 160, 1.5); } g.fillStyle = 'rgba(20,8,2,.6)'; g.fillRect(r() * w, y * 64, 3, 62); } }, 2, 2);
    const cal = tx(256, 256, (g, w, h) => { g.fillStyle = '#ece2cc'; g.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${170 + r() * 50 | 0},${150 + r() * 40 | 0},${120 + r() * 30 | 0},.16)`; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 26, 0, 7); g.fill(); } for (let k = 0; k < 5; k++) { g.fillStyle = '#a8603c'; g.fillRect(r() * w, r() * h, 26, 11); } });
    const mPiso = std({ map: tabla, roughness: 0.75 }), mCal = std({ map: cal }), mViga = std({ color: C('#4c2e1a') }), L = 6.2;
    { const p = box(L * 2 + 1, 0.4, L * 2 + 1, mPiso, 0, -0.2, 0); p.castShadow = false; box(L * 2 + 1.4, 12, L * 2 + 1.4, mCal, 0, -6.5, 0); }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { box(1.3, 5.2, 1.3, mCal, x * L, 2.6, z * L); col.box(x * L - 0.7, z * L - 0.7, x * L + 0.7, z * L + 0.7); }
    const arco = (rot, x, z) => { const s = new T.Shape(); s.moveTo(-L, 0); s.lineTo(-L, 2.4); s.lineTo(L, 2.4); s.lineTo(L, 0); s.lineTo(L - 0.9, 0); s.absarc(0, -1.4, L - 0.7, 0.27, Math.PI - 0.27, false); s.lineTo(-L, 0); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false, curveSegments: 24 }), mCal); m.rotation.y = rot; m.position.set(x, 3.5, z); m.castShadow = m.receiveShadow = true; scene.add(m); };
    arco(0, 0, -L - 0.35); arco(Math.PI / 2, -L - 0.35, 0); arco(Math.PI / 2, L - 0.35, 0);
    for (const [w, d, x, z] of [[L * 2, 0.5, 0, -L], [0.5, L * 2, -L, 0], [0.5, L * 2, L, 0], [L * 2, 0.5, 0, L]]) { box(w, 0.8, d, mCal, x, 0.4, z); box(w, 0.12, d + 0.16, std({ color: C('#a8603c') }), x, 0.86, z); col.box(x - w / 2, z - d / 2 - 0.1, x + w / 2, z + d / 2 + 0.1); }
    for (const z of [-3.1, 3.1]) box(L * 2 + 0.6, 0.42, 0.42, mViga, 0, 4.9, z); for (const x of [-3.1, 0, 3.1]) box(0.34, 0.34, L * 2, mViga, x, 5.24, 0);

    // ============================================================ las campanas: bronce torneado, soga y medallón en el piso
    const perfil = [[0.05, 1.18], [0.3, 1.14], [0.42, 1.0], [0.46, 0.7], [0.56, 0.36], [0.76, 0.1], [0.84, 0], [0.76, -0.02], [0.66, 0.1], [0.44, 0.4], [0.36, 0.9], [0.05, 1.05]].map(([x, y]) => new T.Vector2(x, y)), gB = new T.LatheGeometry(perfil, 40);
    const NOTAS = [['LA CRUZ', '#ff5a4a', 392, -3.1, -3.1], ['EL AGUA', '#46b4ff', 440, 3.1, -3.1], ['EL ÁRBOL', '#5ad060', 523, 3.1, 3.1], ['EL SOL', '#ffc83a', 587, -3.1, 3.1]];
    const dibujo = (g, i, c) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); if (i === 0) { g.moveTo(128, 60); g.lineTo(128, 200); g.moveTo(84, 104); g.lineTo(172, 104); } else if (i === 1) { for (const y of [92, 130, 168]) { g.moveTo(64, y); g.bezierCurveTo(90, y - 34, 104, y + 34, 128, y); g.bezierCurveTo(152, y - 34, 166, y + 34, 192, y); } } else if (i === 2) { g.moveTo(128, 200); g.lineTo(128, 120); g.stroke(); g.beginPath(); g.arc(128, 98, 44, 0, 7); g.fill(); return; } else { g.arc(128, 128, 30, 0, 7); g.fill(); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52); g.lineTo(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74); } } g.stroke(); };
    const B = NOTAS.map(([n, c, f, x, z], i) => {
      const e = 1.12 - i * 0.09, g = new T.Group(); g.position.set(x, 4.66, z); scene.add(g); const m = std({ color: C('#c08a34'), metalness: 0.55, roughness: 0.34, emissive: C(c), emissiveIntensity: 0 }), b = new T.Mesh(gB, m); b.scale.setScalar(e); b.position.y = -1.45 * e; b.castShadow = true; g.add(b); box(1.1, 0.24, 0.3, mViga, 0, -0.1, 0, g);
      const bad = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), std({ color: C('#3a2a1c') })); bad.position.y = -1.5 * e; g.add(bad); const soga = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 2.5, 8), std({ color: C('#d8bc88') })); soga.position.set(x * 0.8, 1.9, z * 0.8); soga.castShadow = true; scene.add(soga); const nudo = new T.Mesh(new T.SphereGeometry(0.12, 12, 8), std({ color: C(c) })); nudo.position.set(x * 0.8, 0.72, z * 0.8); scene.add(nudo);
      const med = new T.Mesh(new T.CircleGeometry(0.95, 40), std({ map: U.texS(U.canvas(256, 256, q => { q.fillStyle = '#d8ccb0'; q.fillRect(0, 0, 256, 256); q.strokeStyle = c; q.lineWidth = 14; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.stroke(); dibujo(q, i, c); })), emissive: C(c), emissiveIntensity: 0, roughness: 0.7 })); med.rotation.x = -Math.PI / 2; med.position.set(x * 0.8, 0.012, z * 0.8); med.receiveShadow = true; scene.add(med);
      const luz = new T.PointLight(C(c), 0, 9, 1.5); luz.position.set(x, 2.6, z); scene.add(luz); const h = st.halo({ size: 3.4, color: new T.Color(c).getHex(), intensity: 0.5 }); h.position.set(x, 3.3, z); h.visible = false; scene.add(h);
      return { n, c, f, i, g, m, med, soga, nudo, luz, h, x: x * 0.8, z: z * 0.8, r: 1.15, k: 0, t: 9 };
    });
    // la pared que se abre: una losa en el medio, con la letra del fraile abajo
    const losa = box(2.4, 0.18, 2.4, std({ map: cal, color: C('#c8b48c') }), 0, 0.06, 0), carta = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: U.texS(U.canvas(512, 512, g => { g.fillStyle = '#e8d6a8'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#4a2c14'; g.textAlign = 'center'; g.font = 'italic 700 40px Georgia, serif'; ['La voz duerme', 'en el campo de', 'los Guácaras,', 'bajo la loma', 'redonda, donde', 'el sol se pone', 'parejo.', 'Fr. Benicio'].forEach((l, i) => g.fillText(l, 256, 78 + i * 54)); })) })); carta.rotation.x = -Math.PI / 2; carta.position.y = 0.03; carta.visible = false; scene.add(carta);

    // ============================================================ luces y aire
    scene.add(new T.HemisphereLight(C('#ffc898'), C('#5a3a30'), 0.62)); const sol = new T.DirectionalLight(C('#ffb066'), 2.5); sol.position.set(-15, 7.5, -13); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03; scene.add(sol);
    st.particles({ mode: 'dust', count: 130, center: [0, 2.4, 0], box: [11, 4.5, 11], size: 0.035, color: 0xffd9a0, bright: 1.2, speed: 0.7, far: 26 });
    const aves = Array.from({ length: 7 }, (_, i) => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: C('#2a1a22'), side: T.DoubleSide }), al = [1, -1].map(s => { const q = new T.Mesh(new T.PlaneGeometry(0.75, 0.2), m); q.geometry.translate(s * 0.37, 0, 0); q.rotation.x = -Math.PI / 2; g.add(q); return q; }); scene.add(g); return { g, al, a: i * 0.5, R: 17 + i * 1.6, y: 5 + (i % 3) * 1.6 }; });

    // ============================================================ quién está
    const pl = U.jugador({ shirt: '#30c0e8', pants: '#2a3a6a' }); pl.position.set(0, 0, 4.4); pl.rotation.y = Math.PI; scene.add(pl); const ra = U.person(NPC.look || {}); ra.position.set(-4.7, 0, 0.2); ra.rotation.y = Math.PI / 2; scene.add(ra); col.box(-5.1, -0.2, -4.3, 0.6);
    const ctl = st.thirdPerson({ obj: pl, collider: col, radius: 0.3, speed: 3.7, run: 1.5, dist: 10.5, pitch: 0.72, lookH: 1.2, bounds: [-5.7, -5.7, 5.7, 5.7] });
    const LARGO = [3, 4, 4 + Math.min(3, Math.round(dif / 2.5))], S = { fase: 'intro', v: 0, n: 0, mel: [], i: 0, t: 0, err: 0, fallos: 0, abre: 0 }, MAX = 4;
    const hud = () => st.status(`VUELTA ${Math.min(3, S.v + 1)}/3<br>NOTAS ${'●'.repeat(S.n)}${'○'.repeat(Math.max(0, S.mel.length - S.n))}<br>ERRORES ${S.err}/${MAX}`), obj = t => st.objective('EL CAMPANARIO DE SANTA ANA<br>' + t);
    const suena = (b, v = 1) => { b.k = 1; b.t = 0; for (const [q, a, d] of [[1, 0.16, 2.6], [2.01, 0.09, 1.8], [2.76, 0.06, 1.2], [5.4, 0.03, 0.5]]) SND.tone(b.f * q, d, { type: 'sine', vol: a * v, pan: b.x / 5 }); };
    function nueva() { S.mel = []; for (let k = 0; k < LARGO[S.v]; k++) { let n; do n = Math.floor(r() * 4); while (k > 1 && n === S.mel[k - 1] && n === S.mel[k - 2]); S.mel.push(n); } S.n = 0; oir(); }
    function oir() { S.fase = 'oir'; S.i = 0; S.t = -0.7; S.n = 0; hud(); obj('Escuchá la melodía. Mirá qué campana se prende.'); }
    async function intro() { await st.talk(['Esta es la melodía del fraile. La tocaban las cuatro familias, una soga cada una.', 'Escuchala, y después tirá de las sogas en el mismo orden. Si te perdés, volvé a pedirla con R.'], NPC.name); nueva(); }
    function tirar(b) {
      suena(b); pl.userData.armR && (pl.userData.armR.rotation.x = -2.6);
      if (b.i === S.mel[S.n]) { S.n++; hud(); if (S.n < S.mel.length) return; S.v++; S.fase = 'pausa'; S.t = 1.5; st.toast(S.v < 3 ? '¡ESA ERA! UNA VUELTA MÁS' : '¡SONÓ ENTERA!', 1.8, '#a0ffb8'); }
      else { S.err++; S.fallos++; st.shake(0.4); SND.noise(0.3, { freq: 300, vol: 0.25 }); st.toast(U.pick(r, ['Esa no era', 'Se espantó la lechuza', 'Ramona frunció la nariz']), 1.4, '#ff8a70'); hud(); if (S.err >= MAX) { S.fase = 'perdio'; st.finish({ ok: false, reason: opts.textoPierde || 'La melodía no era esa.' }); } else { S.fase = 'pausa'; S.t = 1.3; S.rep = true; } }
    }
    st.titleCard(opts.titulo || 'El campanario', opts.intro || '', 4.4); st.showKeys(['[WASD ↑↓←→] caminar', '[ESPACIO] tirar de la soga', '[R] volver a oír la melodía', '[Q E] girar la cámara'], 12); obj(opts.objetivo || 'Repetí la melodía.'); hud(); let arranca = 1.6;

    return {
      debug: { S, B, tirar, ganar() { S.v = 3; S.fase = 'pausa'; S.t = 0; } },
      update(dt, t) {
        ctl.update(dt); const p = pl.position; if (arranca > 0 && (arranca -= dt) <= 0) intro();
        U.animPerson(ra, 0, dt); ra.rotation.y = U.dampAngle(ra.rotation.y, Math.atan2(p.x - ra.position.x, p.z - ra.position.z), 3, dt);
        for (const b of B) { b.t += dt; b.k = Math.max(0, b.k - dt * 0.75); const a = Math.sin(b.t * 5.2) * 0.5 * Math.exp(-b.t * 0.9); b.g.rotation.z = a; b.m.emissiveIntensity = b.k * 0.75; b.med.material.emissiveIntensity = b.k * 0.8; b.luz.intensity = b.k * 5; b.h.visible = b.k > 0.03; b.h.scale.setScalar(0.4 + b.k * 0.7); const baja = Math.max(0, 0.5 - b.t) * 0.9; b.soga.position.y = 1.9 - baja; b.nudo.position.y = 0.72 - baja * 0.8; }
        for (const q of aves) { q.a += dt * 0.22; q.g.position.set(Math.cos(q.a) * q.R, q.y + Math.sin(q.a * 3), Math.sin(q.a) * q.R); q.g.rotation.y = -q.a; const w = Math.sin(t * 9 + q.R) * 0.6; q.al[0].rotation.y = w; q.al[1].rotation.y = -w; }
        let pr = null;
        if (S.fase === 'oir') { S.t += dt; const paso = 0.78 - S.v * 0.06; if (S.t > 0 && S.i <= S.t / paso) { if (S.i < S.mel.length) suena(B[S.mel[S.i++]], 0.9); else if (S.t > S.mel.length * paso + 0.5) { S.fase = 'toca'; obj('Ahora vos: tirá de las sogas en el mismo orden.'); } } }
        else if (S.fase === 'toca') { const b = st.nearest(B, p.x, p.z); if (b) { pr = `ESPACIO · TIRAR DE ${b.n}`; if (st.action()) tirar(b); } else pr = 'R · VOLVER A OÍR'; if (!st.busy && st.hit('KeyR')) oir(); }
        else if (S.fase === 'pausa' && (S.t -= dt) <= 0) { if (S.rep) { S.rep = false; oir(); } else if (S.v < 3) nueva(); else { S.fase = 'abre'; obj('La losa del piso se mueve…'); SND.noise(2.2, { freq: 160, vol: 0.4 }); carta.visible = true; B.forEach((b, i) => setTimeout(() => suena(b, 0.7), i * 130)); } }
        else if (S.fase === 'abre') { S.abre += dt; losa.position.x = U.ease(U.clamp(S.abre / 2, 0, 1)) * 2.5; losa.position.y = 0.14; if (S.abre < 2) st.shake(0.12); if (S.abre > 4.2) { S.fase = 'fin'; st.finish({ ok: true, score: S.fallos ? Math.max(0.4, 1 - S.fallos * 0.2) : 1, message: opts.textoGana }); } }
        st.prompt(pr);
      },
    };
  },
});
