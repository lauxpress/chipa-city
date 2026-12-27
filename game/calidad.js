// CHIPA CITY — calidad gráfica: niveles (menú → Calidad gráfica) y los agregados de GLSL que les dan relieve a los
// materiales (revoque, techos, pasto, asfalto, copas) y reflejo a los vidrios y las carrocerías.
// Lo usan render3d.js y vehiculos.js. No cambia las formas ni los colores del juego: solo cómo les pega la luz.
'use strict';
window.CALIDAD = (() => {
  // mp: megapíxeles que se dibujan como máximo · extra: sobremuestreo si la pantalla queda lejos de ese tope
  // sombra: lado del mapa de sombras (0 = sin sombras) · ao: muestras de la oclusión ambiental · detalle: 0 nada, 0.5 solo grano, 1 grano y relieve
  const NIVELES = {
    ultra: { mp: 8.3, extra: 1.5, msaa: 4, vol: 0.10, bloom: 0.34, sombra: 4096, ao: 14, detalle: 1, filo: 0.35, copas: 1 },
    alta: { mp: 3.8, extra: 1, msaa: 4, vol: 0.10, bloom: 0.34, sombra: 3072, ao: 9, detalle: 1, filo: 0.45, copas: 1 },
    media: { mp: 2.0, extra: 1, msaa: 2, vol: 0.10, bloom: 0.32, sombra: 2048, ao: 0, detalle: 0.5, filo: 0.4, copas: 0 },
    baja: { mp: 1.0, extra: 1, msaa: 0, vol: 0, bloom: 0.18, sombra: 0, ao: 0, detalle: 0, filo: 0.3, copas: 0 },
  };
  const T = window.THREE;
  // uniforms compartidos por todos los materiales (setDay de render3d.js mueve los del cielo)
  const U = T ? { uDet: { value: 1 }, uCieloA: { value: new T.Color(0.45, 0.66, 0.95) }, uCieloB: { value: new T.Color(0.95, 0.95, 0.92) }, uSolDir: { value: new T.Vector3(0, 0, 1) }, uSolCol: { value: new T.Color(1, 1, 1) } } : {};
  const C = { activa: !!T }; // render3d.js la apaga en placas viejas (WebGL 1): se ve como antes
  const usar = sh => Object.assign(sh.uniforms, U);
  const COMUN = `
    uniform float uDet; uniform vec3 uCieloA, uCieloB, uSolDir, uSolCol;
    float cH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float cN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }
    // cuánto del detalle de esa frecuencia entra en un píxel: de lejos se apaga, así no hierve
    float cVe(vec3 p, float fr) { vec3 w = fwidth(p) * fr; return 1.0 - smoothstep(0.35, 0.95, max(w.x, max(w.y, w.z))); }
    // inclina la normal según una altura h (en px del mundo), con derivadas de pantalla
    vec3 cRelieve(vec3 n, vec3 vp, float h) {
      vec3 sx = dFdx(vp), sy = dFdy(vp), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1);
      vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2), m = abs(det) * n - g; float l = length(m);
      return l > 1e-6 ? m / l : n;
    }
    // cielo inventado para los reflejos: horizonte claro, cenit azul y nubes que se corren al moverse
    vec3 cCielo(vec3 r, vec3 w) {
      float nube = smoothstep(0.42, 0.72, cN(r * 3.2 + w * 0.011));
      return mix(mix(uCieloB, uCieloA, smoothstep(0.0, 0.75, r.z)), uCieloB, nube * 0.6);
    }
    vec3 cMundo(vec3 d) { return normalize((vec4(d, 0.0) * viewMatrix).xyz); }`;
  const poner = (s, marca, txt, antes) => s.replace(marca, antes ? txt + '\n' + marca : marca + '\n' + txt);

  // paredes, techos, puente, piso. Pide un varying con la posición en el mundo (w). tipo: 'pared' | 'piso'
  function material(sh, tipo, w, vidrio) {
    if (!C.activa) return; usar(sh);
    let f = sh.fragmentShader.replace('void main() {', COMUN + '\nvoid main() {');
    f = poner(f, '#include <color_fragment>', tipo === 'piso' ? `
      float cAl = 0.0;
      if (uDet > 0.0) { vec3 a = diffuseColor.rgb; float lum = dot(a, vec3(0.3, 0.59, 0.11)), verde = smoothstep(0.03, 0.16, a.g - max(a.r, a.b)), gris = (1.0 - verde) * (1.0 - smoothstep(0.3, 0.5, lum));
        float v1 = cVe(${w}, 1.6), v2 = cVe(${w}, 3.4), manch = cN(vec3(${w}.xy * 0.021, 3.0)) * 0.6 + cN(vec3(${w}.xy * 0.075, 9.0)) * 0.4;
        float n1 = cN(vec3(${w}.xy * vec2(1.5, 1.2), 1.0)), n2 = cN(vec3(${w}.xy * vec2(2.6, 3.6), 5.0));
        float mata = mix(0.5, n1, v1) * 0.6 + mix(0.5, n2, v2) * 0.4;
        diffuseColor.rgb *= mix(1.0, 0.72 + 0.56 * mata, verde * 0.85) * mix(1.0, 0.8 + 0.4 * manch, 0.35 + 0.5 * verde + 0.3 * gris) * (1.0 + (mix(0.5, n2, v2) - 0.5) * 0.22 * (1.0 - verde));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.04, 0.7), verde * smoothstep(0.52, 0.8, manch) * 0.55); // pasto más seco por zonas
        cAl = mata * mix(0.13, 0.42, verde) * v1; }` : `
      float cAl = 0.0;
      if (uDet > 0.0) { float v1 = cVe(${w}, 0.9), v2 = cVe(${w}, 2.6), n1 = cN(${w} * 0.85), n2 = cN(${w} * 2.4), m = cN(${w} * vec3(0.11, 0.11, 0.045));
        diffuseColor.rgb *= (0.93 + 0.14 * m) * (1.0 + (mix(0.5, n1, v1) - 0.5) * 0.07 + (mix(0.5, n2, v2) - 0.5) * 0.09); // chorreaduras suaves y grano del revoque
        cAl = (n1 * v1 * 0.6 + n2 * v2 * 0.4) * 0.17; }`);
    f = poner(f, '#include <normal_fragment_maps>', 'if (uDet > 0.75) normal = cRelieve(normal, -vViewPosition, cAl);');
    if (vidrio) f = f.replace('#include <output_fragment>', `
      { float g = smoothstep(0.35, 0.7, texture2D(emissiveMap, vUv).r);
        if (uDet > 0.0 && g > 0.0) { vec3 V = normalize(${w} - cameraPosition), N = cMundo(geometryNormal), R = reflect(V, N);
          R = normalize(R + vec3(0.0, 0.0, 0.9)); // se mira desde arriba: sin esto el vidrio reflejaría siempre la vereda
          float F = 0.22 + 0.5 * pow(1.0 - abs(dot(V, N)), 3.0), s = pow(max(dot(R, uSolDir), 0.0), 90.0);
          outgoingLight = mix(outgoingLight, cCielo(R, ${w}), g * F * (1.0 - 0.85 * clamp(totalEmissiveRadiance.r, 0.0, 1.0))) + uSolCol * s * g * 1.6; } }
      #include <output_fragment>`);
    sh.fragmentShader = f;
  }
  // el piso no tiene posición en el mundo propia: se la agrega
  function piso(m) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vCw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vCw;\n' + sh.fragmentShader; material(sh, 'piso', 'vCw');
    };
    m.customProgramCacheKey = () => 'calpiso'; return m;
  }
  // copas: matas de hojas en vez de caras lisas. vCp = posición sin viento (el dibujo de las hojas viaja con la copa)
  function copa(sh) {
    if (!C.activa) return; usar(sh);
    sh.vertexShader = 'varying vec3 vCp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCp = position;');
    let f = ('varying vec3 vCp;\n' + sh.fragmentShader).replace('void main() {', COMUN + '\nvoid main() {');
    f = poner(f, '#include <color_fragment>', `
      vec3 a = diffuseColor.rgb; float cAl = 0.0, cHoja = 1.0 - smoothstep(0.0, 0.05, min(a.r - a.g, a.g - a.b)), cVerde = smoothstep(0.0, 0.1, a.g - max(a.r, a.b));
      cHoja = max(cHoja, smoothstep(0.55, 0.65, (a.r - a.b) / max(a.r, 0.01))); // la corteza es marrón apagado (r > g > b); el lapacho amarillo, no
      if (uDet > 0.0) {
        float v1 = cVe(vCp, 0.75), v2 = cVe(vCp, 1.7), n1 = cN(vCp * 0.75), n2 = cN(vCp * vec3(1.7, 1.7, 2.3) + 7.0), h = mix(0.5, n1, v1) * 0.6 + mix(0.5, n2, v2) * 0.4;
        diffuseColor.rgb *= mix(1.0, 0.76 + 0.72 * h, cHoja); diffuseColor.rgb += a * mix(vec3(0.34), vec3(0.42, 0.36, 0.04), cVerde) * smoothstep(0.55, 0.8, h) * cHoja;
        cAl = (n1 * v1 * 0.75 + n2 * v2 * 0.2) * mix(0.35, 1.0, cHoja); }`);
    f = poner(f, '#include <normal_fragment_maps>', `
      if (uDet > 0.75) { if (cHoja > 0.5 && abs(dot(normalize(normal), normalize(vViewPosition))) < 0.34 * smoothstep(0.42, 0.62, cN(vCp * 1.3))) discard; // borde calado, de hojas
        normal = cRelieve(normalize(normal), -vViewPosition, cAl); }`);
    // la luz que atraviesa las hojas: sin esto el lado de la sombra queda casi negro
    f = f.replace('#include <output_fragment>', 'outgoingLight += diffuseColor.rgb * uSolCol * cHoja * 0.26;\n #include <output_fragment>');
    sh.fragmentShader = f;
  }
  // carrocerías: el cielo reflejado en la chapa y los vidrios (vBri lo pone vehiculos.js según el material)
  function auto(sh) {
    if (!C.activa) return; usar(sh);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', COMUN + '\nvoid main() {').replace('#include <output_fragment>', `
      if (uDet > 0.0) { vec3 V = -cMundo(normalize(vViewPosition)), N = cMundo(normal), R = reflect(V, N); float F = 0.35 + 0.65 * pow(1.0 - max(dot(-V, N), 0.0), 3.0);
        outgoingLight += (cCielo(R, vec3(0.0)) * smoothstep(-0.25, 0.35, R.z) * F * 0.95 + uSolCol * pow(max(dot(R, uSolDir), 0.0), 120.0) * 1.8) * vBri; }
      #include <output_fragment>`);
  }

  // ------------------------------------------------------------ oclusión ambiental: el rincón donde se tocan dos cosas queda más oscuro
  // Media resolución. r = cuánta luz llega, g = distancia a la cámara (para desenfocar sin cruzar bordes).
  const AO = `
    uniform vec2 uPaso; uniform float uN, uRadio;
    void main() {
      float z; vec3 P = worldAt(vUv, z); if (texture2D(tDepth, vUv).x >= 0.9999) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
      float a, b; vec3 r = worldAt(vUv + vec2(uPaso.x, 0.0), a) - P, l = P - worldAt(vUv - vec2(uPaso.x, 0.0), b), dx = abs(a - z) < abs(b - z) ? r : l;
      vec3 u = worldAt(vUv + vec2(0.0, uPaso.y), a) - P, d = P - worldAt(vUv - vec2(0.0, uPaso.y), b), dy = abs(a - z) < abs(b - z) ? u : d;
      vec3 N = normalize(cross(dx, dy)); float s = 0.0, giro = ign(gl_FragCoord.xy) * 6.2832, rp = min(uRadio / (z * uTanY * 2.0), 0.16);
      for (int i = 0; i < 16; i++) { if (float(i) >= uN) break;
        float t = (float(i) + 0.5) / uN, an = giro + float(i) * 2.39996; vec2 o = vec2(cos(an) / uAspect, sin(an)) * rp * t;
        vec3 v = worldAt(vUv + o, a) - P; float vv = dot(v, v), k = max(0.0, 1.0 - vv / (uRadio * uRadio));
        s += max(0.0, dot(v, N) - 0.25 - z * 0.0012) / (sqrt(vv) + 0.6) * k; }
      gl_FragColor = vec4(clamp(1.0 - 3.4 * s / uN, 0.0, 1.0), z, 0.0, 1.0);
    }`;
  const AO_BLUR = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir;
    void main() { vec2 c = texture2D(tSrc, vUv).rg; float s = c.r, w = 1.0;
      for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tSrc, vUv + uDir * float(i)).rg; float k = exp(-abs(q.g - c.g) * 0.35) * (1.0 - abs(float(i)) * 0.2); s += q.r * k; w += k; }
      gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`;
  // en la pasada final: los cuatro vecinos de media resolución, pesados por profundidad (no deja aureolas)
  const AO_LEER = `uniform sampler2D tAO; uniform float uAO; uniform vec2 uAOt;
    float leerAO(vec2 uv, float z) { float s = 0.0, w = 1e-4;
      for (int i = 0; i < 4; i++) { vec2 q = texture2D(tAO, uv + (vec2(float(i - (i / 2) * 2), float(i / 2)) - 0.5) * uAOt).rg; float k = 1.0 / (0.05 + abs(q.g - z)); s += q.r * k; w += k; }
      return s / w; }`;

  return Object.assign(C, { NIVELES, U, material, piso, copa, auto, AO, AO_BLUR, AO_LEER });
})();
