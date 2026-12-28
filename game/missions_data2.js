// Chipa City — misiones 11 a 20: ACTO II, "La campana de las Siete Corrientes" (sigue a missions_data.js; formato en docs/misiones.md)
// Los pasos nuevos (ruta12, acoso, foto, romper, vuelo, rio, corso, golf, campana) están en misiones_pasos.js.
// Todo lo político es sátira con personajes INVENTADOS. Las leyendas de la campana son de este juego, no historia.
'use strict';
Object.assign(window.MISSION_PLACES, {
  salida_12:      [-27.47640, -58.78720], // el último mostrador antes de la Ruta 12
  tacuara:        [-27.46290, -58.84870], // el río, frente a la Punta Tacuara
  punta_tacuara:  [-27.46478, -58.84748], // Paseo Punta Tacuara, del lado de adentro de la barrera
  plaza_italia:   [-27.46100, -58.83640],
  plaza_vera:     [-27.46290, -58.83560],
  shopping_c:     [-27.47130, -58.80830], // avenida Centenario
  isla:           [-27.45500, -58.85500], // en el medio del Paraná
  golf_club:      [-27.45140, -58.73220], // Golf Club Corrientes
});
Object.assign(LOOK, {
  ramona:  { skin: '#c89a70', hair: '#6a6a6a', shirt: '#e8ecf0', pants: '#4a6a8a', figura: 'f', cuerpo: 'bajo', pelo: 'rodete', arriba: 'camisa', manga: 2, abajo: 'pollera', extras: ['anteojos'], zapatos: '#2a2420' },
  baliza:  { skin: '#d8a880', hair: '#d8d8d8', shirt: '#6a4a2a', pants: '#3a3a44', cuerpo: 'grande', arriba: 'campera', gorro: 'gorra', colGorro: '#22304a', extras: ['negros', 'bigote'] },
  itati:   { skin: '#8a5a3a', hair: '#1a1a1a', shirt: '#18a0c8', pants: '#18a0c8', tela2: '#f0c030', figura: 'f', cuerpo: 'flaco', pelo: 'largo', arriba: 'musculosa', ombligo: true, abajo: 'malla', gorro: 'plumas', plumas: ['#18a0c8', '#f0c030', '#e8306a'], aros: '#f0c030', zapatos: '#f0c030', botas: true },
  motoquero: { skin: '#a87850', hair: '#1a1a1a', shirt: '#1a1a1e', pants: '#22242e', cuerpo: 'medio', arriba: 'campera', tela2: '#c8a030', gorro: 'casco', colGorro: '#141418' },
});
Object.assign(window.MISSION_CAST, { 'Ramona': LOOK.ramona, 'Comandante Baliza': LOOK.baliza, 'Itatí': LOOK.itati, 'Motoquero': LOOK.motoquero });

{
  const poi = (window.MAPDATA || {}).poi || {}, chaco = !!poi.resistencia;
  window.MISSIONS.push(
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm11_doble_fondo', n: 11, title: 'Doble fondo', figurita: LOOK.motoquero,
    tagline: 'El cofre de la Higuera guardaba algo más. Alguien ya lo sabe y tiene moto.',
    giver: { name: 'Profe Galarza', at: [-27.46660, -58.83741], look: LOOK.profe },
    unlock: ['m10_higuera'], reward: { money: 5500 }, par: 330, extra: { t: 'SIN ESTRELLAS', f: r => r.stats.cana === 0 },
    diario: { titulo: 'EL COFRE TENÍA DOBLE FONDO (COMO TODO)', bajada: 'Apareció un badajo de bronce de 1865. Falta la campana. El Ministerio negó saber qué es una campana, y también qué es 1865.' },
    steps: [
      { type: 'cine', hora: 8, tomas: [
        { at: 'costanera_pelle', zoom: 0.62, tilt: 58, giro: -20, secs: 5.5, a: { dx: -260, zoom: 0.8 }, titulo: 'La campana de las Siete Corrientes', arriba: 'ACTO II', sub: 'Tres semanas después de la Higuera' },
        { at: 'museo_historico', zoom: 1.2, tilt: 50, giro: 25, secs: 4.5, a: { zoom: 1.7, giro: 5 }, text: 'El cofre de Fray Benicio está en una vitrina. Hay cola para verlo. Hasta hoy.' },
      ] },
      { type: 'talk', lines: [
        { who: 'Profe Galarza', text: 'Cierre la puerta, joven. No hay puerta, ya sé. Haga como que la cierra.' },
        { who: 'Profe Galarza', text: 'Fui a limpiar el cofre y sonó a hueco. ¡Doble fondo! Ciento sesenta años y nadie le golpeó la panza.' },
        { who: 'Vos', text: '¿Y qué había? ¿Más plata?' },
        { who: 'Profe Galarza', text: 'Mejor. Un badajo. La lengua de una campana. Y grabado: "Siete bocas tiene el río y una sola voz".' },
        { who: 'Motoquero', text: 'Gracias por el resumen, abuelo. Me lo llevo.' },
        { who: 'Profe Galarza', text: '¡EL BADAJO! ¡Joven! ¡La vitrina la pago yo, usted corra!' },
      ] },
      { type: 'chase', goal: 'catch', time: 170, auto: 'sport', target: { kind: 'moto', name: 'El motoquero', color: '#141418', from: 'museo_historico', to: 'estacion' }, speed: 88,
        hint: 'ALCANZÁ LA MOTO ANTES DE QUE LLEGUE AL PUENTE', onFail: 'La moto se metió entre dos colectivos y desapareció. Con badajo y todo.' },
      { type: 'talk', lines: [
        { who: 'Motoquero', text: '¡Bueno, bueno! A mí me pagan por kilómetro. Tomá tu fierro, que encima pesa.' },
        { who: 'Vos', text: '¿Quién te paga?' },
        { who: 'Motoquero', text: 'Un señor de traje que "ya no es ministro": ahora es Asesor de Emergencia Vial. Y los de la camioneta también cobran. Suerte.' },
      ] },
      { type: 'acoso', at: 'casa_nandereco', n: 2, total: 4, aguante: 55, who: 'Patota', nombre: 'PATOTA', destino: 'Escondite del Profe', hint: 'LLEVÁ EL BADAJO AL ESCONDITE DEL PROFE',
        frases: ['¡Devolvé eso, que es del Estado!', '¡Frená o te frenamos!', '¡El Asesor quiere hablar con vos!'], onFail: 'Te sacaron el badajo y además te rayaron la puerta.' },
      { type: 'talk', lines: [
        { who: 'Profe Galarza', text: 'Lo tiene. Gracias a Dios, al Gauchito y a su seguro, si es que tiene.' },
        { who: 'Profe Galarza', text: 'Mire del otro lado: "Santa Ana guarda la voz". Fray Benicio sacó la campana de acá y la llevó al pueblo de Santa Ana.' },
        { who: 'Vos', text: '¿Por una campana tanto lío?' },
        { who: 'Profe Galarza', text: 'La iban a fundir para hacer cañones. Y dicen que adentro grabó algo que a más de uno le conviene que nadie lea.' },
        { who: 'Profe Galarza', text: 'Hable con Gladys. Si el Ministro volvió, alguien lo está dejando volver. Necesitamos pruebas.' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm12_fotos', n: 12, title: 'Sonría, licenciado', figurita: LOOK.noquetti,
    tagline: 'Gladys te presta la cámara. Tres fotos, tres caraduras, y que no te vean.',
    giver: { name: 'Gladys', at: [-27.46496, -58.84578], look: LOOK.gladys },
    unlock: ['m11_doble_fondo'], reward: { money: 6000 }, par: 420, extra: { t: 'NADIE TE VIO', f: r => !r.stats.pillado },
    diario: { titulo: 'TRES FOTOS QUE NO SON LO QUE PARECEN: SON PEORES', bajada: 'La plata de la Ruta 12 se fue a un barrio cerrado con cancha de golf. Los involucrados dijeron que salieron movidos.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'Gladys', text: 'En la basura está todo, chamigo. Mirá: facturas de asfalto. Kilómetros de asfalto. ¿Vos viste asfalto en la 12?' },
        { who: 'Vos', text: 'Yo vi pozos.' },
        { who: 'Gladys', text: 'Esa plata tiene dueño. Hoy se juntan tres veces en tres lugares, como si fueran espías. Sacales fotos.' },
        { who: 'Gladys', text: 'Mirá para dónde miran ellos. Vos, por la espalda. Llegás, te quedás quietito y ¡clic!' },
      ] },
      { type: 'foto', blancos: [
        { who: 'Lic. Ñoquetti', at: 'punta_tacuara', ronda: [[80, 10], [20, 60]], titulo: 'Ñoquetti y la valija que no es de él', linea: ['Gladys', '(por la radio) ¡Esa valija dice "RUTA 12, ETAPA 14"! Seguí, que falta.'] },
        { who: 'Chiquito Mbareté', at: 'plaza_italia', ronda: [[-70, 20], [40, 70], [60, -20]], titulo: 'Chiquito vende el asfalto por bolsa', linea: ['Gladys', '(por la radio) ¡Vende el asfalto suelto, como el chipá! Uno más.'] },
        { who: 'Ministro Sobreprecio', at: 'plaza_vera', ronda: [[60, 0], [60, 60], [-30, 40]], titulo: 'El Asesor, el plano y el hoyo 18', linea: ['Gladys', '(por la radio) Ese plano no es de una ruta. ¡Es una cancha de golf!'] },
      ], hint: 'SACALES UNA FOTO: ACERCATE POR LA ESPALDA Y QUEDATE QUIETO', enojos: ['¿Quién anda ahí? ¿Es de prensa?', '¡Sin fotos! ¡Tengo fueros! ¿Tengo fueros?', '¿Vos no sos el del remís?'] },
      { type: 'talk', lines: [
        { who: 'Ministro Sobreprecio', text: '¡Un fotógrafo! ¡Agárrenlo! ¡Digan que robó... algo! ¡Una plaza!' },
      ] },
      { type: 'escape', stars: 2, auto: 'sedan', hint: 'PERDÉ A LA POLICÍA CON LAS FOTOS ENCIMA' },
      { type: 'goto', at: 'patagonia', mode: 'any', r: 16, hint: 'LLEVALE LAS FOTOS A YANINA (CERVEZA PATAGONIA)' },
      { type: 'talk', lines: [
        { who: 'Yanina (moza)', text: 'Dámelas. Mi prima arma la tapa de El Chamigo. Con esto les alcanza hasta marzo.' },
        { who: 'Yanina (moza)', text: 'Mirá el plano: "HOYO 18. NO EXCAVAR". ¿Quién le pone "no excavar" a una cancha de golf?' },
        { who: 'Vos', text: 'El que sabe que hay algo abajo.' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm13_proximamente', n: 13, title: 'Próximamente', figurita: LOOK.inge,
    tagline: 'Cinco carteles de obra, cero obras. El Inge te presta un camión y mira para otro lado.',
    giver: { name: 'El Inge', at: [-27.47040, -58.85030], look: LOOK.inge },
    unlock: ['m12_fotos'], reward: { money: 6500 }, par: 480, extra: { t: 'TERMINÁS CON EL CAMIÓN', f: r => r.stats.camion },
    diario: { titulo: 'CAEN CINCO CARTELES Y APARECE LA PLATA', bajada: 'Adentro de los "PRÓXIMAMENTE" había billetes. "Es aislante térmico", explicó un vocero que ya no atiende.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'El Inge', text: '¿Sabés cuántas obras inauguró este hombre? Cero. ¿Y cuántos carteles puso? Yo te muestro la planilla.' },
        { who: 'El Inge', text: 'Los hice pesar. Un cartel así pesa cuarenta kilos. Estos pesan trescientos. ¿Qué tienen adentro?' },
        { who: 'Vos', text: '¿Me estás pidiendo que rompa carteles?' },
        { who: 'El Inge', text: 'Yo te estoy prestando un camión sin frenos. Lo que pase, pasa. Tomá velocidad, por seguridad.' },
      ] },
      { type: 'vehicle', kind: 'camion', at: 'trabajo_playon', hint: 'SUBÍ AL CAMIÓN' },
      { type: 'romper', plata: true, time: 420, hint: 'TOMÁ ENVIÓN Y LLEVATE PUESTOS LOS 5 CARTELES', onFail: 'Se hizo de noche y los carteles siguen prometiendo.',
        carteles: [
          { at: [-27.47391, -58.84999], texto: 'PRÓXIMAMENTE', sub: 'TREN BALA A SAN LUIS DEL PALMAR', linea: ['El Inge', '(por la radio) ¡Billetes! ¡Llueven billetes! ¡Era el tren bala!'] },
          { at: 'mercado', texto: 'PRÓXIMAMENTE', sub: 'SUBTE LÍNEA Ñ', linea: ['El Inge', '(por la radio) Ese subte lo licitaron tres veces. La Ñ no la pagó nadie.'] },
          { at: [-27.48038, -58.82801], texto: 'PRÓXIMAMENTE', sub: 'PISTA DE ESQUÍ BARRIAL', linea: ['El Inge', '(por la radio) Esquí. En Corrientes. Cuarenta y dos grados.'] },
          { at: 'plaza_cabral', texto: 'PRÓXIMAMENTE', sub: 'PLAYA CON MAR', linea: ['El Inge', '(por la radio) El mar lo traían de a poco, decía el pliego.'] },
          { at: 'costanera_tucuman', texto: 'PRÓXIMAMENTE', sub: 'RUTA 12, ETAPA FINAL', linea: ['El Inge', '(por la radio) ¡Esa era la buena! ¡Ahí adentro está la ruta entera!'] },
        ] },
      { type: 'marca', f: r => { r.stats.camion = !!(r.vehicle && !r.vehicle.wreck && Chipa.player.car === r.vehicle); } },
      { type: 'talk', lines: [
        { who: 'Chiquito Mbareté', text: '(por la radio) ¡Esos carteles tenían mis ahorros! ¡Y los de mi primo! ¡MUCHACHOS!' },
      ] },
      { type: 'acoso', at: 'trabajo_playon', n: 2, total: 5, aguante: 60, who: 'Chiquito Mbareté', nombre: 'LOS DE CHIQUITO', destino: 'Playón del laburo', hint: 'VOLVÉ AL PLAYÓN CON LA PATOTA ENCIMA',
        frases: ['¡Ese cartel era patrimonio!', '¡Me debés un tren bala!', '¡Pará, que tengo auto nuevo!'] },
      { type: 'talk', lines: [
        { who: 'El Inge', text: 'Conté lo que cayó en la caja del camión. Con esto se terminaba la 12. Dos veces. Con banquina.' },
        { who: 'El Inge', text: 'La repartimos entre las escuelas del barrio, sin cartel. Y vos andate a Santa Ana antes que ellos.' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm14_la12', n: 14, title: 'La 12', figurita: LOOK.cata,
    tagline: 'A Santa Ana por la mano sin terminar: pozos, choques y Ña Cata con el badajo adentro del chipá.',
    giver: { name: 'Ña Cata', at: 'salida_12', look: LOOK.cata },
    unlock: ['m13_proximamente'], reward: { money: 8000 }, par: 560, extra: { t: 'CARGA ARRIBA DEL 60%', f: r => (r.stats.carga || 0) >= 60 },
    diario: { titulo: 'UN AUTO CRUZÓ LA 12 ENTERO: INVESTIGAN SI ES MILAGRO', bajada: 'Ingenieros, curas y gomeros analizan el caso. Los gomeros están preocupados.' },
    steps: [
      { type: 'cine', tomas: [
        { at: 'ruta12_obra', zoom: 0.75, tilt: 58, giro: -15, secs: 5, a: { zoom: 0.95, giro: 0 }, text: 'Ruta Nacional 12. En el mapa parece una autopista.' },
        { at: 'ruta12_medio', zoom: 1.5, tilt: 52, giro: 20, secs: 4.5, a: { zoom: 1.2, giro: 0 }, text: 'De un lado, la ruta. Del otro, lo que quedó de la promesa.', golpe: 1.2 },
      ] },
      { type: 'talk', lines: [
        { who: 'Ña Cata', text: 'Mitaí, escuchame bien. La mano buena está cortada: "preparativos para la inauguración". Hace años que la preparan.' },
        { who: 'Ña Cata', text: 'Así que vamos por la otra. La que no terminaron. Tiene pozos con nombre y apellido.' },
        { who: 'Vos', text: '¿Y el badajo?' },
        { who: 'Ña Cata', text: 'Adentro del canasto, tapado con chipá. Trescientos. Si se me rompe uno, te lo descuento del cariño.' },
        { who: 'Ña Cata', text: 'Y ojo con los choques. Ahí el que no cayó en un pozo, chocó por esquivarlo.' },
      ] },
      { type: 'vehicle', kind: 'pickup', at: 'salida_12', color: '#c8282a', hint: 'SUBÍ A LA CHATA DE ÑA CATA' },
      { type: 'ruta12', who: 'Ña Cata', carga: 'CHIPÁ', destino: 'Fin de la obra', bonus: 12, gomeria: ['El gomero', '¡Pará, pará! Te cambio las cuatro andando. Acá abajo de un árbol facturo más que la ruta.'], hint: 'ESQUIVÁ LOS POZOS Y LOS CHOQUES. DESPACIO DUELE MENOS', hintEntrada: 'METETE POR EL LADO SIN TERMINAR DE LA RUTA 12',
        frases: ['¡Mi columna! ¡La única que tengo!', '¡Ese pozo lo conozco! ¡Cumple años en mayo!', '¡Seis chipás! ¡Seis!', '¿Vos manejás o estás buscando petróleo?', '¡Ay, Itatí querida!', '¡Eso no era un pozo, era un sótano!'],
        hitos: [[0.12, 'Ña Cata', 'Mirá la mano de al lado, lisita. Con moño y todo. Esperando un corte de cinta.'], [0.34, 'Ña Cata', 'Allá chocó mi sobrino. Y ahí. Y ahí también. Es distraído.'], [0.55, 'La radio', 'Atención, Ruta 12: demoras por obra, por falta de obra y por tres vacas.'], [0.76, 'Ña Cata', 'Falta poco. Si llegamos enteros, te enseño la receta. Media receta.']],
        onRoto: 'Se hizo chipá rallado. Ña Cata no te habla. Lo cual es peor.', onFail: 'Llegó la noche en la 12. De noche los pozos se mudan.' },
      { type: 'talk', lines: [
        { who: 'Ña Cata', text: '¡Pasamos! ¡Pasamos la 12! Bajá el vidrio, mitaí, que quiero gritar.' },
        { who: 'Chiquito Mbareté', text: '(por la radio) Linda maniobra, chofer. Lástima que el pueblo queda más adelante. Y nosotros en el medio.' },
      ] },
      { type: 'viaje', desde: 'ruta12_fin', at: 'santa_ana', antes: 2600, text: 'Diez kilómetros de campo, dos mates lavados y media receta después…' },
      { type: 'acoso', at: 'santa_ana', n: 2, total: 5, aguante: 55, vmax: 205, who: 'Patota', nombre: 'PATOTA', destino: 'Santa Ana', r: 22, hint: 'LLEGÁ A SANTA ANA',
        frases: ['¡Dame el canasto!', '¡Tiene el badajo la vieja!', '¡No le tires chipá, que engancha!'], onFail: 'Se quedaron con el badajo a cinco minutos de Santa Ana.' },
      { type: 'cine', tomas: [{ at: 'santa_ana', zoom: 0.8, tilt: 56, giro: 30, secs: 5.5, a: { zoom: 1.15, giro: 5 }, titulo: 'Santa Ana', arriba: 'DE LOS GUÁCARAS', sub: 'Pueblo de siesta, talleres y secretos' }] },
      { type: 'talk', lines: [
        { who: 'Ramona', text: 'Bienvenidos. Soy Ramona, cuido la capilla. Hace treinta años que espero a alguien que venga con la lengua de la campana.' },
        { who: 'Ña Cata', text: 'Acá está. Un poco enharinada.' },
        { who: 'Ramona', text: 'Descansen. Mañana subimos al campanario. Y traiga coraje, joven: allá arriba las campanas hacen preguntas.' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm15_santa_ana', n: 15, title: 'La voz de Santa Ana', figurita: LOOK.ramona,
    tagline: 'El campanario del pueblo guarda la melodía del fraile. Hay que tocarla de memoria.',
    giver: { name: 'Ramona', at: 'santa_ana', look: LOOK.ramona },
    unlock: ['m14_la12'], reward: { money: 8500 }, par: 480, extra: { t: 'MELODÍA SIN ERRORES', f: r => r.stats.escena_campanario >= 1 },
    diario: { titulo: 'SANTA ANA TOCÓ LA MELODÍA QUE NADIE RECORDABA', bajada: 'A las cinco de la tarde sonaron cuatro campanas y se despertó un pueblo entero de la siesta. Se analizan represalias.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'Ramona', text: 'La campana grande no está acá, mijo. Estuvo. Pero dejó escrito cómo encontrarla.' },
        { who: 'Ramona', text: 'Cuando Fray Benicio se fue, repartió las estrofas entre cuatro familias. Una estampita cada una.' },
        { who: 'Ramona', text: 'Juntalas por el pueblo. A pie, que a esta hora si pasás en auto te tiran con la ojota.' },
      ] },
      { type: 'collect', mode: 'foot', icon: 'papel', time: 300, label: 'Estampitas', hint: 'JUNTÁ LAS 4 ESTAMPITAS POR SANTA ANA, A PIE', onFail: 'Terminó la siesta y las familias salieron a tomar mate. Mañana.',
        items: [
          { at: 'santa_ana', dx: 190, dy: -60, label: 'LA CRUZ (LOS TALLERISTAS)' }, { at: 'santa_ana', dx: -170, dy: -150, label: 'EL AGUA (LA DE LA HUERTA)' },
          { at: 'santa_ana', dx: -210, dy: 130, label: 'EL ÁRBOL (EL CARPINTERO)' }, { at: 'santa_ana', dx: 130, dy: 190, label: 'EL SOL (LA PANADERA)' },
        ] },
      { type: 'goto', at: 'santa_ana', mode: 'foot', r: 9, hint: 'VOLVÉ CON RAMONA' },
      { type: 'scene', id: 'campanario', hint: 'REPETÍ LA MELODÍA DEL FRAILE', opts: {
        dificultad: 5, titulo: 'El campanario de Santa Ana', intro: 'Escalera de quebracho, nidos de lechuza y cuatro campanas que hace un siglo no tocan juntas.',
        objetivo: 'Escuchá la melodía y repetila tirando de las sogas en orden.', npc: { name: 'Ramona', look: LOOK.ramona },
        textoGana: 'La pared del campanario se abre como un libro. Adentro, la letra de Fray Benicio.', textoPierde: 'Ramona se tapa los oídos: "Eso fue una cumbia, mijo. Linda, pero no era".' } },
      { type: 'talk', lines: [
        { who: 'Ramona', text: '"La voz duerme en el campo de los Guácaras, bajo la loma redonda, donde el sol se pone parejo".' },
        { who: 'Vos', text: '¿Una loma redonda? ¿Con pastito corto y una banderita?' },
        { who: 'Ramona', text: 'Ahí hicieron el golf. ¡Dios mío, le pusieron el hoyo 18 encima!' },
        { who: 'Ña Cata', text: 'Y el socio número uno es... no me digan. Sí. El Asesor de Emergencia Vial.' },
      ] },
      { type: 'acoso', n: 2, total: 3, mode: 'any', aguante: 45, who: 'Patota', nombre: 'PATOTA', hint: 'ECHÁ A LA PATOTA DE SANTA ANA: HACELOS CHOCAR', frases: ['¡Hablen, qué decía la pared!', '¡Este pueblo es un expediente!'] },
      { type: 'talk', lines: [{ who: 'Ramona', text: 'Se fueron. Todo el pueblo estaba mirando por la ventana. Acá no se duerme la siesta: se vigila.' }] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm16_hoyo18', n: 16, title: 'Hoyo 18', figurita: LOOK.noquetti,
    tagline: 'Ñoquetti te juega el derecho a excavar. Tres hoyos de golf y una campana abajo del último.',
    giver: { name: 'Lic. Ñoquetti', at: 'golf_club', look: LOOK.noquetti },
    unlock: ['m15_santa_ana'], reward: { money: 9000 }, par: 600, extra: { t: 'GANARLE POR 2 O MÁS', f: r => r.stats.golf && r.stats.golf[1] - r.stats.golf[0] >= 2 },
    diario: { titulo: 'HOYO EN UNO: ENCUENTRAN UNA CAMPANA DE 400 KILOS', bajada: 'Estaba abajo del 18. El club pidió que se la cuente como obstáculo artificial móvil.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'Lic. Ñoquetti', text: 'El del remís. ¿Trajo palos? Acá sin palos no se entra. Y con palos, tampoco: es para socios.' },
        { who: 'Vos', text: 'Le juego. Si gano, cavo un pozo donde yo quiera.' },
        { who: 'Lic. Ñoquetti', text: '¿Otro pozo? Jajá. Soy Asesor Vial, los pozos son mi especialidad. Acepto. Si pierde, me lava la valija.' },
      ] },
      { type: 'golf', hint: 'GANALE AL GOLF A ÑOQUETTI', opts: { hoyos: [16, 17, 18], rival: { name: 'Lic. Ñoquetti', nombre: 'Lic. Ñoquetti', look: LOOK.noquetti }, dificultad: 3, titulo: 'Hoyo 18', intro: 'Tres hoyos contra Ñoquetti. Cuenta los golpes como cuenta los gastos: a su favor.' }, onFail: 'Ñoquetti anotó 3 donde hubo 7. Pedí la revancha.' },
      { type: 'cine', tomas: [{ at: 'golf_club', zoom: 1.6, tilt: 52, giro: 20, secs: 5, a: { zoom: 1.1 }, golpe: 1, text: 'Dos paladas, un "clang" y ciento sesenta años de silencio. La campana estaba ahí.' }] },
      { type: 'talk', lines: [
        { who: 'Vos', text: 'Tiene una inscripción adentro. "Esta costa, estos campos y este río son de todos. Quien los cerque, oiga esta voz".' },
        { who: 'Lic. Ñoquetti', text: 'Eso es... una escritura. ¡Una escritura pública! ¡Todo el barrio cerrado está arriba de lo de todos!' },
        { who: 'Ministro Sobreprecio', text: '(por el altavoz del club) ¡Muchachos! ¡Al camión! ¡Al aeropuerto! ¡Esa campana sale hoy del país!' },
      ] },
      { type: 'chase', goal: 'follow', time: 200, maxDist: 120, auto: 'sedan', target: { kind: 'camion', name: 'El camión con la campana', color: '#3a4a6a', from: 'golf_club', to: 'aeropuerto' }, hint: 'SEGUÍ AL CAMIÓN DE LA CAMPANA HASTA EL AEROPUERTO', onFail: 'Perdiste al camión. Se fue como la plata: sin dejar recibo.' },
      { type: 'talk', lines: [{ who: 'Vos', text: 'La subieron a un avión de línea. Necesito a alguien que vuele. Y que no pregunte mucho.' }] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm17_carga_aerea', n: 17, title: 'Carga aérea', figurita: LOOK.baliza,
    tagline: 'Una avioneta con más parches que motor, siete aros en el cielo y un salto sobre la Costanera.',
    giver: { name: 'Comandante Baliza', at: 'aeropuerto', look: LOOK.baliza },
    unlock: ['m16_hoyo18'], reward: { money: 10000 }, par: 420, extra: { t: 'LLEGAR EN PARACAÍDAS', f: r => r.stats.salto },
    diario: { titulo: 'LLUEVE UNA CAMPANA SOBRE LA COSTANERA', bajada: 'Un avión soltó peso para poder subir. El Servicio Meteorológico aclaró que no estaba en el pronóstico.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'Comandante Baliza', text: 'Comandante Baliza, a sus órdenes. Cuarenta años de vuelo. Aterrizajes, no tantos.' },
        { who: 'Vos', text: 'Hay que alcanzar un avión que lleva una campana.' },
        { who: 'Comandante Baliza', text: 'Con una campana de cuatrocientos kilos no levanta. Va a dar vueltas arriba de la ciudad hasta que la suelte.' },
        { who: 'Comandante Baliza', text: 'Lleve mi avioneta. ESPACIO sube, SHIFT baja. Yo le marco los aros desde la torre. Y el paracaídas lo cosió mi mamá.' },
      ] },
      { type: 'vuelo', kind: 'avion', time: 400, hint: 'SEGUÍ LOS AROS QUE MARCA LA TORRE', onFail: 'El avión se perdió atrás de una nube con forma de funcionario.',
        aros: [
          { at: 'corsodromo', alto: 0.3, linea: ['Comandante Baliza', '(por la radio) ¡Está volando! Yo tampoco lo esperaba. Suba, suba.'] },
          { at: 'shopping_c', alto: 0.55, linea: ['Comandante Baliza', '(por la radio) Ahí lo veo. Va pesado. Se le cae la cola, como a mi tía.'] },
          { at: 'regatas', alto: 0.92, hint: 'TECHO: SUBÍ TODO LO QUE DÉ', linea: ['Ministro Sobreprecio', '(por la radio) ¿Quién autorizó esa avioneta? ¡Yo no firmé el cielo!'] },
          { at: 'subida_puente', alto: 0.45, hint: 'PICÁ: PASÁ BAJO, CERCA DEL PUENTE', linea: ['Comandante Baliza', '(por la radio) ¡La van a tirar! ¡Largan lastre! ¡Va la campana!'] },
          { at: 'patagonia', alto: 0.7, linea: ['Comandante Baliza', '(por la radio) ¡Cayó en el río, frente a la Costanera! ¡Salte, que la avioneta vuelve sola! Creo.'] },
        ], salto: { at: 'costanera_pelle', r: 42, hint: 'SOBREVOLÁ LA COSTANERA Y SALTÁ (ENTER)', hintAire: 'LLEVÁ EL PARACAÍDAS HASTA LA COSTANERA', hintPie: 'LLEGÁ A LA COSTANERA Y PELLEGRINI' } },
      { type: 'talk', lines: [
        { who: 'Rulo', text: '¡Ndeee! ¡Caíste del cielo! Literal. ¿Vos viste lo que cayó antes? ¡Una campana, chamigo! ¡Hizo una ola que me mojó el tereré!' },
        { who: 'Vos', text: '¿Dónde está?' },
        { who: 'Rulo', text: 'La pescaron. Un crucero con vidrios negros. Van para arriba. Yo tengo el muelle y vos tenés el apuro.' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm18_rio_revuelto', n: 18, title: 'Río revuelto', figurita: LOOK.rulo,
    tagline: 'El crucero del Ministro escapa por el Paraná. Pegate, que Rulo salta.',
    giver: { name: 'Rulo', at: [-27.461487, -58.838133], look: LOOK.rulo },
    unlock: ['m17_carga_aerea'], reward: { money: 11000 }, par: 330, extra: { t: 'SIN COMERTE UN TAMBOR', f: r => !r.stats.tambores },
    diario: { titulo: 'COLECTIVERO ABORDA UN CRUCERO: "NO TENÍA CAMBIO"', bajada: 'Rulo saltó de una lancha en movimiento y redujo a la tripulación preguntándoles si iban para el fondo.' },
    steps: [
      { type: 'talk', lines: [
        { who: 'Rulo', text: 'El plan es así: vos manejás la lancha, te pegás al crucero, y yo salto.' },
        { who: 'Vos', text: '¿Vos saltaste alguna vez de una lancha?' },
        { who: 'Rulo', text: 'Salté de la 108 en movimiento. Es lo mismo pero con dorados. ¡Dale, que se van!' },
      ] },
      { type: 'rio', kind: 'crucero', color: '#22242c', nombre: 'El crucero del Ministro', pegado: 10, time: 300, por: ['costanera_tucuman', 'tacuara', 'isla', 'regatas'], who: 'Chiquito Mbareté', hint: 'PEGATE AL CRUCERO PARA QUE RULO SALTE', barra: 'RULO MIDE EL SALTO… ¡AGUANTALA PEGADA!',
        sale: ['Rulo', '¡Ahí va! ¡El de los vidrios negros! ¡Dale gas!'], frases: ['¡Tirales los tambores!', '¡No sé nadar! ¡No me hagan olas!', '¡Este barco es de la provincia! ¡Bah, mío!'], onFail: 'El crucero se metió entre las islas. Los dorados tampoco vieron nada.' },
      { type: 'talk', lines: [
        { who: 'Rulo', text: '¡SAPUCAAAY! ¡Estoy arriba! ¡Permiso, señores, corriéndose al fondo que hay lugar!' },
        { who: 'Chiquito Mbareté', text: 'Basta. Yo me bajo. Me deben ocho meses, el tren bala y la dignidad.' },
        { who: 'Vos', text: '¿Y la campana, Chiquito?' },
        { who: 'Chiquito Mbareté', text: 'Llevatela. Mi abuela era de Santa Ana. Si se entera de esto, me mata. Y está muerta.' },
        { who: 'Chiquito Mbareté', text: 'Pero cuidado: tiene un juez, tres abogados y cuatro patrulleros esperando en cada esquina. En la ciudad no la escondés.' },
      ] },
      { type: 'goto', at: 'puerto', mode: 'any', r: 34, hint: 'VOLVÉ AL PUERTO CON LA CAMPANA' },
      { type: 'talk', lines: [
        { who: 'Rulo', text: '¿Dónde se esconde una campana dorada de un metro y medio?' },
        { who: 'Vos', text: 'Donde haya cosas más grandes y más doradas.' },
        { who: 'Rulo', text: '...¡EL CORSO!' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm19_corso', n: 19, title: 'El último corso', figurita: LOOK.itati,
    tagline: 'La campana desfila arriba de una carroza. Bailá, que mientras te miren a vos no la miran a ella.',
    giver: { name: 'Itatí', at: 'corsodromo', look: LOOK.itati },
    unlock: ['m18_rio_revuelto'], reward: { money: 12000 }, par: 420, extra: { t: 'PÚBLICO ARRIBA DEL 80%', f: r => r.stats.baile >= 0.8 },
    diario: { titulo: 'EL CORSO LO CONTÓ TODO EN PANTALLA GIGANTE', bajada: 'Entre comparsa y comparsa pasaron las fotos, el plano y la valija. El jurado le dio un diez a la valija.' },
    steps: [
      { type: 'cine', hora: 20.7, tomas: [
        { at: 'corsodromo', zoom: 0.7, tilt: 58, giro: -25, secs: 5, a: { zoom: 1, giro: 0 }, text: 'Última noche de corsos. Adentro de la carroza más grande viaja la campana.' } ] },
      { type: 'talk', lines: [
        { who: 'Itatí', text: 'Vos debés ser el del paracaídas. Soy Itatí, reina, pasista y contadora pública.' },
        { who: 'Itatí', text: 'La campana ya está arriba, forrada en lentejuelas. Falta que nadie mire la carroza. Y para eso hay que bailar bien.' },
        { who: 'Vos', text: 'Yo tengo dos pies izquierdos.' },
        { who: 'Itatí', text: 'Entonces nunca vas a errar con el izquierdo. Flechas al ritmo, sonrisa y pecho afuera. ¡A la pista!' },
      ] },
      { type: 'corso', pide: 0.55, hint: 'BAILÁ CON LA COMPARSA: FLECHAS AL RITMO' },
      { type: 'cine', hora: 21, tomas: [
        { at: 'corsodromo', zoom: 1.5, tilt: 54, giro: 30, secs: 4.6, a: { zoom: 1.2, giro: 10 }, golpe: 0.8, text: 'Yanina enchufa el celular a la pantalla gigante. Aparece Ñoquetti. Aparece la valija. La tribuna se para.' } ] },
      { type: 'talk', lines: [
        { who: 'Ministro Sobreprecio', text: '¡Apaguen eso! ¡Es inteligencia artificial! ¡Es carnaval artificial! ¡Policía! ¡Se robaron una carroza!' },
        { who: 'Itatí', text: '¡Subite a un auto y sacalos de acá! ¡Nosotros llevamos la campana a la Catedral por la otra calle!' },
      ] },
      { type: 'escape', stars: 4, auto: 'sport', ventaja: 8, hint: 'LLEVATE A TODA LA POLICÍA Y PERDELA (4 ESTRELLAS)' },
      { type: 'talk', lines: [
        { who: 'Itatí', text: '(por teléfono) ¡Llegamos! Está en la Catedral. Pero falta la escritura original, el papel firmado. Sin eso la campana es una linda campana.' },
        { who: 'Vos', text: '¿Quién la tiene?' },
        { who: 'Itatí', text: '(por teléfono) El Ministro. Y tiene las valijas hechas. Dice que se va "de comisión" al Chaco.' },
      ] },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'm20_sapucay', n: 20, title: 'Sapucay', figurita: LOOK.ministro,
    tagline: 'El Ministro cruza el puente con la escritura. Traela de vuelta y que la campana hable.',
    giver: { name: 'Ña Cata', at: [-27.46343, -58.83963], look: LOOK.cata },
    unlock: ['m19_corso'], reward: { money: 20000 }, par: 420, extra: { t: 'NI UNA CAMPANADA EN FALSO', f: r => !r.stats.campanaMal },
    diario: f => ({ titulo: '¡SAPUCAY! LA CAMPANA HABLÓ Y LA OYERON HASTA EN EL CHACO', bajada: f.honesto ? 'Siete toques, una ciudad en la calle y un remisero que, según consta en actas, nunca se quedó con un vuelto.' : 'Siete toques y una ciudad en la calle. Del remisero dicen que tuvo un mal día en la cuarta misión y dieciséis buenos después.' }),
    steps: [
      { type: 'cine', hora: 6.4, tomas: [
        { at: 'casa_gobierno', zoom: 1.1, tilt: 54, giro: -20, secs: 4.4, a: { zoom: 1.5, giro: 0 }, text: 'Amanece. Por la puerta de atrás salen un traje, dos valijas y un papel de 1865.' },
        { at: 'subida_puente', zoom: 0.62, tilt: 58, giro: 25, secs: 5, a: { zoom: 0.8, giro: 5 }, titulo: 'Sapucay', arriba: 'MISIÓN FINAL', sub: 'Del otro lado del puente ya no hay jurisdicción' } ] },
      { type: 'talk', lines: [
        { who: 'Ña Cata', text: 'Mitaí. ¿Te acordás cuando me dijiste "más o menos" si sabías manejar?' },
        { who: 'Vos', text: 'Me acuerdo.' },
        { who: 'Ña Cata', text: 'Bueno. Hoy no hay más o menos. Se lleva la escritura al Chaco. Agarrá lo que quieras y traé ese papel.' },
      ] },
      { type: 'chase', goal: 'follow', auto: 'sport', maxDist: 150, grace: 9, speed: 82, target: { kind: 'suv', name: 'El Ministro', color: '#1a1a22', from: 'casa_gobierno', to: 'subida_puente' }, hint: 'NO LO PIERDAS: VA PARA EL PUENTE', onFail: 'Cruzó y te saludó desde la otra orilla. Con el papel en la mano.' },
      ...(chaco ? [
        { type: 'viaje', desde: 'subida_puente', at: 'resistencia', antes: 3000, auto: 'sport', text: 'Cruzó el puente, cruzó el Chaco y no puso un solo guiño.' },
        { type: 'chase', goal: 'follow', maxDist: 150, grace: 9, speed: 96, target: { kind: 'suv', name: 'El Ministro', color: '#1a1a22', to: 'resistencia' }, hint: 'SEGUILO: YA SE VE LA ENTRADA A RESISTENCIA', onFail: 'Se perdió entre los camiones de Resistencia. Con el papel en la mano.' },
      ] : []),
      { type: 'cine', tomas: [
        { at: chaco ? 'resistencia' : 'subida_puente', zoom: 1.5, tilt: 52, giro: 15, secs: 3.4, a: { zoom: 1.9 }, golpe: 1.3, text: chaco ? 'La entrada a Resistencia. Un cartel enorme. Y un Ministro que nunca aprendió a frenar.' : 'Un cartel enorme en la subida al puente. Y un Ministro que nunca aprendió a frenar.' } ] },
      { type: 'talk', lines: [
        { who: 'Ministro Sobreprecio', text: '¿Quién... quién puso un cartel acá?' },
        { who: 'Vos', text: 'Dice "PRÓXIMAMENTE", Ministro. Lo mandó a poner usted.' },
        { who: 'Ministro Sobreprecio', text: '...Tome. Tome el papel. Yo quería inaugurar algo. Aunque sea una vez. Lo que fuera.' },
        { who: 'Vos', text: 'Venga entonces. Va a ver una inauguración de verdad. De las que no llevan cartel.' },
      ] },
      ...(chaco ? [{ type: 'viaje', desde: 'resistencia', at: 'catedral', antes: 1700, auto: 'sport', text: 'El puente otra vez, ahora con el sol de frente y la escritura en la guantera.' }] : []),
      { type: 'goto', at: 'catedral', mode: 'any', r: 22, time: 170, hint: 'LLEVÁ LA ESCRITURA A LA CATEDRAL', onFail: 'Llegaste tarde y la ciudad se fue a dormir la siesta. La siesta no se negocia.' },
      { type: 'talk', lines: [
        { who: 'Profe Galarza', text: 'La firma coincide. La letra coincide. Joven, esto es lo de todos, por escrito.' },
        { who: 'Ramona', text: 'La colgamos con el badajo nuevo. Bueno, el viejo. Falta quien la toque.' },
        { who: 'Ña Cata', text: 'El que la trajo. Siete toques, mitaí. Uno por cada corriente.' },
      ] },
      { type: 'campana', veces: 7, voces: [['Tadeo', '¡Uno! ¡Se escucha en Huracán!'], ['Gladys', '¡Dos! ¡Pararon los camiones para oírla!'], ['El Inge', '¡Tres! ¡Y sin saltar la térmica!'], ['Ramona', '¡Cuatro! ¡Se despertó Santa Ana!'], ['Rulo', '¡Cinco! ¡La 108 frenó sola!'], ['Don Abundio', '¡Seis! El Gauchito se sacó el sombrero.'], ['Ña Cata', '¡Siete! ¡SIETE, MITAÍ!']] },
      { type: 'cine', tomas: [
        { at: 'catedral', zoom: 1.4, tilt: 52, giro: 20, secs: 4.6, a: { zoom: 0.9 }, text: 'Salió gente de todas las casas. Nadie había convocado a nadie.' },
        { at: 'higuera', zoom: 1.3, tilt: 52, giro: -20, secs: 4.4, a: { zoom: 1 }, text: 'La Higuera sigue ahí. Alguien le colgó una cinta roja.' },
        { at: 'ruta12_medio', zoom: 1.1, tilt: 54, giro: 0, secs: 4.6, a: { zoom: 0.8 }, text: 'Y en la 12, un lunes cualquiera, apareció una máquina. Sin cartel.' } ] },
      { type: 'cond', flag: 'honesto', then: 'limpio', else: 'zafado' },
      { type: 'talk', label: 'limpio', lines: [
        { who: 'Profe Galarza', text: 'Aquella bolsa de basura en Camba Cuá pudo terminar de otra forma. Usted eligió bien cuando no lo miraba nadie.' } ] },
      { type: 'jump', to: 'cierre' },
      { type: 'talk', label: 'zafado', lines: [
        { who: 'Gladys', text: 'Una vez vendiste unos papeles, chamigo. Y después cruzaste la 12, el cielo y el río para arreglarlo. Estamos a mano.' } ] },
      { type: 'cond', label: 'cierre', flag: 'truco_limpio', then: 'tramposo', else: 'final' },
      { type: 'talk', label: 'tramposo', lines: [
        { who: 'Lic. Ñoquetti', text: 'Yo vengo a pedirle una revancha. Al truco. Limpio, como jugó usted. Es la primera vez que alguien me gana sin trampa y no pude dormir.' } ] },
      { type: 'cond', label: 'final', flag: 'tabaco_pombero', then: 'silbido', else: 'fin2' },
      { type: 'talk', label: 'silbido', lines: [
        { who: 'Don Eulogio', text: 'Escuchen... ¿oyeron ese silbido? Viene de abajo. Está contento. Alguien le dejó tabaco.' } ] },
      { type: 'talk', label: 'fin2', lines: [
        { who: 'Ña Cata', text: 'Bueno. Se terminó. ¿Y ahora qué vas a hacer?' },
        { who: 'Vos', text: 'Y... más o menos lo mismo.' },
        { who: 'Ña Cata', text: 'Más o menos es sí. Subí al remís, mitaí. Tengo un viaje cortito.' },
        { who: 'Todos', text: '¡SAPUCAAAAAAAAY!' },
      ] },
      { type: 'cine', tomas: [{ at: 'costanera_pelle', zoom: 0.62, tilt: 58, giro: 10, secs: 8, a: { dx: 320, zoom: 0.72, giro: -10 }, titulo: 'FIN', arriba: 'CHIPA CITY', sub: 'Lo de todos es de todos. Gracias por jugar.' }] },
    ],
  });
}
