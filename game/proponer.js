// CHIPA CITY — proponer un lugar nuevo: abre el formulario de Google con el punto donde está parado el jugador ya cargado.
// LINK es el enlace prellenado que da tools/formulario_lugares.gs, con UBICACION donde va el punto. Vacío: no aparece en el menú.
(function () {
  'use strict';
  const LINK = '';
  window.PROPONER = {
    link: LINK,
    get activo() { return /^https:\/\/docs\.google\.com\/forms\/.*UBICACION/.test(this.link); },
    punto() {
      const C = window.Chipa, p = C.player.bus || C.player.car || C.player, ll = C.px2ll(p.x, p.y).map(v => v.toFixed(5)).join(',');
      return { calle: C.streetName(p.x, p.y), ll };
    },
    url() { const { calle, ll } = this.punto(); return this.link.replace('UBICACION', encodeURIComponent((calle ? 'Cerca de ' + calle + ' · ' : '') + 'https://www.google.com/maps?q=' + ll)); },
    abrir() { window.open(this.url(), '_blank', 'noopener'); },
  };
})();
