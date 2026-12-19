# Ocho Vetas — ideas del proyecto

> "Ocho Vetas" es un nombre provisional (por los 8 materiales). Se puede cambiar cuando quieras.

## La idea en una frase

Un RPG de exploración y botín para un solo jugador, hecho para mí: salir a un mundo, encontrar cosas al azar, y que algunas sean tan difíciles de conseguir que haya que intentarlo miles de veces.

## Referencias (solo como inspiración, el juego es propio)

- Juegos tipo MMO de mundo abierto: zonas por nivel de riesgo, salir a farmear, mejorar equipo.
- Juegos de botín con rarezas: común, raro, épico, legendario.
- Juegos de materiales escalonados: la misma espada en hierro, oro, obsidiana.
- Juegos de disparos vistos desde arriba: cámara cenital, apuntar con el mouse.
- MMO clásicos: monturas (algunas rarísimas) y desafíos o encargos que cumplir.
- Juegos de aldea que sube de nivel: un ayuntamiento que al mejorar desbloquea edificios.
- Juegos de bloques y supervivencia: casa propia, cofres para guardar cosas, granja, recetas, otras dimensiones.
- Juegos donde se doman animales con comida y habilidad, para montarlos o que peleen contigo.

## Pilares

1. **Explorar un mundo** generado, con zonas cada vez más peligrosas.
2. **Encontrar objetos al azar**, muchísimos y que se sientan distintos.
3. **Cosas muy difíciles de conseguir**, de las que salen una vez entre miles.
4. **Gente mala**: enemigos y NPCs que se mueven y actúan por su cuenta.
5. **Para un jugador**. Sin multijugador, sin servidores.
6. **Arte 2D en pixel art básico**, vista desde arriba.

## Sistema de objetos

La idea central: **no** millones de objetos genéricos, sino unos **100 objetos base** que se sientan distintos, y que cada uno exista en varios materiales, niveles y rarezas.

| Capa | Cuántos | Qué cambia |
|---|---|---|
| Objeto base | Meta: ~100 (prototipo: 28) | Cómo se usa: una daga no se juega igual que un martillo o un trabuco |
| Material | 8 | **El poder especial** del objeto |
| Nivel | 8 | Los números (daño, armadura, vida) |
| Rareza | 5 | Qué tan fuerte es el poder del material y cuántos atributos extra trae |
| Atributos extra | 10 tipos, hasta 4 por objeto | Bonos al azar: daño, crítico, suerte, robo de vida, etc. |

### Los 8 materiales y su poder

El material es lo que hace que el objeto se sienta distinto. En armas da un poder al golpear; en armadura y accesorios da un efecto pasivo.

| Material | En armas | En armadura / accesorios |
|---|---|---|
| Hierro | Solo pega, pero pega +15% más duro | +25% de armadura en esa pieza |
| Bronce | Empuja fuerte y aturde | Más vida |
| Plata | Roba vida con cada golpe | Regeneración de vida |
| Jade | Envenena | Envenena a quien te golpea |
| Oro | Onda expansiva en cada golpe | Más suerte |
| Fulgurita | Rayo que salta entre enemigos | Más velocidad de movimiento |
| Escarcha | Ralentiza y puede congelar | Ralentiza a quien te golpea |
| Obsidiana | Prende fuego y ataca 25% más rápido | Quema a quien te golpea |

Los materiales buenos casi no salen en las zonas fáciles: una pieza de obsidiana en la primera zona es 1 de cada 1,000 objetos.

### Las 5 rarezas

Común, Poco común, Raro, Épico, Legendario. A mayor rareza: mejores números, el poder del material pega más fuerte y el objeto trae más atributos extra (0, 1, 2, 3 y 4).

### Cuántos objetos distintos hay hoy

- 28 bases × 8 materiales = **224 objetos con nombre propio** (Espada de Oro, Trabuco de Obsidiana…). Esto es lo que se colecciona en el Códice.
- × 8 niveles × 5 rarezas = 8,960 variantes.
- Contando las combinaciones de atributos extra: unas **690 mil**. Contando además los valores que saca cada atributo: decenas de millones.

### Las 28 bases del prototipo

- **Cuerpo a cuerpo (8):** Espada, Mandoble, Daga, Hacha, Martillo, Lanza, Guadaña, Maza.
- **A distancia (8):** Arco, Ballesta, Bastón, Varita, Cuchillas, Disco, Trabuco, Honda.
- **Cabeza (3):** Capucha, Casco, Yelmo.
- **Pecho (3):** Túnica, Cota, Coraza.
- **Pies (3):** Sandalias, Botas, Grebas.
- **Accesorios (3):** Anillo, Amuleto, Talismán.

### Reliquias

Objetos únicos que no se equipan: al encontrarlos dan un bono permanente. Son lo más difícil del juego, con probabilidades de 1 entre 800 hasta 1 entre 3,000 por enemigo, cada una en su zona.

## Mundo

- Primer mundo: un mapa grande con un **campamento seguro** en el centro y 4 zonas en anillos hacia afuera.
  1. Pradera del Alba (niveles 1-2)
  2. Bosque Susurrante (niveles 3-4)
  3. Ciénaga Marchita (niveles 5-6)
  4. Yermo de Obsidiana (niveles 7-8), con un jefe.
- Mapa que se va descubriendo al caminar.
- Cofres repartidos, campamentos de bandidos, enemigos de élite.

## Enemigos y NPCs

- Enemigos con comportamiento propio: vagan por su zona, te detectan, llaman a su grupo, te persiguen y regresan a casa si te alejas.
- Tipos distintos de pelea: cuerpo a cuerpo, embestida (lobos), arqueros que guardan distancia, brujos, brutos con golpe en área, espectros que atraviesan paredes.
- Los bandidos huyen cuando están por morir.
- Todos avisan antes de pegar, para poder esquivar.
- En el campamento: mercader, herrera y aldeanos que caminan por ahí.

## Qué trae el prototipo 0.1

- Moverse, apuntar, atacar, esquivar, pociones.
- Las 28 bases, los 8 materiales con su poder, 8 niveles, 5 rarezas, atributos extra.
- El primer mundo completo con sus 4 zonas, cofres, campamentos de bandidos, élites y un jefe.
- 11 tipos de enemigo.
- Inventario, equipo, comparación de objetos.
- Campamento: vender, comprar pociones, subir de nivel un objeto.
- Códice de colección (224 objetos + 6 reliquias).
- Minimapa con zonas por descubrir.
- Guardado automático.

## Qué cambió en el prototipo 0.2 (pasada de diseño)

Salió de la primera prueba: el juego funcionaba, pero se veía plano y con demasiado texto.

- Personajes más grandes y sombreados, con cabezas distintas (máscara, calavera, sombrero, yelmo, cuernos) y caminata de 4 cuadros.
- El arma en la mano se dibuja aparte, gira hacia donde apuntas y deja una estela al golpear.
- Terreno con bordes entre suelos, adornos (pasto, hongos, huesos, juncos, grietas con brasa) y sombras.
- Luz: fogatas, antorchas, lava y botín raro iluminan; hay día y noche (un día dura 7 minutos).
- Partículas de ambiente por zona: polen, luciérnagas, esporas, brasas y humo.
- Campamento nuevo: empalizada con 4 puertas, plaza empedrada, fogata, puesto del mercader, fragua, pozo, tiendas, estandartes y guardias.
- Interfaz con más imagen y menos texto: corazones, insignia de nivel, moneda, casillas de arma y poción, tarjetas de botín con imagen y una línea de qué hace, inventario con el personaje al centro.
- Se quitó la barra de teclas de abajo (siguen en la ayuda, tecla H).

## Qué cambió en el prototipo 0.3

Salió de la segunda prueba: el arma se veía encima de la cabeza y el personaje no convencía.

- Los personajes tienen tres vistas: de frente, de espaldas y de perfil. Miran hacia donde apuntan o caminan.
- El arma va en la mano, a un lado del cuerpo. Al atacar, la mano gira alrededor del torso, así que el arma nunca cruza la cabeza.
- Los enemigos traen su arma en la mano, la levantan mientras avisan y la descargan al pegar. Los guardias llevan lanza y la herrera martillo.
- Los críticos se ven: número grande amarillo con estrella, destello y un pequeño temblor. Los golpes de onda de oro y de rayo tienen su color.
- Manual dentro del juego (tecla H), armado con los datos reales: armas, materiales, rarezas, niveles, zonas, enemigos, botín, campamento y personaje.

## Qué trae la Fase 1 — Tu base (hecha el 18 de diciembre de 2026)

- **Tu casa y el baúl:** una casa en el campamento con un baúl al lado. Guarda 60 objetos al inicio y hasta 220. Se puede guardar todo de un jalón, ordenar y vender desde ahí.
- **Fusión con la herrera:** 3 objetos del mismo tipo, material y nivel se vuelven 1 del siguiente nivel. Se conserva el mejor de los tres, con su rareza y sus atributos. Cuenta la mochila y el baúl, no lo equipado.
- **Filtro de botín** (desde el nivel 2 del campamento): eliges qué rarezas se venden solas al recogerlas. Nunca vende algo mejor que lo que traes puesto.
- **Ayuntamiento y niveles del campamento:** Campamento → Aldea → Poblado → Villa → Ciudadela (250, 900, 3,000 y 9,000 de oro). Cada nivel agranda el baúl y da algo: filtro, mejores precios, mochila más grande, herrera más barata, probabilidad de subir rareza al fusionar. El ayuntamiento cambia de carpa a casa de madera y a casona de piedra; aparecen jardineras, estandartes y faroles.
- La herrera tiene su propio panel (fusionar y subir de nivel con oro).

## Qué traen las Fases 2 a 5 (hechas el 18 de diciembre de 2026, de corrido)

El usuario pidió terminar todas las fases en un solo intento y retocarlas después. Cada una quedó en una primera versión jugable, probada con simulaciones pero no jugada a mano.

**Fase 2 — Mapa grande, desafíos y recompensas**
- El mapa pasó de 240 a 480 casillas por lado (cuatro veces el área). El minimapa muestra los alrededores; con M se ve el mundo entero.
- Fogatas de viajero (llama azul) junto a los caminos, doce por mundo, para viajar rápido entre ellas y el campamento.
- Ruinas con guardián élite y cofre mejor; altares que curan y dan una bendición temporal.
- Tablero de desafíos junto al ayuntamiento: tres a la vez (fácil, medio, difícil), con premio y seguimiento bajo el minimapa.
- Premios por primera vez (cada tipo de enemigo, primer élite, cada jefe, cada zona) y racha de mala suerte que se compensa.
- 22 objetos nuevos (50 en total): 13 armas y tres espacios de equipo nuevos (mano izquierda para escudos, guantes y capa). Los escudos pueden bloquear un golpe.
- 8 enemigos nuevos en el primer mundo: jabalí, ciervo, araña, cazador furtivo, oso, sapo gigante, gólem de obsidiana y ánima ígnea.

**Fase 3 — Bestias**
- Siete bestias domables. Se debilitan, se les da su comida y, si aceptan, van al establo.
- Una bestia sirve de montura (tecla F, más velocidad) o de compañero que pelea contigo.
- Bestias míticas: una de cada 250 salvajes; solo aceptan manjar.

**Fase 4 — Recolección, recetas, casa y huerto**
- Madera, piedra, bayas, hongos y cristal se recolectan con E; la carne la sueltan los animales.
- Siete recetas en tu casa: poción, manjar, dos tónicos y tres para forjar objetos.
- La casa y el huerto se mejoran con recursos. Los niveles 4 y 5 del campamento ahora también piden recursos.

**Fase 5 — Otra dimensión y sonido**
- Al vencer al Señor del Yermo se abre un portal a El Reverso: otro mundo del mismo tamaño, con sus 4 zonas, 8 enemigos, su jefa (la Reina del Reverso) y 4 reliquias.
- Calidad ★ Ascendido: objetos de El Reverso con números 50% más altos.
- Sonido y música hechos por código (tecla N para apagar).

**Lo que NO quedó hecho de lo planeado**
- Los ~100 objetos base: hay 50.
- Calabozos: no hay; las ruinas hacen ese papel por ahora.
- Granja: solo el huerto.
- Compañeros humanos: solo bestias.
- Balance: los números de todo lo nuevo son una primera propuesta.

## Qué cambió en la versión 1.1 (18 de diciembre de 2026)

Salió de la tercera prueba. El usuario jugó la versión 1.0 y pidió ajustes, y además lo que había quedado fuera.

**Ajustes pedidos**
- **Menos oro y recursos:** se ganaba demasiado. El oro de enemigos, cofres, ventas y desafíos bajó cerca de la mitad; cada árbol o roca da 1 en vez de 1 o 2, tarda más en volver a crecer y los animales sueltan menos carne.
- **Doma:** ya no se doman los animales salvajes. Solo las bestias especiales que viven en **guaridas**, custodiadas por una manada normal de su especie. Tienen nombre y colores propios (Lobo plateado, Ciervo blanco, Sapo dorado…). La forma mítica sale en una de cada 40.
- **Élites:** ya no son solo más grandes. Los humanos llevan penacho rojo, hombreras doradas y un arma mejor; las criaturas son más oscuras, con ojos rojos y púas. Cada uno tiene nombre (Capitán bandido, Lobo alfa, Archibrujo…) y habilidades según cómo pelea: golpe doble, doble embestida, abanico con anillo de proyectiles, esquirlas, grito que acelera a los suyos y furia con poca vida.
- **Jefe señalado:** el punto rojo del minimapa indica siempre hacia dónde está el jefe (ahí aparece el portal).

**Lo que faltaba**
- **Calabozos:** 20 entradas por mundo. Adentro hay de 6 a 8 salas en cadena, pasillos con pinchos, salas laterales con tesoro y un guardián al fondo. Cambian cada vez que se supera uno.
- **Más objetos:** de 50 a 72. Diez armas (tridente, hoz, mangual, vara, pico, arco corto, hacha arrojadiza, estrellas, cetro, boleadoras) y doce piezas de armadura y accesorios.
- **Granja:** el huerto ahora da parcelas donde eliges qué sembrar (bayas, hongos o raíz dorada, que da manjar) y hay un corral que da carne.
- **Compañeros humanos:** en la taberna del campamento se contratan una guerrera, un arquero y una curandera, y se suben de nivel con oro.

**Sigue pendiente**
- Jugar a mano y balancear todo lo nuevo. (Los 100 objetos base se alcanzaron en la versión 1.2.)

## Qué cambió en la versión 1.2 (18 de diciembre de 2026)

El usuario pidió llegar a los 100 objetos base y más enemigos, más complicados, sobre todo al llegar a un calabozo o a domar.

- **100 objetos base** (antes 72): 12 armas y 16 piezas de armadura y accesorios. Tres mecánicas de arma nuevas: golpe doble (espadas gemelas), remate (hacha de verdugo: doble daño a quien tiene poca vida) y emboscada (alfanje: doble daño a quien está entero).
- **8 enemigos con mecánicas propias** (36 en total):
  - Escudero: su escudo detiene casi todo de frente; hay que pegarle mientras ataca o está aturdido.
  - Mechero: corre hacia ti y estalla.
  - Nigromante: invoca esbirros; si cae, caen con él.
  - Chamán: cura a los suyos.
  - Acechasombras: reaparece a tu espalda.
  - Escupidor: sus disparos dejan charcos de veneno.
  - Limo madre: al morir se divide en dos.
- **Dónde se concentran:** cada sala de calabozo trae uno o dos de estos (más al fondo) y al guardián lo acompañan dos escuderos. Las guaridas tienen manada, un alfa élite y, desde la segunda zona, un chamán que cura también a la bestia. Las ruinas suman uno. En las zonas abiertas hay pocos.

## Qué cambió en la versión 1.13 — Zonas rojas, armadura de cada jefe y clima (2026-12-19)

Lo último que pidió el usuario antes de ponerse a jugar.

- **Zonas rojas** (`G.RED`): cuatro círculos por mundo, marcados con estacas de calavera y en el minimapa. Dentro los enemigos son 50% más fuertes y unos élites guardan el centro; dan el doble de oro, más suerte, una estrella más, el doble de trofeos y cinco veces más probabilidad de único.
- **Tumba** (decisión del usuario entre tres opciones): si caes en zona roja, lo puesto y la mochila quedan en una tumba ahí mismo y reapareces sin nada. Cualquier muerte antes de recogerla la borra para siempre. Sin arma se pelea a puños.
- **Armadura de cada jefe** (su idea): los seis jefes que no son el final sueltan la suya, una pieza por victoria y en orden (pecho, pies, guantes, cabeza), con 5% de una pieza extra y 1% de las cuatro de golpe. En plata y oro salen con más estrellas. Las de los jefes finales siguen forjándose con la herrera.
- **Clima:** lluvia, tormenta con relámpagos, niebla, nevada y lluvia de ceniza, según la zona. Solo se ve.
- Ideas que quedaron fuera: un cofre especial al centro de cada zona roja, que el clima afecte la pelea, retratos.

## Qué cambió en la versión 1.12 — La guía de inicio (2026-12-19)

El usuario se había perdido con las cuevas y los trofeos ("no entendí cuáles eran") y aprobó hacer la guía.

- **17 pasos, de uno en uno** (`G.GUIDE`): armadura, 10 enemigos, fogata de viajero, subir a Aldea, huerto, sembrar y cosechar, cocinar, calabozo, domar, compañero, primera cueva, primer artefacto, juntar lo de un jefe, primer jefe, Señor del Yermo, portal y La Grieta.
- **El paso actual** sale en una tarjeta bajo el minimapa, con cómo se hace y su premio. En celular solo el título; al tocarla se abre.
- **Hacia dónde ir:** una flecha verde junto al personaje y un punto que parpadea en el minimapa; ya cerca, una marca sobre el objetivo. La primera cueva oculta la señala directamente.
- **Partidas que ya iban avanzadas:** lo hecho al principio se salta; lo que ya estaba hecho más adelante se cobra de corrido con su premio.
- En el manual (pestaña Cómo jugar) está la lista completa y el botón para ocultarla. El modo de prueba no lleva guía.

## Qué cambió en la versión 1.11 — Barra de consumibles y cabezas colgando (2026-12-19)

Pedido del usuario: que lo cocinado se guarde ("sí me gustaría que los guardemos"), "una barra abajo como de varios objetos", más recetas ("nada más agregaste 5, nos vamos a quedar cortos") y que las cabezas de los jefes se vean colgando, "como decapitada", sin la caja de color.

- **Consumibles que se guardan** (`G.CONS`, `G.cons`): tónicos, comida y cosas para lanzar ya no se toman al hacerlos. No ocupan mochila.
- **Barra de abajo:** cuatro casillas junto al arma y la poción (teclas 1 a 4, o tocar la casilla). Lo nuevo entra solo a la primera libre; en tu casa o en la mochila se elige qué va en la barra. En celular las casillas vacías no se muestran.
- **21 recetas** en cuatro secciones. Nuevas: gran poción, aceite de filo, vino de sangre, té de la fortuna, ungüento de espinas, pan de gigante, y tres para lanzar (bomba de escarcha, frasco de fuego, saco de zarzas).
- **Cabezas de jefe:** cuelgan de una viga con ganchos, con su cuerda, un sello del color de la dificultad y el cuello cortado. En los paneles van sin caja, con el borde del color de la dificultad.
- Ideas que quedaron fuera: más de cuatro casillas, pociones que suelten los enemigos, recetas que se descubran en vez de estar todas desde el inicio.

## Qué cambió en la versión 1.10 — Cultivos y pociones (2026-12-19)

Pedido del usuario: "ya cuando vamos a tener los cultivos, para hacer pociones y todo eso". El huerto y las recetas ya existían; faltaba variedad y que se viera.

- **Cuatro cultivos nuevos** que solo se dan en las parcelas: trigo, flor de brasa y menta de escarcha (desde el Huerto) y loto lunar (Huerto grande). `need` en `G.CROPS` = nivel del huerto que pide.
- **Cinco recetas nuevas:** lote de tres pociones, estofado de roble (25% menos daño), brebaje de brasa (+20% de crítico), infusión de escarcha (cura 2.5% por segundo) y elixir lunar (segunda vida: te levantas una vez al caer).
- **El huerto se ve crecer** en el campamento, junto a tu casa: la cama de tierra crece con su nivel y cada parcela muestra lo sembrado en tres momentos (brote, creciendo, listo con brillo). Al acercarte cuando hay algo listo, se cosecha de una vez; si no, abre tu casa para sembrar.
- El modo de prueba (`?prueba`) trae la granja construida con una parcela de cada cosa.
- Ideas que quedaron fuera: regar o abonar para acelerar, plagas, vender cosechas, pociones que se guardan para tomarlas después (hoy los tónicos se toman al hacerlos).

## Qué cambió en la versión 1.9 — Cada jefe distinto y el campamento entero cambia (2026-12-19)

Pedido del usuario al ver la 1.8: "no quiero que todo se vea tan igual" (todos los jefes eran "rompe lo que tiene al lado y luego pégale") y más cambio visible en el campamento, "hasta la forma de las banderas, las sillas, el fuego".

- **Una mecánica por jefe.** Dos estilos en `AI.arena`: `shield` (inmune hasta romper defensas u horda) y `duel` (siempre se le puede pegar; cada uno con su truco, `gim`).
  - Madre de Raíces: raíces que vuelven a crecer (como estaba).
  - Heraldo de la Tormenta: canaliza una tormenta; se rompe haciéndole daño a tiempo.
  - Caudillo de la Horda: oleadas desde su trono (como estaba).
  - Señor del Yermo: armadura por partes pegada al cuerpo (dos hombreras y el yelmo); cada pieza rota lo debilita.
  - Colmena Carmesí: sus crías caminan hacia ella y la curan; se interceptan o se rompen los capullos.
  - Barquero de la Marisma: alterna entre cuerpo y espectro intocable que te persigue.
  - Sierpe del Glaciar: coraza por delante; se le pega de lado o por la espalda, sobre todo mientras escupe su aliento.
  - Reina del Reverso: se divide en reflejos idénticos; hay que encontrar a la verdadera.
- En los jefes `duel` las hordas de campeones llegan al empezar y en cada corte de vida, sin volverlo inmune.
- **Campamento:** el material sale del nivel (`G.campPal`: madera, madera reforzada, piedra, piedra con tejado azul, obsidiana) y lo siguen el piso de la plaza, bancas, estandartes, fogata, antorchas, jardineras, pozo, establo, tu casa, el ayuntamiento y la taberna. El mercado suma un puesto, luego otro y cajas, además de la carreta.
- Sin balancear a mano: en oro, con el equipo de `?prueba=3`, el programa de prueba muere muchísimas veces en los jefes de El Reverso.

## Qué cambió en la versión 1.8 — El Reverso y jefes más duros (2026-12-19)

Pedido del usuario tras probar la 1.7: que fragua, mercado y taberna sigan la paleta de la muralla y crezcan de verdad; cambiar a la jefa planta ("no me gustó su diseño en absoluto"); jefes más difíciles ("lo intenté en oro y estaba bien sencillo... salieron 2 hordas... que sean monstruos grandotes que me pongan a competir"); y la cadena de jefes en El Reverso.

- **Edificios con la misma paleta que la muralla:** madera, madera reforzada, piedra, piedra con tejado azul y obsidiana. Fragua, mercado y taberna tienen un aspecto por escalón, cada vez más grandes (segundo piso desde la piedra con tejado azul), y suman cosas alrededor: otro puesto y una carreta en el mercado, un armero junto a la fragua, una terraza en la taberna. La casa y el ayuntamiento usan la misma paleta.
- **Madre de Raíces rediseñada:** un tocón enorme y retorcido con un ojo de ámbar en el hueco del tronco y una corona de ramas con espinas; las raíces también cambiaron.
- **Jefes más duros:**
  - Todas las rondas traen horda, y cada horda lleva **campeones**: monstruos grandes con mucha vida que pelean como élites (Bestia de corteza, Coloso de tormenta, Campeón de la horda, Titán de obsidiana y otros).
  - Además llegan refuerzos cada tanto durante toda la pelea.
  - En plata y oro el jefe ataca 15% y 30% más seguido; en oro llega un monstruo más de cada tipo.
  - Fuerza de plata y oro un poco más alta (× 15 y × 30; el final × 19 y × 38).
- **La cadena de El Reverso:** 9 cuevas con custodios propios, 3 jefes (Colmena Carmesí, Barquero de la Marisma, Sierpe del Glaciar) y la Reina del Reverso como jefa final, que ya no espera en el mapa. Trofeos de los enemigos del Reverso, de sus calabozos y de La Grieta. Armadura del Reverso de seis piezas. Triple de oro y una estrella más en el botín.
- **Tablero de jefes** con los dos mundos; el del Reverso aparece al abrir el portal.

**Pendiente:** balancear jugando. Ideas que quedaron de antes: guía al empezar y habilidades activas por arma.

## Qué cambió en la versión 1.7 — El campamento, segunda entrega (2026-12-19)

El usuario quería que mejorar el campamento cambiara cómo se ve todo, al estilo de Clash of Clans: "ahorita son como palitos... que el siguiente nivel sean muros, o como obsidiana... hasta tus propias torres".

- **8 niveles de campamento** (antes 5): Campamento, Aldea, Poblado, Villa, Ciudadela, Fortaleza, Bastión y Capital de las Vetas. Dan baúl y mochila (hasta 340 y 82) y marcan hasta dónde se puede mejorar cada edificio.
- **Edificios que se mejoran por separado** en el ayuntamiento, con oro y recursos. Cada mejora cambia su aspecto y da algo:
  - **Muralla:** palos, madera reforzada, piedra, piedra con almenas y obsidiana. Da armadura (hasta +24%).
  - **Torres:** cuatro sobre la muralla; de madera, de piedra, torreones con tejado y de obsidiana con brasero. Descubren más mapa a tu paso y avistan cuevas desde más lejos.
  - **Fragua:** la herrera cobra menos y al fusionar hay probabilidad de subir de rareza.
  - **Mercado:** el mercader paga más y las pociones bajan de precio.
  - **Taberna:** edificio nuevo; los compañeros llegan hasta nivel 8 y subirlos cuesta menos.
- **Tu casa** también cambia de aspecto con sus mejoras (cabaña, casa, casona) y el ayuntamiento tiene una cuarta forma.
- **Partidas anteriores:** conservan lo que su nivel de campamento ya daba (mercado y fragua arrancan mejorados).

También en esta versión, por lo que reportó al probar la 1.6:
- **Salir de un calabozo y que "se reiniciara":** al salir quedabas pegado a la entrada con el botón de entrar listo, y un segundo toque volvía a meterte a un calabozo nuevo. Ahora sales a unos pasos y hay una pausa corta tras cambiar de lugar.
- **"No entendí cuáles eran las cuevas ni los trofeos":** las cuevas y los altares llevan su nombre encima, cada trofeo sale en una tarjeta al ganarlo, los altares se ven siempre en el mapa, y la percha de la plaza es ahora el **tablero de jefes**: qué pide cada jefe, cuánto llevas, y pistas de pago que marcan en el mapa la siguiente cueva.

**Pendiente:** la entrega 3 (la cadena de jefes en El Reverso). Sin balancear a mano.

## Qué cambió en la versión 1.6 — La cadena de jefes, primera entrega (2026-12-19)

El usuario venció a los dos jefes "rapidísimo, nada más esquivándolos" y pidió algo como los jefes de Ark: reunir artefactos y trofeos para invocarlos. Esta entrega cubre el primer mundo completo.

- **9 cuevas ocultas** en Las Ocho Vetas. No salen en el minimapa hasta pasar cerca. Son más largas que un calabozo y al fondo hay un custodio (uno distinto por cueva) que da un artefacto la primera vez y su marca cada vez.
- **Trofeos de caza:** cada enemigo suelta el suyo (30%), su élite otro mejor (60%), y hay trofeos de oro de bestias de guarida, custodios y guardianes de calabozo. Van en una bolsa aparte, junto con artefactos y cabezas.
- **3 jefes de invocación**, cada uno con su altar: Madre de Raíces (romper 8 raíces para exponerla), Heraldo de la Tormenta (tótems y rayos que te persiguen) y Caudillo de la Horda (oleadas desde su trono). Piden 3 artefactos (se quedan) y 6 trofeos (se gastan).
- **Bronce, plata y oro** desde el principio, decisión del usuario: cada dificultad pide 6 trofeos distintos (enemigos normales, élites, y lo más difícil) y da mejor premio y la cabeza de ese color.
- **Jefe final:** el Señor del Yermo ya no espera en el mapa. Se invoca con las tres cabezas en esa dificultad y mezcla a los tres. También en bronce, plata y oro.
- **Armadura del Yermo:** cada victoria contra el jefe final desbloquea dos piezas que forja la herrera con esencias de los tres jefes. Bono por llevar 2, 4 y 6.
- **Arena cerrada y rondas:** el jefe alterna entre inmune y expuesto, y su vida no baja de ciertos cortes hasta la siguiente ronda, así que el equipo fuerte no se salta la pelea.
- **Mochila:** crece en cada nivel del campamento (40, 46, 52, 58, 64).
- **Modo de prueba:** abrir con `?prueba` (o `?prueba=2`, `?prueba=3`) da una partida aparte que no se guarda, con todo lo necesario para probar cuevas y jefes sin tocar la partida real. Lo pidió el usuario porque jugarlo de verdad le llevaría mucho tiempo.

**Pendiente de esta idea:** la entrega 2 (campamento: 8 niveles, murallas de palos a obsidiana, torres, edificios que se mejoran por separado) y la entrega 3 (la misma cadena en El Reverso, con cuevas y jefes propios). Nada está balanceado a mano.

## Qué cambió en la versión 1.5 — La meta del final (2026-12-19)

Lo que queda por perseguir después de vencer a los dos jefes.

- **La Grieta:** un calabozo sin fondo en el centro de El Reverso. Cada profundidad es un calabozo nuevo, 9% más fuerte que el anterior, con los enemigos de una zona distinta. Al vencer al guardián se puede bajar sin salir. Cada 5 profundidades hay un jefe. Se guarda el récord y se puede entrar directo a la que sigue.
- **Estrellas:** además de ★ Ascendido, en La Grieta salen objetos ★★ Abisal (desde la profundidad 10) y ★★★ Primordial (desde la 25).
- **Objetos únicos:** 12 con nombre propio. Tienen dos vetas (el poder de dos materiales a la vez), se comportan distinto al objeto base y dan un bono propio. Salen sobre todo en La Grieta; fuera de ella, una vez entre miles.
- **Resonancia de vetas:** llevar 3 o 6 piezas del mismo material da un bono, distinto para cada material.
- **Códice:** récord de La Grieta y la colección de únicos, con las estrellas de la mejor copia.

## Qué cambió en la versión 1.4 (2026-12-18)

Salió de probarlo en un iPhone.

- **Perfil de celular:** el mismo juego con otra distribución en pantallas chicas. Los paneles ocupan toda la pantalla con letra de tamaño normal, se ve más mapa y los botones táctiles son más chicos y translúcidos.
- **Botín en celular:** las tarjetas salen arriba al centro, compactas y translúcidas, máximo dos a la vez, para que no las tape el pulgar.
- **Ficha del objeto:** al tocar un objeto sale al centro con botones grandes (Equipar, Vender, Subir nivel). Antes en iPhone los botones no respondían.
- **Sin teclas en celular:** el manual explica los controles táctiles y ningún texto nombra teclas cuando se juega con los dedos.
- **Monturas:** el animal crece a tamaño de montura y el jinete va sentado en el lomo, con la pierna sobre el costado.
- **Se instala como app** desde la dirección web (icono, pantalla completa, sin conexión).

## Qué cambió en la versión 1.3 (18 de diciembre de 2026)

- **Respaldo:** el proyecto vive en un repositorio de GitHub, y en el manual hay botones para exportar la partida a un archivo e importarla.
- **Celular:** controles táctiles (palanca izquierda para moverse, derecha para apuntar y atacar), botones en pantalla, interfaz que se encoge en pantallas chicas y ficha con botones al tocar un objeto del inventario. Cambia sola entre mouse y dedos.
- **Variedad visual:** los tres jefes tienen cuerpo propio; los calabozos salen en tres estilos (cripta, mina abandonada, templo hundido); en El Reverso crecen hongos gigantes en lugar de árboles y los adornos del suelo toman su color.

**Pendiente de esta versión**
- Publicado con GitHub Pages en https://eliothcruz.github.io/Ocho-Vetas/ (el repositorio se hizo público para eso).
- Se puede instalar como app desde esa dirección (icono propio, pantalla completa, funciona sin internet).
- Probarlo en un teléfono de verdad: solo se probó simulando el tamaño y los toques.

## Ideas apartadas para después

Materia prima para el plan de trabajo. Las marcadas con (2ª prueba) salieron después de jugar el prototipo 0.2.

- Llegar a ~100 objetos base (más armas, escudos, capas, guantes, herramientas).
- Calidades tipo "maestro artesano" además de la rareza. (hecho en la 1.5: estrellas)
- Conjuntos de equipo con nombre propio. (hecho en la 1.6: la Armadura del Yermo; falta la del Reverso)
- Campamento al estilo Clash of Clans: más niveles, murallas que cambian de material, torres y edificios que se mejoran por separado. (hecho en la 1.7)
- La cadena de jefes en El Reverso: 9 cuevas, 3 jefes y su final con armadura propia. (hecho en la 1.8)
- Más objetos únicos, y únicos que solo suelte un jefe en particular. (hecho en la 1.13: la armadura de cada jefe)
- Recolección de recursos (minar, talar) y crafteo con recetas. (2ª prueba: recetas)
- Habilidades activas ligadas al arma (una tecla extra por arma).
- Más mundos o dimensiones, calabozos, más jefes. (2ª prueba: dimensiones)
- Patrullas de enemigos que recorren los caminos.
- Zonas donde al morir se pierde el equipo. (hecho en la 1.13: zonas rojas con tumba)
- Sonido y música.
- Más arte: animaciones de ataque, retratos, clima (lluvia, niebla).
- Desafíos o encargos en el campamento. (2ª prueba)
- Monturas: animales que se encuentran y se montan, con alguno mítico rarísimo. (2ª prueba)
- Domar animales con comida y habilidad, para montarlos o que peleen contigo. (2ª prueba)
- Compañeros que te siguen y pelean. (2ª prueba)
- Casa propia con cofres para guardar armas, porque la mochila de 40 se siente chica. (2ª prueba)
- Granja o terreno propio. (2ª prueba)
- Ayuntamiento: subir de nivel el campamento y desbloquear edificios. (2ª prueba)
- Fusión: 3 objetos iguales se convierten en 1 del siguiente nivel. (2ª prueba)
- Repartir mejor las recompensas. (2ª prueba)

## Plan de trabajo

**Las cinco fases están hechas y la versión 1.1 agregó lo que había quedado fuera (calabozos, granja, compañeros). Ahora toca jugar y platicar qué sigue.** Cada fase es un alcance que se puede jugar y probar antes de pasar a la siguiente. El pulido de armas y diseños se hace un poco en cada fase.

### Fase 1 — Tu base (hecha)

El campamento pasa de ser un lugar donde vendes a ser tuyo y crecer contigo.

- **Baúl** en tu casa del campamento: guarda mucho más que la mochila (por ejemplo 200 objetos).
- **Fusión con la herrera:** 3 objetos del mismo tipo, material y nivel se vuelven 1 del siguiente nivel. Los repetidos dejan de ser basura.
- **Filtro de botín:** eliges qué rarezas se venden solas al recogerlas, para que la mochila no se llene de comunes.
- **Nivel del campamento (ayuntamiento):** se sube con oro y desbloquea lo demás: baúl más grande, mejor mercader, más adelante establo y tablero.
- Pulido de las armas en la mano y de los iconos.

### Fase 2 — Desafíos y recompensas (hecha, con el mapa grande que se pidió después)

- **Tablero de desafíos** en el campamento: tres encargos a la vez (derrotar tantos enemigos, abrir cofres, vencer a un élite sin recibir daño) con premio.
- **Recompensas mejor repartidas:** premio por primera vez (primer élite, primer jefe, zona nueva), botín asegurado en los élites y una racha de mala suerte que se compensa.
- **Más contenido:** de 28 a unos 50 objetos base (escudos, guantes, capas, armas nuevas) y 4 o 5 enemigos nuevos.

### Fase 3 — Bestias (hecha)

Monturas, doma y compañeros como un solo sistema.

- **Animales salvajes** por zona. Se doman debilitándolos y dándoles su comida; cada intento tiene una probabilidad.
- Una bestia domada sirve de **montura** (te mueves más rápido fuera de pelea) o de **compañero** (te sigue y pelea).
- **Establo** en el campamento para guardarlas y elegir cuál llevas.
- **Bestias míticas:** aparecen una vez entre miles. Es el pilar de "miles de intentos" llevado a los animales.

### Fase 4 — Recolección, recetas y tu casa (hecha; la granja quedó en huerto)

- **Talar y minar** los árboles y rocas que ya existen en el mapa.
- **Recetas:** comida para domar, pociones mejores, piezas de equipo.
- **Tu casa y tu granja:** se construyen y mejoran con lo recolectado.
- Las mejoras del campamento empiezan a pedir materiales además de oro.

### Fase 5 — Otros mundos (hecha en parte: faltan calabozos y llegar a 100 objetos)

- **Portal** tras el jefe hacia una segunda dimensión con zonas, enemigos y jefe propios.
- Calabozos, sonido y música.
- Completar los ~100 objetos base.

### Por qué en este orden

- El baúl y la fusión resuelven la queja más concreta (mochila chica y repetidos sin uso) con poco trabajo.
- El nivel del campamento es la base donde después se enganchan el establo, el tablero y la casa.
- Monturas y compañeros reutilizan la inteligencia de los enemigos que ya existe, pero necesitan animales nuevos y balance; por eso van después.
- La recolección y los mundos nuevos son lo más grande; conviene llegar con lo demás ya probado.
