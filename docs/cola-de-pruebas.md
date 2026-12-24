# Cola de pruebas en el mapa

> **Las tres listas (dueño, 2026-11-24):** esta cola es la **lista general de desarrollo**; lo que el dueño tiene que ver en la compu va a
> [`pendientes.md`](pendientes.md) «🖥 Para recordarle al dueño cuando esté en la compu»; los temas de diseño que necesitan tiempo van a
> [`lista-de-diseno.md`](lista-de-diseno.md).

Pedido del dueño (2026-11-08): «Pone esto en la cola de pruebas y a medida que vas haciendo una prueba, me mandas los resultados y vas avanzando
con la programación de la siguiente en la cola.» Mientras el dueño diseña, las pruebas en el mapa no se hacen en el momento: se anotan acá y se
corren **de a una**, en orden, en segundo plano. Al terminar cada una se le pasa el resultado al dueño y se arranca la siguiente.

Reglas de cada prueba (las de siempre, ver `pruebas-en-el-mapa.md`): en «Claude · pruebas» / «Encuentro 2», **nunca «Mapa 1»**; respaldo antes y
restauración después; sin servidores ni navegadores viejos conectados; capturas para el dueño. Si aparece un error, se arregla, se prueba y se sube
(con el commit de siempre) y se anota en el resultado.

Estado: `[ ]` en cola · `[~]` corriendo · `[x]` hecha (con el resultado en una línea).

## 🛠 Cola de programación (de a una por vez; dueño, 2026-11-10)

> **Cómo se avanza (dueño, 2026-11-22):** una tarea por vez y **solo cuando el dueño dice «avanzá»**. Al terminarla se le pasan los
> resultados y se espera; sus comentarios que correspondan se agregan al final de esta cola. Ya no se encadena sola (ver `memoria-claude.md`).

### 🛠 Óleo reparador: que se entienda cómo se usa (dueño, 2026-12-17)

- [x] **Hecho (2026-12-17)**: al consumirlo (desde la mochila o la Botonera) se abre Equipo y mochila solo con un cartel verde arriba, la
  silueta y la mochila; las piezas dañadas brillan (en la silueta, un botón «🧴 Nombre 5/12 → +3»; en la mochila, la fila resaltada con
  «🧴 Reparar +3») y un clic usa el óleo; las rotas no (el cartel lo dice). «Cancelar» vuelve a la ventana de siempre. En combate, avisa que es
  fuera de combate. Sin nada dañado, lo dice y no se gasta. (`FichaEquipo.html(S, {oleo})`, `ui.abrirOleo` en `FichaAcciones.consumir`.)
  Probado con clics en el mapa (Peto 5/12 → 8/12, sin la Armadura rota; el óleo 2 → 1).
- Dos jugadores lo consumieron y no entendieron cómo funciona. El dueño: al consumirlo, **desde la mochila o desde la Botonera**, tiene que
  abrirse el menú de **equipo y mochila con la silueta**, donde se ven todos los objetos, con **destacados los que se pueden reparar** (los rotos), y
  ahí se elige cualquiera de ellos. Revisar cómo funciona hoy (`cat-oleo-reparador`, `FichaAcciones.repararArmadura`) y llevarlo a eso.

### 💥 «Revienta» como efecto para cualquier creep (dueño, 2026-12-16)

- [x] **Al usar una habilidad: hecho** (2026-12-21, P484): en el editor de habilidades de creep, paso «🪤 Trampa · 💥», la casilla «💥 Esta
  habilidad hace reventar al creep» con la misma configuración de «Explota al morir» y «Sobrevive» opcional. Probado con clics en el mapa.
- [x] El dueño: «el revienta al caer, o inclusive el revienta al ejecutar un skill, es un efecto que vamos a usar de vez en cuando… las abejas de
  Bizzante hoy en día explotan, inclusive tienen una animación… habría que pensar en incluirlo en el menú de efectos». Hoy solo lo tienen las
  invocaciones (`explota`, `vtt-hexgrid/js/54` y la animación de `js/158-acido-fx.js`). Llevarlo a los creeps como opción: **al caer** (la Rata
  hinchada de la pelea final de las minas: nube tóxica de radio 1, 1 turno, Veneno ×3) y **al usar una habilidad** (un kamikaze). Definir con el
  dueño qué se elige (área, daño y elemento, estado, zona que queda) y dónde aparece («menú de efectos»).

### 🧠 Control Mental: que el jugador maneje al creep controlado (dueño, 2026-12-12: «para después de las clases»)

- [x] Hecho y probado con clics (2026-12-14, P476, `vtt-hexgrid/js/164-control-mental.js`): el duelo Especial contra Res.Mt; al ganarlo el creep
  empieza su turno con todos sus No2 y el Mago lo mueve, ataca y usa sus habilidades desde la Botonera reducida (los SP los paga él); «🧠 Finalizar
  control» lo devuelve. La pantalla del GM hace de puente (tiene que estar abierta). Falta: el nivel 2 y confirmar los supuestos (P476).

### ✨ La luz de los creeps en el mapa (anotado 2026-12-11, al cargar el Gusano de luz)

- [x] **Hecho (2026-12-18, P479)**: el creep publica su luz y su visión de más (`CreepCalculo.vistaPub` → `resumen.luz`,
  `resumen.visionMas`); con niebla ilumina su disco para todos (se lo ve de lejos en la oscuridad) y suma a lo que ve el bando del GM
  (`luzCreepDe`, `lucesDeCreeps`, js/03). Uno oculto, en Sigilo o caído no alumbra. Probado en el mapa con la niebla prendida.
- **Luz portada en los creeps** (lo pedido): hoy el mapa solo dibuja la luz que llevan los personajes (`statPjDe`, `vtt-hexgrid/js/03`). El Gusano de luz
  (Cuerpo luminoso, Luz portada +1) no ilumina nada todavía; su armadura lo aclara con «✋ A mano». Decidir con el dueño si un creep que brilla
  ilumina para todos (y se deja ver en la oscuridad) antes de programarlo.

### 📝 Notas de la sesión con los jugadores en «El origen» (dueño, 2026-11-27: «anotalas primeras en la cola… de a una»)

- **✅ hecho (2026-11-27) — 😈 Enyetar C: elegir CUALQUIER tirada del último duelo (también el daño y los d20 del crítico), y
  que la Moneda / WC y el Golpe de suerte también puedan deshacer el último duelo** (dueño, 2026-11-27): «puede que la persona quiera rerolear no
  necesariamente la tirada de probabilidad de golpe, sino la tirada de daño, por ejemplo… Tira enyetar y te dice: del último duelo tenés estas tiradas,
  ¿cuál querés enyetar?… Todo si la descripción de enyetar lo permite». La descripción de Enyetar dice «obliga a repetir una tirada y quedarse con el
  valor más bajo» (cualquier tirada de un enemigo), así que sí lo permite. Hoy (`Duelo.tiradasEnyetables`, comun/duelo.js) la lista ofrece una sola
  tirada por lado: el PdG / Fuerza del atacante o la Evasión / Bloqueo del defensor; no el daño ni los d20 del crítico. Que la lista muestre todas las
  tiradas de ese enemigo en el último duelo (PdG, daño, d20 del crítico, Bloqueo, Evasión, la de una habilidad…) y elegís cuál; al deshacer, se vuelve a
  ese punto (enyetar el daño: se deshace el daño y se vuelve a tirar con la peor). Y (P366 2) la Moneda / WC Re-roll y el Golpe de suerte también pueden
  deshacer el último duelo, por el mismo camino (js/138), cada uno con su regla (la Moneda: vale la segunda; el Golpe de suerte: la mejor).
  - **Hecho (2026-11-27, Claude).** **Todas las tiradas:** la lista del 🐈‍⬛ y la fila «⚡ Entre tiradas» muestran cada tirada de ese enemigo, con su
    nombre y su número («Daño de Warrior · Hachero (14)», «D20 del crítico de…», el PdG, la Fuerza, la Evasión, el Bloqueo, la tirada y la resistencia de
    una habilidad): las del duelo en curso que todavía se pueden cambiar (**el daño ya tirado y todavía sin aplicar** también, y los d20 del crítico) y,
    del último duelo terminado, todas con «↩». En curso: la pausa y la maldición de siempre (A); si la tirada ya pasó o el duelo terminó: la B, con el
    mismo cartel de lo que se deshace. **El daño:** se devuelve lo que dejó, se repite con los mismos dados y lo mismo que se le sumó (la espalda, la
    presa…), queda el más bajo y hay que volver a tocar «💔 Aplicar el daño». **Los d20 del crítico:** se repiten y el multiplicador sale de los nuevos
    (queda el peor); el daño se vuelve a aplicar con ese multiplicador. **Las reglas de cada tirada se respetan al repetirla** (antes no): el «÷2» de un
    estado, la Evasión que no baja de 1, el daño que no baja de 0. **La Moneda / WC y el Golpe de suerte sobre el último duelo** (P366 2): en sus botones
    fijos (🪙 ofrece primero tus tiradas del último duelo, si es de los últimos 10 minutos, y «Otra tirada» abre la lista de siempre; 🧚 lista también el
    último duelo) y en la fila, con «↩»: el mismo cartel de lo que se deshace, sin maldición. La Moneda: se cobra (la moneda o la carta), la pantalla del
    GM deshace y la tirada se borra para volver a tirarla con el botón de siempre (vale la segunda). El Golpe de suerte: se paga y la pantalla del GM
    deshace, repite la tirada y queda la mejor. Tiradas propias (Moneda) o propias y de aliados (Golpe de suerte). Los textos de Enyetar y del Golpe de
    suerte se pusieron al día (las copias guardadas se actualizan solas). Sin reglas nuevas. Probado con clics en «Prueba · General» (GM, J1, J2; dados
    de verdad salvo donde se dice): el Hachero le pega a J1 (15) y J2 enyeta **el daño** del último duelo (la maldición perdió dos veces con dados de
    verdad; la tercera, con el PdG.Esp de J2 elegido a mano en 8): la vida de J1 vuelve de 36 a 50, el daño se repite (15 y 12 → queda 12) y J1 lo
    vuelve a aplicar (39); **un crítico** (el PdG del Hachero a mano en 20 para que salga; los d20 de verdad, 11 y 2): J2 enyeta los d20 (salió 18 →
    queda 11, ×2) y la vida vuelve; **J1 usa la Moneda** sobre su defensa de ese duelo (era un Parry: la vida vuelve de 11 a 39, se borra la tirada, la
    vuelve a tirar con Evasión, 4); **J2 usa el Golpe de suerte** sobre esa Evasión de J1 (4 y 1 → queda 4; la vida vuelve de 5 a 39 y se resuelve de
    nuevo); y **en curso**, J2 enyeta el daño todavía sin aplicar desde la fila (la maldición ganó con dados de verdad: 15 y 10 → queda 10). La vuelta,
    «quedó igual». Pruebas: 1192. Sin probar con clics (a `docs/pruebas-en-el-mapa.md`): la moneda desde la fila del cuadro y con la WildCard, y el
    Golpe de suerte sobre el daño en curso. Dudas: P368.
- **✅ hecho (2026-11-27) — 🧚 «Re-roll» del Support pasa a llamarse «Golpe de suerte»** — Hecho: el nombre nuevo en la habilidad de clase
  (`support-reroll`, el id interno no cambió; no hay versión de creep), el botón fijo 🧚 (`comun/flotantes.js`, js/39), la fila «⚡ Entre tiradas»
  (js/137), la pausa del duelo (`comun/duelo.js`), la Mesa, la Crónica, los avisos (js/38, js/39), la guía de diseño y el manual (09 y 07, recompilado).
  Descripción corta («⚡ Flash. Repetís tu última tirada del duelo, o la de un aliado, y te quedás con la mejor. Cuesta 2 SP.») y las minucias al
  «📋 Detalle» (`reglas`); sin fechas en el texto visible. Las copias guardadas se ponen al día solas (`FichaGuardado.migrarHabsDeClase`, salvo las
  editadas a mano). La Moneda «Re-roll (WC-Moneda)» y la WildCard, igual. De paso: la fila decía «el Evasión de…» (ahora «Evasión de…»), y el
  Golpe de suerte, el Empower y Desarmar fallaban con «ConfirmarTurno is not defined» si quien los usaba no había abierto antes su Botonera
  (`confirmarTurnoListo`, js/11). Probado con J1 y J2 en «Prueba · General»; 1187 pruebas en verde. Pregunta del emoji: P367.
  (Pedido original: dueño, 2026-11-27, primero eligió «Viento en popa» y después lo cambió: «en vez de viento en popa vamos a ponerle golpe de suerte»; pidió «algo que dé a entender
  que es algo mejorcito, algo como una bendición… buena fortuna»; era «algo… buena fortuna»). Cambiar el nombre en la habilidad de
  clase (y la de creep si existe), el botón fijo 🧚, la fila «⚡ Entre tiradas», la Mesa, la Crónica, los avisos y el manual; que las copias guardadas se
  pongan al día solas (`habClaseId`). Sin cambiar la regla. Ojo: no confundir con la Moneda «Re-roll (WC-Moneda)», que sigue igual.)
- **⏸ PAUSADA (dueño, 2026-11-27: «pausá la ficha lite»; lo hecho, sin subir, en `docs/pausado/ficha-lite-2026-11-27.patch` — se recupera con `git apply`; faltaba la prueba con clics, las capturas del «ahora», el commit y la nota en `vtt-hexgrid/CLAUDE.md`; ojo: el parche hace que el 📜 del token de otro jugador abra su ficha lite (solo mirar) en vez de su ficha completa, a confirmar con el dueño) — 📜 Ficha lite: stats, derivados,
  resistencias elementales y un botón «Habilidades + pasivas»** (dueño, 2026-11-27, con captura de la ficha lite de un personaje): «en la ficha lite me
  gustaría que se vean los stats, los stats derivados, las resistencias elementales. No entiendo por qué elegiste destacar "sigilo" entre la información
  relevante por sobre la demás… también acá entre los botones de la base debería haber uno que diga "habilidades + pasivas", que abra un segundo recuadro
  que te permita verlas». Que se vean los atributos, los stats derivados y las resistencias elementales (sin destacar el Sigilo por sobre lo demás), y un
  botón «⚡ Habilidades + pasivas» que abra un segundo recuadro con las dos (descripción corta y el «📋 Detalle» plegado; si es el dueño, poder usarlas
  como en la Botonera). Ver `comun/ficha-lite.js` y `vtt-hexgrid/js/15-ficha-lite.js`. (Reemplaza a la entrada «📜 Ficha lite: un botón para ver las
  habilidades».)
- **✅ hecho (2026-11-27) — 😈 Enyetar puede reabrir un duelo y volver atrás** (dueño, 2026-11-27: «cuando ponés a enyetar cuando ya
  se cerró un duelo, no te permite. Y hay veces que los duelos avanzan y el tipo de "no, quiero tirar a enyetar" se dice en el momento. Entonces, que enyetar
  te permita reabrir un duelo y volver atrás con la resolución. Como que si tirás a enyetar, te aparezca la lista de las últimas tiradas en duelos
  abiertos o en duelos cerrados. Y que, entre comillas, se vuelva atrás, se deshaga todo lo que se resolvió a raíz de ese tiro en adelante y se recalcule
  con enyetar»). Pasos: (1) al usar Enyetar, una lista de las últimas tiradas en duelos abiertos y cerrados (de quién, qué tirada, de qué duelo); (2) al
  elegir una, el duelo se reabre en ese punto: se deshace lo que se resolvió desde esa tirada (daño, estados, No2/SP cobrados, vida, Mesa marcada como
  deshecha) y se recalcula con Enyetar; (3) proponerle al dueño hasta dónde se puede deshacer (cuánto tiempo atrás, qué pasa si ya se movieron tokens o
  empezó otro turno) antes de programar. Relacionada con la nota «⚔ Que los duelos no se cierren solos, para poder usar Enyetar» (de abajo).
  - **🔎 Investigado (2026-11-27, Claude, sin programar) → la propuesta y las preguntas están en P363 (`preguntas-abiertas.md`).** Lo que se encontró:
    (1) que el cuadro se cierre a los 10 s (`AUTOCIERRE_MS`) es solo lo que se ve: lo que de verdad frena a Enyetar es `puedeReabrir`/`campoPolilla`
    (`comun/duelo.js`): apenas hay daño tirado, d20 del crítico o un efecto tirado, ninguna tirada se puede cambiar (lo mismo que la Moneda y la
    Polilla). La ventana real dura lo que tarda el atacante en tirar el daño, unos segundos. (2) Enyetar es una habilidad con su propio duelo (PdG.Esp
    contra Res.Esp): mientras se resuelve, el duelo de origen sigue andando, y cuando gana la maldición ya está cerrado → sale «✋ a mano». (3) Al
    aplicar, `enyetarAplicar` (js/38) no usa la tirada que se eligió en la lista: busca de nuevo la más reciente de ese enemigo. (4) La lista deja
    afuera las tiradas de habilidades (`x.hab`), los duelos de más de 10 minutos y mira solo los últimos 10 duelos. (5) Al aplicar el daño pasan
    muchas cosas fuera del duelo (vida, Espinas, Drenar, salto del rayo, Sed de sangre, Ankh/Fénix/Último aliento, durabilidad, empujón, cambiar de
    lugar, termina el turno, contraataque, la cascada de un área): el duelo guarda la vida de antes y la de después (`dano.hpAntes/hpDespues`) y los
    estados aplicados, pero no todo lo demás. (6) La Mesa no deja editar una línea ya publicada (`tiradas` es solo crear): para tacharla hace falta una
    regla nueva; sin regla, se suma una línea «↩ deshecho».
  - **✅ Parte A hecha (2026-11-27, Claude; sigue en cola por la B).** Al elegir una tirada en la lista del 🐈‍⬛, ese duelo queda **en pausa** con el
    cartel «😈 X le está echando la yeta a Y…» (violeta, en el lugar del veredicto): no se tira el daño, los d20 del crítico, los efectos ni el desempate
    (y si la yeta es sobre el contacto, tampoco el Bloqueo), y lo que pasa «cuando se resuelve un duelo» (el resumen de la Mesa, la cascada de un área,
    termina el turno…) espera. Si la maldición gana, se repite **exactamente la tirada elegida** (se arregló la falla de buscar «la más reciente») y el
    duelo sigue desde ahí; si pierde, se cancela o nunca se llega a echar (60 s sin el duelo de la maldición), sigue como estaba. **«▶ Seguir sin la
    yeta»** para el GM y para quien la echó. La lista suma **las tiradas de habilidades** (la de un Rayo mágico, la resistencia de un objetivo) y avisa
    si el duelo ya terminó pero esa tirada todavía se puede cambiar. Re-roll, Mal de ojo, Empower y la Polilla no hacen esperar (el 🧿 ahora también
    repite la tirada exacta que eligió el GM). Sin reglas nuevas: la pausa vive adentro de `ataque` (`ataque.yeta`). **Para la B queda:** la lista ya
    sabe mostrar los duelos cerrados (`incluirCerrados`, apagado) y cada duelo anota sus yetas en `ataque.yetaHist` (quién, a quién, qué tirada,
    antes / nueva / queda, cómo terminó). Probado con clics en «Prueba · General» (GM, J1, J2): la yeta que gana sobre el PdG de un creep antes del
    crítico, la que pierde, la de una habilidad (Maldición de la coraza) y «Seguir sin la yeta»; la vuelta, «quedó igual». Pruebas: 1177. Duda: P364.
    La pausa sirve tal cual para la A2 (cualquier botón entre tiradas puede poner la misma pausa).

  **A2 — los botones entre tiradas (dueño, 2026-11-27, con boceto sobre el cuadro del duelo):** «me gustaría que los botones aparezcan en el menú, entre
  tiradas, siempre que vengan al caso. En los duelos propios del jugador, así. Con ese espacio dividiéndose en botones por cada opción disponible (por
  ejemplo estos tres) [Polilla · Enyetar · Re-roll (WC-Moneda)]. WC = WildCard. De esta manera se ve más claro sin interrumpir la partida. Seguimos con la
  idea de que si alguien tira enyetar, re-roll, etc., el duelo se pausa hasta que se resuelva». En el cuadro del duelo, entre una tirada y la siguiente
  (por ejemplo entre «PdG contra Evasión» y «Daño»), una fila de botones, uno por cada opción que ese jugador tiene disponible para esas tiradas
  (Polilla, Enyetar, Re-roll «WC-Moneda», Mal de ojo, Empower…); al tocar uno, el duelo **se pausa** hasta que se resuelva (ya no solo Enyetar: cambia
  lo decidido en P363 2b). La Moneda Re-Roll se muestra como «Re-roll (WC-Moneda)». **Para evaluar con el dueño antes de programar:** (1) si queda
  redundante con el botoncito lateral (🐈‍⬛ / 🪙 / 🦋) o si el lateral se saca; (2) la distinción entre duelos propios y de terceros: el Empower del
  Support se usa mucho sobre tiradas ajenas, ¿en un duelo entre otros también aparece la fila (para quien tenga algo que usar), más chica o plegada?
  **A3 — ajustes de la A (dueño, 2026-11-27, P364 y lo visto jugando):** (1) a los 60 s, si la yeta no se echó, el duelo sigue solo **con un aviso en el
  cuadro del duelo** que diga qué pasó; (2) mientras se enyeta una tirada, **esa tirada queda congelada**: la Moneda / WC, la Polilla y el Empower no se
  pueden usar sobre ella hasta que se resuelva la yeta (después sí); (3) **la tirada de Enyetar, dentro del mismo cuadro del duelo**: «duelo abierto,
  alguien tira enyetar, se abre un duelo aparte pero queda minimizado y uno seguía viendo el duelo… habría que ensamblar la tirada del enyetar dentro del
  mismo duelo, no tener que minimizar un menú para abrir otro, resolver y volver al menú inicial» — la maldición (PdG.Esp contra Res.Esp) se resuelve
  como un paso más del duelo original (en el lugar de la pausa), sin abrir un duelo aparte.
  - **✅ A2 y A3 hechas (2026-11-27, Claude; queda la B).** **La fila entre tiradas:** en el cuadro del duelo, después de una tirada que todavía se
    puede cambiar (y cuyo par ya se tiró, para no adelantar ningún número secreto), una fila «⚡ Entre tiradas» con un botón por cada cosa que quien
    mira puede usar: 🦋 Polilla, 😈 Enyetar (si le alcanza el SP), 🧚 Re-roll del Support, 🧿 Mal de ojo (el GM, con un creep), 💪 Empower y
    **🪙 Re-roll (WC-Moneda)**; cada botón dice sobre qué tirada actúa y cuánto cuesta. La Moneda Re-Roll y la WildCard **sí existen por separado**: con
    las dos, el botón pregunta «¿Con qué volvés a tirar…?» (🃏 WildCard / 🪙 Moneda Re-Roll). En un duelo propio la fila va abierta; en uno ajeno,
    plegada en «⚡ Tenés algo para usar acá (N)», que se abre con un clic. **Todo pausa el duelo** (la misma pausa de A, ahora con su tipo; cambia lo
    de P363 2b) hasta que se resuelve: lo levanta la tirada cambiada, en la misma escritura; si no se llega a usar, la pantalla del GM a los 60 s.
    Los botoncitos de arriba que ya están en la fila (🐈‍⬛ 🧚 🧿 💪 🦋 🪙 🃏) **se esconden mientras quien mira tiene un duelo abierto** (los demás, como
    😇, el anillo o los Flash, siguen en «Podés usar»). **A3:** (1) la maldición de Enyetar (PdG.Esp contra Res.Esp) **se tira adentro del mismo
    cuadro**, como un paso más en el lugar de la pausa, con sus botones de siempre, sus dados 3D y su línea en la Mesa; lo ven todos los que miran
    ese duelo; el duelo de la maldición ya no tiene cuadro ni botón propio, y si gana, quien la echó pide el efecto solo (sin «Aplicar»);
    (2) **la tirada queda congelada** mientras dura la pausa: ni Moneda/WC, ni Polilla, ni Re-roll, ni Empower (tampoco desde los botoncitos);
    después sí; (3) **el aviso en el cuadro**: al terminar una pausa, un cartel chico por un minuto y medio dice qué pasó («😈 Blanco J2 no llegó a
    usar la yeta a tiempo (60 s): el duelo siguió solo, como estaba», «😈 … repitió su PdG: 11 y 13 → queda 11», «💪 … le dio Empower…»).
    Sin reglas nuevas. Probado con clics en «Prueba · General» (GM, J1, J2): la fila de J1 atacado por el Hachero (Polilla y Re-roll WC-Moneda),
    la plegada de J2, Enyetar desde la fila con la maldición adentro del mismo cuadro y la tirada congelada, el Empower de J2 a J1 (el +3 se gastó
    en la Evasión que volvió a tirar), el Re-roll eligiendo la Moneda, la Polilla y el aviso a los 60 s; la vuelta, «quedó igual». Sin probar con
    clics: el Mal de ojo y el Re-roll del Support desde la fila (`docs/pruebas-en-el-mapa.md`). Pruebas: 1181. Dudas: P365.
  - **✅ B hecha (2026-11-27, Claude) — el último duelo terminado.** En la lista del 🐈‍⬛ y en la fila «⚡ Entre tiradas» del cuadro (si es el último
    duelo que terminó) aparecen sus tiradas con «↩ … 🔒». Al elegir una, un cartel dice qué se deshace solo y qué no; si hay algo que no, ofrece
    **«⚙ Aplicar automático / ✋ Resolver a mano»**; si algo lo hace imposible (quien lo recibió ya no está, era un objeto), dice por qué y no lo hace.
    Después, la maldición adentro del mismo cuadro (como la A3). Si gana, la pantalla del GM: devuelve **la vida por diferencia** (una cura del medio
    se respeta; si cayó y volvió, la vida de antes y lo que gastó: Pacto, Ankh, Llama de Fénix, Anillo del último aliento), **los estados** como
    estaban antes del duelo (los que puso, los escudos que gastó, los que se fueron al caer), **la durabilidad / la Armadura rota de las piezas**, y lo
    que ganó o perdió quien pegó (**Espinas, Espejo, Drena, Luz sanadora**); el duelo vuelve a esa tirada (repite y queda la peor) y se resuelve de
    nuevo. **No se deshace solo** (queda en la lista a mano): el empujón o el gancho, cambiar de lugar, el dodge roll, «termina el turno», el
    contraataque, el área en cascada, el rayo que saltó, el virote en el mapa, el orden de turnos (Demora, Sed de sangre…), el arma en el piso, el
    Miti-Miti, la Vida extra del drenaje. **Mesa:** se tacha la línea vieja del resultado («↩ cambiado por 😈 Enyetar de X») y se suma «↩ Deshecho…»
    con lo devuelto y lo que queda a mano; **regla nueva de Firestore** (`tiradas`: solo sumar `deshecha`) que **el dueño tiene que pegar**: sin ella
    queda la línea «↩ Deshecho» sin tachar y avisa. **Crónica:** la tarjeta «↩ Deshecho por 😈 Enyetar de X». Para devolver los estados, el GM anota
    cómo estaba quien recibe antes del primer daño o efecto (`ataque.previo`). Moneda / Re-roll del Support sobre el último duelo: todavía no (P366).
    Probado con clics en «Prueba · General» (GM, J1, J2): el golpe del Hachero deshecho (40 → 50, la pieza vuelve), el golpe que lo dejó en 0
    deshecho con «Aplicar automático» (0 → 37), la fila del último duelo, el duelo anterior sin oferta y la línea sin la regla; la vuelta, «quedó
    igual». Falta ver lo anotado en `docs/pruebas-en-el-mapa.md`. Pruebas: 1186. Dudas: P366.
- **✅ hecho (2026-11-27) — 🏹 Mover una flecha silbadora puesta en el mapa** (dueño, 2026-11-27, notas de la sesión): «había una flecha silbadora en un mapa, quise moverla y no encontré cómo, debería poder hacerse con mover libre».
  **Hecho:** la flecha que erró (y el arma que se cae) iba fijada y sin botones. Ahora el GM y quien la tiró la arrastran con el mouse, sin No2; un
  clic sin arrastrar sigue preguntando si la levantás. Si cayó debajo de un token que no movés, el clic la toma igual. El cartel dice «la tiró X» y
  cómo moverla. Probado con clics en «Prueba · General» (GM, J1, J2); la vuelta, «quedó igual». Pruebas: 1192. Dudas: P369.
- **✅ hecho (2026-11-27), investigado sin cambio de código — ⚡ Un ataque de Rockardo no le bajó los No2** (dueño, 2026-11-27, notas de la sesión): «recién en el origen de las especies un ataque de rockardo no le bajó los nitros». Investigar por qué no cobró los No2 del ataque.
  **Qué fue:** el ataque con la Maza al Goblin Alquimista en el primer turno de Rockardo (23:14 del 26/11). Sí cobró, pero ocho segundos después otra
  pantalla guardó encima una copia de la ficha de un minuto antes (el Historial: «SP 5 → 7» sin ningún botón ni aviso): se fueron los 2 No2 y 2 SP de
  Arrastrar y los 5 No2 del ataque. Lo demás de la sesión cobró bien (el tercer turno descontó la deuda de 5 del ataque de oportunidad). En el segundo
  turno pasó lo mismo a las 23:53, pero se corrigió solo a los 13 s. Leído solo de Firestore (Mesa, duelos, Historial), sin abrir pantallas de la
  partida. En «Prueba · General», con una sola pantalla, Arrastrar + ataque cobraron bien. **Queda P370** (¿tenía dos pestañas? y cómo evitar que una
  pantalla vieja pise la ficha). Pruebas: 1192.
- **✅ hecho (2026-11-27) — 💾 Que una pantalla vieja no pise la ficha (P370, la A)** (dueño, 2026-11-27: «vamos con la solución A»).
  **Hecho:** antes de guardar, cada pantalla (la ficha, el mapa) mira en Firebase si esa parte de la ficha cambió desde la última vez que la leyó.
  Si cambió, no la pisa: suma encima lo que cambió ella. La vida, el SP gastado, los No2 y los ataques del turno van como diferencia (si una gastó 2 y
  la otra 2, quedan 4 gastados); lo que esta pantalla no tocó queda como está; si las dos cambiaron la misma lista (mochila, estados…), queda la de
  la que guarda, solo en esa lista (P371). Si la pantalla estaba atrasada, primero se pone al día y recién después escribe el resumen que ven los
  tokens. Con una sola pantalla todo sigue igual. **Probado con clics** en «Prueba · General» (Jugador 1 con el mapa y la ficha en otra pestaña; la
  pestaña de la ficha «dormida», sin escuchar): **antes** del arreglo, Arrastrar desde el mapa (−2 No2, −2 SP) y la ficha vieja cambia los despojos →
  los No2 y el SP volvieron a 6/6 y 24/24; **después**, quedan 4/6 y 22/24 con los despojos nuevos, y la ficha vieja se pone al día sola. También: un
  gasto en cada pantalla (suman), el mapa atrasado guardando encima de un cambio de la ficha, recibir daño, ⟳ Pasar de ronda del GM (una sola vez) y
  el aviso «No se pudo guardar… se reintenta sola» sin red (guardó al volver). La vuelta, «quedó igual». Pruebas: 1198. Dudas: P371. Sin reglas nuevas.
- **✅ hecho (2026-11-27) — 🚩 El Estandarte de guerra no tira resistencia a Shockwave** (dueño, 2026-11-27, notas de la sesión): «el estandarte de guerra no debe tirar resistencia a shockwave» (un estandarte/tótem no es un rival que se resista: que la onda no lo cuente como objetivo).
  **Hecho:** un tótem o un estandarte ya no entra en nada que pegue en área: ni en las ondas (Shockwave, Pisotón, Nova arcana…), ni en los conos, las
  líneas, los hechizos de área o el Meteoro (`dueloElegirAreaMapa`, js/13: el filtro de `esInerte` ahora vale siempre, no solo en lo de apoyo), ni en
  las nubes y zonas del suelo (`zonaAplicaA`, js/08). Se lo sigue rompiendo con un ataque o una habilidad dirigida a él. Los tokens sueltos con vida
  siguen recibiendo daño como antes. **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General»: el Support · Sanador clavó el Estandarte
  de guerra (desde sus Acciones, como en el juego) pegado a Blanco J1, y J1 tiró Shockwave con el Sanador y el estandarte al lado. Con el código de
  antes la cascada armó dos duelos (el segundo, «Estandarte de guerra se resiste»); con el nuevo, uno solo, contra el Sanador. Duda nueva: P372
  (¿un área que hace daño debería romper un tótem?; quedó la A: no los cuenta). El Barrido / Remolino (giro con el arma) no se tocó.
- **✅ hecho (2026-11-27) — 🚩 Un objeto dentro de un área: «¿Lo afecta?» (P372 ✅)** (dueño, 2026-11-27: «en vez de abrirse el duelo de manera directa con los objetos que tienen HP, los efectos en área le debe aparecer al propietario del objeto o al GM en su defecto una notificación… ¿Lo afecta? Sí, no. Y si lo afecta, se resuelve a mano»).
  **Hecho:** los objetos (tótems, estandartes y tokens sueltos con vida) ya no entran al duelo de ninguna onda, cono, línea, hechizo de área, Meteoro,
  Tormenta, zona del suelo, Barrido / Remolino ni Salto aplastante. Si quedan adentro y tienen vida, a quien lo decide le sale un cartel «🚩 X está dentro
  del área de Y (de Z). ¿Lo afecta?» con **Sí / No**: el objeto de un jugador le pregunta a él y también al GM (contesta el primero); un tótem, un
  estandarte o un objeto del GM, solo al GM. «No» cierra. «Sí» minimiza el duelo si hay uno abierto, selecciona el objeto, lo centra y abre el menú de
  su vida («1 · Recibe daño»), y deja la línea en la Mesa «X decidió que <efecto> afecta a <objeto>: se resuelve a mano». Sin tirada ni estados. La
  cascada sigue con los combatientes sin esperar. Una zona del suelo pregunta una sola vez por zona y objeto (también en cada Mantenimiento). Un objeto
  sin vida o roto no pregunta. **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General»: (1) el Support · Sanador clavó el Estandarte de
  guerra y Blanco J1 tiró Shockwave con los dos al lado: un solo duelo (contra el Sanador) y al GM le salió el cartel; «Sí» abrió la vida del estandarte
  (le bajó 4: 10 → 6) y dejó la línea; en otra pasada, «No» cerró y no hizo nada. (2) Una «Caja de prueba» de J1 (8 de vida) dentro del Hálito polar
  del Mago · Piromante: el duelo fue solo contra Blanco J1, el cartel le salió a J1 (y al GM con «lo decide Jugador 1»); J1 dijo «Sí» con el duelo
  abierto: el duelo se minimizó, se abrió la vida de su caja y el cartel del GM se cerró. (3) El Muro de fuego del Mago sobre la caja: preguntó una vez;
  después de «No» y dos ⟳ Pasar de ronda, no volvió a preguntar. (4) El Remolino de J1 con el estandarte al lado: un solo duelo (el Sanador) y el
  cartel al GM. Pruebas: 1201. Dudas: P373. La vuelta, «quedó igual». Sin reglas nuevas.
- **✅ hecho (2026-11-28) — 🔥 El Arma elemental no se va al cambiar el arma** (dueño, 2026-11-27, notas de la sesión): «un pj le tiró arma elemental a una de sus armas, después la cambió y no se le fue el estado». El estado tiene que ir con el arma (o irse al sacarla).
  **Hecho:** el estado ya sabía de qué arma era (y solo sumaba al pegar con esa), pero quedaba puesto aunque el arma se guardara. Ahora **solo vale mientras esa arma esté en la mano**: si se guarda, se cambia por otra, se da, se vende, se cae en un desarme o se rompe, se va, con el aviso «🔥 X ya no tiene Daga en la mano: se apagó 🔥 Arma ígnea: Daga» (también en la Mesa). Si la vuelve a agarrar, no vuelve (P374). Dos armas con el mismo nombre ya no comparten el encanto. Personajes (ficha y mapa) y creeps (mapa y GM Tools). Arma envenenada y las otras cargas no son de un arma: no cambian. Probado con clics en «Prueba · General» antes (el estado quedaba) y después (se va; al volver a equipar no vuelve; «¿Con qué arma?» ya no muestra el fuego). Lo que falta ver: `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — 🚩 El cartel «¿Lo afecta?» espera a que termine el duelo** (dueño, 2026-11-28: «la solución
  A es la que me gusta»): hoy el cartel de un objeto dentro de un área (vtt-hexgrid/js/139) aparece encima del duelo del área contra los combatientes;
  que espere a que ese duelo (o la cascada del área) termine y recién ahí aparezca.
  **Hecho:** el cartel ya no sale encima del duelo. Espera a que termine toda la cascada del área (resuelta, cancelada o terminada a mano) y a que en
  esa pantalla no quede un cuadro de duelo abierto (cerrado o minimizado); recién ahí aparece, al GM y/o al dueño del objeto. Si el área no alcanzó a
  ningún combatiente, sale enseguida. El Barrido / Remolino, el Salto aplastante, la Tormenta y el Meteoro esperan a que termine su secuencia. Las
  zonas del suelo preguntan como antes, pero esperan si hay un duelo a la vista. Si algo se atasca, sale igual a los 5 minutos y medio. **Probado con
  clics** en «Claude · pruebas 2», mapa «Prueba · General»: (1) Shockwave de Blanco J1 al lado del Support · Sanador con su Estandarte de guerra:
  mientras el duelo contra el Sanador estuvo abierto (y con el resultado a la vista) el GM no vio el cartel; al cerrar el cuadro, salió; «Sí» abrió la
  vida del estandarte y dejó la línea en la Mesa. (2) La Caja de prueba de J1 dentro del Hálito polar del Mago · Piromante: durante todo el duelo contra
  Blanco J1 (Evasión, PdG.Esp, daño, Escarcha) no salió nada; cuando el cuadro se cerró, le salió a J1 (y al GM con «Lo decide Jugador 1»); «Sí» abrió
  la vida de la caja. (3) Otra vez el Hálito polar, y el GM canceló el duelo: el cartel salió igual a los dos. Pruebas: 1205. Dudas: P375. La
  vuelta, «quedó igual». Sin reglas nuevas. Lo que falta ver: `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — 🔥 La silueta del Equipo marca el arma con carga elemental** (dueño, 2026-11-28: «me
  gustaría que en el diagrama con la silueta, en el recuadro de las armas se vea algún icono o señal que marque un arma cuando está con una carga
  elemental»).
  **Hecho:** el recuadro del arma con Arma elemental lleva el ícono del elemento (🔥 ❄ ⚡ 🧪 ☠ ☀ 🌑) en un circulito de su color, arriba a la
  izquierda (el ⚠ / 💔 de la durabilidad sigue a la derecha: si está gastada y encantada se ven los dos), y un contorno con un brillo suave del mismo
  color. Con el mouse sobre el ícono: qué suma y cuántos turnos le quedan; en el detalle del arma, la línea «🔥 Arma ígnea: +1d6 de fuego ×1,5 (para
  arriba) (quedan 3 turnos)». De dos armas con el mismo nombre, solo la encantada. Arma envenenada (vale para cualquier arma) no se marca. En la ficha
  y en el Equipo del mapa. **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General»: Blanco J1 con dos Dagas; Arma elemental ✋ Elegir
  → 🔥 → la Daga de la Mano 2: solo esa se marcó (mapa y ficha); gastada y encantada, los dos íconos; al sacarla desde la ficha, la marca se fue (y al
  volver a equiparla no volvió); ❄ en la Daga de la Mano 1 y sacarla desde la silueta del mapa: se fue con su aviso. Pruebas: 1207. Dudas: P376.
  La vuelta, «quedó igual». Sin reglas nuevas. Lo que falta ver: `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — 🔥 El Muro de fuego, que se vea mejor** (dueño, 2026-11-27, notas de la sesión): «corregir el muro de fuego para que se vea mejor…»; y el 2026-11-28: «se me ocurre quizás subirle el brillo y ponerle una línea/contorno. Lo mismo para las nubes...».
  **Hecho:** las zonas de fuego (Muro de fuego, terreno incendiado, la lava, el piso de la Mina napalm) y las nubes (Nube tóxica, Pedos, gases, humo,
  niebla, talco) llevan **un contorno marcado alrededor de toda la zona** (un resplandor del color de la zona, un filo oscuro finito y la línea clara
  encima, en el borde exacto de sus casillas; reemplaza a la línea punteada tenue) y **un relleno más vivo** (el fuego más encendido; la nube verde y la
  violeta más saturadas). El contorno del fuego late con las llamas (quieto con «reducir movimiento»). Las zonas comunes (sin nube ni fuego) también
  llevan el contorno. Va debajo de los tokens: no los tapa. Las formas libres, las trampas, el hielo, el charco, la curación y el Escudo elemental no
  cambian. **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General» (GM y Jugador 1): el Muro de fuego del Mago · Piromante sobre Blanco J1
  y J2, la Nube tóxica (dada al Debuffer · Maldito) sobre el Liviano, y tres zonas del asistente (Pedos violeta sobre J3, una niebla y una común),
  capturas antes y después, de lejos y de cerca. Pruebas: 1207. Dudas: P377. La vuelta, «quedó igual». Sin reglas nuevas.
- **✅ hecho (2026-11-28) — ☁🔥 Contorno que sigue la forma de la nube y del fuego** (dueño, 2026-11-28, eligió entre 8
  ideas dibujadas): nubes **C** (línea de algodón por afuera que se ondula despacio + el borde de las casillas tenue, punteado y quieto) y fuego **E**
  (lengüetas de llama que suben y bajan). «Probemos, siempre y cuando no ralenticen el programa.» Con «reducir movimiento», quietas.
  **Hecho:** las nubes llevan una línea clara «de algodón» que sigue el borde redondeado de la mancha, con un resplandor, que respira despacio, y
  por adentro el borde de sus casillas, tenue y punteado (quieto); las zonas de fuego (Muro de fuego, terreno incendiado, la Mina napalm) llevan
  lengüetas de llama naranjas con la punta amarilla en el borde de sus casillas, que suben, bajan y se mecen; el relleno de hoy queda. Con «reducir
  movimiento», quietas (medido: 0 píxeles cambian en la nube). **Rendimiento:** la forma de cada borde se arma una vez por zona y se guarda; la
  mancha borrosa de la nube también (antes se desenfocaba en cada cuadro); el fuego y las nubes se animan a ~20–30 cuadros por segundo y lo que está
  fuera de la pantalla no se dibuja. Medido con el mapa de prueba con 4 zonas grandes (Muro de fuego de 6, Nube tóxica de 7, un fuego y unos Pedos
  de 37 casillas): dibujar un cuadro tarda casi lo mismo (≈8,4 → ≈9,1 ms de lejos; ≈3,0 → ≈3,4 ms de cerca), y la pantalla quedó **más fluida**
  (el navegador de prueba pasó de ~10–18 a ~53–58 cuadros por segundo, porque ya no desenfoca la nube en cada cuadro). **Probado con clics** en
  «Claude · pruebas 2», mapa «Prueba · General» (GM, Jugador 1 y Jugador 2): el Muro de fuego del Mago · Piromante sobre Blanco J1 y J2, la Nube
  tóxica del Debuffer · Maldito sobre el Liviano, y un fuego y unos Pedos grandes; capturas de lejos y de cerca y un video de 5 s. Pruebas: 1207.
  Dudas: P378. La vuelta, «quedó igual». Sin reglas nuevas.
- **✅ hecho (2026-11-28) — 🔥 Las llamas, por el contorno del propio fuego** (dueño, 2026-11-28, al ver la E: «me gustan las nubes, no el fuego.
  En la muestra, la animación del fuego no estaba alrededor del hexágono sino alrededor del contorno mismo del efecto de fuego. Lo preferiría así»).
  **Hecho:** en las zonas de fuego (Muro de fuego, terreno incendiado, la Mina napalm) las lengüetas de llama ya no nacen en el borde de las casillas
  sino en el **contorno redondeado de la mancha de fuego**, como en la muestra elegida, con un anillo naranja con resplandor por ese mismo contorno;
  suben, bajan y se mecen. El borde de las casillas queda tenue, punteado y quieto, como en las nubes (para que se sepa qué casillas quema). Las nubes
  no se tocaron. Con «reducir movimiento», las llamas quietas (medido: 0 píxeles cambian). **Rendimiento:** el contorno se calcula una vez por zona y
  se guarda; las llamas fuera de la pantalla no se arman. Medido igual que la vez anterior (mapa de prueba con el Muro de fuego de 6, un fuego y
  unos Pedos de 37 casillas; tres medidas antes y tres después): dibujar un cuadro tarda lo mismo (de lejos ≈8,7 → ≈8,1 ms; de cerca ≈3,2 → ≈2,1 ms;
  mirando el fuego grande ≈3,3 → ≈3,8 ms). **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General» (GM, Jugador 1 y Jugador 2):
  el Muro de fuego del Mago · Piromante sobre Blanco J1 y J2 y un fuego grande; capturas de lejos y de cerca y un video de 5 s. Pruebas: 1207.
  Dudas: P379. La vuelta, «quedó igual». Sin reglas nuevas.
- **✅ hecho (2026-11-28) — ⏳ Las zonas con duración muestran un relojito con los turnos que les quedan** (dueño, 2026-11-28): «que las zonas
  que están en el mapa por un tiempo determinado muestren un iconito con un reloj de arena que muestre cuántos turnos les queda».
  *Resultado:* toda zona o forma con turnos (zonas de habilidades como el Muro de fuego o los Pedos, nubes, formas a mano, trampas con duración, portales,
  Acelerador) lleva encima un cartelito **«⏳ N»**, en una casilla libre de la zona (si están todas con token, corrido a la esquina), del tamaño de la
  pantalla (se lee de cerca y de lejos), rojizo con 1 o 0. Baja solo y se va con la zona. Lo ve solo quien ve la zona. El número sale de UNA cuenta
  (`ZonaDetalle.turnosQuedan`, la misma con la que se borra), que ahora usan también el cartel de la casilla, el de arriba y «Ver detalle» (que ya decía
  «Cuánto le queda»). Se dibuja después de los tokens, sin recalcular el lugar ni el número en cada cuadro. **Probado con clics** en «Claude · pruebas 2»,
  mapa «Prueba · General» (GM, Jugador 1 y Jugador 2): Muro de fuego del Mago · Piromante, Nube tóxica y Bomba de humo de prueba, una forma bajo un token y
  una invisible; ⟳ Pasar de ronda 3 → 2 → 1 → 0 y se fueron. Pruebas: 1215. Dudas: P380. La vuelta, «quedó igual». Lo que falta ver: `pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — 💨 Pedos Tóxicos: no se tienen que disparar al caminar dentro de la nube** (dueño, 2026-11-27, notas de la sesión): «en el origen el pedo tóxico se triggerea cuando caminan dentro de las nubes» y «el pedo tóxico está programado raro… al dar un paso se triggerea y eso no debería pasar. Solamente una tirada al principio del mantenimiento, al principio de la ronda» (ya estaba decidido así el 2026-11-24: una tanda en el Mantenimiento, una sola tirada del dueño). **Decidido (dueño, 2026-11-28): la B** («me expresé mal, debería ser la B»): quien **entra desde afuera** la resiste una vez al entrar (con la última tirada del dueño, como dice la descripción); **caminar adentro no dispara nada**; y en cada Mantenimiento, la tanda de todos juntos.
  *Resultado:* **la causa**: al terminar cualquier movimiento, el mapa revisaba todas las zonas donde quedaba parado el token (`zonaRevisarToken`, js/08) y,
  como una zona con daño «se vuelve a chequear siempre», en una zona con duelo por token eso abría otro duelo en cada paso, aunque ya estuviera adentro.
  **El arreglo**: en una zona con duelo por token, al moverse solo cuenta si el movimiento arrancó **fuera** de la zona (`ZonaDetalle.entraDesdeAfuera`);
  el Mantenimiento y el empezar del turno siguen igual. La misma causa afectaba a la Nube tóxica de los creeps (a quien la había resistido) y a las zonas
  con «tirada de la zona»: quedan arregladas con lo mismo. La descripción de los Pedos quedó corta y lo demás pasó a su «📋 Detalle» (cuándo pega, la
  tanda del Mantenimiento, el 20 natural, el jefe); las copias se ponen al día solas. **Probado con clics** en «Prueba · General» (GM, Jugador 1 y
  Jugador 2), antes (un paso adentro abría otro duelo) y después (pasos adentro: nada; entrar desde afuera: un duelo; ⟳ Pasar de ronda: la tanda de
  todos). Pruebas: 1218. Dudas: P381 (salir y volver a entrar). La vuelta, «quedó igual». Lo que falta ver: `pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — ☁ Más brillo al punteado de las casillas dentro de las nubes** (dueño, 2026-11-28, con captura de los Pedos Tóxicos
  violetas sobre un mapa claro: «en la nube de pedos tóxicos no se aprecia bien la línea punteada de los hexágonos… habría que darle un poco más de
  brillo»). Que se lea en nubes claras y oscuras, sin perder lo tenue. **Hecho:** la rayita del borde de las casillas es ahora casi blanca con un
  tinte del color de la nube, un poco más gruesa y con un filo oscuro finito debajo (se lee sobre fondo claro y oscuro); lo mismo debajo de las llamas
  del fuego. Sigue quieta y más fina que la línea de algodón; una sola pasada más por cuadro (`casillasPunteado`, js/50). Probado en «Prueba · General»
  con los Pedos Tóxicos (violeta), una nube de veneno (verde) y un fuego, sobre el fondo oscuro y sobre un fondo claro de piedra/arena puesto solo en
  la pantalla de la prueba (sin guardar). Duda de estilo: P382.
- **✅ hecho (2026-11-28) — ⚔ Que los duelos no se cierren solos, para poder usar Enyetar** (dueño, 2026-11-27, notas de la sesión): «que los duelos no se cierren solos, para poder usar enyetar» (dar tiempo / un botón para cerrarlo, para que entre un Flash como Enyetar). **Ojo (investigado el 2026-11-27, P363):** que el cuadro quede abierto
  no alcanza; lo que frena a Enyetar es que el duelo ya tiró el daño. Va junto con «😈 Enyetar puede reabrir un duelo» (opción A de P363).
  **Decidido (dueño, 2026-11-28): la B**: se sigue cerrando solo pero más tarde (~20 s); si esa pantalla tiene algo para usar en ese duelo (Enyetar, Moneda / WC, Golpe de suerte), no se cierra hasta que lo use o lo deje pasar.
  *Resultado:* el cuadro de un duelo terminado se cierra solo a los **20 s** (antes 10). En la pantalla que tiene algo para usar sobre ese duelo (lo que
  ofrece la fila «⚡ Entre tiradas»: 😈 Enyetar, 🧚 Golpe de suerte, 🪙 Re-roll WC-Moneda, 🦋 la Polilla, 🧿 el Mal de ojo del GM; el Empower no cuenta), no
  se cierra: abajo dice «⏳ Esperando: podés usar 😈 Enyetar (arriba, en «⚡ Entre tiradas»)» con el botón **Dejar pasar**, y la fila se abre sola. Al
  usarlo, o con Dejar pasar / Terminar duelo, se cierra; si lo usó, cuando el duelo se vuelve a resolver cuenta sus 20 s en todas las pantallas (antes,
  después de una yeta, quedaba abierto en las demás). Minimizado sigue esperando. Dudas: P383. Probado con clics en «Claude · pruebas 2», «Prueba ·
  General» (GM, J1, J2; Blanco J2 con Enyetar, Warrior · Hachero contra Blanco J1): GM y J1 se cerraron solos a los ~20 s; J2 siguió esperando a los
  30 s y minimizado; Dejar pasar lo cerró; usó Enyetar y, al volver a resolverse, las tres pantallas se cerraron a los ~20 s. Pruebas automáticas
  1220/1220. Sin ver con clics: el Golpe de suerte, la Moneda / WC, la Polilla y el Mal de ojo (`docs/pruebas-en-el-mapa.md`).
  **Tope de 90 s (dueño, 2026-11-28, P383 ✅: «ponele un tope de 90 segundos»):** el que espera porque puede usar algo, a los **90 s** desde que el
  duelo terminó (o desde que se volvió a resolver después de una yeta) se cierra solo igual, también minimizado. El cartel lleva la cuenta todo el
  tiempo: «⏳ Esperando: podés usar 😈 Enyetar (arriba, en «⚡ Entre tiradas») · se cierra en 45 s». Mientras el duelo está en pausa por la yeta, no
  cuenta. Probado con clics (mismo armado: Warrior · Hachero contra Blanco J1, Blanco J2 con Enyetar): J2 vio la cuenta bajar (88 → 67 → 42 → 12 → 4 s)
  y a los ~90 s se le cerró solo; minimizado, igual. Pruebas automáticas 1221/1221.
- **✅ hecho (2026-11-28) — ⏳ Ponerle un contador de turnos a las formas colocadas a mano** (dueño, 2026-11-27, notas de la sesión): «poder programarle contador a las formas colocadas manualmente» (Terreno y Formas: que se pueda poner o editar cuántos turnos dura, también después de colocarla).
  **Y el lugar del relojito ⏳ (dueño, 2026-11-28):** «si está en el centro va a haber muchos casos en los que el contador lo tape un token… quizás en algún vértice en el perímetro de la zona puede ser mejor, porque un token inclusive lo permitiría dejar a la vista, o cualquier vértice dentro de la zona también».
  *Resultado:* **el contador**: al seleccionar una forma (o zona, trampa, nube, fuego) que uno puso, el cartel de arriba muestra **«⏳ Duración»** (o
  «⏳ 3 · cambiar»); abre su ⚙ con «⏳ Cuántos turnos dura (desde ahora)», el botón **Sin límite** y una frase que explica cómo baja. Se ve en vivo y se
  guarda con Guardar; cuenta desde ese momento con la misma cuenta del mapa (`ZonaDetalle.turnosCambio`, también al colocar). Lo pueden cambiar quien
  lo puso y el GM; los demás no ven el botón. Al colocar, el campo se llama «⏳ Cuántos turnos dura (opcional)» y avisa que se puede cambiar después.
  (Ya existía un «Turnos que le quedan» escondido en el ⚙: ahora usa la cuenta del reloj y no le inventa un turno a una zona en su último paso.)
  **El relojito**: ahora va sobre un **vértice** de la zona (`ZonaDetalle.relojVertice`): uno del borde que no toque casillas con token, arriba si se
  puede; si no hay, uno libre de adentro; y se queda donde estaba mientras siga libre. Sin reglas nuevas. **Probado con clics** en «Claude · pruebas 2»,
  «Prueba · General» (GM, Jugador 1 y Jugador 2): J1 pintó una forma libre sin turnos → ⏳ Duración → 3 (⏳ 3 en el vértice de arriba del borde, también
  en la pantalla del GM) → 1 (rojizo) → Sin límite (se fue el reloj) → 2 → ⟳ Pasar de ronda: 1 → otra: se fue la forma. Otra forma puesta con 3 turnos
  desde el campo de colocar; J2 no ve «⏳ Duración» en la de J1 ni en un sólido del GM; el GM sí y la cambió a 5. Muro de fuego del Mago · Piromante
  sobre Blanco J1 y J2: el reloj en el vértice de arriba, sin tocarlos; mover un token lejos no lo mudó; con el Warrior · Hachero parado en la casilla de
  arriba, se mudó a un vértice libre del costado. Pruebas: 1229. Dudas: P384. La vuelta, «quedó igual». Lo que falta ver: `pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — ⏳ El relojito cuenta por turnos de quien la puso, sin cero, y se configura tocándolo** (dueño, 2026-11-28; revisa la
  P380): «que el timer cuente el inicio del turno de quien lo coloca al área como el momento de ir de un número para abajo, y que no haya cero, cosa que
  si yo pongo una nube y le pongo que dura un turno, va a durar una ronda completa, desde el turno en el que yo la coloco hasta el principio de la
  siguiente turno. Si lo pongo 2, van a ser 2 rondas completas. Y si el GM pone un área, una forma, y le pone un timer, puede elegir si el contador baja
  de número al principio de cada ronda o al principio del turno del token jugador/usuario/creep que venga al caso. Eso se debería poder acceder o desde
  el botón del engranaje de la forma, o que el mismo icono del relojito sea un botón. Que cuando no tenga configurado un contador esté el ítem y esté
  como con una rayita, entonces entienda que ahí se puede cliquear.»
  *Resultado:* **cuenta por los turnos de quien la puso, sin cero**: con N, dura N rondas completas; el número baja al empezar el turno de quien la puso
  y, cuando le tocaría llegar a 0, se va en ese momento (nunca se ve «⏳ 0»). Ya no se va antes por la ronda. Sin orden de turnos (o si quien la puso no
  está en el orden, o cayó), baja al pasar de ronda, también sin cero. Vale para todo lo que tiene turnos: formas, zonas, trampas, nubes, portales; las
  zonas de las habilidades (Muro de fuego, Pedos, Nube tóxica…) cuentan los turnos de quien las lanzó. **El GM elige cómo cuenta** al ponerla (en
  Terreno y Formas, «Cuándo baja el número») o desde el ⚙: «al empezar cada ronda» o «al empezar el turno de» un personaje, invocación o creep del mapa.
  Un jugador, siempre sus turnos (sin opción). **El relojito es un botón** para el GM y quien la puso: tocarlo abre la duración. **Sin contador** se ve
  «⏳ –» (tenue, punteado) solo para el GM y quien la puso (no en lo sólido); tocándolo se le pone. **Reglas de Firestore nuevas** (`relojModo`,
  `relojDe`): **hay que pegarlas**; mientras tanto se guarda igual y avisa que cuenta por ronda. **Probado con clics** en «Claude · pruebas 2», «Prueba ·
  General» (GM, Jugador 1 y Jugador 2; sin las reglas pegadas): narrativo, la forma de J1 de 2 → 1 → se fue sin mostrar 0; el «⏳ –» lo ven J1 y el GM,
  J2 no; tocarlo abre la duración. Combate con orden (J1, Piromante, J2, Hachero): el Muro de fuego del Mago · Piromante de 3 siguió en 3 al pasar de
  ronda, bajó en los turnos del Piromante, en la ronda 4 todavía le pegó a J1 (que juega antes) y se fue al empezar el turno del Piromante; J2 recibió sus
  3 golpes. El GM: una forma «por ronda» (2 → 1 al pasar de ronda) y una «por el turno de» Warrior · Hachero (sin reglas: avisa y cuenta por ronda).
  Pruebas: 1236. Dudas: P385 (la P380 quedó revisada). La vuelta, «quedó igual». Lo que falta (con las reglas pegadas): `pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — ☠ A un caído no lo afecta nada** (dueño, 2026-11-28, P387 5: «a un caído no lo afectan las áreas, las zonas, nada»):
  quien está en 0 de vida (personaje, invocación o creep) no entra en áreas, ondas, conos, zonas, nubes, trampas, auras ni el Tótem de silencio.
  *Resultado:* un solo criterio en todo el mapa (`tokenFueraDeCombate`, con la cuenta en `Combatiente.fueraDeCombate`): ya lo usaban en parte las áreas
  y las zonas (P225); ahora también el Salto aplastante, las trampas (no las dispara aunque lo arrastren; si otro la dispara, no lo alcanza), el
  Silencio del Tótem de silencio (antes se lo volvía a poner), los estandartes, la Calavera, el rayo, el perforante, las zonas con duelo y el sub-duelo
  de un área si cayó en el medio. **Arreglo de paso:** la Patota tenía una función con el mismo nombre que la de «aliados al lado» y la pisaba: desde el
  2026-10-21 el Muro de escudos, el Orbe del custodio, la Campana, el Mate y los **Estandartes** (el «🚩» a los aliados) no encontraban a nadie. Ahora
  vuelven a andar (sin caídos). **Probado con clics** en «Claude · pruebas 2», «Prueba · General» (GM, Jugador 1 y Jugador 2), con Blanco J1 y el
  Tanque · Escudero caídos al lado de Blanco J2, su Abeja y el Warrior · Hachero: el Shockwave de J2 → solo el Hachero (no el Escudero caído); el
  Hálito polar del Piromante → J2 y la Abeja (no J1, que estaba en el cono); el Muro de fuego encima de J1 y J2 y ⟳ pasar de ronda → solo J2; el Tótem
  de silencio → Silencio a J2 y la Abeja, a J1 no; J1 arrastrado sobre un Cepo → no se dispara; la Abeja pisa una Mina explosiva con J1 adentro → solo
  la Abeja. Revivido con ✚ (Titilando: el tótem avisa «no le entra»), al pasar de ronda el Muro le toca y el tótem lo silencia. Pruebas: 1245.
  Dudas: P388. La vuelta, «quedó igual». **Visto de paso (no se tocó):** al pasar de ronda, Blanco J1 caído contó 5 turnos de golpe (Turno 16 a 20,
  «Murió»): su ficha tenía Mantenimientos atrasados y al ponerse al día le corrieron todos juntos los turnos para morir. Lo que falta:
  `pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-29) — ☁ Nubes que tapan: lo decidido el 2026-11-29** (dueño, de `docs/nubes-que-tapan.md`): **P408** la duración de las
  nubes que tapan cuenta por los turnos de quien la puso (como el relojito); **P409** la Varita de niebla y la Bomba de humo consumible, limitadas a tu
  Rango y a una casilla que veas; **P410** corregir la frase de la varita («el humo no se va con el viento»): la nube no se mueve sola pero el vendaval
  la borra; **P412** la nube corta el cono del Sigilo como una pared; **P415** el consumible «Bomba de humo» pasa a llamarse «Bola de humo»;
  **P264** el anuncio de lo que hace alguien desde una nube sale después de delatarlo, igual en todas las pantallas. **Sumada el mismo día, P414**
  (dueño: «me parece bien la 414. Pintalo de algún color medio rosado, porque ya hay algunas nubes tóxicas violetas»): el gris solo para lo que tapa.
  *Resultado:* todo aplicado y probado con clics en «Prueba · General» (GM y Jugador 1). **P408**: la nube cuenta los turnos de quien la puso
  (relojito, sin cero; fuera de combate, por ronda): en combate, la Bola de humo (2) y la Varita de niebla (3) del Jugador 1 bajaron solo al empezar
  su turno, no al pasar de ronda; la Bola se fue al empezar su segundo turno. **P409**: fuera de Rango, «⚠ Esa casilla queda a 10: tiene que estar
  dentro de tu Rango (6)»; detrás tuyo, «⚠ Esa casilla no la ves…»; adentro, anda (también para las copias viejas). **P410**: «El humo se queda
  quieto, salvo que lo barra un vendaval». **P412**: el Hachero mirando a través de la nube no descubrió al Jugador 1 en Sigilo detrás (las zonas de
  riesgo lo muestran cortado); el cono de un área no se corta. **P414**: la Niebla de confusión (y toda zona llamada niebla, bruma o humo) va rosada.
  **P415**: «Bola de humo» (mismo id); las copias en fichas, cinturones y creeps se renombran solas al abrirse. **P264**: un creep tapado que ataca,
  deja una zona o usa una habilidad contra un rival guarda su línea de la Mesa hasta quedar delatado (en un duelo, la marca va antes de crearlo):
  el Mago · Piromante adentro de la nube, con el Muro de fuego y con Lengua de fuego, salió nombrado igual en la pantalla del GM y en la del Jugador 1.
  Además, las habilidades Bomba de humo (Asalto y creep) dicen «hasta tu/su próximo turno». **Nueva y aplicada: P417** (en la pantalla del GM, un creep
  en una nube contaba como visto por los jugadores). Pruebas automáticas 1308/1308. Lo que no se probó con clics, en `docs/pruebas-en-el-mapa.md`.
- **✅ resuelto (dueño, 2026-12-03: «esta tarea está resuelta») — 🕊️ Mensajes privados entre el GM y los jugadores, en los dos sentidos** (dueño, 2026-11-27, notas de la sesión): «que el gm pueda mandar mensajes privados a los jugadores» y «y vice versa» (que un jugador también le pueda mandar uno privado al GM). Revisar si hoy se puede en cada sentido (🕊️, `/m`, `/r`) y por qué no anduvo en la sesión.
  **En pausa (dueño, 2026-11-28):** ya existe (🕊️ y `/m Nombre texto`); «es bastante probable que yo haya visto mal, así que lo volveré a probar y te aviso».
- **✅ hecho (2026-11-28) — ❤ La barra de vida del token no coincidía con la de la ficha (vida máxima)** (dueño, 2026-11-27, notas de la sesión): «revisar que la barra de hp del token no estaba sincronizada con el hp de la ficha… pasó algo raro con el hp máximo»; y el 2026-11-28: «le aparecía como en 52 después de usar Drenar vida, siendo que… su máximo de vida es 25».
  *Resultado:* probado con clics con Larry en «El origen · CLON de pruebas» (GM, Jugador 3 —el de Larry— y Jugador 1; ficha, token del GM y token del
  jugador, comparados en cada paso). Se encontraron y arreglaron tres cosas:
  1. **El «52/25» era el Cuero duro contado como Vida extra.** Larry tiene una «Vida extra» común y el «Cuero duro (poción)», un escudo que solo frena
     el daño físico. La ficha y el token mostraban vida + los dos (25 + 12 + 15 = 52). El tope del 50 % sí se respetaba (la Vida extra común llegaba a
     12 = la mitad de 25). Ahora el número grande cuenta solo la Vida extra de verdad (25 + 12 = 37/25); el Cuero duro sigue en su chip. Además el
     resumen que lee el token no decía que el Cuero duro era «solo físico»: Drenar vida lo contaba para el tope y no daba Vida extra aunque la común
     estuviera en 0. Ahora lo dice (`soloFisico` / `soloEspecial` en el resumen) y Drenar vida da hasta el tope (probado: +7, de 5 a 12, «quedó +12»).
  2. **El máximo distinto en la ficha y en el token** (reproducido): sacar desde el ◎ del token un estado que sumaba vida máxima (o Con, o la
     Armadura rota) dejaba en el token el máximo viejo: ficha 47/25, token 47/35, y la vida escrita a mano desde el token topaba en 35. El ◎ del token
     escribía solo la lista de estados; ahora guarda el personaje entero (como «+ Estado»), con el resumen recalculado. Probado antes/después, por el GM
     con el control y por el Jugador 3.
  3. **La Vida extra de Drenar vida no llegaba** (quedaba en la cola sin aplicar): el token de Larry en el mapa de esa partida seguía a nombre del GM
     aunque el personaje ya era del Jugador 3, porque «Pasar un personaje a otro jugador» (el inicio) solo cambiaba los tokens del primer mapa. Ahora
     cambia también los de los otros mapas guardados; el token de Larry quedó a nombre del Jugador 3 (se lo volvió a pasar desde el inicio).
  Sin diferencias en el resto de los casos: Drenar vida, «1 · Recibe daño», «2 · HP directo» (bajar, subir, +N con Vida extra, por encima del máximo),
  y al revés desde la ficha (escribir la vida, curar, la Vida extra del chip, la Con 5 → 6 → 5). Larry y la rata quedaron como estaban. Pruebas
  automáticas 1240/1240. Duda nueva: P386 (la vida por encima del máximo cuando el máximo baja).
- **✅ hecho (2026-11-28) — ☠ Que al morir se borren los estados alterados** (dueño, 2026-11-27, notas de la sesión): «que cuando mueran se le borren los estados alterados».
  *Resultado:* al quedar en 0 de vida se le van los estados en ese momento, buenos y malos, a un personaje, a una invocación y a un creep, con el mismo
  criterio que al volver de la muerte (`Combatiente.quedaAlVolver`): quedan lo del equipo, lo de las pasivas, la Llama de Fénix sin usar, Vuela, Armadura
  rota, Desarmado, la Bronca y los Toques de carga; el Pacto y el Ankh del cinturón no son estados y no se tocan, y lo que marca que está caído (el
  inconsciente y sus 5 turnos) es aparte. Ya pasaba en parte (P270, 2026-11-21/23: el personaje cuando su pantalla lo dejaba inconsciente y el creep);
  lo nuevo: el personaje los pierde **en el golpe mismo** (aunque su jugador no esté conectado), **las invocaciones** también, y todo se cuenta en un solo
  lugar con **aviso al jugador** («💀 Caíste: se te fueron los estados») y la línea en la Mesa («💀 X cayó: se le fueron N estados (…)»). Al volver,
  `volverLimpio` sigue (ya casi no encuentra nada). Probado con clics en «Claude · pruebas 2», «Prueba · General» (GM y Jugador 1): Blanco J1 con
  Veneno, Sangrado, Bendecido, Hypeado, Llama de Fénix, Toques de carga, Vuela y un Ankh en el cinturón cae por un golpe del Warrior · Hachero → se
  le van los cuatro de paso, le queda lo demás y le sale «¿Con qué volvés?» (Llama o Ankh); elige el Ankh y vuelve con 12 de vida, Titilando, con la
  Llama guardada. Después, con Veneno, Afortunado y Miedo, su jugador le pone la vida en 0 a mano desde el token → se van los tres, aviso y Mesa; el GM
  lo revive con ✚. El Warrior · Hachero con Veneno, Hypeado, Miedo, Vuela y Bronca muere en un duelo contra Blanco J1 → quedan Vuela y Bronca. La
  Abeja de prueba con Veneno, Bendecido y Sangrado, a 0 a mano → se le van los tres, con su aviso. Pruebas automáticas 1243/1243; restaurar.js «quedó
  igual». Dudas: P387. Sin probar con clics: `docs/pruebas-en-el-mapa.md`.

- **✅ hecho (2026-11-20) — 💰 «Pasar a un aliado» en el menú de DDE y despojos** (dueño, 2026-11-20, con captura: «este menú de DDE y despojos debería tener un
  botón para poder pasarle a un aliado»). La ventanita «💰 DDE y despojos» de la ficha tiene abajo el botón **🤝 Pasar a un aliado**: cierra la ventanita y abre
  la misma ventana de siempre («Pasarle algo a otro personaje», la del 🤝 Pasar de la Mochila; `comun/intercambio.js`, sin tocar): a quién, cuántos DDE, qué
  despojos y cuántos. Las reglas son las que ya había: lo ofrecido queda apartado hasta que el otro acepta, al otro le sale «Te ofrecen algo — Aceptar /
  Rechazar», queda la línea en la Mesa, y en combate esa ventana solo deja pasar ítems (con sus No2). Esa ventanita existe solo en la ficha (el mapa y la
  ficha lite no la tienen; ahí se pasa con el 🤝 de arriba de la Mochila). Probado con clics en «Claude · pruebas 2»: Blanco J1 le pasó 20 DDE y 2 despojos
  normales a Blanco J1 b (50 → 30 y 3 → 1 en uno; 0 → 20 y 0 → 2 en el otro), y todo volvió a 0 al terminar. Aceptó la misma cuenta del Jugador 1 con su otro
  personaje: el Jugador 2 no es parte de esa partida. Pruebas automáticas 893/893. Sin ver: el botón con el mapa en Combate (`docs/pruebas-en-el-mapa.md`).
- **✅ hecho (2026-11-20) — 🏁 Al terminar «Finalizar combate», el mapa vuelve solo a modo narrativo** (dueño, 2026-11-20: «al poner finalizar combate y terminar
  con todo ese proceso, el mapa automáticamente se vuelva a poner en modo narrativo»).
  *Resultado:* cuando el proceso termina de verdad —al apretar «🏁 Despojar lo que nadie tomó y repartir XP y oro» (o «Cerrar botín y repartir…») y
  confirmar, o al publicar cuando no hay ítems— el mapa publicado pasa solo de Combate a Narrativo en todas las pantallas, con la misma escritura que
  usa el interruptor del mapa. Al GM se lo dice el cartelito de abajo: «Botín cerrado ✓ — … · 🌿 El mapa volvió a modo narrativo» (a los jugadores les
  sale el aviso de siempre, «🌿 Modo narrativo: moverse no gasta No2»). Vale igual desde el mapa y desde GM Tools. En «🔮 Simular» no cambia nada, y si
  el mapa ya estaba en narrativo tampoco. Pasar a narrativo no abre ningún cartel ni pregunta nada (los carteles del interruptor son los de pasar a
  combate), así que no se sumó ninguno. El orden de turnos no se toca, igual que con el interruptor (queda preguntado en P252). Probado con clics en
  «Claude · pruebas 2» («Prueba · R4 M4», GM y Jugador 1): desde el mapa y desde GM Tools, con un ítem en el botín y sin ítems; y Simular. Todo quedó
  como estaba (XP, despojos, creeps, sin combate abierto, narrativo). Pruebas automáticas 895/895. Sin ver: `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-20) — 👥 Sumar al Jugador 2 a «Claude · pruebas 2»** (dueño, 2026-11-20: «podría sumar al jugador 2 a la partida de pruebas, así tenemos
  en la partida de pruebas todas las opciones posibles»).
  *Resultado:* todo con clics, sin escribir nada por detrás. El Jugador 2 entró con «Unirme como jugador» (no hizo falta que el GM lo acepte). Con el
  asistente «＋ Personaje nuevo» se le creó **«Blanco J2»**, igual a Blanco J1 / Blanco J1 b: nivel 1, sin raza ni clase, Constitución 10 · Fuerza 6 ·
  Agilidad 6 · Destreza 6 · Especial 8 (36 puntos, 3 de más, como ellos), vida 50, SP 24, No2 6, 0 DDE, sin habilidades, pasivas ni talentos, y un
  Cuchillo de cazador equipado (comprado del catálogo: se le cargaron 85 DDE y quedó otra vez en 0). Su token está en «Prueba · R4 M4», en la casilla
  libre justo debajo de Blanco J1 (🎭 → «Traer a Blanco J2 ya»); no se movió nada de lo que había. **Prueba de dos personas:** el Jugador 1 le ofreció
  1 DDE a Blanco J2 desde «💰 DDE y despojos → 🤝 Pasar a un aliado»; al Jugador 2 le saltó «🤝 Te ofrecen algo» en su pantalla, aceptó, y los números
  cambiaron bien en las dos (la Mesa: «Blanco J1 le pasó 1 DDE a Blanco J2»). Después los dos quedaron en 0 DDE, sin ofertas pendientes; el mapa en
  narrativo y sin orden de turnos. No apareció ningún error del programa. Desde ahora, lo de dos personas se prueba con J1 y J2
  (`docs/memoria-claude.md`, «Probar»).
- **✅ hecho (2026-11-20) — 🌿 El aviso «el mapa volvió a modo narrativo», dentro del cartel «🩺 Cómo quedó el grupo»** (dueño, 2026-11-20: «lo del cambio en
  modo narrativo me gusta, pero quiero que lo pongas integrado al mismo mensaje de cómo quedó el grupo, porque el cartelito verde ese pasa bastante
  desapercibido»).
  **Qué quedó**: cuando el fin del combate pasa el mapa a narrativo, el cartel «🩺 Cómo quedó el grupo» del GM abre con una franja verde arriba de
  todo: «🌿 **Terminó el combate**: el mapa volvió a **modo narrativo**» (y abajo, en chico: «Moverse ya no gasta No2. Si hace falta, lo volvés a
  combate con el interruptor de arriba»). Sale solo si ese fin de combate lo cambió de verdad: si el mapa ya estaba en narrativo, o cuando el cartel
  aparece al pasar a combate, no va. **A los jugadores** no se les agregó ningún cartel: su «🎁 Botín concluido» de siempre suma un renglón
  «🌿 Modo narrativo — Terminó el combate: el mapa volvió a modo narrativo (moverse ya no gasta No2)». El cartelito verde de abajo quedó como estaba
  (es lo único que ve el GM si cierra el combate desde GM Tools, donde ese cartel no existe).
  **Probado con clics** en «Claude · pruebas 2» («Prueba · R4 M4», GM y Jugador 1): con botín (1 ítem) y sin ítems, la franja sale en el cartel del GM
  y el renglón en el del jugador; con el mapa ya en narrativo, ninguno de los dos. La partida quedó como estaba (XP, creeps, sin combate abierto,
  narrativo). Pruebas automáticas 896/896. Sin ver: `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-20) — 🐞 Desequilibrado (Arrastrar) se muestra como si no tuviera fin** (dueño, 2026-11-20, jugando El origen: «el personaje arrastrado
  apareció con el debuff Desequilibrado, y cuando me fijé cuánto duraba, parecía como que no tenía fin. Sin embargo, cuando pasó el tiempo
  correspondiente, se fue solo… quiero que pases una prueba en el mapa, corrobores esta información, y si es solamente un error de comunicación,
  simplemente corrijas eso»). Leído el código (Claude): es a propósito que se guarde `permanente: true` cuando quien arrastró está en el orden de
  turnos (`desequilibradoPoner`, vtt-hexgrid/js/78-choque-pesado.js): no vence por turnos, lo saca `desequilibradosFinTurno` al terminar el turno de
  quien arrastró. Por eso se ve «sin límite / ∞». Hay que (1) confirmarlo en el mapa (Arrastrar con orden de turnos: aparece, se ve sin fin, y se
  va al terminar el turno de quien arrastró) y (2) arreglar SOLO lo que se muestra: en todos los lugares donde se ve la duración de un estado (token,
  tarjeta, ficha, ficha lite, Botonera, lupa, Tablero, GM Tools) que diga «hasta el fin del turno de <quien arrastró>» en vez de sin límite. Mejor
  con un dato genérico en el estado (p. ej. `hasta: 'el fin del turno de X'`) que otros estados parecidos puedan usar, y revisar si hay otros estados
  que se guardan permanentes pero se sacan solos (decir cuáles en el informe; no cambiarlos sin avisar). No tocar cuándo se va.
  **Y en la misma prueba (dueño, 2026-11-20, El origen):** «Rocardo empezó su turno, el primer turno del combate. Tiró Arrastrar y después cuando
  quiso atacar le aparecía como que ya había atacado una vez, que le costaba 10 nitros. Pero él no había atacado… no me quedó claro si fue el
  arrastre o si había quedado desde la partida anterior… lo observaría». Arma de Tipo 10: 10 No2 = ya figura un ataque con esa arma
  (`S.ataquesArma`, `FichaCombate.registrarAtaque`). Dos sospechas a comprobar con clics: (a) Arrastrar pasa por el duelo tirando PdG y alguna parte
  lo cuenta como ataque con el arma (no debería: «cuesta 2 No2 fijos, no lo de un ataque»); (b) la cuenta de ataques solo se vacía en el
  Mantenimiento de inicio de turno (`comun/ficha-mantenimiento.js`), así que si el combate anterior terminó después de que atacara y en el primer
  turno del combate nuevo no se aplicó ese inicio de turno (o se aplica después de abrir la Botonera), queda la cuenta vieja. Reproducir las dos:
  Arrastrar y después Atacar en el mismo turno; y atacar, cerrar el combate (Finalizar / pasar a narrativo), abrir otro y mirar el costo del
  primer ataque. Arreglar la causa que aparezca (si es la (b): que al empezar un combate —pasar a Combate / tirar iniciativa / Finalizar combate— la
  cuenta de ataques arranque en cero para todos, personajes, invocaciones y creeps). Si no se reproduce ninguna, decirlo tal cual.
  **Hecho (Claude, 2026-11-20), las dos partes:**
  **1 · Desequilibrado.** Confirmado con clics: era solo cómo se mostraba. Con orden de turnos, el arrastrado quedaba con «∞» en el globo de estados
  y «no vence» al pasarle el mouse, y se iba solo cuando quien lo arrastró terminaba su turno. Ahora dice **«hasta el fin del turno de <quien
  arrastró>»** en: el globo de estados del token (GM y jugadores, en un renglón «⏳ Dura hasta…»), el cartelito al pasar el mouse, la ficha lite,
  el Tablero, la ficha (el chip y su 🔍), «Cómo quedó el grupo» («No vencen: Desequilibrado (se va solo: hasta…)»), y por código también en GM
  Tools (chip, «Ver» del estado, Tablero), el registro del combate y las listas de Anular, Disipar y el Anillo del curandero. Cuándo se va no cambió. El dato es
  genérico: cualquier estado «no vence» puede llevar `hasta: '…'` (`Combatiente.hastaTxt` / `hastaPub`; viaja en el spec por
  `EstadosAplicar` y `FichaAcciones.estadoDeSpec` y en los resúmenes públicos). Sin orden de turnos sigue saliendo «1 turno», como antes.
  Otros estados que se guardan «no vence» y se van solos (leído en el código, sin cambiar): Vigilancia y Aguante (al empezar su próximo turno);
  Marcado / Marcando (cuando quien marcó ataca a otro); Mordido / Mordiendo y Agarrado / Agarrando (al soltarse); Sentado (al levantarse);
  Desarmado (al recuperar el arma); Sigilo (cuando lo descubren); Toques de carga, los pergaminos «de todo el combate», la Sangre de dragón y la
  Vida extra del Relicario (al Finalizar combate); Shield, Arrojo, Vida extra, Escudo especial y la Cáscara protectora (al gastarse); Empower,
  Paso atrás, Enfocado, Apuntando, Carga arcana / Golpe anunciado, Arma envenenada y los Óleos (al usarlos); la Bronca; el Estandarte / Tótem y
  las auras de talismán (mientras estén); el Veneno severo y el Sangrado sin turnos (por stacks o cura).
  **2 · El primer ataque que figuraba como segundo.** La sospecha (a) **no se reprodujo**: después de un Arrastrar que engancha, Atacar sigue
  diciendo «5 No2 · 1.º ataque» (Cachiporra, Tipo 10) y Arrastrar no anota ningún ataque. La (b) **sí**: Blanco J1 atacó (pasó a «10 No2»), el GM
  pasó a narrativo, vació el orden, volvió a Combate, Traer tokens y Ordenar con J1 primero → en el primer turno del combate nuevo Atacar seguía
  en «10 No2». La causa: esa cuenta la vacía el inicio del turno de cada uno, y al primero del orden de un combate nuevo nadie le empieza el
  turno. **Arreglo:** al pasar el mapa a Combate, la pantalla del GM pone en cero la cuenta de ataques «de este turno» de los personajes (con sus
  invocaciones) y los creeps con token en ese mapa (`ataquesACeroAlEmpezar`, vtt-hexgrid/js/04; `Combatiente.ataquesACeroPj / Inv / Creep`), junto
  con las demás marcas «una vez por turno» que viven con ella (Parada fácil, el primer golpe, las armas especiales, el Saque rápido, «disparó el
  turno pasado»). No toca No2, vida, SP, estados ni cooldowns. Probado con clics: con el arreglo, el mismo recorrido deja «5 No2 · 1.º ataque»
  (los No2 siguieron en 15); y un creep que atacó (8 No2 el segundo) vuelve a «4 No2» en el combate nuevo, con su estado y sus No2 intactos.
  **Para saber:** al primero del orden de un combate nuevo tampoco se le recargan los No2 ni se le cuentan los estados al empezar (nadie le
  «empieza» ese turno): no se tocó, porque es otra cosa y lo decide el dueño.
  Pruebas automáticas 898/898 (2 nuevas). «Claude · pruebas 2» («Prueba · R4 M4», GM, J1 y J2) quedó como estaba. Sin ver: `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-20) — 👥 En la partida de pruebas, un solo personaje por jugador** (dueño, 2026-11-20: «yo dejaría en la partida de pruebas que cada
  jugador tenga asignado un solo personaje para que sea más claro, porque rara vez un jugador va a tener más de un personaje en su control, salvo
  que sea una invocación… para las pruebas me gustaría mantenerlo así»). **Hecho:** en «Claude · pruebas 2» se sacó a «Blanco J1 b» con los
  botones de GM Tools (👥 Personajes → ✕ → «Borrar» → escribir el nombre): se fue su ficha y su token. Quedan **Blanco J1** (Jugador 1) y
  **Blanco J2** (Jugador 2), los dos con token en «Prueba · R4 M4». `docs/memoria-claude.md` ya lo dice así (y que no se le vuelva a dar un
  segundo personaje a un jugador). Lo que nombra a Blanco J1 b en `docs/pruebas-en-el-mapa.md` y más abajo en esta cola son pruebas ya hechas:
  queda como registro.
- **✅ hecho (2026-11-20) — 👁 Revelar a mano lo que está oculto (trampas y demás)** (dueño, 2026-11-20, El origen: «un personaje tiró para detectar una
  trampa, pasó algo raro con las tiradas, el sistema entendió que la trampa no fue detectada, pero en realidad sí fue detectada… y yo como GM no
  tenía una forma de revelar lo que estaba oculto, entonces eso también tendría que existir en las cosas que están ocultas. Tanto para GMs como para
  jugadores, uno tiene que poder hacerles clic y revelarlas»). Primero relevar qué cosas pueden estar ocultas en el mapa (trampas, zonas, tokens
  ocultos / en sigilo / bajo tierra, lo que haya) y qué formas de revelar ya existen para cada una. Después, que **cada cosa oculta tenga, al
  hacerle clic, una opción «👁 Revelar»**: el **GM** con cualquiera (a todos, o —si ya existe la idea de «detectada por tal bando/personaje»—
  eligiendo a quién); el **jugador** con las suyas (las que él puso o controla y por eso ve: su trampa, su token escondido). Interpretación de
  Claude, a confirmar con el dueño (anotar en preguntas-abiertas): un jugador no puede revelar lo que no ve. Que quede línea en la Mesa («👁 El GM
  reveló la trampa…») y, si aplica, la contraria («volver a ocultar») para el GM. De paso, mirar por qué la tirada de detectar pudo dar «no
  detectada» por un malentendido: que el cuadro de detectar ofrezca al GM «Resolver a mano» (detectada / no detectada), como el resto de lo automático.
  **Hecho:** (1) **Clic en una trampa oculta** → en el cartel de la casilla, arriba, «👁 Revelar «nombre»»: el GM con cualquiera que vea; un
  jugador con las suyas. Pasa a verse para todos (es la misma marca de cuando la detectan) y sigue armada. El GM después tiene «🙈 Volver a
  ocultar». Lo «Invisible para jugadores» también tiene su «👁 Revelar a los jugadores» (GM). (2) **Clic en un token** oculto o en sigilo → un «👁»
  entre sus botones: el GM con cualquiera; un jugador con el suyo en sigilo (sale del sigilo, sin tirada y sin quedar Marcado). (3) **La tirada
  de detectar una trampa**: al GM le queda «✋ Resolver a mano» en la tarjeta de la Crónica (3 minutos) y en su propio cartel si tiró él → «👁 La
  detectó» / «🙈 No la detectó». Línea en la Mesa en todos los casos («👁 El GM reveló una trampa: «…»», «🙈 El GM volvió a ocultar una trampa»,
  «✋ El GM resolvió a mano: Fulano detectó una trampa»).
  **Qué puede estar oculto y cómo se revela:** trampa armada → ahora con «👁 Revelar» (antes: solo pisándola, detectándola con Percepción o con una
  luz) · algo «Invisible para jugadores» → «👁 Revelar» (antes: la casilla del ⚙) · token oculto por el GM → «👁» a la vista (antes: el 🙈 dentro del
  ⋯) · token en sigilo → «👁» (antes: «Salir del sigilo» en la Botonera, sacarle el estado, o que lo detecten) · bajo tierra → no se tocó (se ve el
  montículo; sale con su habilidad) · una fila oculta del orden de turnos → su 👁/🙈 de siempre.
  **Por qué pudo quedar «no detectada» por un malentendido** (mirando el código, sin poder saber cuál fue): la tirada que vale es la del cartel
  «tirá Percepción» (una Percepción tirada desde la Botonera no cuenta); la dificultad es de la trampa (6 si no tiene) y hay que igualarla; en combate
  un fallo con esa trampa no deja volver a intentar; y lo decide sola la pantalla de quien tira, sin que el GM pudiera corregir. Eso último es lo
  que se arregló.
  **Ojo:** hay una **regla nueva de Firestore para pegar** (el GM puede apagar «detectada»); mientras tanto «volver a ocultar» anda por un camino
  de respaldo (`docs/pendientes.md`, 🖥). Dudas anotadas en **P254** (un jugador revela solo lo suyo; revelar a mano no marca; el GM no ve las
  trampas de los jugadores). Probado con clics en «Claude · pruebas 2» («Prueba · R4 M4», GM, J1 y J2): `docs/pruebas-en-el-mapa.md`. Pruebas
  automáticas 904/904 (6 nuevas). La partida quedó limpia.
- **✅ hecho (2026-11-20) — 🐀 Un creep en sigilo no puede quedar delatado por la Mesa ni por la Crónica** (dueño, 2026-11-20, El origen: «las
  ratas tiraron su polvareda y quedaron en sigilo. Sin embargo, después realizaron un par de acciones… que aparecían en la Mesa, en la Crónica… no
  puede suceder que la rata haga algo y se revele»; y antes: «la rata, estando detrás de la niebla de guerra, tiró la Polvareda… y eso ya reveló la
  existencia de la rata»; criterio confirmado: «si la rata está bajo la niebla, la polvareda se ve. Solo que no tiene que decir "la rata usó
  Polvareda". Si la rata está a la vista… ahí sí»).
  **Qué pasaba** (reproducido con clics en «El origen · CLON de pruebas», mirando la pantalla de Bizzante y la de Rockardo): la rata en la niebla,
  que nunca habían visto, usaba la Polvareda y a los jugadores les salían cuatro mensajes con su nombre (dos en la Mesa y dos tarjetas en la Crónica:
  «actúa fuera de su turno: Polvareda» y «revienta una bomba de humo»); al empezar el combate, «sus anillos despiertan» de cada rata escondida; en
  sigilo, cada cosa que hacía dejaba «🎭 Rata de la grieta. 2 está realizando una acción incierta»; y en el 📜 Historial de los jugadores, los
  movimientos (con las casillas) y los estados de ratas que estaban en la niebla.
  **El criterio que faltaba:** la Mesa solo escondía las líneas que venían «a nombre de» un creep, y casi ningún anuncio del mapa viene así (lo
  nombran adentro del texto); la Crónica no miraba nada; y el Historial miraba «oculto o en sigilo» pero no la niebla.
  **Qué quedó:** un solo criterio para todo lo que le llega a un jugador (Mesa, Crónica, Avisos): se mira a quién NOMBRA el texto. Si nombra a un
  creep que ese jugador no ve (niebla, sigilo, oculto por el GM, tapado por una nube): no aparece; si ya lo conocen, queda «🎭 Alguien está
  realizando una acción incierta» (sin el nombre; varias seguidas son una sola); y si el texto también habla de un personaje, sale con «Alguien» en
  lugar del escondido («El GM canceló el duelo: Alguien → Bizzante»). El GM sigue viendo todo. Si la rata está a la vista y usa la Polvareda, sale
  con su nombre (el anuncio ahora va antes que la nube). La nube se dibuja como antes. El Historial de los jugadores ahora mira también la niebla.
  **Lo que queda igual, por regla:** atacar saca del sigilo y abre el cuadro del duelo con el nombre; un creep conocido conserva su lugar en el orden
  de turnos; «Pasos a tu espalda» solo de quien no está en sigilo. Dudas y la **propuesta de «percibís algo raro → Percepción»** (sin programar):
  **P255**. Lo que no se llegó a ver en pantalla: `docs/pruebas-en-el-mapa.md`. Pruebas automáticas 913/913 (9 nuevas). El clon quedó limpio.
  Código: `comun/no-visto.js`, `vtt-hexgrid/js/29`, `16`, `57`, `99`, `09`.
- **✅ hecho (2026-11-20) — 🏷 Que los jugadores de prueba se llamen como su cuenta** (dueño, 2026-11-20: «los nombres jugador 1 de prueba, jugador 2 de
  prueba, ¿se pueden cambiar y ponerles el nombre que sea igual al email asociado a esa cuenta?»). En «Claude · pruebas 2» y en «El origen · CLON de
  pruebas», el nombre visible de cada cuenta de jugador de pruebas pasa a ser la parte de su email anterior a la arroba (tomada de la variable de
  entorno, sin imprimirla). Cambiarlo con la interfaz si hay dónde (⚙ Partida / el nombre con que se unió); si no, contarlo. **Esos nombres NO van
  al repo** (ni en docs, ni en commits, ni en nombres de capturas): en la documentación se sigue diciendo «Jugador 1 / Jugador 2». Tarea chica: se
  puede hacer junto con otra. **El GM de pruebas también** (dueño, 2026-11-20: «quiero lo mismo para la cuenta del GM de pruebas»).
  **Resultado:** hecho con la interfaz del sitio, sin tocar datos por detrás: cada jugador de pruebas entró con su cuenta, abrió **«✎ Mis nombres»**
  (arriba, en la página de inicio) y se cambió el nombre en «Claude · pruebas 2» y en «El origen · CLON de pruebas»; se releyó después de recargar y
  quedó guardado en las dos. No se tocaron las otras partidas de esas cuentas. **El GM de pruebas, también** (dueño, después: «quiero lo mismo
  para la cuenta del GM de pruebas»): hecho igual, en las mismas dos partidas (el script del clon no se rompe: comprueba la cuenta y el nombre de
  la partida, no el nombre visible del GM). Lo ya escrito en
  la Mesa y el Historial conserva el nombre viejo. **Ojo con las capturas desde ahora:** en pantalla se ve el nombre nuevo; las capturas quedan
  fuera del repo, y en el repo y los docs se sigue diciendo «Jugador 1 / Jugador 2». Actualizar el clon no los cambia (los miembros no se copian).
- **✅ hecho (2026-11-20) — 👁 Ajustes a «Revelar»: circulito en la trampa, el ojo del token oculto adentro del «⋯», y que «Revelar lo oculto» muestre las
  trampas de los jugadores** (dueño, 2026-11-20, sobre lo hecho en 0dda1bcb, `vtt-hexgrid/js/122-revelar.js`): (1) «para las trampas también debería
  aparecer un botón que se despliegue desde el propio token, al igual que los botones que se despliegan de los tokens de personajes, los circulitos
  de alrededor… un botón de esa misma forma para revelarlas»: al hacer clic en una trampa oculta que uno puede revelar, un **circulito 👁** que sale
  de la trampa (mismo estilo que los botones del token), además del botón del cartel (o en su lugar si queda redundante: contarlo); el GM, también el
  de volver a ocultar. (2) «Para revelar un token oculto por el GM, está bien que el botón del ojito aparezca detrás del menú de los tres puntitos, o
  sea, en el menú secundario»: el 👁 del token **oculto por el GM** vuelve adentro del «⋯» (sacarlo de los botones a la vista); el del token en
  sigilo queda como está. (3) «El GM no ve las trampas que ponen los jugadores [correcto]. Revelar lo oculto, sin embargo, sí debe mostrarlas»: con el
  **👁 «Revelar lo oculto» del menú del ojo** prendido, el GM ve también las trampas de los jugadores (solo mientras está prendido; es su visión, no
  las revela a nadie). (4) Corroborar y decir en el informe: el cartel de Percepción al caminar al lado de una trampa existe SOLO para quien tiene la
  pasiva que permite detectar trampas (dueño: «ese cartel solo debe existir cuando uno tiene la habilidad pasiva que le permite detectar trampas»);
  si le sale a alguien sin la pasiva, es un error a arreglar.
  **Resultado (probado con clics en «Claude · pruebas 2», GM + J1 + J2):** (1) al hacer clic en una trampa que uno puede revelar sale un
  **circulito 👁** arriba a la derecha de la casilla, igual a los botones de un token; el GM lo usó en la suya (los dos jugadores la vieron aparecer
  y salió la línea en la Mesa), el circulito pasó a **🙈** y con él la volvió a ocultar; el Jugador 1 lo tiene en su propia trampa, el Jugador 2
  (compañero, no es suya) no, y nadie lo tiene en una trampa ajena ya revelada. **El botón del cartel queda** (decisión de Claude): hace lo mismo,
  pero dice con palabras qué trampa es, y sirve si hay dos cosas en la misma casilla; si al dueño le sobra, se saca fácil. (2) Con un creep oculto por
  el GM, entre los botones a la vista ya no está el ojo: está adentro del «⋯» (el 🙈 «Oculto: mostrarlo a los jugadores»), y desde ahí se lo mostró;
  el 👁 del token en sigilo sigue a la vista (visto con el Jugador 1). (3) El GM no veía la trampa del Jugador 1; con «👁 Revelar lo oculto»
  prendido la vio (y pudo hacerle clic), sin que quede marcada como descubierta; al apagarlo dejó de verla. (4) **El cartel de Percepción está
  bien:** el Jugador 1, sin la pasiva, caminó a una casilla pegada a una trampa oculta del GM y no le salió nada; al Jugador 2 se le dio
  Percepción aumentada, hizo lo mismo y le salió «A Blanco J2 algo le parece inusual… tirá Percepción» (solo a él: ni el otro jugador ni el GM
  vieron cartel). No hubo nada que arreglar. Sale con Percepción aumentada (la pasiva o el anillo que la da) o con Pisada atenta (los pies que la
  dan, o saber desarmar trampas). Después se le sacó la pasiva. Sin ver: tirar esa Percepción hasta el final (ya probado en la tarea anterior) y la
  Pisada atenta de un creep o una invocación. Sin cambios en las reglas de Firestore. Pruebas automáticas 913/913.
- **✅ hecho (2026-11-20) — ☥ Al resucitar se borran todos los estados temporales, buenos y malos** (dueño, 2026-11-20: «algo que debe pasar cuando un
  personaje muere y resucita, de cualquier forma, ya sea resurrección automática con un Pacto, con un Ankh, con la poción de Fénix, o que lo
  resuciten con un Revive. Al resucitar se le borran todos los estados alterados, los temporales, circunstanciales, los de alguna habilidad o alguna
  poción o algún pergamino. Tanto los buenos como los malos»). En UN solo lugar por donde pasen todas las formas de volver (Pacto, Ankh, Llama /
  poción de Fénix, Revive de un aliado o consumible, revivir del GM): al volver, se sacan los estados puestos por habilidades, pociones, pergaminos,
  zonas, trampas y golpes (buffs y debuffs, con o sin turnos). **NO se sacan**: lo que viene del equipo puesto, de pasivas / talentos / raza, las auras
  mientras su fuente siga, y lo que la propia resurrección pone (el Invulnerable / Titilando del Pacto, etc.). Antes de programar, listar en el
  informe todos los estados posibles en tres columnas (se borra / queda / dudoso) y lo dudoso (Pacto activo sin gastar, Marcado, Veneno severo
  «permanente», Mala sombra, Bronca, estados de invocaciones propias, cooldowns) a preguntas-abiertas, eligiendo mientras tanto lo más fiel a la frase
  del dueño. Aviso al jugador y línea en la Mesa («☥ X volvió: se le fueron N estados»). Vale para personajes, y ver creeps / invocaciones que revivan.
  Probar las cuatro formas en el mapa.
  **Resultado:** al volver de la muerte, del modo que sea, se van todos los estados puestos por habilidades, pociones, pergaminos, zonas, trampas y
  golpes, buenos y malos, tengan turnos o no. Quedan: lo del equipo puesto y los anillos, lo de las pasivas, «Inmune a …», Vuela, la Armadura rota,
  Desarmado, la Bronca de un creep, los Toques de carga, la Llama de Fénix que no se usó y el Titilando que pone la propia resurrección. Caer no saca
  nada: se van al volver. Todas las formas pasan por un solo lugar (`Combatiente.volverLimpio`) y el mapa lo cuenta en otro
  (`resurreccionAnunciar`, vtt-hexgrid/js/123-al-volver.js: **ahí se enganchan las animaciones de resurrección**): cartelito, línea en la Mesa
  («☥ Blanco J1 volvió: se le fueron 2 estados (Bendecido, Veneno)») y el Aviso al centro para el jugador («Volviste: se te fueron los estados»).
  Vale para personajes, creeps (✚ del GM, el Revive, la Llama) e invocaciones (✚ de su token). **Probado con clics en «Claude · pruebas 2»**, siempre
  con Bendecido y Veneno puestos antes de morir: el Pacto, el Ankh del cinturón, la Llama de Fénix (los tres al recibir un golpe de 999), el Revive
  que usó el Jugador 2 sobre el Jugador 1 caído, el ✚ del GM sobre el personaje caído y el ✚ del GM sobre un creep caído. En los seis quedó solo
  «Invulnerable» (el Titilando), con el aviso y la línea. **Sin ver:** «¿Con qué volvés?» con dos formas a la vez (pasa por el mismo lugar; lo
  cubren las pruebas automáticas), un creep con la Llama, una invocación, GM Tools suelto y la ficha suelta. Dudas: P256. Sin cambios en las reglas
  de Firestore. Pruebas automáticas 917/917 (3 nuevas).
- **✅ hecho (2026-11-20) — 🕵 En sigilo: ver SOLO los conos de visión de los rivales (zonas de riesgo y zonas libres)** (dueño, 2026-11-20, jugando con la
  rata en sigilo: «apretaba Control L para ver las superficies de visión de los rivales, pero me mostraba el cono de visión propio de la rata. Quedó
  medio entreverado eso. Cuando uno está en sigilo tiene que haber algún comando, puede ser ese o puede ser otro, que le permita ver exclusivamente
  los conos de visión de los rivales. Es decir, uno tiene que ver claramente cuáles son las zonas de riesgo y cuáles son las zonas liberadas para
  poder caminar sin perder el sigilo»). Relevar qué hace hoy Ctrl+L (y los otros modos de visión del menú del ojo: «👹 Visión de los creeps», etc.)
  para el GM y para un jugador. Después: con un token propio (o seleccionado, para el GM) **en sigilo**, un modo —Ctrl+L mismo o un botón «🕵 Zonas
  de riesgo» en el token / la Botonera— que pinta SOLO lo que ven los RIVALES de ese token (la unión de sus conos / alertas, con la misma cuenta que
  usa la detección de verdad: `celdasVisionDe`, punto ciego, luz, «Ve lo oculto», alcance), en un color de peligro, y deja limpio lo demás; sin su
  propio cono mezclado. Para un JUGADOR en sigilo: solo los rivales que su personaje ve / conoce (no puede delatar creeps ocultos o en la niebla;
  mismo criterio que `comun/no-visto.js`). Que se entienda de un vistazo: rojo = te ven si entrás, sin color = libre. Decir en el informe qué pasa
  con lo que NO es visión pero igual descubre (percepción por cercanía, zonas de alerta, oído) y si se puede pintar distinto. No inventar reglas de
  detección: solo mostrar las que ya existen.
  **Qué quedó:** el modo **«🕵 Zonas de riesgo»** (`vtt-hexgrid/js/124-zonas-riesgo.js` + las cuentas en `comun/zonas-riesgo.js`). Con alguien propio en
  sigilo aparece latiendo arriba a la derecha el botón «🕵 Ver zonas de riesgo (Ctrl + L)»; se prende y se apaga con ese botón, con Ctrl + L o con el 🕵
  del anillo del token. Pinta SOLO lo que miran los rivales de ese token: **rojo** = te descubren al entrar (el cono), **naranja rayado** = cada paso
  pide una tirada de Percepción (la zona de alerta), **sin color** = libre; arriba queda un cartel con la leyenda. Es la misma cuenta que la detección
  de verdad (`zonasSigilo`). El cono propio ya no se mezcla (mientras está prendido no se dibujan los 👓 lentes) y acompaña mientras se arrastra el
  token. Un jugador ve solo las zonas de los rivales que ve (un creep oculto, en sigilo o en la niebla no pinta: el cartel lo aclara).
  **Por qué pasaba:** Ctrl + L prendía los lentes con «ver todas», pero con un token seleccionado los lentes muestran solo las zonas de ESE token: con
  la rata seleccionada, su propio cono. Además, entrar en sigilo ya no prende los lentes solos (el botón nuevo los reemplaza).
  **Probado con clics** en «Claude · pruebas 2» (GM con un creep en sigilo junto a los dos personajes y la abeja; Jugador 1 con su personaje en sigilo
  entre 18 creeps, uno oculto por el GM y después uno en sigilo): a casilla libre sigue escondido; a naranja, salió el pedido de Percepción; a roja, lo
  descubrieron y el camino se cortó ahí. Lo que no es visión y lo que quedó sin probar: `vtt-hexgrid/CLAUDE.md` («🕵 Zonas de riesgo») y
  `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-20) — ✨ Animaciones de resurrección (Ankh, Fénix, Revive, Pacto)** (dueño, 2026-11-20: «me encantan tus propuestas de animación»).
  Aprobadas tal cual las propuso Claude; duran 2–3 s, las ven todas las pantallas, el token caído se ve apagado antes de empezar. Dibujadas con el
  mecanismo de animaciones del mapa (formas, brillos, partículas; sin ilustraciones). **☥ Ankh:** aparece un ankh dorado flotando y girando sobre el
  caído → se raja con un destello y se parte → los pedazos se vuelven polvo dorado que baja en espiral y entra al token → el token se enciende de
  dorado y vuelve a su color. **🔥 Fénix:** el token se consume en una llamarada y queda un montoncito de cenizas → sube una silueta de ave de fuego
  con las alas abiertas, se eleva y se deshace en chispas → las chispas caen y el token reaparece con un borde de brasa que se apaga. **💉 Revive:**
  un frasquito viaja desde quien lo usa hasta el caído → se rompe y un líquido brillante llena el token de abajo hacia arriba, como un vaso →
  **al llegar arriba, un latido de dos pulsos que «efectivamente parezca un corazón que late y arranca» (dueño): la forma de un corazón (o el
  token mismo) haciendo «tu-tum», y con el segundo latido termina la animación y el personaje queda de pie.** **😇 Pacto:** un círculo con símbolos se
  dibuja en el piso, trazo por trazo → una columna de luz oscura (violeta / roja) sube desde el círculo → el token se levanta y el círculo se quema
  de afuera hacia adentro como papel; queda titilando (lo de hoy). Mandar un VIDEO de cada una para que el dueño las revise en la compu (anotarlo en
  docs/pendientes.md 🖥). Va después de la tarea «al resucitar se borran los estados» (mismo punto del código).
  **Hecho:** `vtt-hexgrid/js/125-resurreccion-fx.js`. Las cuatro duran ~3 s (Ankh 3,0 · Fénix 3,3 · Revive 2,95 · Pacto 2,95) y las ven todas las
  pantallas (la que revive la publica; a las demás les llega alrededor de 1 s después). El token arranca apagado y con la ✕; el Fénix lo hace
  desaparecer y volver, el Revive lo hace latir (un corazón, tu-tum, con una onda en cada latido) y el Pacto lo levanta. El frasquito del Revive sale
  del token de quien lo usó; con el ✚ del GM, el líquido cae desde arriba. Un creep o una invocación usan la misma. Quien vuelve por otra vía (la vida
  escrita a mano, la ficha, GM Tools) y con «reducir movimiento»: un resplandor corto de ~1 s. Los carteles («Zafaste…», «Volviste…», «vuelve a pie»),
  el toast y la línea de la Mesa de los estados salen DESPUÉS de la animación. **Probado con clics** en «Claude · pruebas 2» (GM + Jugador 1 +
  Jugador 2, mapa «Prueba · R4 M4»): Pacto, Ankh, Fénix, Revive de un aliado, ✚ del GM a un personaje y a un creep, y la vida de un creep puesta a
  mano: una sola animación por pantalla en las tres, y el cartel siempre después. Sin probar: una invocación que revive, el Fénix de un creep, un
  duelo abierto en el momento de volver y un token que esa pantalla no ve. Falta que el dueño mire los videos (`docs/pendientes.md` 🖥).
- **✅ hecho (2026-11-20) — 🏷 Tokens con otro nombre que su ficha: que se corrija solo, y que el GM pueda cambiarlo** (visto al clonar El origen: la ficha se
  llama «Rockardo Pedruscko» y sus tokens «Petro EskanderSon» / «Rockardo Petroshvnick Son»; `tokensSincronizarNombres`,
  vtt-hexgrid/js/09-colocar-y-panel.js, falla en la pantalla del GM por permisos y deja un error en la consola). Dueño, 2026-11-20: «estaría bueno
  que lo solucione la pantalla del jugador y que además el GM tenga permiso para modificarlo». (1) La pantalla del jugador DUEÑO pone al día el nombre
  de sus tokens (en todos los mapas donde tenga permiso) al abrir el mapa o la ficha. (2) En firebase/firestore.rules, permitir al GM cambiar el
  `nombre` de un token de personaje (solo ese campo): **avisar al dueño que hay que pegar las reglas**; mientras no estén pegadas, que la pantalla
  del GM no deje el error (intenta y, si no puede, calla). Probar en el clon (Rockardo → Jugador 2).
  **Qué quedó:** (1) la pantalla del jugador DUEÑO pone al día el nombre de los tokens de sus personajes en TODOS los mapas de la partida: al abrir
  el mapa, al abrir su ficha y cuando le cambia el nombre al personaje (`TokensAuto.nombresPonerAlDia`, comun/tokens-auto.js; las invocaciones
  conservan el suyo). (2) Las reglas dejan al GM cambiar SOLO el `nombre` de un token de personaje: **hay que pegarlas** (anotado en
  docs/pendientes.md 🖥). Mientras tanto la pantalla del GM intenta y calla (ya no deja el error en la consola).
  **Probado en el clon:** Rockardo tenía la ficha «Rockardo Pedruscko» y seis tokens (uno por mapa) con «Petro EskanderSon» o «Rockardo Petroshvnick
  Son». GM con el código nuevo y las reglas sin pegar: no cambió nada y la consola quedó limpia. Jugador 2 abre el mapa: a los pocos segundos los seis
  dicen «Rockardo Pedruscko». Poniéndole a mano un nombre viejo a uno y abriendo la ficha suelta: también lo corrigió. **Sin probar:** el GM
  corrigiéndolo con las reglas ya pegadas (falta pegarlas). Ojo: el nombre guardado en el token casi no se ve en pantalla (el mapa ya dibujaba el de
  la ficha); lo usan los buscadores, los scripts y los respaldos.
- **✅ hecho (2026-11-20) — ▶ Botón «Iniciar combate» en el orden de turnos** (dueño, 2026-11-20, a raíz de lo que se vio con Arrastrar: al primero del orden
  de un combate nuevo nadie le «empieza» el turno; «al empezar un combate todos empiezan con los nitros llenos y el primero en la lista de iniciativa
  es como si fuera su turno. Podríamos hacer que se tira iniciativa y al apretar Ordenar al GM le aparezca un botón ahí en el menú de iniciativa que
  diga Iniciar combate, y ahí se inicia con el primer turno del primero de la lista con sus regeneraciones pertinentes, recarga de nitros, etc.»).
  En el panel «Orden de turnos» del GM, después de Ordenar, un botón destacado **«▶ Iniciar combate»**. Al apretarlo: (1) **todos** los del orden
  (personajes, invocaciones, creeps) quedan con los **No2 llenos** y la cuenta de ataques del turno en cero (esto último ya lo hace el paso a Combate,
  commit 96edd265: no duplicar); (2) al **primero** de la lista se le **empieza el turno** como a cualquiera cuando le toca: su inicio de turno de
  siempre (regeneraciones, estados que cuentan, recarga), por el MISMO camino que usa «Siguiente» (el cartel «Empezá tu turno → Aplicar» del jugador o
  el Mantenimiento del creep), sin lógica nueva; (3) línea en la Mesa / Crónica: «▶ Empieza el combate: turno de X». Mientras no se apriete, que se
  note que el combate no empezó (el botón pulsando; «Siguiente» avisa o lo ofrece). Ver cómo convive con lo que ya hace el paso a Combate (carteles
  «Registro del combate», etc.) y con Prisa / Ordenar. Si el mapa no está en Combate, ofrecer pasarlo. Dudas (¿los estados del primero pierden un
  turno al iniciar?, ¿cooldowns?) → resolver como un inicio de turno normal y anotarlas en preguntas-abiertas.
  **Confirmado por el dueño (2026-11-20):** «al apretarlo le tiene que aparecer el cartelito clásico de "empieza tu turno": se regenera tal cosa,
  pasa tal cosa, aceptar». O sea: al primero del orden le sale EL MISMO cartel de inicio de turno de siempre (con su detalle y su Aceptar/Aplicar),
  en su pantalla si es de un jugador, o al GM si es un creep; no un aviso distinto.
  **Resultado:** en el «Orden de turnos» del GM, al apretar **Ordenar** aparece abajo un botón verde, ancho y que pulsa: **«▶ Iniciar combate»**. Al
  apretarlo: (1) si el mapa está en narrativo, pregunta «⚔ Pasar a Combate e iniciar» / «Iniciar sin cambiar el modo» / Cancelar (pasar a Combate hace
  lo mismo que el interruptor: registro del combate, cuentas de ataques en cero, estado del grupo); (2) todos los del orden —personajes, invocaciones
  y creeps— quedan con los **No2 llenos**; (3) al **primero** de la lista que puede jugar (saltea a los caídos) le empieza el turno por el mismo
  camino que «▶ Siguiente»: a su jugador le sale el cartel de siempre «▶ Empieza tu turno … ✔ Aplicar»; si es un creep, su inicio de turno se aplica
  directo, como siempre; (4) la ronda vuelve a 1 y nadie «ya jugó»; (5) línea en la Mesa y tarjeta en la Crónica: «▶ Empieza el combate: turno de X ·
  todos arrancan con los No2 llenos». El botón desaparece y **no se vuelve a ofrecer en ese combate** (ni reordenando ni sumando tokens con «Traer
  tokens»): vuelve a aparecer en el próximo, después de que el mapa pase a narrativo (o de Limpiar) y de apretar Ordenar otra vez. **«▶ Siguiente»
  sin haber iniciado** avisa: «El combate todavía no se inició» → «▶ Iniciar combate» / «⏭ Pasar el turno sin iniciar» (como antes; no vuelve a
  preguntar) / Cancelar. Un combate que ya venía andando de antes de este botón no lo muestra. Los estados con turnos del primero cuentan como en
  cualquier turno (bajan al terminar su turno, como siempre). **Probado con clics en «Claude · pruebas 2»** (GM + Jugador 1 + Jugador 2, con los No2
  gastados a propósito: 2, 1 y 1): con **Blanco J1 primero** → el botón después de Ordenar, «Siguiente» avisando, la pregunta de pasar a Combate,
  todos con los No2 llenos (6, 6 y 5), el cartel «▶ Empieza tu turno · No2 recargados a 6 · ✔ Aplicar» solo en la pantalla del Jugador 1, la línea de
  la Mesa, «Siguiente» pasando normal al creep y Ordenar a mitad de combate sin volver a ofrecerlo; con **el creep primero** → lo mismo, sin cartel
  para nadie (el del creep se aplica solo) y, con «Siguiente», el cartel de siempre para el Jugador 1. **Sin ver:** una invocación en el orden, un
  caído primero en la lista, «Iniciar sin cambiar el modo» y «Pasar el turno sin iniciar» (cubiertos en parte por las pruebas automáticas). Dudas:
  P257. Sin cambios en las reglas de Firestore (lo escribe el GM). Pruebas automáticas 918/918 (1 nueva).
- **✅ hecho (2026-11-20) — ⏳ Vigilancia y Aguante: que digan «se va al empezar tu próximo turno» en vez de ∞** (dueño, 2026-11-20: «en Vigilancia y Aguante
  estaría bien que en lugar de infinito dijera se van al empezar tu próximo turno. El resto está bien porque se entiende que se van con acciones o
  situaciones específicas»). Con el dato genérico `hasta` que se agregó para Desequilibrado (commit 96edd265): al poner esos dos estados, `hasta:
  'el comienzo de tu próximo turno'` (o «del próximo turno de <nombre>» donde lo lee otro). Solo esos dos. Tarea chica.
  **Resultado:** los dos estados llevan el dato `hasta` en su definición (`comun/estados-presets.js`), así que lo dicen los ponga quien los ponga
  (la habilidad de un creep, la de un personaje o el GM a mano): **«hasta que empiece su próximo turno»** en vez de «∞ / no vence». Se eligió
  «su» y no «tu» porque el mismo texto lo leen el dueño, los compañeros y el GM (y coincide con la descripción de las dos habilidades). No cambia
  cuándo se van. **Probado con clics en «Claude · pruebas 2»:** el GM le puso Aguante a un creep y Vigilancia a otro creep y al personaje del
  Jugador 1 (con «+ Estado»); se leyó bien en el globo de estados del GM y del jugador («⏳ Dura hasta que empiece su próximo turno»), al pasar el
  mouse por el creep desde la pantalla del jugador y en la ficha lite. **Sin ver:** usando la habilidad de verdad (ningún creep ni personaje de
  esa partida las tiene; pasa por el mismo lugar) y que se vayan al empezar el turno (eso no se tocó). Pruebas automáticas 914/914 (1 nueva).
- **✅ hecho (2026-11-20) — 🧬 Partida clon de «El origen de las especies», solo para pruebas** (dueño, 2026-11-20). Quedó creada
  **«El origen · CLON de pruebas»** (con la interfaz del sitio; los dos jugadores entraron con «Unirme como jugador»). GM: la cuenta GM de
  pruebas (es la cuenta de Rol Pintoísta). **Bizzante → Jugador 1, Rockardo → Jugador 2, Larry sin jugador** (a nombre del GM, hasta que el
  dueño sume una tercera cuenta). Sin Aurelius ni la Estrella culona, ni sus tokens.
  · **Se copió** (385 documentos, sin ninguna falla de permisos): los 7 mapas con fondo, niebla, paredes y dibujos, terreno, zonas y trampas;
    43 de los 44 tokens (el que falta es el de la Estrella culona); el mapa publicado; los 40 creeps con lo privado del GM y sus imágenes;
    las tres fichas con todas sus partes e invocaciones; la tienda (borrador y stock) y la tienda guardada; la bitácora; el baúl; lo del GM.
  · **No se copió** (a propósito): tiradas, historial, duelos, áreas, momentos, estados en cola, recompensas, botín, registro del baúl, la
    pausa, el orden de turnos (el clon queda en narrativo) y que el GM tenía «tomado el control» de Bizzante. Cambios obligados por los
    permisos: tokens, dibujos y elementos quedan con fecha de hoy y a nombre del GM de pruebas; la bitácora, firmada por el GM de pruebas
    con el nombre del autor original.
  · **El origen no se tocó**: se leyó con una página con las escrituras apagadas; foto de antes, de después de copiar y de después de las
    pruebas: iguales (24 colecciones, 1843 documentos, mismas huellas).
  · **Para actualizarlo**: `herramientas/clon-de-partida/` (LEEME ahí; qué es y las reglas, en docs/memoria-claude.md). Probado abriendo el
    clon como GM, J1 y J2 (mapa, GM Tools y fichas). De paso: al abrir el mapa como GM la consola dice «No se pudo poner al día el nombre
    del token» (el mapa quiere igualar el nombre de un token de personaje al de su ficha y los permisos no dejan al GM cambiar eso); no
    rompe nada, queda anotado sin arreglar.
- **✅ hecho (2026-11-20) — 💍 Anillo de Puntería Certera: el +2 aparece aunque te hayas movido; y que avise cuando se activa y cuando lo vas a perder**
  (dueño, 2026-11-20, El origen, lo lleva Bizzante: «le aparecía el bono a la probabilidad de golpe independientemente de si se había cumplido la
  condición o no… correr los testeos pertinentes para que funcione bien. Y estaría bueno que cuando se active el bono aparezca algún tipo de cartel
  flotante que diga "Puntería certera", y que una vez que la tenés activada, si te vas a mover, te aparezca una notificación: tenés Puntería certera,
  si te movés la vas a perder. Aceptar, cancelar»). El ítem: `new-anillo-de-punteria-certera` (comun/catalogo.js), stat `pulso` +2, «Pulso quieto:
  si no te moviste ni en esta ronda ni en la anterior, PdG +2». Lo calcula el mapa: `quietoDe` (vtt-hexgrid/js/13-tokens-portal-duelo.js) con
  `seMovioEsteTurno` / `seMovioTurnoAnterior`. (1) Reproducir con clics en la partida de pruebas: equipado, moverse y atacar (no debe sumar);
  moverse la ronda anterior y atacar (no debe sumar); dos rondas quieto (suma +2). Sospechas a mirar: que «no se movió» se recuerde solo en la
  memoria de una pantalla (se pierde al recargar, o la pantalla que abre el duelo no es la que vio el movimiento: jugador / GM / GM con el control),
  que en la primera ronda del combate cuente como «quieto» sin haberlo estado, que no cuenten los movimientos que no son arrastrar el token
  (empujones, Dash, Salto, Parpadeo, portal, que lo mueva el GM), o que el bono se muestre en la lupa / la ficha / el cuadro antes de saber si
  corresponde. Arreglar la causa; mirar que el **Anillo de Foco Arcano** (`foco`, mismo mecanismo, PdG.Esp) quede igual de bien. (2) **Cartel
  flotante** desde el token cuando se cumple la condición y el bono queda activo («🎯 Puntería certera» / «Foco»), visible para su dueño y el GM
  (definir y contar si lo ven todos). (3) **Aviso antes de moverse** con el bono activo, en combate: «Tenés Puntería certera activa (+2 a PdG). Si
  te movés, la perdés. [Moverme igual] [Cancelar]»; Cancelar deja el token donde estaba. Solo al jugador dueño (o al GM si lo mueve él), una vez
  por activación. No inventar reglas: qué cuenta como «moverse» y cualquier duda, a preguntas-abiertas.
  **Resultado (2026-11-20).** *Qué pasaba* (visto con clics en «El origen · CLON de pruebas»): «quién se movió» lo recordaba solo la pantalla
  que había movido al token. Si Bizzante se movía en la pantalla de su jugador y el ataque salía de otra (el GM con 🎮 el control, otra compu u
  otro navegador), esa no sabía nada y sumaba el +2. Además el bono salía ya en la ronda 1 del combate, sin ninguna ronda quieta antes. En la
  misma pantalla, moverse y atacar ya daba bien (sin bono). La lupa y la ficha no muestran el bono: solo el cuadro del duelo.
  *Qué se arregló:* con orden de turnos, cada movimiento se anota en la partida (al lado del orden de turnos), así lo ven todas las pantallas y
  no se pierde al recargar; el bono se activa recién desde la ronda 2; y ahora también cuentan el Dash, el Parpadeo e interponerse (antes solo
  caminar, el Salto, la Carga y el Takle). El Anillo de Foco Arcano usa lo mismo. Sin reglas nuevas de Firestore.
  *Lo nuevo:* el cartel dorado «🎯 Puntería certera» (o «🔮 Foco») que sale del token cuando el bono queda activo (lo ven quien lo maneja y el
  GM), y el aviso antes de caminar con el bono activo: «Tenés Puntería certera activa (+2 a PdG). Si te movés, la perdés.» [Moverme igual]
  [Cancelar] (al GM que lo mueve, «Bizzante tiene…»). Cancelar deja el token donde estaba.
  *Probado con clics* (Jugador 1 y GM): ronda 1 sin bono; moverse y atacar, sin bono en las dos pantallas; la ronda siguiente, sin bono (también
  desde el GM con el control); dos rondas quieto, +2 y el cartel; recargar la página no lo cambia; el aviso con Cancelar y con Moverme igual; el
  aviso al GM; Ctrl+Z devuelve el bono; 🦶 Mover libre no lo saca. 10 pruebas automáticas nuevas. *Sin probar con clics:* el Foco, el Dash y
  demás (nadie los tiene en el clon): `docs/pruebas-en-el-mapa.md`. Lo elegido «mientras tanto» (la ronda 1, qué cuenta como moverse, quién ve
  el cartel): **P258**. Archivos: `comun/quieto.js`, `vtt-hexgrid/js/126-quieto.js`.
- **✅ hecho (2026-11-20) — 🐝 Las abejas de Bizzante aparecen con menos vida que su máximo (~75 %)** (dueño, 2026-11-20, El origen: «al invocar sus abejas,
  aparecían con menos HP que el máximo. Algo así como el 75 %… copialo a la partida de pruebas para hacer el testeo»). (1) Leer a Bizzante de El
  origen en SOLO LECTURA (la página con las escrituras a Firestore bloqueadas de scratchpad/simfin/; nunca abrir ahí el mapa, la ficha ni GM Tools) y
  **usar el Bizzante de la partida clon de El origen** (tarea anterior; ya no hace falta copiarlo a «Claude · pruebas 2»). [Texto viejo:] una copia a nombre del Jugador 1 o del GM; es temporal: al terminar se saca (la partida de pruebas queda con un personaje por jugador), salvo
  que sirva para la tarea del anillo, que también es de Bizzante: avisar. Ningún id ni email al repo. (2) Invocar las abejas con clics y mirar con
  cuánta vida aparecen contra su máximo: en el token, la tarjeta, la ficha de la invocación y la Botonera. Buscar la causa: ¿la vida se fija antes
  de sumar bonos al máximo (equipo, pasivas, nivel de la habilidad, Constitución del invocador)? ¿la plantilla trae una vida vieja y el máximo se
  recalcula después? ¿se copia la vida de la invocación anterior? ¿cambia entre la primera invocación y las siguientes? (3) Arreglar la causa: una
  invocación nueva aparece con la vida llena, salvo que una regla escrita diga otra cosa (si la hay, mostrarla y no tocar). Probar también otra
  invocación distinta para ver si es general.
  **Resultado (2026-11-20).** *Qué pasaba* (visto con clics en «El origen · CLON de pruebas», Jugador 1, en la ficha de Bizzante): el botón
  **«Invocar»** de la tarjeta de cada abeja la despertaba con sus turnos y sus No2, pero **no le tocaba la vida**: volvía con la que le había
  quedado la última vez. Una Abeja Gorda que se fue con 34 de 45 volvía con 34 de 45 (el 75 %); la Abeja Ágil, que había muerto, volvía con 0 de
  20. No es una regla: el «Mareo de invocación» solo le saca el primer turno, no vida, y la otra forma de invocar (una habilidad con «invoca»
  armado) ya la traía llena. La habilidad «Invocar Abeja Mejorada» de Bizzante no tiene eso armado: paga el costo y las abejas se despiertan con
  el botón de la ficha. No tenía que ver con el equipo, las pasivas ni la Constitución.
  *Qué se arregló:* invocar pasa por un solo lugar (`InvCalculo.invocar`, comun/inv-calculo.js), que usan el botón de la ficha y la habilidad
  que invoca: la invocación aparece nueva, con la vida y los No2 llenos, sus turnos completos y los cooldowns de sus habilidades en cero. Los
  estados que tuviera no se tocan.
  *Probado con clics:* la Abeja Ágil (muerta) vuelve con 20 de 20; la Gorda (34 de 45) con 45 de 45, y puesta en el mapa se ve 45/45 en el
  token, en su menú y en la pantalla del GM; la Diestra (otra invocación, bajada a 4) vuelve con 10 de 10. 3 pruebas automáticas nuevas.
  *Para mirar* (no se tocó): la Abeja Diestra tiene máximo 10 con Constitución 4 (por la cuenta de siempre serían 20); el máximo es un número que
  se puede escribir a mano en la tarjeta, así que quedó como está. El clon quedó con las tres abejas dormidas y llenas.
- **✅ hecho (2026-11-20) — 🔥 «Ver detalle» de una zona puesta en el mapa (Muro de fuego y todas las demás)** (dueño, 2026-11-20: «invoqué el Muro de fuego
  y después, cuando quería recordar bien qué hacía, tenía que ir a la ficha del personaje que lo invocó, ir a su lista de skills y ver el detalle. Me
  gustaría que skills como el muro de fuego, al seleccionarlo, arriba, donde aparece el título, a la derecha, aparezca un botoncito que diga "ver
  detalle". Y en ese detalle te diga específicamente el efecto de esa zona: quien ingresa o quien está parado recibe X de daño. Y también en qué
  momento de la ronda o del turno se triggerea ese efecto. Y a quién le pertenece, y si tiene friendly fire o no»). Al seleccionar una zona en el
  mapa (y lo mismo una trampa visible, un tótem / estandarte / objeto puesto por una habilidad, si comparten el cuadro), en la cabecera del cuadro,
  a la derecha del título, un botón **«🔍 Ver detalle»** que abre una tarjeta con, armado desde los DATOS de la zona (no texto escrito a mano):
  · **Qué hace**: daño (fórmula y tipo / elemento), estado que deja (con chance y turnos), cura, lo que sea; y la descripción de la habilidad.
  · **A quién le pega**: al entrar, al estar parado, al salir, al atravesarla; **fuego amigo sí / no** (aliados del dueño, el propio dueño).
  · **Cuándo se dispara**: al entrar; al empezar el turno de quien está adentro; al empezar el turno de quien la creó; cada ronda… lo que diga el dato.
  · **De quién es** y con qué habilidad se puso; **cuánto le queda** (turnos / rondas, o «hasta que…»).
  · Si hay tirada para evitarla (qué tira cada uno).
  **Orden (dueño, 2026-11-20: «siempre primero el detalle de cuánto daño hace y en qué contexto, y después todo lo demás»):** arriba de todo y
  destacado, UNA frase con lo esencial: cuánto daño (o qué efecto), a quién y cuándo (ej. «🔥 2d6 de fuego a quien entra o empieza su turno adentro»).
  Debajo, el resto: fuego amigo, de quién es, cuánto le queda, tirada para evitarla, descripción.
  Lo ven el GM y los jugadores que ven la zona (a un jugador no se le muestra lo que no debería saber: p. ej. el dueño si quien la puso está oculto,
  con el mismo criterio de la tarea del sigilo). Si algún dato no existe en la zona, decir «a mano» en vez de inventarlo.
  **Hecho:** al seleccionar una zona, una trampa a la vista, un terreno en llamas, una nube o un portal, el cartel de arriba a la derecha trae el
  botón «🔍 Ver detalle»; abre una tarjeta con la frase destacada arriba (cuánto daño o qué efecto, a quién y cuándo) y debajo fuego amigo, de quién
  es, con qué se puso, cuánto le queda, cuándo se dispara, tirada para evitarla, estado que deja, qué frena el daño y la descripción. Todo sale de
  los datos de la zona; lo que la zona no guarda dice «a mano». Al jugador no se le nombra a quien la puso si no lo ve, ni se le muestra la
  descripción de la habilidad de un creep. **Probado con clics** («Claude · pruebas 2», GM y Jugador 1): Muro de fuego (la tarjeta decía 3d4 de
  fuego directo y Quemadura al entrar y al pasar de ronda, sin tirada: el jugador entró, «no hay nada que tirar», el GM tiró 3d4, entraron los 5
  y quedó con Quemadura; al pasar de ronda le volvió a saltar), Nube tóxica (Ef.Esp contra Res.Esp en el cuadro del duelo, 2d4 tóxico y Veneno ×3:
  pasó eso) y Bomba de humo; con el creep oculto, al jugador le dijo «No se sabe: quien la puso no está a la vista». En el clon de El origen, la
  Polvareda de la rata (la nube no guarda quién la puso: «a mano»). **Para que lo sepas:** la tarjeta dice «cada vez que se pasa de ronda» porque
  es lo que el mapa hace; el texto del Muro de fuego dice «empieza su turno adentro» (queda anotado en `docs/preguntas-abiertas.md`). Los tótems y
  estandartes son tokens, no comparten ese cartel: no llevan el botón. Sin probar con clics: una trampa, una zona puesta por un personaje (para
  ver su descripción leída de la ficha) y una curación (`docs/pruebas-en-el-mapa.md`). 946 pruebas automáticas en verde (6 nuevas).
- **✅ hecho (2026-11-20) — 🎁 El botín: que se pueda minimizar y que quede clarísimo que cerrarlo no lo pierde** (dueño, 2026-11-20: «un jugador tenía que
  ir a ver algo a su ficha y dijo: tengo miedo de cerrar el botín y después no poder volver a abrirlo. Eso tiene que estar bien comunicado y tiene
  que ser súper claro. El botín se tiene que poder minimizar y, si un jugador aprieta cerrar botín, le tiene que aparecer una notificación: estás
  cerrando el botín, pero lo podés volver a abrir. El botín no desaparece hasta que el máster no ejecuta… comunicáselo en un lenguaje adecuado,
  simple y amigable»). En la ventana del botín del jugador (mapa y ficha, la misma pieza): (1) un botón **«— Minimizar»** bien visible: la ventana
  se achica a una pastilla fija («🎁 Botín abierto · tocá para volver») que no tapa nada y la reabre con un clic; (2) al tocar **Cerrar / ✕ / afuera**,
  un cartel amable, del estilo: «Tranqui: el botín no se pierde. Sigue abierto para todos hasta que el GM lo cierre. Lo volvés a abrir cuando quieras
  con el botón 🎁 de <dónde esté>» con [Entendido, cerrar] y [Mejor minimizar]; que no canse (p. ej. «No mostrar de nuevo» o solo la primera vez por
  combate); (3) una línea fija dentro de la ventana que diga lo mismo en corto («Podés cerrar o minimizar esta ventana: el botín sigue acá hasta que
  el GM lo cierre»); (4) que el botón para reabrirlo se note mientras haya botín abierto (pulso / color). Textos en rioplatense, simples, sin jerga.
  Verificar de paso que de verdad se puede reabrir siempre (también recargando la página) mientras el GM no lo cerró.
  **Textos aprobados por el dueño (2026-11-20):** cartel al cerrar: «**Tranqui: el botín no se pierde.** Sigue abierto para todos hasta que el GM lo
  cierre. Lo volvés a abrir cuando quieras con el botón 🎁.» [Entendido, cerrar] · [Mejor minimizar]; sale la primera vez en cada combate.
  **Hecho** (mapa y ficha, la misma pieza): (1) botón «— Minimizar» en la cabecera de la ventana → queda una pastilla abajo al centro, «🎁 Botín
  abierto · tocá para volver», que la reabre con un clic; (2) al tocar Cerrar, Esc o afuera, el cartel con el texto aprobado y [Entendido, cerrar]
  · [Mejor minimizar], la primera vez en cada combate (después cierra directo); (3) arriba de todo en la ventana, en verde: «Podés cerrar o
  minimizar esta ventana: el botín sigue acá hasta que el GM lo cierre»; (4) el 🎁 ya latía con el botín publicado: ahora dice «🎁 Botín abierto ·
  tocá para verlo», y en la ficha el botón 🎁 Despojos también late. **Probado con clics** («Claude · pruebas 2», GM y Jugador 1, con un botín de
  verdad publicado): todo lo anterior en el mapa y en la ficha; **se puede reabrir siempre** mientras el GM no lo cerró: con el 🎁, con la
  pastilla, y también recargando la página (minimizado: la pastilla vuelve sola; cerrado: el 🎁 sigue latiendo y abre). Cuando el GM despoja, la
  pastilla se va y el 🎁 se apaga. La XP que repartió la prueba se repuso (la partida quedó como estaba). **La ventana del GM («🎁 Despojos»)** no
  se tocó: ya se cierra y se reabre con su 🎁; un «Minimizar» ahí sería solo por comodidad (propuesta, sin hacer). Sin probar: con el Jugador 2 a
  la vez y en medio de una disputa de piedra, papel o tijera. 950 pruebas automáticas en verde (4 nuevas).
- **✅ hecho (2026-11-20) — 🎭 Que sea claro cómo poner tu personaje en el mapa** (dueño, 2026-11-20, sobre la observación de un ayudante: «lo del botón de
  personajes y el botón de tokens es poco claro… vamos con tu sugerencia, hacer las 2 y 3 juntas»). (2) En la lista de **👥 Personajes** del mapa, al
  lado de cada personaje PROPIO que no tiene token en el mapa que se está viendo, un botón **«🎭 Ponerlo en el mapa»** que hace lo mismo que el 🎭
  («Traer a <personaje> ya» / el asistente de token nuevo, lo que ya exista). (3) Si un jugador entra al mapa y su personaje no tiene token en ese
  mapa, un cartel: «<Personaje> todavía no está en este mapa. [🎭 Ponerlo ahora] [Ahora no]»; sale solo cuando falta el token, una vez por entrada
  (no insistir si dijo «Ahora no»), y no le sale al GM. Con más de un personaje propio, que deje elegir. Respetar lo que ya limite al jugador para
  poner tokens (si hay mapas donde no puede, no ofrecerlo).
  **Qué quedó**: (2) en **👥 Personajes**, al lado de tu personaje sin token en el mapa que estás viendo, el botón «🎭 Ponerlo en el mapa»; (3) al
  entrar a un mapa donde tu personaje no tiene token, el cartel «Blanco J2 todavía no está en este mapa. [🎭 Ponerlo ahora] [Ahora no]». Los dos
  hacen lo mismo que el 🎭 → «Traer a … ya» (un solo camino por dentro): elegís la casilla con un clic y hacia dónde mira. El cartel se fija una
  sola vez al entrar: con «Ahora no» no vuelve hasta que recargues (y te recuerda dónde está el botón); si el GM te saca el token con el mapa
  abierto no aparece de la nada; al GM no le sale nunca. Con más de un personaje propio muestra un botón por cada uno. Hoy un jugador puede poner
  su token en cualquier mapa que esté viendo (no hay mapas vedados), así que no hubo nada que esconder.
  **Probado con clics** («Claude · pruebas 2», mapa «Prueba · R4 M4», GM y Jugador 2, sacándole el token a Blanco J2): el cartel al entrar; «Ahora
  no» (se va y no vuelve aunque cambien cosas en el mapa); el botón de la lista → casilla → orientación → token puesto, y el botón desaparece de la
  lista; «Ponerlo ahora» del cartel → token puesto; entrar con el token ya puesto (sin cartel); el GM (sin cartel); el 🎭 de siempre sigue andando.
  El token de Blanco J2 quedó como estaba. **Sin probar**: un jugador con dos personajes propios (las partidas de prueba tienen uno por jugador,
  a pedido; lo cubren las pruebas automáticas y queda anotado en `pruebas-en-el-mapa.md`). 954 pruebas automáticas en verde (4 nuevas).
- **✅ hecho (2026-11-20) — 🏹 El recuadro del carcaj: arriba qué carcaj tenés, abajo «Proyectiles especiales»** (dueño, 2026-11-20, aclarando el pedido
  anterior: «te lo pedí porque lo estaba entendiendo mal… Que aparezca un recuadro donde diga Carcaj y una descripción de qué carcaj tenés equipado
  con sus características y cuántos slots tiene ocupados, y dentro de ese mismo recuadro abajo que diga Proyectiles especiales, que valga tanto para
  virotes como para flechas, y ahí el listado de proyectiles especiales que están dentro del carcaj. Al equiparse una ballesta o un arco,
  automáticamente te aparece el carcaj en el equipo, el básico, con la descripción "carcaj elemental", y desde la mochila puede equiparse un carcaj
  mejor y ahí cambia la descripción con sus características»). Sobre el recuadro único que ya quedó (commit b31433a8, `comun/ficha-equipo.js`):
  · **Arriba, el carcaj equipado, como una pieza**: su nombre, su descripción y características (capacidad, peso, lo que dé) y «N / capacidad».
    Con arco o ballesta y sin otro carcaj: el **«Carcaj básico»** que viene incluido (nombre confirmado por el dueño, 2026-11-20: «es el carcaj básico»),
    con su texto: 5 lugares, no pesa ni ocupa lugar, viene con el arco o la ballesta). Con uno mejor equipado desde la mochila
    (Carcaj de cuero…), esa fila pasa a ser la de ese carcaj, con Ver / Editar / Sacar.
  · **Abajo, el subtítulo «Proyectiles especiales»** (no «flechas y virotes»): lo que hay ADENTRO del carcaj, con sus botones «→ Mochila» y su costo;
    y, aparte y bien distinguido, los que están en la mochila para cargar («→ Carcaj», «Cargar todo lo que entre»).
  · Se mantiene lo ya hecho: un solo recuadro y el costo en No2 en cada botón.
  **Qué quedó**: un solo recuadro «🏹 Carcaj» con el «N / capacidad» arriba a la derecha, en dos partes. **Arriba**, el carcaj que tenés: con arco
  o ballesta y sin otro, «Carcaj básico · 5 lugares · no pesa ni ocupa lugar · Viene con tu arco o tu ballesta. Para llevar más, equipá un carcaj
  mejor desde la mochila · N / 5 ocupados»; con el Carcaj de cuero equipado, su fila con Ver / Editar / Sacar, su descripción y «10 lugares ·
  N / 10 ocupados» (si el arma suma lugares, lo dice: «8 lugares (5 del carcaj + 3 de tu arma)»). **Abajo**, «✨ Proyectiles especiales»: «🏹 Adentro
  del carcaj» con «→ Mochila» y «Vaciar a la mochila», y separado por una línea punteada «🎒 En la mochila, para cargar» con «→ Carcaj» y «Cargar
  todo lo que entre»; cada botón con su costo. Todo lo que decía «carcaj incluido» ahora dice «Carcaj básico» (avisos, el «¿Qué flecha?» del mapa
  y el detalle del Carcaj de cuero).
  **Probado con clics** (ficha de Blanco J1 en «Claude · pruebas 2», con un Arco corto, flechas de fuego, virotes perforantes y un Carcaj de cuero
  prestados): sin arco («Sin carcaj…»), al equipar el arco aparece solo el Carcaj básico 0 / 5, «→ Carcaj», «→ Mochila», «Cargar todo lo que
  entre» (5 / 5 y avisa las que no entran), equipar el Carcaj de cuero (la fila cambia, pasan las 5 solas, 5 / 10), cargar el resto (7 / 10), Ver,
  y Sacar (vuelve el básico). Blanco J1 quedó exactamente como estaba. **Sin probar con clics en esta pasada**: el mismo recuadro adentro del mapa
  (🛡 Equipo), los precios en combate y el cartel «¿Qué flecha?» con el nombre nuevo (usan la misma pieza y estaban probados antes del cambio de
  textos; anotado en `pruebas-en-el-mapa.md`). 955 pruebas automáticas en verde (1 nueva, 2 ajustadas).
  **Para que lo sepas**: al sacar un carcaj mejor con proyectiles adentro, esos proyectiles se quedan guardados adentro de ese carcaj en la mochila
  (ya era así): no pasan solos al básico.
- **✅ hecho (2026-11-20) — ⚔ Cinco maestrías nuevas: punzantes (Tipo 4 melee), cortantes (Tipo 6), hachas (Tipo 8), arcos y ballestas** (dueño, 2026-11-20, conversación de
  diseño; mismo molde que «Maestría en armas pesadas», `comun/pasivas.js`; valen para jugadores y para creeps). Cierra P248.
  · **Maestría en armas punzantes** (1 Job): con un arma de **Tipo 4 cuerpo a cuerpo** (NO las de rango / proyectiles: «vamos a hacer una distinción
    en las armas punzantes melee y las de rango… esta sería para tipo 4 melee»), **+1 al daño** y **+2 al PdG en ataque de oportunidad**.
  · **Maestría en armas cortantes** (1 Job): con un arma de **Tipo 6**, **+1 al Parry**, **+1 al Bloqueo** y **+1 al PdG en contraataque**.
  · **Maestría en hachas** (Tipo 8; dueño: «tipo 8 son hachas. Su casa es romper armadura»): el **segundo ataque del turno (y los siguientes) con
    un arma de Tipo 8 cuesta 2 No2 menos** (6 en vez de 8). Job: **1** (dueño, 2026-11-20: «cuesta un punto de Job, como el resto»).
  Cada bono vale SOLO con un arma de ese Tipo (como `pdgt10`/`parryt10`): se tiene que ver en la 🔍 de la tirada y en el costo del botón Atacar.
  · **Maestría en arcos** (1 Job; dueño, 2026-11-20: «para arcos le daría +1 la probabilidad de golpe y +2 al crítico potente»): con un **arco**,
    **+1 a PdG** y **+2 al Crítico potente** (`critpot`). (Descartado por el dueño: +1 Rango, «ya tienen un rango zarpado»; +1 PdG solo en el primer
    tiro, «objetivamente peor que la pasiva que da +1 PdG siempre».)
  · **Maestría en ballestas** (1 Job; dueño: «+1 a la probabilidad de golpe y +1 a Perfora, me parece bien»): con una **ballesta**, **+1 a PdG** y
    **Perfora +1** (sumado al Perfora que ya traiga el arma, con la regla de Perfora que ya existe: no inventar otra). (Descartado: Recarga −1 No2,
    «demasiado poderoso».)
  Arco / ballesta se distinguen como ya lo hace el código (el carcaj incluido, las flechas / virotes), no por el Tipo.
  **Ajustes del dueño (2026-11-20, pisan lo de arriba):** «en la maestría en hachas también le daría +1 al bloqueo, siempre. Para las punzantes también
  le pondría un +1 adicional en golpe por la espalda. Y +1 solamente en probabilidad de golpe de oportunidad».
  · **Punzantes** queda: **+1 al daño**, **+1 a PdG en ataque de oportunidad** (ya no +2) y **+1 a PdG al pegar por la espalda** (con la regla de
    «por la espalda» que ya use el mapa; si no hay un stat para eso, crearlo como se hizo con `pdgt10`).
  · **Hachas** queda: el segundo ataque del turno y los siguientes cuestan 2 No2 menos, **y +1 al Bloqueo** (con el hacha en la mano; «siempre» =
    no depende de qué ataque sea: interpretación de Claude, a confirmar).
  **Cómo quedó (2026-11-20):** las cinco están en el catálogo de pasivas (1 Job cada una, jugadores y creeps). **Punzantes** (arma de Tipo 4 cuerpo a
  cuerpo): +1 al daño, +1 PdG en ataque de oportunidad, +1 PdG por la espalda. **Cortantes** (arma de mano de Tipo 6): +1 Parry y +1 Bloqueo al parar
  y bloquear con ella, +1 PdG en contraataque. **Hachas** (Tipo 8 cuerpo a cuerpo): desde el segundo ataque del turno con el hacha, 2 No2 menos (6 en
  vez de 8), y +1 Bloqueo al bloquear con el hacha. **Arcos**: +1 PdG y +2 Crítico potente. **Ballestas**: +1 PdG y Perfora +1 (sumada a la del arma y
  el virote). Con otra arma no suman nada. Se ve en la 🔍 de Atacar (renglón propio «Maestría con esta arma»), de Daño, de Parry y de Bloqueo, en el
  botón Atacar (el costo ya rebajado) y en el cuadro del duelo («⚔ Maestría en …: +1 PdG, …»).
  **Probado con clics** en «Claude · pruebas 2» (Jugador 1 con cada pasiva y el arma del catálogo, y con el arma equivocada): la daga por la espalda
  («+2 PdG (1 por la Maestría)», daño 1d4+7 en vez de +6), el ataque de oportunidad con la daga (1d6+1), la espada parando y bloqueando (1d6+1 y
  1d8+1) y contraatacando (1d6+1), el hacha (4 No2 el primero, 6 el segundo; con un bastón de Tipo 10, 5 y 10), el arco (1d6+1 y la tabla del crítico
  con «Crítico potente 2») y la ballesta (1d6+1, «perfora 2» con una de Perfora 1); un creep con hacha (4 y 6 No2). Con el arma equivocada, nada.
  **Sin probar con clics:** una invocación con una maestría; el daño de la Perfora de más aplicado hasta el final; una habilidad «con tu arma».
  **Decidido por Claude mientras tanto (P260):** el Bloqueo de cortantes y de hachas vale al bloquear CON esa arma (no con un escudo teniendo el arma
  en la otra mano); «ballesta» = el arma de rango con Recarga (entran los arcabuces); una ballesta de Tipo 6 no es un arma cortante; las armas
  naturales (garras, colmillos) no cuentan para ninguna maestría. 956 pruebas automáticas en verde (1 nueva).
- **✅ hecho (2026-11-20) — 🛡 Pasiva nueva «Aguante de trinchera»** (dueño, 2026-11-20: «un skill pasiva por 2 puntos de Job que te dé +1 la
  defensa y +1 la defensa especial por cada enemigo adyacente. Busquémosle un nombre y publiquémosla»). 2 Job; **+1 Defensa y +1 Defensa especial por
  cada enemigo pegado** al que la tiene. Es el espejo de «Táctica de enjambre» (`comun/pasivas.js`, stat `enjambre`, `Combatiente.aliadosPegados`):
  misma forma de contar (del lado del mapa, al abrirse el duelo / al recibir el daño), pero contando rivales. Para jugadores y creeps. Se tiene que
  ver en el cuadro del duelo y en la 🔍. Mismas dudas que P249 (¿tope?, ¿cuentan tótems y objetos inertes?, ¿rivales escondidos?): resolver igual que
  en el enjambre y anotar lo provisorio en preguntas-abiertas. Nombre elegido por el dueño (2026-11-20): «Aguante de trinchera».
  **Cómo quedó (2026-11-20):** está en el catálogo de pasivas (2 Job, jugadores y creeps; también las invocaciones). Cuando le llega un golpe, el
  mapa cuenta los enemigos que tiene pegados y le suma +1 por cada uno a la Defensa (o a la Defensa especial, si el daño es especial). Se ve en el
  cuadro del duelo («🛡 Aguante de trinchera +2: 2 enemigos pegados — Fulano suma eso a su Defensa y a su Defensa especial»), en la cuenta del daño
  renglón por renglón, en la 🔍 de Defensa y de Defensa especial («En el mapa, ahora») y en la cabecera de la Botonera (Def y Def.Esp de ese momento).
  **Probado con clics** en «Claude · pruebas 2» (Jugador 1 con la pasiva): con 0, 1 y 2 enemigos pegados la cabecera pasó de «Def 1 · Def.Esp 0» a
  «2 · 1» y «3 · 2»; un golpe del creep con dos pegados: 10 − Defensa 1 − Aguante 2 = 7 (y se aplicó: vida 50 → 43); con uno, 8 − 1 − 1 = 6; un
  hechizo (Andanada arcana) con dos pegados: 7 − 2 a la Defensa especial = 5; y un creep con la pasiva golpeado por el jugador: 10 − 5 − 1 = 4.
  **Sin probar con clics:** una invocación con la pasiva; un crítico (ignora la Defensa: no tendría que sumar); el daño de una trampa o una zona.
  **Decidido por Claude mientras tanto (P261):** sin tope; cuentan los enemigos que se ven y están en pie (ni escondidos, ni bajo tierra, ni caídos,
  ni tótems o estandartes): la misma cuenta que ya usa el Estoicismo para «enemigo pegado», y no la del enjambre, que sí cuenta escondidos y tótems.
  957 pruebas automáticas en verde (1 nueva).
- **✅ hecho (2026-11-21) — 🎁 El GM le da un ítem (o DDE, o despojos) a un jugador, fácil, desde el mapa y desde GM Tools** (dueño, 2026-11-20: «me gustaría
  que el GM pueda darle un ítem del catálogo muy fácilmente a un jugador… tanto desde el mapa como desde GM Tools»; y «que sea directo a la mochila,
  pero que sí le aparezca una notificación, que uno ponga aceptar, que no aparezca simplemente en la Mesa, porque eso pasa un poco desapercibido.
  También doblones del espacio, despojos y ítems custom, ítems que uno puede crear en el momento»). UNA sola ventana común «🎁 Dar a un jugador»:
  · **A quién**: los personajes de la partida, uno o varios (si se entró desde un token, ya marcado).
  · **Qué**: ítem del catálogo (el buscador que ya usan las tiendas, con Ver; incluye lo subido por el grupo) y cuántos; **DDE**; **despojos**
    (normales, mágicos, especiales); o un **ítem custom creado en el momento** con el asistente de ítems que ya existe (`comun/asistente-item.js`).
  · **Puertas**: en el mapa, «🎁 Dar un ítem» en el menú «⋯» del token de un personaje; en GM Tools, un 🎁 en cada fila de 👥 Personajes y un
    «🎁 Dar a un jugador» en el Ver de un ítem del catálogo.
  · **Cómo llega**: entra **directo** a la mochila (o al DDE / despojos), sin poder rechazarlo, y al jugador le salta un **cartel al centro** «🎁 El GM
    te dio: …» con un botón **Aceptar** que solo lo cierra (es un «enterado»). Además queda la línea en la Mesa. Si no entra por ranuras o peso, se da
    igual y avisa (ADN: avisar, no bloquear). Tiene que funcionar con el jugador desconectado (lo recibe y ve el cartel al entrar) y aplicarse desde el
    mapa o desde la ficha (como `comun/recibidos.js`). Reglas de Firebase: si hace falta una colección nueva, avisar que hay que pegarlas.
  · Sin definir (anotar como pregunta): ¿una casilla «en secreto» para que la línea de la Mesa no la vean los demás?
  **Cómo quedó (2026-11-21):** una sola ventana «🎁 Dar a un jugador» (`comun/dar-jugador.js`), la misma en el mapa y en GM Tools. Arriba, **a quién**
  (los personajes de la partida con casillas y «Todos»); en el medio, **qué**, en cuatro pestañas: 📦 Ítem del catálogo (el buscador y los filtros
  de las tiendas, con «Ver» y «+ Agregar»; incluye lo subido por el grupo), 💰 DDE, 🦴 Despojos (normales, mágicos y especiales con nombre) y ✎ Ítem
  nuevo (el asistente de ítems de siempre); abajo, **«Lo que vas a dar»** con la cantidad de cada ítem (− / número / +) y el botón «🎁 Dar».
  **Puertas:** en el mapa, 🎁 en el «⋯» del token de un personaje (ya viene marcado); en GM Tools, 🎁 en cada fila de 👥 Personajes y «🎁 Dar a un
  jugador» en el Ver de un ítem del catálogo (ya viene en la lista). **Cómo llega:** por el mismo camino que las recompensas del fin del combate
  (**sin reglas nuevas de Firebase**): entra directo a la mochila / DDE / despojos, una sola vez, lo aplique el mapa o la ficha, y al jugador le salta
  el cartel al centro «🎁 El GM te dio algo» con «✔ Aceptar» (solo lo cierra). Queda la línea en la Mesa. Si la mochila queda pasada de ranuras se da
  igual: lo avisa el cartel y una línea en la Mesa.
  **Probado con clics** («Claude · pruebas 2», mapa «Prueba · R4 M4», GM + Jugador 1 + Jugador 2): desde el token (Misericordia ×1 a Blanco J1,
  conectado: cartel al instante, la Mesa y la mochila); a los dos a la vez (Yelmo de hierro ×3 + 25 DDE + 4 despojos + 2 mágicos + 2 «Escama de
  dragón»), con el Jugador 1 con el mapa y la ficha abiertos a la vez (entró una sola vez: lo tomó el mapa, la ficha quedó igual) y el Jugador 2
  desconectado (al entrar a su **ficha suelta** vio el cartel y tenía todo); desde la fila de Personajes de GM Tools, un **ítem nuevo** («Anillo de
  prueba del GM») al Jugador 2 desconectado (al entrar al **mapa** vio el cartel); desde el Ver de un ítem de GM Tools, Facón de paisano ×25 a Blanco
  J1 (**mochila pasada**, 29 de 20: lo recibió igual, con el aviso rojo en el cartel y la línea en la Mesa). Los dos personajes quedaron como estaban.
  **Sin probar con clics:** con el GM teniendo 🎮 el control del personaje; un consumible ×N que se apila (sí en las automáticas); dos regalos seguidos
  sin aceptar el primero; un personaje del propio GM (anotado en `docs/pruebas-en-el-mapa.md`). 963 pruebas automáticas en verde (5 nuevas).
  **Para que lo sepas:** la casilla «en secreto» no se programó (P262, con otras cinco cosas chicas que elegí «mientras tanto»). El «✎ Ítem nuevo»
  no arma consumibles. De paso: en el Ver de un ítem del ⚔ Catálogo de GM Tools el botón «🗑 Solicitar eliminar» no aparece (los ítems llegan ahí sin
  su id; ya pasaba antes): no lo toqué.
- **✅ hecho (2026-11-20) — 💨 Prisa pasa a ser +5 a la tirada de iniciativa** (dueño, 2026-11-20: «cambiar la habilidad Prisa para que en lugar de que te
  mande siempre primero a la lista de iniciativas, te dé +5 a la tirada de iniciativa. En El origen de las especies, el personaje Rocardo la tiene,
  así que habría que cambiársela a él también»). La pasiva `prisa` de `comun/pasivas.js` deja de poner primero en el orden de turnos y da **+5 a
  Iniciativa** (stat `ini`), con el texto nuevo. Sacar lo de «va primero» (el orden en `ordenarIniciativa`, js/04; el cartel de `vtt-hexgrid/js/86-prisa.js`;
  el stat `prisa` en ficha-calculo / ficha-resumen) o dejarlo sin efecto, sin romper nada. **Quien ya la tiene** (personajes y creeps guardados, con
  la copia vieja: `mods: [{stat: 'prisa', val: 1}]`) tiene que pasar solo a la versión nueva al cargarse (una conversión por `poolId: 'prisa'`, como
  las otras migraciones): así Rocardo queda cambiado sin que nadie toque a mano la partida del dueño (que NO se abre ni se escribe para probar).
  Revisar también los creeps esenciales / de fábrica y los ítems que den `prisa`. Mismo costo de Job (1) salvo que el dueño diga otra cosa.
  **Cómo quedó (2026-11-20):** la pasiva Prisa (1 Job) dice «+5 a la tirada de Iniciativa» y suma 5 a la Iniciativa; ya no pone primero a nadie. El
  botón Ordenar ordena solo por la tirada, sin el cartel «Aplicar / Resolver a mano» de la Prisa, y sigue ofreciendo «▶ Iniciar combate» como antes;
  se fue la 🏃 de la lista de turnos. **Quien ya la tenía** pasa solo a la versión nueva al cargarse (personajes, invocaciones y creeps), y mientras su
  ficha no se vuelva a guardar el mapa igual le suma el +5 al tirar la iniciativa. No había creeps de fábrica ni ítems con Prisa.
  **Probado con clics:** en «El origen · CLON de pruebas», Rockardo (Jugador 2) tenía guardada la Prisa vieja: al abrir su Botonera en el mapa quedó
  «Prisa: +5 a la tirada de Iniciativa», Iniciativa 11 (7 de Agilidad − 1 del peto + 5 de Prisa) y su tirada de iniciativa fue 1d10+1 (antes, 1d6);
  al Ordenar, sin cartel de Prisa y con «▶ Iniciar combate». En «Claude · pruebas 2», Blanco J1 con la Prisa nueva del catálogo: Iniciativa 6 → 11,
  tirada 1d10+1. **Sin probar con clics:** un creep y una invocación con la Prisa vieja (sí en las pruebas automáticas); la ficha suelta de Rockardo
  (se probó desde el mapa). En la partida real no se entró: allá se convierte sola. 958 pruebas automáticas en verde (1 nueva).
  **Para que lo sepas:** con +5, quien tiene Prisa ya no va primero seguro; contra alguien de Iniciativa parecida gana casi siempre, pero puede perder.
- **🟡 a medias (2026-11-21: hecha la parte que puede romper una partida, lo del clon y la tanda 5; falta parte de lo visual — ver el resultado y las partes segunda y tercera, abajo) — 🧪 Pasada de pruebas: lo que quedó sin probar en el mapa de las tareas del 2026-11-20** (dueño, 2026-11-20: «lo que me dijiste
  que no se probó, anotalo en la cola»). Sin programar nada nuevo: probar con clics en «Claude · pruebas 2» (GM, J1, J2) lo que cada informe dejó
  sin ver (también está en docs/pruebas-en-el-mapa.md; tachar ahí lo que se vea) y arreglar solo lo que falle:
  · **Arrastrar / Desequilibrado / primer ataque** (96edd265): una invocación arrastrada; un creep arrastrando a un personaje; cerrar con
    «Finalizar combate → Publicar» y abrir otro combate (costo del primer ataque); una ballesta «que llega cargada» en el primer turno del combate
    nuevo; el «hasta el fin del turno de…» en GM Tools (chip, Ver, Tablero) y en la 🔍 del estado en la ficha.
  · **Cartel «INVULNERABLE / INMUNE A…»** (56a48f10): golpe a un creep invulnerable; Protección de jefe; inmune a un elemento desde una zona, una
    trampa, el Escudo elemental, el rayo en cadena y el elemental de un arma; «INMUNE A LO SINIESTRO»; dos carteles a la vez; token que esa pantalla no ve.
  · **Debuffs que no entraban tras el Pacto** (79ef20c7): el GM con 🎮 el control tomando los avisos; origen zona o trampa; ficha suelta en pestaña dormida.
  · **Carcaj** (b31433a8): costo con Extenuado; ballesta con carcaj integrado; «Realizar de cualquier modo» sin No2; abrir el Equipo con el 🛡 del token.
  · **Pasar DDE y despojos** (c2ee6fb5): despojos e ítems entre J1 y J2; Rechazar / Cancelar; despojos especiales; con el mapa en Combate.
  · **Vuelta a narrativo** (d592fa7b, c5b24399): el GM mirando otro mapa que el publicado; con orden de turnos armado; que se libere lo «una vez por
    combate»; cerrar desde GM Tools; la pantalla del Jugador 2.
  · De antes: enjambre en contraataque / oportunidad / habilidad con arma; Llama de Fénix como tercera opción de «¿Con qué volvés?»; el camino
    Avanzar de la XP en «Batalla terminada».
  Informe: tabla caso → visto / falló / no se pudo, con capturas.
  *Resultado (2026-11-21):* con clics en «Claude · pruebas 2» (GM, Jugador 1 y Jugador 2 en tres pantallas), en orden de importancia. El detalle,
  caso por caso, en `pruebas-en-el-mapa.md` («🧪 Pasada de pruebas del 2026-11-21», tres tandas). **Visto y anda (unos 45 casos):** Iniciar
  combate (invocación primera, sin cambiar el modo, «Pasar el turno sin iniciar», un caído primero); la Táctica de enjambre en oportunidad,
  contraataque y habilidad con arma; Arrastrar hecho por un creep a una invocación y a un personaje; Finalizar combate → Avanzar → Publicar con
  el GM mirando otro mapa y con orden armado (XP en «Batalla terminada», vuelta a narrativo, la pantalla del Jugador 2), y otro combate después
  (costo del primer ataque, ballesta que llega cargada); el botín minimizado con dos jugadores y en medio de una disputa; «¿Con qué volvés?» con
  la Llama de Fénix como tercera opción; un creep con la Llama de Fénix; el cartel INVULNERABLE en un creep, la Protección de jefe y un token
  oculto; debuffs tras el Pacto con el GM teniendo el control; pasar ítems (Rechazar / Cancelar / aceptar en combate), DDE, despojos y un
  despojo especial entre J1 y J2; Dar a un jugador (con el control, apilando un consumible, dos regalos seguidos); el carcaj adentro del mapa
  (precios en combate, Extenuado, «Realizar de cualquier modo», «¿Qué flecha?»). **Fallaron tres cosas chicas, las tres arregladas y vueltas a
  probar:** (1) al cerrar el combate con el GM mirando otro mapa, a los creeps no se les liberaba lo de «una vez por combate»; (2) al tomar o
  devolver el control con el token ya seleccionado, los círculos de vida / SP / No2 quedaban apagados para el GM y prendidos para el jugador;
  (3) con el Equipo abierto, si llegaba un Extenuado los botones del carcaj decían el precio viejo. **Una cosa rara vista una sola vez**, sin
  poder repetirla: quedó como entrada nueva al final de esta cola. **No se pudo:** revivir una invocación con su ✚ (al morir, su token se va) y
  dar a un personaje del propio GM (no hay). **Falta (no se llegó):** todo lo del clon de El origen (sigilo y lo que no se nombra, niebla,
  Puntería certera / Foco, Prisa vieja de un creep), «Ver detalle» de una zona, Revelar por el camino nuevo de las reglas, las animaciones de
  resurrección con el duelo abierto, maestrías y Aguante de trinchera en casos raros, cerrar desde GM Tools, la ficha suelta dormida y el
  cartel de inmunidad por elemento. La partida quedó como estaba (comparada contra la foto del principio; a la Abeja de prueba hubo que
  volver a ponerle el token). 963 pruebas automáticas en verde.
  *Segunda parte (2026-11-21, tanda 4; el detalle en `pruebas-en-el-mapa.md`, «Tanda 4»):* **visto y anda**, en el clon de El origen: lo que
  no se nombra (el Shockwave a una rata en sigilo, el Ojo de asesino jugado hasta el final, el inicio de turno de una rata escondida y
  envenenada, el Muro de fuego desde la niebla, un personaje en sigilo visto por el GM), las Zonas de riesgo con la niebla prendida (jugador y
  GM con 🎮 el control), Puntería certera (el cartel con el duelo abierto, el arrastre que no la apaga, sin orden de turnos) y la Prisa vieja
  en un creep (+5); en «Claude · pruebas 2»: «Ver detalle» de una trampa a la vista (armada y disparada), del Portal trampa y del hielo de una
  varita con orden de turnos; el cartel «INMUNE AL FUEGO» por una trampa y por el Escudo ígneo; y, con las reglas de Firebase ya pegadas,
  «Volver a ocultar» una trampa y el nombre de un token corregido por el GM. **Fallaron cuatro cosas chicas de textos, arregladas y vueltas a
  mirar:** el cartel de una trampa mecánica decía que la dispara cualquiera; el cartel de una zona contaba los turnos distinto que su tarjeta;
  la tarjeta del Portal trampa no decía que teletransporta; la de la Mina del cazador no decía que solo se dispara pisando el centro.
  **Dos dudas de reglas nuevas:** P263 (el cuadro del duelo nombra a un escondido cuando un jugador le pega con un área) y P264 (un creep que
  pone una zona desde la niebla queda delatado, y la Mesa lo nombra en una pantalla y en otra no). **Sigue sin ver** (no se llegó): una
  invocación en sigilo, el Anillo de Foco Arcano, el cartel de inmunidad desde una zona / un arma / lo siniestro / dos a la vez, maestrías y
  Aguante de trinchera en casos raros, cerrar el combate desde GM Tools, la ballesta con carcaj integrado, el «hasta el fin del turno de…» en
  GM Tools y en la ficha, la ficha suelta dormida y las animaciones de resurrección. Las dos partidas quedaron como estaban (en el clon venció
  sola una zona temporal que ya estaba puesta, al pasar rondas). 965 pruebas automáticas en verde (2 nuevas).
  *Tercera parte (2026-11-21, tanda 5; el detalle en `pruebas-en-el-mapa.md`, «Tanda 5»):* **visto y anda:** cerrar el combate desde GM
  Tools (el jugador ve su «🎁 Botín concluido» con el renglón «🌿 Modo narrativo»; el mapa del GM vuelve a narrativo) y un jugador que entra 11
  minutos después (ve su Botín concluido, sin hablar del modo del mapa); una invocación con una maestría y con Aguante de trinchera; un crítico
  contra alguien con Aguante (no suma); el renglón en la ficha lite; la declaración de un hechizo y la de un contraataque con cortantes; el
  «hasta el fin del turno de…» en la ficha suelta (chip y «Ver») y en el Tablero de GM Tools; la ballesta con carcaj integrado (8 lugares);
  los carteles «INMUNE AL FUEGO» e «INMUNE A LO SINIESTRO» desde una zona. **Fallaron tres cosas, arregladas y vueltas a probar:** el Aguante de
  trinchera no sumaba contra el daño de una trampa (la Mina) que frena la Defensa especial; una zona hecha a mano «de fuego» se guardaba sin
  elemento (P268); el cartel de arriba de una zona decía siempre lo mismo. **Dudas nuevas:** P265 (los arcabuces no tienen Recarga: la
  Maestría en ballestas no les suma). **Sigue sin ver:** Pegar fuerte con una maestría y el golpe de ballesta con Perfora hasta el final; dos
  carteles de inmunidad a la vez y el elemental de un arma; la ficha suelta dormida; «Ver detalle» de una trampa que deja zona, una zona de
  curación, un portal común y el Acelerador; «✋ No la detectó»; las Zonas de riesgo que faltaban; las animaciones de resurrección. La tanda se
  cortó ahí porque entraron cuatro encargos del dueño (las cuatro entradas del final de esta cola). La partida quedó como estaba. 966 pruebas.
- **✅ hecho (2026-11-20) — 🛡 Cartel flotante desde el token cuando algo no le entra por una inmunidad** (dueño, 2026-11-20: «me gustaría que también salte
  el cartel flotante desde el token, en un azul-plateado que diga "INVULNERABLE"… o también "INMUNE A TÓXICO", por ejemplo»).
  *Resultado:* además de la línea «🛡 … no le hizo nada (motivo)» de la Mesa, del token sale un cartel que flota ~2 s, en azul-plateado, y lo ven todas las
  pantallas (es el mismo texto flotante del «−2 EVA», con otro color). Dice **«INVULNERABLE»** si lo frena la invulnerabilidad (Invulnerable / Titilando),
  sea un estado o un golpe; **«INMUNE A <ESTADO>»** con cualquier otra inmunidad a un estado («INMUNE A MIEDO», «INMUNE A CEGUERA», «INMUNE A VENENO»,
  «INMUNE A STUN»…); e **«INMUNE A LO TÓXICO / AL FUEGO / A LO ELÉCTRICO…»** cuando un daño de ese elemento no le hace nada (las mismas palabras de la
  etiqueta que ya sale al apuntar). Vale para personajes, creeps e invocaciones. Si la pantalla tiene el cuadro del duelo o un aviso tapando el mapa, el
  cartel espera a que se cierre (como la Transfusión; como mucho 25 s). Si el jugador tiene solo la ficha abierta (sin el mapa), el cartel sale igual en
  los mapas de los demás. **Probado con clics en «Claude · pruebas 2» / «Prueba · R4 M4», GM y Jugador 1** (capturas de las dos pantallas): golpe de
  Blanco creep a Blanco J1 Titilando → «INVULNERABLE»; Cegar de Control mental 2 a Blanco J1 con Inmunidad a CC → «INMUNE A CEGUERA»; Punzada mental
  (puesta como daño tóxico para la prueba) a Blanco J1 inmune a lo tóxico → «INMUNE A LO TÓXICO»; Veneno y Miedo que le llegan con Sangre pura e
  Inmunidad mental → «INMUNE A VENENO» e «INMUNE A MIEDO»; Miedo a la Abeja de prueba (invocación) Titilando y «Recibe daño» a mano sobre ella →
  «INVULNERABLE»; «+ Estado» a mano del GM (Stun) sobre Blanco creep con Inmunidad a CC → «INMUNE A STUN»; y con el jugador solo en la ficha, el cartel
  en el mapa del GM. 892 pruebas automáticas en verde. **No lo cubre:** el Veneno o el Sangrado que ya tenía puesto y no le hace daño en el Mantenimiento
  (hoy solo lo dice el texto del Mantenimiento) y la Maldición tormentosa sobre un invulnerable. Lo que no se vio en el mapa (la Protección de jefe, las
  zonas, trampas, el Escudo elemental y el rayo en cadena con un inmune al elemento, un golpe a un creep invulnerable) quedó anotado en
  `pruebas-en-el-mapa.md`. La partida quedó como estaba (comparada contra una foto de antes).
- **✅ hecho (2026-11-20) — 🏹 El carcaj se ve dos veces en el Equipo, y los botones no dicen cuántos No2 cuestan** (dueño, 2026-11-20, con captura: «en este menú
  del equipo se ve duplicado el carcaj. También me gustaría que los botones de cargar o descargar te digan cuántos No2 va a costar la acción»). Hoy,
  con un arco o ballesta y sin Carcaj de cuero, salen dos recuadros: «CARCAJ 0 / 1 · Vacío» (el lugar para equipar un carcaj) y «🏹 CARCAJ INCLUIDO
  0 / 5». Que quede UN solo recuadro de carcaj: el incluido (5) si no hay uno equipado, o el equipado (con su capacidad) si lo hay; sin perder la
  forma de equipar/sacar un Carcaj de cuero. Y cada botón («→ Carcaj (N)», «→ Mochila (N)», «Cargar todo lo que entre», «Vaciar a la mochila») dice
  cuántos No2 cuesta en ese momento (en combate; fuera de combate, que diga que no cuesta), con el costo real que ya cobra el código: no inventar uno.
  *Resultado:* en «Equipo y mochila» (ficha y 🛡 del mapa) queda UN solo recuadro «🏹 Carcaj», al final de lo equipado: sin carcaj puesto y con arco o
  ballesta, «Carcaj incluido · N / 5»; con uno puesto, «Carcaj · N / 10» con la fila del Carcaj de cuero (Ver, Editar, **Sacar**) y sus flechas; sin
  arco, ni ballesta ni carcaj, «Vacío» y cómo conseguir uno (antes decía «Carcaj 0 / 1 · Vacío»). El carcaj se sigue equipando desde la mochila
  (columna de la derecha, «Equipar»). Cada botón dice lo que cuesta: fuera de combate «· gratis»; en combate «→ Carcaj (N) · 1 No2», «→ Mochila (N) ·
  1 No2», y «Cargar todo lo que entre» / «Vaciar a la mochila» con el total (1 No2 por cada clase de flecha que pasa: con dos clases, «· 2 No2»). Es
  el costo que ya cobraba (el de equipar, 1 No2 por acción, más lo que sume Extenuado): no se agregó ninguno. Abajo, una línea lo explica. Con el
  Equipo abierto, si el GM cambia de modo los botones se actualizan solos. Probado con clics en «Claude · pruebas 2» (Jugador 1, ficha y 🛡 del mapa):
  fuera de combate no cobró nada; en combate cobró exactamente lo que decía cada botón (6 → 5 → 4 → 2 No2, sacar el carcaj 1 más) y, sin No2
  suficientes, salió el cartel de siempre «cuesta 2 No2 y tenés 1». 1 prueba automática nueva (893 en verde). Detalle en `pruebas-en-el-mapa.md`.
  (La entrada «en cola» se había borrado sin querer al cerrar la tarea anterior: se repuso acá.)

- **✅ hecho (2026-11-20; el caso exacto de la partida no se pudo reproducir: ver el resultado) — 🐞 Después de revivir con el Pacto, al personaje dejan de entrarle los debuffs automáticos** (dueño, 2026-11-20, jugando El origen:
  «no funcionaba el aplicarle debuffs automatizados a Bizzante… murió y quedó invulnerable por el pacto pero dejó de recibirlos aún después de terminado
  invulnerable»). Lo que se vio leyendo la partida (solo lectura, 2026-11-20): la ficha guardada de Bizzante NO tiene ningún Invulnerable/Titilando
  (efectos: Regeneración, Arma ígnea, Parálisis; el Pacto ya gastado); en la cola `estados` sus avisos figuran todos `aplicada: true`, pero al menos uno
  (un Miedo, ~1 min después de la última vez que se guardó su parte `efectos`) fue tomado y NUNCA quedó en sus estados: la parte `efectos` no se volvió
  a guardar, aunque `general` sí (después). O sea: el aviso se marca tomado (`Recibidos.tomar`) y después el estado se pierde: o lo rechaza
  `Combatiente.inmunidad` contra una copia en memoria que sigue con el Titilando (el Titilando ya sacado en Firebase por otra pantalla), o no se guarda.
  Sospechosos: la copia del personaje en la pantalla que aplica (`bn.S` de la Botonera / la sesión temporal de `editarPersonajeMapa`, js/11; la ficha
  suelta), quién saca el Titilando al empezar el turno y si esa quita le llega a las otras pantallas (FichaSesion, partes), y que `tomar` va ANTES de
  aplicar (si no se aplica, se pierde sin rastro). Reproducir en «Claude · pruebas 2»: Blanco J1 con Pacto, cae por un golpe, revive Titilando, pasa su
  turno (se va el Titilando) y un creep le aplica un debuff automático (Cegar, Parálisis, Miedo…) con el jugador con la Botonera abierta y cerrada, y
  con el GM pasando el turno. Arreglar la causa y, además, que un aviso tomado que no se pudo aplicar no se pierda en silencio (aviso al jugador y al GM
  con el motivo, p. ej. «no te hizo nada (Invulnerable)» también en la Mesa).
  *Resultado:* el recorrido normal anda bien y **no se logró repetir tal cual lo de Bizzante** en «Claude · pruebas 2» (Blanco J1 con el Pacto, cae por
  un golpe de Blanco creep, revive Titilando; el Titilando se va con el ⟳ Mantenimiento, con «✔ Aplicar» del jugador al empezar su turno y con el GM
  pasando el turno sin que nadie aplique; después Miedo, Ceguera, Parálisis, Pajaritos y el Provocado de «¡Tu vieeeeja!» entran y quedan guardados;
  probado con la Botonera abierta, cerrada y con la ficha suelta en otra pestaña). Lo que **sí se encontró y se repitió con Firebase de verdad**, en el
  mismo camino y con el mismo síntoma (aviso tomado, estado que no queda en la ficha guardada): si en la pantalla del jugador el aviso llega justo
  mientras otra cosa está guardando a ese personaje, el estado no se escribía — con la Botonera (queda abierta desde el primer duelo) quedaba solo en
  la memoria de esa pantalla y marcado como guardado; sin ella, lo borraba el otro guardado. Y dos agujeros más del mismo guardado: un guardado que
  fallaba no se reintentaba nunca desde el mapa, y un error al armar lo que se escribe dejaba a esa pantalla sin guardar más a ese personaje hasta
  recargar (esto último encaja con «dejó de recibirlos» de ahí en adelante, pero no se pudo confirmar que haya sido eso). **Arreglado** (comun/ficha-sesion.js,
  vtt-hexgrid/js/11, comun/recibidos.js, comun/ficha-acciones.js, ficha js/02): los cambios simultáneos comparten una sola copia y cada uno queda como
  deuda hasta que se escribe; el guardado se reintenta solo; y **un aviso tomado ya no se pierde en silencio**: si lo frena una inmunidad, toast al
  jugador y línea en la Mesa con el motivo («🛡 Blanco J1: Miedo no le hizo nada (Invulnerable) · Blanco creep · Grito espeluznante»); si falla al
  aplicarse o no se puede guardar la ficha, vuelve a la cola y se reintenta solo, con una línea roja en la Mesa (a la tercera, «aplicáselo a mano»).
  5 pruebas automáticas nuevas (890 en verde). **Hipótesis que quedan** si vuelve a pasar: una carrera entre DOS pantallas distintas (el GM aplicando
  «por él» el inicio del turno en el mismo instante en que el jugador aplica el aviso: en cada parte gana la última que guarda) y la pestaña de la ficha
  suelta dormida en segundo plano; ahora, si pasa, tiene que quedar una línea en la Mesa o un error en la consola del jugador (F12). Capturas en `cola18/`.
- **✅ hecho (2026-11-20) — ⭐ En el reporte «Batalla terminada» del GM, la XP que tiene cada jugador y cuánto le falta para subir** (dueño, 2026-11-20: «que en la
  gestión del loot, previo a publicar, que el gm pueda ver cuánta exp tiene cada jugador, y cuánto falta para subir de nivel»). En el paso de la
  experiencia de `CombateFin.vista` (comun/combate-fin.js; lo usan el mapa del GM y GM Tools, en Simular y en Avanzar), al lado de cada personaje:
  nivel, XP actual / la que pide el próximo nivel, cuánto le falta, y qué pasa con lo que va a cobrar («con estos 191 sube a nivel 4» / «le quedan
  faltando 35»). La cuenta de niveles ya existe (`Recibidos.aplicarExp` / `expParaNivel`, comun/recibidos.js): usar esa, sin inventar otra. Si la XP de
  la ficha no está en el resumen público, leerla como GM (solo lectura).
  *Resultado:* en el paso «4. Experiencia» del reporte (Avanzar y Simular, en el mapa del GM y en GM Tools), debajo del nombre de cada personaje:
  «⭐ Nv 1 · 65 / 100 XP · le faltan 35» y, si cobra, «⬆ con estos 35 sube a nivel 2 · queda en 0 / 200 XP» (verde) o «→ con estos 20 le quedan
  faltando 15 para el nivel 2» (amarillo); cambia al tocar «Experiencia por jugador» o el extra de uno. En «5. Publicar», «⬆ sube a nivel N» al lado
  del que sube. La XP se lee de la ficha (solo lectura); la cuenta es la de siempre (nivel × 100). Probado con clics en «Claude · pruebas 2»
  (Simular, mapa y GM Tools): nada se escribió. 1 prueba automática nueva (885 en verde). Capturas en `cola17/`.
- **✅ hecho (2026-11-20) — 🏹 El Carcaj de cuero ya no se regala con cada arco o ballesta** (dueño, 2026-11-20, P250: «NO» a «¿se sigue regalando…, ahora que hay
  un carcaj incluido de 5?»). Sacar el regalo al comprar (y donde más se entregue solo: tienda, personaje nuevo, etc.; grep) y corregir el texto del
  Carcaj de cuero del catálogo («Viene con cada arco o ballesta que se compra» → ya no; es la mejora de 10 lugares que se compra aparte) y el aviso
  «viene uno con cada arco» de `comun/ficha-equipo.js`. No sacarle el carcaj a quien ya lo tiene. Marcar la P250.
  *Resultado:* comprar un arco o una ballesta (tienda, personaje nuevo, «agregar gratis») ya no suma el Carcaj de cuero; el que ya lo tenía lo conserva.
  El Carcaj de cuero dice ahora «Lugar para 10 flechas o virotes especiales: el doble que el carcaj incluido de 5 que trae cualquier arco o ballesta.
  Se compra aparte.» El aviso «viene uno con cada arco» de Equipo ya no existía (se había cambiado con el carcaj incluido). Probado con clics en
  «Claude · pruebas 2»: Jugador 1 compró un Arco de caña en una Tienda de inicio (95 DDE), llegó solo el arco, y al equiparlo se ve «Carcaj incluido
  0 / 5». P250 marcada ✅. Pruebas automáticas al día (885 en verde). Capturas en `cola17/`.
- **✅ hecho (2026-11-20) — 🏹 Carcaj incluido de 5 lugares con cualquier arco o ballesta** (dueño, 2026-11-20: «programá que cualquier jugador tenga por default un
  carcaj de 5 slot para virotes/flechas especiales incluído, sin peso adicional, por cargar cualquier arco o ballesta»). Hoy las flechas y virotes
  especiales solo se llevan en un carcaj equipado (`tipoItem: 'carcaj'`, `capFlechas`; `carcajDe`, `capCarcaj`, `flechasDelCarcaj` en
  comun/ficha-equipo.js): sin carcaj, «Equipá un carcaj…». Cambio: un personaje con un arco o una ballesta equipados (un arma de rango que dispara
  flechas o virotes) y SIN carcaj puesto tiene un **carcaj incluido** de 5 lugares, sin peso, sin ocupar el lugar de Carcaj ni la mochila: se le pueden
  pasar flechas/virotes especiales, se disparan desde ahí y se ve en Equipo y en la Botonera como «Carcaj incluido (N / 5)». Con un carcaj de verdad
  puesto, vale ese (su capacidad, como hoy; el `carcajExtra` de una ballesta sigue sumando como hoy). Decidir lo más simple para guardar las flechas
  (que no se pierdan al equipar un carcaj de verdad, al sacarlo o al desequipar el arco: pasan al carcaj nuevo o vuelven a la mochila, avisando).
  Solo personajes (los creeps llevan su munición aparte). Dudas → `preguntas-abiertas.md`.
  *Resultado:* con un arco o una ballesta equipados y sin carcaj puesto, el personaje tiene un «Carcaj incluido» de 5 lugares (no pesa, no ocupa el
  lugar de Carcaj ni la mochila): se ve en Equipo (ficha y 🛡 del mapa) como «🏹 Carcaj incluido · N / 5», y «¿Qué flecha?» dice «N en el carcaj
  incluido». Con un carcaj de verdad puesto vale ese: al ponérselo, las flechas pasan solas (las que no entran, a la mochila) y avisa; al sacar el arco
  sin carcaj, vuelven a la mochila y avisa. Agregado del dueño el mismo día («cargar y descargar fácilmente»): cada clase de flecha con su botón
  «→ Carcaj (N)» / «→ Mochila (N)» y, con más de una, «Cargar todo lo que entre» / «Vaciar a la mochila» (mismos costos de siempre). Probado en
  «Claude · pruebas 2» con Blanco J1 (Jugador 1) y un Arco corto prestado: cargó 3 Flechas de fuego, disparó una (3 → 2, +1 No2), cargó virotes hasta
  llenar, se puso el Carcaj de cuero (pasaron las 5), vació, y al sacar el arco volvieron a la mochila. 2 pruebas automáticas nuevas (881 en verde).
  Detalles elegidos mientras tanto: P250. Capturas en `cola15/`.
- **✅ hecho (2026-11-20) — 😇☥ Pacto activo y Ankh en el cinturón: el jugador elige cuál usar** (dueño, 2026-11-20: «quisiera asegurarme de que si un jugador
  tiene un pacto activo y un ankh en el cinturón, al jugador le debe aparecer la opción de qué usar»). Hoy NO pregunta: `FichaAcciones.revisarAnkh`
  (comun/ficha-acciones.js) usa solo, en orden fijo, la Llama de Fénix, después el Pacto y recién después el Ankh. Cambio: cuando la vida llega a 0 y
  hay más de una forma de volver (Pacto activo y Ankh de Reencarnación en el cinturón; también la Llama de Fénix si la tiene), al jugador le aparece
  «¿Con qué volvés?» con cada opción y lo que hace (el Pacto: revive con un cuarto, se gasta hasta que la historia dé otro; el Ankh: revive con un
  cuarto, se gasta uno; la Llama: toda la vida y el SP), y se usa solo la que elige. Con una sola, automática como hoy. Si quien resuelve no es el
  jugador (el GM con el control, o el jugador no está), el GM elige por él. Que no quede colgado: mientras no elige, el personaje está caído. Probar en
  el mapa con Jugador 1 (las dos elecciones) y con el GM manejándolo.
  *Resultado:* con más de una forma de volver (Pacto, Ankh en el cinturón, Llama de Fénix) el personaje ya no revive solo: queda caído y a quien lo
  maneja le sale «☥ ¿Con qué volvés?» con cada opción y lo que hace; se usa solo la elegida y las otras quedan. Si cierra el cartel sigue caído y lo
  reabre con el botón «☥ ¿Con qué volvés? Elegí» de la pantalla roja o el ☥ de su token; si recarga, el cartel vuelve a salir. Con el GM en 🎮 control le
  pregunta al GM (no al jugador), y si el jugador no está el GM elige por él con el ☥ del token. Con una sola forma, automático como siempre. Igual en la
  ficha suelta. Probado en «Claude · pruebas 2» (Blanco J1 contra un golpe de Blanco creep en un duelo): Jugador 1 eligió el Ankh (quedó el Pacto), después
  el Pacto (quedó el Ankh, cerrando y recargando antes), el GM con el control, el GM sin el jugador, y con solo el Pacto (automático). 884 pruebas en
  verde. Lo que quedó elegido «mientras tanto»: P251. Capturas en `cola16/`.
- **✅ hecho (2026-11-20) — 🐝 Pasiva nueva «Táctica de enjambre»** (dueño, 2026-11-20: «sumá una pasiva más: táctica de enjambre. tenés +1 a la pdg por cada
  aliado adyacente. cuesta 2 puntos de job»). En `comun/pasivas.js` (PASIVAS_BASE, jobCosto 2), para personajes, creeps e invocaciones. +1 a la
  Probabilidad de Golpe por cada aliado pegado a QUIEN ATACA (a 1 casilla de él), contado en el momento del ataque. Depende de la posición: lo suma el
  mapa al atacar (mirar cómo lo hace la Patota, vtt-hexgrid/js/65, y el Guardián, js/10: «aliado» = del mismo bando, con ficha, en el mapa, ni caído
  ni bajo tierra; quien ataca no se cuenta), con su línea en la tirada/el duelo («Táctica de enjambre +2: 2 aliados al lado») y un estado o indicador
  derivado a la vista mientras tenga aliados pegados, si sale natural. Fuera del mapa (ficha suelta) no suma: aclararlo en la descripción.
  Dudas de alcance (¿también la PdG especial?, ¿tope?) → como lo dijo el dueño: la PdG, sin tope; lo demás a `preguntas-abiertas.md`.
  *Resultado:* la pasiva está en la lista (2 puntos de job), para personajes, creeps e invocaciones. Al atacar con el arma en el mapa, cuenta los
  aliados pegados a quien ataca y suma +1 PdG por cada uno, sin tope; se ve en el cuadro del duelo («🐝 Táctica de enjambre +2: 2 aliados al lado») y
  en la tirada («+2 enjambre»). Vale también para el contraataque y el de oportunidad (nacen en el mismo lugar). Fuera del mapa no suma (lo dice la
  descripción). Sin indicador sobre el token. Probado en «Claude · pruebas 2»: creep con 0, 1 y 2 aliados; personaje de Jugador 1 con 2; invocación
  con 1. Prueba automática nueva (879 en verde). Alcance mientras tanto (solo PdG común y ataques con arma): P249. Capturas en `cola14/`.
- **✅ hecho (2026-11-20) — 🌀 Un creep que se va por un Town portal cuenta como «Escapó» al finalizar el combate** (dueño, 2026-11-20, jugando El origen: «un
  creep escapó con un portal, y ahora en la simulación no aparece como que escapó, ni lo contabiliza para la experiencia»). Causa: al pisar el Town
  portal el token se borra del mapa (js/84, `townPortalRevisar` desde moverToken js/07) y el fin del combate solo cuenta los creeps con token en el mapa
  publicado (`CombateFin.creepsEnMapa`, comun/combate-fin.js). Arreglo: cuando un creep se va por el portal durante un combate, que quede anotado (en el
  creep o en el combate en curso) y que el reporte lo sume como «Escapó» (el 20 % de su XP si «contar a los que escaparon» está tildado; sin oro ni
  ítems), igual en Simular y en Avanzar. Probar en «Claude · pruebas 2»: un creep vivo pisa un Town portal en combate → Finalizar → aparece «Escapó».
  *Resultado:* si el mapa está en combate, al entrar un creep por el portal la pantalla del GM lo anota en una lista de la partida (`gm/escapados`, solo
  el GM: no hacen falta reglas nuevas); el fin del combate lo suma y lo muestra «Escapó 🌀» con sus reglas de siempre (20 % de la XP si está tildado
  contar a los que escaparon; sin oro ni ítems), en Simular y en Avanzar. La lista se vacía al publicar las recompensas y con «↺ Reiniciar combate»; el
  Ctrl+Z de la entrada al portal lo saca. Probado en «Claude · pruebas 2» con GM y Jugador 1 (Blanco creep caído, Protector 2 vivo por el portal):
  Simular y Avanzar dieron «Escapó 🌀 +19 XP», publicar vació la lista y el combate siguiente ya no lo mostró. Partida restaurada. 877 pruebas en verde.
- **✅ hecho (2026-11-20) — 🔨 Pasiva nueva «Maestría en armas pesadas»** (dueño, 2026-11-20: «quiero sumar una habilidad pasiva para jugadores (y creeps):
  Maestría en armas pesadas. da +2 a pdg en armas de tipo 10, y además da +1 al parry con ese tipo de armas»). En `comun/pasivas.js` (PASIVAS_BASE,
  la ofrecen la ficha y los creeps). El +2 al PdG con Tipo 10 ya existe como stat (`pdgt10`, «PdG con contundentes», lo suma
  `Combatiente.pdgExtraArma`). El +1 al Parry solo con un arma de Tipo 10 NO existe: sumar un stat `parryt10` (y, si sale natural, `parryt4/6/8`) que
  se sume al Parry cuando se para con un arma de ese Tipo (no con escudo), en personajes (FichaCombate.statParaArma / el Parry de la Botonera y del
  duelo), creeps (CreepCalculo) e invocaciones, con su 🔍 («Maestría en armas pesadas +1»). Job: 1 (propuesto por Claude, a confirmar con el dueño).
  Prueba automática y probar en el mapa: un personaje y un creep con un arma de Tipo 10 (y otra de otro Tipo para ver que ahí no suma).
  *Resultado:* en `comun/pasivas.js`, Job 1 (confirmado por el dueño): pdgt10 +2 y el stat nuevo `parryt10` +1 («Parry con contundentes»), que se suma al
  Parry solo al parar con un arma de Tipo 10 (no con escudo ni otra arma), en personajes, creeps e invocaciones (`Combatiente.parryExtraArma`), con su línea
  en la 🔍 de Parry y de Atacar y en la ficha lite. Probado en «Claude · pruebas 2» (GM + Jugador 1): Blanco J1 con Cachiporra y Cuchillo (Atacar 1d8 / 1d6,
  Parry 1d6+1 / 1d6) y el Blanco creep con Cachiporra (Atacar 1d8+1, Parry 1d8; con el escudo, 1d6+1) y con su hacha Tipo 8 (sin nada de más); también en
  el «Elegí cómo te defendés» de un duelo real. Lo prestado, sacado. 878 pruebas en verde. Abierta: P248 (las maestrías de otras familias).
- **✅ hecho (2026-11-20) — 🔮 «Finalizar combate»: Avanzar o Simular** (dueño, 2026-11-20: «me gustaría poder hacer esa simulación que al poner finalizar combate
  como GM tenga la opción de avanzar o de simulación»). Al tocar «Finalizar combate», el GM elige: **Avanzar** (lo de siempre: reporte, publicar
  recompensas, botín) o **Simular**: la misma ventana «Batalla terminada» con la XP de cada personaje, el oro y el botín (despojos y drop al azar, con
  «otra tirada»), pero **sin escribir nada** (ni recompensas, ni botín, ni Mesa, ni marcar creeps) y sin cerrar el combate; con un cartel bien claro
  «Simulación: no se guarda nada» y un botón para pasar a Avanzar. Usar `comun/combate-fin.js` (sus funciones de cálculo; nada de lo que publica).
  Probar en «Claude · pruebas 2» y verificar que la simulación no dejó nada escrito.
  *Resultado:* al tocar «🏁 Finalizar combate» (mapa del GM y GM Tools) sale «¿Qué querés hacer con el combate?» con **▶ Avanzar** (lo de siempre) y
  **🔮 Simular**: la misma ventana «Batalla terminada», paso a paso, con un cartel violeta arriba «🔮 Simulación: no se guarda nada» y el botón
  **▶ Pasar a Avanzar** (sigue con lo ajustado y recién ahí aparece 📢 Publicar); en simulación no hay Publicar y, por las dudas, publicar se niega
  (`rep.simulacion` en `comun/combate-fin.js`). Tildar, destildar, 🎲 otro consumible y sacar a alguien del reparto quedan en memoria (el reparto no pasa
  por `fueraCambiar`; `darConsumiblesAlAzar` no lo llama esta ventana). Probado en «Claude · pruebas 2» con GM y Jugador 1 (un mapa chico con el Blanco
  creep caído y el Protector 2 en pie): leída la partida antes y después de simular (recompensas, botín, combate, Mesa, historiales, momentos, creeps,
  fichas, `gm/personajes`, ajustes): **nada cambió**; lo mismo desde GM Tools. Después, «Pasar a Avanzar» → Publicar → Jugador 1 vio el botín → Cerrar
  botín: todo como siempre. Partida restaurada. 876 pruebas en verde.
- **✅ hecho (2026-11-19) — 📣 El daño fijo de una zona (sin dados) se aplica directo, pero con aviso al afectado** (dueño, 2026-11-19, P245 ✅: «igual tiene que
  comunicarse, sobre todo la persona afectada. Si te entra un daño directo, te tiene que aparecer una notificación que diga, te ingresó tanto de daño
  por tal razón»). En las zonas con cartel cuyo daño es un número fijo (lo dejó así el #9, `vtt-hexgrid/js/08`): al afectado (quien lo maneja: su
  jugador, o el GM para un creep) le aparece el aviso «Te entraron N de daño por <nombre de la zona>» (con la cuenta si la Defensa frenó algo), y queda
  en la Mesa y la Crónica. Revisar de paso si hay otros daños fijos o directos que entren sin aviso al afectado (anotarlos en el resultado, sin
  cambiarlos todos sin preguntar). Probar en el mapa con una zona del GM de daño fijo sobre un personaje de Jugador 1.
  *Resultado:* lo que el cartel de la zona aplica solo (el número fijo, «la diferencia» sola o el daño de un token oculto) ahora se avisa a quien maneja
  al que lo recibe: si lo resolvió su propia pantalla, en el mismo cartel de la zona, un recuadro rojo «💔 −3 · Te entraron 3 de daño por Brasas del GM
  (4 − Defensa 1 = 3)»; si lo resolvió otra (el GM con 🎮 el control del personaje), al jugador le sale al centro el Aviso con lo mismo y «Entendido».
  A un creep, al GM: «A Blanco creep le entraron 3…». Queda en la Mesa («💔 Blanco J1 · Brasas del GM: le entraron 3 de daño (4 − Defensa 1 = 3)») y en
  la Crónica (`zonaDanoCuenta` / `zonaDanoAvisar`, `vtt-hexgrid/js/08`). Probado en «Claude · pruebas 2» con GM y Jugador 1: zona fija del GM sobre
  Blanco J1 (la resolvió Jugador 1), lo mismo con el GM con el control, y sobre el Blanco creep. Otros daños directos sin aviso al afectado: P246 (sin
  tocar). 874 pruebas en verde.
- **✅ hecho (2026-11-19) — 📣 El mismo aviso al afectado para los otros daños directos** (dueño, 2026-11-19, P246 ✅: «ponele a todos el mismo aviso»). Los seis
  que encontró la tarea del daño fijo de las zonas (ver P246 en `preguntas-abiertas.md`): 🔥 Terreno incendiado (al entrar y en cada Mantenimiento),
  ⛈ Maldición tormentosa (al moverse), 🦵 Tendón cortado (al caminar sangrando), 🛡 Miti-Miti / Escudo humano (lo que se lleva quien protege), ⚡ los
  saltos del Relámpago en cadena, y 🪞🔮 el Espejito y el Orbe salvaje con 1 (le pegan a quien atacó). Mismo aviso que el del daño fijo de una zona
  (`vtt-hexgrid/js/08`): al afectado (su jugador, o el GM para un creep) «Te entraron N de daño por <qué>» con la cuenta, y la línea en la Mesa y la
  Crónica. Reusar esa misma función, no armar otra. Probar en el mapa los que se puedan.
  *Resultado:* una sola función para todos (`danoDirectoAvisar`, la del daño fijo de las zonas, js/08): a quien maneja al afectado, el Aviso al centro
  con la cuenta y «Entendido» (al GM en tercera persona para un creep), la línea en la Mesa y la Crónica. Si llegan dos avisos juntos, el segundo espera
  al primero (también el reporte del rayo). Probado en «Claude · pruebas 2» con GM y Jugador 1: 🔥 al entrar Blanco J1 («Te entraron 3 de daño de fuego
  por el Terreno incendiado (directo a la vida)») y el Blanco creep (al GM), y en el Mantenimiento los dos; ⛈ Blanco J1 al caminar 2 casillas
  Atormentado; 🦵 el Blanco creep caminando 2 con el tendón cortado y sangrando; 🛡 el Escudo humano del Protector 3 (−3) y 🪞 el Espejito del Blanco
  creep (−1 a Blanco J1) en un golpe de varita; ⚡ el salto por el agua al Blanco creep. **Sin probar en el mapa**: el Orbe salvaje con 1 (el d6 sale al
  azar), anotado en `pruebas-en-el-mapa.md`. Los saltos de una varita o del Relámpago van cada uno en su cuadro del duelo (ya se veían). 874 pruebas en verde.
- **✅ hecho (2026-11-19) — 🛡 Cargar el Protector (S4) niveles 2 a 5 y verlos en el mapa** (dueño, 2026-11-19: los cuatro aprobados, «va»). Cargar en
  `comun/creeps-esenciales.js` tal como están en `docs/creeps-humanoides.md` (sección S4: atributos, equipo, habilidades, pasivas, modo SP), con su prueba
  de números en `comun/pruebas.html`, y cambiar sus «Falta cargarlo» por «Cargado». En el mapa ver: Coraza de púas (Espinas a un aliado), Velo espejado
  (Espejo), el Guardián +1 del Escudo de la guardia a un aliado al lado, Purificar como Flash en turno ajeno (4 SP), y Tirar la bronca (Res.Mt contra su
  Ef.Esp, Provocados por el aliado).
  *Resultado:* cargados los cuatro (`const S4` en `comun/creeps-esenciales.js`) con su prueba de números: todos coinciden con el diseño (vida, No2, SP y
  lo que recupera, Def, Def.Esp, PdG.Esp, Ef.Esp, Eva, Parry, Bloqueo, Ini, Mov, Rango, Percepción, resistencias, Guardián). En «Claude · pruebas 2» con
  GM y Jugador 1: la Coraza de púas le devolvió 3 a Blanco J1 al pegarle al Blanco creep, y en ese golpe el Guardián del Protector 3 restó 1; el Velo
  espejado devolvió 2 de una varita; Purificar en el turno de Blanco J1 costó 4 SP, sacó Rengo y curó 5; Tirar la bronca dejó a Blanco J1 Provocado por
  el Blanco creep, con su aviso al empezar el turno. **Arreglado**: la línea del duelo de Purificar decía «Quedó con Purga, Curación» (ahora «Le sacó
  Rengo. Lo curó +5 HP»). 874 pruebas en verde.
- **✅ hecho (2026-11-19) — 📺 El Parpadeo marca las casillas a las que puede saltar** (dueño, 2026-11-19, en la compu, después de probarlo: «me gusta como
  funciona, sólo le agregaría un detalle. cuando apretás "ejecutar", te debería marcar el area de casilleros disponibles para el efecto»). Al ejecutar
  un blink (todo lo que pasa por `blinkDeHabilidad`, js/13: el Parpadeo de los creeps, la Varita del blink, el blink de una habilidad de personaje o de
  invocación, ¡Al frente!), mientras se elige el destino se pintan las casillas válidas (libres y a su alcance), como el Salto (`saltoCasillaDibujar`,
  js/105: reusar ese dibujo, no armar otro). Probar en el mapa con el Parpadeo de un creep y con la Varita del blink de un personaje.
  *Resultado:* al llegar a «¿adónde salta?», quedan pintadas (con el dibujo del Salto, todas en celeste fuerte) las casillas libres a su alcance; con
  ¡Al frente!, solo las pegadas a un rival. Se borran al saltar o al cancelar (Esc). Solo las ve quien elige; un token que esa pantalla no ve (oculto,
  en la niebla) no se descuenta, para no delatarlo (si se hace clic ahí, «Esa casilla no está libre»). Probado en «Claude · pruebas 2»: el Parpadeo del
  Arcano 4 (31 casillas; clic en una ocupada → «no está libre» y siguen marcadas; Esc → se borran y se le devolvieron los 4 SP; después saltó a 3), y la
  Varita del blink de Blanco J1 desde Jugador 1 (a sí mismo, 30 casillas, saltó; a Blanco J1 b, marcadas alrededor de él). 874 pruebas en verde.
- **✅ hecho (2026-11-19) — 😇 Quitar el Pacto desde el menú del token** (dueño, 2026-11-19, en la compu, P244 ✅: «renovarlo desde el token como gm me gustó cómo
  quedó. Técnicamente también debería poderse quitar. Desde el mismo lugar no estaría mal»). En el menú «⋯» del token de un personaje, con el Pacto
  **activo**, un botón para quitarlo (con el Pacto gastado sigue el 😇 de renovar). Lo pueden usar los mismos que renovarlo (el GM y el jugador dueño),
  pide confirmar, deja la línea en la Mesa («😇 El GM le quitó el Pacto a Fulano» / «Fulano dejó su Pacto») y al jugador le avisa. Probar en el mapa.
  *Resultado:* en el «⋯» del token de un personaje con el Pacto activo aparece 🕊 «Quitar el Pacto» (con el Pacto gastado sigue el 😇 de renovar, nunca
  los dos). Pide confirmar («¿Le quitás el Pacto a Blanco J1? Sin el Pacto, si su vida llega a 0 no revive solo…»; el jugador: «¿Dejás el Pacto…?»),
  deja la línea en la Mesa («😇 El GM le quitó el Pacto a Blanco J1» / «😇 Blanco J1 dejó su Pacto») y a Jugador 1 le sale «🕊 Sin el Pacto · El GM te
  quitó el Pacto: si tu vida llega a 0, no revivís solo» (`pactoQuitar`, `vtt-hexgrid/js/83`). Probado en «Claude · pruebas 2» con GM y Jugador 1: el GM
  renovó y quitó, Jugador 1 renovó y dejó el suyo, y Cancelar no cambia nada. Blanco J1 quedó sin Pacto, como estaba. 875 pruebas en verde.
- **✅ hecho (2026-11-19) — 👁 Cargar el D4 Control mental y ceguera niveles 2 a 5 y verlos en el mapa** (dueño, 2026-11-19: los cuatro aprobados, «va»). Cargar
  en `comun/creeps-esenciales.js` tal como están en `docs/creeps-humanoides.md` (sección D4), con su prueba de números en `comun/pruebas.html`, y cambiar
  sus «Falta cargarlo» por «Cargado». En el mapa ver: Confusión (PdG.Esp contra Res.Mt, el 1d4 al actuar), el combo Punzada mental → Confusión con la
  Res.Mt bajada, la Varita del eclipse (25 % de Ceguera), el Grito espeluznante (onda de 3, Pánico), el Tótem de silencio (los rivales a 3 sin
  habilidades de SP; romperlo), el Polen somnífero (Sueño; se despierta con daño o si lo sacuden) y el Espejo del Poncho de espejitos.
  *Resultado:* cargados los cuatro (`const D4` en `comun/creeps-esenciales.js`; el Grito con `Combatiente.GRITO_ESPELUZNANTE.nombre`) con su prueba de
  números: **todos coinciden con el diseño** (vida, No2, SP y lo que recupera, Def, Def.Esp, PdG.Esp, Ef.Esp, Eva, Parry, Ini, Mov, Rango, Percepción,
  Res.CC / Res.Esp / Res.Mt y los costos). En «Claude · pruebas 2» con GM y Jugador 1: Confusión (PdG.Esp contra Res.Mt) dejó a Blanco J1 Confundido y en
  su turno, al moverse, «Estás confundido: tirá antes» → 1d4 = 1, decide el GM; Punzada mental (−5, Mente abierta) y después Confusión: su Res.Mt bajó de
  1d8 a 1d6; la Varita del eclipse a la segunda le dejó Ceguera (salió 4 en el d4); el Grito espeluznante dejó con Pánico a Blanco J1 b y a la Abeja de
  prueba; el Tótem de silencio (40 de vida a nivel 4) frenó «Arma elemental» de Blanco J1 («Usarla igual / Cancelar») y se rompió de un cuchillazo («Rompieron
  … se termina el silencio»; se le bajó la vida a 6 antes, para no pegarle cuatro veces); el Polen somnífero lo durmió y lo despertaron el sacudón de
  Blanco J1 b (1 No2) y, otra vez, la Punzada mental; el Espejo del Poncho le devolvió 1 a Blanco J1 de una varita de chispa. **Arreglado**: el tótem recién
  clavado le daba a Blanco J1 b «👂 Pasos a tu espalda» (un objeto no camina; duda chica en P247). 875 pruebas en verde.
- **✅ hecho (2026-11-19) — 🔮 El d6 del Orbe salvaje, a la vista y con «Elegir manualmente»** (dueño, 2026-11-19: «la solución sería que esta tirada no fuera
  automática»). Hoy el d6 se tira por atrás junto con el daño (`talSalvajeRodar`, vtt-hexgrid/js/53, desde el gancho `orbeSalvaje` de comun/duelo.js) y
  el «Elegir manualmente» del daño no lo toca. Que sea su propio paso en el cuadro del duelo, como las otras chances (`chanceDuelo` de js/78): después
  de tirar el daño, si quien atacó lleva el Orbe (común o domado), «🔮 Orbe salvaje · 🎲 Tirar 1d6» para quien maneja al atacante (el GM por un creep o
  por quien no está), con su «✍ Elegir manualmente», el dado rodando y el resultado (6: ×2, el domado ×3; 1: le entra también a quien atacó; 2–5:
  nada); recién ahí se aplica el daño. Probarlo en el mapa eligiendo a mano el 1 y el 6, con el común y con el domado (el aviso del 1 ya existe).
  *Resultado:* al tirar el daño especial, en el paso Daño del mismo cuadro aparece el recuadro «🔮 Orbe salvaje» (qué hace cada número) y el botón
  violeta «🔮 Orbe salvaje · 🎲 Tirar 1d6» para quien maneja al atacante (al GM, «por Blanco J1»; con un creep, solo el GM), con «✍ Elegir manualmente»
  (un número del 1 al 6: el dado rueda igual y cae ahí). El d6 rueda en todas las pantallas, queda en la Mesa, y recién después sale la cuenta y
  «💔 Aplicar el daño» («🔮 Orbe salvaje ×2: 6 → 12»). Mismo camino que el daño de elemento pendiente (`comun/duelo.js`, `tirarSalvaje`). Probado en
  «Claude · pruebas 2» con GM y Jugador 1, a mano, con la Varita arcana: Blanco J1 con el común (6: 6 → 12; 1: 5 al creep y «Te entraron 5…» a Blanco
  J1) y el domado (6: 6 → 18; 1: lo mismo), y el Blanco creep (tira el GM) con el común (1: «A Blanco creep le entró 1…»; 6: 1 → 2) y el domado (6: 5 → 15;
  1). Orbes y varita devueltos. 875 pruebas en verde.
- **✅ hecho (2026-11-19) — 🎲 El daño de las zonas sin tirada de quien la creó lo tira el dueño de quien la creó** (dueño, 2026-11-19, bloque 4 de
  `auditoria-tiradas.md`, #9: «prefiero que lo tire el propietario de quien creó la zona»). Hoy, en el cartel de las zonas sin tirada de quien la creó
  (las del GM, de trampas con número fijo, el hielo por pasos, la que solo se «Aplica»), si el que entra no resiste, el dado del daño sale solo. Que lo
  tire, con su botón y los dados a la vista, quien maneja a quien creó la zona: el GM si la creó él, un creep o una trampa del GM; el jugador (o quien
  tenga 🎮 el control) si la creó su personaje o la trampa de su personaje. Si no está conectado, el GM puede tirar por él (como en el resto de las
  tiradas). Probar en el mapa con una zona del GM y con una de un personaje.
  *Resultado:* si el que entra no resiste (o toca «Aplicar»), el daño se abre en el cuadro del duelo de siempre (`danoDuelo`): «🎲 Tirar el daño ·
  1d6» le sale a quien maneja a quien creó la zona (el GM por las suyas, sus creeps y sus trampas; el jugador, o quien tenga 🎮 el control, por su
  personaje o su trampa), con los dados 3D en todas las pantallas; el GM puede «Tirar a mano» por el ausente, y el que lo recibe toca «💔 Aplicar el
  daño» con la cuenta a la vista. El cartel de la zona vuelve con «4 de daño de fuego (lo tiró GM; entraron 3)» (`zonaDanoQuien`, `vtt-hexgrid/js/08`).
  Se mantiene la Suela gruesa (ahora también en el duelo). Probado en «Claude · pruebas 2» con GM y Jugador 1: una zona del GM sobre Blanco J1 (tiró el
  GM) y una de Blanco J1 sobre el Blanco creep (tiró Jugador 1). Videos del dado rodando. Casos raros en P245. 874 pruebas en verde.
- **✅ hecho (2026-11-19) — 🎲 La chance del estado de una zona, a la vista** (dueño, 2026-11-19, bloque 4 de `auditoria-tiradas.md`, #19: «aunque se
  tire sola, debe aparecer la instancia de chance de que salga, se debe ver el dado rodando y el resultado, en el menú que sea»). *Resultado:* sigue saliendo
  sola, pero ahora en el cartel de la zona: «Chance de que entre Veneno · 50 %: sale con 4, 5 o 6 en 1d6», «El dado: rodando…» mientras ruedan los dados
  3D (en todas las pantallas, por la Mesa), y cuando quedan quietos «Salió 4 → ¡Entra Veneno!» o «No entra» (`zonaChanceAVista`, `vtt-hexgrid/js/08`). La
  Crónica de los demás lo cuenta («Veneno 50 %: salió 1 → no entra»). El daño de esas zonas no se tocó (#9, espera respuesta). Probado en «Claude · pruebas
  2» con una zona del GM (Veneno 50 %) y Blanco J1 entrando: salió y no salió. Video para el dueño. 873 pruebas en verde.
- **✅ hecho (2026-11-19) — 😇 Renovar el Pacto desde el mapa** (dueño, 2026-11-19: «me gustaría que el jugador también pueda reactivar su pacto desde el
  mismo botón del mapa»). *Resultado:* (1) en el menú del token de un personaje (el ⋯), con el Pacto gastado, un 😇 «Renovar el Pacto» para el GM y para el
  jugador dueño: pide confirmar, marca el Pacto en su ficha, deja la línea en la Mesa («😇 El GM le renovó el Pacto a Blanco J1» / «😇 Blanco J1 renovó su
  Pacto») y al jugador le sale al centro «Un nuevo Pacto: Una entidad espiritual te brindó un nuevo Pacto…» (`pactoRenovar`, `vtt-hexgrid/js/83-pacto.js`).
  (2) En la ficha, pasar «😇 Pacto» de No a Sí abre «El Pacto lo renueva el GM cuando la historia lo da. ¿Lo cambiás igual?»; Cancelar lo deja en No, «Sí,
  cambiarlo» lo activa con la misma línea en la Mesa (`pactoCambioAMano`, `ficha-personaje/js/06`). Gastarlo sigue automático. Los textos, en
  `Combatiente` (`pactoRenovadoTxt`, `PACTO_AVISO`, `PACTO_A_MANO`). Probado en «Claude · pruebas 2» con GM y Jugador 1 (las dos renovaciones desde el
  mapa y el cartel de la ficha). Dudas chicas en P244. 874 pruebas en verde.
- **✅ hecho (2026-11-19) — 🪧 Andanada arcana: el cartel «¿a quién va el siguiente misil?» queda tapado** (dueño, 2026-11-19: «habría que
  corregirlo»). *Resultado:* el cartel ahora espera a que el cuadro del misil anterior se cierre (solo a los 10 s, con «Listo, cerrar» o
  minimizándolo) y recién ahí sale, con el mapa a la vista (`misilSiguiente`, `vtt-hexgrid/js/13-tokens-portal-duelo.js`; vale también para las
  Varitas de misiles). Probado en «Claude · pruebas 2» con el Arcano 4: tres misiles (dos a Blanco J1, uno al Blanco creep), los carteles «misil 2 de
  3» y «misil 3 de 3» salieron limpios. 873 pruebas en verde.
- **✅ hecho (2026-11-19) — 🦶 Intercambio arcano contra un rival Inamovible: el recordatorio** (dueño, 2026-11-19, P243 ✅: «con un rival debe
  aparecer el recordatorio de que el rival es inamovible (no debería poder moverlo)»). *Resultado:* **ya cumplía, sin cambios de código.** Arcano 5 →
  Blanco J1 (Botas de estibador): ganó el PdG.Esp (3 contra la Res.Esp 1, a mano) y a Jugador 1 le salió el cuadro «Inamovible: Intercambio arcano:
  Arcano 5 y Blanco J1» con «Inamovible 33 % · funciona con 5–6 · 🎲 Tirar el efecto (1d6)». Con el Inamovible que aguanta (✍ «Funcionó»): «¡Inamovible!
  No lo mueven» y «Blanco J1 es Inamovible (33 %): no se mueve nadie» en la Mesa y la Crónica; los dos quedaron en su casilla. Con un 1 (prueba del
  2026-11-19) los cambió. Con un aliado no se tira (como antes). Para mirar (no es de esta tarea): el cartel verde grande del cuadro dice «no hay nada
  que resistir: se aplica» antes de tirar la chance, y puede confundir.
- **✅ hecho (2026-11-19) — 📺 Animación del Intercambio arcano** (dueño, 2026-11-19: «me gustaría la animación en ambos tokens de old time tv turn
  on/off»). *Resultado:* los dos tokens se apagan como un televisor viejo y se prenden cada uno en la casilla del otro, a la vez y en todas las pantallas
  (un solo momento con los dos: `blinkTvPublicarVarios`, `vtt-hexgrid/js/111-parpadeo-tv.js`; lo usa `cambiarLugarResuelto` de js/107 solo para el
  Intercambio: «Cambiar de lugar» sigue con su cruce en arco). Sin estela (no caminan); si el cuadro del duelo está abierto, se repliega mientras dura y
  vuelve. Probado en «Claude · pruebas 2» (GM + Jugador 1): a un aliado (el Blanco creep) y a un rival (Blanco J1 b). Video para el dueño. 873 pruebas
  en verde.
- **✅ hecho (2026-11-19) — ✨ Animación de la Lanza arcana** (dueño, 2026-11-19: «me gusta así»). *Resultado:* `vtt-hexgrid/js/120-lanza-fx.js`, en todas
  las pantallas: la carga (brillo violeta que crece en el Arcano, medio segundo), la lanza de luz que recorre la línea hasta el final del alcance con su
  estela que se apaga, y un estallido de chispas violetas en cada token que atraviesa (sin frenarse); la cascada de duelos arranca cuando ya se vio. Al
  que no la esquivó, un destello blanco de un segundo (Deslumbrado; si el cuadro del duelo está abierto, se aparta mientras dura); al que la esquivó,
  nada. Probado en «Claude · pruebas 2» con el Arcano 2 y en la línea Blanco J1, el Blanco creep (su aliado) y Blanco J1 b: los dos primeros no la
  esquivaron (destello y Deslumbrado); Blanco J1 b ganó la Evasión, se corrió de la línea y no tuvo destello. Video para el dueño. 873 pruebas en verde.
- **✅ hecho (2026-11-18) — 🏹✨ Lo que quedó sin ver en el mapa del Hunter (R4 nv2–5) y el Arcano (M4 nv2–3)** («Claude · pruebas 2», mapa
  «Prueba · R4 M4», GM + Jugador 1; Jugador 1 tiene ahora un segundo personaje, «Blanco J1 b», para tener dos rivales):
  - [x] ✨ Lanza arcana atravesando a varios: Arcano 2 en línea recta con Blanco J1, el Blanco creep (su aliado) y Blanco J1 b: un solo PdG.Esp y un
    solo daño (8, «el mismo para todos»), los tres tiraron Evasión, el aliado también entró, y los tres quedaron Deslumbrados.
  - [x] 🏹 Abanico (Hunter 5) con el Hunter 4 (aliado) adentro del cono y dos rivales: el área tomó solo a Blanco J1 y Blanco J1 b (el aliado, nada);
    un PdG para los dos (1d6+1d8+1) y el mismo daño (11).
  - [x] 📏 Largo alcance arcano: la Lanza del Arcano 2 llegó a Blanco J1 b a 6 casillas (sin la pasiva, el Rango es 5).
  - [x] 🎯 Puntería: el PdG del Hunter 4 es 14 con Destreza 13 (el Hunter 3, sin la pasiva, 12 con Destreza 12). **Arreglado de paso:** la 🔍 decía
    «Sin modificadores» (la cuenta sí la sumaba); ahora dice «Puntería (pasiva · PdG) +1» (`CreepCalculo.aportesMod` suma las pasivas).
- **✅ hecho (2026-11-18) — 🏹✨ Hunter (R4) niveles 2 a 5 y Arcano (M4) niveles 2 y 3, cargados y vistos en el mapa** («Claude · pruebas 2», mapa
  «Prueba · R4 M4», GM + Jugador 1 con clics en las dos pantallas). 871 pruebas en verde.
  - [x] Tiro que derriba (Hunter 2): pegó, «Empujón» 1 casilla y Sentado en el personaje.
  - [x] Mina del cazador (Hunter 3): el aviso «trampa a la vista de un rival» si la pone en su cono; Jugador 1 pisó el centro: 2d6+2 = 9 directo a
    la vida y Res.CC 2 contra 12 (la Destreza del Hunter 3) → Pajaritos 2 turnos.
  - [x] Cebo (Hunter 4): «Algo brilla…»; Res.Mt contra 13 (su Destreza), perdió, caminó 2 hacia el brillo y lo dio vuelta («puto el que lee»).
  - [x] Abanico (Hunter 5, mirando al personaje): PdG 1d6+1d8+1 contra la Evasión, el daño de su arma (2d4 + 4).
  - [x] Percepción aumentada (Hunter 2): el personaje, en Sigilo, se acercó por la espalda y el GM recibió «Hunter 2 tiene la sensación de que lo
    observan… Tirá la Percepción» (sin la pasiva, la espalda es punto ciego).
  - [x] Lanza arcana (Arcano 2): la línea hasta el personaje, PdG.Esp contra Evasión, 3d6 arcano y Deslumbrado 2 turnos.
  - [x] Portal trampa (Arcano 3): Jugador 1 no lo veía; al pisarlo, Res.Esp 8 contra 16 (su Ef.Esp) → «Atravesar el portal», llegó a la casilla
    marcada (4 más allá) y Expuesto 1 turno.

- **✅ hecho (2026-11-18) — 🔀 Intercambio arcano programado y el Arcano niveles 4 y 5 cargados** (dueño, 2026-11-18: «me gusta esta. habría que
  programarla»). *Resultado:* la habilidad está en `comun/skills-creep-base.js` (Mago, auditada): a cualquiera en su Rango; a un aliado le entra directo
  (como la Mala sombra), a un rival su PdG.Esp contra la Res.Esp; si entra, el mapa del GM los cambia de lugar con el mismo mecanismo y la misma
  animación que «Cambiar de lugar» (sin ataques de oportunidad). 5 SP fijos y 2 No2, o cooldown 3. M4 nv4 y nv5 cargados como en `creeps-humanoides.md`
  (los números del diseño, en la prueba automática). Probado en «Claude · pruebas 2» (GM + Jugador 1): a un aliado (el Blanco creep) cambiaron de lugar
  sin tirada; a Blanco J1, 8 contra 5 → cambiaron; con la Res.Esp de J1 en 30 (✍ Elegir manualmente) → «lo resistió» y no se movió nadie. 872 pruebas
  en verde. **Duda anotada** (P243): un aliado Inamovible no tira su chance (sí un rival, como en Cambiar de lugar).
- **✅ hecho (2026-11-18) — ✨ Andanada arcana recosteada, vista en el mapa** (con el Arcano nv4, en «Claude · pruebas 2»): cobró 9 SP fijos (45 → 36),
  cada misil tiró su PdG.Esp y 1d6 + 4 de daño (7, 7, …); el segundo misil repitió blanco (Blanco J1) y el tercero fue a otro (el Blanco creep), con el
  «misil N de 3 — ¿a quién?» después de cada uno. Ojo (para mirar, no es error): el cartel «¿a quién?» sale mientras el cuadro del misil anterior
  sigue abierto unos segundos y queda medio tapado.
- **✅ hecho (2026-11-19) — 🧪 Pruebas en el mapa que quedaron sin hacer** (dueño, 2026-11-18: «ponelo en la cola y una vez que lo pruebes, marcalo como
  probado»). Cada una se tacha acá (✔ con fecha y el resultado en una línea) y en `docs/pruebas-en-el-mapa.md` apenas queda probada:
  - [x] ✔ 2026-11-19 🌑 Mala sombra desde la Botonera (Blanco J1 con la habilidad de clase): a un rival (Arcano 5) PdG.Esp 3 contra Res.Mt 8 → «lo resistió»; a un aliado (Blanco J1 b) entró directo, sin tirada → «Mala sombra (2)».
  - [x] ✔ 2026-11-18 🎯 Punto débil dejando la resistencia a crítico en negativo — Aguja siniestra (Maldito 1) a un creep sin resistencia y
    Ráfaga de cortes (Tipo 6): el cuadro muestra «Tipo 6 − Crítico frecuente 2 − 💢 Punto débil 1 = 3», el cuadradito violeta 💢 y una diferencia de 3 ya es crítico.
  - [x] ✔ 2026-11-19 🫨 Arrastrar → Desequilibrado: el Peleador de control 5 enganchó a Blanco J1 b (un personaje), lo trajo 2 casilleros y quedó Desequilibrado (−2 Evasión); con su turno en el orden, el ▶ Siguiente del GM se lo sacó. Ojo: quién quedó Desequilibrado lo recuerda el navegador del GM; abriendo el mapa en otro navegador no se va solo (se probó: quedó puesto).
  - [x] ✔ 2026-11-19 🌀 El Remolino con dos rivales (Blanco J1 entre el Arcano 4 y el Arcano 5): «¿te movés en el giro?» → su casilla → «elegí al primero» → un duelo por cada uno, de a uno (al Arcano 5, crítico ×2).
  - [x] ✔ 2026-11-19 🔥🐝 El Arma elemental en una invocación: **había un error y se arregló**: a la invocación le llegaba «🔥 Arma ígnea» como un estado sin su golpe (las invocaciones no publican sus armas, el nombre lleva el ícono y no se encontraba el preset) y no sumaba nada. Ahora (`FichaAcciones.estadoDeSpec` busca por el nombre de base, como con los creeps): la Abeja de prueba pegó con el Cuchillo, «🔥 Tirar el daño de fuego · 1d6» y «+ 3 de fuego directo = 10 en total».
  - [x] ✔ 2026-11-19 🦶 Inamovible con el cartel nuevo: Intercambio arcano del Arcano 5 a Blanco J1 (Botas de estibador): «Blanco J1 es Inamovible (Botas de estibador, 33 %): sale con 5 o 6 en 1d6» → salió 1 → los cambió.
  - [x] ✔ 2026-11-19 ⏱ Recuperarse rápido: a Blanco J1 b (Tobilleras de vendaje) le llegó Inmovilizado 2 turnos → a Jugador 1 «🎲 Tirar 1d6» → «Recuperarse rápido (Tobilleras de vendaje, 50 %)» salió 4 → Inmovilizado 1 turno. (Sentado sin turnos no lo dispara, a propósito: solo lo que tiene turnos.)
  Probar en «Claude · pruebas 2» mientras el dueño use «Claude · pruebas».
  (2026-11-19, Claude: en «Claude · pruebas 2» quedaron armados para eso: Blanco J1 con Mala sombra, Remolino, Arma elemental, las Botas de estibador
  y la invocación «Abeja de prueba»; Blanco J1 b con las Tobilleras de vendaje; el Peleador de control 5 en el mapa «Prueba · R4 M4».)

- **✅ hecho (2026-11-18) — ❤ La Vida extra como vida también en la ficha, GM Tools y los Tableros** (dueño, 2026-11-18: «sí», a que la ficha también
  muestre 100/35). *Resultado:* `Combatiente.vidaExtraDe(estados)` (ficha, creep y resumen público). La ficha muestra en la caja de vida el total
  (vida + Vida extra) sobre el máximo real, con un detalle chico «(❤+65 de Vida extra)»; al entrar a escribir, la caja muestra la vida sola (lo que se
  escribe o suma es la vida, como siempre) y al salir vuelve al total. Igual en la caja de HP de la tarjeta del creep en GM Tools, el Tablero (GM Tools
  y mapa) y el Ver del creep. Probado en «Claude · pruebas 2»: ficha de J1 con Vida extra 65 → «100 / 35 (❤+65 de Vida extra)» (al enfocar 35, al
  salir 100); creep con Vida extra 20 → «50 / 30» (al enfocar 30). 871 pruebas en verde.

- **✅ hecho (2026-11-18) — ❤ La Vida extra se muestra como vida** (dueño, 2026-11-18, con captura del salto a Bizzante: «0 de daño le va a entrar a la vida»
  con «− Vida extra 4»: «está comunicado raro. La vida extra es como si tuvieras un valor de vida por encima de tu máximo… tiene que decir que entró
  4 de daño, tu vida pasó de X a Y, y el resultado final Y/(tu máximo real); como quedó hoy Bizzante debería mostrar 100/35»).
  La vida que se muestra = vida + Vida extra, sobre el máximo real (35 + 65 = **100/35**). En la cuenta del daño: «4 de daño entra a la vida ·
  104/35 → 100/35» (sin el renglón «− Vida extra … se la lleva a ella»), y el número grande dice 4, no 0. Lo mismo en todo lo que muestra la vida
  después de un golpe: el cuadro del duelo, las trampas y zonas, la Mesa, el aviso del salto del rayo, el círculo de vida del token, la ficha lite,
  la Botonera y la ficha (revisar dónde se ve la vida). Lo demás no cambia (la Vida extra se gasta primero, como hoy). Probar en «Claude · pruebas 2».
  *Resultado:* `Combatiente.vidaConExtra / vidaCambioTxt / danoAVida` (comun/combatiente.js) y `resolverGolpe` (js/10) devuelve la Vida extra de antes
  y después (+ el máximo). El cuadro del duelo (vista previa y resultado), la Mesa, la cuenta (sin el renglón «− Vida extra»), las trampas (js/19), el
  salto del rayo (js/10, js/110) y el toast del golpe muestran «N de daño · vida 104/35 → 100/35». El círculo del token ya sumaba la Vida extra
  (2026-11-09). Probado en «Claude · pruebas 2»: personaje de J1 con Vida extra 10 (vida 15/5 → 11/5, «4 de daño») y Rata C con 65 (95/30 → 93/30).
  Sin tocar: la ficha (sus números de vida y el ❤+N aparte).

- **✅ hecho (2026-11-18) — ⚡ La cadena de rayos: no cortarse en un invulnerable, y la secuencia de a uno** (dueño, 2026-11-18, probando Cadena de rayos del
  Mago del rayo nv5 sobre Rockardo en «Prueba · Tormenta y Meteoro»: «debería haber saltado a Bizzante y a Larry»).
  **Lo que pasó** (visto en los datos): el golpe a Rockardo hizo 8; saltó a Bizzante, que estaba Titilando (invulnerable, recién salvado por el
  Pacto) → «Bizzante −0 (salto)»; y la cadena se cortó ahí, porque cada salto es la mitad de lo que ENTRÓ (0), así que no siguió a Larry.
  (1) **El salto se calcula sobre lo que llegaba, no sobre lo que entró:** 8 → 4 → 2 → 1, aunque uno lo frene (invulnerable, resistencia, escudo).
  (2) **La secuencia** (pedido del dueño): el que lanza tira el rayo → elige objetivo → el cuadro del duelo (PdG, Evasión, daño…). Recién ahí, si va
  a saltar: el cuadro se minimiza, se ve la animación de TODOS los saltos que van a pasar (uno tras otro) y después se abre, de a uno, el
  «Aplicar el daño» de cada alcanzado por el salto, y su tirada de Parálisis si corresponde (Varita de chispa, Arma eléctrica…). Vale para toda
  cadena de rayo (Cadena de rayos, varitas, Arma eléctrica, Escudo elemental). Video de la animación. Probar en «Claude · pruebas 2».
  **Regla del dueño (2026-11-18, con el caso real: Bizzante tenía Vida extra 69, no era invulnerable):** la Vida extra cuenta como vida (si baja, el
  daño entró y la cadena sigue); si lo frena un escudo, el salto sigue igual; un **Invulnerable no se elige como blanco**: el rayo salta al siguiente
  rival elegible. Cada salto, la mitad de lo que llegaba; la línea dice qué pasó («se lo comió la Vida extra 69 → 65», «lo frenó el escudo (4)»).
  *Resultado:* `rayoCadena` (js/10) ya no elige Invulnerables (`rayoInvulnerable`) y la mitad sale de lo que llegaba; `rayoCadenaAplicar` (lo usa el
  Escudo elemental) sigue con lo que llegaba y anota la nota de cada salto (`rayoVidaExtraDe`), que muestran el reporte y la Mesa (js/110). La
  secuencia (`dueloCadenaSecuencia`, js/13; la llaman la Cadena de rayos, el arma con rayo en cadena y el «a mano»): espera que el duelo del golpe
  termine → momento `rayo` (todas las pantallas: aparta el cuadro abierto y anima todos los saltos, js/16) → línea en la Mesa → de a uno, un duelo
  por salto directo en «💔 Aplicar el daño» con el daño ya puesto (`hab.dano.yaTirado`), que aplica el afectado (su jugador, el GM por los creeps), y
  la Parálisis en los efectos de ese mismo cuadro si corresponde. Probado en «Claude · pruebas 2» (GM + J1): saltos 8 → 4 (personaje de J1: aplicó él,
  5 → 1, y tiró la Parálisis) → 2 (Rata C con Vida extra: «la Vida extra se llevó 2», 30 → 30); `rayoCadenaAplicar` con Vida extra 10 en el medio
  (10 → 6 y siguió con 2); `rayoCadena` real con una rata Invulnerable pegada (no la eligió, saltó a la otra) y Escudo especial («lo frenó el escudo
  (4)»). Pendiente de verlo el dueño en una sesión real: las varitas y el Escudo elemental con la cadena entera.

- **✅ hecho (2026-11-18) — ☄ El aviso de la sombra del Meteoro** (dueño, 2026-11-18: «cuando alguien castea el meteoro, al seleccionar el área, a las personas
  dentro del área les aparezca una notificación que diga "Una sombra cubre el suelo: algo cae del cielo." Nada más»). Al marcar el centro, a quien
  maneja cada token que quedó adentro (su jugador; el GM por los creeps) le sale ese aviso, con ese texto exacto y nada más (sin nombrar al mago ni
  el daño). Una vez por token. Probar en «Claude · pruebas 2» con las dos cuentas.
  *Resultado:* `meteoroAvisarSombra` (vtt-hexgrid/js/74) al marcar el centro: un momento `meteoro-sombra` (sin tarjeta en la Crónica, js/16) con los
  uids de quien maneja cada personaje/invocación de adentro y el GM si hay creeps; cada pantalla a la que le toca muestra el cartel «☄ Una sombra
  cubre el suelo: algo cae del cielo.» con «Entendido», una vez. Probado en «Claude · pruebas 2»: J1 (su token adentro) y el GM (creeps adentro) lo vieron.

- **✅ hecho (2026-11-18) — ⚡ El salto del rayo, solo a rivales** (dueño, 2026-11-18: «el rayo no salta al propio caster ni siquiera salta a aliados, solo salta a
  rivales»; el ayudante vio que el salto del Arma eléctrica le pegó al propio atacante por ser el más cercano). Todo salto de rayo (Arma eléctrica,
  Varita de chispa, Varita del relámpago, Cadena de rayos, el Escudo elemental eléctrico…) elige solo entre los rivales de quien lo lanzó: nunca él
  mismo ni sus aliados. Ojo: hay una regla vieja del agua («el salto del rayo por un charco llega a todos», js/106 y js/50): no tocarla sin
  preguntar; contar cómo queda. Probar en «Claude · pruebas 2».
  *Resultado:* regla pura `Combatiente.rayoSaltaA` (con prueba automática: 869 en verde) y `rayoCadena` (js/10) recibe `lanzador`: nunca salta a quien
  lo lanzó ni a sus aliados, solo a sus rivales. Cubre todo lo que pasa por `dueloCadena` (js/13: Arma eléctrica y el elemento de un arma, varitas y
  habilidades con `cadena` —Varita de chispa, del relámpago, Cadena de rayos— y el Escudo elemental eléctrico, donde «lanzador» es el portador del
  escudo) y las flechas que saltan (js/33). **El agua no cambió**: en un charco el salto sigue llegando a todos los que están parados en él (también a
  quien lo lanzó y sus aliados), y el rayo que corre por el agua (js/50, `soloAgua`) tampoco. Probado en «Claude · pruebas 2»: Rata A (Arma eléctrica)
  le pega a Rata B, con Rata A y Rata C (aliada) pegadas y un blanco personaje a 2 → el salto fue al personaje (antes iba a Rata A).

- **✅ hecho (2026-11-18) — 🔧 Dos restos del daño de elemento separado** (2026-11-18, del ayudante, commit cd6ab2ff): (1) el botón del primer paso todavía
  dice «Tirar el daño · … + 🔥 +1d6 fuego» (lo arma la página del atacante): que diga solo el daño del arma, porque el elemento ya se tira aparte;
  (2) con un arma eléctrica (Arma eléctrica) el duelo no llegó al cierre en la prueba, probablemente por el salto al más cercano: revisar y probar
  con un segundo blanco cerca. Probar en «Claude · pruebas 2».
  *Resultado:* (1) el botón del primer paso ya dice solo el daño del arma («🎲 Tirar el daño · Dientes de rata · 1d4 + 6»): se sacó el «+ ⚡1d6…»
  de la vista previa en `comun/ficha-duelo.js` y `comun/creep-duelo.js`. (2) No era un error del arma eléctrica: la prueba anterior se cortaba porque
  el script no tocaba «🎲 Tirar el efecto (1d10)» (la Parálisis 20 %) ni el «Entendido» del cartel del salto. Probado en «Claude · pruebas 2» con
  tres ratas: PdG → Evasión → daño del arma → «⚡ Tirar el daño eléctrico · 1d6» → Aplicar → efecto → salto → resumen del duelo en la Mesa. Duda:
  el salto del rayo le pegó también al propio atacante (Rata A −1/−2) por ser el más cercano: ¿el rayo puede saltar a quien lo lanzó?

- **✅ hecho (2026-11-18) — 🔥❄⚡ El daño de elemento de un arma, en su propia tirada y con dados de su elemento** (dueño, 2026-11-18: «sí», a separar como el
  Meteoro). Hoy el daño elemental de un arma o una flecha (Arma elemental, flechas con fuego, varitas con daño físico + elemental, lo que use el
  extra de elemento) sale junto con el daño del arma en una sola tirada. Que sean dos pasos: primero «🎲 Tirar el daño (…)» del arma y después
  «🔥/❄/⚡/🧪/☠/☀/🌑 Tirar el daño de <elemento> (…)», cada uno con su recuadro, su número y su línea en la Mesa; los dados 3D del elemento con un
  estilo de su color (fuego ya existe, del Meteoro, commit 8a91a02c; buscar o armar los otros: hielo, rayo, ácido, tóxico, luz, siniestro). La cuenta
  de cada uno como siempre (lo físico con la Defensa; el elemento con su resistencia). Ojo con el crítico: el multiplicador hoy alcanza a todo el
  daño: no cambiarlo, solo mostrarlo bien en los dos. Video corto de los dados de 2–3 elementos. Probar en «Claude · pruebas 2».
  *Resultado:* `comun/duelo.js`: al guardar el daño del arma, el elemental queda pendiente (`dano.magico.pend`) y el cuadro muestra su propio paso
  «🔥/❄️/⚡… Tirar el daño de <elemento> · 1d6» (quien atacó, o el GM por él); se tira con los dados 3D del juego de su elemento (fuego → fire,
  hielo → ice, rayo → lightning, ácido → acid, tóxico → poison, luz → radiant, siniestro → necrotic), va a la Mesa en su línea y recién con los
  dados quietos se anota y se puede aplicar (aceptar / reclamar / la vista previa esperan). El Orbe salvaje se tira en ese momento. Cubre todo lo
  que un arma suma como daño elemental (`danoMagico` con dado en sus efectos al golpear): Arma elemental, flechas con elemento, armas con
  rayo/hielo. Las habilidades (varitas, hechizos) no cambian: su daño ya es una sola tirada; el Meteoro sigue con sus dos pasos. Probado en
  «Claude · pruebas 2» (Rata A con Arma ígnea / helada / eléctrica contra Rata B): los dos pasos en los tres, con dados de fuego, hielo y rayo;
  868 pruebas en verde. Dudas: el botón del primer paso sigue diciendo «Tirar el daño · … + 🔥 +1d6 fuego» (lo arma la página del atacante);
  con el arma eléctrica, el duelo no llegó al cierre en la prueba (el salto al más cercano: no revisado).

- **✅ hecho (2026-11-18) — ☄🔥 Meteoro: dos tiradas bien claras (físico y fuego), con dados de fuego** (dueño, 2026-11-18, con captura: «tirar todo junto el
  daño físico y el de fuego no me gusta. Deberían ser dos tiradas bien claras. Y si a los dados del daño de fuego le pudieras sumar algún efecto ígneo
  en su animación 3D, mejor»). Hoy un solo botón tira 4d6 y 2d6 juntos. Que sean **dos pasos**: «🎲 Tirar el daño físico (4d6)» y, después,
  «🔥 Tirar el daño de fuego (2d6)», cada uno con su recuadro y su resultado (los dos una sola vez para todos, como ahora). En los dados 3D del
  fuego, un estilo ígneo (color brasa/llamas, brillo o chispas). Revisar si los demás daños con un extra de elemento (`dano.extra`) usan el mismo
  camino y contarlo (no cambiarlos sin preguntar). Video corto de los dados de fuego. Probar en «Claude · pruebas 2» (el dueño trabaja en
  «Claude · pruebas»).
  *Resultado:* quien lo lanzó tira primero «🎲 Tirar daño físico · 4d6» (su cuadro, su número) y después «🔥 Tirar daño de fuego · 2d6» (otro cuadro;
  los dados 3D con el colorset de fuego de la librería, `{c:'fire'}`: `hab.dadosEstilo` en comun/duelo.js → `r.estiloDados` → comun/mesa.js); entre
  tirada y tirada queda el resultado a la vista 2,8 s. Los dos totales viajan a cada afectado como antes (`yaTirado` + `extra`). Probado en «Claude ·
  pruebas 2» (Rata A lanza sobre B y C): 4d6 = 17 y 2d6 = 8 en la Mesa, el del fuego con estilo fire; a cada rata 17 − Def 1 + 8 = 24. Otros daños
  con un extra de elemento (sin cambiar): el daño elemental de un arma o una flecha (efectos `danoMagico`, Arma elemental) se tira junto con el daño
  del arma, en la misma tirada (comun/duelo.js, `m.dano.magico`).

- **✅ hecho (2026-11-18) — 🏁 Los duelos terminados se cierran solos** (dueño, 2026-11-18, al abrir la compu después de las pruebas de la noche: el mapa
  lleno de tiras de duelos ya terminados —«Pegó: Bruto → Rockardo · ver», «Meteoro · el daño: 25 · ver», «Sanador: sigue adentro · ver»…— y un
  cuadro con «🏁 LISTO · Listo, cerrar»). Pedido: **un duelo terminado se cierra solo a los 10 segundos** (como si se tocara «Listo, cerrar»), y su
  tira minimizada también desaparece sola; **siempre que se pueda volver a abrir desde la Mesa** («🔍 Ver detalle del duelo» en su línea; revisar que
  todo duelo terminado —también los de área, Tormenta, Meteoro, trampas, chances— tenga esa línea con su botón). Mientras corre la cuenta, que se
  vea («se cierra en 10 s», y si se toca el cuadro, se queda abierto). Un duelo que todavía espera algo NO se cierra.
  Al probar: NO en «Claude · pruebas» mientras el dueño la use (comparte la cuenta del GM): en otra partida de prueba o cuando el dueño lo diga.
  *Resultado:* `comun/duelo.js`: el cuadro terminado (o cancelado) muestra «Se cierra solo en N s · tocá el cuadro para dejarlo abierto» y a los 10 s
  se cierra (`autoCierreArmar`); tocarlo lo deja abierto («Queda abierto»); solo arranca si terminó mientras esa pantalla lo miraba (uno reabierto
  para revisar no se cierra solo). Las tiras de duelos terminados se van a los 10 s (`RESUELTO_VISIBLE_MS`, con un redibujo programado). La Mesa ya
  tenía «🔍 Ver detalle del duelo» en todo duelo con su resumen (las trampas y las chances con cartel propio no son duelos: tienen su línea en la Mesa
  y la Crónica; el «¿Esquiva?» y la tirada de proyectiles de la Tormenta/Meteoro cuentan con sus líneas). Probado en la partida nueva «Claude ·
  pruebas 2» (GM + J1, tres ratas): en curso, a los 12 s sigue abierto; terminado, la cuenta en las dos pantallas y a los 11 s cerrado sin tiras;
  «Ver detalle del duelo» abre el resumen; tocado, a los 12 s sigue abierto. Capturas `scratchpad/auto/`.

- **✅ hecho (2026-11-18) — 💥 Todas las áreas: una sola tirada de daño para todos** (dueño, 2026-11-18: «sí», a la pregunta de pasar las demás áreas a una
  tirada como el Meteoro). Bola de fuego, ondas, conos, varitas de área y cualquier hechizo/habilidad de área con un daño común: quien la lanza tira el
  daño UNA vez y a cada afectado se le aplica ese resultado con lo suyo (Defensa / Def.Esp / resistencia al elemento), de a uno con su cuenta, como
  el Meteoro (js/118, commit a7a6694f). La Tormenta queda como está (cada uno su Nd4). Ojo con los daños que dependen del objetivo (la diferencia de
  tiradas, «la mitad si resiste», críticos): contarlo y no inventar. Probar en el mapa con capturas.
  *Resultado:* el daño que tira quien la lanzó contra el primero al que le pega queda en el área (`hab.danoCompartido`, adentro de `hab` porque las
  reglas de `areas` no aceptan campos nuevos; js/13 `dueloGrupoResuelto`) **sin lo de ese objetivo** (`dano.tiroBase`, comun/duelo.js) y los
  siguientes lo reciben ya tirado (`hab.dano.yaTirado`, el mismo camino del Meteoro): solo «Aplicar el daño», con su cuenta y lo de cada uno (la
  Presa, el miedo, el estandarte… `sumarModsDelObjetivo`; y al aplicar, su Def.Esp/Defensa/resistencia). Línea en la Mesa: «💥 Bola de fuego: el daño
  (N) es el mismo para todos los que alcanza». Vale para toda área/onda/cono/línea/varita de área con daño. **Quedan como estaban:** «la
  diferencia» (Drenar: depende de cada uno), los misiles repartidos (cada misil su tirada), la Tormenta y el Meteoro (su secuencia, js/118) y las
  zonas con duelo (se vuelven a tirar contra cada uno, js/112). Probado en el mapa con la Bola de fuego del Piromante sobre tres creeps: el primero
  tiró 2d6+4 = 12 y al Martillero y al Sanador les llegó «2d6+4 (una tirada para todos)» = 12 (+2 de la Botella con un diablito) − Def.Esp 4 = 10,
  sin botón de tirar. 868 pruebas en verde.
- **✅ hecho (2026-11-18) — 🏁 Devolver gentileza: sin el «FIN DEL DUELO» mientras se pregunta** (dueño, 2026-11-18: «sacalo»). En el cuadro del duelo, debajo de
  «¿Contraatacás? (Devolver gentileza)», ya aparece «🏁 FIN DEL DUELO · Ya no queda ninguna reacción por resolver»: que no aparezca hasta que se
  conteste (revisar lo mismo con la pregunta del Contraataque). Captura en `scratchpad/noche/h4/m04-GM.png`.

  *Resultado:* mientras el cuadro muestra «¿Contraatacás?» (Devolver gentileza o el Contraataque) o «está decidiendo…», no aparece el cartel
  «🏁 FIN DEL DUELO»; sale recién al contestar (comun/duelo.js, `esperaContra`). Probado en el mapa: Hachero contra el Escudero (con la pasiva),
  Parry y Bloqueo ganados → la pregunta sin el cartel de fin; con «No», aparece el fin.
- **✅ hecho (2026-11-18) — ☄ El daño del Meteoro, una sola tirada** (dueño, 2026-11-18, probándolo: «me pide que tire el daño una vez por cada objetivo
  afectado. La tirada de daño debería ser una sola, y después se calcula cuánto daño le pasó a cada afectado de acuerdo a sus resistencias»).
  Quien lo lanzó tira **una vez** (4d6 físico + 2d6 de fuego) y a cada uno que quedó adentro se le aplica ese mismo resultado con lo suyo (la Defensa
  al físico, la Res. fuego al fuego), de a uno como ahora («Aplicar el daño» con la cuenta de cada uno). Revisar si las demás áreas con un daño para
  todos (Bola de fuego, ondas, conos, varitas de área) tiran una vez o por objetivo, y contarlo (la Tormenta es distinta: cada uno su Nd4).
  Probar en el mapa cuando el dueño no lo esté usando.
  *Resultado:* después de la ronda de «¿Esquiva?», quien lo lanzó tira **una sola vez** «🎲 Tirar de daño · 4d6+2d6» (un cuadro de una tirada, como
  los proyectiles de la Tormenta; la Mesa dice «4d6 = 16 físico + 2d6 = 9 de fuego — el mismo para todos») y a cada uno le llega ese resultado ya
  tirado (`hab.dano.yaTirado`, comun/duelo.js; js/118): solo queda «Aplicar el daño» con su cuenta. Probado en un mapa propio con un Martillero
  (Defensa 8) y un Sanador (Defensa 2) bajo el mismo meteoro: 16 físico + 9 de fuego → 17 y 23 a la vida (la diferencia es la Defensa).
  **Las otras áreas** (Bola de fuego, ondas, conos, varitas de área): comparten la tirada de ataque (PdG / PdG.Esp) pero cada objetivo tira su
  propio daño en su cuadro. No lo cambié: queda como pregunta para el dueño.

- **✅ hecho (2026-11-18) — ☄🖼 La sombra del Meteoro más visible, y el texto del fondo del mapa** (dueño, 2026-11-18): (1) la sombra que deja el Meteoro
  hasta que cae se ve poco sobre una imagen de fondo: que se note más (más oscura o con borde, que se vea sobre cualquier fondo); (2) en 🗺 Mapas →
  🖼 Fondo, antes de cargar la imagen dice solo «La imagen se achica sola…»: que avise que después se puede cambiar el ancho en casillas y moverla
  con el mouse para acomodarla a la grilla.
  *Resultado:* (1) la sombra es más oscura, las casillas se tiñen de un rojo brasa que late y el borde es grueso, con contraste (negro abajo,
  naranja encima: `bordeHexPunteado` acepta `{solido, ancho, contraste}`, js/50; js/74). Probada sobre la imagen de fondo del mapa del dueño (copiada a
  un mapa propio): se ve clara. (2) El 🖼 Fondo, antes de cargar, dice además que después se puede cambiar el ancho en casillas y moverla con el
  mouse (js/09). De paso, la tira minimizada del daño del Meteoro lleva ☄ en lugar de 🌩.
- **✅ hecho (2026-11-18) — 🧌 Cargar al H4 Bruto que aguanta (nv2–5) y probarlo en el mapa** (dueño, 2026-11-18: «cuando termines de cargar al bruto, probalo»).
  Lo aprobado en `docs/creeps-humanoides.md` (con ¡Tu vieeeeja! 😜 en el nv3, la Coraza de pinchos, Piel de hierro en el nv5), su prueba de números en
  `comun/pruebas.html`, y en el mapa: ¡Tu vieeeeja!, Aguante (contar golpes y el ataque con dados de más), Contraataque, Golpe desesperado, Furia,
  Piel de hierro, las Espinas de la Coraza de pinchos y Mañas de sobreviviente.
  *Resultado:* cargado (niveles 2 a 5, los números del documento dan igual en `comun/pruebas.html`). En el mapa (mapa propio, el Bruto nv5 contra
  Rockardo (copia) del J1, las dos pantallas): **Piel de hierro** + **Aguante** → Defensa 18 y Def.Esp 10 (más el Desafiante después: 20 / 12);
  **¡Tu vieeeeja! 😜** → PdG.Esp 8 contra Res.Mt 2 → Rockardo Provocado y el Bruto Desafiante; Rockardo le pegó con el Mazo del juez (14 − Defensa 20 =
  0): **Aguante contó el golpe** aunque la armadura frenó todo, y **las Espinas de la Coraza de pinchos** le devolvieron 4 a Rockardo (27 → 23); el
  Pajaritos del mazo entró; **Furia** → Enfurecido (PdG 11); **Golpe desesperado** avisó «más de la mitad de la vida: +1 frecuente, +2 potente, +1
  al daño» (Rockardo esquivó). No se vio el Contraataque (el Parry del Bruto perdió por empate) ni Mañas de sobreviviente (no bajó de la mitad).

- **✅ hecho (2026-11-14) — 😜 Provocar de los creeps pasa a llamarse «¡Tu vieeeeja! 😜»** (dueño, 2026-11-14: «dejar provocar y le vamos a cambiar el nombre
  en la versión para creeps»). Solo la habilidad de creep (`comun/skills-creep-base.js`); el **Taunt** de la clase Tanque de los jugadores no cambia.
  Mismo funcionamiento (PdG.Esp + nivel contra la Res.Mt, Provocado 2 turnos, Desafiante). Renombrar en todos los creeps que la usan
  (`comun/creeps-esenciales.js` y donde se nombre: etiquetas, `APLICA`, pruebas, docs vigentes) y que un creep ya guardado en Firebase con «Provocar»
  la siga encontrando (alias del nombre viejo, si el código busca por nombre). Ojo: en la biblioteca de Firebase hay otra, «¡Tu vieeeja!» (tres e,
  la subió el dueño el 2026-10-16 para el escudero kobold: tira Fuerza contra Res.Esp) — no tocarla; avisar si los nombres chocan en algún lado.
  Probar en el mapa que un creep la usa y se ve el nombre nuevo (capturas).
  *Resultado:* renombrada en `comun/skills-creep-base.js` (y su etiqueta), en los 13 usos de `comun/creeps-esenciales.js` y en `comun/pruebas.html`; un
  creep guardado con «Provocar» se renombra solo al cargarse (`Combatiente.migrarLuzSanadora`, `RENOMBRES_LUZ`; la puesta al día de su tirada acepta los
  dos nombres). El Taunt de clase y la «¡Tu vieeeja!» de la biblioteca no se tocaron (los nombres no chocan: tres e contra cuatro y el emoji). Probado
  en el mapa (mapa propio, borrado después): un Escudero nuevo y uno guardado con «Provocar» muestran «¡Tu vieeeeja! 😜» en sus Acciones, y al
  Ejecutar se ve en el cartel de elegir objetivo y en la Mesa. 868 pruebas en verde.

- **✅ hecho (2026-11-13) — 🌩 Tormenta arcana: la ronda de a uno** (dueño, 2026-11-13, probándola: el cuadro del duelo tapaba el cartelito del dodge roll).
  La secuencia:
  1. **Elegir el área viéndola**: mientras se mueve el mouse, la flor ya se dibuja en el mapa siguiendo el puntero; el clic la fija.
     **Vale para todas las habilidades de área** (Meteoro, Orbe, zonas…).
  2. **¿Cuántos proyectiles?**: quien la lanza tira el 1d20 con su botón, en el cuadro del duelo.
  3. **Ronda de «¿Esquiva?»**, de a uno, **en el orden de la iniciativa**: pulso en el token, se despliega su menú Sí / No; «Sí» = el dodge roll de
     siempre (arrastrar hasta 2 casilleros pagando sus No2; si sale del área queda a salvo). Recién al terminar uno se pasa al siguiente.
  4. **La lluvia**: con los que quedaron adentro, una secuencia de rayos que caen al azar sobre los tokens, uno por proyectil, con un contador
     sobre cada token que suma 1 por rayo; al terminar, cada token queda con su número.
  5. **El daño**, de a uno, en el orden de la iniciativa: pulso en el token, menú «Tirá el daño: Nd4» (lo tira quien la lanzó), después
     «Aplicar el daño» (lo toca el afectado, con el GM de respaldo si no responde, como en las trampas) y se pasa al siguiente.
  - La versión de los creeps: **Nd4+1** (el +1 una sola vez, no por proyectil; hoy suma +1 por cada uno).
  - El reparto pasa a hacerse **después** del dodge roll (hoy se hace al lanzarla, antes).
  - **☄ El Meteoro, con la misma secuencia** (dueño, 2026-11-13: «dejá el dodge roll, y que la secuencia de acciones sea igual que con la tormenta
    arcana»): cuando cae, la ronda de «¿Esquiva?» de a uno por iniciativa (el dodge roll de siempre) y después el daño de a uno (pulso, «Tirá el daño»
    —4d6 físico + 2d6 de fuego, lo tira quien lo lanzó—, «Aplicar el daño», el siguiente). Sin d20 ni lluvia: es un solo golpe para todos los de adentro.
  *Resultado* (`vtt-hexgrid/js/118-secuencia-area.js`; comun/duelo.js `hab.soloTirada` y `hab.esquiva`): probado en un mapa propio («Prueba · Tormenta»,
  ya borrado) con un creep que la lanza, 3 ratas y un personaje del J1. La flor sigue al mouse; el GM tiró «🎲 Tirar proyectiles · 1d20» en el cuadro; la
  ronda salió en el orden de la iniciativa (Rata T3 → Prueba Uno → Rata T2 → Rata T4), de a uno; el J1 contestó «Sí» y arrastró su token afuera
  («logró salir»), las ratas «No» / «Sí y me quedo»; la lluvia con el contador en todas las pantallas; el daño de a uno («3d4+1» con 3 proyectiles), el
  J1 tocó «Aplicar el daño» para su personaje. El Meteoro: igual, 4d6 + 2d6 de fuego, el que salió no recibió nada. **De paso:** los carteles que piden
  algo (el dodge roll, el ataque de oportunidad del GM…) van por encima del cuadro del duelo (comun/aviso-combate.js). Video: `tormenta-ronda-y-lluvia-*.mp4`.
- **✅ hecho (2026-11-14) — 🩸 Sanguijuela: muerde de nuevo al empezar el turno, y la animación de toda transferencia de vida** (dueño, 2026-11-14).
  *Resultado:* `vtt-hexgrid/js/119-sanguijuela.js` (nuevo) + js/54, js/13, js/78, js/92, js/05, `comun/ficha-mantenimiento.js`. Probado en «Claude · pruebas»
  (mapa propio, borrado al terminar) con Rockardo (copia) (J1; respaldado y restaurado) y un creep con la Sanguijuela: la Varita sanguijuela drena con la
  animación; la Sanguijuela pega, drena y queda pegada (el gusanito latiendo sobre el token); al empezar el turno de Rockardo: «▶ Empieza tu turno» →
  el aviso «la cura no fue para vos» (su Regeneración +3 se la lleva el Ladrón, con la animación) → «tenés una sanguijuela» → el 1d6 en el cuadro del
  duelo (lo tira el GM por el creep; directo) y la cura de la mitad → «¿se suelta?»; con «Ahora no» sigue pegada; al soltarse, se suelta y cae.
  Orden real: la Regeneración robada sale antes de la mordida (es parte del «Empieza tu turno»). Capturas y videos en el scratchpad de la sesión
  (`sanguijuela-videos/`, `sanguijuela-capturas/`).
  1. **La regla:** al empezar el turno de quien la tiene pegada, la sanguijuela le hace **1d6** de daño y quien la lanzó se cura **la mitad de lo
     que entró, para arriba**. Lo tira **quien lanzó la sanguijuela** con su botón, en el cuadro del duelo (el GM por un creep). Definido por el dueño
     (2026-11-14): **daño directo** (no lo frena la Def.Esp), **sí lo frena la Res. siniestro**; **primero la mordida y después** el intento de
     arrancarla (Fuerza contra el Ef.Esp); vale también para la Sanguijuela del Debuffer de clase (la misma habilidad).
  2. **Cómo se comunica** (el dueño lo describió así): empieza el turno del afectado → aviso «tenés una sanguijuela» → quien la lanzó tira el
     1d6 → el daño → la cura que se lleva. Y si al afectado lo iba a curar algo (su **Regeneración**, una poción…), se le avisa claro que esa
     cura **no lo curó a él, se la llevó su rival** (cuánto y a quién).
  3. **La animación:** cuando se cierran los carteles, la misma animación de la **Transfusión sanguínea** (la vida viaja del afectado al que
     lanzó la sanguijuela). **Regla general nueva:** toda cura o transferencia de vida de un personaje a otro usa esa animación.
     **Incluye explícitamente** (dueño, 2026-11-14): la **Varita chupasangre** (ex Varita sanguijuela: el drenaje de su ataque) y, en general,
     todo lo que drena vida (`drena` del duelo, Drenar vida, la Sanguijuela al pegar). Probarla también.
  3b. **La sanguijuela dibujada** (dueño, 2026-11-14: «una animación de la sanguijuela, como la vaquita de San Antonio: una especie de gusano
     con una pulsación, como que está chupando sangre»). Propuesta: mientras está pegada, un gusanito sobre el token del afectado que late
     despacio (se hincha y se deshincha, un poco de rojo que pasa por el cuerpo); en cada mordida, un latido más fuerte y recién después la
     animación de la Transfusión hacia quien la lanzó. Al arrancarla o vencerse, se suelta y cae. Mismo estilo que la vaquita (js de la vaquita).
  4. **La prueba:** en «Claude · pruebas», con **Rockardo (copia)** como objetivo (tiene Regeneración como pasiva) y un Ladrón de fuerzas que le
     pone la sanguijuela; las dos cuentas (GM y jugador), capturas de las dos pantallas y videos mp4 de la animación. Respaldo de Rockardo (copia)
     antes y restaurarlo después. Reporte al dueño con capturas y videos.
- **✅ hecho (2026-11-14) — 😵 Un caído no esquiva ni recibe carteles de esquivar** (dueño, 2026-11-14: «al personaje caído no le tienen que aparecer ni
  siquiera notificaciones de esquivar ni nada»; lo vio el ayudante: uno en 0 de vida pudo arrastrar su token para terminar el dodge roll). Con 0 de
  vida (caído / inconsciente): la ronda de «¿Esquiva?» de la Tormenta y el Meteoro lo saltea sin preguntarle (sigue adentro, sin cartel), lo mismo
  la fase de dodge roll de cualquier área y los otros dodge roll (Tronco de huída, el del arco). **El token se puede seguir arrastrando** (dueño,
  2026-11-14: «no debería haber restricciones para arrastrar el token, porque puede haber alguna circunstancia que lo requiera»): solo que arrastrarlo
  no cuenta como dodge roll. Y **se le saltean los turnos mientras esté caído** (revisar que el orden de turnos ya lo haga). Revisar que tampoco le
  salgan otros carteles de defensa que no puede usar. Probar en el mapa con las dos cuentas.
  *Resultado:* `dodgeCaido` (vtt-hexgrid/js/13): con 0 de vida no se le abre el «¿Esquiva?» ni ningún cartel de dodge roll (área, Tronco de huída,
  arco); si cae mientras lo hace, el cartel se cierra solo y el duelo termina «💀 CAÍDO · el área no lo alcanza» (`Duelo.resolverDodge(id, false,
  true)`, el veredicto, el chip y la Mesa lo dicen así; no se le reabre el cuadro). La ronda de la Tormenta y el Meteoro ya lo salteaba (un caído es
  un cuerpo: ningún área lo alcanza, P225). El token se puede arrastrar igual y no cuenta como dodge roll. Los turnos ya salteaban a los caídos.
  Probado en el mapa (Meteoro, Prueba Uno del J1, GM + J1): caído desde antes → no le preguntan nada; cae en medio del dodge roll → el cartel se
  cierra; caído → Tronco y arco sin cartel, arrastra 1 casilla; ▶ Siguiente lo saltea. Capturas `caido-a/`, `caido-b/`, `caido-c/` del scratchpad.
  **Dudas para el dueño:** (1) a un caído se lo puede atacar con un ataque directo y le sale «Elegí cómo te defendés» (no se tocó: ¿se puede
  rematar a un caído?); (2) si alguien arrastra el token de un caído al lado de rivales, a esos rivales se les puede ofrecer el ataque de oportunidad.
- **✅ hecho (2026-11-14) — 🧌 Cargar los esenciales aprobados y probarlos en el mapa**. *Resultado:* cargados S3 Armero, D3 Ladrón de fuerzas, W4
  Verdugo y T4 Peleador de control, niveles 2 a 5 (commit 560dc7bb), con su prueba de números en `comun/pruebas.html` (864 en verde); la Varita
  sanguijuela pasó a **Varita chupasangre** (mismo id). Probado en el mapa (mapa propio «Prueba · Esenciales», los cuatro de nivel 5 contra Prueba Uno,
  las dos cuentas): **anduvo todo** — Armas perforantes, Ojo certero y Potencia sobre el Verdugo (y el golpe siguiente con crítico ×2); Abrojos (trampa
  a la vista, Prueba Uno la pisa: 2d6+2 − Defensa, Res.CC contra 8 → Rengo); el Martillo de herrero con Derribar 25 %; Disipar (le sacó Bendecido);
  Maldición tormentosa (Atormentado + Herida sombría) y el **Muñeco vudú** (Debilitado al primer daño especial); la Varita chupasangre (drena);
  **Mal de ojo** en turno ajeno (10 SP, el jugador repite la Evasión y queda la peor); Remate (+2 dados con la mitad de la vida) con **Ojo de carancho**
  (+1 contra alguien con Rengo); Furia; Golpe demoledor; Golpe brutal (crítico ×2); Puño de roca (Demora); Arrastrar (lo trae y queda Desequilibrado);
  Barrido; **Marcar el ritmo** (el Armero pegado sube 3.º → 2.º al empezar la ronda); **Desarmar** tras un Parry ganado (su Bloqueo contra la Fuerza del
  golpe: «desarmó al otro», la daga quedó en el piso; en turno ajeno, cooldown 6). **Dudas:** (1) la Demora del Puño de roca y la de la Maza de guerra
  en el mismo golpe **se suman** (dos efectos «Demora» separados en el duelo: baja 2 lugares si entran los dos); (2) al aplicar Derribar o la Armadura
  rota doble del Golpe demoledor sobre un personaje **sin armadura** aparecen errores 400 en la consola (el Derribar entra igual; la Armadura rota no
  tiene pieza que romper) — a mirar; (3) el texto de Abrojos dice «la Destreza del pícaro» aunque la ponga el Armero.
  Videos y capturas: `scratchpad/esenciales/` (de la sesión). (dueño, 2026-11-14: «¿los estás poniendo en cola para probarlos en el
  mapa después?»).
  1. **Cargar** en `comun/creeps-esenciales.js` (con su prueba de números en `comun/pruebas.html`) lo aprobado y todavía sin cargar: **S3 Armero
     nv2–5**, **D3 Ladrón de fuerzas nv2–5** y lo que se siga aprobando (W4 Verdugo…); renombrar la **Varita sanguijuela → Varita chupasangre**
     (mismo id) en el catálogo y donde se nombre. Ver `docs/creeps-humanoides.md`.
  2. **Probar en el mapa** (mapa propio en «Claude · pruebas», las dos cuentas, capturas; video si hay animación) cada creep nuevo usando lo que
     suma, sobre todo lo que nunca se usó con un creep esencial: Armero (Armas perforantes, Ojo certero, Potencia, **Abrojos**, el Martillo de herrero
     con Derribar); Ladrón (Sanguijuela, **Mal de ojo** en turno ajeno, **Disipar**, **Maldición tormentosa**, el **Muñeco vudú** con su Debilitado, la
     Varita chupasangre); Verdugo (Remate, **Sed de sangre** subiendo en la fila). Reporte con lo que anduvo y lo que no.
- **✅ hecho (2026-11-14) — ▶ Optimizar los avisos del inicio del turno.** Resultado: la ventana «Empieza tu turno» se cierra al tocar «Aplicar» (sin
  el segundo paso; solo si el turno cambió en el medio avisa «ya no es tu turno»); a quien maneja ese personaje no le sale la tarjeta «Empieza el turno
  de…»; la cura robada es un solo renglón en «Vida y SP» («🪱 Tu Regeneración (+3) no te curó a vos: se la llevó X con su Sanguijuela», sin el «+3 HP»
  que no entró) y sin aviso al centro ni tarjeta en esa pantalla; la mordida abre directo el cuadro del duelo («🪱 La sanguijuela muerde a X»); el
  «¿se suelta?» sale recién al cerrarse el cuadro; los estados que no cambian no se muestran. **Por qué la cura robada salía dos veces:** la vista
  previa del inicio del turno (que solo mira) también la mandaba → a quien lanzó la sanguijuela le llegaba DOS veces (+6 en vez de +3) y salían dos
  avisos y dos líneas en la Mesa; ahora la vista previa no manda nada (`ui.simular`, comun/ficha-mantenimiento.js). «4 turnos → 4 turnos»: no era un
  error (lo recién puesto no baja en su primer inicio de turno, P177). Probado con Rockardo (copia) y un creep con Sanguijuela, las dos cuentas.
- **✅ hecho (2026-11-14) — 🔧 Dos arreglos chicos.** (1) Regla del dueño: «romper armadura a alguien sin armadura no debería ser posible» → un
  personaje sin piezas de armadura puestas ya no recibía nada (quedó con el texto «Rompe armadura: no tiene armadura que romper»); un creep con su equipo
  en vivo y sin ninguna pieza de armadura, tampoco (`EstadosAplicar.creepTieneArmadura`, sin escribir nada; un creep viejo sin equipo, como siempre).
  Los errores 400 eran reintentos de transacciones de Firebase («Commit failed-precondition»: dos pantallas escribiendo el mismo documento a la vez);
  Firebase reintenta solo y la escritura entra (verificado: el Derribar y la Sanguijuela llegaron igual). No se repitieron con Derribar sobre un
  personaje. (2) Abrojos, Cordón oculto y Polvo cegador ya no dicen «del pícaro» sino «de quien los puso / lo tendió / las escondió».
- **✅ hecho (2026-11-14) — 💀 A alguien en 0 de vida no se lo ataca** (dueño, 2026-11-14: «corregirlo como sugerís»). Un token en 0 de vida (caído) no se
  puede elegir como objetivo de un ataque ni de una habilidad dirigida contra un rival: si se intenta, aviso «está caído» y no se abre el duelo (sin
  «Elegí cómo te defendés»). Tampoco da ni recibe ataques de oportunidad (ni cuando alguien lo arrastra al lado de rivales). Curas y lo que lo levanta
  (revivir, Ankh, Pacto…) siguen funcionando. Probar en el mapa con las dos cuentas.
  *Resultado:* `tokenFueraDeCombate(id)` (js/98: iniciativa o vida en 0, también invocaciones). Al elegir objetivo (js/13) un caído no brilla y, si se lo
  toca, «💀 X está caído: no se lo puede atacar. Elegí otro.» (también con el objetivo ya elegido); lo que es para un aliado o una cura sigue igual. El
  ataque de oportunidad (js/17) no lo da ni lo recibe un caído (ni el aviso de oportunidad negada). El Barrido y las áreas ya lo salteaban. Probado en el
  mapa con las dos cuentas: el GM no pudo elegir a Prueba Uno en 0; Prueba Uno en 0 se alejó del Verdugo pegado sin oportunidad; Prueba Uno vivo se
  alejó del Verdugo en 0 sin oportunidad (capturas `scratchpad/chance-caido/01…09`).
- **✅ hecho (2026-11-14) — 🎲 Carteles de chance: de dónde sale el número** (dueño, 2026-11-13, con la captura de Reflejos: «¿el valor
  de "5 o más" de dónde sale?»). En los carteles de chance de una pieza de equipo (Reflejos de mangosta, Retirada limpia, Recuperarse rápido…) mostrar
  qué pieza la da, su porcentaje y qué número hace falta: «Reflejos de mangosta (Botas de zapador, 33 %) · 1d6 = 5 (sale con 5 o 6)». Solo texto.
  *Resultado:* `Combatiente.chanceSale` («sale con 5 o 6») y `chanceEtiqueta` («Reflejos de mangosta (Botas de zapador, 33 %)»); la ficha publica de qué
  pieza sale cada chance (`resumen.chanceDe`: Retirada limpia, Inamovible, Recuperarse rápido, Reflejos) y el GM la saca del equipo y las pasivas del
  creep (`chanceFuente`, js/21). Cambiados: el cartel común de chances (Retirada, Inamovible, Recuperarse), Reflejos (js/23), Inamovible en las trampas
  (js/19) y en el cuadro del duelo, y las líneas de la Mesa. Probado en el mapa: Retirada limpia (Bombacha de gaucho matrero, 50 %) · «1d6 = 2 (sale con
  4, 5 o 6) → no salió»; Reflejos de mangosta (Botas de zapador, 33 %) · «1d6 = 4 (sale con 5 o 6)». Una ficha que no se volvió a guardar todavía no
  publica la pieza: sale «(33 %)» sin nombre hasta que se guarde. Capturas `scratchpad/chance-caido/41…58`.
- **✅ hecho — ⚡ Varita de chispa eléctrica: 20 % de Parálisis a todos los que toca** (dueño, 2026-11-12: «ponele 20 % a
  todos los que toca, el primero y los saltos»). Antes: 25 % al primero; los saltos, solo daño. Ahora 20 % (9–10 en d10) al primero, en los efectos
  del duelo, y a cada salto, cada uno en su cuadro del duelo de a uno (`cadena.efectos`, como la Varita del relámpago), lo tira quien la usa; en el agua,
  el doble. Probado en el mapa (mapa propio, 3 ratas): J1 tiró la chance de cada salto («Tirar el efecto (1d10)») y aplicó la que entró.
- **✅ hecho — 🎲 El d2 (moneda) mostraba otra cara que la del log** (dueño, 2026-11-12). Dos causas, medidas con la librería real (dice-box-threejs
  0.0.12, cargada local): (1) la moneda de la librería lee mal su cara de arriba (la geometría del cilindro no sigue la cuenta de caras de los
  demás dados) y además los dados que llegan después la dan vuelta; (2) dos tiradas seguidas en la misma caja: la segunda vuelve a simular la
  física y la primera cae en otra cara (7 de 10 mal con 300 ms de diferencia). Arreglo: **no se usa más el d2** (el dueño: «las tiradas de par o
  impar podemos hacerla con un dado de 6 u 8»): el 50 % se tira con d6 (4 a 6), la Moneda Re-Roll es par/impar en d6, los 86 ítems del
  catálogo y los creeps viejos pasaron a «(4–6 en d6)», y un efecto guardado con 2 caras se tira con d6 (`EfectosGolpe.normalizar`); y las
  tiradas de una misma caja de dados 3D van de a una (`dadosTirar`, `c.cadena`).
- **✅ hecho (2026-11-12) 🪤 Trampas con el GM desconectado** (dueño, 2026-11-12, probando Reflejos en «Prueba · Carteles»): Rockardo (copia) pisó
  la Trampa de oso con la pantalla del GM cerrada y quedó trabado en «⏳ el GM tira el daño de la trampa…». Hecho (`vtt-hexgrid/js/16`, `js/19`, `js/06`):
  1. **El paso pendiente vuelve a aparecer** cuando entra después la pantalla a la que le toca (como el sigilo): las trampas sin terminar de la última
     media hora se vuelven a mostrar; cada 3 s se revisan por si recién cargaron los tokens.
  2. **Quien espera tiene «✋ Resolver a mano»** en el cartel de espera a los 5 s (o «✋ Lo aplica la mesa» / «▶ Seguir desde acá», según el paso).
  3. **⏳ Pendientes N** abajo a la derecha del mapa: la lista de las trampas que esperan una tirada (las tuyas; el GM, todas) con «Abrir».
  4. **Se queda en la casilla de la trampa**: en el mapa de prueba (con la oportunidad de la rata, «Seguir sin esperar» y Reflejos) el token siempre
     frenó en la trampa. El de Rockardo muestra que lo movieron DESPUÉS, desde la trampa a la casilla de al lado (su último camino es trampa → siguiente),
     algo que se podía porque la trampa seguía trabada sin dejarle el Inmovilizado. Ahora, mover a quien tiene una trampa sin terminar pregunta
     «🪤 Trampa sin terminar… ¿Moverlo igual?» (Se queda / Moverlo igual).
  5. (Pedido extra) **«Aplicar el daño» muestra la cuenta**: «🧮 9 de daño − Defensa 4 = 5 a la vida» (con la Defensa real, la especial, la resistencia,
     los escudos y la Vida extra) y el botón dice lo que entra a la vida: «💔 Aplicar el daño (5)». Probado con Defensa 0 y Defensa 4.
  Capturas `trampa-gm-*`.
- **✅ hecho (2026-11-12) 🦶 Inamovible al cuadro del duelo** (dueño, 2026-11-11, revisando el bloque 4 en «Prueba · Carteles»): cuando empujan o tiran de alguien con
  una pieza Inamovible, la chance se tira en el cuadro del duelo de siempre (una tirada sin oponente, como las chances de la tanda 3), con el botón
  para **quien maneja al empujado** (su jugador; el GM para un creep; el GM tira por el ausente) y el «Aplicar» de siempre. Hoy es un cartel propio
  que tira la pantalla del GM que aplica el empujón (`vtt-hexgrid/js/21`/`23`).
  **Hecho:** `inamovibleSale` (js/21) abre el cuadro del duelo con una sola tirada para quien maneja al empujado y el «Aplicar No se mueve» (efecto
  `firme`, comun/duelo.js: no pone estado). El empujón sigue igual. Probado en el mapa: J1 tiró por Prueba Uno con Botas de ancla (50 %): con un 6 no
  se movió; con un 1 lo empujó 2 casillas. Con 100 %, oculto o si el cuadro no abre, queda el cartel de antes.
- **✅ hecho (2026-11-12) 🎮 El GM controla a un personaje** (dueño, 2026-11-11: «el aviso de que el GM está controlando a Rockardo debería estar visible
  siempre, sí, pero además un jugador no debería poder usar su propio token mientras lo controla el GM… sólo observar»). Mientras el GM tiene el 🎮
  control de un personaje: (1) en la pantalla del jugador dueño, un aviso fijo y siempre visible «🎮 El GM está manejando a <nombre>: las tiradas le
  salen a él»; (2) el jugador no puede usar ese token ni su Botonera (moverlo, atacar, habilidades, ítems, duelos de ese personaje): solo mirar.
  Al soltar el control, todo vuelve. (Surgió probando las trampas: el cartel de Rockardo le salía al GM.)
- **✅ hecho — Contraataque antes del Bloqueo** (dueño, 2026-11-11): con la habilidad Contraataque, al ganar el Parry se pregunta «¿contraatacás?»
  antes del Bloqueo; Sí → sin Bloqueo y sin daño, y se abre el contraataque; No → el Bloqueo de siempre. Devolver gentileza, sin cambios.
- ✅ hecho · **La Percepción siempre incierta** (dueño, 2026-11-11: «siempre que se tira Percepción, que no se sepa bien para qué… "Fulano
  siente un movimiento extraño" o "algo le parece inusual"… no importa si es el máster o un jugador… quizás el jugador está haciendo una acción
  incierta, como colocar una trampa»). Todo pedido de Percepción nombra solo a quien percibe (`Combatiente.percepcionIncierta`, 4 frases); el
  detalle, plegado y solo para el GM («ℹ detalle»). También percibe un personaje (cartel a su jugador, el GM tira por él si no está) y poner
  una trampa en la zona de alerta de un rival le pide Percepción a ese rival. Probado en el mapa.
- **✅ hecho — tres correcciones del dueño (2026-11-11):**
  - **A · Modo narrativo:** un token con un estado que traba el movimiento **se mueve igual**, preguntando al soltar «¿Moverlo igual?».
  - **B · Sigilo:** vuelve a ser **una tirada por paso** en la zona de alerta (cada paso, su cartel; si lo descubren, se cortan los que quedan).
  - **C · El visible sin Percepción aumentada** que **termina** el movimiento con un escondido en su zona de alerta: la tirada de verdad (Percepción
    de quien se movió → Sigilo del escondido), en lugar del aviso anónimo de la Mesa. De pasada, nada. No probado en el mapa (el dueño estaba
    probando con el mapa activo y el modo es global): pruebas automáticas.
5. **✅ hecho — Choque por empujón con botón** (dueño, 2026-11-11: «claro, es así»). Contra algo sólido, el empujado tira **su** Constitución
   (una por cada casillero que le faltó recorrer) y se la come él; contra otro token, cada uno tira **su propia** Constitución ×N, que es el daño
   que le hace **al otro**. Cada uno resta su Defensa. En el cuadro del duelo de siempre (`danoDuelo`, js/78), con el GM por quien no está y la
   salida a mano.
6. **✅ hecho (2026-11-11) Modo narrativo: los estados que traban el movimiento frenan igual** (dueño, 2026-11-11: «así»). Fuera del
   combate moverse no cobra No2, pero con Inmovilizado (también la Prisión de hielo), Sentado, Stun / Sueño o Congelado el token no se arrastra:
   el aviso «No te podés mover ahora (…: aunque el mapa esté en modo narrativo, no se mueve; si hace falta, el GM lo mueve con 🦶 Mover libre,
   tecla M)». Rengo no cambia nada. `Combatiente.trabaNarrativo` + `vtt-hexgrid/js/06-mouse.js`. (Salió de la prueba del dueño con la Red de
   caza: en modo narrativo Larry se movía igual.)
7. ✅ **hecho (2026-11-11)** · **Saque rápido.** La chance se tira sola; si sale, un **Aviso** al jugador («Saque rápido: sacaste <consumible> sin gastar No2»); si no sale,
   solo la Crónica y la Mesa.
8. ✅ **hecho (2026-11-11)** · **Sigilo.** Con los disparadores que ya existen (verificarlos, no cambiarlos): si el escondido se mueve y entra en la zona de alerta de alguien →
   Percepción; si se mueve el visible, solo con Percepción aumentada se frena a tirar cuando un escondido queda en su zona de alerta; si no, el
   sigilo se corta solo si el escondido queda en su cono de visión directa en ese movimiento. **Si el escondido es un creep:** como hoy, el GM tira a
   escondidas. **Si es un personaje y lo puede percibir un creep:** al GM le aparece «<creep> percibe movimientos cerca — tirá Percepción» y tira la
   Percepción del creep; después **el jugador tira su Sigilo con su botón**, a la vista solo de él y del GM.
4. **✅ hecho (2026-11-11) Recargos del sobrepeso** (dueño, 2026-11-11): con Sobrepeso, te pases lo que te pases (+1 fijo, «por ahora»): el Parry cuesta 2
   No2 (1 + 1), «Poner escudo» contra un disparo también 2, el dodge roll lo de moverse + 1, y el primer Parry con Parada fácil cuesta 1 (solo el
   recargo). La Evasión sigue igual (−1 por punto de más, o 1 No2 para evitarlo).
   Además (dueño, con captura: «si la penalidad de −5 es por sobrepeso, debe ser claro»): cada botón de defensa dice de dónde sale cada
   penalidad (la cuenta del sobrepeso —lo que pesa el equipo y la Carga máxima— y «Modificado por: …» con los estados). El dodge roll con
   sobrepeso no se probó en el mapa.
3. **✅ hecho (2026-11-11) Parar un disparo con el escudo gasta 1** (dueño, 2026-11-11: «parar un proyectil con un escudo, tirando Destreza, sería un
   "parry"; si es exitoso, implica que la flecha queda clavada en el escudo y se pierde 1 punto de durabilidad»). Contra un disparo, «Poner
   escudo» ganado → el escudo pierde 1 (con el aviso «pasó de N a N−1»); el botón lo avisa antes de elegir. **Corrección del dueño (mismo día):**
   «al recibir un disparo, las opciones son esquivar o parar con el escudo; no es lo mismo que el bloqueo del parry: si fallás el parar con el
   escudo, la flecha pasa de largo y no le baja la durabilidad» → «Poner escudo» perdido = el disparo pega normal, sin Bloqueo y sin desgaste.
   El Parry cuerpo a cuerpo ganado sigue sin gastar.
1. **✅ hecho (2026-11-11) Durabilidad — el aviso del Bloqueo perdido** (dueño, 2026-11-11: «el aviso está ok»): al perder el Bloqueo, al personaje le llega
   «Perdiste el Bloqueo: la durabilidad de tu <ítem> pasó de N a N−1» (y la advertencia si queda 1 / se rompe); el cuadro del duelo muestra «de N a
   N−1». **Regla confirmada:** un Parry o un Bloqueo **ganados** no gastan; solo se gasta 1 al **perder el Bloqueo**. La Defensa no baja (eso es
   solo Romper armadura).
   *Resultado:* al jugador le llega el cartel «🔧 Perdiste el Bloqueo: … pasó de N a N−1» (+ toast y recordatorio en la Mesa); el cuadro del
   duelo dice «pierde 1 punto de durabilidad: de N a N−1 (de máx) · la Defensa no baja». Probado en «Prueba · Escudo de rayo»: perdido 6 → 5;
   ganado, sin desgaste.
2. **✅ hecho (2026-11-11) — Durabilidad: 6 por punto de Peso para todo** (armas, escudos y armaduras), mínimo 6 (dueño, 2026-11-11: «la durabilidad está ok»).
   «Resistente ×N» / «Frágil ×N» siguen sumando/restando encima; las piezas ya gastadas conservan lo gastado y ganan el margen nuevo. Revisar
   el precio de reparar.

- **✅ hecho (2026-11-29) — 🐞 A veces, después de «▶ Iniciar combate», el combate queda como sin iniciar** (visto una vez en la pasada de pruebas del
  2026-11-21; no se pudo repetir en tres intentos). Qué pasó: el GM venía de mirar otro mapa («Prueba · L7 L8») y volvió al publicado; armó el
  orden con un **creep primero** (Peleador 5, Blanco J1, Blanco J2), apretó Ordenar → «▶ Iniciar combate» → «⚔ Pasar a Combate e iniciar» →
  «Empezar registro nuevo». La Mesa dijo «▶ Empieza el combate · todos arrancan con los No2 llenos» **sin nombrar de quién era el turno**, y
  unos segundos después el botón «▶ Iniciar combate» estaba otra vez a la vista y ▶ Siguiente avisaba «el combate todavía no se inició».
  Apretando de nuevo, anduvo. Sospecha (sin confirmar): el orden de turnos se guarda entero cada vez (`guardarIniciativa`, vtt-hexgrid/js/04), y
  una pantalla que guarda con lo que tenía de antes puede pisar lo que otra acaba de guardar; o la pantalla del GM, recién cambiada de mapa,
  todavía no tenía cargado el token del primero. Qué mirar: que cada guardado del orden toque solo lo suyo (o que revise antes de pisar), y
  probarlo cambiando de mapa justo antes de iniciar. No es grave (se vuelve a apretar), pero recarga los No2 dos veces.
  *Segundo intento (2026-11-21, sin tocar código):* **no se repitió** en 6 intentos más (creep primero, el GM recién vuelto de «Prueba · L7 L8»,
  con esperas distintas, y una vez con todo el antecedente: «Finalizar combate → Publicar» mirando el otro mapa y enseguida un combate nuevo).
  En todos arrancó bien, con «turno de Peleador 5» en la Mesa y un solo guardado del orden. Lo que se vio: (1) desde que se aprieta «Empezar
  registro nuevo» hasta que el combate figura iniciado pasan **entre 7 y 10 segundos** (llena los No2 de todos, uno por uno); en ese rato el
  botón sigue a la vista y ▶ Siguiente avisa que no se inició: si se mira ahí, parece que no anduvo. (2) Leyendo el código hay un camino que da
  exactamente lo que se vio: si al mapa le llega un «volvió a narrativo» después de iniciado, la pantalla del GM marca el combate como sin
  iniciar (js/04, el escucha del modo); eso solo lo escribe el cierre de «Finalizar combate», y no se logró que llegue tarde. (3) Que la Mesa no
  nombre de quién es el turno pasa cuando el primero es un creep que los jugadores todavía no conocen (es a propósito). Queda en cola: si
  vuelve a pasar, anotar si el mapa quedó en narrativo o en combate (eso dice cuál de las dos sospechas es).
  *2026-11-21, tanda 5:* para lo de (1) quedó el «⏳ Iniciando combate…» (la entrada de abajo): en esos segundos el botón está apagado y dice qué
  hace, y ▶ Siguiente no se puede apretar. En 4 inicios más de esta tanda no se repitió.
  *Resultado (2026-11-29; el dueño aprobó «la misma solución que a la ficha: no pisar lo que cambió otro»):* **se reprodujo**: con el orden
  armado (creep primero), el Jugador 1 perdió la conexión unos segundos, el GM inició el combate y el jugador, todavía con lo de antes, cambió el
  número de su fila: al volver la conexión, su pantalla guardó el orden entero y el combate quedó «sin iniciar» (el botón «▶ Iniciar combate» otra
  vez a la vista, el paso de vuelta en 0). Ahora **ninguna pantalla pisa lo que cambió otra**: todas las escrituras del orden (▶ Siguiente,
  Ordenar, Iniciar, Traer tokens, ▲▼, el número de una fila, la ✕, el ➕, las invocaciones que entran, la Demora, el sobrepeso, los efectos de
  orden…) pasan por una sola función que mira lo que hay en Firebase justo antes de escribir y escribe solo lo que esa pantalla cambió; el turno
  queda con quien lo tenga, aunque otra pantalla haya sumado o sacado filas. Además: «▶ Iniciar combate» no se hace dos veces (si ya estaba
  iniciado, avisa y no vuelve a llenar los No2); recién cambiado de mapa, espera a tener leídos el orden y los tokens; la Mesa dice siempre de
  quién es el primer turno («turno de X», o «turno del GM» si es un creep que no se ve; P407); y el «volvió a narrativo» que apagaba el combate
  vuelve a mirar en Firebase que de verdad esté en narrativo. Probado con clics en «Prueba · General» (GM, J1, J2): el mismo caso de antes ya no
  pisa nada; el GM vuelve de «Prueba · L7 L8» y aprieta Iniciar enseguida → arranca bien, con «turno de Warrior · Hachero»; un segundo Iniciar no
  hace nada; ▶ Siguiente del GM y a la vez el Jugador 2 cambia su número → quedan los dos; «Terminar mi turno» del Jugador 1 a la vez que el
  Jugador 2 cambia su número → los dos; el ➕ de la Abeja a la vez que el Jugador 1 cambia su número → los dos, con el turno en su lugar; ronda 2
  con la Abeja acomodada. Ojo: una pantalla sin conexión ya no guarda el orden «para después» (avisa «No se pudo guardar el orden de turnos»).
  1 prueba automática nueva (1296). `comun/orden-turnos.js` (`mezclarGuardado`), `vtt-hexgrid/js/04`. Sin cambios en las reglas de Firestore.
- **✅ hecho (2026-11-21) — ⏳ Cartel «iniciando…» en «▶ Iniciar combate»** (dueño, 2026-11-21: «poné un cartel de iniciando durante esos segundos
  que tarda»). Entre «Empezar registro nuevo» y que el combate figure iniciado pasan 7 a 10 s; en ese rato el botón seguía a la vista y
  «▶ Siguiente» avisaba que no se había iniciado.
  *Resultado:* desde que se elige cómo empezar, el botón queda apagado, con una franja que corre, y dice qué está haciendo: «⏳ Iniciando
  combate… pasando el mapa a Combate», «…llenando los No2 (3 de 5)», «…empezando el turno del primero». Los otros botones del orden de turnos
  quedan apagados y, si igual se llega a ▶ Siguiente, avisa «el combate se está iniciando». Un segundo clic no hace nada (una sola línea «▶
  Empieza el combate» en la Mesa). Si falla, avisa («No se pudo iniciar el combate… probá de nuevo») y el botón vuelve a quedar apretable.
  Solo lo ve el GM (los jugadores no tienen ese botón). Probado con clics en «Claude · pruebas 2» (GM, J1, J2): con «Pasar a Combate e
  iniciar» y con «Iniciar sin cambiar el modo»; la falla se forzó por código (el guardado del orden devolvió «no se pudo» una vez) y el segundo
  intento anduvo. 966 pruebas automáticas en verde. `vtt-hexgrid/js/04`, `mapa.css`.
- **✅ hecho (2026-11-21) — 🌫 El cartel de arriba de una zona, más preciso** (dueño, 2026-11-21: «habría que ajustarlo para que sea más
  preciso»). Decía siempre «la sufre quien entra y quien sigue adentro en el Mantenimiento», también para el hielo de la Varita de la ventisca.
  *Resultado:* el cartel saca la frase de la misma cuenta que la tarjeta de «Ver detalle» (`ZonaDetalle.cuandoEtiqueta`, comun/zona-detalle.js):
  «se dispara al entrar y, mientras sigan adentro, cada vez que se pasa de ronda»; el hielo de la varita, «se dispara en cada paso que dan
  adentro (quedarse quieto no la dispara)»; una que solo importa al entrar, «se dispara al entrar o cruzarla (quedarse quieto adentro no la
  vuelve a disparar)»; una de curación, «cura a los aliados de quien la puso que estén adentro, en cada pulso»; una luz, «ilumina…». Visto con
  clics en una zona común del GM, una de «solo al entrar» y el hielo de la varita (con la primera redacción; la frase final, igual a la de la
  tarjeta, quedó cubierta por la prueba automática nueva y no se volvió a mirar en el mapa). 1 prueba automática nueva.
- **✅ hecho (2026-11-21) — 🔮 Anillo de Foco Arcano igual que el de Puntería certera** (dueño, 2026-11-21: «habría que programarlo igual que el
  de puntería certera»).
  *Resultado:* ya compartía la pieza (comun/quieto.js, js/126). Probado con clics en «Claude · pruebas 2» (el anillo y una Varita de misiles
  dados a Blanco J1 por datos, y sacados al final): ronda 1 sin bono; al empezar la ronda 2, el cartel «🔮 Foco» sobre el token (jugador y GM);
  el aviso antes de moverse y Cancelar (se queda y no gasta); que lo mueva el GM con Mover libre no lo apaga; «Moverme igual» lo apaga en las
  tres pantallas (queda anotado en la partida). **Faltaban tres cosas, arregladas:** la Varita de misiles y las áreas no sumaban el +2; la
  declaración del cuadro no lo decía (ahora «💍 Foco: +2 PdG.Esp»); el aviso decía «Foco activa… la perdés». Dudas: P266 (el ataque de
  oportunidad se pregunta antes que el aviso) y P267 (qué tiradas cuentan). Sin ver: una habilidad de área de un personaje, un creep o una
  invocación con el anillo, Dash / Salto / Parpadeo.
- **✅ hecho (2026-11-21) — 📐 El menú de la izquierda de la ficha, como columna fija** (dueño, 2026-11-21, con captura: «este menú lateral en la
  ficha queda desprolijo. Qué tal dejar directamente una columna de ese ancho que efectivamente desplace el resto de la ficha. Que la columna
  quede fija y la ficha sí scrollee si fuera necesario»).
  *Resultado:* en la ficha y en GM Tools (comparten comun/dock-izq.css) el menú es una columna de 56 px, de alto completo, fija; la página
  empieza a su derecha y scrollea normal (ya no tapa «Puntos de vida», Constitución ni la foto; en GM Tools tapaba el borde de la primera
  tarjeta de creep). Los botones muestran solo el ícono y, al pasar el mouse, se abren con el rótulo entero (antes asomaba media letra); los
  paneles (Exp y Job, DDE, Personajes) se siguen abriendo a la derecha; los botones apagados quedan opacos. Embebidas en el mapa no queda el
  hueco. Probado con clics en la ficha suelta de Blanco J1 (ventana de 900 px y de 1920; arriba, al medio y al fondo; paneles Exp y Job, DDE y
  la ventana de Equipo) y en GM Tools (1100 px, scrolleado, con Personajes abierto). Capturas de antes y después. No se adaptó a celular.
- **✅ hecho (2026-11-21) — 🔁 Turnos, caídos y resurrección (pedidos del dueño, 2026-11-21)**. Todo se prueba en «Claude · pruebas 2».
  1. **«⏭ Pasar de ronda» en el orden de turnos (solo GM)**: «me gustaría, en el menú de iniciativa y orden, agregar un botón para el GM que diga
     PASAR DE RONDA, que se saltee todos los turnos pendientes de la ronda y vuelva al primero. Sobre todo me sirve para cuando estoy haciendo
     pruebas, pero podría llegar a suceder que lo necesite durante un juego».
  2. **Turno libre**: con clic en un nombre del orden se le puede dar un turno libre. «Cuando esa persona pone "terminar turno", ¿el juego te
     llevaría al que está inmediatamente después del del turno libre, o retoma la ronda de turnos como venía antes de otorgarle el turno libre?
     Debería ser la segunda». Ver cómo está y dejarlo así.
  3. **P257 decidida**: «un caído queda como estaba al caer. Mismos nitros, no hay recarga ni regeneración de nada» (también en «▶ Iniciar
     combate»). «También al momento de morir se le eliminan todos los estados alterados».
  4. **Resurrección con dos formas** (p. ej. Ankh y Pacto): «el juego te pregunta cuál preferís usar. Al seleccionar uno, recién ahí se muestra
     la animación». Verificar que la animación no salga antes de elegir; probar con clics «¿Con qué volvés?» eligiendo entre dos formas.
  5. **Invocaciones** (dato del dueño, no tarea): «no se reviven porque al caer se desinvocan». Que la doc lo diga y sacar de los pendientes la
     prueba «invocación revivida con su ✚».
  *Resultado:* (1) **«⏭ Pasar de ronda»** en el pie del orden de turnos, solo el GM: si quedan turnos sin jugar pregunta nombrándolos («Queda 1 turno
  sin jugar en la ronda 1 (Protector 3)…»); los que faltaban pasan su turno sin jugar (como un caído que se saltea), se pasa el Mantenimiento y empieza
  el primero, con su «▶ Empieza tu turno»; Mesa «⏭ El GM pasó de ronda: se saltearon los turnos de …». También en medio de un turno libre. Lo de
  «al terminar tu turno» de los salteados: se aplica (lo más parecido a pasar esos turnos), pregunta P269. (2) **Turno libre**: ya retomaba la ronda
  como venía; probado (J1 con turno libre en el de Protector 3, «✅ Terminar turno» → vuelve Protector 3, misma ronda). (3) **Caídos**: «Iniciar
  combate» no les llena los No2; al empezar su turno, al saltearlos y al pasar de ronda no recargan ni regeneran nada ni bajan sus cooldowns (solo la
  cuenta para morir; también el ⟳ de narrativo y los creeps); **al caer se les van los estados** (personajes y creeps desde el mapa), con línea en la
  Mesa. Se tomó «morir» = caer: P270. (4) **«¿Con qué volvés?»** con Pacto y Ankh: la animación sale recién después de elegir (video). (5) La doc lo
  dice y salió de los pendientes. Probado con clics (GM, J1, J2); por datos: los estados, No2, Pacto y Ankh de J2, el Sangrado del creep, el orden de
  turnos «por iniciar» y la vida a 0 (con la función del «HP directo»). 3 pruebas automáticas nuevas (969).
- **✅ hecho (2026-11-21) — 🎯 Apuntada de las ballestas, compartida entre pantallas** (dueño, 2026-11-21: «arreglalo también»): tiene la misma «memoria de
  una sola pantalla» que tenía la Puntería certera; dejarla como quedó esa (lo que se movió, compartido; que te muevan no cuenta).
  *Resultado:* la Apuntada y la Apuntada firme leen lo anotado en la partida, como el anillo (js/126, `Quieto.apuntada` / `apuntadaFirme`). Probado
  con clics con la Ballesta de guerra (Apuntada +2) de Blanco J1: J1 caminó una casilla en su pantalla y el GM, con 🎮 el control, disparó desde la
  suya → sin Apuntada (la memoria vieja de la pantalla del GM decía «quieto» y daba el +2); ronda nueva, sin caminar y con un 🦶 Mover libre del GM →
  «apuntada (no se movió): +2 PdG». La firme no se probó con clics (las dos ballestas con firme están archivadas; misma regla que el anillo, con
  pruebas automáticas). Sin cartel ni aviso antes de moverse: P271. Por datos: la ballesta equipada y el orden de turnos. 2 pruebas nuevas (971).
- **✅ hecho (2026-11-21) — 🔥 Muro de fuego al empezar el turno (P259 decidida)** (dueño, 2026-11-21): «el muro de fuego debería hacer daño a un
  personaje/token al iniciar el turno del mismo, si este está parado sobre el muro». Hoy el mapa lo dispara al pasar de ronda: corregir el mapa,
  y que el texto de la habilidad, el «Ver detalle» y el cartel de arriba digan lo mismo.
  *Resultado:* con orden de turnos, el muro ya no pega al pasar de ronda: al empezar el turno de cada uno que esté encima le sale el cartel «🔥 Muro de
  fuego: le toca a …» (al entrar o cruzarlo, como siempre). Sin orden de turnos, como antes. El texto de la habilidad, «Ver detalle» y el cartel de
  arriba dicen «al entrar o cruzarla y al empezar su turno adentro». Las copias guardadas en los creeps se ponen al día solas. Probado con clics en
  «Claude · pruebas 2»: el GM lo lanzó desde las Acciones de Arcano 3 (4 casillas, sobre Blanco J1); J2 entró caminando (cartel al entrar); al pasar
  a la ronda 5 el cartel salió solo a J1 (empezaba su turno), no a J2, que también estaba encima; a J2 recién al empezar el suyo. Por datos: darle
  la habilidad a Arcano 3 (en el formato viejo, para ver la puesta al día), acercarlo y sumarlo al orden. La Varita del muro de fuego no se tocó
  (P272); los que se saltean con «Pasar de ronda» no se queman (P269). 1 prueba automática nueva (972).
- **✅ hecho (2026-11-21) — 🔮 Foco Arcano y movimientos especiales con Puntería certera, con clics** (dueño, 2026-11-21: «probalo en Claude pruebas»):
  Dash, Salto, Carga, Takle, Parpadeo con los dos anillos; el Foco con un área de personaje y en un creep o una invocación.
  *Resultado:* probado con clics en «Claude · pruebas 2» (GM, J1, J2), con los dos anillos puestos por datos a Blanco J1, Blanco J2 y cuatro creeps.
  **Los cinco movimientos apagan los dos anillos** como caminar, en todas las pantallas: Dash (J1), Varita del blink (J2), y en creeps Parpadeo
  (Arcano 3), Salto (Protector 3), Takle (Blanco creep) y Carga que derriba (Peleador 5). **Faltaba el aviso antes (arreglado):** ahora, con el
  anillo activo, al tocar Ejecutar (o Atacar con la varita) sale «Tenés Puntería certera activa (+2 a PdG) y Foco activo (+2 a PdG.Esp). Si te
  movés con Dash, los perdés.» [Usarla igual] [Cancelar], antes de cobrar: Cancelar no gasta ni mueve (visto con el Dash, el Parpadeo, el Takle y la
  Carga); Usarla igual sigue como siempre (Dash, Varita del blink, Salto). **El Foco**: con el Orbe arcano de J2 (área de personaje) y la Lanza
  arcana de Arcano 3 (creep) el cuadro dice «💍 Foco: +2 PdG.Esp» y la tirada suma «+2 quieto». La Carga del Warrior (personaje) es caminar: ya
  avisaba. Sin ver: una invocación con el anillo (va por el mismo aviso). Duda nueva: P273. 1 prueba automática nueva.
  **🔥 Muro de fuego, la sospecha:** sí pega al empezar el turno — J1 50 → 41 (3d4 = 9, lo tiró el GM por Arcano 3) y J2 50 → 45, más la Quemadura.
  Lo engañoso era el cartel («No hay nada que tirar: se aplica lo que deja la zona»): ahora dice «No hay tirada para resistirla: le entra 3d4 de
  daño de fuego y Quemadura (3 turnos). El daño lo tira Arcano 3.» (vale para toda zona sin tirada). 1 prueba automática nueva (974).

- **✅ hecho (2026-11-22) — 🎨 Color de la columna de la izquierda** (dueño, 2026-11-22: «el fondo blanco no me gusta. Quisiera que fuera un fondo
  similar al del resto de la ficha, solo que un poco más claro»). Se le mandaron tres muestras (A suave `#261E23`, B media `#30262C`,
  C marcada `#3C3037`, en `.dock-izq` de `comun/dock-izq.css`). *Resultado:* eligió la A («me gusta la intensidad de la opción A»):
  `#261E23` en la ficha y en GM Tools (`?v=20261122fondoA`). La muestra se sacó con ese mismo color sobre la ficha de Blanco J1.
- **✅ hecho (2026-11-22) — 🪟 Carteles encimados al empezar el turno** (dueño, 2026-11-22, con dos capturas: «esta superposición de menús no me gusta. No
  entiendo bien en qué contexto suceden, así que para corregirlo debería entender eso»). Pasa cuando al empezar tu turno salen dos cosas a la
  vez: el «▶ Empieza tu turno» (No2, regeneración…) y el cartel de una zona en la que estás parado (Muro de fuego). Explicarle el contexto
  y proponer (por ejemplo, que la zona sea un paso más adentro de «Empieza tu turno», o que salgan uno después del otro); programar lo que elija.
  **Elegido (dueño, 2026-11-22): A** — la zona pasa a ser un renglón más dentro de «▶ Empieza tu turno» (debajo de los No2), con su botón
  para tirar el daño: un solo cartel con todo lo que pasa al empezar el turno.
  *Resultado:* un solo cartel. Las zonas de «al empezar su turno» ya no abren el suyo: van como renglones de «▶ Empieza tu turno» (debajo de los
  estados, la vida y los No2), una por zona, cada una con su botón («🔥 Tirar el daño (3d4)» o «🎲 Tirar Res.Esp para resistir…»). El botón se
  habilita después de «✔ Aplicar» (primero lo del turno, después la zona: P274); con zonas pendientes, «✔ Aplicar» ya no cierra la ventana. Al tocar
  el de la zona, la ventana se aparta y queda a la vista el cuadro del duelo de siempre (el daño lo tira el GM o el dueño de la zona; el jugador ve el
  cuadro «esperando que Arcano 3 tire el daño…» y aplica); cuando el cuadro se cierra, la ventana vuelve con el resultado («9 de daño de fuego (lo
  tiró Arcano 3; entraron 9) · Quemadura») y «Entendido». **Y nunca tapa un cuadro del duelo**: si se abre otro (la zona de una invocación, un
  ataque), se aparta sola y vuelve al cerrarse. Si el GM lo aplica por él o se aplica solo al pasar el turno, la zona sigue con su botón (se puede
  tirar igual); si la zona se fue antes de tirar, dice «ya no está: no pasa nada». Un creep sigue con el cartel de siempre (no tiene esa ventana).
  Probado con clics en «Claude · pruebas 2» (GM, J1, J2), con capturas de antes (la versión publicada) y después, en la pantalla del jugador y en la
  del GM (con 🎮 el control de J2): J1 50 → 46 (3d4 = 4) + Quemadura 2; J2 50 → 43 (7) + 2; dos zonas a la vez (el Muro y una Nube con tirada para
  resistir: dos renglones; Res.Esp 4 contra 8, no resistió, 1d4 + Pajaritos); «▶ Aplicar por él» del GM; pasar el turno sin tirar; un turno sin zona
  («✔ Aplicar» la cierra, como siempre). **Arreglado en el camino:** el cuadro del daño de la abeja (fuera del orden) se abría debajo de la ventana.
  Por datos: darle el Muro de fuego a Arcano 3, acercarlo, el orden de turnos, mover a J2 fuera del muro y la Nube de prueba. Sin ver: lo de
  `docs/pruebas-en-el-mapa.md` (2026-11-22). Dudas: P274 (el orden) y P275 (la abeja fuera del orden sigue con su cartel aparte). 5 pruebas
  automáticas nuevas (979).
- **✅ hecho (2026-11-22) — 👥 y 🎭 del mapa, ¿unificarlos?** (dueño, 2026-11-22: «¿no son medio redundantes? ¿No podrían unificarse? Escucho
  opiniones y sugerencias»). Mirar qué hace cada uno y proponer.
  *Propuesta enviada (2026-11-22), espera decisión:* hoy 👥 (cabecera) lista las fichas (abrir, ✕ del GM) y suma «🎭 Ponerlo en el mapa»
  a los personajes propios sin token; 🎭 (borde izquierdo) al jugador le abre «Nuevo token» (con «⬇ Traer mi token») y al GM un menú
  (＋ Token nuevo, 👥 Traer jugadores…, 👹 Traer creeps…). Lo repetido: poner tu personaje en el mapa (dos lugares) y «traer jugadores».
  **A (recomendada):** un solo botón «👥 Personajes y tokens» con una fila por personaje (📜 abrir ficha · en este mapa ✔ / 🎭 ponerlo ·
  GM: ✕) y, abajo, solo para el GM, «👹 Traer creeps…» y «＋ Token suelto (NPC u objeto)»; se saca el 🎭 del borde. **B:** dejar los dos
  pero cada uno con lo suyo: 👥 = solo fichas; 🎭 = solo tokens.
  **Elegido (dueño, 2026-11-22): A, con dos cambios:** «que el botón esté en el menú lateral izquierdo» (no en la cabecera) y «que a los
  jugadores también se les ofrezca la opción de agregar un token suelto. Que le puedan cargar una imagen, un nombre y una descripción».
  *Resultado:* un solo botón **👥** en el menú de la izquierda (donde estaba el 🎭), que abre «Personajes y tokens»: una fila por personaje (📜 su
  ficha · «✔ en el mapa» o «🎭 Ponerlo en el mapa» · el GM, ✓/💤 y la ✕), sus invocaciones debajo, y abajo «＋ Token suelto» para todos y, para el
  GM, «👥 Poner a todos los que faltan…» y «👹 Traer creeps…». Salieron el 👥 de la cabecera y la ventana «＋ Token nuevo». El token suelto lleva
  imagen, nombre y descripción; la descripción se lee al pasar el mouse y en su tarjeta 🪪; lo editan y lo borran quien lo puso y el GM.
  **Hay reglas de Firestore para pegar** (el campo descripción); sin ellas, crear o guardar con descripción avisa y no se hace. Probado con clics en
  «Claude · pruebas 2» (GM, J1, J2): el panel de los dos lados, poner un personaje (el jugador el suyo; el GM el de J2 a su nombre), la ✕ cancelada,
  traer un creep, «Poner a todos los que faltan», un token suelto de J1 con imagen y nombre que J2 y el GM ven, que J2 no puede borrar ni editar, que el
  GM renombra y que J1 saca. Sin ver de verdad: la descripción con las reglas pegadas (`docs/pruebas-en-el-mapa.md`). Dudas: P276 y P277. 5 pruebas
  automáticas nuevas (984).
- **⏸ en pausa (2026-11-22: «dejarlo como está hasta que lo charle con mis colegas») — 🗡 ¿Los ataques de oportunidad cuentan como por la espalda?** (dueño, 2026-11-22: «si no, evaluar el caso»). Contarle cómo
  está y, si no cuentan, proponer.
  *Cómo está (2026-11-22):* el ataque de oportunidad usa la regla general de la espalda (+1 PdG si quien ataca está en el punto ciego de quien se
  aleja; desde el sigilo, su defensa vale 1), mirando hacia dónde mira el token en ese momento. Pero el movimiento se frena en el último casillero
  pegado al rival, con la orientación que traía: si se aleja desde donde estaba (el caso común), sigue mirando al rival y no cuenta. *Propuesta:*
  **A:** toda oportunidad cuenta como por la espalda; **C (recomendada):** cuenta si el paso con el que se iba lo alejaba del rival (le da la
  espalda); si se iba de costado, no; **B:** dejarlo como está.
- **✅ explicado (2026-11-22) — 🔫 ¿Hay arcabuces?** (dueño, 2026-11-22: «contame cuáles. Ni sé qué es un arcabuz»). Listar los del catálogo, explicar qué
  son, y retomar P265 con eso.
  *Resultado:* un arcabuz es un arma de fuego antigua, larga, de pólvora y mecha (la abuela del mosquete y del rifle). En el catálogo hay
  cinco armas de pólvora: Arcabuz de cubierta, Arcabuz de mecha, Pistola de chispa, Pistola de duelo de plata y Trabuco del contrabandista; las
  cinco están **archivadas** (del catálogo viejo: no salen en las tiendas) y ninguna tiene Recarga, por eso la maestría de ballestas no les suma.
  La pólvora quedó pendiente en `docs/rework-armas-rango.md` («no se esquiva, se apunta»). Propuesta: P265 espera a que toque la pólvora en el
  rework. **Ok del dueño (2026-11-22):** «me parece bien».
- **✅ hecho (2026-11-22) — 🛡 Aguante de trinchera con cualquier daño** (dueño, 2026-11-22: «debería contemplarse para cualquier daño que tenga en cuenta
  esas defensas, independientemente si es trampa, ataque u otra cosa»). Ya se sumó en trampas y zonas de número fijo (tanda 5); revisar que
  no falte ningún camino y probarlo.
  *Resultado:* todo daño del mapa pasa por tres funciones (personaje, creep, invocación) y las tres ya lo sumaban; ahora la regla de a dónde va (a la
  Defensa, a la Defensa especial o a nada) está en un solo lugar, `Combatiente.trincheraDelGolpe`. Lo que faltaba era **que se viera**: en una trampa
  común, en una zona de número fijo y en el aviso del golpe se sumaba escondido adentro de «Defensa 3»; ahora dice «Defensa 1 − 🛡 Aguante de
  trinchera 2». También la vista previa de «Recibe daño» del token («10 − Def 3 (1 + 2 de Aguante de trinchera)»). No suma (a propósito) en lo que
  no resta ninguna defensa: un crítico, el daño directo (fuego del terreno, escudo elemental, rayo en cadena, Espinas, Espejo, Maldición tormentosa,
  Tendón cortado), el elemental de un arma, lo escrito a mano. En GM Tools no se cuenta (no sabe quién está pegado): avisa para sumarlo a mano (P283).
  Probado con clics en «Claude · pruebas 2» con la pasiva en Blanco J1 y dos creeps pegados: un ataque con arma, un hechizo (Defensa especial), una
  trampa física, una zona con daño tirado, una de número fijo física y una de fuego, «Recibe daño» del token, el Terreno incendiado (no suma, bien) y
  un creep escondido pegado (no cuenta: siguen siendo 2). 999 pruebas automáticas en verde (1 nueva). Dudas: P283.
- **✅ explicado (2026-11-22; lo que se decidió va al final de la cola) — 💨 Prisa contra otras pasivas de iniciativa** (dueño, 2026-11-22: «corroborar si ya hay una pasiva que dé más iniciativa. Si hay,
  comparar y evaluar»).
  *Resultado:* no hay otra pasiva de jugador que suba la Iniciativa (la Prisa reemplazó a «Reflejos de gato», +1). La suben ítems: 27 con +1, 10
  con +2 y la Navaja del compadrito con +3 (y 21 con −1); y tres habilidades de creep (a mano). La Iniciativa es el tamaño del dado (6 → 1d6; 11 →
  1d10+1): la Prisa suma +5 a **ese número**, no al resultado (en promedio +2,5; como mucho +5). El dueño había dicho «+5 a la tirada»: ¿queda
  así o pasa a +5 fijo al resultado? Comparación: con Agilidad 6, sin nada 1d6 (3,5 de promedio); con un +2 de arma 1d8 (4,5); con Prisa 1d10+1
  (6,5); con Prisa a +5 fijo, 1d6+5 (8,5).
- **✅ hecho (2026-11-22) — 🤝🎁 Dar y compartir: las dos tareas de abajo se superponen** (dueño, 2026-11-22: «me parece que son un poco redundantes o al
  menos se superponen. Evaluemos esta tarea»). *Propuesta enviada, espera decisión:* **A (recomendada):** un solo botón «🤝 Dar» en el menú de la
  izquierda (mapa, ficha y GM Tools) que abre una ventana distinta según quién lo toca: el GM, la de «Dar a un jugador» (catálogo, DDE, despojos,
  ítem nuevo; llega directo); un jugador, la de pasar algo de su mochila a otro (ofrecer / aceptar, con el aviso de combate y no adyacente). El 🎁
  sigue siendo solo el del botín (Despojos). **B:** como pidió al principio: el GM, en el 🎁; los jugadores, en un 🤝 aparte.
  **Elegido (dueño, 2026-11-22): A** («avanzá con la opción A»). Se hace junto con las dos entradas de abajo.
  *Resultado:* un botón **🤝 Dar** en el menú de la izquierda del mapa (cuadrado, entre el 🎁 y el 🗺), de la ficha (debajo de 🎁 Despojos) y de GM
  Tools (debajo de 👥 Personajes). El GM va directo a «🎁 Dar a un jugador» (en la ficha, con ese personaje ya marcado); un jugador, a «🤝 Pasarle algo
  a otro personaje» desde su personaje. Si hay más de un camino (el GM con 🎮 el control de un personaje, o un jugador con varios) sale un cartelito:
  «🎁 Dar como GM» / «🤝 Pasar algo de la mochila de X». El 🎁 sigue siendo solo el del botín. Las otras puertas se dejaron (P278). Sin reglas nuevas
  de Firestore. 5 pruebas automáticas nuevas (989). Probado con clics en «Claude · pruebas 2»: ver las dos entradas de abajo.
- **✅ hecho (2026-11-22) — 🎁 «Dar a un jugador» desde el menú de la izquierda** (dueño, 2026-11-22): «que la opción de dar ítems también se pueda acceder,
  como máster, desde el botón de regalo del menú lateral izquierdo del mapa. También agregar ese botón en GM Tools».
  *Resultado:* con la opción A va en el **🤝 Dar** (no en el 🎁, que quedó para el botín). Probado con clics: el GM lo toca en el mapa, en GM Tools y
  en la ficha de Blanco J1 y se abre «Dar a un jugador»; desde el mapa le dio a Blanco J1 un ítem del catálogo, 5 DDE y 2 despojos y al Jugador 1 le
  llegó con su cartel. Con 🎮 el control de Blanco J1, el GM elige entre las dos (mapa y ficha), y las dos abren. En la ficha, el «Ver» de un ítem
  muestra solo su texto (la ficha no carga la tarjeta grande del mapa y GM Tools).
- **✅ hecho (2026-11-22) — 🤝 Compartir con un colega desde el menú de la izquierda** (dueño, 2026-11-22): «que los jugadores tengan en ese mismo menú
  izquierdo un botón con dos manos estrechadas para poder compartir con cualquier colega ítems, DDE o despojos. Que si está en modo combate y no
  está adyacente te advierta que la regla no lo permite en modo combate (con opción de dar igual)».
  *Resultado:* el **🤝 Dar** del jugador abre la ventana de siempre de pasar cosas (ofrecer / aceptar / rechazar), a cualquier personaje de la
  partida. En combate siguen las reglas de antes (solo ítems, pagan los dos en No2) y, si el elegido no está pegado, el aviso nuevo: «Están en combate
  y X no está al lado tuyo. La regla no permite pasarle cosas en modo combate a alguien que no esté adyacente. ¿Querés dárselo igual?» con **«Dar
  igual» / «Cancelar»**. En la ficha también: lee quién está pegado en el mapa publicado (antes decía «fijate en el mapa»). Probado con clics (Jugador 1
  y Jugador 2): fuera de combate, desde el mapa, un ítem, DDE y despojos (aceptados) y desde la ficha unos DDE (rechazados: volvieron); en combate,
  pegados, sin aviso (aceptado, 2 No2 cada uno); separados, desde la ficha: «Cancelar» (no se ofreció nada) y «Dar igual» (rechazado, nadie pagó);
  desde el mapa: «Dar igual» (aceptado). Sin ver: un jugador con dos personajes, y el 🎁 con un botín publicado (`docs/pruebas-en-el-mapa.md`).
- **✅ hecho (2026-11-22) — 🧪 Consumibles propios, a mano** (dueño, 2026-11-22): «que +ítem te deje crear ítems consumibles, pero sin automatización. Que le
  puedas poner nombre, descripción, configurarlos como consumibles, poder equiparlos en la mochila, consumirlos y que desaparezcan, pero que los
  efectos de los consumibles custom se resuelvan a mano». Vale también para «Ítem nuevo» de «Dar a un jugador».
  *Resultado:* en el asistente de ítems (`comun/asistente-item.js`: «+ Ítem» de la ficha, «✎ Ítem nuevo» de Dar a un jugador, el ✎ Ítem custom de GM
  Tools, la tienda y el editor del catálogo) la categoría Consumible va por un camino corto: Qué es (nombre y qué hace, obligatorio) · Unidades ·
  Precio/peso/ranuras · Listo; el ítem queda `consumoAMano` con «✋ A mano: el efecto lo resuelve la mesa.» en el Detalle. Se consume como cualquiera
  (No2 de siempre, una unidad menos, en 0 desaparece) y la Mesa dice «X usó Y: «lo que hace» · ✋ a mano: lo resuelve la mesa»; no toca vida ni
  estados. El formulario completo (con efectos automáticos) sigue a un botón del resumen. Probado con clics en «Claude · pruebas 2»: el Jugador 1 armó
  uno de 2 unidades desde su ficha, lo pasó al cinturón, lo consumió fuera de combate (ficha) y en combate (Botonera del mapa) y desapareció; el GM
  armó uno con «✎ Ítem nuevo» de Dar a un jugador y se lo dio al Jugador 2, que lo consumió desde la mochila. También la 🔍, el Ver y la tienda (sin
  guardar). En GM Tools no se le equipa a un creep (avisa; se sube o se da). Dudas: P284. Pruebas automáticas: 1003 en verde.
- **✅ hecho (2026-11-22; falta pegar las reglas) — ✉ Mensajes secretos entre usuarios** (dueño, 2026-11-22): «ofrecer la opción de mandar mensajes secretos entre usuarios, ya sea
  jugadores o GM. Podría ser desde el menú del log de Mesa, con algún comando, pero que el mensaje le aparezca al receptor con una especie de botón
  flotante tipo notificación de WhatsApp, tanto en el mapa como en la ficha». Proponer antes de programar.
  *Propuesta (2026-11-22):* **mandar** con un botón ✉ al pie de la Mesa (ventanita: «Para» con una casilla por persona —el GM y cada jugador,
  con el nombre de su personaje— y el mensaje) o escribiendo en la Mesa `/m Nombre texto`. **Recibir:** un botón redondo ✉ flotante abajo a la
  derecha del mapa y de la ficha (y GM Tools), con un globito rojo con la cantidad sin leer, que late al llegar uno; al tocarlo, la conversación
  con esa persona y una caja para responder. La Mesa no muestra nada. Preguntas: (1) ¿el GM puede leer los mensajes entre dos jugadores?;
  (2) ¿a la persona (cuenta) o al personaje?; (3) ¿se pueden mandar a varios a la vez?; (4) ¿se borran solos (por ejemplo, a las 48 h como la
  Mesa)?; (5) ¿un sonido al llegar? Necesita reglas nuevas de Firestore.
  **Decidido (dueño, 2026-11-22):** (a) el botón ✉ al pie de la Mesa abre la ventanita con casillas para mandar a **uno o varios a la vez**;
  (b) el comando en la Mesa (dictado «/R»; aceptar `/m` y `/r`) con **autocompletado al escribir las primeras letras**, con nombres de personajes
  y de usuarios; (c) al que lo recibe le aparece **en la Mesa con un color muy distintivo y algún brillo**, y **también en la Crónica** con
  animación, fondo y borde brillante, «algo que llame mucho la atención»; cuando se va de la Crónica queda el botón ✉ flotante tipo WhatsApp con
  las notificaciones; (d) **el GM no puede leer** los mensajes privados entre jugadores; (e) se manda **al jugador** (no al personaje), pero
  se lo puede elegir por el nombre de su personaje o por el suyo; (f) **queda un registro** de los mensajes, que **se limpia al limpiar el
  registro general** (no a las 48 h); (g) el **sonido** queda para cuando se haga la música (anotado en `docs/pendientes.md`).
  **Y la paloma** (dueño, 2026-11-22: «el botoncito flotante… podría tener el icono de una paloma blanca, como si fuera una paloma mensajera. El
  emoji»): el flotante es 🕊️, y también el botón del pie de la Mesa, la fila de la Mesa, la Crónica y las ventanas (P285 punto 4).
  *Resultado:* una sola pieza, `comun/mensajes.js`, que usan el mapa, la ficha y GM Tools. **Mandar:** el 🕊️ al pie de la Mesa abre la ventanita con
  una casilla por persona (el usuario y sus personajes; «Marcar a todos») y el mensaje; o en la caja de la Mesa `/m` (o `/r`) + nombre + texto, con
  autocompletado desde la primera letra (personajes 🎭 y usuarios 👤/👑; ↑↓ y Enter o Tab; elegir cualquiera lleva a la persona); `/m Nombre` sin texto
  abre la ventanita con esa persona marcada. **Recibir:** en la Mesa, una fila fucsia que brilla y destella («🕊️ Mensaje secreto de X»; tocarla abre
  la conversación); en la Crónica del mapa, una tarjeta que entra con un fogonazo, borde y fondo brillantes, ~20 s; después queda el 🕊️ flotante abajo
  a la derecha (en el mapa, en la esquina del lienzo; en la ficha y GM Tools, a la izquierda de la Mesa) con el globito rojo de los sin leer, que late
  al llegar uno. Tocándolo: las conversaciones (una por persona, de más viejo a más nuevo, lo propio a la derecha) y una caja para responder (Enter).
  **Privacidad y registro:** colección nueva `mensajes` (la leen solo quien manda y quienes reciben, en las reglas) y `mensajes_indice` (solo la fecha,
  para que el GM los borre sin leerlos); se borran con el 🗑 de la Mesa (todos) y con 🆕 Registro nuevo (los de antes del combate anterior), no solos.
  **Reglas de Firestore nuevas: hay que pegarlas**; sin ellas, la ventanita, la conversación y el comando dicen «Faltan pegar las reglas de Firestore
  de los mensajes…» y no se manda nada. **Probado con clics** en «Claude · pruebas 2» (sin las reglas): la ventanita del GM con las dos casillas, el
  aviso de las reglas al mandar, el autocompletado del Jugador 1 en el mapa (`/m bl`) y del GM en GM Tools (dos sugerencias, y por el nombre del
  usuario), el `/m` sin reglas (avisa, no sale ninguna tirada) y una tirada libre que sigue andando; y, **con mensajes armados en memoria** (no se
  escribió nada): la fila de la Mesa, la tarjeta de la Crónica (video), el 🕊️ con el globito en el mapa, la ficha y GM Tools (al lado de la Mesa, sin
  taparla), la conversación (marca leído, el globito baja) y Esc. **Falta con las reglas pegadas:** lo de abajo («Probar: …»). Dudas: P285.
  Pruebas automáticas: 1014 en verde.
- **✅ hecho (2026-11-22) — 📖 Glosario con el mouse en «Ver detalle» de trampas y zonas** (dueño, 2026-11-22: «quedó muy bien, por cierto… dice que quedás
  expuesto, pero ni yo me acuerdo el detalle de expuesto, debería poder leerse. Sumale glosario a otros términos que te parezcan pertinentes»).
  *Resultado:* la tarjeta (zonas, trampas, nubes, portales, tótems y estandartes) marca con el estilo del glosario cada término que tiene entrada, **una
  vez en toda la tarjeta** (la primera: lo destacado de arriba, después las filas —también el título «Fuego amigo»— y la descripción); los nombres («De
  quién es», «Con qué se puso») no se marcan. Ahí, además, PdG, Defensa y Evasión (en el resto del juego siguen sin marcarse). Entradas nuevas en
  `comun/glosario.js`: Res.Esp, Res.CC, Res.Mt (antes el globo decía solo el nombre largo), Fuego amigo, Mantenimiento, PdG, Defensa, Evasión, y Ef.Esp,
  PdG.Esp, Defensa especial, Resistencia elemental y Suela gruesa (el mapa no carga de entrada el cálculo de la ficha: sin esto no aparecían). Probado con
  clics en «Claude · pruebas 2»: el Portal trampa de Arcano 5 (Expuesto, Res.Esp, Fuego amigo) como GM y, ya disparada por el Jugador 1, como jugador;
  una zona puesta a mano con Pajaritos y Res.Mt (Pajaritos, Mantenimiento, Fuego amigo) como GM y jugador; el Tótem de silencio de Control mental 4
  (Evasión, Defensa) como GM y jugador. El globo queda por encima de la tarjeta. Dudas: P286. Pruebas automáticas: 1018 en verde.
- **✅ repasado (2026-11-22; se le mandó el resumen con lo que sigue abierto) — ❓ Repaso de P252 y P256 a P262** (dueño, 2026-11-22: «recordame… y corroborá si siguen pendientes»). Contarle cada una en simple
  y cuál sigue abierta.
- **✅ hecho (2026-11-22) — 🕵 Área contra alguien escondido (P263)** (dueño, 2026-11-22): «me parece que no se debería abrir el duelo para el atacante. Al
  personaje en sigilo sí se le debe ofrecer la oportunidad de esquivar, si correspondiera, y en el caso de que lo logre, todo eso debería pasar
  desapercibido por el equipo rival. Habría que contemplarlo». Y después: «si el que está escondido tarda en hacer su tirada, el juego se
  frenaría… habría que encontrar alguna forma creativa de resolver eso».
  *Resultado:* cuando un área (área, onda, cono o línea de rivales) alcanza a alguien que la pantalla que la lanza no ve (sigilo, oculto, niebla,
  nube), ese escondido va a **un área aparte, que corre en paralelo** (`vtt-hexgrid/js/130-area-oculta.js`), con la tirada de quien la lanzó (y el
  daño de una tirada para todos) hecha sola al lanzarla. Su duelo (`grupo.oculto`, `comun/duelo.js`) **solo lo ve quien lo maneja** (su jugador,
  el GM si es un creep, el GM con 👁) o quien lo ve; al bando que la lanzó **no se le abre cuadro, ni botón, ni Crónica, ni líneas de la Mesa**
  (marcadas `oculta-pj` / `oculta-creep`, js/29), ni el golpe de la onda, ni el «débil/resistente», ni carteles sobre su token, **esquive o no**
  (lo más conservador; P287). Su cascada sigue con los que ve; si no veía a nadie, «No hay nadie adentro del área», como si no hubiera nadie. **No
  frena a nadie:** si en 40 s nadie hace nada en ese duelo, la pantalla del GM lo resuelve sola (tira su resistencia con el valor de su stat, no se
  mueve, acepta el daño, tira y aplica los efectos). Quien maneja al escondido hace también lo del atacante (los efectos). Si el daño le saca más
  que su Sigilo, se delata como siempre (P288). Probado con clics en «Claude · pruebas 2» (GM, Jugador 1, Jugador 2): (a) Blanco J1 con
  Shockwave (dada por datos) contra un Blanco creep en sigilo pegado y el Protector 3 a la vista: J1 y J2 vieron solo el duelo del Protector; el
  GM resolvió el del creep con «✍ Elegir manualmente» — resistió (15) y no resistió (0, Pajaritos aplicado) — y J1 no vio nada ni en la Mesa;
  con el creep solo, J1 no vio ningún cuadro; sin contestar, a los ~45 s la pantalla del GM tiró la Res.CC del creep y cerró el duelo. (b) Arcano 3
  con la Nova arcana contra Blanco J2 en sigilo (y J1 a la vista): el GM vio solo el duelo de J1; J2 esquivó (30) y el GM no vio nada, ni en la
  Mesa; J2 no esquivó (1): aplicó el daño y el Empujón él mismo; el daño (7) le sacó más que su Sigilo (6), se delató (regla de siempre) y desde ahí
  el GM lo vio. De paso: un cartel que flota sobre un token (inmunidad, «−2 EVA») ya no sale en las pantallas que no ven ese token (js/96).
  Pruebas automáticas: 1026 en verde (8 nuevas). Dudas: P287, P288. Lo que faltó probar, abajo como «Probar».
- **⏸ movida al final (2026-11-23) — 🌫 Definir la niebla (P264), conversando** (dueño, 2026-11-22: «para esto deberíamos definir bien la niebla. Sé que vos medio que
  la inventaste y me dejé llevar, pero no estoy seguro de entender exactamente cómo funciona. Vamos a tener que conversar de esto para
  definirlo»). Preparar una explicación de cómo funciona hoy y las preguntas para decidir; no programar hasta conversarlo.
- **✅ hecho (2026-11-23) — 📺 ¿El Portal trampa tiene la animación de la tele?** (dueño, 2026-11-22: «imagino que la teletransportación tiene la animación de
  la tele encendiendo/apagando, ¿no?»). Verificar y, si no, sumarla (con video).
  *Resultado:* **no la tenía**: el televisor solo lo usaban el Parpadeo y el Intercambio arcano; las trampas que teletransportan y los portales hacían
  solo los pulsos violeta/azul con el hilo punteado, y el token saltaba. Ahora **todo teletransporte de un token** se apaga como un televisor viejo
  donde estaba y se prende donde llega, en todas las pantallas a la vez: el Portal trampa de los creeps, el Glifo de teletransporte y la Varita del
  portal (js/19), los portales de Invocar portal y la Trampa de teleport de Terreno y Formas (js/02; esta última hoy no se puede crear: ver abajo «Probar»);
  el Town portal solo se apaga (el token se va del
  mapa). Los pulsos quedan además (dicen entre qué dos puntos pasó: P289). Arreglo de paso en el televisor (también vale para el Parpadeo): si el
  movimiento del token llega tarde a una pantalla, la tele se queda apagada esperándolo en vez de prenderse en el destino y volver a verse en la salida
  (se vio en la prueba: la pantalla de quien pasaba por el portal volvía a dibujarlo en el portal ~3 s). Probado con clics en «Claude · pruebas 2»
  («Prueba · R4 M4», GM + Jugador 1 + Jugador 2): Blanco J1 pisó un Glifo de teletransporte del GM (tiró Inamovible, no le salió, «🌀 Atravesar el
  portal»); Blanco J2 usó un portal de Invocar portal de Blanco J1 (dos veces) y entró a un Town portal. En las tres pantallas: apagado en la salida →
  apagado mientras llega el dato → prendido en el destino, sin verse nunca en el destino antes ni deslizarse. Armado por datos: el Glifo se colocó
  llamando a la función del consumible (con los dos clics de verdad), los portales con la función de la habilidad (con los dos clics de verdad) y el
  Town portal creando el elemento. Videos `tele-trampa-glifo.mp4` y `tele-invocar-portal.mp4` (fuera del repo). Pruebas automáticas: 1027 en verde
  (1 nueva). Lo que faltó probar, abajo como «Probar».
- **✅ hecho (2026-11-23) — 🐀 Inicio de turno de alguien escondido** (dueño, 2026-11-22: «en realidad a los rivales no les debería salir nada, a sus aliados
  sí»). Revisar que sus aliados sí vean su inicio de turno (veneno, etc.).
  *Resultado:* antes, a un personaje escondido nadie le veía la tarjeta de su turno con el nombre (todos leían «Pasa el turno») y el GM, su rival,
  leía en la Crónica «▶ Empieza el turno de Blanco J2» con «Aplicar por él» y en la Mesa el reporte del veneno; de un creep escondido, el GM (su
  aliado) veía la tarjeta sin las líneas del veneno. Ahora hay una sola regla de «quién ve a quién» (`NoVisto.loVeElEscondido`, la usan la Mesa y
  la Crónica): lo de un escondido lo ve su bando, el GM con 👁 y quien lo esté viendo; a sus rivales, nada. Probado con clics en «Claude · pruebas 2»:
  Blanco J2 en sigilo y envenenado → el Jugador 1 ve la tarjeta con su nombre, el anillo dorado y el veneno en la Mesa; el GM, nada. Un creep en
  sigilo y envenenado → el GM ve la tarjeta con el veneno y el anillo; los jugadores, nada. Dudas: P290.
- **✅ hecho (2026-11-23) — 🎲 «Tirar iniciativa» mete tokens que no van** (dueño, 2026-11-22: «acabo de probar "tirar iniciativa" y metió al tótem y al
  estandarte. No deberían ir»).
  *Resultado:* entraban por «Traer tokens», que ponía en la lista **todos** los tokens del mapa; el tótem y el estandarte son creeps (con su ficha),
  así que después «🎲 Tirar iniciativa de los creeps» también les tiraba. Ahora hay una sola regla, «¿este token ocupa lugar en la iniciativa?»
  (`OrdenTurnos.ocupaLugar`): el tótem y el estandarte no; personajes, invocaciones, creeps y tokens sueltos sí; y si el token trae el campo
  `iniciativa` (sí / no), manda eso (lo va a usar el token suelto paso a paso). La usan Traer tokens (no los trae y, si estaban, los saca), Tirar
  iniciativa (no les tira), Ordenar (los saca), ▶ Siguiente y ⏭ Pasar de ronda (los saltean sin darles turno), ▶ Iniciar combate (no arranca por
  ellos ni les llena los No2) y las invocaciones y refuerzos que entran solos. **Probado con clics** en «Claude · pruebas 2»: Control mental 4 clavó
  su Tótem de silencio y Blanco creep su Estandarte (la habilidad se le dio por datos y se le sacó al final); Traer tokens, Tirar iniciativa de los
  creeps y Ordenar → 21 de 23 tokens en la lista, sin los dos. Un orden «viejo» con los dos adentro (puesto por datos): Tirar no les tira, Ordenar
  los saca, ▶ Siguiente pasa de Blanco creep a Control mental 4 salteándolos y ▶ Iniciar combate arranca con Control mental 4. Dudas: P291.
- **✅ explicado (2026-11-23) — 💬 Explicar P266 y P267** (dueño, 2026-11-22: «P266: elaborá esto, fuera de contexto no lo entiendo»; «P267: elaborá esto para que
  lo entienda»). Explicarlas con un ejemplo.
- **✅ hecho (2026-11-23) — 💀 Un creep que cae desde GM Tools también pierde sus estados (P270)** (dueño, 2026-11-22: «no debería ser así»; P270 decidida:
  caer en 0 = se borran los estados).
  *Resultado:* en GM Tools ningún camino los sacaba (el recuadro de HP, «Daño», el Mantenimiento con veneno, las habilidades…): solo el mapa
  (`modificarCreep`). En vez de tocar cada camino, GM Tools mira cada creep contra la última vida que le vio (al redibujar y en cada vuelta del
  guardado, `gmCaidasRevisar`, js/11): si pasó de tener vida a 0, se le van los estados con **el mismo corte que el mapa**
  (`Combatiente.caerSiCayo`, nuevo, que ahora usa también `modificarCreep`; quedan lo del equipo, lo derivado y la Llama sin usar), toast al GM y la
  línea «💀 X cayó: se le fueron N estados (…)» en la Mesa si los jugadores lo conocen (token no oculto, ya visto y sin Sigilo; si no, solo el toast).
  Lo que llega del mapa ya viene limpio: no se repite la línea. **Otros caminos fuera del mapa**: la ficha suelta ya sacaba los estados al caer pero no
  lo contaba (ahora sí, toast y Mesa, solo la pantalla que puede guardar al personaje); en el mapa, la Botonera nueva (`bnRevisarVida`) y el pase de
  turno de un personaje (`mantFijarHp`) también los sacaban sin la línea: ahora la dejan (`caidaContarPj`, js/11). Las invocaciones se desinvocan al
  caer. **Probado con clics** en «Claude · pruebas 2» (GM con GM Tools y el mapa abiertos, J1 y J2 con el mapa): Blanco creep con Veneno y Bendecido
  (por datos) → «0» en su recuadro de HP de GM Tools: sin estados, una sola línea en la Mesa de GM Tools y de los mapas del GM y de J1; con Veneno 3
  por turno y 2 de vida → «⟳ Pasar de ronda» de GM Tools (lo aplicó GM Tools): cayó, sin estados, una línea; con Sangrado y Afortunado → «999» en
  «Daño»: igual. Con GM Tools abierto, la vida a 0 desde el mapa (la función del «HP directo», por datos) dio una sola línea (la del mapa). La ficha
  suelta de Blanco J1 (Veneno y Bendecido por datos) → «0» en su vida: sin estados, una línea. Se devolvieron vidas, estados y el turno de GM Tools.
  Duda: P292. 2 pruebas automáticas nuevas (1040).
- **✅ explicado (2026-11-23) — 🎯 Repasar la Apuntada de las ballestas (P271)** (dueño, 2026-11-22: «necesitaría repasar cómo está anotada la Apuntada para
  entender esto»). Explicarle cómo está y qué preguntaba P271.
- **✅ hecho (2026-11-23) — 🔥 La Varita del muro de fuego también al empezar el turno (P272 decidida)** (dueño, 2026-11-22: «sí»).
  *Resultado:* el muro de la varita hace lo mismo que el de la habilidad: con orden de turnos ya no pega al pasar de ronda, sino al empezar el turno
  de cada rival que esté encima (un personaje lo ve como un renglón más de «▶ Empieza tu turno», con su botón; un creep, con el cartel de siempre
  en la pantalla del GM); al entrar o **cruzarlo** pega como siempre (antes solo al entrar terminando adentro: P294); sin orden de turnos, como
  hoy (al pasar de ronda). El texto de la varita, «Ver detalle», el cartel de arriba y la descripción de la tarjeta dicen «al entrar o cruzarlo y
  al empezar su turno adentro»; la tarjeta ahora muestra el texto del ítem (antes decía «no encontré una habilidad con ese nombre»). Las copias
  de la varita que ya estaban en mochilas o en el equipo de un creep se ponen al día solas al cargarse (en el mapa, la ficha y GM Tools; en
  Firebase la copia vieja queda hasta la próxima vez que se guarde esa parte: no hace falta tocar nada). **Probado con clics en «Claude · pruebas 2»** (GM, J1, J2): Blanco J2 la usó desde la Botonera (con la copia
  vieja: ya salió con el texto nuevo y el muro nuevo) sobre Blanco creep; Peleador 5 entró caminando → cartel, el daño lo tiró J2 (70 → 68);
  Blanco J1 (aliado) se paró encima → nada, ni al entrar ni al empezar su turno; con orden (J1, Blanco creep, J2) al empezar el turno del creep el
  GM vio «le toca a Blanco creep» y el daño lo tiró J2 (dos veces, ronda 1 y 2; 1 de daño, la Defensa especial 2 lo frenó); al pasar de ronda
  no pegó. Además, con la varita en un creep (para ver el renglón): J2 entró caminando a su muro (50 → 47, el daño lo tiró el GM) y al empezar
  su turno le salió el renglón «🔥 Varita del muro de fuego: estás adentro al empezar tu turno» con «🔥 Tirar el daño (1d4)» (47 → 44); al pasar
  de ronda, nada. Sin orden de turnos, al pasar de ronda les tocó a los dos, como hoy (44 → 43). Por datos: la varita vieja a Blanco J2 y una a
  Blanco creep, el orden de turnos, y al final se sacaron, se borró el muro que quedaba y se devolvieron vidas, No2, SP y estados (narrativo, sin
  orden). Otras zonas «en cada Mantenimiento» sin tocar: P295. 1 prueba automática nueva (1044).

- **✅ hecho (2026-11-23) — 🪟 Zona al empezar el turno: lo que quedó sin probar** (dueño, 2026-11-22: «lo que quedó sin probar, probalo. Y si no se puede,
  y si el problema es que la tirada falló para resistir, forzá la tirada con elegir el resultado manualmente»). Resistir con éxito desde el
  renglón (con «✍ Elegir manualmente»), una invocación con turno propio sobre el Muro, recargar la página antes de tirar la zona, la frase «Se
  aplicó solo al pasar el turno…», y confirmar que el botón de tirar el daño lo tira **el dueño de la zona** (dueño: «habitualmente es un
  rival. ¿Correcto?»), también cuando la zona es de un jugador.
  *Resultado:* **probado con clics en «Claude · pruebas 2»** (GM, J1, J2, mapa «Prueba · R4 M4»). (1) **Resistir desde el renglón: ✅** — una «Nube de
  prueba» (Res.Esp contra un número fijo, Pajaritos y 1d4) bajo Blanco J1: el renglón dice «resistió (Res.Esp 8 contra 1)», no entró daño (50) ni
  Pajaritos, y la ventana volvió con el resultado y «Entendido». La resistencia a una zona no tiene «✍ Elegir manualmente» (la tira sola el mapa: ya
  está en `docs/pendientes.md`, «Tiradas que todavía hace sola el mapa»); para que saliera alta, la zona se armó con dificultad 1. (2) **Invocación
  con turno propio sobre el Muro: ✅** — la Abeja de prueba (del Jugador 1) en el orden: al Jugador 1 le sale la misma ventana «▶ Empieza tu turno»
  con el Muro como renglón (no un cartel aparte); el daño lo tiró el GM y lo aplicó el Jugador 1 (30 → 25, Quemadura). Ojo: la ventana no dice que
  es el turno de la abeja (P299). (3) **Recargar antes de tirar: ❌ → arreglado** — antes se perdían la ventana y el renglón, y la zona **no se
  aplicaba nunca** (el inicio sí: al pasar el turno se aplicó solo, «Se aplicó solo al pasar el turno»). Ahora, si sigue siendo su turno, al
  recargar vuelven la ventana y el renglón (probado: volvió la Nube con su botón y resistió). (4) **La frase: ✅** — sin aplicar, el GM pasó el turno
  y la ventana de la abeja dijo «✔ YA SE APLICÓ · Se aplicó solo al pasar el turno. Lo de la zona sigue pendiente: tiralo igual.»; tirándola igual
  después funcionó (21 → 13). **Arreglado en el camino:** con la zona ya tirada seguía diciendo «sigue pendiente»; ahora queda solo «Se aplicó solo al
  pasar el turno.». (5) **Quién tira el daño: ✅** — Muro de un creep sobre la abeja: lo tira el GM, el Jugador 1 espera; Varita del muro de Blanco J2
  con un creep empezando su turno adentro: el GM ve el cartel «El daño lo tira Blanco J2», J2 tiene el botón y el GM espera («Tirar a mano» por si no
  responde) (60 → 57). **Visto de paso:** a la abeja la Quemadura del Muro le restó 2 apenas entró en su propio turno (25 → 23), y en la ronda
  siguiente su inicio dijo «nada que cambie» con la Quemadura puesta — va con la tarea de abajo. Tras recargar, la tarjeta «X está en <zona>…» de la
  Crónica quedaba «tirando» (se cerró a mano). **Por datos:** el Muro de fuego a Blanco creep (lanzado con clics desde sus Acciones), la Nube de
  prueba, la Varita a Blanco J2 (la usó con clics), mover la abeja, Blanco J1 y Blanco creep a las zonas, y el orden de turnos; al final se borraron
  las zonas, se vació el orden (narrativo) y se devolvieron vidas, No2, SP, estados, la mochila de J2, la abeja y las posiciones. Dudas: P299, P300.
  2 pruebas automáticas nuevas (1049).
- **✅ hecho (2026-11-23) — 🔥 ¿La Quemadura del Muro pierde un turno en el mismo momento en que entra?** (dueño, 2026-11-22, sobre la captura con
  «Quemadura: 3 → 2 turnos»: «quiero creer que esa es una quemadura previa… no tendría sentido que en el momento que se le aplica la quemadura
  por la zona de muro, se baje su cantidad de turnos de 3 a 2, tendría que por lo menos durar una ronda»). Verificar de dónde venía esa
  Quemadura y qué pasa cuando el Muro le pone otra encima (¿se renueva a 3?); que una recién puesta dure al menos una ronda entera.
  *Resultado:* **no pierde un turno al entrar: era la previa**, como sospechaba el dueño. Orden real: «✔ Aplicar» cuenta los estados que ya tenía
  (P177: bajan al empezar el turno) y recién después se tira el Muro. La Quemadura nueva pega una vez al ponerse (la regla de siempre: pega apenas te la
  ponen) y queda en 3; baja a 2 recién al empezar el turno siguiente. Si ya tenía una, el Muro la vuelve a 3 sin pegar otra vez. Si llega fuera de su
  turno (el Muro tirado después de pasar el turno), su próximo inicio no la cuenta ni le pega: ese era el «Nada que cambie» de la abeja. **Lo que se
  cambió es lo que se lee:** el renglón del Muro dice «Quemadura (3 turnos)» o «Quemadura: ya la tenía, vuelve a 3 turnos», y en vez de «Nada que
  cambie» sale «Quemadura: le llegó fuera de su turno, así que este turno no le cuenta ni le pega (ya pegó al llegar) — sigue con 3 turnos» (vale
  para todo estado que llegue fuera del turno). **Probado con clics en «Claude · pruebas 2»** (GM, J1, J2; el Muro de fuego en Blanco creep lanzado
  desde sus Acciones; Blanco J1 y la Abeja puestos encima por datos; orden J1, abeja, J2): ronda 1, J1: 50 → 46 (Muro) → 44 (la Quemadura al
  ponerse), «Quemadura (3 turnos)», en la ficha 3 turnos; ronda 2, J1: «Quemadura: 3 → 2 turnos · −2 HP (44 → 42)», el Muro 11 (42 → 31) y
  «Quemadura: ya la tenía, vuelve a 3 turnos», en la ficha 3; la abeja con el Muro tirado después de pasar su turno (30 → 25 → 23): en su inicio
  siguiente salió el renglón nuevo. Al final, todo como estaba (sin el Muro ni la habilidad, vidas, No2, SP, estados, la abeja y las posiciones;
  narrativo, sin orden de turnos). Capturas en la carpeta de la tanda. 2 pruebas automáticas nuevas (1051).
- **✅ hecho (2026-11-23) — 🐝 Las invocaciones en el orden de turnos, con su iniciativa** (dueño, 2026-11-22, P275: «una invocación debería ubicarse en la
  lista en el orden de turnos. Es más, agreguemos una función que al realizar una invocación, esta venga acompañada de una tirada de iniciativa y
  que automáticamente al invocarse se ubique en el orden de turnos de acuerdo a su tirada de iniciativa»). Ver cómo está hoy (hay invocaciones
  con turno propio y otras fuera del orden, como la abeja); lo dudoso, como pregunta.
  *Cómo estaba:* una invocación que aparecía en el mapa con el orden armado entraba al final con 0 y con Mareo de invocación, sin tirar nada; las que ya
  estaban al «Traer tokens» entraban con 0 y nadie les tiraba. Al irse (muerta o sin turnos) salía del orden solo si lo veía la pantalla del GM; si no,
  quedaba «(token borrado)».
  *Resultado:* al aparecer su token con el orden armado, la pantalla del GM tira la Iniciativa de la invocación (sus datos, con lo fijo como la Prisa), la
  tirada va a la Mesa («Iniciativa · Abeja de prueba», con dados 3D) y entra en su lugar: antes del primero que sacó menos (`OrdenTurnos.entrarConTirada`).
  La Crónica dice con cuánto y dónde quedó, y el mareo. Si su lugar ya pasó en esta ronda, juega desde la próxima (P301). Al irse su token sale del orden
  aunque lo haya borrado la pantalla del jugador (una sola vez, aunque lo pidan dos caminos). Dudas: P301–P304. **Probado con clics** en «Claude · pruebas 2»
  (GM y Jugador 1; la abeja puesta con «🎭 Ponerlo en el mapa»): con el turno del Jugador 1 (6) sacó 4 y quedó después del Jugador 2 (5); con el Jugador 1
  en 0 sacó 3, quedó antes que él, anotada como que ya jugó, y en la ronda siguiente le tocó su turno (mareada) después del creep; con «⏳ Turnos agotados →
  🗑 Borrar token» se fue del mapa y del orden. Al final, todo como estaba (narrativo, sin orden, la abeja en su casilla, sus datos iguales). 2 pruebas
  automáticas nuevas (1053).

- **✅ hecho (2026-11-23) — 👥 Token suelto: probar lo que faltó** (dueño, 2026-11-22: «probar lo que no se probó»; va a pegar las reglas pronto). Con las
  reglas pegadas: que otro jugador y el GM lean una descripción guardada de verdad (mouse y 🪪), un token suelto creado por el GM, y el
  «🎭 Ponerlo en el mapa» de una invocación que no está en el mapa.
  *Resultado:* todo anduvo, no hubo que arreglar nada. Probado con clics en «Claude · pruebas 2» («Prueba · R4 M4»): el Jugador 1 puso un cofre con
  descripción; el Jugador 2 y el GM, después de recargar la página (o sea, leyéndola guardada de verdad), la leyeron al pasar el mouse y en la tarjeta 🪪
  («Token suelto · lo puso Jugador 1»); el GM le cambió la descripción y el Jugador 2 vio la nueva. El GM puso un NPC con descripción y el Jugador 1 y el
  Jugador 2 la leyeron igual («lo puso el GM»). El Jugador 1 sacó a su Abeja de prueba del mapa, el panel 👥 mostró «🎭 Ponerlo en el mapa» en la fila de la
  invocación, y con eso la volvió a poner en su casilla (el GM la vio llegar). Al final: los tokens sueltos borrados y la abeja en su lugar, con su color.
- **🟡 a medias (2026-11-23: programado; faltan pegar las reglas y probar lo que depende de ellas) — 📦 Token suelto paso a paso: iniciativa y vida** (dueño, 2026-11-22, dictado; «esto es para objetos inanimados»): que crear un
  token suelto sea una serie de pasos: nombre y descripción; «¿Ocupa lugar en la iniciativa? Sí / No»; «¿El token tiene HP? Sí / No», y si
  tiene HP, que se lo pueda elegir como objetivo de ataques («y hasta ahí nomás»). Resuelve también P277. (El «agregar tener» del dictado
  era «agregarlo a la lista de pendientes», dueño 2026-11-22.)
  *Resultado:* «＋ Token suelto» ahora son tres pasos: **1. Cómo es** (nombre, descripción, imagen, color), **2. Iniciativa** («🎲 Sí: tiene su turno» /
  «🪨 No: queda afuera del orden de turnos») y **3. Vida** («❤ Sí: tiene vida y se lo puede atacar», con cuánta, de 1 a 9999 / «— No»). Uno nuevo
  arranca en «No» y «No» (P305); editar uno que ya estaba abre los mismos pasos. Con vida: su círculo rojo en el token (lo cambian quien lo puso y el
  GM), «❤ Vida 7 de 10» en la tarjeta 🪪 y al pasar el mouse, y **se lo puede atacar**: se defiende con «🪨 Evasión 1 (es un objeto)», sin tirar, y el
  golpe entra entero a su vida, sin Defensa, escudos ni estados (P306); en 0 queda «💥 Roto» en el mapa (P307). La de un objeto del GM, los jugadores
  no la ven en números (P308). P277 queda resuelta. **Hay reglas de Firestore para pegar** (los campos nuevos del token, y de paso `trampaDestino`, que
  faltaba al crear una trampa de teleport): sin pegarlas, el token se pone igual sin la iniciativa ni la vida y avisa «faltan pegar las reglas».
  **Probado con clics** (Jugador 1 y GM): los tres pasos, el aviso si la vida no es un número, Enter en el nombre pasa al paso siguiente, ponerlo en el
  mapa y editarlo con las reglas viejas (se pone / se guarda sin lo nuevo, con el aviso). **Sin probar, hasta que se peguen las reglas**: todo lo que
  guarda la iniciativa o la vida (abajo, «Probar»). 6 pruebas automáticas nuevas (1059).

- **✅ hecho (2026-11-23) — 🤝 El 🎁 queda solo para el botín (P278 decidida)** (dueño, 2026-11-22: «reemplazá el emoji del regalito por el emoji de las
  manos para que se entienda que esas manos son para pasar objetos y otras cosas. Que el regalo quede solo para el botín»): el 🎁 del «⋯» del
  token (mapa), el de cada fila de 👥 Personajes (GM Tools), el del Ver de un ítem y donde más aparezca para dar, pasan a 🤝; el cartel «🎁 El GM te
  dio algo» también. El 🎁 queda solo en Despojos / botín.
  *Resultado:* pasan a 🤝 el botón del «⋯» del token, el de cada fila de 👥 Personajes, «Dar a un jugador» del Ver de un ítem, la ventana «Dar a un
  jugador» (título, «🤝 Dar», «Dar igual», «Ítem nuevo para dar», el aviso de «Listo»), la línea de la Mesa «🤝 El GM le dio a…», el cartel «El GM te
  dio algo», «Dar como GM» del 🤝 Dar de la izquierda y «Darle un ítem» de mano a mano. El 🎁 quedó en Despojos (mapa, ficha, GM Tools), «Botín» de la
  ficha lite y de la ficha, «Botín concluido», la pastilla «Botín abierto», el aviso de lo que llega del botín, el piedra, papel o tijera por el botín y
  los arquetipos del botín. Dos 🎁 que no son ni dar ni botín (la casilla «Permitir agregar gratis» del generador de tiendas y los efectos de arma de
  la Guía de diseño) se dejaron: P309. En el menú de un token quedan dos 🤝 (mano a mano en el primer anillo, el del GM en el «⋯»): P310. **Probado
  con clics** («Claude · pruebas 2», GM y Jugador 1): el 🤝 del «⋯» sobre Blanco J1 (abre la ventana con él marcado); en GM Tools el 🤝 de la fila de
  Blanco J1 y «🤝 Dar a un jugador» del Ver de un ítem (con el ítem ya puesto); el GM le dio 1 DDE a Blanco J1 y en su ficha salió el cartel «🤝 El GM
  te dio algo» (después se le volvió a poner 0 DDE); el 🤝 de mano a mano del Jugador 1 sobre Blanco J2. Pruebas automáticas 1060/1060.

- **✅ hecho (2026-11-22) — 💨 Prisa: +5 fijo al resultado de la tirada de iniciativa** (dueño, 2026-11-22: «la Prisa quiero que sea +5 al resultado de la
  tirada. Fijo. Porque no es tan relevante. Está bien que sea un bono grande»). Hoy suma 5 al número de Iniciativa (el tamaño del dado: 6 → 1d6,
  11 → 1d10+1); pasa a sumarse 5 al resultado (1d6 → 1d6+5), en la tirada del mapa («🎲 Tirar iniciativa»), en la de la ficha y en lo que se vea
  (la 🔍, el texto de la pasiva, `Combatiente.PRISA_DETALLE`). Ojo con las fichas que ya tienen la Prisa (y la copia vieja `prisa`).
  **Y además** (dueño, 2026-11-22, dictado «de los scripts» = de los creeps): en el orden de turnos, el botón «🎲 Tirar iniciativa» del GM
  pasa a decir **«🎲 Tirar iniciativa de los creeps»**, para que se entienda que con un botón tira la de todos los creeps.
  *Resultado:* la Prisa suma +5 al resultado y el dado sale de la Iniciativa sin ella (Agilidad 6 → **1d6+5**; antes 1d10+1), en el mapa, la ficha, la
  Botonera, las Acciones de un creep y las invocaciones. La Mesa dice «1d6 +5 Prisa» con «Afectada por Prisa +5»; la 🔍 de Iniciativa muestra 6 → 1d6,
  «Prisa +5 (al resultado: no cambia el dado)» y «Se tira 1d6 +5 Prisa»; el botón de la Botonera, «🎲+5». Quien ya tenía la Prisa (las dos copias viejas)
  pasa solo a la nueva, y un resumen publicado con el +5 adentro no lo duplica (el mapa lee la ficha). El botón del GM dice «🎲 Tirar iniciativa de los
  creeps» (el de los jugadores sigue igual). **Probado con clics** en «Claude · pruebas 2» (la Prisa se le dio por datos a Blanco J1 y a «Blanco creep»,
  y se les sacó al final): tirada del Jugador 1 desde el mapa (con el resumen viejo y con el nuevo) y desde la ficha (el 🎲 del stat y la Botonera),
  la 🔍, el botón nuevo del GM (6 tiradas del creep con Prisa, todas entre 7 y 10 = 1d4+1+5) y las Acciones del creep. **Sin probar con clics:** una
  invocación con la Prisa (sí en las pruebas automáticas). 991 pruebas automáticas en verde. Duda nueva: P279 (¿el +5 antes o después de una mitad?).

- **✅ hecho (2026-11-22) — 📋 Respuestas a P252, P256, P259, P260 y P262** (dueño, 2026-11-22):
  1. **P252:** «la lista de iniciativa se limpia al terminar el combate» (cuando el fin del combate pasa el mapa a narrativo).
  2. **P256 (i):** «si le subís la vida a mano [a un caído], te debe aparecer una notificación que diga: el personaje está caído, ¿querés
     resucitarlo con esa cantidad de vida? Sí / No». Con No, elegir lo más simple (no se le sube la vida) y decirlo.
  3. **P259 (3):** la nube (Polvareda, Bomba de humo…) guarda quién la puso y con qué, sin delatar al que está escondido (reglas de Firestore).
  4. **P259 (4):** «Ver detalle» para los tótems y los estandartes.
  5. **P260 (4):** «las armas naturales sí se ven afectadas por las maestrías del mismo tipo de arma» (garras de Tipo 4 → punzantes, etc.).
  6. **P260 (7):** «volver a cargar una misma pasiva que uno ya tiene cuesta un punto de Job más que la carga anterior» (1, 2, 3…). Verificar si ya
     está así; si no, hacerlo.
  7. **P262 (5):** la ventana «Dar a un jugador» le avisa al GM, antes de dar, si a alguien le va a quedar la mochila llena.
  Al terminar, decirle al dueño cuál es la siguiente tarea de la cola.
  *Resultado* (probado con clics en «Claude · pruebas 2», GM + Jugador 1 + Jugador 2; 998 pruebas automáticas en verde; sin reglas nuevas de Firestore):
  1. ✅ Al terminar «🏁 Finalizar combate» (cuando pasa el mapa a narrativo) se vacía también el orden de turnos, como «Limpiar»
     (`TokensAuto.volverANarrativo` → `limpiarIniciativa`). El interruptor a mano no lo toca. Probado en un mapa vacío armado para la prueba (y borrado).
  2. ✅ Subirle la vida a mano a un caído (HP directo o +N, desde el token) pregunta «X está caído. ¿Querés resucitarlo con N de vida?» Sí/No. **Sí** = el
     mismo ✚ Revivir con esa vida (se van los estados, Titilando, línea en la Mesa «…subiéndole la vida a mano», animación corta); **No** = no le
     sube la vida y sigue caído. Probado con un personaje (J1) y un creep (GM). Duda: P280.
  3. ✅ La nube (Bomba de humo, Polvareda, varita de niebla, virote de humo) guarda quién la puso y con qué; «Ver detalle» y el cartel de arriba lo
     muestran, y a la pantalla que no ve a quien la puso le dice «Alguien» (sin «con qué»). **No hicieron falta reglas**: esos campos ya estaban
     permitidos. Probado con la Bomba de humo de J1 (en Sigilo): el GM ve «Alguien», J2 y J1 lo ven nombrado.
  4. ✅ «🔍 Ver detalle» de los tótems y estandartes, en el cartel del token: qué hace, a quién, de quién es, con qué se clavó, cuánto dura, cómo se
     rompe. Probado con el Tótem de silencio de un creep (GM y J1; con el creep oculto, J1 ve «Alguien»). Duda: P281.
  5. ✅ Las armas naturales y el puño (Tipo 4) cuentan para la maestría de su Tipo, en personajes, invocaciones y creeps. Probado en el mapa con un
     creep con garras (por datos) y la Maestría en armas punzantes: la 🔍 de Daño y de Atacar la muestran. Duda: P282.
  6. ✅ No estaba: cada copia costaba lo mismo. Ahora la copia N cuesta N − 1 de Job más que la primera (1, 2, 3…; ×3 de una de 1 = 6) y se ve «la próxima
     copia: N» en la pasiva y en el catálogo. GM Tools no aplica (los creeps no tienen Job). El tope de «la mitad del nivel» sigue igual.
  7. ✅ La ventana avisa abajo «A X le va a quedar la mochila pasada: 30 de 20 ranuras» y «🎁 Dar» pregunta «¿Dar igual?». Probado desde el mapa y desde GM
     Tools (se canceló: no se dio nada).
  Lo que quedó sin probar, en `docs/pruebas-en-el-mapa.md`. La siguiente de la cola: «🛡 Aguante de trinchera con cualquier daño».

- **✅ hecho (2026-11-23) — ☥ Probar: la animación corta al resucitar subiéndole la vida a mano** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): que se vea en las tres pantallas (P256 i). *Resultado* (con clics, «Claude · pruebas 2»): el Jugador 1 puso a Blanco J1 en 0 y después le escribió 12 en «2 · HP directo»; salió «Está caído. ¿Querés resucitarlo con 12 de vida?», con «Sí» volvió con 12, Titilando, la línea en la Mesa, y el resplandor corto (~1 s) se vio en las tres pantallas (GM, Jugador 1 y Jugador 2). Video: `1c-J2-animacion-corta-al-resucitar.mp4`.
- **✅ hecho, con un arreglo (2026-11-23) — ☥ Probar: resucitar a mano a una invocación caída** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): el cartel «está caído, ¿querés resucitarlo…?» con una invocación (P256 i). *Resultado:* una invocación que muere desaparece del mapa (regla del 2026-10-22), así que se volvió a poner la abeja caída con «🎭 Ponerlo en el mapa» y se le escribió 15: salió el cartel, «Sí» la levantó con 15, sin estados, con la animación corta en las tres pantallas y la línea «…vuelve con 15 de vida (lo revivió su jugador, subiéndole la vida a mano)», sin Titilando (como el ✚ Revivir de una invocación). **Arreglado:** el cartel le prometía «queda Titilando» también a la invocación; ahora no lo dice.
- **✅ hecho (2026-11-23) — ☁ Probar: la Polvareda de un creep escondido** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): «Ver detalle» y el cartel dicen «Alguien» a los jugadores (P259 3). *Resultado:* con el creep oculto, al Jugador 1 y al Jugador 2 el cartel de arriba dice «☁ NUBE (alguien)» y «Ver detalle» dice «De quién es: Alguien» y «Con qué se puso: No se sabe»; a ellos no les llegó ninguna línea de la Mesa. El GM ve «Polvareda (Blanco creep (creep))».
- **✅ hecho (2026-11-23) — ☁ Probar: la nube de la varita de niebla** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): guarda quién la puso y con qué (P259 3). *Resultado:* el Jugador 1 la usó desde la Botonera; en las tres pantallas el cartel y «Ver detalle» dicen «Blanco J1 (personaje)» y «Varita de niebla», 3 turnos.
- **✅ hecho (2026-11-23) — ☁ Probar: el virote de humo** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): su nube guarda quién la puso y con qué (P259 3). *Resultado:* el Jugador 2 disparó la Ballesta de mano con el Virote de humo (falló); la nube cayó igual y en las tres pantallas dice «Blanco J2 (personaje)» y «Virote de humo», 2 turnos.
- **✅ hecho, con un retoque (2026-11-23) — 🚩 Probar: «Ver detalle» del estandarte** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): el del Estandarte de guerra, con y sin quien lo clavó a la vista (P259 4). *Resultado:* con el creep oculto, el Jugador 1 ve «Alguien» y «No se sabe»; con el creep a la vista, el Jugador 2 ve «Blanco creep (creep)» y «Estandarte de guerra». **Retoque:** decía «quien la puso no está a la vista» (lo de las zonas); ahora «quien lo clavó». El nombre del token todavía nombra al creep: es P281, ya en la cola.
- **❌ falló y quedó arreglado (2026-11-23) — 👊 Probar: el puño de un personaje con la maestría de punzantes, en un duelo** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): (P260 4; tiene prueba automática). *Resultado:* el cuadro anunciaba «Maestría en armas punzantes: +1 al daño» pero el botón tiraba 1d4 + 6 (sin el +1): el Daño sin arma usaba la cuenta general y no la del arma. **Arreglado** (el cuadro del duelo y el Daño sin arma de la ficha): probado otra vez con clics, ahora «Tirar el daño · 1d4 + 7». El +1 por la espalda sí estaba.
- **✅ hecho (2026-11-23) — 🐝 Probar: una invocación con colmillos y la maestría de su Tipo** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): (P260 4; tiene prueba automática). *Resultado:* la abeja con Colmillos (Tipo 4) y la Maestría en armas punzantes: la 🔍 del Daño muestra «Maestría… +1» (1d4 + 5) y en el duelo contra Blanco creep tiró 1d4 + 5 de verdad.
- **✅ hecho (2026-11-23) — 🎁 Probar: «Dar igual» con la mochila llena** (dueño, 2026-11-22: «de la lista de sin probar con clics, ponelas cada una con su propio punto»): darlo de verdad y ver el aviso del jugador; después devolver el inventario (P262 5). *Resultado:* el GM le dio 30 Agujas de tejer a Blanco J1 (mochila de 20): la ventana avisó «32 de 20», «🤝 Dar igual» le entró todo, al Jugador 1 le salió «Tu mochila quedó pasada: 32 de 20 ranuras…» y la Mesa lo dijo; después se le sacaron las 30.
- **✅ hecho (2026-11-23) — 🪧 El nombre del tótem y del estandarte no delata al creep (P281 decidida)** (dueño, 2026-11-22: «correcto, sacale el nombre
  del creep»): el token se llama solo «Tótem de silencio» / «Estandarte de guerra», sin «de <creep>». Los ya clavados, también.
  *Resultado:* eran los dos únicos tokens con el nombre del creep pegado (las trampas y los refuerzos no). Ahora el token, su ficha y su nota (la 🪪, que ven
  todos) se llaman como la habilidad. Los clavados antes los renombra sola la pantalla del GM al verlos. Probado con clics en «Claude · pruebas 2»: Blanco
  creep clavó un Estandarte de guerra y un Tótem de silencio; el GM, el Jugador 1 y el Jugador 2 ven «Estandarte de guerra» / «Tótem de silencio»; en
  «Ver detalle», con el creep a la vista los jugadores ven «De quién es: Blanco creep (creep)» y, escondido, «Alguien». Uno puesto a mano con el nombre
  viejo («Tótem de silencio de Blanco creep») el Jugador 1 lo vio así un segundo y enseguida cambió solo. Duda que salió: P311 (el aviso de la Mesa).

- **✅ hecho (2026-11-23) — 🎒 Revisar el sobrepeso, y que la mochila sobrecargada también cuente** (dueño, 2026-11-22; decidido en P312: opción (a)).
  *Resultado:* cada ranura de más de la mochila pesa 1 y se suma a lo equipado contra la Carga máxima (solo personajes). Cartel «⚖ Tenés sobrepeso»
  (o «tu sobrepeso subió») con todo lo que implica y la cuenta, al dueño, cuando le queda o le sube, venga de donde venga. Regla nueva: −1 a la
  Iniciativa por punto (la tirada lo resta y la tabla muestra ⚖−N); en combate, si cambia, el GM ajusta el número y lo acomoda sin repetir ni perder
  turno. Aceptar de otro jugador y sacar del baúl ya no se frenan: preguntan y dejan seguir. Textos «regla en prueba» y el manual (05, 08), al día.
  Probado con clics en «Claude · pruebas 2» (GM, J1, J2): equiparse en la ficha suelta y en el mapa, recibir del GM y de otro jugador, tirar
  iniciativa, y en combate sacarse/ponerse el peto (sube y juega ahí · ya jugó y no vuelve · no jugó y su lugar ya pasó: juega en el de siempre y
  se acomoda en la ronda siguiente). Todo quedó como estaba. Pruebas automáticas 1065/1065. Dudas: P313. Sin probar: el baúl y la tienda (abajo).
  *Ajuste P313 (2026-11-23):* en combate el número cambia en el momento y el orden recién al pasar de ronda (sin «¿vuelve a actuar?»); el cartel sale en
  una sola pantalla (la que guardó el cambio); carteles «bajó» y «Ya no tenés sobrepeso». Probado con clics (ficha + mapa abiertos, y en combate). 1066/1066.
  *El ⚖ alrededor del token (2026-11-23, dueño):* el Sobrepeso se ve como un estado más alrededor del token, con su globo (cuánto, la cuenta y lo que implica);
  se va solo al sacarse el peso. Visto con clics desde el GM, el Jugador 1 y el Jugador 2. 1067/1067.
- **✅ hecho (2026-11-23) — 🛡 Probar: el aviso del Aguante de trinchera en GM Tools** (2026-11-22, de la tarea «Aguante de trinchera con cualquier daño»): un
  creep con la pasiva, recibir daño desde el cuadro de daño de GM Tools y ver que el aviso dice que el Aguante se suma a mano (P283).
  *Resultado:* anda, sin cambios. Probado con clics en «Claude · pruebas 2» con «Blanco creep» (GM de pruebas): sin la pasiva, el «Daño» dice solo
  «10 − Defensa 5 = 5 de daño (60 → 55 HP)»; con la pasiva (dada con «+ Pasiva»), en el «Daño» de la ficha completa y en el de la tarjeta, golpe que
  entra y golpe frenado entero, suma «🛡 el Aguante de trinchera no se cuenta acá (lo cuenta el mapa): si tiene enemigos pegados, sumalo a mano». Quedó
  como estaba (60 de vida, sin la pasiva).
- **✅ hecho (2026-11-24) — 🛡 Probar: el Aguante de trinchera con el escudo elemental y el rayo en cadena** (2026-11-22, misma tarea): no tienen que sumarlo
  (son directos); se revisó el código y se probó solo con el Terreno incendiado.
  *Resultado:* anda bien, sin cambios. Probado con clics en «Claude · pruebas 2» con la pasiva en Blanco J1 y dos creeps pegados (el duelo decía
  «🛡 Aguante de trinchera +2: 2 enemigos pegados»): el Escudo ígneo de un creep, al entrar al anillo, 1d6 = 5 × 1,5 = 8 y le entraron 8 (50 → 42); el
  salto de la Cadena de rayos (8 a Blanco J2, salta 4 a Blanco J1), «Daño directo: no lo frena la Defensa ni la Defensa especial», 4 (42 → 38); y el
  control, un hachazo de 10: «10 − Defensa 1 − 🛡 Aguante de trinchera 2 = 7» (38 → 31). Quedó todo como estaba (vidas, pasivas, habilidades, posiciones).

- **✅ hecho (2026-11-24) — 🏷 Etiquetas y filtros para las pasivas** → docs/etiquetas-pasivas.md. Las 47 de fábrica con Rol, Estilo y Función
  (sin «stat»; racial y criatura quedan como etiquetas sueltas, sin filtro); «+ Pasiva» (personajes, invocaciones y creeps) con filas de botoncitos
  por familia, «sumar las de Cualquiera», «Mostrando N de 47», «✕ Limpiar filtros» y el buscador; el rol del creep viene marcado si se sabe (de la
  biblioteca de la que salió); el asistente de personaje nuevo usa los mismos filtros (y un buscador); «Subir a la biblioteca» etiqueta con los
  mismos botoncitos, con las sugeridas marcadas. Lo que no tiene etiquetas nuevas se ve siempre, «🏷 sin etiquetar» (P316). Probado con clics.
  (Pedido original: dueño, 2026-11-22: «que las habilidades pasivas tengan tags y
  filtros. Por ejemplo, Aguante de trinchera es buena para warrior y para tanque y para melee en general, entonces pueden estar esos tags. Buscar
  cierto universo de tags para poder crear filtros a la hora de elegir pasivas»). Hoy `etiquetas` sueltas (ofensiva, defensiva, stat, utilidad,
  resistencia, regeneración, visión, percepción, racial). Preparar una propuesta (rol: warrior, tanque, liviano, rango, mago, support, debuffer;
  estilo: cuerpo a cuerpo, distancia, mágico; función: daño, defensa, movilidad, control, curación, sigilo…) y los filtros del catálogo de
  «+ Pasiva»; conversarlo con el dueño antes de programar.)

- **✅ hecho (2026-11-24) — 🛡 Revisar el caso raro: arma que perfora contra la Defensa especial con Aguante de trinchera** (dueño, 2026-11-22: «revisar
  ese caso raro de la perforación y defensa especial»; P283, punto 2): hoy el Aguante se resta después de lo que «pasa siempre» por Perfora, así
  que puede frenar parte de eso. Explicarle el caso con números y proponer.
  **Hecho (dueño eligió la (a), P283 punto 2):** contra la Defensa especial, el Aguante se suma a la Defensa especial antes de contar la Perfora, como en
  la común (`Combatiente.perforaContraEsp`; en ese caso js/10 no lo vuelve a restar). La cuenta del daño muestra la Defensa especial real, el Aguante en
  su renglón y «La Defensa especial (8) frenaba más: pasan 3 por Armas perforantes» (antes decía «Defensa especial 4/5», también sin Aguante). Ejemplo
  probado con clics en «Claude · pruebas 2» (8 de daño, Defensa especial 6, Aguante +2, Armas perforantes 3): antes entraba 1, ahora 3; sin el Aguante,
  3; sin Perfora, igual que siempre (lo frena entero). Pruebas automáticas en verde (1076).

- **✅ hecho (2026-11-24) — Probar: ⬆ Subir al catálogo un consumible propio** (2026-11-22, de los consumibles a mano): no se probó con clics para no
  sumar un ítem de prueba a la biblioteca compartida. Ver que suba con su «✋ A mano» y que, tomado del catálogo, se consuma igual.
  *Resultado:* había dos fallas, arregladas: (1) en la ficha, la ventana «⬆ Subir a la biblioteca» se abría **detrás** del asistente de ítems y no se podía
  tocar (`comun/capas.js` le borraba su capa propia; ahora la respeta: vale para cualquier ítem y también en GM Tools); (2) al subirlo desde la mochila se
  perdía la marca ✋ (`itemComoEntradaDeCatalogo`): en el catálogo salía «+0 HP al consumir» y la copia tomada ya no era «a mano». Con los arreglos, probado
  con clics en «Claude · pruebas 2» (Jugador 1, «Poción de prueba (borrar)», 2 unidades): subió 🔶 sin auditar; en el catálogo (con el 👁: los consumibles
  que no son esenciales no se ven sin él, P317) y su Ver dice «2 unidades · ✋ el efecto lo resuelve la mesa»; comprada a 0 DDE, la copia es ✋ a mano y se
  consume igual que la original (−1 No2, la Mesa «usó … · ✋ a mano: lo resuelve la mesa», en 0 desaparece). Al final el Jugador 1 la descartó con
  «🗑 Descartar» en la Auditoría de lo subido (la biblioteca quedó sin nada de prueba) y su ficha volvió a como estaba. Pruebas automáticas 1078/1078.

- **✅ hecho (2026-11-24): ya no aplica — Probar: un consumible propio en el editor del catálogo (`datos/catalogo-editor.html`)** (2026-11-22): no se abrió; ver que se
  guarde como consumible con su marca ✋.
  *Resultado:* el catálogo de fábrica no lleva consumibles a mano (P317): en el editor, elegir Consumible abre el formulario de siempre (con efectos), sin ✋;
  visto con clics sin guardar nada (el catálogo quedó igual, 1530 ítems, sin ninguna escritura).
- **✅ hecho (2026-11-24) — 🧪 Los consumibles a mano no van al catálogo (P317)** (dueño, 2026-11-24: «es para uso específico, narrativo de la partida. No
  quiero que nada de eso vaya al catálogo»). *Resultado:* un consumible propio «a mano» ya no muestra «⬆ Subir al catálogo» en ningún lado: el asistente de
  ítems (al elegir Consumible el botón desaparece; vuelve si se elige otra categoría), el editor de la mochila y el cinturón de la ficha, «✎ Ítem custom» de
  GM Tools, y el «✎ Editar y subir» del Ver (ficha, Botonera del mapa, GM Tools y tienda) no aparece para esos ítems. Si algún camino lo intenta igual, no
  sube y avisa «Los consumibles a mano son de la partida: no van al catálogo» (`Combatiente.noVaAlCatalogo`, y la última puerta en `Biblioteca.guardar`).
  El resto de los ítems sube como siempre. En «✎ Ítem custom», el aviso de «no se le equipa a un creep» ahora dice que se da con 🤝. En la biblioteca no
  había ningún consumible a mano subido. Probado con clics en «Claude · pruebas 2» (Jugador 1 en su ficha: un arma tiene el ⬆, el consumible no, ni al
  editarlo; el Cuchillo sí; el consumible de prueba se eliminó; GM en GM Tools: igual) y el editor del catálogo sin guardar. Pruebas automáticas 1079/1079.

- **✅ hecho (2026-11-24) — 🎒 Aviso equivocado al pasar al cinturón** (visto en la tarea de consumibles propios, 2026-11-22): al mover 1 unidad con
  «→ Cinturón», el aviso dice «el cinturón está lleno (1/5)» aunque no lo está. Revisar y corregir el texto.
  *Resultado:* el aviso tomaba «quedan unidades en la mochila» como «no entraron», y con «→ Cinturón» (que mueve de a una) siempre quedan. Ahora
  `FichaEquipo.alCinturon` devuelve además cuántas de las pedidas no entraron y el aviso dice «lleno» solo entonces: «1 unidad pasó al cinturón (1/5) ·
  quedan 3 en la mochila»; la que lo llena suma «· el cinturón quedó lleno»; lleno de verdad, «no entra, el cinturón está lleno (5/5)»; si entra parte,
  «1 unidad pasó… · 2 unidades no entraron: el cinturón está lleno y quedan en la mochila». Recibir de otro jugador al cinturón dice también cuántas
  fueron a la mochila. Probado con clics con Blanco J1 (antes y después): de a una con el cinturón vacío, varias seguidas, casi lleno, lleno, y con el
  Cinturón de utilidad equipado (6/8). La ficha quedó como estaba. Los creeps ya lo decían bien. Prueba nueva en `comun/pruebas.html` (1080 en verde).
- **✅ hecho (2026-11-23) — 🤝 Revisar el botón «Dar un ítem» del «⋯» del token** (visto en la misma tarea): con un clic el ayudante no encontró el botón y
  abrió la ventana por función. Ver si el botón está y se puede tocar (se cruza con el cambio de 🎁 a 🤝).
  *Resultado:* el botón está y anda: el GM toca el token de Blanco J1, el «⋯», y ahí aparece (ahora 🤝, entre 😇 y ↩); con un clic de verdad abre «Dar
  a un jugador» con Blanco J1 ya marcado. Lo que falló antes fue la prueba: buscaba un botón con el texto «Dar un ítem», y el botón muestra solo el
  ícono (el texto está en el globo al pasar el mouse). No hizo falta cambiar nada.

- **✅ hecho (2026-11-24) — 🎲 Consumible propio con una tirada opcional** (dueño, 2026-11-22, P284: «no estaría mal agregarle como opción tirar un dado»):
  en el asistente, un campo opcional «Tirada al consumirlo» (por ejemplo 1d6, 2d4+1); al consumirlo se tira sola y sale en la Mesa junto al
  «✋ a mano». Sin tirada, como ahora.
  *Resultado:* el campo «🎲 Tirada al consumirlo (opcional)» está en el paso «Unidades» del consumible a mano; si no es una fórmula de dados lo marca
  en rojo y no deja guardar (vuelve a ese paso). Se guarda en `tiradaExtra`, que ya tiran todos los caminos de Consumir (ficha y Botonera del mapa):
  se tira sola con los dados de siempre, a nombre de quien lo consume, y la línea «✋ a mano» de la Mesa suma «🎲 2d4+1 = 6». El Ver dice
  «🎲 al consumirlo: 2d4+1». Sigue sin ir al catálogo (P317). Sin «✍ Elegir manualmente» (las tiradas parecidas, la de las varitas a mano, tampoco lo
  tienen). Probado con clics con Jugador 1: crear uno con 2d4+1 (y uno mal escrito) y otro sin tirada, Ver, consumirlos en la ficha y en la
  Botonera del mapa, y la Mesa vista desde la pantalla del GM de pruebas. La ficha quedó como estaba. 4 pruebas nuevas en `comun/pruebas.html` (1085 en verde).

- **✅ hecho (2026-11-24) — ✉ Probar los mensajes secretos en el mapa, con clics, con las reglas de Firebase pegadas** (las reglas pegadas son las del repo: mandar no dio «faltan pegar las reglas»; los casos, abajo) (dueño,
  2026-11-22: «vamos a dejar al final de la cola probar este sistema en el mapa con los clics una vez que estén pegadas las reglas de Firebase…
  cuando llegue el turno de esa tarea, vamos a chequear que las reglas estén actualizadas y vamos a proceder con las pruebas»). Primer paso:
  verificar que las reglas pegadas sean las del repo (que mandar un mensaje no dé «faltan pegar las reglas»); si no, avisarle al dueño y esperar.
  Los casos, uno por renglón, son los «Probar: 🕊️ …» de abajo.

- **✅ hecho (2026-11-24) — Probar: 🕊️ mandar un mensaje secreto de verdad** (2026-11-22, de los mensajes secretos; con las reglas pegadas): el Jugador 1 le
  manda al Jugador 2 con la ventanita; al Jugador 2 le aparece en la Mesa (fila fucsia), en la Crónica del mapa y en el 🕊️ con el globito.
  *Resultado:* desde la paloma del mapa del Jugador 1 → «Mensaje secreto» → Jugador 2; al Jugador 2 le salió todo eso, más el aviso flotante y la
  paloma vibrando; tocar el aviso abrió la conversación y el globito bajó a 0.
- **✅ hecho (2026-11-24) — Probar: 🕊️ el GM no lee lo de dos jugadores** (2026-11-22, con las reglas pegadas): el Jugador 1 le escribe al Jugador 2; en la
  pantalla del GM no aparece nada (ni Mesa, ni Crónica, ni 🕊️), y una lectura directa del GM por la API la rechaza.
  *Resultado:* en el mapa del GM, nada (ni fila, ni Crónica, ni globito, ni aviso); leer ese mensaje directo con la cuenta del GM: «permission-denied».
- **✅ hecho (2026-11-24) — Probar: 🕊️ un mensaje a varios** (2026-11-22, con las reglas pegadas): el GM le escribe a los dos jugadores a la vez; cada uno lo ve
  con «También para…» y su respuesta le llega solo al GM.
  *Resultado:* así: «Solo lo ves vos (y Jugador 1)» en la Mesa y «También para: …» en la conversación; la respuesta del Jugador 2 le llegó solo al GM.
- **✅ hecho (2026-11-24) — Probar: 🕊️ el comando /m y /r de verdad** (2026-11-22, con las reglas pegadas): `/m Blanco J2 hola` (por el personaje) y `/r` + el
  nombre del usuario; que salga, que no aparezca en la Mesa de nadie más y que `/m Nombre` sin texto abra la ventanita con esa persona marcada.
  *Resultado:* `/m Blanco J2 …` del Jugador 1 le llegó al Jugador 2; `/r …` (ya sin nombre, P285.2) del Jugador 2 le llegó al Jugador 1 (el último que
  le había escrito); el GM no vio ninguno de los dos; `/m Blanco J2` sin texto abrió la ventanita con el Jugador 2 marcado. También `/m Todos …` (público).
- **✅ hecho (2026-11-24) — Probar: 🕊️ leído / sin leer en dos pantallas** (2026-11-22, con las reglas pegadas): el Jugador 2 con el mapa y la ficha abiertos;
  al abrir la conversación en una, el globito baja en las dos.
  *Resultado:* un secreto: las dos pantallas en 1, se leyó en el mapa y las dos quedaron en 0. Un 📣 público: las dos en 1, se leyó en la ficha y las
  dos en 0 (en el mismo navegador; ver P318.3).
- **✅ hecho en parte (2026-11-24) — Probar: 🕊️ el GM borra con el 🗑 de la Mesa y con 🆕 Registro nuevo** (2026-11-22, con las reglas pegadas): que desaparezcan de la
  Mesa y de las conversaciones de los jugadores (el 🗑, todos; el Registro nuevo, los de antes del combate anterior).
  *Resultado:* el 🗑 del GM en «Claude · pruebas 2» («Historial borrado (1 tiradas y 1 mensajes secretos)»): se fueron de la Mesa de los tres, de la
  conversación abierta del Jugador 2 en vivo, y por la API no quedó ninguno (tampoco el 📣 público). Ojo: el 🗑 borró además toda la Mesa de esa
  partida. **«Registro nuevo» no se probó**: borra de verdad las tiradas, el 📜 historial y los mensajes de antes del combate anterior de la partida
  de pruebas; queda abajo, al final de la cola, para cuando el dueño diga.
- **✅ hecho (2026-11-24, «hacelo», dueño) — Probar: 🕊️ «Borrar la partida» se lleva los mensajes** (2026-11-22, con las reglas pegadas): en una partida de prueba descartable.
  *Resultado:* el GM de pruebas creó «Claude · descartable (borrar)», el Jugador 1 y el Jugador 2 se sumaron con «Unirse», se mandaron dos secretos y
  un 📣 (el índice tenía 2); «Borrar la partida» (con el nombre revisado antes de confirmar) la borró sin errores. Para mirar adentro se volvió a crear
  vacía con el mismo id: 0 secretos, 0 en el índice, 0 públicos; después se la borró de nuevo. Las tres cuentas siguen en «Claude · pruebas 2».

- **✅ hecho (2026-11-24) — 🕊️ Ajustes de los mensajes secretos (P285)** (dueño, 2026-11-22):
  1. **Mensaje público:** «que también exista la posibilidad de mandar un mensaje público» (a toda la mesa; que se vea distinto de una tirada).
  2. **`/r` responde al último que me escribió**, sin poner el nombre («me gusta la sugerencia»); `/m` sigue con el nombre.
  3. **La paloma flotante, siempre a la vista y la ruta principal** para abrir los mensajes («más que la Mesa; de última que sean ambas»):
     que se vea aunque no haya mensajes.
  (Respondido además: se borran con el 🗑 y con «Registro nuevo», bien; paloma en todos lados, bien; sin «responder a todos».)
  4. **Directrices del dueño (2026-11-24, ya lo probó un poco):** «el botón redondo de la paloma sea el lugar para iniciar una conversación,
     para iniciar un mensaje. También para escribir un mensaje que sea para todo el grupo. Y esa misma paloma con un numerito rojo es para abrir
     la conversación, pero al mismo tiempo los mensajes que uno puede ver también le tienen que aparecer en la mesa del log. Y cuando recibís un
     mensaje, el botón tiene que también vibrar un poquito. Y alguna especie de notificación flotante de te llega un mensaje». Se hace junto con
     las pruebas de los mensajes de arriba.
  *Resultado (todo en `comun/mensajes.js`, sin reglas nuevas):* **la paloma** está siempre a la vista (mapa, ficha y GM Tools); con un numerito rojo
  (secretos + públicos sin leer) abre esa conversación; sin nada nuevo abre la ventana con «🕊️ Mensaje secreto» y «📣 Mensaje a todo el grupo», y la
  lista: «📣 Todo el grupo» arriba y una conversación por persona. **📣 A todo el grupo:** una casilla en la ventanita de mandar, la conversación del
  grupo, o `/m Todos texto`; sale en la Mesa de todos (también del GM) en dorado, distinto de una tirada y de un secreto (es una línea de la Mesa,
  así que se borra como las tiradas: P318.1). **En la Mesa** cada uno ve lo que le llega, lo que mandó (otro tono, sin brillo) y lo público, una sola
  vez; el GM sigue sin ver lo de dos jugadores. **Al llegar uno**, la paloma vibra un poquito y sale encima un aviso («🕊️ Te llegó un mensaje de X» /
  «📣 X le escribió a todo el grupo», con el principio del texto) que al tocarlo abre la conversación y se va solo a los 7 s (con «reducir movimiento»,
  sin vibrar). **`/r texto`** responde al último que te mandó un secreto. Probado con clics con las tres cuentas en «Claude · pruebas 2» (los
  renglones «Probar: 🕊️ …» de arriba), con video de la paloma vibrando y el aviso. Los mensajes de prueba se borraron. Dudas: P318. Pruebas
  automáticas: 1090 en verde.
- **✅ hecho (2026-11-24) — Probar: 📖 glosario en «Ver detalle» de una zona con daño** (2026-11-22): el Muro de fuego (o una zona con daño de elemento) en el
  mapa: que se marquen Defensa, Defensa especial y la resistencia al elemento en «Qué frena el daño», y Suela gruesa si es del piso.
  Probado con clics en «Claude · pruebas 2»: el Blanco creep levantó un Muro de fuego de 4 casillas desde la Botonera; «Ver detalle» desde el GM
  y desde el Jugador 1. En «Qué frena el daño» salen marcadas, cada una con su globo al pasar el mouse, **Defensa**, **Defensa especial**,
  **resistencia al fuego** (el globo dice que es lo único que frena el daño directo de ese elemento) y **Suela gruesa** (es del piso). En el
  resto de la tarjeta: Quemadura, Fuego amigo y «vuela» (en Altura); el GM ve además «daño de fuego directo» en la descripción de la habilidad
  (el jugador no la ve: es de un creep). Cada término una sola vez. Nada que arreglar. El muro se borró y el creep quedó como estaba.
- **✅ hecho (2026-11-24) — Probar: 📖 glosario en «Ver detalle» de un estandarte y de una nube** (2026-11-22): el Estandarte de guerra (PdG / Probabilidad de
  Golpe) y la nube de una Bomba de humo o de la varita.
  Probado con clics en «Claude · pruebas 2», desde el GM y desde el Jugador 1: **Estandarte de guerra** (lo clavó el Blanco creep): se marcan
  **Probabilidad de Golpe** (en la frase de arriba), **Evasión** y **Defensa** (en «Cómo se rompe»), con su globo. **Bomba de humo** (la del
  Blanco creep): se marcan **Fuego amigo** y **Sigilo** (en «Estado que deja»); el GM ve además «por la espalda» en la descripción. Los globos
  quedan por encima de la tarjeta y se leen enteros. Detalle menor, sin tocar: el globo de «Probabilidad de Golpe» empieza repitiendo
  «Probabilidad de golpe.» (el texto está pensado para cuando dice «PdG»). La varita de niebla no se probó (la entrada pedía una de las dos).
  El estandarte y la nube se borraron y el creep quedó como estaba.

- **✅ hecho (2026-11-24) — 📖 Revisar en contexto: «Silencio» en el nombre del tótem y el glosario** (dueño, 2026-11-22: «la observación de que marcaba
  silencio como un estado la pondría para revisar al final, porque técnicamente el silencio es un estado, pero lo revisamos en contexto más
  tarde»). Hoy, en «Ver detalle», las filas de nombres («De quién es», «Con qué se puso») no se marcan, así que «Tótem de silencio» no muestra
  el globo del estado Silencio. Mostrarle el caso y decidir juntos.
  **Lo que se vio (2026-11-24, con clics en «Claude · pruebas 2», J1 y GM, un tótem clavado por el Blanco creep):** el tótem **no le pone el
  estado Silencio a nadie**: es un aura de lugar que hace lo mismo (al querer usar una habilidad que cuesta SP adentro, avisa y deja seguir si la
  mesa lo decide), pero el personaje no queda con el estado (no aparece en su ficha, no se resiste y no lo frena «Inmune a controles mentales»,
  que sí frena al estado). La palabra sale solo en el título («🤐 Tótem de silencio») y en «Con qué se puso»; ninguna de las dos se marca. La
  frase de arriba dice «no pueden usar habilidades que cuestan SP», sin nombrar el Silencio, y no hay fila «Estado que deja». Lo único marcado
  en toda la tarjeta: Evasión y Defensa (en «Cómo se rompe»). El globo del estado, si se marcara, diría «Silenciado: no puede usar habilidades
  que cuestan SP mientras dure».
  **Opciones:** (a) dejarlo así: es un nombre, y la frase de arriba ya explica el efecto; (b) sumar a la frase de arriba «(como el estado
  Silencio, pero por estar adentro)» con su globo, para que se entienda que es el mismo efecto sin ser el estado; (c) marcar también las filas
  de nombres (el globo saldría también en un creep o una habilidad que se llame como un término). **Recomendación de Claude: (a)** —o (b) si
  querés el globo—; (c) no, porque diría que el tótem pone un estado que no pone. Para decidir aparte: si el tótem debería respetar
  «Inmune a controles mentales» como el estado.
  **Decidido (dueño, 2026-11-24):** «técnicamente mientras estás en el efecto [del tótem], sí te tiene que aparecer el estado de silencio. Y cuando
  te vas, se te va el estado de silencio. Entonces ahí también se resuelve lo de la inmunidad del control mental». O sea: el aura del Tótem de
  silencio le pone el estado Silencio (el de verdad, el del glosario) a los rivales mientras están adentro y se lo saca al salir (o al romperse
  el tótem); con eso «Inmune a controles mentales» lo frena como al estado.
  **Y (dueño, 2026-11-24):** el título no se marca con el glosario, y la descripción del tótem queda igual («a fines prácticos sucede
  lo mismo, solo que mecánicamente aparece el estado o no»). Opción (a) para el texto.
  *Resultado (2026-11-24):* el aura del tótem le pone el estado Silencio de siempre a los rivales que están adentro («mientras esté en el aura del
  tótem», sin turnos) y se lo saca al salir, al romperse o al borrarse el tótem (`vtt-hexgrid/js/134-totem-silencio.js`). Lo pone una sola pantalla:
  la del jugador (o quien tiene 🎮 el control) para un personaje o invocación, la del GM para un creep. Lo frena lo que frena al estado (Inmunidad
  mental, Inmunidad a CC, Invulnerable): no le entra, cartel «INMUNE» y línea en la Mesa. Al querer usar una habilidad de SP sale el aviso de
  siempre del estado, una sola vez. Un Silencio que ya tenía por otra cosa no se toca (P319). Título y descripción del tótem, igual; ya no sale el
  «Silenciado (tótem)» de área (sería doble). Probado con clics en «Claude · pruebas 2» (GM y Jugador 1): entrar (iconito, globo, ficha), el aviso
  al usar Remolino, salir, Inmunidad mental, romper el tótem, borrarlo y con un Silencio previo.
- **✅ hecho (2026-11-24) — Probar: 🙈 golpe a un personaje escondido que NO lo delata, visto desde el GM** (2026-11-22, P263): un área de un creep sin daño
  (o con daño menor que su Sigilo) contra un personaje en sigilo; que el GM no vea nada aunque le pegue. En la prueba, la Nova arcana siempre lo delató.
  Probado con clics en «Claude · pruebas 2» (GM de pruebas y Jugador 1, cada uno en su pantalla). Blanco J1 (Sigilo 6) escondido al lado de los creeps.
  (1) **Grito espeluznante** de Control mental 4 (onda de 3, 1d6 de daño: nunca pasa de 6, así que con Sigilo 6 nunca lo delata): al GM solo le
  salió «Grito espeluznante ejecutada» y la línea de siempre de la habilidad; nada de J1 (ni cuadro, ni Crónica, ni Mesa). J1 tuvo su duelo aparte
  (Res.Mt), perdió a propósito, le entraron 3 (1 + 2 de la Botella del creep: 50 → 47), se le puso Pánico y **siguió en Sigilo**; el GM siguió sin verlo.
  (2) **Nova arcana** de Arcano 3 con 5 de daño: J1 la esquivó; el GM no vio nada. (3) **Control**: Nova arcana con 9 de daño, J1 no la esquivó → «🕶
  Blanco J1 se delató y salió del sigilo», el GM lo ve y ve la línea del golpe. **❌ Lo que lo delata igual** (a la cola, abajo, y P320): los talismanes
  de quien lanza el área publican en la Mesa para todos. En (1), al GM le salió «😈 La Botella de Control mental 4: … el diablito se ríe» y el cartel
  «El diablito se ríe» (o sea: le pegó a alguien); en (3), «🔮 Cabeza reducida de jíbaro de Arcano 3: Blanco J1 queda Maldito», con el nombre, antes
  de que se delatara. Capturas en la carpeta de la prueba (cola86).
- **✅ hecho (2026-11-24) — Probar: 🙈 área contra un escondido con línea, cono, área con centro y con dodge roll** (2026-11-22, P263): solo se probaron ondas
  (Shockwave, Nova arcana). Mirar la Lanza arcana (chispas solo sobre los que se ven), un cono y un área con dodge roll (el escondido se mueve solo
  en su pantalla).
  Probado con clics en «Claude · pruebas 2» (GM de pruebas y Jugador 1, sin 👁), Blanco J1 en Sigilo y Arcano 3 lanzando (a Arcano 3 se le prestaron
  la Bola de fuego y el Hálito polar mientras duró la prueba). (1) **Línea, Lanza arcana**, con la Abeja de J1 a la vista y J1 escondido detrás: el
  GM vio el duelo y el dodge roll de la Abeja y nada de J1; la lanza y sus chispas, solo sobre la Abeja. J1 tuvo los dos duelos (el suyo como botón
  abajo), ganó la Evasión y se movió fuera de la línea: el GM no vio el movimiento. (2) **Área con centro y dodge roll, Bola de fuego** sobre J1 solo:
  al GM, «No hay nadie adentro del área»; J1 su duelo, ganó, arrastró su token 2 casillas y «logró salir»; el GM, nada. (3) **Cono, Hálito polar**
  (con dodge roll): como el cono es el mismo que el de detección, un escondido solo puede estar adentro si está en una nube (si no, el creep ya lo
  vio); J1 en una Niebla, a 3 casillas: el GM, «No hay nadie adentro del área»; J1 ganó la Evasión, no llegó a salir, recibió 3 (a mano, menos que
  su Sigilo) y Escarcha, y siguió en Sigilo. En las tres, el GM sin toasts, Mesa ni Crónica del escondido. **Visto**: en la línea, mientras J1
  resolvía el duelo de la Abeja, a los 40 s la pantalla del GM tiró sola la Evasión de J1 («solo: no contestó»): ver P321. Capturas: cola88.
- **✅ hecho (2026-11-24) — Probar: 🙈 el GM con 👁 Revelar lo oculto ve el duelo de un personaje escondido y lo resuelve a mano** (2026-11-22, P263).
  **Y (dueño, 2026-11-24):** revisar bien qué hace exactamente «👁 Revelar lo oculto», para garantizar que además de personajes ocultos
  revele trampas y otras cosas que el GM pudiera no ver.
  **Resultado:** el inventario de lo que revela está en `vtt-hexgrid/CLAUDE.md` («👁 Qué revela…»). Ya revelaba a los personajes e invocaciones
  en Sigilo, invisibles o adentro de una nube, las trampas de los jugadores, el duelo y el área de un escondido y sus líneas de la Mesa. **Faltaba
  y se sumó:** el detalle de la trampa que pone un jugador en la Mesa (antes, ni con el ojo); que el duelo de un escondido aparezca al toque al
  prender el ojo (antes esperaba a que el duelo cambiara) y se cierre al apagarlo; y **que se note**: un cartelito fijo arriba «👁 Revelando lo
  oculto · Apagar», y lo que se ve solo por el ojo va con contorno rojo punteado y un 👁 (token, trampa, fila del orden de turnos, cartel de la
  casilla, área en rojo y el cuadro del duelo con un aviso arriba). Los mensajes secretos entre jugadores siguen privados (sin tocar).
  **Probado con clics en «Claude · pruebas 2» (GM, Jugador 1 y Jugador 2):** Blanco J1 en Sigilo y una trampa suya; con el ojo apagado el GM no
  veía ninguno; prendido, los dos con su contorno rojo y su 👁, el cartel de la casilla con «la ves porque estás revelando lo oculto» y J1 con 👁 en
  el orden de turnos; apagado (con el botón del cartelito), todo como antes. Con el ojo apagado, la Bola de fuego de un creep sobre J1: al GM «No
  hay nadie adentro del área» y sin duelo; al prender el ojo le apareció el botón «👁 ✨ Ver ejecución: Arcano 3 → Blanco J1», lo abrió (con el
  aviso arriba) y lo resolvió a mano (✍ la Evasión de J1, otro valor de daño menor al Sigilo, la Quemadura): J1 siguió escondido. Los jugadores
  no vieron nada nuevo (solo el aviso de siempre del ojo). Quedó una pregunta: P322 (con el ojo prendido, un área alcanza al escondido como
  duelo normal y se lo puede elegir de objetivo). Capturas: cola89. Lo que no se probó con clics, al final de la cola.
- **✅ hecho (2026-11-24) — Probar: 🙈 la Mesa de la ficha suelta y de GM Tools con un duelo escondido** (2026-11-22, P263). Probado con clics en
  «Claude · pruebas 2»: el mapa abierto para los tres y, al lado, GM Tools (GM de pruebas, sin «👁 Revelar lo oculto») y la ficha suelta de Blanco J1
  (Jugador 1) y de Blanco J2 (Jugador 2). **Sin delatarse** (Blanco J1 en Sigilo, el Grito espeluznante de un creep con la Botella, 3 de daño): en
  GM Tools el GM vio solo el anuncio del Grito y, después, «el diablito quemó a Control mental 4» (sin decir a quién le pegó); ninguna línea con el
  nombre de Blanco J1 ni su duelo. Jugador 1 y Jugador 2 (su bando) vieron en la ficha todo el duelo: las dos tiradas, el +2 de la Botella, los 3 de
  daño, el Pánico y el resumen con «Ver detalle del duelo». **Se delata** (la Nova arcana con 9): las tres Mesas muestran «se delató», el Maldito y,
  **con un arreglo**, también la cuenta del daño y el resumen del duelo. Antes, en GM Tools esas dos líneas seguían escondidas (iban marcadas como del
  duelo oculto aunque ya se había delatado; el mapa del GM sí las mostraba). Ahora, si el golpe lo delata, el duelo queda anotado y lo que sigue va a
  la vista de todos (`comun/duelo.js`, `vtt-hexgrid/js/13`; prueba automática nueva, 1102 en verde). Las tiradas de antes de delatarse siguen siendo
  solo de su bando (igual que en el mapa). Capturas: cola90.
- **✅ hecho (2026-11-24) — Probar: 🙈 el vencimiento de 40 s con un personaje escondido, con el código nuevo en la pantalla del GM** (2026-11-22, P263): se
  probó con la pantalla del GM todavía con el código de antes (tiró la Evasión de J2, aceptó el daño y aplicó el Empujón solo); con el código
  nuevo solo se probó con el creep.
  **Probado con clics en «Claude · pruebas 2»** (GM de pruebas sin 👁 y Jugador 1, que no tocó nada): Blanco J1 en Sigilo, pegado a Arcano 2
  (Nova arcana: daño y Empujón) y, aparte, adentro de una Niebla en el cono de Hunter 5 (Abanico: solo daño; a los dos se les bajó el daño a 1d4
  mientras duró la prueba, para que no se delatara). **Lo que anduvo:** a los ~45 s la pantalla del GM tiró sola la Evasión («solo: no
  contestó»), aceptó el daño, lo aplicó (Nova 2, Abanico 2 − Defensa 1 = 1) y siguió escondido; el GM no vio cuadro, Crónica ni Mesa de J1; el
  Jugador 1 vio todo su duelo y lo que pasó. Con un daño mayor que su Sigilo (12 y 7 con el 2d6 de siempre) se delató y desde ahí todo a la vista, bien.
  **❌ → arreglado, dos cosas:** (1) **cada paso esperaba otros 40 s** (tirar, aceptar el daño, los efectos): el empujón llegaba a los 2 minutos
  y medio. Ahora, si la pantalla del GM ya lo tomó una vez, los pasos que siguen van enseguida (unos 4 s, lo que tardan los dados; `comun/duelo.js`,
  `ocultoReloj`): el daño entra ~10 s después de la Evasión. (2) **El Inamovible lo delataba**: Blanco J1 lleva unas botas con Inamovible 33 %, y
  al empujarlo se abría para todos el cuadro «✨ Inamovible: Nova arcana: empuja a Blanco J1», también en la pantalla del GM, con el nombre, y
  quedaba esperando (15 minutos) a que alguien lo tirara. Ahora ese cuadro va marcado como el duelo oculto (`vtt-hexgrid/js/21` y `js/78`): lo ve
  solo su bando (y el GM con 👁) y, si nadie lo tira, a los 40 s la pantalla del GM lo tira sola. Probado de nuevo con clics: no salió (4 en el
  d6), lo empujó 2 casillas y siguió escondido; el GM no vio nada. Pruebas automáticas nuevas (1104 en verde). Capturas: cola91 (la «0-…» es la de
  antes del arreglo). Sin probar: el caso de P321 (vence mientras resuelve otro duelo) y un área con un estado.

- **✅ hecho (2026-11-24) — 🥷 Aviso al escondido cuando el daño no alcanza para delatarlo** (dueño, 2026-11-23): «si a un personaje escondido se le hace
  daño que no alcanza para revelarlo, al usuario le tiene que aparecer: te hicieron tanto de daño, pero no alcanzó tu nivel de sigilo, por lo cual
  seguís escondido, o algo por el estilo». A quien maneja al escondido (jugador o GM por un creep), solo a él. Ver también P288.
  Hecho: cartel al centro «🥷 Seguís escondido — Te hicieron 3 de daño, pero no alcanzó tu Sigilo (6): seguís escondido.» (un creep, al GM: «A Rata 1
  le hicieron…: sigue escondido»). Sale con todo daño que pasa por el chequeo de delatarse (áreas, ondas, conos, líneas, zonas, trampas) cuando le
  sacó vida sin pasar su Sigilo; si lo delata, no sale (queda el «se delató»). Solo a quien lo maneja (quien tiene 🎮 el control, si no su dueño; un
  creep, el GM): nadie más lo ve, ni en la Crónica (`vtt-hexgrid/js/03` `sigiloAguantaAvisar`, js/16 tipo `sigilo-aguanta`, textos en
  `Combatiente.sigiloAguantaTxt`). Probado con clics en «Claude · pruebas 2» (GM sin el ojo y Jugador 1): la Nova arcana con 1d4 le sacó 3 a Blanco J1
  escondido → a J1 le salió el cartel, el GM no vio nada; control con 1d4+8 (12) → «se delató», sin cartel. Pruebas automáticas nuevas (1108 en verde).
  Capturas: cola92. Sin probar con clics: zonas, trampas y un creep escondido (en la cola).

- **✅ hecho (2026-11-29): resumen en [docs/nubes-que-tapan.md](nubes-que-tapan.md) — ☁ Definir las nubes que tapan la vista** (dueño, 2026-11-23: «yo por niebla pensaba que era tipo una nube
  que se ponía en el territorio… la polvareda o algo así… Todo lo que son nubes, por ejemplo la Polvareda de la rata, quiero saber más o menos cómo
  funcionarían esas cosas que ocultan la vista. No tengo bien claro las reglas de esa parte»). Explicarle cómo funcionan hoy las nubes (Polvareda,
  Bomba de humo, varita de niebla, virote de humo, zonas con nube: qué tapan, quién ve adentro, cuánto duran, el viento) y las preguntas para
  decidir; P264 (el creep que actúa desde una nube) va con esto. La niebla de guerra del mapa ya se le explicó aparte.
  *Resultado:* cómo funcionan hoy (qué las crea, tamaño, duración, quién ve qué, el viento, atacar desde adentro, lo que no tapa) y las
  preguntas P408–P416 (más lo que queda de la P264), con recomendación. No se programó nada.

- **✅ hecho (2026-11-24) — Probar: 📺 la tele con el Portal cósmico** (2026-11-23): el Portal trampa de un creep donde quien la puso elige adónde manda, y el
  caso en que lo mueve otra pantalla (un jugador mandando a un creep: paso «portal-mover»). Solo se probó el Glifo (destino fijo), que usa la misma
  función.
  Probado con clics en «Claude · pruebas 2» (GM de pruebas, Jugador 1, Jugador 2), con video. (1) El Portal de un creep, lo pisa Blanco J1: pierde
  la Res.CC, el GM toca «🌀 Elegir adónde lo mandás» y una casilla a 3; la tele (se apaga donde estaba, se prende donde llega) en las tres pantallas
  y el token queda en el destino; después, Pajaritos 1 turno. Con las Botas de estibador, el Inamovible (5 o 6 en 1d6) lo dejó en el lugar y el
  Pajaritos entró igual. (2) El Portal de Blanco J1, lo pisa un creep: el Jugador 1 elige el destino, la pantalla del GM mueve al creep
  («portal-mover»), la tele en las tres y Pajaritos. (3) El creep gana la Res.CC (✋ 15 contra 11): «¡Lo resistió!», no se mueve, sin tele y sin
  Pajaritos (como dice la trampa: ganar la Res.CC frena las dos cosas). **Arreglado:** mientras el portal lo llevaba, el cartel decía «Se está
  tirando en otra pantalla…» también en la pantalla que lo estaba mandando; ahora dice «🌀 El portal se lo está llevando…». Visto: en la pantalla de
  la víctima (y la del GM en el caso 2) el cartel de la trampa tapa la casilla de donde sale, así que ahí la tele se ve solo al llegar (entrada
  nueva al final de la cola), y la tele arranca 3 a 6 s después del clic.
- **✅ hecho (2026-11-24) — Probar: 📺 la tele con la Trampa de teleport de Terreno y Formas** (2026-11-23). Probado con clics en «Claude ·
  pruebas 2» (GM de pruebas, Jugador 1, Jugador 2), con video. El GM la arma con 🪤 Trampas (paso 7 «Teleport»), marca el destino y la pone: se
  crea sin error de permisos. Blanco J1 la pisa: «¡Cayó en la trampa!», los pulsos violeta/azul y la tele (se apaga en la trampa, se prende en el
  destino) en las pantallas del GM y del Jugador 2, y el token queda en el destino en las tres; la Mesa dice «🌀 Teleport de prueba: Blanco J1 fue
  teletransportado…». **Arreglado:** con 🪤 Trampas el clic en el mapa no dibujaba nada (solo miraba «Formas libres» desde 2026-09-28), así que no
  se podía poner la trampa; ahora sí (`dibujaElemento()`, js/14). Visto: en la pantalla del Jugador 1 el cartel «¡Cayó en la trampa!» sale antes
  y tapa la tele (se ve solo, oscurecida, la llegada): es lo de la entrada «📺 El cartel de la trampa tapa la tele del Portal cósmico».
- **✅ hecho (2026-11-24) — Probar: 📺 la tele de un teletransporte con un token oculto, en sigilo o en la niebla, y con «reducir movimiento»** (2026-11-23): por
  código, una pantalla que no ve el token no dibuja la tele (como el Parpadeo) y con «reducir movimiento» salta sin animación; no se probó en el mapa.
  Probado con clics en «Claude · pruebas 2» (GM de pruebas, Jugador 1, Jugador 2), con un portal de Invocar portal, video de las tres pantallas.
  (1) Blanco J1 en Sigilo pasa por el portal: el GM no ve ni la tele ni el token, en la salida ni en la llegada; el Jugador 1 y el Jugador 2 ven la
  tele entera. (2) Una niebla de varita: saliendo de adentro, el GM ve solo la llegada; entrando, solo la salida; los dos jugadores, todo.
  **Arreglado:** saliendo de la niebla, si la casilla nueva llegaba mientras se apagaba, el GM alcanzaba a ver el final del apagado (el puntito) en
  la salida, adentro de la nube: ahora cada lado se dibuja solo si esa pantalla vería al token ahí (`blinkTvVeoEn`, js/111; prueba automática).
  (3) Con «reducir movimiento» en las tres pantallas: el token salta sin tele. Visto aparte: los pulsos del portal sí se ven en la pantalla que no
  ve al token, y se animan igual con «reducir movimiento» (P323).

- **✅ hecho (2026-11-24: con las reglas pegadas se crea sin error de permisos y al pisarla teletransporta; probado con clics, ver «Probar: 📺 la tele con la Trampa de teleport») — 🔒 Arreglar las reglas: la Trampa de teleport de Terreno y Formas no se puede crear** (visto en la tarea de la tele,
  2026-11-23): `trampaDestino` está validado pero falta en la lista de campos que se pueden crear de `elementoValido` (firebase/firestore.rules),
  así que crearla da error de permisos. Sumarlo, avisarle al dueño que pegue las reglas, y probar crearla y pisarla con la tele.

- **✅ hecho (2026-11-29) — 🏃 Un creep que se va por un Town portal no cuenta como escapado** (dueño, 2026-11-23, visto en la
  última partida: «un creep usó un town portal, se fue del mapa y a la hora de calcular el botín no lo tomó como escapado… repasar ese caso y
  discutir cómo resolverlo. En principio se me ocurre que cuando un creep hace blink out, le aparezca al GM qué hacer con la experiencia o algo
  así»). Revisar cómo «Batalla terminada» decide quién escapó, contarle el caso y conversar la solución antes de programar.
  *Resultado:* **en qué fallaba** (reproducido con clics en «Prueba · General»): al publicar un combate, todos los creeps del reporte quedan marcados
  «ya cobrado» —también los que escaparon vivos— y esa marca los sacaba de todos los reportes siguientes (en el mapa nada la borra; solo «↺ Reiniciar
  combate» de GM Tools). Un creep que ya había escapado una vez (por ejemplo, el del portal del 20/11) y volvía a pelear no aparecía más: el Hachero,
  marcado así y recién ido por el portal, no salía en 🔮 Simular. Otro caso que tampoco se anotaba: el mapa en narrativo. El caso exacto del 23/11 no se
  pudo confirmar (P418 4). **Arreglo:** la marca solo vale mientras el creep siga caído (`CombateFin.yaCobrado`); en pie, vuelve a contar (P418 3).
  **El aviso nuevo** (`comun/escapados.js`, vtt-hexgrid/js/143): cuando un creep sale del mapa por un portal durante un combate (modo Combate o el orden de
  turnos iniciado), a la pantalla del GM le sale «🌀 <creep> se fue por un Town portal: ¿cuenta como escapado?» Sí / No (el cartel de siempre). Sí →
  «Escapó 🌀» al finalizar, con sus reglas de siempre; No → no se cuenta (no aparece en el reporte). Si no se contestó (la pantalla del GM se cerró), sale
  al volver a abrir el mapa, y si sigue sin contestar, al apretar 🏁 Finalizar combate (Simular o Avanzar, también desde GM Tools) antes del reporte.
  Ctrl+Z de la entrada al portal lo saca. En narrativo no pregunta (P418 1). Sin reglas nuevas. **Probado con clics** (GM, «Prueba · General», en
  Combate): el Hachero marcado «ya cobrado» volvió a salir «Escapó 🌀»; el Escudero → Sí → «Escapó 🌀»; el Sangrador → No → no aparece; el Mago sin
  contestar → recargar el mapa → la pregunta volvió; sin contestar → Finalizar → Simular la preguntó antes del reporte → Sí → «Escapó 🌀 +7 XP» (Escudero,
  Mago y Sanador); Ctrl+Z del Maldito sacó la pregunta y lo devolvió; en narrativo, el Maldito se fue sin pregunta ni anotación. Sin publicar nada;
  `gm/escapados` vaciado; `restaurar.js`: «quedó igual». Pruebas automáticas: 2 nuevas (1310 en verde). Capturas en `cola187/`. Lo que falta: `docs/pruebas-en-el-mapa.md`.

- **✅ hecho (2026-11-24) — Probar: 🙈 inicio de turno de un escondido con 👁 Revelar lo oculto** (2026-11-23): probado con clics en «Claude · pruebas 2»
  (GM de pruebas, Jugador 1 y Jugador 2), con Blanco J1 en Sigilo y un veneno de 3 turnos (−1 de vida al empezar), orden Blanco J2 → Blanco J1.
  (a) **Con el 👁 apagado**: al empezar el turno de J1, el GM no vio nada (ni la tarjeta, ni la fila del orden, ni la línea de la Mesa al aplicar); el
  Jugador 1 vio su «▶ Empieza tu turno» (veneno 3 → 2, vida 50 → 49) y lo aplicó; el Jugador 2 (su aliado) vio la tarjeta y la línea, como siempre.
  (b) **Con el 👁 prendido**: el GM vio la tarjeta «Empieza el turno de Blanco J1 · ▶ Aplicar por él» y la fila con el 👁; con el Jugador 1 sin tocar
  nada, «▶ Aplicar por él» lo aplicó (veneno 2 → 1, vida 49 → 48), el GM vio la línea en la Mesa y al Jugador 1 su ventana le pasó a «✔ Ya se aplicó
  (lo aplicó el GM)». Los jugadores no vieron nada nuevo, salvo la línea de siempre «El GM está revelando lo oculto». Como dice P322 (2), la línea
  de la Mesa del turno anterior (llegada con el ojo apagado) no apareció al prenderlo. Sin arreglos. Duda aparte: P324 («Cómo quedó el grupo»).
- **✅ hecho (2026-11-24) — Probar: 🙈 escondido y ▶ Iniciar combate / ⏬ Demorar / ⟳ Pasar de ronda / ↩ fin del turno libre** (2026-11-23): las cuatro
  tarjetas usan la misma regla (a los que lo ven, con su nombre; a los rivales, la de siempre sin él); solo se probó con ▶ Siguiente.
  Probado con clics en «Claude · pruebas 2» (GM de pruebas sin 👁, Jugador 1 y Jugador 2), Blanco J1 en Sigilo con un veneno de prueba.
  (a) **▶ Iniciar combate** con J1 primero: el GM vio «Ronda 1 · Empieza el combate · Sigue el orden de turnos» sin nombre; J1, su «▶ Empieza tu
  turno»; J2, «Empieza el combate: turno de Blanco J1». (b) **⟳ Pasar de ronda** en el turno de J2: el GM, «Ronda 2 · Pasa el turno»; J1 y J2, «Ronda 2 ·
  Empieza el turno de Blanco J1». Con J1 todavía sin jugar (se saltea), el GM vio solo «⏭ El GM pasó de ronda» y J1/J2 la tarjeta aparte de J1.
  **Arreglado**: el cartel de confirmar le nombraba al GM a J1 («Queda 1 turno sin jugar… (Blanco J1)») y la línea decía «se saltearon los turnos de
  alguien más» (le contaba a todos que había un escondido): ahora el cartel cuenta solo a los que el GM ve y la línea nombra solo a los que se ven.
  (c) **↩ fin del turno libre** (turno libre a J2 en el turno de J1): el GM vio «Termina el turno libre: sigue el orden de turnos»; J1 y J2, «Vuelve el
  turno de Blanco J1». **Arreglado**: el botón del GM decía «↩ Volver a Blanco J1» y el cartel de «Es el turno de…» decía «termina el de Blanco J1» /
  «vuelve a Blanco J1»; ahora, sin el nombre del escondido («↩ Volver», «el turno en curso», «quien lo tenía»). (d) **⏬ Demorar** con J1 escondido
  como el siguiente: el GM vio «⏬ Pasa el turno · Blanco J2 demora su turno: juega justo después» y la Mesa «le toca al siguiente»; J1 y J2, «Empieza el
  turno de Blanco J1». Ojo: el GM sin 👁 no puede apretar ▼ en el que juega cuando el de abajo es el escondido (no ve su fila: el ▼ queda apagado); se
  probó llamando a lo mismo que hace ▼. Duda: P325. Capturas fuera del repo.
- **✅ hecho (2026-11-24) — Probar: 🙈 el fin de turno de un escondido con algo que contar** (2026-11-23): si al terminar su turno le pasa algo (un estado
  que vence), va en su propia tarjeta, solo para los que lo ven; en la prueba no hubo líneas de fin de turno.
  Probado con clics con Blanco J1 en Sigilo y «Tropezado» (se va al terminar el turno). **Arreglado**: un estado que se va al terminar el turno
  (Tropezado, Acelerado) se iba en silencio, así que nunca había nada que contar; ahora deja «Tropezado: se terminó» (personaje, invocación y creep;
  `Combatiente.terminarTurnoEstados`, `FichaMantenimiento.finTurno`, prueba nueva; `comun/pruebas.html` 1112 en verde). Con ▶ Siguiente: J1 y J2 vieron
  la tarjeta aparte «Turno de Blanco J1 · Terminó el turno de Blanco J1: Tropezado: se terminó» y la línea de la Mesa; el GM no vio nada de J1 (solo
  «Empieza el turno de Blanco J2»).
- **❌ Probado con clics (2026-11-24) — 🙈 una zona de «al empezar su turno» (Muro de fuego) bajo un escondido, y el cartel flotante de inmunidad**
  (2026-11-23). En «Claude · pruebas 2», modo combate, orden Blanco J1 → Blanco J2, Blanco J1 en Sigilo (Sigilo 6) parado sobre el Muro de fuego
  de Blanco creep; GM de pruebas con el 👁 apagado, Jugador 1 y Jugador 2 mirando.
  - ✅ Al empezar su turno, a Jugador 1 le sale el renglón «🔥 Muro de fuego: estás adentro al empezar tu turno» dentro de «▶ Empieza tu turno», y
    lo resuelve él con «🔥 Tirar el daño (3d4)». El token sigue sin verse para el GM (ni el cartel flotante).
  - ❌ **Lo delata ante el GM: el daño va al cuadro del duelo de siempre y lo tira el GM** (es una zona de un creep). Al GM se le abre «Muro de
    fuego: el daño · Blanco creep VS Blanco J1» con «🎲 Tirar el daño», y además ve en la Crónica «🔥 Blanco J1 está en Muro de fuego…» (desde que
    empieza el turno, antes de tirar) y en la Mesa «Blanco creep le hizo Muro de fuego: el daño a Blanco J1. Le bajó 6 de vida». Como el GM sabe
    dónde está su muro, sabe dónde está J1. Lo mismo ve Jugador 2 (está bien: es su aliado). Arreglo grande y con dudas: entrada nueva al final
    de la cola y P326.
  - ✅ **No lo delata** (6 de daño, Sigilo 6): sigue escondido, Jugador 1 ve «🥷 Seguís escondido · Te hicieron 6 de daño, pero no alcanzó tu
    Sigilo (6)» y la Quemadura; el GM no ve el token, ni la casilla, ni el cartel flotante (sí todo lo de arriba).
  - ✅ **Lo delata** (10 de daño, puesto a mano con «✍ Otro valor»): «🕶 Blanco J1 se delató y salió del sigilo» para todos, el token aparece y
    todo sigue normal.
  - ✅ **Inmune** (resistencia al fuego 99): el daño entra 0 y el cartel «INMUNE AL FUEGO» flota sobre el token para Jugador 1 y Jugador 2; a la
    pantalla del GM le llega el aviso pero no dibuja nada (no ve el token). (La Crónica y la Mesa del GM igual dicen que el muro le pegó: ver arriba.)
  - Aparte: «🩺 Cómo quedó el grupo» le mostró al GM «En la zona: Muro de fuego» de Blanco J1 escondido: va con P324.
  - Capturas (fuera del repo, en el mismo momento): `4-aplicado-GM.png` y `4-aplicado-J1.png`.
- **✅ hecho (2026-11-24) — Probar: 🎲 una invocación o un refuerzo que entra solo al orden de turnos, y ⏭ Pasar de ronda con un tótem en un orden viejo**
  (2026-11-23): por código, la invocación nueva y el refuerzo pasan por la misma regla (`iniciativaOcupaLugar`) y Pasar de ronda no le hace pasar el
  turno a un tótem o estandarte; no se probaron en el mapa (hoy ninguna invocación ni refuerzo es un objeto inerte: es solo la red de seguridad).

  **Dueño (2026-11-24):** la parte del tótem en un orden viejo se descarta («si queda algún estandarte o tótem directamente se puede borrar a mano…
  a partir de ahora no deberían ni entrar a la lista de turnos»). Y se define: **una invocación o un refuerzo, el turno en que entra, tira su
  iniciativa automáticamente y se ubica en el orden; tiene Mareo de invocación hasta el inicio del próximo turno de quien lo invocó**. Armarlo
  junto con la prueba.
  - ✅ **Programado (2026-11-24):** el Mareo de invocación ya no es «su primer turno»: dura hasta que empieza el próximo turno de quien la invocó
    (una invocación → el personaje dueño; un refuerzo → el creep que lo llamó). Si le toca jugar antes, no actúa (el cartel de siempre ahora dice
    «No actúa hasta que empiece el próximo turno de X», con «Hacerlo igual»); reacciona igual. Al empezar el turno de quien invocó se le va, con su
    línea en la tarjeta del turno y en la Mesa («😵 Abeja de prueba ya no está mareada: empezó el turno de Blanco J1»). También se va si quien invocó
    sale del orden o está caído. Los refuerzos ahora tiran su iniciativa y entran en su lugar (antes: justo detrás de quien los llamó, con su mismo
    número y sin mareo). Si quien invocó no está en el orden, el mareo de antes (su primer turno). `vtt-hexgrid/js/135`, `OrdenTurnos.mareoSeVa`.
    Duda nueva: P327 (si saca más que quien la invocó, pierde también su primer turno de la ronda siguiente).
  - ✅ **Invocación, con clics** en «Claude · pruebas 2» (GM y Jugador 1): orden Blanco J1 30 · Blanco J2 25 · Blanco creep 0, turno de J1. J1 pone
    la Abeja con 👥 → «Ponerlo en el mapa»: tira 1d4 = 4 (va a la Mesa) y entra entre J2 y el creep, con el estado «Mareo de invocación · hasta que
    empiece el próximo turno de Blanco J1» (se ve en el globo del iconito 😵). ▶ Siguiente hasta su turno: el inicio de su turno no le saca el mareo;
    J1 la quiere mover y sale «Abeja de prueba recién llega: está mareada · No actúa hasta que empiece el próximo turno de Blanco J1»; no se mueve.
    Ronda 2, empieza el turno de J1: el mareo se va (línea en la tarjeta del GM) y el 😵 desaparece del token.
  - ✅ **Refuerzo, con clics** (ningún creep de la partida llama refuerzos: se le sumó a Blanco creep un «Chillido de prueba» y después se sacó).
    Orden J1 30 · Blanco creep 20 · J2 10 · Abeja 4, turno del creep: Acciones → Ejecutar → clic en una casilla libre. Llega «Blanco creep
    (refuerzo)», tira 1d4+1 = 5 (en la Mesa) y entra entre J2 y la Abeja, mareado «hasta que empiece el próximo turno de Blanco creep». En su turno
    el GM lo quiere mover: el cartel del mareo, no se mueve. Ronda 3: J1 juega, empieza el turno del creep → «😵 Blanco creep (refuerzo) ya no está
    mareada…» en la Mesa de todos (desde entonces dice «mareado» para un creep).
  - Capturas (fuera del repo): `cola99/2-J1-le-toca-a-la-abeja-y-esta-mareada.png`, `cola99/5-GM-le-toca-al-refuerzo-y-esta-mareado.png`.
  - Partida como estaba: narrativo, sin orden, la Abeja en su casilla, sin el refuerzo ni el Chillido de prueba, Blanco creep 60/60 sin estados.
  - ✅ **Ajuste por P327 (2026-11-24):** el mareo le hace perder **solo su primer turno**: se va al terminarlo o al empezar el turno de quien la
    invocó, lo que pase primero (invocaciones y refuerzos, con o sin quien los llamó en el orden). Cartel: «No actúa en su primer turno». **Con
    clics, el caso «saca más»:** orden J2 25 · creep 20 · J1 0, turno de J1; la Abeja saca 2 (más que J1) y entra antes de él (su lugar ya pasó).
    Ronda 2: le toca antes que a J1, está mareada y no se mueve; al terminar su turno, «😵 Abeja de prueba ya no está mareada: terminó su primer
    turno» en la Mesa. Ronda 3: se mueve sin cartel. Perdió un solo turno. Captura: `cola100/1-J1-saca-mas-que-J1-ronda-2-pierde-su-primer-turno.png`.
- **✅ hecho (2026-11-24) — ➕ Sumar un token al orden de turnos a mano (P291)** (dueño, 2026-11-23: «sí, quiero que lo hagas»): en el menú del token, para el
  GM, «➕ Sumar al orden de turnos» (y «➖ Sacar del orden» si ya está), aunque la regla diga que no ocupa lugar (un tótem, un token suelto…).
  - Dónde: en el «⋯» del token, solo el GM y con el orden de turnos armado (`vtt-hexgrid/js/136-sumar-al-orden.js`). Un jugador no lo ve.
  - Sumar: si tiene datos (personaje, invocación, creep, tótem) pregunta «🎲 Tirar su Iniciativa» (la de siempre, a la Mesa) o «✍ Escribir el
    número»; un token suelto, directo el número. Entra en su lugar como una invocación (`OrdenTurnos.entrarConTirada`; si su lugar ya pasó en esta
    ronda, juega desde la próxima: P301 b sigue en la cola), sin Mareo, con «➕ X entra al orden de turnos (lo sumó el GM) con N: queda después de Y»
    en la Mesa. Un tótem o un suelto «No» quedan marcados (`iniciativa: true`) para que Ordenar, Traer tokens y ▶ Siguiente los respeten.
  - Sacar: pregunta (y avisa si es su turno) y sale con `temporalFueraDelOrden` (js/54): si era su turno, termina y le toca al siguiente con su
    «Empieza el turno». «➖ X sale del orden de turnos (lo sacó el GM)» en la Mesa. Lo marcado vuelve a quedar afuera. Si los jugadores no lo ven,
    sin línea en la Mesa (solo un aviso al GM). Dudas: P328.
  - **Probado con clics** en «Claude · pruebas 2» (GM y Jugador 1), con el combate en marcha (J2 25 · Blanco creep 20 · J1 10, turno de J2): sumé un
    Tótem de silencio con 15 (quedó después de Blanco creep) y un token suelto «No» (Cofre) con 30 (primero; su lugar ya pasaba: juega desde la
    próxima). ▶ Siguiente: J2 → creep → **tótem** → J1 → ronda 2 → **Cofre**. Saqué a Blanco creep (no era su turno) y a Blanco J2 **en su turno**
    (le tocó al tótem, J2 quedó como que ya jugó). Volví a sumar a Blanco creep con «🎲 Tirar su Iniciativa» (sacó 4, a la Mesa) y saqué al tótem
    (volvió a quedar afuera). El Jugador 1 no ve ➕ ni ➖ en su «⋯». Pruebas automáticas: 1116 en verde (+2).
  - Capturas (fuera del repo): `cola101/1-GM-totem-menu-sumar-al-orden.png`, `cola101/5-GM-saco-a-J2-en-su-turno-le-toca-al-totem.png`.
  - Partida como estaba: narrativo, sin orden de turnos, sin el tótem ni el Cofre, Blanco creep igual que antes.
  - ✅ **Ajuste por P328 (2026-11-24):** sin el «➖ Sacar del orden» en el token (se saca con la ✕ de la tabla). La ✕, si saca al que tiene el turno,
    termina su turno y empieza el del siguiente con su «Empieza el turno» (antes no), con «➖ X sale del orden de turnos (lo sacó el GM)» en la Mesa (sin
    línea si los jugadores no lo ven), y lo deja afuera: «Traer tokens» no lo vuelve a traer hasta que el GM lo sume con ➕ (o se vacíe el orden: Limpiar
    o el fin del combate). **Con clics:** el «⋯» de J2 (en el orden) ya no tiene ➕ ni ➖; ✕ a J2 en su turno → «Empieza el turno de Blanco creep»;
    Traer tokens trajo a todos menos a J2; ➕ a J2 → volvió a entrar. Pruebas automáticas: 1116 en verde. Captura:
    `cola102/1-GM-la-X-saca-a-J2-en-su-turno-y-empieza-el-del-creep.png`. Partida como estaba.

- **✅ hecho (2026-11-24) — 💍 El aviso del anillo antes del ataque de oportunidad (P266)** (dueño, 2026-11-23): al alejarse con Puntería certera o Foco
  activo, primero sale «Si te movés, lo perdés. [Moverme igual] [Cancelar]» y recién si confirma se le ofrece al rival el ataque de oportunidad.
  **Cómo era:** pegado a un rival, el primer paso ya lo alejaba, así que se le ofrecía la oportunidad al rival enseguida y el aviso del anillo salía
  recién al seguir el camino (Cancelar dejaba el token quieto, pero la oportunidad ya se había jugado). Si el camino se frenaba más adelante (no en
  el primer paso), el orden ya era el bueno. **Cómo quedó** (`oportunidadTrasAvisoQuieto`, vtt-hexgrid/js/17, desde el arrastre de js/06): primero el
  aviso; con Cancelar no se mueve, no hay oportunidad (no queda «usada») y no pierde nada; con «Moverme igual» el bono se da por perdido en ese momento
  (aunque el rival lo ataque) y recién ahí se le pregunta al rival; al terminar de moverse no se vuelve a preguntar. Vale igual para el GM moviendo un
  creep, para las Apuntadas y para la vigilancia; sin bono activo, como siempre. **Probado con clics** en «Claude · pruebas 2» (Jugador 1 pegado a
  Blanco creep, ronda 3 y 5, con el GM en su pantalla): con Puntería certera y con el Anillo de Foco Arcano, arrastrando el token → sale primero el
  aviso y al GM no le aparece nada; Cancelar → quieto, con el bono, sin línea en la Mesa; «Moverme igual» → pierde el bono y recién ahí al GM
  «¿Ataque de oportunidad?»; «No, dejarlo pasar» → J1 terminó su camino sin otro aviso. Pruebas automáticas: 1117 en verde. Capturas:
  `cola103/1-J1-primero-el-aviso-del-anillo.png`, `cola103/2-GM-recien-despues-le-ofrecen-la-oportunidad.png`. Partida como estaba.

- **✅ hecho (2026-11-24) — Probar: 💀 un personaje que cae desde la Botonera del mapa o en su pase de turno** (2026-11-23, P270): ahora deja la línea «💀 X cayó:
  se le fueron N estados (…)» (`caidaContarPj`, vtt-hexgrid/js/11); antes los sacaba sin contarlo. Probarlo con J1 envenenado y poca vida (⏭ Pasar
  de ronda) y con un golpe que lo deja en 0 desde su Botonera: una sola línea, sin la repetida de js/98.
  *Resultado:* **probado con clics** en «Claude · pruebas 2» (GM y Jugador 1). (1) Blanco J1 con 2 de vida, Veneno ×4 y Bendecido, en combate y
  con su inicio de turno pendiente: el GM tocó ⏭ Pasar de ronda → el veneno lo dejó en 0 y quedó UNA sola línea «💀 Blanco J1 cayó: se le fueron 2
  estados (Veneno, Bendecido)», igual en las dos pantallas; sin la «💔 quedó en 0» de js/98 ni otra repetida (mirado otra vez 20 s después). (2) Con
  Maldito y 2 de vida, desde su Botonera: Ejecutar una habilidad de 3 SP → el aviso «Estás Maldito… quedás caído» → Aceptar → 0 de vida y UNA sola
  línea «💀 Blanco J1 cayó: se le fueron 2 estados (Maldito, Bendecido)». (La habilidad de prueba se sacó al terminar.) Capturas:
  `cola104/1-J1-cae-por-veneno-al-pasar-de-ronda.png`, `cola104/2-J1-cae-desde-su-Botonera-una-sola-linea.png`. Partida como estaba.
- **✅ hecho (2026-11-24) — Probar: 💀 un creep que cae desde GM Tools por una habilidad o un estado** (2026-11-23, P270): el corte es el mismo para cualquier
  camino (`gmCaidasRevisar`), pero con clics solo se probaron el recuadro de HP, «Daño» y ⟳ Pasar de ronda. Falta: una habilidad que le cuesta vida,
  un estado con daño al aplicarse, y un creep oculto o en Sigilo (tiene que salir solo el toast al GM, sin línea en la Mesa).
  *Resultado:* **probado con clics** en «Claude · pruebas 2» (GM con GM Tools y el mapa, Jugador 1 con el mapa), con los dos «Blanco creep». (1) Con
  Maldito y 3 de vida, Ejecutar «Piel de hierro» (cooldown 3) desde sus Acciones → 0 de vida, toast y UNA línea «💀 Blanco creep cayó: se le fueron 2
  estados (Maldito, Piel de hierro)» en la Mesa de las tres pantallas (el buff que recién se había puesto también se va). (2) Con 1 de vida, «+ Estado» →
  Veneno severo (hace daño al ponerlo) → ✔ Listo → 0, toast y UNA línea «… se le fue 1 estado (Veneno severo)». (3) Lo mismo con su token oculto por el
  GM: el toast al GM y ninguna línea nueva en la Mesa (ni en GM Tools, ni en el mapa del GM, ni en el de Jugador 1). Capturas:
  `cola104/3-GMTools-creep-cae-por-habilidad.png`, `cola104/4-GMTools-creep-oculto-solo-el-aviso.png`. Los dos creeps y el token quedaron como estaban.

- **✅ hecho (2026-11-24) — 🩸 GM Tools: la vida de un creep no baja de 0 (P292)** (dueño, 2026-11-23: «corregilo para que la vida no baje de cero»): hoy «Daño»
  la deja en negativo (999 → −989). Que quede en 0, como en el mapa, en todos los caminos de GM Tools.
  *Resultado:* dejaban vida negativa «Daño» (la tarjeta y la ficha completa, `aplicarDanioCreep`, js/01), el recuadro de HP con un «−N» más grande que
  la vida (`resolverDeltaHp`: ahora queda en 0 con el aviso «tenía 20 de vida y le restaste 50: la vida no baja de 0, queda en 0»), la vida que
  cuesta una habilidad (`CreepAcciones.ejecutarHab`) y la de un Flash (`CreepDuelo`); los estados con daño y Pasar de ronda ya la cortaban en 0. Además,
  una red de seguridad en `gmCaidasRevisar` (js/11, `gmVidaNoNegativa`): cualquier camino que la deje negativa se ve en 0, y un creep guardado de antes
  con vida negativa se ve en 0 al abrir GM Tools y se vuelve a guardar solo en 0. La caída (P270) sigue igual. La ficha suelta de un personaje ya no
  dejaba vida negativa; la de una invocación sí, escrita a mano: P329. **Probado con clics** en «Claude · pruebas 2» con el GM de pruebas: «Daño» 999 en
  la tarjeta (60 → 0, «💀 … cayó: se le fue 1 estado (Afortunado)»), «Daño» 999 en la ficha completa (30 → 0), el recuadro con −50 (20 → 0 y el aviso;
  −5 sigue dejando 15), Veneno severo con 1 de vida (0 y cae), Pasar de ronda con Veneno ×6 y 2 de vida (0 y cae) y un creep guardado en −989 (al
  recargar se ve en 0 y en Firebase queda 0). Capturas: `cola105/1-GMTools-dano-999-queda-en-0.png`, `cola105/2-GMTools-recuadro-menos-50-queda-en-0.png`,
  `cola105/4-GMTools-pasar-de-ronda-veneno.png`, `cola105/5-GMTools-creep-guardado-en-negativo-se-ve-en-0.png`. El creep, el turno y el contador de
  rondas quedaron como estaban. 1 prueba automática nueva (1118).

- **✅ hecho (2026-11-23) — 🎯 Apuntadas de las ballestas como el anillo (P271)** (dueño, 2026-11-23): (1) sumarles el cartel dorado al activarse y el aviso
  «si te movés, la perdés» antes de moverse (la misma pieza que Puntería certera); (2) **ninguna Apuntada vale en la ronda 1**: la firme ya no
  valía; la simple tampoco tiene que valer («tampoco en el anillo»: verificar que el anillo siga sin bono en la ronda 1).
  *Resultado:* la Apuntada y la Apuntada firme usan la pieza del anillo (comun/quieto.js, js/126): el cartel dorado «🎯 Apuntada» / «🎯 Apuntada
  firme» al activarse (a quien maneja al token y al GM), el aviso antes de caminar y antes de Dash / Salto / Carga / Takle / Parpadeo, y con el anillo
  y una Apuntada a la vez, un solo aviso que nombra a los dos. La simple vale recién desde la ronda 2 (el anillo y la firme ya). La 🔍 de Atacar suma
  «En el mapa, ahora» (si suma o no y por qué) y el cuadro del duelo dice «🎯 Apuntada +2: no suma — es la ronda 1 del combate…». La ficha publica
  `apuntada` / `apuntadaFirme` del arma en la mano. **Probado con clics** en «Claude · pruebas 2» (GM, J1, J2), con la Ballesta de guerra (Apuntada +2,
  archivada) dada a Blanco J1 por datos y el orden de turnos (J1, J2, Blanco creep) armado por datos, «▶ Iniciar combate» con clics: ronda 1, la 🔍 y
  el cuadro (en las tres pantallas) dicen que no suma por la ronda 1; ⏭ Pasar de ronda → cartel «🎯 Apuntada» en J1 y en el GM (no en J2), y el
  duelo con «apuntada (no se movió): +2 PdG» (tirada 1d6 +2); arrastrar → aviso; Cancelar no lo movió (las tres pantallas, sigue activa); «Moverme
  igual» lo movió y la apagó en las tres; el segundo arrastre ya no preguntó; la 🔍, «no suma: se movió en esta ronda»; ronda siguiente, el cartel
  otra vez. Con el Anillo de Puntería certera (por datos) en la ronda 4: un solo aviso «Puntería certera y Apuntada… las perdés». Al final se
  devolvió el inventario de J1, sin orden de turnos y en narrativo. 5 pruebas automáticas nuevas o cambiadas (1043). Duda: P293.
- **➡ pasó a la lista de diseño (dueño, 2026-11-24), junto al catálogo — Probar: 🎯 la Apuntada firme con clics** (2026-11-23, P271): las dos ballestas con firme (de mira, de vigía) están archivadas; misma
  pieza que la simple (pruebas automáticas), sin clics.
- **✅ hecho (2026-11-24) — Probar: 🎯 el aviso de la Apuntada antes de una habilidad que mueve (Dash, Salto, Carga, Takle, Parpadeo)** (2026-11-23, P271):
  sale por la misma función que el del anillo (prueba automática); con clics solo se probó caminar.
  *Resultado:* **probado con clics** en «Claude · pruebas 2» (Jugador 1 y GM), con la Ballesta de guerra (Apuntada +2) en la mano de Blanco J1, el
  orden de turnos en la ronda 3 y la Apuntada activa, todo armado por datos; las habilidades, dadas por datos: el Dash del Asalto y un Salto, un
  Parpadeo y un Takle de personaje hechos como los de los creeps. Con las cuatro, al tocar «Ejecutar» sale primero, antes de cobrar y de moverse,
  «🎯 Apuntada — Tenés Apuntada activa (+2 a PdG). Si te movés con Dash, la perdés. [Usarla igual] [Cancelar]» (el botón dice «Usarla igual», como
  el del anillo antes de una habilidad, P273). **Cancelar**: no se mueve, no gasta No2 ni SP y la Apuntada sigue (en las dos pantallas). **Usarla
  igual**: cobra, se mueve (el Dash hasta atravesar a un creep, el Salto 2, el Parpadeo 2, el Takle corre 2 hasta quedar pegado) y la Apuntada se
  apaga en las dos pantallas (en el duelo del Dash: «🎯 Apuntada +2: no suma — se movió en esta ronda»). **Alejándose de un rival pegado** (el Salto
  y el Parpadeo, con Blanco creep al lado): primero el aviso y, recién después de «Usarla igual», al GM le llega «Sin ataque de oportunidad: … se
  alejó de Blanco creep con Salto / Parpadeo» (estas habilidades no dan oportunidad). La Carga que derriba es solo de creeps (la Carga y el Takle
  de la clase no mueven el token): no se probó. Nada que arreglar. Al final se devolvió el equipo y las habilidades de J1, sus No2 y SP, las
  posiciones y el giro, sin orden de turnos y en narrativo. Capturas (fuera del repo): `cola106/1-J1-Dash-aviso-antes-de-moverse.png`,
  `cola106/4-J1-Salto-usado-sin-Apuntada.png`, `cola106/5-GM-Salto-sin-oportunidad.png`, y el aviso del Salto, el Parpadeo y el Takle. Duda: P330.
- **✅ hecho (2026-11-24) — Probar: 🎯 la Apuntada en un creep y en una invocación con ballesta** (2026-11-23, P271): el creep la toma de su arma en la mano
  (solo la pantalla del GM), la invocación del resumen de la ficha; con clics solo se probó un personaje.
  Probado con clics en «Claude · pruebas 2», con una Ballesta de guerra (Apuntada +2) puesta por datos en la mano de Blanco creep y de la Abeja de
  prueba (Jugador 1), con orden de turnos. **Creep**: al empezar una ronda sin haberse movido, al GM le salió el cartel dorado «🎯 Apuntada» sobre el
  creep (a Jugador 1 y Jugador 2, nada); la 🔍 de Atacar con la ballesta, en las Acciones, dice «🎯 Apuntada +2 — suma: no se movió en esta ronda»;
  el duelo contra Blanco J2 la mostró («apuntada (no se movió): +2 PdG») y la tirada la sumó (1d6+1 +2 → 7, le ganó a una Evasión de 5). Al
  arrastrarlo el GM: «Blanco creep tiene Apuntada activa (+2 a PdG). Si lo movés, la pierde. [Moverme igual] [Cancelar]» (los jugadores no ven el
  cartel); Cancelar lo deja quieto y con la Apuntada; «Moverme igual» lo mueve y la pierde. **Invocación**: lo mismo desde la pantalla de Jugador 1
  (el cartel le sale a él y al GM, no a Jugador 2); la 🔍 de la Abeja dice que suma; el duelo contra el creep sumó +2 (1d4 +2 → 4); al arrastrarla,
  «Abeja de prueba tiene Apuntada activa (+2 a PdG). Si lo movés, la pierde.» y con «Moverme igual» la pierde («se movió en esta ronda», en todas
  las pantallas). Nada que arreglar. Al final se sacaron las ballestas y se devolvieron el creep (tal cual), los No2 de la Abeja, las posiciones y
  los giros, sin orden de turnos y en narrativo. Capturas (fuera del repo): `cola107/1-GM-cartel-Apuntada-del-creep.png`,
  `cola107/3-GM-aviso-al-mover-el-creep.png`, `cola107/4-J1-cartel-Apuntada-de-la-Abeja.png`, `cola107/6-J1-aviso-al-mover-la-Abeja.png`.
- **✅ hecho (2026-11-24) — Probar: 🔥 una invocación con turno propio sobre el muro de la Varita del muro de fuego** (2026-11-23, P272): va por el mismo
  camino que el Muro de fuego (renglón de «Empieza tu turno» de quien la maneja); con clics, solo un personaje y un creep.
  *Resultado (con clics en «Claude · pruebas 2», GM de pruebas y Jugador 1):* Blanco creep con la varita (dada por datos) levantó el muro desde sus
  Acciones; el Jugador 1 puso a la Abeja de prueba con el combate empezado: tiró su iniciativa (2) y entró entre el creep (30) y Blanco J1 (0), con
  el Mareo; se la paró sobre el muro por datos. **Ronda 1 (mareada, resistencia al fuego 0):** al Jugador 1 le salió «▶ Empieza el turno de Abeja de
  prueba» (P299) con «🐝 Es el turno de Abeja de prueba», «Lo que pasa al empezar: nada que cambie» y el renglón «🔥 Varita del muro de fuego: Abeja de
  prueba está adentro al empezar su turno — No hay tirada para esquivarla: le entra 1d4 de daño de fuego (lo frena su resistencia al fuego). El daño
  lo tira Blanco creep.»; el botón del daño, apagado hasta «✔ Aplicar» (P274). En el cuadro del duelo tiró el GM (por el creep) y aplicó el Jugador 1:
  2 → vida 30 → 28, sin fila de resistencia. El renglón quedó «2 de daño de fuego (lo tiró Blanco creep; entraron 2)». **El mareo no frena la zona:**
  el muro le pegó igual; al querer atacar con la Abeja salió «😵 Abeja de prueba recién llega: está mareada — No actúa en su primer turno», y al
  terminar su turno, en la Mesa, «ya no está mareada». **Ronda 2 (resistencia al fuego 2, por datos en su cuchillo):** el mismo renglón; el GM tiró 4,
  la cuenta del Jugador 1 «− Resistencia al fuego 2 = pasa 2», la del GM «cuánto, lo ve su bando» → vida 28 → 26. **Quemadura:** la varita no deja
  ninguna (no la tiene; lo del Muro de la habilidad no aplica). Lo que todavía no está, porque está en la cola («Ajustes de la Varita del muro de
  fuego…»): el daño sigue en **1d4** (no 2d4), el texto dice «lo frena» (no «lo frena en parte») y el GM no ve el número de la resistencia de una
  invocación de jugador. Con una invocación el renglón **nombra la resistencia aunque sea 0** (no se lee su número; así quedó en P300): duda P331.
  La ventana del turno no dice que la Abeja está mareada: duda P332. Nada que arreglar en esta prueba. Al final, la partida como estaba (sin muro, el
  creep sin la varita, la Abeja con 30 de vida, sin estados y en su casilla, narrativo, sin orden). Capturas (fuera del repo):
  `cola108/1-J1-empieza-el-turno-de-la-abeja-mareada-sobre-el-muro.png`, `cola108/4-J1-renglon-del-muro-con-el-resultado.png`,
  `cola108/5-J1-la-abeja-mareada-no-actua.png`, `cola108/7-J1-la-cuenta-con-la-resistencia.png`, `cola108/8-J1-ronda2-renglon-con-el-resultado.png`.

- **✅ hecho (2026-11-24) — 🗺 Armar el mapa fijo «Prueba · General» en «Claude · pruebas 2»** (pedido del dueño el mismo día):
  un mapa listo para todas las pruebas, para no armar y desarmar cada vez. Con: **un solo personaje por jugador, los tres jugadores** (dueño: «no hace falta que cada jugador tenga varios personajes, porque eso puede dar
  a confusión»); al menos dos
  jugadores con una invocación cada uno, ya puestas; creeps de varios roles (warrior, tanque, mago, support, debuffer, rango); **varios objetos
  sólidos (columnas, cajas…) con espacio entre sí**, para probar lo que interactúa con ellos (empujones, choques, línea de visión, coberturas…);
  y lugar libre para movimientos, áreas y zonas. Más una **«foto» del estado inicial** guardada con un script (en el scratchpad o en `herramientas/`
  sin datos sensibles) y otro que lo **vuelve a esa foto** al terminar cada prueba (vida, estados, posiciones, giros, equipo, orden, modo).
  Después, anotarlo en `docs/memoria-claude.md` para que todas las pruebas usen ese mapa y esos scripts.
  *Resultado:* el mapa está armado y publicado. **Jugadores** (a la izquierda, uno por cuenta): Blanco J1, Blanco J2 y **Blanco J3** (nuevo, del
  Jugador 3, copia de Blanco J2: nivel 1, vida 50, Cuchillo de cazador); sus otras fichas no se tocaron (no tenían otras). **Invocaciones**: la Abeja
  de prueba del Jugador 1, **con la pasiva Vuela** (lleva puesto el estado Vuela), y la **Abeja de prueba 2** del Jugador 2 (copia limpia de la otra,
  **sin Vuela**), cada una al lado de su dueño. **Creeps** (a la derecha, del ⭐ pool esencial, nivel 1, agregados desde GM Tools y renombrados por
  rol): Warrior · Hachero, Tanque · Escudero, Liviano · Sangrador, Rango · Tirador, Mago · Piromante, Support · Sanador y Debuffer · Maldito, a la
  vista de los jugadores. **Sólidos** (en el medio, fijados, con 2 a 4 casillas libres entre sí): dos columnas (una al norte y otra al sur), dos
  cajas, una roca grande de 7 casillas y un muro corto de 3 casillas en fila. **Lugar libre**: todo el sur y los pasillos del medio. Narrativo, sin
  orden de turnos y sin niebla. **La foto y la vuelta**: `herramientas/mapa-general/` (`foto.js`, `restaurar.js`, `LEEME.md`); la foto queda fuera del
  repo. **Probado**: se movió Blanco J1, se giró el Tanque, se borró el token del Tirador, se agregaron un token suelto y un sólido, se corrió una
  caja, se pasó a combate con un orden de turnos, se le bajó la vida a Blanco J2 (31 + Veneno), a la Abeja (12) y al Warrior (9 + Stun); la vuelta
  dejó todo como en la foto («quedó igual», 82 documentos) y se vio así en el mapa, en la ficha de Blanco J2 (50/50, sin estados) y en GM Tools
  (Warrior 35, sin estados). `docs/memoria-claude.md` («Dónde se prueba») lo dice para todas las pruebas que siguen.
- **✅ hecho (2026-11-25) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Varita de la fogata y Varita del chorro de lava** (con daño). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Decidido (dueño, 2026-11-25):** las dos pasan a pegar **al empezar el turno de quien está adentro** (como el Muro de fuego), manteniendo el daño
  al entrar y el golpe inmediato de la lava. Y la diferencia por la altura: la **Fogata es de piso y aire**; el **Chorro de lava es solo de piso**,
  así que **además le pega por cada paso que dé dentro del área**, y **lo frena la Suela gruesa** (solo en lo que es solo de piso).
  *Resultado:* **Fogata** (piso y aire): su zona lleva `alEmpezar` (como el Muro de fuego): pega al entrar y al empezar el turno de quien está adentro
  (con orden de turnos; sin orden, al pasar de ronda), ya no en cada Mantenimiento. Texto nuevo: «Una flor de fuego que queda ardiendo 2 turnos (los
  tuyos), en el piso y en el aire: 1d4 de fuego directo a cada rival (no lo frenan la Defensa ni la Defensa especial; sí la resistencia al fuego), al
  entrar y al empezar su turno adentro. ⚙ Automatizado: todo.» **Chorro de lava** (solo piso): `alEmpezar` y una marca nueva, `porPaso` (adentro del
  JSON de la zona, sin reglas nuevas): sigue el golpe al lanzarla; cada casilla del camino que pisa adentro (entrando o caminando por ella) es un
  golpe, el cartel lo dice («Dio 2 pasos sobre Varita del chorro de lava: le pega una vez por paso (2 veces)») y el daño se tira una vez por paso
  (cada uno con su cuenta; si cae, no le sigue pegando); y al empezar su turno adentro. Texto nuevo: «…y arde 2 turnos (los tuyos) en el piso: 1d4 a
  quien entra, por cada paso que da adentro y al empezar su turno adentro. Lo frenan la Defensa especial, la resistencia al fuego y la Suela gruesa.
  ⚙ Automatizado: todo.» **Suela gruesa**: el mapa ahora la resta solo en lo que es SOLO del piso (`suelaFrena`, js/08; también las trampas de «piso y
  aire», js/19, y «Ver detalle», `ZonaDetalle.frenoDe`); así queda resuelto de paso lo pendiente de «👟 Repasar la Suela gruesa» (el Muro de fuego ya
  no la resta, y el texto de la Varita del muro de fuego ya no la nombra). Las copias de las tres varitas en mochilas y creeps se ponen al día solas
  (`ITEMS_AL_DIA`). **Las zonas ya puestas** con el modo viejo terminan como estaban (duran 2 turnos). De paso: si el cartel de una zona ya mostraba
  su resultado, un golpe nuevo de la misma zona al mismo token se perdía (lo vi: la lava no volvía a pegar al empezar el turno si seguía abierto el
  cartel del golpe al lanzarla); ahora va a la fila. Probado con clics en «Claude · pruebas 2», mapa «Prueba · General» (GM y Jugador 1), armado por
  datos (el Mago · Piromante con las dos varitas, al lado de Blanco J1 con las Suelas de cuero de dragón del pantano, Suela gruesa 2): desde las
  Acciones del creep, la fogata centrada en J1 y el chorro de lava empezando en su casilla; el golpe inmediato de la lava (1 − Suela 2 = 0); al empezar
  el turno de J1, dos renglones: lava «lo frenan su Defensa especial y su Suela gruesa 2» (4 − 2 = 2) y fogata sin Suela (4, directo); J1 camina 2
  pasos por la lava → un cartel con 2 golpes (4 − 2 = 2, 3 − 2 = 1); pasar de ronda → ninguna zona pegó en el Mantenimiento; en su turno siguiente,
  solo el renglón de la lava (salió de la fogata); volviendo, 1 paso de lava → 1 golpe, y entrar a la fogata → su golpe al entrar. Tiró el daño el GM
  (dueño de la zona). Al final, la vuelta del mapa: «quedó igual». Pruebas automáticas: una nueva y tres puestas al día (1119 en verde). Duda: P333.
- **✅ hecho (2026-11-25) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Varita de miasma y Pedos Tóxicos** (con daño). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Decidido (dueño, 2026-11-25):** (1) la **Varita de miasma** pasa a pegar **al empezar el turno de quien está adentro** y **dura 2 turnos** (en vez
  de 1). (2) Los **Pedos Tóxicos**, como excepción, **siguen en el Mantenimiento**, «para que se haga todo junto una sola vez, porque son varias
  tiradas»: en ese momento **el dueño de la nube tira una vez** (su Ef.Esp) y **cada afectado resiste en su momento** (su Res.Esp, en su pantalla).
  **✅ hecho (2026-11-25), la miasma:** pega al entrar y **al empezar el turno de quien está adentro** (el renglón de «▶ Empieza tu turno», con su
  duelo Ef.Esp contra Res.Esp, el 1d4 tóxico directo y el 50 % de Veneno), ya no al pasar de ronda; dura **2 turnos** (los de quien la tiró) y es de
  piso y aire. Texto nuevo: «Una nube tóxica en flor que queda 2 turnos (los tuyos), en el piso y en el aire. A cada rival, al entrar y al empezar su
  turno adentro: tu Ef.Esp contra su Res.Esp; el que no resiste recibe 1d4 de daño tóxico directo (no lo frenan la Defensa ni la Defensa especial;
  sí la resistencia a lo tóxico) y tiene 50 % de quedar envenenado. ⚙ Automatizado: todo.» Las copias guardadas se ponen al día solas. Probado con
  clics en «Prueba · General» (GM de pruebas, Jugador 1, Jugador 2): el Debuffer · Maldito la tiró sobre Blanco J1 y Blanco J2; al empezar el turno
  de cada uno, su renglón (J1 no resistió: 3 de daño, sin nombrar la resistencia en 0, y salió el Veneno; J2 resistió); al pasar de ronda, ningún
  cartel; volvió a pegar en sus turnos de las rondas 2 y 3 y en la 4 ya no estaba. Duda: P334 (los aliados).
  **✅ hecho (2026-11-25), los Pedos:** siguen en el Mantenimiento, pero ahora **todos juntos**: la pantalla del GM arma una sola tanda por nube con
  todos los que siguen adentro; en el primer duelo **el dueño de la nube tira su Ef.Esp con su botón** (una tirada nueva en cada Mantenimiento; antes
  se usaba para siempre la de cuando la tiró) y vale para todos; **cada afectado resiste en su pantalla**, de a uno, y si no contesta en 40 s lo
  tira la pantalla del GM por él. Lo demás igual (la diferencia como daño tóxico, el 1d20, el jefe). Quien entra a la nube, como antes (con la última
  tirada). Probado con clics: Blanco J1 los tiró con Blanco J2, el Liviano · Sangrador y el Debuffer adentro (la primera tanda con su 7); al pasar
  de ronda, una sola tanda con los tres, J1 tiró de nuevo (5) y esa misma valió para los tres; J2 no contestó y a los 40 s se tiró sola («solo: no
  contestó») y le entró el daño. Al final, la vuelta del mapa: «quedó igual». Pruebas automáticas: dos nuevas (1121 en verde). Duda: P335.
- **✅ hecho (2026-11-25) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Nube tóxica (de clase y de creep) y Mina napalm (el piso ardiendo)** (con daño). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Decidido (dueño, 2026-11-25, «va así»):** (1) las **dos Nubes tóxicas** (clase y creep; piso y aire) pasan a pegar **al empezar el turno de quien
  está adentro**, como la miasma, con el resto igual; en la de la clase, **el dueño tira su Especial cada vez** (no más el valor fijo de cuando la
  lanzó). (2) La **Mina napalm** (solo piso) pasa a pegar **al empezar el turno de quien está adentro, por cada paso que da adentro, y la frena la
  Suela gruesa**, como el Chorro de lava; el golpe de 2d6 al dispararse queda igual.
  **✅ hecho (2026-11-25), la Nube tóxica de la clase:** piso y aire; pega al aparecer, al entrar y **al empezar el turno de quien está adentro** (ya
  no en el Mantenimiento; sin orden de turnos, al pasar de ronda), en el cuadro del duelo; **quien la tiró tira su Especial de verdad, con su botón,
  en cada tanda** (`tiraSuya`: ni el valor de cuando la lanzó ni la tirada de antes; al aparecer, una tirada para todos los que agarra). Lo demás
  igual. Texto nuevo: «…A cada rival que está adentro cuando aparece, que entra o que empieza su turno adentro: tirás tu Especial contra su Res.Esp
  (una tirada nueva cada vez, con tu botón); quien pierde queda con 3 stacks de Veneno. Una vez envenenado, no se le vuelve a tirar: cada vez que la
  nube lo afecta (al entrar o al empezar su turno adentro) le suma 1 stack de Veneno. No afecta a tus aliados. ⚙ Automatizado: todo…». Las copias de
  los personajes se ponen al día solas.
  **✅ hecho (2026-11-25), la Nube tóxica de los creeps:** piso y aire; al empezar el turno de quien está adentro (`alEmpezar`), el resto igual (2d4
  tóxico directo + Veneno 3; el envenenado suma 1 stack sin daño; quien resistió vuelve a tirar). Los creeps ya guardados con ella se ponen al día
  solos (`Combatiente.migrarLuzSanadora`, con los textos nuevos). **De paso:** al empezar el turno, al que ya está envenenado ya no le salta el
  cartel del Veneno encima de «▶ Empieza tu turno»: es un renglón más («☠ Sumar 1 stack de Veneno») y el cartel de «Aplicar / Resolver a mano» sale
  al tocarlo (un creep, el cartel de siempre del GM).
  **✅ hecho (2026-11-25), la Mina napalm:** la explosión (2d6, piso y aire) queda igual; el piso ardiendo es **solo de piso** y pega **al entrar, por
  cada paso que se da adentro y al empezar el turno de quien está adentro** (como el Chorro de lava; entrar es el primer paso, P333); lo frenan la
  Defensa especial, la resistencia al fuego y la Suela gruesa; alcanza también a los aliados. Va en `trampaDatos.zonaModo` (comun/catalogo.js) → `zm`
  en la trampa puesta → el JSON de la zona al dispararse (js/08); las minas de las mochilas y los creeps se ponen al día solas. Texto nuevo: «El piso
  queda ardiendo 3 turnos: 1d6 de fuego a quien entra, por cada paso que da adentro y al empezar su turno adentro. Lo frenan la Defensa especial,
  la resistencia al fuego y la Suela gruesa.» El cartel de la trampa («Queda en el piso») lo dice igual.
  *Probado con clics* en «Claude · pruebas 2», mapa «Prueba · General» (GM de pruebas, Jugador 1 y Jugador 2), armado por datos: el Debuffer ·
  Maldito con la Nube tóxica **vieja** (se puso al día sola al leerla) la tiró sobre Blanco J1 y Blanco J2 (los dos con Veneno 3); al empezar el turno
  de cada uno, su renglón («☠ Sumar 1 stack»: 3 → 4); al pasar de ronda, ningún cartel de la nube; sin Veneno, al empezar su turno J1 tuvo su duelo
  (Res.Esp, 2d4, Veneno 3). Blanco J1 con la Nube de la clase sobre el Warrior y el Tanque: al aparecer tiró su Especial (8) para los dos; al
  empezar el turno del Warrior (envenenado) +1 stack; al del Tanque (había resistido) **J1 volvió a tirar su Especial** (3). Mina napalm: el Rango ·
  Tirador la puso, J1 la pisó (2d6 = 10, sin Suela); caminó 2 pasos por el piso ardiendo (2 golpes: 1 − Suela 2 = 0 y 2 − 2 = 0); al pasar de ronda
  nada; al empezar su turno, su renglón (6 − Suela 2 = 4). Tiró el daño el GM (dueño de la zona). Al final, la vuelta del mapa: «quedó igual».
  Pruebas automáticas: una nueva (1122 en verde). Dudas: P336, P337.
- **✅ hecho (2026-11-25) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): el terreno incendiado y las zonas hechas a mano con el asistente** (con daño). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Decidido (dueño, 2026-11-25):** (1) el **Terreno incendiado** pasa a ser **de piso y aire** («vamos a asumir que hay fuego») y pega **al empezar
  el turno de quien está adentro** (y al entrar), sin «cada paso» ni Suela gruesa; ahora también alcanza a quien vuela o levita (actualizar el texto
  de Levitar, que dice que no lo quema); las invocaciones, con su renglón como los demás. El daño fijo queda igual. (2) Las **zonas hechas a mano**:
  al empezar el turno de quien está adentro; si son **solo de piso**, además por cada paso y con Suela gruesa; si son **de piso y aire**, sin eso.
  **✅ hecho (2026-11-25), el terreno incendiado:** va por el mismo motor que las demás zonas (el mapa le suma, solo en pantalla, los datos de una
  zona: no se escribe nada nuevo en la nube). Es de piso y aire: pega **al entrar** (también si solo lo cruza) y **al empezar el turno de quien está
  adentro** (un renglón de «▶ Empieza tu turno», como el Muro de fuego); sin orden de turnos, al pasar de ronda. Ya no en el Mantenimiento si está en el
  orden; sin «cada paso» ni Suela gruesa; **alcanza a quien vuela o levita** y **a las invocaciones** (con su renglón; antes el GM las aplicaba a mano).
  El daño, el de siempre: fijo (5 por defecto), directo a la vida, a cualquiera (fuego amigo); como antes, no lo frena la resistencia al fuego (P338).
  Como es un número fijo, **no hay tirada**: lo aplica la pantalla de quien lo recibe (como toda zona de número fijo, P245), no el GM. Si quien lo recibe
  está escondido, la Mesa y la Crónica dicen «**Un personaje oculto** · Terreno incendiado» sin nombre (P326; sirve para todo daño fijo de una zona).
  Textos al día: Levitar (`comun/ficha-calculo.js`), las Zapatillas de pluma y de levitación (las copias se ponen al día solas), «Ver detalle», el cartel
  de arriba, el 🔍 de la casilla y el manual. Ojo: el terreno incendiado **ya no se puede crear desde Terreno y Formas** (desde el 2026-09-28 lo
  reemplaza el asistente de zonas); sigue andando el que ya está puesto o se copia con Ctrl+C / Ctrl+V (P339).
  **✅ hecho (2026-11-25), las zonas del asistente:** si «siguen afectando a quien se queda adentro», ahora pegan **al entrar y al empezar su turno
  adentro** (sin orden de turnos, al pasar de ronda), ya no en cada Mantenimiento. **Solo de piso**: además **una vez por cada paso** que da adentro
  (entrar es el primero, P333), las frena la Suela gruesa y no tocan a quien vuela o levita (la pregunta de «cruzarla» ya no se hace). **Piso y aire**
  (o del aire): sin eso (se sigue pudiendo elegir si cruzarla cuenta). Los textos del asistente lo dicen así. **Las zonas ya puestas terminan como
  estaban** (en cada Mantenimiento; duran pocos turnos), como con las varitas.
  *Probado con clics* en «Claude · pruebas 2», mapa «Prueba · General» (GM de pruebas, Jugador 1, Jugador 2): el GM puso terreno incendiado (por datos)
  debajo de Blanco J1 y de la Abeja de prueba (la que vuela); con orden de turnos, al empezar el turno de J1, su renglón (5, directo: 50 → 45); al empezar
  el de la abeja, su renglón (ahora sí la quema volando: 30 → 25); al pasar a la ronda 2, ningún golpe en el Mantenimiento (vida igual) y otra vez el
  renglón al empezar el turno de J1; J1 salió y volvió a entrar → su golpe al entrar. El GM armó con el asistente (con clics) «Brasas» solo de piso y
  «Llamarada» de piso y aire (1d4 de fuego): al empezar el turno de la abeja y de J1 en la Llamarada, su renglón (sin Suela); al empezar el de Blanco J2
  (con las Suelas de cuero de dragón del pantano, Suela gruesa 2) en las Brasas, su renglón (4 − Suela 2 = 2); J2 caminó 2 pasos adentro → un cartel
  «Dio 2 pasos…: le pega una vez por paso (2 veces)» y 2 golpes (3 − 2 = 1, 1 − 2 = 0); al pasar de ronda, nada. Tiró el daño con dados el GM (dueño de
  la zona). J1 en Sigilo entró al terreno: el GM leyó «Un personaje oculto · Terreno incendiado» en la Mesa y la Crónica. Al final, la vuelta del mapa:
  «quedó igual». Pruebas automáticas: dos nuevas y una puesta al día (1124 en verde). Dudas: P338, P339.
- **✅ hecho (2026-11-25) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Gas adormecedor y Gas somnífero** (solo un estado). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Decidido (dueño, 2026-11-25):** las dos pasan a «al entrar y al empezar el turno de quien está adentro» (sin orden de turnos, al pasar de
  ronda), como la Fogata y la miasma; son de aire: sin pasos ni Suela gruesa, alcanzan a quien vuela. Quien ya tiene el estado y empieza otro turno
  adentro **vuelve a tirar** y, si falla, el estado vuelve a contar 2 turnos desde ahí (opción a). Las nubes ya puestas terminan como estaban.
  **Cómo quedó:** las dos trampas llevan `trampaDatos.zonaModo = {altura: 'aire', alEmpezar: true}` (el mismo camino que la Mina napalm: va a la
  trampa puesta como `zm` y, al dispararse, al JSON de la nube). La nube pega al detonar, **al entrar** (también si solo la cruza; moverse adentro no
  lo repite) y **al empezar el turno de quien está adentro**, con un renglón en «▶ Empieza tu turno» y su tirada (Res.Mt contra 7 / Res.CC contra 9);
  sin orden de turnos (o a quien no está en el orden), al pasar de ronda; con orden, ya no en el Mantenimiento. Es del aire: sin pasos ni Suela, y le
  toca a quien vuela o levita. **Opción (a):** el código ya renovaba un estado repetido (el mismo nombre se reemplaza: no se apila); ahora, además,
  al empezar su turno **le vuelve a tocar aunque ya la haya sufrido en esa misma ronda** (al detonar o al entrar; antes la nube de una trampa le
  tocaba una sola vez por ronda), y el renglón lo dice: «no resistió (Res.Mt −12 contra 7) · Cansado: ya lo tenía, vuelve a 2 turnos» (P341). **Lo
  oculto:** la tirada de quien está escondido sale en la Mesa como «Un personaje oculto · Res.Mt» y la Crónica «Un personaje oculto está en Gas
  adormecedor…» (P326; vale para la tirada de resistencia de cualquier zona). Texto nuevo (las dos): «…La nube queda 3 turnos en las 7 casillas, en el
  aire (alcanza también a quien vuela o levita): lo sufre quien entra y quien empieza su turno adentro (moverse adentro no lo repite). Quien ya lo
  tiene vuelve a tirar: si falla, vuelve a 2 turnos.» Al día también: el cartel de la trampa al dispararse («lo sufre quien entra y quien empieza su
  turno adentro»), el «Después» de la ficha corta de la trampa, «Ver detalle» (dice que quien ya lo tiene vuelve a tirar), el cartel de arriba y el
  🔍 de la casilla (que antes decía «a quien sigue adentro en el Mantenimiento» para todas las zonas, también la Fogata o el Muro de fuego). El
  manual no hablaba de esto. **Las copias guardadas** se ponen al día solas en la mochila (como las varitas) y, desde hoy, también en el **cinturón**
  de los personajes y de los creeps (antes no: tampoco la Mina napalm del cinturón; ahora sí). Las nubes ya puestas y las trampas ya armadas en el
  mapa siguen como estaban. **De paso:** el salto de la Descarga eléctrica (`trampaSaltar`, js/19) tenía un error desde el arreglo de la Mina napalm
  (usaba una variable que no existía) y cortaba el salto: arreglado.
  *Probado con clics* en «Claude · pruebas 2», mapa «Prueba · General» (GM, Jugador 1, Jugador 2), armado por datos (el Gas adormecedor de fábrica
  puesto como del Debuffer · Maldito, y Blanco J1 con un estado de prueba que le baja la Res.Mt para que falle): con orden de turnos, J1 pisó el gas
  y lo alcanzó a él, a Blanco J2 y a la Abeja de prueba (la que vuela); J1 y la abeja quedaron Cansados, J2 lo resistió; al empezar el turno de la
  abeja, su renglón (no resistió: «Cansado: ya lo tenía, vuelve a 2 turnos»); J2 se escondió (Sigilo) y al empezar su turno, su renglón (no resistió:
  Cansado 2 turnos) y el GM leyó «Un personaje oculto · Res.Mt» en la Mesa y «Un personaje oculto está en Gas adormecedor…» en la Crónica; al pasar a
  la ronda 2, nada en el Mantenimiento; al empezar el turno de J1 (ya Cansado: 2 → 1), su renglón y volvió a fallar: «Cansado: ya lo tenía, vuelve a
  2 turnos» (quedó en 2). «Ver detalle», el cartel de arriba y el 🔍, con el texto nuevo. Al final, la vuelta del mapa: «quedó igual». Pruebas
  automáticas: una nueva (1131 en verde). Dudas: P341, P342, P343.
- **✅ hecho (2026-11-23) — 🔥 El Muro de fuego lo frena la resistencia al fuego.** Dueño: «En el Muro de fuego, si bien no se resiste, el daño sí
  lo frena la resistencia al fuego. Ajustá esta tarea con lo de la resistencia al fuego, que ya esté resuelto eso.» (El renglón de «Empieza tu turno»
  y el cartel decían «No hay tirada para resistirla: le entra 1d4 de daño de fuego…», como si nada lo frenara.)
  *Resultado:* el daño ya restaba la resistencia al fuego en los tres caminos (al entrar, al cruzar, al empezar el turno: los tres van por el cartel de
  la zona → el cuadro del duelo, `dueloAplicarDano`, la misma función que el resto del daño elemental); no hubo que tocar la cuenta. Lo que se cambió
  son los textos: el cartel y el renglón dicen «No hay tirada para esquivarla: le entra 3d4 de daño de fuego (lo frena su resistencia al fuego 2)»
  (con el número de un personaje; «lo frenan su Defensa especial y su resistencia al fuego» en la varita; «es inmune al fuego: su resistencia al
  fuego es 99»; la Suela gruesa si la tiene); «Ver detalle»: «Tirada para evitarla: no se puede esquivar» y «Qué frena el daño» con la resistencia
  (99 = inmune, negativa = entra de más) y la Suela gruesa también en «piso y aire» (la resta el mapa); la cuenta dice «Resistencia al fuego» (antes
  «Resistencia a fuego») y la frase de la Mesa «No le hizo daño (lo frenó: Resistencia al fuego)» (antes, siempre «la armadura o el escudo»). Sirve a
  toda zona con daño sin tirada (`ZonaDetalle.frenoDe` / `frenoCorto`, comun/zona-detalle.js), sin cambiar cuándo pegan. Probado con clics en
  «Claude · pruebas 2» (GM, J1, J2), con la resistencia al fuego de Blanco J1 y el Muro de fuego en Blanco creep **armados por datos**: Muro de la
  habilidad, al entrar con resistencia 2 (6 − 2 = 4) y al empezar el turno con 2 (5 − 2 = 3) y con 99 (8 − 99 = 0, el texto de inmune); Varita del
  muro de fuego, al cruzar con 99 (cartel «INMUNE AL FUEGO» en la pantalla del GM) y con 2 (4 − 2 = 2, «Daño especial»); las tiradas con «✍ Elegir
  manualmente». Al final, todo como estaba (sin muros, sin la resistencia ni la habilidad/varita de prueba, vida y No2 de antes, narrativo, sin orden).
  Las pruebas del cartel puestas al día y una nueva (1045). Dudas: P296 (¿la varita también la frena la Defensa especial?) y P297 (el número en el cartel).

- **✅ hecho (2026-11-23) — 🔥 Varita del muro de fuego directa y la resistencia sin número para el rival (P296, P297).** Dueño: (P296) «probablemente
  sea un daño bajo (1d4) y debería ser daño directo»; (P297) «me gustaría que el equipo rival no vea el número, pero que sí diga resistente al fuego,
  resistente a lo tóxico, pero que no diga cuánto».
  *Resultado:* **P296** — la varita (catálogo) lleva `danoDirecto`: su muro sale con `zonaDirecto` y no lo frenan la Defensa ni la Defensa especial; sí
  la resistencia al fuego y la Suela gruesa (es de piso y aire). El texto de la varita lo dice («1d4 de fuego directo a cada rival (no lo frenan la
  Defensa ni la Defensa especial; sí la resistencia al fuego y la Suela gruesa)»), y «Ver detalle», el cartel, el renglón de «Empieza tu turno» y la
  cuenta del duelo lo toman de la zona. Las varitas ya guardadas se ponen al día solas (`ITEMS_AL_DIA`, también la de un creep). **P297** — el número
  de la resistencia de quien recibe el daño lo ve solo su bando (`Combatiente.verResDe`: el GM, el de los creeps; los jugadores, el de los personajes):
  el bando rival lee «lo frena su resistencia al fuego (es resistente)», «es inmune al fuego» o «(es vulnerable: le entra de más)», sin cuánto; de un
  creep, solo lo que los jugadores ya descubrieron (`revelado`, js/89). En la cuenta del cuadro del duelo, el rival ve «− Resistencia al fuego» sin
  valor («cuánto, lo ve su bando») y el resultado final igual (elegido así: el pedido es no decir cuánto; la cuenta queda clara; restando se puede
  deducir — P298). La Mesa y la Crónica las ven todos: ahí la resistencia va siempre sin el número (`Combatiente.resSinNumero`; también la línea del
  daño directo de una zona y el aviso de los saltos del rayo). Probado con clics en «Claude · pruebas 2» (GM, J1, J2), **armado por datos**: Blanco J1
  con resistencia al fuego 2 y Defensa especial 3 (un estado de prueba); Blanco creep con una copia VIEJA de la varita (sin «directo»: se puso al
  día sola) y después con resistencia al fuego 2; J1 con la varita en la mochila. (a) Varita del creep, J1 la cruza: cartel en la pantalla de J1 «(lo
  frena su resistencia al fuego 2)», sin Defensa especial; cuenta 4 − 2 = 2 (la Defensa especial 3 ya no frena): J1 y J2 ven «Resistencia al fuego 2»,
  el GM «Resistencia al fuego · cuánto, lo ve su bando»; la Mesa sin número; «Ver detalle»: «No lo frenan la Defensa ni la Defensa especial (va
  directo)». (b) Varita de J1, el creep la cruza: cartel en la pantalla del GM «(lo frena su resistencia al fuego 2)»; cuenta 4 − 2 = 2: el GM con
  el número, J1 y J2 sin él; se reveló «Blanco creep es resistente al fuego» (sin número). Tiradas con «✍ Elegir manualmente». Al final, todo como
  estaba (sin muros; el creep sin la varita, sin la resistencia ni lo descubierto, vida 60 y No2 5, en su casilla; J1 y J2 con su mochila, vida,
  No2 y estados de antes, en su casilla; narrativo, sin orden de turnos). Dos pruebas nuevas (1047).

- **✅ hecho (2026-11-25: con las varitas de P295, la Suela gruesa ya se resta solo en lo que es solo de piso; el Muro de fuego ya no la resta) — 👟 Repasar la Suela gruesa** (dueño, 2026-11-23: «no me acuerdo bien qué es»; P298 punto 4): contarle qué es y qué hace hoy, y si al
  rival se le nombra en el cartel del daño de una zona.

  **Pendiente (dueño, 2026-11-24):** «en la prueba del muro de fuego decía que la suela lo frenaba, y el muro de fuego es suelo y aire, así que
  técnicamente la suela gruesa no debería frenarlo». Hoy el mapa resta la Suela gruesa también en las zonas de «piso y aire» (`frenoDe`, y el
  cartel «su Suela gruesa N»): que solo la reste en lo que es solo del piso.

- **✅ hecho (2026-11-23) — 🐝 «Empieza tu turno» de una invocación dice su nombre** (P299, dueño 2026-11-23: «sí»): «▶ Empieza el turno de Abeja de prueba»
  (y que se entienda que no es el turno del personaje).
  *Resultado:* título «▶ Empieza el turno de Abeja de prueba», primer renglón «🐝 Es el turno de Abeja de prueba — Empieza el turno de tu invocación, no
  el de Blanco J1: lo de abajo le pasa a Abeja de prueba», «Sus estados», el renglón «Muro de fuego: Abeja de prueba está adentro al empezar su turno» y
  «⏱ YA NO ES SU TURNO». La de un personaje sigue «▶ Empieza tu turno». Probado con clics (pantalla del Jugador 1, dos rondas y el cierre).
- **✅ hecho (2026-11-23) — 🔥 «Lo frena (en parte) su resistencia al fuego» solo si hay resistencia** (P300, dueño 2026-11-23, opción a): con resistencia 0, el
  cartel y el renglón de la zona no la nombran («le entra 1d4 de daño de fuego»). En una invocación sin el número a mano, como hoy.
  *Resultado:* con resistencia 0 (y el número a la vista de esa pantalla) no se nombra; lo demás que frena (Defensa especial, Suela gruesa) sigue. Sin el
  número (una invocación, o un creep que los jugadores no descubrieron) sigue «lo frena su resistencia al fuego»: los jugadores no se enteran de nada
  nuevo de un creep. Probado con clics: Blanco J1 (resistencia 0) leyó «le entra 3d4 de daño de fuego y Quemadura (3 turnos)»; la abeja, como antes.
  (El «en parte» de los textos es otra tarea de la cola, todavía sin hacer.)
- **✅ hecho (2026-11-25) — Probar: 🐝 una invocación de verdad (con su habilidad) entra al orden con su tirada y sale al morir** (2026-11-23, P275): con clics se puso
  la abeja con «🎭 Ponerlo en el mapa» (el mismo camino: aparece el token) y se fue con «Turnos agotados → Borrar»; falta invocarla con una habilidad que
  invoca y que salga del orden al caer con la vida en 0.
  *Resultado:* probado con clics en «Claude · pruebas 2», mapa «Prueba · General» (GM y Jugador 1), con el orden armado, en Combate. A Blanco J1 se le dio
  a mano una habilidad de prueba que invoca a su abeja («Llamar abeja (prueba)», 0 SP; la sacó la vuelta). Como su abeja ya estaba en juego, la habilidad
  creó una copia («Abeja de prueba 2»): J1 eligió la casilla con un clic y la pantalla del GM tiró su Iniciativa (1d4 = 3, a la Mesa: «Iniciativa · Abeja
  de prueba 2») y la puso **justo después de J1** (empate con él: después), con la Crónica «Sacó 3 de iniciativa: queda después de Blanco J1 · Recién
  llega: no actúa en su primer turno». **Mareo**: al terminar J1, le tocó a la abeja («▶ Empieza el turno de Abeja de prueba 2»); al tocar Atacar salió
  «Recién llega: está mareada — no actúa en su primer turno» (con «Hacerlo igual»); al terminar ese turno se fue el mareo («ya no está mareada: terminó
  su primer turno»). **Al morir**: J1 le bajó la vida a 0 (HP directo) → el token desaparece («💀 Abeja de prueba 2 desaparece: murió») y **sale del orden**
  en ~1,5 s. Segunda vez, invocada fuera de turno (sacó 1, entró después del Sanador, que tenía el turno) y muerta **en su propio turno**: salió del orden
  y el turno pasó a Blanco J3. Visto de paso: cada vez que se invoca se crea otra copia («… 3») porque la copia muerta no se vuelve a usar → P344.
  No se probó la pantalla de J3 al recibir el turno (no estaba conectado). Capturas fuera del repo (cola116). La vuelta: «quedó igual».
- **✅ hecho (2026-11-25) — Probar (reglas ya pegadas por el dueño el 2026-11-23): 📦 el token suelto paso a paso guarda la iniciativa y la vida** (2026-11-23): crear uno con «No» en la
  iniciativa y ver que «Traer tokens» / «Tirar iniciativa» no lo meten; otro con «Sí», que entra. Uno con vida: el círculo rojo en el token, cambiarla a
  mano («12», «-3», Ctrl+Z) desde quien lo puso y desde el GM; en la tarjeta 🪪 y al pasar el mouse, la de un jugador con números y la del GM sin números
  para los jugadores. Editarlo: bajar el máximo (la vida no pasa del nuevo) y sacarle la vida.
  *Resultado:* probado con clics en «Claude · pruebas 2», mapa «Prueba · General» (GM, Jugador 1 y Jugador 2). Los pasos arrancan en «No» y «No» (P305).
  **Iniciativa:** con cuatro sueltos puestos (un cofre del GM con «No», un guardia del GM con «Sí», una caja del Jugador 1 con vida 20 y «No», una puerta
  del GM con vida 30 y «No»), «Traer tokens» trajo a los 12 de siempre más el guardia, y ninguno de los «No»; «🎲 Tirar iniciativa de los creeps» tampoco
  los metió (el guardia, sin nada que tirar, sale en «Sin datos de: Guardia…», como quedó en P291: el número se escribe a mano). **Vida:** el círculo rojo
  «20/20» al seleccionar la caja; con «2 · HP directo», «12» → 12, «-3» → 9, Ctrl+Z → 12 → 20 («Deshecho: HP vuelve a…»), igual desde el Jugador 1 y
  desde el GM (en la caja del jugador y en su propia puerta). **Tarjeta 🪪 y globo del mouse:** la caja del Jugador 1, vista por el Jugador 2, el GM y él
  mismo: «❤ Vida 20 de 20 · se lo puede atacar» y el círculo con números (al Jugador 2, sin poder cambiarlo); la puerta del GM, vista por los dos jugadores:
  «❤ Tiene vida · se lo puede atacar», sin números y sin círculo (P308); el GM la ve con números. El cofre sin vida: solo «🪨 No ocupa lugar en la iniciativa».
  **Editar:** la caja en 15/20 → máximo 10 → quedó 10/10; la puerta en 25/30 → máximo 12 → 12/12; «— No: no tiene vida» → sin círculo ni renglón de vida.
  **Error encontrado y arreglado:** el menú de la vida arranca en «1 · Recibe daño», y en un suelto escribir «12» ahí fallaba con un mensaje técnico
  («No se pudo aplicar: Invalid document reference…», buscaba una ficha que no tiene) y decía «No conozco su Defensa todavía». Ahora dice «Es un objeto:
  no tiene Defensa… entra entero», la vista previa «7 entra entero → HP 20 → 13», aplica el golpe entero (con Ctrl+Z) y «+50» suma sin pasar del máximo
  y sin preguntar por Vida extra (`vtt-hexgrid/js/10`: `hudHpHtml`, `hudHpPrevia`, `hudHpAplicar`, `hudSumarVida`). Probado otra vez con el Jugador 1 y el
  GM. No se probó con el Jugador 3 (no hacía falta). Capturas fuera del repo (cola118). La vuelta: «quedó igual».
- **✅ hecho (2026-11-25) — Probar (reglas ya pegadas por el dueño el 2026-11-23): 📦 atacar a un token suelto con vida** (2026-11-23): el Jugador 1 ataca con su arma a un objeto del GM y a
  uno del Jugador 2 (cada uno contesta «🪨 Evasión 1» desde su pantalla; si no está, el GM a mano), el crítico, el daño que entra entero, «✍ Otro valor»,
  la línea de la Mesa, llegar a 0 («💥 Roto») y una habilidad dirigida contra el objeto.
  *Resultado (junto con las tres de abajo, una sola tarea):* probado con clics en «Claude · pruebas 2», mapa «Prueba · General» (GM, Jugador 1 y
  Jugador 2). Se pusieron con «＋ Token suelto» un barril del GM (vida 12), una caja del Jugador 2 (vida 10) y un cofre del GM sin vida, al lado de
  Blanco J1. **Arma contra el barril del GM:** el GM contestó «🪨 Evasión 1 (es un objeto)» desde su pantalla; PdG 6 a mano → «📦 SIN CRÍTICO: ES UN
  OBJETO»; el daño (11) entró entero (12 → 1), con la cuenta «es un objeto, sin Defensa: entra entero» y en la Mesa «… · 📦 contra un objeto no hay
  crítico». **Arma contra la caja del Jugador 2:** el mapa pregunta «es un aliado, ¿igual atacarlo?»; el Jugador 2 contestó «🪨 Evasión 1» desde su
  pantalla; sin crítico; «✍ Otro valor» 10 desde su pantalla → 10/10 → 0/10, y le apareció el aviso nuevo «💥 … se rompió… ¿Lo sacás del mapa?»
  («Dejarlo»: quedó roto en el mapa). La Mesa: «Blanco J1 atacó a Caja de J2… Le bajó 10 de vida. Caja de J2 se rompió 💥.». **Sin el Jugador 2:**
  el GM escribió la Evasión a mano (1), sin crítico, y aplicó el daño «por la caja». **Habilidad dirigida:** Mala sombra contra el barril (el GM
  contestó «🛡 Res.Mt»): funcionó, y su estado quedó «✘ No entra: 📦 es un objeto: no recibe estados». **Llegar a 0 a mano:** el GM le bajó la vida
  al barril con el menú de la vida → aviso → «Sacarlo del mapa» → «🗑 Barril (prueba) salió del mapa». **Sin vida:** el cofre no brilla y tocarlo
  dice «📦 Cofre sin vida (prueba) no tiene vida: no se lo puede atacar. Elegí otro.» (con el arma y con Mala sombra); el Remolino, con el cofre
  pegado, no encontró a nadie. **Errores encontrados y arreglados:** a un objeto le quedaba pendiente el Sangrado del arma («Aplicar Sangrado sobre el
  barril» → «no se pudo aplicar solo: hacelo a mano»); ahora los efectos que dejan un estado, curan o tocan los No2 quedan «no entra: es un
  objeto» solos (`objetoSinEstados`, comun/duelo.js). El cuadro decía «creep» debajo del objeto del GM (ahora «📦 objeto»), «Se le resta la Defensa
  del defensor» y «lo frena la Defensa» (ahora «es un objeto, sin Defensa: entra entero»), y la Mesa decía que la caja «cayó» (ahora «se rompió 💥»).
  Dudas nuevas: P346 (¿un objeto tiene espalda? se sumó «+1 por la espalda» contra la caja) y P347 (el aviso si quien lo puso no estaba conectado).
  No se probó con el Jugador 3 (no hacía falta). Capturas fuera del repo (cola119). La vuelta: «quedó igual».
- **✅ hecho (2026-11-26) — Probar: 🤝 el cartel «El GM te dio algo» en el mapa y con el GM con 🎮 el control** (2026-11-23, de P278): con clics se vio el cartel en la
  ficha del Jugador 1; falta verlo con el jugador mirando el mapa, y que el GM con 🎮 el control de un personaje vea en el 🤝 Dar de la izquierda «🤝 Dar
  como GM» y «🤝 Pasar algo de la mochila de …» (los dos con 🤝, con textos distintos). El Ver de un ítem de GM Tools se abrió por función (el botón
  «🤝 Dar a un jugador» sí se tocó con un clic).
  **Cómo quedó (2026-11-26), todo con clics** («Claude · pruebas 2», mapa «Prueba · General», GM + Jugador 1 + Jugador 2): (1) **cartel en el
  mapa**: el GM, con el 🤝 Dar de la izquierda (sin el control de nadie se abre directo «Dar a un jugador»), le dio una Misericordia a Blanco J1
  mientras el Jugador 1 miraba el mapa: le salió el cartel «🤝 El GM te dio algo» («ya está en tu mochila», «✔ Aceptar» lo cierra), la línea en la
  Mesa y el ítem en la mochila (el cartel tardó unos segundos más que la línea de la Mesa). (2) **El GM con 🎮 el control** de Blanco J2 (👓 →
  «🎮 Tomar el control»): el 🤝 Dar abre «🤝 Dar» con las dos opciones, cada una con 🤝 y su texto: «🤝 Dar como GM» y «🤝 Pasar algo de la mochila
  de Blanco J2». Con «Dar como GM» le dio una Misericordia a Blanco J2: entró bien y el cartel le salió **al GM** (como estaba pensado) y no al Jugador 2,
  que solo ve la Mesa (duda nueva: **P348**). Con «Pasar algo de la mochila de Blanco J2» le ofreció esa Misericordia a Blanco J1: al Jugador 1 le llegó «Te ofrecen algo», tocó
  «A la mochila», pasó de una mochila a la otra y la Mesa dijo «🤝 Blanco J2 le pasó Misericordia a Blanco J1». Después «↩ Devolver el control».
  (3) **El Ver de un ítem de GM Tools, con clics**: ⚔ Catálogo → buscar «Yelmo de hierro» → «Ver» → «🤝 Dar a un jugador»: la ventana se abrió con
  el yelmo ya en «Lo que vas a dar»; se marcó Blanco J1 y «🤝 Dar»: al Jugador 1, en el mapa, le salió el cartel y el yelmo entró. Sin errores en
  ninguna pantalla. No se probó con el Jugador 3 (no hacía falta). Capturas fuera del repo (cola120). La vuelta: «quedó igual» (las mochilas de
  Blanco J1 y Blanco J2 volvieron a como estaban).

- **✅ hecho (2026-11-26) — 🕊 Cambiar el ícono de «Quitar el Pacto» del anillo del token** (dueño, 2026-11-23, con captura: «el ícono de "quitar pacto" no
  me gusta, además la paloma quedó para mensajes. Quizás el mismo emoji del pacto, pero con el círculo rojo de "prohibido" encima»). Hoy es 🕊
  (`vtt-hexgrid/js/10-hud-y-vida.js`, `pacto-quitar`). Pasarlo al emoji del Pacto con un 🚫 / círculo rojo tachado encima; revisar si la 🕊 aparece
  en otros lugares del Pacto (js/83, Mesa, carteles) y cambiarla también ahí, para que la paloma quede solo para los mensajes secretos.
  *Resultado:* en el anillo del token, «Quitar el Pacto» ahora es el 😇 (el mismo emoji del Pacto) con un círculo rojo tachado encima, dibujado en
  SVG (`PACTO_QUITAR_ICONO`, js/83; `.hud-sin-pacto`, mapa.css). Donde solo va texto (el cartel de confirmar y su botón, el aviso «Quitando…», la
  Crónica y el Aviso al jugador) dice 😇🚫. La 🕊 quedó solo para los mensajes secretos. Probado en «Prueba · General»: el GM le dio el Pacto a
  Blanco J1 (😇), apareció el 😇🚫 en el ⋯, lo quitó; la Mesa dijo «El GM le quitó el Pacto a Blanco J1» y al Jugador 1 le saltó «😇🚫 Sin el Pacto».
  1141 pruebas en verde. Capturas fuera del repo (cola121). La vuelta: «ya está igual a la foto».

- **✅ hecho (2026-11-26) — 🐝 Invocación cuyo lugar ya pasó: juega igual al final de esta ronda (P301 decidida, b)** (dueño, 2026-11-23): si al
  invocarse su tirada la ubica en un lugar que ya pasó en esta ronda, en esta ronda juega igual al final, y desde la próxima en su lugar.
  **Lo mismo para lo sumado a mano** con el ➕ del token (P328 2, dueño, 2026-11-24): hoy usa el mismo `OrdenTurnos.entrarConTirada`
  (`vtt-hexgrid/js/136`), así que alcanza con cambiarlo ahí; revisar que la línea de la Mesa del ➕ deje de decir «juega desde la próxima».
  *Resultado:* `OrdenTurnos.entrarConTirada` ya no lo anota como que ya jugó: lo pone al final del orden, lo marca en `iniciativa.finRonda` (en la
  tabla, un ⤵ al lado del nombre, con su globo) y en `reubicar`, y al pasar de ronda va a su lugar por su número (lo mismo que el sobrepeso). Vale para
  las invocaciones, los refuerzos y el ➕. La Crónica y la Mesa dicen «Su lugar ya pasó en esta ronda: juega igual al final de esta ronda, y desde la
  próxima en su lugar». Varios así en la misma ronda: al final, por su tirada (P349). **Con el Mareo** (P327) anda bien: si su primer turno es ese del
  final, ahí no actúa y el mareo se va al terminarlo; en la ronda siguiente actúa en su lugar. 1143 pruebas en verde (dos nuevas).
  Probado con clics en «Claude · pruebas 2», mapa «Prueba · General» (GM y Jugador 1), en Combate: Blanco J1 (0, el último) invocó a su abeja con una
  habilidad de prueba en su turno; sacó 2 y entró **después de J1, al final** («⤵»), mareada. Al terminar J1 le tocó a la abeja (el cartel «Empieza el
  turno de Abeja de prueba 2» al Jugador 1), al tocar Atacar salió «Recién llega: está mareada», y al terminar su turno se le fue el mareo («terminó su
  primer turno») y empezó la ronda 2 con la abeja **en su lugar, antes de J1**; en la ronda 2 jugó ahí, sin mareo. **El ➕**: con el turno del Mago (20), el
  GM sacó con la ✕ al Sanador y al Debuffer y los sumó con «✍ Escribir el número» (27 y 29): los dos al final, el Debuffer primero, con la línea nueva
  en la Mesa; en la ronda 3, cada uno en su lugar. Capturas fuera del repo (cola122). La vuelta: «quedó igual».
- **✅ hecho (2026-11-25) — 📦 Atacar a un objeto: sin crítico (P306 decidida, b)** (dueño, 2026-11-23): contra un token suelto con vida no hay crítico.
  *Resultado:* el duelo marca al objeto al crearse (`defensor.objeto`, `Duelo.crear`, que lee el token entero con `window.dueloTokenDe` del mapa) y, si
  el golpe iba a ser crítico, entra como uno normal (`entrarCritico`, como el Blindado): el paso 4 dice «📦 SIN CRÍTICO: ES UN OBJETO» y «Contra un
  objeto no hay crítico: … recibe el golpe con su daño normal (entero: no tiene Defensa)», y la Mesa suma «· 📦 contra un objeto no hay crítico».
  Además, un objeto no recibe estados (lo decía la P306 y no se cumplía con los efectos del arma). Probado con clics (ver la entrada de arriba).
- **✅ hecho (2026-11-25) — 📦 Objeto en 0 de vida: aviso a quien lo puso para que lo saque (P307 decidida, d)** (dueño, 2026-11-23).
  *Resultado:* cuando la vida de un objeto pasa de más de 0 a 0 (por un duelo, por el menú de la vida o por Ctrl+Z), en la pantalla de quien lo puso
  aparece «💥 X se rompió (llegó a 0 de vida). ¿Lo sacás del mapa?» con «Sacarlo del mapa» / «Dejarlo» (`sueltoRotoAviso`, js/13; lo dispara
  `escucharTokens`, js/09). No se borra solo: con «Dejarlo» queda «💥 Roto» como antes. Probado con clics: el Jugador 2 (por un duelo) y el GM (a mano,
  y lo sacó). Si quien lo puso no está conectado no le llega nada: P347.
- **✅ hecho (2026-11-25) — 📦 Un token suelto sin vida no se puede atacar** (dueño, 2026-11-23: «no se debería poder atacar un token suelto»; sobre el
  hallazgo de que atacar uno sin vida abre un duelo donde el defensor no tiene opciones). Que no se lo pueda elegir como objetivo de un ataque
  (solo los que tienen vida, P305–P308).
  *Resultado:* no brilla al elegir objetivo y tocarlo dice «📦 X no tiene vida: no se lo puede atacar. Elegí otro.» (ataques y habilidades dirigidas,
  `sueltoNoAtacable`, js/13); no entra en un área, una onda, el Barrido, el Salto, la Carrera ni el Choque; no da ataque de oportunidad; en la lista de
  la ficha suelta no aparece; y `Duelo.crear` lo frena como última puerta. Excepción: el token viejo de un creep sin vincular, que el GM vincula al
  atacarlo si hay un creep con ese nombre. Probado con clics (arma, Mala sombra y Remolino).
- **✅ hecho (2026-11-26; dueño eligió (2)) — 🎁 Ver en detalle los dos 🎁 que no son ni «dar» ni botín (P309)** → «🆓 Permitir agregar gratis» y «💥 Efectos para un arma» (dueño, 2026-11-23: «ponelo al final de la cola para ver en
  detalle»): la casilla «🎁 Permitir agregar gratis» del generador de tiendas y los efectos de arma de la Guía de diseño. Mostrárselos al dueño
  con captura y proponer.

- **✅ hecho (2026-11-26) — 🪧 «Alguien clava un tótem…» si el creep está escondido (P311 decidida, b)** (dueño, 2026-11-23): la línea de la Mesa y la
  tarjeta de la Crónica al clavar un tótem o un estandarte no nombran al creep si está oculto o en sigilo; el GM lo sigue viendo.
  *Resultado:* si el creep está escondido para los jugadores (oculto por el GM, en sigilo, adentro de una nube), la Mesa y la Crónica salen dos
  veces: con el nombre, solo para el GM (y para quien lo esté viendo), y «Alguien clava un tótem de silencio…» / «Alguien clava un estandarte de
  guerra…» para los demás. La línea ⚡ de la habilidad también lo nombraba: ahora la leen solo los que lo ven (los demás ya leen «Alguien
  clava…»). Con el creep a la vista, todo como antes, con el nombre para todos. Es el mismo mecanismo de lo escondido en un duelo o una zona
  (vtt-hexgrid/js/130 y js/29), con su otra cara para la Mesa (`sinoculta-…`, como `sinEscondido` de la Crónica). Probado con clics en
  «Prueba · General» (GM y Jugador 1): el tótem con el creep oculto, el estandarte con el creep en sigilo y el tótem con el creep a la vista.
  La pantalla del GM que lo clava no lo pone en su propia Crónica (como siempre: ya lo ve en el aviso y en la Mesa).
- **✅ hecho (2026-11-26) — ⚖ Probar: el sobrepeso al sacar del baúl y al comprar en la tienda** (2026-11-23, de la tarea del sobrepeso con la mochila, P312):
  con la tienda abierta, sacar del 📦 baúl con la mochila llena (tiene que preguntar «Sacar igual» con la cuenta) y comprar algo que te deje con
  sobrepeso (cartel «⚖ Tenés sobrepeso» en el mapa y en la ficha). No se probó con clics: hacía falta abrir una tienda.
  *Resultado:* probado con clics en «Prueba · General» de «Claude · pruebas 2» (GM con el generador de tiendas: publicó y abrió la tienda; Jugador 1
  con el mapa y la ficha suelta abiertos a la vez). Blanco J1 (Fuerza 6, Carga máxima 6, equipo que pesa 1) con la mochila en 25 de 20. Todo anduvo
  bien, sin errores: (1) guardó un Garfio en el baúl y al sacarlo (24 de 20) salió «🎒 Mochila llena» con la cuenta («tu mochila queda pasada (25 de
  20)… tu equipo pesa 1 + 5 ranuras de más = 6; tu Carga máxima es 6») y «📦 Sacar igual» / «Volver»; con «Sacar igual» llegó a la mochila.
  (2) Comprando en la tienda del mapa: «⚖ Blanco J1: tenés sobrepeso» (te pasás por 1, la cuenta y todo lo que implica, con la Iniciativa −1) solo
  en el mapa; la ficha suelta mostró el estado Sobrepeso sin cartel; el ⚖ apareció alrededor del token, visto desde el Jugador 1 y desde el GM.
  Comprando en la tienda de la ficha: «⚖ Tu sobrepeso subió (1 → 2)» solo en la ficha. (3) Vendiendo en la ficha: «⚖ Tu sobrepeso bajó (2 → 1)»
  solo en la ficha; vendiendo en el mapa: «⚖ Blanco J1: ya no tenés sobrepeso» (antes, ahora y lo que recupera) solo en el mapa, y el ⚖ se fue
  del token. El GM no recibió ningún cartel. Al terminar: tienda cerrada y retirada (y su stock borrado; el borrador del generador quedó igual),
  baúl vacío y sin las dos líneas de su registro, la vuelta «quedó igual» (la plata y la mochila de Blanco J1, como estaban). Quedan en la Mesa
  las líneas de la compra y del baúl.

- **✅ hecho (evaluado 2026-11-26; el dueño eligió B de cerca y A de lejos, programado el mismo día) — 🔘 Evaluar qué pasa cuando hay más estados que lugares alrededor del token** (dueño, 2026-11-23: «evaluar qué pasa cuando hay
  más estados que los slots disponibles alrededor de un token para poner los iconitos»). Ver cuántos entran hoy, qué pasa con los que sobran
  (¿se pisan, se cortan, hay un «+N»?) y proponerle al dueño cómo mostrarlos, con capturas.
  *Evaluado (2026-11-26, sin tocar código; capturas en «Claude · pruebas 2», mapa «Prueba · General», y después la vuelta: «quedó igual»):* hoy entran
  **12** (6 vértices y 6 lados, en orden de llegada); desde el 13 el último lugar es un «+N» gris con la lista en su globo. Con 3 estados se ve bien.
  Con 12, el anillo tapa la cara del token y, con el zoom normal, cada circulito mide unos 13 píxeles (se adivina más de lo que se lee); con el mapa
  alejado se pisan entre ellos y con los tokens de al lado; las barras de vida bajan y quedan encima de los iconitos del token de abajo. El «+N» esconde
  los últimos que llegaron sin mirar cuáles importan (al Warrior con 16 le escondió sus 4 buffs) y el gris no dice si son buenos o malos; el ✋ va
  siempre al final, así que es lo primero que se esconde. Opciones (detalle y recomendación en **P350**): (a) prioridad y un «+N» con dos colores;
  (b) **agrupar por familia cuando no entran**, hasta 6 con un numerito (💫4) — la recomendada; (c) una segunda corona más chica. En las tres, con el
  mapa alejado mostrar menos. *Elegida y programada (2026-11-26):* ver «🔘 Iconitos de estado: agrupar por familia…» más abajo.

- **✅ hecho (2026-11-23) — 🔘 El globo de los iconitos de estado dice solo el efecto; el detalle, en la ventana de estados alterados** (dueño,
  2026-11-23: «al poner el hover en el icono, que solamente diga sobrepeso: número, y en qué consiste… solamente el efecto. Si después querés ver el
  detalle… apretando el icono de estados alterados… ahí puedas ver el detalle de cada estado: cuál es el origen, por qué, quién es el caster»; «en los
  estados alterados que tengan duración, sí tienen que aparecer [los turnos que quedan] en el hover del icono»).
  *Resultado:* pasar el mouse por UN iconito de alrededor del token ahora muestra solo ese estado: «Sobrepeso 2 — Evasión −2 (o 1 No2) · Iniciativa −2 ·
  Parry/escudo/dodge +1 No2»; «Quemadura · quedan 3 turnos — −2 vida por turno (le resta su Res. fuego)»; «Miedo · quedan 2 turnos — Acercarse a quien
  lo asustó cuesta el doble de No2 · −2 PdG y −2 daño contra él». El «+N» lista los que no entraron. **El globo del token entero** (pasar el mouse por el
  token, no por un iconito) cambió igual: un renglón por estado con lo mismo, sin las descripciones largas. **La ventana ◎ Estados alterados** suma, debajo
  de cada estado, lo que hace en corto con los turnos, la descripción entera y de dónde viene: la cuenta del sobrepeso («el equipo pesa 5 + 3 ranuras de
  más en la mochila = 8; la Carga máxima es 6 → se pasa por 2»), de qué pasiva o pieza viene, a quién protege o marcó, de quién tiene miedo, quién lo
  provocó, quién le pegó la Sanguijuela o le puso un Escudo elemental. Un creep escondido sale como «alguien que no se ve» para los jugadores (el GM lo
  ve). **Lo que no existe hoy:** quién puso cada estado y con qué (un Veneno, una Quemadura de un creep): pregunta nueva P314. La pieza común:
  `comun/estado-corto.js`. Probado con clics en «Claude · pruebas 2» (GM, Jugador 1 y Jugador 2): Blanco J1 con sobrepeso 2 (el Peto del gigante y 22
  agujas que pasan la mochila), Quemadura de 3 turnos y Miedo a un creep; el mouse sobre cada iconito y sobre el token, y la ventana ◎ desde las tres
  pantallas; con el creep escondido, el Jugador 2 ve «alguien que no se ve». Todo volvió a como estaba. Pruebas automáticas 1070/1070.
  **Ajuste (2026-11-23, dueño, con captura):** el corto nunca pierde el número — «Regeneración · Cura 2 de vida cada turno», «Veneno: 3 · −3 de vida al
  empezar el turno» (la ficha, GM Tools y el mapa publican ahora la vida por turno, los stacks y los números de cada estado); el Sobrepeso con su
  formato, también en el globo del token: «Sobrepeso: 1 · −1 a Evasión, salvo que pague 1 No2 · Parry/escudo/dodge roll +1 No2 · −1 a Iniciativa»; y al
  pie de los dos globos: «Para ver el detalle de cada estado (de dónde viene, quién lo puso, la cuenta), tocá el token y su botón ◎ Estados alterados (o
  la tecla E)» (el ◎ está en el anillo de cualquier token que se ve, también un creep para un jugador). Probado con clics desde el GM, el Jugador 1 y el
  Jugador 2 (Regeneración de 2, Veneno ×3, Rengo y sobrepeso 1; la E del Jugador 2 sobre el token del Jugador 1); todo volvió a como estaba. 1070/1070.
- **✅ hecho (2026-11-26) — Probar: 🔘 los estados puestos de verdad por un creep, con su habilidad** (2026-11-23): en la prueba, la Quemadura y el Miedo se le
  mandaron a Blanco J1 por el mismo aviso que usan las habilidades de creep (sin pasar por el duelo). Falta verlo con un creep usando su habilidad en
  un duelo, el «+N» con más de 12 estados, un creep visto por un jugador (sin el escudo) y una invocación.
  **Lo que se vio** (mapa «Prueba · General», GM con las Acciones del creep y J1 desde su pantalla; el «+N» ya no existe desde la P350, se miró el agrupado):
  (1) En duelos de verdad le pusieron a Blanco J1: el Mago · Piromante la **Quemadura** (Lengua de fuego), el Debuffer · Maldito la **Coraza maldita**
  y el **Punto débil** (con la Herida sombría del daño siniestro), el Tanque · Escudero el **Provocado** (y él quedó Desafiante), el Liviano · Sangrador
  el **Sangrado** y el Warrior · Hachero la **Armadura rota**. Todos quedaron bien en la ficha y cada uno apareció en su vértice. El Punto débil se notó
  en el duelo siguiente (bajó el rango del crítico). La Quemadura y el Sangrado sacan 2 de vida apenas entran: es la regla (`dispararAlAplicar`).
  (2) Con 10 estados (6 por habilidades y 4 a mano: Miedo, Silencio, Parálisis, Ceguera): **de cerca**, 3 circulitos con numerito (⚡5 control, 🔥2
  daño, 💢3 marcas) y su globo con los 5 de la familia; **de lejos**, Parálisis, Miedo y Provocado y la pastilla roja «+7», con su globo. Igual en la
  pantalla del GM y en la de J1. La Armadura rota de un personaje no tiene iconito (viene de su equipo): pregunta **P352**.
  (3) El Escudero (Desafiante y Piel de hierro por sus habilidades; Miedo, Veneno severo y Escudo especial a mano) visto por J1: los 5 iconitos y los
  globos, sin los números del escudo (el GM ve «Escudo 5/5», J1 no) ni la vida del creep; la ventana ◎ tampoco los muestra.
  (4) La Abeja de prueba recibió la Quemadura de la Lengua de fuego del Piromante (J1 se defendió desde su pantalla): quedó junto a su 🪶 Vuela.
  **Error encontrado y arreglado**: con la Botella con un diablito del Piromante, la pantalla del jugador golpeado decía «te va a entrar 6» y le
  entraban 8 (la del GM sí sumaba la Botella; el daño que se aplicaba era el bueno). Ahora la Botella va en lo público del creep
  (`CreepCalculo.tarjetaPublica` → `botella`, `talismanDe` de js/53) y las dos pantallas dan la misma cuenta (probado con la Abeja: 3 + 2 = 5 en las dos).

- **✅ hecho (2026-11-26) — 🎲 Al cargar el mapa (o con F5) a veces se ven muchas tiradas de dados animadas juntas** (dueño, 2026-11-23: «a veces cuando
  aprieto F5 o cargo el mapa por primera vez aparece la animación de muchas tiradas de dados, juntas. Asumo que será la acumulación de tiradas
  que se hacen durante los testeos en el mapa»). **Causa**: en el mapa de un **jugador** la Mesa espera a que lleguen los tokens para saber qué
  puede ver (vtt-hexgrid/js/29 `mesaFiltrar` devuelve la lista vacía hasta entonces); la primera carga se dibujaba vacía y, un segundo después,
  las 30 tiradas que ya estaban aparecían «nuevas» y se animaban todas juntas (también podían soltar el destello del ojo del GM de una línea vieja y
  cerrar el giro libre). Al GM, a la ficha y a GM Tools no les pasaba (medido: 0 animaciones al cargar; el mapa del Jugador 1, 30 llamadas, 10 con
  dados). **Arreglo**: pieza común nueva `comun/mesa-nuevas.js` (`MesaNuevas`): «nueva» se decide con lo que trae Firebase ANTES del filtro de cada
  pantalla — lo de la primera carga (y lo que venga de la copia local, `fromCache`) es viejo; una que entra «por abajo» al borrarse otra, también;
  lo nuevo que el filtro escondió un rato sigue siendo nuevo hasta mostrarse (15 s como mucho). La usa `comun/mesa.js` (mapa, ficha y GM Tools) para
  animar, resaltar y avisar. Probado con clics en «Prueba · General» (GM y Jugador 1): antes, F5 del Jugador 1 = 30 animaciones; después, 0 al
  cargar y con F5 (los dos); una tirada nueva de uno se anima en las dos pantallas (las dos direcciones) y el crítico de un duelo (los 3 d20) también.
  7 pruebas automáticas nuevas («una tirada vieja no se anima»). Sin probar: la copia local de Firebase en una red lenta (no se pudo forzar).

- **✅ hecho (2026-11-26) — ❤ «Vida extra»: descripción corta y con el origen** (dueño, 2026-11-23, con captura de la ventana ◎ Estados alterados): «la
  explicación de vida extra está innecesariamente larga. Se entiende bastante solo con el nombre, aunque está bueno que diga algo como "vida por
  encima de tu máximo", y que diga el origen (normalmente solo se va a permitir en casos particulares, lo dará algún ítem o algún skill, así que
  debería mencionar eso, o si se carga a mano, que diga "cargado a mano")». Acortar la descripción a algo como «Vida por encima de tu máximo» y
  mostrar de dónde viene (el ítem / la habilidad, o «cargado a mano»).
  **Hecho:** en la ventana ◎, en el globo del iconito y en el globo del token dice solo «+25 de vida por encima de tu máximo» (sin la explicación
  larga), y en ◎, abajo, de dónde viene: «Viene de Relicario de sangre.», «Cargado a mano.» (la que se carga desde la vida o con «+ Estado») o, si
  se juntaron, «Viene de Relicario de sangre (y una parte, cargada a mano).». La Vida extra ahora guarda su origen en todas las fuentes que hay hoy:
  el Relicario de sangre, el Anillo de la siesta, la Sanguijuela, Drenar vida y lo que drena, las habilidades y consumibles que la dan (de personajes,
  invocaciones y creeps). Una que ya estaba guardada de antes dice «Cargado a mano». Probado en «Claude · pruebas 2», mapa «Prueba · General»: J1 con el
  Relicario tomó una Poción de HP con la vida llena → «Vida extra +25 · Viene de Relicario de sangre» (lo ve él, J2 y el GM); J2 se cargó +10 desde
  su vida → «Cargado a mano» (lo ve él, J1 y el GM); J1 sumó +5 a mano encima → «Viene de Relicario de sangre (y una parte, cargada a mano)».
  1160 pruebas en verde; la vuelta dijo «quedó igual». Pregunta nueva: P353 («tu máximo» o «su máximo» cuando es de otro).
- **✅ hecho (2026-11-26) — 📜 Ventana ◎ Estados alterados: poder leer la descripción entera cuando no entra** (dueño, 2026-11-23: «en el caso de que una
  descripción de un estado no entre en el recuadro, debería haber alguna forma de poder leer el texto completo. En este caso no tengo cómo saber
  cómo termina ese texto»). Hoy se corta con «…» (p. ej. la de Vida extra). Que se pueda desplegar o ver completa.
  **Hecho:** el texto se cortaba porque lo que se publica de cada estado llega hasta 300 letras. Ahora (1) si es un estado de la lista común (Miedo,
  Malviaje de floripondio, Escudo eléctrico…), la ventana ◎ lo muestra entero desde la lista, sin «…» y sin tocar nada; (2) si es uno propio (de una
  habilidad o cargado a mano), sigue con «…» y al lado **«ver entera»**: un clic y aparece el texto completo guardado en la ficha (la puede leer
  cualquiera de la partida); queda abierto mientras dure la ventana. Los creeps no tienen el problema: los jugadores no ven su descripción y el GM la ve
  entera. Es solo del mapa: la ficha y GM Tools muestran los estados en su propia lista, con el texto completo (globo y «Ver el detalle»).
  `EstadoCorto.detalle` (`cortada`) y `EstadoCorto.entera` (comun/estado-corto.js), `hudEstadoDescHtml` / `hudEstadoEntera` (vtt-hexgrid/js/10).
  Probado con clics en «Prueba · General» (J1, J2 y GM): un estado propio de 470 letras («ver entera» → completo) y el Malviaje de floripondio (entero
  de entrada). Capturas `cola130/20-*` y `21-*`.

- **➡ pasada a la lista de diseño (2026-11-29) — 🧑 Que el personaje de un jugador diga qué clase / rol es** (dueño: «pasala a la lista de diseño»).
- **✅ hecho (2026-11-26) — Probar: 🏷 «+ Pasiva» de una invocación y subir una pasiva con etiquetas de verdad** (2026-11-24, de las etiquetas de las pasivas):
  con clics se probó «+ Pasiva» en la ficha, en un creep de GM Tools (con su rol marcado) y en el asistente de personaje nuevo, y la ventana de
  «Subir a la biblioteca» con los botoncitos (sin subir). Falta ver «+ Pasiva» de una invocación y subir una pasiva de verdad (y borrarla después)
  para ver que la Biblioteca la muestre filtrable con sus etiquetas.
  **Hecho**, con clics en «Claude · pruebas 2» (Jugador 1, su ficha y su Abeja de prueba):
  (1) **🐞 Error encontrado y arreglado:** el «+ Pasiva» de la invocación (está en «✎ Editar» → paso 6, Pasivas) abría la ventana de la Biblioteca
  **detrás** del editor de la invocación: se veía oscurecida y no se podía tocar. Ahora se abre encima (`abrirPasivaNuevaInv`, js/04, `z: 99600`, como
  las trampas preconstruidas). Con eso: las tres filas (Rol, Estilo, Función), «☑ sumar las de 🌐 Cualquiera» tildado y «Mostrando 47 de 47»; Support
  → 22, sin Cualquiera → 7, + Distancia + Recursos → 2; «✕ Limpiar filtros» y el buscador andan. Se le sumó Callo de batalla, se guardó, se le sacó
  con la × y se volvió a guardar (quedó solo con Vuela). Capturas `cola132/01` a `09` (la del error, `02`; arreglado, `03`).
  (2) **Subida de verdad:** se creó en la ficha «Prueba de etiquetas (borrar)» (+1 Percepción); «⬆ Subir» abrió con «Percepción» ya marcada (la
  sugerida por lo que suma) y se marcaron 🏹 Shooter y 🎯 Distancia con los botoncitos; subió («ya lo pueden usar todos»). En la Biblioteca apareció
  (48 de 48, «🔶 sin auditar», «🏹 Shooter · 🎯 Distancia · Percepción · de Jugador 1») y se la encuentra filtrando Shooter sin Cualquiera (13),
  + Distancia (13) y + Percepción (4); con Tanque sin Cualquiera, Cuerpo a cuerpo o Sigilo no aparece. Se borró con el botón «Borrar» de la
  Biblioteca (el autor puede borrar lo suyo sin auditar): el documento ya no existe en la base y la lista volvió a 47. Se sacó la pasiva de la ficha
  (Editar → Eliminar). Capturas `cola132/10` a `18`. Duda nueva: P358 («Limpiar filtros» no vuelve a tildar «sumar las de Cualquiera»).
  `restaurar.js`: «quedó igual». Pruebas: 1163 en verde.

- **✅ hecho (2026-11-27) — 🏷 Responder P315: ¿el asistente de personaje nuevo marca la clase elegida en el filtro de pasivas?** (dueño, 2026-11-24: «anotá
  las nuevas preguntas en la cola»; decidida el 2026-11-27, la recomendación). En el paso «Pasivas» del asistente, el filtro abre con el rol de la
  clase elegida en «Idea» ya marcado (Tanque → 🛡 Tanque); se saca con un clic y, si se vuelve a «Pasivas» sin cambiar la clase, queda como se dejó.
  Si se cambia la clase, se cambia ese rol (los demás botoncitos quedan). Clase «Otra» o ninguna: sin rol. `comun/asistente-personaje.js`
  (`rolDeLaClase`) y `FiltroPasivas.rolDeClase` (`comun/pasivas.js`). **Probado con clics** (Jugador 1, sin crear el personaje: se canceló): Tanque →
  «Mostrando 24 de 47» con Tanque marcado; un clic lo saca (47 de 47) y al volver de Talentos sigue sacado; cambiando a Mago abre con Mago (23 de 47).
  Capturas `cola133/10` a `13`.
- **✅ hecho (2026-11-27) — 🏷 Responder P316: ¿el «✎ Etiquetas» de la biblioteca usa los mismos botoncitos en vez de texto libre?** (dueño, 2026-11-24;
  decidida el 2026-11-27, la recomendación). «✎ Etiquetas» (solo el dueño del proyecto) abre una ventana con los mismos botoncitos que «⬆ Subir»: en
  las pasivas, cada familia (Rol, Estilo, Función) en su renglón, con su rótulo, arrancando con las que ya tiene marcadas; abajo el campo de texto
  (las etiquetas sueltas, como «racial», se conservan ahí). Las demás bibliotecas (creeps, trampas…) usan los menús por grupo, como al subir.
  Cancelar no cambia nada. `comun/biblioteca.js` (`editarEtiquetas`, `pintarTags` compartido con «Subir»). **Probado con clics** (cuenta del GM, que
  es la del dueño): se subió «Prueba de etiquetas (borrar)» con Tanque, Cuerpo a cuerpo y Defensa; «✎ Etiquetas» abrió con esas tres marcadas; se
  cambió a Warrior + Cuerpo a cuerpo + Defensa + Aguante y se guardó: la fila y el filtro lo toman (aparece con Warrior, no con Shooter); se borró
  con «Borrar» y en la base quedó solo la corrección de Regeneración, **sin tocar** (sigue sin etiquetas: ponérselas, cuando el dueño diga).
  Capturas `cola133/04` a `09`.

- **✅ hecho (2026-11-27; dueño eligió (a)) — 📒 Revisar qué es el «catálogo propio» de un personaje («+ Ítem al catálogo» de la ficha)** → se sacó el botón «+ Ítem al catálogo» de la ficha (`ficha.html`): para crear un ítem, el «+ Ítem» de la mochila; para compartirlo, «⬆ Subir al catálogo». Lo que alguien ya guardó en su catálogo propio sigue viéndose (y se puede editar o borrar) hasta que lo borre. Con eso tampoco se puede guardar ahí un consumible a mano (P317). Pruebas 1167 en verde. (dueño, 2026-11-24: «no sé a qué te
  referís con el catálogo propio del personaje… revisar qué es eso y después revisar también el caso particular»). Explicarle al dueño qué es,
  para qué sirve y quién lo ve (con captura); después, el caso particular: hoy deja guardar ahí un consumible «a mano» (P317: esos no van al
  catálogo compartido). Decidir con el dueño si también se saca de ahí.

- **✅ hecho (2026-11-27) — Probar: 🎲 el consumible a mano con tirada desde el cinturón y armado en GM Tools** (2026-11-24, del consumible con tirada): con clics se
  probó crearlo en la ficha y consumirlo de la mochila (ficha y Botonera del mapa). Falta: pasarlo al cinturón y consumirlo de ahí, y armarlo en GM Tools
  («✎ Ítem custom» → 🤝 Dar a un jugador) con su tirada y que al jugador le llegue y le tire al consumirlo.
  *Resultado:* en «Claude · pruebas 2», con clics. **Cinturón:** el Jugador 1 creó en su ficha «Brebaje de prueba» (consumible, 2 unidades, 🎲 1d6;
  el asistente no ofrece ⬆ Subir, P317) y lo pasó con «→ Cinturón» (pasa de a una y conserva la tirada). Consumido del cinturón en la ficha: 1d6 = 1
  en la Mesa junto al «✋ a mano», −1 No2, se fue del cinturón; la otra unidad, al cinturón y consumida desde la Botonera del mapa: 1d6 = 3, −1 No2.
  **GM Tools:** se encontró un tropiezo: en «✎ Ítem custom», con un consumible, «Crear y equipar» solo avisaba «dáselo con 🤝 Dar a un jugador» y no
  pasaba nada más (el ítem armado quedaba ahí; había que volver a armarlo en 🤝 Dar → ✎ Ítem nuevo). **Arreglado:** ahora «Crear y equipar» con un
  consumible cierra el asistente y abre 🤝 Dar a un jugador con el consumible ya en la lista, con sus unidades y su tirada (P284 (1): «avisa y deja
  dárselo a un jugador»). Probado: el GM armó «Elixir del GM de prueba» (2 unidades, 🎲 2d4+1), se abrió Dar con «Elixir ×2», marcó a Blanco J1 y
  dio; a J1 le saltó el cartel «El GM te dio algo» y le entró a la mochila con la tirada (el Ver dice «🎲 al consumirlo: 2d4+1»). Consumido en la
  ficha (2d4+1 = 5, −2 No2) y en la Botonera del mapa (2d4+1 = 9, −2 No2); la Mesa del GM ve las dos. `comun/dar-jugador.js` (`itemN`),
  `gm-toolset/js/04` y `05`. Pruebas 1167 en verde. `restaurar.js`: «quedó igual». Capturas `cola134/`. Lo que quedó: la entrada de abajo.

- **✅ hecho (2026-11-24, con permiso del dueño) — Probar: 🕊️ «Registro nuevo» se lleva los mensajes de antes del combate anterior** (2026-11-24, de los ajustes de los mensajes): no se
  probó porque borra de verdad, en «Claude · pruebas 2», las tiradas, el 📜 historial y los mensajes de antes del combate anterior. Probarlo cuando el
  dueño diga (o en una partida descartable): que se vayan los mensajes viejos (secretos y 📣) y queden los del combate anterior y el actual.
  *Resultado:* en «Claude · pruebas 2»: mensajes A (secreto y 📣) → 🆕 Registro nuevo (A queda: pasa a ser «el combate anterior») → mensajes B →
  🆕 Registro nuevo otra vez: A se fue (de la Mesa, de las conversaciones y de Firebase) y B quedó, para el Jugador 1 y el Jugador 2. Se borró además
  el registro viejo de esa partida (tiradas e historial de antes).
- **✅ hecho (2026-11-24) — 🕊️ P318.2 y P318.4: la Crónica con el mensaje entero y `/r` con nombre** (dueño, 2026-11-24: «en la crónica se debería poder
  leer el mensaje directamente»; «habría que corregirlo»). *Resultado:* la tarjeta de la Crónica ya no corta el texto (un mensaje de 418 letras se lee
  entero; si es muy largo, se desplaza adentro de la tarjeta); el aviso flotante sigue. `/r Blanco J2 recibido, vamos` le llegó al Jugador 2 como
  «recibido, vamos» (sin el nombre): si después de `/r` viene el nombre de alguien de la partida, se le responde a esa persona; si no, al último
  que te escribió. Probado con clics en «Claude · pruebas 2».
- **✅ respondida (dueño, 2026-11-24; aplicada la parte que cambiaba, arriba) — 🕊️ Responder P318: los ajustes de los mensajes** (2026-11-24): lo público que vive en la Mesa (se borra como las tiradas), Crónica +
  aviso en el mapa, el «leído» de lo público por navegador, `/r`, lo mío en la Mesa, el aviso de 7 s. Ver `docs/preguntas-abiertas.md`.
- **✅ hecho (2026-11-29) — 🕊️ Varias conversaciones a la vez: programar** — *Resultado:* (a) un secreto a dos o más personas va a un **chat de
  grupo** con todos ellos («Blanco J2, Blanco J3 y vos»); las respuestas (también `/r`) les llegan a todos; nombre opcional que cualquiera del chat
  puede poner («✎ Ponerle nombre», o al mandar). El GM no ve un chat en el que no está. (b) La paloma: «📣 Todo el grupo», «👥 Chats de grupo» y
  «🔒 De a dos», cada uno con su numerito y su última línea, lo más reciente arriba; «＋ Nuevo». (c) «📦 Archivar» (cada uno para sí, también el
  📣): se esconde hasta que llega algo nuevo; abajo «▸ Archivadas (N)». (d) 🗑 al pasar el mouse por un mensaje propio (o cualquiera, el GM): se
  les borra a todos; también el 📣 propio. Los mensajes viejos a varios pasan a su chat de grupo. **Reglas nuevas: hay que pegarlas** (sin ellas, los
  chats de grupo andan sin nombre; archivar queda solo en ese navegador; borrar lo propio avisa «faltan pegar las reglas»). Probado con clics en
  «Claude · pruebas 2» («Prueba · General») con GM, J1, J2 y J3; las reglas, con el emulador. Lo que falta: `docs/pruebas-en-el-mapa.md`. Dudas: P419.
  Pedido y propuesta originales: — (a) un mensaje a varios
  arma un chat de grupo de verdad (nombre opcional; las respuestas les llegan a todos); (b) la lista en tres partes: 📣 Todo el grupo · 👥 chats
  de grupo · 🔒 de a dos, cada una con su numerito; (c) archivar (cada uno para sí, hasta que llegue algo nuevo; «▸ Archivadas»); (d) **un
  jugador puede borrar lo suyo** (dueño: «diría que sí»); el GM sigue pudiendo borrar todo; no se puede salir de un chat de grupo por ahora.
  Pedido original: (dueño, 2026-11-24: «no sé bien cómo se gestiona ahora el hecho de tener
  más de una conversación abierta. Y si un jugador inicia una conversación con otros 2 jugadores, eso se genera como si fuera un chat grupal. Entonces
  habría que encontrar alguna forma de gestionar conversaciones simultáneas, cómo pasar de una a otra, cómo se cierran, cómo se borran, etc.»).
  *Cómo está hoy:* un mensaje a dos jugadores NO es un chat grupal: se guarda uno solo, pero cada uno lo ve en su conversación de a dos con quien lo
  mandó («También para: …») y, si responde, le contesta solo a él. La ventana de la paloma tiene a la izquierda «📣 Todo el grupo» y una
  conversación por persona (la más reciente arriba, con su numerito); se pasa de una a otra con un clic. No se cierran ni se archivan, y un jugador
  no puede borrar nada: solo el GM borra todo junto (🗑 / Registro nuevo), sin leerlos.
  *Propuesta (a decidir, sin programar):* (a) **chats de grupo de verdad**: un mensaje a varios abre una conversación con todos ellos («Jugador 1,
  Jugador 2 y vos»), y las respuestas les llegan a todos los del chat; se le puede poner nombre («Los del plan»). (b) La lista de la paloma con tres
  partes: 📣 Todo el grupo · chats de grupo · de a dos, cada una con su numerito y una línea con lo último. (c) **Archivar** (cada uno, para sí): la
  conversación se esconde de la lista hasta que llegue algo nuevo; abajo, «Ver archivadas». (d) **Borrar**: un jugador borra solo lo que mandó él
  (o nada, y queda el 🗑 del GM); el GM sigue borrando todo sin leer. Boceto:
  `🕊️ Mensajes  [＋ Nuevo]` / `📣 Todo el grupo (2)` / `👥 Los del plan — J1, J2 y vos (1)` / `🔒 GM de pruebas` / `🔒 Jugador 1` / `▸ Archivadas (3)`.
  Preguntas: (1) ¿chat grupal de verdad para un mensaje a varios? (recomendación: sí); (2) ¿con nombre opcional? (sí, opcional); (3) ¿archivar
  en vez de cerrar? (sí: cerrar no tiene sentido si después llega algo); (4) ¿un jugador puede borrar lo suyo? (recomendación: no por ahora; alcanza
  con archivar y el 🗑 del GM); (5) ¿alguien se puede salir de un chat de grupo? (no por ahora).

- **✅ hecho (2026-11-28) — 📖 El globo de «Probabilidad de Golpe» repite el nombre** (dueño, 2026-11-24, de la prueba del glosario): hoy el globo arranca
  con «Probabilidad de golpe.» (el texto está pensado para cuando la tarjeta dice «PdG»). Que quede algo como «Probabilidad de Golpe (PdG): …».
  Revisar si otras entradas del glosario (`comun/glosario.js`) tienen el mismo problema.
  **Hecho**: todos los globos con sigla arrancan «**Nombre completo (Sigla):** …», en negrita y una sola vez: PdG, PdG.Esp, Res.Esp, Res.CC,
  Res.Mt, Ef.Esp, Def. especial, Res. crítico, Crít.Frec., Crít.Pot. y los stats de la ficha con sigla (Res. fuego/hielo/eléctrica/tóxico/ácido/
  luz/siniestro, Regen. vida, Hp.Max, Crg.Max, Rng, Percep., SP Regen, PdG Oport., PdG Contra). Los que no tienen sigla arrancan con su nombre una
  vez («**Perfora N:** N puntos…», «**Daño amplificado:** …»); si el texto no lo nombra («Arde: …» de Quemadura), el nombre va arriba, como antes.
  De paso: «PdG contra Evasión o Parry» (texto de una habilidad) ya no se subraya como el stat «PdG Contra». SP, No2, HP y Dmg no tienen globo
  (se dan por sabidos). Visto con clics en el Ver de una habilidad de un creep (antes/después). Prueba nueva en `comun/pruebas.html`.

- **✅ hecho (2026-12-01) — Probar: 🤐 el Silencio del Tótem en una invocación y con 🎮 el control** (2026-11-24): con clics se probó solo con el personaje del
  Jugador 1. Falta: una invocación que entra al aura (lo pone la pantalla de su dueño), un personaje que el GM maneja con 🎮 el control (lo pone la
  pantalla del GM, no la del jugador) y el Jugador 1 con el mapa abierto en dos pestañas (que no quede doble).
  **Probado con clics** en «Prueba · General» (GM y Jugador 1; el tótem lo clavó el Debuffer · Maldito): (1) la Abeja de prueba (invocación de
  Jugador 1) entra al aura → Silencio puesto por la pantalla de su dueño, una línea; al salir, se le va. (2) Blanco J3 con 🎮 el control del GM (sin
  la pantalla de Jugador 3 abierta) → lo pone y lo saca la pantalla del GM. (3) Jugador 1 con el mapa en dos pestañas: **se encontró un error** —el
  Silencio de Blanco J1 se iba y volvía estando quieto adentro, y la línea de la Abeja salía dos veces—: un guardado tarda varios segundos y la
  pantalla seguía con el lugar del token de antes. **Arreglado** (`vtt-hexgrid/js/134-totem-silencio.js`): justo antes de escribir se vuelve a
  mirar el token de ahora (si ya salió no se pone; si sigue adentro no se saca), el repaso usa siempre el token de ahora y una pestaña reserva el
  token (localStorage) para que las otras del mismo navegador no lo hagan a la vez. Vuelto a probar: con dos pestañas, una línea por cada entrada y
  salida y el estado siempre bien. Queda un detalle chico: el mismo jugador con el mapa abierto en **dos compus distintas** a la vez puede ver la
  línea de la Mesa dos veces (el estado queda bien).

- **✅ hecho (2026-11-24) — 🙈 Los talismanes de quien lanza un área delatan al escondido** (2026-11-24, de la prueba del golpe que no lo delata; P320):
  cuando un área le pega a alguien que el bando que la lanzó no ve, lo que hacen los talismanes de quien la lanzó al aplicar el daño
  (`vtt-hexgrid/js/53-talismanes.js`, llamado desde `dueloAplicarDano`, js/13) va a la Mesa sin la marca del duelo oculto: la Botella con un
  diablito («+2… el diablito se ríe», y su cartel para aplicar la quemadura a quien la lleva), la Cabeza reducida / el Muñeco vudú («Fulano queda
  Maldito», **con el nombre del escondido**), y seguramente el Espejito, el Relicario, el Orbe salvaje y los anillos elementales (no probados).
  Visto con clics: el GM se enteró de que el Grito le pegó a alguien por la Botella, y del nombre por la Cabeza reducida. Arreglarlo depende de P320.
  **Hecho** (P320 decidida): mientras la pantalla del GM aplica lo de un golpe a un escondido (`vtt-hexgrid/js/130`, `areaOcultaCon`), todo lo que
  salta con el golpe va solo a su bando: las líneas de la Mesa (`comun/mesa.js` pregunta `mesaLineaMarca`), los momentos (`datos.escondido`, js/16)
  y, en la pantalla que no lo ve, ningún toast (js/01). Lo de quien lanzó el área le llega igual, sin decir contra quién ni por qué: el diablito
  («El diablito de la Botella se te ríe y te hace 2 de daño de fuego»), «un Espejito», el Relicario y la Cruz de plata con una línea neutra. El «se
  delató» se mira antes que los talismanes y va siempre a la vista; desde ahí, todo normal. También el Orbe del custodio / de resguardo y la Cruz
  de plata ahora corren en un duelo oculto (antes no pasaban). Pruebas automáticas: 1098 en verde. **Probado con clics** en «Claude · pruebas 2»
  (GM y Jugador 1, sin 👁): Control mental 4 con la Botella y una Cabeza reducida prestada, el Grito con un 1 en el daño contra Blanco J1 escondido
  → el GM no vio ni toast ni línea ni Crónica de J1; le salió solo el cartel neutro del diablito (y aplicó la quemadura); J1 vio su duelo, «+2 de la
  Botella», «Blanco J1 queda Maldito», 3 de daño, Maldito y Pánico, y siguió en Sigilo. Control: Nova arcana de 9 → se delató y la Cabeza reducida
  salió a la vista para todos, después del «se delató». Capturas en la carpeta de la prueba (cola87). Lo que no se probó con clics: Espejito,
  Relicario, Orbe salvaje, anillos, Cruz de plata (solo pruebas automáticas y lectura de código).

- **✅ hecho (2026-11-29) — 😈 El aviso del diablito de la Botella contra un escondido, con una mini explicación y al final del turno**
  (dueño, 2026-11-24, sobre P320): «si aparece ese mensaje así sin nadie, va a ser confuso, porque va a parecer que es un error. Entonces, que
  aparezca una mini explicación: había alguien oculto, te hizo esta tirada a escondidas, sacaste uno y el diablito te hace daño. Pero que lo
  diga de última, al final del turno». Revisar también los otros talismanes que quedaron con texto «sin nombre» (Espejito, Relicario, Cruz de
  plata, Orbe salvaje) por si conviene lo mismo.
  **Hecho** (P420): cuando un talismán de quien atacó salta por pegarle a alguien oculto, el aviso ya no sale en el momento «sin nombre»: le llega a quien
  lo maneja **al final del turno en curso** (sin orden de turnos, apenas la pantalla queda libre) y con la explicación: «😈 Había alguien oculto y tu
  ataque lo alcanzó: esa tirada se hizo a escondidas. En el daño salió un 1: el diablito de la Botella se te ríe y te hace 2 de daño de fuego.» con
  «🔥 Aplicar 2 de fuego» (la quemadura también espera). Lo mismo para el Espejito, el Orbe salvaje con 1, el Relicario y la Cruz de plata (estos dos
  antes dejaban solo una línea neutra en la Mesa; ahora tienen su aviso y la línea sale al final del turno). No dice quién ni dónde. Lo puro en
  `comun/no-visto.js` (`finTurnoMarca`, `finTurnoListo`, `ocultoExplica`); el resto en `vtt-hexgrid/js/130` (`ocultoFinRetener`, `ocultoFinAvisar`),
  js/53, js/08 y js/16. Pruebas automáticas: 1322 en verde. **Probado con clics** en «Prueba · General» (GM, J1, J2), en combate: a Blanco J1 se le
  dieron la Varita de la bola de fuego y la Botella; el Liviano · Sangrador, en Sigilo detrás de él; la bola de fuego lo alcanzó (el 1 del daño se forzó:
  la tirada del daño contra un escondido se hace sola en la pantalla de quien lanza, sin «a mano»; la Evasión del creep, con «Elegir manualmente» 1).
  J1 vio solo «No hay nadie adentro del área»; el diablito quedó guardado; al apretar «✅ Terminar turno» le salió la explicación, apretó Aplicar
  («¡TE QUEMÓ!», 50 → 48). J2 no vio nada del escondido: solo «😈 El diablito quemó a Blanco J1: 2 de fuego» al final. Capturas en la carpeta de la
  prueba (cola189). Lo que no se probó con clics: `docs/pruebas-en-el-mapa.md`.

- **✅ hecho (2026-11-29) — ⏱ Responder P321: ¿los 40 s del duelo de un escondido esperan mientras el jugador resuelve otro duelo?**
  (dueño, 2026-11-24: «ponela al final de la cola para revisarla con tiempo»). Recomendación: sí, y que pasados 2–3 minutos se resuelva solo igual.
  **Hecho:** mientras quien maneja al escondido está con otro duelo suyo sin terminar (y el del escondido no está abierto en su pantalla), su mapa lo marca
  en el duelo y la pantalla del GM no cuenta los 40 s; cuando termina el otro (o abre el del escondido), corren de cero. A los 3 minutos de creado se
  resuelve solo igual. Sin el mapa abierto, 40 s como antes. Sin reglas nuevas de Firestore (va dentro de `grupo`). Pruebas automáticas nuevas (1323 en verde).
  **Probado con clics** en «Prueba · General» (GM y Jugador 1): la Bola de fuego de Mago · Piromante sobre la Abeja de prueba (a la vista) y Blanco J1
  (en Sigilo). (1) J1 dejó quieto el duelo de la Abeja más de 3 minutos: el del escondido no se tiró a los 40 s; a los ~3 min la pantalla del GM tiró sola
  la Evasión de J1 («1d6 (solo: no contestó)»). (2) Otra vez, J1 tardó 50 s con la Abeja y la terminó a los ~100 s; abrió el del escondido y a los ~37 s se
  tiró solo (antes se tiraba a los 40 s de creado). Capturas: cola190. Lo elegido y lo que falta decidir (una cuenta a la vista del jugador): P421.

- **✅ hecho (2026-12-01) — Probar: 👁 Revelar lo oculto con una invocación en Sigilo, con un personaje adentro de una nube y con un área tirada con el ojo
  ya prendido** (2026-11-24): por código, la invocación y la nube se marcan igual que el personaje en Sigilo (contorno rojo y 👁); el área con el
  ojo prendido va como duelo normal (P322). No se probaron con clics.
  **Probado con clics** en «Prueba · General» (GM): la Abeja de prueba (invocación de Jugador 1) en Sigilo y una nube de radio 1 encima de Blanco J2.
  Con el ojo apagado, el GM ve la Abeja como «?» (su última posición) y a Blanco J2 no lo ve dentro de la nube. Con el ojo prendido, los dos aparecen con
  el contorno rojo punteado y el 👁 (y el ☁ en el de la nube); Blanco J1, a la vista, sin marca. Con el ojo prendido los dos siguen contando como
  escondidos para el juego (no se los puede elegir de objetivo y un área que los alcance va con su duelo aparte, P322); Blanco J1 sí se puede elegir.
  El área de verdad con el ojo prendido ya se había probado el 2026-11-28 (la Nova arcana contra Blanco J1 en Sigilo). Sin errores.

- **✅ hecho (2026-11-28) — 👁 «Revelar lo oculto» es solo para mirar (P322 decidida)** (dueño, 2026-11-24: «tenés razón»): con el ojo prendido, un área de
  un creep le pega al escondido como un duelo común (no como su duelo aparte) y el GM lo puede elegir de objetivo. Que el ojo no cambie nada del
  juego: el escondido sigue con su duelo aparte y no se lo puede elegir de objetivo por estar revelado (como ya se decidió con las trampas).
  **Hecho:** todo lo que decide algo del juego se mira con el ojo apagado (`sinOjo`, vtt-hexgrid/js/03; `NoVisto.sinOjo`/`elegible`, comun/no-visto.js):
  a quién alcanza un área y si va aparte (js/130), a quién se elige de objetivo y quién brilla (js/13, también los misiles), quién tapa la línea de
  tiro (js/32) o el paso (js/06), el Salto, el Barrido, el Flash de un creep, Enyetar, la trampa a la vista de un rival (js/79), quién está escondido
  para las tarjetas del turno y las zonas (js/29) y la marca «?» de la última posición. El ojo sigue mostrando todo (el token con su contorno rojo, el
  duelo aparte con su cartel 👁 y la salida «✋ Terminar a mano»). **Probado con clics** en «Claude · pruebas 2», «Prueba · General» (GM y Jugador 1;
  Blanco J1 en Sigilo al lado del Mago · Piromante, con Nova arcana prestada): **antes**, con el ojo apagado la Nova iba aparte y con el ojo prendido
  salía como un duelo común que esperaba la tirada del GM; con el ojo apagado, un clic en la casilla de J1 con Lengua de fuego lo atacaba. **Después**,
  con el ojo prendido la Nova va aparte (el GM la ve con el cartel 👁), y con el ojo prendido o apagado el clic en J1 dice «Ahí no hay otro token» y no
  brilla; el GM lo sigue viendo con el ojo; sin Sigilo, Lengua de fuego lo elige como siempre. La duda del clic a ciegas: P391. Lo que falta ver:
  `docs/pruebas-en-el-mapa.md`, «👁 El ojo es solo para mirar».

- **✅ hecho (2026-11-29) — 🕊️ En los mensajes, «Personaje (usuario)» en vez del usuario solo** (dueño, 2026-11-24, con captura del chat «Todo el grupo»):
  donde hoy dice el nombre del usuario (p. ej. arriba de cada mensaje del grupo, y en la lista de conversaciones), que aparezca primero el nombre
  de su personaje y entre paréntesis el del usuario: «Bizzante (copia) (Saulo.eche)». Si tiene más de un personaje, el principal (caso muy
  excepcional; «es una tarea pendiente revisar ciertas gestiones para usuarios con más de un personaje… cuando llegue el turno lo revisamos todo
  junto»). Si es el GM: «GM (nombre de usuario)». Igual que el «Larry (ElSaulo)» de las sugerencias de /m.
  **Hecho:** una sola regla (`Mensajes.rotulo`, comun/mensajes.js) para la conversación (arriba de cada mensaje del grupo y en la cabecera de la
  secreta), la lista de conversaciones, la ventana de mandar, el aviso flotante, la Mesa (de quién / para quién), la Crónica del mapa, los carteles
  al mandar y las sugerencias de `/m`: «Blanco J1 (usuario)», «GM (usuario)», o el usuario solo si no tiene personaje. Con más de un personaje, el
  primero (los demás se ven debajo); el GM con fichas propias sigue siendo «GM (usuario)» (dudas: P392). No esconde nada nuevo: el mapa no tapa
  nombres en las líneas de mensajes (js/29). Probado con clics en «Claude · pruebas 2»: el GM le mandó un secreto a Jugador 1 con `/m`, Jugador 1
  contestó con `/r`, y Jugador 1 le escribió a todo el grupo; se vio en el aviso flotante, la Crónica, la Mesa, la conversación y la lista de las dos
  pantallas (los mensajes de prueba se borraron después). Pruebas automáticas: 1262 en verde.

- **✅ hecho (2026-12-01) — Probar: 🥷 el aviso «Seguís escondido» con una zona, una trampa y un creep escondido** (2026-11-24): con clics se probó solo un
  área (la Nova arcana) contra un personaje. Falta: una zona que pega poco (al entrar y en el Mantenimiento), una trampa, un creep escondido (el
  cartel le tiene que salir al GM) y un personaje con 🎮 el control del GM (le sale al GM, no al jugador).
  **Probado con clics** en «Prueba · General» (GM y Jugador 1), con zonas que pegan 1 fijo y una trampa de 1: (1) una zona del Debuffer sobre Blanco
  J1 en Sigilo (Sigilo 6) → «🥷 Seguís escondido» solo en la pantalla de Jugador 1; (2) Blanco J3 en Sigilo con 🎮 el control del GM → el aviso le sale
  al GM, no al jugador; (3) una zona de Blanco J2 sobre el Liviano · Sangrador escondido (Sigilo 8) → «Liviano · Sangrador sigue escondido» solo al
  GM; (4) una trampa (el GM tira el daño, Jugador 1 lo aplica) → el aviso le sale a Jugador 1 al cerrar el cartel de la trampa. En los cuatro siguió
  en Sigilo y nadie más vio el aviso. Lo único que quedó sin probar con clics es la zona en el Mantenimiento (usa el mismo camino que al entrar).

- **✅ hecho (2026-11-29) — 📺 El cartel de la trampa tapa la tele del Portal cósmico** (visto probando la tele, 2026-11-24): en la pantalla de la víctima (y en
  la de quien la maneja: el GM con un creep) el cartel de la trampa queda abierto en el medio mientras el portal se lo lleva, y tapa la casilla de
  donde sale: ahí se ve solo la llegada. La de un tercero lo ve entero. Propuesta: apartar el cartel (como se aparta el cuadro del duelo) mientras
  dura la tele, y quizás también centrar la vista. Además, la tele arranca 3 a 6 s después de elegir el destino (lo que tardan los avisos entre
  pantallas, más en el caso «portal-mover»): ver si se puede acortar.
  **Dueño (2026-11-24):** «se tendrían que minimizar los menús, enfocar en los tokens durante la animación, y después volver a abrir el menú». Y
  el mínimo 11 del Portal (Rara) contra la Res.CC de un nivel 1: «es una trampa rara, y entiendo que cara, así que está bien».
  **Hecho (2026-11-29):** mientras dura la tele, cada pantalla que ve al token aparta lo que tapa (el cuadro del duelo se repliega a su token; el
  cartel de la trampa, los avisos, los carteles chicos, la Botonera o las Acciones, la ficha lite y el menú del token se desvanecen), la cámara se
  centra entre la salida y la llegada (si no entran, se aleja lo justo) y al terminar vuelve todo: los carteles reaparecen y la cámara vuelve adonde
  estaba, salvo que el usuario la haya movido. Con «reducir movimiento», nada (no hay tele). **La espera:** la tele sale apenas se elige el destino y
  el token se mueve en paralelo con la anotación del paso; cuando lo mueve otra pantalla, el destino va con una escritura simple. Medido con clics
  (una vez cada caso; desde el clic en el destino hasta que arranca la tele en cada pantalla): el GM manda a J1 (lo mueve la pantalla del GM): antes
  GM 2,1 s · J1 3,2 s · J2 3,0 s; después GM 0,1 s · J1 1,7 s · J2 1,5 s. J2 manda a un creep (lo mueve el GM): antes GM 4,1 s · J1 5,1 s · J2 5,3 s;
  después GM 0,5 s · J1 0,5 s · J2 0,1 s, y todo terminado a los 2,7 s (antes, ~6 s). Probado en «Prueba · General» (GM de pruebas, J1, J2), con
  videos de las tres pantallas antes y después; también un usuario que mueve la cámara en el medio y «reducir movimiento». Dudas: P393. Falta
  probar: `docs/pruebas-en-el-mapa.md` (con un duelo o la Botonera abiertos, los otros teletransportes, la pantalla que mueve cerrada).

- **✅ hecho (2026-11-29) — 🌀 Ajustes del Portal cósmico** (dueño, 2026-11-24, después de probarlo él en «Claude · pruebas»). **Hecho:** (1) la trampa
  guarda el Ef.Esp de quien la puso y el mínimo de la calidad; al dispararse, el primer paso es «La fuerza de la trampa»: quien la puso tira su Ef.Esp (el GM
  por un creep o por quien no está; ✋ a mano) y, si sale menos que el mínimo, vale el mínimo; después la víctima tira contra eso. Vale para las 8 trampas
  mágicas compradas y, por la misma regla, las de las varitas y el Portal trampa de los creeps (P422). (2) Una pieza común (`vtt-hexgrid/js/144`) pinta las
  casillas que valen mientras se elige una casilla: el destino del Portal (a 5, libres), las áreas de duelo, las nubes y zonas con Rango y vista (P409),
  las trampas que se colocan, Invocar portal, el blink/Parpadeo, el Glifo, la Varita del portal, la invocación, el Acelerador, el Estandarte, el Meteoro,
  el Cebo, el Town portal, el Remolino, el dodge roll de Reflejos, el chorro de lava y el Salto. Lo que no marca, en P422. (4) Rango 5 y el texto nuevo.
  Probado con clics (cola191); lo que falta, en `docs/pruebas-en-el-mapa.md`. El detalle de antes:
  1. **La dificultad es una tirada, no un número fijo:** hoy la Res.CC de la víctima va contra el Ef.Esp de quien puso la trampa como valor fijo
     (el Mago del rayo, 20). Quien la puso también tira su Ef.Esp, y si saca menos que el mínimo de la calidad (Rara 11), vale el mínimo.
     (Revisar si las otras trampas mágicas compradas con «contra el Ef.Esp de quien la puso», P218, tienen que ir igual: preguntarle.)
  2. **Al elegir el destino, mostrar el área de casillas disponibles** (las que están a la distancia permitida y libres).
  3. ✅ (hecho el 2026-11-29, con la entrada «📺 El cartel de la trampa tapa la tele…») **La tele no se ve por los menús** (lo vio él): durante la animación, minimizar los menús y enfocar los tokens, y después volver a abrirlos
     (ver también la entrada «📺 El cartel de la trampa tapa la tele del Portal cósmico»).
  4. **Rango: máximo 5 casillas desde el punto de origen** (hoy 8). Actualizar el texto de la trampa en el catálogo.
  El escenario de prueba sigue puesto en «Claude · pruebas» (mapa «Prueba · Tormenta y Meteoro»): sacarlo cuando el dueño diga, o usarlo para probar esto.
  **Dueño (2026-11-29), al aprobarla:** punto 1 «sí» (también las otras trampas mágicas compradas que van «contra el Ef.Esp de quien la puso»);
  punto 2 «también, y eso de mostrar las casillas disponibles debería aplicar a la gran mayoría, si no todas, los efectos que tienen un área donde
  pueden ser ejecutados»; punto 4 «el rango máximo 5 está bien». Va después de la P321.

- **✅ hecho (2026-11-30) — ⏱ La cuenta en el cartel del duelo aparte del escondido** (dueño, 2026-11-29, P421): «⏱ Si no tirás, en N s se tira solo por vos».
  **Hecho:** en la pantalla de quien maneja al escondido, el cartel «🥷 Este duelo lo ves solo vos…» suma un renglón que baja cada segundo: «⏱ Si no tirás,
  en 25 s se tira solo por vos» (en los pasos siguientes, «Si no seguís, … se sigue solo»; a 0, «Se está tirando solo por vos…»). Mientras está con otro
  duelo, el botón del duelo minimizado dice «· ⏸ esperando: terminá el otro duelo» (y el cartel, si se lo ve, cuánto falta para el tope de 3 min); con
  la cuenta corriendo, el botón dice «· ⏱ 25 s». Es la misma cuenta que usa la pantalla del GM para decidir (`Duelo.ocultoQueda`, sobre `ocultoPlazo`),
  llevada con el reloj de cada pantalla (puede diferir 1–5 s). Pruebas automáticas nuevas (1329 en verde).
  **Probado con clics** en «Prueba · General» (GM y Jugador 1): la Bola de fuego de Mago · Piromante sobre la Abeja de prueba (a la vista) y Blanco J1
  (en Sigilo): con el duelo de la Abeja abierto, el botón del de Blanco J1 decía «⏸ esperando: terminá el otro duelo»; al abrirlo, «⏱ Si no tirás, en
  38 s…», y bajó de a un segundo (27, 17, … 2); a los ~41 s la pantalla del GM tiró sola la Evasión («1d6 (solo: no contestó)»). Capturas: cola192
  (01–05). Lo elegido: P423.
- **✅ hecho (2026-11-30) — 🌀 Los pulsos del portal, solo para quien ve al token; con «reducir movimiento», un destello corto (P323 decidida)** (dueño,
  2026-11-24): hoy los pulsos violeta y azul del portal le aparecen al GM aunque no vea al token que pasa (delatan que alguien lo usó y hacia dónde).
  Que se vean solo en las pantallas que ven al token (el portal en sí se sigue viendo). Con «reducir movimiento», un destello corto sin ondas.
  **Hecho:** los pulsos ya no salen del cambio del portal o de la trampa (que no dice quién pasó) sino con la tele del token que pasa (el mismo aviso
  que ya usaba la animación del televisor): cada pantalla dibuja el punto de salida solo si vería al token ahí, el de llegada solo si lo vería ahí, y el
  hilo punteado solo si lo ve en los dos (con el criterio común: Sigilo, invisible, niebla de guerra, nube, oculto por el GM). Con «reducir
  movimiento», un destello de 0,7 s sin ondas. Vale para Invocar portal, la Trampa de teleport, el Town portal, la Varita del portal (y su mayor), el
  Portal trampa de los creeps, el Glifo de teletransporte y el Portal cósmico (los dos últimos caminos de js/02 y js/19). El Parpadeo y el Intercambio
  arcano nunca tuvieron pulsos (solo la tele, que ya era así). Pruebas automáticas nuevas.
  **Probado con clics** en «Prueba · General» (GM y Jugador 1) con dos portales de Invocar portal: Blanco J1 en Sigilo pasó por uno → el GM no vio nada
  (sí el portal) y J1 vio los pulsos; a la vista → el GM vio los pulsos; con «reducir movimiento» en la pantalla del GM → el destello corto. Capturas:
  cola192 (06–08). Lo que falta con clics (las otras fuentes, salir de una nube): `docs/pruebas-en-el-mapa.md`. Lo elegido: P423.

- **✅ hecho (2026-11-30) — 🦶 Un escondido que se mueve fuera de su turno: aviso en la Mesa, sin decir dónde** (dueño, 2026-11-24): «hoy si un jugador
  escondido usa "movimiento libre", el juego lo botonea. Si un jugador mueve su token fuera de su turno, también debe aparecer un mensaje en la
  mesa. No importa que se "revele" que hay un jugador escondido, porque el GM siempre sabe que hay un jugador escondido; no debe saber dónde… a
  diferencia de los jugadores, que quizás no tienen por qué saber cuántos creeps hay hasta que se revelan». Revisar qué pasa hoy (qué dice la
  Mesa, si se ve el rastro o la casilla) y que: un personaje escondido que se mueve fuera de su turno (o con movimiento libre) deje su línea en la
  Mesa, que el GM pueda leer con el nombre, pero sin casilla, rastro ni nada que diga dónde está. Un creep escondido no avisa a los jugadores.
  **Hecho:** antes, un personaje escondido (en Sigilo, oculto) que se movía fuera de su turno no dejaba nada en la Mesa: al GM le salía solo el
  cartel «(oculto) actúa fuera de su turno» con «Entendido»; uno invisible o adentro de una nube se anunciaba como uno a la vista. Ahora deja su
  línea: el GM con el ojo apagado lee «🦶 Blanco J1 se movió fuera de su turno (escondido)» (con 🦶 Mover libre: «…, con 🦶 Mover libre (escondido)»),
  sin casilla; sus aliados (y el GM con 👁) ven la de siempre, «⏱ Blanco J1 actúa fuera de su turno: se mueve» (con Mover libre, nada, como con uno a
  la vista). Sin rastro para el GM ni «?» nuevo (el «?» que queda es el de donde se escondió, como siempre). Un creep escondido (Sigilo, oculto, tras
  la niebla, en una nube) que se mueve fuera de su turno no deja nada a los jugadores. Uno a la vista, igual que siempre. Las dos caras de la línea
  van con el mecanismo común (`oculta-pj` / `sinoculta-pj`); la cuenta pura es `NoVisto.fueraDeTurnoMover` (pruebas en `comun/pruebas.html`).
  **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General», en combate con orden: Blanco J1 en Sigilo arrastrado por el Jugador 1 fuera de
  su turno (normal y con 🦶 Mover libre), el Tanque · Escudero en Sigilo movido por el GM, y Blanco J2 a la vista fuera de turno. Dudas: P424.

- **✅ hecho (2026-11-30, decidida: queda así) — 🩺 Responder P324: «Cómo quedó el grupo» muestra al escondido al GM con el ojo apagado** (dueño, 2026-11-24:
  «anotá lo anterior en la cola»). Recomendación: dejarlo así (sirve para acomodar estados de todo el grupo y no dice dónde está).

- **✅ hecho (2026-11-30) — 👑 «Es el turno del GM» cuando los jugadores no saben de qué creep es el turno** (dueño, 2026-11-24): al iniciar el combate, es
  probable que los jugadores no vean muchos creeps en la lista de turnos (tras la niebla, u ocultos). Cuando le toca a uno que los jugadores no
  ven (sea por la niebla o porque está escondido; no tienen por qué saber cuál de los dos), el aviso de turno / la tabla tiene que decir **«Es el
  turno del GM»**. Si el creep ya está revelado en la tabla: «Es el turno de <creep>». Revisar qué muestra hoy (la tabla, el aviso de «le toca a…»,
  la Crónica) y ajustarlo.
  **Hecho (2026-11-30, P425):** una sola regla (`OrdenTurnos.turnoComo/turnoTexto`, comun/orden-turnos.js) para la Crónica, la Mesa y la tabla, en todos
  los turnos. A quien no ve al que juega: un creep que no conocen (o un token que ocultó el GM) → «Es el turno del GM»; uno que ya conocen, aunque esté
  escondido → «Es el turno de <creep>»; un personaje escondido, para el GM sin 👁 → «… de alguien escondido» (sus aliados lo ven normal). La Mesa ahora
  dice de quién es el turno en cada turno; la tabla suma arriba la fila «👑 Es el turno del GM» si el que juega no está en la lista. Probado con clics en
  «Prueba · General» (GM y Jugador 1, niebla prendida): Warrior a la vista, Rango sin conocer tras la niebla (del GM), Liviano en Sigilo ya conocido
  (con su nombre) y Blanco J2 en Sigilo (para el GM, «alguien escondido»; para J1, su nombre), dos rondas. Lo que falta: `docs/pruebas-en-el-mapa.md`.

- **✅ hecho (2026-11-30) — 👑 El GM siempre ve a los jugadores en la tabla de turnos, aunque estén escondidos** (dueño, 2026-11-24): «el GM nunca deja de
  ver los nombres de los jugadores en la tabla, porque el GM sí sabe lo que está pasando. Esconderlos de la tabla de turnos es solamente creeps
  para jugadores». O sea: un personaje (o invocación) escondido sigue apareciendo con su nombre en el orden de turnos del GM, aunque el ojo esté
  apagado; lo que el GM no sabe es **dónde** está (token, casilla, rastro). Revisar y deshacer lo que hoy lo esconde de la tabla y de los textos
  del cambio de turno para el GM (la fila del orden, «↩ Volver a…», el cartel «Es el turno de…», «Queda 1 turno sin jugar (…)», las tarjetas
  de Iniciar combate / Demorar / Pasar de ronda, P263 y lo del 2026-11-24 en «escondido y ▶ Iniciar combate…»). Preguntarle antes, con ejemplos,
  qué más del escondido puede ver el GM (p. ej. lo de su inicio de turno: estados, vida) y qué no (dónde está, a quién le pegó si no se delató).
  Con esto P325 probablemente deja de hacer falta.
  **Hecho (2026-11-30):** un solo criterio común (`NoVisto.identidadALaVista` / `marcaTurno` / `nombreEnOrden`, comun/no-visto.js): del personaje (o
  invocación) escondido el GM ve siempre quién es; dónde está, solo si lo ve. La tabla del GM lo muestra con su nombre y 🥷 (tocar la fila no lo
  selecciona ni centra la vista: avisa «sabés quién es, pero no dónde está»); «Es el turno de Blanco J1» en la Crónica y la Mesa (se fue «de alguien
  escondido»), «↩ Volver a Blanco J1», «Quedan N turnos sin jugar (Blanco J1, …)», las tarjetas de Iniciar combate / Demorar / Pasar de ronda, su
  inicio y fin de turno (veneno, regeneración, vida) y «▶ Empieza el turno de Blanco J1» con «Aplicar por él». Sigue sin ver su token, su casilla, su
  rastro, el anillo de su turno, ni el duelo o el área de un escondido. Los creeps para los jugadores, igual. P325 ✅ (el ⏬ del GM ya funciona). Dudas y
  lo que queda (una pista por zona, el robo en Sigilo): P426. Probado con clics en «Prueba · General» (GM, Jugador 1, Jugador 2); lo que falta, en
  `docs/pruebas-en-el-mapa.md`.
- **✅ resuelta (2026-11-30, por la entrada de arriba: el GM ve la fila del escondido y el ▼ funciona) — Responder P325: demorar cuando el que sigue es un escondido** (dueño, 2026-11-24: «ponela para
  revisar en la cola bien en detalle porque no la termino de entender»). Explicarla con un ejemplo paso a paso (quién juega, qué botón, qué pasa).
  Ver primero la entrada de arriba (el GM ve a los escondidos en la tabla), que quizás la resuelve sola.

- **✅ hecho (2026-11-30) — 👂 «Pasos a tu espalda» le salió al GM cuando el escondido se delató sin moverse** (visto el 2026-11-24, con el Muro
  de fuego: «Protector 4 oye pasos…»; dueño: «no lo entiendo bien, ponelo al final de la cola para investigarlo en su momento»). De paso, mirar
  por qué la Quemadura del Muro entró con 2 cargas y le sacó 2 de vida en el momento.
  **Resultado:** reproducido con clics en «Prueba · General» (GM y Jugador 1): Blanco J1 escondido detrás del Debuffer · Maldito, adentro del Muro de
  fuego del Mago · Piromante; al empezar su turno el muro le sacó 10, más que su Sigilo, se delató **sin moverse** y al GM le salió «Debuffer · Maldito
  oye pasos: Blanco J1 se acerca por la espalda». **Era un error** (js/49 tomaba como «se acerca» a cualquiera que aparecía en la espalda, aunque no
  se hubiera movido): ahora solo da pasos quien cambió de casilla. Probado de nuevo: se delató igual y al GM no le salió nada; después dio un paso y
  ahí sí «oye pasos». **La Quemadura no es un error:** «2 HP por turno» se guarda como 2 cargas (por eso «×2») y todo lo que pega por turno pega también
  al ponerse (P161): 50 → 40 (muro) → 38; al turno siguiente 38 → 36 → 26, sin doble Quemadura. Lo que queda para decidir (el escondido que descubren
  por la espalda sin moverse; si el chip debería decir «2/turno»): **P427**. Prueba automática nueva; 1347 en verde. Mapa restaurado.

- **✅ hecho (2026-12-01) — Probar: 😵 el Mareo de invocación que se va sin que la invocación juegue** (2026-11-24, ajustado por P327): con una invocación
  mareada, ✕ a la invocación en el orden (o Limpiar) → a los ~3 s se le va el mareo, con la línea en la Mesa; y con ⏭ Pasar de ronda o caída, cuando
  su turno pasa sin jugar. No se probó con clics (sí el caso normal y el de «saca más que su invocador»).
  **Probado con clics** en «Prueba · General» (GM; la Abeja de prueba entrando al orden con su tirada, como al invocarla), con el salteo automático del
  primer turno (2026-11-30) ya puesto: (1) ✕ sacarla del orden → a los pocos segundos «😵 Abeja de prueba ya no está mareada: salió del orden de
  turnos»; (2) ⏭ Pasar de ronda antes de su turno → «… terminó su primer turno» (ronda 2, sin mareo); (3) cae antes de su turno → el mareo se va con
  la caída («💀 Abeja de prueba cayó: se le fue 1 estado (Mareo de invocación)») y ▶ Siguiente la saltea. En los tres, una sola línea en la Mesa.

- **✅ hecho (2026-12-01) — Probar: ➕ Sumar al orden a mano una invocación y un personaje con «🎲 Tirar su Iniciativa», y un token oculto** (2026-11-24, P291):
  con clics se probaron el tótem y el Cofre con el número escrito y Blanco creep tirando. Falta: una invocación (sin Mareo) y un personaje con
  sobrepeso (la fila lleva el «⚖−N»), y sumar o sacar un token oculto o un creep que los jugadores no vieron (sin línea en la Mesa, solo el aviso al GM).
  *Avance (2026-11-26, con la tarea de P301 b):* probado con clics **la invocación** (la Abeja de prueba 2 del Jugador 2, sacada con la ✕ y sumada con
  «🎲 Tirar su Iniciativa»: 1d4 = 1 a la Mesa, entró en su lugar y **sin Mareo**) y **el token oculto** (Blanco J3 escondido con 🙈, sacado con la ✕ y
  sumado con 21: ni la ✕ ni el ➕ dejaron línea en la Mesa —tampoco en la del Jugador 1—, solo el aviso al GM «(Los jugadores no lo ven: no va a la
  Mesa.)», y su fila no aparece en la tabla del Jugador 1). **Falta:** un personaje con sobrepeso tirando (la fila con el «⚖−N»).
  *Lo que faltaba (2026-12-01):* **probado con clics** en «Prueba · General» (GM): Blanco J1 con 3 de sobrepeso (un objeto equipado de más), sumado con
  ➕ y «🎲 Tirar su Iniciativa» → la Mesa: «Iniciativa · Blanco J1 1d6 −3 sobrepeso = −2» y «➕ Blanco J1 entra al orden de turnos (lo sumó el GM) con
  −2…»; la fila muestra «⚖−3» y al pasar el mouse «Tiró 1 − 3 de sobrepeso = −2». Sin errores.
- **✅ hecho (2026-12-01) — Probar: 💍 el aviso del anillo antes de la oportunidad con un creep, con «Sí, atacar» y con la vigilancia** (2026-11-24, P266): con
  clics se probó solo el Jugador 1 arrastrando su token y el GM contestando «No». Falta: el GM moviendo un creep con una Apuntada o un anillo (el
  aviso en tercera persona) y el rival que contesta «Sí, atacar» (el bono tiene que quedar perdido aunque no termine de moverse). (Alejarse en la
  mira de alguien en vigilancia: probado el 2026-11-30, ver abajo.)
  **Probado con clics** en «Prueba · General» (GM y Jugador 1), en combate (ronda 2): a Rango · Tirador se le puso un rato la Ballesta de mira (Apuntada
  firme +3), pegado a Blanco J1; el GM lo arrastró dos casillas alejándose → el aviso en tercera persona «Rango · Tirador tiene Apuntada firme activa
  (+3 a PdG). Si lo movés, la pierde.» [Moverme igual] [Cancelar]; «Moverme igual» → a Jugador 1 «⚔ Rango · Tirador se aleja de Blanco J1 ¿Ataque de
  oportunidad?»; «Sí, atacar» → Rango quedó en su casilla (no terminó de moverse) y la Apuntada quedó perdida (anotado que se movió en la ronda). Sin
  errores. Lo de la vigilancia ya estaba probado (2026-11-30).

- **✅ hecho (2026-11-30) — 👁 Alejarse en la mira de alguien en vigilancia, con un bono de «quieto» activo: ¿en qué orden?**
  (dueño, 2026-11-24: «habría que revisarlo, cuál sería el orden que tiene sentido… al final de la cola, para chequear»; decidida el 2026-11-30: el
  mismo orden que la oportunidad). **Ya estaba bien, sin tocar código**: la vigilancia frena el camino recién en la primera casilla que pisa en la
  mira (nunca antes de dar un paso), así que el movimiento pasa siempre por el aviso del anillo de `confirmarRuta` (js/08) antes de que se le
  pregunte nada al vigilante; con Cancelar se descarta todo lo pendiente (`cancelarRuta`). Es la misma pieza (`quietoAvisoAntes`) que usa la
  oportunidad. **Probado con clics** en «Claude · pruebas 2», «Prueba · General», en combate (ronda 3): Blanco J1 con el Anillo de Foco Arcano,
  dentro de la mira de Rango · Tirador en Vigilancia, arrastrado dos casillas: (1) primero «Tenés Foco activo (+2 a PdG.Esp). Si te movés, lo
  perdés», el GM sin ningún cartel; Cancelar → no se movió, Foco sigue, No2 iguales, nada en la Mesa ni para el GM; (2) «Moverme igual» → se movió
  una casilla, perdió el Foco, «👁 Te movés en la mira de Rango · Tirador… esperando» y el GM vio «¿Dispara?» [Sí, disparar] [Dejarlo pasar];
  «Dejarlo pasar» → siguió hasta el final sin otro aviso. Con «Sí, disparar» no se probó (el disparo de vigilancia ya se probó solo).
  Sin preguntas nuevas.

- **✅ hecho (2026-11-30) — ▶ El «Empieza tu turno» queda abierto después de terminar el combate, y al aplicarlo igual corre un inicio de
  turno** — **Origen:** el cartel no escuchaba el orden ni el modo del mapa, y «¿sigue siendo su turno?» daba por bueno un turno sin orden de turnos;
  además, Finalizar combate volvía el paso a 0 (las marcas de turno se repetían entre combates). **Arreglo (P428):** al vaciar el orden, pasar a
  narrativo o Finalizar combate, el cartel se cierra solo («🏁 El combate ya terminó…»); si el turno ya pasó, a los 6 s, «Ese turno ya pasó»; «Aplicar»,
  «Aplicar por él» y el automático de 6 s miran en Firebase y no aplican nada; se aplica una sola vez (se «toma» el cartel); el paso ya no vuelve a 0.
  Probado con clics antes (4 → 3 turnos) y después (queda en 4). Lo que falta: `docs/pruebas-en-el-mapa.md` (P428). Entrada original: (visto el 2026-11-24 en la prueba de caídas; dueño: «investigar a fondo el origen de este posible error»): al Jugador 1 le quedó abierto el
  cartel después de que el GM vació el orden y pasó a narrativo; al tocar «Aplicar» se le aplicó igual (le bajó un turno a sus estados). Buscar el
  origen (¿el cartel no se entera de que el combate terminó / el orden se vació?), ver si pasa con otros carteles de turno (la tarjeta de la Crónica
  que queda «tirando» tras recargar, ya en la cola) y arreglarlo: que al terminar el combate se cierren solos y no apliquen nada.

- **✅ hecho (2026-12-01) — Probar: 🩸 la vida de un creep no baja de 0 con una habilidad o un Flash que cuestan vida (P292)** (2026-11-24): GM Tools ya no
  deja la vida negativa por ningún camino; no se probó con clics una habilidad ni un Flash con costo en vida (de todos modos no dejan usarlos si
  no sobra vida), ni el mapa del GM mirando a un creep que estaba guardado en negativo antes de abrir GM Tools.
  **Probado con clics** en «Prueba · General» (GM), con una habilidad de prueba al Support · Sanador que cuesta 5 de vida (💰 semi): con 12 → 7; con 5,
  el «Ejecutar» queda apagado y dice «Vida insuficiente: cuesta 5, tiene 5». **Se encontró y arregló** lo del mapa: un creep guardado con la vida en
  −7 se veía «−7 / 45» en el círculo rojo; ahora el mapa del GM lo ve en 0 y lo vuelve a guardar en 0, como GM Tools
  (`vtt-hexgrid/js/09-colocar-y-panel.js`, `actualizarEscuchasCreeps`). El Flash usa el mismo cobro (`CreepAcciones.ejecutarHab`).

- **✅ hecho (2026-11-30) — ❤ La vida de una invocación escrita a mano no baja de 0 (P329 decidida)** (dueño, 2026-11-24: «sí»): en la ficha suelta, el
  recuadro de HP de una invocación deja escribir un negativo; que quede en 0 con el mismo aviso que GM Tools.
  **Hecho:** al terminar de escribir (Enter o salir del recuadro) queda en 0 con el aviso de GM Tools, de una sola pieza común
  (`Combatiente.vidaNoBajaDe0`, que ahora usa también GM Tools). **Probado con clics** en «Claude · pruebas 2»: −5 en la Abeja de prueba (tenía 30)
  → 0 y «Abeja de prueba: tenía 30 de vida y le restaste 35: la vida no baja de 0, queda en 0»; el mapa la vio en 0. Lo elegido: P430.

- **✅ hecho (2026-11-30) — 🌀 El paso gratis del Remolino cuenta como moverse (P330 decidida)** (dueño, 2026-11-24): con Apuntada, Puntería certera o Foco
  activos, el paso de 1 casilla del Remolino antes de girar muestra el aviso «Si te movés, lo perdés» y, si sigue, lo pierde (como las otras
  habilidades que mueven, P266/P271).
  **Hecho:** al elegir la casilla del paso (después del «¿Querés ejecutarlo igual?», si salió) sale el aviso; «Moverme igual» da el paso y lo pierde;
  «Cancelar» gira desde su casilla y lo conserva. **Probado con clics** con Blanco J1 (anillo de Puntería certera, ronda 2, Hachero al lado): las dos
  respuestas. Lo elegido: P430; lo que falta ver, en `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-30) — 🐝 El cuadro del duelo dice «personaje» debajo de una invocación** (visto el 2026-11-24, probando la Abeja sobre el muro de la
  varita): en «Objetivo», debajo de «Abeja de prueba», dice «personaje». Que diga «invocación» (o «invocación de Blanco J1»).
  **Hecho:** dice «invocación de <dueño>» (Defiende, Se resiste, Objetivo y la lista «¿A quién atacás?»; `Duelo.tipoTxt`). **Probado con clics**:
  el Warrior · Hachero ataca a la Abeja de prueba → «invocación de Blanco J1», en la pantalla del GM y en la del Jugador 1.

- **✅ hecho (2026-11-30) — 😵 El Mareo de invocación se ve como estado (P332 decidida)** (dueño, 2026-11-24): que la invocación recién llegada muestre el
  iconito 😵 alrededor del token y que «Mareo de invocación» aparezca entre sus estados (ventana ◎, ficha). Sin vincularlo a las zonas.
  **Hecho:** el iconito, la ventana ◎ y la ficha lite ya lo mostraban (desde P327); faltaba la ficha suelta: una franja arriba de la tarjeta de la
  invocación con la explicación breve, mientras dure. **Probado con clics**: Blanco J1 invoca una abeja en combate → 😵 en el token, en ◎, en la
  ficha lite y en la ficha; al terminar su primer turno, «ya no está mareada» y se va de todos lados. Lo elegido: P430.

- **✅ hecho (2026-11-30) — 🔁 La línea «Empieza su turno» sale repetida en la Mesa a veces** (visto el 2026-11-25 probando la miasma, con J1 y J2;
  dueño: «anotalo para investigarlo»). Buscar de dónde sale la repetida (¿dos pantallas que la publican?, ¿una recarga?) y arreglarlo.
  **Investigado y reproducido.** Dos causas: (1) **la del 2026-11-25, ya arreglada el 2026-11-30** (al pasar P428): cuando dos pantallas tocaban
  «✔ Aplicar» a la vez (dos pestañas del mismo jugador, o el jugador y el «▶ Aplicar por él» del GM), las dos lo aplicaban y cada una publicaba su
  «Empieza su turno»; desde ese día el momento se toma en una transacción y lo aplica una sola. Simulando el código de antes salió repetida en los dos
  casos; con el de hoy, una sola. (2) **Lo que quedaba, arreglado hoy:** un doble clic en ▶ Siguiente (o el GM tocándolo justo cuando llega el
  «terminé mi turno» del jugador) pasaba el turno una sola vez pero publicaba **dos veces** «▶ Es el turno de X», el Mantenimiento de la ronda y la
  ventana «Empieza tu turno». Ahora la segunda pasada ve que el turno ya pasó y no hace nada. **Probado con clics** en «Prueba · General» (GM de
  pruebas, Jugador 1 con dos pestañas, Jugador 2), con una Varita de miasma sobre cada uno y sus tiradas resueltas: dos pestañas aplicando a la vez,
  jugador + GM a la vez, recarga a mitad del turno y jugador ausente que vuelve a los 6 s → una línea por turno (4 de 4); doble clic en ▶ Siguiente,
  tres veces → antes 2 líneas de cada cosa, ahora 1. Pruebas automáticas: 1365 en verde. La vuelta del mapa: «quedó igual».

- **✅ hecho (2026-11-30: «Rango amplificado» en `comun/pasivas.js`, mismo id; `Combatiente.pasivasAlDia` pone al día a personajes, invocaciones y creeps —con las dos, una con ×2—; los creeps esenciales; el manual) — 🔭 Una sola pasiva de +1 Rango: se saca «Largo alcance arcano»** (dueño, 2026-11-25: «resolver que exista solamente una de más
  rango y punto… sirve para todo lo que es rango: hechizos, armas de rango, etcétera»). Queda **Vista de halcón** (+1 Rango, para todo); sacar
  Largo alcance arcano de las pasivas de fábrica (`comun/pasivas.js`); los personajes, invocaciones y creeps que la tengan, pasarlos a Vista de
  halcón (sin duplicar si ya la tienen); ajustar las etiquetas de Vista de halcón (Shooter y Mago; distancia y mágico) y el texto si hace falta.
  **Y cambiarle el nombre** (dueño, 2026-11-25): **Vista de halcón pasa a llamarse «Rango amplificado»** («vista de halcón es muy referencia a algo de
  puntería»). Que los que ya la tienen guardada vean el nombre nuevo (mismo id o con su puesta al día).

- **✅ hecho (2026-11-30: `FichaEquipo.danoDe` / `promDados`; vale en la tienda, la ficha, el botín y el mapa) — ⚖ «Comparar» (tienda) no toma el daño de una varita** (dueño, 2026-11-25, con captura: Varita de granizo equipada contra Hacha de
  mano): en la fila «Daño prom.» la varita sale «—» aunque su texto dice que hace daño (1d4 + 3 a cada uno). Que cuente el daño de las varitas (y de
  lo que tenga daño en su Ejecución) y que la comparación **aclare de qué tipo es cada daño** (físico, especial, directo; y el elemento / Tipo si lo
  tiene): p. ej. «Daño prom. 5.5 (físico, Tipo 4, área)» contra «5.5 (físico, Tipo 8)». Ojo: la Varita de granizo es físico Tipo 4 según su texto.

- **✅ hecho (2026-11-25) — ✋ Los títulos de las dos ranuras de manos en el Equipo** (dueño, 2026-11-25, con captura de la ficha): hoy dicen «MANOS» y «MANOS
  (ARMAS Y ESCUDOS)», y se confunden. Que digan algo como **«MANOS (guantes / defensa)»** y **«MANOS (armas, escudos y otros)»**, en todos lados
  donde aparezcan (ficha, ventana de Equipo del mapa, ficha lite, GM Tools, el asistente de ítems).
  **Y además (dueño, 2026-11-25, con captura del Equipo):** que esa parte tenga una **división clara**: **primero lo que sostiene en las manos**,
  dividido en **«Mano 1» y «Mano 2»** (arma, escudo, varita, talismán…), y **después una sección «Equipado al cuerpo»** (cabeza, armaduras, guantes,
  piernas, pies, anillos, cinturón…). Hacerlo junto con los títulos de arriba, en la ficha y en la ventana de Equipo del mapa (y donde se repita).
  **Cómo quedó:** dicen «Manos (guantes / defensa)» y «Manos (armas, escudos y otros)» en el Equipo (la ficha y la ventana del mapa), la mochila,
  el cartel «Slot equipado», las categorías del asistente de ítems, el «Ver», la ficha lite y el Ver de un creep en GM Tools (sus armas: «Manos (armas,
  escudos y otros)»). La división quedó en la silueta (entrada de abajo): «✋ En las manos» con Mano 1 y Mano 2 a los costados, y «Equipado al cuerpo».
  Probado con clics (ficha y mapa).

- **✅ hecho (2026-11-25) (aprobado por el dueño el 2026-11-25, «avancemos así») — 🧍 El Equipo en una silueta del cuerpo**: reemplazar la lista de
  «Equipado» por una silueta simple (contorno propio, sin imágenes de terceros) con cada lugar del equipo encima: Cabeza; Armadura blanda y
  rígida en el torso; Cinturón; Piernas; Pies; Guantes y Anillos (1/2) junto a cada mano; **Mano 1 y Mano 2** como rectángulos a los costados;
  la Espalda arriba (Mochila equipada, Carcaj). Ocupado = verde con el nombre; vacío = punteado con «vacío». Con el mouse, el detalle del ítem;
  clic: Ver / Sacar. La Mochila al costado. Incluye los títulos de las manos y la división Mano 1 / Mano 2 / Equipado al cuerpo (entrada de
  arriba). Boceto aprobado: `docs/bocetos/equipo-silueta.html` y `.png`.
  **Cómo quedó** (`comun/ficha-equipo.js`, `siluetaHtml`): en 🛡 Equipo de la ficha y en la ventana de Equipo del mapa (la misma pieza; el 🎒 de la
  ficha lite abre esa), «Equipado» es la silueta, con la Mochila al costado como siempre y el peso equipado, el estado del equipo, Reparar y el
  Carcaj arriba y abajo, como antes. **Hover**: el detalle de la fila de antes (números, bonos, durabilidad, Armadura rota) y lo que hace, en corto.
  **Clic**: un menú con Ver / Editar / Sacar (los mismos botones de siempre). El lugar se pinta en rojo si lo puesto está roto y en ámbar si está
  gastado o con Armadura rota. **Dos manos**: la Mano 1 y la Mano 2 rayadas, las dos con el nombre («de dos manos: ocupa las dos» / «la misma de la
  Mano 1»). Un escudo atado al antebrazo va en un lugar propio, «💪 Antebrazo». La espalda: la mochila equipada y el carcaj (o el «Carcaj básico»
  que viene con el arco). **Arrastrar** un ítem de la mochila a su lugar lo equipa (aprieta su «Equipar»: el mismo costo y el mismo «Reemplazar o
  Comparar»); a un lugar donde no va, avisa y no hace nada. Invocaciones y creeps no usan este panel: quedan como hoy. Probado con clics en
  «Claude · pruebas 2» («Prueba · General»): Jugador 1 en la ficha y en el mapa (Sacar desde el menú, un bastón de dos manos arrastrado a la Mano 1,
  un anillo arrastrado, sacado y vuelto a poner, una capucha con «Equipar», un cuchillo arrastrado con el bastón puesto → «Slot equipado», unos
  guantes a la Cabeza → no, a Guantes → sí) y el GM en el mapa (ve la silueta y el hover; «Sacar» le dice que solo puede mirar). La vuelta: «quedó igual».

- **✅ hecho (2026-12-01) — Probar: 🧍 la silueta del Equipo con lo que no se probó con clics** (2026-11-25): un escudo atado al antebrazo (el lugar «💪
  Antebrazo»), una mochila y un carcaj de verdad equipados en la espalda, el «Carcaj básico» con un arco, una pieza rota (en rojo) y con Armadura
  rota (en ámbar), y arrastrar en combate (que cobre los No2 de equipar). Con clics se probó lo demás (ver la entrada de la silueta).
  **Probado con clics** en la ficha de Blanco J1 («Prueba · General»): el Brazal de cuero tachonado en «💪 Antebrazo», la Mochila de soldado veterano
  y el Carcaj de cuero en la espalda, el Peto de hierro roto (rojo, grietas, 💔), el Antifaz con Armadura rota (ámbar, ⚠); sin carcaj y con un arco,
  «Carcaj básico · 5 lugares»; en combate, arrastrar el Facón de la mochila a la Mano 2 cobró 1 No2 (6 → 5) y, con las dos manos ocupadas, no entra
  ni cobra. **Nuevo** (dueño, el mismo día: «debería aparecer en el diagrama del equipo la "correa" y la "vaina" de las mochilas y cinturones, cuando
  las tuvieran»): «🗡 Vaina n/N» al lado del cinturón y «🎒 Correas n/N» al lado de la mochila, solo si lo puesto las da (stats `vainas` / `correas`),
  con lo colgado ahí (`FichaEquipo.aManoReparto`: los escudos en las correas, las armas primero en las vainas) y su menú «Equipar» (en combate sin
  No2: probado, 6 → 6) / «A la mochila». `comun/ficha-equipo.js`.
- **✅ hecho (2026-11-25) — 🧍 Grietas y un iconito de «roto» en la silueta del Equipo** (dueño, 2026-11-25, con boceto aprobado en charla:
  el boceto mostraba tres recuadros sano / gastado / roto): una pieza **gastada (naranja)** lleva unas grietas finitas que
  entran solo desde los bordes y las esquinas; una **rota (roja)**, grietas que cruzan todo el recuadro de lado a lado. Dibujadas encima del recuadro,
  sin imágenes, y que se adapten al tamaño de cada lugar. Sugerencia de Claude (a confirmar con el dueño al mostrarlo): que en el roto pasen por detrás
  de las letras para que el nombre se lea. Además, **dentro del recuadro de una pieza rota, un iconito** que con el mouse encima diga el detalle: la
  durabilidad, si baja la Defensa, etc.
- **✅ hecho (2026-11-25) — 🧍 La Espalda y el Cinturón muestran lo básico cuando no hay nada especial** (dueño, 2026-11-25): al equiparse un arco o una
  ballesta se ocupa solo el **«Carcaj básico»** (así se llama hoy), y si después se pone un carcaj de verdad, va ese. Lo mismo con la mochila y el
  cinturón: sin nada especial equipado, la silueta dice **«Mochila básica · 20 ranuras»** y **«Cinturón básico · 5 ranuras»** (números dichos por el
  dueño; si las reglas o el código dicen otra cosa, preguntar antes de cambiar).
  **✅ hecho (2026-11-25), las grietas:** gastado (ámbar: le queda 1 punto o tiene Armadura rota) = grietas finitas desde los bordes y las esquinas
  y un **⚠**; roto (rojo) = grietas de lado a lado con ramas y un **💔**. Dibujadas en SVG, se estiran a cada lugar, tres dibujos por estado dados
  vuelta según el lugar (no se ven todas iguales) y pasan por detrás de las letras (el nombre lleva un halo del color del fondo). Con el mouse
  sobre el ⚠ / 💔: la durabilidad (x de y), si está ROTO (no da ningún efecto hasta repararlo), la Defensa que le baja la Armadura rota y con qué
  se repara (lo mismo que ya dice «🛠 Estado del equipo»). Probado con clics con el Jugador 1 (botas gastadas, cuchillo roto) y vuelto a como estaba.
  **✅ hecho (2026-11-25), lo básico:** el manual y el código dicen **20** ranuras de mochila y **5** de cinturón: sin nada equipado, la silueta
  dice «Mochila básica · 20 ranuras» y «Cinturón básico · 5 ranuras» (con los números que usa el juego, así que si cambian, cambian solos); con
  una mochila o un cinturón equipados, ese con sus ranuras totales. El «Carcaj básico» aparece con un arco **y con una ballesta** (dice sus
  lugares, «viene con tu arma»); con un carcaj de verdad, va ese. Los básicos van con borde fino sólido y fondo gris suave (ni punteado ni verde),
  con su explicación al pasar el mouse. Probado con clics con el Jugador 1 (arco y ballesta arrastrados a la Mano 1).

- **✅ hecho (2026-11-30) — Revisar P343: 🪤 al detonar una trampa, una invocación resiste con los números de su dueño** (dueño, 2026-11-25: «ponela al
  final de la cola para revisarla»). Ver P343 en `preguntas-abiertas.md`: la Abeja de prueba resistió el Gas adormecedor con la Res.Mt de Blanco J1 al
  dispararse la trampa (al empezar su turno, con la suya). Y el 🔍 de una nube que alcanza a todos dice «a favor de los aliados de quien la puso»
  (se entiende al revés; propuesta: «también a los aliados de quien la puso»).
- **✅ resuelto (2026-11-30, P431 A: queda como está; es la última posición vista del Sigilo) — 🙈 Revisar el «?» que ve el GM dentro de una nube con un jugador escondido** (dueño, 2026-11-25): en la captura del GM probando el
  Gas adormecedor (J2 escondido con Sigilo adentro de la nube), al GM le aparecía un hexágono con «?» dentro de la nube. Investigar qué es (¿la última
  posición conocida? ¿una marca del escondido?) y, si delata **dónde** está el escondido, sacarlo: el GM sabe que existe y quién es, no dónde.
  En la misma captura, la tabla de turnos del GM no mostraba a Blanco J2 mientras estaba escondido (eso ya está en la cola: «El GM siempre ve a los
  jugadores en la tabla de turnos»).
- **✅ hecho (2026-11-30, `FichaAcciones.invocacionDeHab`) — 🐝 Una invocación muerta se reúsa al invocarla de nuevo (P344 decidida, b)** (dueño, 2026-11-25): al volver a invocar, una copia
  muerta (vida 0) se reúsa como hoy se reúsa una dormida, y vuelve **como recién invocada de cero**: vida y No2 llenos y **sin ningún estado alterado**.
  Así no se juntan copias muertas en la ficha («… 3», «… 4»). Vale también para la invocación original que murió.
- **✅ hecho (2026-11-30, `comun/nombre-repetido.js`; y el aviso al escribir a mano un nombre repetido, dueño: «el programa te tiene que avisar») — 🐝 La copia de una invocación repite el nombre de otro token del mapa** (dueño, 2026-11-25: «me parece bien que lo pongas
  para revisar al final de la cola»): probando la habilidad que invoca, la copia de la abeja de Blanco J1 se llamó «Abeja de prueba 2», el mismo nombre
  que la abeja de Blanco J2, y en la tabla de turnos quedaron dos «Abeja de prueba 2» que no se distinguen. Propuesta: que una copia nunca repita el
  nombre de otro token del mapa.
- **✅ hecho (2026-11-25) — 🙈 P342 (c): un jugador escondido dentro de una zona, solo lo ven él y sus aliados** (dueño: «el GM ni siquiera
  vea que el jugador esté dentro de la nube»). Lo que resuelve la pantalla del escondido (la tirada para resistir la nube, la tirada de la zona, la
  chance, el daño fijo, el estado, el +1 stack del Veneno, la Crónica «… está en …» y los avisos) va marcado como las líneas del duelo oculto (P263):
  lo ven él, sus aliados y el GM solo con 👁; las líneas lo nombran. Mismo mecanismo (`vtt-hexgrid/js/130`, `zonaOcultaCon`); en `js/08`, el cartel de
  la zona, la Crónica, el Veneno, el stack y la renovación (estas tres escribían en la Mesa sin marca y con el nombre). El daño con dados de una zona
  de creep (P326) quedó igual: posible choque, P345. Pruebas: 6 nuevas (1137 en verde). Probado con clics en «Claude · pruebas 2» (Prueba · General):
  Blanco J2 en Sigilo dentro del Gas adormecedor al empezar su turno → J2 y J1 ven «Blanco J2 · Res.Mt» y la Crónica; el GM, nada (ni Mesa ni Crónica).
- **✅ hecho (2026-12-01) — Probar: 📦 un objeto sin vida tampoco lo alcanzan un área, una onda, el Salto, la Carrera ni el Choque** (2026-11-25): con clics se
  probaron el ataque, Mala sombra y el Remolino; lo demás quedó con la misma regla (prueba automática), sin clics.
  **Probado con clics** en «Prueba · General» (GM y Jugador 1): un token suelto de Jugador 1 sin vida («Barril de prueba») y Blanco J1, los dos pegados
  al Mago · Piromante, que usó la Nova arcana (prestada) → un solo duelo, contra Blanco J1; el barril no. El Salto, la Carrera y el Choque usan el mismo
  filtro (`sueltoNoAtacable`: js/105, js/55, js/78; prueba automática), sin clics.
- **✅ hecho (2026-12-01) — Probar: 📣 un refuerzo cuyo lugar ya pasó juega al final de esta ronda (P301 b)** (2026-11-26): con clics se probaron la invocación
  con su habilidad y el ➕ a mano; el refuerzo (un creep que llama refuerzos, js/31) usa el mismo camino (prueba automática), sin clics. Ver que entre al
  final con su mareo, lo pierda ahí y en la ronda siguiente juegue en su lugar.
  **Probado con clics** en «Prueba · General» (GM; el dueño: «con el refuerzo vamos a hacer lo mismo que con una invocación. llega, tira iniciativa,
  se ubica y pierde su primer turno»): el Warrior · Hachero llamó un refuerzo con el turno ya en el último de la ronda → tiró su Iniciativa (Mesa), entró al
  final de la ronda (⤵) con el Mareo. **Se encontró y arregló**: ▶ Siguiente no lo salteaba (el estado de un creep recién creado tarda unos segundos en
  llegar a la pantalla del GM); ahora quien lo hace entrar lo anota (`mareoRecien`, js/04, también para las invocaciones) y ▶ Siguiente lo saltea: «pierde
  su primer turno (Mareo de invocación): se saltea», la ronda 2 empieza con el refuerzo ya en su lugar por su número y sin mareo. **Nuevo**: como la
  invocación a su dueño, el aviso al GM «X (refuerzo) sacó N de iniciativa» (js/31).
- **✅ hecho (2026-11-30, dueño: «la primera vez que le toca su turno se lo saltea y listo»; ▶ Siguiente lo saltea como a un caído y al dueño le llega «… sacó N de iniciativa»; probado en el mapa con la Abeja de prueba) — 😵 Revisar el Mareo de invocación y probarlo en el mapa** (dueño, 2026-11-26: «pone al final de la cola el revisar mareo de
  invocación y testear en el mapa, etc.»). Revisar de punta a punta cómo funciona y probarlo con clics. Lo que dijo el dueño como ejemplo: «el Cura Plus
  no cura el mareo de invocación» — confirmar con él si es una regla (que no se cure con consumibles) o algo que vio que hoy no anda, y revisar qué
  hacen hoy el Cura Plus y los otros curadores con el mareo. Juntar con «😵 El Mareo de invocación se ve como estado (P332)» y «Probar: 😵 el Mareo de
  invocación que se va sin que la invocación juegue», que ya están en la cola.
- **✅ hecho (2026-11-26) — 🔘 Iconitos de estado: agrupar por familia de cerca y los 3 principales de lejos (P350 decidida)** (dueño, 2026-11-26):
  **de cerca (zoom normal o más):** opción B — hasta 6 estados, uno por vértice como hoy; con más, los de la misma familia se juntan en un circulito
  con numerito (💫4 = cuatro controles…), nunca más de 6 circulitos, y al pasar el mouse por un grupo se ve qué tiene; las familias se ordenan por
  importancia (lo que no deja actuar, el daño por turno, las marcas / ✋ / 🕶, las defensas y los buffs). **De lejos (mapa alejado):** opción A — solo
  los 3 más importantes y, abajo del token, una pastillita con el número de debuffs en rojo y el de buffs en verde (los que no se muestran). Bocetos:
  la evaluación del 2026-11-26 (entrada «Evaluar qué pasa cuando hay más estados que lugares…»). De paso: con tokens uno arriba del otro, la barra
  de vida queda encima de los iconitos del de abajo (visto en la evaluación).
  *Resultado:* **de cerca** (zoom 0,7 o más), hasta 6 estados van uno por vértice, en orden de llegada, como antes (un poco más grandes); con más de 6
  se juntan por familia en un circulito con el ícono del más importante y un numerito dorado (💫5). Seis familias, en este orden: lo que no deja actuar o
  controla, el daño por turno, las marcas y debilidades (con el ✋, el 🕶 y el ⚖), las defensas, los buffs y «otros»: nunca más de 6 circulitos y no se
  esconde ninguno. El globo de un grupo dice «💫 Lo que no deja actuar o controla · 5» y un renglón por estado con su efecto corto. **De lejos** (zoom
  menor a 0,7: dos toques del «−»), solo los 3 más importantes y, abajo del token, la pastilla con los que no se ven (rojo debuffs, verde buffs, gris
  los que no son ni una cosa ni la otra); su globo los lista. **De paso**: los iconitos se pintan después de todos los tokens, así que la barra de
  vida del de arriba ya no los tapa. Probado con clics en «Claude · pruebas 2» (Prueba · General): Blanco J1 con 3, el Tanque con 6, la Abeja con 9,
  el Warrior con 16 y el Debuffer escondido con 9, pegados; de cerca y de lejos, el globo de un grupo y el de la pastilla, desde el GM y desde el
  Jugador 1 (el escondido no se ve ni tiene globo). Después, la vuelta: «quedó igual». Lo que eligió Claude: **P351**. Queda: de lejos, con tokens
  pegados en diagonal, la pastilla de uno puede rozar un iconito del de al lado.
- **✅ hecho (2026-11-30, js/88: el estado derivado de las piezas sí va entre los iconitos) — 🔘 La Armadura rota de un personaje con su iconito alrededor del token (P352 decidida)** (dueño, 2026-11-26): hoy, en un
  personaje, la Armadura rota viene del equipo roto y no sale entre los iconitos (ni de cerca ni en la pastilla de lejos; solo en la ventana ◎). Que
  tenga su iconito, en la familia 🎯 marcas y debilidades, como el ⚖ del sobrepeso (que también viene del equipo).
- **⬜ en cola (para evaluar más adelante; dueño 2026-11-26: al final, se hace si toca cuando pueda prestarle atención, si no se sigue postergando) — 🗺 GM Tools avisa cuando en el mapa pasan cosas que requieren ir ahí** (dueño, 2026-11-23, sobre
  P283: «casi siempre todo esto va a suceder en el mapa. Quizás lo que debería pasar en GM Tools es que te avise que están pasando cosas en el mapa
  que requieren que vayas ahí»). Pensar qué cosas (duelos esperando al GM, momentos pendientes, zonas por tirar…) y cómo avisarlas; conversarlo antes.
  Contado al dueño (2026-11-26): ejemplos de avisos (duelo esperando al GM, turno de un creep, zona o trampa por tirar, un jugador que pide algo, un
  creep caído) y formas (cartelito con «Ir al mapa», numerito rojo, sonido opcional); recomendado dejarlo para cuando juegue sesiones reales con GM Tools.
- **✅ hecho (2026-12-01; probado desde las pantallas de J1, J2 y el GM) — ❤ Vida extra de otro: «por encima de su máximo» (P353 decidida)** (dueño, 2026-11-26): cuando se mira la Vida extra de otro
  (otro jugador, un creep, una invocación ajena), la frase dice «su máximo»; la propia sigue «tu máximo» (ventana ◎, globo del iconito y del token).
- **✅ hecho (2026-12-01: core definido, duraciones estándar, Varita de la timba —con Mala sombra y Sanguijuela de quien la usó— y el menú «+ Estado» solo con los 46 del core, con «▾ Ver todos» al pie; al buscar entran todos. En la ficha, GM Tools y el mapa: comun/buscar-estados.js) — 📋 Achicar la lista de «+ Estado» a los estados del core del juego** (dueño, 2026-11-26): «revisar los estados alterados que
  aparecen en el menú cuando uno pone más estado y filtrar los que son más redundantes, los que son un estado que se usa solamente por un ítem o un
  skill específico, y dejar solamente en ese menú de estados los que son más relevantes o representativos del core del juego, para que no sea una
  lista eterna. El resto de los estados que sigan existiendo, pero que no aparezcan en el core. Entonces, por ejemplo, la varita que te pone un estado
  al azar, que trabaje con los estados que tienen más sentido». Pasos: listar los estados de hoy (`comun/estados-presets.js` y los que suman ítems y
  skills), proponerle al dueño cuáles quedan en el «core» (con su motivo) y cuáles quedan fuera del menú (siguen existiendo y funcionando cuando un
  ítem o skill los pone); que la varita del estado al azar y lo que elija estados al azar use solo el core. Mostrárselo antes de programar.
  **Propuesta (2026-12-01, esperando al dueño):** de 122 estados, 38 en el core. *Daño o cura por turno:* Veneno, Sangrado, Quemadura, Regeneración.
  *No deja actuar o controla:* Stun, Sueño, Pajaritos, Parálisis, Confusión, Miedo, Provocado, Silencio, Ceguera, Inmovilizado, Sentado.
  *Debilidades:* Lento, Rengo, Lisiado, Escarcha, Debilitado, Cansado, Exhausto, Armadura rota, Marcado, Expuesto, Maldito.
  *Buffs:* Aguante, Acelerado, Endurecido, Hypeado, Bendecido, Afortunado, Espinas, Espejo, Vida extra, Escudo especial, Invulnerable, Inmunidad a CC.
  Fuera del menú (siguen existiendo): los de un ítem o habilidad puntual (las Armas y Escudos elementales, Óleo venenoso, Mala sombra, Toques de carga,
  Presa, Vaquita de San Antonio…) y los que el juego pone solo (Agarrado/Agarrando, Mordido/Mordiendo, Tropezado, Desequilibrado, Mareo de invocación,
  Etéreo, Sigilo, Vuela, Levitando…). La Varita del caos sortearía solo entre los del core.
- **✅ hecho (2026-11-26) — Probar: ❤ la Vida extra con Drenar vida** (dueño, 2026-11-26: verla con la habilidad de Larry). En «Claude · pruebas 2»,
  Blanco J1 (vida 50/50) con Drenar vida y Sanguijuela de prueba (se le sacaron al terminar), contra el Warrior · Hachero y el Support · Sanador,
  en duelos de verdad desde su Botonera; el GM resolvió al creep desde su pantalla. Se vio: (1) con la vida llena, todo lo drenado queda como Vida extra
  (+7, después +14); (2) **el tope del 50 %**: un tercer drenaje de 15 la dejó en +25 y no más (vida 50); (3) **la ventana ◎ dice «+25 de vida por encima
  de tu máximo» y «↳ Viene de Drenar vida.»** igual para J1, J2 y el GM; los globos del iconito y del token dicen solo «+N de vida por encima de tu
  máximo» (el origen, a propósito, va en ◎); (4) **la Sanguijuela**: pegada al Sanador, cuando se curó con «Sanar» la cura (+5) se la llevó J1 y, como
  estaba lleno, quedó como Vida extra: ◎ dice «Viene de Drenar vida y Sanguijuela.» para los tres. **Arreglado:** al sumarse a una Vida extra que ya
  había, el aviso decía «recibiste Vida extra (×undefined)»; ahora «recibiste Vida extra (+6: ahora +11)» (comun/ficha-acciones.js). **Pregunta nueva:**
  P354 (la Vida extra de la Sanguijuela no tiene tope: llegó a +30). **Ya anotado de antes** (`docs/pendientes.md`, revisión de las skills de clase,
  punto 5): Drenar vida dice «directo a la vida» pero le resta la Defensa especial del objetivo (se vio: 8 − 1 = 7). Capturas `cola130/01-*` a `17-*`.
- **✅ hecho (2026-11-26) — ❤ La Vida extra siempre con tope del 50 % (P354)** (dueño, 2026-11-26: «que la vida extra siempre tenga el tope de 50%»).
  **Un solo tope, en un solo lugar** (`comun/combatiente.js`): `VIDA_EXTRA_TOPE` (50), `topeVidaExtra(máximo)` (para abajo: con 50, +25),
  `vidaExtraEntra` (cuánto entra contando la que ya tiene), `vidaExtraTopeTxt` (el aviso «+6, pero el tope es +25 (50 % de tu máximo): quedó +25»),
  `sumarVidaExtraTope` y `vidaExtraAMano`/`vidaExtraAManoTxt` (lo escrito a mano). `agregarEstado` lo aplica solo cuando recibe `hpMax` (un creep ya lo
  pasa: es `sc`), así cubre el «+ Estado», las habilidades, los consumibles y lo recibido; `sumarVidaExtra(…, {hpMax})` también. Lo usan: el Relicario de
  sangre (la ficha y el mapa), el Anillo de la siesta (al descansar), la Sanguijuela (personaje, invocación y creep), Drenar vida (personaje y creep:
  `drenaTope` ya solo dice si da Vida extra; en el editor de la Ejecución pasó a una casilla), las habilidades y los consumibles, lo que llega por la
  cola de estados, el sobrante al curarse (avisa si ya está en el tope) y el número del chip ❤ (mapa, ficha y GM Tools). **El aviso** sale en el toast
  de cada camino y en la línea de la Mesa del creep. **Textos:** Drenar vida, la Sanguijuela (de clase, de creep y el estado), el Relicario, la Vida extra
  de la lista de estados y el manual (`07-estados.md`, «Excedente de vida»: decía «sin tope»). El cartelito del «+ Estado» → Vida extra ya no pregunta
  «¿Tiene un tope máximo?» (era solo un recordatorio, «Sin tope»): ahora dice el tope en la pregunta de cuánto. **Cuando baja el máximo:** hoy no se
  toca lo que ya tenía (P355). **Arreglado de paso:** el «+ Estado» de la ficha (personaje e invocaciones) perdía las opciones (`agregarEstadoConAviso`
  de `ficha-personaje/js/07`), así que un veneno o una regeneración no pegaban apenas se ponían (P161). **Probado con clics** en «Prueba · General»
  (J1, J2 y GM): «+ Estado» Vida extra 40 → +25 con el aviso; el chip ❤ escrito a 60 → +25; la Sanguijuela pegada al Sanador con J1 en +22: la cura
  robada (+5) lo dejó en +25 con el aviso; el Relicario de J1 con +20 y una Poción de HP (+25 con 45 de vida): +25 con el aviso «Vida extra (Relicario
  de sangre) +20, pero el tope es +25…»; el sobrante al curarse ya en el tope: «el sobrante no se carga»; ◎ igual para los tres («Viene de Sanguijuela
  y Relicario de sangre (y una parte, cargada a mano)»). Sin probar con clics: Drenar vida (la regla es la misma, en las pruebas automáticas), una
  invocación, GM Tools suelto y el Anillo de la siesta. Preguntas nuevas: P355, P356, P357. Capturas `cola131/`.
- **✅ hecho (2026-12-01) — ❤ Tope de la Vida extra: recortar al bajar el máximo y el GM puede pasarlo a mano (P355 y P356 decididas)** (dueño, 2026-11-26,
  «como sugerís»): (1) si baja la vida máxima, la Vida extra que quede por encima del tope nuevo (50 % del máximo) se recorta sola, con un aviso;
  (2) el GM puede pasar el tope a mano (por ejemplo para un jefe), con un aviso que lo diga; los jugadores no. (P357: los escudos de los anillos
  siguen fuera del tope, sin cambios.) Regla común en `comun/combatiente.js` (commit e1bd62dc).
  **Hecho:** (1) `Combatiente.recortarVidaExtra` (desde la última, salvo la que el GM dejó pasar, `pasaTope`): el personaje y sus invocaciones al guardar
  (FichaCalculo.vidaEstadosAlDia, que ahora corre también cuando cambian el equipo o los atributos), los creeps en CreepCalculo.vidaAlDia; el aviso en un
  cartelito y en la Mesa («❤ Blanco J1: bajó la vida máxima y la Vida extra pasaba el tope (+15…): de +25 quedó en +15»). (2) Al escribirla a mano por
  encima del tope, al GM (mapa y GM Tools) se le pregunta «Dejar +40» / «Aplicar el tope (+15)»; si la deja, queda marcada y no se recorta sola (bajarla
  a mano se puede); los jugadores siguen con el recorte. Probado con clics (mapa: Blanco J1 con +25, −4 Con → +15; el GM escribe +40 → la pregunta →
  queda +40; GM Tools: un creep, +99 → «Dejar» → 99).
  Y al jugador el aviso le agrega (dueño: «vos no podés subir más del 50 % de tu máximo, pedile al GM, que sí puede»): «No podés pasar del 50 % de tu
  máximo: si hace falta, pedíselo al GM, que sí puede» (mapa y ficha). Probado con clics (Jugador 1, +40 → +25 con el aviso).
- **✅ hecho (2026-11-27) — P358: «✕ Limpiar filtros» de las pasivas deja todo como al abrir** (dueño, 2026-11-27, la recomendación). En «+ Pasiva»
  (la ventana de la Biblioteca: personaje, invocación y creep) y en el paso «Pasivas» del asistente de personaje nuevo, «✕ Limpiar filtros» desmarca
  los botoncitos, vuelve a tildar «sumar las de 🌐 Cualquiera» y vacía el buscador. El botón aparece también si solo se destildó «sumar…» o solo se
  escribió algo en el buscador. **El rol que venía marcado (un creep, la clase del asistente) también se va**: «Limpiar» es limpiar (si volviera a
  marcar el rol, el botón no haría nada a la vista cuando lo único marcado es ese rol); el rol se vuelve a marcar con un clic. `FiltroPasivas.clic`
  devuelve `'limpiar'` y `hayAlgo` (comun/pasivas.js); la Biblioteca y el asistente vacían su buscador. **Probado con clics** (GM, «+ Pasiva» del
  Tanque · Escudero; Jugador 1, el asistente). Nota: los siete creeps del mapa «Prueba · General» no guardan de qué entrada de la biblioteca salieron,
  así que su «+ Pasiva» abre sin rol marcado (no es un error del código: un Escudero agregado desde el pool esencial sí lo trae). Capturas
  `cola133/01` a `03` y `14`. Pruebas automáticas: 4 nuevas (1167 en verde). `restaurar.js`: «quedó igual».
- **✅ hecho (2026-11-27) — 🔮 Simular el fin del combate eligiendo qué creeps quedan vivos o muertos**
  (dueño, 2026-11-27): «en el simulador del final del combate uno puede poner que los creeps que siguen vivos estén muertos, entonces para saber
  cuánto ganan de experiencia y qué equipos le quedan con los creeps muertos. Entonces al poner simulación uno debe elegir cada uno de los creeps
  presentes y poder poner si están vivos o muertos». En 🔮 Simular (`comun/combate-fin.js`): una lista con cada creep presente y un interruptor
  vivo / muerto (arranca como están de verdad), y la experiencia y el botín se recalculan con esa elección; no se guarda nada (es simulación).
  **Hecho:** en 🔮 Simular, arriba de los pasos, el recuadro «☠ Quién cae» con cada creep presente (los del mapa publicado, también los ocultos —
  dice «🙈 oculto»— y los que se fueron por un Town portal) y su casilla: tildada = cae, destildada = sigue (cuenta como «Escapó», con su 20 % de XP
  si está tildado contar a los que escaparon). Arranca como está cada uno de verdad («de verdad sigue en pie / cayó / escapó por un portal»); lo
  cambiado se ve con un borde punteado. Al cambiar una casilla se recalcula todo al momento con la cuenta de siempre (`generar`): la XP de cada creep
  y por jugador, el oro, el equipo, los consumibles y los despojos, en los cinco pasos y en el renglón «Con esto: … XP · … DDE · … ítems en el botín».
  Botones «☠ Todos caen» y «↺ Como están». El oro (±20 %) y el consumible al azar de un creep que se marca como caído salen de una tirada de muestra,
  fija mientras dure la simulación: la lista dice que son un **estimado** (P359). Nada se guarda (`rep.simCae`, en memoria; en GM Tools se vacía al
  reabrir); «▶ Pasar a Avanzar» lo descarta y en Avanzar cuentan los creeps como están. Mapa y GM Tools. **Probado con clics** (GM, «Prueba · General»
  en combate, los siete creeps): al marcar el Hachero y el Tirador la cuenta pasó de 49 XP / 0 DDE / 0 ítems a 105 XP / 28 DDE / 8 ítems; al cerrar,
  la vida de los siete creeps, el combate, el botín y las recompensas quedaron igual; al reabrir arrancó como están; Avanzar, sin la lista, igual que
  antes (mirado sin publicar). Capturas `cola135/04`, `05`, `06`, `09`, `13`, `15` y `16`. Pruebas automáticas: 1 nueva (1168 en verde).
  `restaurar.js`: «quedó igual».
- **✅ hecho (2026-12-01) — ✎ Ítem custom con un consumible: que no hable de creeps ni del catálogo** (2026-11-27, visto al probar el consumible con tirada):
  en GM Tools, «✎ Ítem custom» con la categoría Consumible igual muestra «Equipar a: (un creep)», «Si no lo equipás a nadie, igual lo podés publicar en
  el catálogo», el Tier («solo importa si lo publicás en el catálogo») y el botón dice «Crear y equipar», aunque un consumible propio no se equipa a
  un creep ni va al catálogo (P317): ahora pasa a 🤝 Dar a un jugador. Propuesta: con un consumible, esconder «Equipar a» y el Tier, y que el botón
  diga «Crear y dar a un jugador». Captura `cola134/13-GM-item-custom-consumible.png`.
  **Hecho:** con un consumible, «✎ Ítem custom» de GM Tools esconde «Equipar a» y el Tier (en su paso y en el resumen) y el botón dice «Crear y dar a
  un jugador» (`destinos.sinConsumible`, `tiersSinConsumible`, `textoConsumible` en comun/asistente-item.js; comun/paso-a-paso.js acepta el texto del
  botón como función). Probado con clics (GM: un consumible → «Crear y dar a un jugador», sin Equipar a ni Tier ni ⬆ Subir; un arma, como siempre).
- **✅ hecho (2026-12-01) — 🩸 Corregir «Transfusión sanguínea»: no deja pasar vida de una invocación aliada a un personaje aliado** (dueño, 2026-11-27:
  «corregir tranfusion sanguinea: no permitió pasar hp de una invocación aliado a un pj aliado»). Reproducirlo con clics (una invocación aliada como
  origen y un personaje aliado como destino), ver por qué no la ofrece o no la deja, y arreglarlo.
  **Hecho:** el mapa rechazaba a propósito a las invocaciones («entre invocaciones va a mano») y la ficha no sabía aplicarle una Transfusión a una
  invocación. Ahora se elige una invocación aliada como quien da o quien recibe (su vida, del resumen de su dueño; vtt-hexgrid/js/45) y el aviso lo
  aplica `Recibidos.estado` (da sin bajar de 1; recibe sin pasar su máximo, a una caída no la levanta, la Sanguijuela se la lleva). Texto de la
  habilidad al día. Probado con clics (Jugador 1: la Abeja de prueba le pasa 3 a Blanco J1: Abeja 30 → 27, J1 44 → 47; tarda unos segundos).
- **✅ hecho (2026-12-02) (en dos pasos, dueño 2026-11-27: «primero habría que unificar los recuadros y recién después auditar las habilidades») — 🧹 Descripciones sintéticas con el detalle aparte, y sin las notas de desarrollo «(fecha, dueño: …)»** — **Paso 1: ✅ hecho (2026-11-27)** — un solo cuadro de detalle (P361): el «📋 Detalle» junta, en este orden, las reglas escritas (`reglas`) y lo técnico (las notas ⚙/✋ que hayan quedado pegadas a la descripción —se separan solas al mostrarla, sin reescribir los datos—, el «📜 Adaptada del borrador de clases» y el aviso de auditar); se fue el recuadro «Detalles técnicos» de las habilidades y las pasivas. Las habilidades de creep armadas de fábrica ya no llevan la línea «⚙ Automatizado… ✋ A mano…» en la descripción: va al detalle. Al lado del duelo, solo la descripción. Igual en el Ver (ficha, Botonera del mapa, Acciones y GM Tools), las tarjetas de las listas (plegado), el globo de «Ejecutar», las bibliotecas y los editores (un solo campo de detalle; abrir y guardar sin tocar el texto lo deja como estaba). Una pieza común: `ItemCorto.detalleHtml` / `detalleLista` / `descripcion` / `separarParaEditar` / `detalleAlGuardar` / `verHabHtml`. De paso, una ⚙ o ✋ en medio de una frase («con el ⚙ del token», «o ✋ eligiéndolo») ya no corta la descripción. Pruebas: 1173. Probado con clics en «Prueba · General» (capturas en el scratchpad, cola138). Dudas: P362. **Paso 2 (sigue en cola):** reescribir las ~200 descripciones con el criterio de `memoria-claude.md` (qué hace / el detalle; **la primera frase, el efecto puntual**, dueño 2026-11-30; y sin las notas «Auditada…» / «📜 Adaptada del borrador…» en el Detalle). (sumado 2026-11-27: el dueño
  pide además descripciones bien sintéticas, con las minucias en un cuadro de detalle aparte; el Contraataque es el primero, hecho como modelo) (dueño, 2026-11-27: «hay muchas notas y
  aclaraciones tipo "fecha,dueño:" todo eso no debe llegar al jugador»). Revisar las descripciones visibles (`detalle`, `descripcion`, `efectoDetalle`,
  `original`…) de `comun/skills-clase.js`, `skills-creep-base.js`, `pasivas.js`, `estados-presets.js`, `catalogo.js`, `creeps-base.js`, `trampas-base.js`,
  `armas-naturales-base.js` y lo que se arme con textos en el código (carteles, «Ver detalle», el manual), y mover esas notas a un comentario o a `docs/`
  sin cambiar ninguna regla. Revisar si las copias guardadas (habilidades de clase, ítems) se ponen al día solas. Nueva regla en `docs/memoria-claude.md`.
  **Cuántas habría** (contado el 2026-11-27, con el criterio «la descripción sin las notas ⚙/✋ pasa de unos 250 caracteres»): 57 de las 77
  habilidades de clase auditadas, la del pool custom, 136 de las 177 habilidades de creep auditadas y 7 de las 47 pasivas (unas 200 en total). El
  campo y el cuadro ya existen (`reglas`, «📋 Detalle»): la limpieza es mover texto, como en el Contraataque.
  **Paso 2, avance (2026-12-01):** (a) sin notas de desarrollo en las descripciones (22: fechas, «dueño», «Auditada…», historial «⚖…»); las dudas para la
  mesa que estaban ahí, a la P437. (b) Estilo aprobado por el dueño («me gusta el estilo», con la muestra del Warrior): descripción de una o dos
  oraciones con el costo, y el resto en `reglas` (el «📋 Detalle»), un renglón por cosa, lo ⚙/✋ al final. **Hechas las 51 habilidades de clase
  auditadas** (quedan Telekinesis y Punto débil, sin auditar: van cuando se auditen). Las copias en las fichas se ponen al día solas
  (`migrarHabsDeClase`). **Falta:** las de creep (unas 136) y las pasivas largas (7).
  **Cerrada (2026-12-02):** las de creep (175 + la Nube tóxica) y las 8 pasivas largas (Vuela, Percepción aumentada, Perforante, Ojo de carancho, Sed de
  batalla, Manos de curandero y las dos Maestrías), con `reglas` y la puesta al día de las copias (`PASIVAS_SINTESIS` en comun/pasivas.js →
  Combatiente.pasivasAlDia; corre donde está el catálogo: la ficha y GM Tools).
- **✅ hecho (2026-12-02) — ⚔ Las invocaciones no contraatacan nunca** (2026-11-27, Claude, al programar «Contraataque solo cuerpo a cuerpo»).
  *Resultado:* comun/inv-duelo.js suma los ganchos que tenía el creep: la habilidad Contraataque (`contraEsquiva`: el duelo lo ofrece en la defensa y
  pregunta «¿Contraataca?»; se paga con el cooldown como un Flash en turno ajeno), la pasiva Devolver gentileza (`contraPasiva`) y `armaContra` solo con
  un arma cuerpo a cuerpo (la de la mano o la otra). La ficha suelta también los reparte (ficha-personaje/js/11). El cartel dice el costo de una invocación.
  **De paso:** el Contraataque de un creep con cooldown cobraba el cooldown al doble; la regla del Flash en turno ajeno es un 50 % más (mínimo +1:
  Combatiente.costoFlash), y así quedó (el SP sigue al doble). Probado con clics: la Abeja de prueba (con Contraataque) esquiva al Warrior, le preguntan
  «¿Contraatacás?», se abre el duelo con ella atacando (+2) y su Contraataque queda con cooldown 3 (2 + 1).
  Antes: El duelo de una
  invocación (`comun/inv-duelo.js`) no tiene el gancho `armaContra` (ni `contraPasiva`), así que una invocación con la pasiva Devolver gentileza o con
  la habilidad Contraataque nunca recibe la pregunta «¿Contraataca?» (las reglas de combate son iguales para personajes, creeps e invocaciones). Ver si
  hace falta y, si sí, sumarle los ganchos como `comun/creep-duelo.js` (con `Combatiente.contraArmaDe`, que ya sirve para invocaciones).
- **✅ hecho (2026-11-27) — ⚔ Contraataque solo con armas cuerpo a cuerpo y descripción prolija** (dueño: «Contraataque debería ser posible sólo con
  armas cuerpo a cuerpo. También me gustaría que emprolijaras un poco la descripción»; y sobre el ataque recibido: «solo cuerpo a cuerpo también»).
  El contraataque se ofrece solo si **el ataque recibido fue cuerpo a cuerpo** y quien contraataca tiene **un arma cuerpo a cuerpo** (no de rango, ni
  varita, ni orbe; un báculo sí; con las manos vacías, a puño); si tiene una cuerpo a cuerpo en la otra mano, contraataca con esa (un creep la pone en
  la mano al contraatacar). Vale para la habilidad Contraataque y para la pasiva **Devolver gentileza** (comparten `armaContra` y el cuadro del
  duelo), en personajes y creeps. La regla vive en `Combatiente.sirveParaContra` / `ataqueCuerpoACuerpo` / `motivoSinContra` / `contraArmaDe`; la usan
  `comun/duelo.js` (alcance, la pregunta, el cobro), `ficha-duelo.js` y `creep-duelo.js` (qué arma, el aviso «⚔ Contraataque: ahora no (…)» en
  «Elegí cómo te defendés»). En el cuadro: «⚔ Blanco J1 no puede contraatacar: …». Descripción nueva de Contraataque (de clase y de creep) y de Devolver
  gentileza, sin fechas ni citas. Las copias guardadas en las fichas se ponen al día solas (`FichaGuardado.migrarHabsDeClase`, salvo una copia editada a
  mano). Manual (06-combate, «Contraataque») al día. Pruebas: 1170 (dos nuevas). Probado en el mapa «Prueba · General» con el Warrior · Hachero contra
  Blanco J1 (con el Cuchillo: ofrece; con el Arco corto y con la Varita arcana: no) y el Rango · Tirador disparándole (con el Cuchillo: no). Duda
  nueva: P360 (el Parry a distancia del Shooter promete contraatacar con el arma de rango).
- **✅ hecho (2026-11-27) — 📋 El detalle aparte en las habilidades, con el Contraataque como modelo** (dueño: «la descripción de la habilidad sea
  bien sintética y clara… los detalles mecánicos y de reglas y excepciones que estén en un cuadro aparte»). Campo nuevo **`reglas`** (texto, un
  renglón por cosa) en las habilidades de personaje, de invocación y de creep, y en las pasivas. Se ve en un cuadro aparte, **«📋 Detalle»** (fondo
  azulado, renglones con viñeta): abierto en el «Ver» (ficha, invocación, creep, también desde la Botonera del mapa y las Acciones), plegado en las
  listas (tarjeta de la habilidad en la ficha, tarjeta de la invocación, «+ Habilidad → de clase», la biblioteca de habilidades de creep y de pasivas,
  la tarjeta de la habilidad del creep en GM Tools) y en el globo del botón «Ejecutar» de las tres botoneras (debajo de «Qué hace»). Se escribe en el
  paso «Qué es» de los editores (habilidad de personaje, de invocación, de creep, pasiva) y en `datos/auditoria-skills.html`; el resumen del editor lo
  muestra. Viaja al guardar y al subir (`Plantillas.HAB`, `Plantillas.pasiva`; la de creep va entera) y en la puesta al día de las copias de clase
  (`habClaseId`: va con el resto de la habilidad). Pieza común: `ItemCorto.reglasLista` / `reglasHtml(h, {plegable})`; `TipEjecutar.attrs(nombre,
  detalle, reglas)`. **Contraataque** (de clase y de creep) y **Devolver gentileza**: descripción corta y lo demás en el detalle, sin cambiar ninguna
  regla; se sacó «Sin esta habilidad, solo se contraataca con la pasiva…» y Devolver gentileza ya no nombra a la habilidad. La ficha lite no muestra
  habilidades (ver «Ficha lite: un botón para ver las habilidades»). Pruebas: 1171 (una nueva). Probado con clics en «Prueba · General» (Blanco J1 con
  el Contraataque: catálogo, tarjeta, Ver, editor, globo y Ver de la Botonera del mapa; el Contraataque de creep en GM Tools: biblioteca, globo de las
  Acciones, Ver y editor; Devolver gentileza en «+ Pasiva»). Capturas en `cola137/`. `restaurar.js`: «quedó igual». Duda nueva: P361.
- **✅ hecho (2026-12-02) — 📋 Las copias viejas de Devolver gentileza y del Contraataque de creep siguen con el texto largo** (2026-11-27, Claude). *Resultado:* entraron a las puestas al día que se armaron con las descripciones cortas (`PASIVAS_SINTESIS` y la `SINTESIS` de las habilidades de creep, con los comienzos de sus textos viejos): la copia sin tocar toma la descripción corta y el 📋 Detalle; la editada a mano queda. De paso, el detalle del Contraataque dice el costo de Flash bien («con turnos de espera, un 50 % más»). Probado con copias viejas de las dos. Las habilidades
  de clase se ponen al día solas (`habClaseId`), pero una pasiva ya comprada y una habilidad de creep ya puesta en un creep guardado no: muestran la
  descripción de antes, sin el 📋 Detalle, hasta que se vuelvan a agregar. Ver si conviene ponerlas al día solas (por `poolId` / por nombre), como las
  de clase, respetando las editadas a mano.
- **✅ hecho (2026-12-02) — 🪤 Rearmar una trampa disparada (el ⚙ de la trampa hoy no hace nada)** *Resultado:* el ⚙ sí abría el editor, y adentro
  había un «Rearmar» chiquito que solo cambiaba la vista previa (quedaba rearmada recién al tocar Guardar): parecía que no hacía nada. Ahora, en una
  trampa disparada, el editor arranca con «🔁 Rearmar la trampa» (solo el GM o su dueño), que la deja armada y oculta y lo guarda en el momento
  (`trampaRearmar`, js/07); si alguien la había descubierto, ocultarla del todo es del GM (las reglas de Firestore). Probado con clics: Blanco J1
  rearma su trampa; el GM deja de verla y su compañero J2 la sigue viendo (es de su bando).
  **Y desde el mapa (dueño, 2026-12-02: «al seleccionarlo, desde ahí se despliegue ya un botón redondo para rearmarlo»):** al seleccionar una trampa
  disparada, un cuarto botón redondo 🔁 (naranja, opuesto al ⚙) la rearma directo (`elementoRearmarMundo`, js/07; js/05 lo dibuja, js/06 el clic).
  Probado con clics: Blanco J1 la selecciona, toca 🔁 y queda armada (el GM deja de verla).
  Antes: (dueño, 2026-11-27, con captura de una trampa ya disparada
  en el mapa, con su engranaje): «el engranaje no hace nada. Me gustaría poder rearmar una trampa. Al rearmarla se vuelve a ocultar. Lo puede hacer el GM
  o el jugador propietario de la trampa». Que el ⚙ de una trampa disparada ofrezca «🔁 Rearmar»: vuelve a quedar armada y oculta (como al colocarla),
  solo para el GM o el dueño de la trampa; revisar por qué hoy el ⚙ no responde.
- **✅ hecho (2026-12-02) — 🃏 Las WildCard (WC): elegir entre la WC y la Moneda, prenderla y apagarla desde su botón, y que el GM pueda sumar una**
  *Avance:* (1) ✅ ya estaba: con las dos, la fila del duelo, el «↩ deshacer» del último duelo y el botón 🪙 preguntan «¿Con qué volvés a tirar…?».
  (2) ✅ el botón 🃏 queda siempre a la vista de un jugador con personaje: encendido con wildcards (al tocarlo: «Usar una en una tirada» o «💤 Apagar
  una») y apagado, gris, sin (al tocarlo: «¿Reactivar una?»); se guarda en `meta.wildcards` y queda en la Mesa (js/02 `wildcardMenu`, comun/flotantes.js
  `apagado`). Probado con clics desde Blanco J1. **Cambio del dueño (2026-12-02):** encendida, el jugador solo la usa; apagada, se la PIDE al GM: le llega
  un 🕊️ mensaje y en su mapa un cartel «Sí / No» (momento `wc-pedido`, js/02 `wcPedidoMomento`); al contestar, al jugador le llega un 🕊️ con la respuesta.
  (3) ✅ el GM suma o resta desde el ⋯ del token de un personaje (🃏, js/10 → js/02 `wildcardGmAbrir`), sin límite (P442 ✅: lo define el GM; la recarga
  del descanso sigue igual). Probado con clics (GM + J1): pedido → cartel → Sí → J1 con 1; el GM le suma otra → 2. (dueño,
  2026-11-27, con capturas de los botones de arriba del mapa: la 🃏 y el 😇): (1) «en el caso de "Re-roll WC-Moneda", si el usuario tiene las dos opciones,
  el juego te da a elegir cuál querés usar»; (2) «las WC me gustaría poder activarlas y desactivarlas desde este mismo botón. Cuando no tenés WC el botón
  no desaparece sino que queda apagado, y al tocarlo te ofrece reactivarlo»; (3) «si el GM selecciona un token de jugador, en el menú circular de los ⋯,
  ahí le debe aparecer la opción de sumarle una WC». **Recordatorio: preguntarle al dueño si las WC se acumulan** (tener más de una) antes de programar (3).
  Ver cómo se guarda hoy la WC / la Moneda Re-Roll (`comun/CLAUDE.md`, Re-roll) y el botón 🃏 del mapa.
- **✅ 💍 El anillo de impulso suma a la tirada del duelo, como la Polilla (P365 6, dueño 2026-11-27: «sí, sumar a la tirada»)** (hecho 2026-12-02):
  en un duelo, los cuatro anillos (Fuerza del Toro, Manos Ligeras, Clarividencia, Piel de Roble) aparecen en la fila «⚡ Entre tiradas» («+2 a tu
  PdG (3)»): el duelo se pausa (`impulso`), se suma a la tirada, se vuelve a resolver y quien lo usa pierde los empates; se gasta. El botón flotante
  también suma primero a un duelo reciente y, si no hay, a la última línea de la Mesa como antes. Si la tirada no es del atributo del anillo (el PdG
  sale de la Destreza; la Fuerza del golpe y el Bloqueo, de la Fuerza; la Evasión, de la Agilidad; lo de una habilidad, por lo que dice), pregunta
  antes (lo decide la mesa). vtt-hexgrid/js/25 (`impulsoEnDuelo`), js/137, comun/duelo.js (`PAUSA_TIPOS.impulso`). Probado con clics: Blanco J1 con
  Manos Ligeras pega 3 contra 2 → 5 (el aviso «usó el Anillo de Manos Ligeras en su PdG: 3 → queda 5»), y perdiendo 3 contra 5 → 5 a 5: gana el
  Warrior por el empate. El botón se va de la fila apenas se usa.
  **Ajustes del dueño (2026-12-02):** (1) «quiero que sea +4, si es solo una vez por combate»: el catálogo pasa a +4 y las copias de fábrica con el +2
  viejo que ya tienen personajes o creeps pasan solas a +4 al empezar el próximo combate (`impulsoAlDia`; un número cambiado a mano queda). (2) «que el
  botón solo aparezca cuando la tirada viene al caso»: en la fila, solo el anillo del atributo de esa tirada (en PdG contra Evasión, el de Constitución no
  sale); con varios anillos se miran todos. (3) El hover del botón dice de dónde viene: «💍 Del Anillo de Manos Ligeras: una vez por combate, +4 a una
  tirada de Destreza…» (también el botón flotante). Probado con clics: Blanco J1 con Piel de Roble y Manos Ligeras viejos (+2) → los dos a +4 (estado e
  ítem); en el duelo solo aparece Manos Ligeras, PdG 2 → 6 contra 4, Piel de Roble queda sin usar.
- **✅ 😈 Enyetar / Moneda: lo que decidió el dueño en la P368 (2026-11-27; hecho 2026-12-02)**: (1) «sí, se puede deshacer mientras están tirando los
  efectos»: las tiradas de un duelo que ya aplicó el daño y está tirando los efectos también aparecen (con «↩», deshaciendo). (2) «la tirada de elemento
  y del Orbe salvaje también»: el 🔥 1d6 de elemento del arma y el d6 del Orbe salvaje entran en la lista como tiradas aparte. (3) «la moneda de reroll lo
  que hace es modificar una tirada, reemplaza una tirada por otra. Entonces, cualquier tirada puede ser reemplazada por otra»: la Moneda / WC llega a
  cualquier tirada, también al daño ya tirado de un duelo en curso. (4) y (5) de la P368: quedan como están (dueño, 2026-11-27).
  **Hecho (2026-12-02):** (1) `Duelo.deshacible`: un duelo con el daño (o algún efecto) aplicado que está tirando los efectos cuenta como «el último
  duelo terminado» para deshacer (Enyetar, Golpe de suerte, la moneda/WC con «↩»). (2) El 🔥 daño de elemento (`magico`) y el 🔮 d6 del Orbe salvaje
  (`salvaje`) son tiradas aparte del atacante (`CAMPOS_LADO`): se pueden enyetar, darles Golpe de suerte o reemplazar con la moneda/WC (el del Orbe
  recalcula el ×2/×3 o que le entre a quien atacó; el de elemento vuelve a esperar su botón, y el Orbe con él). (3) La moneda/WC llega también al daño
  ya tirado y sin aplicar de un duelo en curso (`puedeReabrir` con 'dano'). De paso: la página que cobra la moneda volvía a leer el duelo antes de que
  le llegara la pausa recién puesta y decía «Esa tirada ya no se puede repetir»; ahora lo relee del servidor. Probado con clics: WC sobre el daño (11 →
  8), sobre el daño de fuego y sobre el d6 del Orbe (1 → 4); Enyetar sobre el fuego (queda el peor) y Golpe de suerte sobre el d6 (queda el mejor);
  mientras falta tirar el Sangrado, WC sobre el PdG con «↩»: al Warrior le vuelve la vida (25 → 35) y el duelo vuelve al PdG.
- **✅ 🧪 Probar con clics: la Moneda desde la fila del cuadro y con la WildCard** (2026-12-02, con las dos: sale «¿Con qué volvés a tirar tu daño?» con 🃏 WildCard y 🪙 Moneda Re-Roll; eligió la Moneda, salió impar y se rompió, la WildCard quedó y el daño se volvió a tirar, 10 → 11) (Enyetar C, 2026-11-27; ✅ 2026-12-02 con la WildCard sola: «↩ Re-roll (WC-Moneda) y deshacer» desde la fila, ver P368; falta con las dos a la vez, el «¿Con qué volvés a tirar?»): «↩ Re-roll (WC-Moneda) y deshacer»
  desde la fila «⚡ Entre tiradas», y con las dos (Moneda y WildCard) para ver el «¿Con qué volvés a tirar?». Ver `docs/pruebas-en-el-mapa.md`.
- **✅ 🧪 Probar con clics: el Golpe de suerte sobre un daño propio sin aplicar y sobre una tirada de habilidad** (Enyetar C, 2026-11-27; probado 2026-12-02: desde la fila, «¿Es el turno de…?» → 2 SP; el daño del cuchillo (10, se quedó con el mejor), el daño del Rayo Mágico (6 → 8) y el PdG.Esp del Rayo que había errado (2 contra 4 → 6: pegó).
- **✅ hecho (2026-12-03) — 🧪 Probar con clics: Enyetar el daño de una habilidad** (2026-12-03: probado con clics el de la Ballesta de primer tiro del Rango · Tirador, desde la lista 🐈‍⬛ de Blanco J1 contra el creep; el dado de más del primer disparo no se repetía → P446 (a), arreglado y vuelto a probar: 21 → 6) (Enyetar C, 2026-11-27; ✅ 2026-12-02 el del Rayo Mágico, llamándolo directo: repitió el 1d4 y se quedó con el peor, con su 🐈; falta el arco con el «+1 dado» y desde la lista de un jugador con Enyetar contra un creep): un Rayo mágico, y el de un arco con el «+1 dado» del
  primer disparo.
- **✅ 🧪 Probar con clics: una tirada con «÷2» repetida en el mapa** (Enyetar C, 2026-11-27): Pajaritos, Lisiado… (en las pruebas
  automáticas ya está). Probado 2026-12-02: Blanco J1 con Pajaritos, PdG «1d6 ÷2» (6 → 3); Golpe de suerte desde la fila (2 SP): el dado nuevo salió 3 y
  quedó 1 con la mitad («3 y 1 → queda 3», la mejor).
- **✅ 💥 Shockwave de la lista de clase muestra el texto viejo** (visto por Claude, 2026-11-27, al probar el Estandarte): al agregarlo a
  una ficha desde «+ Habilidad → De clase» sale «(Sin auditar) SP 4. Onda expansiva…» en vez de la descripción auditada. Revisar de dónde sale.
  **Encontrado (2026-12-02):** no es el código: en la Biblioteca de Firebase (`biblioteca_skills`) hay una corrección subida del Shockwave (versión 3,
  del 2026-09-30, sin auditar) que **reemplaza** a la de fábrica (`reemplaza: base-tanque-shockwave`) con el texto viejo («(Sin auditar) SP 4. Onda
  expansiva…», 4 SP / 8 en turno ajeno, radio 1, Pajaritos 2 turnos). La lista de «De clase» muestra la subida en lugar de la de fábrica. **Espera la
  decisión del dueño:** borrarla (o retirarla) para que vuelva la auditada, o dejarla. **✅ Decidido (dueño, 2026-12-02: «hagamos lo que vos me recomendás»):**
  borrada de la Biblioteca (con un respaldo fuera del repo); la lista vuelve a mostrar la de fábrica, auditada. Las copias que ya tienen los personajes no
  cambian.
- **✅ 🧪 Probar con clics: el relojito ⏳ con orden de turnos** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»): una zona que cuenta los turnos de quien la puso (baja al empezar su turno) y el ⏭ Pasar de ronda. **Probado 2026-12-02 y arreglado:** el mapa no copiaba `relojModo` /
  `relojDe` al leer los elementos (js/07), así que lo que ponía un jugador (o el GM eligiendo «al empezar el turno de…») contaba por ronda aunque se
  guardaba bien. Con eso: Blanco J1 pone una forma de 2 en su turno (orden: J1, Warrior) → pasar de ronda no la cambia, baja a 1 al empezar su turno
  en la ronda 2 y se va al empezar su turno en la ronda 3, sin mostrar 0. Ver `docs/pruebas-en-el-mapa.md`.
- **✅ 💎 Piedras de clase: el costo nuevo de clases y skills** (hecho 2026-12-02) (dueño: «con mi equipo le decimos piedra de
  clase a cuando desbloqueas una clase, compras una piedra. Cuando uno se crea un personaje, la primera piedra de clase te cuesta 0. Después por cada
  clase que ya tengas, por cada piedra, comprar una clase nueva te cuesta 1 punto. Entonces cuando tenés una clase te cuesta 1, cuando tenés 2 clases te
  cuesta 2 y así. Cualquier skill de una piedra que tengas te cuesta 1, cualquier skill custom o no custom te cuesta 2. Comprar una skill que es de otra
  clase cuenta como custom, así que si vos te compras 3 skills de Warrior y después te compras la piedra de Warrior, no hay ninguna devolución, eso damos
  marcha atrás»). Revisar cómo se cobra hoy (Job, `HAB_JOB_CLASE` / `HAB_JOB_CUSTOM`, el asistente de personaje nuevo, «+ Habilidad → De clase») y
  aplicarlo: la piedra N cuesta N−1 (la primera, 0); skill de una piedra que tenés, 1; custom o de otra clase, 2; sin devolución al comprar la piedra después.
  **Hecho (2026-12-02):** `ClasesPj.costoPiedra` (la extra número k cuesta k), `jobDesbloqueos` (1 + 2 + … + k), al sacar una se devuelve lo de la más
  cara; cada skill de clase guarda lo que costó al comprarla (`jobCompra`, `ClasesPj.congelar`: al agregarla, antes de comprar una piedra y, a las de
  antes, al abrir la ficha; sin clase principal no se fija nada); la «piedra por cantidad» (el cartel y el deshacer solo) quedó apagada. Probado con
  clics en la ficha de Blanco J1 (Tanque): 3 de Warrior a 2 c/u → la piedra de Warrior por 1 (siguen a 2: «la compraste cuando Warrior no era tuya») →
  la cuarta de Warrior, 1 → la piedra de Support por 2 → «+ Desbloquear otra clase · 3 de Job».
- **✅ 🧪 Probar con clics: el relojito ⏳ en una trampa de un jugador con turnos** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`. Probado 2026-12-02 (con el arreglo de `relojModo`/`relojDe`): una trampa de Blanco J1 de 2 → 1 al empezar su turno en la ronda 2, se fue al empezar su turno en la ronda 3, sin 0.
- **✅ 🧪 Probar con clics: el relojito ⏳ en los portales y el Acelerador** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`.
  **Probado 2026-12-02 y arreglado:** dos portales y un Acelerador de Blanco J1 (2 turnos) cuentan sus turnos, pero el GM, al bajarles un turno, recorría
  la lista de elementos en vivo mientras sus propias escrituras la cambiaban, y se salteaba alguno: el Acelerador bajaba y se iba un turno tarde. Ahora
  recorre una copia (`zonasDelQueLaTiro`, js/07): los tres bajan a 1 al empezar su turno en la ronda 2 y se van al empezar el de la ronda 3. Queda: la
  bajada se ve unos segundos después de empezar el turno (las escrituras van de a una).
- **✅ 🧪 Probar con clics: la niebla de guerra tapa el relojito ⏳** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`. Probado 2026-12-02: con la niebla de guerra prendida, dos formas del GM con 3 turnos: Blanco J1 ve «⏳ 3» en la que tiene a la vista; la que está 9 casillas lejos queda tapada (ni la forma ni su reloj).
- **✅ (la parte de Claude) 🧪 Probar con clics: las llamas nuevas en la Mina napalm, y el fuego en una compu con placa de video** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`. Probado 2026-12-02: el Rango · Tirador puso una Mina napalm, Blanco J1 la pisó
  arrastrando su token (2d6 = 11; la explosión alcanzó también a la Abeja de prueba: 10) y el piso quedó ardiendo 3 turnos con las llamas nuevas por
  el contorno redondeado, el anillo naranja, el borde punteado de las casillas y su «⏳ 3» (capturas y video). **El fuego en una compu con placa de
  video lo ve el dueño:** queda en `docs/pendientes.md` 🖥. (De paso: los carteles de trampa de las pruebas quedan pendientes en la partida de prueba
  y tapan la pantalla al volver a abrirla; para probar, cerrarlos antes.)
- **✅ 🧪 Probar con clics: el contorno de algodón en la niebla de varita y la Bomba de humo, y en la nube que aparece y se disipa** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`. Probado 2026-12-02 (GM, video): una niebla de 7 casillas (`niebla: true`, la misma de la Varita de niebla y la Bola de humo) tiene su línea de algodón; al aparecer crece desde el centro con sus bocanadas y el contorno crece con ella (~2 s); al borrarla se desvanece (~1,4 s) con el contorno. Sin cambios.
- **✅ 🧪 Probar con clics: la marca del arma encantada en la silueta** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»): cuando el encanto lo pone otro jugador (aparece sola), cuando se terminan los turnos (se va sola) y en un arma de dos manos. Ver `docs/pruebas-en-el-mapa.md`.
  **Probado 2026-12-02 y arreglado:** con la ventana 🛡 Equipo abierta en la ficha, un encanto que llegaba desde otra pantalla no se veía hasta el
  próximo cambio propio: `renderAll` (lo que corre al llegar un cambio de afuera) no volvía a dibujar la ventana de Equipo (ficha-personaje/js/05).
  Con eso: Blanco J1 con una Alabarda de guardia (dos manos) y la ventana abierta; el GM le pone el Arma helada → aparece sola, marcada en las dos manos;
  los 7 elementos (🔥 ❄ ⚡ 🧪 ☠ ☀ 🌑) se ven; con cada ronda «quedan 3 → 2 → queda 1» y al terminar la marca se va sola.
- **✅ 🧪 Probar con clics: el Arma elemental** (terminada 2026-12-03) (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»): un duelo entero pegando con la otra arma, un creep con dos armas (mapa y GM Tools), un desarme, y dar o vender el arma encantada. Ver `docs/pruebas-en-el-mapa.md`.
  **Probado con clics** en «Claude · pruebas 2», mapa «Prueba · General»: (1) Blanco J1 con Cuchillo y Daga, Arma ígnea en la Daga: pegando con el
  Cuchillo, nada de fuego; con la Daga, «🔥 1d6 fuego ×1,5». (2a) El Warrior con Hacha encantada y Daga en la mano saca una Lanza (dos manos) desde
  sus Acciones del mapa: el encanto se va. **Había un error y se arregló:** se iba sin avisar (`Combatiente.sacarPieza` no devolvía lo apagado);
  ahora sale el toast y la línea «🔥 … ya no tiene Hacha en la mano: se apagó Arma ígnea» en la Mesa (también al sacar una pieza en la Botonera de una
  invocación). (2b) Desde GM Tools (🎒 y Guardar): se va, con su aviso. (2c) Expelliarmus de Blanco J1 al Warrior: el Hacha sale volando y el encanto
  se va, con su aviso. (3) «Tiro al arma» del Warrior a Blanco J1: la Daga encantada al piso y el encanto se va, con su aviso. (4) Dar o vender: el
  arma equipada no se puede dar («Está equipado: sacalo a la mochila primero») ni aparece para vender; al sacarla de la mano el encanto ya se fue
  (probado el 2026-11-28). Pruebas: 1409. La vuelta, «quedó igual».
- **✅ ⚔ El cuadro minimizado de un duelo terminado no se vuelve a abrir desde su tira de abajo** (visto por Claude al probar «que los
  duelos no se cierren solos», 2026-11-28): al tocar la tira, el cuadro siguió minimizado («Dejar pasar» sí lo cierra). Revisar.
  **No se reproduce (2026-12-03)**: con clics, Blanco J1 le hizo Expelliarmus al Warrior, lo minimizó con «—» y tocó la tira «⚔ Pegó: … · ver»: el
  cuadro volvió a abrirse, las dos veces — un duelo terminado común y uno que espera (Blanco J1 con 😈 Enyetar a mano: siguió diciendo «⏳ Esperando:
  podés usar 😈 Enyetar… se cierra en 82 s» y contando). Lo habrá arreglado algún cambio posterior al cuadro (el tope de la espera, P383). Sin cambios de código.
- **✅ 🧪 Probar con clics: el cuadro que espera** con el Golpe de suerte, la Moneda / WildCard, la Polilla y el Mal de ojo del GM, y un
  Enyetar que gana (2026-11-28). Ver `docs/pruebas-en-el-mapa.md`. **Terminada (2026-12-03)**: las cinco andan (detalle en `docs/pruebas-en-el-mapa.md`).
  Sin cambios de código. Salió una pregunta: **P444** (repetir una tirada que se cargó a mano con un número da el mismo número).
- **✅ 🧪 Probar con clics: una invocación que pierde un estado de Con o de vida máxima (que el token y la ficha muestren lo mismo)** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`.
  **Terminada (2026-12-03)**: anda, sin cambios de código (detalle en `docs/pruebas-en-el-mapa.md`).
- **✅ 🧪 Probar con clics: los caminos que ahora guardan el personaje entero al sacar un estado (el sigilo que se va al atacar, Revelar lo oculto, la Polilla, las trampas, la Anulación, los anillos, el Estado del grupo): que sigan andando y no tarden de más** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`.
  **Terminada (2026-12-03)**: los siete andan (detalle en `docs/pruebas-en-el-mapa.md`). Cada uno tarda lo mismo que «+ Estado» (unos 3–4 s; el
  primero que abre al personaje, 7–8 s). Arreglado de paso: el resumen público no llevaba la marca `magico` de un estado (la Anulación del mapa no lo
  veía como mágico, salvo por el nombre); prueba nueva, 1410 en verde.
- **✅ hecho (2026-12-03) — 🧪 Probar con clics: el número de vida de un creep con un escudo solo físico en GM Tools** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-12-03) — 🧪 Probar con clics: pasar un personaje que está en tres o más mapas (que cambien los tokens de todos)** (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»). Ver `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-29) — ❓ Explicarle bien al dueño la P386** (explicada; eligió la B) **·** ~~Explicarle bien al dueño la P386 y ver si vale la pena revisarla~~ (dueño, 2026-11-28: «no la entiendo bien, así que anotala al final de la cola, explicame bien en qué consiste y ver si vale la pena revisarla»): la vida que queda por encima del máximo cuando se va un estado que lo subía.
- **✅ hecho (2026-12-03: los documentos, y el programa con la (b): el director en `director/actual`, comun/director.js; el dueño pegó las reglas y Claude creó el documento con la cuenta del director — probado: esa cuenta se reconoce como dueño, en la auditoría volvieron ✅ Auditado / ✎ Editar / 🗑 Descartar y en el inicio el aviso de propuestas; un jugador no puede leer el documento) — 🔒 Revisar el email escrito en `docs/workflow-firebase.md`** (dueño, 2026-11-24: «esto no lo entiendo bien. Anotá en la cola
  revisarlo cuando le toque»): en un documento del repo (que es público) figura escrito un email de una cuenta de Gmail del proyecto. Explicarle
  al dueño qué es, para qué está ahí y si conviene sacarlo (el repo es público: no van emails).
  **(2026-11-28)** Claude encontró dos: el del dueño del proyecto (en las reglas, en `comun/biblioteca.js`, `comun/aviso-propuestas.js` y tres documentos) y otro distinto en `docs/plan-paso4-etapa3.md` (¿de una cuenta de pruebas?). Propuesta: sacarlos ya de los documentos y dejar el del código por ahora. Dueño: «volver a ponerla al final porque ahora no tengo tiempo de ocuparme».
- **✅ hecho (2026-12-03) — 🧪 Probar con clics: lo del caído que faltó** (2026-11-28): Meteoro, Tormenta, Barrido / Remolino, Salto aplastante, una línea y el
  rayo con un caído al lado; un creep caído en una zona o trampa; Pedos / Nube tóxica y zonas al empezar el turno con orden de turnos; la Calavera con vela.
  **(2026-12-03) Probado con clics** (GM, Jugador 1, Jugador 2; Blanco J2 en 0 de vida al lado de Blanco J1): Barrido, Salto aplastante, Meteoro,
  Tormenta arcana y Lanza arcana (línea, alcanza aliados): al caído no le llegó ningún duelo ni nada; a J1 y a los aliados alcanzados, sí. Después,
  también: la **Cadena de rayos** (salta a Blanco J3, a 3 casillas, y no al caído pegado a J1), un **creep caído** (Tanque) dentro de una trampa de J1
  que pisa el Liviano (la trampa agarra solo al Liviano), la **Nube tóxica** al caer y al ⟳ Pasar de ronda (duelo solo con J1) y el **aura de Miedo**
  (la de la Calavera con vela: al entrar el caído no pasa nada; al entrar J1, su Res.Mt). Y una zona **al empezar el turno con orden de turnos** (J1,
  el Debuffer que puso la Nube tóxica, J2 caído; ▶ Siguiente le da el turno al Debuffer): duelo solo con J1. `restaurar.js`: quedó igual en cada una.
- **✅ hecho (2026-11-29) — 🔍 Revisar y probar con clics el error viejo arreglado: los Estandartes, el Mate, la Campana, el Orbe del custodio y el Muro de escudos** (dueño, 2026-11-28: «revisar el error viejo que arreglaste sobre los que no encontraban a ningún aliado») (2026-11-28): no encontraban
  nunca a ningún aliado desde el 2026-10-21 (una pieza de la Táctica de enjambre los pisaba); arreglado al hacer «a un caído no lo afecta nada», falta verlos.
  **Revisión:** se buscaron en el mapa, la ficha, GM Tools y el generador de tiendas todas las funciones y variables con el mismo nombre en dos
  archivos (lo que causó el error). Quedaba **una más**: la del 🧚 Golpe de suerte (js/39) se llamaba igual que la de la 🪙 Moneda Re-Roll (js/02)
  y la pisaba desde el 2026-10-12: en el mapa no aparecían la 🪙 Moneda ni la 🃏 wildcard brillantes de arriba. Arreglado (cambio de nombre; P403).
  Prueba automática nueva: avisa si dos archivos de una misma pantalla declaran el mismo nombre (1287 en verde).
  **Probado con clics** en «Claude · pruebas 2», «Prueba · General» (GM y Jugadores 1, 2 y 3; Blanco J3 caído, en 0, siempre al lado de Blanco J1):
  🚩 Estandarte de la firmeza en J1 → J2 y la Abeja (al lado) reciben «🚩 Estandarte de la firmeza» (+2 Res.CC), J3 caído no; J2 se aleja → se
  le va; el de la vanguardia (+1 Def, +1 PdG) llega a J2 a 2 casillas. 🧉 Matelisto: el cartel ofrece a la Abeja y a J2 (no a J3); J2 pasa de 6 a
  8 No2. 🔔 Campana: 1 No2; le saca Pajaritos a J2 (a 2 casillas), al caído no. 🛡 Escudo de la falange en J1: con solo J3 caído con escudo al
  lado, un golpe de 10 baja 6 (sin Muro); con J2 con escudo al lado sale «Muro de escudos (+2 Def)» y el mismo golpe baja 4. 🔮 Orbe del custodio
  + Varita arcana: J1 gana el PdG.Esp contra el Hachero → «¿a quién cubrís?» con J1, las dos Abejas y J2 (no J3); J2 recibe «Escudo especial».
  🪙/🃏: con una Moneda y una wildcard, aparecen arriba y el 🪙 abre «Repetir una tirada». restaurar.js: «quedó igual». Sin clics: los creeps
  (`docs/pruebas-en-el-mapa.md`).
- **✅ hecho (2026-11-29) — ☥ Revivir dentro de una zona cuenta como entrar (dueño, 2026-11-28, P388): «si alguien revive en una zona, es como si entrara a
  esa zona. Así que cualquier zona que se triggerea al entrar, también se triggerea cuando alguien revive en esa zona».
  **Dueño (2026-11-29), al aprobarla:** «hay que contemplar que cuando alguien revive queda titilando, así que los efectos negativos no lo afectan.
  Entonces, por ejemplo, si alguien resucita y está parado en un muro de fuego, le aparece la notificación invulnerable. Y de paso corroboremos que
  los efectos positivos sí afectan a alguien invulnerable: se lo puede curar, se le puede bufear, etc.»
  **Cómo quedó:** una sola regla para cualquier forma de volver (Ankh, Fénix, Pacto, ✚ Revivir, Revive, la vida a mano): la pantalla que maneja al que
  volvió le revisa las zonas donde está parado como si entrara desde afuera, una vez, cuando terminó la animación y se cerró el aviso «vuelve a pie»
  (vtt-hexgrid/js/142). Un invulnerable (Titilando) en una zona que solo hace cosas malas no tira nada: sale el cartel «INVULNERABLE» y una línea en la
  Mesa (js/08 `zonaInvulnerableFrena`, también en los Pedos, js/112: ni el 20 que mata). Lo bueno le entra: curas, buffs, Vida extra, la Regeneración y
  una zona amiga con un buff (revisado: nada de lo positivo miraba la invulnerabilidad; no hubo que arreglar nada). Pruebas: 6 nuevas, 1283 en verde.
  **Probado con clics** en «Claude · pruebas 2», «Prueba · General» (GM y Jugador 1): caído en un Muro de fuego → ✚ del GM → «INVULNERABLE», sin daño
  ni Quemadura; Titilando, +10 de vida, Bendecido y Vida extra entran; caído en el Muro y en una zona de Bendición → ✚ Revivir del jugador → el Muro
  nada y la Bendición entra; la Abeja (sin Titilando) que entra al Muro recibe el daño y la Quemadura como siempre. Dudas: P401. Lo que falta ver:
  `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-28) — ⟳ Blanco J1 contó 5 turnos para morir de golpe** (al probar «☠ A un caído no lo afecta nada»: pasó UNA ronda y fue de
  «Turno 16» a «Turno 20 · Murió»). **Era del entorno de pruebas, no del juego:** `herramientas/mapa-general/restaurar.js` volvía la marca de
  Mantenimiento de cada ficha a la de la foto (ronda 59) mientras el número de la partida seguía en 90, así que en la próxima pasada a cada personaje
  le corrían juntas las rondas de diferencia (hasta 10): 5 turnos para morir → muerto. Arreglado: la vuelta deja esa marca al día con la partida
  (`LEEME.md`). Probado: después de restaurar, una pasada = un turno (5 → 4). **En el juego pasa algo parecido, pero es una regla de diseño:** si el
  jugador no está conectado, sus rondas quedan en pausa y al volver le corren todas juntas (reproducido: 3 rondas sin él + 1 → 4 turnos juntos). Queda
  como **P389** para que el dueño elija (recomendación: que el GM le aplique la ronda a su hora).
- **✅ hecho (2026-11-28) — ⟳ Si el jugador no está, el GM le pasa la ronda** (P389 ✅ la A, dueño: «si el jugador no está, el mapa del GM le aplica
  la ronda en el momento»). Cómo se sabe que no está, sin reglas nuevas: al pasar de ronda, la pantalla del GM espera 6 s y mira la marca de
  Mantenimiento (`partes/mantenimiento`) de cada personaje que no maneja él; si nadie la tomó, la toma él con la misma transacción de siempre
  (`FichaMantenimiento.reclamar`, nunca dos veces) y le aplica la ronda (`FichaMantenimiento.aplicar`, con sus invocaciones). El reporte va a la Mesa
  como siempre, titulado «Turno N · ⟳ lo pasó el GM». Un 💤 inactivo solo queda al día (P390). Con orden de turnos, el inicio del turno de un ausente
  se aplica solo a los 6 s si nadie tocó «✔ Aplicar». Código: `vtt-hexgrid/js/140-mant-ausentes.js`; puro en `comun/ficha-mantenimiento.js`
  (`hechoDe`, `cubrir`, `tituloReporte`; 4 pruebas nuevas, 1249 en verde). **Probado con clics** en «Claude · pruebas 2», «Prueba · General»:
  Blanco J1 caído sin su jugador, 3 rondas → 5 → 4 → 3 → 2 turnos para morir, un reporte por ronda; Blanco J2 con Veneno ×3 sin su jugador →
  50 → 47 → 45 → 44 y se terminó; J1 abre el mapa → no le corre nada; con J1 conectado, una ronda = un turno, reporte sin marca; J1 abre la ficha
  3 s y 6 s después de pasar de ronda → una sola vez cada una (la primera la tomó su ficha, la segunda el GM). Sin probar con clics: el orden de
  turnos y el inactivo (`docs/pruebas-en-el-mapa.md`). Dudas: P390.
- **✅ hecho (2026-11-29) — 🥷 Barrido / Remolino contra un escondido: le pega y, si le pega, se revela; si esquiva, no** (dueño, 2026-11-29, P391; P394 ✅):
  cómo estaba: desde P391 el giro no le pegaba (el escondido brillaba y se contaba entre los de al lado, la Mesa lo nombraba y su golpe se salteaba con
  «Ahí no hay otro token»). Ahora el escondido no brilla ni se nombra y recibe su golpe en un **duelo aparte** (como en las áreas): lo ve solo quien lo
  maneja, con el cartel «🥷 Este duelo lo ves solo vos…»; lo de quien ataca lo tira su pantalla sola. Si el golpe le entra, sale del Sigilo; si lo
  esquiva o lo para, sigue escondido. El cartel vale para todo duelo aparte de un escondido (pedido del dueño el mismo día). Probado con clics en
  «Claude · pruebas 2», «Prueba · General» (GM y Jugador 1; el Hachero con Barrido y Blanco J1 en Sigilo detrás): le entró → se reveló; esquivó →
  siguió escondido y el GM no vio nada. Lo que falta ver: `docs/pruebas-en-el-mapa.md`. Código: vtt-hexgrid/js/108, js/13, js/14, comun/duelo.js,
  comun/no-visto.js; pruebas en comun/pruebas.html.
- **✅ hecho (2026-11-29) — 🥷 Un escondido que se aleja de un rival no le ofrece ataque de oportunidad** (dueño, 2026-11-29, P391; P395): con Sigilo
  ya no se ofrecía (era «en Sigilo, a nadie»). Ahora es una sola regla, rival por rival y con el mismo criterio que no deja elegirlo de objetivo:
  si quien se aleja está escondido para ESE rival (Sigilo, invisible, una nube que lo tapa), a ese rival no se le ofrece ni se le avisa nada (ni
  cartel, ni brillo, ni Mesa: tampoco el aviso «sin No2», la oportunidad negada ni la Vigilancia); si alguien de su bando lo revela (Ve lo oculto, una
  luz que revela) o está delatado, sí, como siempre. Vale para personajes, invocaciones y creeps. Probado con clics en «Claude · pruebas 2»,
  «Prueba · General» (GM y Jugador 1, combate): Blanco J1 en Sigilo se aleja del Hachero → al GM no le sale nada, ni en la Mesa (antes y después,
  igual); sin Sigilo → «¿Ataque de oportunidad?» como siempre; el Hachero en Sigilo se aleja de Blanco J1 → al jugador nada; sin Sigilo → le sale.
  Dudas: P395. Lo que falta ver: `docs/pruebas-en-el-mapa.md`. Código: vtt-hexgrid/js/03, js/17, js/02, comun/no-visto.js; pruebas en comun/pruebas.html.
- **✅ hecho (2026-11-29) — 💬 Ayuda de comandos al tocar la caja de texto de la Mesa** (dueño, 2026-11-29): «en el menú de texto de la mesa, donde uno puede
  escribir para tirar los dados, al hacer clic en la caja de texto, que se despliegue un menú hacia arriba mostrando los comandos posibles: /m para
  mensaje (secreto o a todos), /r para responder… o que explique también ahí cómo se tiran dados, etcétera».
  **Lo hecho:** al tocar la caja vacía de la Mesa (mapa, ficha y GM Tools: es el mismo código, `comun/mensajes.js`) se abre hacia arriba
  «Qué podés escribir acá»: 🎲 `2d6+3` (tirar dados), 🎲 `1d20` · `3d8-2` · `1d6+1d4` (otros ejemplos), 🕊️ `/m Nombre texto` (secreto),
  📣 `/m Todos texto` (a todo el grupo) y ↩ `/r texto` (responder al último). Tocar un ejemplo deja escrito su comienzo con el cursor listo
  (con `/m ` sale el autocompletado de siempre); con «/» solo quedan los comandos; se cierra al escribir otra cosa, al salir de la caja o con
  Esc; ↑↓ y Enter también eligen. Probado con clics en «Prueba · General» (Jugador 1 en el mapa y en la ficha, GM en GM Tools): se abre, «/m»
  abre el autocompletado, «2d6» + Enter tira, Esc cierra (la tirada de prueba se borró). Detalles decididos: P399.
- **✅ investigado (2026-11-29) — 🩸 ¿El GM no vio la animación de Drenar vida de alguien escondido detrás de una nube?** (dueño, 2026-11-29, de la última sesión):
  «mientras yo era máster, Larry, que estaba oculto para mí detrás de una nube, ejecutó drenar vida contra uno de mis personajes… el jugador… me dijo:
  uy, qué lindo, le estás poniendo mucha onda. Sin embargo, yo no vi esa animación». Qué hacer: (1) emular la situación en otra partida (alguien con
  Drenar vida, oculto tras una nube, contra un creep del GM) y ver si la animación no se ve o si fue una distracción; (2) si no se ve, por qué;
  (3) comparar el caso «escondido detrás de una nube» con «escondido en Sigilo»: «si alguien hace una acción hostil directa detrás de la niebla de
  guerra, por ejemplo tirar una flecha o un hechizo de daño, su ubicación se revela. Con la nube debería pasar lo mismo, y más allá de si no se
  revelara su ubicación, al estar realizando una acción hostil directa, por lo menos la animación de esa acción yo la tendría que haber visto. Así que
  hay que debatirlo, hilarlo fino»; (4) corroborar que la animación de Drenar vida (y las demás) la vean todos los usuarios, no solo los involucrados.
  Traerle al dueño lo encontrado y las opciones antes de cambiar reglas.
  **Lo encontrado (2026-11-29, reproducido con clics en «Prueba · General», GM, Jugador 1 y Jugador 2):** no fue una distracción ni un error de la
  animación. La animación de Drenar vida les llega a todas las pantallas, pero cada una la dibuja solo si ve a los dos tokens; adentro de una nube el GM
  no ve al personaje (salvo con un creep pegado), así que no la ve. Sí le llegan el cuadro del duelo, la Crónica y la Mesa con el nombre. A la vista la
  ven todos (GM, el que la usó y un tercero); en Sigilo también (atacar saca del Sigilo). La marca de «se delató al atacar» (js/82) no alcanza adentro
  de una nube: la nube se mira primero (js/03 `tokenVisiblePorNiebla`); lo mismo para un creep en una nube que dispara (probado). Desde la niebla de
  guerra, un creep que ataca queda a la vista de los jugadores (probado con una flecha). Sin cambios de código: falta la decisión del dueño, **P396**
  (A recomendada: atacar desde una nube delata, como en la niebla de guerra).
- **✅ hecho (2026-11-29) — 🌀 Barrido / Remolino «contra el aire»** (dueño, 2026-11-29, P394; detalles P402). Sin ningún rival a la vista al lado,
  sale el cartel «No tenés ningún rival visible adyacente. ¿Querés ejecutarlo igual?» Sí / No. Con No no pasa nada (se devuelve lo cobrado, como al
  cancelar). Con Sí gira igual: cobra, la Mesa dice «🌀 X: Barrido — gira sin ningún rival a la vista» (sin nombrar a nadie), se ve el giro y, si hay un
  escondido al lado, le llega su duelo aparte (y se revela si le entra). Vale para personajes, invocaciones y creeps, y para el Remolino (después del
  paso). Pruebas automáticas nuevas (`comun/pruebas.html`, 1286 en verde). Probado con clics con un creep (sin nadie al lado: No y Sí; con Blanco J1
  en Sigilo al lado: Sí → su duelo aparte, le entró y salió del sigilo); lo que falta, en `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-29) — ☁ Atacar desde una nube te delata, como en la niebla de guerra** (dueño, 2026-11-29, P396 la A).
  La marca «delatado» (atacó desde ahí: se lo ve en su casilla hasta que se mueva o pase la ronda) ahora gana sobre la nube, con una sola regla común
  (`tapadoPorNiebla`, js/02, y `NoVisto.escondidoParaRival`): se lo ve, se ve la animación entera, se lo puede elegir de objetivo y da oportunidad.
  Probado con clics en «Prueba · General» (GM, Jugador 1, Jugador 2): Blanco J1 (con Drenar vida, dada y sacada al final) adentro de un humo contra el
  Warrior · Hachero → el GM lo ve en su casilla apenas arranca el duelo y ve el chorro de sangre; al moverse una casilla adentro del humo, vuelve a
  quedar tapado. Al revés: el Rango · Tirador adentro de un humo le dispara a Blanco J2 → J1 y J2 lo ven; al ⟳ Pasar de ronda, tapado de nuevo.
  Pruebas automáticas: 1273 en verde. Lo que falta ver con clics: `docs/pruebas-en-el-mapa.md` («☁ Atacar desde una nube»). Duda chica: P397.
- **✅ hecho (2026-11-29) — ☁ Estado «En la nube» mientras estás parado adentro de una nube que oculta** (dueño, 2026-11-29):
  «cuando aparece esta nube que te hace invisible, como la niebla (no la niebla de guerra), quiero que aparezca entre los estados alterados que estás
  invisible. Puede ser el mismo emoji que para sigilo o el emoji de una nubecita, pero que cuando pongas [el mouse] entre los estados te explique:
  estás invisible para la gente afuera de la niebla… una explicación breve. Al igual que en las auras y en los estandartes, mientras estés parado en
  la nube te aparece el estado alterado, pero cuando caminás afuera se borra solo».
  **Hecho:** parado en una nube que oculta (niebla de varita, Bomba de humo; no las nubes de daño) aparece «☁️ En la nube» entre sus estados (iconito
  alrededor del token con su globo, ◎ Estados alterados y ficha lite) y se va solo al salir; no se guarda (no cuenta para el tope, no se saca a mano ni
  «al caer»). Globo: «Los rivales no te ven (solo los pegados a vos); si atacás, te ven hasta que te muevas o pase la ronda.» Lo ven su bando y el
  GM, nunca el rival. Delatado o Marcado: en gris, con su texto. Detalles: P398. Probado con clics en «Prueba · General» (GM, J1, J2): Blanco J1 entra
  y sale; un creep adentro lo ve el GM y no los jugadores, ni pegado. Código: `NoVisto.estadoNube` (comun/no-visto.js), `nubeComoEstado` (vtt-hexgrid/js/103), ícono en js/88.
- **✅ hecho (2026-11-30) — 🥷 Animación al perder el Sigilo y cartel «Revelado»** (dueño, 2026-11-29): «cuando un personaje está en sigilo y lo pierde, en vez
  de que el token simplemente haga un blink in, quiero que haya algún tipo de animación, como una especie de fade in, o buscá ideas, sugerímelas antes
  de avanzar con ninguna decisión, y que aparezca un cartel que diga revelado, con el estilo similar al cartel de invulnerable o resistente al fuego».
  **Elegida (dueño, 2026-11-30): la B** («me gusta la B»: se quita la sombra, con el cartel «👁 ¡Revelado!»; muestra en el scratchpad `revelado/`).
  Ideas mandadas al dueño el 2026-11-29 (queda en la cola para elegir más adelante; dueño: «ponelo en la cola»): **A** aparece de a poco
  (transparente → visible); **B** se quita la sombra (humo oscuro que se deshace hacia afuera; recomendada); **C** destello y onda; **D** se arma
  desde los bordes; **E** vidrio que se rompe. Cartel «👁 ¡Revelado!» arriba del token, como «Invulnerable», que sube y se desvanece. Con
  «reducir movimiento», solo aparece. Ofrecido: un video comparando dos o tres antes de elegir.
  **Hecho (la B):** cuando alguien pasa a verse en una pantalla porque dejó de estar escondido para ella (sale del Sigilo, se delata, lo revelan, sale
  de una nube, el GM lo muestra), el token aparece en medio segundo mientras unas manchas de humo gris violáceo se abren hacia afuera y se van (~0,9 s),
  y arriba sale «👁 ¡Revelado!» en violeta plateado, con el estilo de «INVULNERABLE», que sube y se apaga en ~2 s. Solo en las pantallas que pasan a
  verlo (no en la del GM si era un creep en Sigilo, ni en la de un compañero). Con «reducir movimiento», solo el cartel. No la dispara la niebla de
  guerra ni el 👁 del GM. `comun/fx-revelado.js` (las cuentas, con pruebas) + `vtt-hexgrid/js/145-revelado-fx.js`. Dudas: P429. Probado con clics en
  «Claude · pruebas 2», «Prueba · General» (Blanco J1 sale del Sigilo: en la pantalla del GM, con video; en las de J1 y J2, nada). Lo que falta, en
  `docs/pruebas-en-el-mapa.md`. Pruebas en verde.
- **✅ hecho (2026-11-29) — 💬 Texto común en la caja de la Mesa = mensaje a todos** (dueño, 2026-11-29): «la caja de texto se puede usar para tipear
  directamente un mensaje, apretar Enter, mandar a todos, sin ningún comando. Los comandos son para los mensajes secretos y para responder… que eso se
  vea en los mensajes de la mesa, al igual que un mensaje que se envía desde el icono de la palomita. También un mensaje enviado desde la caja de texto
  de la mesa se debe ver en el chat del icono de la palomita. Inclusive debe aparecer la notificación, el circulito rojo… para que la gente entienda
  que entre todos los mensajes que hay en el log de la mesa hay un mensaje que es escrito y lo puede filtrar directamente accediendo desde el icono de
  la palomita». Propuesta: lo que sea una tirada válida (`2d6+3`) se sigue tirando; cualquier otro texto sin comando sale como 📣 mensaje a todo el
  grupo (el mismo de la paloma). Actualizar la ayuda de comandos (P399).
  **Hecho:** en la caja de la Mesa (mapa, ficha, GM Tools) una tirada válida se tira (tiene prioridad), `/m Nombre` y `/r` como siempre, y cualquier
  otro texto sale como 📣 a todo el grupo con la misma función de la paloma (`Mensajes.queHacer` + `enviarPublico`): resaltado en la Mesa, en «Todo el
  grupo», con el globito rojo y el aviso para los demás. `/m Todos` y `/m Todo el grupo` ya no existen (ni en la ayuda ni en el autocompletado): si se
  escriben, avisa «escribí el mensaje directo, sin /m» y deja escrito solo el mensaje. La ayuda arranca con «✍ Escribí y apretá Enter: mensaje a todo el
  grupo». Se sacó el botón cuadrado 🕊️ al lado de «Tirar». Detalles: P400. Probado con clics en «Claude · pruebas 2», mapa «Prueba · General» (Jugador 1
  → GM: mensaje, globito, aviso, «Todo el grupo»; 1d20; /m secreto; /m Todos; la ayuda y sin botón cuadrado en las tres pantallas). Pruebas en verde.
- **✅ hecho (2026-11-29) — ⚔ Un creep que cancela una habilidad de ataque queda con el ataque del turno contado** (visto por Claude, 2026-11-29, al probar el
  Barrido contra el aire): al cancelar (también con «No»), las Acciones lo muestran sin poder volver a atacar. Revisar (ya pasaba antes).
  *Resultado:* era el mismo agujero en creeps, personajes e invocaciones: una habilidad «como un ataque» cuenta como el ataque del turno al pagarse,
  y al cancelarla se devolvían los No2 / SP / cooldown pero no el ataque. Ahora lo cobrado lleva la marca del ataque (`Duelo.pagoHab` con
  `ataque` y el arma) y se descuenta junto con lo demás: al cancelar la elección del objetivo, siempre; al cancelar el duelo, solo con «No cuenta»
  (con «Sí, cuenta como usada» queda contado, como los No2). Las invocaciones, al cancelar la elección del objetivo, antes no recuperaban nada: ahora
  lo mismo que los demás. Dudas: P406. Probado con clics en «Prueba · General», antes (código viejo) y después: el Hachero con Pegar fuerte → Esc:
  antes quedaba «Atacar · 8 No2», ahora «4 No2»; duelo armado → Cancelar → «No cuenta»: vuelve a 0 ataques y 4 No2; con el PdG tirado → «Sí, cuenta»:
  queda contado (8 No2). Blanco J1 con el Remolino → Esc al elegir el paso: antes el Atacar quedaba en 4 No2 (segundo), ahora «2 No2 · 1.º ataque».
  1295 pruebas en verde. Lo que falta (invocaciones, duelo de un personaje, dos armas): `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-11-29) — 🌀 Remolino: preguntar «¿Querés ejecutarlo igual?» antes del paso** (dueño, 2026-11-29, P402 4): «antes de que se ejecute cualquier
  acción vinculada al remolino, se tiene que responder si sí o no». Con «No» no se mueve ni cobra.
  *Resultado:* la pregunta sale **al tocar Ejecutar, antes de cobrar**, si no hay ningún rival a la vista al alcance (al lado, o al lado de alguna
  casilla a la que puede dar el paso): con No no cobra, no se mueve ni gira; con Sí sigue como siempre (paso, giro) y no vuelve a preguntar. Si había
  alguno al alcance y elige un paso que lo deja sin nadie al lado, pregunta con la casilla elegida y **antes de moverse** (con No no se mueve y se le
  devuelve lo cobrado). Igual para el Barrido y el Coletazo, y para personajes, invocaciones y creeps (P405). Probado con clics con Blanco J1 con el
  Remolino: sin nadie cerca → la pregunta antes de todo; No → no se movió ni cobró (SP igual); Sí → cobró, dio el paso y giró «sin ningún rival a la
  vista»; con el Hachero a 2 casillas → no preguntó, eligió el paso; paso lejos → pregunta antes de moverse, No → quieto y se devolvió el SP; paso
  hacia él → se movió, giro y duelo como siempre. 1294 pruebas en verde. Creeps e invocaciones (mismo código): `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-12-03, P447) — 🛢 Revisar la mancha de aceite**: el charco nuevo (orilla con curvas grandes, franjas tornasoladas que siguen su forma
  y se mueven despacio; `aceiteDibujar`, vtt-hexgrid/js/50), Agilidad siempre (las dos varitas: contra el Ef.Esp; la trampa: contra 7; las copias de
  las mochilas se ponen al día solas, `ITEMS_AL_DIA`) y el fuego lo prende (`aceiteRevisarFuego`: queda «Aceite encendido», igual que el napalm, con
  los turnos que le quedaban). Probado en el mapa con clics; lo que falta ver está en `pruebas-en-el-mapa.md`. Lo de antes: (dueño, 2026-11-29): «hay alguna skill y alguna trampa que deja una mancha de aceite. No sé si
  tenemos diseñado visualmente la mancha de aceite, así que me gustaría pegarle una revisada a eso en algún momento». Ver qué la deja, cómo se ve hoy
  y proponer.
- **✅ hecho (2026-11-29) — ❤ Al irse un estado que subía la vida máxima, la vida baja lo mismo (P386 la B)** (dueño, 2026-11-29).
  *Resultado:* un solo criterio para personajes, invocaciones y creeps: lo que un estado le suma a la vida máxima (por Hp.Max o por Con) se lo suma
  también a la vida **al llegar** y se lo saca **al irse**, venga de donde venga (a mano desde el ◎ o la ficha, por turnos en el Mantenimiento, al
  volver). 50/50 → +10 → 60/60 → se va → 50/50; herido 55/60 → 45/50. Irse no lo deja en 0 por eso solo (queda en 1); a un caído no se le toca. No
  cuentan lo que pone el equipo (`origenItem`, los anillos), las pasivas ni lo derivado: el equipo sigue como siempre. Que también suba al llegar es
  lo que hace que la cuenta dé pareja (si no, un estado que se va dejaba al personaje con menos vida que antes de recibirlo): P404. Cada uno anota
  cuánto de su vida ya trae por los estados (`vidaEstados` en la parte de los estados del personaje; `vidaEst` en las invocaciones y los creeps) y el
  guardado del personaje (`FichaSesion.guardar` → `FichaCalculo.vidaEstadosAlDia`), `CreepCalculo.vidaAlDia` / `actualizarHpMaxPorCon` e
  `InvCalculo.actualizarHpMaxPorCon` hacen la cuenta (`Combatiente.vidaPorEstados` / `vidaTrasMax`). La Vida extra no cambió.
  Probado con clics en «Claude · pruebas 2», «Prueba · General» (GM y Jugador 1, con el mapa de los dos y la ficha del Jugador 1 abiertos a la vez):
  Blanco J1 con un estado propio «+10 Hp.Max» creado desde el ◎ del token: 50/50 → 60/60 (ficha, token del GM y token del jugador iguales); sacado a
  mano desde el ◎ → 50/50; con 55/60 → 45/50; con 1 turno, «⟳ Pasar de ronda» → 50/50. El Escudero (creep) con «+2 Con»: 60/60 → 70/70; 65/70 a mano
  → 55/60; por turnos → 60/60. La Abeja de prueba (invocación del Jugador 1) con «+2 Con»: 30/30 → 40/40; 35/40 a mano → 25/30. Pruebas automáticas
  1291/1291. `restaurar.js`: quedó igual. Lo que falta con clics, en `docs/pruebas-en-el-mapa.md`.
- **✅ hecho (2026-12-03, P448 la C: el equipo, como la Con) — ❤ Revisar «sube la vida máxima» vs «da Vida extra»** (dueño, 2026-11-29, después de la P386/P404): «un anillo que te sube la
  vida máxima, al quitártelo sucede eso que me mostrás. Pero la vida extra es distinto. Algo que te da vida extra no te sube la vida máxima, entonces
  se procesa distinto. Vos tenés 25 de vida máxima y algo te da vida extra, podés tener… 35/25. Tu vida máxima sigue siendo 25. Volver a revisar este
  tema con la distinción y evaluar los casos que ya existen que te suben la vida máxima, y los casos que te dan vida extra». Armar la lista de todo
  lo que sube Hp.Max (estados, equipo/anillos, pasivas, Con) y todo lo que da Vida extra; ver si alguno está en el lado equivocado; y revisar si
  el equipo (anillo que sube la vida máxima) debería seguir la regla de la P386 (hoy la P404 lo dejó afuera). Traerle la lista al dueño.
- **⬜ en cola — ☁ Nube de escena del GM desde Terreno y Formas (P416)** (dueño, 2026-11-29: «por ahora no. Ponelo al final de la cola y te digo»).
- **✅ hecho (2026-12-03) — 🌀 El GM tilda o destilda «Escapó» en el reporte de fin de combate** (dueño, 2026-11-29, P418 3: «quiero que el GM tilde o
  destilde»): un creep vivo que quedó en el mapa entre combates no tiene que contar como escapado en cada combate si el GM no quiere.
  **Cómo quedó:** en el paso Experiencia, cada creep que sigue en pie tiene su casilla «Escapó». Arranca tildada, salvo los 🙈 ocultos (los armados
  para otro encuentro), que arrancan en «No cuenta». Destildado = no suma XP (se ve gris, con «—»). La casilla general «Contar la XP de los que
  escaparon» sigue mandando sobre todas. Vale también en 🔮 Simular (`rep.escapoMarca`, `comun/combate-fin.js`). Prueba automática nueva en
  `comun/pruebas.html`. **Probado con clics** (GM, «Prueba · General», en Simular): un creep escondido arrancó en «No cuenta 🙈 —», al tildarlo pasó a
  «Escapó 🙈 +7 XP»; uno a la vista destildado pasó a «No cuenta —» y la XP de cada jugador bajó al momento; sin errores; el mapa quedó igual.
- **✅ hecho (2026-12-03) — 🌀 El Town portal de un creep solo lo esconde** (dueño, 2026-12-03: «el Town Portal para creeps debe simplemente
  esconder el token, no lo debe hacer desaparecer, como para simplificar qué pasa cuando desaparece»). Al entrar, el token del creep queda
  **escondido en el mapa** (solo lo ve el GM, sobre el portal), **sale del orden de turnos** (como con la ✕; si era su turno, pasa al siguiente)
  y, en combate, se anota directo como **«Escapó 🌀»** sin la pregunta «¿cuenta como escapado?». En el reporte de fin de combate arranca tildado
  aunque esté escondido, y el GM lo destilda si quiere. Ctrl+Z lo vuelve a mostrar y lo saca de los escapados (si estaba en el orden, se lo suma
  con ➕). Los personajes siguen desapareciendo como antes. `vtt-hexgrid/js/84-town-portal.js`, `Escapados.marcar` (comun/escapados.js),
  `CombateFin.unirEscapados`. **Probado con clics** (GM y J1, «Prueba · General», en combate): el Sanador pisó el portal → escondido, J1 lo
  recibe escondido, fuera del orden, «Escapó 🌀 +7 XP» en el reporte (Simular); Ctrl+Z lo mostró de nuevo; sin errores; el mapa quedó igual.
- **✅ hecho (2026-12-03) — 🕊️ `/m GM texto` como atajo** (dueño, 2026-11-29, P419 8): que «GM» se reconozca como nombre en `/m` (y en el autocompletado).
  **Ampliado por el dueño (2026-12-03):** «que sirva tanto /gm como /master, que hay gente que usa bastante master. Y después /m gm, /m master».
  **Cómo quedó:** `/gm texto`, `/master texto` (también con dos puntos: `/master: texto`), `/m GM texto` y `/m Master texto` mandan un secreto al
  GM (mayúsculas o minúsculas da igual). En el autocompletado de `/m`, escribir «gm» o «ma» ofrece al GM; la ayuda de la caja tiene la línea
  «👑 /gm texto · /master texto». Si el que lo escribe es el GM: «Vos sos el GM: el mensaje secreto al GM es para los jugadores». `comun/mensajes.js`
  (`ALIAS_GM`, `comando`). Prueba automática nueva. **Probado con clics** (J1 → GM, «Claude · pruebas 2»): `/gm`, `/m Master` y `/m gm` le llegaron
  al GM, solo a él; el GM con `/gm` recibe el aviso; los mensajes de prueba se borraron.
  **Detalle que apareció (viejo, no de este cambio):** si se escribe un mensaje nuevo mientras el anterior todavía se está mandando (1–2 s), al
  terminar el envío la caja se vacía y se lleva lo que se estaba escribiendo.
- **✅ decidido (2026-12-03, dueño: «dejemos el historial así»; no se toca) — 📜 P424: ¿el Historial del GM deja de guardar la casilla de un escondido?** (dueño, 2026-11-30: «pasarla al final»). Recomendación: sí, sacarla mientras esté escondido.
- **✅ revisado (2026-12-03, dueño: queda todo como está; ver P425) — 👑 Revisar la P425: dos puntos de «Es el turno de…»** (dueño, 2026-11-30: «ponerlo al final de la cola con una explicación bien
  completa»). Lo que quedó elegido el 2026-11-30 (commit 7774520f) y conviene que el dueño mire:
  1. **La Mesa dice de quién es el turno en CADA turno.** Antes, la Mesa solo lo decía en el primer turno del combate; el resto se veía en la tabla
     y en la Crónica. Ahora, cada vez que pasa el turno, aparece en la Mesa una línea «▶ Es el turno de X» (con «Ronda N ·» delante al empezar una
     ronda). A favor: queda registrado en el historial de la Mesa quién jugó y cuándo. En contra: con muchos combatientes, la Mesa se llena de
     líneas de turno entre las tiradas. Alternativa: que la Mesa no lo diga (solo la tabla, el aviso y la Crónica), o que lo diga solo al empezar
     cada ronda.
  2. **A un creep que los jugadores ya conocen, aunque ahora esté escondido (Sigilo, nube), se lo nombra:** «Es el turno de Liviano · Sangrador».
     El criterio: «Es el turno del GM» queda para los creeps que los jugadores NO conocen (nunca los vieron, tras la niebla u ocultos por el GM).
     Como un creep conocido no desaparece de la tabla de los jugadores aunque se esconda (regla del 2026-10-09), ocultar su nombre en el aviso no
     escondería nada. A favor: coherente con la tabla. En contra: los jugadores saben que ese creep sigue ahí y que juega, aunque no sepan dónde.
     Alternativa: «Es el turno del GM» también para el creep conocido que está escondido (y entonces habría que pensar si se lo saca de la tabla).
- **✅ hecho (2026-11-30) — 👂 «Alguien apareció a tus espaldas» vs «se oyen pasos»** (dueño, 2026-11-30, P427 1, ajuste del arreglo a2761c13): cuando alguien
  queda revelado a espaldas de un rival sin moverse (se delata, sale del Sigilo, lo descubren con Percepción, el GM lo muestra), al rival le aparece
  «👀 Alguien apareció a tus espaldas: ¿te das vuelta?» Sí / No. Cuando alguien se acerca caminando por la espalda (esté o no en Sigilo), «👂 Se oyen
  pasos…» como siempre.
  **Distancia (dueño, 2026-11-30: «sí»):** el aviso de la espalda pasa de 3 casillas a **2** (`OIDO_RADIO`, vtt-hexgrid/js/02).
  **Corrección del dueño (2026-11-30):** «me expresé mal: a alguien en sigilo no se lo escucha llegar». O sea: «👂 Se oyen pasos» solo para quien
  se acerca caminando **a la vista** (sin Sigilo); el que se acerca en Sigilo no da ningún aviso. Cuando queda revelado a la espalda (se delata,
  lo descubren, sale del Sigilo), «👀 Alguien apareció a tus espaldas: ¿te das vuelta?».
  **Hecho:** a **2 casillas** (constante propia del aviso; el oído de la niebla sigue en 3). «👂 Se oyen pasos…» solo si el rival se acercó
  caminando y a la vista (sin Sigilo, sin nube, sin pasos silenciosos); en Sigilo, ningún aviso; si queda a la vista ahí sin haberse acercado a la
  vista (sale del Sigilo, se delata, lo descubren, el GM lo muestra, recién llega al mapa), «👀 Alguien apareció a tus espaldas» con «↻ Darse vuelta» /
  «Seguir así» (gratis, como el otro). La regla: `NoVisto.espaldaAviso` (comun/no-visto.js) desde `vtt-hexgrid/js/49-darse-vuelta.js`. Dudas: P429.
  Probado con clics en «Prueba · General» (Blanco J1 detrás del Warrior · Hachero: a 3, nada; a 2, «Pasos a tu espalda»; en Sigilo, nada; sale del
  Sigilo ahí, «Alguien apareció a tus espaldas» y se da vuelta). Pruebas en verde.
- **✅ hecho (2026-12-03) — 🔢 Ver el número de una casilla al tocarla** (dueño, 2026-12-03: «al seleccionar el casillero vacío, que muestre el
  ID y diga las coordenadas»; después: «arriba dice hexágono vacío, en ese título. ¿No es más fácil?»). El cartel «⬡ Hexágono libre» ya traía los
  números («15 · 8»); ahora dicen «casilla 15·8», escrito igual que en el 📜 Historial («de 12·5 a 13·5»), con «Columna 15, fila 8» al pasar el
  mouse (`vtt-hexgrid/js/104-hex-info.js`). Probado: clic en una casilla vacía → «casilla 15·8».
- **✅ hecho (2026-12-03) — ↺ «Reiniciar combate» de GM Tools también cierra los carteles de turno abiertos** (dueño, 2026-11-30, P428: «sí, quiero que lo cierre también»).
  Al reiniciar, los «▶ Empieza tu turno» que siguen sin aplicar se cierran sin aplicar (como al terminar el combate, motivo `reinicio`): al jugador se
  le cierra la ventana con «↺ El GM reinició el combate: «Empieza tu turno» se cerró sin aplicar», y las zonas de ese inicio no se tiran. No toca el
  orden ni el modo del mapa. `reiniciarCerrarIniciosTurno` (gm-toolset/js/07), js/16, `OrdenTurnos.INICIO_AVISO`. **Probado con clics** (GM y J1,
  «Prueba · General»): J1 con su ventana abierta, el GM tocó ↺ Reiniciar combate en GM Tools → a J1 se le cerró a los pocos segundos con ese aviso;
  sin errores; el mapa quedó igual.
- **✅ hecho (2026-12-03: una fila con cada estado activo debajo de la franja del Mareo —nombre, stacks y lo que le queda—, con el globo al pasar el mouse; `invEstadosBarHtml`, ficha-personaje/js/04; probado en la ficha de J1 con una invocación de muestra, sin guardar nada) — 🐝 Los estados alterados de una invocación se ven en su tarjeta de la ficha** (dueño, 2026-11-30, P430: «los estados alterados se deben ver en la ficha de la invocación»): la franja de la tarjeta (hoy solo el 😵 Mareo) muestra todos sus estados, con su globo, no solo en «✎ Editar».
- **✅ hecho (2026-12-04) — 📋 Probar lo que esperaba las reglas de Firestore (pegadas por el dueño el 2026-11-30)**: (1) deshacer
  un duelo tacha la línea vieja de la Mesa (Enyetar B, campo `deshecha`); (2) el relojito ⏳ que cuenta por el turno de un token (`relojModo`/`relojDe`):
  una forma de un jugador con 1 y 2 turnos en su turno, y una del GM «por el turno de» un creep; (3) los mensajes: ponerle nombre a un chat de grupo,
  que un jugador borre lo suyo, archivar en una compu y verlo archivado en otra, el 🗑 del GM y «Registro nuevo». Ver `docs/pruebas-en-el-mapa.md`.
  **Probado con clics (2026-12-04, «Prueba · General», GM y Jugadores 1, 2 y 3):** (1) Blanco J1 le pega al Warrior (11 de daño), el duelo termina y
  deja su «⚔ Resumen del duelo» en la Mesa; J1 usa «↩ Re-roll (WC-Moneda) y deshacer» sobre su PdG → la vida vuelve (24 → 35), el duelo vuelve a
  empezar y la línea vieja queda **tachada** en la Mesa del GM y de J1, con «↩ cambiado por 🪙 Re-roll (WC-Moneda) de Blanco J1» (campo `deshecha`).
  (2) Con el orden J1, Warrior, J2: dos formas de J1 (1 y 2 turnos), una del GM «por el turno de» el Warrior (2) y una del GM por ronda (2). Se guardan
  `relojModo`/`relojDe`; la de 1 turno de J1 se va al empezar su turno siguiente, la de 2 baja a 1 ahí y se va en el tercero; la del Warrior baja al
  empezar su turno y se va en el siguiente; la de ronda baja al empezar cada ronda. J1 ve los mismos números (⏳ arriba de cada forma).
  (3) J1 manda un chat de grupo a J2 y J3 y le pone «Los del plan» desde la cabecera: J2 y J3 lo ven (cabecera y lista); J2 lo cambia a «Plan B» y lo
  ven J1 y J3 (también la línea de la Mesa «👥 en «Plan B»»); el GM no puede leer ese chat. J2 borra su mensaje (el tacho solo en el suyo) y a J1 y J3
  se les va; lo mismo con un 📣 al grupo (se va de la Mesa). J1 archiva: queda en Firebase y, borrando lo guardado en el navegador y recargando (como
  otra compu), sigue archivada («▸ Archivadas (1)»). El GM: «Registro nuevo» borró los mensajes y dejó el nombre del chat; el 🗑 borró también el
  nombre (ya no está en la lista de nadie). No se probó «Borrar la partida» (borra la partida de prueba entera).
  De paso: al deshacer con la WC-Moneda, la Mesa dice dos veces lo mismo («🃏 … usó una wildcard sobre su PdG…» y «🪙 … usa un Re-roll (WC-Moneda)…»).
- **✅ hecho (2026-12-03: la misma revisión que ▶ Siguiente —`OrdenTurnos.mismoPaso` en `guardarIniciativa`—; probado en el mapa tocando ▼ dos veces seguidas: antes demoraba dos veces —dos «⏬ demora su turno» y dos «▶ Es el turno de…» en la Mesa—, ahora una sola) — ▼ Demorar el turno, protegido contra el doble toque** (visto por Claude, 2026-11-30, al arreglar la línea repetida): demorar con ▼ pasa el turno por otro camino que no tiene la protección de `OrdenTurnos.mismoPaso` (la de ▶ Siguiente). No se vio fallar; sumarle la misma protección.
- **✅ hecho (2026-11-30, «hacelo ahora»: js/08 zonasAlEmpezarTurno / zonaLatePorTurno; probado en el mapa con una nube de un creep sobre Blanco J2) — 🔥 Las zonas «laten» una vez por ronda, al empezar el turno de quien la puso (P432 decidida, dueño 2026-11-30)**: «se vuelve a
  triggerear a las personas que ya están paradas adentro en este momento que ya definimos… las que triggeren algún efecto, por ejemplo, colocar veneno
  o hacer daño, al empezar el turno de la persona que la casteó, se realizan las tiradas pertinentes. El que controla la nube, si tiene que hacer una
  tirada, la hace, y los que están afectados, si tienen que resistir, resisten. Eso aplica para los pedos tóxicos». Al castearla y al entrar sigue
  pegando como hoy. Pasan a este criterio las de «al empezar el turno de quien está adentro» (Fogata, Miasma, Muro de fuego, Chorro de lava, Nube
  tóxica, terreno en llamas, Quemadura/Veneno de creeps, las del asistente de zonas, los pedos) y las de «en cada Mantenimiento» que pongan un efecto
  o hagan daño. Quedan como están las superficies por paso (hielo, aceite, arena movediza) y las de visión (niebla, luz) («en las zonas que vengan al
  caso»). Confirmar al hacerla (propuestas de Claude, sin respuesta explícita): sin orden de turnos, o sin quien la puso, al pasar de ronda; un solo
  cartel con todos los de adentro.
- **✅ hecho (2026-12-01) — ⚔ El arranque del combate: «¡Empieza la batalla!», la tabla de iniciativa para todos y los empates** (dueño, 2026-12-01): «Cuando el
  máster pone el mapa en modo combate, tiene que aparecer una notificación así medio sensacionalista. Empieza la batalla con, no sé, espadas que se
  chocan… un efecto que genere algún tipo de impacto. Entonces les aparece como una especie de menú donde se ve la tabla de iniciativa y los jugadores
  ven los creeps que están visibles y sus propios nombres en la tabla de iniciativa con 0. Primero dice algo así como el máster está tirando
  iniciativa. El máster, ahí mismo le aparece el botón de tirar iniciativa, tira, y después a cada jugador le aparece su propio botón de tirar
  iniciativa y tira. Y en ese mismo momento, en el caso de que haya algún empate de la iniciativa, se comunica al equipo cómo se resuelve. La primera
  regla es el que tenga más iniciativa base gana. Entonces le puede aparecer al jugador: sacaste lo mismo que un creep, si es que el creep no está
  visible, o sacaste lo mismo que [el nombre del creep, si está visible], pero vos tenés más iniciativa base, así que vos vas primero. Y en el caso de
  que se vuelva a empatar tanto por número base como por tirada, ahí piedra, papel o tijera.»
  Hoy no hay regla de desempate (Ordenar deja a los empatados como estaban en la lista; el GM los acomoda con ▲▼). Dudas para hacerla: **P434**.
  **Hecho** (P434 decidida; `vtt-hexgrid/js/146-arranque-combate.js`, `OrdenTurnos.desempatar`): al pasar a Combate, el cartel con las espadas que se
  cruzan y el mapa que tiembla en todas las pantallas; después la ventana «¡Empieza la batalla! · Iniciativa» (achicable): el GM trae los tokens y
  tira la de los creeps mientras los jugadores leen «El GM está tirando la iniciativa…»; después cada jugador tira la suya y la de sus invocaciones con
  «🎲 Tirar mi iniciativa»; cuando tiraron todos se ordena sola (o el GM aprieta «Ordenar ahora» si alguien no está) y el GM aprieta «▶ Iniciar
  combate», que la cierra. Empates: el de más Iniciativa base primero; con todo igual, piedra, papel o tijera (el de siempre; el ganador queda antes);
  dos del mismo dueño o tres iguales, el GM con ▲▼; los de creep contra creep no se cuentan. Cada jugador lee el suyo al centro («…pero tenés más
  Iniciativa base: vas primero»; «un creep» si no lo ve) y la ventana y la Crónica los cuentan. Ordenar usa la misma regla siempre. **Probado con clics**
  en «Prueba · General» (GM, Jugador 1 y Jugador 2): el cartel, las tres fases, las tiradas con invocaciones, desempates por base y un piedra,
  papel o tijera entre Blanco J1 y Blanco J2 (ganó J1 y quedó antes), e Iniciar combate. Pruebas automáticas: 1402 en verde.
  **✋ Resolver a mano** (dueño, el mismo día: «tiene que tener la opción resolver a mano, como siempre, porque es muy probable que si son dos jugadores
  los que empatan, lo vayan a arreglar entre sí»): en la ventanita del piedra, papel o tijera (los dos que juegan y el GM que mira; comun/ppt.js `aMano` →
  `window.pptAMano`) y al lado de cada desempate pendiente en la ventana de la iniciativa: se elige quién va primero, se corta el juego («✋ Resuelto a
  mano: X va antes que Y» en la ventanita, la ventana y la Mesa) y el orden queda así. Probado con clics (Jugador 1 eligió que Blanco J2 vaya primero).
  **Los empates antes de ordenar, el deslizamiento y el latido** (dueño, el mismo día: «una vez que estén todas las iniciativas… si hay un empate, al
  jugador le tiene que aparecer algún mensajito… y una vez que está todo resuelto y el máster aprieta ordenar, quiero que haya una pequeña animación…
  los nombres se desplazan en la tabla hacia arriba y hacia abajo»; «el nombre del jugador propio… un pequeño latido… quedaste ubicado acá»; «si es
  jugador vs. rival, que no diga los números de la iniciativa base»): cuando tiraron todos (o el GM «Sigue sin los que faltan») la tabla NO se ordena:
  fase `empates` (`arranqueVerEmpates`: cada jugador empatado recibe «🎲 Empate en la iniciativa» y, si hace falta, se juega el piedra, papel o tijera);
  con todo resuelto el GM aprieta «🎲 Ordenar» (`arranqueOrdenar`) y cada nombre se desliza a su lugar (`arrDeslizar`, en la ventana y en la tabla de
  turnos); al terminar, las filas propias de cada jugador laten y brillan tres veces (`arrLatirMios`); el «Terminó la ronda de iniciativa» espera 3 s.
  Contra un rival, sin los números de la base. Al pasar a Combate se cierran los desempates viejos sin jugar.
  **El orden al pasar a Combate** (dueño: «este menú aparece en seguida y tapa toda la animación… primero el menú de iniciativa, y luego la notificación
  del registro… en el espacio que está a la izquierda»): el cartel dura más (3,6 s, todo un poco más lento); el «🗂 Registro del combate» espera a que abra
  la ventana de la iniciativa (`arranqueEsperarVentana`) y sale a su izquierda (`Confirmar.preguntar` con `alAbrir` → `arranqueAlLado`), y después «Cómo
  quedó el grupo» también a la izquierda (`arranqueGrupoAlLado`). Probado con clics y grabado en video (GM, Jugador 1 y Jugador 2).
  **Volver a abrirla y tirar por los que faltan** (dueño, el mismo día: «achiqué el menú de iniciativa y no pude volver a abrirlo»; «al máster también le
  debería poder permitir tirar por los que faltan»): achicada, la tabla de turnos muestra «⚔ Ver la tirada de iniciativa» (la vuelve a abrir); al GM,
  mientras falte alguien, «🎲 Tirar por los que faltan» (`arranqueTirarPorFaltan`: la tirada de siempre de cada personaje e invocación que falta, a la
  Mesa como «(la tiró el GM)»). Probado con clics (Jugador 1 la achicó y la reabrió; el GM tiró por los cinco que faltaban).
- **✅ hecho (2026-12-01) — 🕊️ En la ventana de «Mensaje secreto», Enter manda** (dueño: «al apretar enter baja de línea. quisiera que se enviara
  directo con enter»): Enter manda (antes era Ctrl+Enter) y Shift+Enter baja de renglón, como en la caja de responder (`comun/mensajes.js`, `abrirMandar`).
  Probado con clics (Jugador 1 le mandó un secreto al GM con Enter; Shift+Enter dejó la segunda línea).
- **✅ hecho (2026-12-01) — 🎮 El joystick del control, a la vista** (dueño: «cuando el gm selecciona un token de un jugador, el botón de controlarlo,
  el joystick, debería aparecer visible en este mismo menú»): en la barra flotante de arriba del mapa (al lado del 👁), mientras el GM tiene seleccionado
  el token de un personaje o de su invocación: 🎮 toma el control (con la pregunta de siempre) y, resaltado, lo devuelve (`renderControlBoton`,
  `vtt-hexgrid/js/02-modo-niebla-sigilo.js`; sigue también en el menú de los lentes). Probado con clics (Blanco J1: tomar y devolver; con un creep no aparece).
- **✅ hecho (2026-12-01) — 🃏 «+ Estado»: el core, los textos y los stacks a mano** (dueño, mirando las tarjetas: «Acelerado no debería estar en el
  core… Endurecido no debería decir "armadura mágica" sino "defensa especial"… Aguante tampoco… Marcado hay que ajustarle el texto visible. Armadura rota
  y escarcha… deberían tener ese valor como variable… también se debe poder modificar ese valor una vez cargado… armadura rota también lo vamos a quitar
  de los estados core»; «fijate que otros estados pudieran necesitar el +/-»; «un paso de acomodarlo al cargarlo desde +estado, seleccionar esa variable,
  cantidad de turnos, y después LISTO»): fuera del core Acelerado, Aguante y Armadura rota (siguen existiendo); Endurecido dice «Defensa especial»;
  Marcado empieza por lo que hace («Lo marcaron: brilla y se lo ve siempre…», el ⚙ al final). **Los que van por stacks** (Escarcha, Veneno, Sangrado,
  Quemadura, Debilitado: `Combatiente.stacksAMano`): al ponerlos desde «+ Estado», paso 1 la cantidad (en el Sangrado y la Quemadura, «Daño»), paso 2 los
  turnos y ✔ Listo; una vez puestos, «− ×N +» en la ficha, en GM Tools (al abrir el chip) y en el mapa (◎; en 0 se va). En el mapa, cada «− / +» en su
  cajita: «− ×3 +» los stacks y «− 2t +» los turnos. Y el resumen del Debilitado ×3 dice «−3 a todas sus tiradas» (decía −1 por un recorte del resumen).
  Probado con clics (mapa: Escarcha, Veneno y Debilitado puestos desde «+ Estado» y cambiados con − / +; ficha y GM Tools, el + de la Escarcha).
  Pendiente de decidir: Regeneración (cuánto cura) y Arma bendecida (cargas) también tienen un número; no se les puso − / + (P435).
  **Piel de hierro** (P433, dueño: «es 3 + el nivel de quien la castea»): al ponerla desde «+ Estado», paso 1 «Nivel de quien la lanza» (viene con el
  nivel propio en la ficha, el del creep en GM Tools, el de quien la recibe en el mapa), paso 2 los turnos; la tarjeta dice «Defensa +(3 + nivel)».
  Probado con clics (mapa: nivel 2 → Defensa y Def. especial +5).
- **✅ hecho (2026-12-01) — 🎒 El equipo + mochila, más a mano en el token** (dueño, 2026-12-01: «que los jugadores puedan abrir su equipo+mochila de manera más
  directa. pasaría el botón redondo del token del menú ... al menú inicial»): el 🛡 «Equipo y mochila» pasó del ⋯ al primer menú del token (después
  del ◎ y el ⚡; `vtt-hexgrid/js/10-hud-y-vida.js`). Probado con clics (Jugador 1: ◎ ⚡ 🛡 ⋯, y el 🛡 abre «Equipo y mochila»).
  Después (dueño: «¿se podrá usar el emoji del escudo en vez de esa siluetita?»; «y también un hotkey para abrir la mochila+equipo»): el botón usa el
  escudo de color (🛡️, con el selector de emoji) y la tecla **I** abre «Equipo y mochila» de tu personaje (o del seleccionado, si es tuyo o lo manejás
  con 🎮; `equipoAtajo`, js/10; en la lista de atajos ⌨). Probado con clics (Jugador 1: sin nada seleccionado, con su token y con un creep seleccionado).
  Y el botón de los estados alterados del token pasó de ◎ a 🌀 (dueño, eligiendo entre 10 opciones: «la 2, el 🌀»), también en los avisos que lo nombran.
- **✅ hecho (2026-12-01) — 🔍 Buscador en «+ Habilidad» y «Defensa especial» en vez de «Armadura mágica»** (dueño: «un buscador de texto: escribir
  defensa o nitros y que aparezcan las que lo tienen»; maqueta aprobada: «así me gusta»; «sí, reemplazo armadura mágica por defensa especial»): arriba
  de «+ Habilidad», una caja busca en todas las clases (primero la tuya y las desbloqueadas), el Pool custom y las de creep, por nombre, descripción,
  detalle y etiquetas, sin tildes ni mayúsculas y sin contar lo que cuesta («nitros» = «No2», «vida» = «HP»); cada resultado con su clase (dorado /
  verde / gris), su Job y «Agregar» (`habBuscarDibujar`, ficha js/10). Probado con clics («defensa», «nitros»). Y todos los textos que se ven pasaron de
  «Armadura mágica» a «Defensa especial» (habilidades de clase y de creep, el escaneo del grupo).
- **✅ hecho (2026-12-01) — 🔓 El cartel de la piedra (desbloquear una clase cuando conviene)** (dueño: «una vez que compres determinada cantidad de
  skills de una clase, para que se compense…»; «en la segunda… al aprender una segunda habilidad de una clase, te aparezca un cartel de ya podés
  desbloquear la piedra. Conversalo con el máster»; «y el punto 3 también es así»): al agregar la 2.ª (o más) habilidad de una clase que no es tuya
  ni la desbloqueaste, un cartel con la cuenta («pagás lo mismo» con 2; «te ahorrás N» desde 3), el recordatorio de hablarlo con el máster y
  «🔓 Desbloquear X» / «Ahora no». Si se desbloqueó desde el cartel y después quedan menos de 2 de esa clase, se deshace sola y devuelve los 2 de Job
  (la desbloqueada a mano se queda). Misceláneas no cuenta; sin clase principal elegida, no sale. Queda en la Mesa (`ClasesPj.piedraSugerir` /
  `piedraDesbloquear` / `piedraDeshacer`, `meta.clasesPorCantidad`; ficha js/15 `piedraOfrecer` / `piedraRevisar`). Probado con clics (Jugador 1, un
  Tanque: 1.ª de Warrior sin cartel; 2.ª, cartel → Desbloquear, Job igual; sacar una → se deshizo y volvió el Job).
- **🔥 Zonas, todas juntas al final** (dueño, 2026-11-25: «vamos a pasar todas las tareas pendientes, inmediatas, que tengan que ver con zonas al final
  de la cola»). Lo de abajo, hasta «En cola», es todo de zonas. **El bloque queda fijo acá y sigue su turno** (dueño, 2026-12-01: «la idea era
  moverla al final y después que siguiera su flow»): las tareas nuevas se agregan **después** de este bloque (antes de «## En cola»), no antes.
  Retomado el 2026-12-01: primero los arreglos, después las pruebas con clics (fuego, nubes), y las revisiones de a dos (P295) cuando el dueño pueda.
- **✅ resuelta (2026-12-01) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Brea pegajosa y Cola de carpintero** (solo un estado). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  Lo que ya se le contó (2026-11-25): la **Cola, al dispararse, se resiste con Fuerza contra 9 pero lo que queda en el piso con Res.CC contra 9**
  (error probable; recomendado Fuerza en los dos). Propuesto: al entrar y al empezar el turno; la Brea sigue renovando el Rengo por paso a quien ya
  está pegado; la Cola sin «cada paso»; la Suela gruesa no frena ninguna; quien ya tiene el estado y vuelve a fallar, se le renueva. Sin respuesta.
  **Resuelta con la P432** (dueño, 2026-12-01: «hace poco ya definimos que todas las zonas que tienen una activación por ronda deben suceder siempre en
  el turno del personaje que activó esa zona… las tiradas se hacen solo una vez por ronda»): la Brea y la Cola (y la Resina y la Nube de veneno) pasaron a
  `zonaModo.alEmpezar` en el catálogo (y las copias en mochilas y cinturones, `ITEMS_AL_DIA`): pegan una vez por ronda, al empezar el turno de quien
  puso la trampa (una del GM sin token, o sin orden de turnos: al pasar de ronda). **Queda por decidir** (P436): la Cola y la Resina se resisten con
  Fuerza al dispararse y con Res.CC lo que queda en el piso.
- **✅ resuelta (2026-12-01) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Resina de árbol negro y Arena movediza (con las trampas de arena de varita)** (solo un estado). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Resuelta con la P432** (dueño, 2026-12-01: «hace poco ya definimos que todas las zonas que tienen una activación por ronda deben suceder siempre en
  el turno del personaje que activó esa zona… las tiradas se hacen solo una vez por ronda»): la Resina, como la Brea; la Arena movediza (y las trampas de arena de
  varita) es una superficie (por paso / por estar parado): queda como está (P432 b).
- **✅ resuelta (2026-12-01) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Varita del aceite y Varita del farol** (solo un estado). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Resuelta con la P432** (dueño, 2026-12-01: «hace poco ya definimos que todas las zonas que tienen una activación por ronda deben suceder siempre en
  el turno del personaje que activó esa zona… las tiradas se hacen solo una vez por ronda»): el aceite es una superficie y el farol es de visión: quedan como están (P432 b).
- **✅ resuelta (2026-12-01) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Varita de arena movediza (y la mayor) y Varita de la luz flotante** (solo un estado). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  **Resuelta con la P432** (dueño, 2026-12-01: «hace poco ya definimos que todas las zonas que tienen una activación por ronda deben suceder siempre en
  el turno del personaje que activó esa zona… las tiradas se hacen solo una vez por ronda»): la arena movediza es una superficie y la luz flotante es de visión: quedan como
  están (P432 b).
- **✅ hecho (2026-12-01) — Probar: 🔥 la Suela gruesa en el texto y la cuenta del Muro de fuego** (2026-11-23): nadie de la partida tiene Suela gruesa; el
  texto la nombra y el mapa la resta (prueba automática), sin clics.
  **Ya no aplica:** el Muro (la habilidad y la varita) es de piso y aire desde el 2026-11-25, así que la Suela gruesa no lo frena ni se nombra.
- **✅ hecho (2026-12-01) — Probar: 🔥 resistencia al fuego negativa (vulnerable) en el Muro de fuego** (2026-11-23): el texto «−2, vulnerable» solo con la
  prueba automática.
  **Probado con clics (2026-12-01, el Muro de fuego del Mago · Piromante, GM):** Tanque con −2: el cartel dice «−2, vulnerable: le entra de más»; sacó 8 y le
  entraron 10; la Mesa, «+ Resistencia al fuego (vulnerable)» sin el número; «es débil al fuego» queda marcado.
- **✅ hecho (2026-12-01) — 🔥 El cartel verde del daño de una zona dice «no hay nada que resistir»** (visto en las capturas del 23/11): en el cuadro del duelo del
  daño del Muro de fuego, el cartel grande de abajo sigue diciendo «no hay nada que resistir: se aplica», aunque la cuenta resta la resistencia al
  fuego. Que diga algo coherente con lo nuevo (por ejemplo «no se puede esquivar: se aplica»).
  **Hecho:** sin tirada de por medio y con daño, el cartel dice «no se puede esquivar: el daño entra (si tiene resistencia, ya está restada)»; sin daño,
  «sin tirada de por medio: se aplica» (comun/duelo.js).
- **✅ hecho (2026-12-01) — Probar: 🔥 el cartel de la zona visto por el bando rival** (2026-11-23): el cartel lo ve solo la pantalla que lo resuelve (la del
  dueño del personaje, o la del GM para un creep), o sea siempre su bando; el texto sin número («es resistente») sale cuando el GM resuelve por un
  personaje (🎮 el control). Solo con la prueba automática.
  **Ya no aplica igual:** desde el 2026-12-01 el GM ve el número de todos; el cartel lo resuelve siempre la pantalla del bando de quien lo recibe.
- **✅ hecho (2026-12-01) — Probar: 🔥 inmune y vulnerable sin número, a la vista del rival** (2026-11-23): «es inmune al fuego» y «(es vulnerable: le entra de
  más)» y la fila «+ Resistencia… (vulnerable)» del cuadro, solo con la prueba automática.
  **Probado con clics (2026-12-01, el Muro de fuego del Mago · Piromante, GM):** Support inmune: el cartel dice «es inmune al fuego», 0 de daño y el cartel
  flotante «¡es inmune al fuego!». Sin número a la vista del rival: la Mesa (la ven todos) no muestra el número. Desde el 2026-12-01 el GM ve los
  números de todos, así que el cartel «sin número» ya no le sale a nadie que resuelva (un jugador no resuelve el cartel de un creep).
- **✅ hecho (2026-12-01) — 🔥 Ajustes de la Varita del muro de fuego y del texto de la resistencia** (dueño, 2026-11-23):
  1. **El GM ve el número de la resistencia de los jugadores** (cartel, renglón de «Empieza tu turno», cuenta del daño): «el GM está bien que lo
     vea; el tema son los jugadores a los creeps». Los jugadores siguen sin ver el número de los creeps.
  2. **La varita pasa a 2d4** de daño de fuego directo («un d4 sin quemadura ni nada me parece muy poco»): catálogo, textos y las varitas ya en
     mochilas.
  3. **«Lo frena en parte su resistencia al fuego»** en vez de «lo frena su resistencia al fuego», en todos los textos donde aparezca («si dice "lo
     frena" se puede interpretar como que lo frena completamente»). El caso inmune sigue diciendo «es inmune».
  **Hecho:** (1) el GM ve el número de todos (`Combatiente.verResDe`: el GM, siempre; un jugador, el de los personajes); (2) la varita hace 2d4 (catálogo y
  las que ya están en las mochilas, `ITEMS_AL_DIA`); (3) «lo frena en parte» / «lo frenan en parte» en el cartel, el renglón de «Empieza tu turno» y los
  textos del Muro (ZonaDetalle.frenoCorto, el Meteoro). Pruebas automáticas al día (1406 en verde).
- **✅ hecho (2026-11-30, con el de «Empieza tu turno», P428 6) — 🪟 La tarjeta de la Crónica «X está en <zona>…» queda «tirando» para siempre después de recargar** (visto en la prueba del
  23/11): al recargar con una zona pendiente, la tarjeta de la Crónica no se cierra nunca. Que se cierre o se ponga al día sola. **Origen:** la tarjeta la
  cerraba solo la pantalla que la abrió (en memoria); al recargar nadie la cerraba. Ahora la pantalla nueva cierra las que dejó la de antes («⟳ Quedó sin
  resolver: se recargó la pantalla») y la zona vuelve con su tarjeta nueva; al terminar el combate se cierran las del cartel. De paso, el cartel recuperado
  ya no depende de que la hora de la compu coincida con la del servidor (con el reloj atrasado volvía sin el renglón de la zona). Probado con clics.
- **✅ hecho (2026-12-01) — Probar: 🔥 la resistencia 0 de un creep en la pantalla del GM** (2026-11-23, P300): el cartel de una zona sobre un creep sin resistencia,
  visto por el GM, tampoco la nombra; solo con la prueba automática (con clics se vio un personaje).
  **Probado con clics (2026-12-01, el Muro de fuego del Mago · Piromante, GM):** Liviano con 0: el cartel no la nombra («le entra 3d4 de daño de fuego y Quemadura»);
  6 → 6. El aviso decía «6 − Defensa 0»: ahora «6 de daño directo a la vida».
- **✅ hecho (2026-12-01) — 🙈 La zona de un creep que le pega a un jugador escondido no tiene que delatarlo ante el GM (P326)** (prueba con clics,
  **Actualizado por la P345 (dueño, 2026-11-25), reemplaza lo de abajo de la P326:** el GM **no ve nada** (ni la tirada, ni la Mesa, ni la Crónica,
  ni el cuadro del duelo) y el daño de la zona del creep sobre el escondido lo **tira la pantalla del escondido**, visible solo para su bando (como la P342 c).
  2026-11-24): hoy, con Blanco J1 en Sigilo sobre el Muro de fuego de un creep, el daño (3d4) va al cuadro del duelo y lo tira el GM; y el GM ve en
  la Crónica «Blanco J1 está en Muro de fuego…» y en la Mesa el daño con el nombre. El GM sabe que J1 está escondido (está bien), pero así sabe
  **dónde**. Lo mismo vale para cualquier zona con daño de dados del GM (y probablemente al entrar caminando, no solo al empezar el turno). Dónde:
  `vtt-hexgrid/js/08` (`zonaResolverBanner`: `porDuelo` mira solo `t.oculto`; `zonaMomentoAbrir` no marca `datos.escondido`; `danoDirectoAvisar`,
  la línea de la Mesa), `zonaCartelAntes` («El daño lo tira Blanco creep»). Esperar la respuesta de P326; no tocar lo de la tabla de turnos.
  **Hecho (2026-12-01):** lo que el mapa aplica solo ya iba oculto (P342 c: la tirada para resistir, el daño fijo, el estado, la Crónica y la Mesa, para
  su bando). Faltaba el **daño con dados**: con uno escondido y la zona de un creep, ya no va al cuadro del duelo (lo tiraba el GM): se tira en la pantalla
  del escondido, con la línea de la tirada en la Mesa marcada (solo su bando), y el cartel dice «El daño se tira acá, en tu pantalla: lo ve solo tu
  bando» (`escondidoDeRival`, js/08; `tiraAca`, comun/zona-detalle.js). Probado con dos pantallas (Blanco J1 en Sigilo en el Muro de fuego del Mago: el
  GM no abre el cuadro del duelo ni ve la línea; Jugador 1 ve su 3d4 y el daño; si se delata por el daño, desde ahí todo a la vista, como siempre).
- **✅ hecho (2026-12-01) — 🔥 El renglón de una zona lee la resistencia de una invocación (P331 decidida)** (dueño, 2026-11-24): hoy, con una invocación en
  resistencia 0, el renglón igual dice «lo frena su resistencia al fuego» porque no lee su número; que lo lea, y con 0 no la nombre (como P300).
  **Hecho:** el cartel y el renglón leen la resistencia propia de la invocación (la leída de la ficha de su dueño, `invLeidas`; si todavía no se leyó,
  se pide y queda para la próxima), y con 0 no la nombran (vtt-hexgrid/js/08).
- **✅ hecho (2026-12-01) — 🔥 Recargar en el medio del turno vuelve a ofrecer una zona ya tirada** (visto el 2026-11-25): si «▶ Empieza tu turno» tardó (otro
  cartel de zona abierto más de 15 s) la zona sale en su cartel aparte; si después se recarga la página antes de cerrar la ventana, la zona vuelve a
  aparecer como renglón y se puede tirar dos veces. Pasa con cualquier zona de «al empezar el turno» (también el Muro).
  **Hecho:** al empezar a resolver una zona, el navegador anota «esta zona, este token, esta ronda» (`zonaTiradaMarcar`, localStorage, se borra solo a
  las 6 h); al recargar, «al empezar el turno» no la vuelve a ofrecer (`zonaTiradaYa`). Probado: la marca sobrevive a la recarga. **Falta con clics** el
  escenario entero (un turno con una zona en su cartel aparte y recargar): va con la tanda de pruebas del fuego.
- **✅ hecho (2026-12-01) — 🔥 Al terreno incendiado lo frena la resistencia al fuego (P338 decidida)** (dueño, 2026-11-25): hoy su daño fijo va directo a la
  vida sin restar la resistencia al fuego; que la reste, como las demás zonas de fuego (y que el renglón / «Ver detalle» lo digan, P300/P331).
  **Hecho:** el terreno incendiado resta, en parte, la resistencia al fuego como las demás zonas de fuego (vtt-hexgrid/js/08: ya no se le saca el
  elemento); el renglón y el cartel lo dicen. Pruebas automáticas al día.
- **✅ hecho (2026-12-01) — 🔥 El Muro de fuego siempre con fuego amigo** (dueño, 2026-11-27: «que el muro de fuego siempre tenga fuego amigo»): el muro (de
  la habilidad, de la Varita del muro de fuego y el de un creep) le pega a cualquiera que lo cruce o empiece su turno adentro, aliados de quien lo puso
  incluidos (y él mismo), como la regla general de que lo de área tiene fuego amigo (2026-10-03). Revisar hoy qué hace cada uno y que todos lo cumplan;
  textos al día (habilidad, varita, «Ver detalle», cartel).

  **Hecho:** la habilidad de creep, la Varita del muro de fuego (y las copias guardadas en creeps y mochilas) ponen la zona con fuego amigo
  (`zonaAmiga`): le pega a cualquiera que la cruce o empiece su turno adentro, aliados de quien la puso incluidos; a quien la puso no (como toda
  área, la regla general). Textos al día. Probado con clics (GM: el Muro de fuego del Mago, con el flujo real: la zona queda con fuego amigo y le
  aplica a un creep aliado y a un personaje).
  **Y también a quien lo puso** (dueño, 2026-12-01: «agregalo»): la marca `autor` va adentro de `zonaEstado` (las reglas de Firestore no dejan un campo
  nuevo en las zonas); `zonaAplicaA` la lee. Probado con clics (el Muro del Mago le aplica también al Mago).
- **✅ hecho (2026-12-03: los botones de la forma seleccionada —⚙, 📌, 🔁— reciben el clic antes que lo de abajo —un dibujo, un token— y ya no marcan la casilla de abajo con el cartel «⬡ Hexágono…»; `elementoBotonEn`, vtt-hexgrid/js/06 y js/104. Probado: clic en el ⚙ de una Flor → se abre «Editar elemento» y la casilla marcada no cambia; antes saltaba a la casilla de debajo del botón) — ⚙ El engranaje de una forma no se puede apretar: se seleccionan los hexágonos del suelo** (dueño, 2026-12-01, con captura: «cuando
  quiero apretar el engranaje para editar la forma, no me lo permite, se seleccionan los hexágonos del suelo»). Revisar que el ⚙ de una forma
  seleccionada reciba el clic antes que el mapa.
- **✅ (2026-12-04, con clics: el GM le puso «El carruaje» y una descripción a una forma sólida desde el ⚙; el cartel de arriba, el globo al pasar el mouse y «Ver detalle» de la casilla lo muestran, para el GM y para J1; una forma invisible del GM con nombre no le aparece a J1. Sin las reglas nuevas guarda lo demás y avisa; **falta que el dueño pegue las reglas** y probar que el nombre quede guardado) — 🏷 Las formas con nombre y descripción** (dueño, 2026-12-01: «quisiera agregarle a la configuración de las formas la posibilidad de
  ponerle un nombre y una descripción en texto»): en el ⚙ de una forma, dos campos (nombre y descripción); que se vean al pasar el mouse o en «Ver
  detalle» de la casilla. (Ojo: las reglas de Firestore limitan los campos de los elementos; si hace falta un campo nuevo, el dueño tiene que pegar
  las reglas en la consola.)

- **✅ (2026-12-03, la invocación con clics: la Abeja de prueba con resistencia al fuego 2 entra al Muro de fuego del Mago; su cartel, en la pantalla de J1, «lo frena en parte su resistencia al fuego 2»; sacó 6, le entraron 4 (30 → 26); el GM lee «6 − Resistencia al fuego 2 → 4», el jugador sin el número) — Probar: 🔥 el Muro de fuego sobre un creep y sobre una invocación con resistencia al fuego** (2026-11-23): con clics, solo un
  personaje; el creep (el número solo en la pantalla del GM) y la invocación (sin número en el cartel) van por la misma función.
  **El creep, probado (2026-12-01):** Warrior con 2: el cartel «lo frena en parte su resistencia al fuego 2», sacó 10 y le entraron 8; el aviso decía
  «10 − Defensa 2»: ahora «− Resistencia al fuego 2» (y sin el número para un jugador). **Falta la invocación.**
- **✅ (2026-12-03, con clics: el Warrior con resistencia 2 cruza el Muro del Mago arrastrado de 16·6 a 12·6, sin quedarse: cartel con la resistencia, sacó 9 y le entraron 7; la Varita, en la prueba de abajo) — Probar: 🔥 el Muro de la habilidad al cruzarlo (sin terminar adentro) y la Varita al empezar el turno, con resistencia** (2026-11-23):
  van por el mismo cartel y la misma cuenta que los otros caminos probados; con clics no se hizo esa combinación.
- **✅ (2026-12-03, con clics: Blanco J1 con resistencia 2 pone la Varita encima suyo; al empezar su turno, el renglón de «Empieza tu turno» dice «le entra 2d4 de daño de fuego (lo frena en parte su resistencia al fuego 2). El daño lo tira Blanco J1»; primero «✔ Aplicar», después «Tirar el daño»: sacó 3, le entró 1 (50 → 49), una sola tirada) — Probar: 🔥 la Varita del muro de fuego al empezar el turno adentro, con resistencia** (2026-11-23): el renglón de «Empieza tu turno»
  usa el mismo texto que el cartel (probado al cruzarla); esa combinación no se hizo con clics.
- **✅ (2026-12-03, con clics: Blanco J1 cruza el Muro del Mago en el turno de J2 y le queda la Quemadura; al empezar su turno: «Quemadura: le llegó fuera de su turno, así que este turno no le cuenta ni le pega (ya pegó al llegar) — sigue con 3 turnos») — Probar: 🔥 el renglón «le llegó fuera de su turno» con el texto final** (2026-11-23): con clics se vio con la primera redacción («se lo
  pusieron fuera de su turno… ya pegó al ponérselo»); la final («le llegó… ya pegó al llegar») solo con la prueba automática.
- **✅ (2026-12-03, con clics: Blanco J2 tira el Chorro por la Abeja de prueba (vuela: no le hace nada) y Blanco J1 en Sigilo (su cartel; lo tira J2, J1 lo aplica: 50 → 48, una sola tirada); otro sobre el Warrior y el Tanque: el cartel de siempre en el GM, 4 − Def.Esp 1 = 3 y 3 − 2 = 1. **Visto:** el daño sobre el escondido lo tira J2 en un duelo que el GM ve entero → P449) — Probar: 🌋 el Chorro de lava sobre un escondido, sobre un creep y sobre quien vuela** (2026-11-25): con clics se probó solo un
  personaje a la vista. El escondido va por el camino de siempre (P326, en cola aparte); el creep y quien vuela (no lo toca: es del piso), solo con
  la prueba automática.
- **✅ (2026-12-03, con clics, en narrativo: la Fogata de Blanco J2 sobre el Warrior y el Chorro de lava sobre el Tanque y el Liviano; al poner la Fogata no pegó; con «⟳ Pasar de ronda» cada uno recibió su daño una sola vez: Warrior 2, Tanque 0, Liviano 1) — Probar: 🔥 la Fogata y la lava sin orden de turnos** (2026-11-25): sin orden (narrativo) tienen que pegar al pasar de ronda, como el
  Muro; no se probó con clics.
- **✅ (2026-12-03, con clics: la zona en su cartel aparte en la pantalla de Blanco J1; tiró y aplicó 4 (50 → 46) y recargó antes de cerrar: al volver solo estaba el resultado del duelo («Listo, cerrar»), sin volver a ofrecerla y con una sola tirada en la Mesa) — Probar: 🔁 recargar en medio del turno con una zona ya tirada** (2026-12-01, del arreglo de ese día): un turno con una zona en su
  cartel aparte (la ventana «Empieza tu turno» tardó), tirarla y recargar antes de cerrar: no tiene que volver a ofrecerla.
- **✅ (2026-12-04, con clics: el Warrior y el Tanque entran juntos al Muro de fuego del Mago; el del Warrior va derecho al cuadro del duelo (sin el cartel «le toca a»), el del Tanque espera en fila y recién sale cuando se cerró el cuadro y el resumen del primero; nunca un cartel encima del cuadro. Las zonas con algo que resistir siguen con su cartel, que también espera a que no haya un cuadro abierto en esa pantalla. Queda aparte lo de la ventana «Empieza tu turno» con el cartel ya usado a la vista) — 🪟 Revisar los menús superpuestos de las zonas con daño** (dueño, 2026-12-01: «anotá al final de la cola revisar todo este caso de los
  menús superpuestos»): hoy, con una zona con dados (el Muro de fuego), cada blanco tiene dos pasos (el cartel «le toca a X» con «Aplicar» y después el
  cuadro del duelo); si caen dos a la vez, el cartel del segundo aparece encima del cuadro del primero. Ideas: ir directo al cuadro del duelo (sin el
  cartel) y que el siguiente cartel espere a que se cierre el cuadro anterior.
- **✅ (2026-12-03, con clics, con la Nube de veneno. **De un jugador**: la de Blanco J1, el Warrior la pisa en el turno de J2 (tira Res.Esp, Veneno 3); orden J2, J1, Warrior en dos rondas: una sola tirada al empezar el turno de J1 en cada ronda (Veneno 3 → 6 → 9), nada al empezar el Warrior ni en el Mantenimiento. **Del GM**: Blanco J1 la pisa; nada al empezar J1 ni el Warrior; una sola tirada al pasar a la ronda 2 (en la pantalla de J1, Veneno 3 → 6); nada al empezar J1 en la ronda 2. **Visto:** mientras sale el cuadro «✔ Aplicar» del veneno, el cartel «le toca a…» de arriba sigue a la vista con su botón ya usado: entra en «🪟 Revisar los menús superpuestos») — Probar: 🔁 la Brea, la Cola, la Resina y la Nube de veneno pegan al turno de quien las puso** (2026-12-01): una trampa de un jugador,
  alguien que sigue encima: una vez por ronda, al empezar el turno de quien la puso (no en cada Mantenimiento); una del GM, al pasar de ronda.

- **✅ (2026-12-03, con clics: Blanco J1 suelta los Pedos al lado de su Abeja de prueba (la invocación: tira J1 su Ef.Esp, la Abeja resiste en la pantalla de J1, daño y d20); el GM se va a «Prueba · R4 M4» y pasa de ronda: a los 5 s la pantalla de J1 pide la tanda de la Abeja. **Arreglado:** esa tanda quedaba esperando para siempre aunque el GM volviera al mapa (los duelos de un área los arma la pantalla del GM que está en ese mapa, y solo lo revisaba cuando cambiaba alguna área); ahora, al volver el GM a un mapa, retoma lo que quedó esperando ahí (`areasAvanzarGM`, js/13, desde js/09): una sola tirada nueva de Ef.Esp de J1 para ese Mantenimiento y la resistencia de la Abeja. Mientras el GM no vuelve, espera; pasados 5 minutos se cierra sola, como toda área trabada. Con un escondido adentro, sin probar) — Probar: 💨 los Pedos en el Mantenimiento con el GM mirando otro mapa** (2026-11-25): la tanda la arma la pantalla del GM; si está
  en otro mapa, a los 5 s cada pantalla pide la suya (con la misma tirada de ese Mantenimiento). No se probó con clics; tampoco con un escondido
  adentro (P326) ni con una invocación.
- **✅ hecho (2026-12-03) — Probar: ☠ la Varita de miasma sin orden de turnos y sobre un creep** (2026-11-25): sin orden (narrativo) tiene que pegar al pasar de
  ronda; sobre un creep (la tira un jugador), el cartel de siempre del GM. Con clics se probó solo un creep tirándola sobre dos personajes.
  **Visto con clics en «Prueba · General»** (modo narrativo, sin orden de turnos): Blanco J2 la tira sobre el Warrior (creep). Al pasar de ronda
  (⟳ Mantenimiento) al GM le sale una sola vez el cartel de siempre («Para resistir: Veneno (4 turnos) y 1d4 de daño tóxico… 🎲 Tirar Res.Esp»):
  una vez el Warrior no resistió (Ef.Esp 4 contra Res.Esp 1): 2 de daño directo (35 → 33), la chance del Veneno a la vista en la Mesa («50 %, sale
  con 4, 5 o 6 en 1d6», salió 2: no entró) y el Resumen del duelo; otra vez resistió (Res.Esp 7 contra 4) y no le pasó nada. Sin errores.
- **✅ hecho (2026-12-03) — Probar: ☠🔥 las Nubes tóxicas y la Mina napalm sin orden de turnos y sobre una invocación** (2026-11-25): sin orden (narrativo)
  tienen que pegar al pasar de ronda; la Nube de la clase sobre una invocación o con un escondido adentro (P326); la Nube de un creep sobre una
  invocación (renglón de «Empieza el turno de…»). Con clics se probó todo con orden de turnos, sobre personajes y creeps.
  **Visto con clics en «Prueba · General»** (modo narrativo, sin orden de turnos; GM y Jugador 2). (1) **La Nube tóxica de la clase** de Blanco J2
  sobre el Warrior: al ponerla, el duelo de siempre (Especial contra Res.Esp; cuando no resistió, Veneno ×3); al ⟳ pasar de ronda le vuelve a tirar
  (si resistió) o, ya envenenado, «☠ Nube tóxica: Warrior · Hachero — Veneno 3 → 4» en la Mesa. (2) **La Nube tóxica de un creep** (el Debuffer, por
  el GM) sobre la **Abeja de prueba 2** de J2: al ponerla, Ef.Esp contra Res.Esp, 2d4 tóxico directo (30 → 25) y Veneno ×3 (la pantalla de J2
  resuelve lo de su invocación); al pasar de ronda, «Veneno 3 → 4». (3) **La Mina napalm** del GM: la Abeja 2 la pisa caminando, se frena ahí, 2d6
  de fuego directo (30 → 24) y queda el piso ardiendo; al pasar de ronda, a J2 le sale el cartel «le entra 1d6 de daño… lo tira GM», el GM tira y
  entra con la Defensa especial y la resistencia (24 → 22). Sin errores. Notas: el Veneno pega apenas entra (−3 con 3 stacks), como dice
  `comun/CLAUDE.md` («lo que se dispara pega al aplicarse»). No se probó un escondido adentro de la Nube de la clase (el renglón pedía una u otra).
- **✅ hecho, con un arreglo (2026-12-03) — Probar: 🔥 el terreno incendiado y las zonas del asistente sin orden de turnos, y una zona del asistente con estado** (2026-11-25):
  sin orden (narrativo) tienen que pegar al pasar de ronda; una zona del asistente solo de piso con un estado y resistencia (una tirada al entrar
  aunque dé varios pasos; el daño, una vez por paso); una que «solo importa moverse» (sin el golpe al empezar el turno); que quien levita cruce las
  Brasas sin que le peguen. Con clics se probó todo con orden de turnos y daño sin estado.
  **Visto con clics en «Prueba · General»** (modo narrativo, sin orden de turnos; GM, Jugador 1 y Jugador 2; las zonas, del asistente del GM, y un
  terreno incendiado de los viejos). (1) **Brasas** (de piso, 1d4 de fuego): la Abeja de prueba (vuela y levita) la cruza de punta a punta y no le
  pasa nada. (2) **Una zona de piso con estado y resistencia** (Lento 2 turnos, Agilidad contra 5, 1d4): Blanco J1 entra y da dos pasos adentro: una
  sola tirada de Agilidad; si no resiste, el daño una vez por paso (dos 1d4) y el Lento; si resiste, nada en ninguno de los dos pasos. Al ⟳ pasar
  de ronda, otra tirada y, si no resiste, el daño y el Lento otra vez. (3) **Una de «solo importa moverse»** puesta bajo Blanco J2: al pasar de ronda,
  nada. (4) **El terreno incendiado** en la misma casilla de J2: al pasar de ronda, «le entra 3 de daño de fuego» (50 → 47) y la línea en la Mesa.
  **El arreglo:** al dar el segundo paso, la pantalla del jugador volvía a anotar en la zona que ya lo había resuelto y las reglas lo rechazaban
  («No se pudo anotar zonaResueltos: Missing or insufficient permissions» en la consola; no cambiaba nada del juego). Ahora anota solo lo que falta,
  de a uno (`zonaResolverBanner`, js/08). Con el arreglo, sin errores.
- **✅ hecho, con un arreglo (2026-12-04) — Probar: 💤 el Gas adormecedor y el Gas somnífero con lo que no se probó con clics** (2026-11-25): sin orden de turnos (narrativo:
  tienen que pegar al pasar de ronda), el **Gas somnífero** (Exhausto, Res.CC contra 9, se dispara solo en el centro), un **creep** adentro (el
  cartel de siempre en la pantalla del GM, no un renglón), alguien que **entra** a la nube ya puesta y se mueve adentro (una sola vez por ronda), y
  la puesta al día de una copia vieja en una **mochila** y en el **cinturón** de un personaje o de un creep. Con clics se probó el Gas adormecedor
  con orden de turnos sobre dos personajes, una invocación que vuela y un escondido.
  **Visto con clics en «Prueba · General»** (modo narrativo, sin orden de turnos; GM y Jugador 2). Blanco J2 pone un **Gas somnífero**; el GM lleva
  al Tanque pasando por una casilla de al lado (no se dispara) hasta el centro: se dispara, Res.CC contra 9 en la pantalla del GM (el cartel de la
  trampa, no un renglón), no resiste → Exhausto 2 turnos, y queda la nube en el aire en las 7 casillas. El GM mete al Warrior en la nube: una
  tirada de Res.CC (no resistió → Exhausto); lo mueve dos casillas más adentro: nada más en esa ronda. Al ⟳ pasar de ronda, los dos vuelven a tirar
  (uno no resistió: «Exhausto: ya lo tenía, vuelve a 2 turnos»; el otro resistió). **La copia vieja** (sin cómo pega la nube) en la mochila (Gas
  adormecedor) y el cinturón (Gas somnífero) de Blanco J1: al abrir su ficha salen al día. En el cinturón de un creep, GM Tools la ponía al día,
  pero **el mapa del GM no** (lee los creeps antes de tener el catálogo, que llega con las piezas de la Botonera): si el creep la usaba desde
  las Acciones del mapa, la nube salía con la regla vieja. **Arreglo:** cuando llega el catálogo, el mapa pone al día el equipo y el cinturón de
  ese creep (`actualizarEscuchasCreeps`, js/09). Con el arreglo, la del Warrior sale al día. Sin errores.
- **✅ (2026-12-04: el Aceite ya se resistía con Agilidad también en el charco; la Nube de veneno, la b del dueño: a quien ya tiene Veneno, la nube no le tira ni le hace daño, le suma 1 stack, como la Nube tóxica — `zonaModo.sumaUno` en el catálogo, pasa a la zona, js/08 `zonaSoloSuma`; las copias en mochilas se ponen al día solas. Probado con clics: Blanco J1 la pisa, falla Res.Esp, Veneno 3; al pasar de ronda, «Veneno 3 → 4» sin tirada) — 🔥 Zonas que pegan «en cada Mantenimiento», de a dos (P295): Nube de veneno y Aceite resbaladizo** (solo un estado). Dueño, 2026-11-23: «verlas una por una… de a dos». Contarle qué hace cada una hoy y si conviene pasarla a «al empezar el turno de quien está adentro» (como el Muro de fuego); programar lo que elija.
  Lo que ya se le contó (2026-11-25): la Nube de veneno es de aire, Veneno ×3, Res.Esp contra 9; el Aceite es de piso, Sentado, **al dispararse se
  resiste con Agilidad contra 7 pero el charco que queda con Res.CC contra 7** (error probable: recomendado Agilidad en los dos). Dudas abiertas:
  1) Nube de veneno, si ya está envenenado y vuelve a fallar: (a) +3 stacks, (b) +1 stack como la Nube tóxica (recomendado), (c) vuelve a 3.
  2) Aceite (solo piso): ¿también en cada paso adentro (recomendado) y sin que lo frene la Suela gruesa (recomendado: la Suela es para daño del piso)?
  **2026-12-01:** el momento ya quedó resuelto con la P432 (la Nube de veneno pega una vez por ronda al turno de quien la puso; el Aceite es una
  superficie y queda como está). Quedan: el Aceite, ¿Agilidad también en el charco? (como la P436, recomendado) y la Nube de veneno si vuelve a fallar.
- **✅ hecho (2026-12-04) — Probar: 🙈 P342 con el daño fijo de una zona (terreno incendiado), el +1 stack de la Nube tóxica y el GM con 👁** (2026-11-25): van por
  el mismo contexto (prueba automática), sin clics.
  **Probado con clics (2026-12-04, «Prueba · General», GM, Jugador 1 y Jugador 2):** Blanco J2 en Sigilo y con Veneno ×3, adentro de la Nube tóxica de un
  creep y de un terreno incendiado (3 de daño fijo). **Dos arreglos:** (1) la Nube tóxica de un creep (zona «por duelo») le abría el cuadro del duelo al
  GM con el ojo apagado (lo tiraba él y veía la Mesa con el nombre): ahora un jugador escondido en la zona de un creep o del GM va por el cartel de
  siempre, en su pantalla (`zonaDueloEscondido` / `zonaEsDueloPara`, js/112; js/08: el motor de zonas y la nube recién puesta). (2) Con dos zonas
  seguidas en la misma ronda (el +1 del Veneno y después el terreno), la segunda perdía la marca y dejaba «Un personaje oculto · Terreno incendiado»
  a la vista: el contexto de lo oculto ahora espera a lo que arrancó adentro (js/130). **Visto:** al poner la nube, J2 tira su Res.Esp en su cartel
  (todo `oculta-pj`); el GM sin 👁 no ve nada (ni cuadro, ni Mesa, ni Crónica). Al pasar la ronda: el +1 stack (Veneno 6 → 7) y el terreno (3 de fuego)
  en la pantalla de J2, marcados; el GM con 👁 los ve con el nombre. Si el daño le gana al Sigilo, se delata y desde ahí todo a la vista (como siempre).
  De paso: el reporte del Mantenimiento de J2 («Turno 23 · Veneno: 3 → 2 turnos») lo ve el GM igual (dice que está envenenado, no dónde), como antes.
- **✅ (2026-12-01) — 🧹 Descripciones cortas de las habilidades de creep: 💪 Choque pesado** (eran 34, no 2: todas las de la etiqueta «choque pesado» menos Contraataque, que ya estaba). Hecho: la tabla `SINTESIS` de comun/skills-creep-base.js (descripción corta con el costo + «📋 Detalle»), que se aplica al armar el catálogo (también a las de plantilla: Remate, Ir por el herido, los golpes anunciados, las de romper armadura); 27 textos reemplazados además en su lugar. Las copias guardadas en los creeps se arman de nuevo desde la receta si siguen con el texto viejo (CreepCalculo.migrarPielYMisiles, `h.sintesis`; corre donde está el catálogo: GM Tools). Probado: el Warrior y el Tanque de «Prueba · General» quedan al día. Antes: (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: 🛡 Tanque** (unas 17) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: 🗡 Choque liviano** (unas 20) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: 🏹 Rango** (unas 12) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: 🔮 Mago** (unas 24) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: ✚ Support** (unas 18) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: 🕷 Debuffer** (unas 22) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01, todas juntas: dueño, «tómate este rato para actualizar todas las habilidades de creeps») — 🧹 Descripciones cortas de las habilidades de creep: 🐾 Bestia** (unas 17) (dueño, 2026-12-01: «el resto de las habilidades de creep las vas a anotar al final de la cola como tareas individuales; por cada rol de creep es una tarea y la vamos a ir haciendo así de a una»): las habilidades de creep auditadas de este rol con la descripción larga, al estilo aprobado (descripción de una o dos oraciones con el costo; el resto en «📋 Detalle», un renglón por cosa, ⚙/✋ al final). Sin cambiar ninguna regla. Las copias guardadas en los creeps: revisar que se pongan al día.
- **✅ (2026-12-01) Todas las habilidades de creep, sintetizadas** (175 en la tabla `SINTESIS` de comun/skills-creep-base.js, por rol; 131 textos reemplazados
  además en su lugar; las copias guardadas en los creeps se ponen al día en GM Tools, al final de CreepCalculo.migrarPielYMisiles). Las pruebas que leían
  frases de la descripción ahora miran descripción + «📋 Detalle» (`txtHab` en comun/pruebas.html). Vistas al día en los 7 creeps de «Prueba · General».
- **✅ hecho (2026-12-02) — 🧹 La descripción corta de la ☠ Nube tóxica de creep** (2026-12-01; la corta va en SINTESIS y `NUBE_TOXICA_CREEP.detalle`, el texto largo, queda de paso para las copias muy viejas: vieja → larga → corta): quedó larga a propósito: su texto vive en `Combatiente.NUBE_TOXICA_CREEP`
  (con la puesta al día de las copias viejas, `migrarLuzSanadora`); acortarla es tocar esa constante y su prueba, con cuidado.
- **✅ hecho (2026-12-02) — 🧹 Descripciones cortas de las pasivas** (7 con la descripción larga) (dueño, 2026-12-01: «y después las descripciones de las pasivas, también al final de la cola»): el mismo estilo que las habilidades.
- **🔮 Telekinesis (P438), por etapas** (dueño, 2026-12-01: «vamos haciéndola por etapas»):
  - **✅ Etapa 1 (2026-12-01):** la habilidad auditada (10 SP y 3 No2; Efecto especial contra Fuerza) y el arrebato: lo que tiene en la mano (arma, escudo
    u orbe; nada natural) queda flotando al lado suyo, en la casilla libre más cercana al mago, con el halo violáceo en espiral y el hilo de luz hasta el
    mago (`vtt-hexgrid/js/147-telekinesis.js`; el control viaja adentro del ítem, `_tele`); nadie la levanta con el clic de siempre. Probado con clics
    (Blanco J1 le arrebata el Hacha al Warrior · Hachero: sale de su equipo y flota con el halo).
  - **✅ Etapa 2 (2026-12-01):** quien maneja al mago toca el arma flotando y elige «🔮 Moverla» (casillas libres dentro de su Rango, marcadas; 1 No2
    del mago por casilla) o «⚔ Atacar» (cuerpo a cuerpo: pegado al arma; de rango: dentro del Rango del mago): un duelo con PdG.Esp contra Evasión o
    Parry (sin Parry contra un arco); daño = dados del arma + su daño fijo + el Ef.Esp del mago, físico (lo frena la Defensa); cobra los No2 del
    ataque del arma (el primero del turno Tipo ÷ 2) y 1 SP por No2. Un escudo o un orbe no atacan. Probado con clics: Blanco J1 ataca con el Hacha
    flotando al Warrior (PdG.Esp 7 contra Evasión 3, daño 6 − Defensa 5 = 1 a la vida; pagó 4 No2 y 4 SP). Moverla desde el jugador necesita la
    regla nueva de `elementos` (🔮 Telekinesis, en `firebase/firestore.rules`): ✅ el dueño la pegó (2026-12-01) y se probó mover desde J1 (1 casilla, pagó 1 No2: 6 → 5).
  - **✅ La animación, corregida (2026-12-01, dueño):** el hilo ondula (suave); al elegir el objetivo, un haz va del mago al objetivo y lo envuelve en
    luz, y recién ahí se abre el duelo (momento `tele-haz`, js/13 espera); al terminar (`tele-fin`, lo publica la pantalla de quien la usó): si falló,
    el haz se deshace en chispas a lo largo del hilo y alrededor del objetivo; si ganó, el arma nace en el centro de quien la tenía (lo tapa),
    envuelta en luz, y se desliza a la casilla de al lado (se dibuja arriba de los tokens mientras dura).
  - **✅ El Bloqueo (2026-12-01, dueño: «podemos resolver lo del bloqueo»):** si el objetivo para el arma flotando con Parry, sigue el Bloqueo como en
    un ataque: el mago tira su **Ef.Esp** (en lugar de la Fuerza; P439) contra el Bloqueo; si pierde el Bloqueo, pasa la mitad del daño. En el duelo de
    habilidades es `hab.conBloqueo = {formula, etq}` (comun/duelo.js). Probado con clics: Blanco J1 ataca al Tanque · Escudero con el Hacha flotando, el
    Tanque gana el Parry, el Ef.Esp le gana al Bloqueo y pasa la mitad (3 a la vida).
    **P441 (dueño, 2026-12-01):** donde un ataque común suma la Fuerza, acá suma la **mitad del Ef.Esp**: en el daño y contra el Bloqueo («½ Ef.Esp»).
  - **✅ Etapa 3 (2026-12-01):** «el Especial del mago es su efecto especial» (dueño). Quien está pegado al arma (no el mago) la toca y elige
    «✊ Recuperarla»: su PdG contra el Ef.Esp del mago para atraparla y su Fuerza contra el Ef.Esp para arrancarla (dos duelos, sin No2); si gana las
    dos, la levanta sin pagar el No2. Al empezar cada turno del mago, quien lo maneja ve el cartel «Pagar 1 SP y conservarla» / «Soltarla». La
    pantalla del GM la deja caer sola con el mago caído, con Stun o sin token. Quien la controla también tiene «Soltarla» en el menú. Caer = vuelve
    al piso como un arma común (se recrea sin el control). Probado con clics: pagar 1 SP (24 → 23), el Warrior la recupera (vuelve a su mano, sus
    No2 quedan igual) y cae cuando Blanco J1 queda con Stun. **⬜ Falta ver** el cartel apareciendo solo al empezar el turno del mago con el orden de
    turnos armado (se probó llamándolo directo). ✅ Visto el 2026-12-01 con el orden de turnos armado: al pasar al turno de Blanco J1, el cartel salió solo. Sale junto a «▶ Empieza tu turno» (los dos a la vista: va a la tarea de los menús superpuestos).
  - **✅ Soltarla (dueño, 2026-12-01):** en el menú del arma flotando, «💨 Soltarla»: el hilo y el halo se deshacen en chispas en todas las pantallas
    (momento `tele-suelta`) y queda en el piso como un arma desarmada (se levanta con el clic de siempre). El cambio va en una sola escritura (crear la
    nueva sin control y borrar la vieja): de a una tardaba ~5 s. Probado con clics desde Blanco J1.
  - **✅ Agarrar cualquier objeto inanimado (2026-12-01, dueño):** al usar Telekinesis, en vez de un rival se puede elegir un **arma en el piso** (sin
    duelo: queda flotando bajo su control, con todo lo de arriba) o un **objeto** (token suelto: una caja) que se lleva a otra casilla dentro del Rango
    del mago, 1 No2 por casilla (si no es suyo, lo mueve la pantalla del GM: momento `tele-objeto`). Lo arraigado (un tótem) queda ✋ a mano. P440.
    Probado con clics desde la Botonera de Blanco J1: agarra el Hacha caída del Warrior y lleva una caja 2 casillas (pagó 2 No2 más los 3 de la habilidad).
    **Queda agarrado (dueño, 2026-12-01, P440):** el objeto queda bajo control hasta soltarlo: el agarre es un elemento que no se ve (`armaItem` con
    `_teleObj`, sin `arma`; js/05 no lo dibuja como casilla, js/07 no lo elige); tocar el objeto abre «Moverlo / Soltarlo»; 1 SP por turno para
    conservarlo; se suelta con Stun, caído o si el objeto ya no está. Probado con clics (agarrar y llevar 2 casillas, volver a moverlo 1, conservar, soltar).
    **Costo (dueño, 2026-12-01):** sobre algo suelto, 5 SP (se le devuelven 5 de los 10 que cobra la Botonera); probado: 24 → 19 → 14 SP.
  - **✅** El botón del duelo decía «Fue»: ahora los atributos van con todas las letras en el duelo (Fuerza, Agilidad, Destreza, Constitución, Especial).

- **✅ 🫳 Bolsillo ajeno para jugadores (habilidad de 🗡 Asalto)** (dueño, 2026-12-02: «revisar bolsillo ajeno… para jugadores. Anotarlo como
  skill de asalto y configurarlo para que robe un consumible que tenga el creep, y si no tiene consumibles, que robe un consumible esencial común»). Hoy
  es una habilidad de creep (le roba a un personaje una unidad del cinturón o, si está vacío, oro: comun/skills-creep-base.js, vtt-hexgrid/js/47).
  Hacer la versión de jugador en la clase Asalto (comun/skills-clase.js): al ganar, se lleva un consumible que tenga el creep (su cinturón); si el
  creep no tiene ninguno, un consumible esencial común del catálogo. Revisar con el dueño lo que no está dicho (costo, tirada —la del creep es su
  Sigilo contra la Percepción, +2 en sigilo y +2 por la espalda—, si se aleja después, si se puede usar contra otro jugador) antes de programarlo.
  - **✅ Hecho (2026-12-04, dueño: «Las 10 primeras, y lo demás como propusiste… un porcentaje chico de robar items de buena calidad o raros»).**
    `asalto-bolsillo-ajeno` (3 SP + 2 No2): Sigilo contra la Percepción de un rival pegado (+2 en sigilo, +2 por la espalda; empate para el ladrón).
    Si gana, una unidad al azar del cinturón y se aleja hasta 3 casillas sin ataque de oportunidad (paga el movimiento). Creep con el cinturón vacío:
    uno de los 10 esenciales de curas (`GeneradorTiendas.ESENCIALES_CURAS`), con 10 % de uno de Buena Calidad y 2 % de uno Raro
    (`Combatiente.roboConsumible`). Contra otro jugador: el cinturón, o si está vacío oro (1d6 × nivel del ladrón), y **solo lo que la víctima tenía**
    (la ficha del robado le manda al ladrón lo que de verdad le sacó: `spec.ladron`). Si pierde, queda Marcado 2 turnos. La Vaquita de San Antonio
    pasó a Buena Calidad. Probado con clics: J1 al Warrior sin cinturón (le llegó un consumible), J1 a J2 sin oro (nada) y con 50 (50 → 49, J1 +1).
- **✅ Tabla de iniciativa en orden alfabético antes de tirar** (dueño, 2026-12-02: «el primer orden de la tabla de iniciativas antes de hacer las
  tiradas tiene que ser alfabético. Después hacen las tiradas… se ordena y todo eso»). En «¡Empieza la batalla!», mientras se trae y se tira
  (fases del GM y de los jugadores), las filas se muestran de la A a la Z; al ordenar, quedan por el número como siempre (vtt-hexgrid/js/146,
  `arranqueRender`). Probado con clics: el GM pasa a Combate y trae los tokens; en el GM y en J1 se ve Abeja de prueba, Abeja de prueba 2, Blanco J1…
  Warrior · Hachero.
- **✅ 🦋 Anillo de la polilla mística** (dueño, 2026-12-02: «quiero crear un anillo de la polilla mística y un anillo de la vaquita de San Antonio…
  empezás el combate con el efecto… solo una vez por combate. Si es que no existe algo parecido ya»). La vaquita ya existía (Anillo de la vaquita de San
  Antonio, Buena, 160, 2026-11-10). La polilla, nueva: `anillo-de-la-polilla-mistica` (Buena Calidad, 150, mod `polillaanillo`; precio propuesto por
  analogía con el de la vaquita, a confirmar). Al empezar el combate (js/25) pone el estado «Polilla revoloteando (anillo)», el mismo que la consumible
  (botón 🦋 y fila «⚡ Entre tiradas»: +2, una vez); si no se usa, se va al terminar el combate sin dar despojos y vuelve en el próximo. Solo
  personajes. Probado con clics: Blanco J1 con el anillo → al pasar a Combate aparece la Polilla y el 🦋; al volver a Narrativo se va, despojos igual.
- **✅ 🦋🐞 La Polilla y la Vaquita se van volando por el borde** (dueño, 2026-12-02: «que vuele suavemente a través del mapa y se vaya por el borde…
  lo mismo para la polilla»). Al usarse (o irse al terminar el combate), desde donde revoloteaban vuelan ondulando, despacio (~2,4 radios por segundo,
  entre 3,5 y 9 s), hasta el borde más cercano de la pantalla de cada uno y salen (js/05, `bichoVueloEmpezar`). Antes la vaquita se apagaba al lado del
  token y la polilla desaparecía sin animación. Probado con un video: las dos salen por el borde, una después de la otra.
  **Ajustes (dueño, 2026-12-02):** la Polilla deja al irse una estela de polvo celeste y chispitas de cuatro puntas que titilan, caen un poquito y se
  apagan (`polillaEstela`). La Vaquita, mientras está activa, ya no vuela: camina por encima y alrededor del token, vista desde arriba, con las
  patitas en movimiento y frenando cada tanto (`vaquitaCaminando`); para irse se queda quieta, abre los élitros, las alas vibran despacio (~1 s),
  después rápido y despega (`vaquitaSalidas`, ~2,3 s), y recién ahí vuela hasta el borde. Las dos se dibujan encima de todo, también de los íconos
  de los estados (`bichosPendientes` / `bichosPintar`, al final del dibujo). Probado con videos de cerca.
  **Más ajustes (dueño, 2026-12-02):** los élitros se abren hacia afuera (antes se cruzaban hacia adentro); mientras protege, en una de cada dos
  paradas la vaquita abre un poco los élitros y sacude las alas ~1 s sin volar; la Polilla deja su polvito también mientras revolotea (más liviano,
  sin brillo, `polvoDibujar`).
- **✅ 🐞 Revisar la Vaquita de San Antonio en el mapa** (dueño, 2026-12-02: «revisar en el mapa cómo funciona la vaquita de San Antonio, en qué
  momento se activa de manera automática y en qué momento toca de manera manual. También ver desde la experiencia de usuario si, por ejemplo, la vaquita
  se activa durante un duelo, si eso se muestra en el mismo duelo… el veneno lo frenó la vaquita»). Listar dónde la espanta el código solo
  (`Combatiente.vaquitaEspanta`: estados-aplicar, ficha-acciones, inv-habilidades…) y dónde no (lo que queda a mano), y probar con clics un duelo
  con un skill o un arma que deja un estado (Veneno, Sangrado) contra alguien con la vaquita: que el cuadro del duelo lo diga («no entró: lo espantó la
  vaquita»). La animación de irse puede no verse con el duelo abierto (no es grave). También en `docs/pendientes.md` 🖥 para verlo en la compu.
  - **✅ Hecho (2026-12-04).** **Sola (⚙):** todo estado malo que le pone otro — el de un duelo (skill o arma, a un personaje, a una invocación o a un
    creep), el que llega a la ficha por un aviso (trampas, zonas, el Rompe armadura de un golpe) y el que el GM le aplica a un creep desde el mapa
    (`EstadosAplicar.aplicarACreep`). Se gasta primero la del anillo. **No la gasta (a propósito):** lo que uno se pone a sí mismo, el editor de la
    ficha y el «+ Estado» a mano; tampoco frena el daño, ni un estado al que ya era inmune. **Arreglado:** con un personaje, el cuadro del duelo decía
    «le llegó a su ficha: Veneno» aunque la vaquita lo espantara (la ficha lo resuelve después); ahora mira la vaquita en lo que publica la ficha y
    dice «no entró: lo espantó la vaquita de San Antonio (Veneno ×3 no le hizo efecto)»; con un creep decía «no entró: Vaquita de San Antonio», ahora
    lo mismo (js/13, `dueloAplicarEfecto`). Probado con clics: J1 le tira Veneno (Debuffer) a Blanco J2 y al Warrior, los dos con la vaquita → no
    entra, la vaquita se va y la Mesa lo cuenta.
- **✅ 🔥💧 El piso de la Mina napalm, como un charco de líquido ardiendo** (dueño, 2026-12-02: «la forma parece más una nube que un líquido. El
  Napalm es líquido, entonces quiero que la forma sea más ondulada, como el charco de agua, pero el efecto sea como de fuego, como si fuera un charco
  de un líquido prendido fuego»). Hecho (js/50, `esNapalm` / `napalmDibujar`): la orilla es la del charco de agua (lóbulos y la onda que corre, más
  lenta), adentro el líquido naranja oscuro con los focos y las chispas del fuego y ondas encendidas, el borde punteado de las casillas, y por la
  orilla ondulada el anillo naranja y las lengüetas de llama (que siguen la onda). Solo la zona de la Mina napalm (por su nombre); el Muro de fuego y
  el terreno incendiado siguen igual. Probado con un piso de napalm de 7 casillas (captura y video).
- **✅ ✨ Arma encantada: dos armas con dos elementos, y el detalle al pasar el mouse** (dueño, 2026-12-02: «un personaje con 2 armas distintas y en
  cada arma un encantamiento de un elemento distinto… al posar el mouse sobre ese casillero, mostrar arma encantada y la descripción del efecto»).
  Hecho (comun/ficha-equipo.js, `silTipHtml`): el detalle del arma en la silueta abre con un recuadro del color del elemento: «🔥 Arma encantada ·
  Arma ígnea», qué suma («+1d6 de fuego ×1,5 (para arriba)») y «⏳ quedan 3 turnos» (antes era una línea suelta más abajo). Probado con clics:
  Blanco J1 con el Cuchillo de cazador (Arma ígnea) en la Mano 1 y una Daga (Arma helada) en la Mano 2: cada mano con su ícono y su color, y el
  detalle de cada una con su encanto.
- **✅ ✨ Avisar antes de sacar un arma encantada** (dueño, 2026-12-02: «si tenés un arma encantada y la desequipás, se disipa el encantamiento…
  que te aparezca la notificación. Se pierde el arma helada. Aceptar, cancelar»). Hecho (comun/ficha-equipo.js, `preguntarEncanto`, en `equipar`
  —«Sacar»— y en `reemplazar`; vale en la ficha y en el Equipo del mapa): «❄ Arma encantada — Si sacás Daga de la mano, se pierde ❄ Arma helada (quedan 3 turnos).
  Aceptar / Cancelar». Probado con clics: con Cancelar la Daga queda en la mano con su hielo; con Aceptar sale y se pierde el Arma helada (el fuego
  del Cuchillo de la otra mano sigue).
- **✅ 🧪 Probar con clics: «¿Lo afecta?»** (terminada 2026-12-03; la había pasado al final el dueño ese día y después pidió hacerla entera) (dueño, 2026-11-28: «anotá lo que falta probar al final de la cola»): Barrido / Remolino y Salto aplastante con dos rivales, Tormenta y Meteoro, un área que alcanza solo objetos, una zona que pregunta con un duelo abierto, recargar mientras espera, y el tope de 5 min y medio. Ver `docs/pruebas-en-el-mapa.md`.
  **Tanda 1 (2026-12-02), probada con clics, sin cambios** (GM, J1 y J2; una Caja de prueba del GM con 20 de vida pegada al creep): el **Barrido** del
  Warrior con Blanco J1 y J2 al lado (el aviso se publica al lanzarlo con `espera: seq`; la pregunta le sale al GM recién después de los dos golpes y con
  los cuadros cerrados: 28 s → 89 s); el **Salto aplastante** (los dos aplastones y recién ahí: 58 s); un **área que alcanza solo la caja** (la Nova
  arcana sin nadie adentro: la pregunta sale enseguida, sin espera) y la **Nova con dos rivales** (`espera: areas`: aunque los cuadros se cerraron antes,
  esperó a que terminara el duelo de J2: 126 s). El Remolino es el mismo código del Barrido. **Falta (tanda 2):** la Tormenta y el Meteoro (son de
  varios turnos), una zona del suelo que pregunta con un duelo abierto, recargar la pantalla del GM mientras espera y el tope de 5 min y medio.
  **Tanda 2, paso 1 (2026-12-02): el Meteoro ✅** (sin cambios): la sombra del Mago · Piromante sobre Blanco J1, J2 y la caja; al caer, el aviso con
  `espera: seq` (19 s) y la pregunta al GM recién al terminar la secuencia (los «¿Esquiva?», la lluvia y los daños de los dos) y con los cuadros cerrados
  (87 s).
  **Paso 2 (2026-12-03): una zona con un duelo abierto ✅** (sin cambios): el Warrior ataca a Blanco J1 con Pegar fuerte y, con el cuadro abierto, una
  «Nube de prueba» del creep cae sobre una caja del GM: el aviso se publica enseguida y la pregunta espera (A) hasta que el GM termina y cierra el duelo
  (sale a los 3 s de cerrarlo) o (B) hasta que lo minimiza (sale al segundo).
  **Paso 3: recargar la pantalla del GM mientras espera — arreglado.** Al recargar, el aviso que esperaba se perdía para siempre (js/16 descartaba los
  momentos de antes de entrar, salvo trampas y sigilo). Ahora un `objeto-area` en `esperando` (de menos de 30 min) vuelve a `objetoAreaMomento`, y al
  entrar se leen una vez los que quedaron fuera de los últimos 20. Probado con clics: dos avisos con `espera: seq` (como el Meteoro mientras cae), el GM
  recarga (siguen esperando, sin cartel), se suelta la secuencia de uno → la pregunta sale al segundo.
  **Paso 4: el tope ✅**: el otro aviso, que nunca se suelta (y con la recarga en el medio), sale solo a los 331 s (el tope es 330).
- **✅ hecho (corroborado 2026-12-22: las 97 skills de las 9 clases tienen su nivel 2 en `comun/skills-clase.js`) — 🆙 Diseñar el nivel 2 de las skills de clase** (dueño, 2026-12-03: «anotá en cola diseñar lvl2 de skills de clase»). Es diseño: el detalle y lo que se vaya decidiendo, en `docs/lista-de-diseno.md` («🆙 Diseñar el nivel 2 de las skills de clase», anotado ahí el 2026-12-02).
- **✅ hecho (2026-12-04) — ☥ Volver de la muerte sin elegir** (dueño: «vamos a quitar que el jugador elija con qué revivir. Habíamos hecho una tabla
  de prioridades»): con más de una forma, se usa sola la primera de la tabla (dueño, 2026-10-28): 🔥 Llama de Fénix → 😇 Pacto → ☥ Ankh del cinturón.
  Ya no sale «¿Con qué volvés? Elegí» (ni en la ficha, ni en la pantalla roja, ni el ☥ del token). Probado con clics en «Prueba · General»: Jugador 1
  con el Pacto y un Ankh en el cinturón cae → vuelve solo con el Pacto (la animación de siempre) y el Ankh queda.
- **✅ hecho (2026-12-04) — 🗕 El duelo terminado se minimiza solo** (dueño: «quizás se debería minimizar automáticamente y el cartelito de abajo
  diga duelo resuelto, cliquear para ver el detalle y la cruz para cerrarlo… un countdown… que si no lo cierran, se cierra solo»; 30 s, todos los
  duelos; el que espera a Enyetar o algo así queda abierto): a 1,6 s de resolverse, el cuadro baja a la tira de abajo «⚔ … · duelo resuelto: clic para
  ver el detalle · se cierra en N s» con su ✕; a los 30 s se va solo. Si se lo abre con un clic, queda abierto (sin cuenta). Probado con clics en
  «Prueba · General» (GM y Jugador 1).
  **Ajuste** (dueño: «que tarde 5 o 10 segundos… una animación suave, lenta, que muestre que se minimizó… si alguien cae, inmediato… el te re kbió
  sin botón aceptar»): espera 8 s («Se minimiza en N s»), baja despacio a la tira (que brilla al llegar) y los 30 s cuentan desde ahí; si el golpe lo
  dejó en 0, baja enseguida. «TE RE KBIÓ» del mapa sin botón: 4 s y sigue. Probado con clics y video: Warrior le pega a Blanco J1 (8 s y la tira) y
  después lo mata con un Ankh en el cinturón (baja enseguida → KBIÓ → «…pero te salvaste» → Aceptar → cámara → animación del Ankh).
- **✅ hecho (2026-12-05; dueño: «lo dejo a tu criterio… los líquidos, como que los absorbe el suelo»; `js/149-zonas-se-van.js`, ver vtt-hexgrid/CLAUDE.md; probado con clics en «Prueba · General», video) — 💨 Que ninguna zona desaparezca de golpe** (dueño, 2026-12-04: «así como trabajamos todas las animaciones de llegada de las zonas,
  hay que inventarles una de salida: que cuando desaparezcan no hagan un blink out, sino que cada una, con su característica, tenga una animación para
  irse»). La pareja de «💥✨ Que ninguna zona aparezca de golpe» (js/50, `zonaApareceK`): cuando una zona vence, se borra o se apaga, una salida propia
  de cada una (por ejemplo: el fuego que se consume en brasas y humo, el agua que se seca o se filtra, el aceite que se escurre, el hielo que se derrite,
  la lava que se enfría y se vuelve piedra, las nubes y la niebla que se deshilachan, las zonas comunes que se apagan desde la orilla). Ojo: el elemento
  ya no está en Firebase cuando se borra, así que cada pantalla tiene que guardar una copia para dibujar la salida. Diseñarlas con el dueño antes.
### 📝 Notas de la partida con los jugadores (dueño, 2026-12-22: «cosas que salieron en la partida con los jugadores anoche»)

> Cada punto es una tarea aparte; se encaran de a una, cuando el dueño dice cuál sigue. Están tal como las dictó el dueño: antes de programar
> cada una, preguntarle lo que no se entienda.

- [x] **N1** · repasar «Tiro a la cabeza» — hecho el 2026-12-22 junto con N7.
- [x] **N30** · el «Tiro a la cabeza» de los creeps se llama **«Apuntar a la cabeza»** (hecho 2026-12-22; los creeps guardados se renombran solos). El
  Headshot del Shooter queda como está.
- [x] **N2** · revisar el Cebo (hecho 2026-12-22): si el jugador tocaba su «✔ Aplicar», el tentado no caminaba (solo si aplicaba el GM); ahora camina.
  Además el cuadro de la tirada decía «El brillo del cebo» y delataba: ahora «Algo brilla…»; y los textos dicen que camina en su turno
- [x] **N3** · acomodar los botones redondos del GM (la niebla duplicada, etc.) (hecho 2026-12-22): 🌫 «Niebla de los jugadores» y 👹 «Niebla de los
  creeps»; se fueron el gris suave y el naranja del GM; un solo 👹 a la vez. El diseño de los botones se revisa en la compu (`pendientes.md` 🖥)
- [x] **N4** · que las abejas permitan elegir cualquier stat — **hecho (2026-12-22)**: la cuarta, «Abeja Forzuda» (Fuerza = el Especial de quien invoca),
  se suma sola a la habilidad nueva de Bizzante al abrir su ficha o su Botonera. La habilidad vieja queda: la borra quien la juega si quiere.
- [x] **N5** · que las invocaciones no puedan tener ningún stat más alto que el Especial del summoner — **hecho (2026-12-22)**: vale donde se reparten
  puntos (Invocación, y los puntos de más del Creep al azar de nivel 2); no en las criaturas de stats fijos; los bonos y estados sí lo pueden pasar.
- [x] **N7** · el «Tiro a la cabeza» del Arquero del culto — **hecho (2026-12-22)**: usarlo termina el turno (dueño: «tiene que organizar su turno de
  manera tal que la última acción sea tiro a la cabeza»). Avisa antes de cobrar («…termina el turno de X y pasa solo al siguiente», Confirmar /
  Cancelar). Vale también para los creeps ya guardados. Fuera de combate o si no es su turno, no avisa ni pasa nada. Probado con clics en el mapa.
- [x] **N8** · revisar cómo funciona el revive — **revisado (2026-12-22)**: el Revive de un personaje era una copia de antes de automatizarlo (2026-10-06) y se
  gastaba sin revivir a nadie; ahora esas copias se ponen al día solas (`ITEMS_AL_DIA`, `porNombre`). Con lo que definió el dueño: cartel Sí / No con el
  nombre si hay uno solo (con varios, se elige); el Ankh se consume igual que un Revive (`Combatiente.reviveDe`: 25 %, 5 casillas); si el jugador del
  caído no está, a los 6 s lo levanta la pantalla del GM (`recibidosRevivirAusentes`, js/11); más rápido (la animación arranca en el momento, y el caído
  queda leído de antemano: `vidaCeroTener`, js/98). A las invocaciones no: al llegar a 0 desaparecen.
- [x] **N9** · Desinvocar no las hace explotar — **hecho (2026-12-22)**: el 💨 de una que explota al morir (abejas, elementales, pasiva Explota al morir)
  pregunta «Explota / No explota», con la casilla «No volver a preguntar» (por personaje e invocación, en ese navegador; clic derecho en el 💨 = vuelve a
  preguntar). Es la misma explosión que al morir y no cuesta nada. Si se va por no pagar el SP, no explota. Explotar a propósito: iría como una skill.
- [x] **N10 + N11** (van juntas) · débil al ácido: Yogur · programar debilidades, resistencias e inmunidades — **hecho (2026-12-22)**:
  - Tres estados en «+ Estado»: **Débil** (el doble), **Resistente** (la mitad), **Inmune** (nada) a un elemento; pregunta a qué elementos (casillas, más de
    uno) y los turnos, con «Permanente». Para personajes, creeps e invocaciones. Débil + Resistente se anulan; Inmune gana. También en trampas, el salto
    del rayo y la Quemadura; Inmune al fuego no puede tener Quemadura, a lo tóxico tampoco Veneno.
  - Las mismas como pasivas: Débil 0 de Job, Resistente 1, Inmune 3, por cada elemento; y **Resistencia elemental** (−2 a todo daño elemental, 2 de Job).
    Una sola compra. Volver a elegir una de las tres cambia los elementos.
  - «🧬 Es racial (no gasta Job)» para cualquier pasiva, al agregarla en la ficha y en el personaje nuevo.
  - Rockardo (Yogur) la suma desde «+ Pasiva»: Débil a un elemento → Ácido. Larry (Enrra) ya tiene su inmunidad racial a lo tóxico.
- [x] **N12** · revisar: atacar en sigilo no debería permitir tirar Evasión → **hecho 2026-12-23**: Evasión 1 sin tirar desde cualquier lado (armas y habilidades que solo se esquivan); por la espalda se suman los bonos; de lejos, la PdG a la mitad (provisorio, P489). Probado en el mapa de pruebas; el ataque de oportunidad, solo en el código
- [x] **N13** · Enyetar tiene Flash: no tiene que salir la restricción de «cuesta cero No2» → **hecho 2026-12-23**: era la cuenta con los No2 en negativo (−2 < 0); lo que cuesta 0 No2 ya no lo frenan los No2, en personajes, creeps e invocaciones (`Combatiente.faltaNo2`). Lo que sí cuesta sigue con la regla de siempre
- [x] **N14** · falta el botón PdG en la Botonera, debajo de Des → **hecho 2026-12-23**: PdG, Evasión, Parry y Bloqueo sueltos en «Tiradas de stats» (personajes, creeps e invocaciones), sin costo ni duelo, con todos tus bonos; solo con dos armas que dan distinto pregunta: neto (sin lo de las armas) o con cuál (corregido por el dueño el mismo día)
- [x] **N15** · anillo de chispa + arma elemental (eléctrico): revisar → **hecho 2026-12-23**: el anillo sumaba, pero el duelo no lo mostraba. Ahora la cuenta
  dice «Daño eléctrico 4 + Anillo de chispa 2 = 6» (vale para todos los anillos elementales, la Afinidad y la Botella). Con dos elementos en un golpe, cada
  uno con su anillo y su resistencia; si son iguales, se juntan. Del dueño: el +2 se suma una sola vez, en el primer golpe, y el rayo salta sobre ese total (dado 4 + 2 = 6 → salta 3 →
  salta 1; aclarado por el dueño el mismo día); lo dice la descripción. Cuenta el anillo de quien pega. Probado en el mapa con el arma; varitas y flechas, no
- [x] **N16** · programar que los puntos de Job se puedan modificar a mano → **hecho 2026-12-23**: en la ficha, ⭐ Exp y Job → tocar los puntos: − y +, con el
  porqué obligatorio; va aparte de lo del nivel («12 por nivel + 2 a mano»), queda en la lista con la fecha y sale en la Mesa. Lo hacen el GM y el dueño
  del personaje. Desde el mapa, por ahora no
- [x] **N17** · que la Botonera se cierre sola después de usarla → **hecho 2026-12-23** (`js/185`): se cierra cuando la acción se hizo (también las tiradas
  sueltas, los consumibles, Levantarse, Sigilo), en la Botonera, la de las invocaciones y las Acciones de los creeps; si pregunta algo, espera; si se
  cancela, queda abierta; 🔍, Ver, 👁, editar y el equipo no la cierran. 📌 al lado de Cerrar la deja fija (en cada navegador) · **corregido 2026-12-23 (dueño)**: si después hay que elegir algo en el mapa se cierra sí o sí, también con el 📌
- [x] **N18** · que el GM pueda editar a mano SP, No2 y HP de los personajes → **hecho 2026-12-23** (`js/186`): desde los circulitos del token, también en las
  invocaciones; a su jugador le baja un cartelito con lo que cambió, «Aceptar» y 30 segundos (se cierra solo); los demás no lo ven. Ctrl+Z lo deshace
- [x] **N19** · que se pueda caminar por encima de los cadáveres rivales → **hecho 2026-12-23**: en combate, un caído (0 de vida) ya no corta el paso, de los
  dos bandos y sin costar más No2; se pasa, pero no se termina encima. El Dash pasa sin pegarle ni contarlo; la carrera de los creeps, igual
- [x] **N20** · Vigilancia: revisar «no tiene No2 suficientes» (le quedaban dos); al menos un botón «Hacer igual»
  · sumado por el dueño (2026-12-23), en discusión: «la vigilancia se triggereó cuando se movió un creep que un jugador no podía ver… tapado por la niebla»
  → **hecho 2026-12-23**. El «no tiene No2» salía de un costo mal contado (los datos cruzados en `vigilanciaArmasDe`). Con 0 No2 o más dispara y queda
  debiendo; el cartel dice cuánto cuesta y con cuántos queda; ya en negativo, «Respetar la regla» o «Hacerlo igual». Sin arma a distancia, lo dice.
  Con la niebla de guerra, solo a quien su bando ve (los creeps, al revés). Vale para personajes y creeps
- [x] **N21** · corregir que la Vigilancia se puede usar una sola vez
  → **hecho 2026-12-23** (dueño: «una vez que hacés ese disparo, se termina el estado de vigilancia. Y en nivel 2 se puede activar hasta 2 veces con 2
  enemigos distintos… así debería estar descrito»). El estado se va al confirmar el disparo, sin esperar a la pantalla del jugador, y mientras tanto no
  salta con nadie más. Nivel 2: dos disparos, y a quien ya le tiró no le vuelve a saltar. Sin pregunta de «una vez por
  turno» (dueño: «quítalo… directamente se desactive el estado»). Descripciones nuevas. En el mapa: nivel 1 y los dos disparos del nivel 2 (el segundo, con el primer blanco anotado a mano).
  Sin ver en el mapa: el creep como vigilante.
- [x] **N22** · revisar el contador de turnos del arma elemental → **hecho 2026-12-23**: el contador andaba, pero el dueño lo cambió: «que no sea por turno, sino
  por golpes exitosos… Los próximos 4 golpes exitosos con el arma encantada hacen un daño elemental adicional». Un golpe que falla no se gasta; uno por cada
  rival al que le pega; se va al cuarto, al terminar el combate o al soltar el arma; usarla de nuevo vuelve a 4. Se ve «quedan N golpes» y el aviso al gastarse. Costos: nivel 1 igual (2 SP al azar / 3
  eligiendo), nivel 2 sube a 4 / 5 SP; los creeps, igual. En el mapa (personaje): uno que pega, uno que falla y el último. Sin ver en el mapa: el creep, la
  invocación, el Remolino y «Finalizar combate».
- [x] **N23** · que la Boss protection aparezca como mensaje flotante → **hecho 2026-12-23**: cartel dorado sobre el jefe, que ven todos («👑 PROTECCIÓN DE JEFE» y
  «Inmune a Stun» / «Silencio: 1 turno» / «No muere»), sin la ventana del medio. El GM tiene 15 segundos «Aplicar igual», unido al token (dueño: «vinculado al
  token de alguna manera cerca»). En el mapa: los tres carteles, los clics y que sigue al mapa. Sin ver en el mapa: desde un duelo o una nube de verdad.
- [x] **N24** · definir la Boss protection: mostrarla en el token, y programar que se rompa durante una ronda → **hecho 2026-12-24** (la
  corona del token es el contador: una punta por carga, con animación al romperse cada una y al recargarse): 3 cargas; gasta una cada vez que frena o
  acorta algo; en 0, «💥 PROTECCIÓN
  ROTA» y por una ronda todo le entra normal, también el 20 de la nube de Larry; después vuelve llena. El GM la rompe, la devuelve o le saca una carga
  con el 👑 de la ficha lite; cuántas cargas trae, en GM Tools (Recompensas, «¿Es jefe?»)
- [x] **N25** · auditar bien la Sanguijuela: al inicio del turno, el botón de tirar Fuerza; que tire el daño y que drene la vida → **hecho 2026-12-24**:
  primero la Regeneración que se lleva (animación, y a los dos involucrados un cartel a la derecha con la cámara en los dos tokens: «Tu Regeneración se la
  llevó X»), después la mordida («La sanguijuela muerde a X · Tirá el dado de 6», la tira quien la lanzó) y al final «¿Se la arranca?» con Fuerza. La vida que
  pasa se ve en el momento, al lado del cuadro del duelo. Los números quedan como estaban (1d6; 1d8 en nivel 2)
- [x] **N26** · modificar Regen → **se deja como está** (dueño, 2026-12-24): la idea era que la pasiva Regeneración curara 1 + 1 por nivel, pero
  «sería muy fuerte»; sigue en 3 por turno
- [x] **N27** · Inmovilizado 1 turno → (2026-12-24) lo que inmoviliza sin tirada al empezar el turno dura 1 (cepos, resina, tumba de hielo, Red tendida, Cepo del
  cazador, raíces, Clavar al suelo; a mano arranca en 1); lo que se suelta con Fuerza al empezar cada turno queda en 2 o 3 como máximo. La trampa pisada en el
  turno propio cuenta ese turno; puesta por otro, el siguiente. En el turno en que te atrapa no se tira para soltarse (`Combatiente.soltarEspera`)
  Después (dueño, el mismo día): las trampas Raras (Cepo de dientes de sierra, Resina de árbol negro, Tumba de hielo) suben a 2 turnos.
- [x] **N28** · estado «± HP máx» → (2026-12-24) dos estados en la lista: **Vida máxima +** (bueno) y **Vida máxima −** (malo). Preguntan cuánto (arranca en 5) y
  cuántos turnos (3, o permanente); la vida se mueve con el máximo y nunca queda en menos de 1. Un ítem o un skill los puede usar. La Varita de la timba no los sortea.
- [x] **N29** · (dueño, 2026-12-24: queda como está, el Headshot NO usa ni gasta Apuntar; se aclaró en el texto de Apuntar, de su estado y del glosario) revisar bien si el Headshot del Shooter tiene que usar el bono de Apuntar (se programó el 2026-12-22 y se deshizo el mismo día: el dueño
  había dicho que sí pensando que era otra cosa)
- [x] **N31** · revisar la luz de las antorchas y su interacción con las nieblas de guerra (la del mapa y «Tu niebla» del GM), y repasar los demás
  objetos, skills y situaciones que puedan provocar el efecto de iluminación (dueño, 2026-12-22). Ya decidido: la luz propia se ve desde cualquier
  distancia con la línea libre. Y (dueño, 2026-12-22) que se note por qué se ve: un ícono de antorcha o fuego; las cosas que dan luz cuentan ese efecto en su
  descripción.
  **Definido el 2026-12-24 (falta terminar de repasar los 30 ítems y programar):** (1) los creeps ven de lejos a cualquiera que esté dentro de la luz de
  alguien, no solo a quien la lleva. (2) La luz que sale de uno SUMA a su rango de visión (visión 6 + antorcha 3 = 9), no se superpone; a los enemigos
  les muestra solo su token y ese mismo número de casillas alrededor (3). (3) 🔥 en el token que lleva luz: tocarla apaga o prende, si el objeto lo
  permite; los turnos del objeto siguen corriendo apagado, y al apagarla se avisa. (4) Con una luz encendida no se entra en sigilo: hay que apagarla.
  **Un solo número (dueño, el mismo día, «me gusta tu propuesta en general»):** Visión +N (suma siempre, no delata) y la característica «🔥 Alumbra» (ese
  mismo N suma solo con poca luz —hasta «Normal», 6—, cubre la espalda y delata; de Día claro, 8, para arriba no suma ni delata). Se está repasando la lista
  de luces del mapa. Después, aparte: repasar los ~18 ítems de visión sola (idea: 1 en Común, 2 en Buena; las luces, más).
  **Programado y publicado el 2026-12-24** (vtt-hexgrid/js/187-luz.js, js/03, comun/ficha-calculo.js): los puntos 1 a 6, el corte de día, el menú y «Luz
  tenue», y el texto de las 13 luces que se consumen. El ícono es 💡 (el fuego se confundía con la Quemadura). Un Arma ígnea alumbra 1 y no se
  apaga; la Quemadura no alumbra (dueño). Los 17 que se llevan puestos: solo luz, sin visión aparte, con los números nuevos (también en las mochilas).
  (5) Las zonas de fuego iluminan su área y 1 casilla más alrededor. (6) Las bengalas que se tiran iluminan su zona; las que salen del personaje,
  alrededor del personaje. (7) Los ítems avisan en su descripción que delatan; se repasan de a 10 con el dueño (primeros 10: los consumibles).
- [x] **N32** · «Finalizar combate» contaba dos caídos de muchos (dueño, 2026-12-22, hecho): los que habían terminado vivos un combate anterior quedaban con la
  marca de «ya cobrado». Ahora la marca es solo para los que cayeron, y los caídos con la marca vieja se listan arriba del reporte para sumarlos.
- [x] **N33** · «Traer tokens» no reingresaba a quien se sacó con la ✕ (dueño, 2026-12-22, hecho): ahora pregunta si sumarlo, y con el combate empezado y sin
  nadie nuevo ya no devuelve el turno al primero.
- [x] **N34** · mudar a otro mapa un creep que ya cayó o ya se cobró (dueño, 2026-12-22, hecho): un cartel ofrece «↺ Resetearlo» para que cuente como
  nuevo, o dejarlo como está. El reset ya le sacaba la marca de «ya cobrado».
- [x] **N35** · los botones redondos del GM cambiaban de lugar al prender otro, y había dos diablitos (dueño, 2026-12-22, hecho): 🌫 👹 👁 fijos; el 👥
  aparece chiquito al costado del 👹 y el 👀, al costado del 👁; el del jugador pasa a ser 👀 «Dónde te ven los creeps» y su explicación, ❔.
- [x] **N36** · al pasar a Combate, si hay en el mapa creeps ya cobrados, avisa y deja resetear los que se elijan (dueño, 2026-12-22, hecho): los que
  están en pie vienen marcados; los caídos, no.
- [x] **N6** · revisar la skill del summoner «Invocar criatura» (es «Invocación») y rediseñar una por una las 7 que ya vienen armadas (dueño, 2026-12-22: al
  final de la lista, «ahora no tengo tiempo de verlos uno por uno»). Propuesta para arrancar: ningún atributo más alto que 8; el detalle está en
  `lista-de-diseno.md`, «Puntuales».
  **Hecho (2026-12-24)**: si un atributo pasa el Especial del Summoner, al elegir la criatura sale un cartel que lo explica y, con «Repartir», la ventanita se
  abre con los puntos sueltos (`Transformacion.avisarTope`); si el Especial baja después por un estado malo, no pasa nada. El texto de la skill: «una
  habilidad, o dos si no tiene arma» (por eso el Fuego fatuo y el Hada llevan dos). **Quedan como están**: la skill, el Lobo (con Rompe armadura), la
  Tortuga, el Fuego fatuo y el Hada. También la Comadreja, la Avispa y el
  Murciélago (dueño: «lo único que había que chequear… era si alguna tenía un stat más alto que el Especial»). Cerrada.
- [x] **N37** · (hecho con N25, 2026-12-24: el 1d6 y el 1d8 quedan como están) revisar las sanguijuelas, sobre todo corroborar el dado de 6 de daño por turno (dueño, 2026-12-23). Va de la mano de N25 (la auditoría de la
  Sanguijuela).
- [x] **N38** · revisar dónde se ubica la descripción del skill que está pasando durante un duelo (dueño, 2026-12-23): hoy, según recuerda, el cuadro de texto queda
  arriba a la izquierda, con un espacio en el medio, y después está el menú del duelo; «me parece un poco contraproducente o contraintuitivo». El texto tiene
  que estar **junto al menú del duelo** y destacarse «con algún brillo alrededor o algo así para que sea súper claro visualmente qué es lo que está sucediendo».
  **Hecho (2026-12-24)**: va adentro del menú, arriba de los pasos, fijo al bajar; brilla 3 s y queda un borde dorado; tres renglones y «ver más».
- [x] **N39** · soltarse pagando y botón resaltado (dueño, 2026-12-24) → además de la tirada gratis, se vuelve a intentar con −1 y 1 No2 (después −2 y 2…; de cero
  cada turno); 🔓 «ATRAPADO» y 🧍 «SENTADO» brillan alrededor del token y los demás botones quedan grises, pero andan. La sanguijuela sigue con una por turno.
- [x] **N40** · que el cartel de soltarse diga que podés pedirle ayuda a un aliado adyacente (dueño, 2026-12-24) → lo dice siempre, con el botón 🤝 si hay alguien al lado;
  vale para todo lo que atrapa (antes, solo algunas redes) y también al volver a intentar pagando. La sanguijuela, no.
- [x] **N41** · ajustar las chances de que salgan ítems raros según el nivel de los personajes (dueño, 2026-12-24; una nota, se revisa después): en nivel 1 y 2,
  solo Comunes y Buenas; a partir del 3, un poco más de chance de Buenas y muy baja de Raras; «4 y 5» (quedó sin terminar: preguntar cómo siguen); recién a
  partir del 7 puede aparecer una Excepcional, y a partir del 10, una Legendaria.
  → Una sola escala (`comun/escala-calidad.js`) para las tiendas, la góndola, el consumible de los creeps y «🎲 Al azar», por el nivel promedio del
  grupo (hasta ,4 para abajo; desde ,5 para arriba): N1 85/15 · N2 70/30 · N3 50/47/3 · N4 40/52/8 · N5 30/55/15 · N6 22/53/25 · N7 17/48/32/3 · N8 13/42/38/7 · N9 10/35/43/12 · N10+ 8/30/42/18/2.
  Se sacó el «golpe de suerte» del sorteo (no la habilidad del Support) y el nivel de más del jefe; «?» con las chances en cada sorteo; al finalizar el
  combate, ⚠ en lo que es muy alto para el grupo. Los clásicos de la góndola siguen yendo siempre (4 son Raros: Ankh de Reencarnación, Poción de HP
  mayor, Poción de Regeneración mayor grande y Polilla mística).
- [x] **N42** · repasar los ~18 ítems que dan visión sola (gafas, yelmos, capas…): sirve siempre y no delata, así que tendría que dar menos que una luz
  (idea: 1 en Común, 2 en Buena). Salió de la N31 (2026-12-24).
  → Son 14; cambiaron 7: Anillo de vista aguda (Común 1 + Percepción 1; Buena 2 + Percepción 2), Ropa de explorador (1, Defensa especial 2), Gafas de aviador
  (1 + Percepción 1), Capucha de vigía (1), Sombrero de ala ancha (1 + Res. luz 1) y Antifaz de plumas de lechuza (1 + Percepción 1). Todos dicen «Visión».
  Las copias que ya existen se ponen al día solas. La escala para Raro y más quedó en `lista-de-diseno.md`.
- [x] **N46** · Mitones del primer conjuro: cambiar «PdG en oportunidad +1» por algo más afín a un caster (dueño, 2026-12-24) → Iniciativa +1; las copias se ponen al día solas.
- [x] **N43** · 🎲 Al azar: el rodillo lo ve solo el GM hasta que aprueba; después le gira a cada jugador, con el ítem ya aprobado (dueño, 2026-12-24)
  → al tocar 🤝 Dar, a cada uno le gira el suyo y después le sale el cartel; la Mesa dice qué le tocó recién cuando giró. Probado con el GM y dos jugadores.
- [x] **N44** · el botín: sumar un ítem extra desde el catálogo, además del escrito a mano (dueño, 2026-12-24) → «📦 Sumar del catálogo» en los pasos Equipo y
  Consumibles, con el filtro de siempre; entra con lo que hace y se publica como los demás. Mapa y GM Tools.
- [x] **N45** · en «📋 Ver el grupo», el detalle de cada ítem de la lista al pasar el mouse (dueño, 2026-12-24).

## En cola

28. [x] (✅ ya estaba hecha: la prueba pasó el 2026-11-11, con las reglas del campo `pf` pegadas — ver `docs/pendientes.md`; esta línea había quedado sin tachar. Revisado el 2026-11-18: el código guarda `pf` en el token y no hay nada pendiente) **Paso Fantasma guardado en la partida: mismo estado en todas las pantallas, se gasta una sola vez, sobrevive a recargar la página** (2026-11-09; antes, pegar las reglas nuevas de Firestore del campo `pf`).

- [ ] **Sacar el «minimizar el duelo para ver la animación»** (dueño, 2026-12-06: «una vez que esté resuelto… probablemente después quitemos los
  casos que habíamos programado para que el menú se minimizara para mostrar la animación, porque ya no va a ser necesario»): espera a que el
  dueño termine de afinar cómo se ve el duelo al costado (vtt js/155) y lo pida.

Cada línea nueva que se termine de diseñar se suma al final.

## Hechas

- [x] **40 · Línea D2 · Tóxico, niveles 1 a 5** (2026-11-10): números iguales a la prueba de niveles; cada habilidad usada en el mapa (Espina tóxica,
  Nube tóxica con una sola tirada de Ef.Esp para todos y el +1 stack al volver a entrar, Corroer, Maldición de la sequía, Maldición tormentosa, Polen
  somnífero con Evasión 1 al dormido y despertar con daño), la Varita de la ponzoña (no se esquiva), la Varita de miasma y el Polvo de adormidera.
  **Arreglado:** el cartel del Veneno de una zona sin stacks propios (la Varita de miasma) decía «+1» y se aplicaban 4. Para ver con el dueño: un
  personaje que ya tiene Veneno de otro lado y queda adentro de la Nube cuando aparece tira y suma 3 (no 1); la Varita de la ponzoña suma 4 stacks.
  Sin probar: las pasivas por separado (sí sus números). Detalle en `pruebas-en-el-mapa.md`.
- [x] **38 · Estandarte de la vanguardia** (2026-11-10): los aliados a 2 casillas o menos reciben «🚩 Estandarte de la vanguardia» (+1 Defensa y +1 PdG)
  y se les va al alejarse. **Arreglados:** el estandarte de dos bonos cortaba con un error en el mapa (no aparecía el estado); un aliado que salía y volvía
  a entrar enseguida no lo recuperaba por 2 minutos; el estandarte clavado (el token del Estandarte de guerra) también lo recibía (este último arreglo, sin volver a probarlo en el mapa). Detalle en `pruebas-en-el-mapa.md`.
- [x] **39 · Línea S2 · Abanderado, niveles 1 a 5** (2026-11-10): números iguales al diseño; cada habilidad usada en el mapa (Potencia, ¡A la carga!,
  Bendecir el arma, Redoble de tambores, Arenga, Estandarte de guerra), el ataque con la Lanza corta a 2 casillas y el Pergamino grupal. Marcar el ritmo,
  probado con la cuenta del orden (sin pasar una ronda entera). Sin probar: la Lanza del abanderado atacando (sí sus números). Detalle en `pruebas-en-el-mapa.md`.
- [x] **36 · Orbe de resguardo mayor en el Mago de escarcha nv3** (2026-11-10): al ganar el PdG.Esp (Dardo helado a Larry), «Escudo especial 🛡3/3»
  hasta su próximo turno; recibió 5 de daño: 1 de Defensa, 3 el escudo y 1 a la vida, y el escudo desapareció. **Arreglado:** la marca de «una vez por
  turno» se perdía al recargar la página del GM (daba un segundo escudo); ahora queda guardada en el creep. Detalle en `pruebas-en-el-mapa.md`.
- [x] **37 · Línea M2 · Mago de escarcha, niveles 1 a 5** (2026-11-10): números iguales al diseño; cada habilidad usada en el mapa. **Arreglados:**
  el +2 del Anillo de escarcha no lo veía la pantalla del jugador golpeado (aplicaba 2 menos); la Lluvia de escarcha no les pegaba a los aliados; con el
  GM con el control de un personaje, el suelo congelado le pedía la Agilidad dos veces; el aviso «El hielo se derrite» se cortaba con un error.
  Sin probar: la Poción de SP menor y el Chaleco de kevlar contra un disparo (sí, sus números). Detalle en `pruebas-en-el-mapa.md`.

- [x] **35 · Línea R2 · Hostigador a distancia, niveles 1 a 5** (2026-11-10): números iguales a la prueba de niveles; cada habilidad, pasiva y
  pieza del equipo usada en el mapa, sin errores salvo uno. **Arreglado:** un disparo hecho con una habilidad (Tiro certero, Tiro a la rodilla…)
  perdía lo propio del arco (Emboscada, Espalda a distancia, la distancia mínima, el tiro alto); ahora lo lleva (`comun/combatiente.js`).
  No se vio la Racha (no salió ningún crítico con el Arco de tiro ligero). Detalle en `pruebas-en-el-mapa.md`.
- [x] **33 · Atacar saca del Sigilo** (2026-11-10): Bizzante (jugador) y una Rata (GM) atacaron desde el sigilo por la espalda: el duelo dijo
  «desde el sigilo, la defensa vale 1» (Evasión 2 → contó 1; 8 → 1), apenas se declaró salieron del sigilo, sin Marcado, y la Mesa dijo
  «🕶 … atacó y salió del sigilo». Bien. No probado: el robo y el giro. Detalle en `pruebas-en-el-mapa.md`.
- [x] **34 · Percepción aumentada: sin punto ciego en la espalda** (2026-11-10): con un creep. Sin la pasiva, Rockardo en sigilo llegó a su
  espalda sin aviso; con ella, «⚠ Hace falta una tirada de percepción» y la casilla de atrás pintada de alerta (también en la pantalla del jugador).
  Paso ligero sigue igual (no le ofrece darse vuelta, +2 por la espalda). No probado: un personaje o una invocación con la pasiva. Detalle en `pruebas-en-el-mapa.md`.

- [x] **32 · Línea L4 · Hostigador con trampas, niveles 1 a 5** (2026-11-10): números iguales a la prueba de niveles; cada habilidad, la Red de caza
  y las Botas del desertor usadas una vez en el mapa, sin errores. **Arreglado:** con un personaje Invulnerable, el cartel de la trampa ahora dice
  «no le hace nada (Invulnerable)», como con un creep (`vtt-hexgrid/js/19-trampa-paso-a-paso.js`). Detalle en `pruebas-en-el-mapa.md`.
- [x] **30 · Red de caza y Red tendida: se disparan en cualquiera de las 7 casillas** (2026-11-10): las dos, pisando un borde (no el centro);
  la red cayó sobre los tres personajes del área, cada uno con su Fuerza (contra 8 la Red tendida, contra 7 la de caza). Bien. Detalle en `pruebas-en-el-mapa.md`.
- [x] **31 · Trampas de área: se disparan en cualquier casilla** (2026-11-10): Polvo cegador, Mina del cazador, Gas somnífero (7 casillas, deja la
  nube 3 turnos) y Petardo trampa, pisando un borde: alcanzaron a los tres del área, cada uno con su tirada. **Arreglado:** la nube del Gas
  somnífero renovaba el Exhausto con Res.Mt; ahora con Res.CC, como la trampa (`comun/catalogo.js`).

- [x] **Línea L3 · Asesino de las sombras, niveles 1 a 5** (2026-11-09): números iguales a la prueba de niveles (vida 30/35/35/40/45, PdG 11/13/15/16/17);
  Ojo de asesino (crítico ×3), Bomba de humo (Sigilo con rivales mirando, 3 casillas gratis arrastrando, sin No2), Puñalada por la espalda desde el
  sigilo (Evasión del rival vale 1, +2 PdG y +2 de daño del Puñal: PdG 7 contra 1, 1d4+1d4+8+2 = 15 ×3 = 45), Degollar (arranca en cooldown 4;
  Expuesto), Dash a través de Larry, Paso ligero (+2 por la espalda), Finta sin Parry, Retirada limpia de la Bombacha (cartel 1d2) y el pergamino.
  Sin errores de juego. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Trampas a la vista de un rival al arrastrarlas y botón de visión en sigilo** (2026-11-09): GM (trampa de un creep) y J1 (trampa de su
  personaje): mientras se arrastra se ven los conos de los rivales; al soltar en un cono, Avanzar (queda descubierta, la ven todos, línea en la
  Mesa) o Rechazar (vuelve a su casilla). El botón «👁 Ver campo de visión de los rivales (Ctrl + L)» aparece latiendo con un token propio en
  sigilo (GM: un creep; J1: Rockardo), prende/apaga con clic y con Ctrl + L, y se va al salir del sigilo. **Arreglado:** el botón quedaba encima
  de «Pasar de día» del panel derecho; ahora va debajo de los lentes, dentro del mapa.

- [x] **Finta: +2 PdG y +1 al daño, sin Parry** (2026-11-09): el Goblin con la Finta contra Rockardo (copia): la declaración dice «+2 PdG · +1 de
  daño fijo · no se puede parrear»; los dos Parry de Rockardo (escudo y mazo) apagados («Finta no se deja parrear (sí esquivar)»); el daño
  «1d10 + 11 + 1»; el rango del crítico, 11 (Tipo 10 + 1 de resistencia), sin bonos de la Finta. Sin errores.
- [x] **Paso Fantasma: pasos seguidos aunque sean en varios movimientos** (2026-11-09): 1 casilla y después 2 → +3 listo (Capataz, en las tres
  pantallas); 1, una tirada suya (Fuerza del golpe) y 2 → nada (la tirada corta). **Había un error y está arreglado:** la tirada de Evasión de las
  Acciones y la Botonera se llama «Esquivar (Eva)» y cortaba la cadena (solo se excluía «Evasión»); ahora no corta: 1, «Esquivar» y 2 → +3 listo.
- [x] **Escudos gastados desaparecen al llegar a 0** (2026-11-09): Blindaje (Barrera 12), el Escudo especial de 5 del Escudo humano y la Poción de
  Cuero Duro (15): al vaciarse cada uno, se va de la lista en la pantalla del GM y en la del jugador, y el aviso dice «el escudo absorbió … · se
  gastó …». Sin errores.
- [x] **Paso Fantasma con Carga y Takle (y no con Salto ni Dash)** (2026-11-09): en «Encuentro 2», el Goblin con el anillo: la **Carga**
  corrió 3 → +3 listo en las tres pantallas (GM, J1, J2); el **Takle** corre 2 (su receta): no llega a 3 y no lo carga (las 2 casillas sí se cuentan
  como movidas); con la carrera llevada a 3 en la copia de prueba, sí lo carga. **Salto** de 3 y **Dash** de 3: no lo cargan. Caminar 6 da **+3**,
  no +6 (la Evasión del Goblin salió «1d6+3»). Sin errores en esto.
- [x] **Paso Fantasma: una vez por ronda, 3 pasos seguidos, se vence al empezar su turno** (2026-11-09): con orden de turnos (Larry, Goblin,
  Capataz, Rockardo). **2 + 1 casillas no lo dan**; 3 seguidas sí (Larry, jugador 1, y el Goblin); **una vez por ronda**: después de gastarlo, otro
  movimiento de 3 en la misma ronda no lo vuelve a dar; **se vence**: sin usarlo, al empezar el turno del Goblin en la ronda siguiente quedó en nada.
  **Había un error y está arreglado:** contra una **habilidad que se esquiva con Evasión** (una varita, un hechizo dirigido) el +3 no se sumaba: la
  Evasión de Larry contra la Varita del relámpago salía «1d4+1». Ahora sale «1d4+1+3», la tirada dice «Evasión (+3 Paso fantasma)» y se gasta;
  igual para creeps e invocaciones (`Combatiente.fantasmaEvaHab`, en `habTirar`, `habValor` y la vista «contra» de ficha-duelo, creep-duelo e
  inv-duelo; prueba automática nueva).
- [x] **Inamovible (Botas de estibador)** (2026-11-09): el Capataz con las botas (33 %) recibió una Cornada (Empujón 1). **Había un error:** la chance
  se tiraba en silencio (si salía, una línea en la Crónica; si no, nada). **Arreglado** (commit `0794daa2`): ahora sale el cartel «🦶 Inamovible» con
  el botón «🎲 Tirar 1d6», la tirada en la Mesa y la Crónica, también en Arrastrar, el gancho que atrae y Cambiar de lugar. Probado las dos veces:
  6 en el d6 → «¡NO SE MUEVE!» (se quedó en su casilla); 1 → «LO MUEVEN» (14,21 → 14,20).
- [x] **Salto aplastante sin atacar** (2026-11-09): el Goblin con el Salto aplastante: **arranca disponible** (cooldown 4, cdActual 0, sin
  «arranca en cooldown»); cayó al lado de Rockardo, que tiró Res.CC (1) contra la Fuerza (8) y quedó **Sentado**; «No, solo saltar» → No2
  7 → 2 → **6: pagó 1** (le devolvieron 4) y el cooldown quedó cobrado. Sin errores.
- [x] **Finta sin crítico** (2026-11-09): el Goblin con la Finta contra Rockardo (copia): la declaración dice «+2 de daño fijo · no se puede
  parrear», los dos Parry (escudo y mazo) salen apagados con «Finta no se deja parrear (sí esquivar)», solo Evasión; con PdG 14 contra 3 el
  rango del crítico fue 11 (Tipo 10 + 1 de resistencia), **sin Crítico frecuente ni potente de la Finta**. Sin errores.
- [x] **De paso** (2026-11-09, commit `d82afbdc`): en la Ejecución de un ataque con el arma con «🌀 Giro», el resumen y la declaración ahora lo
  nombran («ataque con tu arma · 🌀 giro: a cada rival que tenés al lado, uno por uno»).

- [x] **Milagro con 3d8** (2026-11-09): Larry (copia), del J1, con el Milagro del Support, sobre él, Bizzante y Rockardo (heridos, con
  Debilitado / Sangrado / Debilitado): **una sola tirada «Cura 3d8: [6, 1, 7] = 14» para los tres** (15 → 29, 12 → 26, 20 → 34) y a cada uno le sacó
  su estado malo; el Goblin (rival) adentro del área, nada; el texto dice «cura 3d8… una sola tirada para todos». Costó 2 No2 y 10 SP. Sin errores.
- [x] **Barrido armado por un jugador para su invocación** (2026-11-09): el J2, en la ficha de Bizzante (copia), ✎ Editar la Abeja Gorda →
  Habilidades → «+ Habilidad» → ✨ Automático → «Giro de aguijón», No2 como un ataque, cooldown 3 → Ejecución: «Ataque con mi arma» → la
  tarjeta de la PdG → tildó **«🌀 Giro (como el Barrido)»** → Crear y Guardar (queda `barrido: true`). En el mapa, la Botonera de la abeja la
  muestra («2 No2 (como un ataque) · CD 3»); al Ejecutar se cobró una vez (4 → 2 No2), brillaron los tres creeps de al lado y no Rockardo (aliado);
  elegido el Capataz, el orden fue **Capataz → Rata → Goblin** (agujas del reloj), con el cuadro desplegado desde cada uno: el Capataz esquivó, la
  Rata atajó con Parry pero perdió el Bloqueo (pasa la mitad: 30 → 27) y al Goblin le pegó con crítico ×2 (85 → 71). Sin errores.

- [x] **Línea H2 · Saltador, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba de
  niveles (vida 45/50/55/75/80, No2 6/7/7/8/8, PdG 7/8/9/9/10, Daño 9/9/10/11/12, Def 4/7/7/9/9). Salto (elige casilla; atacando, +1 PdG y Crítico
  frecuente +1; **sin atacar, para salir: 6 → 2 → 5 No2, cobró 1** y el cooldown quedó), Pisotón (Flash; Larry eligió Evasión y perdió: 5 directo
  y Pajaritos; Bizzante resistió con Res.CC tras un empate), Aguante (un golpe contado → Pegar fuerte «con el aguante» +2 dados), Dash (atravesó a
  Rockardo, que esquivó, y terminó detrás), Barrido (tres rivales en orden, una tirada por rival, efectos del hacha en cada uno), Coraza de primera
  línea («22 − Defensa 9 − 3 contra el primer golpe = 10») y la Poción de Cuero Duro. Sin errores. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Grebas del carnero: la Embestida** (2026-11-09, con la línea H2): caminando 2 pasos en línea recta hasta Larry, el ataque declaró
  «🐂 embestida: +2 PdG» y la tirada salió «1d10 +2 embestida». **Caminando 2 en línea y después Dash** hasta quedar pegado: 0, sin embestida en
  la declaración; **caminando 2 en línea y después Salto**: 0. Ya funcionaba con la regla del dueño (el Salto y el Dash no dejan ruta); no hubo que tocar código.
- [x] **Línea T2 · Muralla con púas, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la
  prueba de niveles (vida 60/65/70/90/95, Def 5/8/8/8/8, PdG 6/6/8/9/10, PdG.Esp 3/3/4/4/4). Coraza de púas (sobre sí y sobre un aliado; Rockardo le
  pegó 25 y **le volvieron 7**), Escudo humano (crítico de 48 a la Muralla 4: 24 a ella y 24 a la Muralla 5 —5 del escudo—, y **las Espinas de la 5
  no devolvieron nada**), Velo espejado (Lengua de fuego de 8 → **el Espejo devolvió 2**; con la Bola de fuego, en área, **nada**), Provocar (nv3:
  4 + 3; resistido una vez, la otra Bizzante quedó Provocado y la Muralla Desafiante), Blindaje (Barrera 12: un crítico de 44 entró 32), Aguante
  (+2/+2; un golpe contado → el ataque siguiente con +1d8), el Mantelete (Defensa +4 solo contra la varita de granizo, no cuerpo a cuerpo), el
  Bloqueo por pieza (escudo 1d12, hacha 1d8+1), Derribar 25 % del hacha y la Poción de Cuero Duro (escudo de 15 físico). **Dos arreglos:** el
  cartel «Tenés sobrepeso» (y cualquier cartel de la Botonera que pide el duelo) salía sin estilo y con todos los demás carteles sueltos (los
  «carteles sueltos de la ficha» de la prueba 10); y si una habilidad de un creep esperaba su objetivo y se empezaba otra elección (por ejemplo,
  Atacar con un personaje), la primera se perdía sin devolver lo cobrado. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea W2 · Berserker, niveles 1 a 5** (2026-11-09): números iguales a la prueba de niveles (vida 45/50/55/70/75); Golpe desesperado por franja de vida, Furia, Pegar fuerte, Aguante descargado con Pegar fuerte (+3 dados) y con el Barrido (+2d6 solo al primero), Golpe brutal (Guardia baja), Regeneración +3, Espinas de las Pieles erizadas (devolvió 22), las dos espadas del nv5 (PdG 1d10 / 1d10+1, primer ataque de cada una a 3 No2), el Facón y la Poción de Regeneración menor. Sin errores.
- [x] **Línea D1 · Maldito, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba de
  niveles (vida 40/45/45/55/55, PdG.Esp 13/15/17/18/21, en modo SP). Maldición de la coraza (Coraza maldita −2/−2, 3 turnos), Aguja siniestra (1d6
  directo, Herida sombría y Punto débil), la Varita del susurro contra Larry del J1 (no se esquiva: Res.Esp; salió el Silencio 25 %), Maldición
  debilitante (1d6 que frena la Defensa especial, Debilitado y Lento), Escalofrío (Res.Mt, 1d4 y −2 PdG), la Varita de la grieta (−2 Defensa), Aguja
  del desamparo (5 SP; Larry quedó Expuesto y su Evasión salió «÷2» sin Parry), la Capa de escamas de pez espejo (**el Espejo devolvió 1** de un
  Escalofrío directo), el Muñeco vudú (Debilitado 1 turno al primer daño especial), Anulación (elige qué sacar: le sacó el Escudo especial y le dejó
  la Bendición) y la Runa de debilidad (la trampa, con el aviso del cono de visión). **Arreglado:** volver a apretar «Ejecutar» con una habilidad
  esperando el objetivo cobraba dos veces y al cancelar devolvía una. También se sacó del mapa el Mazo del juez que había quedado tirado de la
  prueba 9 (Rockardo lo tenía en su ficha). Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea S1 · Sanador, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba de
  niveles (vida 45/50/55/60/65, PdG.Esp 12/13/15/16/18, en modo SP). Sanar (1d6+4; con Manos de curandero +5), Purificar (saca el Veneno y cura 5 + 5),
  Oleada sanadora (una tirada para todos, +2 a cada uno), la Varita de cura (1d10) y la de cura mayor (2d8 + 5), Smite (2d4 directo, Marcado y la Luz
  sanadora +2 al Sanador), Cambio de guardia (el Capataz y el Goblin cambian de lugar al empezar la ronda), Círculo de sanación (+4 + 2 al ponerlo y
  otra vez en la ronda siguiente) y el Pergamino de Regeneración menor (+5 al que lo usa; con Manos, +7). **Arreglado:** los avisos del pergamino
  a los creeps aliados llegaban todos juntos y se veía solo el último; ahora salen en fila. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea M1 · Piromante, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba de
  niveles (vida 40/45/50/55/65, PdG.Esp 14/15/16/18/19, en modo SP). Lengua de fuego (2d6+3 y Quemadura), Muro de fuego (el largo, 4 casillas; al
  cruzarlo, 3d4 directo y Quemadura), Parpadeo (3 casillas, sin oportunidad), Bola de fuego (una tirada para todos; **el Espejo de Rockardo no
  devolvió nada**), la Botella con un diablito (+2; con un 1 en los dados, «¡te quemó!» 2), la Varita del chorro de lava (4 casillas; quien entra, 1d4),
  los Mitones (la varita costó 2 SP en vez de 3), Escudo elemental (el rodillo, el anillo eléctrico y el salto del rayo), Meteoro (la sombra, cae y
  cada uno con su dodge), el Chaleco de kevlar (Defensa 3 + 2 contra armas a distancia) y la Poción de SP menor. **Arreglado:** el Escudo elemental
  no se podía poner sobre sí mismo (el texto lo dice). Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea R1 · Tirador de precisión, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con
  la prueba de niveles (vida 35/40/40/50/55, PdG 11/14/15/16/17). Tiro certero (crítico, ignora la Defensa), Tiro a la cabeza (Apuntando: el disparo
  siguiente +2 PdG con la respiración contenida, se gasta), Vigilancia (Bizzante se movió en la mira → «¿Dispara?» → disparo con +2), Tiro al arma (el
  Mazo de Rockardo voló 2 casillas), Disparo señalador (Presa y Marcado; con la Presa, el siguiente le hizo +2), Ojo crítico (Crítico frecuente 1 en el
  rango), Flecha que atraviesa (segundo objetivo con la misma tirada y **sin Espinas de vuelta**), Botas de mensajero («Evasión (+2 contra
  oportunidad)»), Flecha perforante (se gasta al disparar; la común no). **Tres arreglos:** cerrar el «¿Qué flecha?» de una habilidad no devolvía
  lo cobrado; la Mesa decía «Quedó con Presa, Marcado» aunque el Invulnerable los frenó; el segundo objetivo de la Flecha que atraviesa perdía el
  Ojo crítico. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea L2 · Envenenador, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba
  de niveles (vida 35/40/40/45/50, Evasión 9/9/10/14/15). Estocada (perfora 3, +1, Veneno ×2 de la daga), Hoja envenenada (Veneno ×2 + ×3 = 5),
  Tajo veloz (+2 PdG, +2, Crítico frecuente +1), Golpe a la rodilla (Rengo 2), la Daga de la viuda verde (Veneno ×3 siempre, sin perforar: contra
  Defensa 15 no entra), Hit and run (el cartel «se aleja», 1 casilla gratis y sin oportunidad), Escurridizo, la Chaqueta del corredor (Evasión «con +2
  contra oportunidad», esquivó), Zuecos (Res. tóxico y ácido +1), Ráfaga de cortes con el Anillo del pantano (tres «Veneno ×4 (3 + 1 del
  envenenador)»), el Óleo venenoso (+2 y Veneno ×3, la carga se gasta) y el veneno que se suma entero (2 → 5 → 8; 5 → 10). **Arreglado:** el duelo
  del GM decía «le llegó a su ficha» aunque el personaje estaba Invulnerable (lo pedido en la prueba 7): ahora dice «no entró: está Invulnerable».
  Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea L1 · Sangrador, niveles 1 a 5** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba
  de niveles (vida 30/35/35/40/40). Golpe que sangra (con crítico, Sangrado permanente), Sal en la herida (+2 dados contra uno que sangra), Tajo al
  tendón (cada casilla que se mueve, 1 de vida directo), Ráfaga de cortes (el Sangrado de la Hoz se tiró 3 veces y se acumuló), Corte en la arteria
  (Crítico frecuente +2 y, con el crítico, Sangrado permanente), Ojo crítico y Ojo de carancho (+1 a la PdG contra uno con estado malo), Paso atrás
  (+2 a la Evasión y el paso gratis), Escurridizo (el paso pagando 1 No2), las Botas de mensajero (+2 contra oportunidad y Levitar 2) y el Óleo
  venenoso. Sin errores. Una cosa para el dueño (el aviso del duelo cuando el Invulnerable frena el Sangrado). Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea H1 · Embestidor, niveles 1 a 4** (2026-11-09): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba de
  niveles (vida 50/55/60/80). Carga que derriba (corrió 3: +3 PdG y daño, Fuerza + 3 contra la Res.CC), Takle (resistido y ganado: −3 No2, empujón
  que chocó, al final del orden), Salto aplastante (elegir dónde caer, el aplastamiento, ¿atacar?, crítico), Aguante con 2 golpes descargado en
  Pegar fuerte (+3 dados), el Derribar 50 % de las dos hachas, el Pergamino grupal de Paso Fantasma. Sin errores; dos cosas para el dueño (el nivel 1
  no llega a la carga de 3 con sus No2; la carrera no carga el Anillo de Paso Fantasma). Detalle en `pruebas-en-el-mapa.md`.
- [x] **🐞 «Podés usar» adentro del cuadro del duelo** (2026-11-09, la captura del Escudo humano de la prueba 5): la columna de Flash (🛡 ✨) se ubicaba
  con el cuadro achicado por la animación (al desplegarse desde su token o al volver de apartarse: Demora, Cambiar de lugar, el gancho) y quedaba ~1 s
  en el medio, sobre «14 contra 3» y el Crítico. **Arreglado** (`comun/flotantes.js`): toma el lugar final del cuadro y espera escondida a que termine
  de desplegarse. Probado con `Duelo.apartar`: siempre afuera, a la derecha. Capturas `cola-06b-*`.

- [x] **Línea T1 · Escudero, niveles 1 a 5** (2026-11-08): agregados desde el Pool esencial; los números en el mapa coinciden con la prueba de
  niveles. Golpe de escudo (2d10 del escudo, Sentado y Demora), Piel de hierro (+4/+4 y +1 a la Res. a crítico), Provocar (falla y funciona, con
  Desafiante), la poción de Cuero duro, el Parry y el Bloqueo por pieza (hacha 1d10 / escudo 1d12), Aguante descargado con Golpe de escudo (+1d10 y
  +1 de cooldown), Devolver gentileza (ganó Parry y Bloqueo → «¿contraatacás?» → contraataque con el hacha), Interponerse con Espinas (devolvió 5),
  Escudo humano (mitad al Escudero, sin Espinas de vuelta) y el Hacha del forjador (tiró su 50 %). Sin errores. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Línea W1 · Hachero, niveles 1 a 5** (2026-11-08): agregados desde el Pool esencial de GM Tools; los números en el mapa coinciden con
  la prueba de niveles; Pegar fuerte, Romper armadura + el arma (se suman), Golpe demoledor (arranca en cooldown, ×2 + el arma), Barrido, Arte de la
  guerra, Remate (+2 dados) y el pergamino, bien. **Error arreglado:** un Flash marcado no valía con la tirada escrita a mano. Detalle en `pruebas-en-el-mapa.md`.
- [x] **Milagro, versión de clase** (2026-11-08): Larry (J1) con el Milagro del Support: flor de diámetro 5, cura 2d8 y saca el estado malo
  más reciente a los tres aliados de adentro (él incluido), no toca al caído ni al creep de adentro; cobra 2 No2 y 10 SP; la segunda vez avisa «una vez
  por combate» y deja seguir; se libera al terminar el combate. Sin errores. Una sola tirada de 2d8 para todos (a confirmar). Detalle en `pruebas-en-el-mapa.md`.
- [x] **Barrido hecho por una invocación** (2026-11-08): la Abeja Gorda de Bizzante (J2), con un hacha y el Barrido, contra tres creeps:
  se cobró una vez, eligió el primero, orden en el sentido de las agujas del reloj (el aliado al lado no entra), un duelo entero por rival (crítico
  con Rompe armadura, Parry + Bloqueo, esquive). Sin errores. Falta en el editor de habilidades de la invocación una forma de armarle un giro
  (se le copió el Barrido de creep). Detalle en `pruebas-en-el-mapa.md`.
- [x] **Coletazo de una bestia** (2026-11-08): un ataque entero por rival en el sentido de las agujas del reloj, pulso y cuadro desde cada token,
  críticos, Veneno y Empujón al que pega, nada al que esquiva; el empujón contra un token choca una sola vez. Sin errores. Detalle en `pruebas-en-el-mapa.md`.
  **Decidido (dueño, 2026-11-24, P326):** tira el daño el dueño de la zona; el GM sabe que le pegó «a un personaje oculto», sin nombre ni
  token: «el muro le hizo N de daño a un personaje oculto». El escondido sigue escondido y se puede seguir moviendo. Lo mismo con el inmune
  (la Crónica y la Mesa sin nombre; «esto es fácil de resolver, supongo»).

- **✅ hecho (2026-12-04) — 🎬 Una animación para el que cae** (`vtt-hexgrid/js/148-caida-fx.js`; dueño: «esa pantalla roja con el contador, que
  aparezca como si te hubieras muerto y que ahí hubiera un efecto como de, no te moriste porque tenés tal cosa. Si tenés solo una cosa, que se active
  automáticamente la animación»). Solo en la pantalla del jugador que cae. Sin con qué volver: la pantalla roja entra con un fogonazo, el contador
  grande en el centro sube a su lugar y la cámara viaja al token. Con una forma de volver: la pantalla roja con el 5, «…pero no te moriste: tenés el
  Pacto» (el ícono y el color de cada forma), la cámara al token y la animación de siempre; el cartel «Zafaste de morir» espera a que termine. Con
  varias, el botón de elegir de siempre. «Reducir movimiento»: nada de esto. Probado con clics en «Prueba · General» (el Pacto y caer sin nada, J1).
  **Ajuste (2026-12-04, dueño: «el cartel de Te re kbió también tendría que aparecer en el mapa… aceptar… se cierra el cartel rojo como para generar un
  momento de te moriste, pero te salvás»)**: en el mapa sale el mismo cartel «TE RE KBIÓ» con «Aceptar»; si vuelve, recién al aceptar sale «…pero te
  salvaste» con el nombre (Ankh de Reencarnación, El Pacto…) y la animación. Probado con clics (Ankh en el cinturón y caer sin nada).
  Lo pedido: (dueño, 2026-12-03): cuando alguien cae, que en su pantalla aparezca un cartel grande de
  «te recabió», como si hubiera muerto; si tiene con qué volver (☥ el Ankh, el Pacto, la Llama de Fénix), en esa misma pantalla una animación de
  eso (la del Pacto, la del Ankh…) y después la cámara lo lleva a su token. Diseñarla con el dueño antes de programar (cómo se ve, cuánto dura, qué
  pasa con «reducir movimiento», si la ven los demás, qué pasa cuando hay que elegir entre varias formas de volver).
- **✅ 👣 Estela de pasos en los líquidos** (dueño, 2026-12-03): en todas las zonas líquidas (el charco de agua, el aceite, el napalm,
  el aceite encendido), cuando alguien camina por encima, que deje una **estela de 2 o 3 casillas detrás**: ondas como de pasitos que se abren
  y **van desapareciendo con el tiempo**. Diseñarla con el dueño antes de programar (cómo se ve cada pisada, cuánto tarda en borrarse, si la
  ven todos y qué pasa con «reducir movimiento»). **Decidido (dueño, 2026-12-03): un personaje en sigilo que camina sobre un charco SÍ deja
  huellas** («eso me parece divertido») — hoy las ondas del agua se esconden si el token está oculto (`aguaOndasDibujar`): eso cambia.
  Ojo (Claude, 2026-12-03): el agua ya tiene ondas en cada paso (2026-11-05, `aguaPasos`/`aguaOndas`, vtt-hexgrid/js/50; ya no se muestran si el token
  está oculto o en la niebla). Faltaría: sumarlas al aceite, al napalm y al aceite encendido, y que la estela quede 2 o 3 casillas detrás y se borre despacio.
  - **✅ Hecho (2026-12-04, dueño: «va así»).** vtt-hexgrid/js/50 (`liquidoEn`, `aguaPasos`, `aguaOndasDibujar`): la estela queda en las **últimas 3
    casillas** que pisó, con ondas que se siguen abriendo y se apagan en ~6 s (la más vieja primero; una pisada por casilla). Agua: celestes; aceite:
    oscuras, más lentas y espesas, con brillo tornasolado; napalm / aceite encendido: claras sobre el fuego, con chispas. La ven todos los que ven la
    casilla, **también en sigilo**; no la del token oculto con el 🙈 del GM ni en la niebla. Con «reducir movimiento», una mancha quieta que se apaga.
    Probado con clics: Blanco J1 cruza agua, aceite y napalm; J2 ve la estela de cada uno, se borra a los 7 s, y en sigilo también la ve.
  - **Pendiente (dueño, 2026-12-04):** reforzar la estela en el aceite (y quizás el napalm): se ve poco. Propuesta de Claude: cada pisada abre un hueco
    oscuro que se va cerrando, más un anillo claro más grueso. El dueño la va a mirar primero en la animación (videos del 2026-12-04) y después decide.
- **✅ 🔥 La animación del aceite que se prende** (dueño, 2026-12-03): «ver la animación de cómo se enciende el charco de aceite y se
  expande. Si es, por ejemplo, solo un casillero de fuego que toca el aceite, se tiene que ver cómo se va transformando el aceite en fuego». Hoy
  (P447) el charco pasa de golpe a «Aceite encendido». Diseñar la animación (el fuego arranca en las casillas que toca la llama y corre por el aceite
  hasta cubrirlo entero), mostrarle **un video** al dueño antes de dejarla.
  - **✅ Hecho (2026-12-04; el dueño vio el video: «la animación del aceite también está bien»).** vtt-hexgrid/js/50 (`aceitePrendeDibujar`): en cada
    pantalla, un «Aceite encendido» recién creado (menos de 8 s; las zonas ahora guardan `creado`, js/07) arranca en sus casillas que tocan otro fuego
    y se prende de a una vuelta de casillas cada 0,38 s, con una llamarada en el frente; lo que falta se ve como aceite. Con «reducir movimiento»,
    de golpe. De paso, los pasos de la estela más pausados (0,32 s entre pisada y pisada; dueño: «quedaron bien»).
- **✅ hecho (2026-12-04) — 🎲 Repetir una tirada que se cargó a mano con un número: tirar los dados de esa tirada (P444, la a)** (dueño, 2026-12-04): el Enyetar,
  el Golpe de suerte y el Mal de ojo, sobre una tirada cargada con «Elegir manualmente» y solo un número, hoy «repiten» el mismo número. Que tiren la
  fórmula de esa tirada (la del stat: 1d8+1 para la Fuerza del Warrior). Probar con clics.
  **Hecho:** al escribir solo un número, la tirada guarda también los dados del botón de ese paso (`base`, la 🔍 de la página que tira:
  «1d6+1»); al repetirla (`Duelo.enyetarTirada`, que usan los tres) se tiran esos dados y se le suma lo que se le agregó después al número
  («+1 espalda»). Probado con clics: el GM escribió PdG 12 (+1 espalda = 13) para el Warrior, Blanco J1 lo enyetó → 1d6+1 sacó 5, +1 espalda = 6.
  Sin dados anotados (una pantalla que no sabía la fórmula), queda como antes.
- **✅ hecho (2026-12-04) — 🙈 La zona de un aliado sobre un jugador escondido: el daño en la pantalla del escondido (P449, la b)** (dueño, 2026-12-04): como con la
  zona de un creep (P345, y el arreglo de la prueba 14): el daño con dados lo tira la pantalla del escondido y lo ven solo él y sus aliados (el GM, solo
  con 👁). Caso de prueba: Blanco J2 tira el Chorro de lava por Blanco J1 en Sigilo; el GM no tiene que ver el cuadro ni las líneas con los nombres.
  **Hecho:** la zona de un jugador ahora va igual que la de un creep (vtt-hexgrid/js/08 y js/112: ya no se fija de quién es la zona). Probado con
  clics: J2 tiró el Chorro de lava por J1 en Sigilo → el 1d4 se tiró en la pantalla de J1 (50 → 48), las líneas de la Mesa van marcadas para su
  bando (J2 las ve, el GM no) y nadie abrió el cuadro del duelo.
- **✅ hecho (2026-12-04: la mesa elige de todos sus estados, ver P445) — 🚫 Revisar con el dueño qué estados son «mágicos» (los que saca la Anulación) (P445)** (dueño, 2026-12-04: «ponela al final de la cola»):
  repasar la lista de `docs/preguntas-abiertas.md` P445 estado por estado (mágicos, físicos, dudosos) y si lo del equipo o las pasivas se puede anular.
- **✅ no hace falta (dueño, 2026-12-04: «ya estaba resuelto, englobado en cuando es una situación incierta que diga turno de GM y listo») — 🙈 «le toca a Alguien» en la pantalla del propio jugador (P449, de paso)** (dueño, 2026-12-04, a la cola): cuando el GM oculta a un
  personaje con el 🙈 del token (no el Sigilo), el cartel de una zona en la pantalla de su propio jugador dice «Alguien» en vez de su nombre. Revisar
  y proponerle al dueño que en su pantalla diga el nombre.
- **✅ hecho (2026-12-04) — 🪙 Deshacer con la WC-Moneda: un solo cartel en la Mesa** (dueño, 2026-12-04, a la cola): al deshacer una tirada con una
  WC-Moneda, la Mesa muestra dos carteles seguidos («🃏 … usó una wildcard sobre su PdG…» y «🪙 … usa un Re-roll (WC-Moneda)…»). Unirlos en uno solo.
  **Hecho:** eran tres líneas (la pausa, el pago y «vuelve a tirar su PdG: vale la segunda»), además de la «↩ Deshecho…». Queda solo esa, que ahora
  dice con qué se pagó: «↩ Deshecho por 🃏 Re-roll con una wildcard de Blanco J1: el duelo … vuelve a su PdG (era 18: se vuelve a tirar y vale la
  segunda) y se resuelve de nuevo» (comun/duelo.js `yetaPausar`, `reabrir`, `reabrirDeshecho`; vtt-hexgrid/js/138). De paso: 2 de 5 veces, al tocar
  «Deshacer», salía «Esa tirada ya no se puede repetir» sin gastar nada (la pantalla todavía no veía la pausa): ahora hace un segundo intento a los
  1,5 s y, si falla igual, deja un aviso en la consola con el motivo. Probado con clics (dos veces seguidas, bien).
- **✅ hecho (2026-12-04) — 😵 Los caídos en el orden de turnos: inconsciente ≠ muerto** (dueño, 2026-12-03): hoy la fila de alguien fuera de combate lleva 💀
  (vtt-hexgrid/js/04, `ini-nombre`). Quiere: **😵 (la carita con cruces en los ojos) mientras está inconsciente** y **💀 solo cuando está muerto**.
  Ojo: el 😵 ya se usa para el Mareo (la franja de la tarjeta de una invocación); ver si conviene otro dibujo o si no se confunden.
  (2026-12-04, dueño: «agarrá, sumalo al final de la cola»): va con 😵, como se propuso; se movió al final.
  **Hecho** (`iniciativaCaidoComo`, vtt-hexgrid/js/04): 😵 un personaje en 0 (inconsciente, con sus turnos para que lo levanten); 💀 un personaje
  muerto del todo (`muertoDef`), un creep derrotado o una invocación en 0 (no tienen «inconsciente» aparte). El cartelito al pasar el mouse dice cuál.
  Probado con clics: J1 inconsciente 😵, J2 muerto 💀 y el Warrior en 0 💀, igual en la pantalla del GM y la de J1.
- **✅ 🫳 Bolsillo ajeno: chance de Buena o Raro aunque el creep tenga consumibles, y el robo de un creep a un jugador** (dueño, 2026-12-04;
  hecho y probado con clics el 2026-12-04). Reglas del dueño: **un jugador le roba a un creep** → con el cinturón vacío, un consumible esencial
  común al azar; si no, uno de los que tenga en el cinturón, al azar; **siempre** 10 % de llevarse uno de Buena Calidad y 2 % uno Raro en su lugar
  (`Combatiente.roboCalidad`, lo del cinturón queda en el creep), más el oro de un creep humano (1d12 × nivel del ladrón) o humanoide (1d6 × nivel).
  **Un creep le roba a un jugador** → un consumible del cinturón al azar y 1d12 × el nivel del creep en oro; con el cinturón vacío, el doble de oro;
  nunca más de lo que el jugador tiene (`roboCreepAPj`, `roboOroCreepAPj`; la ficha lo descuenta: «🫳 X te robó: Poción de HP y 1 DDE (100 → 99)»).
  Si el creep escapa se lleva todo; si cae, lo devuelve en su botín (`oroRobado`).
- **✅ 🫳 Bolsillo ajeno: oro a humanos y humanoides, cartel de lo robado y cinturón o mochila** (dueño, 2026-12-04: «además de robar un consumible,
  robe siempre un poco de oro, pero solo si el creep es humanoide o humano… humanoide un dado de 6 por nivel… humano un dado de 12 por nivel… si tenés
  un slot vacío en el cinturón, te tiene que preguntar»). Un personaje que le roba a un creep (js/47 `roboPjACreep`): lo del cinturón (o el
  consumible encontrado) y además oro si es humano (1d12 × nivel del ladrón) o humanoide (1d6 × nivel); se le descuenta del botín (`oroPerdido`).
  En la pantalla del ladrón, el cartel «¡Le robaste a …!» (`roboBotinCartel`) con lo que se llevó y, si le queda lugar en el cinturón (`resumen.cinLibre`),
  «🎒 Al cinturón» / «👜 A la mochila»; de ahí sale el «Robo ganado» (`donde`) y sigue la huida. Lo mismo de jugador a jugador. La Mesa dice
  «Le robó X y N DDE (1d12 × nivel 1)» en vez de «Quedó con Robo» (comun/duelo.js). Probado con clics: J1 al Warrior (humano), una vez al cinturón y
  otra a la mochila.
  (2026-12-04, dueño: «que diga directamente lo que robó»): el cartel y la Crónica ya no dicen «No tenía nada en el cinturón»; solo lo que se llevó.
- **✅ 🐢 Interruptor «Menos animaciones» en el ☰** (hecho y probado con clics el 2026-12-04: `menosAnimaciones()` en comun/menu-sitio.js reemplaza las 17 copias; prendido, el mapa redibujó 8 veces por segundo en vez de ~45, los tokens saltan a su casilla y el fuego, el aceite y el agua quedan quietos) (dueño, 2026-12-04: «sí, anotalo en la cola»). Hoy el mapa calma algunas animaciones
  solo si la compu tiene prendido «reducir movimiento» (Windows: Accesibilidad → Efectos visuales → Efectos de animación; Mac: Accesibilidad →
  Pantalla → Reducir movimiento), que el navegador avisa con `prefers-reduced-motion`. Sumar en el ☰ del sitio (comun/menu-sitio.js) un interruptor
  «Menos animaciones», guardado en esta compu, que haga lo mismo aunque la compu no lo tenga prendido: una sola función común (p. ej.
  `menosAnimaciones()`) que mire las dos cosas, y reemplazar con ella cada `matchMedia('(prefers-reduced-motion: reduce)')` repetido en
  vtt-hexgrid/js y comun (hoy hay varias copias: `lentoDemora`, `escudoPoco`, `cambioPoco`, `blinkTvPoco`, `lanzaPoco`, `pisadaQuieta`…).
  **Pregunta abierta (dueño, 2026-12-04: «¿sirve para cuando la compu se te puede poner lenta?»):** tal como está hoy, casi no (el mapa se sigue
  redibujando por el fuego, el aceite y las nubes). Se le propuso que el interruptor también alivianara (apagar o simplificar lo que más carga: llamas,
  chispas, el movimiento del aceite y las nubes, las partículas). **Decidido (dueño, 2026-12-04): las dos cosas** — que alivie el mapa y además
  reduzca los movimientos.
- **✅ 🍾 Bomba molotov en el catálogo** (hecha y probada con clics el 2026-12-04, `nuevo-bomba-molotov`: Común, 35; se tira dentro del Rango, flor de 7, PdG contra Evasión, 2d6 de fuego y deja napalm 3 turnos, 1d6 al entrar, por paso y al quedarse; prende el aceite. Dueño, 2026-12-04: «para esquivarlo hay que hacer dodge roll» (el que gana la Evasión sale moviéndose o le pega igual: ya lo hace un área, probado) y «1d6 frenado por la Defensa especial es muy poco» → el piso es **directo** (`zonaQueda.directo`, nuevo: lo pasa comun/duelo.js y lo usa `dueloZonaQueda`, js/13)) (dueño, 2026-12-04: «sumá al final de la cola agregar bomba molotov al catálogo»). Diseñarla con el
  dueño antes de cargarla (qué hace al romperse: fuego en un área, ¿prende el aceite?; tirada, alcance, calidad y precio) y cargarla en comun/catalogo.js.
- **✅ hecho (2026-12-04) — 💥✨ Que ninguna zona aparezca de golpe (las de fuego y todas)** (dueño, 2026-12-04: «de pronto, ¡pum!, hace blink
  una zona de fuego…» y «revisar la aparición de zonas en general… que no haya apariciones de zonas bruscas»). Hecho de a pares, con video y visto
  bueno del dueño en cada uno (`vtt-hexgrid/js/50-superficies.js`, `zonaApareceK` y compañía; la zona común, en js/05): 🔥 fuego (fogonazo y borde
  irregular que crece con lenguas, no un círculo), 🍾 napalm (salpicón), 🛢 aceite y 💧 agua (se derraman desde el centro; el agua, con ondas),
  ❄ hielo (escarcha que avanza), ❄→💧 el charco del hielo (se agrieta y se vuelve transparente: el hielo de verdad no se dibuja mientras),
  🌋 lava (corre de casilla en casilla; el chorro de la varita: caen gotas en el orden del camino marcado), ☁ nubes y 🌫 niebla (ya se
  expandían, js/112) y el resto de las zonas (se encienden desde el centro, de a un anillo). Todas en menos de un segundo (el chorro y el derretido,
  un poco más), en todas las pantallas, nada con «Menos animaciones» y nada de lo que ya estaba al abrir el mapa. De paso (dueño): las zonas de
  fuego, sin la «nubecita» (orilla ondulada); el napalm, fuego líquido espeso; la lava, con costra irregular también adentro.
