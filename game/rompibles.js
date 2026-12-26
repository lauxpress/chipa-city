// CHIPA CITY — los modelos de las cosas que se rompen, además de los tanques: carteles de publicidad, kioscos de diarios, antenas, jaulas de
// garrafas, puestos de sandías y surtidores. Se suman a MODELOS de destruccion.js (se carga antes que él) y usan sus herramientas.
// Cada modelo mira al sur (−y de Three); destruccion.js lo gira según el sitio. Medidas en px: una persona mide 11.
// Los nombres de las publicidades y los puestos son inventados.
(function () {
  'use strict';
  window.ROMPIBLES = { modelos(K) {
    const { pieza, viga, bloque, cilindro, bola, rgb, mul, lcg } = K, hie = rgb('#7d838b'), mad = rgb('#a9784a');

    // ---------------------------------------------------------------- dibujos (canvas) de carteles y frentes
    const AVISOS = [
      ['#f4c430', '#a02818', 'CHIPÁ LA ÑATA', 'calentito todo el día', 'chipa'], ['#1f7a4c', '#fff4d0', 'YERBA LA SIESTERA', 'la que se toma sin apuro', 'mate'],
      ['#1d4f8f', '#ffe27a', 'HOTEL SURUBÍ DORADO', 'a metros de la Costanera', 'pez'], ['#d8402e', '#ffffff', 'REMISES MBURUCUYÁ', '24 horas · toda la ciudad', 'auto'],
      ['#3a2a5a', '#ffd35a', 'FERRETERÍA EL TORNILLO', 'si no lo tenemos, no existe', 'tuerca'], ['#e8f2f4', '#1b5f8a', 'HELADOS YACARÉ', 'para los 40 a la sombra', 'helado']];
    const lona = i => (g, W, H) => {
      const [f, t, a, b, d] = AVISOS[i % AVISOS.length], u = H / 100; g.fillStyle = f; g.fillRect(0, 0, W, H);
      g.save(); g.globalAlpha = 0.13; g.fillStyle = t; for (let k = 0; k < 18; k++) { g.beginPath(); g.moveTo(W * 0.84, H / 2); g.arc(W * 0.84, H / 2, W, k * Math.PI / 9, k * Math.PI / 9 + 0.17); g.fill(); } g.restore();
      g.fillStyle = t; g.textAlign = 'left'; g.textBaseline = 'middle'; const l = a.split(' '), m = Math.ceil(l.length / 2), R = [l.slice(0, m).join(' '), l.slice(m).join(' ')];
      g.font = `900 ${30 * u}px "Arial Black", Arial, sans-serif`; R.forEach((q, k) => g.fillText(q, 12 * u, (26 + k * 32) * u, W * 0.64)); g.font = `italic 700 ${12.5 * u}px Arial, sans-serif`; g.fillText(b, 13 * u, 86 * u, W * 0.64);
      g.save(); g.translate(W * 0.84, H * 0.5); g.scale(u, u); const C = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, B = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r || 0); g.fill(); };
      if (d === 'chipa') { for (const [x, y] of [[-14, 14], [14, 16], [0, -6]]) { C('#8a4a18', x, y + 2, 19); C('#e0a048', x, y, 18); C('#f0c070', x - 5, y - 6, 8); C(f, x, y, 6); } }
      else if (d === 'mate') { g.strokeStyle = '#d8dce0'; g.lineWidth = 5; g.beginPath(); g.moveTo(4, 0); g.lineTo(24, -42); g.stroke(); C('#5a2e18', 0, 12, 26); C('#7a4224', -7, 6, 12); B('#d8dce0', -19, -14, 38, 8, 3); }
      else if (d === 'pez') { g.fillStyle = '#ffc83a'; g.beginPath(); g.ellipse(-2, 0, 33, 14, -0.15, 0, 7); g.fill(); g.beginPath(); g.moveTo(26, -4); g.lineTo(44, -22); g.lineTo(42, 14); g.fill(); for (let k = 0; k < 6; k++) C('#6a4a10', -18 + k * 8, -4 + (k % 2) * 6, 2.4); C('#1a1a22', -26, 0, 2.6); }
      else if (d === 'auto') { B('#1c1c22', -36, -2, 72, 20, 7); B('#1c1c22', -20, -20, 40, 22, 8); B('#9fd4ee', -16, -16, 15, 14, 3); B('#9fd4ee', 1, -16, 15, 14, 3); C('#f0c020', -20, 19, 9); C('#f0c020', 20, 19, 9); B('#ffd030', -9, -28, 18, 8, 2); }
      else if (d === 'tuerca') { g.fillStyle = '#d8dce4'; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(Math.cos(k * 1.047) * 34, Math.sin(k * 1.047) * 34); g.fill(); C(f, 0, 0, 17); }
      else { g.fillStyle = '#d89a4a'; g.beginPath(); g.moveTo(-16, 4); g.lineTo(16, 4); g.lineTo(0, 44); g.fill(); C('#f7a8c0', -11, -4, 15); C('#fff2d0', 11, -4, 15); C('#8fd0a0', 0, -22, 15); }
      g.restore(); g.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 1; k < 4; k++) g.fillRect(W * k / 4, 0, 1.5, H); g.strokeStyle = 'rgba(20,20,26,.7)'; g.lineWidth = 3 * u; g.strokeRect(0, 0, W, H);
    };
    const revistas = (g, W, H) => { g.fillStyle = '#20302a'; g.fillRect(0, 0, W, H); const c = ['#e23c3c', '#2a6ad8', '#f0b020', '#2f9a55', '#f2f0ea', '#8a4ac8', '#1aa6b8', '#f7a8c0']; let k = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { const X = 6 + x * (W - 8) / 9, Y = 5 + y * (H - 6) / 3, w = (W - 8) / 9 - 5, h = (H - 6) / 3 - 6; g.fillStyle = c[k = (k * 5 + 3 + x) % 8]; g.fillRect(X, Y, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(X + 2, Y + 2, w - 4, h * 0.2); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(X + w / 2, Y + h * 0.6, w * 0.27, 0, 7); g.fill(); } };
    const rotulo = (t, f, c) => (g, W, H) => { g.fillStyle = f; g.fillRect(0, 0, W, H); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.66}px "Arial Black", Arial, sans-serif`; g.fillText(t, W / 2, H * 0.54, W * 0.93); };

    // paño plano que mira al sur, partido en pedazos irregulares; el dibujo sigue de un pedazo a otro
    function pano(P, x0, x1, z0, z1, y, gr, nx, nz, dib, col, R, o) {
      const V = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) V.push([x0 + (x1 - x0) * (i + (i && i < nx ? (R() - 0.5) * 0.7 : 0)) / nx, z0 + (z1 - z0) * (j + (j && j < nz ? (R() - 0.5) * 0.7 : 0)) / nz]);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i].map(k => V[k]);
        P.push(pieza(q.map(([x, z]) => [x, y, z]), q.map(([x, z]) => [x, y + gr, z]), col, Object.assign({ dib, uv: q.map(([x, z]) => [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)]) }, o)));
      }
    }

    return {
      // cartel de ruta sobre dos columnas, con pasarela y reflectores
      cartel(sem) {
        const R = lcg(sem * 37 + 5), P = [], Q = { zona: 'pata' }, A = 31, z0 = 17, z1 = 41;
        for (const [k, x] of [[0, -17], [1, 17]]) for (let j = 0; j < 3; j++) P.push(viga([x, 1.6, j * 13], [x, 1.6, (j + 1) * 13], 2.4, mul(hie, 0.95), { ...Q, pata: k }));
        pano(P, -A, A, z0, z1, -0.8, 1.2, 6, 3, { k: 'aviso' + sem % AVISOS.length, w: 640, h: 248, f: lona(sem) }, rgb('#d8d8d2'), R, { zona: 'tanque', dentro: rgb('#8d8f92') });
        for (const z of [z0 + 3, (z0 + z1) / 2, z1 - 3]) P.push(viga([-A + 2, 1, z], [0, 1, z], 0.9, mul(hie, 0.7), { zona: 'chico' }), viga([0, 1, z], [A - 2, 1, z], 0.9, mul(hie, 0.7), { zona: 'chico' }));
        for (let k = 0; k < 4; k++) { const a = -A + k * A / 2; P.push(bloque(a, a + A / 2, -5, -1, z0 - 1.4, z0 - 0.6, mul(hie, 0.8), { zona: 'chico' })); P.push(viga([a + A / 4, -1, z0 - 1], [a + A / 4, -7, z0 + 1], 0.5, mul(hie, 0.6), { zona: 'chico' }), bloque(a + A / 4 - 1.2, a + A / 4 + 1.2, -8, -6.4, z0 + 0.6, z0 + 1.8, rgb('#f4ecd0'), { zona: 'chico' })); }
        return { P, alto: z1, mira: 28, r: 20, vida: 70, balas: 0.25, frena: 0.55, choque: 75, choca: [[-17, 1.6, 1.8], [17, 1.6, 1.8]], ruido: 'chapa', nombre: 'EL CARTEL', faros: [[-23, -9, 30], [-8, -9, 30], [8, -9, 30], [23, -9, 30]], entorno: 26 };
      },
      // kiosco de diarios y revistas
      kiosco(sem) {
        const R = lcg(sem * 53 + 11), P = [], v = rgb(['#1f6a4a', '#2a4f8a', '#8a2f2a'][sem % 3]), T = { zona: 'pared', dentro: mul(v, 0.55) }, c = () => mul(v, 0.92 + R() * 0.16), X = 11, Y = 6;
        pano(P, -X, X, 1, 11.4, -Y, 0.8, 4, 1, { k: 'revistas', w: 288, h: 132, f: revistas }, v, R, T);
        for (const s of [-1, 1]) for (let k = 0; k < 2; k++) P.push(bloque(s > 0 ? X - 0.8 : -X, s > 0 ? X : -X + 0.8, -Y + 0.8 + k * (Y - 0.4), -Y + 0.8 + (k + 1) * (Y - 0.4), 0, 13, c(), T));
        for (let k = 0; k < 3; k++) P.push(bloque(-X + 0.8 + k * 6.8, -X + 0.8 + (k + 1) * 6.8, Y - 0.8, Y, 0, 13, c(), T));
        for (let k = 0; k < 4; k++) P.push(bloque(-X - 1.4 + k * 6.2, -X - 1.4 + (k + 1) * 6.2, -Y - 1, Y + 1, 13, 14.2, mul(v, 0.8 + (k % 2) * 0.12), T));
        pano(P, -X, X, 13.6, 17.4, -Y - 1.4, 0.8, 3, 1, { k: 'diarios' + sem % 3, w: 352, h: 60, f: rotulo('DIARIOS Y REVISTAS', ['#12402c', '#152c54', '#541814'][sem % 3], '#ffe9a8') }, v, R, T);
        for (let k = 0; k < 8; k++) P.push(pieza([[-X + k * 2.75, -Y - 5, 9.4], [-X + (k + 1) * 2.75, -Y - 5, 9.4], [-X + (k + 1) * 2.75, -Y - 1, 12.6], [-X + k * 2.75, -Y - 1, 12.6]], [[-X + k * 2.75, -Y - 5, 9], [-X + (k + 1) * 2.75, -Y - 5, 9], [-X + (k + 1) * 2.75, -Y - 1, 12.2], [-X + k * 2.75, -Y - 1, 12.2]], k % 2 ? rgb('#f4f0e4') : mul(v, 1.25), { zona: 'chico' }));
        P.push(bloque(-X, 0, -Y - 2.6, -Y - 0.1, 0, 3.6, mul(mad, 0.8), T), bloque(0, X, -Y - 2.6, -Y - 0.1, 0, 3.6, mul(mad, 0.86), T));
        for (let k = 0; k < 6; k++) P.push(bloque(-9.4 + k * 3.3, -7 + k * 3.3, -Y - 2.4, -Y - 0.5, 3.6, 4.4 + R() * 1.4, rgb('#e6e2d6'), { zona: 'chico' }));
        return { P, alto: 17, mira: 7, r: 11, vida: 55, balas: 0.3, frena: 0.5, choque: 60, choca: [[-6.5, 0, 5.8], [0, 0, 5.8], [6.5, 0, 5.8]], ruido: 'madera', nombre: 'EL KIOSCO', papeles: 46, entorno: 18, luz: [0, -9, 11] };
      },
      // antena de celulares: cae entera, como un árbol, y se quiebra donde pega
      antena(sem) {
        const R = lcg(sem * 71 + 3), P = [], N = 7, H = 126, w = z => 7.4 - z / H * 5, e = (k, z) => { const a = k * 2.0944 + 0.5236; return [Math.cos(a) * w(z), Math.sin(a) * w(z), z]; };
        for (let j = 0; j < N; j++) {
          const a = H * j / N, b = H * (j + 1) / N, m = (a + b) / 2, c = j % 2 ? rgb('#ece9e2') : rgb('#d2402e'), o = { zona: 'arbol', tramo: j }, f = { ...o, fino: true };
          for (let k = 0; k < 3; k++) { P.push(viga(e(k, a), e(k, b), 1.5, mul(c, 0.95 + R() * 0.1), o)); P.push(viga(e(k, a), e(k + 1, m), 0.6, mul(c, 0.86), f), viga(e(k + 1, m), e(k, b), 0.6, mul(c, 0.86), f), viga(e(k, b), e(k + 1, b), 0.7, mul(c, 0.9), f)); }
        }
        const t = { zona: 'arbol', tramo: N }; for (let k = 0; k < 3; k++) { const a = k * 2.0944 - 0.52, u = Math.cos(a), v = Math.sin(a); for (const s of [-1, 1]) { const x = u * 6 - v * s * 2.2, y = v * 6 + u * s * 2.2; P.push(viga([x, y, H - 11], [x, y, H], 1.7, rgb('#f4f4f0'), t)); } P.push(viga([u * 1.5, v * 1.5, H - 5], [u * 5.6, v * 5.6, H - 5], 0.7, hie, { ...t, fino: true })); }
        P.push(viga([0, 0, H], [0, 0, H + 13], 0.8, rgb('#d2402e'), { ...t, fino: true })); P.push(cilindro([3.4, -4.4, H - 30], 3.4, 1.6, rgb('#eceae4'), { zona: 'arbol', tramo: N - 2 }, [0, 1, 0]), cilindro([-4.4, -2.4, H - 44], 2.6, 1.4, rgb('#eceae4'), { zona: 'arbol', tramo: N - 3 }, [0, 1, 0]));
        P.push(bloque(10, 17, -4, 4, 0, 8.4, rgb('#c9ccc6'), { zona: 'pata', pata: 1 }));
        return { P, alto: H, mira: 38, r: 7, vida: 90, balas: 0, frena: 0.3, choque: 150, choca: [[0, 0, 7], [13.5, 0, 4.4]], ruido: 'chapa', nombre: 'LA ANTENA', baliza: H + 13, entorno: 44, rad: 9 };
      },
      // jaula de garrafas de la vereda: revienta en cadena
      garrafas(sem) {
        const R = lcg(sem * 19 + 9), P = [], X = 12, Y = 4.4, H = 13, rej = rgb('#c8a020'), F = { zona: 'chico' };
        P.push(bloque(-X, 0, -Y, Y, 0, 0.8, mul(rej, 0.7), { zona: 'pared' }), bloque(0, X, -Y, Y, 0, 0.8, mul(rej, 0.7), { zona: 'pared' }), bloque(-X, 0, -Y, Y, H, H + 0.8, mul(rej, 0.95), { zona: 'pared' }), bloque(0, X, -Y, Y, H, H + 0.8, mul(rej, 0.9), { zona: 'pared' }));
        for (const x of [-X + 0.5, 0, X - 0.5]) for (const y of [-Y + 0.4, Y - 0.4]) P.push(viga([x, y, 0.8], [x, y, H], 0.8, rej, F));
        for (let k = 1; k < 12; k++) if (k !== 6) P.push(viga([-X + k * 2, -Y + 0.3, 0.8], [-X + k * 2, -Y + 0.3, H], 0.35, mul(rej, 0.85), F)); P.push(viga([-X, -Y + 0.2, H / 2], [X, -Y + 0.2, H / 2], 0.5, rej, F));
        for (let j = 0; j < 2; j++) for (let k = 0; k < 5; k++) { if (j && R() < 0.2) continue; const c = R() < 0.7 ? rgb('#d8dade') : rgb('#3a78b8'); P.push(cilindro([-9.2 + k * 4.6, 0.4, 0.9 + j * 6], 1.95, 4.3, c, { zona: 'garrafa', masa: 2.2, alto: 5.2 })); }
        pano(P, -8, 8, H + 0.8, H + 4.6, -Y, 0.5, 2, 1, { k: 'gas', w: 256, h: 60, f: rotulo('GARRAFAS', '#d8402e', '#fff4d0') }, rgb('#d8402e'), R, { zona: 'pared' });
        return { P, alto: H + 4, mira: 6, r: 11, vida: 30, balas: 0.8, frena: 0.6, choque: 65, choca: [[-8, 0, 4], [0, 0, 4], [8, 0, 4]], ruido: 'chapa', nombre: 'LA JAULA DE GARRAFAS', explota: { r: 48, dano: 90, veces: 4 }, entorno: 22 };
      },
      // puesto de sandías al costado de la avenida: ruedan, y las que pegan fuerte revientan
      sandias(sem) {
        const R = lcg(sem * 29 + 17), P = [], X = 13, Y = 6, c = () => mul(mad, 0.85 + R() * 0.25), T = { zona: 'pared' }, vd = rgb('#2f7d3a'), sd = () => ({ zona: 'sandia', esfera: 1, jugo: true });
        for (const x of [-X + 1, X - 1]) for (const y of [-Y, Y]) P.push(viga([x, y, 0], [x, y, y < 0 ? 15 : 17.4], 0.9, c(), { zona: 'pata', pata: x < 0 ? 0 : 1 }));
        for (let k = 0; k < 4; k++) { P.push(bloque(-X + k * 6.5, -X + (k + 1) * 6.5, -Y + 0.4, 0, 4, 4.8, c(), T), bloque(-X + k * 6.5, -X + (k + 1) * 6.5, 0, Y - 0.4, 4, 4.8, c(), T), bloque(-X + k * 6.5, -X + (k + 1) * 6.5, -Y, -Y + 0.7, 1.4, 6.4, c(), T)); }
        for (let k = 0; k < 9; k++) { const a = -X - 1 + k * 3.11, q = (d, z) => [[a, -Y - 2.4, 14.6 + z], [a + 3.11, -Y - 2.4, 14.6 + z], [a + 3.11, Y + 1, 17.8 + z], [a, Y + 1, 17.8 + z]]; P.push(pieza(q(0, 0), q(0, -0.5), k % 2 ? rgb('#f6f1e4') : vd, { zona: 'pared', fino: false })); }
        let n = 0; for (const [z, nx, ny] of [[6.6, 6, 3], [9.4, 5, 2], [11.9, 3, 1]]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = 1.7 + R() * 0.35; P.push(bola([(i - (nx - 1) / 2) * 3.9 + (R() - 0.5) * 0.4, (j - (ny - 1) / 2) * 3.5, z + r - 1.8], r, k => (k + n) % 2 ? rgb('#2c6a30') : rgb('#8cc46a'), sd())); n++; }
        for (const [x, y] of [[-15.5, -5], [-14.6, -1.2], [15.4, -4.4], [16, -0.4], [-18.4, -3]]) P.push(bola([x, y, 2], 2, k => k % 2 ? rgb('#2c6a30') : rgb('#8cc46a'), sd()));
        pano(P, -9, 9, 17.6, 22, -Y - 1.6, 0.6, 3, 1, { k: 'sandia', w: 320, h: 78, f: rotulo('SANDÍA CALADA', '#f7f0d8', '#c8283a') }, rgb('#f0e6c8'), R, T);
        return { P, alto: 20, mira: 7, r: 12, vida: 40, balas: 0.5, frena: 0.7, choque: 45, choca: [[-9, 0, 4.6], [-3, 0, 4.6], [3, 0, 4.6], [9, 0, 4.6]], ruido: 'madera', nombre: 'EL PUESTO DE SANDÍAS', entorno: 26, luz: [0, -6, 14] };
      },
      // isla de surtidores: la explosión más grande de la ciudad
      surtidor(sem) {
        const P = [], az = rgb('#1f5fb0'), bl = rgb('#f0f0ec'), T = { zona: 'pared' };
        for (let k = 0; k < 4; k++) P.push(bloque(-16 + k * 8, -8 + k * 8, -4, 4, 0, 1.2, mul(rgb('#c8c6be'), 0.9 + (k % 2) * 0.1), T));
        for (const x of [-9, 9]) {
          P.push(bloque(x - 3, x + 3, -1.8, 1.8, 1.2, 6, bl, T), bloque(x - 3, x + 3, -1.8, 1.8, 6, 9.4, az, T), bloque(x - 3.4, x + 3.4, -2.1, 2.1, 9.4, 12, bl, T), bloque(x - 2.2, x + 2.2, -2.1, -1.8, 6.6, 9, rgb('#20262c'), { zona: 'chico' }), bloque(x - 2.2, x + 2.2, 1.8, 2.1, 6.6, 9, rgb('#20262c'), { zona: 'chico' }));
          for (const s of [-1, 1]) { P.push(viga([x + s * 3.2, 0, 8.4], [x + s * 4.4, -1, 4.4], 0.5, rgb('#1a1a1e'), { zona: 'chico' }), viga([x + s * 4.4, -1, 4.4], [x + s * 3.3, -1, 5.8], 0.5, rgb('#1a1a1e'), { zona: 'chico' })); P.push(bloque(x + s * 3 - 0.5, x + s * 3 + 0.5, -0.8, 0.8, 5.6, 7.4, rgb(s > 0 ? '#e03c2e' : '#2f9a55'), { zona: 'chico' })); }
        }
        for (const x of [-15, 15]) P.push(cilindro([x, 0, 1.2], 0.9, 6, rgb('#f0c020'), { zona: 'chico' })); P.push(cilindro([0, 0, 1.2], 1.6, 4.4, rgb('#3a6a9a'), { zona: 'garrafa', masa: 1.5 }));
        return { P, alto: 12, mira: 6, r: 15, vida: 60, balas: 0.5, frena: 0.35, choque: 95, choca: [[-9, 0, 3.4], [9, 0, 3.4]], ruido: 'chapa', nombre: 'EL SURTIDOR', explota: { r: 82, dano: 190, veces: 2, fuego: true }, entorno: 28 };
      },
    };
  } };
})();
