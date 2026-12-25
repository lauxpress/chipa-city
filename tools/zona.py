"""Área del juego y proyección, compartidas por todos los scripts de tools/.

El mapa original cubría solo el centro. Al agrandarlo, la proyección y el borde oeste quedaron iguales y el borde norte
subió un número entero de tiles (DESPL): así las coordenadas en tiles que se midieron a mano sobre el mapa original
siguen valiendo, sumándoles DESPL.
"""
import math

TILE_M = 2.25  # metros por tile
BBOX0 = (-27.4850, -58.8720, -27.4520, -58.8150)  # el mapa original (centro): sur, oeste, norte, este
LAT0 = (BBOX0[0] + BBOX0[2]) / 2                  # latitud de referencia de la proyección (no cambiarla)
MX = math.cos(math.radians(LAT0)) * 111320.0
MY = 110574.0
DESPL = (0, 909)                                  # tiles que se corrió el origen respecto del mapa original
W0 = int(round((BBOX0[3] - BBOX0[1]) * MX / TILE_M)); H0 = int(round((BBOX0[2] - BBOX0[0]) * MY / TILE_M))
# hasta Santa Ana de los Guácaras por el este, el cementerio San Juan Bautista por el sur y el aeropuerto por el norte
BBOX = (-27.4935, BBOX0[1] - DESPL[0] * TILE_M / MX, BBOX0[2] + DESPL[1] * TILE_M / MY, -58.6420)
W = int(round((BBOX[3] - BBOX[1]) * MX / TILE_M))
H = int(round((BBOX[2] - BBOX[0]) * MY / TILE_M))


def proj(lat, lon):
    return ((lon - BBOX[1]) * MX / TILE_M, (BBOX[2] - lat) * MY / TILE_M)
