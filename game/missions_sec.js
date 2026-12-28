// CHIPA CITY — misiones secundarias. Mismo formato que missions_data.js, pero van aparte: no suman a las 20 de la historia ni al álbum.
// Las da alguien en la calle con el aro verde limón. Campos propios: `lugar` (dónde está, para la lista) y `difficulty` (1 a 5).
(function () {
  'use strict';
  const E = window.EDIFICIO_LAVALLE, Q = window.QUINTA_LIMONES; window.MISSIONS_SEC = []; if (!E || !Q) return;
  Object.assign(window.MISSION_PLACES = window.MISSION_PLACES || {}, { limonacho: E.espera, chata_limonacho: E.calle, quinta_limones: Q.entrada });
  const LOOK = { skin: '#dcaa80', hair: '#1b1613', pelo: 'rizado', shirt: '#f2d62c', arriba: 'remera', vivo: '#3f8a3a', pants: '#34486e', zapatos: '#f2f2ee' };

  window.MISSIONS_SEC.push({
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
})();
