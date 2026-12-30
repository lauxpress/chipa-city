// CHIPA CITY — la puerta del Casino del Centenario. El edificio y el lugar de la puerta son de centenario.js, que deja
// window.ChipaCentenario = { casino: [[tx, ty], ...] } en tiles; el salón es la escena scenes/casino_centenario.js.
addEventListener('load', () => {
  'use strict';
  const C = window.Chipa; if (!C || !C.casino) return; const TS = 12, P = window.ChipaCentenario && window.ChipaCentenario.casino || [[7381.5, 3032.5]]; // de respaldo: bajo la marquesina
  C.casino.PUERTAS_CENTENARIO = P.map(q => [q[0] * TS, q[1] * TS]);
  C.casino.playCentenario = C.casino.abrir({ id: 'casino_centenario', nombre: 'Casino del Centenario', aviso: 'ENTER: ENTRAR AL CASINO DEL CENTENARIO', desc: 'show de comparsas, yacarés y mesas', puertas: C.casino.PUERTAS_CENTENARIO });
});
