// CHIPA CITY — motor 3D (Three.js): cámara cenital con perspectiva, como los clásicos de los 90.
// La lógica del juego vive en game.js (todo en 2D); este archivo solo dibuja.
'use strict';
window.createRender3D = function (G) {
  const T = window.THREE, CAL = window.CALIDAD, CL = window.CLIMA.V, C3 = window.CLIMA3D; // el clima: los números (clima.js) y lo que se dibuja (clima3d.js)
  if (!T) return null;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: G.canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { console.warn('WebGL no disponible, sigo en 2D', e); return null; }
  renderer.setClearColor(0x2a5aa8, 1);
  renderer.outputEncoding = T.LinearEncoding;
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const FOV = 32, TAN = Math.tan(FOV / 2 * Math.PI / 180);
  const U_TANY = { value: TAN }, U_FP = { value: 0 }; // U_FP: 1 en primera persona (primera.js)
  const camera = new T.PerspectiveCamera(FOV, 1, 4, 9000);
  camera.up.set(0, 1, 0);
  const GL2 = renderer.capabilities.isWebGL2; if (!GL2) CAL.activa = false;
  const PZ = GL2 ? window.PBR : null; let PB = null; // materiales PBR (pbr.js): PB se crea la primera vez que se prenden (usarPBR)

  // ------------------------------------------------------------ luz: tarde dorada correntina
  // El sol baja por el noroeste (hemisferio sur): las sombras caen hacia el sureste, como en el 2D.
  // Todo en coordenadas de Three: x = este, y = norte, z = arriba (el mundo 2D tiene la y hacia el sur).
  const LIGHT = {
    el: 46 * Math.PI / 180, az: 128 * Math.PI / 180,     // elevación y acimut (desde el este, antihorario)
    sun: new T.Color(1.0, 0.93, 0.8), sunI: 1.12,
    sky: new T.Color(0.74, 0.84, 1.0), ground: new T.Color(0.62, 0.56, 0.48), hemiI: 0.86,
    fog: new T.Color(0.86, 0.92, 1.0), fogMax: 0.07, fogH: 70,
  };
  const SUNDIR = new T.Vector3(Math.cos(LIGHT.el) * Math.cos(LIGHT.az), Math.cos(LIGHT.el) * Math.sin(LIGHT.az), Math.sin(LIGHT.el)).normalize();
  const sun = new T.DirectionalLight(LIGHT.sun, LIGHT.sunI);
  sun.castShadow = true;
  let SHADOW_RES = 3072;
  sun.shadow.mapSize.set(SHADOW_RES, SHADOW_RES);
  sun.shadow.normalBias = 0; // el bias lo pone aimSun. Por normal no: muchos techos la tienen hacia abajo y quedarían en sombra
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 6000;
  scene.add(sun); scene.add(sun.target);
  const FIJOS = [], fijo = m => { scene.add(m); FIJOS.push(m); return m; }; let fijosVer = true; // lo que siempre está puesto (monumentos, plazas); arriba de las nubes se esconde
  const hemi = new T.HemisphereLight(LIGHT.sky, LIGHT.ground, LIGHT.hemiI);
  hemi.position.set(0, 0, 1); scene.add(hemi);
  const _v = new T.Vector3(), _r = new T.Vector3(), _u = new T.Vector3();
  // La cámara de sombras sigue a la vista: cubre solo lo visible (más lo que puede tirar sombra adentro)
  // y se mueve de a un texel para que los bordes no "titilen" al andar.
  // pts: [x, y, z] del volumen que se ve (las esquinas de la pantalla a ras del piso y a la altura de los edificios)
  function aimSun(cx, cy, pts) {
    const D = 3000, sc = sun.shadow.camera;
    sun.target.position.set(cx, cy, 0); sun.position.set(cx + SUNDIR.x * D, cy + SUNDIR.y * D, SUNDIR.z * D);
    sc.position.copy(sun.position); sc.lookAt(sun.target.position); sc.updateMatrixWorld(true);
    const inv = sc.matrixWorldInverse;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of pts) {
      _v.set(p[0], p[1], p[2]).applyMatrix4(inv);
      x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y);
    }
    // tamaño cuantizado (para que el texel no cambie cuadro a cuadro) y centro pegado a la grilla de texels
    const q = 128, hw = Math.ceil((x1 - x0) / 2 / q) * q + 16, hh = Math.ceil((y1 - y0) / 2 / q) * q + 16;
    const tx = 2 * hw / SHADOW_RES, ty = 2 * hh / SHADOW_RES;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, sx = Math.round(mx / tx) * tx, sy = Math.round(my / ty) * ty;
    sc.left = sx - hw; sc.right = sx + hw; sc.bottom = sy - hh; sc.top = sy + hh;
    sc.updateProjectionMatrix();
    // cuánto se separa la sombra para que las superficies no se rayen solas: lo justo para el tamaño del texel. Con un valor fijo
    // grande (eran 3,6 px) las ruedas y los pies no tiraban sombra y todo parecía flotar
    sun.shadow.bias = -Math.min(3.6, Math.max(0.6, 2 * Math.max(tx, ty))) / (sc.far - sc.near);
  }

  // ------------------------------------------------------------ post-proceso propio (sin EffectComposer)
  // escena -> target de baja resolución (pixel nítido) -> neblina + nubes + luz volumétrica + bloom + gradación -> pantalla
  const RT_TYPE = GL2 ? T.HalfFloatType : T.UnsignedByteType;
  const POST = { pixel: 1, bloom: 0.32, vol: 0.10, clouds: 0.16, vignette: 0.18, exposure: 1.09, enabled: true, msaa: 4, ao: 9, filo: 0.45, mp: 3.8, extra: 1, copas: 1 };
  let autoK = 1; // baja sola si el equipo no llega (ver medir)
  // la cámara arranca mirando desde el sur, inclinada: se ven las fachadas (3D de los 2000). El giro y la inclinación
  // los mueve camara.js (cam.giro, cam.tilt); acá quedan los de este cuadro y las rotaciones "de cara a la cámara".
  const AX_GIRO = new T.Vector3(0, 0, 1), AX_TILT = new T.Vector3(1, 0, 0), qGiro = new T.Quaternion();
  const qCam = new T.Quaternion(), qParado = new T.Quaternion(); // qParado: cartel parado (vertical) mirando a la cámara
  const U_ATRAS = { value: new T.Vector2(0, -1) };                // hacia dónde queda la cámara, visto desde el jugador
  function orientar(giro, tilt) {
    qGiro.setFromAxisAngle(AX_GIRO, -giro);
    qCam.setFromAxisAngle(AX_TILT, tilt).premultiply(qGiro); qParado.setFromAxisAngle(AX_TILT, Math.PI / 2 - tilt).premultiply(qGiro);
    U_ATRAS.value.set(-Math.sin(giro), -Math.cos(giro));
  }
  function rt(w, h, nearestF) {
    const f = nearestF ? T.NearestFilter : T.LinearFilter;
    return new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { minFilter: f, magFilter: f, type: RT_TYPE, depthBuffer: false, stencilBuffer: false });
  }
  let rtScene = null, rtLight = null, rtVol = null, rtMoj = null, rtAO = [], rtB = [], devW = 1, devH = 1, inW = 1, inH = 1, pixK = 1;
  function makeTargets() {
    if (rtMoj) { rtMoj.dispose(); rtMoj = null; } // se arma recién cuando llueve
    for (const r of [rtScene, rtLight, rtVol, ...rtAO, ...rtB]) if (r) r.dispose();
    rtLight = rt(Math.ceil(inW * 0.6), Math.ceil(inH * 0.6));
    rtScene = new T.WebGLRenderTarget(inW, inH, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: RT_TYPE, stencilBuffer: false, samples: GL2 ? POST.msaa : 0 });
    rtScene.depthTexture = new T.DepthTexture(inW, inH);
    rtScene.depthTexture.type = T.UnsignedIntType;
    rtVol = rt(inW >> 1, inH >> 1);
    rtAO = GL2 && POST.ao ? [rt(inW >> 1, inH >> 1, true), rt(inW >> 1, inH >> 1, true)] : [];
    rtB = [rt(inW >> 1, inH >> 1), rt(inW >> 2, inH >> 2), rt(inW >> 2, inH >> 2), rt(inW >> 3, inH >> 3), rt(inW >> 3, inH >> 3)];
  }
  const fsScene = new T.Scene(), fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new T.BufferGeometry();
  fsGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const fsMesh = new T.Mesh(fsGeo, null); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
  const FS_VERT = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const fsMat = (frag, uniforms) => new T.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  function pass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
  // utilidades GLSL compartidas: ruido, reconstrucción de la posición y consulta del mapa de sombras del sol
  const GLSL_COMMON = `
    #include <packing>
    uniform sampler2D uShadowMap; uniform mat4 uShadowMatrix; uniform float uHasShadow;
    uniform vec3 uSunDir; uniform float uTime;
    float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float sunVis(vec3 wp) {
      if (uHasShadow < 0.5) return 1.0;
      vec4 sc = uShadowMatrix * vec4(wp, 1.0); vec3 c = sc.xyz / sc.w;
      if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
      return step(c.z - 0.0015, unpackRGBAToDepth(texture2D(uShadowMap, c.xy)));
    }`;
  const shadowUniforms = () => ({ uShadowMap: { value: null }, uShadowMatrix: { value: sun.shadow.matrix }, uHasShadow: { value: 0 }, uSunDir: { value: SUNDIR }, uTime: { value: 0 } });
  const CAM_R = new T.Vector3(1, 0, 0), CAM_U = new T.Vector3(0, 1, 0), CAM_F = new T.Vector3(0, 0, -1);
  const camUniforms = () => ({ tDepth: { value: null }, uNear: { value: 4 }, uFar: { value: 9000 }, uTanY: U_TANY, uFp: U_FP, uAspect: { value: 1 }, uCamPos: { value: new T.Vector3() }, uCamR: { value: CAM_R }, uCamU: { value: CAM_U }, uCamF: { value: CAM_F } });
  const GLSL_WPOS = `
    uniform sampler2D tDepth; uniform float uNear, uFar, uTanY, uAspect, uFp; uniform vec3 uCamPos, uCamR, uCamU, uCamF;
    vec3 worldAt(vec2 uv, out float vz) {
      float d = texture2D(tDepth, uv).x;
      vz = -perspectiveDepthToViewZ(d, uNear, uFar);
      vec2 ndc = uv * 2.0 - 1.0;
      return uCamPos + uCamR * (ndc.x * vz * uTanY * uAspect) + uCamU * (ndc.y * vz * uTanY) + uCamF * vz;
    }`;
  // luz volumétrica: la neblina baja (los primeros ~35 m) se ilumina donde le da el sol y queda oscura en la sombra de los edificios
  const volMat = fsMat(`
    varying vec2 vUv; ${GLSL_COMMON} ${GLSL_WPOS}
    uniform vec3 uVolCol; uniform float uFogH, uTop; uniform float uFrame;
    void main() {
      float vz; vec3 wp = worldAt(vUv, vz);
      if (wp.z >= uTop) { gl_FragColor = vec4(0.0); return; }
      vec3 ro = uCamPos, rd = wp - ro;
      float t0 = clamp((ro.z - uTop) / max(1.0, ro.z - wp.z), 0.0, 1.0);
      float j = ign(gl_FragCoord.xy + uFrame * 5.588238), acc = 0.0;
      const int N = 10;
      for (int i = 0; i < N; i++) {
        vec3 p = ro + rd * mix(t0, 1.0, (float(i) + j) / float(N));
        acc += sunVis(p) * exp(-max(p.z, 0.0) / uFogH);
      }
      float len = (uTop - max(wp.z, 0.0)) / uTop;
      gl_FragColor = vec4(uVolCol * (acc / float(N)) * len, 1.0);
    }`, { ...shadowUniforms(), ...camUniforms(), uVolCol: { value: new T.Color() }, uFogH: { value: LIGHT.fogH }, uTop: { value: 130 }, uFrame: { value: 0 } });
  // bloom: brillo -> mitad -> cuarto -> octavo, con desenfoque separable
  const brightMat = fsMat(`
    varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThr;
    void main() {
      vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, -0.5)).rgb
             + texture2D(tSrc, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, 0.5)).rgb;
      c = min(max(c * 0.25, 0.0), 64.0); // un píxel inválido (NaN) acá se convertiría en un cuadro negro
      float l = max(c.r, max(c.g, c.b)), k = max(0.0, l - uThr); k = k * k / (k + 0.25);
      gl_FragColor = vec4(c * (k / max(l, 1e-4)), 1.0);
    }`, { tSrc: { value: null }, uTexel: { value: new T.Vector2() }, uThr: { value: 0.82 } });
  const copyMat = fsMat(`varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
    void main() { gl_FragColor = 0.25 * (texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)) + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)) + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)) + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0))); }`,
    { tSrc: { value: null }, uTexel: { value: new T.Vector2() } });
  const blurMat = fsMat(`varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir;
    void main() {
      vec4 s = texture2D(tSrc, vUv) * 0.2270270270;
      s += (texture2D(tSrc, vUv + uDir * 1.3846153846) + texture2D(tSrc, vUv - uDir * 1.3846153846)) * 0.3162162162;
      s += (texture2D(tSrc, vUv + uDir * 3.2307692308) + texture2D(tSrc, vUv - uDir * 3.2307692308)) * 0.0702702703;
      gl_FragColor = s;
    }`, { tSrc: { value: null }, uDir: { value: new T.Vector2() } });
  const aoMat = fsMat(`varying vec2 vUv; ${GLSL_COMMON} ${GLSL_WPOS} ${CAL.AO}`, { ...shadowUniforms(), ...camUniforms(), uPaso: { value: new T.Vector2() }, uN: { value: 9 }, uRadio: { value: 20 } });
  const aoBlurMat = fsMat(CAL.AO_BLUR, { tSrc: { value: null }, uDir: { value: new T.Vector2() } });
  const NUBE_D = new T.Vector2(); // cuánto corrieron las nubes con el viento
  const mojMat = fsMat(`varying vec2 vUv; ${GLSL_COMMON} ${GLSL_WPOS} ${C3.MOJADO}`, { ...shadowUniforms(), ...camUniforms(), tScene: { value: null }, uCieloA: CAL.U.uCieloA, uCieloB: CAL.U.uCieloB, uSuelo: { value: 0 }, uCharco: { value: 0 }, uLluvia: { value: 0 }, uPasos: { value: 12 }, uNoche: { value: 0 }, uIn: { value: new T.Vector2(1, 1) } });
  const finalMat = fsMat(`
    varying vec2 vUv; ${GLSL_COMMON} ${GLSL_WPOS} ${CAL.AO_LEER} ${C3.FINAL} uniform float uFilo;
    uniform sampler2D tScene, tVol, tB1, tB2, tLight; uniform float uLit; uniform vec2 uIn; uniform float uPix;
    uniform vec3 uFogCol; uniform float uFogMax, uFogH, uBloom, uClouds, uVig, uExp, uVolOn, uApo;
    uniform vec3 uCieloA, uCieloB, uSolCol; uniform float uNocheC;
    // el cielo que se ve en primera persona: horizonte claro, nubes que corren con el viento, sol (o luna) y estrellas
    vec3 bruma() { return mix(uCieloB * 0.86, uFogCol * 0.9, max(uApo, 0.35)); }
    vec3 cielo(vec3 r) {
      float z = max(r.z, 0.0); vec3 c = mix(bruma(), uCieloA * 0.82, smoothstep(0.0, 0.62, z));
      float s = max(dot(r, uSunDir), 0.0), lim = 1.0 - smoothstep(0.1, 0.45, uCob);
      if (uNocheC > 0.3) { vec3 g = floor(r * 170.0); float e = hash12(g.xy + g.z * 37.0); vec3 f = fract(r * 170.0) - 0.5; c += step(0.9965, e) * smoothstep(0.45, 0.05, length(f)) * (0.35 + 0.65 * fract(e * 971.0)) * smoothstep(0.05, 0.3, z) * (uNocheC - 0.3) * lim; }
      c += uSolCol * (pow(s, 24.0) * 0.16 + smoothstep(0.9992, 0.9996, s) * mix(1.6, 5.0, uNocheC)) * lim;
      if (r.z > 0.015) { vec2 p = r.xy / (r.z + 0.09) * 1.25 - uNubD * 2.0; float n = fbm(p) * 0.75 + fbm(p * 2.7 + 9.0) * 0.25, k = smoothstep(0.5, 0.78, n + uCob * 0.9) * smoothstep(0.015, 0.16, r.z);
        c = mix(c, mix(uCieloB, vec3(dot(uCieloB, vec3(0.333))), 0.4) * (1.06 - 0.38 * smoothstep(0.6, 1.0, n + uCob * 0.5)), k * 0.85); }
      return c;
    }
    void main() {
      vec2 ip = floor(gl_FragCoord.xy / uPix) + 0.5, uv = ip / uIn;
      vec3 col = min(max(texture2D(tScene, uv).rgb, 0.0), 64.0);
      if (uFilo > 0.0) { // enfoque: realza el borde sin pasarse de lo que hay alrededor (no deja halos)
        vec2 px = 1.0 / uIn; vec3 a = texture2D(tScene, uv + vec2(px.x, 0.0)).rgb, b = texture2D(tScene, uv - vec2(px.x, 0.0)).rgb, c = texture2D(tScene, uv + vec2(0.0, px.y)).rgb, d = texture2D(tScene, uv - vec2(0.0, px.y)).rgb;
        vec3 mn = min(col, min(min(a, b), min(c, d))), mx = max(col, max(max(a, b), max(c, d)));
        col = clamp(col + (col - (a + b + c + d) * 0.25) * uFilo, max(mn * 0.94, 0.0), min(mx * 1.06, 64.0)); }
      float vz; vec3 wp = worldAt(uv, vz);
      if (uFp > 0.5 && vz > uFar * 0.95) { col = cielo(normalize(wp - uCamPos)) * (1.0 + uRayo * 0.9); } else {
      if (uAO > 0.0) col *= mix(vec3(1.0), mix(vec3(0.30, 0.32, 0.44), vec3(1.0), leerAO(uv, vz)), uAO * (1.0 - smoothstep(0.9, 1.3, max(col.r, col.g)))); // lo que brilla no se oscurece
      if (uFp < 0.5 || vz > 9.0) { ${C3.PISO} } // el arma y la cabina no se mojan
      if (uLit > 0.0) col += (col * 0.92 + 0.012) * texture2D(tLight, uv).rgb * uLit;
      float h = clamp(wp.z, 0.0, 2000.0);
      // sombras de nubes que pasan (solo donde pega el sol)
      if (uClouds > 0.0) {
        vec2 cp = (wp.xy + uSunDir.xy / uSunDir.z * (900.0 - h)) * 0.0011 - uNubD;
        float cl = smoothstep(0.5, 0.78, fbm(cp) + uCob);
        col *= 1.0 - uClouds * cl * sunVis(wp);
      }
      // neblina de altura: el suelo queda un poco velado, las terrazas altas se despegan
      float fog = uFogMax * exp(-h / uFogH);
      col = mix(col, uFogCol * (0.75 + 0.25 * col), fog);
      if (uFp > 0.5) { float q = vz / 1750.0; col = mix(col, bruma(), (1.0 - exp(-q * q * (1.0 + 2.5 * uCob))) * 0.97); } // de lejos se funde con el horizonte
      ${C3.NIEBLA}
      }
      col += texture2D(tVol, uv).rgb * uVolOn;
      col += (texture2D(tB1, vUv).rgb * 0.7 + texture2D(tB2, vUv).rgb * 0.9) * uBloom;
      // gradación: hombro suave, cálido en las luces y apenas verde-azulado en las sombras
      col *= uExp;
      col = mix(col, 0.8 + 0.2 * (1.0 - exp(-(col - 0.8) / 0.2)), step(0.8, col));
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 1.24);
      col *= mix(vec3(0.94, 0.99, 1.06), vec3(1.05, 1.0, 0.92), smoothstep(0.15, 0.75, l));
      col = col * col * (3.0 - 2.0 * col) * 0.22 + col * 0.78;
      if (uApo > 0.0) col = mix(col, mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 0.36) * vec3(1.1, 1.03, 0.76), uApo); // fin del mundo: lavado y amarillento
      vec2 q = vUv - 0.5; q.x *= uIn.x / uIn.y * 0.75;
      col *= 1.0 - uVig * smoothstep(0.25, 0.85, length(q));
      col += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`, { ...shadowUniforms(), ...camUniforms(), tScene: { value: null }, tLight: { value: null }, uLit: { value: 0 }, tVol: { value: null }, tB1: { value: null }, tB2: { value: null },
    uIn: { value: new T.Vector2(1, 1) }, uPix: { value: 1 }, uFogCol: { value: LIGHT.fog }, uFogMax: { value: LIGHT.fogMax }, uFogH: { value: LIGHT.fogH },
    uBloom: { value: POST.bloom }, uClouds: { value: POST.clouds }, uVig: { value: POST.vignette }, uExp: { value: POST.exposure }, uVolOn: { value: 1 }, uApo: { value: 0 },
    tAO: { value: null }, uAO: { value: 0 }, uAOt: { value: new T.Vector2() }, uFilo: { value: 0 },
    uCieloA: CAL.U.uCieloA, uCieloB: CAL.U.uCieloB, uSolCol: CAL.U.uSolCol, uNocheC: { value: 0 },
    tMoj: { value: null }, uMoj: { value: 0 }, uSuelo: { value: 0 }, uNiebla: { value: 0 }, uVelo: { value: 0 }, uRayo: { value: 0 }, uCob: { value: 0 }, uNubD: { value: NUBE_D }, uJug: { value: new T.Vector2() } });
  // ------------------------------------------------------------ alumbrado: faroles y faros de los autos
  // Pasada aparte sobre la imagen ya dibujada: con la profundidad se sabe dónde está cada punto (piso, pared, auto) y cada
  // luz lo ilumina según su distancia. Las luces se mezclan con MAX: donde se pisan dos gana la más fuerte, nunca se queman.
  const NL = 220, lA = new Float32Array(NL * 4), lB = new Float32Array(NL * 4), lC = new Float32Array(NL * 4);
  const lightGeo = new T.InstancedBufferGeometry();
  lightGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const aLA = new T.InstancedBufferAttribute(lA, 4), aLB = new T.InstancedBufferAttribute(lB, 4), aLC = new T.InstancedBufferAttribute(lC, 4);
  for (const a of [aLA, aLB, aLC]) a.setUsage(T.DynamicDrawUsage);
  lightGeo.setAttribute('aA', aLA); lightGeo.setAttribute('aB', aLB); lightGeo.setAttribute('aC', aLC);
  const lightMat = new T.ShaderMaterial({
    // aA: posición y alcance · aB: color e intensidad ya multiplicados, y tipo (0 farol, 1 faro de auto) · aC: dirección, ancho relativo y altura
    vertexShader: `attribute vec4 aA, aB, aC; varying vec4 vA, vB, vC; uniform float uFp;
      void main() { vA = aA; vB = aB; vC = aC; vec2 c = aA.xy + (aB.w > 0.5 ? aC.xy * aA.w * 0.5 : vec2(0.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(c + position.xy * aA.w * (aB.w > 0.5 ? 0.75 : 1.12) + vec2(0.0, 10.0), aA.z + 6.0, 1.0);
        if (aB.w < 0.5 && aC.w > 60.0) { // luz alta (pilonas): el cuadro mira a la cámara y abarca toda la columna; acostado en el piso cortaba la luz con un borde recto
          vec4 p = viewMatrix * vec4(aA.xy, aA.z + aC.w * 0.5, 1.0); float R = length(vec2(aA.w, aC.w * 0.5)) * 1.1, D = max(1.0, -p.z); R *= D / max(D - R, D * 0.35);
          gl_Position = projectionMatrix * vec4(p.xy + position.xy * R, p.z, 1.0); }
        if (uFp > 0.5) { // desde la calle el cuadro acostado no cubre las paredes: va de cara a la cámara, y si la cámara está adentro de la luz ocupa toda la pantalla
          vec4 p = viewMatrix * vec4(c, aA.z + 6.0, 1.0); float R = aA.w * (aB.w > 0.5 ? 0.62 : 1.0), D = length(p.xyz);
          if (p.z > R) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); else if (-p.z < R * 1.3) gl_Position = vec4(position.xy, 0.0, 1.0);
          else { R *= 1.05 * -p.z / (-p.z - R); gl_Position = projectionMatrix * vec4(p.xy + position.xy * R, p.z, 1.0); } } }`,
    fragmentShader: `#include <packing>
      ${GLSL_WPOS} uniform vec2 uRes; uniform float uMojL; varying vec4 vA, vB, vC;
      void main() {
        float vz; vec3 w = worldAt(gl_FragCoord.xy / uRes, vz); vec2 d = w.xy - vA.xy; float f;
        if (vB.w > 0.5) { // haz de los faros: arranca angosto y se abre
          float t = dot(d, vC.xy) / vA.w, s = abs(d.x * vC.y - d.y * vC.x) / vA.w;
          f = smoothstep(0.0, 0.1, t) * pow(max(0.0, 1.0 - t), 1.3) * (1.0 - smoothstep(0.35, 1.0, s / (0.12 + 0.34 * t)));
          f *= 1.0 - smoothstep(vA.z + 6.0, vA.z + 16.0, w.z);
        } else {
          vec2 q = vec2(dot(d, vC.xy), d.x * vC.y - d.y * vC.x); q.x *= vC.z;
          float r = clamp(1.0 - length(q) / vA.w, 0.0, 1.0); f = r * r * (3.0 - 2.0 * r); f = f * 0.75 + r * r * r * 0.25;
          f *= 1.0 - smoothstep(vC.w - 7.0, vC.w + 3.0, w.z - vA.z); // por encima del farol no alumbra
          if (w.z - vA.z < 1.5 && w.z - vA.z > -2.0 && vC.w < 60.0) { // el asfalto (y el agua) devuelve un reflejo del farol, estirado hacia la cámara
            vec3 R = reflect(normalize(w - uCamPos), vec3(0.0, 0.0, 1.0)), L = normalize(vec3(-d, vC.w * 1.0)); f += pow(max(dot(normalize(R + vec3(0.0, 0.0, 0.35)), L), 0.0), 40.0) * r * 0.9;
            if (uMojL > 0.0) f += pow(max(dot(normalize(R + vec3(0.0, 0.0, 0.2)), L), 0.0), 11.0) * r * 1.1 * uMojL; } // mojado, la mancha de luz se estira
          f *= smoothstep(-26.0, -9.0, w.z - vA.z); // ni atraviesa el tablero hacia lo que pasa por abajo
        }
        gl_FragColor = vec4(vB.rgb * f, 1.0);
      }`,
    uniforms: { ...camUniforms(), uRes: { value: new T.Vector2(1, 1) }, uMojL: { value: 0 } }, depthTest: false, depthWrite: false, transparent: true,
    blending: T.CustomBlending, blendEquation: GL2 ? T.MaxEquation : T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide });
  const lightMesh = new T.Mesh(lightGeo, lightMat); lightMesh.frustumCulled = false;
  const lightScene = new T.Scene(); lightScene.add(lightMesh);
  let nLights = 0;
  function addLight(x, y, z, reach, r, g2, b, kind, dx, dy, wide, h) { // x, y del mapa (la y se invierte acá)
    const F = G.cam.fp; if (F && ((x - F.x) * F.fx + (y - F.y) * F.fy < -reach || Math.hypot(x - F.x, y - F.y) > 1000)) return;
    if (PB && PZ.activo && nightK > 0.05) PB.luces.push([x, y, z + (kind ? 5 : h), reach, r, g2, b]);
    if (nLights >= NL) return; const k = nLights++ * 4;
    lA[k] = x; lA[k + 1] = -y; lA[k + 2] = z; lA[k + 3] = reach; lB[k] = r; lB[k + 1] = g2; lB[k + 2] = b; lB[k + 3] = kind;
    lC[k] = dx; lC[k + 1] = -dy; lC[k + 2] = wide; lC[k + 3] = h;
  }
  const SHADOW_USERS = [volMat, mojMat, finalMat];
  let tNow = 0;
  const { TS, CPX, FLOOR } = G, TT = G.T;
  const KEY = (cx, cy) => cy * 4096 + cx;
  const nearest = t => { t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; return t; };
  const unitPlane = new T.PlaneGeometry(1, 1);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  let frame = 0;

  // ------------------------------------------------------------ texturas (blancas: se tiñen por vértice), en alta y suavizadas
  function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; }
  function hd(w, h, fn, S) { S = S || 8; const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const g = c.getContext('2d'); g.scale(S, S); fn(g); return c; }
  // modo máscara: el mismo dibujo se repite en negro con las ventanas en cálido -> mapa de emisión para las ventanas de noche
  let MASKM = false;
  const R = (g, col, x, y, w, h) => { g.fillStyle = MASKM ? '#000' : col; g.fillRect(x, y, w, h); };
  function warm(g, x, y, w, h) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(1, '#ffb865'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
  // paño liso (de día: color con un degradé suave; de noche en la máscara: luz cálida)
  function pane(g, x, y, w, h, col) {
    if (MASKM) { warm(g, x, y, w, h); return; }
    R(g, col, x, y, w, h);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  }
  // vano en arco de medio punto (iglesias, ventanales)
  function arch(g, x, y, w, h, fr, dk) {
    const path = (x0, y0, w0, h0) => { g.beginPath(); g.moveTo(x0, y0 + h0); g.lineTo(x0, y0 + w0 / 2); g.arc(x0 + w0 / 2, y0 + w0 / 2, w0 / 2, Math.PI, 0); g.lineTo(x0 + w0, y0 + h0); g.closePath(); g.fill(); };
    if (!MASKM) { g.fillStyle = fr; path(x - 0.7, y - 0.7, w + 1.4, h + 0.7); }
    if (MASKM) g.fillStyle = '#ffd08a'; else { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, dk ? '#6e8aa8' : '#a6d6f6'); gr.addColorStop(1, dk ? '#2e405a' : '#4c8ed2'); g.fillStyle = gr; }
    path(x, y, w, h);
    R(g, fr, x + w / 2 - 0.25, y + w / 2, 0.5, h - w / 2);
  }
  const lcg = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  function win(g, x, y, w, h, reja) {
    R(g, '#5a5a62', x - 1, y - 1, w + 2, h + 2); R(g, '#34465e', x, y, w, h);
    R(g, '#7a92b0', x, y, 2, 1); R(g, '#7a92b0', x, y, 1, 2);
    if (reja) for (let i = x + 1; i < x + w; i += 2) R(g, '#e6e6e6', i, y, 1, h);
  }
  // ventana: marco blanco, vidrio celeste con un brillo en diagonal
  // fr = color del marco (por defecto blanco), dk = vidrio oscuro (edificios emblemáticos)
  function glass(g, x, y, w, h, cross, fr, dk) {
    fr = fr || '#f6f6f2';
    R(g, '#7e848e', x - 0.55, y - 0.55, w + 1.1, h + 1.1); R(g, fr, x - 0.35, y - 0.35, w + 0.7, h + 0.7);
    if (MASKM) { warm(g, x, y, w, h); if (cross) { R(g, fr, x + w / 2 - 0.18, y, 0.36, h); R(g, fr, x, y + h * 0.45, w, 0.32); } return; }
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, dk ? '#6e8aa8' : '#a6d6f6'); gr.addColorStop(1, dk ? '#2e405a' : '#4c8ed2');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = dk ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.42)'; g.beginPath(); g.moveTo(x + w * 0.12, y); g.lineTo(x + w * 0.42, y); g.lineTo(x + w * 0.16, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h * 0.45); g.closePath(); g.fill();
    if (cross) { R(g, fr, x + w / 2 - 0.18, y, 0.36, h); R(g, fr, x, y + h * 0.45, w, 0.32); }
  }
  function maskOf(w, h, fn, S) { return hd(w, h, g => { MASKM = true; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); try { fn(g); } finally { MASKM = false; } }, S || 3); }
  // módulo (en unidades de textura) que se prende o apaga entero: los locales de 32 de ancho no se parten
  const FACMOD = { comercio: 32 };
  function fac(w, fn) { return { w, fn, c: hd(w, 12, fn) }; }
  // cada textura = un piso de alto (12 unidades = 3 m) y varios módulos de 16 (3 m) de ancho
  const FAC = {
    casa: fac(64, g => {
      R(g, '#fff', 0, 0, 64, 12); R(g, '#e2e2e2', 0, 0, 64, 0.7); R(g, '#b4b4b4', 0, 10.4, 64, 1.6);
      glass(g, 3.5, 3, 9, 5.2, true); R(g, '#cfcfcf', 3, 8.5, 10, 0.6);
      R(g, '#f6f6f2', 20.4, 2.5, 7.2, 7.9); R(g, '#8a5a34', 21, 3.1, 6, 7.3); R(g, '#74482a', 21.7, 3.8, 4.6, 2.5); R(g, '#74482a', 21.7, 7, 4.6, 2.7);
      R(g, '#f2d264', 25.8, 6.6, 0.6, 0.6); R(g, '#9c9c9c', 19.6, 10.4, 8.8, 1.6); R(g, '#3a3a40', 29.2, 3.2, 0.9, 0.5); R(g, '#ffe9a0', 29.3, 3.7, 0.7, 1);
      glass(g, 35.5, 3, 9, 5.2, true); R(g, '#7a5030', 35, 8.5, 10, 1.2); R(g, '#4c9a3c', 35.3, 7.8, 9.4, 0.9);
      for (let i = 0; i < 6; i++) R(g, i % 2 ? '#f0d040' : '#e84a5a', 35.8 + i * 1.5, 7.6, 0.7, 0.7);
      glass(g, 52, 3.4, 8, 4.6, false); for (let x = 52.9; x < 60; x += 1.3) R(g, '#2c2c32', x, 3.4, 0.28, 4.6); R(g, '#2c2c32', 52, 5.6, 8, 0.28);
    }),
    comercio: fac(64, g => {
      R(g, '#fff', 0, 0, 64, 12);
      R(g, '#e23c3c', 0, 0, 32, 3); R(g, '#fff', 4, 0.9, 11, 1.2); R(g, '#fff', 17, 0.9, 6, 1.2); R(g, '#ffd84a', 26, 0.8, 2.4, 1.4);
      R(g, '#34343a', 1.4, 3.6, 29.2, 8.4); glass(g, 2.4, 4.4, 17, 6.4, false); R(g, '#2a2a30', 2, 11, 18, 1);
      glass(g, 21.6, 4.4, 8, 7.2, false); R(g, '#f6f6f2', 22.4, 7.6, 0.5, 1.6);
      R(g, '#2a6ad8', 32, 0, 32, 3); for (let x = 35; x < 61; x += 3.2) R(g, '#ffe07a', x, 0.9, 2.2, 1.2);
      R(g, '#5c6068', 33.4, 3.6, 29.2, 8.4); R(g, '#9aa0a8', 34, 4.2, 28, 7.8); for (let y = 4.9; y < 12; y += 0.95) R(g, '#7c828a', 34, y, 28, 0.3);
      R(g, '#4a4e56', 47, 10.6, 2, 0.8);
    }),
    depto: fac(32, g => {
      R(g, '#fff', 0, 0, 32, 12); R(g, '#cdcdcd', 0, 11.3, 32, 0.7);
      glass(g, 2.5, 2.2, 11, 7.4, true); R(g, '#d6d6d6', 0.8, 9.7, 14.4, 0.8);
      R(g, '#565c66', 0.8, 6.5, 14.4, 0.36); for (let x = 1; x < 15.2; x += 1.2) R(g, '#565c66', x, 6.5, 0.24, 3.2);
      glass(g, 19, 2.6, 10, 5.4, true); R(g, '#cfcfcf', 18.5, 8.3, 11, 0.5);
      R(g, '#e8eaee', 25, 9.1, 4.4, 2); R(g, '#9aa0a8', 25.5, 9.5, 3.4, 1.1);
    }),
    casa2: fac(32, g => {
      R(g, '#fff', 0, 0, 32, 12); R(g, '#e2e2e2', 0, 0, 32, 0.7);
      glass(g, 4.8, 3, 7.6, 5.4, true); R(g, '#7c6a58', 3.1, 2.7, 1.2, 6); R(g, '#7c6a58', 12.9, 2.7, 1.2, 6);
      glass(g, 21.5, 4, 5, 3.6, false);
    }),
    trasera: fac(32, g => {
      R(g, '#fff', 0, 0, 32, 12); glass(g, 5, 3.4, 6, 4, false); R(g, '#9a9a9a', 24, 0, 0.6, 12); R(g, '#d6d6d6', 0, 11.2, 32, 0.8);
    }),
    medianera: fac(32, g => {
      R(g, '#f0f0f0', 0, 0, 32, 12); const r = lcg(7);
      for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.35)'; g.fillRect(r() * 32, r() * 12, 1 + r() * 4, 0.6 + r()); }
    }),
  };
  for (const k in FAC) FAC[k].m = k === 'medianera' ? null : maskOf(FAC[k].w, 12, FAC[k].fn);
  const ROOFTEX = {
    chapa: hd(16, 16, g => { R(g, '#fff', 0, 0, 16, 16); for (let x = 0; x < 16; x += 1.6) { R(g, '#cdcdcd', x, 0, 0.5, 16); R(g, '#e8e8e8', x + 0.5, 0, 0.3, 16); } R(g, '#bdbdbd', 0, 7.9, 16, 0.25); }),
    teja: hd(16, 16, g => {
      R(g, '#fff', 0, 0, 16, 16);
      for (let k = 0; k < 6; k++) { const y = k * 16 / 6; R(g, '#b4b4b4', 0, y + 2.2, 16, 0.47); R(g, '#f2f2f2', 0, y, 16, 0.4);
        for (let x = (k % 2) * 1; x < 16; x += 2) R(g, '#d4d4d4', x, y + 0.4, 0.3, 1.8); }
    }),
    losa: hd(16, 16, g => { R(g, '#fff', 0, 0, 16, 16); const r = lcg(3); for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.6 ? 'rgba(0,0,0,.06)' : 'rgba(0,0,0,.03)'; g.fillRect(r() * 16, r() * 16, 0.6 + r() * 1.6, 0.6 + r() * 1.6); } }),
    membrana: hd(16, 16, g => { R(g, '#fff', 0, 0, 16, 16); R(g, '#dedede', 15.7, 0, 0.3, 16); R(g, '#e6e6e6', 0, 7.85, 16, 0.3); }),
  };
  const DECK = hd(64, 32, g => { // calzada con doble línea amarilla, banquina y vereda peatonal de cada lado
    R(g, '#6c6d73', 0, 0, 64, 32); const r = lcg(11);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * 64, r() * 32, 0.5 + r() * 2.4, 0.5 + r() * 2.4); }
    for (const x of [15.5, 25, 38, 47]) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, 0, 3, 32); } // huellas
    for (const x of [0, 56.5]) { R(g, '#b9b6ad', x, 0, 7.5, 32); for (let y = 0; y < 32; y += 4) R(g, '#9d9a92', x, y, 7.5, 0.25); }
    R(g, '#ececec', 9.4, 0, 0.7, 32); R(g, '#ececec', 53.9, 0, 0.7, 32);
    R(g, '#e6bc34', 31, 0, 0.6, 32); R(g, '#e6bc34', 32.5, 0, 0.6, 32); R(g, 'rgba(0,0,0,.35)', 0, 0, 64, 0.35);
  }, 6);
  const rep = c => { const t = nearest(new T.CanvasTexture(c)); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const smooth = c => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter;
    if (GL2) { t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); } else { t.minFilter = T.LinearFilter; t.generateMipmaps = false; }
    return t; };
  // "ventana" hacia el jugador: lo que queda entre la cámara y él (paredes y techos del lado de la cámara) se cala con un tramado
  // lit = { w, m }: la textura tiene un emissiveMap con las ventanas; de noche se prende cada módulo (m unidades de ancho,
  // de las w que mide la textura) según un azar que depende del edificio (aSem, un entero que sale de su color), el módulo y el piso.
  // El azar parte siempre de enteros: con el color interpolado, el redondeo cambiaba de un píxel a otro y la ventana titilaba.
  // pbr = [receta, #define propios] de pbr.js, en lugar del relieve de calidad.js
  function seeThrough(m, lit, pbr) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uPly = U_PLY; sh.uniforms.uAtras = U_ATRAS;
      sh.vertexShader = 'varying vec3 vSeeW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSeeW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      if (lit) sh.vertexShader = 'attribute float aSem;\nvarying float vSem;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSem = aSem;');
      sh.fragmentShader = (lit ? 'varying float vSem;\n' : '') + 'uniform vec3 uPly;\nuniform vec2 uAtras;\nvarying vec3 vSeeW;\n' + sh.fragmentShader.replace('void main() {', `void main() {
        if (vSeeW.z > uPly.z + 5.0 && dot(vSeeW.xy - uPly.xy, uAtras) > 2.0) {
          vec3 rd = vSeeW - cameraPosition; float tt = (uPly.z + 5.0 - cameraPosition.z) / rd.z;
          vec2 hit = cameraPosition.xy + rd.xy * tt - uPly.xy; float dp = length(vec2(dot(hit, vec2(uAtras.y, -uAtras.x)), dot(hit, uAtras) * 0.8));
          if (dp < 30.0) { float k = 1.0 - smoothstep(15.0, 30.0, dp);
            if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < k * 0.9) discard; } }`);
      if (lit) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_EMISSIVEMAP
        { float sem = floor(vSem + 0.5);
          vec2 cell = floor(vec2(vUv.x * ${(lit.w / lit.m).toFixed(1)}, vUv.y));
          vec3 p3 = fract(vec3(cell.x + sem, cell.y + sem * 3.0, cell.x + sem) * 0.1031); p3 += dot(p3, p3.yzx + 33.33);
          float hh = fract((p3.x + p3.y) * p3.z), bias = fract(sem * 0.61803);
          totalEmissiveRadiance *= step(0.3 + 0.45 * bias, hh); }
        #endif`);
      if (pbr) PB.sombreador(sh, pbr[0], pbr[1]); else CAL.material(sh, 'pared', 'vSeeW', !!lit);
    };
    m.customProgramCacheKey = () => 'see' + (lit ? 'L' + lit.w + '_' + lit.m : '') + (pbr ? pbr.join() : ''); return m;
  }
  // material de fachada con ventanas que se prenden de noche (setDay le sube emissiveIntensity)
  const NIGHTMATS = [];
  function nightWin(m, mask, w, mod) {
    if (!mask) return seeThrough(m);
    m.emissiveMap = smooth(mask); m.emissive.setRGB(1, 0.84, 0.58); m.emissiveIntensity = nightK * 1.25; NIGHTMATS.push(m);
    return seeThrough(m, m.userData.lit = { w, m: mod });
  }
  const mats = {};
  const facMat = k => mats[k] || (mats[k] = nightWin(new T.MeshLambertMaterial({ map: smooth(FAC[k].c), vertexColors: true, side: T.DoubleSide }), FAC[k].m, FAC[k].w, FACMOD[k] || 16));
  const roofMat = k => mats['r_' + k] || (mats['r_' + k] = seeThrough(new T.MeshLambertMaterial({ map: smooth(ROOFTEX[k]), vertexColors: true, side: T.DoubleSide })));
  const plainMat = seeThrough(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  // material de cada malla de una manzana: el común, o el PBR si está prendido
  const matBase = k => k === 'plain' ? plainMat : k.startsWith('r_') ? roofMat(k.slice(2)) : k.startsWith('lm_') ? lmMat(k.slice(3)) : facMat(k);
  function matDe(k) {
    const b = matBase(k); if (!PB || !PZ.activo) return b; if (mats['p|' + k]) return mats['p|' + k];
    const o = { vertexColors: true }; if (b.map) o.map = b.map; if (b.emissiveMap) Object.assign(o, { emissiveMap: b.emissiveMap, emissive: b.emissive.clone(), emissiveIntensity: b.emissiveIntensity });
    const m = mats['p|' + k] = PB.nuevo(o, k), lit = b.userData.lit || null, f = FAC[k] ? [FAC[k].w, 12] : [48, 24]; if (b.emissiveMap) NIGHTMATS.push(m);
    return seeThrough(m, lit, k === 'plain' ? ['liso', ''] : k.startsWith('r_') ? ['techo', '#define PTECHO ' + (PB.FICHA_TECHO[k.slice(2)] || 3)] : ['pared', `#define PANCHO ${f[0]}.0\n#define PALTO ${f[1]}.0` + (k === 'comercio' ? '\n#define PCOMERCIO' : '')]);
  }
  function pisoDe(c) {
    if (!PB || !PZ.activo) return CAL.piso(new T.MeshLambertMaterial({ map: c.tex }));
    const m = CAL.piso(PB.nuevo({ map: c.tex, side: T.FrontSide }, 'piso')), antes = m.onBeforeCompile; m.onBeforeCompile = sh => { antes(sh); PB.sombreador(sh, 'piso'); }; m.customProgramCacheKey = () => 'pbrpiso'; return m;
  }
  function usarPBR(si) { // cambia de un dibujado al otro sin rearmar la ciudad
    if (!PZ || PZ.activo === si) return; PZ.activo = si; if (si) { PB = PB || PZ.crear(renderer, CAL); PB.ambiente(nightK); }
    for (const b of blocks.values()) for (const o of b.group.children) if (o.userData.k) o.material = matDe(o.userData.k);
    for (const c of G.chunks.values()) if (c.mesh) { PB.soltar(c.mesh.material); c.mesh.material.dispose(); c.mesh.material = pisoDe(c); }
  }
  const deckMat = new T.MeshLambertMaterial({ map: smooth(DECK), side: T.DoubleSide });
  const lineMat = new T.LineBasicMaterial({ vertexColors: true });
  const groundShadowMat = new T.MeshBasicMaterial({ color: 0x0a0018, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide });

  // ------------------------------------------------------------ geometría
  const Geo = () => ({ pos: [], uv: [], col: [] });
  function pv(g, x, y, z, u, v, c) { g.pos.push(x, -y, z); g.uv.push(u, v); g.col.push(c[0], c[1], c[2]); }
  function quad(g, ax, ay, bx, by, z0, z1, u0, u1, v0, v1, c) {
    pv(g, ax, ay, z0, u0, v0, c); pv(g, bx, by, z0, u1, v0, c); pv(g, bx, by, z1, u1, v1, c);
    pv(g, ax, ay, z0, u0, v0, c); pv(g, bx, by, z1, u1, v1, c); pv(g, ax, ay, z1, u0, v1, c);
  }
  // quad general por 4 esquinas 3D (para tableros y techos inclinados)
  function quad4(g, a, b, c, d, col, uv) {
    const U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    pv(g, a[0], a[1], a[2], U[0][0], U[0][1], col); pv(g, b[0], b[1], b[2], U[1][0], U[1][1], col); pv(g, c[0], c[1], c[2], U[2][0], U[2][1], col);
    pv(g, a[0], a[1], a[2], U[0][0], U[0][1], col); pv(g, c[0], c[1], c[2], U[2][0], U[2][1], col); pv(g, d[0], d[1], d[2], U[3][0], U[3][1], col);
  }
  // caja orientada: centro (cx,cy), eje (ux,uy), medio largo hl, medio ancho hw
  function obox(g, cx, cy, ux, uy, hl, hw, z0, z1, top, side) {
    const vx = -uy, vy = ux;
    const C = [[cx - ux * hl - vx * hw, cy - uy * hl - vy * hw], [cx + ux * hl - vx * hw, cy + uy * hl - vy * hw],
               [cx + ux * hl + vx * hw, cy + uy * hl + vy * hw], [cx - ux * hl + vx * hw, cy - uy * hl + vy * hw]];
    const shades = [1, 0.82, 0.66, 0.9];
    for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; quad(g, a[0], a[1], b[0], b[1], z0, z1, 0, 0, 0, 0, mul(side, shades[i])); }
    quad4(g, [C[0][0], C[0][1], z1], [C[1][0], C[1][1], z1], [C[2][0], C[2][1], z1], [C[3][0], C[3][1], z1], top);
  }
  const box = (g, x, y, z, w, d, h, top, side) => obox(g, x + w / 2, y + d / 2, 1, 0, w / 2, d / 2, z, z + h, top, side);
  // Los triángulos sin superficie no tienen normal: en algunas placas dejan píxeles inválidos (NaN) que el bloom agranda
  // hasta hacer cuadros negros. Se sacan antes de armar la malla.
  function sinAplastados(g) {
    const p = g.pos; let n = 0;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) < 1e-5) continue;
      if (n !== i) for (const [l, m] of [[p, 9], [g.uv, 6], [g.col, 9]]) for (let k = 0, o = i / 9 * m, d = n / 9 * m; k < m; k++) l[d + k] = l[o + k];
      n += 9;
    }
    if (n < p.length) { p.length = n; g.uv.length = n / 9 * 6; g.col.length = n; }
  }
  function toMesh(g, mat) {
    sinAplastados(g);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(g.uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(g.col, 3));
    if (mat.emissiveMap) { // semilla del azar de las ventanas: la misma en las tres puntas de cada triángulo
      const c = g.col, sem = new Float32Array(c.length / 3);
      for (let i = 0; i < c.length; i += 9) { const k = 199.3 / Math.max(c[i], c[i + 1], c[i + 2], 0.01); sem.fill((Math.round(c[i] * k) * 7 + Math.round(c[i + 1] * k) * 157 + Math.round(c[i + 2] * k) * 313) % 1021, i / 3, i / 3 + 3); }
      geo.setAttribute('aSem', new T.BufferAttribute(sem, 1));
    }
    geo.computeVertexNormals(); // sin índices: normal plana por triángulo (look facetado)
    geo.computeBoundingSphere();
    const m = new T.Mesh(geo, mat); m.matrixAutoUpdate = false; m.updateMatrix();
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function toLines(l) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(l.pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(l.col, 3));
    geo.computeBoundingSphere();
    const m = new T.LineSegments(geo, lineMat); m.matrixAutoUpdate = false; m.updateMatrix(); return m;
  }

  // ------------------------------------------------------------ edificios
  const PAINT_CASA = ['#f6f1e4', '#f7dfa6', '#f4c690', '#f2a98c', '#bfe0f2', '#bfe6b8', '#f7c4cc', '#d9cdf2', '#f9ec9c', '#a8dccc', '#ffffff', '#f0b86a', '#8fc7e8', '#e88a7a'].map(rgb);
  const AWNING = ['#e23c3c', '#2a6ad8', '#2f9a55', '#f0a020', '#8a4ac8', '#1aa6b8'].map(rgb);
  const PAINT_DEPTO = ['#f0ece2', '#e2ddd2', '#d6e2ea', '#eedcc0', '#c9d2dc', '#e6d2c6', '#f2e8d0', '#cfe0d2'].map(rgb);
  const PAINT_MED = ['#c8c2b8', '#b8b2a8', '#d4c8b8', '#c4a088'].map(rgb);
  const BCENT = new Map();
  for (const bd of G.BLD) {
    const k = KEY(Math.floor((bd.minx + bd.maxx) / 2 / CPX), Math.floor((bd.miny + bd.maxy) / 2 / CPX));
    let l = BCENT.get(k); if (!l) BCENT.set(k, l = []); l.push(bd);
  }
  // ------------------------------------------------------------ edificios emblemáticos (fichas en landmarks.js)
  const LM = window.LANDMARKS || {};
  const MPX = FLOOR / 3; // píxeles por metro en altura (los pisos de 3 m miden FLOOR px)
  // un "piso" de fachada: 48 unidades de ancho (≈9 m) x 24 de alto. Se dibuja en alta con las mismas funciones que FAC
  // (glass, arch, pane); la misma función sirve para la máscara de ventanas de noche (MASKM)
  function lmDraw(spec) {
    return g => {
      const W2 = spec.wall, Tr = spec.trim, dark = '#2a3446';
      const gl = (x, y, w, h, cross) => glass(g, x, y, w, h, cross, Tr, true);
      R(g, W2, 0, 0, 48, 24);
      if (spec.style === 'lamas') { // lamas verticales grises con paños de vidrio (IOSCor)
        pane(g, 16, 0, 16, 24, '#2e4a6a'); R(g, '#5a7a9a', 16, 0, 16, 1); for (let x = 16; x < 32; x += 4) R(g, '#4a6a8a', x, 0, 0.8, 24);
        for (let x = 0; x < 48; x += 2) if (x < 16 || x >= 32) { R(g, Tr, x, 0, 1, 24); R(g, '#00000030', x + 1, 0, 1, 24); }
        R(g, '#00000020', 0, 23, 48, 1);
        return;
      }
      if (spec.style === 'canopy') { // techo de estación de servicio: blanco con franja de color
        R(g, '#f4f4f0', 0, 0, 48, 24); R(g, Tr, 0, 9, 48, 5); R(g, '#f0a020', 0, 7, 48, 2); R(g, '#00000018', 0, 22, 48, 2);
        return;
      }
      if (spec.style === 'balcones') { // torres: vidrio con losas y barandas blancas en cada piso
        pane(g, 0, 0, 48, 19, W2);
        for (let x = 0; x < 48; x += 8) R(g, '#ffffff30', x, 0, 0.8, 20);
        R(g, '#ffffff22', 0, 2, 48, 1);
        R(g, Tr, 0, 19, 48, 5); R(g, '#00000026', 0, 23, 48, 1);
        for (let x = 2; x < 48; x += 4) R(g, '#00000018', x, 20, 1, 3);
        return;
      }
      if (spec.style === 'castillo') { // ladrillo con fajas claras y ventanitas enrejadas (la vieja cárcel)
        for (let y = 0; y < 24; y += 3) { R(g, '#00000020', 0, y, 48, 0.8); for (let x = (y / 3 % 2) * 3; x < 48; x += 6) R(g, '#00000016', x, y, 0.8, 3); }
        R(g, Tr, 0, 0, 48, 3); R(g, Tr, 0, 20, 48, 2);
        for (let x = 0; x < 48; x += 4) R(g, '#00000030', x, 3, 2, 1);
        for (let x = 6; x < 48; x += 12) { R(g, Tr, x - 1, 8, 5, 9); pane(g, x, 9, 3, 7, '#2a2420'); R(g, Tr, x, 8, 3, 1); R(g, '#8a8070', x + 1, 9, 0.5, 7); }
        return;
      }
      if (spec.style === 'gotico') { // el portón de la vieja cárcel: ladrillo, fajas y ventanas altas en arco
        for (let y = 0; y < 24; y += 2) { R(g, '#00000018', 0, y, 48, 0.5); for (let x = (y / 2 % 2) * 2; x < 48; x += 4) R(g, '#00000012', x, y, 0.5, 2); }
        R(g, Tr, 0, 0, 48, 2.4); R(g, '#00000030', 0, 2.4, 48, 0.6); for (let x = 0; x < 48; x += 16) R(g, Tr, x - 0.8, 0, 1.6, 24);
        for (let x = 5; x < 48; x += 16) { R(g, Tr, x - 1.2, 6, 8.4, 14.6); arch(g, x, 7, 6, 13, Tr, true); R(g, Tr, x + 2.6, 7, 0.8, 13); }
        return;
      }
      if (spec.style === 'nacional') { // Escuela Nacional: pilastras, postigos verdes con frontón curvo y cornisa con ménsulas
        R(g, '#00000014', 0, 21, 48, 3); R(g, Tr, 0, 0, 48, 2.6); R(g, '#00000030', 0, 2.6, 48, 0.5); for (let x = 1; x < 48; x += 3) R(g, '#00000030', x, 1.4, 1, 1.2);
        for (let x = 0; x < 48; x += 16) { R(g, Tr, x - 1.4, 3, 2.8, 21); R(g, '#00000026', x + 1.4, 4, 0.4, 20); R(g, Tr, x - 2, 4, 4, 1.2); }
        for (let x = 4.6; x < 48; x += 16) { g.fillStyle = Tr; g.beginPath(); g.ellipse(x + 3.4, 8, 5, 2.6, 0, Math.PI, 0); g.fill(); g.fillStyle = '#00000022'; g.beginPath(); g.ellipse(x + 3.4, 8, 3.8, 1.6, 0, Math.PI, 0); g.fill(); R(g, Tr, x - 0.9, 9, 8.6, 12); pane(g, x, 10, 6.8, 10, '#2f4a3a'); for (let y = 10.6; y < 20; y += 1) R(g, '#4a6a54', x, y, 6.8, 0.35); R(g, '#1c3024', x + 3.2, 10, 0.4, 10); }
        return;
      }
      if (spec.style === 'pio') { // Casa Salesiana: revoque ocre liso, molduras más oscuras y ventanas chicas
        R(g, Tr, 0, 0, 48, 1.8); R(g, '#00000028', 0, 1.8, 48, 0.5); R(g, Tr, 0, 22.4, 48, 1.6);
        for (let x = 5; x < 48; x += 12) { R(g, Tr, x - 0.8, 6.4, 5.6, 11); pane(g, x, 7.2, 4, 9, '#3a2a22'); R(g, '#6a4a36', x + 1.8, 7.2, 0.5, 9); R(g, Tr, x - 1.2, 16.6, 6.4, 1); }
        return;
      }
      if (spec.style === 'lisa') { R(g, Tr, 0, 0, 48, 2); R(g, '#00000022', 0, 2, 48, 0.5); return; } // pared ciega: el frente va dibujado aparte
      if (spec.style === 'placas') { // placas lisas con junta, sin ventanas (shopping, súper, Centro de Convenciones)
        R(g, Tr, 0, 0, 48, 1.4); for (let x = 0; x < 48; x += 16) { R(g, x % 32 ? '#0000000c' : '#ffffff10', x, 1.4, 16, 23); R(g, '#00000026', x, 0, 0.35, 24); } for (const y of [8, 16]) R(g, '#00000022', 0, y, 48, 0.35);
        return;
      }
      if (spec.style === 'acanalada') { // chapa acanalada oscura
        for (let x = 0; x < 48; x += 2) R(g, '#00000030', x, 0, 0.8, 24); for (let x = 0; x < 48; x += 24) R(g, '#00000050', x, 0, 1, 24); R(g, Tr, 0, 0, 48, 1.4);
        return;
      }
      if (spec.style === 'perforado') { // blanco con ranuras chicas (el CIT de La Unidad)
        const r = lcg(19);
        for (let i = 0; i < 26; i++) pane(g, Math.floor(r() * 46), Math.floor(r() * 21), 1, 3, '#3a3e48');
        R(g, '#00000012', 0, 23, 48, 1);
        return;
      }
      if (spec.style === 'casita') { // casa blanca de barrio: ventana con persianas de madera y otra con rejas
        R(g, '#d8d4cc', 0, 21, 48, 3); R(g, '#00000010', 0, 0, 48, 1);
        R(g, '#e8e4dc', 5, 6, 14, 12); R(g, '#7a6048', 6, 7, 12, 10);
        for (let y = 8; y < 17; y += 2) R(g, '#5a4434', 6, y, 12, 0.8);
        R(g, '#4a382a', 11, 7, 1, 10); R(g, '#c8c4bc', 5, 17, 14, 1);
        R(g, '#e8e4dc', 29, 7, 11, 10); glass(g, 30, 8, 9, 8, false, '#e8e4dc', true);
        for (let x = 31; x < 39; x += 2) R(g, '#d8d8d8', x, 8, 0.7, 8);
        R(g, '#00000014', 22, 2, 2, 19);
        return;
      }
      if (spec.style === 'ladrillo') { // ladrillo visto con marcos claros
        for (let y = 0; y < 24; y += 3) { R(g, '#00000022', 0, y, 48, 0.8); for (let x = (y / 3 % 2) * 3; x < 48; x += 6) R(g, '#00000018', x, y, 0.8, 3); }
        R(g, Tr, 0, 0, 48, 2);
        for (let x = 4; x < 48; x += 16) { R(g, Tr, x - 2, 5, 12, 14); gl(x, 7, 8, 10, false); R(g, Tr, x + 3.5, 7, 1, 10); R(g, Tr, x - 3, 18, 14, 2); }
        return;
      }
      if (spec.style === 'moderno') { // ventanas corridas horizontales
        R(g, Tr, 0, 0, 48, 2);
        pane(g, 0, 7, 48, 9, '#2c3a50'); R(g, '#5a7898', 0, 7, 48, 0.8);
        for (let x = 0; x < 48; x += 8) R(g, Tr, x, 7, 0.8, 9);
        R(g, Tr, 0, 16, 48, 2);
        return;
      }
      if (spec.style === 'vidrio') { // muro cortina
        pane(g, 0, 0, 48, 24, '#3a5878');
        for (let x = 0; x < 48; x += 6) R(g, '#7aa0c0', x, 0, 0.8, 24);
        R(g, '#a8c4dc', 0, 0, 48, 0.8); R(g, '#24364c', 0, 20, 48, 4);
        if (!MASKM) { R(g, '#7aa0c0', 3, 3, 2, 2); R(g, '#7aa0c0', 27, 9, 2, 2); }
        return;
      }
      if (spec.style === 'paneles') { // paneles de hormigón y ventanas chicas
        for (let x = 0; x < 48; x += 12) { R(g, x % 24 ? '#00000014' : '#ffffff18', x, 0, 12, 24); R(g, '#00000030', x, 0, 0.8, 24); }
        R(g, '#00000030', 0, 12, 48, 0.8);
        for (let x = 3; x < 48; x += 12) gl(x, 15, 6, 5, false);
        return;
      }
      if (spec.style === 'colonial') { // paredes blancas, ventanas con dintel de ladrillo
        R(g, '#9a948c', 0, 21, 48, 3);
        for (let x = 5; x < 48; x += 16) { R(g, Tr, x - 2, 4, 10, 2); gl(x, 7, 6, 9, false); R(g, '#e0e0e0', x + 2.6, 7, 0.8, 9); R(g, '#e0e0e0', x, 11, 6, 0.8); }
        return;
      }
      if (spec.style === 'escuela') {
        R(g, Tr, 0, 0, 48, 2); R(g, Tr, 0, 21, 48, 1);
        for (let x = 4; x < 48; x += 12) { R(g, Tr, x - 1, 5, 8, 13); gl(x, 6, 6, 11, false); R(g, Tr, x + 2.6, 6, 0.8, 11); R(g, Tr, x, 11, 6, 0.8); }
        return;
      }
      // pilastras y cornisa
      for (let x = 0; x < 48; x += 16) R(g, Tr, x, 0, 2, 24);
      R(g, Tr, 0, 0, 48, 3); R(g, Tr, 0, 22, 48, 2);
      for (let x = 0; x < 48; x += 4) R(g, '#00000018', x, 3, 2, 1);
      R(g, '#00000022', 0, 3, 48, 0.7); // sombra bajo la cornisa
      if (spec.style === 'iglesia') { // ventanales altos en arco
        for (let x = 6; x < 48; x += 16) { R(g, Tr, x - 1, 6, 6, 15); arch(g, x, 7.5, 4, 12.5, Tr, true); }
      } else if (spec.style === 'teatro') { // ventanas con balconcito
        for (let x = 5; x < 48; x += 16) {
          R(g, Tr, x - 1, 4, 8, 13); gl(x, 6, 6, 9, false); R(g, Tr, x + 2.6, 6, 0.8, 9);
          R(g, Tr, x - 2, 15, 10, 1); for (let k = x - 2; k < x + 8; k += 2) R(g, Tr, k, 16, 1, 3); R(g, Tr, x - 2, 19, 10, 1);
        }
      } else { // clasico: ventanas en arco con marco
        for (let x = 5; x < 48; x += 16) { R(g, Tr, x - 1, 5, 8, 15); arch(g, x, 6, 6, 13.5, Tr, true); }
      }
    };
  }
  const lmFacade = spec => hd(48, 24, lmDraw(spec), 8);
  const lmMats = {};
  // ancho del módulo que se prende entero: el primero que no parte ninguna ventana (hay fachadas con ventanas cada 16, 12 o 24)
  const moduloDe = m => {
    const d = m.getContext('2d').getImageData(0, 0, m.width, m.height).data, e = m.width / 48;
    const luz = x => { for (let y = 0; y < m.height; y++) if (d[4 * (y * m.width + x)] > 90) return true; return false; };
    return [16, 12, 24].find(w => { for (let x = w; x < 48; x += w) if (luz(x * e - 1) && luz(x * e)) return false; return true; }) || 48;
  };
  const lmMat = name => {
    if (lmMats[name]) return lmMats[name];
    const mask = LM[name].style === 'canopy' ? null : maskOf(48, 24, lmDraw(LM[name]));
    return lmMats[name] = nightWin(new T.MeshLambertMaterial({ map: smooth(lmFacade(LM[name])), vertexColors: true, side: T.DoubleSide }), mask, 48, mask ? moduloDe(mask) : 16);
  };
  function obbOf(bd) { // rectángulo orientado mínimo que contiene al edificio
    const p = bd.pts, n = bd.n; let best = null;
    for (let k = 0, j = n - 1; k < n; j = k++) {
      const dx = p[2 * k] - p[2 * j], dy = p[2 * k + 1] - p[2 * j + 1], l = Math.hypot(dx, dy); if (l < 1) continue;
      const ux = dx / l, uy = dy / l, vx = -uy, vy = ux;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (let i = 0; i < n; i++) { const a = p[2 * i] * ux + p[2 * i + 1] * uy, b = p[2 * i] * vx + p[2 * i + 1] * vy; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
      const area = (a1 - a0) * (b1 - b0);
      if (!best || area < best.area) {
        const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
        best = { area, cx: ux * ca + vx * cb, cy: uy * ca + vy * cb, ax: ux, ay: uy, bx: vx, by: vy, la: (a1 - a0) / 2, lb: (b1 - b0) / 2 };
      }
    }
    if (best.lb > best.la) best = { ...best, ax: best.bx, ay: best.by, bx: -best.ax, by: -best.ay, la: best.lb, lb: best.la };
    return best;
  }
  const tri3 = (g, a, b, c, col) => { pv(g, a[0], a[1], a[2], 0, 0, col); pv(g, b[0], b[1], b[2], 0, 0, col); pv(g, c[0], c[1], c[2], 0, 0, col); };
  function pyramid(g, cx, cy, ux, uy, hw, z0, z1, col) {
    const vx = -uy, vy = ux, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + ux * a * hw + vx * b * hw, cy + uy * a * hw + vy * b * hw, z0]);
    const top = [cx, cy, z1], sh = [1, 0.8, 0.62, 0.9];
    for (let i = 0; i < 4; i++) tri3(g, C[i], C[(i + 1) % 4], top, mul(col, sh[i]));
  }
  function dome(g, cx, cy, ux, uy, r, z0, h, col) { // cúpula escalonada (se ve bien en pixel art)
    for (let k = 0; k < 5; k++) {
      const rr = Math.max(1, r * Math.cos(k / 5 * Math.PI / 2));
      obox(g, cx, cy, ux, uy, rr, rr, z0 + h * k / 5, z0 + h * (k + 1) / 5, mul(col, 1.05), mul(col, 0.85));
    }
    obox(g, cx, cy, ux, uy, 1, 1, z0 + h, z0 + h + 6, [0.85, 0.85, 0.8], [0.6, 0.6, 0.58]); // linterna y cruz
  }
  // techo de tejas para plantas con alas y patios: la altura en cada punto sale de la distancia al borde
  function techoAlas(bd, h, rise, rc, g) {
    const p = bd.pts, n = bd.n, D = 7, U = 1 / 16, cerca = (x, y) => { // [distancia, punto más próximo, lado]
      let b = null; for (let k = 0, j = n - 1; k < n; j = k++) { const ax = p[2 * j], ay = p[2 * j + 1], ux = p[2 * k] - ax, uy = p[2 * k + 1] - ay, L = ux * ux + uy * uy || 1, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / L)), qx = ax + ux * t, qy = ay + uy * t, d = Math.hypot(x - qx, y - qy); if (!b || d < b[0]) b = [d, qx, qy, ux / Math.sqrt(L), uy / Math.sqrt(L)]; } return b; };
    const nx = Math.ceil((bd.maxx - bd.minx) / D) + 1, ny = Math.ceil((bd.maxy - bd.miny) / D) + 1, V = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = bd.minx + (i - 0.5) * D, y = bd.miny + (j - 0.5) * D, c = cerca(x, y), dentro = G.rectInside(bd, x, y, 0, 0); V.push(dentro ? [x, y, h + Math.min(rise, c[0] * 0.55), 1] : [c[1], c[2], h, 0]); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [V[j * (nx + 1) + i], V[j * (nx + 1) + i + 1], V[(j + 1) * (nx + 1) + i + 1], V[(j + 1) * (nx + 1) + i]]; if (!(q[0][3] || q[1][3] || q[2][3] || q[3][3])) continue;
      const e = cerca((q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4), mx = (q[0][0] + q[2][0]) / 2 - e[1], my = (q[0][1] + q[2][1]) / 2 - e[2], l = Math.hypot(mx, my) || 1;
      const c = mul(rc, 0.9 - 0.12 * (mx * 0.6 + my * 0.8) / l * -1), uv = q.map(v => [(v[0] * e[3] + v[1] * e[4]) * U, Math.abs((v[0] - e[1]) * -e[4] + (v[1] - e[2]) * e[3]) * U]);
      quad4(g, q[0], q[1], q[2], q[3], c, uv);
    }
  }
  const STREETISH = t => !(t === TT.BLOCK || t === TT.OSMB || t === TT.YARD);
  function buildLandmark(bd, name, getG, lines) {
    const spec = LM[name], p = bd.pts, n = bd.n, h = spec.height * MPX, st = spec.storey * MPX;
    const wall = rgb(spec.wall), trim = rgb(spec.trim), rc = rgb(spec.roof.color), fac = getG('lm_' + name);
    const o = obbOf(bd), plain = getG('plain'), z0 = (spec.base || 0) * MPX;
    // techo inclinado a lo largo del eje largo (la torre "vela"): alto en el extremo sur, más bajo en el otro
    const sgnA = (o.ay > 0.05 || (Math.abs(o.ay) <= 0.05 && o.ax > 0)) ? 1 : -1;
    let zTop = spec.slopeTop ? (x, y) => h * (spec.slopeTop + (1 - spec.slopeTop) * ((((x - o.cx) * o.ax + (y - o.cy) * o.ay) * sgnA / o.la) + 1) / 2) : () => h;
    // tribuna: la pendiente baja hacia la cancha más cercana (f = 0 junto al campo, 1 en la pared de atrás)
    let trib = null;
    if (spec.tribuna) {
      let pc = [o.cx, o.cy], bestD = Infinity;
      if (spec.tribuna.hacia) { pc = spec.tribuna.hacia.map(v => (v + 0.5) * TS); bestD = 0; } // punto fijado en la ficha
      for (const q of G.PROPS.pitches || []) {
        const x = ((q[0] + q[2] + q[4] + q[6]) / 4 + 0.5) * TS, y = ((q[1] + q[3] + q[5] + q[7]) / 4 + 0.5) * TS, d = Math.hypot(x - o.cx, y - o.cy);
        if (d < bestD) { bestD = d; pc = [x, y]; }
      }
      const dx = pc[0] - o.cx, dy = pc[1] - o.cy, da = dx * o.ax + dy * o.ay, db = dx * o.bx + dy * o.by, useA = Math.abs(da) > Math.abs(db);
      trib = { ux: useA ? o.ax : o.bx, uy: useA ? o.ay : o.by, L: useA ? o.la : o.lb, sg: Math.sign(useA ? da : db) || 1,
               vx: useA ? o.bx : o.ax, vy: useA ? o.by : o.ay, M: useA ? o.lb : o.la };
      const low = spec.tribuna.low ?? 0.15;
      trib.f = (x, y) => Math.min(1, Math.max(0, (1 - ((x - o.cx) * trib.ux + (y - o.cy) * trib.uy) * trib.sg / trib.L) / 2));
      trib.at = (f, m) => [o.cx + trib.ux * trib.sg * trib.L * (1 - 2 * f) + trib.vx * m, o.cy + trib.uy * trib.sg * trib.L * (1 - 2 * f) + trib.vy * m];
      trib.z = f => h * (low + (1 - low) * f);
      zTop = (x, y) => trib.z(trib.f(x, y));
    }
    for (let k = 0, j = n - 1; k < n; j = k++) {
      const ax = p[2 * j], ay = p[2 * j + 1], bx = p[2 * k], by = p[2 * k + 1], len = Math.hypot(bx - ax, by - ay); if (len < 1) continue;
      const nxo = (by - ay) / len * bd.sign, nyo = -(bx - ax) / len * bd.sign;
      const light = (0.74 + 0.26 * Math.max(0, -(nxo * 0.6 + nyo * 0.8))) * (spec.luz || 1), za = zTop(ax, ay), zb = zTop(bx, by);
      quad4(spec.testero && Math.abs(nxo * o.ax + nyo * o.ay) > 0.7 ? getG('lm_' + spec.testero) : fac, // testero: ficha aparte para los dos lados cortos
         [ax, ay, z0], [bx, by, z0], [bx, by, zb], [ax, ay, za], [light, light, light], [[0, 0], [len / 48, 0], [len / 48, (zb - z0) / st], [0, (za - z0) / st]]);
      if (z0 > 0) quad4(plain, [ax, ay, z0], [bx, by, z0], [bx, by, z0 + 1], [ax, ay, z0 + 1], mul(wall, 0.5)); // canto inferior
    }
    // los faldones usan la textura de las casas y sobresalen como alero; sin roof.tex, los rojizos son de teja y el resto de chapa
    const tex = spec.roof.tex || (rc[0] > rc[2] * 1.45 ? 'teja' : 'chapa'), techo = getG('r_' + tex), ale = 2.6;
    const alero = (sa, sb) => [o.cx + o.ax * (o.la + ale * 0.4) * sa + o.bx * (o.lb + ale) * sb, o.cy + o.ay * (o.la + ale * 0.4) * sa + o.by * (o.lb + ale) * sb, h - ale * 0.25];
    let area = 0; for (let k = 0, j = n - 1; k < n; j = k++) area += p[2 * j] * p[2 * k + 1] - p[2 * k] * p[2 * j + 1];
    if (spec.roof.shape === 'hip' && Math.abs(area) / 2 < o.la * o.lb * 3.4) techoAlas(bd, h, spec.roof.rise || 14, rc, techo);
    else if (spec.roof.shape === 'gable') { // techo a dos aguas sobre el rectángulo, con el triángulo del frente
      const rh = Math.min(o.lb * 0.7, spec.roof.rise || 22), C = (sa, sb, z) => [o.cx + o.ax * o.la * sa + o.bx * o.lb * sb, o.cy + o.ay * o.la * sa + o.by * o.lb * sb, z];
      const R0 = [o.cx - o.ax * o.la, o.cy - o.ay * o.la, h + rh], R1 = [o.cx + o.ax * o.la, o.cy + o.ay * o.la, h + rh];
      const sl = Math.hypot(o.lb, rh) / 16, U = o.la / 16, uv = [[-U, 0], [U, 0], [U, sl], [-U, sl]];
      quad4(techo, alero(-1, -1), alero(1, -1), R1, R0, mul(rc, 1.02), uv);
      quad4(techo, alero(1, 1), alero(-1, 1), R0, R1, mul(rc, 0.84), uv);
      tri3(plain, C(-1, -1, h), C(-1, 1, h), R0, mul(trim, 0.9));
      tri3(plain, C(1, 1, h), C(1, -1, h), R1, mul(trim, 0.8));
      const oc = mul(rc, 0.5); lines.pos.push(R0[0], -R0[1], R0[2] + 0.3, R1[0], -R1[1], R1[2] + 0.3); lines.col.push(...oc, ...oc);
    } else if (spec.roof.shape === 'hip') { // cuatro aguas (tejas, pizarra)
      const rh = Math.min(o.lb * 0.75, spec.roof.rise || 22), r0 = Math.max(0, o.la - o.lb);
      const C = (sa, sb) => [o.cx + o.ax * o.la * sa + o.bx * o.lb * sb, o.cy + o.ay * o.la * sa + o.by * o.lb * sb, h];
      const R0 = [o.cx - o.ax * r0, o.cy - o.ay * r0, h + rh], R1 = [o.cx + o.ax * r0, o.cy + o.ay * r0, h + rh];
      const sl = Math.hypot(o.lb, rh) / 16, U = o.la / 16, V = o.lb / 16, u0 = r0 / 16, uv = [[-U, 0], [U, 0], [u0, sl], [-u0, sl]];
      quad4(techo, alero(-1, -1), alero(1, -1), R1, R0, mul(rc, 1), uv);
      quad4(techo, alero(1, 1), alero(-1, 1), R0, R1, mul(rc, 0.84), uv);
      const cul = (a, b, c, col) => { pv(techo, a[0], a[1], a[2], -V, 0, col); pv(techo, b[0], b[1], b[2], V, 0, col); pv(techo, c[0], c[1], c[2], 0, sl, col); };
      cul(alero(-1, 1), alero(-1, -1), R0, mul(rc, 0.92)); cul(alero(1, -1), alero(1, 1), R1, mul(rc, 0.78));
      const oc = mul(rc, 0.5);
      for (const [a, b] of [[R0, R1], [C(-1, -1), R0], [C(-1, 1), R0], [C(1, -1), R1], [C(1, 1), R1]]) { lines.pos.push(a[0], -a[1], a[2] + 0.3, b[0], -b[1], b[2] + 0.3); lines.col.push(...oc, ...oc); }
    } else if (spec.roof.shape === 'vault') { // bóveda de chapa (estadios, mercados)
      const rv = Math.min(o.lb * 0.8, spec.roof.rise || 30), N = 8, P = [];
      for (let k = 0; k <= N; k++) { const t = Math.PI * k / N; P.push([-Math.cos(t) * o.lb, h + Math.sin(t) * rv]); }
      for (let k = 0; k < N; k++) {
        const [b0, z0] = P[k], [b1, z1] = P[k + 1], sh = 0.7 + 0.3 * Math.max(0, Math.cos(Math.PI * (k + 0.5) / N) * -1 + 0.5);
        const A = s2 => [o.cx + o.ax * o.la * s2 + o.bx * b0, o.cy + o.ay * o.la * s2 + o.by * b0, z0];
        const B = s2 => [o.cx + o.ax * o.la * s2 + o.bx * b1, o.cy + o.ay * o.la * s2 + o.by * b1, z1];
        quad4(plain, A(-1), A(1), B(1), B(-1), mul(rc, Math.min(1.05, sh)));
        for (const s2 of [-1, 1]) tri3(plain, [o.cx + o.ax * o.la * s2, o.cy + o.ay * o.la * s2, h], A(s2), B(s2), mul(trim, s2 > 0 ? 0.8 : 0.95));
        if (k % 2 === 0) { const oc = mul(rc, 0.6), a = A(-1), b = A(1); lines.pos.push(a[0], -a[1], a[2] + 0.3, b[0], -b[1], b[2] + 0.3); lines.col.push(...oc, ...oc); }
      }
    } else { // techo plano con balaustrada
      const contour = []; for (let k = 0; k < n; k++) contour.push(new T.Vector2(p[2 * k], p[2 * k + 1]));
      // patios: huecos en el techo, con sus paredes y el piso; en unidades del rectángulo orientado (-1..1): [centro a, centro b, medio largo, medio ancho]
      const patios = (spec.patios || []).map(([a, b, w, d]) => [[a - w, b - d], [a + w, b - d], [a + w, b + d], [a - w, b + d]].map(([u, v]) => [o.cx + o.ax * o.la * u + o.bx * o.lb * v, o.cy + o.ay * o.la * u + o.by * o.lb * v]));
      const huecos = patios.map(q => q.map(([x, y]) => new T.Vector2(x, y))), todos = contour.concat(...huecos), liso = !spec.tribuna, cub = liso ? getG('r_' + (spec.roof.tex || 'membrana')) : plain;
      let faces = []; try { faces = T.ShapeUtils.triangulateShape(contour, huecos); } catch (e) { /* forma rara */ }
      for (const f of faces) for (const i of f) { const { x, y } = todos[i]; pv(cub, x, y, zTop(x, y), (x * o.ax + y * o.ay) / 32, (x * o.bx + y * o.by) / 32, rc); }
      for (const q of patios) {
        quad4(plain, [...q[0], 0.6], [...q[1], 0.6], [...q[2], 0.6], [...q[3], 0.6], rgb(spec.patioColor || '#8a9a5a'));
        for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, luz = 0.72 + 0.14 * k % 0.3; quad4(fac, [...a, 0], [...b, 0], [...b, h], [...a, h], [luz, luz, luz], [[0, 0], [l / 48, 0], [l / 48, h / st], [0, h / st]]); obox(plain, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ux, uy, l / 2, 1.2, h, h + 3, mul(trim, 0.92), mul(trim, 0.7)); }
      }
      if (spec.parapet && !spec.slopeTop) {
        const pc = rgb(spec.parapet);
        for (let k = 0, j = n - 1; k < n; j = k++) { // balaustrada con grosor: desde arriba se lee como un borde claro
          const ax = p[2 * j], ay = p[2 * j + 1], bx = p[2 * k], by = p[2 * k + 1], l = Math.hypot(bx - ax, by - ay); if (l < 1) continue;
          const ux = (bx - ax) / l, uy = (by - ay) / l, nxo = uy * bd.sign, nyo = -ux * bd.sign;
          obox(plain, (ax + bx) / 2 - nxo * 2, (ay + by) / 2 - nyo * 2, ux, uy, l / 2 + 2, 2, h, h + 5, pc, mul(pc, 0.78));
          if (!/vidrio|moderno|paneles|balcones|lamas|perforado/.test(spec.style || '')) for (let d = 4; d < l - 2; d += 6) obox(plain, ax + ux * d - nxo * 2, ay + uy * d - nyo * 2, ux, uy, 0.6, 2.2, h + 5, h + 6, mul(pc, 0.7), mul(pc, 0.6));
        }
      }
    }
    if (trib) { // gradas: escalones con butacas en bloques de colores, borde blanco atrás y (opcional) cabina de prensa
      const T2 = spec.tribuna, HPM = TS / (G.MD.tileMeters || 2.25), cols = (T2.seats || ['#c8302a', '#2a4aa8']).map(rgb);
      const back = T2.back ?? 0.08, f0 = 0.03, rows = Math.max(3, Math.round(2 * trib.L * (1 - back - f0) / (0.9 * HPM))), df = (1 - back - f0) / rows;
      const blk = (T2.block || 7) * HPM, M = trib.M - 1.2 * HPM, nb = Math.max(1, Math.round(2 * M / blk));
      for (let r = 0; r < rows; r++) {
        const fa = f0 + r * df, fb = fa + df, za = trib.z(fa), zb = trib.z(fb) + 0.3;
        for (let k = 0; k < nb; k++) {
          const m0 = -M + 2 * M * k / nb + (k ? 0.6 : 0), m1 = -M + 2 * M * (k + 1) / nb, c = mul(cols[(k + (T2.stagger && r >= rows / 2 ? 1 : 0)) % cols.length], r % 2 ? 0.9 : 1);
          const A = trib.at(fa, m0), B = trib.at(fa, m1), C2 = trib.at(fb, m1), D = trib.at(fb, m0);
          quad4(plain, [A[0], A[1], zb], [B[0], B[1], zb], [C2[0], C2[1], zb], [D[0], D[1], zb], c);
          quad4(plain, [A[0], A[1], za], [B[0], B[1], za], [B[0], B[1], zb], [A[0], A[1], zb], mul(c, 0.6));
        }
      }
      const rim = rgb(T2.rim || '#f2f2ec'), [bx, by] = trib.at(1 - back / 2, 0);
      obox(plain, bx, by, trib.vx, trib.vy, trib.M, trib.L * back, h, h + 1.6 * MPX, rim, mul(rim, 0.8));
      if (T2.press) { // cabina de prensa en el medio, arriba de todo
        const [qx, qy] = trib.at(0.9, 0);
        obox(plain, qx, qy, trib.vx, trib.vy, 6 * HPM, 2.6 * HPM, h, h + 3 * MPX, rim, [0.22, 0.28, 0.36]);
        obox(plain, qx, qy, trib.vx, trib.vy, 6.6 * HPM, 3 * HPM, h + 3 * MPX, h + 3.8 * MPX, rim, mul(rim, 0.8));
      }
    }
    // cuerpos: volúmenes sobre el techo (o pegados a la nave): { a, b, la, lb (en -1..1), de, z (metros), techo: 'plano' | 'aguas' | 'boveda', color, tex, pared }
    for (const c of spec.cuerpos || []) {
      const alo = c.la * o.la >= c.lb * o.lb, x = o.cx + o.ax * o.la * c.a + o.bx * o.lb * c.b, y = o.cy + o.ay * o.la * c.a + o.by * o.lb * c.b, [ux, uy] = alo ? [o.ax, o.ay] : [o.bx, o.by], A2 = alo ? c.la * o.la : c.lb * o.lb, B2 = alo ? c.lb * o.lb : c.la * o.la;
      const zb = (c.de ?? spec.height) * MPX, zt = c.z * MPX, col = rgb(c.color || spec.roof.color), par = rgb(c.pared || spec.wall), e = (s, t, z) => [x + ux * s - uy * t, y + uy * s + ux * t, z];
      obox(plain, x, y, ux, uy, A2, B2, zb, zt, c.techo ? par : col, mul(par, 0.88)); obox(plain, x, y, ux, uy, A2 + 0.8, B2 + 0.8, zt - 1.6, zt, trim, mul(trim, 0.85));
      if (!c.techo || c.techo === 'plano') { obox(plain, x, y, ux, uy, A2 - 1.4, B2 - 1.4, zt, zt + 0.4, col, col); continue; }
      const rh = c.sube ? c.sube * MPX : B2 * 0.5, g2 = getG('r_' + (c.tex || (col[0] > col[2] * 1.45 ? 'teja' : 'chapa'))), N = c.techo === 'boveda' ? 8 : 2, pt = k => N === 2 ? [-B2 - 1.6 + (B2 + 1.6) * k, k === 1 ? rh : 0] : [-Math.cos(Math.PI * k / N) * (B2 + 1), Math.sin(Math.PI * k / N) * rh];
      for (let k = 0; k < N; k++) { const [t0, h0] = pt(k), [t1, h1] = pt(k + 1), l = Math.hypot(t1 - t0, h1 - h0) / 16, norte = (ux * (t0 + t1)) < 0 ? 1 : 0.84; quad4(g2, e(-A2 - 1, t0, zt + h0), e(A2 + 1, t0, zt + h0), e(A2 + 1, t1, zt + h1), e(-A2 - 1, t1, zt + h1), mul(col, norte), [[-A2 / 16, k * l], [A2 / 16, k * l], [A2 / 16, (k + 1) * l], [-A2 / 16, (k + 1) * l]]); for (const s of [-A2, A2]) tri3(plain, e(s, 0, zt), e(s, t0, zt + h0), e(s, t1, zt + h1), mul(trim, 0.9)); }
    }
    // pórtico: columnas y frontis triangular sobre el lado que mira a spec.portico.mira ([dx, dy], y crece hacia el sur)
    if (spec.portico) {
      const q = spec.portico, L4 = [[o.ax, o.ay, o.la, o.lb], [-o.ax, -o.ay, o.la, o.lb], [o.bx, o.by, o.lb, o.la], [-o.bx, -o.by, o.lb, o.la]].sort((a, b) => b[0] * q.mira[0] + b[1] * q.mira[1] - a[0] * q.mira[0] - a[1] * q.mira[1])[0], [dx, dy, prof, medio] = L4, vx = -dy, vy = dx;
      const W2 = Math.min(medio * 0.96, q.ancho * MPX / 2), S2 = (q.sale || 3) * MPX, zc = (q.alto || spec.height * 0.8) * MPX, fx = o.cx + dx * prof, fy = o.cy + dy * prof, nc = q.cols || 6;
      obox(plain, fx + dx * S2 * 0.62, fy + dy * S2 * 0.62, vx, vy, W2 + 3, S2 * 0.62 + 2, 0, 1.6, mul(trim, 0.86), mul(trim, 0.66));                                     // escalinata
      for (let i = 0; i < nc; i++) { const t = -W2 + 2 + (2 * W2 - 4) * i / (nc - 1), x = fx + dx * S2 + vx * t, y = fy + dy * S2 + vy * t; prism8(plain, x, y, 1.9, 1.6, zc, trim, trim); obox(plain, x, y, vx, vy, 2.5, 2.5, zc - 1.4, zc, trim, mul(trim, 0.85)); obox(plain, x, y, vx, vy, 2.5, 2.5, 1.6, 3, trim, mul(trim, 0.85)); }
      obox(plain, fx + dx * S2 / 2, fy + dy * S2 / 2, vx, vy, W2 + 1, S2 / 2 + 2.8, zc, zc + 4, trim, mul(trim, 0.84));                                                       // entablamento
      const P2 = (t, s, z) => [fx + dx * s + vx * t, fy + dy * s + vy * t, z], z1 = zc + 4, z2 = z1 + W2 * 0.36, s0 = -2, s1 = S2 + 3.4, tc = mul(rgb(q.techo || spec.roof.color), 1);
      quad4(plain, P2(-W2 - 2, s0, z1), P2(-W2 - 2, s1, z1), P2(0, s1, z2), P2(0, s0, z2), tc); quad4(plain, P2(W2 + 2, s0, z1), P2(W2 + 2, s1, z1), P2(0, s1, z2), P2(0, s0, z2), mul(tc, 0.84)); tri3(plain, P2(-W2 - 1, s1, z1), P2(W2 + 1, s1, z1), P2(0, s1, z2), mul(trim, 0.95));
    }
    if (spec.equipos && spec.roof.shape === 'flat' && !spec.slopeTop) details(bd, h, ['#d8d8d4', '#c0c0bc', '#d0d0cc', '#a8a8a4'], plain, lines, true); // azotea con equipos, tanques y claraboyas
    if (spec.fascia) { const c = rgb(spec.fascia); for (let k = 0, j = n - 1; k < n; j = k++) { const ax = p[2 * j], ay = p[2 * j + 1], bx = p[2 * k], by = p[2 * k + 1], l = Math.hypot(bx - ax, by - ay); if (l > 1) obox(plain, (ax + bx) / 2 + (by - ay) / l * bd.sign * 2, (ay + by) / 2 - (bx - ax) / l * bd.sign * 2, (bx - ax) / l, (by - ay) / l, l / 2 + 2, 2.4, h - 3, h + 0.8, c, mul(c, 0.8)); } } // cenefa de color en el borde del techo
    if (spec.crenel) { // almenas sobre el borde
      const cc = rgb(spec.crenel);
      for (let k = 0, j = n - 1; k < n; j = k++) {
        const ax = p[2 * j], ay = p[2 * j + 1], bx = p[2 * k], by = p[2 * k + 1], l = Math.hypot(bx - ax, by - ay); if (l < 1) continue;
        const ux = (bx - ax) / l, uy = (by - ay) / l, nxo = uy * bd.sign, nyo = -ux * bd.sign;
        obox(plain, (ax + bx) / 2 - nxo * 1.2, (ay + by) / 2 - nyo * 1.2, ux, uy, l / 2, 1.2, h, h + 2, cc, mul(cc, 0.8));
        for (let d = 2; d < l - 1; d += 6) obox(plain, ax + ux * d - nxo * 1.2, ay + uy * d - nyo * 1.2, ux, uy, 1.5, 1.2, h + 2, h + 5, cc, mul(cc, 0.78));
      }
    }
    if (spec.frame) { // aristas blancas que enmarcan la torre de vidrio
      const fc = rgb(spec.frame);
      for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = o.cx + o.ax * (o.la - 1.5) * sa + o.bx * (o.lb - 1.5) * sb, y = o.cy + o.ay * (o.la - 1.5) * sa + o.by * (o.lb - 1.5) * sb;
        obox(plain, x, y, o.ax, o.ay, 1.8, 1.8, z0, h + 3, fc, mul(fc, 0.82));
      }
    }
    if (spec.cupula) { // cúpula con tambor sobre el crucero
      const q = spec.cupula, x = o.cx + o.ax * o.la * q.a, y = o.cy + o.ay * o.la * q.a, R1 = q.r * MPX, z = h + 6, c = rgb(q.color); prism8(plain, x, y, R1, h, z + 12, trim, trim); prism8(plain, x, y, R1 + 1.4, z + 10, z + 12, trim, trim);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI / 2, b = (k + 1) / 6 * Math.PI / 2; prism8(plain, x, y, R1 * Math.cos(a) * 0.97, z + 12 + Math.sin(a) * q.h * MPX, z + 12 + Math.sin(b) * q.h * MPX, mul(c, 1.04), mul(c, 0.9 + k * 0.03)); } prism8(plain, x, y, 2, z + 12 + q.h * MPX, z + 20 + q.h * MPX, trim, trim);
    }
    if (spec.pyramid) pyramid(plain, o.cx, o.cy, o.ax, o.ay, Math.min(o.la, o.lb) * 0.38, h, h + spec.pyramid.h * MPX, rgb(spec.pyramid.color));
    if (spec.spike) { // mástil en la punta alta de la vela
      const x = o.cx + o.ax * sgnA * o.la * 0.85, y = o.cy + o.ay * sgnA * o.la * 0.85;
      obox(plain, x, y, o.ax, o.ay, 1, 1, h - 2, h + 22, [0.92, 0.92, 0.9], [0.7, 0.7, 0.68]);
    }
    if (spec.tank) { // tanque de agua de hormigón sobre el techo
      const tx = o.cx + o.ax * o.la * 0.3, ty = o.cy + o.ay * o.la * 0.3;
      obox(plain, tx, ty, o.ax, o.ay, 4, 4, h, h + 7, [0.78, 0.76, 0.72], [0.6, 0.58, 0.55]);
      obox(plain, tx, ty, o.ax, o.ay, 4.6, 4.6, h + 7, h + 8, [0.86, 0.84, 0.8], [0.7, 0.68, 0.64]);
    }
    if (spec.statues) { // remates en las esquinas y al medio de los lados largos
      for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]]) {
        const x = o.cx + o.ax * (o.la - 3) * sa + o.bx * (o.lb - 3) * sb, y = o.cy + o.ay * (o.la - 3) * sa + o.by * (o.lb - 3) * sb;
        obox(plain, x, y, o.ax, o.ay, 2.5, 2.5, h, h + 6, trim, mul(trim, 0.8));    // pedestal
        obox(plain, x, y, o.ax, o.ay, 1.5, 1.5, h + 6, h + 14, mul(trim, 0.92), mul(trim, 0.7)); // figura
      }
    }
    if (spec.towers) { // torres al frente: el extremo corto que da a la calle o a la plaza
      // una torre sola se agranda (más alta y ancha) para que se lea desde la cámara cenital
      const tw = spec.towers, solo = tw.layout === 'single', half = tw.w * MPX / 2 * (solo ? 1.6 : 1), th = tw.h * MPX + (solo ? Math.min(tw.h * MPX * 0.4, 32) : 0), cap = rgb(tw.capColor);
      const out = s => G.tileAtPx(o.cx + o.ax * s * (o.la + 26), o.cy + o.ay * s * (o.la + 26));
      const s = tw.mira ? Math.sign(o.ax * tw.mira[0] + o.ay * tw.mira[1]) || 1 : STREETISH(out(1)) || !STREETISH(out(-1)) ? 1 : -1;
      const cb = (tw.corre || 0) * o.lb, fr = o.la * (tw.frente || 1) - half, fx = o.cx + o.ax * s * fr + o.bx * cb, fy = o.cy + o.ay * s * fr + o.by * cb;
      const spots = tw.layout === 'twin' ? [1, -1].map(k => [fx + o.bx * k * (o.lb * (tw.sep || 1) - half), fy + o.by * k * (o.lb * (tw.sep || 1) - half)])
        : tw.layout === 'center' ? [[o.cx, o.cy]] : [[fx, fy]];
      for (const [x, y] of spots) {
        obox(plain, x, y, o.ax, o.ay, half, half, 0, th * 0.72, mul(wall, 1), mul(wall, 0.8));
        obox(plain, x, y, o.ax, o.ay, half + 1, half + 1, th * 0.72 - 3, th * 0.72, trim, mul(trim, 0.85)); // cornisa
        obox(plain, x, y, o.ax, o.ay, half * 0.82, half * 0.82, th * 0.72, th * 0.9, mul(wall, 1.02), mul(wall, 0.82)); // campanario
        for (const [ua, ub] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // aberturas del campanario
          const ex = x + (o.ax * ua + o.bx * ub) * (half * 0.82 + 0.4), ey = y + (o.ay * ua + o.by * ub) * (half * 0.82 + 0.4);
          obox(plain, ex, ey, o.ax, o.ay, ub ? half * 0.35 : 0.5, ua ? half * 0.35 : 0.5, th * 0.75, th * 0.86, [0.16, 0.18, 0.24], [0.16, 0.18, 0.24]);
        }
        if (tw.clock) for (const [ua, ub] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // reloj en las cuatro caras
          const ex = x + (o.ax * ua + o.bx * ub) * (half + 0.4), ey = y + (o.ay * ua + o.by * ub) * (half + 0.4), zc = th * 0.6;
          obox(plain, ex, ey, o.ax, o.ay, ub ? half * 0.5 : 0.6, ua ? half * 0.5 : 0.6, zc - half * 0.5, zc + half * 0.5, [0.97, 0.97, 0.94], [0.97, 0.97, 0.94]);
          obox(plain, ex + (o.ax * ua + o.bx * ub) * 0.5, ey + (o.ay * ua + o.by * ub) * 0.5, o.ax, o.ay, ub ? 0.6 : 0.7, ua ? 0.6 : 0.7, zc - 1, zc + 2, [0.1, 0.1, 0.12], [0.1, 0.1, 0.12]);
        }
        const z = th * 0.9;
        if (tw.cap === 'dome') dome(plain, x, y, o.ax, o.ay, half * 0.8, z, half * 1.4, cap);
        else if (tw.cap === 'spire') { pyramid(plain, x, y, o.ax, o.ay, half * 0.82, z, z + th * 0.45, cap); obox(plain, x, y, o.ax, o.ay, 0.6, 0.6, z + th * 0.45, z + th * 0.45 + 7, [0.9, 0.86, 0.6], [0.7, 0.66, 0.4]); }
        else pyramid(plain, x, y, o.ax, o.ay, half * 0.9, z, z + half * 1.6, cap);
        if (spec.style === 'iglesia') { // cruz de hierro en la punta, con los brazos en cruz también vistos desde arriba
          const zc = tw.cap === 'dome' ? z + half * 1.4 + 6 : tw.cap === 'spire' ? z + th * 0.45 + 7 : z + half * 1.6, cH = Math.max(9, half * 1.1), gold = [0.95, 0.82, 0.4];
          obox(plain, x, y, o.ax, o.ay, 0.7, 0.7, zc, zc + cH, gold, mul(gold, 0.75));
          obox(plain, x, y, o.ax, o.ay, cH * 0.36, 0.6, zc + cH * 0.62, zc + cH * 0.78, gold, mul(gold, 0.75));
          obox(plain, x, y, o.ax, o.ay, 0.6, cH * 0.36, zc + cH * 0.62, zc + cH * 0.78, gold, mul(gold, 0.75));
        }
      }
    }
  }
  // detalle barato para techos planos grandes (todo va a la geometría "plain" de la manzana, sin llamadas extra):
  // juntas de la membrana (líneas), claraboyas, caja de ascensor y una cañería con codo
  function roofExtras(bd, h, pal, g, lines, W2, H2) {
    const hs = k => G.hash(bd.id, k, 21), big = bd.m2 > 900;
    const jc = mul(rgb(pal[0]), 0.62); // juntas: un tono más oscuro que el techo
    const nj = big ? 4 : 2, horiz = W2 >= H2;
    for (let i = 1; i <= nj; i++) {
      const f = i / (nj + 1);
      if (horiz) { const y = Math.round(bd.miny + H2 * f); if (G.rectInside(bd, bd.minx + 3, y, W2 - 6, 1)) { lines.pos.push(bd.minx + 3, -y, h + 0.15, bd.maxx - 3, -y, h + 0.15); lines.col.push(...jc, ...jc); } }
      else { const x = Math.round(bd.minx + W2 * f); if (G.rectInside(bd, x, bd.miny + 3, 1, H2 - 6)) { lines.pos.push(x, -(bd.miny + 3), h + 0.15, x, -(bd.maxy - 3), h + 0.15); lines.col.push(...jc, ...jc); } }
    }
    const skyT = [0.62, 0.8, 0.92], skyS = [0.78, 0.8, 0.84];
    const nk = big ? 2 : 1;
    for (let t = 0; t < nk * 4; t++) { // claraboyas: marco claro con vidrio, en fila
      const w = 12, d = 8, x = Math.round(bd.minx + 4 + hs(30 + t) * (W2 - w - 8)), y = Math.round(bd.miny + 4 + hs(40 + t) * (H2 - d - 8));
      if (!G.rectInside(bd, x - 2, y - 2, w + 4, d + 4)) continue;
      box(g, x, y, h, w, d, 1.6, skyS, [0.62, 0.64, 0.68]); box(g, x + 1.2, y + 1.2, h + 1.6, w - 2.4, d - 2.4, 0.5, skyT, skyT);
      break;
    }
    for (let t = 0; t < 6; t++) { // caja de ascensor, más alta, cerca de una esquina
      const w = 12, d = 10, x = Math.round(bd.minx + 4 + hs(50 + t) * (W2 - w - 8)), y = Math.round(bd.miny + 4 + hs(60 + t) * (H2 - d - 8));
      if (!G.rectInside(bd, x - 2, y - 2, w + 4, d + 4)) continue;
      box(g, x, y, h, w, d, 9, [0.84, 0.84, 0.8], [0.62, 0.62, 0.6]); box(g, x - 0.8, y - 0.8, h + 9, w + 1.6, d + 1.6, 0.8, [0.66, 0.66, 0.64], [0.5, 0.5, 0.48]);
      break;
    }
    for (let t = 0; t < 6; t++) { // cañería gris con un codo
      const L = 24, x = Math.round(bd.minx + 4 + hs(70 + t) * (W2 - L - 8)), y = Math.round(bd.miny + 4 + hs(80 + t) * (H2 - 12));
      if (!G.rectInside(bd, x - 1, y - 1, L + 2, 8)) continue;
      const pc = [0.58, 0.6, 0.64], pd = [0.4, 0.42, 0.46];
      box(g, x, y, h + 0.6, L, 1.4, 1.4, pc, pd); box(g, x + L - 1.4, y, h + 0.6, 1.4, 6, 1.4, pc, pd);
      box(g, x, y - 0.4, h, 1, 2.2, 0.6, pd, pd); box(g, x + L - 1, y - 0.4, h, 1, 2.2, 0.6, pd, pd);
      break;
    }
  }
  function details(bd, h, pal, g, lines, paint) {
    const W2 = bd.maxx - bd.minx, H2 = bd.maxy - bd.miny;
    if (bd.floors >= 5 && W2 > 40 && H2 > 40) { // sala de máquinas
      const w = Math.round(Math.min(40, W2 * 0.3)), d = Math.round(Math.min(40, H2 * 0.3));
      const x = Math.round(bd.minx + W2 * (0.25 + G.hash(bd.id, 3, 1) * 0.3)), y = Math.round(bd.miny + H2 * (0.25 + G.hash(bd.id, 4, 1) * 0.3));
      if (G.rectInside(bd, x, y, w + 4, d + 4)) box(g, x, y, h, w, d, 10, rgb(pal[2]), rgb(pal[3]));
    }
    if (bd.m2 >= 350) roofExtras(bd, h, pal, g, lines, W2, H2);
    const count = bd.m2 < 250 ? (G.hash(bd.id, 5, 1) < 0.55 ? 1 : 0) : Math.min(7, Math.floor(bd.m2 / 220));
    let placed = 0;
    for (let t = 0; t < count * 4 && placed < count; t++) {
      const x = Math.round(bd.minx + 2 + G.hash(bd.id, t, 11) * (W2 - 10)), y = Math.round(bd.miny + 2 + G.hash(bd.id, t, 12) * (H2 - 10));
      if (!G.rectInside(bd, x, y, 7, 7)) continue;
      placed++;
      if (bd.m2 < 250 || G.hash(bd.id, t, 13) < 0.45) box(g, x, y, h, 5, 5, 6, [0.25, 0.25, 0.3], [0.11, 0.11, 0.14]); // tanque negro
      else box(g, x, y, h, 6, 5, 4, [0.8, 0.82, 0.86], [0.6, 0.62, 0.68]); // aire acondicionado
    }
  }
  let nightK = 0; // 0 de día, 1 de noche
  // ---- casas y edificios comunes: paredes con zócalo y aberturas, techo a cuatro aguas (teja) o a dos (chapa)
  // sobre el rectángulo de la planta, o terraza con parapeto; toldos en los comercios
  function pitchedRoof(o, h, hip, rc, rg, plain, paint) {
    const e = 2.4, la = o.la + e, lb = o.lb + e;
    const rh = hip ? Math.min(9, Math.max(3.5, o.lb * 0.55)) : Math.min(6, Math.max(2.2, o.lb * 0.32));
    const P = (a, b, z) => [o.cx + o.ax * a + o.bx * b, o.cy + o.ay * a + o.by * b, z];
    const zr = h + rh, ra = hip ? Math.max(0, la - lb) : la, sl = Math.hypot(lb, rh) / 16;
    const C = [P(-la, -lb, h - 0.6), P(la, -lb, h - 0.6), P(la, lb, h - 0.6), P(-la, lb, h - 0.6)], R0 = P(-ra, 0, zr), R1 = P(ra, 0, zr);
    quad4(rg, C[0], C[1], R1, R0, rc, [[-la / 16, 0], [la / 16, 0], [ra / 16, sl], [-ra / 16, sl]]);
    quad4(rg, C[2], C[3], R0, R1, rc, [[la / 16, 0], [-la / 16, 0], [-ra / 16, sl], [ra / 16, sl]]);
    if (hip) {
      const s2 = Math.hypot(la - ra, rh) / 16, t = (a, b, c) => { pv(rg, a[0], a[1], a[2], -lb / 16, 0, rc); pv(rg, b[0], b[1], b[2], lb / 16, 0, rc); pv(rg, c[0], c[1], c[2], 0, s2, rc); };
      t(C[1], C[2], R1); t(C[3], C[0], R0);
    } else {
      const zg = h + rh * o.lb / lb;
      for (const sg of [-1, 1]) tri3(plain, P(sg * o.la, -o.lb, h - 0.6), P(sg * o.la, o.lb, h - 0.6), P(sg * o.la, 0, zg), mul(paint, 0.92));
    }
    return rh;
  }
  function buildGeneric(bd, getG, lines) {
    const p = bd.pts, n = bd.n, h = bd.floors * FLOOR, id = bd.id, tall = bd.floors >= 3, plain = getG('plain');
    const centro = Math.max(0, 1 - Math.hypot((bd.minx + bd.maxx) / 2 - G.SPAWN.x, (bd.miny + bd.maxy) / 2 - G.SPAWN.y) / 9000);
    const paints = tall ? PAINT_DEPTO : PAINT_CASA, paint = paints[Math.floor(G.hash(id, 2, 9) * paints.length)];
    const med = PAINT_MED[Math.floor(G.hash(id, 6, 9) * PAINT_MED.length)];
    const groundT = G.hash(id, 3, 9) < 0.15 + 0.45 * centro ? 'comercio' : 'casa';
    const upperT = tall ? 'depto' : 'casa2';
    const o = obbOf(bd), fill = o ? (bd.m2 / ((3 / TS) * (3 / TS))) / Math.max(1, o.area) : 0;
    const pitched = !tall && (bd.style === 'teja' || bd.style === 'chapa') && fill > 0.76 && o.lb > 5 && o.lb < 60;
    const PAR = pitched ? 0 : 2.2, awn = AWNING[Math.floor(G.hash(id, 9, 9) * AWNING.length)];
    for (let k = 0, j = n - 1; k < n; j = k++) {
      const ax = p[2 * j], ay = p[2 * j + 1], bx = p[2 * k], by = p[2 * k + 1];
      const len = Math.hypot(bx - ax, by - ay); if (len < 1) continue;
      const nxo = (by - ay) / len * bd.sign, nyo = -(bx - ax) / len * bd.sign;
      // a qué da la pared: el tile del propio edificio puede asomar hasta 12 px (sobre todo al norte y al oeste), por eso se mira hasta 16
      let t = 0; for (const d of [4, 10, 16]) { t = G.tileAtPx((ax + bx) / 2 + nxo * d, (ay + by) / 2 + nyo * d); if (t !== TT.BLOCK && t !== TT.OSMB) break; }
      const light = 0.8 + 0.2 * Math.max(0, -(nxo * 0.6 + nyo * 0.8));
      const hu = G.hash(id, k, 5), u0 = Math.floor(hu * 4) / 4;
      const uOf = t => { const nm = FAC[t].w / (FACMOD[t] || 16); return Math.floor(hu * nm) / nm; }; // el corrimiento cae en un módulo entero (no parte ventanas)
      if (t === TT.BLOCK || t === TT.OSMB) { // medianera contra el vecino
        quad(getG('medianera'), ax, ay, bx, by, 0, h + PAR, u0, u0 + len / FAC.medianera.w, 0, (h + PAR) / FLOOR, mul(med, light));
        continue;
      }
      const back = t === TT.YARD, c = mul(paint, light);
      const gt = back ? 'trasera' : groundT, ut = back ? 'trasera' : upperT;
      // las aberturas no se cortan: el tramo de pared lleva un número entero de módulos de 16
      const reps = Math.max(1, Math.round(len / 16)) * 16;
      const ug = uOf(gt), uu = uOf(ut);
      quad(getG(gt), ax, ay, bx, by, 0, FLOOR, ug, ug + reps / FAC[gt].w, 0, 1, c);
      if (h > FLOOR) quad(getG(ut), ax, ay, bx, by, FLOOR, h, uu, uu + reps / FAC[ut].w, 0, (h - FLOOR) / FLOOR, c);
      if (PAR) quad(plain, ax, ay, bx, by, h, h + PAR, 0, 0, 0, 0, mul(paint, light * 0.94));
      if (gt === 'comercio' && len > 14) { // toldo a rayas sobre la vereda
        const dx = (bx - ax) / len, dy = (by - ay) / len, z1 = FLOOR * 0.74, z0 = FLOOR * 0.56, out = 4.2;
        for (let s0 = 1, i = 0; s0 < len - 1; s0 += 3, i++) {
          const s1 = Math.min(len - 1, s0 + 3), col = i % 2 ? [0.97, 0.97, 0.95] : awn;
          quad4(plain, [ax + dx * s0, ay + dy * s0, z1], [ax + dx * s1, ay + dy * s1, z1], [ax + dx * s1 + nxo * out, ay + dy * s1 + nyo * out, z0], [ax + dx * s0 + nxo * out, ay + dy * s0 + nyo * out, z0], col);
        }
      }
    }
    const pal = G.roofPal(bd), rc = mul(rgb(pal[0]), pitched ? 1.08 : 0.9), rg = getG('r_' + bd.style);
    if (pitched) {
      const rh = pitchedRoof(o, h, bd.style === 'teja', rc, rg, plain, paint);
      if (bd.style === 'teja' && G.hash(id, 4, 9) < 0.5) obox(plain, o.cx + o.ax * o.la * 0.35 + o.bx * o.lb * 0.3, o.cy + o.ay * o.la * 0.35 + o.by * o.lb * 0.3, o.ax, o.ay, 1.4, 1.4, h, h + rh + 1.5, [0.72, 0.4, 0.3], [0.62, 0.33, 0.25]);
      return;
    }
    const contour = []; for (let k = 0; k < n; k++) contour.push(new T.Vector2(p[2 * k], p[2 * k + 1]));
    let faces = []; try { faces = T.ShapeUtils.triangulateShape(contour, []); } catch (e) { /* polígono raro */ }
    for (const f of faces) for (const i of f) pv(rg, p[2 * i], p[2 * i + 1], h, p[2 * i] / 16, p[2 * i + 1] / 16, rc);
    const oc = mul(paint, 0.7);
    for (let k = 0, j = n - 1; k < n; j = k++) {
      lines.pos.push(p[2 * j], -p[2 * j + 1], h + PAR + 0.1, p[2 * k], -p[2 * k + 1], h + PAR + 0.1);
      lines.col.push(oc[0], oc[1], oc[2], oc[0], oc[1], oc[2]);
    }
    details(bd, h, pal, plain, lines, paint);
  }
  // ------------------------------------------------------------ hora del día (la maneja vida.js con setDay)
  const radial = new T.CanvasTexture(cv(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const NIGHT = { sun: new T.Color(0.62, 0.68, 0.92), sky: new T.Color(0.4, 0.45, 0.66), fog: new T.Color(0.16, 0.2, 0.36) }, WARM = new T.Color(1.0, 0.58, 0.3);
  const DAY = { sun: LIGHT.sun.clone(), sky: LIGHT.sky.clone(), fog: LIGHT.fog.clone() };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const _c = new T.Color(); let water = null;
  let apoK = 0; // apocalipsis(1): atardecer enfermo, sin luz eléctrica y con niebla (lo prende zombies.js)
  const APO = { sun: new T.Color(0.95, 0.62, 0.36), sky: new T.Color(0.5, 0.54, 0.4), fog: new T.Color(0.42, 0.42, 0.26) };
  const sinLuz = () => apoK || CL.corte > 0; // un rayo puede cortar la luz del barrio (clima.js)
  const gris = (c, k, q) => { if (q > 0) { const l = (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * k / 0.72; c.lerp(_c.setRGB(l * 0.95, l * 0.99, l * 1.06), q * 0.85); } };
  function setDay(h) { // h: hora, 0 a 24
    if (apoK) h = 19.45;
    // cubierto: el sol se apaga, la luz viene pareja de un cielo gris; con tormenta oscurece tanto que se prenden los faroles
    const nub = apoK ? 0 : sst(0.45, 1, CL.nubes), neg = nub * (0.07 + 0.2 * CL.lluvia + 0.2 * CL.elec * CL.lluvia), d0 = sst(5.5, 7.5, h) * (1 - sst(18.3, 20.3, h));
    const d = d0 * (1 - neg), w = Math.max(0, 1 - Math.abs(h - 6.6) / 1.3, 1 - Math.abs(h - 19.2) / 1.5) * (1 - 0.85 * nub);
    sun.color.copy(NIGHT.sun).lerp(DAY.sun, d).lerp(WARM, w * 0.55); sun.intensity = 0.72 + (LIGHT.sunI - 0.72) * d;
    sun.intensity *= 1 - 0.74 * nub; LIGHT.sun.copy(sun.color).multiplyScalar((0.3 + 0.7 * d) * (1 - 0.85 * nub));
    hemi.color.copy(NIGHT.sky).lerp(DAY.sky, d); hemi.intensity = (0.8 + (LIGHT.hemiI - 0.8) * d) * (1 + 0.16 * nub * d);
    LIGHT.fog.copy(NIGHT.fog).lerp(DAY.fog, d).lerp(WARM, w * 0.3);
    gris(LIGHT.fog, 0.74, nub); gris(hemi.color, 0.8, nub * 0.7); if (!apoK) gris(LIGHT.fog, 0.66, CL.niebla); if (CL.polvo > 0.01 && !apoK) LIGHT.fog.lerp(_c.setRGB(0.9 * d + 0.1, 0.78 * d + 0.1, 0.58 * d + 0.16), CL.polvo * 0.6);
    finalMat.uniforms.uFogMax.value = LIGHT.fogMax + 0.05 * (1 - d) + (apoK ? 0 : 0.06 * CL.polvo + 0.05 * CL.lluvia);
    const el = (d0 > 0.03 ? 22 + 26 * Math.sin(Math.PI * sst(5.5, 20.3, h)) : 44) * Math.PI / 180;
    SUNDIR.set(Math.cos(el) * Math.cos(LIGHT.az), Math.cos(el) * Math.sin(LIGHT.az), Math.sin(el)).normalize();
    const Q = CAL.U; Q.uSolDir.value.copy(SUNDIR); Q.uSolCol.value.copy(sun.color).multiplyScalar((0.12 + 0.88 * d) * (1 - 0.88 * nub));
    Q.uCieloA.value.setRGB(0.07, 0.1, 0.22).lerp(_c.setRGB(0.42, 0.64, 0.95), d); Q.uCieloB.value.setRGB(0.16, 0.19, 0.34).lerp(_c.setRGB(0.92, 0.95, 0.98), d).lerp(WARM, w * 0.6); gris(Q.uCieloA.value, 0.62, nub); gris(Q.uCieloB.value, 0.8, nub);
    if (water) { const a = water.mat.uniforms; a.uSky.value.setRGB(0.12, 0.18, 0.38).lerp(_c.setRGB(0.52, 0.66, 0.9), d).lerp(_c.setRGB(1.0, 0.56, 0.42), w * 0.45); a.uHor.value.setRGB(0.14, 0.17, 0.32).lerp(_c.setRGB(1.0, 0.84, 0.66), d).lerp(_c.setRGB(1.0, 0.5, 0.28), w * 0.7); a.uDia.value = Math.min(1, 0.48 + 0.52 * d + 0.25 * w) * (1 - 0.12 * nub); a.uOcaso.value = w; gris(a.uSky.value, 0.62, nub); gris(a.uHor.value, 0.74, nub); a.uLluvia.value = CL.lluvia; a.uOla.value = apoK ? 1 : 0.85 + 0.75 * sst(0.3, 1, CL.viento); }
    if (apoK) { sun.color.lerp(APO.sun, 0.75); LIGHT.sun.copy(sun.color).multiplyScalar(0.55); hemi.color.lerp(APO.sky, 0.75); LIGHT.fog.copy(APO.fog); finalMat.uniforms.uFogMax.value = 0.36; if (water) { const a = water.mat.uniforms; a.uSky.value.setRGB(0.3, 0.27, 0.12); a.uHor.value.setRGB(0.5, 0.36, 0.14); } }
    finalMat.uniforms.uApo.value = apoK;
    nightK = 1 - d; for (const m of NIGHTMATS) m.emissiveIntensity = sinLuz() ? 0 : nightK * 1.25;
    if (PB) PB.ambiente(nightK);
  }
  function buildBlock(cx, cy) {
    const group = new T.Group(), list = BCENT.get(KEY(cx, cy)) || [];
    const geos = {}, getG = k => geos[k] || (geos[k] = Geo()), lines = { pos: [], col: [] };
    for (const bd of list) {
      if (bd.name && LM[bd.name]) { buildLandmark(bd, bd.name, getG, lines); continue; }
      buildGeneric(bd, getG, lines);
    }
    for (const k in geos) { const m = toMesh(geos[k], matDe(k)); m.userData.k = k; group.add(m); }
    if (lines.pos.length) group.add(toLines(lines));
    return group;
  }
  const blocks = new Map();
  let builtBlocks = 0;
  function getBlock(cx, cy) {
    const k = KEY(cx, cy);
    let b = blocks.get(k);
    if (!b) {
      if (builtBlocks >= 2) return null; // como mucho 2 manzanas nuevas por cuadro
      builtBlocks++;
      b = { group: buildBlock(cx, cy), used: frame };
      blocks.set(k, b); scene.add(b.group);
      if (blocks.size > 110) {
        let ok = -1, ou = Infinity;
        for (const [kk, v] of blocks) if (v.used < ou && v.used < frame) { ou = v.used; ok = kk; }
        const old = blocks.get(ok);
        if (old) { scene.remove(old.group); old.group.traverse(o => o.geometry && o.geometry.dispose()); blocks.delete(ok); }
      }
    }
    b.used = frame; b.group.visible = true;
    return b;
  }

  // ------------------------------------------------------------ puentes (el General Belgrano, atirantado)
  // la forma está en puente.js
  const bridgeGroup = new T.Group(); scene.add(bridgeGroup);
  function prism(g, pts, z0, z1, top, side) { // prisma vertical de base poligonal convexa
    const n = pts.length, shades = [1, 0.84, 0.68, 0.9, 0.78, 0.95];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; quad(g, a[0], a[1], b[0], b[1], z0, z1, 0, 0, 0, 0, mul(side, shades[i % 6])); }
    for (let i = 1; i + 1 < n; i++) { pv(g, pts[0][0], pts[0][1], z1, 0, 0, top); pv(g, pts[i][0], pts[i][1], z1, 0, 0, top); pv(g, pts[i + 1][0], pts[i + 1][1], z1, 0, 0, top); }
  }
  function leg3(g, B, Tp, cx, cy, w, col) { // pata de sección w x w entre dos puntos 3D (cx,cy = eje transversal)
    const hx = Tp[0] - B[0], hy = Tp[1] - B[1], hl = Math.hypot(hx, hy) || 1, h = [hx / hl, hy / hl];
    const off = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sh]) => [cx * su * w / 2 + h[0] * sh * w / 2, cy * su * w / 2 + h[1] * sh * w / 2]);
    const shades = [1, 0.8, 0.66, 0.9];
    for (let i = 0; i < 4; i++) {
      const a = off[i], c = off[(i + 1) % 4];
      quad4(g, [B[0] + a[0], B[1] + a[1], B[2]], [B[0] + c[0], B[1] + c[1], B[2]], [Tp[0] + c[0], Tp[1] + c[1], Tp[2]], [Tp[0] + a[0], Tp[1] + a[1], Tp[2]], mul(col, shades[i]));
    }
  }
  if (window.PUENTE3D) window.PUENTE3D.build({ G, TT, TS, HPM: TS / (G.MD.tileMeters || 2.25), VS: G.VS, Geo, rgb, mul, quad4, tri3, obox, leg3, toMesh, toLines, plainMat, deckMat, group: bridgeGroup, pintada: (g, c) => toMesh(g, new T.MeshLambertMaterial({ map: smooth(c), vertexColors: true, side: T.DoubleSide })) });

  // ------------------------------------------------------------ pórtico de carteles de la Av. 3 de Abril
  function signCanvas(lines, w, h, bg) {
    return cv(w, h, g => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f4f4f0'; g.fillRect(1, 1, w - 2, 1); g.fillRect(1, h - 2, w - 2, 1); g.fillRect(1, 1, 1, h - 2); g.fillRect(w - 2, 1, 1, h - 2);
      g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.textBaseline = 'top';
      lines.forEach((t, i) => g.fillText(t, w / 2, 4 + i * 11));
      // flecha hacia abajo
      const ax = w / 2, ay = h - 11;
      g.fillRect(ax - 1, ay, 3, 5); g.fillRect(ax - 4, ay + 5, 9, 1); g.fillRect(ax - 3, ay + 6, 7, 1); g.fillRect(ax - 2, ay + 7, 5, 1); g.fillRect(ax - 1, ay + 8, 3, 1);
    });
  }
  // con la cámara girada un cartel se puede ver de atrás: ahí se espeja la textura, así el texto se lee de los dos lados
  function dosCaras(m) {
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', '#define vUv (gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y))\nvoid main() {'); };
    m.customProgramCacheKey = () => 'dosCaras'; return m;
  }
  const signMat = c => dosCaras(new T.MeshLambertMaterial({ map: nearest(new T.CanvasTexture(c)), side: T.DoubleSide }));
  function panel(group, mat, cx, cy, ux, uy, nx, ny, w, ztop, depth, drop) {
    const g = Geo(), wh = w / 2;
    quad4(g, [cx - nx * wh - ux * depth, cy - ny * wh - uy * depth, ztop - drop], [cx + nx * wh - ux * depth, cy + ny * wh - uy * depth, ztop - drop],
          [cx + nx * wh, cy + ny * wh, ztop], [cx - nx * wh, cy - ny * wh, ztop], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    group.add(toMesh(g, mat));
  }
  if (G.GANTRY) {
    const gg = G.GANTRY, ux = gg.ux, uy = gg.uy, nx = -uy, ny = ux, span = gg.half + 8, gp = Geo();
    const yellow = rgb('#d8c030'), steel = rgb('#9a9aa2');
    for (const s of [1, -1]) obox(gp, gg.x + nx * span * s, gg.y + ny * span * s, ux, uy, 3, 3, 0, 56, steel, mul(steel, 0.8));
    obox(gp, gg.x, gg.y, nx, ny, span, 3, 50, 56, steel, mul(steel, 0.85));
    obox(gp, gg.x - ux * 6, gg.y - uy * 6, nx, ny, span, 2, 44, 48, steel, mul(steel, 0.75));
    const furn = new T.Group(); fijo(furn);
    furn.add(toMesh(gp, plainMat));
    const w = span * 0.92;
    panel(furn, signMat(signCanvas(['PROV. DEL CHACO', 'AV. COSTANERA'], 96, 40, '#1e8a5c')), gg.x - nx * w / 2, gg.y - ny * w / 2, ux, uy, nx, ny, w - 4, 52, 30, 16);
    panel(furn, signMat(signCanvas(['CALLE SANTA FE', 'CENTRO'], 96, 40, '#1e8a5c')), gg.x + nx * w / 2, gg.y + ny * w / 2, ux, uy, nx, ny, w - 4, 52, 30, 16);
    // cartel de velocidad máxima en la vereda, antes del pórtico
    const vx = gg.x + nx * (span + 10) - ux * 70, vy = gg.y + ny * (span + 10) - uy * 70, gv = Geo();
    obox(gv, vx, vy, ux, uy, 1.5, 1.5, 0, 30, steel, mul(steel, 0.8));
    furn.add(toMesh(gv, plainMat));
    const vel = cv(32, 40, g => {
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 32, 40); g.fillStyle = '#222'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 39, 32, 1); g.fillRect(0, 0, 1, 40); g.fillRect(31, 0, 1, 40);
      g.fillStyle = '#d02020'; g.beginPath(); g.arc(16, 12, 10, 0, 7); g.fill(); g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(16, 12, 7, 0, 7); g.fill();
      g.fillStyle = '#111'; g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('40', 16, 13);
      g.font = 'bold 5px monospace'; g.fillText('VELOCIDAD', 16, 27); g.fillText('MAXIMA', 16, 32); g.fillStyle = '#c02020'; g.fillText('RADAR', 16, 37);
    });
    panel(furn, signMat(vel), vx, vy, ux, uy, nx, ny, 14, 32, 14, 8);
  }

  // ------------------------------------------------------------ props armados a mano (rejas, chimenea, ruinas)
  function prism8(g, cx, cy, r, z0, z1, top, side) {
    const C = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; C.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    const shades = [0.7, 0.62, 0.72, 0.85, 1, 1, 0.95, 0.8];
    for (let i = 0; i < 8; i++) { const a = C[i], b = C[(i + 1) % 8]; quad(g, a[0], a[1], b[0], b[1], z0, z1, 0, 0, 0, 0, mul(side, shades[i])); }
    for (let i = 1; i < 7; i++) { pv(g, C[0][0], C[0][1], z1, 0, 0, top); pv(g, C[i][0], C[i][1], z1, 0, 0, top); pv(g, C[i + 1][0], C[i + 1][1], z1, 0, 0, top); }
  }
  // cartel con texto, reclinado para que se lea desde la cámara; de noche se enciende solo
  function cartel(x, y, a, w, h, z, texto, bg, fg, pinta) { // pinta(g, W, H): dibujo propio en lugar del texto liso
    const ux = Math.cos(a), uy = Math.sin(a), W = Math.round(512 * Math.min(1, w / 48)), H = Math.round(W * h / w), t = smooth(cv(W, H, g => {
      if (pinta) { pinta(g, W, H); return; }
      g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = H * 0.05; g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + Math.round(H * 0.62) + 'px "Arial Narrow", Arial, sans-serif'; g.fillText(texto, W / 2, H * 0.54, W - H * 0.5);
    })), m = new T.MeshLambertMaterial({ map: t, emissive: 0x6e6e6e, emissiveMap: t, emissiveIntensity: 0, side: T.DoubleSide }), g = Geo();
    dosCaras(m); NIGHTMATS.push(m);
    quad4(g, [x - ux * w / 2, y - uy * w / 2, z], [x + ux * w / 2, y + uy * w / 2, z], [x + ux * w / 2 + uy * h * 0.7, y + uy * w / 2 - ux * h * 0.7, z + h * 0.72], [x - ux * w / 2 + uy * h * 0.7, y - uy * w / 2 - ux * h * 0.7, z + h * 0.72], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    fijo(toMesh(g, m));
  }
  (function buildProps() {
    const PR = G.PROPS || {}, gp = Geo(), gs = Geo(), MPXp = FLOOR / 3, px = t => (t + 0.5) * TS;
    const white = rgb('#eeece6'), iron0 = rgb('#3a3632'), conc = rgb('#a8a49c'), redIron = rgb('#c0302a');
    for (const [x1t, y1t, x2t, y2t, kind] of PR.fences || []) {
      const x1 = px(x1t), y1 = px(y1t), x2 = px(x2t), y2 = px(y2t), l = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / l, uy = (y2 - y1) / l;
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      if (kind === 'wall') { obox(gp, cx, cy, ux, uy, l / 2, 1, 0, 6, white, mul(white, 0.82)); continue; }
      const cancha = kind === 'cancha', iron = cancha ? redIron : iron0;   // alambrado rojo alrededor de la cancha
      const base = kind === 'porch' || cancha ? 1 : 4, top = kind === 'porch' ? 6 : cancha ? 9 : 11;
      obox(gp, cx, cy, ux, uy, l / 2, 1, 0, base, white, mul(white, 0.82));
      for (let d = 1; d < l; d += cancha ? 8 : 3) obox(gp, x1 + ux * d, y1 + uy * d, ux, uy, 0.4, 0.4, base, top, iron, iron);
      if (cancha) obox(gp, cx, cy, ux, uy, l / 2, 0.3, top * 0.55, top * 0.55 + 0.6, iron, iron);
      obox(gp, cx, cy, ux, uy, l / 2, 0.5, top - 1, top, iron, iron);
      if (kind === 'rail') for (let d = 0; d <= l; d += 14) obox(gp, x1 + ux * d, y1 + uy * d, ux, uy, 1.4, 1.4, 0, top + 1, white, mul(white, 0.8)); // pilares
    }
    for (const [x1t, y1t, x2t, y2t] of PR.ruins || []) { // cimientos de la fábrica vieja
      const x1 = px(x1t), y1 = px(y1t), x2 = px(x2t), y2 = px(y2t), l = Math.hypot(x2 - x1, y2 - y1) || 1;
      obox(gp, (x1 + x2) / 2, (y1 + y2) / 2, (x2 - x1) / l, (y2 - y1) / l, l / 2, 1.5, 0, 3, conc, mul(conc, 0.75));
    }
    for (const [xt, yt, hm] of PR.chimneys || []) { // chimenea de ladrillo con anillos
      const x = px(xt), y = px(yt), H = hm * MPXp, baseH = 4 * MPXp, bs = 1.7 * MPXp;
      obox(gp, x, y, 1, 0, bs, bs, 0, baseH, rgb('#c8a284'), rgb('#a8805e'));
      obox(gp, x, y, 1, 0, bs + 0.8, bs + 0.8, baseH - 1.5, baseH, rgb('#e0d4c4'), rgb('#c0b4a4'));
      const segs = 14, r0 = 1.5 * MPXp, r1 = 0.9 * MPXp;
      for (let k = 0; k < segs; k++) {
        const z0 = baseH + (H - baseH) * k / segs, z1 = baseH + (H - baseH) * (k + 1) / segs, r = r0 + (r1 - r0) * (k + 0.5) / segs;
        const band = k % 3 === 2;
        prism8(gp, x, y, r, z0, z1, rgb('#6a3a2a'), rgb(band ? '#c88a62' : '#a8583a'));
      }
      prism8(gp, x, y, r1 + 1.2, H, H + 3, rgb('#2a1a14'), rgb('#7a4a36')); // corona
      const sx = H * 0.42;
      quad4(gs, [x - r0, y, 0.6], [x + r0, y, 0.6], [x + r1 + sx, y + sx, 0.6], [x - r1 + sx, y + sx, 0.6], [0, 0, 0]);
    }
    const HPMp = TS / (G.MD.tileMeters || 2.25);
    for (const [xt, yt, bx, by, dx, dy] of PR.goals || []) { // arcos de fútbol (7,32 x 2,44 m) con la red atrás
      const x = px(xt), y = px(yt), hw = 3.66 * HPMp, H = 2.44 * MPXp, dp = 1.8 * HPMp, net = rgb('#d8d8d0');
      for (const s of [-1, 1]) {
        obox(gp, x + bx * hw * s, y + by * hw * s, bx, by, 0.5, 0.5, 0, H, white, white);
        obox(gp, x + bx * hw * s + dx * dp / 2, y + by * hw * s + dy * dp / 2, dx, dy, dp / 2, 0.3, 0, 0.6, net, net);
      }
      obox(gp, x, y, bx, by, hw + 0.5, 0.5, H - 0.8, H, white, white);
      obox(gp, x + dx * dp, y + dy * dp, bx, by, hw, 0.3, 0, 0.6, net, net);
      quad4(gp, [x + bx * hw, y + by * hw, H], [x - bx * hw, y - by * hw, H], [x - bx * hw + dx * dp, y - by * hw + dy * dp, 0.6], [x + bx * hw + dx * dp, y + by * hw + dy * dp, 0.6], mul(net, 0.9));
    }
    for (const [xt, yt, hm] of PR.floodlights || []) { // torres de iluminación, mirando a la cancha más cercana
      const x = px(xt), y = px(yt), H = hm * MPXp, gray = rgb('#9a9aa2');
      let fx = 0, fy = 1, best = Infinity;
      for (const q of PR.pitches || []) {
        const qx = px((q[0] + q[2] + q[4] + q[6]) / 4), qy = px((q[1] + q[3] + q[5] + q[7]) / 4), d = Math.hypot(qx - x, qy - y);
        if (d < best) { best = d; fx = (qx - x) / d; fy = (qy - y) / d; }
      }
      obox(gp, x, y, 1, 0, 0.9, 0.9, 0, H, gray, mul(gray, 0.75));
      obox(gp, x + fx * 1.5, y + fy * 1.5, -fy, fx, 2.6 * HPMp, 0.7 * HPMp, H, H + 2.6 * MPXp, mul(gray, 0.8), mul(gray, 0.6));
      for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++)
        obox(gp, x + fx * 3 - fy * i * 1.7 * HPMp, y + fy * 3 + fx * i * 1.7 * HPMp, -fy, fx, 0.7 * HPMp, 0.4, H + (0.4 + j * 1.2) * MPXp, H + (1.2 + j * 1.2) * MPXp, rgb('#fff6c8'), rgb('#f4e8a0'));
      const sx = H * 0.42; quad4(gs, [x - 1, y, 0.6], [x + 1, y, 0.6], [x + 1 + sx, y + sx, 0.6], [x - 1 + sx, y + sx, 0.6], [0, 0, 0]);
    }
    for (const [xt, yt, hm] of PR.pillars || []) obox(gp, px(xt), px(yt), 1, 0, 1.4, 1.4, 0, hm * MPXp, rgb('#f2f2ee'), rgb('#c8c8c4'));
    for (const [xt, yt, rm, hm] of PR.turrets || []) { // torreones redondos con almenas (La Unidad)
      const x = px(xt), y = px(yt), r = rm * MPXp, H = hm * MPXp, brick = rgb('#b8664a'), cream = rgb('#e6d2a8');
      prism8(gp, x, y, r, 0, H - 3, brick, brick);
      prism8(gp, x, y, r + 1, H - 3, H, cream, cream);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; obox(gp, x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2), 1.6, 1, H, H + 3, cream, mul(cream, 0.8)); }
      const sx = H * 0.42; quad4(gs, [x - r, y, 0.6], [x + r, y, 0.6], [x + r + sx, y + sx, 0.6], [x - r + sx, y + sx, 0.6], [0, 0, 0]);
    }
    for (const [xt, yt, hm] of PR.watertowers || []) { // tanque de agua elevado
      const x = px(xt), y = px(yt), H = hm * MPXp, r = 2.6 * MPXp, w = rgb('#e8e8e4');
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) obox(gp, x + dx * r * 0.6, y + dy * r * 0.6, 1, 0, 0.8, 0.8, 0, H, rgb('#9a9aa0'), rgb('#7a7a80'));
      prism8(gp, x, y, r, H, H + 4 * MPXp, w, w);
      pyramid(gp, x, y, 1, 0, r * 0.9, H + 4 * MPXp, H + 5.5 * MPXp, mul(w, 0.9));
    }
    if (window.LUGARES3D) window.LUGARES3D.build3d({ obox, prism8, quad4, tri3, rgb, mul, g: gp, cartel });
    if (window.PLAZAS) for (const { g, dibujo, noche } of window.PLAZAS.build3d({ Geo, rgb, mul, quad4, tri3, obox, prism8 })) { // con dibujo: un frente pintado
      const m = !dibujo ? plainMat : seeThrough(new T.MeshLambertMaterial({ map: smooth(dibujo), emissive: 0xffd694, emissiveMap: smooth(noche), emissiveIntensity: 0, vertexColors: true, side: T.DoubleSide }));
      if (dibujo) NIGHTMATS.push(m); if (g.pos.length) fijo(toMesh(g, m));
    }
    if (window.ZONAS) for (const g of window.ZONAS.build3d({ TS, Geo, rgb, mul, quad4, tri3, obox, prism8, pyramid })) fijo(toMesh(g, plainMat));
    if (window.COSTANERA) for (const g of window.COSTANERA.build3d({ TS, Geo, rgb, mul, quad4, obox, prism8, pyramid })) fijo(toMesh(g, plainMat));
    if (gp.pos.length) fijo(toMesh(gp, plainMat));
    if (window.DESTRUCCION) window.DESTRUCCION.build3d({ scene, mat: plainMat });
    if (window.ARMAS) window.ARMAS.build3d({ scene });
  })();

  // ------------------------------------------------------------ sprites (autos, peatones) y capa de efectos
  // Los sprites van a la altura del techo del auto / la cabeza del peatón; debajo, una caja invisible
  // que solo existe para el mapa de sombras: así cada auto y cada peatón tira su sombra con el sol.
  const sprMats = new Map();
  function sprMat(c) {
    let m = sprMats.get(c);
    if (!m) { m = new T.MeshLambertMaterial({ map: nearest(new T.CanvasTexture(c)), alphaTest: 0.5 }); sprMats.set(c, m); }
    return m;
  }
  const oldShadowMat = new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, map: radial }); // de noche: luz de los faros
  const casterMat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const casterGeo = new T.BoxGeometry(1, 1, 1); casterGeo.translate(0, 0, 0.5);
  function pool(mat, geo, opts) {
    const arr = []; let used = 0;
    return {
      reset() { used = 0; },
      get(m) {
        if (used >= arr.length) { const o = new T.Mesh(geo || unitPlane, mat); Object.assign(o, opts || {}); scene.add(o); arr.push(o); }
        const o = arr[used++]; o.visible = true; if (m) o.material = m; return o;
      },
      finish() { for (let i = used; i < arr.length; i++) arr[i].visible = false; },
    };
  }
  const sprites = pool(null, null, { receiveShadow: true }), shadows = pool(oldShadowMat), casters = pool(casterMat, casterGeo, { castShadow: true, renderOrder: -1 });
  function place(o, x, y, z, a, w, h) { o.position.set(x, -y, z); o.rotation.set(0, 0, -a - Math.PI / 2); o.scale.set(w, h, 1); }
  function caster(x, y, z, a, l, w, h) { const o = casters.get(); o.position.set(x, -y, z); o.rotation.set(0, 0, -a); o.scale.set(l, w, h); }
  let fxTex = null, fxMesh = null;
  function makeFx() {
    if (fxMesh) { scene.remove(fxMesh); fxMesh.material.dispose(); fxTex.dispose(); }
    fxTex = nearest(new T.CanvasTexture(G.fxCanvas));
    fxMesh = new T.Mesh(unitPlane, new T.MeshBasicMaterial({ map: fxTex, transparent: true, depthWrite: false }));
    fxMesh.renderOrder = 5; scene.add(fxMesh);
  }

  // ------------------------------------------------------------ autos y gente en volumen (bloques, estilo juguete)
  // Todo se arma con cubos de un solo InstancedMesh (una sola llamada de dibujo, con sombra): cada cuadro se
  // escriben la matriz y el color de cada pieza. Local: x = adelante, y = costado, z = arriba (px del mundo).
  const BOXN = 9000, boxGeo = new T.BoxGeometry(1, 1, 1);
  const boxMesh = new T.InstancedMesh(boxGeo, new T.MeshLambertMaterial(), BOXN);
  boxMesh.castShadow = true; boxMesh.receiveShadow = true; boxMesh.frustumCulled = false; boxMesh.count = 0;
  boxMesh.setColorAt(0, new T.Color(1, 1, 1)); boxMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); boxMesh.instanceColor.setUsage(T.DynamicDrawUsage);
  scene.add(boxMesh);
  const GENTE = window.GENTE; GENTE.iniciar(scene);
  let boxK = 0, eDark = 1;
  const mE = new T.Matrix4(), mL = new T.Matrix4(), mW = new T.Matrix4(), mT2 = new T.Matrix4();
  const qE = new T.Quaternion(), qL = new T.Quaternion(), qI = new T.Quaternion(), qT = new T.Quaternion();
  const vP = new T.Vector3(), vS = new T.Vector3(), AX_Z = new T.Vector3(0, 0, 1), AX_Y = new T.Vector3(0, 1, 0), ONE = new T.Vector3(1, 1, 1);
  const colCache = new Map(), cTmp = new T.Color();
  function colOf(hex) { let c = colCache.get(hex); if (!c) { c = new T.Color(hex); colCache.set(hex, c); } return c; }
  function ent(x, y, z, a, lying) {
    qE.setFromAxisAngle(AX_Z, -a);
    if (lying) { qT.setFromAxisAngle(AX_Y, -Math.PI / 2); qE.multiply(qT); }
    mE.compose(vP.set(x, -y, z), qE, ONE);
  }
  function put(col, k) {
    if (boxK >= BOXN) return;
    mW.multiplyMatrices(mE, mL); boxMesh.setMatrixAt(boxK, mW);
    cTmp.copy(col); const f = (k === undefined ? 1 : k) * eDark; if (f !== 1) cTmp.multiplyScalar(f);
    boxMesh.setColorAt(boxK++, cTmp);
  }
  // caja fija: centro (lx, ly, lz) y tamaño (sx, sy, sz)
  function part(lx, ly, lz, sx, sy, sz, col, k) { mL.compose(vP.set(lx, ly, lz), qI, vS.set(sx, sy, sz)); put(col, k); }
  // miembro que cuelga de un pivote (hombro, cadera) y se balancea hacia adelante y atrás
  function limb(px, py, pz, sx, sy, len, rot, col, k) {
    qL.setFromAxisAngle(AX_Y, rot); mL.compose(vP.set(px, py, pz), qL, ONE);
    mT2.compose(vP.set(0, 0, -len / 2), qI, vS.set(sx, sy, len)); mL.multiply(mT2); put(col, k);
  }
  const C_TYRE = colOf('#17171c'), C_GLASS = colOf('#22344e'), C_DARK = colOf('#2a2a30'), C_HEAD = colOf('#fff3b0'), C_TAIL = colOf('#e03030'),
    C_WHITE = colOf('#f2f2ee'), C_BLUE = colOf('#2050c0'), C_RED = colOf('#ff2a2a'), C_SIREN = colOf('#3a70ff'), C_GOLD = colOf('#f0c020'), C_EYE = colOf('#1a1a22'), C_GUN = colOf('#1a1a1a');
  // halos: un brillo chico alrededor de cada foco encendido, siempre de cara a la cámara
  const HALON = 400, haloMesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: radial, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), HALON);
  haloMesh.setColorAt(0, new T.Color(1, 1, 1)); haloMesh.frustumCulled = false; haloMesh.count = 0; haloMesh.renderOrder = 4; scene.add(haloMesh);
  let haloK = 0; const mH = new T.Matrix4();
  function halo(x, y, z, r, col, k) { if (haloK >= HALON || k <= 0.01) return; mH.compose(vP.set(x, -y, z), qCam, vS.set(r * 2, r * 2, 1)); haloMesh.setMatrixAt(haloK, mH); haloMesh.setColorAt(haloK++, cTmp.copy(col).multiplyScalar(k)); }
  const C_POLE = colOf('#5d646e'), C_YEL = colOf('#e0b428'), C_LAMP = colOf('#fff0cc'), C_LAMPOFF = colOf('#c9cbc8'), C_BLACK = colOf('#24262b'),
    C_SODIO = colOf('#ffb45c'), C_LED = colOf('#ffe3b4'), SEMA = [colOf('#30e060'), colOf('#ffb020'), colOf('#ff3020')], qF = new T.Quaternion(), axF = new T.Vector3();
  const buses = window.COLECTIVOS.modelo(T, scene, { smooth, smoothK: matchMedia('(pointer: coarse)').matches ? 0.5 : 1 }), UTIL_PARADA = { part, colOf, halo, noche: 0 };
  // columnas de alumbrado y semáforos. Local: x = hacia dónde va el brazo. Al voltearlas caen para el lado del golpe.
  function drawPole(p) {
    qE.setFromAxisAngle(AX_Z, -Math.atan2(p.uy, p.ux));
    if (p.down) { const e = 1 - (1 - p.fall) * (1 - p.fall); qF.setFromAxisAngle(axF.set(Math.sin(p.fa), Math.cos(p.fa), 0), Math.min(1, e) * 1.5); qE.premultiply(qF); }
    mE.compose(vP.set(p.x, -p.y, 0), qE, ONE); eDark = 1;
    const on = nightK > 0.12 && !p.down && !sinLuz(), K = sinLuz() ? 0 : nightK;
    if (p.kind === 'parada') { UTIL_PARADA.noche = K; window.COLECTIVOS.dibujarParada(p, UTIL_PARADA); return; }
    if (p.kind === 'semaforo') {
      const A = p.arm; part(0, 0, 13.5, 1.5, 1.5, 27, C_YEL); part(A / 2, 0, 26.4, A, 1.1, 1.1, C_YEL, 0.92);
      const st = p.down || sinLuz() ? -1 : G.lightState(p.L, p.axis);
      // la cabeza mira al que viene (y local: adelante o atrás según el sentido de la calle)
      const fr = (p.fx * -p.uy + p.fy * p.ux) > 0 ? 1 : -1; // hacia dónde avanza el tránsito, en y local
      for (const [hx, hz] of [[A, 22.2], [0, 15.5]]) {
        part(hx, 0, hz, 2.8, 2.6, 8.4, C_BLACK);
        for (let i = 0; i < 3; i++) { const lit = st === 2 - i; part(hx, fr * 1.25, hz + 2.6 - i * 2.6, 1.9, 0.7, 1.9, SEMA[2 - i], lit ? 1.7 : 0.2); if (hx) part(hx, 0, hz + 4.4, 2.2, 2.2, 0.3, st >= 0 ? SEMA[st] : C_BLACK, st >= 0 ? 1.5 : 1); }
        if (st >= 0 && hx) halo(p.x + p.ux * hx - p.fx * 1.6, p.y + p.uy * hx - p.fy * 1.6, hz + 5, 6 + 3 * K, SEMA[st], 0.28 + 0.4 * K);
      }
      return;
    }
    if (p.kind === 'globo') { // farol bajo de paseo
      part(0, 0, 0.8, 2.6, 2.6, 1.6, C_BLACK); part(0, 0, 7.5, 0.9, 0.9, 15, C_BLACK); part(0, 0, 16, 3.2, 3.2, 3.2, on ? C_LAMP : C_WHITE, on ? 1 + K * 0.5 : 1); part(0, 0, 18, 2, 2, 0.6, C_BLACK);
      if (on) { halo(p.x, p.y, 16.4, 9, C_LED, 0.6 * K); addLight(p.x, p.y, 0, 74, 1.9, 1.45, 0.9, 0, 1, 0, 1, 24); }
      return;
    }
    if (p.kind === 'parterre') {
      part(0, 0, 1.2, 3.4, 3.4, 2.4, C_YEL, 0.75); part(0, 0, 17.5, 1.7, 1.7, 35, C_YEL); part(0, 0, 35, 27, 1.1, 1.1, C_YEL, 0.95);
      for (const sg of [1, -1]) {
        part(sg * 13.5, 0, 35, 6.4, 3, 1.3, C_POLE); part(sg * 13.6, 0, 34.2, 5, 2.2, 0.5, on ? C_LAMP : C_LAMPOFF, on ? 1 + K * 0.7 : 1);
        if (on) halo(p.x + p.ux * sg * 13.6, p.y + p.uy * sg * 13.6, 33.6, 11, C_SODIO, 0.62 * K);
      }
      if (on) addLight(p.x, p.y, 0, 132, 2.05, 1.3, 0.62, 0, p.ux, p.uy, 0.92, 33);
      return;
    }
    part(0, 0, 1, 2.6, 2.6, 2, C_POLE, 0.8); part(0, 0, 14.5, 1.3, 1.3, 29, C_POLE); part(5.5, 0, 29.2, 12, 0.9, 0.9, C_POLE);
    part(12.5, 0, 29.3, 5.6, 2.7, 1.1, C_POLE, 1.15); part(12.6, 0, 28.6, 4.4, 2, 0.5, on ? C_LAMP : C_LAMPOFF, on ? 1 + K * 0.7 : 1);
    if (on) { halo(p.x + p.ux * 12.6, p.y + p.uy * 12.6, 28.2, 9, C_LED, 0.55 * K); addLight(p.x + p.ux * 15, p.y + p.uy * 15, 0, 108, 2.15, 1.6, 1.0, 0, p.ux, p.uy, 1, 28); }
  }
  // los vehículos con modelo propio (vehiculos.js): una malla instanciada por tipo
  const VEH = window.VEHICULOS, FLOTA = VEH.flota(T, scene, () => PB), qB = new T.Quaternion(), mV = new T.Matrix4(), EST = { a: '', b: '', oscuro: 1, faros: 0, freno: 0, baliza: 0 };
  // dibuja un modelo cualquiera en un lugar, con cabeceo (trompa arriba) y banco (inclinado a la derecha). e: { a, b, faros, freno, baliza, oscuro }
  function modelo(id, x, y, z, a, cabeceo, banco, e) {
    qE.setFromAxisAngle(AX_Z, -a); if (cabeceo) qE.multiply(qB.setFromAxisAngle(AX_Y, -cabeceo)); if (banco) qE.multiply(qB.setFromAxisAngle(AX_X, banco));
    mE.compose(vP.set(x, -y, z), qE, ONE); FLOTA.poner(id, mE, e || {}, PB && PZ.activo);
  }
  function drawVehiculo(c, flash, mine) {
    const f = VEH.FICHAS[c.type] || {}, vivo = !c.wreck, anda = vivo && (c.mode === 'ai' || c.mode === 'cop' || mine), dt = Math.min(0.1, Math.max(0.001, tNow - (c.dibT || 0)));
    // la carrocería se hamaca: en la curva se vuelca para afuera (las motos, para adentro) y al frenar baja la trompa
    const v = Math.hypot(c.vx, c.vy) * (c.vf < 0 ? -1 : 1), da = Math.atan2(Math.sin(c.a - (c.dibA ?? c.a)), Math.cos(c.a - (c.dibA ?? c.a))) / dt, dv = (v - (c.dibV ?? v)) / dt, tope = (q, l) => Math.max(-l, Math.min(l, q));
    const bw = f.moto && f.w < 7 ? tope(da * v * 0.0021, 0.6) : f.agua ? tope(da * v * 0.0011, 0.22) : tope(-da * v * 0.00028, 0.06), cw = f.agua ? 0 : tope(dv * 0.00013, 0.035);
    if (dt < 0.1 && vivo) { const q = Math.min(1, dt * 9); c.banco = (c.banco || 0) + (bw - (c.banco || 0)) * q; c.cabeceo = (c.cabeceo || 0) + (cw - (c.cabeceo || 0)) * q; } else c.banco = c.cabeceo = 0;
    c.dibA = c.a; c.dibV = v; c.dibT = tNow;
    EST.a = c.wreck ? '#6a5a50' : c.color; EST.b = c.color2; EST.oscuro = c.wreck ? 0.3 : 1; EST.faros = anda ? 0.35 + nightK * 1.3 : 0; EST.freno = anda ? (c.brake ? 1.3 : 0.12 + nightK * 0.45) : 0;
    EST.baliza = !vivo ? 0 : c.cop ? (c.mode === 'cop' || mine ? (flash ? 1 : 2) : 0) : f.destella && (anda || c.mission) && (tNow * 1.6 + c.l) % 1 < 0.5 ? 3 : 0;
    if (f.agua) { window.LANCHAS.dibujar(DB, c, mine, EST); return; }
    modelo(c.type, c.x, c.y, c.z || 0, c.a, c.cabeceo, c.banco, EST);
    if (f.moto && anda) { const [ax, az] = f.asiento; mV.makeTranslation(ax, 0, az); mE.multiply(mV); EST.a = mine ? (G.player.spr.o || PLY_O).shirt : c.ropa || (c.ropa = CAMPERAS[Math.floor(Math.random() * CAMPERAS.length)]); EST.b = c.casco || (c.casco = CASCOS[Math.floor(Math.random() * CASCOS.length)]); FLOTA.poner('_piloto', mE, EST); }
  }
  const CASCOS = ['#25262b', '#25262b', '#c8202a', '#2458b8', '#e9eaea', '#f0c020'], CAMPERAS = ['#25262b', '#3a4a6a', '#8a2a2a', '#e8e4d8', '#2f6a4a', '#d8742a', '#5a5f67'];
  function drawCar(c, flash, isPlayer) {
    if (c.fly) drawAvion(c);
    else if (c.type === 'bus') buses.poner(c, nightK); // colectivos.js
    else if (FLOTA.tiene(c.type)) drawVehiculo(c, flash, isPlayer);
    eDark = 1;
  }
  // estela y espuma: manchas claras acostadas sobre el agua
  const ESTELA = (() => { const N = 900, m = new T.InstancedMesh(unitPlane, new T.MeshBasicMaterial({ map: radial, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), N); m.setColorAt(0, new T.Color(1, 1, 1)); m.frustumCulled = false; m.renderOrder = 2; m.count = 0; scene.add(m); let n = 0;
    return { poner(x, y, a, l, w, k) { if (n >= N || k <= 0.01) return; mV.compose(vP.set(x, -y, 0.7), qB.setFromAxisAngle(AX_Z, -a), vS.set(l, w, 1)); m.setMatrixAt(n, mV); m.setColorAt(n++, cTmp.setRGB(0.62 * k, 0.68 * k, 0.7 * k).multiplyScalar(1 - 0.72 * nightK)); }, finish() { m.count = n; n = 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }; })();
  // tubo entre dos puntos en coordenadas del modelo que se está dibujando (remos, brazos)
  const vA = new T.Vector3(), vB = new T.Vector3(), VX = new T.Vector3(1, 0, 0);
  function barra(ax, ay, az, bx, by, bz, w, h, col) { vA.set(ax, ay, az); vB.set(bx, by, bz).sub(vA); const l = vB.length(); vA.addScaledVector(vB, 0.5); mL.compose(vA, qL.setFromUnitVectors(VX, vB.multiplyScalar(1 / l)), vS.set(l, w, h)); put(col, 1); }
  const DB = { modelo, barra, part, ent, colOf, estela: ESTELA.poner, halo, get K() { return nightK; }, get t() { return tNow; } };
  // aviones: avioneta de ala alta y avión de línea, con cabeceo, alabeo y hélice
  const AX_X = new T.Vector3(1, 0, 0), C_AVW = colOf('#f2f4f6'), C_AVG = colOf('#aab2ba'), C_AVB = colOf('#2a6ac8'), C_AVY = colOf('#7ec8f0');
  function drawAvion(c) {
    const body = c.wreck ? colOf('#4a4440') : colOf(c.color), blanco = c.wreck ? body : C_AVW, gira = (c.gas || 0) > 0.02 && !c.wreck;
    qE.setFromAxisAngle(AX_Z, -c.a); qT.setFromAxisAngle(AX_Y, -(c.cabeceo || 0)); qE.multiply(qT); qT.setFromAxisAngle(AX_X, (c.banco || 0)); qE.multiply(qT);
    mE.compose(vP.set(c.x, -c.y, c.z || 0), qE, ONE); eDark = c.wreck ? 0.4 : 1;
    if (c.type === 'avion') {
      part(3, 0, 7, 24, 6.4, 6.4, blanco); part(3, 0, 5.6, 24.4, 6.6, 1.5, body); part(-10, 0, 7.6, 8, 4.6, 4.8, blanco); part(-17, 0, 8, 10, 2.8, 3.2, blanco); part(-13, 0, 6.8, 18, 3, 1, body);
      part(17, 0, 6.6, 6, 5.2, 4.8, body); part(20.4, 0, 6.6, 1.6, 2.2, 2.2, C_DARK);
      part(8, 0, 10.4, 7, 5.6, 2.6, C_GLASS); part(0, 0, 10.4, 9, 6.6, 2, C_GLASS);
      part(3, 0, 12.4, 9.4, 60, 1.2, blanco); part(3, 27, 12.5, 9.6, 7, 1.3, body); part(3, -27, 12.5, 9.6, 7, 1.3, body); part(-2.6, 0, 12.2, 2, 44, 0.8, C_AVG);
      for (const s of [1, -1]) { part(4, s * 9, 9.4, 1, 12, 0.7, C_AVG); part(3.5, s * 5.6, 1.7, 3.4, 1.5, 3.4, C_TYRE); part(3.5, s * 4.4, 3.8, 1, 1, 3, C_AVG); }
      part(16, 0, 1.6, 3, 1.4, 3, C_TYRE); part(16, 0, 3.6, 0.8, 0.8, 2.6, C_AVG);
      part(-20, 0, 9, 5.6, 21, 0.9, blanco); part(-21, 0, 13, 5, 0.9, 8, body); part(-22.4, 0, 16.4, 3, 0.9, 3, blanco);
      qL.setFromAxisAngle(AX_X, gira ? tNow * 47 : 0.5); for (const k of [0, 1]) { if (k && !gira) break; if (k) { qT.setFromAxisAngle(AX_X, Math.PI / 2); qL.multiply(qT); } mL.compose(vP.set(21.4, 0, 6.6), qL, vS.set(0.5, 1.5, 15)); put(C_DARK, 1); }
    } else {
      const b = blanco;
      part(6, 0, 15, 136, 15, 17, b); part(6, 0, 15, 136, 17.6, 13, b); part(77, 0, 14.4, 8, 12.6, 13, b); part(83, 0, 13.4, 5, 8, 9, b); part(-68, 0, 17, 14, 11, 12, b); part(-79, 0, 18.6, 10, 7, 8, b);
      part(80, 0, 19, 4, 9, 2.6, C_GLASS); part(4, 0, 17, 128, 17.8, 1.7, C_GLASS); part(2, 0, 13, 140, 17.8, 1.6, c.wreck ? body : C_AVY); part(-2, 0, 11.2, 136, 17.7, 1, c.wreck ? body : C_AVB);
      for (const s of [1, -1]) { // alas en flecha, por tramos
        for (let k = 0; k < 20; k++) part(9 - k * 2.1, s * (10 + k * 4.1), 10.6 + k * 0.28, 32 - k * 1.05, 4.3, 1.8 - k * 0.04, k > 17 ? (c.wreck ? body : C_AVB) : b);
        for (let k = 1; k < 18; k++) part(9 - k * 2.1 - 16 + k * 0.52, s * (10 + k * 4.1), 10.7 + k * 0.28, 2, 4.3, 1.9, C_AVG);
        part(-32, s * 88, 19, 7, 0.9, 8, c.wreck ? body : C_AVB); part(14, s * 33, 7, 20, 8.6, 8.6, b); part(24.4, s * 33, 7, 1, 7.4, 7.4, C_DARK); part(3, s * 33, 7, 4, 6, 6, C_AVG);
        for (let k = 0; k < 9; k++) part(-73 - k * 1.5, s * (5 + k * 3.6), 20 + k * 0.2, 15 - k * 0.9, 3.8, 1.2, b); part(0, s * 13, 3, 8, 3.6, 6, C_TYRE); part(0, s * 13, 7, 2, 2, 6, C_AVG);
      }
      for (let k = 0; k < 11; k++) part(-73 - k * 1.6, 0, 24 + k * 2.6, 20 - k * 1.1, 1.4, 2.8, c.wreck ? body : k % 5 === 2 || k % 5 === 3 ? C_AVY : C_AVB);
      part(66, 0, 2.6, 5, 3, 5, C_TYRE); part(66, 0, 6.4, 1.6, 1.6, 5, C_AVG);
    }
    eDark = 1; if (c.wreck) return;
    const f = TIP[c.type], ca = Math.cos(c.a), sa = Math.sin(c.a), z = (c.z || 0) + (c.type === 'jet' ? 19 : 12.5), on = (tNow % 1.1) < 0.12;
    if (nightK > 0.05) for (const s of [1, -1]) halo(c.x - sa * f * s - ca * (c.type === 'jet' ? 31 : -3), c.y + ca * f * s - sa * (c.type === 'jet' ? 31 : -3), z, 6, s > 0 ? SEMA[0] : SEMA[2], 0.8 * nightK);
    if (on && (gira || c.z > 0)) halo(c.x - ca * c.l * 0.44, c.y - sa * c.l * 0.44, z + 4, 9, C_WHITE, 0.9);
  }
  const TIP = { avion: 30, jet: 88 };
  // pluma o vara que sale de un pivote y se abre hacia los costados
  function pluma(px, py, pz, ang, len, w, col) {
    qL.setFromAxisAngle(AX_X, ang); mL.compose(vP.set(px, py, pz), qL, ONE); mT2.compose(vP.set(0, 0, len / 2), qI, vS.set(0.7, w, len)); mL.multiply(mT2); put(col, 1);
  }
  // estandarte de cada comparsa: dos cañas y un paño con el nombre (una textura por grupo)
  const DC = { alto: 0, part, limb, pluma, colOf, halo, addLight, ent: (x, y, z, a) => ent(x, y, z + DC.alto, a) };
  const COMP = (vis, x, y, r) => { DC.vis = vis; DC.K = nightK; DC.t = tNow; DC.cerca = (px, py, m) => Math.hypot(px - x, py - y) < r + m; return DC; };
  const ESTAND = [];
  if (window.CORSOS) window.CORSOS.cartel = (D, i, p, a, g) => {
    let m = ESTAND[i];
    if (!m) { const t = smooth(cv(512, 128, q => { q.fillStyle = g.c[0]; q.fillRect(0, 0, 512, 128); q.strokeStyle = g.c[2]; q.lineWidth = 12; q.strokeRect(8, 8, 496, 112); q.fillStyle = '#fff'; q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = 8; q.font = '900 76px "Arial Narrow", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.strokeText(g.n, 256, 68, 460); q.fillText(g.n, 256, 68, 460); }));
      m = ESTAND[i] = new T.Mesh(unitPlane, new T.MeshLambertMaterial({ map: t, emissive: 0x555555, emissiveMap: t, side: T.DoubleSide })); m.scale.set(38, 10, 1); scene.add(m); }
    m.visible = true; m.seen = frame; m.position.set(p[0], -p[1], 23); m.quaternion.copy(qParado);
  };
  // paracaídas de gajos, con las cuerdas hasta los hombros
  function drawParacaidas(p) {
    ent(p.x, p.y, p.z, 0); const k = Math.min(1, p.para.ab / 0.7), z = 34, cs = [C_TAIL, C_WHITE, C_GOLD, C_AVB]; if (k < 0.15) return;
    for (let i = -3; i <= 3; i++) { const u = i / 3.4; part(0, u * 19 * k, z - u * u * 9, 15 * k, 6.2 * k, 1.4, cs[(i + 4) % 4]); part(0, u * 19 * k, z + 1.4 - u * u * 9, 9 * k, 6 * k, 1.4, cs[(i + 4) % 4]); }
    for (const s of [1, -1]) for (const q of [1, -1]) for (let j = 1; j < 8; j++) part(q * j * 0.8 * k, s * (2 + j * 2 * k), 8 + j * 2.4, 0.4, 0.4, 2.6, C_DARK);
  }
  function drawPed(p, o, gun) {
    const z = p.z || 0;
    if (p.dead && !p.stand) { ent(p.x, p.y, z + 1.3, p.a, true); eDark = 0.8; }
    else ent(p.x, p.y, z, p.a);
    const pg = CL.lluvia > 0.1 && p !== G.player && !p.canasto && !p.stand ? window.CLIMA.paraguas(p) : null;
    if (pg) { const c = colOf(pg); part(2.2, 1.6, 9.5, 0.45, 0.45, 9, C_DARK); part(1.4, 0.8, 13.2, 9.6, 5.4, 0.8, c, 0.92); part(1.4, 0.8, 13.2, 5.4, 9.6, 0.8, c, 0.92); part(1.4, 0.8, 13.9, 6.8, 6.8, 0.8, c); part(1.4, 0.8, 14.6, 3.2, 3.2, 0.8, c, 1.1); }
    GENTE.dibujar(p, o, gun && !p.dead); // el cuerpo, la ropa y lo que lleva (gente.js)
    if (gun && !p.dead) mE.copy(GENTE.cuerpo);
    if (gun && !p.dead && !(p === G.player && window.ARMAS && window.ARMAS.mano(part, colOf, barra))) part(4.2, 3.05, 7.4, 2.2, 0.7, 0.9, C_GUN);
    if (p.canasto) { // sombrilla a gajos, para encontrarla de lejos
      part(-4, 3, 8, 0.6, 0.6, 16, C_WHITE); for (const [q, w, z] of [[0, 15, 15.6], [1, 11.5, 16.5], [0, 7.5, 17.4], [1, 3, 18.2]]) part(-4, 3, z, w, w, 1, q ? C_WHITE : C_TAIL);
    }
    if (p.canasto) { part(2.6, 0, 5.2, 2.6, 4.2, 2, colOf('#c89a50')); part(2.6, 0, 6.3, 2.2, 3.8, 0.5, colOf('#f0d090')); } // canasto de chipá
    eDark = 1;
  }
  // ------------------------------------------------------------ cuadro
  let iw = 400, ih = 300;
  function resize(w, h) {
    iw = w; ih = h;
    const dpr = window.devicePixelRatio || 1;
    devW = Math.max(1, Math.floor(innerWidth * dpr)); devH = Math.max(1, Math.floor(innerHeight * dpr));
    // tamaño del pixel: entero (pantalla / pixel interno), apuntando a ~500-720 líneas de alto
    pixK = POST.pixel > 0 ? POST.pixel : Math.max(1, Math.floor(devH / 500));
    // tope de píxeles según la calidad (y lo que aguante el equipo); en ultra, si sobra lugar, se dibuja más grande y se achica
    const k = Math.min(POST.extra, Math.sqrt(POST.mp * 1e6 / (devW * devH))) * autoK; devW = Math.max(1, Math.round(devW * k)); devH = Math.max(1, Math.round(devH * k));
    if (!POST.enabled) pixK = 1;
    inW = Math.ceil(devW / pixK); inH = Math.ceil(devH / pixK);
    renderer.setSize(devW, devH, false);
    camera.aspect = devW / devH; camera.updateProjectionMatrix();
    makeTargets(); makeFx();
  }
  // nivel de calidad del menú (los números están en calidad.js)
  function setCalidad(n) {
    const N = CAL.NIVELES[n] || CAL.NIVELES.alta; autoK = 1; Object.assign(med, { ms: 0, n: -120, fin: false, antes: 0, bien: 0, subio: 0 });
    for (const k of ['mp', 'extra', 'msaa', 'vol', 'bloom', 'ao', 'filo', 'copas']) POST[k] = N[k];
    CAL.U.uDet.value = N.detalle;
    if (N.sombra && N.sombra !== SHADOW_RES) { SHADOW_RES = N.sombra; sun.shadow.mapSize.set(SHADOW_RES, SHADOW_RES); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (renderer.shadowMap.enabled !== !!N.sombra) { renderer.shadowMap.enabled = !!N.sombra; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  }
  // Si el juego viene lento, baja de a poco la resolución (nunca más de la mitad). Si bajarla no lo acelera, el freno
  // no es la placa de video: vuelve atrás y no insiste.
  const med = { t: 0, ms: 0, n: -120, antes: 0, fin: false, bien: 0, subio: 0 }; // n arranca negativo: los primeros cuadros arman la ciudad
  function medir(ahora) {
    const dt = ahora - med.t; med.t = ahora; if (med.fin || dt > 250 || dt <= 0) return; // pausas y pestaña escondida no cuentan
    if (++med.n <= 0) return; med.ms += dt; if (med.n < 150) return;
    const m = med.ms / med.n; med.ms = 0; med.n = 0;
    if (med.antes && m > med.antes * 0.94) { autoK = Math.min(1, autoK / 0.84); med.fin = true; resize(iw, ih); return; }
    med.antes = 0; med.bien = m < 18.5 ? med.bien + 1 : 0;
    if (autoK < 1 && med.bien >= 5 && med.subio < 2) { med.subio++; med.bien = 0; autoK = Math.min(1, autoK / 0.84); resize(iw, ih); return; } // fue un bache: prueba volver a subir
    if (m > 25 && autoK > 0.55) { med.antes = m; autoK *= 0.84; resize(iw, ih); }
  }
  // las 4 esquinas de la pantalla proyectadas sobre el plano z (en 2D: y hacia el sur)
  const ESQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function esquinas(z) {
    return ESQ.map(([nx, ny]) => {
      _v.set(nx, ny, 0.5).unproject(camera).sub(camera.position);
      const t = _v.z < -1e-4 ? (z - camera.position.z) / _v.z : 4000;
      return [camera.position.x + _v.x * t, -(camera.position.y + _v.y * t)];
    });
  }
  // ¿el rectángulo toca lo que se ve del piso (cuadrilátero convexo q), con m de margen? Con la cámara girada evita dibujar las puntas del rectángulo que lo contiene.
  function toca(q, x0, y0, x1, y1, m) {
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) & 3], c = q[(i + 2) & 3]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if ((c[0] - a[0]) * nx + (c[1] - a[1]) * ny > 0) { nx = -nx; ny = -ny; } // que la normal apunte para afuera
      if (((nx > 0 ? x0 : x1) - a[0]) * nx + ((ny > 0 ? y0 : y1) - a[1]) * ny > m) return false;
    }
    return true;
  }
  // lo que entra en la vista en primera persona, hasta R px: un trapecio que arranca un poco atrás de los ojos
  const FP_CASAS = 1750, FP_CALLES = 1100, EJES_FP = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0))); // de cámara a x adelante, y izquierda, z arriba
  function abanico(F, R, atras = 130) {
    const t = Math.min(3, Math.tan(F.fov * Math.PI / 360) * camera.aspect / Math.max(0.2, Math.cos(F.pitch))) * 1.05, w1 = atras + (R + atras) * t, x0 = F.x - F.fx * atras, y0 = F.y - F.fy * atras, x1 = F.x + F.fx * R, y1 = F.y + F.fy * R;
    return [[x0 + F.fy * atras, y0 - F.fx * atras], [x0 - F.fy * atras, y0 + F.fx * atras], [x1 - F.fy * w1, y1 + F.fx * w1], [x1 + F.fy * w1, y1 - F.fx * w1]];
  }
  const U_TIME = { value: 0 }, U_PLY = { value: new T.Vector3() }, U_VTO = { value: new T.Vector2(0.8, -0.6) }; // U_VTO: hacia dónde y cuánto dobla el viento las copas
  const clima = C3.crear(T, scene, { tiempo: U_TIME, celular: matchMedia('(pointer: coarse)').matches }); let enLoAlto = false, antesT = 0;
  const altura = window.ALTURA && window.ALTURA.crear(T, scene, G);
  const CAR_H = 1.5 * FLOOR / 3, PED_H = 1.7 * FLOOR / 3, PLY_O = { shirt: '#30c0e8', pants: '#2a3a6a', skin: '#d8a878', hair: '#1a1a1a' };
  function render() {
    frame++; builtBlocks = 0;
    tNow = performance.now() / 1000; medir(tNow * 1000);
    const cam = G.cam, player = G.player, zoom = cam.zoom, view = G.view;
    view.w = iw / zoom; view.h = ih / zoom; view.scale = G.baseScale * zoom;
    const baseZ = (player.car ? player.car.z : player.z) || 0;
    const giro = cam.giro, tilt = cam.tilt, sg = Math.sin(giro), cg = Math.cos(giro);
    const fp = cam.fp, camD = view.h / 2 / TAN, camH = fp ? fp.z : camD * Math.cos(tilt) + baseZ;
    if (!fp) orientar(giro, tilt); else orientar(fp.giro, Math.PI / 2 + fp.pitch);
    U_FP.value = fp ? 1 : 0; GENTE.talla = fp ? fp.talla : 1;
    const sh = G.shake() > 0 ? G.shake() * 8 : 0;
    const cx = cam.x + (sh ? (Math.random() * 2 - 1) * sh : 0), cy = cam.y + (sh ? (Math.random() * 2 - 1) * sh : 0);
    if (fp) { // primera persona: la cámara en los ojos
      camera.position.set(fp.x, -fp.y, fp.z); if (sh) camera.position.add(_v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(Math.min(0.9, sh * 0.2)));
      camera.quaternion.copy(qCam); camera.fov = fp.fov; camera.near = 1; camera.far = 7000;
    } else {
    camera.fov = FOV; camera.position.set(cx - camD * Math.sin(tilt) * sg, -cy - camD * Math.sin(tilt) * cg, camH); camera.up.set(sg, cg, 0); camera.lookAt(cx, -cy, baseZ);
    camera.near = baseZ > 620 ? 160 : 8; camera.far = camD * 3 + 400 + baseZ * 2.5; }
    U_TANY.value = Math.tan(camera.fov * Math.PI / 360); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    CAM_R.setFromMatrixColumn(camera.matrixWorld, 0); CAM_U.setFromMatrixColumn(camera.matrixWorld, 1); CAM_F.setFromMatrixColumn(camera.matrixWorld, 2).negate();
    // zona visible a nivel del suelo: se proyectan las 4 esquinas de la pantalla sobre el piso (trapecio) y se toma su rectángulo
    let gx0 = Infinity, gy0 = Infinity, gx1 = -Infinity, gy1 = -Infinity;
    const piso = fp ? abanico(fp, FP_CASAS) : esquinas(0), pisoC = fp ? abanico(fp, FP_CALLES) : piso;
    for (const [px, py] of piso) {
      gx0 = Math.min(gx0, px); gx1 = Math.max(gx1, px); gy0 = Math.min(gy0, py); gy1 = Math.max(gy1, py);
    }
    // lo alto que asoma por abajo de la pantalla (del lado de la cámara)
    if (!fp) { if (sg > 0) gx0 -= 60 * sg; else gx1 -= 60 * sg;
    if (cg > 0) gy1 += 60 * cg; else gy0 += 60 * cg; }
    const gw = gx1 - gx0, gh = gy1 - gy0, vcx = gx0 + gw / 2, vcy = gy0 + gh / 2;
    view.cx = vcx; view.cy = vcy; view.gw = gw; view.gh = gh;
    // para el juego (dónde puede aparecer gente sin que se note) cuenta solo lo cercano: si no, las veredas de adelante quedan vacías
    if (fp) { const l = abanico(fp, 760), X = l.map(p => p[0]), Y = l.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); view.cx = (a + b) / 2; view.cy = (c + d) / 2; view.gw = b - a; view.gh = d - c; }
    water.follow(fp ? fp.x : vcx, fp ? fp.y : vcy);
    const lejos = altura && altura.activo(baseZ); // arriba de las nubes: el piso de altura.js, sin cuadras ni gente
    if (fijosVer === !!lejos) { fijosVer = !lejos; for (const m of FIJOS) m.visible = fijosVer; }
    if (altura) { if (lejos) altura.piso(gx0, gy0, gw, gh, vcx, vcy); else if (fp) { const q = abanico(fp, 3000), x = Math.min(...q.map(p => p[0])), y = Math.min(...q.map(p => p[1])); altura.piso(x, y, Math.max(...q.map(p => p[0])) - x, Math.max(...q.map(p => p[1])) - y, fp.x, fp.y); } else altura.soltar(); }
    for (const c of G.chunks.values()) { if (c.mesh) c.mesh.visible = false; if (c.veg) c.veg.visible = false; }
    const c0x = Math.floor((gx0 - 32) / CPX), c1x = Math.floor((gx0 + gw + 32) / CPX), c0y = Math.floor((gy0 - 32) / CPX), c1y = Math.floor((gy0 + gh + 32) / CPX);
    const cuadras = []; for (let y = c0y; y <= c1y; y++) for (let x = c0x; x <= c1x; x++) cuadras.push([x, y]);
    // en primera persona se ve mucho más lejos: de las cuadras que faltan se arma una por cuadro, de la más cercana a la más lejana (abajo está el piso de altura.js)
    let arma = 1; if (fp) { const d = q => (q[0] * CPX + CPX / 2 - fp.x) ** 2 + (q[1] * CPX + CPX / 2 - fp.y) ** 2; cuadras.sort((a, b) => d(a) - d(b)); }
    for (const [x, y] of cuadras) {
      if (lejos) break; if (!G.inMap(x, y) || !toca(pisoC, x * CPX, y * CPX, (x + 1) * CPX, (y + 1) * CPX, 90)) continue;
      if (fp && !G.chunks.has(y * 4096 + x) && Math.hypot(x * CPX + CPX / 2 - fp.x, y * CPX + CPX / 2 - fp.y) > CPX * 0.75 && --arma < 0) continue;
      const c = G.getChunk(x, y);
      if (!c.mesh) {
        c.tex = groundTex(c.cv);
        c.mesh = new T.Mesh(unitPlane, pisoDe(c));
        c.mesh.position.set(x * CPX + CPX / 2, -(y * CPX + CPX / 2), 0); c.mesh.scale.set(CPX, CPX, 1);
        c.mesh.receiveShadow = true;
        c.mesh.matrixAutoUpdate = false; c.mesh.updateMatrix(); scene.add(c.mesh);
        if (!c.veg && (c.veg = buildVeg(c.trees))) scene.add(c.veg);
      }
      if (c.dirty) { c.tex.needsUpdate = true; c.dirty = false; }
      c.mesh.visible = true; c.seen = frame;
      if (c.veg) c.veg.visible = true;
    }
    if (fp) G.prefetch(fp.x - 300, fp.y - 300, 600, 600); else if (!lejos) G.prefetch(gx0, gy0, gw, gh);
    for (const b of blocks.values()) b.group.visible = false;
    const m = lejos ? 0 : fp ? 150 : Math.max(gw, gh) * 0.35;
    const b0x = Math.floor((gx0 - m) / CPX), b1x = Math.floor((gx0 + gw + m) / CPX), b0y = Math.floor((gy0 - m) / CPX), b1y = Math.floor((gy0 + gh + m) / CPX);
    // primero las manzanas del centro, después las de los bordes
    const order = [];
    for (let y = b0y; y <= b1y; y++) for (let x = b0x; x <= b1x; x++) if (!lejos && G.inMap(x, y) && toca(piso, x * CPX, y * CPX, (x + 1) * CPX, (y + 1) * CPX, m)) order.push([x, y, (x * CPX + CPX / 2 - (fp ? fp.x : vcx)) ** 2 + (y * CPX + CPX / 2 - (fp ? fp.y : vcy)) ** 2]);
    order.sort((a, b) => a[2] - b[2]);
    for (const [x, y] of order) getBlock(x, y);
    // autos y peatones
    sprites.reset(); shadows.reset(); casters.reset(); boxK = 0; haloK = 0; nLights = 0; GENTE.cuadro(tNow); FLOTA.reset(); buses.empezar();
    const vis = fp ? (x, y) => { const dx = x - fp.x, dy = y - fp.y; return dx * fp.fx + dy * fp.fy > -90 && dx * dx + dy * dy < 1e6; } : (x, y) => !lejos && x > gx0 - 40 && y > gy0 - 40 && x < gx0 + gw + 40 && y < gy0 + gh + 40;
    const flash = (G.frameNo() >> 3) & 1;
    for (const c of G.cars) {
      if (!vis(c.x, c.y) && !(c.fly && (c === player.car || c.z > 60 && Math.hypot(c.x - cam.x, c.y - cam.y) < view.w || Math.abs(c.x - vcx) < gw / 2 + 200 && Math.abs(c.y - vcy) < gh / 2 + 200))) continue; // en el aire no vale lo que se ve del piso
      const siren = c.cop && !c.wreck && (c.mode === 'cop' || c === player.car);
      if (!fp || c !== player.car) drawCar(c, siren && flash, c === player.car);
      if (nightK > 0.05 && !c.wreck && !(c.burn > 0) && (c.mode === 'ai' || c.mode === 'cop' || c === player.car) && !(c.z > 60 && c.fly)) {
        const f = c.l / 2, ca = Math.cos(c.a), sa = Math.sin(c.a), mine = c === player.car;
        addLight(c.x + ca * f, c.y + sa * f, c.z || 0, mine ? fp ? 260 : 150 : 96, mine ? 1.9 : 1.25, mine ? 1.75 : 1.12, mine ? 1.35 : 0.85, 1, ca, sa, 1, 12);
        const ff = VEH.FICHAS[c.type] || {}, w = ff.moto || ff.agua ? 0 : c.w * 0.31;
        for (const sg of w ? [1, -1] : [1]) { halo(c.x + ca * (f + 0.6) - sa * w * sg, c.y + sa * (f + 0.6) + ca * w * sg, (c.z || 0) + 3.4, 4, C_HEAD, 0.5 * nightK); halo(c.x - ca * (f + 0.6) - sa * w * sg, c.y - sa * (f + 0.6) + ca * w * sg, (c.z || 0) + 3.4, 3.4, C_RED, (c.brake ? 0.75 : 0.3) * nightK); }
      }
    }
    for (const p of G.peds) {
      if (!vis(p.x, p.y)) continue;
      const o = p.spr && p.spr.o;
      if (o && !p.mission) { drawPed(p, o, p.cop && !p.dead); continue; }
      const img = p.dead ? p.spr.dead : p.spr.frames[Math.floor(p.anim) % 4];
      // objetos de misión (bolsas, íconos, dadores): cartelitos parados mirando a la cámara
      const o2 = sprites.get(sprMat(img)); o2.position.set(p.x, -p.y, (p.z || 0) + img.height * 0.5 * 0.86 + 0.4);
      o2.quaternion.copy(qParado); o2.scale.set(img.width, img.height, 1);
    }
    if (fp) window.PRIMERA.dibujar({ marco(x, y, z, a, cab, ban) { qE.setFromAxisAngle(AX_Z, -a); if (cab) qE.multiply(qB.setFromAxisAngle(AX_Y, -cab)); if (ban) qE.multiply(qB.setFromAxisAngle(AX_X, ban)); mE.compose(vP.set(x, -y, z), qE, ONE); eDark = 1; return mE; }, camara(s) { qE.copy(qCam).multiply(EJES_FP); mE.compose(camera.position, qE, vS.set(s, s, s)); eDark = 1; return mE; }, mE, part, barra, colOf, halo, scene, modelo, get K() { return nightK; } });
    else if (!player.car && !player.bus && !player.baile) drawPed(player, player.spr.o || PLY_O, !player.dead && !player.para);
    if (player.para) drawParacaidas(player);
    for (const m of ESTAND) if (m) m.visible = false;
    if (window.CORSOS && window.CORSOS.dibujar && window.ZONAS && window.ZONAS.corso) window.CORSOS.dibujar(COMP(vis, vcx, vcy, Math.max(gw, gh) / 2));
    // columnas: las que se ven, y un margen para que su luz entre en cuadro
    if (fp) G.polesNear(fp.x, fp.y, 950, p => { if (vis(p.x, p.y)) drawPole(p); });
    else if (!lejos) G.polesNear(vcx, vcy, Math.hypot(gw, gh) / 2 + 130, p => { if (p.x > gx0 - 130 && p.x < gx0 + gw + 130 && p.y > gy0 - 130 && p.y < gy0 + gh + 130) drawPole(p); });
    const XF = { halo, addLight, K: sinLuz() ? 0 : nightK, warm: C_SODIO, led: C_LED, red: SEMA[2], neon: colOf('#ff3a78'), vis: fp ? vis : (x, y) => !lejos && x > gx0 - 130 && x < gx0 + gw + 130 && y > gy0 - 130 && y < gy0 + gh + 130 };
    if (window.LUGARES3D) window.LUGARES3D.frame(XF);
    if (window.PUENTE3D) window.PUENTE3D.frame(XF);
    if (window.ZONAS) window.ZONAS.frame(XF);
    if (window.ARMAS) window.ARMAS.frame(XF);
    if (window.ZOMBIES) window.ZOMBIES.frame(XF);
    clima.luz(addLight);
    if (window.LANCHAS) window.LANCHAS.escena(DB, vis);
    if (window.VEHICULOS.escena) for (const f of window.VEHICULOS.escena) f(DB, vis); // lo que otros archivos dibujan con modelo()
    FLOTA.finish(); ESTELA.finish();
    haloMesh.count = haloK; haloMesh.instanceMatrix.needsUpdate = true; haloMesh.instanceColor.needsUpdate = true;
    GENTE.fin();
    boxMesh.count = boxK; boxMesh.instanceMatrix.needsUpdate = true; boxMesh.instanceColor.needsUpdate = true;
    sprites.finish(); shadows.finish(); casters.finish();
    // efectos (balas, partículas, pickups) en una capa 2D a la altura del jugador; en primera persona los dibuja primera.js, en volumen
    fxMesh.visible = !fp;
    const bw = Math.min(G.fxCanvas.width, Math.ceil(gw) + 1), bh = Math.min(G.fxCanvas.height, Math.ceil(gh) + 1);
    // si no entra todo lo que se ve, que el jugador quede adentro y sobre más hacia el fondo que hacia la cámara
    const ox = Math.round(bw >= gw ? gx0 : cx - bw * (0.5 - 0.12 * sg));
    const oy = Math.round(bh >= gh ? gy0 : cy - bh * (0.5 + 0.12 * cg));
    if (!fp) { G.drawFX(ox, oy, bw, bh, true); fxTex.needsUpdate = true; }
    fxTex.repeat.set(bw / G.fxCanvas.width, bh / G.fxCanvas.height);
    fxTex.offset.set(0, 1 - bh / G.fxCanvas.height);
    fxMesh.position.set(ox + bw / 2, -(oy + bh / 2), baseZ + 6.5); fxMesh.scale.set(bw, bh, 1);
    updateWorld(fp ? fp.x : vcx, fp ? fp.y : vcy, gw, gh, camH); if (fp) U_PLY.value.z = 1e6; // nada se cala: el jugador es la cámara
    enLoAlto = lejos || apoK; clima.cuadro(CL, camera, fp ? fp.x + fp.fx * 230 : vcx, fp ? fp.y + fp.fy * 230 : vcy, fp ? 620 : gw, fp ? 620 : gh, camH, baseZ, enLoAlto, nightK, POST.ao ? 1 : POST.mp > 1 ? 0.65 : 0.4);
    // sombras: la cámara del sol cubre lo visible (con margen por los edificios altos)
    const alto = Math.min(Math.max(160, baseZ + 50), camH * 0.8), vol = [];
    if (fp) for (const p of abanico(fp, 620, 70)) for (const z of [0, baseZ + 60]) vol.push([p[0], -p[1], z]);
    else for (const [q, z] of [[piso, 0], [esquinas(alto), alto]]) for (const [x, y] of q) for (const d of [-40, 40]) vol.push([x + d, -y, z], [x, -y + d, z]);
    aimSun(vcx, -vcy, vol);
    if (altura) altura.nubes(baseZ, finalMat.uniforms, vcx, vcy, Math.max(gw, gh) * 1.3, tNow, 1 - nightK * 0.72);
    if (!POST.enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    if (PB && PZ.activo) PB.cuadro(cx, cy, nightK);
    if (fp) renderer.setClearColor(_c.copy(CAL.U.uCieloB.value).multiplyScalar(0.8), 1);
    renderer.setRenderTarget(rtScene); renderer.render(scene, camera); renderer.setClearColor(0x2a5aa8, 1);
    finalMat.uniforms.uNocheC.value = nightK; post(camH);
  }
  function post(camH) {
    const sm = sun.shadow.map ? sun.shadow.map.texture : null;
    for (const m of SHADOW_USERS) { const u = m.uniforms; u.uShadowMap.value = sm; u.uHasShadow.value = sm ? 1 : 0; u.uTime.value = tNow; }
    for (const m of [volMat, aoMat, mojMat, finalMat, lightMat]) {
      const u = m.uniforms; u.tDepth.value = rtScene.depthTexture; u.uNear.value = camera.near; u.uFar.value = camera.far;
      u.uAspect.value = camera.aspect; u.uCamPos.value.copy(camera.position);
    }
    // alumbrado
    finalMat.uniforms.uLit.value = nLights ? nightK : 0; finalMat.uniforms.tLight.value = rtLight.texture;
    if (nLights && nightK > 0.02) {
      lightGeo.instanceCount = nLights; aLA.needsUpdate = aLB.needsUpdate = aLC.needsUpdate = true;
      lightMat.uniforms.uMojL.value = enLoAlto ? 0 : CL.suelo; lightMat.uniforms.uRes.value.set(rtLight.width, rtLight.height);
      renderer.setRenderTarget(rtLight); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(lightScene, camera); renderer.setClearColor(0x2a5aa8, 1);
    }
    if (rtAO.length) {
      const px = 1 / rtAO[0].width, py = 1 / rtAO[0].height; aoMat.uniforms.uPaso.value.set(px, py); aoMat.uniforms.uN.value = POST.ao; pass(aoMat, rtAO[0]);
      aoBlurMat.uniforms.tSrc.value = rtAO[0].texture; aoBlurMat.uniforms.uDir.value.set(px, 0); pass(aoBlurMat, rtAO[1]);
      aoBlurMat.uniforms.tSrc.value = rtAO[1].texture; aoBlurMat.uniforms.uDir.value.set(0, py); pass(aoBlurMat, rtAO[0]);
      finalMat.uniforms.tAO.value = rtAO[0].texture; finalMat.uniforms.uAOt.value.set(px, py);
    }
    finalMat.uniforms.uAO.value = rtAO.length ? 0.85 : 0; finalMat.uniforms.uFilo.value = POST.filo;
    // luz volumétrica (a media resolución)
    volMat.uniforms.uVolCol.value.copy(LIGHT.sun).multiplyScalar(POST.vol);
    volMat.uniforms.uFrame.value = frame % 64;
    if (POST.vol > 0) pass(volMat, rtVol);
    // bloom
    brightMat.uniforms.tSrc.value = rtScene.texture; brightMat.uniforms.uTexel.value.set(1 / inW, 1 / inH);
    pass(brightMat, rtB[0]);
    copyMat.uniforms.tSrc.value = rtB[0].texture; copyMat.uniforms.uTexel.value.set(0.5 / rtB[0].width, 0.5 / rtB[0].height);
    pass(copyMat, rtB[1]);
    blurMat.uniforms.tSrc.value = rtB[1].texture; blurMat.uniforms.uDir.value.set(1 / rtB[1].width, 0); pass(blurMat, rtB[2]);
    blurMat.uniforms.tSrc.value = rtB[2].texture; blurMat.uniforms.uDir.value.set(0, 1 / rtB[1].height); pass(blurMat, rtB[1]);
    copyMat.uniforms.tSrc.value = rtB[1].texture; copyMat.uniforms.uTexel.value.set(0.5 / rtB[1].width, 0.5 / rtB[1].height);
    pass(copyMat, rtB[3]);
    blurMat.uniforms.tSrc.value = rtB[3].texture; blurMat.uniforms.uDir.value.set(1 / rtB[3].width, 0); pass(blurMat, rtB[4]);
    blurMat.uniforms.tSrc.value = rtB[4].texture; blurMat.uniforms.uDir.value.set(0, 1 / rtB[3].height); pass(blurMat, rtB[3]);
    const u = finalMat.uniforms, moja = enLoAlto ? 0 : CL.suelo, jug = G.player.car || G.player;
    if (moja > 0.02 && POST.mp > 1) { // la calle mojada (en calidad Baja, solo más oscura)
      if (!rtMoj) rtMoj = rt(inW >> 1, inH >> 1); const q = mojMat.uniforms; q.tScene.value = rtScene.texture; q.uIn.value.set(inW, inH); q.uSuelo.value = moja; q.uCharco.value = CL.charcos; q.uLluvia.value = CL.lluvia; q.uNoche.value = nightK; q.uPasos.value = POST.ao ? 14 : 8;
      pass(mojMat, rtMoj); u.tMoj.value = rtMoj.texture; u.uMoj.value = 1;
    } else u.uMoj.value = 0;
    const dt = Math.min(0.1, tNow - antesT); antesT = tNow; NUBE_D.x += Math.cos(CL.dir) * (0.006 + 0.026 * CL.viento) * dt; NUBE_D.y -= Math.sin(CL.dir) * (0.006 + 0.026 * CL.viento) * dt;
    u.uSuelo.value = moja; u.uNiebla.value = enLoAlto || CL.niebla < 0.01 ? 0 : CL.niebla; u.uVelo.value = enLoAlto ? 0 : CL.lluvia; u.uRayo.value = enLoAlto ? 0 : CL.rayo; u.uCob.value = (CL.nubes - 0.3) * 0.28; u.uJug.value.set(jug.x, -jug.y);
    u.tScene.value = rtScene.texture; u.tVol.value = rtVol.texture; u.tB1.value = rtB[1].texture; u.tB2.value = rtB[3].texture;
    u.uIn.value.set(inW, inH); u.uPix.value = pixK; u.uBloom.value = POST.bloom; u.uClouds.value = POST.clouds * (1 + 1.1 * Math.min(1, CL.nubes * 2)) * (1 - sst(0.45, 0.9, CL.nubes)); u.uVig.value = POST.vignette;
    u.uExp.value = POST.exposure; u.uVolOn.value = POST.vol > 0 ? 1 : 0;
    pass(finalMat, null);
  }
  // texturas del piso: pixel nítido de cerca, mipmaps al alejarse (si no, el asfalto "hierve")
  function groundTex(cv) {
    const t = new T.CanvasTexture(cv);
    t.magFilter = T.LinearFilter;
    if (GL2) { t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(G.cam.fp ? 16 : 4, renderer.capabilities.getMaxAnisotropy()); }
    else { t.minFilter = T.LinearFilter; t.generateMipmaps = false; }
    return t;
  }
  // ------------------------------------------------------------ vegetación en volumen, con viento
  // Copas low-poly facetadas (cada cara con su tono, como hojas), mecidas por ráfagas que cruzan la ciudad.
  // Encima del jugador las copas se calan con un tramado para que no lo tapen.
  const makeVegMat = (fadeR, fadeZ) => { const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = sh => {
    sh.uniforms.uWT = U_TIME; sh.uniforms.uPly = U_PLY; sh.uniforms.uVto = U_VTO;
    sh.vertexShader = 'attribute float aWind;\nuniform float uWT; uniform vec2 uVto;\nvarying vec3 vVegW;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 wp = position.xy;
          float gust = 0.5 + 0.5 * sin(uWT * 0.55 - dot(wp, vec2(0.0035, 0.0026)));
          float s = sin(uWT * 1.7 + wp.x * 0.043 + wp.y * 0.029) * 0.65 + sin(uWT * 3.3 + wp.y * 0.081 - wp.x * 0.05) * 0.35;
          transformed.xy += uVto * aWind * (0.35 + gust) * (s + 0.7); }`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n vVegW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uPly;\nvarying vec3 vVegW;\n' + sh.fragmentShader.replace('void main() {', `void main() {
      { float dp = length(vVegW.xy - uPly.xy);
        if (vVegW.z > uPly.z + ${fadeZ.toFixed(1)} && dp < ${fadeR.toFixed(1)}) {
          float k = 1.0 - smoothstep(${(fadeR * 0.45).toFixed(1)}, ${fadeR.toFixed(1)}, dp);
          if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < k * 0.85) discard; } }`);
    CAL.copa(sh);
  }; m.customProgramCacheKey = () => 'veg' + fadeR + '_' + fadeZ; return m; };
  const vegMat = makeVegMat(30, 7), bigVegMat = makeVegMat(80, 34);
  const VG = () => ({ pos: [], col: [], w: [], nor: [] }); // nor: normales puestas a mano (las copas); donde va 0,0,0 queda la de la cara
  let WF = () => 0; // peso del viento según la altura (lo fija cada planta)
  function vtx(g, x, y, z, c, w) { g.pos.push(x, -y, z); g.col.push(c[0], c[1], c[2]); g.w.push(w === undefined ? WF(z) : w); g.nor.push(0, 0, 0); }
  function vtri(g, a, b, c, col) { vtx(g, a[0], a[1], a[2], col, a[3]); vtx(g, b[0], b[1], b[2], col, b[3]); vtx(g, c[0], c[1], c[2], col, c[3]); }
  function vquad(g, a, b, c, d, col) { vtri(g, a, b, c, col); vtri(g, a, c, d, col); }
  const icoArr = d => { const g = new T.IcosahedronGeometry(1, d), a = Array.from((g.index ? g.toNonIndexed() : g).attributes.position.array); g.dispose(); return a; };
  const ICO0 = icoArr(0), ICO1 = icoArr(1);
  function blob(g, cx, cy, cz, rx, rz, col, rnd0, ico) { // copa: icosaedro deformado, más oscuro abajo
    ico = ico || ICO0; const seed = Math.floor(rnd0() * 1e5), rnd = lcg(seed + 11); // azar propio: la planta sale igual con pocas caras o con muchas
    const J = (a, b, c) => 0.82 + 0.36 * G.hash(Math.round(a * 50) + seed, Math.round(b * 50) * 3 + Math.round(c * 50) * 7, 77);
    for (let i = 0; i < ico.length; i += 9) {
      const nz = (ico[i + 2] + ico[i + 5] + ico[i + 8]) / 3, k = (0.86 + rnd() * 0.24) * (0.74 + 0.3 * nz);
      const c = [col[0] * k, col[1] * k, col[2] * k];
      for (let j = 0; j < 9; j += 3) {
        const X = ico[i + j], Y = ico[i + j + 1], Z = ico[i + j + 2], s = J(X, Y, Z); vtx(g, cx + X * rx * s, cy + Y * rx * s, cz + Z * rz * s, c);
        const l = Math.hypot(X / rx, Y / rx, Z / rz) || 1, n = g.nor.length; g.nor[n - 3] = X / rx / l; g.nor[n - 2] = -Y / rx / l; g.nor[n - 1] = Z / rz / l;
      }
    }
  }
  function vleg(g, A, B, w, col) { // viga de sección cuadrada entre dos puntos 3D
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1;
    let px = -dy, py = dx, pz = 0, pl = Math.hypot(px, py); if (pl < 1e-3) { px = 1; py = 0; pl = 1; }
    px /= pl; py /= pl;
    const qx = (dy * pz - dz * py) / l, qy = (dz * px - dx * pz) / l, qz = (dx * py - dy * px) / l, h = w / 2;
    const O = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [px * a * h + qx * b * h, py * a * h + qy * b * h, pz * a * h + qz * b * h]);
    const sh = [1, 0.8, 0.66, 0.9];
    for (let i = 0; i < 4; i++) {
      const o = O[i], p = O[(i + 1) % 4];
      vquad(g, [A[0] + o[0], A[1] + o[1], A[2] + o[2]], [A[0] + p[0], A[1] + p[1], A[2] + p[2]], [B[0] + p[0], B[1] + p[1], B[2] + p[2]], [B[0] + o[0], B[1] + o[1], B[2] + o[2]], mul(col, sh[i]));
    }
  }
  const LEAF = ['#2f6a2a', '#3a7a2e', '#467f30', '#2a5e2c', '#52862f', '#3c6e34', '#5a8a38'].map(rgb);
  const BLOOM = [['#d0609a', '#e07aac', '#c85090'], ['#d0609a', '#e07aac', '#c85090'], ['#8a6ad0', '#9a7ae0', '#7a5cc0'], ['#e8c030', '#f0d040', '#d8b028']].map(p => p.map(rgb));
  const BARK = ['#6a5440', '#5e4a38', '#76604a'].map(rgb), PALMT = rgb('#8e7e64'), FROND = ['#3f7a2c', '#4a8632', '#36702a'].map(rgb);
  const HPM = TS / (G.MD.tileMeters || 2.25); // px por metro en horizontal
  function palm(g, x, y, h, rnd) {
    const Ht = 24 + rnd() * 9, lx = (rnd() - 0.5) * 4, ly = (rnd() - 0.5) * 4;
    WF = z => 0.9 * (z / Ht) ** 2;
    for (let k = 0; k < 5; k++) vleg(g, [x + lx * k / 5, y + ly * k / 5, Ht * k / 5], [x + lx * (k + 1) / 5, y + ly * (k + 1) / 5, Ht * (k + 1) / 5 + 0.4], 2.1 - k * 0.12, mul(PALMT, k % 2 ? 0.9 : 1.02));
    const tx = x + lx, ty = y + ly, fc = FROND[Math.floor(rnd() * 3)];
    for (let i = 0; i < 10; i++) {
      const a = h * 6.28 + i * 6.283 / 10 + (rnd() - 0.5) * 0.35, ca = Math.cos(a), sa = Math.sin(a), L = 11 + rnd() * 5, dead = i === 3 && rnd() < 0.5;
      const D = [0, 0.3, 0.65, 1], Z = [0, 3 + rnd() * 2, 2, dead ? -12 : -4 - rnd() * 3], Wd = [0.5, 2.6, 2.1, 0.3];
      const col = dead ? rgb('#9a8656') : mul(fc, 0.92 + rnd() * 0.16);
      for (let j = 0; j < 3; j++) {
        const P = k => [tx + ca * D[k] * L, ty + sa * D[k] * L, Ht + Z[k]], wa = 0.6 + D[j] * 2.6, wb = 0.6 + D[j + 1] * 2.6;
        const A = P(j), B = P(j + 1), fold = 0.7;
        vquad(g, [A[0] - sa * Wd[j], A[1] + ca * Wd[j], A[2] - fold, wa], [B[0] - sa * Wd[j + 1], B[1] + ca * Wd[j + 1], B[2] - fold, wb], [B[0], B[1], B[2], wb], [A[0], A[1], A[2], wa], mul(col, 0.86));
        vquad(g, [A[0], A[1], A[2], wa], [B[0], B[1], B[2], wb], [B[0] + sa * Wd[j + 1], B[1] - ca * Wd[j + 1], B[2] - fold, wb], [A[0] + sa * Wd[j], A[1] - ca * Wd[j], A[2] - fold, wa], col);
      }
    }
    WF = () => 0.5; blob(g, tx, ty, Ht - 0.5, 1.6, 1.4, rgb('#7a5a2a'), rnd); // racimo de cocos
  }
  function tree(g, x, y, r, kind, h) {
    const rnd = lcg(1 + Math.floor(h * 2e6));
    if (kind === 2) return palm(g, x, y, h, rnd);
    const R = r * 1.55 + 1.5, Ht = 8 + R * 0.45 + rnd() * 4, zc = Ht + R * 0.42, top = zc + R * 0.65;
    WF = z => 1.5 * Math.max(0, (z - Ht * 0.5) / (top - Ht * 0.5)) ** 1.6;
    vleg(g, [x, y, 0], [x + (rnd() - 0.5) * 2, y + (rnd() - 0.5) * 2, Ht + 2], r >= 8 ? 3 : 1.3, BARK[Math.floor(rnd() * 3)]);
    // lapachos rosados sobre todo, algún jacarandá y algún lapacho amarillo; la mitad de los "lapachos" ya sin flor
    if (kind === 1 && G.hash(Math.round(x), Math.round(y), 91) < 0.45) kind = 0;
    const pal = kind === 1 ? BLOOM[h < 0.62 ? 0 : h < 0.86 ? 2 : 3] : LEAF, col = pal[Math.floor(rnd() * pal.length)];
    const ico = POST.copas ? ICO1 : ICO0; blob(g, x, y, zc, R * 0.9, R * 0.6, col, rnd, ico);
    const nb = 3 + (R > 10 ? 2 : 1);
    for (let i = 0; i < nb; i++) {
      const a = i / nb * 6.283 + rnd() * 0.8, d = R * (0.35 + rnd() * 0.25);
      const c2 = kind === 1 && rnd() < 0.25 ? LEAF[Math.floor(rnd() * LEAF.length)] : mul(col, 0.9 + rnd() * 0.2);
      blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d, zc - R * 0.12 + rnd() * R * 0.3, R * (0.5 + rnd() * 0.18), R * (0.36 + rnd() * 0.1), c2, rnd, ico);
    }
  }
  // La higuera / gomero de la India del Parque Mitre: un tronco hecho de cientos de raíces aéreas soldadas,
  // ramas maestras horizontales con raíces-columna que bajan al suelo y una copa en paraguas, oscura y brillante.
  function gomero(g, x, y, R, H) {
    const rnd = lcg(4242), bark = ['#8a7a68', '#7a6a58', '#9a8a74', '#6e604f', '#a09080'].map(rgb), zT = H * 0.4;
    WF = z => 0.5 * Math.max(0, (z - H * 0.45) / (H * 0.55)) ** 2;
    for (let i = 0; i < 26; i++) { // núcleo: raíces gruesas fundidas
      const a = i / 26 * 6.283 + rnd() * 0.2, rb = R * (0.06 + rnd() * 0.05), at = a + 0.5 + (rnd() - 0.5) * 0.4;
      vleg(g, [x + Math.cos(a) * rb, y + Math.sin(a) * rb, 0], [x + Math.cos(at) * rb * 0.5, y + Math.sin(at) * rb * 0.5, zT * (0.95 + rnd() * 0.2)], 4 + rnd() * 3, mul(bark[i % 5], 0.9));
    }
    for (let i = 0; i < 170; i++) { // cortina de raíces aéreas alrededor, más finas hacia afuera
      const a = rnd() * 6.283, f = Math.sqrt(rnd()), rb = R * (0.08 + 0.16 * f), at = a + (rnd() - 0.5) * 0.9, rt = rb * 0.35 + R * 0.02;
      vleg(g, [x + Math.cos(a) * rb, y + Math.sin(a) * rb, 0], [x + Math.cos(at) * rt, y + Math.sin(at) * rt, zT * (0.75 + rnd() * 0.4)], (3.2 - 2 * f) * (0.7 + rnd() * 0.5), bark[i % 5]);
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 + (rnd() - 0.5) * 0.4, L = R * (0.55 + rnd() * 0.35), z1 = H * (0.5 + rnd() * 0.12), a2 = a + (rnd() - 0.5) * 0.3;
      const pm = [x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5, z1], p1 = [x + Math.cos(a2) * L, y + Math.sin(a2) * L, z1 - H * 0.06];
      vleg(g, [x + Math.cos(a) * R * 0.08, y + Math.sin(a) * R * 0.08, zT * 0.85], pm, 5, bark[0]);
      vleg(g, pm, p1, 3.2, bark[1]);
      for (let k = 0; k < 5; k++) { // raíces columna
        const f = 0.3 + rnd() * 0.68, qx = x + Math.cos(f > 0.5 ? a2 : a) * L * f, qy = y + Math.sin(f > 0.5 ? a2 : a) * L * f, zz = z1 - (f > 0.5 ? H * 0.04 : 0) - 1;
        vleg(g, [qx + (rnd() - 0.5) * 3, qy + (rnd() - 0.5) * 3, 0], [qx, qy, zz], 0.7 + rnd() * 1.8, bark[(k + 2) % 5]);
      }
      for (let k = 0; k < 4; k++) { // raicillas colgando, todavía sin llegar al suelo
        const f = 0.4 + rnd() * 0.6, qx = x + Math.cos(a2) * L * f + (rnd() - 0.5) * 6, qy = y + Math.sin(a2) * L * f + (rnd() - 0.5) * 6;
        vleg(g, [qx, qy, z1 * (0.25 + rnd() * 0.4)], [qx, qy, z1], 0.5, bark[4]);
      }
    }
    // copa en racimos: masas grandes y, encima, matas chicas de hojas (verde oscuro brillante del gomero)
    const leaf = ['#22482a', '#2a562c', '#326232', '#284a24', '#3a6c34', '#2d5428', '#41783a'].map(rgb);
    for (let i = 0; i < 70; i++) {
      const rr = R * 0.9 * Math.sqrt(rnd()), a = rnd() * 6.283, f = rr / R, br = R * (0.13 + rnd() * 0.07);
      blob(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr, H * (0.64 + 0.26 * (1 - f * f)) + (rnd() - 0.5) * H * 0.06, br, br * 0.5, mul(leaf[i % 7], 0.9), rnd, ICO1);
    }
    for (let i = 0; i < 230; i++) {
      const rr = R * Math.sqrt(rnd()), a = rnd() * 6.283, f = rr / R, br = R * (0.045 + rnd() * 0.05);
      blob(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr, H * (0.7 + 0.27 * (1 - f * f)) + (rnd() - 0.3) * H * 0.08, br, br * 0.7, mul(leaf[(i * 3) % 7], 0.95 + rnd() * 0.25), rnd);
    }
  }
  function vegMesh(g, mat) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(g.col, 3));
    geo.setAttribute('aWind', new T.Float32BufferAttribute(g.w, 1));
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    const N = geo.attributes.normal.array, K = 0.7; // copas redondeadas, con algo de las caras de siempre
    for (let i = 0; i < N.length; i += 3) if (g.nor[i] || g.nor[i + 1] || g.nor[i + 2]) { const a = N[i] * (1 - K) + g.nor[i] * K, b = N[i + 1] * (1 - K) + g.nor[i + 1] * K, c = N[i + 2] * (1 - K) + g.nor[i + 2] * K, l = Math.hypot(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; }
    const m = new T.Mesh(geo, mat || vegMat); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  const BIG = [];
  {
    const MD2 = G.MD, [S0, W0, N0] = MD2.bbox, MX0 = Math.cos((MD2.lat0 || (S0 + N0) / 2) * Math.PI / 180) * 111320, TM = MD2.tileMeters;
    for (const [xt, yt, rm, hm] of (G.PROPS.bigtrees || [])) BIG.push([(xt + 0.5) * TS, (yt + 0.5) * TS, rm, hm]);
    if (!BIG.length) BIG.push([((-58.82938 - W0) * MX0 / TM + 0.5) * TS, ((N0 + 27.45939) * 110574 / TM + 0.5) * TS, 20, 22]); // provisorio
    const g = VG();
    for (const [x, y, rm, hm] of BIG) gomero(g, x, y, rm * HPM, hm * MPX);
    fijo(vegMesh(g, bigVegMat));
  }
  function buildVeg(trees) {
    if (!trees || !trees.length) return null;
    const g = VG();
    for (const [x, y, r, kind, h] of trees) {
      if (BIG.some(([bx, by, rm]) => (x - bx) ** 2 + (y - by) ** 2 < (rm * HPM * 1.05) ** 2)) continue; // bajo la higuera no crece nada
      tree(g, x, y, r, kind, h);
    }
    return g.pos.length ? vegMesh(g) : null;
  }

  // ------------------------------------------------------------ agua del Paraná
  // Plano único: una máscara con la distancia a la costa (en tiles) dice dónde hay agua, qué tan honda se ve y dónde rompe
  // la espuma; olas animadas, cielo reflejado (fresnel), destellos del sol y la sombra del puente leída del mapa de sombras.
  // La máscara cubre una ventana alrededor de la cámara y se recalcula al alejarse: el mapa entero no entra en una textura.
  water = (() => {
    const W = Math.min(1024, G.MD.w), H = Math.min(768, G.MD.h), n = W * H, BIGD = 255;
    const din = new Uint8Array(n), dout = new Uint8Array(n), data = new Uint8Array(n), org = new T.Vector2(-1e9, -1e9);
    const chamfer = d => { // distancia en tercios de tile (3 recto, 4 diagonal), dos pasadas
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; let v = d[i]; if (!v) continue;
        if (x > 0) v = Math.min(v, d[i - 1] + 3);
        if (y > 0) { v = Math.min(v, d[i - W] + 3); if (x > 0) v = Math.min(v, d[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4); }
        d[i] = v;
      }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x; let v = d[i]; if (!v) continue;
        if (x < W - 1) v = Math.min(v, d[i + 1] + 3);
        if (y < H - 1) { v = Math.min(v, d[i + W] + 3); if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4); if (x > 0) v = Math.min(v, d[i + W - 1] + 4); }
        d[i] = v;
      }
    };
    const mask = new T.DataTexture(data, W, H, GL2 ? T.RedFormat : T.LuminanceFormat, T.UnsignedByteType);
    mask.unpackAlignment = 1; mask.magFilter = T.LinearFilter; mask.minFilter = T.LinearFilter; mask.generateMipmaps = false;
    let mesh = null;
    function follow(cx, cy) { // cx, cy: centro de la vista en px del mundo
      const tx = cx / TS, ty = cy / TS;
      if (Math.abs(tx - org.x - W / 2) < W * 0.2 && Math.abs(ty - org.y - H / 2) < H * 0.2) return;
      const x0 = Math.round(tx - W / 2), y0 = Math.round(ty - H / 2); let any = false; org.set(x0, y0);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const X = Math.max(0, Math.min(G.MD.w - 1, x0 + x)), Y = Math.max(0, Math.min(G.MD.h - 1, y0 + y)), t = G.tileAt(X, Y), wet = t === 4 || t === TT.BRIDGEW;
        din[i] = wet ? BIGD : 0; dout[i] = wet ? 0 : BIGD; if (wet) any = true;
      }
      mesh.visible = any; if (!any) return;
      chamfer(din); chamfer(dout);
      for (let i = 0; i < n; i++) data[i] = Math.max(0, Math.min(255, Math.round(128 + (din[i] - dout[i]) / 3 * 16)));
      mask.needsUpdate = true;
      mesh.position.set((x0 + W / 2) * TS, -(y0 + H / 2) * TS, 0.45); mesh.updateMatrix(); mesh.matrixWorldNeedsUpdate = true;
    }
    const mat = new T.ShaderMaterial({
      uniforms: { ...shadowUniforms(), tMask: { value: mask }, uMapN: { value: new T.Vector2(W, H) }, uOrg: { value: org }, uTS: { value: TS },
        uSunCol: { value: LIGHT.sun }, uDeep: { value: new T.Color(0.13, 0.25, 0.3) }, uShallow: { value: new T.Color(0.36, 0.38, 0.26) },
        uSky: { value: new T.Color(0.52, 0.66, 0.9) }, uHor: { value: new T.Color(1.0, 0.84, 0.66) }, uDia: { value: 1 }, uOcaso: { value: 0 }, uLluvia: { value: 0 }, uOla: { value: 1 } },
      vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vWp; ${GLSL_COMMON}
        uniform sampler2D tMask; uniform vec2 uMapN, uOrg; uniform float uTS; uniform vec3 uSunCol, uDeep, uShallow, uSky, uHor; uniform float uDia, uOcaso, uLluvia, uOla;
        float hgt(vec2 p) {
          float t = uTime;
          return sin(dot(p, vec2(0.021, 0.034)) + t * 1.1) * 0.45 + sin(dot(p, vec2(-0.043, 0.017)) + t * 1.7) * 0.3
               + vnoise(p * 0.055 + vec2(t * 0.32, -t * 0.21)) * 1.3 + vnoise(p * 0.16 - vec2(t * 0.55, t * 0.38)) * 0.5
               + vnoise(p * 0.42 + vec2(t * 0.9, 0.0)) * 0.16;
        }
        float softVis(vec3 wp) {
          if (uHasShadow < 0.5) return 1.0;
          vec4 sc = uShadowMatrix * vec4(wp, 1.0); vec3 c = sc.xyz / sc.w;
          if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
          float s = 0.0, o = 1.0 / 2048.0;
          for (int i = 0; i < 4; i++) { vec2 d = vec2(float(i - (i / 2) * 2) - 0.5, float(i / 2) - 0.5) * 1.5 * o;
            s += step(c.z - 0.002, unpackRGBAToDepth(texture2D(uShadowMap, c.xy + d))); }
          return s * 0.25;
        }
        void main() {
          vec2 tile = vec2(vWp.x, -vWp.y) / uTS;
          float sd = (texture2D(tMask, (tile - uOrg) / uMapN).r * 255.0 - 128.0) / 16.0 - 0.5; // tiles hasta la costa
          if (sd < 0.0) discard;
          vec2 p = vWp.xy;
          float h0 = hgt(p), hx = hgt(p + vec2(1.2, 0.0)), hy = hgt(p + vec2(0.0, 1.2));
          float calm = 0.55 + 0.45 * smoothstep(0.0, 3.0, sd);
          vec2 inc = vec2(h0 - hx, h0 - hy) * 0.75 * calm * uOla;
          float pic = 0.0; if (uLluvia > 0.0) { vec2 g = mat2(0.86, 0.5, -0.5, 0.86) * p / 7.5, gi = mod(floor(g), 1021.0); float gt = uTime * 1.9 + hash12(gi) * 6.0, gn = floor(gt), gf = gt - gn, gr = length(fract(g) - 0.14 - 0.72 * vec2(hash12(gi + gn), hash12(gi.yx + gn + 4.0))); // las gotas pican el agua
            pic = (1.0 - smoothstep(0.03, 0.1, abs(gr - gf * 0.3))) * (1.0 - gf) * step(hash12(gi + gn * 0.7), uLluvia * 0.7); }
          vec3 N = normalize(vec3(inc, 1.0));
          vec3 V = normalize(cameraPosition - vWp);
          float vis = softVis(vWp);
          float ndv = max(dot(N, V), 0.0), F = 0.12 + 0.88 * pow(1.0 - ndv, 4.0);
          vec3 Rr = reflect(-V, N);
          vec3 sky = mix(uHor, uSky, smoothstep(0.55, 1.0, Rr.z)) * (0.75 + 0.25 * vis);
          float shallow = exp(-sd / 2.2);
          vec3 body = mix(uDeep, uShallow, shallow) * (0.62 + 0.38 * vis * max(dot(N, uSunDir), 0.0) / max(uSunDir.z, 0.3));
          body *= uDia; body *= 0.92 + 0.16 * vnoise(p * 0.012 + uTime * 0.01);
          vec3 col = mix(body, sky, F * 0.55);
          // destellos dorados del sol (con la luz "levantada" para que se vean desde arriba)
          vec3 Lf = normalize(uSunDir + vec3(0.0, 0.0, 1.6));
          float rl = max(dot(Rr, Lf), 0.0), sp = pow(rl, 140.0);
          col += vec3(1.0, 0.5, 0.2) * uOcaso * vis * (pow(rl, 6.0) * 0.5 + pow(rl, 26.0) * 0.45); // al amanecer y al atardecer el río se enciende del lado del sol
          float gl = smoothstep(0.9, 0.99, vnoise(p * 0.3 + vec2(uTime * 0.9, -uTime * 0.7))) * smoothstep(0.93, 0.99, rl);
          col += uSunCol * vec3(1.0, 0.86, 0.6) * vis * (sp * 0.75 + gl * 0.8);
          col += pic * 0.22 * (0.4 + 0.6 * uDia); if (uOla > 1.15) { vec2 cr = mat2(0.8, 0.6, -0.6, 0.8) * p * vec2(0.022, 0.07) + vec2(uTime * 0.1, -uTime * 0.55); float lin = 1.0 - abs(2.0 * vnoise(cr) - 1.0);
            col = mix(col, vec3(0.8, 0.84, 0.86) * uDia, smoothstep(1.15, 1.5, uOla) * smoothstep(0.9, 0.99, lin) * smoothstep(0.55, 0.8, vnoise(cr * 0.9 + 23.0)) * (0.35 + 0.65 * vnoise(p * 0.05 + 7.0)) * 0.6); } // crestas blancas con viento fuerte
          // espuma en la costa: borde fijo más líneas que llegan
          float fn = vnoise(p * 0.11 + vec2(uTime * 0.25, uTime * 0.1));
          float edge = 1.0 - smoothstep(0.0, 0.3 + fn * 0.35, sd);
          float lines = smoothstep(0.82, 1.0, fract(sd * 0.75 + uTime * 0.18 + fn * 0.6)) * (1.0 - smoothstep(0.4, 2.6, sd));
          float foam = clamp(edge + lines * 0.55, 0.0, 1.0) * (0.65 + 0.35 * fn);
          col = mix(col, vec3(0.96, 0.94, 0.88) * (0.62 + 0.38 * vis) * uDia, foam);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const m = new T.Mesh(new T.PlaneGeometry(W * TS, H * TS), mat);
    m.receiveShadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); mesh = m;
    follow(G.cam.x, G.cam.y);
    return { mesh: m, mat, follow };
  })();
  SHADOW_USERS.push(water.mat);

  // ------------------------------------------------------------ marcadores de misión (window.Chipa.markers)
  // Columna de luz translúcida, anillo que late en el piso y un rombo que flota y gira: se ven de lejos.
  const beamGeo = new T.CylinderGeometry(1, 1, 1, 28, 1, true); beamGeo.rotateX(Math.PI / 2); beamGeo.translate(0, 0, 0.5);
  const ringGeo = new T.RingGeometry(0.72, 1, 40);
  const iconGeo = new T.OctahedronGeometry(1, 0); iconGeo.scale(1, 1, 1.5);
  const beamShader = (frag) => new T.ShaderMaterial({
    uniforms: { uCol: { value: new T.Color() }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vP; uniform vec3 uCol; uniform float uTime; void main(){ ' + frag + ' }',
  });
  const MKS = [];
  function markerObj() {
    const beam = new T.Mesh(beamGeo, beamShader(`float h = vP.z; float a = pow(1.0 - h, 1.6) * (0.55 + 0.45 * sin(h * 40.0 - uTime * 5.0));
      a *= 0.6 + 0.4 * sin(vUv.x * 6.2832 * 3.0 + uTime * 2.0); gl_FragColor = vec4(uCol * a * 0.9, 1.0);`));
    const ring = new T.Mesh(ringGeo, beamShader(`float r = length(vP.xy); float p = fract(uTime * 0.6);
      float a = smoothstep(0.72, 0.8, r) * (1.0 - smoothstep(0.92, 1.0, r)) * 1.4 + (1.0 - smoothstep(0.0, 0.08, abs(r - 0.72 - p * 0.28))) * (1.0 - p);
      gl_FragColor = vec4(uCol * a, 1.0);`));
    const glow = new T.Mesh(unitPlane, beamShader(`float r = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(uCol * pow(max(0.0, 1.0 - r), 2.0) * 0.55, 1.0);`));
    const icon = new T.Mesh(iconGeo, new T.MeshBasicMaterial({ color: 0xffffff }));
    icon.castShadow = true;
    for (const o of [beam, ring, glow, icon]) { o.frustumCulled = false; scene.add(o); }
    beam.renderOrder = 6; ring.renderOrder = 6; glow.renderOrder = 6;
    return { beam, ring, glow, icon, col: new T.Color() };
  }
  function updateMarkers() {
    const list = (window.Chipa && window.Chipa.markers) || [];
    let k = 0;
    for (const mk of list) {
      if (!mk || !isFinite(mk.x) || !isFinite(mk.y)) continue;
      const o = MKS[k] || (MKS[k] = markerObj()); k++;
      o.col.set(mk.color || '#ffd040');
      const r = Math.max(14, (mk.r || 10) * 1.3), x = mk.x, y = -mk.y, ph = k * 1.7, z = window.TERRAZA ? window.TERRAZA.alto(mk.x, mk.y) : 0; // la marca se apoya donde está parado el que espera
      o.beam.position.set(x, y, z); o.beam.scale.set(r * 0.55, r * 0.55, 420);
      o.ring.position.set(x, y, z + 0.8); o.ring.scale.set(r, r, 1);
      o.glow.position.set(x, y, z + 0.7); o.glow.scale.set(r * 3, r * 3, 1);
      // si adentro hay alguien parado (persona) la luz va más tenue, para que se lo vea
      for (const m of [o.beam, o.ring, o.glow]) { m.material.uniforms.uCol.value.copy(o.col).multiplyScalar((m === o.beam ? 1.3 : 0.9) * (mk.persona ? 0.3 : 1)); m.material.uniforms.uTime.value = tNow + ph; m.visible = true; }
      o.icon.position.set(x, y, z + 30 + Math.sin(tNow * 2.2 + ph) * 4); o.icon.rotation.set(0, 0, tNow * 1.8 + ph); o.icon.scale.setScalar(5.5);
      o.icon.material.color.copy(o.col).multiplyScalar(1.5); o.icon.visible = true;
    }
    for (let i = k; i < MKS.length; i++) { const o = MKS[i]; o.beam.visible = o.ring.visible = o.glow.visible = o.icon.visible = false; }
  }

  // ------------------------------------------------------------ aire: polvo dorado flotando y bandadas de pájaros
  // El polvo vive en una caja que acompaña a la cámara (todo en el shader: sin trabajo por cuadro en la CPU).
  const DUST_N = 420, dustBox = new T.Vector3(1400, 1000, 150);
  const dust = (() => {
    const pos = new Float32Array(DUST_N * 3), r = lcg(99);
    for (let i = 0; i < DUST_N; i++) { pos[3 * i] = r() * dustBox.x; pos[3 * i + 1] = r() * dustBox.y; pos[3 * i + 2] = r(); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.ShaderMaterial({
      uniforms: { uTime: U_TIME, uCam: { value: new T.Vector3() }, uBox: { value: dustBox }, uSize: { value: 2 }, uCol: { value: new T.Color(1.0, 0.82, 0.55) } },
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `uniform float uTime, uSize; uniform vec3 uCam, uBox; varying float vA;
        void main() {
          vec3 p = position; float ph = p.z * 61.0;
          vec2 drift = vec2(uTime * 6.0 + sin(uTime * 0.3 + ph) * 12.0, -uTime * 4.0 + cos(uTime * 0.23 + ph) * 10.0);
          vec2 xy = mod(p.xy + drift - uCam.xy + uBox.xy * 0.5, uBox.xy) + uCam.xy - uBox.xy * 0.5;
          float z = 6.0 + p.z * uBox.z + sin(uTime * 0.5 + ph) * 6.0;
          vA = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.3 + ph * 3.0), 3.0));
          vec2 e = abs(xy - uCam.xy) / (uBox.xy * 0.5); vA *= 1.0 - smoothstep(0.75, 1.0, max(e.x, e.y));
          gl_Position = projectionMatrix * viewMatrix * vec4(xy, z, 1.0); gl_PointSize = uSize;
        }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float a = 1.0 - smoothstep(0.2, 0.5, length(c)); gl_FragColor = vec4(uCol * a * vA * 0.55, 1.0); }`,
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 7; scene.add(pts);
    return mat;
  })();
  // pájaros: palomas y gaviotas (blancas cerca del río) que dan vueltas sobre plazas, parque y Costanera; tiran sombra
  const birds = (() => {
    const MD2 = G.MD, [S0, W0, N0] = MD2.bbox, MX0 = Math.cos((MD2.lat0 || (S0 + N0) / 2) * Math.PI / 180) * 111320, TM = MD2.tileMeters;
    const ll = (lat, lon) => [((lon - W0) * MX0 / TM + 0.5) * TS, ((N0 - lat) * 110574 / TM + 0.5) * TS];
    const flocks = [[-27.4637, -58.8378, 9, 0], [-27.45939, -58.82938, 11, 0], [-27.4628, -58.8445, 9, 1], [-27.4690, -58.8530, 8, 1], [-27.4560, -58.8350, 7, 1], [-27.4710, -58.8400, 7, 0]]
      .map(([la, lo, n, gull], i) => ({ c: ll(la, lo), n, gull, ph: i * 1.9, R: 160 + i * 23, z: 90 + i * 14 }));
    const NB = flocks.reduce((s, f) => s + f.n, 0), pos = new Float32Array(NB * 6 * 3), col = new Float32Array(NB * 6 * 3);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
    let k = 0; for (const f of flocks) for (let i = 0; i < f.n; i++) for (let v = 0; v < 6; v++) { const c = f.gull ? (v % 3 === 2 ? 0.75 : 0.95) : (v % 3 === 2 ? 0.32 : 0.48); col[k++] = c; col[k++] = c; col[k++] = c * (f.gull ? 1 : 1.08); }
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    m.castShadow = true; m.frustumCulled = false; scene.add(m);
    return { malla: m, flocks, pos, geo, rnd: Array.from({ length: NB }, (_, i) => [G.hash(i, 1, 5), G.hash(i, 2, 5), G.hash(i, 3, 5)]) };
  })();
  function updateBirds() {
    birds.malla.visible = CL.lluvia < 0.15; if (!birds.malla.visible) return; // con lluvia se guardan
    const { flocks, pos, rnd } = birds; let b = 0, o = 0;
    for (const f of flocks) {
      const ang = tNow * 0.16 * (f.gull ? 0.8 : 1) + f.ph;
      const cx = f.c[0] + Math.cos(ang * 0.37) * 120, cy = f.c[1] + Math.sin(ang * 0.29) * 90;
      for (let i = 0; i < f.n; i++, b++) {
        const [r1, r2, r3] = rnd[b], a = ang + (r1 - 0.5) * 0.5, R = f.R * (0.8 + r2 * 0.4);
        const x = cx + Math.cos(a) * R + (r3 - 0.5) * 30, y = cy + Math.sin(a) * R * 0.75 + (r1 - 0.5) * 30, z = f.z + (r2 - 0.5) * 30 + Math.sin(tNow + b) * 4;
        const hx = -Math.sin(a), hy = Math.cos(a) * 0.75, hl = Math.hypot(hx, hy), ux = hx / hl, uy = hy / hl, vx = -uy, vy = ux; // rumbo y ala
        const flap = Math.sin(tNow * (f.gull ? 6 : 11) + b * 1.7) * (f.gull ? 2.2 : 1.6), span = f.gull ? 7 : 5.5, L = f.gull ? 3.2 : 2.6;
        const P = (s, w, dz) => { pos[o++] = x + ux * s + vx * w; pos[o++] = -(y + uy * s + vy * w); pos[o++] = z + dz; };
        P(L, 0, 0); P(-L * 0.6, 0, 0); P(-L * 0.1, span, flap);   // ala izquierda
        P(L, 0, 0); P(-L * 0.6, 0, 0); P(-L * 0.1, -span, flap);  // ala derecha
      }
    }
    birds.geo.attributes.position.needsUpdate = true; birds.geo.computeVertexNormals();
  }

  // ------------------------------------------------------------ props del cartógrafo: lanchas, muelles, banderas, sombrillas, juegos
  const PRX = G.PROPS || {}, tpx = t => (t + 0.5) * TS;
  // banderas: paño en tiras que flamea en el vertex shader (aFlag = distancia al mástil, 0..1)
  const flagMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  flagMat.onBeforeCompile = sh => {
    sh.uniforms.uWT = U_TIME;
    sh.vertexShader = 'attribute float aFlag;\nuniform float uWT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = position.x * 0.37 + position.y * 0.23;
        float w = sin(uWT * 7.0 - aFlag * 7.0 + ph) * 1.1 + sin(uWT * 12.3 - aFlag * 13.0 + ph * 2.0) * 0.35;
        transformed += vec3(0.6, 0.8, 0.35) * w * aFlag; }`);
  };
  flagMat.customProgramCacheKey = () => 'flag';
  function flagCloth(fg, x, y, z, len, hgt, col) { // paño que sale del mástil a favor del viento, algo acostado para que se vea desde arriba
    const dx = 0.8, dy = 0.6, N = 6; // viento en coords 2D (y hacia el sur): hacia el este-sur
    const ax = -dy * 0.55, ay = dx * 0.55, az = -0.83; // eje "alto" del paño, inclinado
    for (let i = 0; i < N; i++) {
      const f0 = i / N, f1 = (i + 1) / N, c = mul(col, i % 2 ? 0.9 : 1);
      const P = (f, k) => [x + dx * len * f + ax * hgt * k, y + dy * len * f + ay * hgt * k, z + az * hgt * k - f * 1.5, f];
      vquad(fg, P(f0, 0), P(f1, 0), P(f1, 1), P(f0, 1), c);
    }
  }
  function flagMesh(fg) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(fg.pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(fg.col, 3));
    geo.setAttribute('aFlag', new T.Float32BufferAttribute(fg.w, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = new T.Mesh(geo, flagMat); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); return m;
  }
  const ANIM = []; // objetos que se mueven solos (lanchas, calesita, velas)
  (function buildCartoProps() {
    const gp = Geo(), fg = VG();
    WF = () => 0;
    // --- muelles: pilotes del lado del agua y bitas para amarrar
    for (const pl of PRX.docks || []) for (let i = 0; i + 3 < pl.length; i += 2) {
      const ax = tpx(pl[i]), ay = tpx(pl[i + 1]), bx = tpx(pl[i + 2]), by = tpx(pl[i + 3]), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, nx2 = -uy, ny2 = ux;
      for (const sg of [1, -1]) {
        let d = 0; while (d < 60 && G.tileAtPx(ax + ux * L / 2 + nx2 * d * sg, ay + uy * L / 2 + ny2 * d * sg) === 6) d++; // ancho del muelle de ese lado
        for (let t = 4; t < L - 2; t += 3 * HPM) {
          const x = ax + ux * t + nx2 * (d - 1) * sg, y = ay + uy * t + ny2 * (d - 1) * sg, wet = G.tileAtPx(x + nx2 * 6 * sg, y + ny2 * 6 * sg);
          if (wet !== 4 && wet !== TT.BRIDGEW) continue;
          obox(gp, x, y, ux, uy, 0.9, 0.9, -1, 4.2, rgb('#5a4430'), rgb('#4a3626'));                                                       // pilote
          if (Math.round(t / (3 * HPM)) % 2 === 0) obox(gp, x - nx2 * 3 * sg, y - ny2 * 3 * sg, ux, uy, 0.8, 0.8, 0, 2.2, rgb('#3a3a40'), rgb('#2a2a30')); // bita
        }
      }
    }
    // --- banderas rojas (Gauchito Gil): mástil de caña y paño que flamea
    for (const [xt, yt, hm, col] of PRX.flags || []) {
      const x = tpx(xt), y = tpx(yt), H = hm * MPX;
      obox(gp, x, y, 1, 0, 0.45, 0.45, 0, H + 1, rgb('#c8b890'), rgb('#a89870'));
      flagCloth(fg, x, y, H, 1.4 * HPM, 0.95 * HPM, rgb(col || '#d8201c'));
    }
    // --- sombrillas del jardín cervecero: paño en 8 gajos a rayas, mástil y mesa redonda
    for (const [xt, yt, rm] of PRX.parasols || []) {
      const x = tpx(xt), y = tpx(yt), R = rm * HPM, z1 = 2.3 * MPX, z0 = z1 - 0.5 * MPX, k = Math.floor(xt * 7 + yt * 3);
      const c1 = rgb(['#f2ece0', '#2a6a4a', '#c8302a'][k % 3]), c2 = rgb('#f6f2e8');
      obox(gp, x, y, 1, 0, 0.35, 0.35, 0, z1 + 0.6, rgb('#8a8a8a'), rgb('#6a6a6a'));
      for (let i = 0; i < 8; i++) {
        const a0 = i * Math.PI / 4, a1 = a0 + Math.PI / 4, c = i % 2 ? c1 : c2;
        tri3(gp, [x, y, z1 + 0.6], [x + Math.cos(a0) * R, y + Math.sin(a0) * R, z0], [x + Math.cos(a1) * R, y + Math.sin(a1) * R, z0], mul(c, 0.86 + 0.14 * Math.cos(a0 - 2.3)));
      }
      prism8(gp, x, y, R * 0.45, 2.1, 2.5, rgb('#7a5a3a'), rgb('#5a4028'));                       // mesa
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; obox(gp, x + Math.cos(a) * R * 0.75, y + Math.sin(a) * R * 0.75, 1, 0, 0.9, 0.9, 0, 1.5, rgb('#3a3a40'), rgb('#2a2a30')); } // banquetas
    }
    // --- plaza de juegos: hamacas, tobogán y calesita (que gira) sobre el arenero
    for (const [xt, yt, rm] of PRX.playgrounds || []) {
      const x = tpx(xt), y = tpx(yt), R = rm * HPM, red = rgb('#d8402a'), yel = rgb('#e8c030'), blu = rgb('#2a6ac8'), grn = rgb('#3a9a4a'), steel = rgb('#9aa0a8');
      // hamacas: dos pórticos en A con travesaño y tres asientos colgando
      const hx = x - R * 0.45, hy = y - R * 0.3, sw = 2.2 * HPM, H = 2.4 * MPX;
      for (const s of [-1, 1]) for (const d of [-1, 1]) leg3(gp, [hx + s * sw, hy + d * 1.2 * HPM, 0], [hx + s * sw, hy, H], 1, 0, 0.7, red);
      obox(gp, hx, hy, 1, 0, sw, 0.5, H - 0.6, H + 0.2, red, mul(red, 0.8));
      for (let i = -1; i <= 1; i++) {
        const sx = hx + i * sw * 0.6;
        for (const e of [-0.6, 0.6]) obox(gp, sx + e * HPM, hy, 1, 0, 0.12, 0.12, 1.4, H, steel, steel);
        obox(gp, sx, hy, 1, 0, 0.75 * HPM, 0.25 * HPM, 1.2, 1.6, [yel, blu, grn][i + 1], mul([yel, blu, grn][i + 1], 0.8));
      }
      // tobogán: torre con techito, escalera y rampa
      const tx2 = x + R * 0.4, ty2 = y - R * 0.25, th = 1.8 * MPX, ts = 0.8 * HPM;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) obox(gp, tx2 + a * ts, ty2 + b * ts, 1, 0, 0.3, 0.3, 0, th + 4, yel, mul(yel, 0.8));
      obox(gp, tx2, ty2, 1, 0, ts, ts, th - 0.4, th, blu, mul(blu, 0.8));
      pyramid(gp, tx2, ty2, 1, 0, ts * 1.25, th + 4, th + 7, red);
      for (let k = 0; k < 5; k++) obox(gp, tx2 - ts - 1 - k * 0.9, ty2, 1, 0, 0.25, ts * 0.8, 0, th * (1 - k / 5), steel, steel); // escalera
      quad4(gp, [tx2 + ts, ty2 - ts * 0.7, th], [tx2 + ts, ty2 + ts * 0.7, th], [tx2 + ts + 3 * HPM, ty2 + ts * 0.7, 0.5], [tx2 + ts + 3 * HPM, ty2 - ts * 0.7, 0.5], rgb('#f0f0f0'));
      for (const e of [-1, 1]) quad4(gp, [tx2 + ts, ty2 + e * ts * 0.7, th], [tx2 + ts + 3 * HPM, ty2 + e * ts * 0.7, 0.5], [tx2 + ts + 3 * HPM, ty2 + e * ts * 0.7, 1.6], [tx2 + ts, ty2 + e * ts * 0.7, th + 1.1], mul(red, 0.85));
      // calesita: plato de gajos de colores con pasamanos, gira
      const cg = Geo(), CR = 1.5 * HPM, cols = [red, yel, blu, grn];
      for (let i = 0; i < 8; i++) {
        const a0 = i * Math.PI / 4, a1 = a0 + Math.PI / 4;
        quad4(cg, [0, 0, 1.2], [Math.cos(a0) * CR, Math.sin(a0) * CR, 1.2], [Math.cos(a1) * CR, Math.sin(a1) * CR, 1.2], [0, 0, 1.2], cols[i % 4]);
        quad4(cg, [Math.cos(a0) * CR, Math.sin(a0) * CR, 0.4], [Math.cos(a1) * CR, Math.sin(a1) * CR, 0.4], [Math.cos(a1) * CR, Math.sin(a1) * CR, 1.2], [Math.cos(a0) * CR, Math.sin(a0) * CR, 1.2], mul(cols[i % 4], 0.7));
        if (i % 2 === 0) leg3(cg, [Math.cos(a0) * CR * 0.9, Math.sin(a0) * CR * 0.9, 1.2], [Math.cos(a0) * CR * 0.25, Math.sin(a0) * CR * 0.25, 3.4], -Math.sin(a0), Math.cos(a0), 0.3, steel);
      }
      obox(cg, 0, 0, 1, 0, 0.6, 0.6, 1.2, 3.6, steel, steel);
      const cm = toMesh(cg, plainMat); cm.matrixAutoUpdate = true; cm.position.set(x - R * 0.05, -(y + R * 0.45), 0); fijo(cm);
      ANIM.push(t => { cm.rotation.z = t * 0.9; });
      // bancos alrededor
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; obox(gp, x + Math.cos(a) * (R + 4), y + Math.sin(a) * (R + 4), -Math.sin(a), Math.cos(a), 1.6 * HPM / 2, 0.4 * HPM, 1.2, 1.8, rgb('#8a6444'), rgb('#6a4a30')); }
    }
    // --- altar del Gauchito Gil: casita roja en el centro de las banderas rojas (las celestes son de otros lugares), banderines, velas y cintas
    const fl = (PRX.flags || []).filter(q => q[3] === '#d8201c').map(([xt, yt, hm]) => [tpx(xt), tpx(yt), hm * MPX]);
    if (fl.length) {
      const ax0 = fl.reduce((s, f) => s + f[0], 0) / fl.length, ay0 = fl.reduce((s, f) => s + f[1], 0) / fl.length;
      const hasBld = G.BLD.some(b => b.name === 'Altar del Gauchito Gil');
      // frente hacia la calle más cercana
      let fx = 0, fy = 1, best = 1e9;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = 6; d < 80; d += 3) { const t = G.tileAtPx(ax0 + dx * d, ay0 + dy * d); if (t === 1) { if (d < best) { best = d; fx = dx; fy = dy; } break; } }
      const wA = 2.6 * HPM / 2, wB = 2 * HPM / 2, H = 1.9 * MPX, redA = rgb('#c8201c'), redD = rgb('#8a1010'), gold = rgb('#f0d040');
      if (!hasBld) {
        obox(gp, ax0, ay0, -fy, fx, wA + 0.8, wB + 0.8, 0, 0.8, rgb('#d8d0c0'), rgb('#a8a090'));     // base
        obox(gp, ax0, ay0, -fy, fx, wA, wB, 0.8, H, redA, mul(redA, 0.8));
        const ux = -fy, uy = fx, C = (sa, sb, z) => [ax0 + ux * wA * sa + fx * wB * sb, ay0 + uy * wA * sa + fy * wB * sb, z];
        const R0 = [ax0 - ux * wA, ay0 - uy * wA, H + 3.2], R1 = [ax0 + ux * wA, ay0 + uy * wA, H + 3.2];
        quad4(gp, C(-1.15, -1.25, H - 0.3), C(1.15, -1.25, H - 0.3), [R1[0] - fx * 0, R1[1], R1[2]], R0, redD);
        quad4(gp, C(1.15, 1.25, H - 0.3), C(-1.15, 1.25, H - 0.3), R0, R1, mul(redD, 0.8));
        obox(gp, ax0 + fx * (wB + 0.1), ay0 + fy * (wB + 0.1), ux, uy, wA * 0.45, 0.2, 1.4, H - 0.5, rgb('#2a1a14'), rgb('#2a1a14')); // hornacina
        obox(gp, ax0 + (R0[0] + R1[0]) / 2 - ax0, ay0 + (R0[1] + R1[1]) / 2 - ay0, 1, 0, 0.3, 0.3, H + 3, H + 7, gold, gold);           // cruz
        obox(gp, ax0, ay0, ux, uy, 1.4, 0.3, H + 5.3, H + 5.9, gold, gold);
      }
      // cintas rojas atadas alrededor y botellas/ofrendas en el piso
      const rr = lcg(1234);
      for (let i = 0; i < 26; i++) { const a = rr() * 6.283, d = 6 + rr() * 9; obox(gp, ax0 + Math.cos(a) * d, ay0 + Math.sin(a) * d, Math.cos(a), Math.sin(a), 0.5, 0.3, 0, 1 + rr() * 1.2, rr() < 0.7 ? redA : rgb('#3a8a3a'), mul(redA, 0.8)); }
      // banderines: del mástil más alto a los otros, triangulitos rojos y amarillos que cuelgan
      const top = fl.reduce((m, f) => f[2] > m[2] ? f : m, fl[0]);
      for (const f of fl) {
        if (f === top) continue;
        const A = [top[0], top[1], top[2]], B = [f[0], f[1], f[2] - 0.5];
        for (let k = 0; k < 7; k++) {
          const s = (k + 0.5) / 7, sag = Math.sin(s * Math.PI) * 3, x = A[0] + (B[0] - A[0]) * s, y = A[1] + (B[1] - A[1]) * s, z = A[2] + (B[2] - A[2]) * s - sag;
          const dx = (B[0] - A[0]) / 14, dy = (B[1] - A[1]) / 14, c = k % 2 ? gold : redA;
          vtri(fg, [x - dx * 0.5, y - dy * 0.5, z, 0.3], [x + dx * 0.5, y + dy * 0.5, z, 0.3], [x + 0.6, y + 0.4, z - 2.4, 0.8], c);
        }
      }
      // velas encendidas: llamitas brillantes (bloom) y un resplandor rojo-anaranjado que titila en el piso
      const candles = new T.Group(), flame = new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.7, 0.6) });
      const cgeo = new T.BoxGeometry(0.7, 0.7, 1.2), wax = new T.MeshLambertMaterial({ color: 0xf0e8d8 }), wgeo = new T.BoxGeometry(0.9, 0.9, 1.6);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * 6.283 + rr() * 0.3, d = (wA + 2.2) + rr() * 3, x = ax0 + Math.cos(a) * d, y = ay0 + Math.sin(a) * d;
        const w = new T.Mesh(wgeo, wax); w.position.set(x, -y, 0.8); candles.add(w);
        const f2 = new T.Mesh(cgeo, flame); f2.position.set(x, -y, 2.2); candles.add(f2);
      }
      scene.add(candles);
      const glow = new T.Mesh(unitPlane, beamShader(`float r = length(vUv - 0.5) * 2.0; float f = 0.85 + 0.15 * sin(uTime * 13.0) * sin(uTime * 7.3);
        gl_FragColor = vec4(uCol * pow(max(0.0, 1.0 - r), 2.2) * f, 1.0);`));
      glow.material.uniforms.uCol.value.setRGB(1.0, 0.32, 0.12); glow.position.set(ax0, -ay0, 1.0); glow.scale.set(70, 70, 1); glow.renderOrder = 6; scene.add(glow);
      const halo = new T.Mesh(unitPlane, glow.material); halo.position.set(ax0, -ay0, H + 2); halo.scale.set(34, 34, 1); halo.renderOrder = 6; scene.add(halo);
      ANIM.push(t => { glow.material.uniforms.uTime.value = t; const s = 1 + 0.05 * Math.sin(t * 9.1); glow.scale.set(70 * s, 70 * s, 1); });
    }
    if (gp.pos.length) fijo(toMesh(gp, plainMat));
    if (fg.pos.length) fijo(flagMesh(fg));
  })();

  function updateWorld(cx, cy) {
    U_TIME.value = tNow; { const k = 0.7 + 2.3 * sst(0.25, 1, CL.viento); U_VTO.value.set(Math.cos(CL.dir) * k, -Math.sin(CL.dir) * k); }
    dust.uniforms.uCol.value.setRGB(1.0, 0.82, 0.55).multiplyScalar(Math.max(0, 1 - 1.6 * CL.nubes) * (1 + 1.5 * CL.polvo)); dust.uniforms.uSize.value = 2 + 1.5 * CL.polvo;
    for (const f of ANIM) f(tNow);
    dust.uniforms.uCam.value.set(cx, -cy, 0);
    updateBirds();
    const wu = water.mat.uniforms, sm = sun.shadow.map ? sun.shadow.map.texture : null;
    wu.uShadowMap.value = sm; wu.uHasShadow.value = sm ? 1 : 0; wu.uTime.value = tNow;
    const p = G.player, o = p.car || p;
    U_PLY.value.set(o.x, -o.y, (o.z || 0));
    updateMarkers();
    // texturas de piso que hace rato no se ven: se liberan de la GPU (el canvas queda en el caché del juego)
    if (frame % 60 === 0) for (const c of G.chunks.values()) if (c.mesh && frame - (c.seen || 0) > 600) evict(c);
  }
  function evict(c) {
    if (c.veg) { scene.remove(c.veg); c.veg.geometry.dispose(); c.veg = null; }
    if (!c.mesh) return;
    if (PB) PB.soltar(c.mesh.material);
    scene.remove(c.mesh); c.mesh.material.dispose(); c.tex.dispose(); c.mesh = null; c.tex = null;
  }
  return { render, resize, setCalidad, usarPBR, puedePBR: !!PZ, get escala() { return autoK; }, evict, info: () => renderer.info, POST, LIGHT, sun, renderer, scene, camera, setDay, apocalipsis(k) { apoK = k ? 1 : 0; } };
};
