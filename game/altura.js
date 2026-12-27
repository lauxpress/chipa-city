// CHIPA CITY — la ciudad vista desde muy arriba, para el avión de línea. Pasando las nubes (ALTURA.CAMBIO) render3d.js deja de armar
// cuadras en 3D y muestra este piso: paños de 96x96 tiles dibujados en un canvas (terreno, techos reales con su sombra y árboles).
// El cambio de uno a otro queda tapado por la nube, que es la niebla del acabado final subida a tope.
(function () {
  'use strict';
  const N = 96, K = 4, TS = 12, LADO = N * TS, CAMBIO = 580, NUBE = 100, MAXP = 72; // N: tiles por paño; K: px de canvas por tile
  const COL = [[96, 104, 92], [62, 63, 71], [168, 165, 158], [64, 136, 56], [58, 84, 84], [214, 194, 142], [168, 126, 108], [74, 74, 82], [96, 104, 92], [70, 70, 77], [84, 146, 66], [76, 132, 62], [58, 84, 84], [72, 144, 60], [140, 116, 84]];
  window.ALTURA = { CAMBIO, crear(T, scene, G) {
    const paños = new Map(), geo = new T.PlaneGeometry(1, 1), grilla = new Map(), W = G.MD.w, H = G.MD.h; let arriba = false, cuadro = 0, fogPuesto = -1, fogBase = 0.07, fogH = 70, nubes = null;
    function indice() { for (const b of G.BLD) for (let y = Math.floor(b.miny / LADO); y <= Math.floor((b.maxy + 30) / LADO); y++) for (let x = Math.floor(b.minx / LADO); x <= Math.floor((b.maxx + 30) / LADO); x++) { const k = y * 4096 + x; let l = grilla.get(k); if (!l) grilla.set(k, l = []); l.push(b); } }
    function dibujar(cx, cy) {
      const chico = document.createElement('canvas'); chico.width = chico.height = N + 4; const q = chico.getContext('2d'), id = q.createImageData(N + 4, N + 4), d = id.data, X0 = cx * N, Y0 = cy * N, arb = [];
      for (let y = 0, o = 0; y < N + 4; y++) for (let x = 0; x < N + 4; x++, o += 4) {
        const X = Math.max(0, Math.min(W - 1, X0 + x - 2)), Y = Math.max(0, Math.min(H - 1, Y0 + y - 2)), t = G.tileAt(X, Y), c = COL[t], h = G.hash(X, Y, 71), v = (G.hash(X >> 3, Y >> 3, 72) - 0.5) * 12 + (h - 0.5) * 8;
        d[o] = c[0] + v; d[o + 1] = c[1] + v; d[o + 2] = c[2] + v * 0.8; d[o + 3] = 255;
        if (h < (t === 3 ? 0.075 : t === 11 ? 0.05 : t === 10 ? 0.012 : t === 13 ? 0.04 : 0)) arb.push([x - 2 + h * 9 % 1, y - 2 + h * 31 % 1, h]);
      }
      q.putImageData(id, 0, 0);
      const cv = document.createElement('canvas'); cv.width = cv.height = N * K; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(chico, -2 * K, -2 * K, (N + 4) * K, (N + 4) * K);
      if (window.ZONAS) window.ZONAS.mapa(g, X0, Y0, K);
      const s = K / TS, ox = X0 * TS, oy = Y0 * TS, forma = (b, dx) => { g.beginPath(); for (let i = 0; i < b.n; i++) g.lineTo((b.pts[2 * i] - ox + dx) * s, (b.pts[2 * i + 1] - oy + dx * 0.7) * s); g.closePath(); }, L = grilla.get(cy * 4096 + cx) || [];
      g.fillStyle = 'rgba(14,24,30,.42)'; for (const b of L) { forma(b, Math.min(46, 6 + b.floors * 5)); g.fill(); }
      for (const [x, y, h] of arb) { const r = (1.5 + (h * 57 % 1)) * 1.1; g.fillStyle = 'rgba(14,30,18,.4)'; g.beginPath(); g.arc(x * K + 1.6, y * K + 1.2, r, 0, 7); g.fill(); g.fillStyle = h * 83 % 1 < 0.07 ? '#c878c0' : h * 83 % 1 < 0.5 ? '#2f7030' : '#3d8238'; g.beginPath(); g.arc(x * K, y * K, r, 0, 7); g.fill(); }
      g.lineWidth = 0.6; for (const b of L) { const p = G.roofPal(b); forma(b, 0); g.fillStyle = p[0]; g.fill(); g.strokeStyle = p[1]; g.stroke(); }
      const t = new T.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4;
      const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map: t })); m.position.set(ox + LADO / 2, -(oy + LADO / 2), -4); m.scale.set(LADO, LADO, 1); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return { m, t, visto: 0 };
    }
    function capaNubes() { // un manto con huecos que queda abajo del avión; se dibuja sobre el piso, sin escribir profundidad
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uLuz: { value: 1 } },
        vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `varying vec2 vP; uniform float uT, uA, uLuz;
          float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          float fb(vec2 p){ return n(p) * 0.5 + n(p * 2.1 + 7.3) * 0.26 + n(p * 4.3 + 3.1) * 0.14 + n(p * 8.9) * 0.07; }
          void main(){ vec2 p = mod(vP, 400000.0) / 950.0 + vec2(uT * 0.018, uT * 0.006); float d = fb(p), e = fb(p + vec2(-0.09, 0.07)), a = smoothstep(0.52, 0.72, d);
            vec3 c = mix(vec3(0.72, 0.78, 0.88), vec3(1.0, 0.99, 0.96), clamp(0.62 + (d - e) * 3.2, 0.0, 1.0)) * uLuz; gl_FragColor = vec4(c, a * uA * 0.88); }` });
      const m = new T.Mesh(geo, mat); m.position.z = CAMBIO + 40; m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m;
    }
    return {
      // ¿va por arriba de las nubes? Con un margen, para que no titile en el límite
      activo(z) { return arriba = z > (arriba ? CAMBIO - 12 : CAMBIO + 12); },
      soltar() { if (!paños.size) return; let queda = 0; for (const p of paños.values()) { p.m.visible = false; queda++; } if (queda && ++cuadro % 600 === 0) { for (const p of paños.values()) { scene.remove(p.m); p.t.dispose(); p.m.material.dispose(); } paños.clear(); } },
      piso(x0, y0, w, h, vcx, vcy) {
        if (!grilla.size) indice(); cuadro++; for (const p of paños.values()) p.m.visible = false; const falta = [];
        for (let y = Math.floor(y0 / LADO); y <= Math.floor((y0 + h) / LADO); y++) for (let x = Math.floor(x0 / LADO); x <= Math.floor((x0 + w) / LADO); x++) { const p = paños.get(y * 4096 + x + 2048); if (p) { p.m.visible = true; p.visto = cuadro; } else falta.push([x, y, ((x + 0.5) * LADO - vcx) ** 2 + ((y + 0.5) * LADO - vcy) ** 2]); }
        falta.sort((a, b) => a[2] - b[2]); for (const [x, y] of falta.slice(0, falta.length > 8 ? 4 : 1)) { const p = dibujar(x, y); p.visto = cuadro; paños.set(y * 4096 + x + 2048, p); }
        if (paños.size > MAXP) { const l = [...paños].sort((a, b) => a[1].visto - b[1].visto); for (const [k, p] of l.slice(0, paños.size - MAXP)) { if (p.visto === cuadro) break; scene.remove(p.m); p.t.dispose(); p.m.material.dispose(); paños.delete(k); } }
      },
      // la nube que se atraviesa (niebla del acabado) y el manto que queda abajo
      nubes(z, u, cx, cy, ancho, t, luz) {
        const w = Math.max(0, 1 - Math.abs(z - CAMBIO) / NUBE), k = Math.min(1, w * 1.7); if (u.uFogMax.value !== fogPuesto) fogBase = u.uFogMax.value; fogPuesto = u.uFogMax.value = fogBase + (0.985 - fogBase) * k * k * (3 - 2 * k); u.uFogH.value = fogH + (w > 0 ? 60000 : 0);
        if (z < CAMBIO) { if (nubes) nubes.visible = false; return; } if (!nubes) nubes = capaNubes(); nubes.visible = true; nubes.position.x = cx; nubes.position.y = -cy; nubes.scale.set(ancho, ancho, 1); const q = nubes.material.uniforms; q.uT.value = t; q.uA.value = Math.min(1, (z - CAMBIO) / 260); q.uLuz.value = luz;
      },
    };
  } };
})();
