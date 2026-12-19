# Ocho Vetas (nombre provisional)

RPG de exploración y botín para un jugador, 2D pixel art visto desde arriba. Proyecto personal del usuario; se le habla en español.

- La visión, el sistema de objetos y las ideas apartadas están en `IDEAS.md`. Leerlo antes de proponer cambios de diseño.
- Se trabaja por fases y alcances. El plan de trabajo se define con el usuario después de que pruebe cada entrega.
- El juego es original: otros juegos sirven solo de referencia de género, no se copian nombres, personajes ni arte.

## Técnica

- HTML + JavaScript sin dependencias ni paso de compilación. Se juega abriendo `index.html` con doble clic, así que debe funcionar desde `file://`: scripts clásicos (no módulos ES), sin `fetch` de archivos locales, sin imágenes externas.
- Todo cuelga del objeto global `G`. Orden de carga: `util`, `data`, `sprites`, `items`, `world`, `entities`, `systems`, `jefes`, `audio`, `touch`, `ui`, `main`.
- Los números y el contenido (objetos, materiales, enemigos, zonas, reliquias) viven en `js/data.js`.
- `js/systems.js` tiene lo que no es pelea: desafíos, bestias (domar, montar, compañero), recolección, recetas, casa y huerto, viaje rápido y portal. `js/audio.js` hace el sonido con osciladores.
- Los calabozos son un tercer "mundo" temporal (`G.wi === 2`, descrito en `G.dunWd`, generado por `G.genDungeon`); no se guardan. Para saber en qué mundo cuenta lo que pasa (fuerza de enemigos, botín, reliquias) usar `G.tier()`, no `G.wi`.
- La Grieta es un calabozo sin fondo (`G.enterRift`, `G.RIFT` en `js/data.js`): usa el mismo generador, con `G.dun.rift` = profundidad. Dentro, `G.riftDepth()` > 0 y `G.enemyMult` devuelve `G.riftMult(profundidad)` sin importar el nivel. Sus jefes no cuentan como vencer al del mundo; ahí siguen saliendo `jefe` y `reina` con su pelea vieja (`ai: 'boss'`), mientras que el Señor del Yermo que se invoca es otro enemigo, `yermo`.
- La cadena de jefes está en `js/jefes.js`, con sus datos al final de `js/data.js` (`G.CAVES`, `G.TROPHIES`, `G.BOSSES`, `G.SETS`). Un mundo la tiene si lleva `chain` en `G.WORLDS`; hoy solo el primero. `G.placeChain` pone cuevas y altares al final de `G.genWorld` sin tocar el generador de azar, para que el resto del mapa no cambie: lo nuevo que se coloque en el mapa debe ir igual.
- Cuevas y arenas también son `G.wi === 2`: una cueva lleva `G.dun.cave`; la arena de un jefe, `G.dun.arena` y `G.dun.tier` (0 bronce, 1 plata, 2 oro), la genera `G.genArena` y ahí `G.enemyMult` devuelve la fuerza de esa dificultad. El jefe de arena usa `ai: 'arena'` y se describe con `mech` (rondas, defensas, oleadas y repertorio); sus defensas usan `ai: 'part'`. `e.inv` = inmune; `e.floor` = vida de la que no baja hasta la siguiente ronda.
- Artefactos (`G.codex.arts`), cabezas (`G.codex.heads`: la mejor dificultad + 1) y cuevas encontradas (`G.codex.caves`) van en el códice; los trofeos y esencias, en `G.troph`. Las piezas de la armadura de un jefe son únicos con `set`: no caen al azar (no están en `G.UNIQ_KEYS`) y las forja la herrera.
- Modo de prueba: `?prueba`, `?prueba=2` o `?prueba=3` en la dirección (`G.testLevel`, `G.setupTest`). No lee ni escribe la partida guardada (`G.noSave`, `G.codex.test`); sirve para probar cuevas y jefes y para tomar capturas.
- Un objeto puede llevar `q` (estrellas, 0 a 3: `G.QM`, `G.QN`) y `u` (clave de `G.UNIQUES`). Los únicos tienen segunda veta (`G.mat2(it)`) y cambian campos del objeto base: para saber cómo se comporta un objeto usar `G.baseOf(it)`, no `G.BASES[it.base]`; para saber si tiene un material, `G.hasMat(it, m)`.
- La resonancia (`G.RESON`) se calcula en `G.calcStats` y queda en `P.stats.reson`.
- Los enemigos complicados (escudo, estallar, invocar, curar, teletransporte, charcos, dividirse) se definen con campos en `G.ENEMIES` y su forma de pelear está en el objeto `AI` de `js/entities.js`. Los invocados llevan `summoned` y se borran al morir.
- Solo se doman las bestias de guarida (`e.den`), no los animales salvajes. Cada enemigo tiene dibujos con sufijo: `_e` élite, `_d` de guarida, `_m` mítico.
- `js/touch.js` pone los controles táctiles. `G.touch.on` = el equipo tiene pantalla táctil; `G.touch.using` = se está jugando con los dedos ahora (se apaga al mover el mouse). Todo lo que dependa del modo debe mirar `using`, porque hay laptops táctiles. En teléfonos (sin puntero fino) `using` queda encendido siempre. Ningún texto debe nombrar teclas cuando `using` está encendido: en `js/ui.js` se usa `K(textoTeclado, textoDedos)` y en el HTML la clase `keys`.
- Hay dos distribuciones de interfaz sobre el mismo juego: la de computadora y el perfil de celular, que es la clase `body.movil` (la pone `resize()` en `js/main.js` cuando el lado corto de la pantalla mide menos de 600). Lo de celular se arregla en el bloque `body.movil` de `index.html`, sin tocar la de computadora. Decisión del usuario: un solo juego con dos distribuciones, no dos versiones separadas.
- La interfaz se encoge con las variables CSS `--us` (elementos fijos) y `--ps` (paneles), que calcula `resize()`. El lienzo usa pixeles reales de pantalla (`G.dpr`, hasta 2): las coordenadas del mouse se multiplican por `G.dpr`.
- Se puede instalar como app desde la dirección web: `manifest.webmanifest`, `sw.js` (red primero, copia guardada si no hay conexión) y los iconos de `iconos/`, que genera `herramientas/hacer_iconos.py`. Todo eso solo se activa con `https:`; al abrir `index.html` con doble clic no interviene. Si se agrega un archivo `.js` nuevo, sumarlo a la lista de `sw.js`.
- El proyecto está en git, con remoto en GitHub (`origin`, rama `main`). Guardar con un commit después de cada entrega que funcione. El repositorio es público y GitHub Pages publica la rama `main` en https://eliothcruz.github.io/Ocho-Vetas/ (tarda un par de minutos tras cada push). El correo de los commits es la dirección privada de GitHub, configurada solo en este repositorio: no cambiarla.
- Hay dos mundos (`G.WORLDS`); `G.setWorld(i)` regenera el mapa, cambia `G.ZONES` y vuelve a construir los dibujos con la paleta de ese mundo. La fuerza de los enemigos sale de `G.enemyMult(nivel)`, no de `G.LV` directo.
- Todo el arte se dibuja por código en `js/sprites.js`. Las plantillas se sombrean solas (luz arriba a la izquierda).
- Los humanos tienen tres vistas (frente, espalda, perfil). El arma se dibuja aparte, en la mano: postura de descanso a un lado del cuerpo y golpes girando alrededor del torso (`G.restPose`, `G.drawHeld` en `js/main.js`).
- El manual del juego (tecla H) se arma en `js/ui.js` leyendo `js/data.js`; si se agrega un campo nuevo a los datos, mostrarlo ahí.
- La luz, el día y la noche y las partículas de ambiente están en `js/main.js` (mapa de luz que se multiplica sobre la escena).
- Preferencia del usuario para la interfaz: más imagen y menos texto (corazones, iconos, tarjetas de botín).
- El campamento tiene 8 niveles (`G.CAMP` en `js/data.js`) y edificios que se mejoran por separado (`G.BUILD`; `G.build` guarda el escalón de cada uno, 0 = el primero; `G.upgradeBuild`). Lo que dan el nivel y los edificios se lee siempre con `G.campStat(clave, valorPorDefecto)`. La muralla se dibuja con `S.walls[G.build.muralla]`; fragua, mercado, taberna, casa y torres tienen un dibujo por aspecto y `G.render` elige cuál. Si se agrega un edificio, ponerlo al final del bloque del campamento en `G.genWorld`, para no mover lo demás.
- Tras cambiar de mundo (`G.setWorld`) se ignora `G.interact` por un momento (`G.noActUntil`) y al salir de un calabozo quedas a unos pasos de la entrada: en teléfono un toque repetido volvía a entrar. El baúl es `G.stash`, las opciones `G.opts`.
- En el campamento los edificios son altos y tapan lo que queda detrás: las cosas y la gente van a un lado (`freeBeside` en `js/world.js`), no entre el edificio y la plaza.
- El guardado va en `localStorage` con la clave `ochovetas_save_v1`. Todos los campos agregados después de la primera versión son opcionales al cargar. Si cambia el tamaño del mapa (`G.W`), al cargar se descarta la posición y lo descubierto, y se conserva lo demás. Si cambia el formato de los objetos, mantener compatibilidad o subir la versión de la clave.

## Probar

- Sintaxis: `node --check js/<archivo>.js`.
- En navegador: servir la carpeta en `127.0.0.1` (por ejemplo `python -m http.server 8931 --bind 127.0.0.1`; revisar antes que el puerto esté libre). El navegador guarda copia de los `.js`: tras editar, forzar la recarga (por ejemplo `fetch(archivo, {cache: 'reload'})` y luego recargar) y abrirla. `G.step(dt)` avanza la simulación a mano y `G.render()` dibuja, útil para pruebas automáticas.
