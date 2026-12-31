// CHIPA CITY — la guía de las misiones: calcula para dónde doblar (sigue el camino por las calles, Chipa.gps) y lo muestra la flecha grande
// del cartel de misión, arriba en la pantalla (updateHud, en missions.js). En el asfalto, unas marcas corren hacia adelante.
// Cerca del objetivo se pone verde y lo señala derecho.
// Sirve para cualquier misión que ponga run.target. Se apaga en el menú → Opciones → Flecha guía.
'use strict';
(() => {
  function boot() {
    const C = window.Chipa, T = window.THREE, R3 = window.__game && window.__game.R3; if (!C || !C.missions || !T || !R3 || !R3.scene || C.flecha) return;
    const NMAX = 9, PASO = 25, CERCA = C.metersToPx(45), ORO = new T.Color('#ffc21a'), VERDE = new T.Color('#4be36a');
    const forma = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
    const mat = (c, op, prof) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthTest: prof, depthWrite: false, side: T.DoubleSide, fog: false });
    // las marcas del piso: una V por paso
    const vGeo = new T.ShapeGeometry(forma([[6, 0], [-1, 6.6], [-5, 6.6], [2, 0], [-5, -6.6], [-1, -6.6]])), V = Array.from({ length: NMAX }, () => { const m = new T.Mesh(vGeo, mat(ORO, 0, true)); m.renderOrder = 3; m.visible = false; R3.scene.add(m); return m; });
    let ang = null, t = 0, verde = 0, prende = false; const color = new T.Color();
    const F = C.flecha = { rumbo: null, cerca: false, get visible() { return prende; }, get prendida() { return prendida(); } }, prendida = () => !C.menu || C.menu.opciones.flecha !== false;
    const apagar = () => { prende = false; for (const m of V) m.visible = false; ang = null; F.rumbo = null; F.cerca = false; };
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
      q = q || obj; const meta = Math.atan2(q.y - o.y, q.x - o.x);
      if (ang === null) ang = meta; ang += Math.atan2(Math.sin(meta - ang), Math.cos(meta - ang)) * Math.min(1, dt * 9); verde += ((lejos < CERCA ? 1 : 0) - verde) * Math.min(1, dt * 6);
      prende = true; F.rumbo = ang; F.cerca = lejos < CERCA; color.copy(ORO).lerp(VERDE, verde);
      const e = 0.92 / Math.max(0.35, C.cam.zoom);
      // las marcas: arrancan un poco adelante del jugador, avanzan y se apagan en las puntas. Si todavía no estás sobre la calle, no van
      const corre = (t * 34) % PASO, largo = NMAX * PASO; V.forEach((m, i) => { const s = i * PASO + corre, p = R && R.q < 60 ? R.en(s + 46 * e) : null; m.visible = !!p; if (!p) return; m.position.set(p.x, -p.y, 1.1); m.rotation.z = -p.a; m.material.color.copy(color); m.material.opacity = 0.85 * Math.min(1, s / 26, (largo - s) / 90); });
    });
  }
  if (window.Chipa && window.Chipa.missions) boot(); else addEventListener('chipa-ready', () => setTimeout(boot, 0));
})();
