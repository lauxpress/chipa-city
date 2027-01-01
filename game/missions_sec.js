// CHIPA CITY — misiones secundarias. Mismo formato que missions_data.js, pero van aparte: no suman a las 20 de la historia ni al álbum.
// Las da alguien en la calle con el aro verde limón. Campos propios: `lugar` (dónde está, para la lista) y `difficulty` (1 a 5).
(function () {
  'use strict';
  const E = window.EDIFICIO_LAVALLE, Q = window.QUINTA_LIMONES; window.MISSIONS_SEC = []; otto(); zombies(); if (!E || !Q) return;
  Object.assign(window.MISSION_PLACES = window.MISSION_PLACES || {}, { limonacho: E.espera, chata_limonacho: E.calle, quinta_limones: Q.entrada });
  const LOOK = { skin: '#dcaa80', hair: '#1b1613', pelo: 'rizado', shirt: '#f2d62c', arriba: 'remera', vivo: '#3f8a3a', pants: '#34486e', zapatos: '#f2f2ee' };

  window.MISSIONS_SEC.unshift({
    id: 's01_limonacho', title: 'Los limones de Limonacho', lugar: 'en la vereda del Edificio Lavalle', difficulty: 1,
    tagline: 'La mejor limonada de Corrientes tiene un problema: los limones están en Santa Ana, y los cuida una gansa.',
    giver: { name: 'Limonacho', at: 'limonacho', look: LOOK }, unlock: [], reward: { money: 2500 }, par: 420, extra: { t: 'NI UN PICOTAZO', f: r => !r.stats.picotazos },
    diario: { titulo: 'VOLVIÓ LA LIMONADA A LA CALLE LAVALLE', bajada: 'Llegaron dos docenas de limones de Santa Ana. La gansa Pocha, consultada, no quiso hacer declaraciones y corrió al cronista.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'Limonacho', text: '¡Eh, chamigo! ¿Vos tomás limonada? Bueno, hoy no. Me quedé sin un solo limón. Yo, Limonacho. Una vergüenza.' },
        { who: 'Limonacho', text: 'Tengo la quinta en Santa Ana, cargadita. Pero si dejo la vereda, me ganan el lugar.' },
        { who: 'Vos', text: '¿Y querés que vaya yo hasta Santa Ana por unos limones?' },
        { who: 'Limonacho', text: 'Dos docenas, nomás. Te presto la chata. Parate al lado del árbol, sacudilo y juntá lo que cae.' },
        { who: 'Limonacho', text: 'Ah, y ojo con Pocha. Es la gansa. Es buena. Mentira, no es buena.' },
      ] },
      { type: 'vehicle', kind: 'pickup', at: 'chata_limonacho', color: '#e8d24a', hint: 'SUBITE A LA CHATA DE LIMONACHO' },
      { type: 'choice', prompt: '¿Cómo vas hasta Santa Ana?', options: [{ text: 'Cortar camino: aparecer llegando al pueblo', goto: 'corto' }, { text: 'Manejar todo el viaje', goto: 'quinta' }] },
      { type: 'viaje', label: 'corto', desde: 'limonacho', at: 'quinta_limones', antes: 900, auto: 'pickup', text: 'Una hora de ruta, tres mates y una radio que solo agarra chamamé…' },
      { type: 'goto', label: 'quinta', at: 'quinta_limones', r: 9, hint: 'ANDÁ A LA QUINTA LOS LIMONES, EN SANTA ANA' },
      { type: 'talk', lines: [{ who: 'Vos', text: 'Qué lindo está esto. Y qué silencio. Demasiado silencio.' }, { who: 'Vos', text: '...¿Eso fue un "cuac"?' }] },
      { type: 'limones', pide: 24, vel: 62, time: 150, hint: 'SACUDÍ LOS LIMONEROS Y JUNTÁ 24 LIMONES. ¡CUIDADO CON POCHA!', onFail: 'Se hizo de noche en la quinta y Pocha se quedó con todo.' },
      { type: 'choice', prompt: 'Veinticuatro limones. ¿Cómo volvés a Corrientes?', options: [{ text: 'Cortar camino: aparecer llegando a la calle Lavalle', goto: 'vuelta' }, { text: 'Manejar todo el viaje', goto: 'entrega' }] },
      { type: 'viaje', label: 'vuelta', desde: 'quinta_limones', at: 'limonacho', antes: 900, auto: 'pickup', text: 'La chata vuelve con olor a limón y a orgullo…' },
      { type: 'goto', label: 'entrega', at: 'limonacho', r: 9, hint: 'LLEVALE LOS LIMONES A LIMONACHO' },
      { type: 'talk', lines: [
        { who: 'Limonacho', text: '¡Miralos! Veinticuatro soles. ¿Y Pocha? ¿Te trató bien?' },
        { who: 'Vos', text: 'Me corrió por todo el limonar.' },
        { who: 'Limonacho', text: 'Entonces le caíste bien. A los que no quiere, los espera en la tranquera.' },
        { who: 'Limonacho', text: 'Tomá, la primera jarra es tuya. Con hielo, menta y sin una gota de culpa.' },
      ] },
      { type: 'marca', f: () => { window.Chipa.player.hp = 100; } },
    ],
  });
  // ================================================================ la camioneta amarilla: la misión se abre al subirse (zombies.js, que también maneja las olas)
  function zombies() {
    const Z = () => window.ZOMBIES;
    window.MISSIONS_SEC.push({
      id: 's04_zombies', title: 'La camioneta amarilla', difficulty: 4, sinDador: true, get lugar() { return Z() ? Z().donde() : 'en una camioneta amarilla'; },
      tagline: 'Siempre estacionada, nunca en el mismo lugar. Adentro hay una radio prendida que transmite desde un Corrientes que todavía no pasó.',
      giver: { name: 'La radio de la camioneta', look: { skin: '#d8b08a', hair: '#3a2a22', shirt: '#f2c21a', pants: '#2a2a30', figura: 'f', pelo: 'rodete', arriba: 'guardapolvo', extras: ['anteojos'] } },
      unlock: [], reward: { money: 5000 }, par: 600, extra: { t: 'QUE TE ALCANCEN MENOS DE 12 VECES', f: r => (r.stats.mordidas || 0) < 12 },
      diario: { titulo: 'ENCONTRARON UNA CAMIONETA QUE NADIE ESTACIONÓ', bajada: 'Es amarilla, tiene un símbolo de peligro biológico y al rato ya no estaba. Un vecino jura que salió de adentro alguien cubierto de ceniza.' },
      steps: [
        { type: 'marca', f: () => Z().subir() },
        { type: 'talk', lines: [
          { who: 'La radio de la camioneta', text: '…tres, cuatro, probando. ¿Hay alguien ahí? ¿Se subió alguien?' },
          { who: 'Vos', text: 'Eh… estaba abierta. ¿Quién habla?' },
          { who: 'La radio de la camioneta', text: 'La última doctora de Corrientes. Te hablo desde el año en que todo salió mal. Esa camioneta viaja, ¿sabés?' },
          { who: 'La radio de la camioneta', text: 'En un minuto vas a estar acá. Van a venir de a pocos, y después de a muchos. Son siete olas.' },
          { who: 'Vos', text: '¿Olas de qué?' },
          { who: 'La radio de la camioneta', text: 'No te alejes de la camioneta, que la niebla quema. Entre ola y ola te deja armas y te cura.' },
          { who: 'La radio de la camioneta', text: 'Si aguantás las siete, te trae de vuelta. Suerte, chamigo.' },
        ] },
        { type: 'marca', f: () => Z().bajar() },
        { type: 'oleadas', total: 7, hint: 'RESISTÍ' },
        { type: 'talk', lines: [
          { who: 'La radio de la camioneta', text: '¡Siete de siete! Acá nadie había pasado de la cuarta. ¿Ya volviste?' },
          { who: 'Vos', text: 'Hay colectivos, hay gente tomando tereré… Sí. Volví.' },
          { who: 'La radio de la camioneta', text: 'Entonces todavía están a tiempo. La camioneta se va a mover: hay que seguir probando gente.' },
        ] },
      ],
    });
  }
  // ================================================================ Otto, el librero de la Junín. El reparto es el paso `libros` (libros.js)
  function otto() {
    const O = window.OTTO; if (!O) return; Object.assign(window.MISSION_PLACES = window.MISSION_PLACES || {}, { otto: O.espera });
    // la motito con el cajón de libros atrás
    window.VEHICULOS.tipo('motito_libros', Object.assign({}, window.VEHICULOS.FICHAS.motito, { transito: 0, parado: 0, colores: ['#2f7a52'], nombre: 'la motito de Otto' }), k => {
      window.VEHICULOS.MODELOS.motito(k); k.caja(-4.6, 0, 4.7, 7.6, 3.4, 4, '#b98a58'); ['#b3262c', '#24508e', '#d9a62a', '#2f7a4c', '#6a3a7a'].forEach((c, i) => k.caja(-4.6, -1.4 + i * 0.7, 7.6, 8.3 + (i % 2) * 0.4, 2.4, 0.55, c));
    });
    window.MISSIONS_SEC.push({
      id: 's02_otto', title: 'Los libros de Otto', lugar: 'en la Junín, frente a la Plaza Vera', difficulty: 2,
      tagline: 'Seis lectores, seis libros y ningún nombre anotado. Otto se acuerda de todo, menos de a quién le vendió qué.',
      giver: { name: 'Otto', at: 'otto', look: { skin: '#d8a47c', hair: '#1c1614', pelo: 'revuelto', shirt: '#26305a', arriba: 'remera', pants: '#2a2c34', aro: '#d8d8dc', extras: ['bigote', 'mochila'], bigote: 0.22, colMochila: '#1a1a1e', zapatos: '#2a2420' } },
      unlock: [], reward: { money: 3000 }, par: 720, extra: { t: 'CADA LIBRO A SU LECTOR', f: r => !r.stats.errados },
      diario: { titulo: 'UN LIBRERO PUSO A LEER A MEDIA CIUDAD', bajada: 'Seis libros usados cruzaron Corrientes en motito. En el cementerio piden, por favor, que el próximo no sea de vampiros.' },
      steps: [
        { type: 'talk', lines: [
          { who: 'Otto', text: '¡Pasá, pasá! Mirar es gratis. Leer parado también, pero hasta el segundo capítulo.' },
          { who: 'Vos', text: '¿Vos sos Otto, el librero?' },
          { who: 'Otto', text: 'El mismo. Tengo seis encargos para repartir por toda Corrientes y nadie que me cuide el puesto.' },
          { who: 'Otto', text: 'El problema es otro: anoté dónde vive cada uno, pero no qué libro le toca. Vas a tener que escucharlos.' },
          { who: 'Vos', text: '¿Y si le doy el que no es?' },
          { who: 'Otto', text: 'Te lo van a decir. Los lectores perdonan todo, menos eso. Te presto la motito, está sobre la calle.' },
          { who: 'Otto', text: 'Seguí la flecha, andá despacio y no me los golpees. Son usados, pero tienen dignidad.' },
        ] },
        { type: 'vehicle', kind: 'motito_libros', at: O.moto, fijo: O.moto, hint: 'SUBITE A LA MOTITO DE OTTO' },
        { type: 'libros', propina: 300,
          libros: [{ id: 'selva', t: 'Cuentos de la selva', a: 'Horacio Quiroga' }, { id: 'viejo', t: 'El viejo y el mar', a: 'Ernest Hemingway' }, { id: 'quijote', t: 'Don Quijote de la Mancha', a: 'Miguel de Cervantes' }, { id: 'fierro', t: 'Martín Fierro', a: 'José Hernández' }, { id: 'dracula', t: 'Drácula', a: 'Bram Stoker' }, { id: 'frank', t: 'Frankenstein', a: 'Mary Shelley' }],
          entregas: [
            { who: 'Abuela Nélida', zona: 'Parque Mitre', at: 'parque_mitre', libro: 'selva', look: { skin: '#d8a47c', hair: '#e2e0dc', shirt: '#8a5ab0', pants: '#4a4a6a', figura: 'f', cuerpo: 'bajo', pelo: 'rodete', arriba: 'camisa', abajo: 'pollera', extras: ['anteojos'] },
              pide: ['¡Al fin! Es para mi nieto, que no se duerme si no le leo.', 'Quiere ese de los flamencos con medias y los yacarés que le hacen la guerra a un barco. ¿Lo trajiste?'], no: 'Uy, no. Con ese no se duerme ninguno de los dos.', gracias: ['¡Ese! Los flamencos se pusieron de medias unas víboras, ¿sabías? Bueno, no te cuento el final.'] },
            { who: 'Don Cirilo', zona: 'Costanera Sur', at: 'marriott', libro: 'viejo', look: { skin: '#a8744c', hair: '#cfcfcf', shirt: '#5a8fb0', pants: '#6a6450', arriba: 'camisa', abajo: 'short', gorro: 'sombrero', colGorro: '#d8c48a', extras: ['bigote'], zapatos: '#8a6a4a' },
              pide: ['Pescador, sesenta años de río. Jubilado del dorado, no de las ganas.', 'Hay uno de un colega que sale solo en el bote y engancha un pez más grande que su suerte. Ese quiero.'], no: 'No, chamigo. En ese no pesca nadie.', gracias: ['Este. Ochenta y cuatro días sin sacar nada, pobre. Yo una vez estuve noventa, pero nadie me escribió un libro.'] },
            { who: 'Milagros', zona: 'Parque Camba Cuá', at: 'parque_camba_cua', libro: 'quijote', look: { skin: '#c08a5c', hair: '#2a1a14', shirt: '#e8b02a', pants: '#34486e', figura: 'f', cuerpo: 'medio', pelo: 'rulos', arriba: 'remera', extras: ['mochila'], zapatos: '#f2f2ee' },
              pide: ['¡Rindo el jueves! Decime que lo tenés.', 'Es el del señor flaco que leyó tanto que se le voló la chaveta, y se pelea con unos molinos.'], no: 'Ay, no, con ese me bochan. El de los molinos, el gordo. El libro gordo, digo.', gracias: ['¡Sos lo más! Son como mil páginas y es para el jueves. ¿Hoy qué día es? No, no me digas.'] },
            { who: 'Payador Ledesma', zona: 'Cancha de Huracán', at: 'huracan', libro: 'fierro', look: { skin: '#b07a50', hair: '#1a1a1a', shirt: '#f0ece0', pants: '#3a3a3e', arriba: 'camisa', manga: 2, abajo: 'bombacha', gorro: 'boina', colGorro: '#8a1f2a', extras: ['bigote', 'panuelito'] },
              pide: ['Me perdí la mitad de los versos en una mudanza, aparcero.', 'Necesito el del gaucho que se pone a cantar al compás de la vigüela. ¿Me lo alcanzás?'], no: 'Ese no rima con nada, amigazo.', gracias: ['"Aquí me pongo a cantar…" ¡Eso! Ahora sí. El domingo les gano a todos en la peña.'] },
            { who: 'Sereno Aguirre', zona: 'Cementerio San Juan Bautista', at: 'cementerio', libro: 'dracula', look: { skin: '#caa07a', hair: '#3a3a3a', shirt: '#2f3a52', pants: '#23262e', cuerpo: 'alto', arriba: 'campera', tela2: '#c8ccd4', gorro: 'gorra', colGorro: '#23262e', extras: ['barba'] },
              pide: ['Buenas… Cuido acá de noche. Es tranquilo. Demasiado.', 'Me recomendaron uno del conde que duerme en un cajón y no come ajo. Para entretenerme, ¿viste?'], no: 'No, no. El del conde. El de los colmillos.', gracias: ['Este mismo. ¿Da miedo? …¿Cómo que lea con la luz prendida? Che. Che, volvé.'] },
            { who: 'Doctora Vallejos', zona: 'Barrio del IOSCor', at: 'ioscor', libro: 'frank', look: { skin: '#e0b08a', hair: '#7a3a1c', shirt: '#f4f6f8', pants: '#3ab0a0', figura: 'f', pelo: 'colita', arriba: 'guardapolvo', extras: ['estetoscopio'], zapatos: '#f2f2ee' },
              pide: ['Tengo diez minutos entre guardia y guardia. Nueve.', 'Busco el del estudiante que arma a uno con pedazos de varios y después no se hace cargo.'], no: 'Ese no. El del que cose. Bueno, cose mal.', gracias: ['¡Ese! Todos creen que es el nombre del monstruo. Es el del que lo armó. Pasa en las mejores guardias.'] },
          ] },
        { type: 'goto', at: 'otto', r: 12, hint: 'VOLVÉ AL PUESTO DE OTTO, EN LA JUNÍN' },
        { type: 'talk', lines: [
          { who: 'Otto', text: '¡Seis de seis! ¿Y? ¿Alguno te preguntó por el precio?' },
          { who: 'Vos', text: 'No. Pero el sereno del cementerio me pidió que me quedara un rato.' },
          { who: 'Otto', text: 'Je. Tomá, lo tuyo. Y esto también: un libro sin título, con las hojas en blanco.' },
          { who: 'Vos', text: '¿Y este de quién es?' },
          { who: 'Otto', text: 'Tuyo. Con las vueltas que das por esta ciudad, algo vas a tener para contar.' },
        ] },
      ],
    });
  }
})();
