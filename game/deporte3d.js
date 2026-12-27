// CHIPA CITY — caja de herramientas de los deportes en 3D: atletas con rodillas y codos, público, luces, cielo, césped y pelotas.
// La usan el golf, el básquet, el tenis, el pádel y el fútbol.  const D = DEPORTE3D(scene, { alta })   Medidas en metros, y para arriba.
(function () {
  'use strict';
  const T = window.THREE; if (!T) return;
  const C3 = h => new T.Color(h).convertSRGBToLinear(), V = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hoja = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const tex = (c, rx, ry) => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || rx); } return t; };

  window.DEPORTE3D = function (scene) {
    const D = { C3, V, clamp, azar, hoja, tex }, r = azar(77), dummy = new T.Object3D();
    const std = D.std = o => new T.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o)), malla = D.malla = (g, m, x, y, z, p) => { const k = new T.Mesh(g, m); k.position.set(x || 0, y || 0, z || 0); k.castShadow = k.receiveShadow = true; (p || scene).add(k); return k; };
    D.caja = (w, h, d, col, x, y, z, p) => malla(new T.BoxGeometry(w, h, d), col.isMaterial ? col : std({ color: C3(col) }), x, y, z, p);
    D.cano = (a, b, rad, col, p, n) => { const A = V(...a), B = V(...b), m = malla(new T.CylinderGeometry(rad, rad, A.distanceTo(B), n || 8), col.isMaterial ? col : std({ color: C3(col), roughness: 0.4 }), 0, 0, 0, p); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return m; };

    // ---------------------------------------------------------------- cielo y sol.  hora: 'dia' | 'tarde' | 'noche'
    const HORAS = {
      dia: { a: '#2f7fd0', b: '#a9d6f2', n: '#ffffff', sol: '#fff1d6', si: 3.1, dir: [0.45, 0.78, 0.42], cielo: '#bcdcf6', piso: '#7c8f5c', hi: 0.95, nie: '#b4d6ea' },
      tarde: { a: '#3a5fa8', b: '#ffc98c', n: '#ffd8b4', sol: '#ffd09a', si: 3.1, dir: [-0.62, 0.42, 0.5], cielo: '#c8bfe0', piso: '#8a7c58', hi: 0.8, nie: '#f0c8a0' },
      noche: { a: '#070b1e', b: '#27325c', n: '#2c3560', sol: '#dfe8ff', si: 1.9, dir: [0.3, 0.9, 0.36], cielo: '#6a7cb4', piso: '#3a4440', hi: 0.75, nie: '#1c2546' },
    };
    D.cielo = (hora = 'dia', { radio = 900, sombra = 40, mapa = 2048, niebla } = {}) => {
      const H = HORAS[hora] || HORAS.dia, dir = V(...H.dir).normalize();
      const dome = new T.Mesh(new T.SphereGeometry(radio, 32, 18), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C3(H.a) }, b: { value: C3(H.b) }, n: { value: C3(H.n) }, s: { value: C3(H.sol) }, d: { value: dir }, t: { value: 0 }, noche: { value: hora === 'noche' ? 1 : 0 } },
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 a, b, n, s, d; uniform float t, noche; varying vec3 p;
          float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
          float v(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          float fb(vec2 q){ return v(q) * 0.5 + v(q * 2.1 + 7.0) * 0.27 + v(q * 4.3 + 3.0) * 0.15 + v(q * 9.0) * 0.08; }
          void main(){ vec3 q = normalize(p); float y = max(q.y, 0.0); vec3 c = mix(b, a, pow(y, 0.55)); float so = max(dot(q, d), 0.0);
            if (noche < 0.5) { c += s * (pow(so, 900.0) * 6.0 + pow(so, 24.0) * 0.28 + pow(so, 5.0) * 0.10); }
            else { vec2 g = floor(vec2(atan(q.z, q.x) * 160.0, q.y * 190.0)); float e = h(g); c += step(0.9965, e) * vec3(0.9, 0.95, 1.1) * h(g + 3.0) * smoothstep(0.03, 0.3, y); }
            if (q.y > 0.015) { vec2 w = q.xz / (q.y + 0.12) * 1.5 + vec2(t * 0.006, 0.0); float k = smoothstep(0.5, 0.78, fb(w)); float l = smoothstep(0.42, 0.75, fb(w + d.xz * 0.22)); c = mix(c, mix(n * 1.05, n * 0.72, l), k * 0.85 * smoothstep(0.015, 0.16, q.y)); }
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }` })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
      const hemi = new T.HemisphereLight(C3(H.cielo), C3(H.piso), H.hi); scene.add(hemi);
      const sol = new T.DirectionalLight(C3(H.sol), H.si); sol.castShadow = true; sol.shadow.mapSize.set(mapa, mapa); const sc = sol.shadow.camera; sc.left = sc.bottom = -sombra; sc.right = sc.top = sombra; sc.near = 1; sc.far = 260; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; scene.add(sol, sol.target);
      if (niebla) scene.fog = new T.Fog(C3(H.nie), niebla[0], niebla[1]);
      D.seguirSol = (x, z, y = 0) => { const p = sombra * 2 / mapa; x = Math.round(x / p) * p; z = Math.round(z / p) * p; sol.target.position.set(x, y, z); sol.position.set(x, y, z).addScaledVector(dir, 120); }; D.seguirSol(0, 0);
      D.dome = dome; D.sol = sol; D.dir = dir; D.hora = hora; return D;
    };

    // ---------------------------------------------------------------- césped con mechones: el dibujo grande va en map y el detalle se suma de cerca
    let grano = null;
    D.detalle = (mat, escala = 1.6, fuerza = 0.5) => {
      grano = grano || (() => { const t = new T.CanvasTexture(hoja(512, 512, (g, w) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let k = 0; k < 15000; k++) { const x = r() * w, y = r() * w, l = 5 + r() * 13, q = 70 + r() * 125 | 0; g.strokeStyle = `rgba(${q},${q},${q},.45)`; g.lineWidth = 0.8 + r(); for (const [a, b] of [[0, 0], [w, 0], [0, w], [-w, 0], [0, -w]]) { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + a + (r() - 0.5) * 7, y + b - l); g.stroke(); } } })); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; })();
      mat.onBeforeCompile = s => { s.uniforms.tGrano = { value: grano }; s.vertexShader = 'varying vec3 vPi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPi = (modelMatrix * vec4(position, 1.0)).xyz;');
        s.fragmentShader = 'uniform sampler2D tGrano; varying vec3 vPi;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n { float g1 = texture2D(tGrano, vPi.xz / ${escala.toFixed(2)}).r, g2 = texture2D(tGrano, vPi.xz / ${(escala * 7.3).toFixed(2)}).r; diffuseColor.rgb *= 1.0 + ((g1 - 0.5) * 1.5 + (g2 - 0.5) * 1.1) * ${fuerza.toFixed(2)}; }`); };
      mat.customProgramCacheKey = () => 'grano' + escala + '_' + fuerza; return mat;
    };

    // ---------------------------------------------------------------- atletas.  Mira a +z. a.pose({ ... }) deja los huesos donde se le pida
    const mt = std({ vertexColors: true, roughness: 0.8 }), caras = new Map();
    const cara = o => { const id = (o.skin || '') + (o.hair || '') + (o.extras || []); if (!caras.has(id)) caras.set(id, std({ roughness: 0.8, map: tex(hoja(128, 128, g => { const piel = o.skin || '#d8a878', ex = o.extras || []; g.fillStyle = piel; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(120,50,30,.12)'; g.beginPath(); g.ellipse(28, 82, 13, 9, 0, 0, 7); g.ellipse(100, 82, 13, 9, 0, 0, 7); g.fill();
      for (const x of [40, 88]) { g.fillStyle = '#fbfaf4'; g.beginPath(); g.ellipse(x, 58, 11, 8.5, 0, 0, 7); g.fill(); g.fillStyle = '#3a2416'; g.beginPath(); g.arc(x, 59, 6.4, 0, 7); g.fill(); g.fillStyle = '#0c0806'; g.beginPath(); g.arc(x, 59, 3.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + 1, 54, 3, 3); g.strokeStyle = o.hair || '#1a1a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12, 43); g.quadraticCurveTo(x, 37, x + 12, 43); g.stroke(); }
      g.strokeStyle = 'rgba(90,40,24,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(66, 60); g.lineTo(71, 78); g.lineTo(61, 80); g.stroke(); g.strokeStyle = '#8a3a34'; g.lineWidth = 4; g.beginPath(); g.moveTo(48, 95); g.quadraticCurveTo(64, 103, 81, 94); g.stroke(); if (ex.includes('barba')) { g.fillStyle = o.hair || '#1a1a1a'; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(8, 78); g.quadraticCurveTo(28, 90, 44, 88); g.lineTo(84, 88); g.quadraticCurveTo(102, 90, 120, 78); g.lineTo(120, 128); g.lineTo(8, 128); g.fill(); g.globalAlpha = 1; g.fillStyle = '#9a4a44'; g.fillRect(50, 97, 28, 5); } })) })); return caras.get(id); };
    const pieles = new Map(), cubo = new T.BoxGeometry(0.36, 0.38, 0.36), geos = new Map();
    D.atleta = (look, padre) => {
      const o = window.GENTE.normal(look), g = new T.Group(), id = JSON.stringify(o), R = geos.get(id) || window.GENTE.geometrias(o, false, true); geos.set(id, R);
      const h = (k, x, y, p) => { const n = new T.Group(); n.position.set(x, y, 0); p.add(n); if (R[k]) { const m = new T.Mesh(R[k], mt); m.castShadow = true; m.receiveShadow = true; n.add(m); } return n; };
      const cad = new T.Group(); cad.position.y = 0.9; g.add(cad); const torso = h('torso', 0, 0, cad), mL = h('legL', -0.13, 0, cad), mR = h('legR', 0.13, 0, cad), cL = h('canL', 0, -0.445, mL), cR = h('canR', 0, -0.445, mR), bL = h('armL', -R.by, 0.6, torso), bR = h('armR', R.by, 0.6, torso), aL = h('antL', 0, -0.292, bL), aR = h('antR', 0, -0.292, bR), cab = new T.Group(); cab.position.y = 0.66; torso.add(cab);
      const pk = o.skin || '#d8a878'; if (!pieles.has(pk)) pieles.set(pk, std({ color: C3(pk), roughness: 0.8 })); const p = pieles.get(pk), hb = new T.Mesh(cubo, [p, p, p, p, cara(o), p]); hb.position.y = 0.195; hb.castShadow = true; cab.add(hb); const pelo = new T.Mesh(R.head, mt); pelo.castShadow = true; cab.add(pelo); cab.scale.setScalar(R.cab);
      const mano = s => { const n = new T.Group(); n.position.y = -0.33; (s < 0 ? aL : aR).add(n); return n; }; g.scale.setScalar(R.alto > 1.05 ? 1.05 : R.alto); (padre || scene).add(g);
      const A = { g, cad, torso, cab, mL, mR, cL, cR, bL, bR, aL, aR, manoL: mano(-1), manoR: mano(1), fase: r() * 6, f: {}, look: o };
      const HU = { mL, mR, cL, cR, bL, bR, aL, aR, torso, cab, cad };
      // pose: { mL: [x, y, z], … , y: altura de la cadera }; k es qué tan rápido llega (0 a 1)
      A.pose = (P, k = 1) => { for (const n in HU) { const q = P[n] || [0, 0, 0], e = HU[n].rotation; e.x += (q[0] - e.x) * k; e.y += ((q[1] || 0) - e.y) * k; e.z += ((q[2] || 0) - e.z) * k; } const y = 0.9 + (P.y || 0); cad.position.y += (y - cad.position.y) * k; };
      // caminar y correr: vel en m/s; quieto respira. extra pisa huesos sueltos
      A.andar = (vel, dt, extra, k = 0.35) => {
        A.fase += dt * (vel > 0.2 ? 3.2 + vel * 1.75 : 1.6); const s = Math.sin(A.fase), c = Math.cos(A.fase), am = clamp(vel / 5, 0, 1), i = vel < 0.2, z = am * 0.95 + (i ? 0 : 0.18), cor = clamp((vel - 2) / 3, 0, 1);
        A.pose(Object.assign(i ? { mL: [-0.06, 0, -0.05], mR: [-0.06, 0, 0.05], cL: [0.1], cR: [0.1], bL: [0.06, 0, -0.1], bR: [0.06, 0, 0.1], aL: [-0.3], aR: [-0.3], torso: [0.03 + Math.sin(A.fase) * 0.015], y: -0.012 + Math.sin(A.fase) * 0.006 }
          : { mL: [-s * z], mR: [s * z], cL: [Math.max(0, c) * (0.5 + cor * 1.1) + 0.1], cR: [Math.max(0, -c) * (0.5 + cor * 1.1) + 0.1], bL: [s * z * 0.9, 0, -0.12], bR: [-s * z * 0.9, 0, 0.12], aL: [-0.35 - cor * 1.1], aR: [-0.35 - cor * 1.1], torso: [0.05 + cor * 0.16, s * 0.12], cab: [-cor * 0.1], y: Math.abs(c) * 0.05 * am - 0.03 }, extra), k);
      };
      A.mirar = (a, k = 1) => { let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * k; };
      return A;
    };

    // ---------------------------------------------------------------- público: muñecos chicos instanciados que saltan cuando D.festejo > 0
    D.festejo = 0; const gentes = [];
    D.publico = (lugares, cols) => { // lugares: [[x, y, z, ángulo], …]
      if (!lugares.length) return; const n = lugares.length, cu = new T.InstancedMesh(new T.CapsuleGeometry(0.19, 0.36, 3, 8), std({}), n), ca = new T.InstancedMesh(new T.SphereGeometry(0.135, 10, 8), std({}), n), pe = new T.InstancedMesh(new T.SphereGeometry(0.15, 10, 6, 0, 6.3, 0, 1.55), std({}), n), br = new T.InstancedMesh(new T.CapsuleGeometry(0.05, 0.34, 2, 6), std({}), n * 2);
      const PI = ['#f0c8a0', '#d8a878', '#c08a60', '#a87850', '#6a4430'], PE = ['#2a1a10', '#1a1a1a', '#5a3a20', '#a87830', '#cfcfcf'], CO = cols || ['#d84040', '#4070d8', '#40a860', '#e8c040', '#8848c0', '#e07830', '#f2f2ee', '#e86aa0']; const f = lugares.map(() => r() * 6.28);
      lugares.forEach((l, i) => { const c = C3(CO[r() * CO.length | 0]), p = C3(PI[r() * PI.length | 0]); cu.setColorAt(i, c); ca.setColorAt(i, p); pe.setColorAt(i, C3(PE[r() * PE.length | 0])); br.setColorAt(2 * i, p); br.setColorAt(2 * i + 1, p); });
      cu.castShadow = true; for (const m of [cu, ca, pe, br]) { m.frustumCulled = false; scene.add(m); }
      const mover = t => { const F = D.festejo; lugares.forEach(([x, y, z, a], i) => { const s = Math.abs(Math.sin(t * 7 + f[i])) * 0.34 * Math.min(1, F) + Math.sin(t * 1.6 + f[i]) * 0.012; dummy.scale.setScalar(1); dummy.rotation.set(0, a, 0); dummy.position.set(x, y + 0.37 + s, z); dummy.updateMatrix(); cu.setMatrixAt(i, dummy.matrix); dummy.position.y += 0.52; dummy.updateMatrix(); ca.setMatrixAt(i, dummy.matrix); dummy.position.y += 0.02; dummy.rotation.x = -0.35; dummy.updateMatrix(); pe.setMatrixAt(i, dummy.matrix);
        for (const k of [0, 1]) { const q = k ? 1 : -1, up = F > 0.15 && Math.sin(f[i] * 9) > -0.6; dummy.rotation.set(0, a, up ? -q * 0.4 : q * 0.25); dummy.position.set(x + Math.cos(a) * q * (up ? 0.3 : 0.25), y + (up ? 0.78 : 0.36) + s, z - Math.sin(a) * q * (up ? 0.3 : 0.25)); dummy.updateMatrix(); br.setMatrixAt(2 * i + k, dummy.matrix); } }); for (const m of [cu, ca, pe, br]) m.instanceMatrix.needsUpdate = true; };
      mover(0); gentes.push(mover);
    };

    // ---------------------------------------------------------------- árboles instanciados: 0 copa verde, 1 lapacho, 2 palmera, 3 eucalipto
    const geosArbol = {};
    D.arboles = (lista, det = 2, padre = scene) => { // [[x, y, z, escala, tipo], …]; det 1 para muchos o lejanos
      const junta = L => { const P = [], N = [], K = []; for (const [g0, col, m] of L) { const g = (g0.index ? g0.toNonIndexed() : g0).clone().applyMatrix4(m), c = C3(col), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = 0.82 + 0.3 * clamp(n.getY(i) * 0.5 + 0.5, 0, 1); P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(c.r * l, c.g * l, c.b * l); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g; };
      const Mx = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy ?? sx, sz ?? sx)), tr = (a, b, h) => new T.CylinderGeometry(a, b, h, 7).translate(0, h / 2, 0), bola = (() => { const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, q = azar(5), m = new Map(); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); if (!m.has(k)) m.set(k, 0.86 + q() * 0.26); const s = m.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; })();
      const copa = (tron, cols, n, R, y, sd) => { const q = azar(sd), L = [[tr(0.13, 0.24, y), tron, Mx(0, 0, 0, 1)]]; for (let k = 0; k < 4; k++) { const a = k * 1.6 + q(); L.push([tr(0.05, 0.1, R * 1.1), tron, Mx(0, y * 0.75, 0, 1, 1, 1, Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7)]); } for (let k = 0; k < n; k++) { const a = q() * 6.28, d = Math.sqrt(q()) * R; L.push([bola, cols[k % cols.length], Mx(Math.cos(a) * d, y + R * 0.45 + q() * R * 0.9 - d * 0.22, Math.sin(a) * d, R * (0.42 + q() * 0.25), R * (0.34 + q() * 0.2), R * (0.42 + q() * 0.25), q(), q() * 6, 0)]); } return junta(L); };
      const palma = () => { const L = [], cur = k => Math.sin(k * 0.5) * 0.12; for (let k = 0; k < 9; k++) L.push([new T.CylinderGeometry(0.14, 0.19, 0.82, 8), k % 2 ? '#8a7458' : '#7c674d', Mx(cur(k), 0.4 + k * 0.78, 0, 1)]); const fr = new T.BufferGeometry(), P = []; for (let i = 0; i < 9; i++) { const x0 = i * 0.3, x1 = x0 + 0.3, y = x => 0.55 * x - 0.24 * x * x, w = 0.62 * Math.sin(Math.min(1, (i + 1) / 4) * 1.57) * (1 - i / 11); for (const s of [-1, 1]) P.push(x0, y(x0), 0, x1, y(x1), 0, x1 + 0.1, y(x1) - 0.24, s * w, x0, y(x0), 0, x1 + 0.1, y(x1) - 0.24, s * w, x0 + 0.05, y(x0) - 0.16, s * w); } fr.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fr.computeVertexNormals(); { const n = fr.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } for (let k = 0; k < 13; k++) L.push([fr, ['#4f8a34', '#3f7a2c', '#5f9a3e'][k % 3], Mx(cur(8), 6.95, 0, 1, 1, 1, 0, k * 0.483, (k % 3) * 0.28 - 0.2)]); return junta(L); };
      const TIPOS = [() => copa('#5e4632', ['#3f7a2e', '#4c8a36', '#356a28', '#5a9a40'], 11, 2.3, 2.6, 3), () => copa('#6a5140', ['#ee86b6', '#e06aa4', '#f7a8cc', '#d8549a'], 12, 2.1, 2.9, 9), palma, () => copa('#b8a890', ['#5f8a58', '#6e9a64', '#527a4e'], 12, 1.9, 6.2, 14)], mat = std({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 });
      const u = D.viento = D.viento || { value: 0 }; mat.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec4 b = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float k = max(position.y - 2.0, 0.0) * 0.012; transformed.x += sin(uT * 1.3 + b.x + position.z) * k; transformed.z += cos(uT * 1.1 + b.z + position.x) * k; }'); };
      for (let t = 0; t < 4; t++) { const l = lista.filter(a => a[4] === t); if (!l.length) continue; const m = new T.InstancedMesh(geosArbol[t + '_' + det] = geosArbol[t + '_' + det] || TIPOS[t](), mat, l.length); l.forEach(([x, y, z, e], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, x * 7 + z, 0); dummy.scale.setScalar(e); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); const c = 0.86 + ((x * 13.7 + z * 7.1) % 1 + 1) % 1 * 0.28; m.setColorAt(i, new T.Color(c, c, c * 0.96)); }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; padre.add(m); }
    };

    // ---------------------------------------------------------------- torre de luz con halo, cartel y papelitos
    D.torre = (x, z, h, ax, az) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(ax - x, az - z); scene.add(g); D.cano([0, 0, 0], [0, h, 0], 0.13, '#555d66', g); D.caja(1.9, 1.1, 0.2, '#22272e', 0, h, 0.1, g); const m = new T.MeshBasicMaterial({ color: D.hora === 'dia' ? new T.Color(0.95, 0.95, 0.9) : new T.Color(4, 3.8, 3.2) }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const k = new T.Mesh(new T.CircleGeometry(0.22, 14), m); k.position.set(-0.6 + i * 0.6, h - 0.25 + j * 0.5, 0.21); g.add(k); }
      if (D.hora !== 'dia') { const s = new T.Sprite(new T.SpriteMaterial({ map: tex(hoja(128, 128, q => { const e = q.createRadialGradient(64, 64, 2, 64, 64, 64); e.addColorStop(0, 'rgba(255,248,220,.8)'); e.addColorStop(0.25, 'rgba(255,240,200,.22)'); e.addColorStop(1, 'rgba(255,240,200,0)'); q.fillStyle = e; q.fillRect(0, 0, 128, 128); })), blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(7); s.position.set(0, h, 0.4); g.add(s); } return g; };
    D.cartel = (txt, w, h, bg, fg, x, y, z, ry, p) => malla(new T.PlaneGeometry(w, h), std({ side: T.DoubleSide, roughness: 0.6, map: tex(hoja(1024, Math.max(32, Math.round(1024 * h / w)), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); let s = H * 0.7; g.font = `700 ${s}px Fredoka, system-ui, sans-serif`; s = Math.min(s, s * W * 0.93 / g.measureText(txt).width); g.font = `700 ${s}px Fredoka, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(txt, W / 2, H * 0.54); })) }), x, y, z, p).rotateY(ry || 0);
    const PN = 160, pap = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.05), new T.MeshBasicMaterial({ side: T.DoubleSide }), PN), pv = []; pap.count = 0; pap.frustumCulled = false; scene.add(pap);
    D.papelitos = (x, y, z, cols = ['#ffd84a', '#74acdf', '#ffffff', '#ff5a6a', '#6ae08a']) => { pv.length = 0; for (let i = 0; i < PN; i++) { const a = r() * 6.28, v = r() * 4; pv.push([x, y, z, Math.cos(a) * v, 3 + r() * 5, Math.sin(a) * v, r() * 6]); pap.setColorAt(i, C3(cols[i % cols.length])); } pap.count = PN; pap.instanceColor.needsUpdate = true; };
    // sombra redonda, aro y puntos para apuntar
    D.aro = (r0, r1, col, p) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: C3(col), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide })); m.renderOrder = 3; (p || scene).add(m); return m; };
    D.cuadro = (dt, t) => { if (D.dome) D.dome.material.uniforms.t.value = t; if (D.viento) D.viento.value = t; D.festejo = Math.max(0, D.festejo - dt); for (const f of gentes) f(t);
      if (pap.count) { let viva = false; pv.forEach((p, i) => { p[4] -= 6 * dt; if (p[4] < -1.4) p[4] = -1.4; p[3] *= 1 - dt; p[5] *= 1 - dt; if (p[1] > 0.03) { p[0] += p[3] * dt; p[1] += p[4] * dt; p[2] += p[5] * dt; viva = true; } dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(t * 6 + p[6], p[6], t * 4 + p[6]); dummy.scale.setScalar(1); dummy.updateMatrix(); pap.setMatrixAt(i, dummy.matrix); }); pap.instanceMatrix.needsUpdate = true; if (!viva) pap.count = 0; } };
    return D;
  };
})();
