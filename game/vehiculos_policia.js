// CHIPA CITY — los móviles de la policía (menos el patrullero común, que está en vehiculos.js). Cuándo sale cada uno: policia.js.
(function () {
  'use strict';
  const V = window.VEHICULOS, { M, tipo, CROMO, PLASTICO } = V, AZUL = '#1c46a8', AMARILLO = '#dcb53a', BLANCO = '#f8f8f4', VIDRIO = '#22354c';
  // franja a lo largo de los dos costados
  const franja = (k, x0, x1, y, z0, z1, color) => { for (const s of [1, -1]) k.cuad([x0, s * y, z0], [x1, s * y, z0], [x1, s * y, z1], [x0, s * y, z1], color); };
  const rotulo = (k, txt, x, y, z, alto, color) => { for (const s of [1, -1]) k.letras(txt, x, s * y, z, alto, color, { lado: s }); };
  const defensa = (k, x, hw, z0, z1) => { for (const s of [1, -1]) k.tubo([x, s * hw, z0], [x, s * hw, z1], 0.32, PLASTICO); for (const z of [z0 + 0.6, (z0 + z1) / 2, z1]) k.tubo([x, hw, z], [x, -hw, z], 0.28, PLASTICO); };
  const antena = (k, x, y, z, l) => k.tubo([x, y, z], [x - l * 0.25, y, z + l], 0.1, '#17171c', 0, 3);
  const reja = (k, x0, x1, y, z0, z1, n) => { for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; k.caja(x, s * y, z0, z1, 0.22, 0.2, '#0f1016'); } };

  // la moto de la motorizada: carenado, alforjas y dos balizas atrás
  tipo('pol_moto', { w: 5, l: 12.4, maxv: 240, acc: 236, grip: 7, masa: 0.42, giro: 1.25, moto: true, asiento: [-0.9, 4.6], colores: ['#f2f2f0'], nombre: 'la moto policial' }, k => {
    V.MODELOS.moto(k); for (const s of [1, -1]) { k.bloque(-5.4, -2.4, 0.6, 2.5, 4.6, '#ffffff', M.PINTURA, 0.25, s * 1.75); k.cuad([-5.3, s * 2.38, 3.2], [-2.5, s * 2.38, 3.2], [-2.5, s * 2.38, 3.9], [-5.3, s * 2.38, 3.9], AZUL); }
    k.bloque(-6.2, -4.6, 1.2, 5, 6.4, '#ffffff', M.PINTURA, 0.3); k.tubo([-5.8, 0, 6.3], [-5.8, 0, 9.6], 0.14, PLASTICO); k.caja(-5.8, 0.6, 9.4, 10.3, 0.9, 1.1, '#e81c24', M.BALIZA_A); k.caja(-5.8, -0.6, 9.4, 10.3, 0.9, 1.1, '#2458ff', M.BALIZA_B);
    k.caja(3.2, 1, 5, 5.6, 0.6, 0.7, '#e81c24', M.BALIZA_A); k.caja(3.2, -1, 5, 5.6, 0.6, 0.7, '#2458ff', M.BALIZA_B); k.casco([[2.4, 1.7, 3, 5.2, 0.3], [4.2, 1.1, 3.4, 4.9, 0.3]]);
  });

  // camioneta doble cabina con jaula en la caja
  tipo('pol_camioneta', { w: 11.8, l: 27, maxv: 196, acc: 152, grip: 7.8, masa: 1.8, giro: 0.95, colores: ['#ececec'], nombre: 'la camioneta policial' }, k => {
    V.MODELOS.doblecab(k); franja(k, -12.4, 12, 5.58, 3.7, 4.9, AZUL); franja(k, -12.4, 12, 5.59, 3.4, 3.65, AMARILLO); rotulo(k, 'POLICIA', 0.2, 5.64, 4.3, 1.1, BLANCO); rotulo(k, '911', -9, 5.64, 4.3, 1.1, BLANCO);
    k.baliza(0, 9.25, 8.4); defensa(k, 13.6, 2.6, 2.2, 5); k.cuad([6.4, 3.6, 6.12], [6.4, -3.6, 6.12], [10.4, -3.6, 5.94], [10.4, 3.6, 5.94], AZUL); k.letras('911', 8.4, 0, 6.2, 1.9, BLANCO); antena(k, -3, 3, 9.2, 4);
    for (const x of [-12.2, -8.6, -5.2]) { for (const s of [1, -1]) k.tubo([x, s * 4.7, 5.6], [x, s * 4.7, 9.6], 0.22, '#23252c'); k.tubo([x, 4.7, 9.6], [x, -4.7, 9.6], 0.22, '#23252c'); }
    for (const s of [1, -1]) for (const z of [7.6, 9.6]) k.tubo([-12.2, s * 4.7, z], [-5.2, s * 4.7, z], 0.2, '#23252c'); k.tubo([-12.2, 0, 9.6], [-5.2, 0, 9.6], 0.18, '#23252c'); for (const y of [2.4, -2.4]) k.tubo([-12.2, y, 5.8], [-12.2, y, 9.6], 0.16, '#23252c');
  });

  // interceptor: bajo, oscuro y rápido, con puertas blancas
  tipo('pol_interceptor', { w: 11.2, l: 23.6, maxv: 264, acc: 216, grip: 9.4, masa: 1.2, giro: 1.08, colores: ['#1c2a52'], nombre: 'el interceptor' }, k => {
    k.auto({ l: 23.6, w: 11.2, z0: 0.95, r: 1.9, cabina: [-8.4, -5, 1, 5.4], capo: 4.25, cintura: 4.55, baul: 4.7, techo: 6.95, meteTecho: 1.5, puertas: [-1.6, 3], llanta: '#3c4048', faroAlto: 0.6, faroAncho: 2.6, traAncho: 3, traAlto: 0.5, paragolpes: '#14161f' });
    for (const s of [1, -1]) k.cuad([-6.1, s * 5.29, 1.75], [2.8, s * 5.29, 1.75], [2.8, s * 5.29, 4], [-6.1, s * 5.29, 4], BLANCO); rotulo(k, 'POLICIA', -1.7, 5.33, 2.95, 1.15, '#1c2a52'); franja(k, -10.6, 10, 5.31, 1.45, 1.7, AMARILLO);
    k.baliza(-2, 7.45, 7.4, 1.8, 0.65); defensa(k, 12.4, 2.4, 1.2, 3.9); for (const s of [1, -1]) { k.caja(-10.6, s * 3.7, 4.6, 5.9, 0.7, 0.4, PLASTICO); k.cuad([5.8, s * 1.1, 4.68], [10.4, s * 1.1, 4.4], [10.4, s * 2.1, 4.4], [5.8, s * 2.1, 4.66], AMARILLO); }
    k.bloque(-11.5, -9.7, 5, 5.9, 6.25, '#14161f', 0, 0.1); k.bloque(6, 8.4, 0.9, 4.4, 5, '#14161f', 0, 0.3); antena(k, -7, -2, 6, 3);
    for (const s of [1, -1]) k.tubo([-11.9, s * 2.6, 1.4], [-10.9, s * 2.6, 1.4], 0.42, CROMO, M.METAL, 6);
  });

  // furgón de Infantería: rejas en los vidrios, escotilla y escalera
  tipo('pol_furgon', { w: 12.8, l: 30, maxv: 164, acc: 116, grip: 7.8, masa: 2.8, giro: 0.88, colores: ['#22305c'], nombre: 'el furgón de Infantería' }, k => {
    const hw = 6, f = 15; k.casco([[-f, hw * 0.97, 1.9, 12.2, 0.6], [-f + 0.8, hw, 1.7, 12.6, 0.9], [6.6, hw, 1.7, 12.6, 0.9], [8.4, hw, 1.7, 11.9, 1]]); k.casco([[8.4, hw, 1.7, 6.9, 0.4], [11.4, hw, 1.7, 6.6, 0.8], [14.3, hw * 0.95, 1.7, 5.6, 0.9], [f, hw * 0.86, 2.3, 4.6, 0.6]]);
    k.vidrio([11.4, 5, 6.6], [11.4, -5, 6.6], [8.2, -4.9, 11.6], [8.2, 4.9, 11.6], '#35536f');
    for (const s of [1, -1]) { k.tri([11.3, s * 5.1, 6.7], [8.4, s * 5.95, 6.7], [8.3, s * 5, 11.5], VIDRIO, M.VIDRIO); k.vidrio([5, s * 6.05, 7], [8, s * 6.05, 7], [8, s * 6.05, 11], [5, s * 6.05, 11]); for (const x of [-12.6, -8.2, -3.8]) k.vidrio([x, s * 6.05, 8.4], [x + 3.4, s * 6.05, 8.4], [x + 3.4, s * 6.05, 11], [x, s * 6.05, 11]); }
    reja(k, -12.6, -0.4, 6.15, 8.2, 11.2, 14); reja(k, 5, 8, 6.15, 6.8, 11.2, 4); for (let i = -2; i <= 2; i++) k.tubo([11.55, i * 2, 6.9], [8.45, i * 1.95, 11.8], 0.13, '#0f1016', 0, 4);
    franja(k, -14.2, 13.6, 6.06, 4.4, 4.75, AMARILLO); franja(k, -14.2, 7.8, 6.06, 5, 7.6, BLANCO); rotulo(k, 'INFANTERIA', -4, 6.11, 6.3, 1.55, '#22305c');
    for (const x of [-9.4, 9.6]) { k.pasarruedas(x, hw, 2.35); for (const s of [1, -1]) k.rueda(x, s * (hw + 0.28), 2.35, 2.2, '#5a606a'); }
    k.baliza(6.6, 12.65, 9.4, 1.9, 1.1); k.bloque(-5, -1.4, 1.8, 12.6, 13.4, '#1a2036', 0, 0.3); k.caja(-9.6, 0, 12.6, 13.5, 3, 4.4, '#8a9098'); defensa(k, 15.7, 4.2, 1.8, 5.4); k.caja(f, 0, 3.2, 4.4, 0.6, 5, '#0f1016');
    for (const s of [1, -1]) { k.faro(14.9, s * 4.2, 4.1, 1.7, 1.2); k.faro(-15, s * 5.2, 5, 0.9, 2.2, M.TRASERA); k.tubo([-15.4, s * 1.5, 3], [-15.4, s * 1.5, 12.8], 0.18, CROMO, M.METAL, 4); k.caja(10, s * 6.7, 7.4, 9.4, 0.6, 1, PLASTICO); }
    for (let z = 4; z < 12.5; z += 1.5) k.tubo([-15.4, 1.5, z], [-15.4, -1.5, z], 0.15, CROMO, M.METAL, 4); k.baliza(-13.4, 12.6, 6); antena(k, 4, 4.4, 12.6, 5); k.letras('GI 07', 2, 0, 12.75, 2.4, BLANCO);
  });

  // camioneta de Gendarmería: verde, con lona y banco para la tropa
  tipo('pol_gendarme', { w: 11.8, l: 27, maxv: 206, acc: 166, grip: 7.8, masa: 1.9, giro: 0.95, colores: ['#4c5a34'], nombre: 'la camioneta de Gendarmería' }, k => {
    V.MODELOS.doblecab(k); const L = '#5d6644', an = h => [[4.9, 6], [4.9, 9.4 + h], [3.6, 11 + h], [-3.6, 11 + h], [-4.9, 9.4 + h], [-4.9, 6]];
    k.pasar([[-12.7, an(-0.3)], [-10.6, an(0.1)], [-8.6, an(-0.12)], [-6.6, an(0.1)], [-4.5, an(-0.1)]], L); for (const x of [-10.6, -6.6]) { for (const s of [1, -1]) k.caja(x, s * 4.95, 6, 9.4, 0.3, 0.2, '#3f4830'); k.caja(x, 0, 11.05, 11.2, 0.3, 7, '#3f4830'); }
    k.cuad([-12.75, 3.6, 6], [-12.75, -3.6, 6], [-12.75, -3, 9.8], [-12.75, 3, 9.8], '#1c2016'); franja(k, -12.4, 12, 5.58, 3.6, 4.6, '#d8d2ae'); rotulo(k, 'GENDARMERIA', 0.4, 5.62, 4.1, 0.95, '#2c3620');
    k.baliza(0, 9.25, 7.4, 1.5, 0.9); defensa(k, 13.6, 3, 2.2, 5.2); k.bloque(6.2, 10, 1.7, 5.9, 7.2, '#17171c', 0, 0.3); antena(k, -3, -3.4, 9.2, 6); for (const s of [1, -1]) k.faro(13.7, s * 1.6, 5.4, 0.9, 0.9);
  });

  // blindado de Gendarmería: chapa en ángulo, ruedas altas, pala adelante y torreta con cañón de agua
  tipo('pol_blindado', { w: 14, l: 33, maxv: 148, acc: 108, grip: 8.6, masa: 4.6, giro: 0.78, colores: ['#46532f'], nombre: 'el blindado' }, k => {
    const O = '#39442a', P = '#ffffff', m = M.PINTURA, an = (a, b, zb, zm, zt) => [[a * 0.8, zb], [a, zm], [b, zt], [-b, zt], [-a, zm], [-a * 0.8, zb]];
    k.pasar([[-15.8, an(5.4, 4.2, 3.4, 6, 11)], [-14.4, an(6.3, 4.9, 2.6, 6.2, 12.6)], [4.6, an(6.3, 4.9, 2.6, 6.2, 12.6)], [8.4, an(6.3, 5.4, 2.6, 6.2, 9.2)], [14.6, an(5.8, 5, 3, 5.8, 7.8)], [15.8, an(4.6, 4, 3.8, 5.6, 6.8)]], P, m);
    k.vidrio([7.9, 4.4, 9.75], [7.9, 0.4, 9.75], [5.6, 0.4, 11.9], [5.6, 4.2, 11.9]); k.vidrio([7.9, -0.4, 9.75], [7.9, -4.4, 9.75], [5.6, -4.2, 11.9], [5.6, -0.4, 11.9]);
    const cos = (x, z) => 6.3 - (z - 6.2) * 1.4 / 6.4 + 0.07; // la pared se inclina hacia adentro
    for (const s of [1, -1]) {
      const lam = (x0, x1, z0, z1, c, mt = 0, e = 0) => k.cuad([x0, s * (cos(0, z0) + e), z0], [x1, s * (cos(0, z0) + e), z0], [x1, s * (cos(0, z1) + e), z1], [x0, s * (cos(0, z1) + e), z1], c, mt);
      lam(1.6, 4.6, 9, 11.4, VIDRIO, M.VIDRIO, 0.05); for (const x of [-12.6, -8.8, -5]) { lam(x, x + 2.2, 9.6, 10.9, '#14161c', 0, 0.03); lam(x + 0.3, x + 1.9, 9.9, 10.6, VIDRIO, M.VIDRIO, 0.06); }
      lam(0.6, 0.8, 6.6, 12, O, 0, 0.04); lam(4.8, 5, 6.6, 11.6, O, 0, 0.04); lam(-14, 0.2, 8.7, 8.95, O, 0, 0.04); lam(-13.6, -0.2, 6.7, 8.5, '#d8d2ae', 0, 0.02);
      for (const x of [-9.6, 9.4]) { k.disco(x, s * 6.36, 3.3, 3.9, '#101015', 0, 12, 1.7); k.rueda(x, s * 6.9, 3.2, 2.6, '#4a5238', 14); k.pasar([[x - 4.4, [[s * 6, 6.3], [s * 7, 5.4], [s * 7, 5.9], [s * 6, 6.9]]], [x - 2.4, [[s * 6, 7], [s * 7, 7], [s * 7, 7.4], [s * 6, 7.6]]], [x + 2.4, [[s * 6, 7], [s * 7, 7], [s * 7, 7.4], [s * 6, 7.6]]], [x + 4.4, [[s * 6, 6.3], [s * 7, 5.4], [s * 7, 5.9], [s * 6, 6.9]]]], O); }
      k.caja(-0.1, s * 6.5, 2.6, 3.2, 8, 1.2, O); k.faro(15.5, s * 3.4, 6.2, 1.4, 1); k.faro(-15.7, s * 4.4, 6.6, 0.9, 1.8, M.TRASERA); k.tubo([15, s * 3.6, 4], [16.9, s * 3.6, 3.4], 0.4, PLASTICO);
    }
    k.letras('GENDARMERIA', -6.9, cos(0, 7.6) + 0.12, 7.6, 1.15, '#2c3620', { lado: 1 }); k.letras('GENDARMERIA', -6.9, -cos(0, 7.6) - 0.12, 7.6, 1.15, '#2c3620', { lado: -1 });
    k.pasar([[16.6, [[6.6, 1.2], [6.6, 4.6], [-6.6, 4.6], [-6.6, 1.2]]], [17.5, [[6.8, 0.8], [6.4, 4.2], [-6.4, 4.2], [-6.8, 0.8]]]], '#2a2d28'); for (const y of [-5, -2.5, 0, 2.5, 5]) k.cuad([17.55, y + 0.5, 1.2], [17.55, y - 0.5, 1.2], [17.3, y - 0.5, 4.1], [17.3, y + 0.5, 4.1], AMARILLO);
    for (let i = 0; i < 4; i++) k.caja(9.6 + i * 1.2, 0, 8.6 - i * 0.25, 9.1 - i * 0.25, 0.4, 5, '#22271a');
    k.pasar([[-5.4, [[2.2, 12.5], [1.8, 14.6], [-1.8, 14.6], [-2.2, 12.5]]], [-1.4, [[2.4, 12.5], [1.6, 14.4], [-1.6, 14.4], [-2.4, 12.5]]]], O); k.tubo([-1.6, 0, 13.7], [5.2, 0, 14.6], 0.5, '#23271d', 0, 7); k.tubo([5.2, 0, 14.6], [6.2, 0, 14.73], 0.72, '#17171c', 0, 7);
    k.baliza(3.2, 12.65, 7.6, 1.6, 1); k.bloque(-12.6, -8.8, 2.2, 12.6, 13.1, O, 0, 0.2); for (const y of [3.6, -3.6]) antena(k, -13.4, y, 12.4, 6); k.letras('GN 5', -10.7, 0, 13.18, 2, '#d8d2ae');
  });

  // helicóptero: el fuselaje queda en la altura de los patines; el rotor se dibuja aparte porque gira
  tipo('pol_heli', { w: 10, l: 38, maxv: 1, acc: 0, masa: 3, colores: ['#22305c'], nombre: 'el helicóptero' }, k => {
    const m = M.PINTURA; k.casco([[-9.4, 1.6, 6.6, 9.8, 0.6], [-6, 3.8, 3.6, 10.8, 1.2], [-1, 4.6, 2.8, 11.2, 1.5], [4, 4.5, 2.8, 10.6, 1.8]]); k.casco([[4, 4.5, 2.8, 6, 0.8], [8, 3.9, 3, 5.8, 1], [11, 2.2, 3.6, 5, 0.8]]);
    k.pasar([[4, [[4.3, 6], [3.7, 9.6], [2.4, 10.7], [-2.4, 10.7], [-3.7, 9.6], [-4.3, 6]]], [7.4, [[3.9, 5.7], [3.2, 8.4], [2, 9.2], [-2, 9.2], [-3.2, 8.4], [-3.9, 5.7]]], [10.8, [[2.1, 4.9], [1.5, 5.6], [1, 5.8], [-1, 5.8], [-1.5, 5.6], [-2.1, 4.9]]]], '#35536f', M.VIDRIO);
    for (const s of [1, -1]) { k.vidrio([-3.6, s * 4.66, 6.6], [3.4, s * 4.66, 6.6], [3.2, s * 4.4, 9.4], [-3.4, s * 4.4, 9.4]); k.caja(0, s * 4.72, 6.2, 9.5, 0.4, 0.2, '#ffffff', m); k.cuad([-6, s * 4.72, 4], [3.8, s * 4.72, 4], [3.8, s * 4.72, 5.9], [-6, s * 4.72, 5.9], BLANCO); k.letras('POLICIA', -1.2, s * 4.78, 4.95, 1.35, '#22305c', { lado: s });
      k.tubo([-6.4, s * 5, 0.4], [8, s * 5, 0.4], 0.32, CROMO, M.METAL); k.tubo([8, s * 5, 0.4], [9.6, s * 5, 1.5], 0.3, CROMO, M.METAL); for (const x of [-4, 4.6]) k.tubo([x, s * 5, 0.4], [x, s * 3.2, 3.4], 0.26, CROMO, M.METAL); }
    k.tubo([-8.6, 0, 8.6], [-24, 0, 9.6], 1.15, '#ffffff', m, 7); k.pasar([[-26.4, [[0.4, 9], [0.3, 15.4], [-0.3, 15.4], [-0.4, 9]]], [-22.4, [[0.45, 8.4], [0.35, 10.4], [-0.35, 10.4], [-0.45, 8.4]]]], AMARILLO); k.bloque(-22.4, -20, 4.2, 9.5, 9.95, '#ffffff', m, 0.1);
    k.bloque(-5.4, 2.4, 2.1, 10.8, 13, '#ffffff', m, 0.8); k.tubo([-1, 0, 13], [-1, 0, 15], 0.5, PLASTICO); k.tubo([7, 0, 2.9], [7, 0, 1.6], 0.9, '#15161b', 0, 8); k.caja(7.8, 0, 1.5, 2.6, 0.5, 1.2, '#fff6d8', M.FARO);
    k.caja(-1.6, 1, 2.2, 2.9, 1.2, 1.2, '#e81c24', M.BALIZA_A); k.caja(-1.6, -1, 2.2, 2.9, 1.2, 1.2, '#2458ff', M.BALIZA_B); k.caja(-25.4, 0, 15.4, 16, 0.8, 0.8, '#e81c24', M.BALIZA_A);
  });
  V.MODELOS._rotor = k => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (r, t) => [c * r - s * t, s * r + c * t, 0]; k.cuad(p(0.6, 0.65), p(20, 0.65), p(20, -0.65), p(0.6, -0.65), '#1b1c22'); k.cuad(p(18.4, 0.68), p(20.05, 0.68), p(20.05, -0.68), p(18.4, -0.68), AMARILLO); } k.caja(0, 0, -0.5, 0.6, 1.8, 1.8, PLASTICO); };
  V.MODELOS._rotorcola = k => { for (let i = 0; i < 2; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (r, t) => [c * r - s * t, 0, s * r + c * t]; k.cuad(p(-3.6, 0.35), p(3.6, 0.35), p(3.6, -0.35), p(-3.6, -0.35), '#1b1c22'); } };

  // el helicóptero en vuelo: no es un auto de C.cars, lo lleva policia.js
  V.escena.push((D, visible) => {
    const h = window.Chipa && Chipa.poli && Chipa.poli.heli; if (!h || !visible(h.x, h.y - h.z * 0.6) && !visible(h.x, h.y)) return;
    const ca = Math.cos(h.a), sa = Math.sin(h.a), bal = h.cae ? 0 : 1 + (Math.floor(D.t * 7) & 1);
    D.modelo('pol_heli', h.x, h.y, h.z, h.a, -h.cab, h.banco, { a: '#22305c', b: '#f8f8f4', faros: D.K, freno: 0, baliza: bal, oscuro: h.cae ? 0.5 : 1 });
    D.modelo('_rotor', h.x - ca, h.y - sa, h.z + 15, h.rotor, 0, 0, {}); D.modelo('_rotorcola', h.x - ca * 25.4, h.y - sa * 25.4, h.z + 10.5, h.a, h.rotor * 1.7, 0, {});
    if (!h.cae) D.halo(h.x, h.y, h.z + 2, 11, D.colOf(bal === 1 ? '#ff2a2a' : '#3a70ff'), 0.5 + 0.4 * D.K);
  });
})();
