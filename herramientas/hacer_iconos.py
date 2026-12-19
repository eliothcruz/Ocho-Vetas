# -*- coding: utf-8 -*-
"""Dibuja el icono de la app (una espada de oro en pixel art) y lo guarda como PNG en varios tamaños.
No usa ninguna librería: escribe el PNG a mano. Correr desde la carpeta del proyecto:  python herramientas/hacer_iconos.py"""
import os, struct, zlib

ARTE = [
    "....................",
    "....................",
    "....................",
    "..............LL....",
    ".............LmL....",
    "............LmL.....",
    "...........LmL......",
    "..........LmL.......",
    ".........LmL........",
    "....y...LmL.........",
    "....yy.LmL..........",
    ".....yyyL...........",
    ".....hyyy...........",
    "....hh.yy...........",
    "...hh...y...........",
    "...h................",
    "....................",
    "....................",
    "....................",
    "....................",
]
COLOR = {'.': (27, 21, 48), 'L': (255, 240, 160), 'm': (242, 194, 48), 'y': (200, 134, 42), 'h': (138, 90, 44)}
BORDE = (13, 11, 18)

def png(tam):
    n = len(ARTE)
    filas = b''
    for y in range(tam):
        fila = bytearray([0])  # filtro 0
        for x in range(tam):
            c = COLOR[ARTE[y * n // tam][x * n // tam]]
            # contorno oscuro alrededor de la espada, para que resalte
            if c == COLOR['.']:
                cy, cx = y * n // tam, x * n // tam
                for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                    yy, xx = cy + dy, cx + dx
                    if 0 <= yy < n and 0 <= xx < n and ARTE[yy][xx] != '.':
                        c = BORDE
                        break
            fila += bytes(c)
        filas += bytes(fila)
    def trozo(tipo, datos):
        return struct.pack('>I', len(datos)) + tipo + datos + struct.pack('>I', zlib.crc32(tipo + datos) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + trozo(b'IHDR', struct.pack('>IIBBBBB', tam, tam, 8, 2, 0, 0, 0)) + trozo(b'IDAT', zlib.compress(filas, 9)) + trozo(b'IEND', b'')

os.makedirs('iconos', exist_ok=True)
for nombre, tam in (('icono-192.png', 192), ('icono-512.png', 512), ('icono-180.png', 180)):
    with open(os.path.join('iconos', nombre), 'wb') as f:
        f.write(png(tam))
    print(nombre, tam)
