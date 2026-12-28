// Crea en tu cuenta de Google el formulario para que los jugadores propongan lugares de Chipa City.
// Uso: script.google.com > Nuevo proyecto > pegar esto > Ejecutar. Al terminar, el registro muestra dos enlaces:
// uno para agregar a mano la pregunta de las fotos (Google no deja crearla desde un script) y otro para game/proponer.js.
function crearFormulario() {
  const f = FormApp.create('Chipa City: proponé un lugar');
  f.setDescription('¿Falta un lugar de Corrientes en Chipa City? Contanos cuál es, dónde queda y pasanos fotos para modelarlo.\n\n' +
    'Las fotos se usan solo como referencia: no se publican ni aparecen en el juego. Para subirlas, Google pide entrar con una cuenta, ' +
    'y quien hace el juego ve el nombre de esa cuenta junto a las fotos. ' +
    'No mandes fotos con personas o patentes en primer plano.');
  f.setConfirmationMessage('¡Gracias! Vamos a revisar tu propuesta. No todas llegan al juego, pero las miramos todas.');
  f.setAllowResponseEdits(false);
  f.addTextItem().setTitle('¿Qué lugar es?').setHelpText('Como lo llama la gente.').setRequired(true);
  f.addMultipleChoiceItem().setTitle('Tipo de lugar').setChoiceValues(['Plaza o parque', 'Edificio', 'Comercio', 'Club o cancha', 'Monumento', 'Otro']).setRequired(true);
  const donde = f.addTextItem().setTitle('¿Dónde queda?').setRequired(true)
    .setHelpText('Si venís del juego ya está cargado el punto donde estabas parado. Si el lugar es otro, borralo y escribí la dirección o la esquina.');
  f.addParagraphTextItem().setTitle('¿Qué no puede faltar?').setHelpText('Colores, cantidad de pisos, carteles, árboles: lo que lo hace reconocible.').setRequired(true);
  f.addTextItem().setTitle('Apodo para los créditos (opcional)').setHelpText('Si lo dejás vacío, la propuesta queda sin nombre en el juego.');
  f.addCheckboxItem().setTitle('Permiso').setChoiceValues(['Las fotos son mías o tengo permiso para usarlas como referencia.']).setRequired(true);
  const link = f.createResponse().withItemResponse(donde.createResponse('UBICACION')).toPrefilledUrl();
  console.log('1) Agregá la pregunta de las fotos acá: ' + f.getEditUrl());
  console.log('2) Pasale este enlace a Claude: ' + link);
}
