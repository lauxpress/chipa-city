# Servidor de salas (pasear juntos)

`salas.js` conecta a los jugadores de una misma sala, hasta 8. No simula la ciudad ni guarda nada en disco: recibe dónde está
cada uno y se lo pasa a los demás. En el duelo, además, lleva la vida, los puntos y el reloj, en memoria. Corre en Cloudflare (Workers y Durable Objects); la configuración está en `wrangler.jsonc`, en la raíz.

El mismo Worker también publica la carpeta `game/`, así que su dirección `chipa-city.CUENTA.workers.dev` es una copia del juego
con el modo online. El sitio de GitHub Pages no cambia: allá la opción no aparece mientras `PUBLICO`, en `game/online.js`, esté
vacío. Para prenderla en GitHub Pages, poner ahí esa dirección, sin `https://`.

## Probar en la compu

    npx wrangler dev --port 8787
    node tools/probar_salas.js        (en otra consola)

El juego queda en http://localhost:8787. Con dos ventanas alcanza para verse.

Contra Cloudflare: `node tools/probar_salas.js wss://DIRECCION`.

Mientras el PR esté abierto, Cloudflare arma una vista previa de la rama con cada cambio; la dirección queda en un comentario del PR.
Las ramas que no tienen `wrangler.jsonc` fallan ahí, sin efecto sobre el juego publicado.

## Qué viaja

Nombre, personaje, posición, ángulo y vehículo. Hasta 10 avisos por segundo en movimiento y uno por segundo quieto. No hay chat.
Los demás jugadores no chocan ni reciben tiros, y el tránsito, la policía, la hora y las misiones son de cada uno.
