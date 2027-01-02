// CHIPA CITY — vida de ciudad: lo que se puede hacer sin misiones.
// Hora del día (con siesta y noche), lugares con historia para descubrir, chipás de oro escondidos,
// vendedoras de chipá, changas libres (remís y reparto) y vecinos que hablan. Todo usa window.Chipa.
//   T: empezar / dejar una changa (arriba de un auto: remís; arriba de una moto: reparto de chipá)
//   G: cuaderno (lugares descubiertos, chipás, changas)
//   ENTER al lado de una vendedora: comprar chipá ($50, cura)
(function () {
  'use strict';
  function boot() {
    const C = window.Chipa; if (!C || C.vida) return;
    const TS = C.TS, P = C.player, MD = C.MD, m2px = C.metersToPx;
    const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
    const pos = () => P.car || P;
    const hash = (i, s) => { let h = (i * 374761393 + s * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const beep = (f, d, v) => { try { C.sfx.blip(f, d || 0.08, v || 0.12); } catch (e) { /* sin audio */ } };
    const busy = () => !!(C.missions && C.missions.active) || !!C.modal;

    // ------------------------------------------------------------ guardado
    const KEY = 'chipa_vida_v1';
    let S = { lugares: {}, chipas: {}, changas: 0, ganado: 0, hora: 9.5 };
    try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sin guardado */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* lleno o bloqueado */ } };

    // ------------------------------------------------------------ interfaz propia
    const css = document.createElement('style');
    css.textContent = `
      #v-clock { position: fixed; top: 66px; right: 14px; font: 700 13px/1.5 system-ui, sans-serif; color: #fff; text-align: right; pointer-events: none;
        background: rgba(18,22,34,.62); border-radius: 10px; padding: 5px 10px; z-index: 5; }
      #v-clock b { font-size: 17px; letter-spacing: .5px; } #v-clock i { font-style: normal; opacity: .85; display: block; font-size: 11px; }
      #v-card { position: fixed; left: 50%; bottom: 118px; transform: translate(-50%, 20px); width: max(300px, min(520px, 92vw, calc(100vw - 410px))); background: rgba(18,22,34,.92); color: #fff;
        border-radius: 14px; border-left: 6px solid #f0c030; padding: 12px 16px; font: 500 14px/1.45 system-ui, sans-serif; opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; z-index: 30; }
      #v-card.on { opacity: 1; transform: translate(-50%, 0); } #v-card small { display: block; color: #f0c030; font-weight: 800; letter-spacing: 1px; font-size: 11px; }
      #v-card b { display: block; font-size: 17px; margin-bottom: 3px; }
      @media (max-height: 520px) { #v-card { bottom: auto; top: 8px; width: min(400px, 48vw); padding: 7px 12px; font-size: 12px; line-height: 1.3; transform: translate(-50%, -14px); } #v-card b { font-size: 14px; } #v-job { top: auto; bottom: 8px; left: 62%; } }
      #v-job { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); background: rgba(18,22,34,.86); color: #fff; border-radius: 12px; padding: 7px 14px;
        font: 700 13px/1.4 system-ui, sans-serif; text-align: center; display: none; z-index: 6; pointer-events: none; } #v-job em { color: #f0c030; font-style: normal; }
      .v-say { position: fixed; transform: translate(-50%, -100%); background: #fff; color: #1a1a22; border-radius: 12px; padding: 4px 9px; font: 700 12px/1.25 system-ui, sans-serif;
        max-width: 200px; text-align: center; pointer-events: none; z-index: 4; box-shadow: 0 2px 0 rgba(0,0,0,.25); white-space: nowrap; }
      .v-say:after { content: ''; position: absolute; left: 50%; bottom: -6px; margin-left: -6px; border: 6px solid transparent; border-top-color: #fff; border-bottom: 0; }
      #v-book { position: fixed; inset: 0; background: rgba(8,10,18,.82); z-index: 80; display: none; align-items: center; justify-content: center; font: 500 14px/1.5 system-ui, sans-serif; color: #fff; }
      #v-book > div { width: min(760px, 94vw); max-height: 86vh; overflow: auto; background: #1b2030; border-radius: 16px; padding: 20px 24px; }
      #v-book h2 { margin: 0 0 4px; font-size: 22px; color: #f0c030; } #v-book h3 { margin: 16px 0 6px; font-size: 13px; letter-spacing: 1px; color: #9fb0d0; }
      #v-book p { margin: 0 0 8px; } #v-book .l { border-left: 3px solid #f0c030; padding-left: 10px; margin-bottom: 9px; } #v-book .l.no { border-color: #3a4258; color: #6a7490; }
      #v-book .l b { display: block; }`;
    document.head.appendChild(css);
    const el = (id, tag) => { const e = document.createElement(tag || 'div'); e.id = id; document.body.appendChild(e); return e; };
    const clockEl = el('v-clock'), cardEl = el('v-card'), jobEl = el('v-job'), bookEl = el('v-book');
    let cardT = 0;
    function card(tag, title, text, secs) { cardEl.innerHTML = '<small>' + tag + '</small><b>' + title + '</b>' + text; cardEl.className = 'on'; cardT = secs || 7; }

    // ------------------------------------------------------------ hora del día
    // Un día entero dura 24 minutos. De 13 a 16:30 es la siesta: menos gente en la calle. De noche, faroles.
    const R3 = () => window.__game && window.__game.R3;
    const tramo = h => h < 6 ? 'madrugada' : h < 12 ? 'mañana' : h < 13 ? 'mediodía' : h < 16.5 ? 'siesta' : h < 19.5 ? 'tarde' : h < 21 ? 'tardecita' : 'noche';
    let lastMin = -1, lastTramo = '';
    function reloj(dt) {
      S.hora = (S.hora + dt / 60) % 24;
      const r = R3(); if (r && r.setDay) r.setDay(S.hora);
      const mm = Math.floor(S.hora * 6); // refresco cada 10 minutos de juego
      if (mm !== lastMin) {
        lastMin = mm; const h = Math.floor(S.hora), m = Math.floor((S.hora - h) * 6) * 10, t = tramo(S.hora);
        clockEl.innerHTML = '<b>' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + '</b> <span>' + (C.clima && C.clima.activo ? C.clima.cartel() : '') + '</span><i>' + t + ' · 🥯 ' + Object.keys(S.chipas).length + '/' + CHIPAS.length + '</i>';
        if (t !== lastTramo) {
          if (lastTramo && t === 'siesta' && !C.motor.vacio) card('LA HORA', 'Siesta', 'De una a cuatro y media no anda nadie. Solo vos… y el Yasy Yateré.', 5);
          if (lastTramo && t === 'noche' && !C.motor.vacio) card('LA HORA', 'Noche', 'Se prenden los faroles. En la Costanera recién empieza la vuelta.', 5);
          lastTramo = t;
        }
      }
    }
    // en la siesta y de madrugada la calle queda casi vacía. El juego repone vecinos hasta 70 (PED_TARGET) apareciendo
    // a 420-820 px de la cámara, así que se sacan los que están lejos del centro de la pantalla: nunca llegan a verse.
    // Con lluvia también se guardan: quedan menos cuanto más fuerte cae.
    function despoblar() {
      const t = tramo(S.hora), llueve = window.CLIMA.V.lluvia > 0.1; if (t !== 'siesta' && t !== 'madrugada' && !llueve) return;
      const cam = C.cam, piso = t === 'siesta' ? 8 : t === 'madrugada' ? 5 : Math.round(70 * window.CLIMA.gente), R2 = 300 * 300;
      let n = 0; for (const p of C.peds) if (!p.dead && !p.cop && !p.mission && !p.monstruo) n++;
      for (let i = C.peds.length - 1; i >= 0 && n > piso; i--) {
        const p = C.peds[i];
        if (p.dead || p.cop || p.mission || p.vida || p.monstruo || d2(p.x, p.y, cam.x, cam.y) < R2) continue;
        C.peds.splice(i, 1); n--;
      }
    }

    // ------------------------------------------------------------ lugares con historia
    const bldXY = name => { const b = C.BLD.find(b => b.name === name); return b ? [(b.minx + b.maxx) / 2, (b.miny + b.maxy) / 2, [b.minx, b.miny, b.maxx, b.maxy]] : null; };
    const placeXY = name => { const q = (MD.places || []).find(q => q[0] === name); return q ? [(q[1] + 0.5) * TS, (q[2] + 0.5) * TS] : null; };
    const poiXY = k => { const q = MD.poi && MD.poi[k]; return q ? [(q[0] + 0.5) * TS, (q[1] + 0.5) * TS] : null; };
    const puenteXY = () => { try { const g = window.__game, b = g.BRIDGES[0], q = g.bridgePoint(b, 60); return [q.x, q.y]; } catch (e) { return null; } };
    const LUGARES = [
      ['plaza25', 'Plaza 25 de Mayo', placeXY('Plaza 25 de Mayo'), 'La plaza fundacional. Alrededor están la Casa de Gobierno, la Legislatura y la Merced. Tarde o temprano, todo Corrientes pasa por acá.'],
      ['casagob', 'Casa de Gobierno', bldXY('Casa de Gobierno de la Provincia de Corrientes'), 'Dicen que abajo hay túneles que la unen con las iglesias y con el río. Los ingenieros dicen que son desagües. Nadie bajó a mirar… todavía.'],
      ['cruz', 'Cruz de los Milagros', bldXY('Iglesia Santísima Cruz de los Milagros'), 'Guarda la cruz de urunday de la fundación, el 3 de abril de 1588. La tradición cuenta que quisieron quemarla y el fuego no la consumió. Su fiesta es el 3 de mayo.'],
      ['merced', 'Iglesia de la Merced', bldXY('Iglesia Nuestra Señora de la Merced'), 'Una de las iglesias viejas del casco histórico. En toda leyenda de túneles aparece como una de las bocas.'],
      ['sanfco', 'San Francisco Solano', bldXY('Iglesia San Francisco Solano'), 'El convento franciscano. Los frailes andan por Corrientes desde los primeros años de la ciudad.'],
      ['catedral', 'La Catedral', bldXY('Catedral Ntra. Sra. del Rosario'), 'Frente a la Plaza Cabral. Los domingos la plaza se llena de familias, pororó y globos.'],
      ['cabral', 'Plaza Cabral', placeXY('Plaza Cabral'), 'El sargento Juan Bautista Cabral, correntino de Saladas, murió en San Lorenzo salvando a San Martín.'],
      ['vera', 'Plaza Vera', placeXY('Plaza Juan Torres de Vera y Aragón'), 'Juan Torres de Vera y Aragón fundó la ciudad en 1588 con un nombre largo: San Juan de Vera de las Siete Corrientes.'],
      ['teatro', 'Teatro Vera', bldXY('Teatro Vera'), 'El Teatro Oficial Juan de Vera. Su cúpula se abre: en las noches de calor la función sigue bajo las estrellas.'],
      ['mitre', 'Parque Mitre', placeXY('Parque Mitre'), 'Acá estaba el Puente de la Batería, escenario del combate del 25 de mayo de 1865. El Gomero de la India es más viejo que casi todos los edificios de la ciudad.'],
      ['faro', 'Faro de la Punta Arazá', bldXY('Faro del Parque Mitre'), 'El faro es de 1887 y todavía mira al Paraná.'],
      ['cambacua', 'Cambá Cuá', placeXY('Parque Cambá Cuá'), '"Cueva de negros", en guaraní. Barrio de raíz afrodescendiente: cada 6 de enero se festeja a San Baltazar con tambores.'],
      ['sansebastian', 'Punta San Sebastián', placeXY('Paseo Punta San Sebastián'), 'Una de las siete puntas de piedra que entran al río y arman las "siete corrientes" que le dieron nombre a la ciudad.'],
      ['tacuru', 'Punta Tacurú', placeXY('Paseo Punta Tacurú'), 'Tacurú: el hormiguero alto de tierra, en guaraní. Otra de las siete puntas.'],
      ['arazaty', 'Arazaty', placeXY('Paseo Arazaty'), 'Arazaty quiere decir "guayabal". Es la playa de los correntinos, con el puente de fondo.'],
      ['puente', 'Puente General Belgrano', puenteXY(), 'Une Corrientes con Resistencia desde 1973. Antes se cruzaba en balsa. Las torres en "A" son la postal de la ciudad.'],
      ['regatas', 'Club de Regatas', bldXY('Club de Regatas Corrientes'), 'Remo, río y básquet. El "Remero" fue campeón de la Liga Nacional y también de América.'],
      ['huracan', 'Cancha de Huracán', poiXY('huracan'), 'Huracán Corrientes, el Globo. Acá se arma el picado del barrio.'],
      ['unne', 'Rectorado de la UNNE', bldXY('Rectorado UNNE'), 'La Universidad Nacional del Nordeste nació en 1956 y se reparte entre Corrientes y el Chaco, igual que el puente.'],
      ['mercado', 'Mercado Municipal', bldXY('Mercado Municipal de Productos Frescos'), 'Mandioca, queso criollo y yuyos para el tereré. Si no está acá, no hace falta.'],
      ['puerto', 'El Puerto', bldXY('Paseo de compras "El puerto"'), 'El 13 de abril de 1865 la flota paraguaya tomó acá dos buques argentinos y la ciudad quedó ocupada hasta octubre.'],
      ['unidad', 'La Unidad', bldXY('La Unidad (cárcel)'), 'La vieja cárcel, con murallas y torreones de castillo sobre la avenida.'],
      ['chamame', 'Plaza del Chamamé', placeXY('Plaza del Chamamé'), 'El chamamé es Patrimonio Cultural Inmaterial de la Humanidad (UNESCO, 2020). El sapucay no se explica: se pega.'],
      ['nandereco', 'Casa Ñandereco', bldXY('Casa Ñandereco - Centro de Interpretación del Chamamé y el Carnaval'), 'Ñande reko: "nuestra manera de ser". Chamamé y carnaval bajo el mismo techo.'],
      ['gauchito', 'Altar del Gauchito Gil', poiXY('gauchito_gil'), 'Un altar rojo del Gauchito. Al pasar se toca bocina: es saludo y es pedido.'],
      ['dpec', 'La DPEC', bldXY('Dirección Provincial de Energía (DPEC)'), 'Cuando hay tormenta, en el grupo del barrio preguntan todos lo mismo: "¿a ustedes también se les cortó?".'],
      ['museo', 'Museo Histórico', bldXY('Museo Histórico de Corrientes "Tte. de Gdor. Manuel Cabral de Melo y Alpoin"'), 'Lo que se encuentra se devuelve acá. Es de todos.'],
      ['bonpland', 'Museo Bonpland', bldXY('Museo de Ciencias Naturales "Amado Bonpland"'), 'Amado Bonpland, el botánico francés que viajó con Humboldt, pasó sus últimos años en la provincia estudiando la yerba mate.'],
      ['nacional', 'Escuela Nacional', bldXY('Escuela Nacional'), 'Mirada desde arriba, la planta dibuja dos figuras cruzadas. En la ciudad siempre se dijo que son la escuadra y el compás. ¿Casualidad del arquitecto? Cada correntino tiene su versión.'],
      ['usina', 'La Usina', bldXY('Usina de Corrientes'), 'La vieja usina de la Costanera. Los barcos le traían el combustible hasta la pasarela de hierro que todavía entra en el río.'],
    ].filter(l => l[2]).map(l => ({ id: l[0], name: l[1], x: l[2][0], y: l[2][1], box: l[2][2] || null, text: l[3] }));
    function lugares() {
      const o = pos();
      for (const l of LUGARES) {
        if (S.lugares[l.id]) continue;
        // edificios: distancia al rectángulo (las iglesias y la catedral son grandes y la vereda queda lejos del centro)
        const b = l.box, dx = b ? Math.max(b[0] - o.x, 0, o.x - b[2]) : o.x - l.x, dy = b ? Math.max(b[1] - o.y, 0, o.y - b[3]) : o.y - l.y;
        if (dx * dx + dy * dy > (b ? 110 : 150) * (b ? 110 : 150)) continue;
        S.lugares[l.id] = 1; save(); P.score += 100; beep(660, 0.1); setTimeout(() => beep(880, 0.14), 110);
        card('DESCUBRISTE · +$100 · ' + Object.keys(S.lugares).length + '/' + LUGARES.length, l.name, l.text, 9);
      }
    }

    // ------------------------------------------------------------ objetos del mundo (viven en Chipa.peds mientras estén cerca)
    function sprite(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; }
    const R = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const chipaSpr = sprite(14, 14, g => { g.fillStyle = '#7a5020'; g.beginPath(); g.arc(7, 7, 6.5, 0, 7); g.fill(); g.fillStyle = '#f0c030'; g.beginPath(); g.arc(7, 7, 5.3, 0, 7); g.fill();
      g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(5.2, 5, 2, 0, 7); g.fill(); g.fillStyle = '#7a5020'; g.beginPath(); g.arc(7, 7, 1.6, 0, 7); g.fill(); });
    const prop = (x, y, img) => ({ x, y, a: -Math.PI / 2, vx: 0, vy: 0, z: 0, dead: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: { frames: [img, img, img, img], dead: img }, mission: true, vida: true });
    const walkable = (x, y) => { const t = C.tileAtPx(x, y); return (t === C.T.SIDE || t === C.T.GRASS) && !C.solidPx(x, y); };
    function nearWalk(x, y, maxR) { // el tile de vereda o pasto más cercano
      for (let r = 0; r < (maxR || 40); r++) for (let k = 0; k < 8 + r * 4; k++) {
        const a = k / (8 + r * 4) * Math.PI * 2, qx = x + Math.cos(a) * r * TS, qy = y + Math.sin(a) * r * TS;
        if (walkable(qx, qy)) return [Math.floor(qx / TS) * TS + TS / 2, Math.floor(qy / TS) * TS + TS / 2];
      }
      return null;
    }
    // 40 chipás de oro repartidos por toda la ciudad (siempre en los mismos lugares)
    const CHIPAS = [], CEN = MD.centro || [0, 0, MD.w, MD.h]; // en el centro: Santa Ana queda lejos para ir por un chipá
    for (let i = 0; CHIPAS.length < 40 && i < 400; i++) {
      const q = nearWalk((CEN[0] + (0.06 + 0.88 * hash(i, 1)) * CEN[2]) * TS, (CEN[1] + (0.06 + 0.88 * hash(i, 2)) * CEN[3]) * TS, 14);
      if (q && !CHIPAS.some(c => d2(c.x, c.y, q[0], q[1]) < 300 * 300)) CHIPAS.push({ i: CHIPAS.length, x: q[0], y: q[1], prop: null });
    }
    const PREMIOS = { 10: ['uzi', 120, 'Una vecina te deja una UZI "que encontró el marido".'], 20: ['escopeta', 40, 'Te ganaste la escopeta del abuelo.'], 30: [null, 0, 'Ya sos baqueano. Quedan diez.'], 40: [null, 0, 'Los cuarenta. Corrientes no tiene secretos para vos. ¡SAPUCAAAY!'] };
    // vendedoras de chipá en las plazas
    const VENDE_O = i => ({ shirt: ['#f4f4f0', '#e8a0b8', '#a8d0e0', '#f0d890'][i % 4], pants: ['#7a4a8a', '#3a6a5a', '#8a3a3a', '#3a4a7a', '#a86a2a'][i % 5], skin: ['#c89a70', '#a87850', '#e0b088'][i % 3], hair: ['#2a1a10', '#d8d8d8', '#5a3a20'][i % 3], figura: 'f', cuerpo: ['bajo', 'medio', 'grande', 'medio'][i % 4], arriba: 'delantal', tela2: '#f2f2ee', abajo: 'pollera', largo: 3, pelo: ['rodete', 'trenzas', 'rulos', 'melena'][i % 4], gorro: i % 2 ? 'panuelo' : undefined, colGorro: ['#c83a3a', '#f0c030', '#3a7ac8'][i % 3], aros: '#f0c030' });
    const VENDEDORAS = [];
    for (const n of ['Plaza 25 de Mayo', 'Plaza Cabral', 'Plaza La Cruz', 'Plaza Torrent', 'Parque Mitre', 'Parque Cambá Cuá', 'Plaza Libertad', 'Paseo Arazaty', 'Plaza Juan Torres de Vera y Aragón', 'Plaza Independencia', 'Plaza España', 'Plaza Sofía Bravo']) {
      const q = placeXY(n), w = q && nearWalk(q[0] + 30, q[1] + 20, 16); if (!w) continue;
      VENDEDORAS.push({ x: w[0], y: w[1], vx: 0, vy: 0, z: 0, a: Math.PI / 2, dead: true, stand: true, canasto: true, vida: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: C.pedSprites(VENDE_O(VENDEDORAS.length)), sayT: rand(2, 8) });
    }
    const PREGON = ['¡Chipá, chipá calentito!', '¡Chipaaaa!', '¡A cincuenta el chipá, mi rey!', '¡Recién salido, che!', '¡Chipá so\'o también tengo!'];
    function objetos() {
      const o = pos(), near = 820 * 820;
      for (const c of CHIPAS) {
        if (S.chipas[c.i] || d2(o.x, o.y, c.x, c.y) >= near) continue;
        if (!c.prop) c.prop = prop(c.x, c.y, chipaSpr);
        if (!C.peds.includes(c.prop)) C.peds.push(c.prop);
      }
      for (const v of [...VENDEDORAS, ...COLA]) if (d2(o.x, o.y, v.x, v.y) < near && !C.peds.includes(v)) C.peds.push(v);
    }
    // se revisa en cada paso (no cada 0.35 s): en auto se pasan 70 px en ese tiempo y el chipá se salteaba
    function recoger() {
      const o = pos(), rr = (P.car ? 30 : 18) * (P.car ? 30 : 18);
      for (const c of CHIPAS) {
        if (S.chipas[c.i] || !c.prop) continue;
        c.prop.z = 2 + Math.sin(performance.now() / 300 + c.i) * 1.5;
        if (d2(o.x, o.y, c.x, c.y) >= rr) continue;
        S.chipas[c.i] = 1; save(); const k = C.peds.indexOf(c.prop); if (k >= 0) C.peds.splice(k, 1);
        const n = Object.keys(S.chipas).length; P.score += 50; lastMin = -1; beep(880, 0.07); setTimeout(() => beep(1320, 0.12), 80);
        const pr = PREMIOS[n];
        if (pr) { if (pr[0]) P.ammo[pr[0]] = (P.ammo[pr[0]] || 0) + pr[1]; card('CHIPÁ DE ORO ' + n + '/' + CHIPAS.length, '¡Premio!', pr[2], 7); }
        else C.showMsg('CHIPÁ DE ORO ' + n + '/' + CHIPAS.length + ' · +$50', 2);
      }
    }
    C.hooks.interact.push(car => {
      if (car || busy()) return false;
      for (const v of VENDEDORAS) {
        if (d2(P.x, P.y, v.x, v.y) > 26 * 26) continue;
        if (P.score < 50) { say(v, 'Fiado no, mi amor.'); return true; }
        P.score -= 50; P.hp = Math.min(100, P.hp + 35); beep(520, 0.1); say(v, pick(['¡Que aproveche!', 'Calentito, cuidado.', 'Llevá dos, que con uno no hacés nada.']));
        C.showMsg('CHIPÁ · −$50 · +VIDA', 1.6); return true;
      }
      return false;
    });

    // ------------------------------------------------------------ vecinos que hablan
    const FRASES = {
      mañana: ['Buen día, chamigo.', '¿Ya tomaste mate?', 'Hoy va a hacer calor, vas a ver.', 'Voy al Mercado y vuelvo.', 'Lindo día para la Costanera.'],
      mediodía: ['Jhaku, che…', 'Con este sol no se puede.', '¿Quién anda a esta hora?', 'Me voy a comer y a dormir.'],
      siesta: ['Shh… es la siesta.', '¿Vos no dormís, mitaí?', 'Te va a llevar el Yasy Yateré.', 'Ndeee, qué calor.'],
      tarde: ['¿Sale un tereré?', '¿Vamos a la Costanera?', 'Hay fila en la heladería.', 'Che, ¿viste el partido de Regatas?', 'Se viene el carnaval.'],
      tardecita: ['Qué lindo atardecer en el río.', 'Ya refresca un poco.', '¿Sale un chamamé?', 'Mirá el puente con esa luz.'],
      noche: ['Buenas noches, chamigo.', 'Cuidado con el Pombero.', 'Dejale tabaco, por las dudas.', 'A esta hora solo anda el lobizón.'],
      madrugada: ['¿Qué hacés despierto?', 'Dicen que anda la luz mala.', 'Shh…'],
      susto: ['¡Nderakore!', '¡Mirá por dónde andás!', '¡Añamembuí!', '¡Ndeee, este!', '¡Animal!'],
    };
    const globos = [];
    function say(who, text, secs) {
      for (const g of globos) if (g.who === who) { g.el.textContent = text; g.t = secs || 3; return; }
      if (globos.length > 5) return;
      const e = document.createElement('div'); e.className = 'v-say'; e.textContent = text; document.body.appendChild(e);
      globos.push({ who, el: e, t: secs || 3 });
    }
    const V3 = window.THREE ? new window.THREE.Vector3() : null;
    function drawGlobos(dt) {
      const r = R3();
      for (let i = globos.length - 1; i >= 0; i--) {
        const g = globos[i]; g.t -= dt;
        if (g.t <= 0 || !r || !V3 || C.modal || (!g.who.vida && !C.peds.includes(g.who) && g.who !== P)) { g.el.remove(); globos.splice(i, 1); continue; }
        V3.set(g.who.x, -g.who.y, (g.who.z || 0) + 15).project(r.camera);
        const ok = V3.z < 1 && Math.abs(V3.x) < 1 && Math.abs(V3.y) < 1;
        g.el.style.display = ok ? '' : 'none';
        if (ok) { g.el.style.left = ((V3.x + 1) / 2 * innerWidth) + 'px'; g.el.style.top = ((1 - V3.y) / 2 * innerHeight) + 'px'; }
      }
    }
    let charlaT = 4;
    function charla(dt) {
      charlaT -= dt; if (C.motor.vacio) return;
      const o = pos();
      for (const v of VENDEDORAS) { v.sayT -= dt; if (v.sayT <= 0) { v.sayT = rand(7, 14); if (d2(o.x, o.y, v.x, v.y) < 220 * 220) say(v, pick(PREGON), 2.6); } }
      if (charlaT > 0) return; charlaT = rand(3.5, 7);
      const cerca = C.peds.filter(p => !p.dead && !p.cop && !p.mission && !p.monstruo && d2(p.x, p.y, o.x, o.y) < 170 * 170);
      if (!cerca.length) return;
      const p = pick(cerca);
      say(p, p.state === 'flee' ? pick(FRASES.susto) : window.CLIMA.frase() || pick(FRASES[tramo(S.hora)]), 3);
    }

    // ------------------------------------------------------------ changas libres
    // Remís: levantar a un vecino y llevarlo antes de que se impaciente. Reparto: cinco pedidos de chipá en moto.
    let job = null, marker = null;
    const NOMBRES = ['Doña Chela', 'El Tano', 'La Negra', 'Don Abundio', 'Mabel', 'El Cabezón', 'Ña Tomasa', 'El Profe', 'Yoli', 'El Rulo', 'La Tere', 'Don Cosme'];
    const HUMOR = [['apurado', 0.8, '¡Dale que llego tarde!'], ['tranqui', 1.25, 'Sin apuro, chamigo.'], ['charlatán', 1, '¿Vos sabés lo que le pasó a mi cuñado?'], ['mareado', 1.1, 'Despacito en las curvas, eh.']];
    function vereda(x, y) { const q = nearWalk(x, y, 9); return q || [x, y]; }
    function pasajeroEspera(x, y) { const q = vereda(x, y), p = C.makePed(q[0], q[1], C.randomOutfit()); p.dead = true; p.stand = true; p.vida = true; p.a = Math.atan2(y - q[1], x - q[0]); return p; }
    function sacar(p) { const k = C.peds.indexOf(p); if (k >= 0) C.peds.splice(k, 1); }
    function setMarker(x, y, color, label) {
      if (marker) { const k = C.markers.indexOf(marker); if (k >= 0) C.markers.splice(k, 1); marker = null; }
      if (x !== undefined) { marker = { x, y, color, label, r: 12 }; C.markers.push(marker); }
    }
    function destino(x, y, minM, maxM) { // una esquina manejable a cierta distancia
      const G = C.graph;
      // se filtran TODAS las esquinas (son pocas): con muestreo al azar casi nunca caía una en el anillo
      for (let ampl = 1; ampl <= 4; ampl *= 2) {
        const lo = m2px(minM) / (ampl > 1 ? ampl : 1), hi = m2px(maxM) * ampl, ok = [];
        for (const e of G.DRIVE_EDGES) {
          const nx = G.nx[G.ea[e]], ny = G.ny[G.ea[e]], d = Math.sqrt(d2(x, y, nx, ny));
          if (d > lo && d < hi) ok.push(e);
        }
        if (ok.length) { const e = pick(ok); return [G.nx[G.ea[e]], G.ny[G.ea[e]]]; }
      }
      return null;
    }
    function lugarDe(x, y) { const s = C.streetName(x, y); return s || 'por ahí'; }
    function startJob() {
      if (busy()) { C.showMsg('TERMINÁ LA MISIÓN PRIMERO', 2); return; }
      const c = P.car; if (!c) { C.showMsg('SUBITE A UN AUTO (REMÍS) O A UNA MOTO (REPARTO)', 3); return; }
      const f = C.VTYPE[c.type] || {}; if (c.cop || c.agua || c.fly || c.type === 'police' || c.type === 'bus' || f.masa > 2.2) { C.showMsg('CON ESTE NO, CHAMIGO', 2); return; }
      if (f.moto) {
        job = { kind: 'reparto', left: 5, total: 5, t: 0, pay: 0 }; nextDrop();
        card('CHANGA', 'Reparto de chipá', 'Cinco pedidos. Cuanto más rápido, más propina. <b style="display:inline;font-size:14px">T</b> para dejar.', 5);
      } else {
        const q = destino(c.x, c.y, 60, 260); if (!q) { C.showMsg('NO HAY PASAJEROS POR ACÁ', 2); return; }
        const h = pick(HUMOR);
        job = { kind: 'remis', fase: 'buscar', name: pick(NOMBRES), humor: h, x: q[0], y: q[1], t: 0 };
        job.pax = null; job.outfit = 1;
        setMarker(q[0], q[1], '#30c0e8', 'PASAJERO');
        card('CHANGA', 'Remís', job.name + ' pidió un auto en ' + lugarDe(q[0], q[1]) + '. <b style="display:inline;font-size:14px">T</b> para dejar.', 5);
      }
      beep(700, 0.08);
    }
    function nextDrop() {
      const o = pos(), q = destino(o.x, o.y, 150, 520); if (!q) { endJob(false); return; }
      job.x = q[0]; job.y = q[1]; job.t = 0; job.limit = 18 + Math.sqrt(d2(o.x, o.y, q[0], q[1])) / m2px(9);
      setMarker(q[0], q[1], '#f0c030', 'PEDIDO');
    }
    function endJob(ok, msg) {
      setMarker(); jobEl.style.display = 'none'; if (job && job.pax) { sacar(job.pax); job.pax = null; }
      if (ok) { S.changas++; save(); }
      if (msg) C.showMsg(msg, 3);
      job = null;
    }
    function cobrar(n) { P.score += n; S.ganado += n; beep(990, 0.08); setTimeout(() => beep(1320, 0.12), 90); }
    function changa(dt) {
      if (!job) return;
      if (busy() || !P.car || P.dead) { endJob(false, 'CHANGA CANCELADA'); return; }
      const c = P.car, d = Math.sqrt(d2(c.x, c.y, job.x, job.y)), spd = Math.hypot(c.vx, c.vy);
      job.t += dt;
      const falta = Math.max(0, Math.ceil((job.limit || 0) - job.t));
      if (job.kind === 'remis') {
        if (job.fase === 'buscar') {
          jobEl.innerHTML = 'REMÍS · buscá a <em>' + job.name + '</em> · ' + Math.round(d / m2px(1)) + ' m';
          if (d < 700 && (!job.pax || !C.peds.includes(job.pax))) job.pax = pasajeroEspera(job.x, job.y);
          if (d < 60 && spd > 25 && job.pax && !job.hola) { job.hola = 1; say(job.pax, '¡Acá, acá!', 2); }
          if (d < 34 && spd < 25) {
            if (job.pax) { sacar(job.pax); job.pax = null; }
            const q = destino(c.x, c.y, 250, 800); if (!q) { endJob(false); return; }
            job.fase = 'llevar'; job.dist = Math.sqrt(d2(c.x, c.y, q[0], q[1])); job.x = q[0]; job.y = q[1]; job.t = 0; job.hp0 = c.hp;
            job.limit = (14 + job.dist / m2px(8)) * job.humor[1];
            setMarker(q[0], q[1], '#f0c030', 'DESTINO');
            card('REMÍS · pasajero ' + job.humor[0], job.name, '"A ' + lugarDe(q[0], q[1]) + ', por favor. ' + job.humor[2] + '"', 5); beep(600, 0.08);
          }
        } else {
          jobEl.innerHTML = 'REMÍS · llevá a <em>' + job.name + '</em> · ' + Math.round(d / m2px(1)) + ' m · ' + (falta ? falta + ' s' : '<em>¡tarde!</em>');
          if (d < 34 && spd < 25) {
            const base = 40 + Math.round(job.dist / m2px(1) * 0.28), prop = falta > 0 ? Math.round(base * 0.5) : 0, golpe = Math.max(0, Math.round((job.hp0 - c.hp) * 2.5));
            const total = Math.max(40, base + prop - golpe); cobrar(total);
            { const q = vereda(c.x, c.y), p = C.makePed(q[0], q[1], C.randomOutfit()); p.t = 3; say(p, falta > 0 ? '¡Gracias, che!' : 'Por fin…', 2.5); }
            card('REMÍS · +$' + total, job.name, falta > 0 ? (golpe ? '"Llegamos… pero me dejaste la cadera en la esquina."' : '"¡Un lujo! Tomá, para el tereré."') : '"Tarde, pero llegamos. La próxima voy caminando."', 5);
            endJob(true);
          }
        }
      } else {
        jobEl.innerHTML = 'REPARTO · pedido <em>' + (job.total - job.left + 1) + '/' + job.total + '</em> · ' + Math.round(d / m2px(1)) + ' m · ' + (falta ? falta + ' s' : '<em>¡se enfría!</em>');
        if (d < 34 && spd < 80) {
          const n = 35 + (falta > 0 ? Math.min(35, falta) : 0); job.pay += n; cobrar(n); job.left--;
          if (job.left <= 0) { card('REPARTO · +$' + job.pay, 'Canasto vacío', 'Cinco de cinco. La patrona dice que mañana hay más.', 5); endJob(true); return; }
          C.showMsg('ENTREGADO · +$' + n, 1.5); nextDrop();
        }
      }
      if (job) jobEl.style.display = 'block';
    }

    // ------------------------------------------------------------ talleres: arreglan y pintan el auto; pintado, la cana te pierde
    const G = C.graph, esquina = (x, y) => { const n = C.nearestNode(x, y); return [G.nx[n], G.ny[n]]; };
    const enCalle = (x, y) => { // punto sobre el cordón de la calle más cercana
      const e = C.nearestDriveEdge(x, y), s = Math.max(30, Math.min(G.elen[e] - 30, (x - G.nx[G.ea[e]]) * G.edx[e] + (y - G.ny[G.ea[e]]) * G.edy[e])), q = C.lanePoint(e, s, 1); return q;
    };
    const TALLERES = [];
    { const est = bldXY('Estación de servicio (techo)'); if (est) TALLERES.push({ name: 'Estación de servicio', x: est[0], y: est[1] }); }
    for (const [name, pl] of [['Taller El Rulo', 'Plaza Independencia'], ['Taller Tres Hermanos', 'Plaza Libertad'], ['Chapa y Pintura Don Cosme', 'Plaza Teniente Pedro Aramburu'], ['Taller La Bujía', 'Plaza Torrent']]) {
      const q = placeXY(pl); if (!q) continue; const p = enCalle(q[0] + 90, q[1] + 60); TALLERES.push({ name, x: p[0], y: p[1] });
    }
    for (const t of TALLERES) C.icons.push({ x: t.x, y: t.y, color: '#ff9f3f', ch: 'T', name: t.name });
    const PINTURA = ['#c83c3c', '#3c6cc8', '#e8e8e8', '#3c9a5a', '#d8b03c', '#8a3cc8', '#5ab0d0', '#e07830'];
    const cercaDe = (l, r) => { const o = pos(); return l.find(t => d2(o.x, o.y, t.x, t.y) < r * r); };
    C.hooks.interact.push(car => {
      if (!car || busy() || job || car.type === 'bus') return false;
      const t = cercaDe(TALLERES, 46); if (!t || Math.hypot(car.vx, car.vy) > 30) return false;
      const lv = C.wantedLevel(), roto = car.hp < 97; if (!roto && !lv) return false;
      const cost = 60 + Math.round((100 - car.hp) * 1.2) + lv * 90;
      if (P.score < cost) { C.showMsg('EL ARREGLO SALE $' + cost, 2); return true; }
      if (lv && C.cars.some(c => c.mode === 'cop' && !c.wreck && d2(c.x, c.y, car.x, car.y) < 300 * 300)) { C.showMsg('CON LA CANA MIRANDO NO', 2); return true; }
      P.score -= cost; C.fixCar(car, pick(PINTURA)); if (lv) C.clearPolice(); C.savePlayer();
      beep(300, 0.1); setTimeout(() => beep(450, 0.1), 120); setTimeout(() => beep(600, 0.16), 240);
      card('TALLER · −$' + cost, t.name, lv ? '"Quedó otro auto. Yo a vos no te vi."' : '"Un chapazo por acá, una manito de pintura… joya."', 4); return true;
    });
    C.hooks.horn.push(c => { // bocinazo al Gauchito: es saludo y es pedido
      const g = LUGARES.find(l => l.id === 'gauchito'); if (!g || d2(c.x, c.y, g.x, g.y) > 170 * 170 || S.gauchito === Math.floor(S.hora / 6)) return;
      S.gauchito = Math.floor(S.hora / 6); save(); P.hp = 100; c.hp = Math.min(100, c.hp + 25); card('BOCINAZO', 'Gauchito Gil', 'Lo saludaste al pasar. Hoy manejás protegido.', 4);
    });

    // ------------------------------------------------------------ picadas: contrarreloj por la ciudad, con medallas y récord
    const PICADAS = [
      ['costanera', 'Vuelta de la Costanera', ['Parque Mitre', 'Paseo Punta San Sebastián', 'Paseo Punta Tacurú', 'Parque Cambá Cuá', 'Paseo Arazaty']],
      ['plazas', 'La de las plazas', ['Plaza La Cruz', 'Plaza Juan Torres de Vera y Aragón', 'Plaza 25 de Mayo', 'Plaza Cabral', 'Plaza Torrent', 'Plaza La Cruz']],
      ['avenidas', 'Picada de las avenidas', ['Plaza Libertad', 'Plaza España', 'Plazoleta Evita', 'Plaza Independencia', 'Plaza de los Inmigrantes']],
    ].map(([id, name, pl]) => {
      const pts = pl.map(placeXY).filter(Boolean).map(q => esquina(q[0], q[1])); let L = 0;
      for (let i = 1; i < pts.length; i++) { const p = C.findPath(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); if (p) for (let k = 1; k < p.length; k++) L += Math.hypot(G.nx[p[k]] - G.nx[p[k - 1]], G.ny[p[k]] - G.ny[p[k - 1]]); }
      return { id, name, pts, x: pts.length ? pts[0][0] : 0, y: pts.length ? pts[0][1] : 0, oro: Math.round(L / 128), plata: Math.round(L / 100), bronce: Math.round(L / 76) };
    }).filter(p => p.pts.length > 2);
    for (const p of PICADAS) C.icons.push({ x: p.x, y: p.y, color: '#e86aa0', ch: 'P', name: p.name });
    if (!S.picadas) S.picadas = {};
    let race = null;
    function endRace(msg) { race = null; setMarker(); jobEl.style.display = 'none'; if (msg) C.showMsg(msg, 2.5); }
    C.hooks.interact.push(car => {
      if (!car || busy() || job || race || C.wantedLevel()) return false;
      const p = cercaDe(PICADAS, 60); if (!p || Math.hypot(car.vx, car.vy) > 30) return false;
      race = { p, i: 1, t: -3, car, n: 4 }; setMarker(p.pts[1][0], p.pts[1][1], '#e86aa0', 'CONTROL');
      const r = S.picadas[p.id]; card('PICADA', p.name, 'Oro ' + p.oro + ' s · Plata ' + p.plata + ' s · Bronce ' + p.bronce + ' s' + (r ? ' · Tu récord: ' + r.toFixed(1) + ' s' : ''), 4); return true;
    });
    function picada(dt) {
      if (!race) return;
      if (busy() || P.dead || P.car !== race.car) { endRace('PICADA CANCELADA'); return; }
      race.t += dt; const c = race.car, p = race.p;
      if (race.t < 0) { const n = Math.ceil(-race.t); c.vx = c.vy = 0; if (n !== race.n) { race.n = n; C.showMsg(String(n), 0.9); beep(440, 0.12); } return; }
      if (race.n) { race.n = 0; C.showMsg('¡DALE!', 1); beep(880, 0.25); }
      const q = p.pts[race.i], d = Math.sqrt(d2(c.x, c.y, q[0], q[1]));
      jobEl.style.display = 'block'; jobEl.innerHTML = p.name.toUpperCase() + ' · <em>' + race.t.toFixed(1) + ' s</em> · control ' + race.i + '/' + (p.pts.length - 1) + ' · ' + Math.round(d / m2px(1)) + ' m';
      if (d > 62) { if (race.t > p.bronce * 2.5) endRace('SE HIZO TARDE'); return; }
      race.i++; beep(700 + race.i * 60, 0.1);
      if (race.i < p.pts.length) { setMarker(p.pts[race.i][0], p.pts[race.i][1], '#e86aa0', 'CONTROL'); return; }
      const t = race.t, m = t <= p.oro ? ['ORO', 400] : t <= p.plata ? ['PLATA', 220] : t <= p.bronce ? ['BRONCE', 110] : ['LLEGASTE', 30], old = S.picadas[p.id], rec = !old || t < old;
      if (rec) S.picadas[p.id] = t; save(); endRace(); cobrar(m[1]);
      card('PICADA · +$' + m[1], m[0] + ' · ' + t.toFixed(1) + ' s', rec ? '¡Récord nuevo!' : 'Tu récord sigue en ' + old.toFixed(1) + ' s.', 6);
    }
    // ------------------------------------------------------------ minijuegos en su lugar: pool, básquet, truco y fútbol
    const L3 = window.LUGARES3D, PUERTAS = [], poi2 = k => poiXY(k);
    { const c = bldXY('Crash Pool Bar'); if (c && L3) { // la puerta: la vereda de Córdoba más cercana al edificio
        const b = C.BLD.find(b => b.name === 'Crash Pool Bar'), e = C.nearestDriveEdge(b.minx, (b.miny + b.maxy) / 2), t = (b.miny + b.maxy) / 2, q = nearWalk(b.minx - 10, t, 14) || [b.minx - 12, t];
        L3.crash = { x: b.minx, y: q[1] }; PUERTAS.push({ name: 'CRASH POOL BAR', ch: '8', x: q[0], y: q[1], play: () => C.pool.play() }); }
      if (L3 && L3.playon) PUERTAS.push({ name: 'BÁSQUET EN EL PLAYÓN', ch: 'B', x: (L3.playon[0] + 0.5) * TS, y: (L3.playon[1] + 0.5) * TS, r: 60, play: () => C.basquet.play() });
      const pt = poi2('patagonia'), hu = poi2('huracan'), paso = (tipo, id) => { for (const m of window.MISSIONS || []) for (const s of m.steps || []) if (s.type === tipo && (!id || s.id === id)) return Object.assign({}, s.opts); return {}; };
      if (pt) PUERTAS.push({ name: 'TRUCO EN LA CERVECERÍA', ch: 'C', x: pt[0], y: pt[1], play: () => C.scenes.play('patagonia', paso('scene', 'patagonia')) });
      if (hu) PUERTAS.push({ name: 'PICADO EN HURACÁN', ch: 'F', x: hu[0], y: hu[1], play: () => C.futbol.play(paso('futbol')) });
      if (L3 && L3.canchitas) L3.canchitas.forEach(([x, y], i) => PUERTAS.push({ name: i ? 'CANCHITA 2 · A TRES GOLES' : 'CANCHITA 1 · FÚTBOL 5', ch: 'F', x: (x + 0.5) * TS, y: (y + 0.5) * TS, r: 54, play: () => L3.jugarCanchita(i) })); }
    for (const p of PUERTAS) C.icons.push({ x: p.x, y: p.y, color: '#7ad0f0', ch: p.ch, name: p.name });
    C.hooks.interact.push(car => {
      if (car || busy() || job || race || C.wantedLevel()) return false;
      const p = PUERTAS.find(p => d2(P.x, P.y, p.x, p.y) < (p.r || 34) ** 2); if (!p || C.cars.some(c => !c.wreck && d2(c.x, c.y, P.x, P.y) < 24 * 24)) return false;
      Promise.resolve(p.play()).then(r => { if (C.modal) C.closeModal(); if (r && r.ok) { cobrar(60); C.showMsg('¡GANASTE! · +$60', 2.5); } else C.showMsg('OTRA VEZ SERÁ', 2); }).catch(e => { console.error(e); if (C.modal) C.closeModal(); }); return true;
    });
    // gente esperando el colectivo en la dársena del Puerto
    const COLA = []; if (L3) for (let k = 0; k < 7; k++) COLA.push({ x: L3.terminal.x + (k * 2.6 - 8) * TS, y: L3.terminal.y + (k * 0.26 + 1.6) * TS, vx: 0, vy: 0, z: 0, a: Math.PI / 2 + (k % 3 - 1) * 0.5, dead: true, stand: true, vida: true, anim: 0, state: 'walk', t: 1e9, flee: 0, fx: 0, fy: 0, spr: C.pedSprites(C.randomOutfit()) });
    // aviso al pasar por un taller o una picada
    let avisoT = 0;
    function avisos(dt) {
      avisoT -= dt; if (avisoT <= 0 && !P.car && !P.bus && !busy() && !job && !C.wantedLevel()) { const p = PUERTAS.find(p => d2(P.x, P.y, p.x, p.y) < ((p.r || 34) + 10) ** 2); if (p) { avisoT = 6; C.showMsg('ENTER: ' + p.name, 2.4); } }
      if (avisoT > 0 || job || race || busy() || !P.car || Math.hypot(P.car.vx, P.car.vy) > 90) return;
      const t = cercaDe(TALLERES, 60), p = cercaDe(PICADAS, 70);
      if (t && (P.car.hp < 97 || C.wantedLevel())) { avisoT = 6; C.showMsg('ENTER: TALLER · $' + (60 + Math.round((100 - P.car.hp) * 1.2) + C.wantedLevel() * 90), 2.4); }
      else if (p && !C.wantedLevel()) { avisoT = 8; C.showMsg('ENTER: ' + p.name.toUpperCase(), 2.4); }
    }

    // ------------------------------------------------------------ cuaderno
    let bookOn = false;
    function book(on) {
      bookOn = on; bookEl.style.display = on ? 'flex' : 'none'; if (!on) return;
      const nl = Object.keys(S.lugares).length, nc = Object.keys(S.chipas).length;
      bookEl.innerHTML = '<div><h2>Cuaderno de Corrientes</h2><p>🥯 Chipás de oro: <b>' + nc + '/' + CHIPAS.length + '</b> · Changas hechas: <b>' + S.changas + '</b> · Ganado en changas: <b>$' + S.ganado + '</b></p>' +
        '<p style="opacity:.75">T: changa (auto = remís, moto = reparto) · ENTER junto a una vendedora: chipá · En el mapa: <b>T</b> taller, <b>P</b> picada · G o ESC: cerrar</p>' +
        (C.secretas ? C.secretas.libro() : '') + '<h3>PICADAS</h3>' + PICADAS.map(p => '<div class="l' + (S.picadas[p.id] ? '' : ' no') + '"><b>' + p.name + '</b>' + (S.picadas[p.id] ? 'Récord ' + S.picadas[p.id].toFixed(1) + ' s · ' : '') + 'oro ' + p.oro + ' s, plata ' + p.plata + ' s, bronce ' + p.bronce + ' s</div>').join('') +
        '<h3>LUGARES · ' + nl + '/' + LUGARES.length + '</h3>' +
        LUGARES.map(l => S.lugares[l.id] ? '<div class="l"><b>' + l.name + '</b>' + l.text + '</div>' : '<div class="l no"><b>???</b>Todavía no pasaste por acá.</div>').join('') + '</div>';
    }
    C.hooks.keydown.push(e => {
      if (bookOn) { if (e.code === 'KeyG' || e.code === 'Escape' || e.code === 'Enter') book(false); return true; }
      if (e.repeat) return false;
      if (busy()) { if (e.code === 'KeyT' && C.missions && C.missions.active && !C.modal) C.showMsg('TERMINÁ LA MISIÓN PRIMERO', 2); return false; }
      if (e.code === 'KeyG') { book(true); return true; }
      if (e.code === 'KeyT') { if (race) endRace('PICADA CANCELADA'); else if (job) endJob(false, 'CHANGA CANCELADA'); else startJob(); return true; }
      return false;
    });

    // ------------------------------------------------------------ ciclo
    let slow = 0, tip = 25;
    C.hooks.update.push(dt => {
      reloj(dt); changa(dt); picada(dt); avisos(dt); charla(dt); recoger();
      slow -= dt; if (slow <= 0) { slow = 0.35; lugares(); objetos(); despoblar(); }
      if (tip > 0) { tip -= dt; if (tip <= 0 && !busy()) card('CIUDAD VIVA', 'Hay cosas para hacer', 'Con <b style="display:inline;font-size:14px">T</b> arriba de un auto hacés de remís (en moto, reparto). Buscá los 40 chipás de oro y los lugares con historia. <b style="display:inline;font-size:14px">G</b> abre el cuaderno.', 9); }
    });
    let last = performance.now();
    (function raf(now) { // globos y tarjetas siguen aunque el juego esté en pausa
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      drawGlobos(dt);
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) cardEl.className = ''; }
      const jugando = C.state === 'play' && !C.modal;
      clockEl.style.display = jugando ? '' : 'none'; if (!jugando) { jobEl.style.display = 'none'; cardEl.className = ''; }
      // el diálogo de las misiones ocupa el mismo lugar de abajo: mientras está abierto se esconde la tarjeta
      const md = document.getElementById('m-dlg'); if (md && cardEl.className && getComputedStyle(md).display !== 'none') cardEl.className = '';
      requestAnimationFrame(raf);
    })(last);
    { const r = R3(); if (r && r.setDay) r.setDay(S.hora); }
    C.vida = { save, card, sprite, nearWalk, bldXY, placeXY, poiXY, cobrar, libre: () => !busy() && !job && !race && !C.wantedLevel(), get marker() { return marker; }, TALLERES, PICADAS, get race() { return race; }, S, LUGARES, CHIPAS, VENDEDORAS, setHora: h => { S.hora = h; lastMin = -1; }, refrescar() { lastMin = -1; }, say, get job() { return job; }, startJob };
  }
  if (window.Chipa) boot(); else addEventListener('chipa-ready', boot);
})();
