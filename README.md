# Chipa City

![Chipa City](game/logo.png)

_(carpeta del proyecto: taragui-turbo)_

Juego en **3D de bloques** sobre el **mapa real de Corrientes** (del Puente General Belgrano y la Costanera hasta el aeropuerto, el corsódromo y Santa Ana de los Guácaras, y del Riachuelo hasta la entrada de Resistencia), visto desde arriba con la cámara inclinada y sin pixelado. Tiene autos, tráfico, peatones, armas, misiones y una ciudad que vive sola: el reloj, la siesta y la noche. Corre en el navegador, sin instalar nada.

## Jugar

**Online:** https://lauxpress.github.io/chipa-city/ (GitHub Pages, se actualiza solo con cada push a `main`)


- Abrí `game/index.html` con doble clic, **o**
- levantá un servidor: `python -m http.server 8765 --directory game` y entrá a http://localhost:8765

| Tecla | Acción |
|---|---|
| Flechas / WASD | caminar · manejar |
| Enter / F | robar auto · bajarse |
| Espacio | disparar (a pie) · freno de mano (en auto) |
| Q / E, 1 a 7 | cambiar arma |
| T | changa: en auto, remís · en moto, reparto de chipá |
| ENTER en una parada | elige qué línea esperar; con el colectivo frenado, del lado de la puerta, paga el boleto ($20) y sube de pasajero. Del lado del chofer lo robás |
| Arriba del colectivo | ENTER toca el timbre (bajás en la próxima parada, o ahí mismo si está frenado); ESPACIO adelanta el viaje |
| ENTER (a pie, junto a una vendedora) | comprar chipá ($50, cura) |
| G | cuaderno de la ciudad |
| En un avión | ↑ acelera, ↓ frena, ← → dobla, ESPACIO sube, SHIFT baja; ENTER en el aire salta en paracaídas. El avión de línea pasa las nubes; la avioneta no |
| En el corsódromo | de noche, ENTER junto a una comparsa para bailar (flechas al ritmo); de día, ENTER en el portal adelanta el reloj |
| M | mapa de toda la ciudad, de Resistencia a Santa Ana: arrastrá para recorrerlo y usá la ruedita para acercar o alejar (también flechas y + / −; ESPACIO vuelve a donde estás; M o ESC, al juego) |
| N | sonido on/off |
| Shift | correr |
| Arrastrar con el mouse, o X / C | girar la cámara; arrastrando para arriba o para abajo se inclina |
| V | primera persona (a pie, en auto, moto, camión o colectivo); otra vez V, vuelve a la vista normal |
| B | bocina |
| R | radio del auto: cambiar de tema o apagarla |
| ESC / P | menú: minijuegos, opciones, guardar y cargar la partida |
| H | ayuda |

**En primera persona (V):** el mouse mira y apunta, el clic tira, el clic derecho acerca la vista, la ruedita cambia de arma y WASD camina hacia donde mirás.
Al manejar, el mouse mira alrededor y la vista vuelve sola al frente. ESC suelta el mouse y abre el menú, donde están *Vista* y *Velocidad del mouse*.
En avión, lancha, de pasajero, en diálogos y en escenas se usa la cámara normal, y al terminar vuelve sola. Los tiros van exactamente adonde apunta la mira,
también para arriba y para abajo: no hay puntería automática. No está para celular.

**Con joystick (USB o Bluetooth):** enchufalo y apretá cualquier botón. La palanca izquierda camina y dobla; la derecha gira la cámara.

| Botón (Xbox / PlayStation) | A pie | En vehículo |
|---|---|---|
| A / ✕ | subir, hablar, entrar, aceptar | freno de mano · subir (en avión) |
| B / ○ | correr · volver (en menús) | bocina |
| X / □ | tirar | freno de mano · bajar (en avión) |
| Y / △ | igual que A | bajarse |
| Palanca derecha | girar la cámara · en primera persona, mover la mira | mirar alrededor |
| RT / R2 · LT / L2 | tirar · acercar la vista (en primera persona) | acelerar · frenar, los dos de a poco |
| LB / L1 · RB / R1 | cambiar arma | – · freno de mano |
| R3 (apretar la palanca derecha) | primera persona | lo mismo |
| Cruz | ↑ cuaderno · ← misiones · → changa | lo mismo, y ↓ radio (no en avión ni colectivo) |
| START · SELECT | menú · mapa (mantenido, abandona la misión) | lo mismo |

En el mapa, la palanca izquierda lo recorre, RT / R2 acerca, LT / L2 aleja, A vuelve a donde estás y B cierra.

En pantalla aparece qué hace cada botón en cada lugar, también en las escenas y los minijuegos. Los joysticks genéricos que no coincidan se
configuran en el menú (ESC), *Joystick* → *Configurar los botones*, y queda guardado.
Ahí también están *Configurar la palanca derecha* y *Probar el joystick*, que muestra qué manda el aparato. Si la palanca derecha aprieta botones, falta prender ANALOG o MODE en el joystick.
Si no lo tiene, *Mi joystick no tiene ANALOG* hace que en primera persona los cuatro botones muevan la mira y L1 haga de ENTER. El código está en `game/mando.js`: cada botón "aprieta" una
tecla según la tabla `T`, y las escenas usan lo que declaran en `touch`. Un minijuego nuevo que no sea escena necesita su renglón en `T`.

**Con quién jugás:** en el menú (ESC), *Personaje* deja elegir entre diez. Cambia el aspecto, no las reglas, y queda guardado.

**Proponer un lugar:** en el menú (ESC), abre un formulario de Google con el punto del mapa ya cargado. El formulario se crea con
`tools/formulario_lugares.gs`, y su enlace va en `game/proponer.js`; mientras esté vacío, la entrada no aparece.

**Calidad gráfica:** en el menú (ESC), *Opciones* → *Calidad gráfica*: Ultra, Alta (la normal en compu), Media (la normal en celular) o Baja.
Si el juego viene lento, baja solo la resolución. *Materiales realistas* (apagado de fábrica) suma brillo, reflejos y relieve a calles,
edificios y autos; pide más placa de video.

**El clima:** cambia solo, con las costumbres de Corrientes: viento norte con calor y polvo, tormentas, viento sur que despeja, garúa y
niebla de madrugada. Un ícono y la temperatura van al lado del reloj. Con lluvia el asfalto patina, hay menos gente en la calle (y con
paraguas), y los autos van más despacio; un rayo puede cortar la luz del barrio. En *Opciones* → *Clima* se deja uno fijo. Lo mueve
`game/clima.js`, lo dibuja `game/clima3d.js`, y `node tools/probar_clima.js 7` muestra cómo se reparte en julio.

**En el celular:** aparecen un joystick (apoyá el pulgar en la mitad izquierda) y botones a la derecha que cambian según
dónde estés (ciudad, escena 3D o fútbol). El botón 🎮 los prende y apaga; la primera vez que los prendés pasa a pantalla
completa. Arrastrando un dedo fuera del joystick se gira e inclina la cámara, y la brújula del minimapa la vuelve a la vista normal.
Con `#touch` al final de la URL se fuerzan en una compu (para probar).

## Misiones

Veinte misiones en dos actos, de dificultad creciente, del remís de Ña Cata a la Ruta 12, Santa Ana y el río (guion completo en [docs/misiones.md](docs/misiones.md)).
Los personajes con aro naranja (también marcados en el minimapa) dan misiones: acercate y apretá ENTER.

| Tecla | Acción |
|---|---|
| TAB / L | menú de misiones (ENTER la marca en el mapa) |
| ENTER / ESPACIO | avanzar diálogos · aceptar |
| ↑ ↓ o 1–4 | elegir en una decisión |
| ESPACIO (mantener) | cortar cables en los postes de la DPEC |
| ESC | abandonar la misión · salir de una escena |
| ENTER / R | si fallás: reintentar / empezar de cero |

Además hay cinco misiones que no están en ninguna lista: se encuentran recorriendo la ciudad. El cuaderno (G) da pistas.

Algunas misiones pasan a escenas 3D en primera o tercera persona (`game/scenes/`): los túneles bajo la Cruz de los
Milagros, las cuevas bajo el gomero del Parque Mitre, el santuario del Gauchito Gil, el truco en el Patagonia, la Casa
de Gobierno y una oficina con tablero eléctrico. Y hay un partido de fútbol en la cancha de Huracán
(ESPACIO/J patea, X/K pasa, C barre, Q cambia de jugador). Los personajes políticos son inventados.

## El casino

Al Casino de la Costa se entra a pie, con ENTER, por la Costanera o por Pellegrini (también está en los minijuegos del menú). Adentro se
camina entre las fuentes, las máquinas y las mesas: slots, 21, ruleta, Texas hold'em contra cuatro, punto y banca, dados y rueda de la
fortuna. Se apuesta con la plata del juego, que no es dinero real. Al que queda sin nada, la caja le da $300 una vez por día de juego.
El Casino del Centenario, en el shopping, es un teatro de carnaval: en el escenario bailan tres comparsas que se turnan (desde la mesa
reservada, ENTER para mirar el show y aplaudir), con barra redonda, pecera y máquinas en ronda. Tiene 21, ruleta, hold'em, punto y banca,
slots y uno propio: la carrera de yacarés. La cortesía de la caja es una sola entre los dos.

Las reglas y los pagos están en `game/scenes/casino_motor.js` y se prueban con `node tools/probar_casino.js`.

## Armas y destrucción

Hay 21 armas, en siete grupos que se eligen con los números: pistolas (1), subfusiles (2), escopetas (3), fusiles (4), pesadas (5),
explosivos (6) y machete (7). Q / E pasa de una a la otra, y tocando el arma de abajo a la izquierda se abre el arsenal completo. La
UZI está en la plaza donde arranca el juego; las demás, escondidas en patios y rincones de todo el mapa (`esconder` en `game/armas.js`). Los datos, los modelos y el reparto están en
`game/arsenal.js` (para sumar un arma: una línea en `ARMAS`, su modelo en `MODELOS` y su lugar en `ORDEN`); las llamas, los tajos y lo que
vuela o explota, en `game/armas.js`.

La torre de agua de la planta de Aguas de Corrientes (Pampín y Juan Bautista Cabral) también se voltea: es la más grande y aguanta un misil,
no dos.

Hay once tanques de agua que se rompen con física (`game/destruccion.js`, sobre el motor cannon-es, licencia MIT, incluido en
`game/vendor/`): el de La Unidad, que existe, y diez de chapa en lugares inventados. En la vereda más cómoda cerca de cada uno hay un
lanzamisiles. Cada tanque está armado con las mismas piezas en las que se parte; el motor corre solo mientras hay escombros, que se van a
los 45 segundos, y el tanque vuelve a estar en pie cuando te alejás. También se rompen, a
explosiones, a tiros o chocándolos con el auto, carteles de publicidad, kioscos de diarios, antenas, jaulas de garrafas, puestos de
sandías y los surtidores de 3 de Abril (`game/rompibles.js`). Las marcas son inventadas. Para sumar otro: un modelo en ese archivo y una
línea en `SITIOS`. No funciona en el modo plano (`#2d`).

## Policía

Cada delito suma "calor" y prende estrellas (hasta 5, a 1, 4, 9, 16 y 25 de calor), pero ahora importa quién te ve y qué hiciste:

| Delito | Calor | Hasta |
|---|---|---|
| Voltear una columna | +0.35 | ★ |
| Robar un auto con conductor | +0.5 | ★★ |
| Chocar un patrullero a propósito | +0.4 a +1 | ★★ |
| Matar un peatón (más si son varios seguidos) | +1 | ★★★ |
| Hacer explotar un auto | +1.5 | ★★★★ |
| Tirotear un patrullero o robarlo | +0.4 · +2 a +3 | ★★★★ |
| Matar a un policía | +3 | ★★★★★ |
| Volar un patrullero | +4 | ★★★★★ |

- **Testigos:** si no hay nadie cerca, un robo o una muerte no suman. Si alguien te ve, llama al 911 (aparece el cartelito) y la
  estrella se prende a los pocos segundos, salvo que el testigo no llegue a llamar. Con un policía mirando es al instante.
- **De a una:** las estrellas suben de a una, con unos segundos en el medio. Escaparse también suma, hasta tres.
- **Te buscan donde te vieron:** si te pierden de vista van al último lugar donde te vieron (la zona que titila en el minimapa) y
  rastrillan alrededor. La última estrella se va vaciando: tarda de 6 segundos con una a 11 con cinco, menos si saliste
  de la zona o cambiaste de auto sin que te vean, y mucho más si te quedás ahí. En un taller (T en el mapa) te los sacás de encima.

| Nivel | Quién sale |
|---|---|
| ★ | un patrullero o una moto |
| ★★ | dos patrulleros y una moto; los de a pie empiezan a tirar |
| ★★★ | patrullero, camioneta, interceptor y controles que cortan la calle más adelante |
| ★★★★ | camioneta, dos interceptores, el furgón de Infantería (cuatro con casco y chaleco) y el helicóptero |
| ★★★★★ | interceptores, furgón, y Gendarmería con camioneta verde y dos blindados, además del helicóptero |

Cuando un móvil llega y estás quieto, se baja la dotación; si te escapás, vuelven a subirse y siguen. Al helicóptero se lo puede
bajar a tiros, o esperar a que se quede sin nafta. Si te alcanzan a pie o con el auto parado: **¡TE AGARRÓ LA CANA!** Perdés las armas y parte de la plata.
A veces pasa un patrullero de ronda entre el tránsito: ojo con lo que hacés adelante de él.

## Cosas para hacer en la ciudad

Aunque no hagas misiones, la ciudad sigue funcionando:

- **Reloj:** un día entero dura 24 minutos. De una a cuatro y media es la siesta, y hay poca gente en la calle. De noche se prenden los faroles.
- **28 lugares con historia:** la Casa de Gobierno, la Cruz de los Milagros, el Teatro Vera, el Puente, el Chamamé y otros. Cuando pasás cerca de uno, se desbloquea su ficha en el cuaderno.
- **40 chipás de oro** escondidos por toda la ciudad. Al juntar algunos, aparecen premios.
- **Vendedoras de chipá** en las plazas: a pie, junto a una de ellas, ENTER te vende un chipá por $50 y te cura.
- **Changas:** con T arriba de un auto hacés de remís (llevá al pasajero antes de que se impaciente). Arriba de una moto hacés el reparto de chipá: cinco pedidos.
- **Cuaderno (G):** muestra los lugares descubiertos, los chipás de oro, las changas hechas y lo ganado.

### Canchas y golf

De las canchas de fútbol reales queda una por zona (`SEPARA` en `canchas.js`); las de básquet, tenis y pádel están todas. Todas las del mapa se juegan: parate adentro y apretá ENTER, o entrá desde el menú. La **Copa de los Barrios** cuenta en cuántas
ganaste y da premios a las 3, 8, 15, 30, 50 y 80. Los deportes son en 3D:

- **Fútbol** (`futbol.js` tiene el partido y `futbol3d.js`, la vista; con `opts.vista: '2d'` o sin WebGL se ve como antes).
- **Básquet**, tres contra tres a un aro: ESPACIO se mantiene y se suelta arriba del salto, E pasa o roba, Q amaga o cambia de jugador.
- **Tenis** y **pádel** (en pareja y con paredes): ESPACIO pega, E globo, Q dejada. El saque son dos toques.
- **Golf Club Corrientes**, camino a Santa Ana: 18 hoyos, par 72, con los pares y largos de la tarjeta publicada. El recorrido es diseño propio.
  ← → apuntan, ↑ ↓ cambian el palo y ESPACIO se aprieta tres veces: arranca, fuerza y puntería. V es la vista aérea y E el efecto.

## Música

Arriba de cualquier auto suena la radio (`game/radio.js`), con cuatro temas originales de aire correntino: dos chamamés,
un rasguido doble y un vals. **R** cambia de tema o la apaga, y en ESC → Opciones se elige el volumen.

No son grabaciones: melodía y arreglo están escritos nota por nota en `tools/make_musica.py`, que sintetiza acordeón,
bandoneón, guitarra y contrabajo. Para cambiar un tema o agregar otro, se edita ahí y se corre
`python tools/make_musica.py` (necesita numpy y ffmpeg); si es nuevo, sumarlo también a `TEMAS` en `game/radio.js`.

**"Corrientes soñadora"** (letra y música de Rodolfo Seoane Riera, fallecido en 2015) tiene derechos vigentes: en la
Argentina duran la vida del autor más 70 años, o sea hasta fines de 2085. Una versión propia también necesita el permiso
de los herederos o de quien tenga los derechos, así que no está en el juego.

## Regenerar el mapa

```
python tools/fetch_osm.py data/osm_raw.json   # baja los datos de OpenStreetMap (Overpass API)
python tools/fetch_buildings.py               # baja las siluetas de edificios detectadas por satélite (Microsoft)
python tools/fetch_heights.py                 # alturas reales (Google Open Buildings 2.5D, año 2023) — pip install rasterio
python tools/fetch_osm_extra.py               # semáforos y direcciones (numeración de los carteles)
python tools/fetch_wikidata.py                # lugares emblemáticos con foto (para modelarlos de a poco)
python tools/fetch_overture.py                # calles, lagunas y casas de toda la zona hasta Santa Ana (Overture Maps) — pip install pyarrow
python tools/build_map.py                     # genera game/map.js y data/preview.png — pip install shapely scipy
```

Los edificios combinan los ~585 mapeados a mano en OSM con los ~21.800 que Microsoft detectó con IA sobre imágenes
satelitales (Global ML Building Footprints). Lo que queda dentro de cada manzana sin edificar son patios (con árboles y
alguna pileta). Los techos se dibujan con la forma real de cada edificio: chapa, teja, losa o membrana, con tanques de
agua, aires acondicionados y sombras según una altura estimada (más pisos cerca del centro).

El juego cubre 32,9 × 15,4 km: toda la ciudad de Corrientes, Santa Ana y la Ruta 16 hasta la rotonda de Avellaneda y Sabín. De
Resistencia va solo la franja de la ruta; lo demás de ese lado es monte. El área, la escala (1 tile = 2,25 m = 12 px) y la proyección están en `tools/zona.py`.
`fetch_osm.py`, `fetch_buildings.py` y `fetch_osm_extra.py` siguen bajando solo el centro (el mapa original); lo demás sale de
`fetch_overture.py`, que junta OpenStreetMap, Microsoft y Google Open Buildings. Los lugares dibujados a mano sobre el centro
usan las coordenadas del mapa original más `DESPL` (`MAPDATA.despl` en el juego). Las medidas con `despl = [0, 909]` se corren con
`N(x, y) = [x + despl[0], y + despl[1] - 909]`; nunca escribir tiles fijos sin eso. Después de `build_map.py` hay que correr
`python tools/make_recorridos.py` (los colectivos). El piso va en páginas de 64 × 64 tiles y viene comprimido por filas (`pack_tiles`).

`game/ruta12.js` arma la calzada en obra de la Ruta 12 (`MAPDATA.obra12`, `window.RUTA12`): pozos que golpean al auto, máquinas y carteles.
`game/resistencia.js`, la rotonda de entrada con el cartel "Próximamente".

El aeropuerto y el corsódromo salen de los mismos datos: `game/zonas.js` arma pista, plataforma, tribunas y portales;
`game/avion.js` hace volar los aviones (son autos con `c.fly`) y `game/corsos.js` mueve el desfile y el juego de ritmo.

Cada avión tiene su techo en `AVION.TIPO` (px, 4 px = 1 m): la avioneta llega a 125 m y el de línea a 1000 m. Al pasar los 145 m
(`ALTURA.CAMBIO`) `game/altura.js` cambia la ciudad 3D por un piso plano dibujado de lejos y le pone nubes encima; el cruce de la
nube tapa el cambio. Si se salta de más de 105 m hay caída libre hasta que se abre el paracaídas.

Las avenidas de varias calzadas (3 de Abril, Ferré, Centenario, Costanera) no se arman con tiles: cada calzada es una franja de
ancho parejo alrededor de su eje y el cantero es lo que queda en el medio (`MAPDATA.canteros`, `ave`). Las medias sombras de los
playones salen de los techos detectados arriba de un estacionamiento (`props.shades`) y las dibuja `game/zonas.js`.

## Motor 3D

Si el navegador tiene WebGL, el juego se dibuja en 3D con Three.js (incluido en `game/vendor/`, licencia MIT, funciona sin internet):
cámara inclinada que mira desde el sur, edificios levantados con su altura, fachadas dibujadas en alta (casas con rejas,
comercios con cartel, persiana y toldo, departamentos con balcones, medianeras), techos de teja y de chapa con pendiente,
terrazas con tanques y aires, y autos y gente armados con bloques. La lógica del juego sigue en 2D.
Con `#2d` al final de la URL se fuerza el modo plano.

El **Puente General Belgrano** es una estructura propia: tablero elevado (35 m) con rampas, pilas, barandas, sombra sobre
el río y las dos torres con los tensores en abanico. Los autos suben de verdad; la Costanera sigue pasando por debajo.
Las alturas son reales: salen de Google Open Buildings 2.5D (estimadas desde satélite, ~4 m de resolución) o de
`building:levels` en OSM cuando está cargado.

Detalles de la ciudad:
- **Avenidas de doble mano separada** (3 de Abril, Costanera y otras 21): dos carriles por mano con línea blanca,
  parterre con cordón blanco, palmeras y faroles amarillos de doble brazo; el tráfico usa los dos carriles.
- **Puente General Belgrano**: torres en "A" con tensores en abanico, vano central corrido hacia Corrientes,
  pilas cada ~80 m y defensas triangulares rojas en el agua (modelado a mano a partir de una foto de referencia).
- **Pórtico de carteles** en la 3 de Abril antes de Santa Fe ("PROV. DEL CHACO / AV. COSTANERA" y
  "CALLE SANTA FE / CENTRO") y cartel de velocidad máxima.
- **Semáforos amarillos** en los 139 cruces que OSM tiene marcados y faroles en las veredas.
- **Carteles de calle** en pantalla con el diseño municipal (verde, franja blanca), numeración real de OSM y flecha de mano.
- **Manzana Bolívar / Belgrano / Padre Borgatti / Don Bosco** armada a mano: edificios, playón y autos estacionados.

## Edificios emblemáticos

Están en [`game/landmarks.js`](game/landmarks.js): cada ficha se aplica al edificio de OpenStreetMap con ese nombre y define
altura, colores, estilo de fachada (clásico, iglesia, teatro, escuela, ladrillo, moderno, vidrio, paneles, colonial), techo (plano con balaustrada, a dos aguas, a cuatro aguas o bóveda),
estatuas y torres (dobles o única, con cúpula, aguja o pirámide). Las torres se ubican solas en el frente que da a la
calle o a la plaza. Hoy: Casa de Gobierno, Catedral, Teatro Vera, San Francisco, Cruz de los Milagros, Escuela Normal y
La Merced, la vieja Estación (hoy Ministerio de Producción), el Estadio Conte (Regatas), Facultad de Medicina,
Instituto de Cardiología, Rectorado UNNE, FACENA, Mercado Municipal, Gran Hotel Guaraní y Centro Administrativo.
Son interpretaciones propias en pixel art hechas mirando fotos libres de Wikimedia Commons.

Para sumar uno: copiá una ficha, poné el nombre exacto de OSM (`python tools/fetch_wikidata.py` lista lugares con foto).

## Lugares armados a mano

En `tools/build_map.py` hay lugares dibujados desde capturas de referencia, ubicados con tres esquinas reales de OSM
medidas sobre la imagen: la manzana del trabajo (Bolívar / Belgrano / Padre Borgatti / Don Bosco) y la casa en Guido Spano
y Vélez Sarsfield con su reja, palmera y arboleda, la chimenea de ladrillo de la fábrica vieja con sus cimientos y el
edificio de departamentos de enfrente. También la Costanera sur (Marriott sobre Lavalle con su podio curvo, la Torre Ribera
con sus dos láminas y la corona, y la torre de vidrio con voladizo más al sur, con la playa entre la avenida y el río) y
La Unidad (la ex cárcel: muralla de ladrillo con almenas y torreones, el portón, el panóptico en cruz con la pirámide de
vidrio, el edificio del CIT y la torre "vela" con el techo en diagonal).

### Paseos de la Costanera

`game/paseos.js` arma cuatro lugares sobre fotos y satelitales: el **Paseo Terrazas del Paraná** frente al Pío XI (tres terrazas que se
recorren por arriba, con escaleras y murales), la **Punta Tacuara** con el **Museo de Ciencias Naturales Amado Bonpland** (se entra por el hall
al patio) y el barco pirata de los juegos, la **Virgen Stella Maris** con su fuente, y el **Paseo Pedro Ferré** con el monumento.

### El muro del puerto

`game/muro_puerto.js` hace la vereda y el muro con rejas de la Costanera desde el puerto hasta el Club Talleres, antes del Parque Mitre, y la
plazoleta donde empieza el puerto (el monumento del mástil, al que se sube por las gradas, los ocho mástiles, el pabellón de madera y el
estacionamiento). Cordón, vereda y muro salen de una sola línea, el eje de la calzada norte (`EJE`); para abrir otra entrada alcanza con
sumar un renglón a `PASOS`.

### El Edificio Lavalle y la Quinta Los Limones

`game/edificio_lavalle.js` hace el Edificio Lavalle (tres torres unidas, con cocheras y patio al fondo) y la casa de los arcos de la
esquina. En la vereda espera **Limonacho**, que da la misión secundaria "Los limones de Limonacho": ir en la chata hasta su quinta de
Santa Ana (`game/quinta_limones.js`), sacudir los limoneros sin que Pocha, la gansa, te corra a picotazos, y volver con la carga.
El viaje se puede manejar entero o acortar. Las misiones secundarias van en `game/missions_sec.js`.

**La camioneta amarilla.** Una camioneta con el símbolo de biohazard, siempre estacionada, que cada cuatro horas de juego amanece en otra calle del
barrio donde andás (☣ en el mapa). Subirse (ENTER) abre una misión secundaria: la ciudad queda vacía, sin luz y con niebla, y hay que aguantar
siete olas de zombies, de 8 a más de 60. Entre ola y ola la camioneta cura y deja armas; lejos de ella la niebla quema. Las armas que gastes o te presten
ahí no cambian las tuyas. Si perdés, se reintenta desde la ola en la que caíste. Está en `game/zombies.js`.

**Otto, el librero.** En la Peatonal Junín, frente a la Plaza Vera, tiene su puesto y da "Los libros de Otto": repartir seis libros en seis
zonas de Corrientes (Parque Mitre, Costanera Sur, Camba Cuá, Huracán, el cementerio y el IOSCor). Nadie dice el título: hay que
escuchar y elegir cuál darle.

**Flecha guía.** En todas las misiones, una flecha grande arriba, en el cartel de la misión, indica por dónde doblar y unas marcas en el asfalto muestran el camino;
cerca del objetivo se pone verde. Se apaga en el menú (ESC), *Opciones* → *Flecha guía*.

### Plazas y sitios históricos

`game/plazas.js` arma la **Plaza 25 de Mayo** (monumento a San Martín, fuente, glorieta sin techo, senderos y arboleda), los
edificios que la rodean (Casa de Gobierno, Legislatura, Jefatura de Policía, Escuela N° 2 Sarmiento y La Merced) y el
**Teatro Vera** con el balcón de la esquina de San Juan y 25 de Mayo. Los frentes son "láminas": dibujos en alta hechos por
código sobre la pared, con molduras, columnas y balcones en volumen por delante. No se usan las fotos de referencia en el juego.
`game/merced.js` arma la **Parroquia de la Merced** (pórtico, torre del reloj, nave y ábside) con el convento en U y su patio interno, al que se
entra a pie por 25 de Mayo.
`game/plazas_centro.js` suma la **Plaza Cabral** (el sargento, las letras CORRIENTES, la Catedral y la Escuela Belgrano), la
**Plaza Libertad** (el monumento con su fuente y la vieja Estación) y la **Plaza de la Cruz** (el Dr. José Ramón Vidal, el monumento a la Cruz,
la glorieta y el templo). La planta está calcada de tomas aéreas: las coordenadas son píxeles de la toma y `marco()` las lleva al mapa.
Para sumar otra plaza: `L.tiles` para el piso, `L.sembrados` para que solo crezca lo plantado a mano, `cara(a, b)` y
`lamina()` para un frente.
`game/distrito.js` abre el **Distrito Boulevard** detrás del Marriott (calle nueva, con tránsito), la explanada de estacionamiento con
la obra al norte y el **Complejo Costa Sur**, con dos canchitas de fútbol 5 que se juegan entrando a pie (ENTER) o desde el menú.

## Tránsito

- **Colectivos**: 28 ramales de las líneas 101 a 106, 108, 109 y 110, más el Aerobus, con ida y vuelta completas dentro del mapa. Los
  recorridos están en [`data/colectivos.txt`](data/colectivos.txt) (trazas de la Municipalidad) y `tools/make_recorridos.py` los
  convierte en caminos sobre la red de calles y escribe `game/recorridos.js`; hay que correrlo si cambian los recorridos o `map.js`.
  `game/colectivos.js` tiene el modelo 3D, los colores de cada línea (101 a 106 según fotos de 2005 a 2016; 108, 109, 110 y Aerobus, inventados) y las paradas: poste
  con cartel, refugio donde entra y gente esperando, que sube cuando frena el colectivo.
  El viaje de pasajero está en el mismo archivo (`COLECTIVOS.viaje`): el jugador queda en `player.bus`, no en `player.car`, y el
  colectivo lo sigue manejando el tráfico. Si en la parada no viene ninguno cerca, el más lejano de esa línea se acomoda unas cuadras antes.
- **Vehículos** (`game/vehiculos.js`): sedán, chico, fitito, clásico de los setenta, rural, SUV, pickup, doble cabina, utilitario,
  furgón, combi escolar, fletero, camión, deportivo, el negro con la Z, moto, motito, cuatri y remís, más los de las misiones
  (recolector y camioneta de la DPEC). Cada uno tiene su velocidad, aceleración, agarre, peso y giro. Diseños propios, sin marcas.
- La IA sigue el carril con "persecución pura" (apunta a un punto un poco más adelante), así no pega saltos.
- **Tendidos de cables**: postes de madera con cables colgando a un costado de las calles y cruzándolas.

## En el río

`game/lanchas.js` suma lanchas, cruceros, canoas y motos de agua amarradas en los muelles, y botes de remo olímpico (single, doble,
cuatro y ocho con timonel) en la bajada de Regatas. Se suben con ENTER desde el muelle o la orilla, y para bajar hay que
arrimarse a la costa. Otras salen solas de los muelles, dan una vuelta por el río y vuelven. Al remar, el bote avanza con cada palada.

## Estructura

- `game/vehiculos.js`: fichas y modelos 3D de los vehículos, con el kit para sumar otros (la cabecera explica cómo).
- `game/lanchas.js`: embarcaciones, física del agua, amarras y recorridos.
- `tools/fetch_osm.py`: descarga calles, edificios, plazas, río y puente.
- `tools/fetch_buildings.py`: descarga las siluetas de edificios de Microsoft para el área.
- `tools/build_map.py`: rasteriza todo a una grilla de tiles, más la red vial (con mano única/doble) para el tráfico.
- `game/render3d.js`: motor 3D (edificios, fachadas, sprites).
- `game/centro.js`: la Peatonal Junín (piso, locales con nombres inventados y mobiliario), el Poder Judicial y el Museo de Arte Contemporáneo.
- `game/costanera.js`, `game/puente.js`, `game/lugares.js`, `game/plazas.js`, `game/plazas_centro.js`, `game/vera-italia-mitre.js`, `game/entradas.js`: la defensa costera, el Puente Belgrano, los lugares armados a mano, las plazas, el Parque Mitre y la bajada del puente con la Rotonda Poncho Verde.
- `game/canchas_data.js` (lo genera `tools/make_canchas.py` con los datos de Overture) y `game/canchas.js`: las canchas, pintadas y para jugar (de fútbol, una por zona), y la Copa de los Barrios.
- `game/golf.js` (los 18 hoyos: suelo, alturas y árboles, y cómo se ven en la ciudad) y `game/scenes/golf.js` (el juego).
- `game/deporte3d.js`: lo que comparten los deportes en 3D (cielo, atletas, público, árboles). `game/raquetas.js` (tenis y pádel), `game/basquet3d.js`, `game/futbol3d.js`.
- `game/distrito.js`: el boulevard detrás del Marriott, su estacionamiento y las canchitas de Costa Sur (el partido está en `game/futbol.js`, opción `canchita`).
- `game/policia.js`: delitos, testigos, estrellas, unidades por nivel, controles y helicóptero.
- `game/vehiculos_policia.js`: modelos de la moto, camioneta, interceptor, furgón, camioneta de Gendarmería, blindado y helicóptero.
- `game/camara.js`: girar e inclinar la cámara. `game/primera.js`: la cámara en primera persona, el arma en la mano y las cabinas.
- `game/game.js`: lógica del juego (canvas): render por chunks, física arcade de autos con derrape, IA de tráfico, peatones, armas, explosiones y sonido sintetizado.

Mapa © OpenStreetMap contributors (ODbL). Edificios © Microsoft, Global ML Building Footprints (ODbL).
Calles y edificios de la zona ampliada: Overture Maps Foundation (ODbL), que incluye Google Open Buildings (CC BY 4.0).
Alturas: Google Open Buildings 2.5D Temporal (CC BY 4.0). Lugares: Wikidata (CC0).
