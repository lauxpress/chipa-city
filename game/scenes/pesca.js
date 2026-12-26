// CHIPA CITY — escena "pesca": tres dorados desde la costa de Arazaty, con el Puente General Belgrano y el sol cayendo sobre el Chaco.
// Lanzar (ESPACIO carga, ← → apuntan) → esperar el pique → pelear cuidando la línea. El atardecer avanza con el reloj de la escena.
// Medidas del puente en metros reales: vano central 245, laterales 163,5, pilas cada 80, tablero a 35 del agua, pilonas de 84.
'use strict';
ChipaScenes.register('pesca', {
  fov: 46, smooth: true, touch: { big: [['Space', 'CAÑA'], ['Enter', 'OK']], small: [['KeyH', 'AYUDA'], ['Escape', 'SALIR']] },
  create(st, opts) {
    const T = THREE, { U } = ChipaScenes, C = U.C, V = (x, y, z) => new T.Vector3(x, y, z);
    const r = U.rng(U.o(opts, 'seed', Date.now() % 1e6)), dif = U.diff(opts), META = 3, DURA = U.o(opts, 'segundos', 330);
    const scene = st.scene, cam = st.camera, SND = st.sfx; cam.far = 6000; cam.near = 0.1; cam.updateProjectionMatrix();
    scene.fog = new T.Fog(0xffffff, 500, 3400);
    st.post.exposure.value = 0.62; st.post.vig.value = 0.35; st.post.sat.value = 1.18; st.post.bloom.value = 0.7; st.post.bloomThr.value = 1.1;

    // ============================================================ cielo: un solo shader, que también usa el agua
    const SOL = V(0.1, 0.15, -1).normalize();
    const sky = { uSun: { value: SOL.clone() }, uDusk: { value: 0 }, uT: { value: 0 } };
    const SKY = `
      uniform vec3 uSun; uniform float uDusk, uT;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
      vec3 skyCol(vec3 d, float nubes){
        float y = max(d.y, 0.0), k = uDusk, sd = max(dot(d, uSun), 0.0);
        vec3 hor = mix(vec3(1.0, 0.56, 0.2), vec3(0.8, 0.2, 0.15), k), mid = mix(vec3(0.93, 0.45, 0.3), vec3(0.4, 0.14, 0.3), k), top = mix(vec3(0.2, 0.32, 0.6), vec3(0.035, 0.05, 0.17), k);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.17, y)); c = mix(c, top, smoothstep(0.1, 0.62, y));
        c += vec3(1.0, 0.5, 0.16) * pow(sd, 7.0) * (0.5 - 0.22 * k) + vec3(1.0, 0.66, 0.3) * pow(sd, 90.0) * 0.8;
        if (nubes > 0.5) {
          vec2 q = d.xz / (y + 0.13) * vec2(0.55, 1.5) + vec2(uT * 0.004, 0.0); float n = smoothstep(0.5, 0.82, fbm(q * 1.5 + 3.0)) * smoothstep(0.015, 0.12, y) * smoothstep(0.75, 0.25, y);
          vec3 lit = mix(vec3(1.25, 0.6, 0.34), vec3(0.85, 0.22, 0.28), k) * (0.55 + 0.9 * pow(sd, 3.0)), osc = mix(vec3(0.5, 0.3, 0.42), vec3(0.13, 0.08, 0.2), k);
          c = mix(c, mix(osc, lit, smoothstep(0.35, 0.75, fbm(q * 2.7 + 9.0) + 0.25 * sd)), n * 0.8);
          float disk = smoothstep(0.99955, 0.99972, dot(d, uSun)); c = mix(c, vec3(4.2, 2.6, 1.1) * (1.0 - 0.45 * k), disk);
          c += step(0.9975, h1(floor(d.xy * 420.0))) * smoothstep(0.55, 1.0, k) * smoothstep(0.15, 0.5, y) * 0.7;
        }
        return c;
      }`;
    const dome = new T.Mesh(new T.SphereGeometry(4800, 40, 24), new T.ShaderMaterial({ uniforms: sky, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: SKY + 'varying vec3 vD; void main(){ gl_FragColor = vec4(skyCol(normalize(vD), 1.0), 1.0); }' }));
    dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
    const sun = new T.DirectionalLight(0xffffff, 2.6), hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(sun, sun.target, hemi);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); sun.shadow.bias = -0.0006;

    // ============================================================ el puente
    const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: C(c), roughness: 0.95 }, o || {}));
    const conc = mat('#a89c90'), concD = mat('#857a72'), acero = mat('#5a4c4c'), rojiza = mat('#9a5a44');
    const br = new T.Group(); { const a = V(-150, 0, -330), dir = V(0.86, 0, -0.51).normalize(); br.position.copy(a); br.rotation.y = Math.atan2(-dir.z, dir.x); } scene.add(br); // eje x del grupo = hacia el Chaco; x = 0 en la primera pilona
    const caja = (g, w, h, d, m, x, y, z, rz) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (rz) b.rotation.z = rz; g.add(b); return b; };
    const viga = (g, x0, y0, x1, y1, w, d, m, z) => caja(g, w, Math.hypot(x1 - x0, y1 - y0), d, m, (x0 + x1) / 2, (y0 + y1) / 2, z, Math.atan2(-(x1 - x0), y1 - y0));
    const XA = -700, XB = 1420, alt = x => x < -163 ? U.lerp(35, 8, U.clamp((-163 - x) / 520, 0, 1) ** 1.5) : x > 409 ? U.lerp(35, 9, U.clamp((x - 409) / 900, 0, 1) ** 1.5) : 35;
    { // tablero con viga de altura variable (arquitos entre pilas)
      const top = [], bot = []; const pil = []; for (let x = -163.5; x > XA; x -= 80) pil.push(x); for (let x = 408.5; x < XB; x += 80) pil.push(x);
      for (let x = XA; x <= XB; x += 5) { let d = 80; for (const p of pil) d = Math.min(d, Math.abs(p - x)); const e = x > -163 && x < 408 ? 3.4 : 2.2 + 2.4 * U.clamp(1 - d / 40, 0, 1) ** 2; top.push([x, alt(x)]); bot.push([x, alt(x) - e]); }
      const s = new T.Shape(); top.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); bot.reverse().forEach(p => s.lineTo(p[0], p[1]));
      const g = new T.ExtrudeGeometry(s, { depth: 14.5, bevelEnabled: false }); g.translate(0, 0, -7.25); br.add(new T.Mesh(g, conc));
      for (const z of [-7, 7]) { const b = new T.Shape(); top.forEach((p, i) => i ? b.lineTo(p[0], p[1] + 1.1) : b.moveTo(p[0], p[1] + 1.1)); top.slice().reverse().forEach(p => b.lineTo(p[0], p[1] + 0.75)); const m = new T.Mesh(new T.ExtrudeGeometry(b, { depth: 0.2, bevelEnabled: false }), acero); m.position.z = z; br.add(m); }
      for (const x of pil) { const h = alt(x) - 4.4; for (const z of [-4, 4]) caja(br, 2.4, h, 2.2, conc, x, h / 2, z); caja(br, 3.2, 1.6, 12, conc, x, h - 0.4, 0); caja(br, 9, 4, 15, concD, x, 0.6, 0); }
    }
    const beacons = [];
    for (const [px, s] of [[0, 1], [245, -1]]) {
      caja(br, 34, 7, 24, concD, px, 1.5, 0);
      for (const z of [-10, 10]) {
        for (const q of [-1, 1]) { viga(br, px + q * 10, 4, px + q * 1.6, 82, 2.9, 2.7, conc, z); viga(br, px + q * 11, 4, px + q * 19, 32, 2.2, 2.4, conc, z); }
        caja(br, 7, 8, 3.2, conc, px, 80, z); caja(br, 13, 2, 2.4, conc, px, 32.4, z);
        for (const q of [-1, 1]) for (const d of [62, 103]) for (let k = 0; k < 4; k++) viga(br, px + q * d, 35.6, px + q * 1.5, 81.6 - k * 0.9 - (d < 80 ? 4 : 0), 0.24, 0.24, acero, z * 0.78 + (k % 2) * 0.5);
      }
      caja(br, 5, 3.4, 23, conc, px, 82.4, 0); caja(br, 4, 2.6, 22, conc, px, 30, 0);
      for (const z of [-34, 34]) { const d = new T.Mesh(new T.CylinderGeometry(9, 10, 6, 4), rojiza); d.position.set(px, 1.4, z); d.scale.x = 0.7; br.add(d); }
      for (const z of [-10, 10]) { const b = new T.Mesh(new T.SphereGeometry(0.9, 8, 6), new T.MeshBasicMaterial({ color: 0x000000, fog: false })); b.position.set(px, 85.5, z); br.add(b); beacons.push(b); }
    }
    const farolM = new T.MeshBasicMaterial({ color: 0x000000, fog: false }); { const g = new T.SphereGeometry(0.55, 6, 5), n = 50, im = new T.InstancedMesh(g, farolM, n), m = new T.Matrix4(); for (let k = 0; k < n; k++) { const x = XA + 20 + k * 42; im.setMatrixAt(k, m.makeTranslation(x, alt(x) + 8.6, k % 2 ? 6 : -6)); caja(br, 0.3, 8.6, 0.3, acero, x, alt(x) + 4.3, k % 2 ? 6 : -6); } br.add(im); }
    // autos que cruzan: solo se ven como lucecitas
    const autos = []; for (let k = 0; k < 9; k++) { const m = caja(br, 4.2, 1.7, 2, mat(['#c84a3a', '#e8e4da', '#3a5a8a', '#2a2a2e'][k % 4]), 0, 0, k % 2 ? 3 : -3); autos.push({ m, x: XA + r() * 2100, v: (k % 2 ? 1 : -1) * (17 + r() * 7) }); }

    // ============================================================ la otra orilla, islas y lanchas
    const monte = (x0, x1, z, h, col, sd) => { const s = new T.Shape(), q = U.rng(sd); s.moveTo(x0, -2); let x = x0; while (x < x1) { const w = 9 + q() * 22, hh = h * (0.5 + q() * 0.6) * U.clamp(Math.min(x - x0, x1 - x) / 70 + 0.12, 0, 1); s.quadraticCurveTo(x + w * 0.2, hh * 1.12, x + w * 0.55, hh); s.quadraticCurveTo(x + w * 0.9, hh * 1.05, x + w, hh * 0.7); x += w; } s.lineTo(x, -2); const m = new T.Mesh(new T.ShapeGeometry(s, 3), new T.MeshBasicMaterial({ color: C(col) })); m.position.z = z; scene.add(m); return m; };
    monte(-2600, 2600, -1900, 34, '#3a2a30', 3); monte(-340, 480, -1250, 24, '#33242a', 8); monte(330, 1200, -900, 22, '#2c1e24', 5);
    const lancha = new T.Group(); caja(lancha, 6, 0.8, 1.9, mat('#e8e2d4'), 0, 0.4, 0); caja(lancha, 1.8, 0.9, 1.5, mat('#b03a30'), -0.6, 1.1, 0); { const p = U.person({ shirt: '#3a6a8a', hat: '#d8c8a0' }); p.scale.setScalar(0.95); p.position.set(1.4, 0.2, 0); lancha.add(p); } lancha.position.set(60, 0, -150); scene.add(lancha);
    const camal = []; { const g = new T.IcosahedronGeometry(0.5, 0), m = mat('#3f5a2c', { flatShading: true }); for (let k = 0; k < 9; k++) { const c = new T.Group(); for (let j = 0; j < 9; j++) { const b = new T.Mesh(g, m); b.position.set((r() - 0.5) * 3, 0.1, (r() - 0.5) * 1.8); b.scale.set(1 + r(), 0.4 + r() * 0.5, 1); c.add(b); } c.position.set(-60 + r() * 130, 0, -26 - r() * 70); scene.add(c); camal.push(c); } }

    // ============================================================ la costa: playa, piedras, sauce, reposeras y termo
    const arenaC = U.canvas(256, 256, (g, w, h) => { g.fillStyle = '#b8935f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { g.fillStyle = U.pick(r, ['#c9a672', '#a57f50', '#d6b684', '#96734a']); g.fillRect(r() * w, r() * h, 1.4, 1.4); } });
    { const g = new T.PlaneGeometry(120, 24, 90, 24); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 10; const y = U.clamp((z + 1 + Math.sin(x * 0.35) * 0.5) * 0.17, -1.4, 0.95) + Math.sin(x * 1.7 + z * 2.1) * 0.02 + Math.sin(x * 0.6 - z) * 0.03; p.setXYZ(i, x, y, z); } g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: U.texS(arenaC, 40, 8), roughness: 1 })); m.receiveShadow = true; scene.add(m); }
    const sueloY = (x, z) => U.clamp((z + 1 + Math.sin(x * 0.35) * 0.5) * 0.17, -1.4, 0.95);
    { const pm = mat('#6e5a50', { flatShading: true }); for (let k = 0; k < 34; k++) { const m = new T.Mesh(new T.DodecahedronGeometry(0.25 + r() * 0.55, 0), pm), x = k < 20 ? -9 + r() * 5.4 : 5 + r() * 12, z = -2.2 + r() * 2.6; m.position.set(x, sueloY(x, z) + 0.05, z); m.scale.y = 0.6; m.rotation.set(r() * 3, r() * 3, 0); m.castShadow = m.receiveShadow = true; scene.add(m); } }
    // sauce que enmarca la toma por la derecha
    const ramas = []; { const tr = mat('#4a3426'), hoja = new T.MeshStandardMaterial({ color: C('#5b6b2c'), roughness: 1, side: T.DoubleSide }), t = new T.Group(); t.position.set(6.6, 0.5, 1.2); scene.add(t);
      const tubo = (pts, a) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, a, 7), tr); m.castShadow = true; t.add(m); }; tubo([V(0, -0.6, 0), V(-0.15, 1.6, 0), V(-0.7, 3.2, -0.3), V(-1.5, 4.6, -0.6)], 0.2); tubo([V(-0.6, 3, -0.2), V(0.4, 4.4, -0.8), V(1.2, 5.2, -1)], 0.12); tubo([V(-1.1, 4, -0.5), V(-2.4, 4.9, -1.2), V(-3.2, 5, -1.6)], 0.09);
      const geo = new T.PlaneGeometry(0.028, 0.17); for (let k = 0; k < 90; k++) { const g = new T.Group(), x = -3.6 + r() * 5.6, z = -2.2 + r() * 2.4, L = 1.2 + r() * 1.9, n = Math.round(L * 20), im = new T.InstancedMesh(geo, hoja, n), m = new T.Matrix4(), e = new T.Euler(); for (let j = 0; j < n; j++) { e.set((r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 1.1); m.makeRotationFromEuler(e); m.setPosition((r() - 0.5) * 0.16, -j / 20, (r() - 0.5) * 0.1); im.setMatrixAt(j, m); } im.frustumCulled = false; g.add(im); g.position.set(x, 4.8 + r() * 0.7 - Math.abs(x + 0.8) * 0.12, z); g.userData.ph = r() * 6; t.add(g); ramas.push(g); } }
    // el jugador y Don Ramón
    const pes = U.jugador({ shirt: '#30c0e8', pants: '#2a3a6a' }); pes.position.set(-0.75, sueloY(-0.75, 0.5), 0.5); pes.rotation.y = Math.PI; scene.add(pes);
    const ram = U.person({ shirt: '#d8cfb4', pants: '#4a4436', skin: '#a8744a', hair: '#d8d8d8', hat: '#c8a860', mustache: true }); ram.position.set(-4.3, sueloY(-4.3, 1.5) - 0.42, 1.5); ram.rotation.y = 2.5; ram.userData.legL.rotation.x = ram.userData.legR.rotation.x = -1.45; scene.add(ram);
    caja(scene, 0.7, 0.08, 0.6, mat('#2f6a4a'), -4.3, 0.75, 1.55); for (const q of [-0.3, 0.3]) caja(scene, 0.05, 0.5, 0.5, mat('#d8d8d8'), -4.3 + q, 0.5, 1.6);
    caja(scene, 0.8, 0.5, 0.45, mat('#c8382e'), -3.2, 0.72, 1.9); caja(scene, 0.84, 0.08, 0.49, mat('#f0ece0'), -3.2, 1.0, 1.9);
    { const m = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.34, 12), mat('#2a6a58', { metalness: 0.5, roughness: 0.4 })); m.position.set(-3.35, 1.2, 1.9); scene.add(m); }
    scene.traverse(o => { if (o.isMesh && !br.getObjectById(o.id) && o !== dome && !o.isInstancedMesh && Math.abs(o.getWorldPosition(V()).z) < 14) o.castShadow = true; });
    // caña: se curva con la tensión
    const manoY = 1.35, canaM = mat('#1e1a1c', { roughness: 0.35 }); let canaMesh = null; const punta = V(0, 0, 0);
    let canaA = 0.95, canaL = 0; // elevación y giro
    function cana(cur, lado) {
      const b = V(pes.position.x + 0.28, pes.position.y + manoY, pes.position.z - 0.42), d = V(Math.sin(canaL) * Math.cos(canaA), Math.sin(canaA), -Math.cos(canaL) * Math.cos(canaA)), pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8, p = b.clone().addScaledVector(d, u * 2.7); p.y -= cur * u * u * 1.25; p.z -= cur * u * u * 0.45; p.x += lado * cur * u * u * 0.7; pts.push(p); }
      punta.copy(pts[8]); if (canaMesh) { scene.remove(canaMesh); canaMesh.geometry.dispose(); } canaMesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.018, 5), canaM); scene.add(canaMesh);
      const u = pes.userData; u.armL.rotation.x = u.armR.rotation.x = -1.25 - (canaA - 0.7) * 0.5; u.armL.rotation.z = 0.35; u.armR.rotation.z = -0.1;
    }
    const LN = 24, lineaG = new T.BufferGeometry(); lineaG.setAttribute('position', new T.BufferAttribute(new Float32Array((LN + 1) * 3), 3)); const linea = new T.Line(lineaG, new T.LineBasicMaterial({ color: C('#fff0d0'), transparent: true, opacity: 0.75 })); linea.frustumCulled = false; scene.add(linea);
    const senuelo = new T.Group(); { const a = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), mat('#f04a2a', { emissive: C('#a02010'), emissiveIntensity: 0.6 })); a.scale.z = 1.6; senuelo.add(a); } senuelo.visible = false; scene.add(senuelo);

    const mira = new T.Mesh(new T.RingGeometry(0.75, 0.95, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false })); mira.renderOrder = 3; scene.add(mira);

    // ============================================================ el dorado
    const pezC = U.canvas(256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a6a18'); gr.addColorStop(0.3, '#e0a020'); gr.addColorStop(0.62, '#ffd044'); gr.addColorStop(1, '#fff0c0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(70,46,8,.55)'; for (let y = 14; y < 112; y += 9) for (let x = 40 + (y % 18 ? 0 : 6); x < 250; x += 12) { g.beginPath(); g.ellipse(x, y, 3.2, 1.6, 0, 0, 7); g.fill(); }
    });
    function hacerPez(k) {
      const g = new T.Group(), s = new T.Shape(); s.moveTo(-1, 0.02); s.quadraticCurveTo(-0.5, 0.4, 0.2, 0.34); s.quadraticCurveTo(0.75, 0.26, 1, 0.02); s.quadraticCurveTo(0.8, -0.2, 0.3, -0.32); s.quadraticCurveTo(-0.4, -0.36, -1, -0.02);
      const eg = new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.05, bevelSegments: 3, curveSegments: 14 }); eg.translate(0, 0, -0.07); { const p = eg.attributes.position, uv = eg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 1 - (p.getX(i) + 1.05) / 2.1, (p.getY(i) + 0.42) / 0.84); }
      const cu = new T.Mesh(eg, new T.MeshStandardMaterial({ map: U.texS(pezC), metalness: 0.55, roughness: 0.28, emissive: C('#a86a08'), emissiveIntensity: 0.35 })); g.add(cu);
      const aleta = new T.MeshStandardMaterial({ color: C('#e8561a'), roughness: 0.6, side: T.DoubleSide, emissive: C('#802404'), emissiveIntensity: 0.4 }), al = pts => { const q = new T.Shape(); pts.forEach((p, i) => i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1])); const m = new T.Mesh(new T.ShapeGeometry(q), aleta); g.add(m); return m; };
      const cola = al([[0, 0], [-0.55, 0.42], [-0.36, 0], [-0.55, -0.42]]); cola.position.x = -0.98; al([[-0.2, 0.36], [0.12, 0.38], [-0.12, 0.62], [-0.3, 0.56]]); al([[-0.6, -0.28], [-0.2, -0.34], [-0.5, -0.56]]); al([[0.15, -0.3], [0.35, -0.3], [0.1, -0.52]]);
      for (const z of [0.17, -0.17]) { const e = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), mat('#120c06', { roughness: 0.1 })); e.position.set(0.76, 0.1, z * 0.93); g.add(e); const q = al([[0, 0], [-0.3, 0.02], [-0.26, -0.16]]); q.position.set(0.5, -0.08, z * 1.05); }
      g.userData.cola = cola; g.scale.setScalar(k); g.visible = false; scene.add(g); return g;
    }
    const PIEZAS = [{ kg: 4.2, k: 0.5, nom: 'Un doradillo guapo' }, { kg: 8.6, k: 0.68, nom: 'Un dorado de los que se cuentan' }, { kg: 16.4, k: 0.95, nom: 'El Viejo del Puente' }];
    const peces = PIEZAS.map(p => hacerPez(p.k));

    // ============================================================ agua: reflejo plano real + brillo del sol
    const rtR = st.track(new T.WebGLRenderTarget(960, 540, { type: T.HalfFloatType })), camR = new T.PerspectiveCamera(), texM = new T.Matrix4();
    const N = 8, ondas = new Float32Array(N * 4); // anillos: x, z, edad, fuerza
    let nOnda = 0; const onda = (x, z, f) => { const i = nOnda++ % N; ondas[i * 4] = x; ondas[i * 4 + 1] = z; ondas[i * 4 + 2] = 0; ondas[i * 4 + 3] = f || 1; };
    const aguaU = Object.assign({ tR: { value: rtR.texture }, uM: { value: texM }, uOn: { value: Array.from({ length: N }, () => new T.Vector4(0, 0, 99, 0)) } }, sky);
    const agua = new T.Mesh(new T.PlaneGeometry(9000, 6000, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: aguaU,
      vertexShader: 'uniform mat4 uM; varying vec3 vW; varying vec4 vR; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vR = uM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: SKY + `uniform sampler2D tR; uniform mat4 uM; uniform vec4 uOn[${N}]; varying vec3 vW; varying vec4 vR;
        float qn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        float alt(vec2 p){ float t = uT; return qn(p * vec2(0.55, 1.1) + vec2(t * 0.55, t * 0.2)) * 0.5 + qn(p * vec2(1.7, 2.9) - vec2(t * 0.8, t * 0.5)) * 0.24 + qn(p * vec2(4.6, 7.0) + vec2(t * 1.3, -t)) * 0.1; }
        void main(){
          vec3 v = vW - cameraPosition; float D = length(v); v /= D; vec2 p = vW.xz; float e = 0.04 + D * 0.0016;
          float a = alt(p); vec2 gr = vec2(alt(p + vec2(e, 0.0)) - a, alt(p + vec2(0.0, e)) - a) / e; gr *= 1.0 / (1.0 + D * 0.012); float calma = 1.0 / (1.0 + D * 0.03);
          for (int i = 0; i < ${N}; i++) { vec4 o = uOn[i]; if (o.z > 5.0) continue; vec2 q = p - o.xy; float d = length(q) + 0.001, w = (d - o.z * 2.2) * 5.0; gr += q / d * sin(w) * exp(-w * w * 0.09) * exp(-o.z * 0.9) * o.w * 1.4; }
          vec3 n = normalize(vec3(-gr.x * 0.16 * (0.35 + calma), 1.0, -gr.y * 0.16 * (0.35 + calma)));
          vec4 q = uM * vec4(vW + vec3(n.x, 0.0, n.z) * min(D * 0.22, 11.0), 1.0); vec2 uv = clamp(q.xy / q.w, 0.002, 0.998);
          vec3 rc = texture2D(tR, uv).rgb; float fr = 0.12 + 0.88 * pow(1.0 - max(dot(-v, n), 0.0), 3.0);
          vec3 fondo = mix(vec3(0.17, 0.085, 0.045), vec3(0.03, 0.022, 0.04), uDusk); // Paraná: agua marrón
          vec3 c = mix(fondo, rc, fr); vec3 nb = normalize(vec3(-gr.x * 0.34, 1.0, -gr.y * 0.34)), h = normalize(uSun - v);
          float gl = pow(max(dot(nb, h), 0.0), 520.0) * 9.0 + pow(max(dot(nb, h), 0.0), 60.0) * 0.28; c += vec3(1.0, 0.52, 0.18) * gl * smoothstep(-0.02, 0.05, uSun.y) * (1.0 - uDusk * 0.5);
          float orilla = smoothstep(2.6, 0.0, abs(vW.z + 1.1 + sin(vW.x * 0.35) * 0.5 + sin(uT * 0.9 + vW.x * 0.2) * 0.25)) * step(abs(vW.x), 60.0); c += vec3(0.5, 0.36, 0.26) * smoothstep(0.55, 0.95, orilla * (0.75 + 0.4 * vn(p * 6.0 + uT))) * (1.0 - 0.6 * uDusk);
          c = mix(c, skyCol(normalize(vec3(v.x, 0.012, v.z)), 0.0), smoothstep(500.0, 3800.0, D) * 0.75); gl_FragColor = vec4(c, 1.0);
        }` }));
    agua.position.set(0, 0, -2600); agua.frustumCulled = false; scene.add(agua);
    const BIAS = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), look = V(0, 0, 0), CLIP = [new T.Plane(V(0, 1, 0), 0.02)], SINCLIP = []; // el reflejo solo ve lo que está sobre el agua
    st.preRender = () => {
      camR.fov = cam.fov; camR.aspect = cam.aspect; camR.near = 0.5; camR.far = cam.far; camR.position.set(cam.position.x, -cam.position.y, cam.position.z); camR.up.set(0, 1, 0); camR.lookAt(look.x, -look.y, look.z); camR.updateProjectionMatrix(); camR.updateMatrixWorld();
      texM.copy(BIAS).multiply(camR.projectionMatrix).multiply(camR.matrixWorldInverse); agua.visible = false; linea.visible = false; const sh = st.renderer.shadowMap.autoUpdate; st.renderer.shadowMap.autoUpdate = false;
      st.renderer.clippingPlanes = CLIP; st.renderer.setRenderTarget(rtR); st.renderer.render(scene, camR); st.renderer.clippingPlanes = SINCLIP; st.renderer.shadowMap.autoUpdate = sh; agua.visible = true; linea.visible = senuelo.visible || S.fase === 'pelea' || S.fase === 'alzar';
    };
    // salpicaduras
    const GN = 90, gota = { p: new Float32Array(GN * 3), v: new Float32Array(GN * 3), i: 0 }; const gG = new T.BufferGeometry(); gG.setAttribute('position', new T.BufferAttribute(gota.p, 3)); gota.p.fill(-50); const gotas = new T.Points(gG, new T.PointsMaterial({ color: C('#ffe2b0'), size: 0.09, transparent: true, opacity: 0.9 })); gotas.frustumCulled = false; scene.add(gotas);
    const splash = (x, z, f) => { onda(x, z, f); const n = Math.round(12 + f * 14); for (let k = 0; k < n; k++) { const i = gota.i++ % GN, a = r() * 6.28, q = r() * 1.5 * f; gota.p.set([x, 0.05, z], i * 3); gota.v.set([Math.cos(a) * q, 1.6 + r() * 3 * f, Math.sin(a) * q], i * 3); } SND.noise(0.35 + f * 0.25, { freq: 2600, sweep: 500, vol: 0.05 + f * 0.06, pan: U.clamp(x / 20, -1, 1) }); };

    // ============================================================ estado y HUD
    const S = { fase: 'charla', n: 0, t: 0, ang: 0, pot: 0, sube: 1, x: 0, z: -14, vuelo: 0, espera: 0, pique: 0, tens: 0.4, dist: 0, dist0: 1, lado: 1, ladoT: 2, salto: 0, saltoT: 5, roto: 0, flojo: 0, perdidos: 0, foco: [], alza: 0, piezas: [] };
    const nuevoFoco = () => { S.foco = [0, 1].map(() => ({ x: (r() - 0.5) * 17, z: -11 - r() * 16, t: r() * 2 })); }; nuevoFoco();
    const barra = st.el('cs3d-hud cs3d-barra', null, ''); Object.assign(barra.style, { left: '50%', bottom: '7%', transform: 'translateX(-50%)', width: 'min(460px, 70vw)', textAlign: 'center', display: 'none', fontSize: '17px' });
    barra.innerHTML = '<div class="t" style="margin-bottom:6px"></div><div style="position:relative;height:20px;border-radius:12px;background:rgba(10,8,16,.75);border:2px solid #f4f0d8;overflow:hidden"><i style="position:absolute;top:0;bottom:0;background:rgba(110,220,120,.35)"></i><b style="position:absolute;left:0;top:0;bottom:0;border-radius:10px"></b></div><div class="t" style="margin-top:6px;font-size:15px;opacity:.9"></div>';
    const [bT, bB, bS] = barra.children, bZ = bB.children[0], bF = bB.children[1];
    const setBar = (txt, v, col, sub, zona) => { barra.style.display = 'block'; if (bT.innerHTML !== txt) bT.innerHTML = txt; bF.style.width = U.clamp(v, 0, 1) * 100 + '%'; bF.style.background = col; bS.innerHTML = sub || ''; bZ.style.display = zona ? 'block' : 'none'; if (zona) { bZ.style.left = zona[0] * 100 + '%'; bZ.style.width = (zona[1] - zona[0]) * 100 + '%'; } };
    const hud = () => st.status('DORADOS ' + S.n + '/' + META + '<br>' + S.piezas.map(p => p.kg.toFixed(1).replace('.', ',') + ' kg').join('<br>'));
    const obj = t => st.objective('<b>El dorado</b><br>' + t);
    const DON = 'Don Ramón', don = t => st.toast('<span style="font-size:.72em;color:#f4f0d8"><b style="color:#f0c030">' + DON + ':</b> ' + t + '</span>', 3.6);
    st.titleCard('El dorado', 'Costa de Arazaty. El sol cae atrás del puente y el río se pone del color del pez.', 5);
    st.showKeys(['[← →] apuntar · aguantar al pez', '[ESPACIO] lanzar · clavar · recoger'], 12); hud(); obj('Sacá tres dorados antes de que se vaya el sol');
    (async () => {
      await st.talk(['Llegaste justo, chamigo. A esta hora el dorado sale a cazar contra las piedras.', 'Mirá dónde salta y tirale cerca. Cuando pique, clavá. Y si salta, aflojá, que si no te corta.', 'Acá se pesca y se devuelve, ¿eh? El río es de todos.'], DON);
      if (!st.done && S.fase === 'charla') S.fase = 'apuntar';
    })();
    // guitarra: arpegio suave en 6/8, melodía propia
    let mT = 0.5, mN = 0; const AC = [[110, 220, 261.6, 329.6], [98, 196, 246.9, 293.7], [87.3, 174.6, 220, 261.6], [82.4, 164.8, 207.7, 246.9]], MEL = [659, 0, 587, 523, 0, 494, 440, 0, 0, 494, 523, 0, 587, 0, 523, 494, 0, 440, 415, 0, 0, 0, 0, 0];
    const guitarra = dt => { mT -= dt; if (mT > 0) return; mT += 0.27; const c = AC[Math.floor(mN / 6) % 4], k = mN % 6; SND.tone(c[[0, 1, 2, 3, 2, 1][k]], 0.7, { type: 'triangle', vol: k ? 0.018 : 0.034, pan: -0.25 }); if (Math.floor(mN / 24) % 2 && MEL[mN % 24]) SND.tone(MEL[mN % 24], 0.6, { type: 'sine', vol: 0.022, pan: 0.2 }); mN++; };
    const rio = SND.loop({ freq: 520, vol: 0.035 });

    function enganchar() { S.fase = 'pelea'; const p = PIEZAS[S.n]; S.dist = S.dist0 = Math.hypot(S.x - pes.position.x, S.z - pes.position.z); S.tens = 0.45; S.roto = S.flojo = 0; S.lado = r() < 0.5 ? -1 : 1; S.ladoT = 1.8; S.saltoT = 2.6; S.salto = 0; splash(S.x, S.z, 1); st.shake(0.5); SND.tone(300, 0.2, { type: 'triangle', vol: 0.1, slide: 1.8 }); obj('Recogé con ESPACIO sin cortar la línea'); if (S.n === 2) don('¡Es el Viejo! ¡Aguantá, que ese no se rinde!'); return p; }
    function perder(t) { S.perdidos++; S.fase = 'apuntar'; S.pot = 0; peces[S.n].visible = false; senuelo.visible = false; splash(S.x, S.z, 0.8); SND.tone(500, 0.18, { type: 'sawtooth', vol: 0.06, slide: 0.3 }); st.toast(t, 2.4, '#ff9a80'); obj('Volvé a lanzar'); nuevoFoco(); }
    function terminar(ok) { if (S.fin) return; S.fin = true; barra.style.display = 'none'; const kg = S.piezas.reduce((a, p) => a + p.kg, 0), piezas = S.piezas.length;
      const fin = () => st.finish({ ok, score: Math.round(kg * 50), message: ok ? 'Los tres volvieron al río' : false, reason: 'Se fue el sol. Mañana sale otra vez.', data: { piezas, kg } });
      if (ok) st.talk(['Tres dorados y los tres al agua. Así se hace.', 'Quedate un rato más, que ahora prenden las luces del puente.'], DON).then(() => { S.fase = 'final'; setTimeout(fin, 5200); }); else { st.toast('Se fue el sol', 3); setTimeout(fin, 1800); } }

    const camP = V(0.9, 2.55, 6.4), camT = V(0.4, 2.6, -10); cam.position.copy(camP); look.copy(camT);
    const pezPos = V(0, 0, 0);
    return {
      debug: { S, enganchar, PIEZAS, terminar, set reloj(v) { S.t = v; } },
      dispose() { rtR.dispose(); },
      update(dt, t) {
        S.t += st.busy ? dt * 0.4 : dt; const k = U.clamp(S.t / DURA, 0, 1), alto = S.fase === 'final' ? 1 : k;
        sky.uT.value = t; const d0 = sky.uDusk.value; sky.uDusk.value = U.damp(d0, U.clamp((alto - 0.25) / 0.75, 0, 1), S.fase === 'final' ? 0.7 : 4, dt); const dk = sky.uDusk.value;
        SOL.set(0.11 + dk * 0.03, U.lerp(0.135, -0.03, dk), -1).normalize(); sky.uSun.value.copy(SOL);
        sun.position.set(SOL.x * 30, Math.max(3.5, SOL.y * 60 + 3), -28); sun.color.setRGB(1, 0.55 - dk * 0.25, 0.26); sun.intensity = 3 * (1 - dk) + 0.2; hemi.color.setRGB(0.75 - dk * 0.45, 0.55 - dk * 0.33, 0.62 - dk * 0.2); hemi.groundColor.setRGB(0.4, 0.24, 0.17).multiplyScalar(1 - dk * 0.7); hemi.intensity = 1.05;
        scene.fog.color.setRGB(0.95 - dk * 0.42, 0.42 - dk * 0.27, 0.24 - dk * 0.06); const luz = U.clamp((dk - 0.45) * 3, 0, 1); farolM.color.setRGB(3 * luz, 2.7 * luz, 2 * luz); for (const b of beacons) b.material.color.setRGB((Math.sin(t * 3) > 0 ? 4 : 1.2) * Math.max(0.25, luz), 0.1, 0.05);
        guitarra(dt); rio.set(0.03 + 0.012 * Math.sin(t * 0.6));
        for (const a of autos) { a.x += a.v * dt; if (a.x > XB) a.x = XA; if (a.x < XA) a.x = XB; a.m.position.set(a.x, alt(a.x) + 0.9, a.m.position.z); }
        lancha.position.x = 60 - ((t * 3.2) % 260); lancha.position.y = Math.sin(t * 1.4) * 0.08; lancha.rotation.y = Math.PI; lancha.rotation.z = Math.sin(t * 1.1) * 0.03;
        camal.forEach((c, i) => { c.position.x += dt * (0.5 + i * 0.03); if (c.position.x > 75) c.position.x = -75; }); ramas.forEach(g => { g.rotation.z = Math.sin(t * 1.1 + g.userData.ph) * 0.07; g.rotation.x = Math.sin(t * 0.8 + g.userData.ph) * 0.05; });
        for (let i = 0; i < GN; i++) { if (gota.p[i * 3 + 1] < -1) continue; gota.v[i * 3 + 1] -= 9.8 * dt; for (let j = 0; j < 3; j++) gota.p[i * 3 + j] += gota.v[i * 3 + j] * dt; if (gota.p[i * 3 + 1] < -0.1) gota.p[i * 3 + 1] = -50; } gG.attributes.position.needsUpdate = true;
        for (let i = 0; i < N; i++) { ondas[i * 4 + 2] += dt; aguaU.uOn.value[i].set(ondas[i * 4], ondas[i * 4 + 1], ondas[i * 4 + 3] ? ondas[i * 4 + 2] : 99, ondas[i * 4 + 3]); }
        U.animPerson(ram, 0, dt); ram.userData.legL.rotation.x = ram.userData.legR.rotation.x = -1.45; ram.userData.armR.rotation.x = -1 - Math.max(0, Math.sin(t * 0.35)) ** 8 * 0.9;
        const ax = st.busy ? 0 : st.axis().x, pez = peces[Math.min(S.n, META - 1)]; let cur = 0, lado = 0, comba = 0.35;
        // los que cazan en superficie marcan dónde tirar
        if (S.fase === 'apuntar' || S.fase === 'charla') for (const f of S.foco) { f.t -= dt; if (f.t <= 0) { f.t = 1.7 + r() * 1.3; splash(f.x + (r() - 0.5), f.z + (r() - 0.5), 0.75); f.s = 0.7; f.d = r() < 0.5 ? 1 : -1; } }
        if (S.fase === 'apuntar' || S.fase === 'charla') { const f = S.foco.find(f => f.s > 0); pez.visible = !!f; if (f) { f.s -= dt; const u = 1 - f.s / 0.7; pez.position.set(f.x + (u - 0.5) * 1.5 * f.d, Math.sin(u * Math.PI) * 1.15 - 0.15, f.z); pez.rotation.set(0, f.d > 0 ? 0 : Math.PI, (0.5 - u) * 1.9); } }
        if (S.fase === 'apuntar') {
          S.ang = U.clamp(S.ang + ax * dt * 0.75, -0.75, 0.75); canaL = U.damp(canaL, S.ang, 10, dt);
          if (!st.busy && st.down('Space', 'Enter')) { S.carga = true; S.pot += S.sube * dt * 0.85; if (S.pot > 1) { S.pot = 1; S.sube = -1; } if (S.pot < 0.05 && S.sube < 0) S.sube = 1; canaA = U.damp(canaA, 1.9, 7, dt); }
          else if (S.carga) { S.carga = false; S.dT = 6 + S.pot * 23; S.x = pes.position.x + Math.sin(S.ang) * S.dT; S.z = pes.position.z - Math.cos(S.ang) * S.dT; S.fase = 'vuelo'; S.vuelo = 0; S.pot = 0; S.sube = 1; senuelo.visible = true; pez.visible = false; SND.noise(0.5, { freq: 900, sweep: 3200, vol: 0.09, filter: 'bandpass' }); }
          else canaA = U.damp(canaA, 0.95, 6, dt);
          const D = 6 + S.pot * 23; mira.visible = !st.busy; mira.position.set(pes.position.x + Math.sin(S.ang) * D, 0.06, pes.position.z - Math.cos(S.ang) * D); mira.scale.setScalar(1 + Math.sin(t * 5) * 0.06); if (!st.busy) setBar('Tirá cerca de donde saltan', S.pot, '#f0c030', '← → apuntar · mantené ESPACIO y soltá'); else barra.style.display = 'none';
        } else mira.visible = false;
        if (S.fase === 'vuelo') {
          S.vuelo += dt / 0.95; canaA = U.damp(canaA, 0.55, 14, dt); const u = Math.min(1, S.vuelo); senuelo.position.set(U.lerp(punta.x, S.x, u), U.lerp(punta.y, 0, u) + Math.sin(u * Math.PI) * 3.4, U.lerp(punta.z, S.z, u)); barra.style.display = 'none';
          if (u >= 1) { splash(S.x, S.z, 0.45); const c = Math.min(...S.foco.map(f => Math.hypot(f.x - S.x, f.z - S.z))); S.cerca = c; S.espera = c < 3.2 ? 0.9 + r() * 1.4 : c < 6 ? 2.6 + r() * 2.5 : 99; S.falso = c < 6 && r() < 0.4 ? S.espera * 0.5 : -1; S.fase = 'espera'; S.te = 0; if (c >= 6) don('Muy lejos de donde saltan. Recogé y tirá de nuevo.'); obj('Esperá el pique'); }
        }
        if (S.fase === 'espera') {
          S.te += dt; const hund = S.pique > 0 ? -0.28 : S.falso > 0 && Math.abs(S.te - S.falso) < 0.12 ? -0.1 : 0; senuelo.position.set(S.x, Math.sin(t * 2.6) * 0.04 + hund, S.z); canaA = U.damp(canaA, 0.8, 5, dt); comba = 0.6;
          if (S.pique > 0) { S.pique -= dt; cur = 0.5 + Math.sin(t * 40) * 0.12; st.prompt('<b>¡PICÓ!</b> clavá con <b>[ESPACIO]</b>'); if (st.action()) { S.pique = 0; st.prompt(null); enganchar(); } else if (S.pique <= 0) { st.prompt(null); perder('Se llevó la carnada'); } }
          else { st.prompt(S.cerca >= 6 ? '<b>[ESPACIO]</b> recoger y tirar de nuevo' : null); if (S.te >= S.espera) { S.pique = 1.25 - dif * 0.05; splash(S.x, S.z, 0.55); SND.tone(980, 0.09, { type: 'square', vol: 0.07 }); SND.tone(1240, 0.12, { type: 'square', vol: 0.07, delay: 0.1 }); } else if (st.action()) { st.prompt(null); if (S.cerca < 6) don('Todavía no, mitaí. Esperá que la hunda.'); S.fase = 'apuntar'; senuelo.visible = false; obj('Sacá tres dorados antes de que se vaya el sol'); } }
        }
        if (S.fase === 'pelea') {
          const P = PIEZAS[S.n], fz = 0.75 + S.n * 0.22 + dif * 0.03, reel = !st.busy && st.down('Space', 'Enter');
          S.ladoT -= dt; if (S.ladoT <= 0) { S.lado = -S.lado; S.ladoT = 1.5 + r() * 1.9; }
          S.saltoT -= dt; if (S.saltoT <= 0 && S.salto <= 0) { S.salto = 1; S.saltoT = 4.2 + r() * 3 - S.n * 0.5; splash(S.x, S.z, 1.1); SND.tone(700, 0.12, { type: 'triangle', vol: 0.06 }); }
          const contra = ax === -S.lado ? 1 : ax === S.lado ? -1 : 0; // aguantar para el otro lado baja la tensión
          let dT = reel ? 0.34 * fz : -0.42; dT += contra > 0 ? -0.2 : contra < 0 ? 0.3 : 0.05 * fz; if (S.salto > 0) dT = reel ? 1.15 * fz : -0.25; S.tens = U.clamp(S.tens + dT * dt, 0, 1.06);
          if (S.salto > 0) { const s0 = S.salto; S.salto -= dt / 1.05; if (s0 > 0 && S.salto <= 0) splash(S.x, S.z, 1.3); }
          const ef = S.tens > 0.3 && S.tens < 0.8 ? 1 : 0.45; if (reel && S.salto <= 0) S.dist -= dt * (contra > 0 ? 2.9 : 2) * ef / fz; else S.dist = Math.min(S.dist0 + 4, S.dist + dt * 0.55 * fz);
          S.roto = S.tens > 0.97 ? S.roto + dt : Math.max(0, S.roto - dt); S.flojo = S.tens < 0.06 ? S.flojo + dt : 0;
          S.ang = U.clamp(S.ang + S.lado * dt * 0.16 * fz - (contra > 0 ? S.lado * dt * 0.1 : 0), -0.7, 0.7); S.x = pes.position.x + Math.sin(S.ang) * S.dist; S.z = pes.position.z - Math.cos(S.ang) * S.dist;
          canaL = U.damp(canaL, S.ang * 0.6 + ax * 0.45, 6, dt); canaA = U.damp(canaA, 1.02, 6, dt); cur = 0.25 + S.tens * 0.95; lado = S.lado * 0.7; comba = 0.02 + (1 - S.tens) * 0.25;
          const sal = S.salto > 0 ? Math.sin((1 - S.salto) * Math.PI) : 0; pez.visible = true; pez.position.set(S.x, sal * (1.5 + S.n * 0.45) - (S.salto > 0 ? 0.1 : 0.42 * P.k + 0.12), S.z); pez.rotation.set(S.salto > 0 ? Math.sin(t * 16) * 0.55 : 0, S.lado > 0 ? 0 : Math.PI, S.salto > 0 ? (S.salto - 0.5) * 2.1 : 0.12); pez.userData.cola.rotation.y = Math.sin(t * 18) * 0.6;
          senuelo.visible = false; if (S.salto <= 0 && r() < dt * 3) onda(S.x, S.z, 0.4); if (reel && r() < dt * 16) SND.tone(1500 + S.tens * 700, 0.02, { type: 'square', vol: 0.018 });
          const c = S.tens > 0.85 ? '#ff4a3a' : S.tens < 0.25 ? '#7ac0f0' : '#6edc78'; setBar(S.salto > 0 ? '<span style="color:#ffd84a">¡SALTA! Soltá la línea</span>' : 'Tira para la ' + (S.lado > 0 ? 'derecha: aguantá con ←' : 'izquierda: aguantá con →'), S.tens, c, 'Tensión · faltan ' + Math.max(0, S.dist - 3).toFixed(0) + ' m', [0.3, 0.8]);
          if (S.tens > 0.9) st.shake(0.12);
          if (S.roto > 0.55) { perder('Se cortó la línea'); don('Cuando salta hay que aflojar, chamigo.'); } else if (S.flojo > 1.6) { perder('Se soltó'); don('No le des tanta línea, que escupe el anzuelo.'); }
          else if (S.dist < 3.2) { S.fase = 'alzar'; S.alza = 0; barra.style.display = 'none'; S.piezas.push(P); splash(S.x, S.z, 1.2); [523, 659, 784, 1047].forEach((f, i) => SND.tone(f, 0.3, { type: 'triangle', vol: 0.07, delay: i * 0.11 })); hud(); st.titleCard(P.kg.toFixed(1).replace('.', ',') + ' kg', P.nom, 3); obj('Al agua de nuevo'); }
        }
        if (S.fase === 'alzar') { // se lo muestra un momento y vuelve al río
          S.alza += dt; const a = S.alza, m = V(pes.position.x + 1.05, pes.position.y + 1.45, pes.position.z - 0.5); canaA = U.damp(canaA, 1.2, 4, dt);
          if (a < 3.2) { pezPos.set(S.x, 0, S.z).lerp(m, U.ease(Math.min(1, a / 0.7))); pez.position.copy(pezPos); pez.rotation.set(0, Math.sin(a * 1.6) * 0.5, Math.sin(t * 7) * 0.05); pez.userData.cola.rotation.y = Math.sin(t * 9) * 0.4; }
          else { const u = Math.min(1, (a - 3.2) / 0.8); pez.position.set(U.lerp(m.x, 1.6, u), U.lerp(m.y, -0.4, u) + Math.sin(u * Math.PI) * 0.9, U.lerp(m.z, -5.5, u)); pez.rotation.set(0, Math.PI / 2, (0.5 - u) * 1.6); if (u >= 1) { splash(1.6, -5.5, 1.2); pez.visible = false; S.n++; S.ang = 0; hud(); if (S.n >= META) { S.fase = 'fin'; terminar(true); } else { S.fase = 'apuntar'; nuevoFoco(); obj(S.n === 1 ? 'Uno al agua. Faltan dos' : 'Falta uno. Dicen que el Viejo anda cerca'); don(S.n === 1 ? 'Chau, dorado. Andá a crecer.' : 'Ese ya tenía historia. Ahora viene el dueño del río.'); } } }
        }
        if (k >= 1 && S.fase !== 'pelea' && S.fase !== 'alzar' && S.fase !== 'fin' && S.fase !== 'final') { S.fase = 'fin'; terminar(false); }
        cana(cur, lado); // la línea
        { const f = S.fase, dest = f === 'pelea' || f === 'alzar' ? pez.position : senuelo.visible ? senuelo.position : null; if (dest) { const a = lineaG.attributes.position.array; for (let i = 0; i <= LN; i++) { const u = i / LN; a[i * 3] = U.lerp(punta.x, dest.x, u); a[i * 3 + 1] = Math.max(0.01, U.lerp(punta.y, dest.y, u) - Math.sin(u * Math.PI) * comba * 1.6); a[i * 3 + 2] = U.lerp(punta.z, dest.z, u); } lineaG.attributes.position.needsUpdate = true; } }
        // cámara: respira, y se acerca en la pelea
        const zoom = S.fase === 'pelea' ? 1 : 0, fin = S.fase === 'final' ? 1 : 0; camP.set(U.lerp(0.9, 0.5, zoom) + Math.sin(t * 0.2) * 0.12, U.lerp(2.55, 2.35, zoom) + fin * 1.4 + Math.sin(t * 0.33) * 0.04, U.lerp(6.4, 5.3, zoom) + fin * 1.5); camT.set(zoom ? S.x * 0.22 : 0.4, U.lerp(2.6, 1.9, zoom) + fin * 1.7, -10);
        cam.position.lerp(camP, 1 - Math.exp(-1.8 * dt)); look.lerp(camT, 1 - Math.exp(-2.2 * dt)); cam.lookAt(look);
      },
    };
  },
});
