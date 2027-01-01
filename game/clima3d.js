// CHIPA CITY — lo que se ve del clima (los números salen de clima.js, CLIMA.V): gotas, salpicaduras, relámpagos, calle mojada y niebla.
// Lo arma render3d.js. Nada de esto toca los materiales: la calle mojada y la niebla se hacen sobre la imagen ya dibujada, así alcanzan igual
// a las calles, las plazas, el puente y todo lo que se sume después, con materiales comunes o realistas. Con buen tiempo no cuesta nada.
'use strict';
window.CLIMA3D = {
  // ------------------------------------------------------------ calle mojada, a media resolución. rgb = reflejo ya pesado, a = cuánto charco
  // El reflejo sigue el rayo por la profundidad de la pantalla (fachadas, autos, faroles); si no encuentra nada, es el cielo.
  MOJADO: `
    uniform sampler2D tScene; uniform vec3 uCieloA, uCieloB; uniform float uSuelo, uCharco, uLluvia, uPasos, uNoche; uniform vec2 uIn;
    // el centro del píxel de la imagen completa: a medio píxel de distancia la profundidad miente y el piso sale a rayas
    vec2 centro(vec2 uv) { return (floor(uv * uIn) + 0.5) / uIn; }
    // ruido propio: lejos del origen del mapa los números son tan grandes que el azar común se queda sin decimales y deja rayas
    float hM(vec2 p) { return hash12(mod(p, 1021.0)); }
    float vM(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hM(i), hM(i + vec2(1.0, 0.0)), f.x), mix(hM(i + vec2(0.0, 1.0)), hM(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fM(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vM(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
    // anillos de las gotas: en cada celda cae una, cada tanto, y su onda inclina la superficie
    vec2 anillos(vec2 p, float cel, float vel) {
      vec2 q = p / cel, i = floor(q), s = vec2(0.0);
      float t = uTime * vel + hM(i) * 7.0, n = floor(t), f = t - n; vec2 c = vec2(hM(i + n * 1.7), hM(i.yx + n * 2.3 + 9.0)) * 0.5 + 0.25, d = q - i - c; float r = length(d);
      if (hM(i + n * 0.37 + 3.0) < uLluvia) { float w = (r - f * 0.42) * 22.0; s = d / max(r, 1e-3) * sin(w) * exp(-w * w * 0.16) * (1.0 - f) * smoothstep(0.5, 0.4, r); }
      return s;
    }
    void main() {
      float vz; vec3 P = worldAt(centro(vUv), vz); gl_FragColor = vec4(0.0);
      if (P.z > 1.7 && P.z < 18.0 || P.z < -3.0 || abs(P.z - 0.45) < 0.2) return; // autos, gente y el río
      vec3 b = texture2D(tScene, vUv).rgb; float mx = max(b.r, max(b.g, b.b)), sat = (mx - min(b.r, min(b.g, b.b))) / max(mx, 0.02), verde = smoothstep(0.02, 0.16, (b.g - max(b.r, b.b)) / max(mx, 0.02));
      float duro = (1.0 - verde) * (1.0 - smoothstep(0.35, 0.6, sat));
      float n = fM(P.xy * 0.013 + 40.0) * 0.72 + vM(P.xy * 0.085) * 0.2, techo = step(1.7, P.z), th = mix(0.74, 0.45, uCharco) + techo * 0.08, ch = smoothstep(th, th + 0.05, n) * duro * step(0.02, uCharco) * (1.0 - 0.55 * techo); // dónde junta agua
      vec3 V = normalize(P - uCamPos);
      vec2 o = (vec2(vM(P.xy * 0.16 + uTime * 0.7), vM(P.yx * 0.16 - uTime * 0.6 + 5.0)) - 0.5) * 0.05 * ch + (vec2(vM(P.xy * 0.9), vM(P.yx * 0.9 + 31.0)) - 0.5) * 0.19 * (1.0 - ch);
      if (uLluvia > 0.0 && vz < 1400.0) o += (anillos(P.xy, 7.0, 1.7) + anillos(P.xy + 3.3, 10.0, 1.3)) * 0.2 * (0.35 + 0.65 * ch);
      vec3 N = normalize(vec3(o, 1.0)), R = reflect(V, N); R = normalize(vec3(R.xy, max(R.z, 0.05)));
      R = normalize(R + vec3(V.xy / max(length(V.xy), 1e-3) * 0.35, 0.0)); // se mira casi desde arriba: se acuesta un poco el rayo para que llegue a las fachadas
      float nube = smoothstep(0.35, 0.75, vM(R.xy * 2.5 + P.xy * 0.006 + uTime * 0.03));
      vec3 cie = mix(mix(uCieloB, uCieloA, smoothstep(0.2, 1.0, R.z)), uCieloB, nube * 0.5) * mix(vec3(0.98, 1.08, 1.22), vec3(0.8, 0.9, 1.1), uNoche), c = cie;
      if (uPasos > 0.5) { float j = ign(gl_FragCoord.xy), ta = 0.0;
        for (int i = 0; i < 16; i++) { if (float(i) >= uPasos) break; float u = (float(i) + 0.4 + 0.6 * j) / uPasos, t = 2.0 + 118.0 * u * u; vec3 q = P + R * t, e = q - uCamPos; float z = dot(e, uCamF);
          vec2 s = vec2(dot(e, uCamR) / (z * uTanY * uAspect), dot(e, uCamU) / (z * uTanY)) * 0.5 + 0.5; if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) break;
          float zs; worldAt(centro(s), zs); if (zs < z - 0.4 && zs > z - (t - ta) * 1.5 - 9.0) { c = mix(min(texture2D(tScene, s).rgb, 6.0), cie, smoothstep(0.75, 1.0, u)); break; } ta = t; } }
      float F = 0.1 + 0.9 * pow(1.0 - max(dot(-V, N), 0.0), 3.0), w = clamp(mix((0.07 + 0.35 * F) * uSuelo, 0.4 + 0.5 * F, ch), 0.0, 0.85) * (duro * 0.9 + 0.1);
      gl_FragColor = vec4(c * w, w);
    }`,
  // ------------------------------------------------------------ lo que se suma al acabado final
  FINAL: `uniform sampler2D tMoj; uniform float uMoj, uSuelo, uNiebla, uVelo, uRayo, uCob; uniform vec2 uNubD, uJug;`,
  // antes de sumar los faroles: el piso mojado es más oscuro y más vivo, y encima va el reflejo
  PISO: `
      float arriba = 0.0;
      if (uSuelo > 0.01 && wp.z > -3.0) { vec3 nn = normalize(cross(dFdx(wp), dFdy(wp))); arriba = (wp.z < 1.7 ? 1.0 : smoothstep(0.75, 0.93, abs(nn.z))) * (1.0 - step(abs(wp.z - 0.45), 0.2)); // a ras del suelo todo mira para arriba
        float lu = dot(col, vec3(0.3, 0.59, 0.11)); vec3 osc = mix(vec3(lu), col, 1.22) * 0.62; col = mix(col, osc, uSuelo * (arriba * 0.85 + 0.15 * step(2.0, wp.z)));
        if (uMoj > 0.0) { vec4 m = texture2D(tMoj, uv); col = mix(col, col * (1.0 - m.a) + m.rgb, arriba * step(0.0, 1.9 - wp.z + step(18.0, wp.z) * 1e5)); } }`,
  // niebla en bancos que corren con el viento; cerca del jugador es más rala, para poder jugar. Los faroles la encienden.
  NIEBLA: `
      if (uNiebla > 0.0 || uVelo > 0.0) { float D = vz * clamp(110.0 / max(uCamPos.z - wp.z, 1.0), 0.0, 1.0) * clamp(1.0 - h / 150.0, 0.0, 1.0) + vz * 0.06;
        float b = uNiebla > 0.0 ? 0.45 + 1.1 * fbm(wp.xy * 0.0042 - uNubD * 9.0) : 1.0, lej = smoothstep(40.0, 420.0, distance(wp.xy, uJug));
        float k = clamp(1.0 - exp(-D * (uNiebla * 0.016 * b * mix(0.36, 1.0, lej) + uVelo * 0.0011)), 0.0, 0.94);
        col = mix(col, uFogCol * 0.92 + (uLit > 0.0 ? texture2D(tLight, uv).rgb * uLit * 0.2 : vec3(0.0)), k); }
      if (uRayo > 0.0) col = col * (1.0 + uRayo * (0.25 + 0.5 * sunVis(wp))) + vec3(0.03, 0.04, 0.07) * uRayo;`,

  // ------------------------------------------------------------ gotas, salpicaduras y el rayo que cae
  crear(T, scene, o) { // o: { Q (uniforms de calidad.js), tiempo, celular }
    const MAX = o.celular ? 1500 : 3600, U = { uTime: o.tiempo, uC: { value: new T.Vector2() }, uB: { value: new T.Vector2(900, 700) }, uH: { value: 380 }, uInc: { value: new T.Vector2() }, uPx: { value: 0.002 }, uCol: { value: new T.Color() }, uZ: { value: 0 } };
    const inst = n => { const g = new T.InstancedBufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random();
      g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('aS', new T.InstancedBufferAttribute(a, 3)); g.instanceCount = 0; return g; };
    const malla = (n, vs, fs, orden) => { const m = new T.Mesh(inst(n), new T.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = orden; scene.add(m); return m; };
    // cada gota tiene su lugar en el mundo (no la arrastra la cámara): cae inclinada por el viento y al llegar abajo cambia de sitio
    const CAE = `attribute vec3 aS; uniform float uTime, uH, uPx, uZ; uniform vec2 uC, uB, uInc; varying float vA;
      vec2 lugar(float n) { vec2 a = fract(aS.xy + vec2(n * 0.618, n * 0.383)) * uB; return mod(a - uC, uB) + uC - uB * 0.5; }`;
    const gotas = malla(MAX, CAE + ` varying float vY;
      void main() { float v = uTime * (430.0 + 160.0 * aS.y) / uH + aS.z * 13.0, n = floor(v), z = uH * (1.0 - fract(v)); vec3 dir = normalize(vec3(uInc, -1.0)), p = vec3(lugar(n) - uInc * z, z + uZ);
        float L = 15.0 + 9.0 * aS.x; p -= dir * L * (1.0 - position.y); vec3 v3 = cameraPosition - p; float D = length(v3); vec3 s = cross(dir, v3); s /= max(length(s), 1e-3);
        p += s * position.x * max(0.16, D * uPx * 0.62); vA = smoothstep(25.0, 110.0, D) * smoothstep(0.0, 14.0, z) * 0.42; vY = position.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      'varying float vA, vY; uniform vec3 uCol; void main() { gl_FragColor = vec4(uCol, vA * (0.25 + 0.75 * vY)); }', 8);
    const salpi = malla(MAX >> 1, CAE + ` varying vec2 vQ; varying float vF;
      void main() { float v = uTime * 2.6 + aS.z * 9.0, n = floor(v); vF = fract(v); vQ = vec2(position.x, position.y * 2.0 - 1.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(lugar(n) + vQ * (0.5 + 2.4 * vF), 0.62, 1.0); vA = (1.0 - vF) * 0.5; }`,
      'varying float vA, vF; varying vec2 vQ; uniform vec3 uCol; void main() { float r = length(vQ), a = smoothstep(0.55, 0.8, r) * (1.0 - smoothstep(0.86, 1.0, r)) + (1.0 - smoothstep(0.0, 0.3, r)) * step(vF, 0.25); gl_FragColor = vec4(uCol, a * vA); }', 5);

    // el rayo: una cinta quebrada con ramas, de cara a la cámara; se arma cuando cae
    const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }); let bolt = null, cual = null;
    function armar(r, cam) {
      let s = r.semilla || 1; const az = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647, pos = [], der = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      const tramo = (a, b, w0, w1) => { const q = [[a, -w0], [a, w0], [b, w1], [a, -w0], [b, w1], [b, -w1]]; for (const [p, w] of q) pos.push(p[0] + der.x * w, p[1] + der.y * w, p[2] + der.z * w); };
      const rama = (p, fin, n, w, prof) => { let a = p; for (let i = 1; i <= n; i++) { const k = i / n, q = [0, 1, 2].map(c => p[c] + (fin[c] - p[c]) * k); if (i < n) { const d = 34 * (1 - k * 0.5) / (prof + 1); q[0] += (az() - 0.5) * d; q[1] += (az() - 0.5) * d; }
        tramo(a, q, w * (1 - (prof ? k * 0.8 : 0) + 1 / n), w * (1 - (prof ? k * 0.8 : 0))); if (prof < 2 && i < n - 1 && az() < 0.3) rama(q, [q[0] + (az() - 0.5) * 150, q[1] + (az() - 0.5) * 150, Math.max(10, q[2] - 40 - az() * 90)], 5, w * 0.5, prof + 1); a = q; } };
      rama([r.x + (az() - 0.5) * 120, -r.y + (az() - 0.5) * 120, 520], [r.x, -r.y, 0], 17, 1.5, 0);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
    }
    return {
      // vx, vy: centro de lo que se ve; gw, gh: cuánto; camH: altura de la cámara
      cuadro(V, cam, vx, vy, gw, gh, camH, baseZ, alto, noche, nivel) {
        const ll = alto ? 0 : V.lluvia, N = Math.round(MAX * nivel * Math.min(1, ll * 1.15)); gotas.visible = salpi.visible = N > 0;
        if (N > 0) { gotas.geometry.instanceCount = N; salpi.geometry.instanceCount = N >> 1; U.uC.value.set(vx, -vy); U.uB.value.set(Math.min(gw * 1.15, 1700), Math.min(gh * 1.25, 1700)); U.uH.value = Math.max(200, (camH - baseZ) * 0.9); U.uZ.value = baseZ > 20 ? baseZ - 20 : 0;
          const s = 0.1 + 0.34 * V.viento; U.uInc.value.set(Math.cos(V.dir) * s, -Math.sin(V.dir) * s); U.uPx.value = Math.tan(cam.fov / 2 * Math.PI / 180) * 2 / innerHeight; const b = (1 - 0.62 * noche) * 0.95 + V.rayo; U.uCol.value.setRGB(0.8 * b, 0.87 * b, 0.98 * b); }
        const r = window.CLIMA.rayos[0]; if (r !== cual) { if (bolt) { scene.remove(bolt); bolt.geometry.dispose(); bolt = null; } cual = r; if (r && !alto) { bolt = new T.Mesh(armar(r, cam), mat); bolt.frustumCulled = false; bolt.renderOrder = 9; scene.add(bolt); } }
        if (bolt) { const t = r.t, k = Math.exp(-t * 5) * (t > 0.07 && t < 0.12 ? 0.25 : 1); mat.color.setRGB(2.6 * k, 3 * k, 4.2 * k); }
      },
      luz(addLight) { const r = window.CLIMA.rayos[0]; if (r) { const k = 2.4 * Math.exp(-r.t * 6); addLight(r.x, r.y, 0, 210, k * 0.8, k * 0.9, k * 1.2, 0, 1, 0, 1, 58); } },
    };
  },
};
