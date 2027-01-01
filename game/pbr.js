// CHIPA CITY — PRUEBA de materiales PBR (renderizado basado en física) en una sola cuadra: Quintana, cerca de la plaza 25 de Mayo.
// Se prende abriendo el juego con #pbr al final de la URL: lleva al jugador a la cuadra y muestra botones para comparar antes y
// después, mojar la calle y cambiar la hora, con los cuadros por segundo. Sin #pbr no crea nada y el juego se dibuja como siempre.
// Cada superficie tiene rugosidad, si es metal y relieve; refleja un cielo y unas fachadas dibujados una vez por hora de juego.
// El color y la luz difusa son los de siempre (misma cuenta que calidad.js): PBR suma solo el brillo y el relieve.
'use strict';
window.PBR = (() => {
  const T = window.THREE, pedido = /(^|[#&])pbr\b/.test(location.hash);
  const ZONA = { x0: 70440, y0: 30380, x1: 71050, y1: 30860 }; // px del mundo: los edificios de las dos veredas y la calle
  const P = { pedido, activo: pedido, mojado: 0, ZONA, crear };
  P.dentro = (x, y, m = 0) => pedido && x > ZONA.x0 - m && x < ZONA.x1 + m && y > ZONA.y0 - m && y < ZONA.y1 + m;
  P.edificio = bd => P.dentro((bd.minx + bd.maxx) / 2, (bd.miny + bd.maxy) / 2);
  P.cuadra = (cx, cy, lado) => pedido && (cx + 1) * lado > ZONA.x0 && cx * lado < ZONA.x1 && (cy + 1) * lado > ZONA.y0 && cy * lado < ZONA.y1;
  if (!pedido || !T) return P;

  const NLUZ = 10; // faroles y faros que se reflejan a la vez
  const azar = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ------------------------------------------------------------ textura de detalle que se repite: rg = pendiente, b = altura, a = manchas grandes
  function detalle(semilla, grano) {
    const N = 256, r = azar(semilla), h = new Float32Array(N * N), m = new Float32Array(N * N);
    const sumar = (dst, celdas, k) => { // ruido de valor que cierra en los bordes
      const g = Array.from({ length: celdas * celdas }, r), q = N / celdas;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / q, fy = y / q, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const a = (p, o) => g[((j + o) % celdas) * celdas + (i + p) % celdas];
        dst[y * N + x] += k * ((a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v);
      }
    };
    for (const [c, k] of grano) sumar(h, c, k);
    for (const [c, k] of [[3, 0.5], [7, 0.3], [17, 0.2]]) sumar(m, c, k);
    const d = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N], b = v => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4;
      d[i] = b(0.5 + (at(x + 1, y) - at(x - 1, y)) * 1.6); d[i + 1] = b(0.5 + (at(x, y + 1) - at(x, y - 1)) * 1.6); d[i + 2] = b(at(x, y)); d[i + 3] = b(m[y * N + x]); }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }

  function crear(renderer, CAL, G) {
    const C = CAL.U, MATS = [];
    const U = {
      uPDet: { value: detalle(77, [[32, 0.3], [64, 0.35], [128, 0.35]]) }, uPRev: { value: detalle(1234, [[8, 0.35], [24, 0.3], [64, 0.2], [128, 0.15]]) },
      uPZona: { value: new T.Vector4(ZONA.x0, -ZONA.y1, ZONA.x1, -ZONA.y0) }, uMoj: { value: 0 }, uPSol: { value: 1 }, uPT: { value: 0 },
      uLuzP: { value: Array.from({ length: NLUZ }, () => new T.Vector4()) }, uLuzC: { value: Array.from({ length: NLUZ }, () => new T.Vector3()) }, uNLuz: { value: 0 },
    };

    // ---------------------------------------------------------- lo que se refleja: cielo, nubes y las fachadas de la cuadra, a distintas rugosidades
    const pm = new T.PMREMGenerator(renderer), esc = new T.Scene(); let env = null, clave = '';
    esc.add(new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uCieloA: C.uCieloA, uCieloB: C.uCieloB, uSolDir: C.uSolDir, uSolCol: C.uSolCol, uNoche: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uCieloA, uCieloB, uSolDir, uSolCol; uniform float uNoche;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        void main() { vec3 d = normalize(vD);
          vec2 q = d.xy / max(d.z + 0.25, 0.1) * 2.2; float nube = smoothstep(0.45, 0.75, vn(q) * 0.65 + vn(q * 2.7 + 5.0) * 0.35);
          vec3 c = mix(mix(uCieloB, uCieloA, smoothstep(0.0, 0.7, d.z)), uCieloB, nube * 0.65) + uSolCol * pow(max(dot(d, uSolDir), 0.0), 24.0) * 0.35;
          float a = atan(d.y, d.x) * 2.5, casa = floor(a), alto = 0.1 + 0.3 * h1(vec2(casa, 1.0)) * (0.35 + 0.65 * abs(d.y)); // fachadas al norte y al sur; la calle se abre al este y al oeste
          if (d.z < alto) { float t = h1(vec2(casa, 7.0)); vec3 f = mix(vec3(0.78, 0.7, 0.58), vec3(0.62, 0.52, 0.46), t) * (uCieloB * 0.55 + uSolCol * 0.25);
            vec2 w = vec2(fract(a * 4.0), fract(d.z * 9.0)); if (w.x > 0.3 && w.x < 0.7 && w.y > 0.3 && w.y < 0.75) f = mix(f * 0.45, vec3(1.3, 0.95, 0.55), uNoche * step(0.45, h1(vec2(floor(a * 4.0), floor(d.z * 9.0))))); c = f; }
          if (d.z < -0.06) c = mix(vec3(0.5, 0.48, 0.44), vec3(0.22, 0.23, 0.26), smoothstep(-0.1, -0.35, d.z)) * (uCieloB * 0.6 + uSolCol * 0.3);
          gl_FragColor = vec4(c, 1.0); }` })));
    function ambiente(noche) { // se rehace cada cuarto de hora de juego
      const q = [C.uCieloA.value, C.uCieloB.value, C.uSolCol.value].map(c => [c.r, c.g, c.b].map(v => Math.round(v * 24)).join()).join('|'); if (q === clave || !P.activo) return; clave = q;
      esc.children[0].material.uniforms.uNoche.value = noche; const v = env, tg = renderer.getRenderTarget(); env = pm.fromScene(esc, 0, 0.1, 50); renderer.setRenderTarget(tg);
      for (const m of MATS) m.envMap = env.texture; if (v) v.dispose();
    }

    // ---------------------------------------------------------- el sombreador: una sola base y una receta por superficie
    // Cada receta escribe pR (rugosidad), pM (metal), pF (reflejo de frente) y pG (pendiente del relieve, en el espacio de la cámara).
    const BASE = `
      uniform sampler2D uPDet, uPRev; uniform vec4 uPZona; uniform float uMoj, uPT, uPSol; uniform vec4 uLuzP[${NLUZ}]; uniform vec3 uLuzC[${NLUZ}]; uniform int uNLuz;
      float pF = 0.04, pR = 0.9, pM = 0.0, pAlza = 0.0, pSol = 0.4; vec3 pG = vec3(0.0);
      float pLum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
      float pH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 pVista(vec3 d) { return (viewMatrix * vec4(d, 0.0)).xyz; }
      // hacia dónde crece cada coordenada de la textura sobre la superficie (constante por cara: no escalona el relieve)
      void pTangentes(vec3 vp, vec3 n, vec2 uv, out vec3 gu, out vec3 gv) { vec3 sx = dFdx(vp), sy = dFdy(vp), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); d = abs(d) < 1e-7 ? 1e-7 : d;
        vec2 a = dFdx(uv), b = dFdy(uv); gu = (r1 * a.x + r2 * b.x) / d; gv = (r1 * a.y + r2 * b.y) / d; }`;
    const RECETA = {
      piso: `
        vec2 wp = vCw.xy; vec2 bz = min(wp - uPZona.xy, uPZona.zw - wp); float zona = smoothstep(0.0, 24.0, min(bz.x, bz.y));
        if (uDet > 0.75 && zona < 1.0) normal = normalize(mix(cRelieve(normal, -vViewPosition, cAl), normal, zona)); // afuera de la prueba, el relieve de siempre
        if (zona > 0.0) { vec3 b = texture2D(map, vUv).rgb; float l = pLum(b), sat = max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b)), verde = smoothstep(0.03, 0.12, b.g - max(b.r, b.b));
          float asf = (1.0 - verde) * (1.0 - smoothstep(0.46, 0.56, l)), ver = (1.0 - verde) * smoothstep(0.5, 0.6, l);
          vec4 d1 = texture2D(uPDet, wp / 42.0), d2 = texture2D(uPDet, wp.yx / 190.0 + 0.3);
          float tx = 1.0 / 768.0, lx = pLum(texture2D(map, vUv + vec2(tx, 0.0)).rgb) - l, ly = pLum(texture2D(map, vUv + vec2(0.0, tx)).rgb) - l; // las juntas y grietas dibujadas pasan a tener profundidad
          vec2 g = (d1.rg - 0.5) * (asf * 0.5 + verde * 0.7 + ver * 0.12) + clamp(vec2(lx, ly) * 3.0, -0.5, 0.5) * (ver * 0.9 + asf * 0.5);
          pR = mix(mix(0.95, 0.8 - d2.a * 0.22 - d1.b * 0.1, asf), 0.58 + d2.a * 0.25, ver); pF = 0.05 * (asf + ver);
          diffuseColor.rgb *= mix(1.0, 0.86 + 0.28 * d1.b, asf * zona) * mix(1.0, 0.94 + 0.14 * d2.a, ver * zona);
          if (uMoj > 0.0) { // mojado: oscurece, alisa y junta charcos en lo bajo
            float ch = smoothstep(0.5, 0.56, d2.a + (0.5 - d1.b) * 0.1) * (asf + ver * 0.5) * uMoj, hum = uMoj * (asf + ver * 0.8 + verde * 0.25) * zona;
            vec2 on = vec2(sin(wp.x * 0.9 + uPT * 1.7 + sin(wp.y * 0.6)), cos(wp.y * 1.1 - uPT * 1.4)) * 0.012;
            diffuseColor.rgb *= 1.0 - hum * (0.3 + 0.2 * ch); pR = mix(pR, mix(0.34, 0.06, ch), hum); pF = mix(pF, 0.2 + 0.1 * ch, hum); g = mix(g * (1.0 - 0.45 * hum), on, ch); }
          pG = pVista(vec3(g * zona, 0.0)); pR = mix(1.0, pR, zona); pF *= zona; }`,
      pared: `
        vec3 gu, gv; pTangentes(-vViewPosition, normal, vUv, gu, gv);
        vec3 nw = inverseTransformDirection(normal, viewMatrix), tg = normalize(vec3(-nw.y, nw.x, 1e-4)); vec2 q = vec2(dot(vSeeW.xy, tg.xy), vSeeW.z);
        vec3 b = texture2D(map, vUv).rgb; float l = pLum(b), sat = max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b)), vid = 0.0; vec4 r1 = texture2D(uPRev, q / 22.0), r2 = texture2D(uPRev, q * vec2(1.0, 0.25) / 90.0);
        #ifdef USE_EMISSIVEMAP
          vid = smoothstep(0.35, 0.7, texture2D(emissiveMap, vUv).r);
        #endif
        vec2 tx = vec2(0.5 / PANCHO, 0.5 / 12.0); float lx = pLum(texture2D(map, vUv + vec2(tx.x, 0.0)).rgb) - l, ly = pLum(texture2D(map, vUv + vec2(0.0, tx.y)).rgb) - l;
        vec2 g = (r1.rg - 0.5) * 0.5 * (1.0 - vid); pG = pVista(tg * g.x + vec3(0.0, 0.0, g.y)) + (gu * lx / tx.x + gv * ly / tx.y) * 0.5 * (1.0 - vid);
        float hum = smoothstep(4.5, 0.0, vSeeW.z) * (0.5 + 0.5 * r1.a); // humedad que sube del zócalo y chorreaduras
        diffuseColor.rgb *= mix(1.0, (0.9 + 0.2 * r1.b) * (1.0 - 0.3 * hum) * (0.88 + 0.22 * r2.a), 1.0 - vid);
        pR = 0.88; pF = 0.035;
        #ifdef PCOMERCIO
          float cort = step(33.0 / 64.0, vUv.x - floor(vUv.x)) * step(vUv.y - floor(vUv.y), 0.68) * smoothstep(0.1, 0.05, sat); pM = cort * 0.6; pR = mix(pR, 0.38, cort); // persiana de chapa
        #endif
        if (vid > 0.0) { vec2 c = floor(vec2(vUv.x * PANCHO / 8.0, vUv.y)); float h = pH(c + floor(vSeeW.xy / 90.0)); // cada vidrio, apenas torcido distinto
          pG += pVista(tg * (h - 0.5) * 0.22 + vec3(0.0, 0.0, (fract(h * 7.3) - 0.5) * 0.14)) * vid; diffuseColor.rgb *= 1.0 - 0.45 * vid; pR = mix(pR, 0.07, vid); pF = mix(pF, 0.5, vid); pAlza = vid * 1.4; }`,
      techo: `
        vec3 gu, gv; pTangentes(-vViewPosition, normal, vUv, gu, gv);
        vec3 b = vColor; float sat = max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b)), horiz = inverseTransformDirection(normal, viewMatrix).z; vec4 r1 = texture2D(uPRev, vSeeW.xy / 30.0), r2 = texture2D(uPDet, vSeeW.yx / 150.0);
        #if PTECHO == 1 // chapa: la onda de verdad, pintada o de cinc, con óxido
          float f = vUv.x * 5.0, ve = 1.0 - smoothstep(0.3, 0.65, fwidth(f)), cinc = 1.0 - smoothstep(0.1, 0.22, sat), ox = smoothstep(0.56, 0.74, texture2D(uPDet, vSeeW.xy / 210.0 + 0.2).a * 0.8 + (r1.b - 0.5) * 0.9 + 0.08) * 0.6;
          pG = gu * cos(f * 6.2832) * 6.2832 * 5.0 * 0.14 * ve + pVista(vec3((r1.rg - 0.5) * 0.14, 0.0));
          pM = cinc * 0.8 * (1.0 - ox); pR = mix(mix(0.42, 0.36, cinc) + (1.0 - ve) * 0.14 + r1.b * 0.1, 0.92, ox); pF = mix(0.075, 0.03, ox);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + 0.1 * cinc), vec3(0.47, 0.27, 0.17) * (0.7 + 0.6 * r1.b), ox * 0.6);
        #elif PTECHO == 2 // teja: media caña por teja, cada una de su tono
          float fila = vUv.y * 6.0, f = vUv.x * 8.0 + 0.5 * mod(floor(fila), 2.0), ve = 1.0 - smoothstep(0.25, 0.6, max(fwidth(f), fwidth(fila)));
          pG = (gu * cos(f * 6.2832) * 6.2832 * 8.0 * 0.16 - gv * 6.0 * 0.25 * (fract(fila) - 0.3)) * ve + pVista(vec3((r1.rg - 0.5) * 0.25, 0.0));
          diffuseColor.rgb *= 0.84 + 0.3 * mix(0.5, pH(floor(vec2(f, fila))), ve); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.27, 0.2), smoothstep(0.55, 0.7, r1.a) * 0.35); pR = 0.72; pF = 0.05;
        #else // losa pintada o membrana aluminizada, con charcos si está mojado
          float membr = PTECHO == 4 ? 1.0 - smoothstep(0.08, 0.2, sat) : 0.0; pG = pVista(vec3((r1.rg - 0.5) * mix(0.45, 0.3, membr), 0.0)); pM = membr * 0.35; pR = mix(0.86, 0.5 + r1.b * 0.2, membr); pF = 0.04;
          diffuseColor.rgb *= (0.86 + 0.26 * r1.b) * (0.86 + 0.24 * r2.a);
          float ch = smoothstep(0.52, 0.6, r2.a) * uMoj * step(0.9, horiz); diffuseColor.rgb *= 1.0 - 0.28 * uMoj - 0.15 * ch; pR = mix(pR * (1.0 - 0.35 * uMoj), 0.06, ch); pF = mix(pF + 0.08 * uMoj, 0.28, ch); pM *= (1.0 - ch) * (1.0 - 0.5 * uMoj); pG *= 1.0 - ch; pSol = mix(0.4, 0.22, uMoj);
        #endif
        #if PTECHO < 3
          pR *= 1.0 - 0.25 * uMoj; pF += 0.03 * uMoj; pSol = 0.24; diffuseColor.rgb *= 1.0 - 0.18 * uMoj;
        #endif`,
      liso: `
        vec3 b = diffuseColor.rgb; float l = pLum(b), sat = max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b)); vec4 r1 = texture2D(uPRev, (vSeeW.xy + vSeeW.zz * vec2(0.7, 0.4)) / 24.0); // parapetos, toldos, tanques y aires
        pR = l < 0.3 ? 0.34 : sat < 0.07 && l > 0.5 ? 0.5 : 0.8; pF = l < 0.3 ? 0.1 : 0.05; pG = pVista(vec3((r1.rg - 0.5) * 0.25, 0.0)); diffuseColor.rgb *= 0.9 + 0.2 * r1.b;`,
      auto: `
        vec3 ax = vec3(0.0); int mt = int(vMat + 0.5); // 1 y 2 pintura · 3 a 7 luces · 8 vidrio · 9 cromo · 0 goma y plástico
        if (mt == 1 || mt == 2) { pR = 0.18; pF = 0.27; } else if (mt == 8) { pR = 0.05; pF = 0.4; diffuseColor.rgb *= 0.7; } else if (mt == 9) { pR = 0.14; pM = 0.95; pF = 0.5; } else if (mt > 2) { pR = 0.15; pF = 0.15; } else { pR = 0.7; pF = 0.05; }
        float apag = smoothstep(0.35, 0.9, vOsc); pF *= 0.15 + 0.85 * apag; pR = mix(0.95, pR, apag); pM *= apag;`,
    };
    // sh: lo que da onBeforeCompile · tipo: clave de RECETA · defs: #define propios
    function sombreador(sh, tipo, defs = '') {
      Object.assign(sh.uniforms, U);
      let f = defs + '\n' + sh.fragmentShader; const r = (a, b) => { if (!f.includes(a)) console.error('PBR: falta ' + a); f = f.replace(a, b); };
      r('void main() {', BASE + '\nvoid main() {');
      if (tipo === 'piso') r('if (uDet > 0.75) normal = cRelieve(normal, -vViewPosition, cAl);', ''); // en un charco, ese relieve hace chispas
      // el relieve necesita la normal: se arma antes que la rugosidad
      r('#include <roughnessmap_fragment>', ''); r('#include <metalnessmap_fragment>', '');
      r('#include <normal_fragment_maps>', (tipo === 'piso' ? '#include <normal_fragment_maps>\n' : '') + '{' + RECETA[tipo] + `\n}
        pG *= min(1.0, 1.5 / max(length(pG), 1e-4)); // en los bordes, las derivadas se disparan y quedan puntitos
        normal = normalize(normal - (pG - normal * dot(pG, normal)));
        float roughnessFactor = pR, metalnessFactor = pM;`);
      r('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = mix(vec3(pF), diffuseColor.rgb, pM); material.specularF90 = clamp(pF * 14.0, 0.0, 1.0);');
      // solo el reflejo: la luz del cielo ya la pone la hemisférica, igual que en el resto de la ciudad
      // el sol y la cámara quedan casi espejados sobre todo lo horizontal: sin moderarlo, un techo entero se quema
      r('#include <lights_fragment_maps>', `reflectedLight.directSpecular = min(reflectedLight.directSpecular * pSol * uPSol, vec3(1.2));
        { vec3 rv = reflect(-geometry.viewDir, geometry.normal); rv = inverseTransformDirection(normalize(mix(rv, geometry.normal, material.roughness * material.roughness)), viewMatrix);
          rv = normalize(rv + vec3(0.0, 0.0, pAlza)); // se mira desde arriba: sin esto los vidrios reflejarían siempre la vereda
          radiance += textureCubeUV(envMap, rv, material.roughness).rgb; }
        for (int i = 0; i < ${NLUZ}; i++) { if (i >= uNLuz) break; vec3 L = (viewMatrix * vec4(uLuzP[i].xyz, 1.0)).xyz + vViewPosition; float dl = length(L), at = max(0.0, 1.0 - dl / uLuzP[i].w); if (at <= 0.0) continue; L /= dl;
          reflectedLight.directSpecular += min(uLuzC[i] * at * at * saturate(dot(geometry.normal, L)) * BRDF_GGX(L, geometry.viewDir, geometry.normal, material.specularColor, material.specularF90, max(material.roughness, 0.24)), vec3(0.2)); }`);
      r('#include <output_fragment>', 'outgoingLight = min(outgoingLight, vec3(3.0));\n #include <output_fragment>');
      sh.fragmentShader = f;
    }
    const nuevo = (o, clave, compilar) => { const m = new T.MeshStandardMaterial(Object.assign({ roughness: 1, metalness: 0, side: T.DoubleSide, envMap: env && env.texture }, o)); m.onBeforeCompile = compilar; m.customProgramCacheKey = () => 'pbr_' + clave; MATS.push(m); return m; };
    ambiente(0);
    return {
      U, sombreador, nuevo, ambiente,
      // faroles y faros cercanos (los junta addLight de render3d.js)
      luces: [], cuadro(t, x, y, noche) {
        U.uPT.value = t; U.uMoj.value = P.mojado; U.uPSol.value = 1 - 0.68 * noche; // la luna brilla menos que el sol
         const l = this.luces; l.sort((a, b) => (a[0] - x) ** 2 + (a[1] - y) ** 2 - (b[0] - x) ** 2 - (b[1] - y) ** 2); const n = U.uNLuz.value = Math.min(NLUZ, l.length);
        for (let i = 0; i < n; i++) { const q = l[i]; U.uLuzP.value[i].set(q[0], -q[1], q[2], q[3]); U.uLuzC.value[i].set(q[4], q[5], q[6]).multiplyScalar(noche); } l.length = 0;
      },
      soltar(m) { const i = MATS.indexOf(m); if (i >= 0) MATS.splice(i, 1); },
      FICHA_TECHO: { chapa: 1, teja: 2, losa: 3, membrana: 4 },
    };
  }

  // ------------------------------------------------------------ botones de la prueba: antes/después, calle mojada, hora, y cuadros por segundo
  addEventListener('load', () => {
    const C = window.Chipa, R3 = window.__game && window.__game.R3; if (!C || !R3) return;
    const css = document.createElement('style');
    css.textContent = `#pbr { position: fixed; left: 50%; top: 10px; transform: translateX(-50%); z-index: 60; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; max-width: 96vw; font: 600 15px/1.2 'Fredoka', system-ui, sans-serif; }
      #pbr button, #pbr span { min-height: 40px; padding: 9px 13px; font: inherit; color: #fff; background: rgba(27,32,48,.9); border: 2px solid #3a4468; border-radius: 12px; } #pbr button { cursor: pointer; } #pbr button.si { border-color: #f0c030; }
      #pbr span { min-width: 92px; text-align: center; border-color: transparent; font-variant-numeric: tabular-nums; }`;
    document.head.appendChild(css); const caja = document.createElement('div'); caja.id = 'pbr'; document.body.appendChild(caja);
    const HORAS = [['mañana', 10], ['atardecer', 19], ['noche', 21.5]]; let h = 0;
    const boton = (txt, f) => { const b = document.createElement('button'); b.type = 'button'; const pinta = () => { const [t, si] = txt(); b.textContent = t; b.classList.toggle('si', si); };
      for (const e of ['pointerdown', 'touchstart']) b.addEventListener(e, ev => ev.stopPropagation()); b.addEventListener('click', () => { f(); pinta(); b.blur(); }); pinta(); caja.appendChild(b); }; // blur: que ESPACIO y ENTER sigan siendo del juego
    const poner = () => { if (C.vida) C.vida.setHora(HORAS[h][1]); R3.setDay(HORAS[h][1]); };
    boton(() => [P.activo ? 'Después (PBR)' : 'Antes', P.activo], () => R3.usarPBR(!P.activo));
    boton(() => [P.mojado ? 'Calle mojada' : 'Calle seca', !!P.mojado], () => { P.mojado = P.mojado ? 0 : 1; });
    boton(() => ['Hora: ' + HORAS[h][0], false], () => { h = (h + 1) % HORAS.length; poner(); });
    const fps = document.createElement('span'); caja.appendChild(fps); let n = 0, t0 = performance.now();
    (function contar() { n++; const t = performance.now(); if (t - t0 > 1000) { fps.textContent = Math.round(n * 1000 / (t - t0)) + ' cuadros/s'; n = 0; t0 = t; } requestAnimationFrame(contar); })();
    C.teleport(70760, 30672); poner();
  });
  return P;
})();
