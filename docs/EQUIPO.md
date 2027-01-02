# Chipa City — Etapa 2: misiones, escenas 3D y gráficos

Documento de trabajo del equipo. Lo mantiene el orquestador; cada agente lee esto antes de empezar.

## El juego hoy

- Estilo GTA 1/2 sobre el mapa real de Corrientes (OSM + Microsoft + Google Open Buildings), dibujado en 3D de bloques con la cámara inclinada 31° desde el sur. Corre en el navegador sin build ni dependencias externas (Three.js r149 está en `game/vendor/three.min.js`).
- Los vehículos son mallas de baja poligonal, una `InstancedMesh` por tipo (`game/vehiculos.js`). Los colectivos tienen modelo propio (`game/colectivos.js`) y la gente también (`game/gente.js`).
- `game/map.js` — datos generados por `tools/build_map.py` (`window.MAPDATA`: tiles RLE, red vial, edificios, props, puentes, recorridos de colectivos).
- `game/game.js` — lógica (IIFE): tiles de 2,25 m = 12 px (`TS = 12`, 5,33 px por metro en horizontal), autos, peatones, policía, armas, HUD, minimapa, chunks de piso dibujados en canvas 2D.
- `game/render3d.js` — render 3D con Three.js (cámara perspectiva inclinada 31° desde el sur, FOV 32): piso = canvases de chunk como textura, edificios extruidos, landmarks, puente, faroles, props. Escala vertical: `FLOOR = 10` px por 3 m (`MPX = 10/3` px por metro en altura).
- `game/primera.js` — primera persona (V). `Chipa.cam.fp` es `null` o el ojo (`x, y, z, giro, pitch, fov`), y lo leen render3d.js (cielo, abanico de lo que se dibuja, niebla), game.js y armas.js (balas con altura, sin puntería automática). `sePuede()` dice cuándo vale y `libre()` cuándo puede tener el mouse: una pantalla nueva que necesite el puntero sin pausar se suma a `libre()`. La cabina de cada vehículo sale sola de los vidrios de su modelo; el colectivo lleva medidas fijas en `cabina()`. Lo que se dibuja muy cerca del ojo (chispas, vainas, fogonazo) va más chico.
- `game/calidad.js` — niveles de calidad (Ultra, Alta, Media, Baja), relieve de los materiales, reflejos y oclusión ambiental. `R3.setCalidad(nivel)` los aplica; si el juego viene lento, `medir()` en render3d.js baja sola la resolución. Un material nuevo de pared o techo toma el relieve al pasar por `seeThrough`; uno de piso, con `CALIDAD.piso(material)`.
- `game/pbr.js` — materiales PBR opcionales (menú → Opciones → *Materiales realistas*; apagados de fábrica y, así, no crea nada). Cada superficie es una receta en `RECETA` (rugosidad, metal, reflejo y relieve); `R3.usarPBR(si)` cambia en vivo. Alcanza al piso, los edificios de las manzanas y los autos.
- `game/vida.js` — vida de ciudad: reloj (un día = 24 min) con siesta y noche, 28 lugares con historia, 40 chipás de oro, vendedoras de chipá, changas libres (T) y cuaderno (G). Se carga después de game.js y usa solo `window.Chipa`.
- `game/clima.js` — el clima (`CLIMA`): `ESTADOS` y a cuál pasa cada uno (`SIGUE`), humedad, temperatura, piso mojado, rayos, sonido. `CLIMA.V` son los números del momento. `Chipa.clima.fijar('tormenta')` lo deja fijo y `'auto'` lo suelta; con `#clima=tormenta` arranca así. Los cortes de luz son `V.corte` (`sinLuz()` en render3d.js) y no pasan en misión.
- `game/clima3d.js` — gotas, rayos, calle mojada y niebla. Los charcos y la niebla se hacen sobre la imagen terminada (`post` en render3d.js), no en los materiales: un lugar nuevo los toma solo. El agua del río se reconoce por su altura (0,45): un piso a esa altura no se moja.
- `game/zonas.js` — lo que se arma con datos del mapa: medias sombras, pista y plataforma del aeropuerto, tribunas y portales del corsódromo. `ZONAS.ocupa(x, y)` dice dónde no crecen árboles.
- `game/terraza.js` — terraza y escalera del Paseo del Puerto. `TERRAZA.nivel(e)` da la altura de quien anda a pie (`e.arriba`). Ojo al poner a alguien de una misión: `snapWalk` mira el tile, no si hay un edificio encima.
- `game/merced.js` — Parroquia de la Merced y su convento en U, con el patio interno. Marco propio en px (`t(s, o)`: s por 25 de Mayo, o por Buenos Aires). Al patio se entra a pie por el zaguán del convento (`Z0` a `Z1`).
- `game/puerto.js` — puerto comercial y astillero (contenedores, grúa, galpones, barcos). `J(u, v)` pasa píxeles de la satelital a tiles; suma el Pasaje Mantilla a la red vial (en las aristas, 3 es doble mano y 1 mano única). Los cascos frenan (`L.walls`), también a quien ande en lancha.
- `game/paseos.js` — paseos de la Costanera: Paseo Terrazas del Paraná (frente al Pío XI), Punta Tacuara con el Museo Amado Bonpland, Virgen Stella Maris y Paseo Pedro Ferré. `barrera(pts)` levanta los pilares con caños y frena a jugador y autos; `camino`, `plaza`, `monte` y `banco` arman el resto. Las terrazas se caminan por arriba: `altura(t, r)` se encadena a `TERRAZA.nivel`. El lugar de misión `punta_tacuara` va del lado de adentro de la barrera; `tacuara` es el río, para las lanchas.
- `game/piletas.js` — piletas flotantes de Regatas, caminables: suma su `nivel` al de `TERRAZA`. `game/ioscor.js` — base y torres del IOSCor.
- `game/casino.js` — casino (en la punta) y Hotel de Turismo con su torre y su pileta, en un marco propio en px: `t(s, o)`, con s por Pellegrini y o desde la Costanera. Al final está la puerta del salón: `Chipa.casino.abrir(o)` pone la de cualquier casino, con la plata del jugador y la cortesía de la caja (una cada 24 horas de juego, entre todos).
- `game/casino_centenario.js` — la puerta del Casino del Centenario. El punto lo da el edificio: `ChipaCentenario.casino`, en tiles.
- `game/scenes/casino*.js` — el salón por dentro, escena `casino`: `casino_motor.js` (reglas y pagos, sin pantalla; se prueba con `node tools/probar_casino.js`), `casino_piezas.js` (cartas, fichas, crupier, cámara, botones y ronda de apuestas), `casino_muebles.js` (máquinas y mesas, para ubicar en cualquier sala), `casino_sala.js` (el lugar), `casino_juegos.js` (los juegos), `casino_escena.js` (entrar, caminar, sentarse, salir) y `casino.js` (nombre, carteles y punto de arranque).
- `game/scenes/casino_centenario.js` — el otro casino, escena `casino_centenario`: usa lo mismo con `casino_sala_centenario.js` y `comparsa.js` (`ChipaComparsa`: comparseras, batucada, telón y música atados al mismo pulso; `ACTOS` son las comparsas, `FORMAS` dónde se para cada una, `PASOS` los movimientos). `con` en la lista de `scenes.js` dice qué archivos se cargan antes.
- `game/edificio_lavalle.js` — Edificio Lavalle: tres torres de ladrillo unidas por la escalera, con cocheras en planta baja, y la casa de los arcos en la esquina. `EDIFICIO_LAVALLE.espera` es donde para Limonacho.
- `game/aguas.js` — planta de Aguas de Corrientes: murito, piletas, edificios, campo de la cisterna y toma de agua. `J(u, v)` pasa píxeles de la satelital a tiles. El muelle de la toma se camina (`nivel` se encadena a `TERRAZA.nivel`) y corre la orilla hasta el alambrado. La torre cuadrada es el modelo `torre` de `rompibles.js`: `adorno` marca las piezas que no vuelan, `fuga` la mitad del lado del cajón.
- `game/centenario.js` — predio del Centenario por fuera: shopping, casino, Hiper Chango y Centro de Convenciones, con estacionamientos, calles internas y cercos. `J(u, v)` pasa píxeles de la satelital a tiles (giro de 14,3°). Saca los edificios de OSM que había ahí. `ChipaCentenario.casino` es la lista de puntos donde se para quien llega a la puerta del casino. Las fachadas `placas` y `acanalada` están en `lmDraw` (`render3d.js`).
- `game/quinta_limones.js` — Quinta Los Limones, en Santa Ana. `QUINTA_LIMONES` da la `entrada`, los `arboles` y el puesto de la `gansa`; los troncos no frenan.
- `game/otto.js` — puesto de Otto, el librero, en la Junín frente a la Plaza Vera. Usa el marco de la cuadra (`PLAZAS.junin`, de `centro.js`). `OTTO` da `espera`, `puesto` y `moto`.
- `game/zombies.js` — camioneta amarilla y paso `oleadas` (`total`): modelo `biohazard`, dónde estaciona (`mudar`), olas (`ola(n)`), armas que presta (`CAJA`) y el mundo post apocalíptico. Este último usa `Chipa.motor.vacio = true` (sin tránsito, vecinos ni policía) y `R3.apocalipsis(1)` (luz, niebla y color). `Chipa.zombies.activa` dice si está prendido. Una misión con `sinDador: true` no pone a nadie en la calle: se abre con `Chipa.missions.ofrecer(id)`.
- Peatones con vida propia: `p.monstruo`, `p.ia(p, dt)` y `p.resiste(daño, bala)` (ver `killPed` en `game.js`). Lo usan los zombies.
- `game/libros.js` — paso `libros` de las misiones: lectores que dicen qué buscan sin nombrar el libro.
- `game/lobizones.js` — los lobizones de las afueras: `PUESTOS` (lat, lon) es dónde espera cada paisano; `paso` es la pelea (acecha, se agacha, salta, se repone) y `golpe` la vida. Son monstruos (ver `killPed` en game.js): `p.radio` agranda a qué distancia le pegan las balas. El cuerpo es `bestia: true` en gente.js; `p.escala`, `p.inclina`, `p.garras` y `p.salto` lo posan. No salen durante una misión.
- `game/flecha.js` — la flecha guía (se ve grande en el cartel de misión, arriba; las marcas van en el asfalto): sigue `Chipa.gps` en cualquier misión que ponga `run.target`; `Chipa.flecha.rumbo` es el ángulo. Se apaga en Opciones.
- `game/missions_sec.js` — misiones secundarias (`MISSIONS_SEC`): mismo formato que las de historia, pero no suman a las 20 y llevan su propia línea en el álbum.
- `game/kit3d.js` — herramientas para modelar a mano (`KIT3D(A)`: caños, cajas, barandas, cascos de barco, láminas pintadas con luces de noche).
- `game/avion.js` — aviones (`C.cars` con `c.fly`): física, paracaídas, vuelo de bautismo. `game/corsos.js` — público, comparsas, batucada y baile (`player.baile`).
- `game/landmarks.js` — fichas de edificios emblemáticos (por nombre de OSM o puestos a mano en build_map.py).
- `game/index.html` — canvases `#screen` (2D) y `#screen3d` (WebGL), HUD en DOM, título.
- Para probar: `python -m http.server 8765 --directory game` → http://localhost:8765 (ya suele estar corriendo).
- Consola: `window.__freeze = true` pausa; `window.__game` expone estado; `__game.R3.render()` dibuja un frame.
- Idioma de todo el texto del juego y comentarios: español rioplatense (voseo), con sabor correntino.

## API para módulos: `window.Chipa`

Se crea al final de game.js (evento `chipa-ready`). Los módulos nuevos se cargan **después** de game.js.

| Campo | Qué es |
|---|---|
| `hooks.update` | array de `f(dt)`: se llaman en cada paso de simulación (60/s) mientras se juega |
| `hooks.interact` | array de `f(playerCar)`: al apretar ENTER/F. Si una devuelve `true`, se consume (no roba/baja del auto) |
| `hooks.keydown` | array de `f(e)`: si devuelve `true` el juego no procesa la tecla |
| `hooks.render2d` | reservado (modo 2D sin WebGL) |
| `markers` | array de `{x, y, color, label, r}` (px del mundo). El minimapa los dibuja (en el borde si están lejos); el render 3D los muestra como columnas de luz |
| `openModal(owner)` / `closeModal()` | pantalla completa propia (escena 3D, minijuego): pausa y oculta el mundo; el módulo dibuja en su propio canvas y maneja sus teclas |
| `player`, `cars`, `peds`, `cam`, `MD`, `TS`, `VTYPE`, `CAR_COLORS`, `WEAPONS`, `BLD` | estado vivo |
| `graph` | red vial: `nx, ny` (nodos en px), `ea, eb, ef, edx, edy, elen, out, DRIVE_EDGES` (aristas) |
| `tileAt, tileAtPx, solidPx, SOLID, T` | tiles |
| `makeCar(x, y, a, {type, color, spr, mode, npc})`, `makePed`, `killPed`, `explode`, `damageCar`, `crime(n)`, `wantedLevel()`, `clearPolice()`, `showMsg(text, secs, big)`, `sfx`, `respawn` | acciones |
| `carSprite, busSprite, pedSprites, randomOutfit` | sprites (canvas) |
| `nearestDriveEdge, nearestNode, findPath(sx,sy,tx,ty), streetName(x,y), lanePoint, laneInfo` | navegación |
| `ll2px(lat, lon)` → `[x, y]`, `px2ll(x, y)`, `metersToPx(m)` | coordenadas |
| `isDown(...codes)`, `wasHit(...codes)` | teclado (KeyboardEvent.code) |
| `teleport(x, y)` | mueve al jugador (o su auto) y la cámara |
| `vida` | API de vida de ciudad (`vida.js`): `S` (estado guardado), `LUGARES`, `CHIPAS`, `VENDEDORAS`, `setHora(h)`, `say(quien, texto, segs)` (globo de texto sobre un peatón), `job` (changa activa) y `startJob()` |

Vehículos nuevos: agregá la entrada a `Chipa.VTYPE` (`{w, l, maxv, acc, grip}` en px) y pasá tu propio sprite en `makeCar(..., {type, spr})`. El sprite es un canvas de `w × l` px mirando hacia la derecha (+x)… copiá la convención de `carSprite` en game.js.

### Convenciones nuevas del render

- **La gente la dibuja `game/gente.js`** (`window.GENTE`). Un aspecto (`look`) es `{ skin, hair, shirt, pants }` más lo que se quiera: `cuerpo`, `figura`, `pelo`, `arriba`, `abajo`, `gorro`, `extras`… (la lista está al principio del archivo). El mismo aspecto sirve en la ciudad, en las escenas (`U.person`; para quien juega, `U.jugador(ropaDeLaEscena)`) y en los retratos (`GENTE.foto`). Vecinos al azar: `GENTE.TIPOS` y las mezclas por zona y hora en `MEZCLA`. Personajes jugables: `GENTE.JUGADORES`. Policías a pie: `GENTE.policia(rol)`.
- `p.aro = color` le dibuja a un peatón el aro giratorio y el signo de quien da una misión.
- Un peatón se dibuja como muñeco 3D si su `spr` tiene el campo `o` (colores: `shirt`, `pants`, `skin`, `hair`) y no tiene `mission: true`.
- Los peatones con `mission: true` se dibujan como cartelito parado, mirando a la cámara.
- `stand: true` en un peatón `dead` lo dibuja de pie (así están hechas las vendedoras de chipá).
- `canasto: true` le agrega un canasto al peatón.
- Un vehículo nuevo se registra con `VEHICULOS.tipo(id, ficha, modelo)` (ver la cabecera de `game/vehiculos.js`) y se crea con `makeCar(..., {type: id})`. Con `c.agua = true` navega (`game/lanchas.js`). Con `{spr}` propio queda `custom: true` y el taller no lo pinta.
- `R3.setDay(h)` cambia la luz según la hora (0 a 24). Lo llama `vida.js`.

## Reparto de archivos (para no pisarnos)

| Agente | Es dueño de | No toca |
|---|---|---|
| Guionista | `docs/misiones.md`, `game/missions_data.js` | código del motor |
| Misiones (motor) | `game/missions.js`, `game/index.html` (agrega los `<script>` y el CSS del HUD de misiones) | game.js, render3d.js |
| Escenas 3D | `game/scenes.js` (+ `game/scenes/*` si hace falta) | game.js, render3d.js, index.html |
| Fútbol | `game/futbol.js` | game.js, render3d.js, index.html |
| Gráficos | `game/render3d.js`; en `game/game.js` SOLO las secciones TEXTURAS, EDIFICIOS (dibujo 2D de techos) y CHUNKS (`buildChunk`, `getChunk`) | el resto de game.js |
| Mapa | `tools/build_map.py`, `game/landmarks.js`, `game/map.js` (regenerado) | game.js, render3d.js |
| Vida de ciudad | `game/vida.js` | `game.js`, `render3d.js` |
| Orquestador | el resto de `game/game.js` (IA, cámara, API), integración | — |

Nadie hace commits: el orquestador integra y commitea. Si necesitás algo de un archivo ajeno, dejalo anotado en tu informe final ("pedido al orquestador: ...").

## Catálogo de escenas y minijuegos (ids compartidos)

Las misiones los llaman por id; el módulo devuelve una Promise con el resultado.

**Misiones que se encuentran** (`game/secretas.js`, 5): no figuran en la lista de misiones. Aparecen al pasar cerca de quien
te espera, quedan con ★ en el mapa, en el cuaderno (G) y en Minijuegos, y se guardan en `vida.S.secretas`. Escenas: `carcel`,
`pesca`, `cementerio`, `changos`; la quinta es el caminante, que anda por la red de calles (personaje inventado: no ponerle
nombre ni rasgos de nadie real). El cementerio y el shopping se ubican con `MAPDATA.poi.cementerio` y `MAPDATA.poi.centenario`
(o por el nombre del edificio o lugar); mientras el mapa no los tenga, esas dos se juegan desde Minijuegos.

Opciones al registrar una escena: `smooth: true` (resolución completa y tipografía del HUD nuevo), `correr: true` (stick a
fondo = SHIFT) y `touch: { big, small }` (botones propios en el celular). `st.panel(w, h, draw(g, t), key(code))` abre una
lámina 2D (nota, candado) y resuelve cuando `key` devuelve `true`.

`Chipa.scenes.play(id, opts)` → `Promise<{ok: boolean, score?, data?}>` (scenes.js)

| id | Qué es | Vista |
|---|---|---|
| `casa_gobierno` | Interior de la Casa de Gobierno: salones, despachos, expedientes. Puzzle (encontrar/ordenar expedientes, abrir la caja fuerte con pistas) | tercera persona |
| `patagonia` | Bar/cervecería Patagonia en la Costanera: partida de **truco** por turnos contra un personaje | primera persona en la mesa |
| `casino` | Salón del Casino de la Costanera: slots, 21, ruleta, Texas hold'em, punto y banca, dados y rueda de la fortuna, con la plata del juego | tercera persona en el salón, primera persona en las mesas |
| `casino_centenario` | Casino del Centenario: escenario con comparseras, carrera de yacarés, 21, ruleta, hold'em, punto y banca y slots | tercera persona en el salón, primera persona en las mesas |
| `trabajo` | Oficina del jugador (manzana Bolívar / Belgrano / P. Borgatti / Don Bosco): briefing + puzzle de tablero eléctrico | tercera persona |
| `tunel` | Túneles coloniales bajo las iglesias (entrada en La Merced / Cruz de los Milagros): laberinto con antorcha, trampas y salida al río | primera persona (dungeon crawler) |
| `higuera` | Cuevas bajo las raíces de la Higuera de la India del Parque Mitre: tesoros de la Guerra de la Triple Alianza | tercera persona |
| `campanario` | Campanario de Santa Ana: repetir la melodía tirando de cuatro sogas | tercera persona |
| `santuario` | Altarcito rojo del Gauchito Gil: ofrenda y acertijo | tercera persona |

`Chipa.futbol.play(opts)` → `Promise<{ok, golesJugador, golesRival}>` (futbol.js): fútbol 5 o 7 visto desde arriba, una tecla patea y otra pasa.

Los otros deportes, para usarlos desde una misión:
- `Chipa.golf.play({ hoyos: [18], rival, dificultad: 1..10, titulo, intro, empateGana })` → `{ ok, golpes, golpesRival }`. Sin rival gana quien hace el par o menos. `GOLF.entrada` es la entrada, en px.
- `Chipa.basquet.partido({ rival, colores: [camiseta, vivo], dificultad, titulo, puntos: 15, segundos: 150, hora })` → `{ ok, puntos, rival }`.
- `Chipa.scenes.play('tenis' | 'padel', { rival, dificultad, titulo, juegos: 3, polvo, hora })` → `{ ok, data: { juegos: [vos, rival] } }`.
- Al salir con ESC, las escenas devuelven `{ ok: false, data: { quit: true } }`. `hora` es `'dia'`, `'tarde'` o `'noche'`.

## Tipos de jugabilidad en el mundo (motor de misiones)

Pasos que entiende `missions.js` (el guionista escribe las misiones con estos pasos; si hace falta otro, se agrega al motor):

`talk` (diálogo con retrato), `goto` (ir a un lugar, a pie o en vehículo), `vehicle` (subir a un vehículo de misión: `colectivo`, `basurero`, `remis`, `dpec`, o el que sea), `route` (recorrido con paradas y tiempo: colectivo en paradas, basurero juntando bolsas), `taxi` (levantar pasajero y llevarlo, con humor del pasajero), `collect` (juntar objetos en el mapa), `cables` (camioneta de la DPEC: frenar en postes y cortar cables manteniendo una tecla), `chase` (seguir o alcanzar un vehículo), `escape` (perder a la policía), `scene` (escena 3D por id), `futbol`, `timer`, `choice` (elección con consecuencias).

## Lugares (lat, lon)

- Casa de Gobierno: -27.4631, -58.8387 (verificar con OSM / `BLD` por nombre)
- Parque Mitre (Gomero/Higuera de la India): -27.45939, -58.82938
- Plaza de la Cruz: -27.47110, -58.84005; Iglesia de la Cruz de los Milagros: -27.47231, -58.84022 (Buenos Aires, Salta, Bolívar, Belgrano)
- Patagonia (jardín cervecero): Costanera y Tomás Edison, -27.46934, -58.85410
- Estadio de Huracán: -27.48373, -58.82983
- Trabajo del jugador: manzana Bolívar / Belgrano / Padre Borgatti / Don Bosco
- Casa del jugador: Guido Spano y Vélez Sarsfield
- Puente General Belgrano, La Unidad, Costanera (Marriott, Torre Ribera), IOSCor, estación de servicio 3 de Abril y Blas de la Vega

Las coordenadas aproximadas hay que confirmarlas con `Chipa.BLD` (buscar por `name`) o con los nodos de OSM.

## Formato de `game/missions_data.js` (contrato guionista ↔ motor)

```js
window.MISSIONS = [
  {
    id: 'm01_remis',            // único
    n: 1,                       // orden (dificultad ascendente: 1 = tutorial … 10 = final)
    title: 'El remís de Doña Chela',
    tagline: 'Una línea para el menú',
    giver: { name: 'Doña Chela', at: [-27.46, -58.83], look: { skin: '#c89a70', hair: '#3a2a1a', shirt: '#d84a8a', pants: '#2a2a4a' } },
    unlock: [],                 // ids de misiones previas necesarias
    reward: { money: 500 },
    steps: [ /* pasos, en orden */ ],
  },
];
// Lugares con nombre que pueden usar los pasos en vez de coordenadas:
window.MISSION_PLACES = { casa_gobierno: [-27.4631, -58.8387], /* ... */ };
```

Un lugar (`at`) es `[lat, lon]` o el nombre de una entrada de `MISSION_PLACES`. Campos comunes opcionales de cualquier paso: `hint` (texto del objetivo en el HUD), `time` (segundos límite; si se acaba, la misión falla), `onFail` (texto).

| `type` | Campos |
|---|---|
| `talk` | `who`, `lines: [string]` (o `[{who, text}]` para conversación), `look` opcional |
| `goto` | `at`, `r` (m, def. 12), `mode`: `'foot'` / `'vehicle'` / `'any'` |
| `vehicle` | `kind`: `colectivo` / `basurero` / `remis` / `dpec` / `patrullero` / `any`, `at` (dónde aparece), `line` (para colectivo) |
| `route` | `stops: [{at, wait (s), label}]`, `kind`: `colectivo` (frenar y esperar en la parada) o `basura` (frenar al lado de las bolsas), `maxDamage` opcional |
| `taxi` | `pickup: at`, `dropoff: at`, `passenger: {name, look, mood: 'apurado'/'mareado'/'charlatán'/...}`, `lines: {start, mid, end}` |
| `collect` | `items: [{at, label}]`, `mode`, `icon` |
| `cables` | `poles: [{at}]`, `hold` (s manteniendo ESPACIO al lado del poste) |
| `chase` | `target: {kind, from: at, to: at}`, `goal`: `'follow'` (no perderlo de vista) o `'catch'` (chocarlo hasta frenarlo) |
| `escape` | `stars` (nivel de búsqueda inicial), `auto` (tipo de auto abierto que aparece cerca), `ventaja` (segundos sin que te persigan de cerca, 5 si no se pone) |
| `scene` | `id` (ver catálogo), `opts` (libre: dificultad, textos, etc.) |
| `futbol` | `opts: {rival, minutos, jugadores, dificultad 1-10, ritmo}` (`ritmo` 1 = velocidad vieja; si no se pone usa la de Opciones, 0.65) |
| `timer` | `secs`, `text` |
| `choice` | `prompt`, `options: [{text, set: {flag: valor}, goto: label opcional}]` |
| `cond` / `jump` | `flag`, `then`, `else` / `to`: el `label` de un paso |
| `cine` | `hora` opcional, `tomas: [{at, dx, dy, zoom, tilt, giro, secs, a: {…}, text, titulo, arriba, sub, golpe, gente, autos}]` |
| `acoso` | autos que te embisten: `at` (destino; sin él hay que frenarlos a todos), `n` a la vez, `total`, `aguante`, `vmax`, `frases` |
| `ruta12` | la obra de `window.RUTA12` con carga frágil: `carga`, `frases`, `hitos: [[0-1, who, texto]]`, `gomeria`, `ritmo` (px/s del reloj) |
| `foto` | `blancos: [{who, at, ronda: [[dx, dy]], titulo, linea}]`: acercarse por fuera del cono y quedarse quieto |
| `romper` | `carteles: [{at, texto, sub, linea}]`, `plata`: pasarlos por arriba con envión o con explosivos |
| `vuelo` | `aros: [{at, alto: 0-1 del techo del avión}]`, `salto: {at, r}` en paracaídas |
| `rio` | `por: [lugares]`, `pegado` (s), `kind`: seguir una embarcación sin despegarse |
| `corso`, `golf`, `campana` | `pide` (0-1 de público) · `opts` de `Chipa.golf.play` · `veces`, `voces` |
| `viaje` | `desde`, `at`, `antes` (m): elipsis; reaparecés en auto a esa distancia del destino |
| `libros` | `libros: [{id, t, a}]`, `entregas: [{who, at, look, zona, libro, pide, no, gracias}]`, `propina`: repartir en cualquier orden, eligiendo entre tres; los golpes los gastan y al reintentar vale lo entregado |
| `limones` | `pide`, `time`, `vel` (px/s de la gansa): sacudir los limoneros quieto al lado y juntar lo que cae; cada picotazo tira dos |
| `marca` | `f(run)`: anota algo en `run.stats` para las medallas |

**Presentación de las misiones:** `game/cine.js` (`CINE`) maneja la cámara de las charlas y las tomas, la tapa de El Chamigo y el álbum.
Los tipos de paso nuevos viven en `game/misiones_pasos.js` y se registran con `Chipa.missions.motor` (`STEPS`, `ACCION`). Cada misión puede
traer `par` (segundos), `extra: {t, f(run)}` y `diario: {titulo, bajada}`. Las escenas 3D se dibujan a 432, 720 o 1080 líneas según la calidad.

**Reintentos:** cada paso jugable guarda un punto de control (lugar, vehículo, flags) y ENTER reintenta desde ahí. Cada fallo del mismo paso lo afloja: +20% de reloj, −1★ y 2 s más de ventaja en las fugas, −1 de dificultad en escenas y fútbol (el fútbol puede bajar hasta −3).

**API nueva:** `Chipa.gps` (`[[x, y], …]` o `null`: camino amarillo en el minimapa), `Chipa.evade` (0 a 1, cuánto falta para perder a la policía), `Chipa.ventaja(s)`.
