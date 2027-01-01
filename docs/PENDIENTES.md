# Cosas a cambiar (feedback del 9/11/2026, después de jugar la etapa 2)

Las capturas de referencia las mandó el usuario en el chat. Para lugares reales, usar las imágenes satelitales solo como
referencia para modelar a mano (no copiarlas).

## Bugs visuales y de mapa

1. **Rampa del Puente Belgrano con árboles encima.** Hay árboles 3D (lapachos, etc.) atravesando el tablero en la subida
   del puente. Hay que excluir la vegetación de la huella del puente, las rampas y el viaducto.
2. **Luminarias y sendas peatonales mal ubicadas** (3 de Abril, Costanera). Las calles se ven mucho mejor, pero:
   - los faroles amarillos de doble brazo del parterre aparecen sueltos, cruzados y a veces sobre la calzada; tienen que
     ir alineados en el centro del cantero, con los brazos perpendiculares a la avenida;
   - las sendas peatonales se pisan entre sí en los cruces (Costanera): una cebra por boca de calle, sin superponerse.
3. **IOSCor sigue mal.** El cuerpo que une todo es más grande que lo demás y tapa las torres. El podio tiene que ser bajo y
   las tres torres tienen que sobresalir.
4. **Castillo de La Unidad:** las torres/torreones tienen que estar pegados a la muralla, no flotando separados.
5. **Edificio con techo naranja sobre la arena de la plaza de juegos del Parque Mitre** (quedó de antes).

## Lugares a rehacer o agregar

6. **Escuela Nacional** (manzana Tucumán / Quintana / Costanera), en el triángulo Costanera–Tucumán–Pellegrini.
   - La planta tiene una forma que en la ciudad siempre se asoció a una escuadra y compás masónicos. Es un enigma conocido,
     así que hay que respetarla bien.
   - Techos de teja a dos aguas siguiendo los brazos. Lo que no es techo, por dentro, son patios internos.
   - Por fuera tiene playones con canchas de básquet.
   - Hoy en el juego hay una mole verde genérica (calle Tucumán).
7. **Punta San Sebastián** (Tucumán y Costanera): completar el paseo.
   - Muralla curva de piedra/ladrillo rojizo que sale al río, con escalones abajo.
   - Explanada con baranda blanca y faroles.
   - Pérgola de columnas blancas en la punta.
   - Árboles: una araucaria alta y pinos.
8. **Zona Patagonia / Usina** (costanera norte), con las referencias de la imagen satelital marcada:
   - (I) La estructura en el agua: el viejo muelle de descarga de gas de los barcos a la usina, una pasarela de hierro sobre
     pilotes. Se ve desde la terraza del Patagonia.
   - (II) Dónde está de verdad la Cervecería Patagonia: junto al muelle, con terraza sobre el río, guirnaldas de luces y
     deck de madera. Hoy está mal ubicada: en el juego es un galpón con sombrillas en el pasto.
   - (III) El restaurante legendario **"El Mirador"**.
   - (IV) El **Colegio Pío XI** (edificio de teja con claustro, patio con árboles, cancha).
   - (V) La **Usina eléctrica**: respetar esos edificios, más la estación transformadora abajo a la izquierda.
   - (VI) El gimnasio **VIVA FIT**. Más adelante va una misión ahí: hubo un caso de narco y corrupción ligado. Ojo, es un
     caso real: usar nombres inventados o ficcionalizar, sin acusar a personas reales.
9. **Puerto** (es parte de las misiones, tiene que estar bien):
   - (I) Terminal de colectivos: dársena con techo largo sobre la avenida, donde paran varias líneas. Agregar la parada a
     los recorridos de `data/colectivos.txt`.
   - (II) Edificio de una planta con locales gastronómicos en la azotea.
   - (III) Flotantes amarrados con un teatro y un local gastronómico, con lanchas alrededor y la guardería náutica al lado.
   - Hoy en el juego el puerto es un bloque blanco grande genérico.
10. **Crash Pool Bar** (Córdoba 1461): agregar el local y un **minijuego de pool**.
11. **Club de Regatas**: agregar un **minijuego de básquet** en una de sus dos canchas (la del estadio o la del playón junto
    al río), además de modelar la zona según la imagen (playa con sombrillas, piletas flotantes, guarderías de lanchas).

## Tráfico

12. **Siguen los choques en cadena y los atascos** (Costanera, cruce con parterre: decenas de autos amontonados en el
    cruce). Hace falta:
    - prioridad en los cruces (ceder el paso, semáforos que la IA respete);
    - que los autos frenen por el de adelante en el mismo carril;
    - despeje: si un auto queda trabado varios segundos fuera de pantalla, sacarlo o reubicarlo;
    - límite de densidad por zona.

## Funciones nuevas

13. **Minijuegos libres:** poder jugar los minijuegos (fútbol, truco, túnel, etc.) cuando uno quiere, no solo en las
    misiones. Por ejemplo desde un menú o entrando al lugar.
14. **Menú principal:** jugar, continuar, minijuegos, opciones y créditos.
15. **Guardar progreso:** hoy las misiones se guardan en `localStorage`. Sumar exportar e importar un `.json` (descargarlo
    en la PC y volver a cargarlo), así sirve online y entre navegadores.
16. **Login simple online** para saber cuántas personas jugaron.
    - Opciones: un nombre de jugador más un contador anónimo, o login con GitHub o Google mediante un servicio gratuito
      (Supabase o Firebase).
    - Decidir teniendo en cuenta que el sitio es estático (GitHub Pages) y la privacidad.

## Pendientes de antes

- DPEC o EPEC: confirmar el nombre de la camioneta de la misión 5 (en Corrientes la empresa es la DPEC).
- La ubicación del altar del Gauchito Gil es inventada (Maipú y Necochea). Moverlo si hay uno real conocido.
- ~~Afinar la dificultad de las escenas y los tiempos de las misiones.~~ Hecho: se jugaron las 10 misiones con un piloto automático por teclado. Falta que las pruebe gente.
- La cámara de la higuera atraviesa algunas paredes.
- Jugar todas las escenas a mano con el teclado.

## Gráficos v2 y vida de ciudad (rama `graficos-v2`, 15/11/2026)

Hecho:
- Cámara inclinada 31° mirando desde el sur (se ven las fachadas); lo que tapa al jugador se cala con un tramado.
- Sin pixelado: antialias 4x, texturas suavizadas, luz de mediodía más limpia.
- Casas: techo a cuatro aguas (teja) o a dos (chapa), terrazas con parapeto, fachadas en alta, toldos en los comercios.
- Autos, motos, colectivos, policía y gente en bloques 3D (un solo `InstancedMesh`).
- `vida.js`: reloj (un día = 24 min) con siesta y noche con faroles, 28 lugares con historia, 40 chipás de oro,
  vendedoras de chipá, changas libres (T: remís en auto, reparto en moto), vecinos que hablan, cuaderno (G).

Falta:
- Tipografía del HUD (sigue la pixelada) y botones táctiles para T y G.
- Ventanas encendidas de noche; los charcos de luz de los faroles casi no se notan.
- Los edificios emblemáticos (`landmarks.js`) siguen con sus texturas pixeladas.
- Las escenas 3D y el fútbol no se tocaron.
- Probar rendimiento en celular y jugar las 10 misiones con la cámara nueva.
- Revisar los textos de los lugares con alguien de Corrientes (los escribí con datos generales).

## Mejora general de jugabilidad (rama `mejoras-jugabilidad`, 12/2026)

Resuelto de las listas de arriba: 1 (árboles en la rampa), 2 (luminarias y sendas), 3 (IOSCor), 4 (torreones de La Unidad),
5 (edificio en los juegos), 12 (tráfico), 13 (minijuegos libres), 14 (menú), 15 (exportar / importar partida).

Cómo funciona ahora:
- **Choques:** `solidPx` usa la silueta real de cada edificio en un mapa de bits de 3 px (antes, la grilla de 2,25 m dejaba
  paredes invisibles). `wallContact` da la normal de la pared; `hitStreet` resuelve columnas (ceden) y árboles (no).
- **Alumbrado:** `buildPoles()` en game.js recorre la red vial; `POLES` es la lista única para dibujar, iluminar y chocar.
  La luz es una pasada aparte en render3d.js (`addLight`), mezclada con MAX para que nunca se queme.
- **Tráfico:** `lookAhead` (distancia al de adelante), `LIGHTS`/`lightState` (semáforos), `boxFree` (cruces sin semáforo),
  `tryDodge` (esquiva lo parado), `TRAP` (tramos que no se toman).
- **vida.js:** talleres, picadas, pasajeros visibles. **menu.js:** pausa, opciones, minijuegos, partida.

Puntos 6 a 11 y 16 (24/12/2026):
- **lugares.js** arma a mano la Escuela Nacional, Punta San Sebastián, la zona Usina, el Puerto, Regatas y el Crash: retoca
  tiles, saca y agrega edificios y dibuja lo que no entra en una ficha de landmarks.js. Coordenadas en tiles del mapa
  original; `MAPDATA.despl = [dx, dy]` corre todo junto si el mapa crece. `L.zonas` son polígonos que la Costanera no toca.
- **pool.js** y **basquet.js**: minijuegos; se entra desde el menú o en el lugar (íconos 8 y B del mapa).
- **contador.js**: contador anónimo (abacus.jasoncameron.dev), uno por navegador, solo en el sitio publicado.

Costanera, puente y emblemáticos (24/12/2026), calcados de las capturas satelitales de referencia:
- **costanera.js**: el trazado sale solo de la avenida y la orilla. Paseo alto embaldosado, balaustrada, muro en talud,
  escollera, escaleras cada unos 65 m, faroles, bancos y sombrillas. `L.defensas` suma muros con trazado propio.
- **puente.js**: dos marcos en A por torre, tensores en dos haces, viaducto de columnas dobles, defensas flotantes y luces.
- **landmarks.js**: `patios`, `cuerpos` (volúmenes sobre el techo), `portico`, `cupula`, `equipos` y `roof.tex`.
- **basquet.js**: escena nueva del playón junto a la marina. No lleva el puente, que desde ahí no se ve.

A confirmar:
- Crash Pool Bar: la altura sobre Córdoba salió por cálculo (1401 en y = 1057, 1499 en y = 1103); el frente ya sigue la foto de Lau.
- Fachadas de la Escuela Nacional, El Mirador, el Pío XI, el Crash y La Unidad: hechas con las fotos de Lau (25/12). Los carteles
  van reclinados para que se lean desde la cámara y sin marcas de terceros. En La Unidad, la torre va sobre Juan Col (no contra Don Bosco).

Falta: jugar las 10 misiones a mano, probar en un celular real, y la misión del gimnasio (caso real: ficcionalizar).

## Misiones que se encuentran y pool (24/12/2026)

Hecho: `secretas.js` y cuatro escenas (La fuga de La Unidad, El dorado, La Luz Mala, Gran Premio del Chango), más el caminante.
Pool: efecto (↑ ↓ o la bola del costado), bola en mano después de una falta y tres rivales en escalera.
En el celular los controles quedaban tapados por todas las escenas 3D; ahora se ven y cada escena puede elegir sus botones.

Falta: que el mapa llegue al cementerio y al Centenario para encontrar esas dos en la calle, y probar en un celular real.

## Plaza 25 de Mayo y Teatro Vera (26/12/2026)

Hecho en `plazas.js` con las 15 fotos de Lau. De paso: el altar del Gauchito Gil se ubicaba en el promedio de todas las banderas
del mapa, así que la de la Escuela Nacional lo corría; ahora solo cuenta las rojas.

A confirmar: el frente del Teatro Vera, la Casa de Gobierno y la Escuela Sarmiento miran al oeste o al este, y la cámara del juego
mira desde el sur, así que se ven de costado. La Legislatura está hecha solo con la toma aérea.

La Merced se rehízo el 28/12/2026 en `merced.js` con dos fotos de frente y la satelital de Lau. Por suposición, sin foto: los arcos que dan al patio,
el aljibe, la sacristía y el fondo. La puerta del convento está abierta para poder entrar al patio.

## Bajada del puente y Rotonda Poncho Verde (26/12/2026)

Sobre las fotos de Lau:
- **entradas.js** arma la rotonda (proa de piedra con el relieve, el fundador y la columna, cruz del escudo, gradas) y viste la
  bajada del puente: murales (dibujos propios), torres de luz, carteles verdes y la estatua del General Alvear en el cantero de
  la Costanera (es Alvear, no Belgrano). Se cuelga de `PLAZAS.ground` y `PLAZAS.build3d`, sin tocar el motor.
- El tránsito toma su altura de la calle por la que va (`EDGE_BRIDGE` en game.js), no del piso que tiene abajo. `PUENTE3D.pies` son las
  columnas del puente, dos por apoyo, y frenan solo a los que andan por abajo.
- **puente.js** y **rampas.js** dejan en `PUENTE3D.murales` los muros y columnas que se pintan. El puente va sobre columnas pintadas hasta
  la altura del Monumento Fundacional (`B.estribo`, 35 m antes del final del tablero); ahí empieza el muro con murales, que sigue por la curva.
- **fundacional.js**: el Monumento Fundacional del Paseo Iberá. Paso bajo nivel frente a La Unidad: los que entran al puente van por abajo y
  el retorno a la Costanera, por arriba (`hueco` y `cruce` en rampas.js; `otroNivel` en game.js mantiene a cada uno en su altura).
- **rampas.js** mantiene el puente elevado (22 px, unos 5,5 m) por la curva de Pedro Ferré y lo baja recién al llegar a la 3 de
  Abril. Son cinco "puentes" más en `MAPDATA.bridges` con `ramp` y `perfil` de alturas; el juego los usa para subir autos y peatones.
- Los faroles del puente van en el borde de afuera y su luz se dibuja en `puente.js`; las luces altas usan un plano que mira a la
  cámara (render3d.js), para que no se corten en línea recta.

## Centro: Junín, Poder Judicial y Museo de Arte Contemporáneo

Hecho en `centro.js` con las fotos de Lau. Falta: probarlo en un celular real, y ajustar la medianera oeste del museo y el fondo
del Poder Judicial si aparecen fotos de esos lados.

## Plazas Cabral, Libertad y de la Cruz (26/12/2026)

Hecho en `plazas_centro.js` con las 21 fotos de Lau: las tres plazas, la Catedral, la Escuela N° 1 Belgrano, la vieja Estación y el
templo de la Cruz de los Milagros. Los cuatro frentes miran al norte, hacia su plaza.

Plaza de la Cruz, corregida con la captura de Lau: el Dr. José Ramón Vidal va en el centro, el monumento a la Cruz del lado de
Belgrano, frente al templo, y la glorieta sobre Buenos Aires.

A confirmar con Lau:
- Plaza Cabral: en la toma aérea el jardín del este estaba en obra; se dibujó terminado, con césped y senderos.

## Girar la cámara (26/12/2026)

Hecho en `camara.js`, que mueve `cam.giro` (0 = mira desde el sur, crece en sentido horario) y `cam.tilt`. Arrastrar con el mouse o el dedo
gira e inclina; X / C giran; V o la brújula vuelven a la vista normal. Caminar, el joystick y el minimapa acompañan el giro.
- Lo que tenga que quedar de cara a la cámara en `render3d.js` usa `qCam` (de frente) o `qParado` (vertical), no un ángulo fijo.
- Los edificios ahora se ven por los cuatro lados: al modelar uno, no dejar sin terminar el norte ni los costados.
- Las casas comunes tenían lisas muchas paredes al norte y al oeste (la muestra caía en su propio tile): ya llevan ventanas y toldos.

Falta: probarlo en un celular real.

## Unión de todos los lugares (26/12/2026)

- `Z.build3d` de cada archivo de plazas tiene que devolver **la misma lista** que recibe, no una copia: `PLAZAS.util.nueva()` sigue sumando
  mallas en la original y, si se copia, los volúmenes desaparecen sin ningún error en consola.
- Los frentes dibujados (`lienzo`) van al 60 % de tamaño en celulares, y la máscara de noche a la mitad, para no gastar tanta memoria.

Club de Regatas (26/12/2026), sobre las fotos de Lau: **regatas.js** arma la bajada de botes, la sede celeste con la terraza, el
edificio blanco de cinco niveles con la punta redonda y la torre, el estadio, la bajada techada con
lonas azules, las canchas del río con alambrado y grada, el galpón de los arcos y el muelle de los veleros. El quincho, las piletas y
la playa siguen en lugares.js. El techo del estadio real se derrumbó y Lau lo quiere así: tres tribunas en pie, el parquet naranja a la vista y escombros
del lado de la calle, por donde se puede entrar. El básquet se juega en el playón del río, no ahí.

## Boulevard, estacionamiento y Costa Sur (26/12/2026)

Hecho en `distrito.js` sobre la satelital de Lau. La calle suma nodos y tramos a `MAPDATA` antes de que arranque `game.js`, y corrige los
recorridos de colectivos de las dos calles que parte. En `futbol.js`, `opts.canchita` achica la cancha y cierra los costados con el
alambrado (sin laterales ni córners); `goles` hace que termine al llegar a esa cantidad. El partido de Huracán no cambia.

- La calle va un poco más al este que en la foto, porque el Marriott del juego ocupa más lugar.
- Sin foto, por suposición: buffet, vestuarios y galpones de Costa Sur. Los nombres de los rivales son inventados.
- Falta jugarlo en un celular real y ajustar la dificultad.

Cuadros negros que parpadeaban sobre las canchitas (26/12/2026): los hilos verticales de las redes salían como triángulos sin superficie,
sin normal, y en algunas placas eso da píxeles inválidos (NaN) que el bloom agranda. `toMesh` ahora descarta esos triángulos (había en
muchos otros lugares) y el bloom y la gradación limpian cualquier NaN que quede.
Ventanas que titilaban de noche (26/12/2026): el azar de qué ventana se prende salía del color interpolado, y el redondeo lo cambiaba de un
píxel a otro. Ahora sale de un entero por edificio (`aSem`, en `toMesh`). Además el módulo que se prende se mide en cada fachada
(`moduloDe`), así ninguna ventana queda prendida a medias.

## Colectivos (26/12/2026)

- Los recorridos salieron de `map.js`: van en `recorridos.js` y reemplazan a `MAPDATA.routes` antes de que `distrito.js` parta calles. Si
  `map.js` se regenera y cambia la red, `colectivos.js` avisa en consola y quedan los recorridos viejos hasta correr `tools/make_recorridos.py`.
- Lejos del jugador los colectivos no manejan: avanzan por el recorrido (`busLejos`). Cada 30 s se reponen los que se perdieron.
- No se estaciona donde pasa un colectivo, aunque el auto sea de la colectora o de la calle de al lado: los trababa.
- De pasajero (`player.bus`): todo lo que mire `!player.car` para saber si el jugador anda a pie tiene que mirar también `!player.bus`.
- En avenidas con colectora la parada va en el cantero que separa el carril de la colectora.
- Sin confirmar: calles del Aerobus (solo se conocen las cabeceras) y colores de las líneas 108, 109, 110 y Aerobus. Faltan el 106 D y la colectora del 105 A
  (sin recorrido publicado) y la del 103 C (casi toda al sur del mapa).
- El mapa termina al sur en -27,4935: las líneas que siguen (Santa Catalina, Riachuelo, Esperanza, Laguna Brava) dan la vuelta en el borde.

## Canchas, golf y deportes en 3D (27/12/2026)

- Falta que alguien juegue todo con las manos y en un celular real: la dificultad se ajustó con partidos jugados por un programa.
- La puerta de `Básquet en Regatas` sigue siendo el concurso de un minuto; el partido es "Tres contra tres" en el menú.
- 30/12/2026: Lau pidió menos de la mitad de las canchas de fútbol. Se deja una cada 550 m (`SEPARA` en `canchas.js`), con prioridad para las de clubes; los datos quedan enteros.
- El pool no se tocó. Si se vuelven a bajar los datos de Overture hay que correr `tools/make_canchas.py`.

## Clima (1/1/2027)
- Falta probarlo en una placa de video y un celular reales, y escuchar la lluvia y los truenos.
- Llueve también bajo los techos abiertos (medias sombras, terrazas). Las escenas y los minijuegos no tienen clima.

## Veinte misiones (27/12/2026)
- Probado con piloto automático: los pasos nuevos uno por uno y el orden de las 20. Falta que una persona las juegue enteras y diga qué está muy fácil o muy difícil.
- La 14 y la 20 se lucen con el mapa ampliado (`RUTA12`, `MAPDATA.poi.resistencia`) y la 16 necesita `Chipa.golf`; sin eso, la 14 usa la ruta común y la 20 termina en la subida al puente.

## Paseos de la Costanera (28/12/2026)

Hecho en `paseos.js` con las fotos y las satelitales de Lau: Paseo Terrazas del Paraná, Punta Tacuara con el Museo Amado Bonpland,
Virgen Stella Maris y Paseo Pedro Ferré. La barrera sigue las líneas que marcó Lau; `L.zonas` corta el muro automático en esos lugares.

- El juego tiene el piso plano, así que las terrazas se levantan del paseo y bajan escalonadas a la playa (en la realidad se baja desde la avenida).
- Los murales son dibujos propios, inspirados en los reales. Sin foto de frente: los fondos del museo y la nave del río.
- Falta: confirmar con Lau el renglón "Punta" de su mensaje, que quedó sin completar, y probar en un celular real.

## Otto y la flecha guía (30/12/2026)

- El aspecto de Otto sigue una referencia de Lau (`missions_sec.js`). Su puesto y los seis lectores son inventados; el puesto se ajusta en `otto.js`.
- El camino del GPS ahora entra y sale por la cuadra donde está cada uno (`caminoA` en `missions.js`); no mira la mano de las calles.
- La flecha va arriba, en el cartel de misión: Lau pidió sacarla de encima del auto (30/12/2026).
- Probado con un piloto automático que sigue solo la flecha. Falta jugarlo a mano y en un celular real.

## La camioneta amarilla y los zombies (1/1/2027)

- Probada de punta a punta con piloto automático (siete olas, morir, reintentar y abandonar). Falta que una persona la juegue para ajustar la dificultad: está en `ola`, `CLASE` y `CAJA` de `zombies.js`.
- Falta probarla en un celular real (ahí hay menos zombies a la vez) y con placa de video.
