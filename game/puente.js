// CHIPA CITY — Puente General Belgrano en 3D (lo llama render3d.js).
// Medidas reales: vano central de 245 m, laterales de 163,5 m, pilonas de 84 m, tablero a 35 m del agua, pilas cada ~80 m.
// Cada pilona son dos marcos en "A" muy cerrados, uno a cada lado del tablero, unidos arriba por un cabezal, más cuatro pares
// de puntales en "V" que salen de la misma base y sostienen el tablero. Los tensores no son un abanico: hay dos haces por
// marco y por lado, de cuatro cables cada uno. Las defensas son islas de hormigón rojizo con el canto a franjas.
(function () {
  'use strict';
  const LANE = 245 / 2, SIDE = 163.5, PIER = 80.5, SHORE = 517; // m; SHORE: del agua (lado Corrientes) al centro del puente
  const P3 = window.PUENTE3D = { lamps: [], pylons: [] };
  // A: { G, T, TT, TS, HPM, VS, Geo, rgb, mul, quad4, tri3, obox, leg3, toMesh, toLines, plainMat, deckMat, group }
  P3.build = function (A) {
    const { G, TT, TS, HPM, VS, Geo, rgb, mul, quad4, tri3, obox, leg3 } = A, m = v => v * HPM, z = v => v * VS;
    const conc = rgb('#a19b8f'), concD = rgb('#827c71'), pyl = rgb('#c9bfae'), brown = rgb('#7d5f50'), rail = rgb('#b4b3ad'), steel = rgb('#8d929a'), lampC = rgb('#eef0f0');
    const isla = rgb('#85554a'), amar = rgb('#e6b422'), negro = rgb('#26262a'), cableC = rgb('#3a3d45');
    // la geometría se parte en tramos: cada malla se descarta sola cuando no está en cuadro
    const parts = new Map(), get = (s, k) => { const id = Math.floor(s / 900) + k; let g = parts.get(id); if (!g) parts.set(id, g = { k, g: Geo() }); return g.g; };
    const cables = { pos: [], col: [] };
    for (const b of G.BRIDGES) {
      const hw = b.wpx / 2, main = b.pylons;
      const at = s => { const q = G.bridgePoint(b, s), a = G.bridgePoint(b, Math.max(0, s - 6)), c = G.bridgePoint(b, Math.min(b.L, s + 6)), l = Math.hypot(c.x - a.x, c.y - a.y) || 1, ux = (c.x - a.x) / l, uy = (c.y - a.y) / l; return { x: q.x, y: q.y, ux, uy, nx: -uy, ny: ux, z: G.bridgeZ(b, s) }; };
      const off = (f, d, z0) => [f.x + f.nx * d, f.y + f.ny * d, z0];
      // ¿dónde empieza el agua del lado de Corrientes (el extremo este)?
      const a0 = at(0), a1 = at(b.L), eastEnd = a1.x > a0.x, wet = s => { const q = G.bridgePoint(b, s), t = G.tileAt(Math.floor(q.x / TS), Math.floor(q.y / TS)); return t === TT.BRIDGEW || t === 4; };
      let shore = null; for (let k = 0; k <= b.L && shore === null; k += 8) { const s = eastEnd ? b.L - k : k; if (wet(s)) shore = s; }
      const C = shore === null ? b.L / 2 : shore + (eastEnd ? -1 : 1) * m(SHORE), PY = main ? [C - m(LANE), C + m(LANE)] : [];
      // pilas del viaducto: del final de los vanos laterales hacia afuera
      const piers = []; if (main) { for (const d of [-1, 1]) for (let s = C + d * m(LANE + SIDE); s > 0 && s < b.L; s += d * m(PIER)) piers.push(s); piers.sort((p, q) => p - q); } else for (let s = m(20); s < b.L; s += m(30)) piers.push(s);
      const stayed = s => main && s > C - m(LANE + SIDE) && s < C + m(LANE + SIDE);
      // alto de la viga: constante en el tramo atirantado, con arquitos entre las pilas del viaducto
      const depth = s => {
        if (stayed(s)) return z(3.4);
        let d = Infinity; for (const p of piers) d = Math.min(d, Math.abs(p - s)); const u = Math.min(1, d / m(PIER / 2)); return z(1.9 + 2.9 * (1 - u) * (1 - u));
      };
      // ---- tablero, viga, veredas y barandas
      const step = m(5);
      for (let s = 0; s < b.L; s += step) {
        const s1 = Math.min(b.L, s + step), f = at(s), h = at(s1); if (f.z < 0.2 && h.z < 0.2) continue; // en el piso lo dibuja el mapa
        const z0 = Math.max(0.7, f.z), z1 = Math.max(0.7, h.z), gd = get(s, 'd'), gp = get(s, 'p'), v0 = s / 32, v1 = s1 / 32;
        quad4(gd, off(f, -hw, z0), off(f, hw, z0), off(h, hw, z1), off(h, -hw, z1), [1, 1, 1], [[0, v0], [1, v0], [1, v1], [0, v1]]);
        if (z0 < 3 && z1 < 3) continue;
        const d0 = Math.max(0, z0 - depth(s)), d1 = Math.max(0, z1 - depth(s1)), in0 = hw * 0.72;
        for (const sg of [1, -1]) {
          const sh = sg > 0 ? 0.92 : 0.7, e = d => d * sg;
          quad4(gp, off(f, e(hw), z0 - 2.4), off(h, e(hw), z1 - 2.4), off(h, e(hw), z1 + 0.6), off(f, e(hw), z0 + 0.6), mul(conc, sh * 1.06));          // canto de la losa
          quad4(gp, off(f, e(in0), d0), off(h, e(in0), d1), off(h, e(in0), z1 - 2.4), off(f, e(in0), z0 - 2.4), mul(conc, sh * 0.78));                // alma de la viga
          quad4(gp, off(f, e(in0), z0 - 2.4), off(h, e(in0), z1 - 2.4), off(h, e(hw), z1 - 2.4), off(f, e(hw), z0 - 2.4), mul(concD, 0.6));
          // guardarraíl entre calzada y vereda, y baranda de caños con postes
          for (const [d, lo, hi, c] of [[hw - m(2.1), 0, 2.2, conc], [hw - 0.6, 3.6, 4.5, rail], [hw - 0.6, 1.8, 2.3, rail]]) {
            quad4(gp, off(f, e(d), z0 + lo), off(h, e(d), z1 + lo), off(h, e(d), z1 + hi), off(f, e(d), z0 + hi), mul(c, sh));
            quad4(gp, off(f, e(d - 0.45), z0 + hi), off(h, e(d - 0.45), z1 + hi), off(h, e(d + 0.45), z1 + hi), off(f, e(d + 0.45), z0 + hi), c);
          }
          const q = off(f, e(hw - 0.6), 0); obox(gp, q[0], q[1], f.ux, f.uy, 0.4, 0.4, z0, z0 + 4.6, rail, mul(rail, 0.8));
        }
        quad4(gp, off(f, -in0, d0), off(f, in0, d0), off(h, in0, d1), off(h, -in0, d1), mul(concD, 0.55)); // fondo de la viga
      }
      // ---- faroles: columnas blancas altas, una de cada lado alternadas cada 40 m
      for (let s = m(20), k = 0; s < b.L - m(20); s += m(40), k++) {
        const f = at(s); if (f.z < 12) continue; const sg = k % 2 ? 1 : -1, q = off(f, sg * (hw - m(1.1)), 0), g = get(s, 'p'), H = z(9);
        obox(g, q[0], q[1], f.ux, f.uy, 0.55, 0.55, f.z, f.z + H, lampC, mul(lampC, 0.8)); const e = off(f, sg * (hw - m(2.6)), 0);
        obox(g, (q[0] + e[0]) / 2, (q[1] + e[1]) / 2, f.nx, f.ny, m(0.9), 0.5, f.z + H - 0.8, f.z + H, lampC, mul(lampC, 0.8)); P3.lamps.push([e[0], e[1], f.z, H]);
      }
      // ---- pilas: dos columnas anchas, viga dintel arriba y zapata a ras del agua
      for (const s of piers) {
        const f = at(s), g = get(s, 'p'), top = f.z - depth(s); if (f.z < 14) continue;
        for (const sg of [1, -1]) { const q = off(f, sg * hw * 0.46, 0); obox(g, q[0], q[1], f.nx, f.ny, m(1.7), m(1.1), 0, top - z(1), conc, concD); }
        obox(g, f.x, f.y, f.nx, f.ny, hw * 0.86, m(1.35), top - z(1.6), top + 0.4, conc, concD);
        if (wet(s)) obox(g, f.x, f.y, f.nx, f.ny, hw * 0.95, m(3.2), 0, z(1.3), mul(brown, 1.1), mul(brown, 0.8));
      }
      // ---- pilonas
      const HP = z(84), base = z(5), lat = hw + m(1.3);
      for (const s of PY) {
        const f = at(s), g = get(s, 'p'), P = (u, v, h) => [f.x + f.ux * u + f.nx * v, f.y + f.uy * u + f.ny * v, h], zd = f.z - z(3.4);
        const [bx, by] = P(0, 0, 0); obox(g, bx, by, f.ux, f.uy, m(17), lat + m(3), 0, base, mul(brown, 1.12), mul(brown, 0.75));
        obox(g, bx, by, f.ux, f.uy, m(15.6), lat + m(1.8), base, base + z(0.8), mul(conc, 0.9), concD);
        for (const sg of [1, -1]) {
          for (const d of [1, -1]) {
            leg3(g, P(d * m(10), sg * lat, base), P(d * m(1.5), sg * lat, HP - z(5)), f.nx, f.ny, m(2.1), pyl);          // pata de la A
            leg3(g, P(d * m(11.6), sg * hw * 0.66, base), P(d * m(19), sg * hw * 0.66, zd + 1), f.nx, f.ny, m(2), mul(pyl, 0.94)); // puntal en V
          }
          const [cx, cy] = P(0, sg * lat, 0); obox(g, cx, cy, f.ux, f.uy, m(3.4), m(1.5), HP - z(6), HP, pyl, mul(pyl, 0.82));   // cabeza de la A
          for (let k = -2; k <= 2; k++) { const [ax, ay] = P(k * m(1.2), sg * lat, 0); obox(g, ax, ay, f.ux, f.uy, 0.9, m(1), HP, HP + z(1.5), steel, mul(steel, 0.7)); } // monturas de los cables
        }
        obox(g, bx, by, f.nx, f.ny, lat, m(1.7), HP - z(5), HP - z(0.4), pyl, mul(pyl, 0.8)); // cabezal que une las dos A
        obox(g, bx, by, f.nx, f.ny, lat, m(1.4), zd - z(2.4), zd + 0.5, pyl, mul(pyl, 0.75));  // travesaño bajo el tablero
        for (const d of [1, -1]) { const [tx, ty] = P(d * m(19), 0, 0); obox(g, tx, ty, f.nx, f.ny, hw * 0.8, m(1), zd - z(1), zd + 0.5, conc, concD); }
        // haces de cables: dos por marco y por lado, a 62 y 103 m de la pilona
        for (const sg of [1, -1]) for (const d of [1, -1]) for (const [r, hz] of [[62, 1.4], [103, 0.2]]) for (let k = 0; k < 4; k++) {
          const e = at(s + d * m(r)), o = (k % 2 - 0.5) * m(0.8), v = (k >> 1) * z(0.8), t = P(d * m(1.8), sg * lat + o, HP - z(hz) + v), q = off(e, sg * (hw - 0.4) + o * 0.6, e.z + 0.5 + v * 0.3);
          const M = [(t[0] + q[0]) / 2, (t[1] + q[1]) / 2, (t[2] + q[2]) / 2 - m(0.5)]; // apenas de panza
          for (const [p1, p2] of [[t, M], [M, q]]) { cables.pos.push(p1[0], -p1[1], p1[2], p2[0], -p2[1], p2[2]); cables.col.push(...cableC, ...cableC); }
          if (k === 0) for (const [p1, p2] of [[t, M], [M, q]]) { const w = 0.55; quad4(g, [p1[0] - f.ux * w, p1[1] - f.uy * w, p1[2]], [p1[0] + f.ux * w, p1[1] + f.uy * w, p1[2]], [p2[0] + f.ux * w, p2[1] + f.uy * w, p2[2]], [p2[0] - f.ux * w, p2[1] - f.uy * w, p2[2]], cableC); }
        }
        P3.pylons.push({ x: f.x, y: f.y, z: f.z, H: HP, tops: [P(0, lat, HP), P(0, -lat, HP)] });
      }
      // ---- defensas: islas en forma de barrilete, con la punta contra la corriente
      const defensa = (s, dist, wide, len) => {
        const f = at(s), g = get(s, 'p'), H = z(2.6);
        for (const sg of [1, -1]) {
          const P = (u, v) => [f.x + f.ux * m(u) + f.nx * m(dist + v) * sg, f.y + f.uy * m(u) + f.ny * m(dist + v) * sg];
          const Q = [P(0, 0), P(wide / 2, len * 0.13), P(2, len), P(-2, len), P(-wide / 2, len * 0.13)], top = Q.map(q => [q[0], q[1], H]);
          for (let k = 1; k + 1 < 5; k++) tri3(g, top[0], top[k], top[k + 1], isla);
          for (let k = 0; k < 5; k++) {
            const a = Q[k], c = Q[(k + 1) % 5], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(l / m(2.4))), L = (t, h) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, h];
            for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, sl = 0.6 / n; quad4(g, L(t0, 0), L(t1, 0), L(Math.min(1, t1 + sl), H), L(Math.min(1, t0 + sl), H), i % 2 ? negro : amar); }
            obox(g, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (c[0] - a[0]) / l, (c[1] - a[1]) / l, l / 2, 1, H, H + 0.8, mul(isla, 1.25), mul(isla, 0.8)); // cordón
          }
        }
      };
      for (const s of PY) defensa(s, 39, 38, 52);
      if (main) for (const d of [-1, 1]) { const s = C + d * m(LANE + SIDE); if (s > 0 && s < b.L) defensa(s, 64, 24, 38); }
    }
    for (const { k, g } of parts.values()) if (g.pos.length) A.group.add(A.toMesh(g, k === 'd' ? A.deckMat : A.plainMat));
    if (cables.pos.length) A.group.add(A.toLines(cables));
  };
  // de noche: faroles del tablero, pilonas bañadas de rojo y balizas arriba
  P3.frame = function (F) {
    if (F.K < 0.1) return;
    for (const [x, y, z, H] of P3.lamps) if (F.vis(x, y)) { F.halo(x, y, z + H - 0.4, 6, F.led, 0.8 * F.K); F.addLight(x, y, z, 95, 1.35, 1.3, 1.15, 0, 1, 0, 1, 26); }
    for (const p of P3.pylons) if (F.vis(p.x, p.y)) { F.addLight(p.x, p.y, 0, 190, 2.6, 0.22, 0.2, 0, 1, 0, 1, p.H + 30); for (const t of p.tops) F.halo(t[0], t[1], t[2] + 8, 8, F.red, 0.9 * F.K); }
  };
})();
