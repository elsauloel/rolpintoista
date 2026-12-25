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
- [ ] **T12** · 🖼️ **El identikit** (inspirado en Face Lift, de Mario Party: el que mejor va con el programa, porque no pide reflejos entre pantallas). El GM deforma la cara de un
  parroquiano buscado; el grupo la ve unos segundos y cada jugador acomoda de memoria una parte (cejas, ojos, nariz, boca). Cuanto más se parece, más cobran.
- [ ] **T13** · ♟️ **Ajedrez de hexágonos** (nombre provisorio; dueño, 2026-12-26): «una especie de ajedrez, pero en el sentido de un tablero, 2 equipos, hexágonos, como una especie
  de versión mini express de nuestro propio juego. Roles, cada rol tiene un ataque y 2 skills con cooldown, distintos mapas, con obstáculos, pero que sea ágil. Turno, tuki, tuki,
  tuki, tuki». En discusión: no programar hasta definir las reglas. **Todo lo decidido y lo propuesto: [`minijuego-ajedrez.md`](minijuego-ajedrez.md).**
  Fichitas (dueño, 2026-12-26): «inventarle todas sus propias fichitas como si fueran en 3D, vistas desde arriba, picadas, dinámica». Boceto mostrado (miniaturas de juego de
  mesa hechas con código, sin imágenes): [`bocetos/ajedrez-escena.html`](bocetos/ajedrez-escena.html). Propuesto y sin responder: 4 por lado, una pieza por turno, sin dados
  (daño fijo), 30 s por turno, seis roles, tres mapas espejados, apuesta opcional.
