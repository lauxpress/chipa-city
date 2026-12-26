// CHIPA CITY — el tramo elevado que une el Puente General Belgrano con la Av. 3 de Abril: el tablero no baja al terminar el puente,
// sigue sobre un terraplén por la curva de Pedro Ferré y recién toca el piso donde empalma con la avenida (foto de Lau).
// Cada rampa es un "puente" más de MAPDATA.bridges (con ramp y perfil de alturas): game.js sube a autos y peatones, y acá se dibuja.
// Se carga después de entradas.js y antes de puente.js y game.js. Coordenadas en tiles del mapa ampliado (despl = [0, 909]).
(function () {
  'use strict';
  const MD = window.MAPDATA, L = window.LUGARES3D, B = MD && MD.bridges && MD.bridges.find(b => b.pylons); if (!B || !L) return;
  const TS = 12, [DX, DY] = MD.despl || [0, 0], N = (x, y) => [x + DX, y + DY - 909], ALTO = 22; // px: unos 5,5 m sobre la calle de abajo
  B.fin = ALTO; // el puente ya no termina en el piso
  const largo = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
  const EJES = { // [ancho en tiles, puntos, perfil: [distancia, alto]...]; los ejes son los de las calles del mapa
    plato: [8.6, [[864.8, 2031.8], [872, 2032.2], [886.4, 2032.8]], () => [[0, 1], [1, 1]]],                                        // donde se abren las cuatro manos
    salida: [5, [[866.8, 2032.08], [880, 2034.4], [893.28, 2036.77], [910.95, 2038.47], [916.29, 2038.57], [920.1, 2038.5], [924.49, 2037.68], [928.27, 2036.51], [932.05, 2034.67], [935.12, 2032.66], [938.87, 2029.84], [965.06, 2004.55]], l => [[0, 1], [30, 1], [l, 0]]],
    retorno: [4.6, [[893.28, 2036.77], [909.74, 2035.57], [915.54, 2034.64], [919.95, 2033.67], [923.99, 2032.36], [926.69, 2031.1], [929.08, 2029.52], [932.17, 2026.86], [934.17, 2024.58], [936.03, 2021.6], [937.35, 2018.73], [938, 2016.1], [938.5, 2011.6]], l => [[0, 1], [3, 1], [25, 0.85], [l, 0]]],
    entrada: [5, [[866.8, 2032.08], [876.54, 2030.75], [883.89, 2028.15], [933.5, 2008.7]], l => [[0, 1], [30, 1], [l, 0]]],
    lazo: [5, [[883.89, 2028.15], [889.67, 2023.12], [892.22, 2020.46], [894.14, 2017.71], [895.49, 2015.02], [896.43, 2012.18], [896.64, 2009.41], [896.64, 2006.66], [896.29, 2003], [895.67, 1999.89], [894.01, 1996.23]], l => [[0, 1], [9, 1], [l, 0]]],
  };
  const RAMPAS = Object.entries(EJES).map(([id, [w, p, f]], i) => { const pts = p.map(q => N(...q)); return { id, w, pts, l: largo(pts), perfil: f(largo(pts)).map(([s, k]) => [s, k * ALTO]), capa: [0, 0.24, 0.16, 0.12, 0.06][i] }; });
  for (const r of RAMPAS) MD.bridges.push({ name: B.name, w: r.w, deck: ALTO / 4, pylons: false, ramp: true, len: r.l * MD.tileMeters, pts: r.pts.flat(), perfil: r.perfil });
  const alto = (r, s) => { const P = r.perfil; for (let i = 1; i < P.length; i++) if (s <= P[i][0] || i === P.length - 1) { const u = Math.min(1, Math.max(0, (s - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u * u * (3 - 2 * u); } };
  const punto = (r, s) => { let d = 0; const p = r.pts; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s <= d + l || i === p.length - 1) { const t = Math.min(1, (s - d) / l); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } d += l; } };
  const marco = (r, s) => { const a = punto(r, Math.max(0, s - 1.2)), c = punto(r, Math.min(r.l, s + 1.2)), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, [x, y] = punto(r, s), ux = (c[0] - a[0]) / l, uy = (c[1] - a[1]) / l; return { x, y, ux, uy, nx: -uy, ny: ux, z: alto(r, s) }; };
  // ¿cae sobre otra de las rampas o sobre el puente? devuelve el alto de esa calzada, o null
  const PUENTE = { w: B.w, pts: Array.from({ length: 5 }, (_, i) => B.pts.slice(B.pts.length - 10 + i * 2, B.pts.length - 8 + i * 2)), perfil: [[0, ALTO], [1, ALTO]] };
  const sobre = (x, y, menos, m = 0) => { let z = null; for (const r of [PUENTE, ...RAMPAS]) { if (r === menos) continue; let d = 0; for (let i = 1; i < r.pts.length; i++) { const [ax, ay] = r.pts[i - 1], dx = r.pts[i][0] - ax, dy = r.pts[i][1] - ay, l = Math.hypot(dx, dy), t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l / l)); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < r.w / 2 + m) z = Math.max(z || 0, alto(r, d + t * l)); d += l; } } return z; };
  const PASO = 1.1, TALUD = 1.7, muestras = r => Math.ceil(r.l / PASO), muro = (r, sg) => (r.id === 'salida' || r.id === 'plato') && sg > 0; // el lado de la calle Silveira es un muro; el resto, terraplén de pasto
  // al pie del terraplén no se pasa caminando ni en auto
  for (const r of RAMPAS) for (const sg of [-1, 1]) { let tira = []; const corta = () => { if (tira.length > 1) L.walls.push(tira); tira = []; };
    for (let i = 0; i <= muestras(r); i++) { const f = marco(r, Math.min(r.l, i * PASO)), d = r.w / 2 + 0.15 + (muro(r, sg) ? 0 : f.z * TALUD / TS * 0.75), p = [f.x + f.nx * d * sg, f.y + f.ny * d * sg]; if (f.z < 6.6 || sobre(p[0], p[1], r, 0.3) !== null) corta(); else tira.push(p); } corta(); }

  const P3 = window.PUENTE3D = window.PUENTE3D || {};
  P3.rampas = function (A) {
    const { G, TT, HPM, Geo, rgb, mul, quad4, obox } = A, X = t => (t + 0.5) * TS, conc = rgb('#a19b8f'), acero = rgb('#9aa0a6'), blanco = rgb('#e8e8e2'), lampC = rgb('#eef0f0'), az = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    const calle = t => t === 1 || t === 9 || t === TT.BRIDGE || t === 7, LT = 24; // tiles que cubre el dibujo del asfalto a lo largo
    const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g2 = c.getContext('2d'); g2.fillStyle = '#4a4a53'; g2.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 5200; i++) { const v = 60 + az(i) * 30; g2.fillStyle = `rgba(${v},${v},${v + 8},.35)`; g2.fillRect(az(i + 0.3) * 256, az(i + 0.7) * 1024, 2 + az(i + 0.1) * 5, 2 + az(i + 0.9) * 5); }
    const liso = document.createElement('canvas'); liso.width = 256; liso.height = 1024; liso.getContext('2d').drawImage(c, 0, 0); g2.fillStyle = 'rgba(236,236,228,.85)'; for (let k = 0; k < 20; k++) g2.fillRect(125, k * 51.2 + 6, 5, 25);
    for (const r of RAMPAS) {
      const piso = Geo(), g = Geo(), hw = r.w / 2, n = muestras(r), F = Array.from({ length: n + 1 }, (_, i) => marco(r, Math.min(r.l, i * PASO)));
      const Q = (f, d, z) => [X(f.x + f.nx * d), X(f.y + f.ny * d), z];
      // perfil del terraplén en cada muestra: hasta dónde llega el pasto y a qué altura muere
      const pie = [-1, 1].map(sg => F.map(f => { const borde = [f.x + f.nx * (hw + 0.1) * sg, f.y + f.ny * (hw + 0.1) * sg]; if (sobre(borde[0], borde[1], r) !== null) return null; const max = f.z * TALUD / TS; let w = 0, z = f.z; for (let k = 0.2; k <= max; k += 0.2) { const x = f.x + f.nx * (hw + k) * sg, y = f.y + f.ny * (hw + k) * sg, o = sobre(x, y, r); if (o !== null) { z = Math.min(z, o - 0.4); w = k; break; } if (k > 1 && calle(G.tileAt(Math.floor(x + 0.5), Math.floor(y + 0.5)))) break; w = k; z = f.z * (1 - k / max); } return [w, Math.max(0, z)]; }));
      for (let i = 0; i < n; i++) { const f = F[i], h = F[i + 1]; if (f.z < 0.5 && h.z < 0.5) continue; const s0 = i * PASO % LT, s1 = Math.min(LT, s0 + PASO), z0 = f.z + 0.3 + r.capa, z1 = h.z + 0.3 + r.capa;
        quad4(piso, Q(f, -hw, z0), Q(f, hw, z0), Q(h, hw, z1), Q(h, -hw, z1), [1, 1, 1], [[0, s0 / LT], [1, s0 / LT], [1, s1 / LT], [0, s1 / LT]]);
        for (const [k, sg] of [[0, -1], [1, 1]]) { const a = pie[k][i] || pie[k][i + 1], b = pie[k][i + 1] || a; if (!a) continue; const e = d => (hw + d) * sg;
          quad4(g, Q(f, e(-0.42), z0 + 0.1), Q(f, e(-0.34), z0 + 0.1), Q(h, e(-0.34), z1 + 0.1), Q(h, e(-0.42), z1 + 0.1), blanco); // línea de borde
          quad4(g, Q(f, e(-0.12), z0 + 0.9), Q(f, e(0.12), z0 + 0.9), Q(h, e(0.12), z1 + 0.9), Q(h, e(-0.12), z1 + 0.9), mul(conc, 1.15)); quad4(g, Q(f, e(-0.12), z0 - 0.4), Q(h, e(-0.12), z1 - 0.4), Q(h, e(-0.12), z1 + 0.9), Q(f, e(-0.12), z0 + 0.9), conc);
          if (muro(r, sg)) { quad4(g, Q(f, e(0.12), 0), Q(h, e(0.12), 0), Q(h, e(0.12), z1 + 0.9), Q(f, e(0.12), z0 + 0.9), mul(conc, i % 6 ? 0.92 : 0.8)); if (f.z > 5) { const u = 0.13; quad4(g, Q(f, e(u), f.z * 0.18), Q(h, e(u), h.z * 0.18), Q(h, e(u), h.z * 0.72), Q(f, e(u), f.z * 0.72), mul(rgb(['#b7a58e', '#8d8f94', '#a98f7a', '#c3b8a4'][Math.floor(az(i + 4) * 4)]), 0.95)); } } // piedra a la vista
          else { const v = 0.94 + az(i + k * 50) * 0.1; quad4(g, Q(f, e(0.12), z0 + 0.5), Q(h, e(0.12), z1 + 0.5), Q(h, e(b[0]), b[1]), Q(f, e(a[0]), a[1]), mul(rgb('#417f36'), v)); if (a[1] > 0.6 || b[1] > 0.6) quad4(g, Q(f, e(a[0]), 0), Q(h, e(b[0]), 0), Q(h, e(b[0]), b[1]), Q(f, e(a[0]), a[1]), mul(conc, 0.85)); }
          if (f.z > 4 && h.z > 4) { quad4(g, Q(f, e(0), z0 + 2.4), Q(h, e(0), z1 + 2.4), Q(h, e(0), z1 + 4), Q(f, e(0), z0 + 4), acero); if (i % 2 === 0) { const q = Q(f, e(0.04), 0); obox(g, q[0], q[1], f.ux, f.uy, 0.5, 0.5, z0, z0 + 3.8, acero, mul(acero, 0.8)); } } } }
      if (r.id === 'plato') { const f = F[n], z = f.z + 0.3, P = (u, d, h) => [X(f.x + f.ux * u + f.nx * d), X(f.y + f.uy * u + f.ny * d), h]; quad4(g, P(-1.6, -hw, z - 0.5), P(-1.6, hw, z - 0.5), P(8, hw, 0), P(8, -hw, 0), rgb('#417f36')); } // la cuña de pasto donde se abren las manos
      // faroles: del lado de afuera de cada mano, con el brazo hacia la calzada
      if (r.id !== 'plato') for (let s = r.id === 'retorno' ? 20 : 9, k = 0; s < r.l - 4; s += 15, k++) { const i = Math.round(s / PASO), f = F[i], sg = pie[1][i] && (r.id === 'salida' || !pie[0][i]) ? 1 : -1; if (!pie[sg > 0 ? 1 : 0][i]) continue; const a = Q(f, (hw + 0.05) * sg, 0), b = Q(f, (hw - 1.3) * sg, 0), H = 36, ex = (a[0] + b[0]) / 2, ey = (a[1] + b[1]) / 2;
        obox(g, a[0], a[1], f.ux, f.uy, 0.6, 0.6, f.z, f.z + H, lampC, mul(lampC, 0.8)); obox(g, ex, ey, f.nx, f.ny, 0.65 * TS, 0.45, f.z + H - 0.8, f.z + H, lampC, mul(lampC, 0.8)); obox(g, b[0], b[1], f.nx, f.ny, 2.4, 1.1, f.z + H - 1.4, f.z + H - 0.3, lampC, acero);
        const m = Q(f, (hw - 2.3) * sg, 0); P3.lamps.push([b[0], b[1], f.z, H, m[0], m[1], f.nx, f.ny]); }
      if (piso.pos.length) A.group.add(A.pintada(piso, r.id === 'plato' ? liso : c)); if (g.pos.length) A.group.add(A.toMesh(g, A.plainMat));
    }
  };
})();
