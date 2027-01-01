# 🍺 Pendientes de la taberna

> **Lista propia del minijuego** (dueño, 2026-12-22: «la taberna es este minijuego que voy a ir desarrollando en paralelo al juego principal»).
> Funciona como la cola de programación ([`cola-de-pruebas.md`](cola-de-pruebas.md)): cada punto es una tarea aparte; se encaran **de a una**,
> cuando el dueño dice cuál sigue; al terminarla se prueba, se sube, se le pasa el resultado y se espera; sus comentarios se suman al final.
> Diseño del juego: [`minijuego-tres-copas.md`](minijuego-tres-copas.md). Código: `comun/tres-copas.js` y `taberna/`.

Estado: `[ ]` en cola · `[~]` en curso · `[x]` hecha (con el resultado en una línea).

## Notas de la partida con los jugadores (2026-12-22)

- [x] **T1** · que el GM pueda ver las decisiones que van tomando los parroquianos cuando están en automático
  → Hecha (2026-12-24): mientras piensa, el panel del tabernero dice qué va a hacer (jugada, avivada o entrada), por qué según su personalidad y qué va a
  decir, y eso es lo que juega; «✋ Decido yo» frena ese solo turno; «📜 Lo que fueron decidiendo en esta mano» guarda cada decisión y cómo le salió cada
  avivada. Todo solo en la pantalla del GM. Piensan 2 segundos como mínimo.
- [x] **T2** · pensar otro minijuego de apuestas colaborativo: el equipo contra el GM
  → Pensado (2026-12-24): salieron tres, T10, T11 y T12, que van al final de la lista (dueño: «dejemos la programación… para el final»).
- [x] **T3** · mensajes en el centro de la mesa: «CUBILETE: ¡TIRÁ TU DADO DE 20!», «¡TIRÁ TU DADO DE 12!», etc.
  → Hecha (2026-12-24): al que tiene que tirar le sale el cartel en el centro («🥃 PRIMER CUBILETE: ¡TIRÁ TU DADO DE 20!», quién abre, invita la casa, la
  avivada), primero grande y después chico abajo del pozo hasta que tira; se toca y tira. Los demás leen quién falta; «¡TE TOCA!» avisa el turno de apostar;
  el GM, los dados de los parroquianos que no juegan solos.
- [x] **T4** · que «Volver a tirar» permita elegir el dado
  → Descartada (dueño, 2026-12-24): elegir el dado «es darle demasiada ventaja»; sigue volviéndose a tirar el de la copa en juego.
- [x] **T5** · el borracho tarda mucho: que las esperas de los parroquianos vengan siempre con gestos y/o frases (si tardan mucho, más de una)
  → Hecha (2026-12-24). La espera de más eran dos errores, arreglados: la tirada de su avivada se perdía si justo rodaba el d20 del tabernero (quedaba trabado) y la
  pestaña del GM, sin mirarla, iba en cámara lenta. Por eso (dueño, 2026-12-25) los tiempos y los gestos volvieron a como estaban; de lo nuevo queda solo un gesto al
  empezar a pensar (suyo o de cualquiera). Para volver a probar en una partida.
- [x] **T6** · cuando hay una avivada, al tabernero (GM) le tiene que aparecer el botón del d20 en la mesa
  → Hecha (2026-12-25): ya estaba, pero no se notaba y se escondía mientras rodaba el dado del parroquiano. Ahora late con borde dorado, dice quién y qué quiere
  hacer, está a la vista hasta que lo tira (si lo toca con otro dado rodando, sale apenas termina) y tocar el aviso de arriba también lo tira.
- [x] **T7** · cuando alguien te espía el dado con éxito, ¿vos te enterás?
  → Hecha (2026-12-25): no se entera durante la mano (había un error: le salía el ojo rojo sobre su dado, con el nombre del que lo espió). Se descubre al final, cuando se
  muestran los dados: ojo rojo a la vista de toda la mesa y un renglón en la crónica. Si no se muestran, no se sabe nunca. Al que pescan espiando le sigue saliendo el ojo.
- [x] **T8** · que los jugadores dispongan de todo el dinero de su ficha en todo momento
  → Redefinida y hecha (dueño, 2026-12-25): la plata de la mesa sigue aparte de la de la ficha («es poco clara para los jugadores»: se aclara, no se saca). Al sentarse, un
  cartel propio «¿Con cuánta plata entrás?» con los dos montones y qué implica; después de cada mano, en el centro, la pregunta: me quedo con lo que tengo, traer más, guardar una
  parte o levantarme (responder ya avisa que está listo; el GM ve quién falta y puede repartir igual). Al ir con todo: «podés traer más plata de tu ficha cuando termine la mano».
- [x] **T9** · posibilidad de que la tarjeta de los jugadores muestre solamente el nombre, la suma y cuánto va poniendo
  → Hecha (2026-12-25), para todos y sin interruptor, con boceto aprobado antes: el nombre, la suma y lo puesto (en la propia, además, la bolsita 💰 con lo que queda). Al pasar
  el mouse (o tocarla) se abre un menú: qué está haciendo, los tres dados dibujados con «a la vista / tapado / lo espiaste», la suma en palabras y la plata. Mientras te toca
  apostar o tirar, el tuyo no se abre solo.
- [x] **T10** · 🤥 **Sanata** (antes «Chamullo»; el equipo contra el GM).
  → Hecha (2026-12-25): al abrir la mesa el GM elige Tres copas o Sanata. Reglas, números y las avivadas que quedaron anotadas para más adelante (el Vistazo, el Manotazo,
  el Codazo y el Cambiazo): [`minijuego-sanata.md`](minijuego-sanata.md). Falta jugarla con el grupo.
- [x] **T11** · 🛢️ **El barril** — ❌ **descartada** (dueño, 2026-12-26: «al barril lo vamos a dejar afuera»). (el equipo contra el GM; reglas propuestas el 2026-12-24, falta el ok final). 40 litros; d4, d6, d8, d10, d12 y d20, cada uno se usa una sola vez; por turno, un jugador elige cuál tira y se suma; se plantan cuando
  quieren y si se pasan pierden. Después juega el GM con los seis y tiene que superarlos (el empate es del grupo). Jugando perfecto, el grupo gana 51 de cada 100.
  Como en Sanata, cada uno pone lo que quiere, cobra según lo que puso y nadie arriesga más de lo que trajo, tampoco al perder doble.
- [x] **T12** · 🖼️ **El identikit** — ❌ **descartada** (dueño, 2026-12-26: «lo descartamos por completo»). (inspirado en Face Lift, de Mario Party: el que mejor va con el programa, porque no pide reflejos entre pantallas). El GM deforma la cara de un
  parroquiano buscado; el grupo la ve unos segundos y cada jugador acomoda de memoria una parte (cejas, ojos, nariz, boca). Cuanto más se parece, más cobran.
- [x] **T13** · ♟️ **Ajedrez Pintoísta** (dueño, 2026-12-26; el nombre lo eligió después: antes, «Ajedrez de hexágonos»).
  → Hecha (2026-12-26): tercer juego de la taberna, el grupo contra el GM, con siete roles, tres escenarios, piedra papel o tijera, colocación de a una y la ficha del equipo que se turnan. Cada fichita
  con sus propias animaciones. Reglas, números y lo que queda para más adelante (razas de enemigos para el GM, elementos del terreno, ilustrar los mapas): [`minijuego-ajedrez.md`](minijuego-ajedrez.md).
  Falta jugarla con el grupo.
  Ajustes del dueño (2026-12-26): un anillo más de casillas (91), zona de cada equipo y zona neutral, objetos variados que cambian en cada partida, y el incendio que avanza de afuera hacia
  adentro (una ronda más tarde por cada ficha que pase de tres). Los obstáculos, al azar en todo el mapa.
- [x] **T14** · 🐝 **El Summoner en el Ajedrez Pintoísta** (dueño, 2026-12-26: «que todas las clases tengan su equivalente»).
  → Hecha (2026-12-26): el Summoner, su avispón (vuela y juega en el mismo turno) y la Wallnut (1 de vida, tapa el paso y el tiro), con sus figuras y animaciones. Reglas y números: [`minijuego-ajedrez.md`](minijuego-ajedrez.md).
- [x] **T15** · 🎵 **Sonidos y música del ajedrez** (dueño, 2026-12-26). Que no «queme la gorra»: música que cambia según el momento de la partida y que cada uno pueda silenciar. Propuesto: efectos por
  acción, ambiente al azar por escenario, una canción con variantes por momento y descansos en silencio, y un botón de volumen por persona. Se mandó una muestra; falta su opinión.
  **Decidido (dueño, 2026-12-26)**: la música del tráiler «me parece perfecta para el menú»: estirarla y repetirla mientras eligen las fichas; cuando el GM inicia la partida, el final de ese mismo tema
  (el golpe y las notas del título); y para las peleas, otra música «que pueda cambiar o intensificarse a medida que avanza».
  **Y otra más urgente para cuando empieza el fuego** (dueño, 2026-12-26). ✔ **La música está en el juego** (2026-12-26), con el visto bueno del dueño y un botón para silenciarla o bajarla. ✔ **Y los efectos de cada acción** (2026-12-26), con su botón aparte. ✔ **Y el ambiente de cada escenario** (2026-12-26): un fondo muy bajito y sonidos sueltos al azar; se calla con el 🔊.
- [x] **T16** · ♟️ **Modos del ajedrez** (dueño, 2026-12-26): «1 contra 1, GM contra el equipo… que los jugadores puedan jugar entre sí si quieren, por dinero o no, que sea un minijuego en sí mismo». **Hecho** (2026-12-26): contra la casa, duelo, por equipos y práctica contra la compu; amistoso o por plata (entre jugadores todos ponen lo mismo y se lo llevan los que ganan). Lo amistoso y la práctica se juegan sin el GM. Ver «Los modos» en [`minijuego-ajedrez.md`](minijuego-ajedrez.md). La taberna aparece también en la página de la partida («Para jugar») y en el menú ☰.
- [x] **T17** · **¿Atacar y después moverse?** (dueño, 2026-12-26: entendía que el orden era indistinto). Hoy primero se mueve y después se hace una sola cosa, que cierra el turno. ✔ Queda así.
- [x] **T18** · 🧪 **Consumibles en el ajedrez** (dueño, 2026-12-26): uno **por ficha**, **sin repetir dentro del equipo**, elegidos a ciegas; se usan una vez, en el turno de esa ficha y sin gastar el ataque.
  ✔ Los nueve programados y medidos; después se cambiaron el aceite y el humo por el **Cepo** (tres casillas en triángulo) y el **Amuleto**, la pluma por el **Ankh**, se sumó la **Poción de revivir** (los caídos quedan tirados 3 rondas) y se cambió la ronda de potas por una **Pota** propia (`docs/minijuego-ajedrez.md`, «Los consumibles»). Con eso fueron también la **Wallnut que provoca** a los de al lado al plantarla y el cartel de **«hace rato que no juega…»**.
- [x] **T19** · ⏱ **El reloj del ajedrez** (dueño, 2026-12-26): que se pueda prender y apagar, cambiarle la duración, y que al pasarse de tiempo el incendio se adelante una ronda, sin perder el turno.
  → Hecha (2026-12-26): el reloj ya existía (30 segundos, con interruptor); se sumó la duración (15 a 90) en el panel del tabernero, el adelanto del incendio y la cuenta final de 10 segundos. Vale para los dos equipos.
- [x] **T20** · 🐸🐺 **El Summoner elige con qué invocación va** (dueño, 2026-12-26): al elegir la ficha, avispón, sapo o lobo; la Wallnut está siempre.
  → Hecha (2026-12-26). El tabernero también elige la del suyo. Números y reglas: [`minijuego-ajedrez.md`](minijuego-ajedrez.md).
- [x] **T21** · 👥 **Una o dos fichas por jugador** (dueño, 2026-12-26: «se puede elegir una ficha o 2 fichas por jugador y listo»).
  → Hecha (2026-12-26): reemplaza a «una ficha más para el equipo». Sigue el mínimo de tres por lado: con uno o dos jugadores a una ficha, las que faltan son del equipo. Dos por cabeza, hasta cuatro jugadores.
- [x] **T22** · 🎲 **Quién juega primero, ¿iniciativa?** (dueño, 2026-12-26: «que los personajes tengan iniciativa… habría que pensar si tiene sentido diseñar una regla o es simplemente al azar»). Hoy: piedra,
  papel o tijera; el que gana pone primero y actúa segundo; una ficha cada equipo; el que abre la ronda se alterna. Simulado: el equipo que actúa primero gana 41 % (tres por lado) y 47 % (cuatro); si abriera
  siempre el mismo, 54 % y 61 %.
  → Decidido y hecho (2026-12-26): los turnos quedan como estaban, y **en el grupo nadie repite hasta que todos hayan jugado una ficha**; dentro de eso eligen ellos quién va. La pantalla dice a quiénes les toca.
- [x] **T19** · 🎬 **Tráiler nuevo de un minuto** (dueño, 2026-12-26): con el Summoner, alguna escena usando un ítem y el resto a criterio de Claude. Y aparte, un video con las animaciones de todos los ítems.
  → Hecho (2026-12-26): los dos videos mandados al dueño, con efectos de sonido de muestra (hechos con cuentas) que pueden servir de base para los del juego (T15).
- [x] **T20** · 🎬 **Tráiler de un minuto con lo nuevo del ajedrez** (dueño, 2026-12-27): partida libre, contra la compu, contra un amigo, la cajita, peleas, los héroes y los mapas.
  → Hecho (2026-12-27): mandado al dueño (el video no va en el repo).
- [x] **♟️ Ajedrez: la dificultad «Muy difícil»** (dueño, 2026-12-27; hecha el 2027-01-01): arma su equipo contra el del rival y piensa más lejos. Cómo y cuánto gana, en [`minijuego-ajedrez.md`](minijuego-ajedrez.md).

## ⏸ Ajedrez: en espera mientras juegan (dueño, 2026-12-27)

> Hay gente jugando: **no se publica nada** hasta que el dueño avise («cuando dejen de jugar te digo que avances»).

- [x] **A1** · correr el mapa arrastrando con la ruedita apretada (compu) → publicado.
- [x] **A2** · teclas (aprobadas por el dueño, 2026-12-27; solo en la compu): **Q** 🎒 Consumibles · **W** ⏳ Cooldowns · **E** ❓ ¿Qué es? · **R** ver todo el tablero · **F** terminar el turno
  (y Enter queda solo para confirmar) · **C** la Crónica · **M** la música. Y el botón **⌨️ Teclas** arriba del mapa, con la lista completa.
- [x] **A3** (hecho, 2026-12-27: la práctica, vos contra hasta cinco compus, y «Por equipos», entre jugadores; falta verlo con seis cuentas de verdad) · **más de dos equipos por mapa, hasta seis**, y que el tablero se agrande de forma razonable cuando hay más de dos (dueño, 2026-12-27) → [diseño](minijuego-ajedrez.md#-más-de-dos-equipos-dueño-2026-12-27).
- [x] **A4** · ajustes que sugirieron los amigos, para acentuar los roles (dueño, 2026-12-27): menos vida al Summoner, más daño al Warrior, más movimiento al Asalto → hecho: la Embestida del Warrior también sirve para salir sin pegarle a nadie, rompe los obstáculos que cruza y le pega al que estaba en sigilo en el camino; Warrior 6 de vida y 3 de daño, Asalto 5 pasos, Summoner 6 de vida y, de paso, Support 7 de vida.

## ♟️ Ajedrez: equilibrio de roles y consumibles (cerrado, 2026-12-27)
Medido con la compu contra sí misma, clases y consumibles al azar (14.700 partidas de tres héroes, 1.700 de cinco). Cuántas de cada 100 gana el equipo que lleva cada uno:
- **Roles, de a tres**: Mago 58, Warrior 55, Tanque 53, Shooter 51, Debuffer 48, Summoner 47, Support 44, Asalto 43. **De a cinco**, todos entre 47 y 52.
- **Consumibles, de a tres**: Pota 55, Ankh 53, Revivir, Bomba y Cuerno 51, Cepo 50, Antídoto y Amuleto 49, Botella 47, Gancho 45.
- ✅ **Decidido** (dueño, 2026-12-27): Asalto 6 → 7 de vida y Support 7 → 8; el Mago queda en 5 (con 4 lo mataría un Pegar fuerte). Quedan: Warrior 56, Tanque 50, Shooter 49, Mago 57, Support 48, Asalto 47, Debuffer 47, Summoner 44; de a cinco, todos entre 48 y 52.
- ✅ **El Mago y el Summoner quedan como están** (dueño, 2026-12-27). Si jugando el Mago se pasa: ataque a 2 casillas y Bola de fuego a 3 (52), o ataque de 1 de daño (51). Los consumibles no se tocan.
- Descartado: +1 de daño al Support (60) o al Asalto (51, pero hunde al Support a 39); Bola de fuego o Teletransporte con más espera (no cambia nada); Envión con menos espera (42); Pota que cura 2 (cae a 46).
- La compu no planea entradas y salidas ni se coordina: el Asalto, el Support y el Gancho probablemente rindan más en manos de personas. Si cambian los números, volver a medir `RINDE` y `CONTRA`.

## 🎵 Una música por mapa y otro ambiente para la taberna (dueño, 2026-12-28)

- ✅ **Música de cada mapa** y el ambiente de la taberna con un pub grabado (después se cambió: ver abajo).
- ✅ **Un fuego por mapa**: el dueño eligió los tres nuevos; están en el juego.
- ✅ **Ambiente de la taberna, otra vez**: el grabado le hacía mucho ruido; de tres digitales eligió el 2, el murmullo suave. Está en el juego.

## ⚖️ ¿Qué conviene al ganar el piedra, papel o tijera? (estudio, 2026-12-28)

Compu contra compu, separando las dos cosas (poner primero o segundo × mover primero o segundo). Gana el que **mueve primero y pone segundo**:
- **3 héroes: 78 %** (7072 partidas); 4: 65 % (4048); 5: 46 % (2675); 8: 52 % (457). Con la compu difícil, de a tres, 58 % (195 partidas).
- **Poner** segundo da solo unos 3 puntos con 3 o 4 héroes, y nada con 5.
- **Por qué**: el Mago en su primer turno se teletransporta (4) y tira la Bola de fuego (4, más el de al lado): pega en el 98 % de las partidas de a tres, unos 5 puntos de vida. Sin Mago, el que mueve primero gana 45 %. Separar a los héroes baja el 78 a 67; ponerlos al fondo, no alcanza.
- **Arreglos medidos** (gana el que mueve primero, con 3 / 4 / 5): la Bola arranca en espera, 44 / 39 / 42; el Teletransporte arranca en espera, 34 / 40 / 39; en la ronda 1 la Bola saca 1, 44 / 49 / 32; todos los skills en espera, 69 / 63. El más parejo entre tamaños: la Bola en espera (propuesto).
- La compu, cuando gana, elige poner primero (normal y difícil): hoy es la mala con 3 y 4. Con el arreglo pasa a ser la buena: queda como está.
- ✅ **Decidido** (dueño, 2026-12-28): la Bola de fuego arranca en espera, se usa desde la ronda 2. Y el que gana elige una de las dos cosas, y el otro equipo la otra. Medido con la Bola en espera, de a dos: poner y jugar segundo gana 65 / 66 / 58 (3, 4 y 5 héroes); poner primero y jugar segundo, 58 / 60 / 59; jugar primero, entre 34 y 42. Si cada uno elige lo mejor, el que ganó juega segundo y el otro pone segundo: cerca de 59 a 41. **Medido de nuevo con la Bola en triángulo (2026-12-29)**: ahora conviene jugar primero, 58 / 57 / 57 / 54 (3 a 6 héroes); quién pone primero casi no pesa. La compu elige eso.
- **Con la Embestida gastando las dos cosas** (dueño, 2026-12-28), poner 1º y jugar 2º / poner 2º y jugar 2º gana: con 3 héroes, 55 / 61; con 4, 48 / 60; con 5, 43 / 43; con 6, 31 / 40; con 8, 36 / 43 (260 partidas). O sea que con 5 o más conviene jugar primero, y así lo elige la compu.

- ✅ **☄️ Bola de fuego: flor, 2 en el centro y 1 alrededor, sin espera al principio** (dueño, 2026-12-29; unas horas antes había elegido el triángulo de 2). Medido con la compu contra sí misma: cuánto gana el equipo con Mago si el otro no lo lleva (3 / 4 / 5 héroes). Hoy, en flor de 2 y desde la ronda 2: 47 / 48 / 60. Sin espera, en flor de 2: 61 / 67 / 56. En flor de 1: 40 / 46 / 48. **En triángulo de 2 (la forma del cepo): 52 / 52 / 50.** Cuánto gana el que tiene Mago y además juega primero: hoy 51 / 43 / 57 · flor de 2: 69 / 69 / 57 · flor de 1: 41 / 44 / 49 · triángulo: 60 / 59 / 50.

## Después de la puesta online del Ajedrez (dueño, 2026-12-30), en este orden

- [x] **AJ1** · «que las invocaciones tengan un turno gratis genera situaciones raras, dos turnos seguidos del mismo equipo por ejemplo. Me gustaría probar si teniendo su propio turno cambia mucho la calidad del personaje»: simular el Summoner
  con el bicho jugando su propio turno (como un héroe más en la rueda) contra lo de hoy (de regalo), con 3, 4 y 5 héroes y los tres bichos; pasarle los números antes de tocar la regla.
  → Simulado (2026-12-30; la compu contra sí misma en «normal», equipos al azar, unas 1.800 partidas por versión, con 3, 4 y 5 héroes y los tres bichos; margen de 2 puntos). Cuánto gana el equipo del Summoner:
  hoy (de regalo) **54 a 55**; con turno propio como un héroe más **33** (sin invocar nunca, 29: cada jugada del bicho le regala una de héroe al rival); turno propio optativo 38; turno propio, los bichos pegando 1 más: 35, con 2 más de vida
  también: 39, y con el Summoner en 8 de vida en lugar de eso: **51**; arrancar con el bicho en el tablero no ayuda (31, y 39 pegando 1 más). **Los bichos actúan todos juntos al final de la ronda** (el dueño: «un turno de regalo, pero que eso no implique 2 turnos seguidos»): **52**.
  → Hecha (2026-12-30): los bichos juegan todos al final de la ronda, sin tocar números.
- [x] **AJ2** · un tráiler nuevo (2026-12-30): vertical, 45 s, una sola partida contada con suspenso («Te queda uno»). El guion y todo lo que lo arma, en `herramientas/trailer/` (`film.html`: las 12 tomas, jugadas reales filmadas cuadro por cuadro; `son.py`: música y efectos; `armar.sh`).
- [x] **AJ2b** · el tráiler directo (dueño, 2027-01-01): sin la parte cinematográfica de «Te queda uno»; 44 s, diez tomas (`son.py`, `TOMAS`: 21–28, 15, 29, 30): apertura con la galaxia de fondo, los ocho héroes con su nombre, cuatro jugadas (Bola de fuego, Embestida, invocar, Gancho que trae a un rival), «El mapa se achica», contra la compu o un amigo y hasta 6 equipos, el chat con los dos teléfonos (la toma 15 del anterior, a pedido), los cuatro tildes **en el tiempo de la música** (uno cada 0,86 s; el sonido va 0,11 s después, en `son.py`) y el cierre. La música es el final del tema del menú. Publicado en español y en inglés.
- [x] **AJ3** · el tutorial o partida guiada, para el que nunca jugó. (2026-12-30: primero la cámara, después una pelea de seis turnos; `docs/minijuego-ajedrez.md`, «Aprender a jugar».)
