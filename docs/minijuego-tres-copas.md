# 🍺 Tres copas — minijuego de dados de la taberna

**v1 hecha (2026-12-18, sin avivadas)**: página `taberna/taberna.html`, se abre desde el 🍺 del borde izquierdo del mapa. Pedido del dueño: un minijuego de taberna, dinámico, con dados y apuestas, que se pueda jugar 1 a 1 o
en grupo, **por turnos**. De las ideas que se le propusieron (Tres copas, Pulseada, El barril y la Carrera de ratas, descartada porque
necesita tiempo real), eligió **ir a fondo con Tres copas primero**; las otras quedan para después, y se prueban en la mesa para ver
cuál queda.

Primer boceto jugable (una sola pantalla que se pasan, sin Firebase): un artefacto privado de Claude, no está en el repo.

## Cómo quedó la v1 (2026-12-18)

- **Dónde**: `taberna/taberna.html` (+ `taberna.css`, `taberna.js`), una página aparte que abre el 🍺 del menú lateral del mapa
  (`vtt-hexgrid/js/182-taberna.js`; el botón late si hay una mesa abierta). Las reglas, puras: `comun/tres-copas.js` (probadas en
  `comun/pruebas.html` y con 3000 partidas al azar).
- **La mesa vive en `momentos`** (tipo `'taberna'`, sin reglas de Firestore nuevas), **un documento por mano**: «Otra mano» cierra el de la
  mano anterior y crea uno nuevo (así el barrido de 2 h no se lleva una mesa en juego). El mapa ignora estos momentos (js/16).
- **Toda jugada es una transacción** que mira el turno y el `paso` de la mesa.
- **El GM es el tabernero**: abre y cierra la mesa (cerrarla en plena mano devuelve lo puesto), sienta y saca parroquianos (personalidad y
  bolsa), apura a un jugador trabado; **su pantalla abierta** hace jugar a los parroquianos (1,5–3 s de demora, sus tics salen como globo),
  paga cada mano y borra las manos cerradas. Sin el GM la mesa espera.
- **Los pagos**: al terminar la mano, una recompensa `taberna: true` por personaje con lo que ganó o perdió (`dde` puede ser negativo);
  la aplica sola la ficha o el mapa del dueño (`comun/recibidos.js`, sin bajar de 0) y no sale el cartel de recompensa (js/11).
- **Sentarse**: se elige el personaje y cuánto traer (hasta sus DDE + lo que la taberna todavía le debe); eso es lo que puede apostar.
- **Los jugadores no ven las personalidades** (dueño, 2026-12-18): ven solo un nombre de taberna («El Tuerto», «Una vieja con dos dientes»,
  «Un personaje misterioso»…; el GM puede escribir otro). El GM elige la personalidad entre seis tarjetas con su descripción, y en su
  pantalla ve cuál es cada uno.
- **Cómo juega cada personalidad** (`TresCopas.decidir`): mide «cómo viene» = su suma (lo que no salió todavía cuenta como el promedio)
  menos la del mejor rival (de los rivales solo cuenta el d6 que está a la vista). Nadie se retira si puede pasar gratis.
  - 🧐 El Prudente: se retira si viene apenas peor (más de 2) y le toca poner; sube 2 a 4 solo si viene más de 6 arriba. Sus gestos dicen la verdad.
  - 🗣 El Bocón: sube 3 a 6 si viene más de 2 arriba; se retira solo si viene más de 6 abajo y le piden más de 3. Dice la verdad.
  - 🃏 El Ventajero: una de cada cinco veces juega como si tuviera 8 más (chamulla); sube 2 + la mitad de su ventaja + 0 a 3 si viene más de 3
    arriba; se retira si viene más de 4 abajo y le piden más de 2. Sus gestos mienten (dicen lo contrario).
  - 🎰 El Timbero: sube si viene aunque sea un poco arriba, o al azar (15 % por cada mano seguida que ganó), 2 + 2 por mano ganada + 0 a 3;
    se retira solo si viene más de 8 abajo y le piden más del 60 % de lo que tiene. Dice la verdad.
  - 🍺 El Borracho: no mira sus dados: 10 % se retira (si hay que poner), 35 % sube 1 a 8, si no iguala. Sus gestos son al azar.
  - 💎 El Rico aburrido: 30 % sube 5 a 12; si viene más de 5 abajo y hay que poner, la mitad de las veces se retira. Gestos al azar (bosteza).
  - Paridad (dueño, 2026-12-18): tres roles en masculino y tres en femenino; el rol no tiene nada que ver con el nombre que ven los
    jugadores (20 para elegir, o uno escrito), así que las frases no llevan adjetivos con género.
  - ~~Siempre con el tope del GM~~ (sin tope desde el 2026-12-20, ver abajo).
- **Pozos aparte**: quien va con todo con menos solo puede ganar hasta lo que puso de cada uno.
- **Sin tope** (dueño, 2026-12-20: «Saca el tope»; antes, del 2026-12-18, nadie ponía en una mano más que el personaje que menos tenía):
  como en el póker, cada uno apuesta lo que quiera; el que no llega a igualar va con todo, sigue en la mano y juega por un pozo aparte.
  Solo no se puede poner más de lo que algún otro que sigue en la mano puede llegar a igualar (`efectivo`: eso volvería entero). La
  **entrada** sí sigue limitada a lo que tiene el personaje que menos tiene (`anteMax`), para que nadie quede afuera de la mano. El GM ve en «En la mesa» los doblones de cada uno en la mesa y en la ficha.
- **¿Quién abre?** (dueño, 2026-12-18; P483): al empezar cada mano, los sentados tiran un d20 (botón «🎲 Tirar el d20 para ver
  quién abre»); el que saca más abre. Empate: piedra, papel o tijera entre los empatados (si salen los tres signos o todos iguales, se
  repite; si salen dos, siguen los que ganaron). El que abrió la mano anterior no tira esa vez (si es el único con plata, abre igual).
  El que abre elige la entrada, como mucho los doblones del personaje sentado que menos tiene («Entrada de hasta N» en la mesa). Las subidas y umbrales de los
  parroquianos se miden con la entrada (×entrada/5): la mesa barata y la cara se sienten iguales.
  **Los parroquianos también tiran** (dueño, 2026-12-20): su d20 lo tira el GM («🎲 Tirar el d20 de los parroquianos») o solos; en un empate
  eligen piedra, papel o tijera al azar, solos. Si abre uno, la entrada es el **20 % del promedio** de lo que tiene cada sentado
  (`anteBase`), según su personalidad (`anteParro`): Prudente ×½, Bocón ×1, Ventajero ×1 (una de cada cinco ×1½: chamulla), Timbero ×1½ y
  +¼ por cada mano seguida que viene ganando, Borracho al azar entre ×½ y ×2, Rico aburrido ×2; mínimo 1 y sin pasar el tope. El GM ve la
  sugerida y la puede cambiar antes de «🎲 Abrir la mano»; si juegan solos, abre él después de pensarlo. El GM tiene «⏩ Apurar el sorteo»
  (tira, elige o pone la entrada por el que no contesta).
- **Nombres de los parroquianos**: 30 para elegir (o uno escrito, o al azar), entre ellos El Mosqui, Damián Rieme, Lautaro Rivero, un
  paisano, un sacerdote y una monja que juega fuerte.
- **El GM acomoda la mesa** (dueño, 2026-12-18): en «En la mesa», cada parroquiano tiene ✏️ (nombre, personalidad y monedas; las monedas
  no se tocan si está jugando una mano), ◀ ▶ (lo cambia de lugar con el de al lado; a cualquiera, no en medio de una mano) y «A la barra».
  Al sentar uno, «🎲 Al azar» llena el nombre con uno libre de la lista (se puede volver a tirar o cambiar).
- **Sentar y mandar a la barra, solo entre manos** (dueño, 2026-12-18: «una vez que empezó la partida esta parte del menú ya no se debe
  ver»; «al terminar una ronda el GM puede elegir si sumar o quitar a alguien»): «Sentar un parroquiano» y «A la barra» salen en espera o con la
  mano ya pagada (`entreManos`, `pintarGM`); durante la mano, un aviso. «Levantar» a un jugador sigue siempre.
- **🏆 La celebración al terminar la mano** (dueño, 2026-12-18: «un cartel celebratorio GANÓ FULANO, el montículo de oro se debe arrastrar
  hasta su tarjeta y un +N dorado… y una lluvia de monedas»): cuando ya se ven las copas, cada pantalla muestra una vez por mano el cartel
  «🏆 ¡GANÓ X!» (o «¡GANARON X Y Z!»), el montículo del centro viaja en arco a la tarjeta de cada uno que se lleva algo, sale el +N dorado y
  llueven monedas (`celebrar`, `taberna.js`). El motor guarda `D.premios` ([{id, gana}]) y `D.pozoFin` (el pozo antes de vaciarlo) en `ganar`
  (`comun/tres-copas.js`). Al abrir la página en una mano ya terminada, no se repite. Con «reducir movimiento», solo el cartel y el +N.
- **La tarjeta durante la mano** (dueño, 2026-12-19): sobre el borde de arriba, «🪙 Pusiste N» / «Puso N» (lo puesto en la mano); abajo del nombre,
  «Te quedan / Le quedan: N». Fuera de la mano, «Doblones: N» como siempre.
- **Las monedas de los parroquianos, solo el GM** (dueño, 2026-12-19): los jugadores no ven cuántas le quedan a un parroquiano (sí lo que pone).
- **El GM ve siempre los dados de sus parroquianos** (dueño, 2026-12-18), también los tapados durante la mano (`asientoHtml`); los jugadores no.
- **El turno de un parroquiano lo juega el GM** (dueño, 2026-12-18): en su pantalla aparece «🎭 Le toca a X» con la personalidad, sus dados,
  la **jugada sugerida** por la automatización (y su frase) y un menú para cambiarla (pasar/igualar, subir cuánto, retirarse); recién con
  «▶ Jugar y pasar el turno» se juega. La casilla «⚡ Que los parroquianos jueguen solos» vuelve a lo automático (se recuerda en ese navegador).
  Aunque jueguen solos, **se toman unos segundos** antes de jugar (dueño: «la sensación de estar jugando con alguien que toma una decisión»): `PIENSA`
  en `taberna.js`, según la personalidad (el Prudente 3–5,5 s; el Timbero y el Bocón 1,5–3,5 s; el Borracho, al azar entre 1,5 y 5 s), más lo que tarde el
  reloj del anfitrión (hasta 2,5 s).
- **Lo que se ve en la mesa** (dueño, 2026-12-18): al subir o igualar, un puñado de monedas «+N» va del asiento al pozo y el número del pozo
  gira como un rodillo hasta el nuevo; al pasar, «✊ toc toc» y el asiento golpetea; al retirarse, se sacude y dice «🙅 Se retira». Cada
  gesto de un parroquiano, además del globo, muestra un dibujito (🥱 🥁 🥴 🍺 😘 🤞…) y mueve el asiento. El que tiene el turno oscila
  despacio, además del brillo. Los lugares vacíos de los dados dicen D20, D12 y D6. Con «reducir movimiento» del sistema, nada se anima.
- **Los dados**: el d20 y el d12 se ven solo los propios (los demás, cubilete tapado hasta el final); el d6 de todos. Ruedan en 3D cuando
  sale cada copa, y «invita la casa» rueda aparte con su cartel.
- Probado con clics (GM + un jugador, dos parroquianos, dos manos, subir, cerrar) y la ficha cobró lo ganado.

## Reglas (tal como están en el boceto)

- **Entrada**: 5 cada uno al pozo; el tabernero se guarda 1.
- **Tres copas**: 1d20 escondido → ronda de apuestas → 1d12 escondido → ronda → 1d6 a la vista → última ronda.
- **Apuestas**: por turnos, en orden: Pasar / Igualar, Subir (1 o 5), Retirarse (pierde lo puesto). Una ronda termina cuando todos los
  que siguen igualaron o fueron con todo.
- **Invita la casa**: si un dado sale en su máximo, se vuelve a tirar y se suman las dos tiradas.
- **Gana la suma más alta**; empate, se reparte (lo que no se divide, para el tabernero). Si todos se retiran, gana el que queda.
- **Avivadas** (una por copa desde el 2026-12-20; antes, una por mano): 👁 Espiar (ves un dado escondido de un rival), 🤞 Mano rápida (volvés a tirar un dado tuyo escondido; si te
  agarran, quedás afuera de la mano y perdés lo apostado), 🗣 Fanfarronear (el que sigue no puede subir).

## Decidido

- **La primera versión va sin avivadas** (dueño, 2026-12-18: «estoy medio enroscado con ese tema»). Todo lo de las avivadas queda en «Abierto»
  como notas, para pensarlo después.

- **Se apuesta con doblones del espacio (DDE) reales** de la ficha.
- **Parroquianos**: sí, personajes de la taberna que se sientan a jugar (los maneja el GM o juegan solos con su carácter).
- **Por turnos**, no en tiempo real.
- **Los parroquianos juegan solos**, según su personalidad (dueño, 2026-12-18): el GM los sienta y les pone voz, pero no decide sus apuestas.
- **Se puede subir un valor a elección** (dueño, 2026-12-18), además de los botones rápidos. Ya está en el boceto.
- **Los dados se ven tirar** (dueño, 2026-12-18): animación de verdad y, al salir el máximo, la segunda tirada se ve aparte (en el boceto
  salía ya sumado, por ejemplo un d6 que mostraba 9, y confundía).
- **Más clima**: animaciones, sonido de taberna, la crónica con frases; lo visual se ajusta al programarlo para la compu.

## Abierto

- **Cada avivada con su «!»** (dueño, 2026-12-18: no quedaba claro qué hacía Fanfarronear): al lado de cada avivada, un botón «!» que
  explica en palabras qué hace, contra qué se tira y qué pasa si sale mal. Ya está en el boceto.
- **Si sale mal una avivada** (dueño: «si tenés un stat alto, no hay razón para no jugar la avivada siempre»). Propuesta de Claude: (1) **se te
  da vuelta**: si te gana la que le gana a la tuya, su efecto cae sobre vos (Intimidar → ponés vos o te retirás; Engañar → mostrás vos un
  dado; Mano rápida → el que te agarró vuelve a tirar tu mejor dado escondido); (2) **la sospecha**: cada avivada de la noche suma una marca y,
  antes de resolver, el tabernero tira 1d20; si sale igual o menos que marcas × 3, te agarra y te echa de la mesa (perdés lo apostado).
- **Las avivadas, ¿con stats o sin?** (dueño: Fuerza, Destreza y Especial no son equiparables con la Inteligencia; ideas: un piedra, papel o
  tijera donde cada estilo de personaje tenga su avivada —Mano rápida con Destreza, Intimidar con Fuerza, Engañar con Especial—, o sin stats,
  siempre d20 y con ventaja según la situación). Se propusieron A (elección secreta de todos a la vez, el stat solo desempata) y B (sin stats).

- **Las avivadas no están probadas**: las inventó Claude (no salen de otro juego). Falta definir contra qué se tira cada una (atributos,
  Percepción, Talentos), si cuestan algo y qué pasa si te agarran (perder la mano, pelea, te echan).
- Dónde se abre: página aparte del ☰ o ventana encima del mapa.
- **El GM y los parroquianos** (dueño, 2026-12-18: «el GM realmente no pierde nada»; idea suya: que el GM nunca pueda apostar más que el
  total de doblones del jugador que menos tiene). Propuesta de Claude, sin decidir:
  - cada parroquiano llega con una **bolsa propia** (fija al sentarse); si la pierde, se levanta;
  - el **tope del dueño** para lo que apueste un parroquiano en una mano: lo que tiene el jugador más pobre de la mesa;
  - que los parroquianos **jueguen solos según su personalidad** (el GM los sienta y les pone voz, pero no decide las apuestas), o que el
    GM tome uno a mano con ese tope;
  - **personalidades** con su forma de apostar y un **tic** que sale en la crónica y delata (o miente) cómo viene su mano: el Prudente, el
    Bocón, el Ventajero, el Timbero, el Borracho, el Rico aburrido (dueño: «me gusta la idea de parroquianos con personalidades»; el
    Borracho **no** pierde el turno: apuesta a lo loco y su tic no sirve para leerlo; el Timbero no se sabe retirar y sube más cuando viene
    ganando);
  - ganarle a un parroquiano puede dar, además de doblones, **un rumor o una pista** (gancho para la historia).

- **Con cuánto se sienta un parroquiano** (dueño, 2026-12-19): el sugerido es el promedio de lo que trajeron los jugadores
  sentados (40 si no hay ninguno), por un porcentaje al azar según la personalidad — Prudente 80–100 %, Bocón 90–120 %,
  Ventajero 100–130 %, Timbero 60–150 %, Borracho 40–90 %, Rico aburrido 200–300 % —, de a 5 y nunca menos de dos entradas.
  Cambia al elegir otra personalidad; el GM lo puede cambiar a mano antes de sentarlo.
- **El gesto, en un globo** (dueño, 2026-12-19): cada gesto de un parroquiano, además de la crónica, sale 5 segundos en un
  globo de diálogo con piquito sobre su tarjeta (encima de «Puso N» y del resto de las tarjetas).
- **La crónica resalta lo último** (dueño, 2026-12-19): el renglón más nuevo va con fondo verde y una raya al costado.

## 🫣 Las avivadas (dueño, 2026-12-19)

Una por copa (dueño, 2026-12-20: una con el d20, otra con el d12 y otra con el d6; antes era una por mano), en tu turno. Con el d6, que está a la vista, «Espiar» mira uno de los dados tapados del vecino que todavía no le viste: primero el d12, después el d20 (`kEspiar`).
Todo es de igual a igual: d20 contra d20, tirados solos por la página, y **el empate lo gana el que se defiende**.
Si sale bien, no se entera nadie (solo vos y el tabernero, que ve todo); **si te pescan, se entera toda la mesa** (crónica y globo).

- **👁 Espiar**: el dado de esta copa de un vecino de silla (el más cercano de cada lado que sigue en la mano). Si ganás, lo ves en su
  tarjeta con un 👁 (los demás no). Si perdés, él ve el tuyo de esta copa.
  **Contra el tabernero** (dueño, 2026-12-20, «me arrepentí»; del 19 al 20 fue un duelo contra el espiado): tu d20 contra el del
  tabernero, como las otras avivadas. Si sale bien, el espiado no se entera hasta que se muestran los dados. Si te pescan, el espiado ve tu dado, le aparece «👀 ¡X quiso
  espiarte!», se entera toda la mesa y corre lo del pillómetro.
- **🎲 Volver a tirar tu dado** de esta copa (que es siempre el dado más grande que tenés en juego), contra el tabernero. Si ganás, te
  quedás con la tirada nueva. Si te pesca, la tirás igual y te quedás con la peor de las dos.
- **🪙 Robar del pozo** (dueño, 2026-12-19): elegís cuánto, **hasta una entrada** (dueño, 2026-12-20: «alguien que roba mucho
  roba una entrada completa; la mitad es moderado»; antes era la mitad de la apuesta de la ronda), y nunca más de lo que todavía podés poner ni de lo que ya pusiste en la mano. d20 contra el
  tabernero. Si ganás, te lo llevás (cuenta como que pusiste menos) y nadie lo nota: los demás siguen viendo el pozo, tu «Puso» y tus
  monedas como antes; al terminar la mano, la crónica dice «Al contar el pozo faltan N monedas… nadie vio quién fue». Si te pesca, en vez
  de sacar ponés vos esa cantidad en el pozo (y se entera toda la mesa). Los parroquianos también roban, sobre todo el Ventajero y el Timbero.
- **Cartel privado**: cada avivada muestra un cartel solo a los que están metidos (y al GM) con las dos tiradas y lo que se vio.
- **Los parroquianos que se enteran de un dado** (lo espiaron o se lo mostraron) lo usan según su personalidad: el Prudente y el
  Ventajero lo usan para decidir; el Bocón lo canta en voz alta (se entera toda la mesa); el Timbero lo usa solo si es buena noticia
  (si va perdiendo, hace como que no vio nada); al Borracho se le olvida, pero una de cada tres veces se le escapa en voz alta; el Rico
  aburrido, si lo quisieron espiar, se ofende y sube por orgullo en su próxima jugada.
- **Los parroquianos también hacen avivadas** en su turno, más o menos seguido según la personalidad (desde el 2026-12-20, un poco más:
  Ventajero 40 %, Timbero y Borracho 18 %, Bocón 15 %, Rico 10 %, Prudente 7 %): si su dado vino bajo, suelen volver a tirarlo; si no, espían a un vecino.
- Lo que sabe cada uno queda en `D.sabe` (como el resto de lo escondido, se podría leer desde la base: es un juego entre amigos).
- **Cuánto piensa cada parroquiano cuando juegan solos** (dueño, 2026-12-19, «probémoslo así»): Prudente 4 a 7 s (y 1,5 s más si le
  subieron), Ventajero 2 a 6 s al azar (para no delatarse), Timbero 1 a 2,5 s (y más rápido si viene de racha), Borracho 1 a 8 s, Bocón
  1,5 a 3 s, Rico aburrido 4 a 6 s. A eso se suma hasta 2,5 s del reloj del tabernero. `PIENSA` y `pensar()` en taberna.js.
- **Nadie ve el oro de los demás** (dueño, 2026-12-19, por el robo del pozo): cada jugador ve solo sus monedas; las de los otros
  jugadores y las de los parroquianos, solo el GM. Al terminar la mano, el «+N / −N» de cada tarjeta también es solo para su dueño
  (y el GM), y la crónica ya no dice con cuánto se levanta alguien. El «Puso N» de los demás no cambia con lo robado.
- **🦊 El pillómetro** (dueño, 2026-12-19, «hacerse el pillo»; ajustado el mismo día): va de **−3 a +3** y se guarda mientras estés
  sentado (no se borra entre manos). Cada avivada que sale bien suma un punto (hasta +3), y **cada punto es +1 a la tirada de tus avivadas**
  (en negativo, −1). Rangos (dueño): +3 El más capito, +2 Zarpado, +1 Pillo, 0 nada, −1 Medio pete, −2 Salame, −3 Pobre diablo.
  - **Si te pescan con ventaja** (en positivo): **te pasaste de pillo**. Se da vuelta a negativo (+2 → −2), toda la mesa se entera y
    dejás de tu fondo en el pozo la mitad de lo que va de la mano: **la entrada más todas las subidas hasta ese momento** (dueño, 2026-12-21: «el valor de la entrada más todas las actualizaciones que se hayan subido»; `TresCopas.apuestaMano`; antes, la mitad de la apuesta de la ronda). **Si te pescan en 0 o en negativo,
    baja uno** (0 → −1, −1 → −2), hasta −3, sin multa (dueño, 2026-12-20; antes no cambiaba nada).
  - En negativo se recupera de a uno por ronda de apuestas hasta 0; si hacés una avivada y ganás, se da vuelta a positivo con el mismo
    valor (−3 → +3).
  - **Al costado de la pantalla** (solo el tuyo): siete focos de feria, de +3 arriba (verde) a −3 abajo (rojo); el del medio, amarillo,
    siempre prendido. Se prenden del medio hasta donde estás, y el de tu valor titila. El GM ve el de cada uno en las tarjetas.
  - **Sin explicar de más**: al ganar, el aviso solo dice «Tenés N puntos de pillo: +N a tu próxima avivada»; lo demás se aprende jugando.
  - **❓ Las reglas, en un circulito** (dueño, 2026-12-21: «un circulito con un signo de interrogación… y expliquen ahí las reglas»): abajo de
    los focos, un «?» que al pasar el mouse abre un globo con todas las reglas y los rangos (`PILLO_AYUDA`, taberna.js). Reemplaza al «sin explicar de más».
- **Nombres sumados por el dueño** (2026-12-19): El enano Gavino, Coco Auto, Fabián Show, Billordo, Mirtha Legrand, El Pity, Iorio (lista `NOMBRES_PARRO` en comun/tres-copas.js).
- **Los controles del GM, sobre la tarjeta** (dueño, 2026-12-19): ✏️ (editar el parroquiano) y ✕ (a la barra / levantar) en las esquinas
  de arriba; ◀ ▶ (cambiar de lugar) sobre el borde de abajo. La lista «En la mesa» del panel quedó sin botones.
- **🐑 abajo del pillómetro** (dueño): el zorro arriba, la oveja abajo; y una carita según el rango, arriba del número (😎 😏 🙂 😐 😅 🤡 🥴).

## Avivadas paso a paso, castigo y detalles (2026-12-19)

- **Cada paso a mano**: el que hace la avivada tira su d20 (botón), el tabernero tira el suyo desde su panel (siempre a mano) y se anuncia quién ganó. Si sale bien al volver a tirar, el jugador tira el dado de nuevo con su propio botón. Los parroquianos que «juegan solos» hacen sus tiradas solos; el d20 del tabernero, siempre lo tira el GM.
- **📣 Qué está pasando** (dueño, 2026-12-20): arriba de la mesa, una línea para cada pantalla con a quién se espera y qué falta (`estadoMesaTxt`): quién falta tirar el dado, a quién le toca, si el tabernero tiene que repartir o pagar. Una avivada en curso no se cuenta a los demás: para ellos, ese jugador «está decidiendo».
- **🎲 El botón de tirar** ocupa toda tu tarjeta y tiene la forma del dado que toca (hexágono el d20, pentágono el d12, cuadrado el d6).
- **👋 Despedida** (dueño, 2026-12-20): cuando el tabernero saca a un parroquiano, dice o hace algo según su personalidad (`ADIOS`, o una común; viaja en `D.adios`) en un globo, y su tarjeta se va deslizándose hacia afuera de la mesa mientras se desvanece (`despedirSillas`). Si estaba en medio de la mano, el globo sale sobre su tarjeta y se va al terminarla. Cualquiera que se levanta se va con la misma animación, sin globo.
- **🎲 El botón de tirar** el dado de cada copa está en tu propia tarjeta (dueño, 2026-12-20); el panel solo avisa.
- **Gestos comunes** (dueño, 2026-12-20): 12 frases y gestos que puede tener cualquier parroquiano (6 si viene bien, 6 si viene mal, `TIC_COMUN`); salen 1 de cada 4 veces que dice o hace algo, con las reglas de su personalidad (el Ventajero al revés; el Borracho y el Rico, al azar).
- **✖ Mejor no** (dueño, 2026-12-20): antes de tirar tu d20 de la avivada podés arrepentirte; no pasa nada y la avivada de esa copa te queda.
- **🎲 Tirar por todos** (dueño, 2026-12-20): en el recuadro «Falta tirar el dN» del tabernero, un botón tira de una vez el dado de los
  parroquianos y de los jugadores que faltan. El tabernero ve rodar solo los de los parroquianos; de los jugadores le sale «Lo de X no lo ves».
- **Castigo al volver a tirar** (dueño): si te pescan, volvés a tirar **tu dado más grande (el d20)**, no el que querías (ese ya era bajo), y te quedás con el peor de los dos.
- **Ojo rojo 👁**: si te pescan espiando, tu dado mostrado queda con un ojo rojo; al pasar el mouse dice «Visto por …» (lo ven vos y el GM; el GM lo ve sobre el cubilete, aunque no vea el dado).
  Si te espiaron sin que los pescaran, vos no ves nada hasta que se muestran los dados (T7, dueño, 2026-12-25): ahí lo ve toda la mesa y queda en la crónica (`TC.vistoPor`,
  `callado` en `D.sabe`). El GM lo ve siempre.
- **Pillómetro**: abajo una 🐑 (arriba el 🦊) y una carita por rango arriba del número.
  Al apoyar el cursor sobre cada luz aparece su nombre (+2 · Zarpado, −1 · Medio pete…; el 0, «Ni fu ni fa»); sobre la carita, el tuyo de ahora.
- **⚡ Juegan solos**: es una casilla arriba de todo en el panel del tabernero (debajo de la explicación; dueño, 2026-12-21), antes que lo del turno de un parroquiano; se prende y apaga en cualquier momento, también en medio de la mano.
- **🪙 La plata** (T8, dueño, 2026-12-25): `abrirPlata('sentar' | 'traer' | 'guardar')` abre el cartel con la ficha y la mesa (límites y botones rápidos: `TC.opcionesPlata`);
  `preguntaPlataHtml` es la pregunta del centro entre manos, en lugar de «Listo para otra mano» (usa el mismo `pideMano`). El 💰 de la tarjeta y el panel abren el mismo cartel.
- **🪪 La tarjeta simple y su menú** (T9, dueño, 2026-12-25; manda sobre lo que se dice de la tarjeta más abajo): `asientoHtml` muestra solo el nombre (el GM, con el dibujito de la
  personalidad), la suma de los dados que ve esa pantalla (`dadosQueVeo`) y «🪙 N» en el borde; aparte, lo del momento (el dado para tirar, lo que sacó para abrir, el +N). El resto está
  en el menú `#menu-tarjeta` (`menuHtml`, `estadoTxt`; `ubicarMenu` elige el lugar que menos tapa), que reemplaza a la «i», al renglón de la plata y al pillómetro chico de la placa.
  La última jugada de cada uno viaja en `silla.ult` (`TC.ultimaJugadaTxt`). Lo que le queda a otro sigue siendo solo del GM.
- **🍺 El d20 del tabernero** (T6, dueño, 2026-12-25): a la izquierda de la mesa, solo para el GM, con brillo y con lo que quiere hacer el otro (`dadoTaberneroHtml`). No se
  esconde mientras rueda el del parroquiano: si se toca ahí queda pedido (`dadoTabPide`) y sale después. El aviso de arriba (`#estado-mesa.toca`) también lo tira.
- **🤔 Al empezar a pensar** (T5, dueño, 2026-12-24/25): siempre un gesto, igual en todas las pantallas (`TC.gestosPensando(D, i, 1)`, lo muestra `gestosDeTurno`). Los tiempos
  de espera son los de siempre. Las esperas van con `reloj` (un Worker: el navegador no lo frena con la pestaña escondida), `anfitrion` corre con cada cambio y un paso
  trabado más de 12 s se rehace.
- **🥃 El cartel de tirar** (T3, dueño, 2026-12-24): `tirarCentro()` dice qué le toca tirar a esta pantalla (o quién falta) y `pintarTirarCentro` lo pone en el centro,
  grande 2 s (`cartelFase`, tocable) y chico hasta que tira. `cartelDeFase` se calla para el que tiene el suyo.
- **👁 Lo que piensan cuando juegan solos** (T1, dueño, 2026-12-24): `sugerenciaParro()` decide al empezar a pensar y eso mismo se juega (`juegaParro`); el porqué sale de
  `porqueDe` (tres-copas.js). «✋ Decido yo» (`parroMano`) frena un solo turno. El historial es local de la pantalla del GM: nada de esto va al documento de la mesa,
  que lo leen todos. Mínimo 2 s para pensar (`pensar`), también el Loco, el Timbero, el Bocón y el Borracho.
- **El GM juega a mano a un parroquiano** (dueño, 2026-12-21): la sugerencia sale de las mismas reglas que cuando juega solo (`decidir`).
  Además: **🫣 la avivada** que haría si jugara solo viene sugerida y elegida (`avivadaSugerida`), y el GM puede hacerle hacer cualquiera
  (espiar, robar o volver a tirar) con «🫣 Hacer la avivada»; **💬 lo que dice con la jugada**: si el GM cambia la jugada, cambia por uno
  que vaya con la nueva (subir = le va bien, retirarse = mal, con las reglas de su personalidad: `ticPara`); «🎲 Otro» saca otro, y en
  «Elegir qué dice o hace» están todos los suyos en botones (los de cuando le va bien, los de cuando le va mal y los propios, `ticsDe`), más «🤐 Nada».
- **Quién soy**: el encabezado muestra tu usuario y tus personajes sentados (⭐); tu tarjeta tiene marco y fondo verde agua y dice «⭐ Vos».
- **Uno solo para abrir**: si el único que puede tirar para abrir es uno (el otro abrió la mano anterior), la crónica lo dice: «X es el único que puede abrir: no hace falta tirar».
- **➕➖ Doblones entre manos** (dueño): sentado, fuera de una mano en juego, cada jugador puede **traer más de su ficha** (hasta lo que tiene en la ficha) o **guardar parte** en la ficha, sin levantarse. La crónica avisa que trajo o guardó, sin decir cuánto (el oro de cada uno es secreto).
- **🎲 Ubicación al azar** (dueño): botón en el panel del tabernero mientras se arma la mesa (no en medio de una mano). Mezcla los lugares y en todas las pantallas las tarjetas dan vueltas alrededor de la mesa, girando como un rodillo, y frenan cada una en su lugar nuevo.
- **Personalidad sugerida por nombre** (dueño, 2026-12-19): cada nombre de la lista trae una (`PERS_DE` en `comun/tres-copas.js`). Al elegir o escribir el nombre se marca sola, y el GM la puede cambiar antes de sentarlo. «🎲 Al azar», o el nombre vacío, da un nombre de la personalidad marcada. **Desplegable y al azar entre todos** (dueño, 2026-12-20): la personalidad se elige en un desplegable debajo del nombre (antes eran tarjetas grandes), con su descripción abajo. Arranca en «🎲 Cualquiera»: «Al azar» saca de todos los nombres y el desplegable muestra sola la del nombre que salió (o el que se escribió); el próximo «Al azar» sigue sacando de todos. Si el GM elige una a mano, «Al azar» saca solo nombres de esa. Si se lo sienta con «Cualquiera» y sin nombre conocido, va una al azar. Reparto: Borracho 8 (con Coco Auto, El enano Gavino, El Pity y Fabián Show), Rico aburrido 6 (Mirtha Legrand…), Bocón 7 (Iorio, Lautaro Rivero…), Ventajero 7 (El Mosqui…), Timbero 7 (con el viajante con ojeras y el tipo sin afeitar con la corbata floja; sus gestos: prende un cigarro con otro, se come las uñas…), Prudente 7 (Damián Rieme, el oficinista pelado, el contador y la bibliotecaria…).
- **Apuesta de la ronda en el centro** (dueño, 2026-12-19): abajo del pozo, una pastilla dice «Apuesta de la ronda: N» (o «Nadie subió: se pasa gratis»), siempre a la vista durante las apuestas.
- **Tarjetas que se achican solas** (dueño, 2026-12-19): si no entran (pantalla baja, seis sillas, zoom del navegador), se achican lo justo para no pisarse entre sí ni pisar el centro (`ajustarEscala`, hasta un 55 %).
- **Sentar un parroquiano, arriba**: el nombre, las DDE y «Sentarlo» van primero en el panel del tabernero; abajo, la personalidad.
- **💰 DDE** en las tarjetas (sin la vela): «💰 DDE: 85» o «💰 Te quedan: 25 DDE».
- **En el mapa**, para los jugadores, el 🍺 y el 🏪 están apagados mientras no haya mesa o tienda abierta; abiertas, quedan en verde y, al pasar el mouse, muestran un cartel al costado («🍺 MESA ABIERTA», «🏪 TIENDA ABIERTA»). El GM los tiene siempre a mano. (Reemplaza lo del 2026-10-22 de poder mirar la tienda cerrada.)
- **La mesa, igual para todos** (dueño, 2026-12-19): ya no gira para que cada uno se vea abajo; tu tarjeta se reconoce por el verde agua
  y «⭐ Vos». El lugar libre (el círculo punteado) se ve solo antes de arrancar; arrancada la partida, solo las tarjetas de los que
  están sentados, y si el GM suma a alguien entre mano y mano, se reacomodan.
- **«🎲 Arrancar la partida»** en lugar de «Otra mano» antes de la primera mano. **Cerrar la mesa cierra todas** las que hubieran
  quedado abiertas: si se repartía otra mano mientras el GM confirmaba, la nueva quedaba abierta y la mesa siguiente arrancaba en
  «Mano 5».
- **Personalidades en masculino**: el Bocón, el Borracho, el Rico aburrido.
- **🎲 Los dados de cada copa, a mano** (dueño, 2026-12-19: «que aparezca el botón "tirar d20", también el d12 y el d6; que no se tiren
  solos»): al empezar cada copa nadie tiene dado; cada jugador tiene su botón «🎲 Tirar d20» (después d12 y d6) y el dado que falta late en
  su tarjeta. Los de los parroquianos los tira el GM («🎲 Tirar el d20 de…») o solos con «juegan solos»; el GM puede tirar por un jugador
  que no contesta. Cuando tiraron todos (o se fue el que faltaba), arrancan las apuestas. En el motor: `mesaNueva({aMano: true})`,
  `D.porTirar`, `TC.tirarDado(D, id, v, x)` (x: invita la casa). Las mesas sin `dadosAMano` (y las pruebas) siguen tirando solas.
- **Pillómetro en dos piezas** (dueño, 2026-12-19, con un dibujo): arriba una cajita con la carita, el número y el nombre; abajo la barra
  con el 🦊, las siete luces y la 🐑.
- **«En la ficha te quedan N DDE»** al lado de ➕ Traer / ➖ Guardar: lo que tiene la ficha menos lo que ya está en la mesa (se vuelve a
  mirar al pagarse cada mano y al mover doblones).
- **🎉 Invita la casa, con su botón** (dueño, 2026-12-19: «la segunda tirada se sumó sola, ni siquiera apareció la animación»): al sacar
  el máximo, el dado queda a la vista en tu tarjeta con «+🎲» y aparece «🎲 Tirar otro d12»; recién con esa tirada (y su animación) se
  suma. `TC.faltaExtra(D, id)`; `tirarDado` sin `x` deja pendiente la de más.
- **Siempre a mano, y aviso de versión vieja**: una pestaña de la taberna abierta desde antes de un cambio abrió la mesa con el
  programa viejo (los dados se tiraban solos). Ahora toda jugada deja la mesa con `dadosAMano` y anota `ver` (la versión de la pantalla,
  `TABERNA_VER`); una pestaña con una versión anterior muestra «🔄 Hay una versión nueva de la taberna · Recargar». Subir `TABERNA_VER`
  cuando cambien las reglas de la mesa.
- **⭐ El nombre del personaje, arriba a la derecha, abre su ficha** en otra pestaña (dueño, 2026-12-19).
- **En la tarjeta de un personaje ajeno, el apodo de quien lo juega** (dueño, 2026-12-20) en lugar de «Personaje» (de `miembros/<uid>`, buscado una vez por cuenta); en la propia sigue «⭐ Vos».
- **Lo que dicen, sin el nombre en el globo** (dueño, 2026-12-20): «Fulano: «¡Esta mano ya es mía!»» se ve en su globo como «¡Esta mano ya es mía!» (`textoGlobo`); en la crónica sigue con el nombre.
- **Tres clases de globito** (dueño, 2026-12-20): 💬 lo que dice (globo claro con colita, sin el nombre), ✋ lo que hace (acotación en cursiva, oscura, con borde punteado, sin colita: «se frota las manos.») y 🪙 lo que juega (etiqueta dorada sobre la tarjeta, para todos: «⬆ Sube 10», «= Iguala 4», «✖ Se retira», «✊ toc toc · pasa», y «🚨 ¡Lo pescaron!» en una avivada). Un parroquiano dice o hace algo dos de cada tres turnos (antes, uno de cada dos).
- **El «?» del tabernero** (dueño, 2026-12-20): al lado de «Personalidad» (sentar y editar un parroquiano) abre las personalidades; el GM ve además «🍺 Solo para el tabernero: cómo juega cada una» (`desc`), que los jugadores no ven.
- **«🔀 Ubicación al azar» junto a «Otra mano»** (dueño, 2026-12-20), entre manos; durante el sorteo sigue en el panel del tabernero.
- **El cartel de la avivada con el pillómetro** (dueño, 2026-12-20): «🎲 Sacaste 4 + 3 (El más capito) = 7» (o «− 2 (Salame)»): el d20 y el bono, con su título.
- **Otra mano la reparte el tabernero** (dueño, 2026-12-20: «si un jugador aprieta "otra mano", al GM no le da tiempo de retirar o sumar un parroquiano»): el jugador tiene «🙋 Listo para otra mano» (o «Listo para arrancar»), que lo anota en `D.pideMano`; el GM ve «🙋 X pide otra mano» y reparte con «🎲 Otra mano» cuando acomodó la mesa. Al repartir, `pideMano` se vacía.
- **Las personalidades, a la vista de los jugadores** (dueño, 2026-12-20): en el «?» de la taberna, «🎭 Los parroquianos» cuenta la actitud general de cada una (`PERSONAS[k].actitud`), sin decir cuándo se retiran ni cuánto suben, y sin decir cuál tiene cada parroquiano: se adivina mirando cómo juega. En la tarjeta, para el jugador, dice «🎭 Parroquiano». Cada tarjeta de un parroquiano tiene un «?» redondo que abre solo esa parte (`abrirReglas(true)`, la caja con `.solo-pers`).
- **Tarjetas del tabernero, igual de altas que las del jugador** (dueño, 2026-12-20): el GM ve los DDE de cada uno en el renglón del nombre («🗣 El Bocón · 💰 35») y el pillómetro en la esquina de abajo, sobre el borde, así la tarjeta no crece y no se achica más que la del jugador. El 👁 rojo (lo pescaron espiando) va arriba del cubilete. Los dos paneles de la derecha miden igual (hasta 400 px).
- **◀ ▶ con animación** (dueño, 2026-12-19): al cambiar a alguien de lugar, las dos tarjetas se deslizan alrededor de la mesa por el
  camino más corto, levantándose un poco (`D.mezcla` con `cambio: true`; la mezcla al azar sigue con sus vueltas y giros).
- **📣 Carteles de fase en el centro de la mesa** (dueño, 2026-12-20): «¿QUIÉN ABRE? TIREN EL D20», «TIREN SUS DADOS DE 20 / 12 / 6»,
  «RONDA DE APUESTAS», «A IGUALAR (o arrugar)» (cuando alguien subió y la vuelta vuelve a uno que ya había hablado; uno por cada subida) y
  «¡A MOSTRAR LOS DADOS!». Cada pantalla los saca sola comparando la mesa de antes con la de ahora (`cartelDeFase` en `taberna/taberna.js`).
- **Una avivada por copa** (dueño, 2026-12-20; antes, una por mano): una con el d20, otra con el d12 y otra con el d6 (`s.mana` guarda en qué copa la hizo).
- **Panel de la derecha más compacto** (dueño, 2026-12-20): a lo sumo 400 px de ancho y letra un poco más chica; la mesa gana lugar.
- Si abriste vos la mano anterior, el sorteo dice «Vos abriste la mano anterior: esta vez no tirás» (2026-12-20).
- **«Mañas» pasan a llamarse «avivadas»** (dueño, 2026-12-20, después de probar «trampas»: «pongámosles avivadas»). En el código quedan los nombres internos `mana`, `manaParro`, `iniciarMana`…
- **✊ Piedra, papel o tijera con la ventana del mapa** (dueño, 2026-12-20): el desempate del sorteo se elige y se revela en la misma ventana y
  con la misma animación que en el mapa (`PPT.ventana` de `comun/ppt.js`: estilos, manos y triángulo). La cuenta la sigue llevando la mesa
  (pueden empatar más de dos); cada ronda resuelta queda en `D.sorteo.pptUlt` para revelarla. Se puede ocultar con «—» y volver con el botón de abajo.
- **El GM que tira por un personaje ausente no ve lo que salió** (dueño, 2026-12-20): sin dados rodando ni número.
- **🥤 La mesa nueva** (dueño, 2026-12-20, a partir de una maqueta): el fondo es la imagen que generó el dueño (`taberna/img/mesa.jpg`,
  2000×1125; la sala toma su forma 16:9 y se desvanece en los bordes). Cada uno tiene una **placa** chica sobre el borde de madera (nombre
  grande, lo que puso, qué está haciendo; la propia, más grande y con los DDE) y sus **cubiletes y dados sobre el paño**, delante de su
  lugar (`vasosHtml`: los ya tirados, con el cubilete levantado; los que faltan, un cubilete apenas marcado). Lo demás va en el **detalle**,
  que se abre al pasar el mouse por la placa o al tocar la «i» (`detalleHtml`: lo que puso, qué hace, lo que está a la vista y, para el GM, las
  monedas y el pillómetro). La **Crónica** y el **Panel** pasan a botones del encabezado: la crónica es un cajón que se abre con su botón (que
  cuenta lo nuevo sin leer) y el panel se puede esconder para que la mesa ocupe todo el ancho. Si le toca hacer algo al jugador, el panel se vuelve a
  abrir solo; al tabernero solo le titila el botón (`abrirLadoSiMeToca`).
- **⚙ El panel se desliza desde el borde derecho** (dueño, 2026-12-20): «›» en su costado lo pliega y, plegado, asoma del borde una solapa
  «⚙ Panel» para volver a abrirlo; abierto, la mesa le deja lugar. **🦊 Pillómetro chico en la placa**: el GM lo ve siempre; los jugadores, solo
  si es negativo. **✖ El que se retiró y 💤 el que no juega esta mano** se reconocen de un vistazo: placa apagada con una cinta cruzada
  («Se retiró», roja; «No juega esta mano», gris azulada) y sus cubiletes casi invisibles.
- **🥤 Los cubiletes dibujados** (dueño, 2026-12-20): 12 dibujos (`taberna/img/cubilete-01…12.webp`), tres distintos para cada uno,
  sorteados a partir de su silla (`cubiletesDe`): los mismos mientras siga sentado (confirmado por el dueño: no se sortean en cada mano), y todos ven los mismos sin guardar nada.
  **Siguen el borde de la mesa** (dueño, 2026-12-20): en fila arriba y abajo, en columna en los costados y en diagonal en las esquinas
  (`alinearVasos`, sobre la tangente del óvalo; con 6 sillas, la mesa llena, los de las esquinas van hacia el rincón para no tocarse).
- **📜 Lo nuevo de la crónica flota debajo de su botón** (dueño, 2026-12-20): hasta tres mensajes a la vez, que se van solos a los ~6 s
  (`flotarCronica`); tocarlos abre la crónica. No salen con la crónica abierta ni al entrar.
- **🙋 Otra mano, en el centro de la mesa** (dueño, 2026-12-20): al terminar la mano, el jugador ve «Listo para otra mano» y el tabernero
  «🎲 Otra mano» en el medio del paño (`.centro-otra`; siguen también en el panel). **🎲 El d20 de «¿quién abre?» en la tarjeta**: como el
  de las copas, el botón grande aparece sobre la propia tarjeta (`data-sorteo-tarjeta`).
- **🤏 Gestos sueltos de los parroquianos** (dueño, 2026-12-20): también fuera de su turno, sin palabras, cada tanto según la personalidad
  (Borracho cada ~12 s, Bocón ~16, Timbero ~20, Rico ~26, Ventajero ~28, Prudente ~40). De cada gesto: 30 % de los que la delatan
  («claro»), 35 % pistas («indicio») y 35 % los que haría cualquiera («neutro») (`TC.GESTOS_LIBRES`, `TC.gestoLibre`). Sale del id de la
  silla y de la franja de 5 s: todos ven lo mismo al mismo tiempo, sin guardar nada en la mesa ni pasar a la crónica. Lo que dicen sigue
  saliendo solo en su turno, como antes.
  **Gestos de cómo le va** (dueño, 2026-12-20: «unos son indicios de personalidad y otros de cómo le está yendo, de acuerdo a su
  personalidad»): mientras juega una mano, 4 de cada 10 gestos sueltos son de su `tic` sin palabras, según cómo viene (`fuerza`) y con sus
  reglas: el Prudente, el Bocón y el Timbero dicen la verdad, el Ventajero al revés, el Borracho y el Rico al azar (clase 'mano').
- **💬 Los globos** (dueño, 2026-12-20): lo que dicen, en un globo blanco más grande; lo que hacen, más sutil, una tira oscura que se
  despliega desde el borde de abajo de la tarjeta.
- **🪙 La barra de apuestas en la tarjeta** (dueño, 2026-12-20: «de a poco voy a ir intentando que la mayoría de las acciones se hagan
  desde la misma tarjeta»; aprobó la maqueta y pidió textos centrados, menús que se desplieguen solo cuando vienen al caso y que entren y
  salgan deslizándose): cuando te toca, al lado de tu tarjeta sale una barra (`pintarBarra`, `#barra-turno`) con **Igualar / Pasar / Ir con
  todo**, **Subir ▸**, **🫣 Avivada ▸** (solo si hay alguna posible) y **Retirarme** (solo si hay algo que igualar). «Subir» despliega
  +1/+5/+10/Todo (o «Lo más»), el número y «Subir N · pone M»; «Avivada» despliega espiar, robar del pozo y volver a tirar. Se abre uno por
  vez y se pliega al tocarlo de nuevo; al jugar, la barra se va deslizándose hacia la tarjeta. Se redibuja solo cuando cambia la jugada
  (mano, copa, paso, turno, lo que hay que igualar), así no repite la animación con cada gesto.
  - **Dónde va** (`colocarBarras`, se mide la tarjeta ya dibujada): en los costados de la mesa, debajo de la tarjeta (al lado van los
    cubiletes); en el resto, del lado que da al centro. Lo desplegado crece para el lado contrario a los cubiletes propios (en las esquinas,
    hacia el borde), y si no entra en la pantalla, para el otro.
  - **💰 en la esquina de la tarjeta** (`pintarBolsas`): traer o guardar doblones de la ficha (entre manos) y levantarse.
  - El panel de al lado sigue igual, por ahora.
  - De paso: el «Va N» propio, cuando los cubiletes están de costado (esquinas y costados), se corre hacia el centro de la mesa; antes caía
    sobre la tarjeta.

## 🌀 El Loco y el Borracho que ve doble (dueño, 2026-12-20)

- **🍺 El Borracho ve doble**: ya no juega al azar; juega según lo que *cree* que tiene, con un error que crece con cada mano
  (6 al principio, hasta 18 en la mano 9). Al principio juega bastante bien y sube mucho; a la noche se equivoca y se retira de más.
  Sus gestos dicen lo que cree, no lo que tiene.
- **🌀 El Loco** (personalidad nueva): todo al azar. A veces se retira aunque pasar le salga gratis, a veces sube fuerte, a veces va con
  todo; hace avivadas al azar y, cuando se entera de un dado, lo grita dudando («¿O era el N?»). Entrada al azar entre 20 % y 300 %.
- **Personajes**: borrachos: El Pity, Un gordo sudado, El enano Gavino, Un señor de traje impecable, Un poeta con la boina torcida, …;
  locos: Coco Auto, Linyera con pato en la cabeza, Fabián Show, Un petiso vestido de Napoleón, Un tipo con banda presidencial,
  Barbudo de túnica y sandalias, Señora con collar de perlas.
- **Gestos propios por personaje** (`GESTOS_DE`, despedidas `ADIOS_DE`): Coco Auto maneja un auto invisible (derrapa, carga nafta,
  marcha atrás «pi, pi, pi», le toca bocina a otro), el Linyera habla con su pato, la señora tiene un romance con sus monedas, con un
  galán imaginario o con otro de la mesa, etc. Salen en 70 % de los gestos claros y 40 % de los indicios. Fabián Show todavía no tiene propios.

## 🪙 Las monedas pintadas (dueño, 2026-12-20)

- Imagen del dueño (Gemini, fondo magenta) recortada en 8 etapas: `taberna/img/monedas-1..8.webp` (de dos monedas a una montaña,
  todas a la misma escala para que las monedas tengan el mismo tamaño).
- **El pozo del centro** usa una etapa según cuántas entradas tiene adentro (desde la 2; menos de 3 entradas, 3, 5, 7, 10, 14 y 20
  o más) y queda detrás del cartel del centro.
- **Lo que alguien pone** vuela con las chicas: dos monedas si es poco, más si sube fuerte (3 o 6 entradas o más).
- **El montículo que se lleva el ganador** usa una etapa según lo que gana.

## 📏 Encabezado más chico y mesa ancha (dueño, 2026-12-20)

- Encabezado más bajo (título 30 px) para que la mesa tenga más alto.
- Mesa nueva del dueño `taberna/img/mesa-ancha.jpg` (21:9, con piso, banquitos y jarras a los costados). `medirSala()` le da a la sala
  todo el alto que queda y, a lo ancho, entre 16:9 y 21:9 según la pantalla (la imagen cubre la sala y se recorta el piso de los
  costados). Como la mesa mide siempre lo mismo respecto del alto, el óvalo de las placas y el de los cubiletes se ajustan solos (RX, VX).
- El cartel «esperando que el tabernero pague» aclara que el GM tiene que tener la taberna abierta.
- «Otra mano» y «Listo para otra mano» quedan por encima de los cubiletes; «Sentar un parroquiano» del panel del GM, prolijo en el panel angosto.
- **Rumbo (dueño, 2026-12-20)**: el panel lateral se va de los jugadores; todo lo que hacen ahí (el «¡Nadie te vio!» y demás pasos de la
  avivada, etc.) pasa a menús junto a su tarjeta, como la barra de apuestas. El GM lo conserva, plegable, para editar la mesa y los parroquianos.

### Ajustes del 2026-12-20 (tarde, dueño)
- **Gestos a la mitad**: `FREC_GESTOS = 0.5` en `comun/tres-copas.js` (los sueltos y los de su turno).
- **Pillómetro chico solo en los parroquianos**: 🦊 si es positivo, 🐑 si es negativo (el GM ve todos; los jugadores, solo los negativos). El de la izquierda queda para el propio.
- **Se apaga una luz en negativo**: el foco parpadea en rojo y sale «😅 Se van olvidando de tu avivada» (o «😐 Ya se olvidaron…» al volver a 0); en un parroquiano, su marca late y sale el cartel sobre su tarjeta (`animarPillos`).
- **Dados pintados** (`taberna/img/dado-d20|d12|d6.webp`, recortados de la imagen del dueño): los dados de la mesa y el botón grande de tirar sobre la tarjeta usan esas imágenes, con el número encima.
- **Cubiletes un poco más chicos** (42×49; los propios 50×58).
- **La barra de apuestas no tapa los cubiletes propios**: `colocarBarras` prueba varios lugares y se queda con el primero libre; si ninguno lo está (pantallas chicas), con el que menos tapa.
- **🐈‍⬛ en vez de la 🐑** (dueño, 2026-12-20: algo de mala suerte): en el medidor de la izquierda y en la marca de los parroquianos.
- **El pozo crece de a poco**: `TAM_POZO` lleva cada etapa a una parte del ancho del pozo lleno (de 0,34 a 1); la pila se apoya debajo del
  cartel y crece hacia arriba, así la chica asoma. Lleno ocupa el lugar que marcó el dueño.
- **La suma de los dados, dentro de la tarjeta** (dueño: «el "Va 4" suelto no se entiende»): `sumaTarjeta` → «🎲 Tus dados suman 22» /
  «Tus dados, por ahora: 9», y de los demás «Sus dados suman 22» / «Dados a la vista: 4». Se sacó el «Va N / Suma N» de al lado de los cubiletes.
- **Tarjetas más afuera, cubiletes junto al borde, con tapete** (dueño, 2026-12-20: «se vuelve confuso qué cubiletes pertenecen a quién»):
  las placas van sobre el borde de afuera y el piso (`RX0 = 43`, `RY = 40.5`); los cubiletes, pegados al borde del paño (`VX0 = 27.5`,
  `VY = 23.5`; los propios un 7 % más adentro, porque son más grandes). Cada grupo va sobre un **tapete** (`.tapete`, un óvalo de paño
  más oscuro con una costura dorada) dibujado por el programa, a lo largo del borde de la mesa (`alinearVasos` lo estira y lo gira).
- **El cubilete se sacude antes de tirar** (dueño, 2026-12-20): cada cubilete que tira hace una sacudida breve elegida al azar
  (`SACUDIDAS`: de lado, en ronda, golpes, tambor, con pausa; de 0,65 a 1,4 s), después se levanta y recién ahí sale el dado 3D
  girando (`sacudir` en `taberna.js`, antes de `rodar`). Con «reducir movimiento» no hay sacudida.
- **Los dados del GM, en la mesa** (dueño, 2026-12-20: «muchas tiradas del GM requerían que yo abriera el panel lateral… que aparezca el
  botón del dado en la mesa»): con los parroquianos a mano, el GM tira cada dado de un parroquiano desde su tarjeta (el d20 para ver quién
  abre, el dado de cada copa, el d20 de su avivada y el de volver a tirar), siempre con la forma del dado pintado. El d20 del tabernero en
  una avivada sale en el centro de la mesa, debajo del pozo. El jugador también tira el d20 de su avivada y el de volver a tirar desde su
  tarjeta. Los botones del panel siguen, por las dudas (y «Tirarlo por…» un jugador que no contesta queda solo ahí).
- **Auditoría de los parroquianos** (dueño, 2026-12-20): personalidad por personalidad, en [`auditoria-parroquianos.md`](auditoria-parroquianos.md).
  De ahí salieron reglas generales: todo se mide con la entrada; un parroquiano que abre pone según la **entrada de la mano anterior**,
  así que **la primera mano la abren solo los jugadores** (referencia 5); y la crónica de los **jugadores** va sin gestos ni frases
  inventadas («Fulano sube 5»): lo suyo lo dicen por el Discord.
- **18 cubiletes, sin repetir** (dueño, 2026-12-20: sumó 6 dibujos, `img/cubilete-13…18.webp`): se reparten en orden de silla salteando
  los ya usados, así ni la mesa llena repite ninguno.

## 👋 Parroquianos que se van solos (dueño, 2026-12-21)

«Se retira» es dejar la mano (se queda sentado). Irse de la mesa: cuando se queda sin monedas, cuando el GM lo levanta y, desde ahora,
**solo, según su personalidad** (`IRSE` e `irseSolos` en `comun/tres-copas.js`). Se mira al terminar cada mano, nunca en la primera de la
noche y a lo sumo uno por mano; se despide con una frase que dice por qué. «Lo que trajo» es con cuánto empezó la noche (o lo que le puso el GM).
- 🧐 **Prudente**: con una vez y media lo que trajo, 30 de cada 100 («Me llevo lo ganado, que mañana se madruga»); con la mitad, 25 de cada 100.
- 🗣 **Bocón**: 3 manos seguidas perdidas y menos de la mitad de lo que trajo, 15 de cada 100 («¡Esta mesa está arreglada!»); si gana un pozo
  de más de 3 entradas, 10 de cada 100 («¡Me voy a contarlo a la otra mesa!»).
- 🦊 **Astuto**: si lo pescaron en una avivada y le quedó el pillo en −3 o menos, 30 de cada 100 (se esfuma); con una vez y media lo que
  trajo, 20 de cada 100.
- 🎰 **Timbero**: nunca por su cuenta (dice «La última y me voy» y no se va).
- 🍺 **Borracho**: de la mano 6 en adelante (ya es tarde), 15 de cada 100 («Me voy a dormir… ¿dónde era mi casa?»).
- 🌀 **Loco**: porque sí, 20 de cada 100 en cada mano («¡Mi planeta me necesita!»).
- 💎 **Rico**: de aburrido, de la mano 5 en adelante, 15 de cada 100 («Me aburrí.»); ofendido, si le queda menos de la mitad de lo que trajo, 30 de cada 100 («Esta mesa no está a mi altura.»).

- **🎉 «Invita la casa» es secreto en las copas tapadas** (dueño, 2026-12-22: «lo debe ver solamente su propio usuario, jugador o GM… no todos los
  demás»): en el d20 y el d12 no va a la crónica, y la tarjeta dice «¡Invita la casa! Tirá otro…» solo al que tira (y al GM, en sus parroquianos);
  los demás leen «Tiene que tirar». En el d6, que está a la vista, lo ven todos como antes.
