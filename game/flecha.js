// CHIPA CITY — la flecha que guía en las misiones: flota sobre el jugador y apunta por dónde doblar (sigue el camino por las calles, Chipa.gps),
// con marcas en el asfalto que corren hacia adelante. Cerca del objetivo se pone verde y lo señala derecho.
// Sirve para cualquier misión que ponga run.target. Se apaga en el menú → Opciones → Flecha guía.
'use strict';
(() => {
  function boot() {
    const C = window.Chipa, T = window.THREE, R3 = window.__game && window.__game.R3; if (!C || !C.missions || !T || !R3 || !R3.scene || C.flecha) return;
    const NMAX = 9, PASO = 25, CERCA = C.metersToPx(45), ORO = new T.Color('#ffc21a'), VERDE = new T.Color('#4be36a');
    const forma = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
    // punta hacia +x, centrada en el origen
    const cuerpo = k => forma([[13 + k * 1.9, 0], [1.5 - k, 9.5 + k * 1.7], [1.5 - k, 4 + k], [-11 - k, 4 + k], [-11 - k, -4 - k], [1.5 - k, -4 - k], [1.5 - k, -9.5 - k * 1.7]]);
    const mat = (c, op, prof) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthTest: prof, depthWrite: false, side: T.DoubleSide, fog: false });
    const g = new T.Group(), borde = new T.Mesh(new T.ShapeGeometry(cuerpo(1.5)), mat('#14161f', 0.9, false)), lado = new T.Mesh(new T.ShapeGeometry(cuerpo(0)), mat('#a86a00', 1, false)), cara = new T.Mesh(new T.ShapeGeometry(cuerpo(0)), mat(ORO, 1, false));
    lado.position.z = 0.6; cara.position.z = 2.4; [borde, lado, cara].forEach((m, i) => { m.renderOrder = 60 + i; m.frustumCulled = false; g.add(m); }); g.visible = false; R3.scene.add(g);
    // las marcas del piso: una V por paso
    const vGeo = new T.ShapeGeometry(forma([[6, 0], [-1, 6.6], [-5, 6.6], [2, 0], [-5, -6.6], [-1, -6.6]])), V = Array.from({ length: NMAX }, () => { const m = new T.Mesh(vGeo, mat(ORO, 0, true)); m.renderOrder = 3; m.visible = false; R3.scene.add(m); return m; });
    let ang = null, t = 0, verde = 0;
    const F = C.flecha = { rumbo: null, get visible() { return g.visible; } }, prendida = () => !C.menu || C.menu.opciones.flecha !== false;
    const apagar = () => { g.visible = false; for (const m of V) m.visible = false; ang = null; F.rumbo = null; };
    // recorre el camino desde el punto más cercano al jugador: en(dist) da la posición y el ángulo del tramo
    function recorrido(l, o) {
      let m = null; for (let i = 0; i + 1 < l.length; i++) { const [ax, ay] = l[i], dx = l[i + 1][0] - ax, dy = l[i + 1][1] - ay, n = dx * dx + dy * dy; if (n < 1) continue; const k = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.y - ay) * dy) / n)), q = Math.hypot(ax + dx * k - o.x, ay + dy * k - o.y); if (!m || q < m.q - 0.5) m = { q, i, k }; }
      if (!m) return null; const p = [[l[m.i][0] + (l[m.i + 1][0] - l[m.i][0]) * m.k, l[m.i][1] + (l[m.i + 1][1] - l[m.i][1]) * m.k], ...l.slice(m.i + 1)];
      return { q: m.q, en(s) { for (let i = 0; i + 1 < p.length; i++) { const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], n = Math.hypot(dx, dy); if (n < 0.01) continue; if (s <= n) return { x: p[i][0] + dx * s / n, y: p[i][1] + dy * s / n, a: Math.atan2(dy, dx) }; s -= n; } return null; }, fin: p[p.length - 1] };
    }
    const libre = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8); for (let i = 1; i < n; i++) if (C.solidPx(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
    C.hooks.update.push(dt => {
      const run = C.missions.active, P = C.player, o = P.car || P, obj = run && ((run.override && run.override.target) || run.target);
      if (!obj || !isFinite(obj.x) || !prendida() || P.dead || P.bus || C.modal || document.body.classList.contains('m-talking')) { apagar(); return; }
      const lejos = Math.hypot(obj.x - o.x, obj.y - o.y); if (lejos < 20) { apagar(); return; }
      t += dt; const aire = (o.z || 0) > 3 || (P.car && (P.car.fly || P.car.agua)), gps = !aire && lejos > CERCA ? C.gps : null, R = gps && gps.length > 1 ? recorrido(gps, o) : null, v = Math.hypot(o.vx || 0, o.vy || 0);
      // apunta un poco más adelante sobre el camino: cuanto más rápido vas, antes avisa la curva
      let q = null; if (R) for (let s = Math.min(150, 55 + v * 0.55); s > 24; s -= 14) { q = R.en(s) || q; if (q && libre(o, q)) break; } // sin apuntar a través de la esquina de un edificio
      q = q || obj; const meta = Math.atan2(q.y - o.y, q.x - o.x); F.rumbo = meta;
      if (ang === null) ang = meta; ang += Math.atan2(Math.sin(meta - ang), Math.cos(meta - ang)) * Math.min(1, dt * 9); verde += ((lejos < CERCA ? 1 : 0) - verde) * Math.min(1, dt * 6);
      const e = 0.92 / Math.max(0.35, C.cam.zoom), late = 1 + Math.sin(t * 5) * 0.05, alto = (P.car ? Math.max(20, P.car.l * 0.7) : 22) + (o.z || 0), av = Math.sin(t * 5) * 2;
      g.visible = true; g.position.set(o.x + Math.cos(ang) * (22 * e + av), -(o.y + Math.sin(ang) * (22 * e + av)), alto); g.rotation.z = -ang; g.scale.setScalar(e * late);
      cara.material.color.copy(ORO).lerp(VERDE, verde); lado.material.color.copy(cara.material.color).multiplyScalar(0.55);
      // las marcas: arrancan pasando la flecha, avanzan y se apagan en las puntas. Si todavía no estás sobre la calle, no van
      const corre = (t * 34) % PASO, largo = NMAX * PASO; V.forEach((m, i) => { const s = i * PASO + corre, p = R && R.q < 60 ? R.en(s + 46 * e) : null; m.visible = !!p; if (!p) return; m.position.set(p.x, -p.y, 1.1); m.rotation.z = -p.a; m.material.color.copy(cara.material.color); m.material.opacity = 0.85 * Math.min(1, s / 26, (largo - s) / 90); });
    });
  }
  if (window.Chipa && window.Chipa.missions) boot(); else addEventListener('chipa-ready', () => setTimeout(boot, 0));
})();
