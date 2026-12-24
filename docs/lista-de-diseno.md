# 🎨 Lista de diseño

Pedido del dueño (2026-11-24): «para ordenar el desarrollo vamos a manejar 3 listas»:

| Lista | Dónde | Qué va |
|---|---|---|
| 🛠 **Desarrollo** (la cola) | [`cola-de-pruebas.md`](cola-de-pruebas.md), «🛠 Cola de programación» | Lo que hay que programar o probar, de a una tarea, con «avanzá». |
| 🖥 **Para ver en la compu** | [`pendientes.md`](pendientes.md), «🖥 Para recordarle al dueño cuando esté en la compu» | Lo que el dueño tiene que ver o hacer en la compu (pegar reglas, mirar algo en pantalla grande…). |
| 🎨 **Diseño** (esta) | este archivo | Temas de diseño que necesitan tiempo y dedicación: catálogo, tiers altos del equipo, razas, creeps, pasivas, skills… |

Cómo se usa: cuando aparece un tema de diseño grande, se anota acá (no en la cola). Cuando el dueño decide trabajar uno, se abre la conversación;
lo que salga para programar pasa a la cola de desarrollo. Las preguntas puntuales sin decidir siguen en [`preguntas-abiertas.md`](preguntas-abiertas.md).

## La lista (de lo más corto / simple a lo más largo)

> **👁 Escala de visión para los ítems (dueño, 2026-12-24, N42), para cuando se cree o audite todo lo Raro o superior** (todavía falta hacerlo): lo que da visión
> sola, sin luz: Común 1 · Buena 2 · **Raro 3 · Excepcional 4 · Legendario 5**. Archivados que ya dan visión y habrá que ajustar: Antifaz del ave nocturna y Casco del
> centinela (Raros, 2), Casco de ojos de águila (Excepcional, 3) y Yelmo del Ojo Que Todo Lo Ve (Legendario, 3).

> **Orden (dueño, 2026-11-24):** de menos complejo / largo a más, para ir trabajando de menos a más. Lo nuevo se ubica según eso.

- [x] (✅ decidido 2026-11-25: queda una sola pasiva de +1 Rango, que pasa a llamarse «Rango amplificado» (antes Vista de halcón), para todo lo de rango; Largo alcance arcano se saca → cola) **🔭 Diseñar «Largo alcance arcano»** (dueño, 2026-11-24): hoy da lo mismo que Vista de halcón (+1 Rango); Vista de
  halcón queda. Propuesta de partida: algo propio del Mago, p. ej. +1 al alcance solo de habilidades y varitas.
- [x] (✅ decidido y programado, 2026-11-30 y 2026-12-02; ordenado el 2026-12-05) **🧑 La clase del personaje y el costo de las habilidades**
  (dueño, 2026-11-24). **Cómo funciona hoy** (`comun/clases-personaje.js`, `ficha-personaje/js/15-clases.js`):
  - **Clase y Subclase:** la Clase se elige de una lista (las 7 u «Otra») en la ficha y en el asistente de personaje nuevo, y define el costo; la
    Subclase es libre, cómo la llama el jugador (p. ej. Bizzante: clase Asalto, subclase «Asalto ligero / Apicultor»).
  - **Costo de Job de una habilidad:** de tu clase principal o de una desbloqueada, 1; de otra clase, 2; Misceláneas, 2 para todos; propias
    (custom), 2; **sin clase elegida, todas a 2**, con el aviso «Elegí tu clase principal arriba, en la cabecera». A mano en el editor: `jobCostoAMano`.
  - **💎 Piedras de clase** (dueño, 2026-12-02): la primera (la principal) cuesta 0; cada nueva cuesta tantos puntos como piedras extra ya tengas
    + 1 (la 2.ª 1, la 3.ª 2, la 4.ª 3…; `costoPiedra`, `jobDesbloqueos`). Sin tope de clases. Desbloquear es narrativo: cuando la historia lo da y hay
    Job, se acuerda con el GM; lo hace el jugador desde su ficha. Una ✕ saca una piedra puesta por error y devuelve la más cara.
  - **Sin devolución:** las habilidades de una clase compradas antes de su piedra siguen costando lo que se pagó (`jobCompra`, `congelar`). La
    «piedra por cantidad» (ofrecerla sola al juntar varias de una clase) quedó apagada (`PIEDRA_APAGADA`).
  - **Deuda de Job:** en rojo y negativo («Job −3») con un cartelito («Este personaje debe 3 puntos de Job: los va recuperando con los próximos que
    gane»). No bloquea nada.
  - **«Ver» de una habilidad:** de dónde salió («De la clase Shooter» / «Propia» / «De la biblioteca, subida por X»), el porqué del Job («1 punto:
    es de tu clase») y el Costo con unidades («3 SP · 1 No2»); sin notas de desarrollo en el «📋 Detalle».
  - **«+ Habilidad»:** «Las de tu clase (X) y las de las clases que desbloqueaste (Y) cuestan 1 de Job; las de otra clase, 2. Te quedan N»; cada
    botón con su costo (tu clase ★, desbloqueada 🔓 con borde dorado, las demás «2 de Job»); en una clase ajena, «🔓 Desbloquear X».
  - **«+ Pasiva»:** abre con tus clases marcadas (+ 🌐 Cualquiera) y después recuerda lo último marcado en ese personaje. Las pasivas no cuestan
    según la clase: el rol solo filtra.
  - **¿Una principal o varias a 1?** Lo resuelve el dueño con Seba (2026-11-30: «desestimarlo»); queda una principal + desbloqueadas.
- [ ] **🧑 Los personajes que ya existen: elegir su clase y recalcular el Job** (2026-11-30): **lo hace el dueño con el grupo en una sesión**.
  Mientras no eligen clase, sus habilidades de clase cuestan 2 y pueden quedar en deuda (en rojo), provisoriamente. Ejemplo: Bizzante, que hoy
  tiene «Asalto ligero/Summoner/Support/Shooter/Warrior» escrito a mano.
- [ ] **🐝 Cargar la clase del Summoner** (dueño, 2026-12-01: «otra cosa pendiente para anotar a la lista de diseño es cargar la clase del
  summoner»): el Summoner ya se puede elegir como clase (es la 8.ª de la lista), pero sus 10 habilidades son las del diagrama viejo, sin
  auditar y todas a mano (`comun/skills-clase.js`): falta definirlas una por una (2026-12-05, se empieza) y sus pasivas. Depende de las reglas que el dueño está definiendo con el grupo. **Lo dicho (dueño, 2026-11-30):** «el Especial y la resistencia a
  las tiradas que van con Especial, es muy probable que las invocaciones la compartan con el caster; pero la Defensa, por ejemplo, la tienen
  propia». Hoy (P343) una invocación resiste una trampa, una zona, etc. con **sus** números (Res.Mt, Res.Esp…); al definirlo, revisar qué stats
  salen del que la invocó (`InvCalculo.statValor`, `statYEstadosDe` en vtt-hexgrid/js/08) y cuáles son suyos.
  **Reglas generales decididas (dueño, 2026-12-05):**
  - **Las criaturas vienen armadas con la habilidad**: al comprarla, la invocación aparece cargada en la ficha con sus números (y se puede cambiar).
  - **La duración depende de cada habilidad**: algunas quedan para siempre (el Creep) y otras duran N turnos y explotan (los Elementales).
  - **Mantenerla invocada no cuesta nada.** **Activar su turno cuesta 1 No2 del summoner**; después, en su turno, la criatura usa **sus propios
    No2**. **El SP lo pone el summoner**: las habilidades de una invocación que cuestan SP gastan el SP de quien la invocó. (Hoy, programado distinto:
    una invocación no paga nada para jugar su turno y sus habilidades solo cuestan No2 propios: `comun/inv-habilidades.js`.)
  - **Las que duran para siempre cuestan 1 SP mantenerlas** (dueño, 2026-12-05; a confirmar si es por turno del summoner).
  - **Sin máximo de criaturas a la vez.**
  - ✅ **🐝 «Invocar Abeja Mejorada» de Bizzante, a las reglas nuevas** (dueño, 2026-12-08; habilidad custom, solo en su ficha): primero se elige la
    abeja (Diestra, Gorda, Ágil: ese stat = el Especial de quien invoca, los demás 4), después su habilidad (Veneno 2 stacks, +5 Defensa y Res. especial, o
    50 % de Lento); vuela siempre; sin mantenimiento; 3 turnos; al terminar o morir explota: su Constitución contra Evasión, daño ácido = su vida y Armadura
    rota. **Con fuego amigo** (dueño, 2026-12-08): también a los aliados, las otras invocaciones y quien la invocó. **Definido** (dueño, 2026-12-08): la flor de 7; el daño, **una tirada de la Constitución de la abeja** (`explota.danoStat: 'con'`; Con 8 → 1d8), viva o muerta (dueño: «independientemente de su vida»); para pegar, el Especial de quien la invocó contra la Evasión de cada uno (por ahora); el ácido no lo frena la
    armadura; «Veneno» = 2 stacks por golpe. **Cargada en la ficha de Bizzante** (partida del grupo, 2026-12-08) como «Invocar Abeja
    Mejorada (nueva)», con sus abejas «(nueva)», al lado de la anterior, que sigue igual por si algo falla; cuando el jugador la apruebe, se saca la vieja.
  - **Al sumar la habilidad aparece sola la tarjeta de la invocación** al final de la ficha (en «Invocaciones»), ya armada y unida a la
    habilidad; ahí se le carga la imagen (la tarjeta ya lo permite) y se puede cambiar lo que se quiera (dueño, 2026-12-05).
  - **P443 resuelta:** los Elementales y la Transformación usan **el Especial del summoner** (la Inteligencia vieja se descarta).
  - **Los números se adaptan:** cada criatura lleva sus stats (F, C, D, A, Especial) y de ahí salen sus propios números (vida, No2, defensas),
    con las mismas cuentas que un creep de hoy; no se copian la vida ni los No2 del diagrama viejo.
  - **Sin No2, no hay invocaciones** (dueño, 2026-12-05): si el summoner no tiene el No2 para activar el turno de una invocación (o un
    elemental), esa invocación no juega. **Los Elementales también cuestan 1 No2 por turno**, como cualquier otra invocación.
  - **Todas las invocaciones usan el Especial del summoner** (dueño, 2026-12-05; «hablaba de creeps, pero me refería a las invocaciones»).
  - **Números nuevos:** los stats del diagrama ya están en la escala de un creep de nivel 1 (≈ 33 puntos); vida = Con × 5 y No2 = Agilidad.
  - **El SP de mantenimiento, al empezar el turno del summoner** (dueño, 2026-12-05): en el resumen que se le abre («Empieza tu turno», lo que
    regeneró, los estados que bajaron…) aparece «Tenés N invocaciones activas» y, por cada una, un botón **«Pagar 1 SP»** o **«Desinvocar»**.
  **Habilidades, una por una:**
  - 🌱 **Flor Deku** (dueño, 2026-12-05): 4 SP; **permanente** (hasta que la maten, con el SP de mantenimiento). F 5 · C 3 · D 13 · A 9 · Especial del
    summoner → vida 15, No2 9. No se mueve (planta). Escupe semillas a distancia (Lanzador natural Tipo 3, cadencia 1, Semillas Tipo 1 peso 0); **su
    PdG es su propia Destreza**, no el Especial del summoner. No puede esquivar. **Inmune a críticos, pero débil al fuego: recibe el doble de
    cualquier daño elemental de fuego.** Para programar: la debilidad ×2 a un elemento no existe todavía (hoy solo hay Res. por elemento, que resta);
    «no puede esquivar» tampoco.
  - 🥔 **Wallnut** (dueño, 2026-12-05): 5 SP; permanente. F 2 · **C 13** · D 1 · **A 4** (dueño, 2026-12-05: «hay que subirle la agilidad») · Especial
    del summoner → vida 65, No2 4. No se mueve ni ataca. No puede esquivar, inmune a críticos y **débil al fuego** (doble daño de fuego), como la Flor Deku.
    **Provocar:** 1 SP del summoner + 1 No2 suyo; **de a uno**: el Especial del summoner contra la **Resistencia mental** del rival; si gana, queda
    Provocado (el estado que ya existe).
  - 🌿 **Enredadera** (dueño, 2026-12-05): 5 SP; **dura 3 turnos**; una zona de **5 casillas pegadas** que dibuja el summoner (elige la forma).
    **Atrapa al entrar y a quien empieza su turno adentro**: el Especial del summoner contra la Fuerza del rival; si gana, **Inmovilizado hasta que se
    suelte**: en cada turno suyo tira Fuerza contra el Especial del summoner para zafar; como máximo 2 turnos aunque no gane. **Aunque zafe, cada paso sobre la enredadera cuesta 2 No2.** **Sin fuego amigo** (no atrapa ni cobra a
    los aliados). **Se destruye con fuego, y el fuego se esparce por toda la enredadera**: con una animación que la va invadiendo hexágono a
    hexágono, lenta al principio y cada vez un poco más rápida (dueño, 2026-12-05). **Animación** (dueño): crece de un hexágono al siguiente siguiendo el trazo que hizo quien la lanzó (como
    la lava: `zonaApareceK` con `camino`, js/50) y al irse decrece (js/149). **Referencias** (Claude, 2026-12-05): Entangle de Baldur's Gate 3
    (brotan del suelo, terreno difícil, atrapa; se libera con Fuerza o con ayuda de un aliado: bg3.wiki/wiki/Entangle), Entangling Roots de Malfurion
    en Heroes of the Storm (raíces que salen en ráfaga y se cierran sobre el blanco) y las raíces animadas de God of War (2018). Idea de dibujo: brotes
    que salen del centro de cada casilla, se enroscan y se tocan con los de la casilla vecina; el atrapado, con raíces subiéndole por el token; al
    irse, se secan (verde → marrón) y se meten en el suelo; con fuego, se queman y quedan brasas.
    **Programado** (2026-12-06): `summoner-enredadera` (comun/skills-clase.js). Desde la Botonera, el summoner marca 5 casillas con clics, cada una pegada a
    alguna de las ya marcadas (`zonaForma: 'mancha'`, la primera dentro de su Rango); crece en ese orden. Duelo por token (Especial contra Fuerza) al aparecer, al
    entrar (aunque ya la haya atrapado antes) y al empezar su turno adentro sin estar atrapado; Inmovilizado 2 turnos con «¿se suelta?» (con ayuda de aliados) y
    raíces que le trepan por el token; 2 No2 por cada paso que sale de una casilla de la enredadera, solo a los rivales (no a quien vuela); sin fuego amigo;
    el fuego la quema (js/151). Probado en el mapa con clics (2026-12-06). **P451 (dueño, la b):** el que entra se frena en la primera casilla que pisa y
    tira ahí.
  - 🦟 **Nube de mosquitos** (dueño, 2026-12-06): 3 SP; **permanente** (con el SP de mantenimiento, como la Flor y la Wallnut). Ocupa una flor (la
    casilla y sus 6 vecinas). **Pega como cualquier zona: al empezar el turno del summoner**, a los rivales que están adentro: **el Ef.Esp del
    summoner contra la Constitución** de cada uno. **Sin fuego amigo.** **Sus propios stats** (propuesta de Claude, aceptada en general; números a
    confirmar): F 1 · C 4 · D 6 · **A 12** · Especial del summoner → vida 20, No2 12 (vuela rápido y se rompe fácil). **Se destruye** pegándole
    (tiene vida), con fuego o con viento. Del diagrama queda además el −1 al PdG de los rivales que están adentro (a confirmar).
    **Cerrado (dueño, 2026-12-06):** el daño es **la diferencia entre las tiradas** (Ef.Esp del summoner contra Constitución del rival); **se mueve**:
    avanza con sus No2 y la nube va con ella; **baja en 1 el PdG** de los rivales adentro: es una zona, pero móvil.
    **No ocupa lugar** (dueño, 2026-12-06: «algo intermedio entre un token y una zona»): puede quedar encima de otros y otros encima de ella,
    pasa entre los rivales sin ataques de oportunidad. ✅ Programada la etapa 1 (invocarla, moverla caminando con la bandada, no ocupa lugar, el
    duelo al empezar el turno). **Pica a los que atraviesa al moverse** (dueño, 2026-12-06): una vez por movimiento; a quien ya estaba adentro
    no le vuelve a picar por moverse. **La Defensa no la frena** (dueño, 2026-12-07): el daño es solo la diferencia de tiradas, directo a la vida.
    **Se agarra desde cualquier casilla de su flor** (dueño, 2026-12-07, la B). **Se le pega desde
    cualquier casilla de su flor o pegada a ella** (la otra mitad de la B). ✅ (2026-12-07) **−1 al PdG** de quien ataca desde adentro (arma o habilidad que tira PdG); **el fuego ×2** (estado «Débil al fuego», propio de la criatura: no se le va al caer ni al invocarla); **el viento**: en un borde no le hace nada, en el hexágono del centro la dispersa entera. **Vuela** (dueño: «no toca el suelo»): no dispara trampas ni la tocan las zonas del piso; las del aire, sí.
    **Animación** (dueño, 2026-12-06: «una especie de nube que cambia de forma»; referencia: las bandadas de golondrinas / estorninos, las
    *murmuraciones*). Propuesta de Claude: cientos de puntitos oscuros que se mueven como una bandada (cada uno sigue a sus ~7 vecinos más cercanos:
    no se amontona, va hacia donde van los otros y se acerca al grupo — las reglas «boids» de Reynolds), atados a la flor por una fuerza suave, así la
    masa se estira, se dobla y se vuelve a juntar sin salirse mucho; zonas más densas y más ralas que se corren como olas; al moverse la nube, la
    masa se alarga hacia donde va y la cola llega después; al pegar, se cierra un momento sobre cada rival; al aparecer, llega en un chorro desde el
    summoner y se abre; al morir, se dispersa. **Dibujo hecho** (2026-12-06, `vtt-hexgrid/js/152-mosquitos.js`): aparece, cambia de forma, se mueve, el puño y se dispersa; falta la mecánica. Referencias: allaboutbirds.org (murmuraciones), en.wikipedia.org/wiki/Flocking.
  - 🌱 **Raíz Tentacular** (dueño, 2026-12-06, todo lo propuesto por Claude): 3 SP; no invoca a nadie: un tentáculo sale del piso en **una casilla
    que el summoner ve, dentro de su Rango**, y **el summoner elige cada vez**: **Ataque** = arma Tipo 4 (crítico de Tipo 4, se puede esquivar) con
    **el Especial del summoner como PdG** contra la Evasión; **daño: peso = 2 × el nivel de la habilidad** (nivel 1 → 2d4; dueño: «dejá anotado que
    es 2 por nivel», se usa con el nivel 2 de las skills) · **Atrapar** = Especial del summoner contra Fuerza → Inmovilizado; para soltarse, como la
    Enredadera (en cada turno suyo, Fuerza contra el Especial; como máximo 2 turnos). El tentáculo **no queda en el mapa**: aparece, pega y se mete;
    si atrapó, queda agarrando hasta que se suelte. Un solo objetivo: sin fuego amigo. **Se le puede pegar al tentáculo para liberar al atrapado**
    (dueño, 2026-12-06; «todavía no sé bien cómo se resuelve»): al lado de un atrapado, un botón **«Ayudar»** y se resuelve a mano. **Igual que la red** (dueño, 2026-12-06: «referenciate en… cuando alguien está atrapado en una trampa de red… hay que aplicar lo mismo, pero al tentáculo»): el estado lleva `soltar.ayuda`, así que al tirar para soltarse al empezar su turno, a cada aliado pegado le sale «¿Lo ayudás?» (`soltarAyudaMomento`, `vtt-hexgrid/js/54`): las tiradas se suman y paga 1 No2 cada uno (sola, gratis). Se reusa eso, no se arma otro. Tamaño: más grande y más grueso (dueño, 2026-12-06); las vueltas del espiral, como están. **Animación hecha** (2026-12-06, `vtt-hexgrid/js/153-raiz-tentacular.js`; referencias: Evard's Black Tentacles, Undertow, Creeping Tendrils, The Forgotten One): brota del piso rajado, azota o se enrosca y se hunde; falta la mecánica.
    **Programado** (2026-12-06): al usarla desde la Botonera, un cartel pregunta «💥 Ataque» o «🌀 Atrapar» (`variantesElegir`); el Ataque
    es un duelo de habilidad (Especial contra Evasión, 2d4 de daño, crítico de Tipo 4) y Atrapar, Especial contra Fuerza → Inmovilizado 2 turnos
    con `soltar` (Fuerza contra el Especial al empezar su turno, 1 No2, con «Ayudar»). En todas las pantallas que ven al rival, el latigazo o el
    tentáculo enroscado (se hunde cuando se suelta). Falta: que el daño crezca con el nivel (cuando se diseñe el nivel 2).
  - 💧 **Duende aguatero** (dueño, 2026-12-06): 7 SP; **permanente** (con el SP de mantenimiento). F 2 · **C 4** · D 2 · A 15 · Especial del
    summoner → vida 20, No2 15 (la C sube de 2 a 4 para que no muera de un golpe con vida = C × 5; propuesta de Claude). No ataca; **sí puede esquivar**.
    **Cura 1 de vida por cada No2 suyo** a un aliado **a 1 o 2 casillas** (su rango es 2); puede repartir entre varios en el mismo turno; no pasa del
    máximo. **Se puede curar a sí mismo** (dueño: «o sí se puede curar a sí mismo»). **No levanta a un caído.** **Animación** (referencia del dueño:
    los goblins de Clash Royale; el personaje es propio): `vtt-hexgrid/js/154-duende-aguatero.js` — cae sobre su casilla con el balde, rebota y
    levanta polvo; al curar asoma, toma impulso y tira una bola de agua en arco que salpica con crucecitas verdes y un «+N»; a sí mismo se da vuelta
    el balde en la cabeza. **Programado** (2026-12-06): «Agua que cura» con costo X en No2 (el cartel pregunta cuántos), el dibujo al
    aparecer y al curar (lo ven todos; el agua sale cuando se cierra el cuadro del duelo). Probado con clics en «Prueba · General».
  - 🔥 **Frenesí** (dueño, 2026-12-07: «una ronda», «como Blessing, todas»): **3 SP + 1 SP por cada invocación activa** (dueño, 2026-12-07; al
    usarla, cuentan las que están en juego) y 3 No2 (dueño, 2026-12-07; antes 5) (`costoPorInvocacion`, comun/ficha-habilidades.js). El summoner y **todas sus invocaciones en juego**
    quedan en Frenesí: **+3 a las mismas tiradas que Bendecido** (ataque, defensas, daño, resistencias, Percepción, Sigilo, Iniciativa), se suma con
    Bendecido. **Dura una ronda**: se va solo al empezar el próximo turno del summoner, en él y en sus invocaciones. **Programado** (2026-12-07): el
    estado «Frenesí» (comun/estados-presets.js, `frenesi`), la habilidad lo copia a las invocaciones (`efectoInvocaciones`, comun/ficha-acciones.js) y
    el inicio del turno del summoner lo saca (comun/ficha-mantenimiento.js).
  - 🐾 **Invocación** (antes «Invocar Creep»; el nombre, dueño 2026-12-08) — **✅ programado (2026-12-08)**. Dueño: «la vida es la que da la Constitución, el costo de invocarlo es 5 SP», y
    «un nitro, moverlas o usarlas; un SP, mantenerlas; todas las invocaciones, incluida esta» (se pensó en cobrar 1 SP + 1 No2 por turno a todas y
    el dueño lo descartó: queda como estaba). El creep del diagrama: **F 7 · C 7 · D 7 · A 7**, el Especial del summoner, su vida la de la C 7 (35).
    **Se arma una vez** (la misma ventanita de la Transformación, `Transformacion.editar(S, {cual: 'creep'})`, guardado en `S.meta.creepInvocado`):
    arma natural (tipo y peso) y **6 puntos** de armamento natural con los mismos costos, **una pasiva** (catálogo o a mano) y **una habilidad de
    cualquier clase** (su SP lo paga el summoner). Cuesta **5 SP y 1 No2**; jugar su turno 1 No2 y mantenerlo 1 SP, como las otras. Si está dormido,
    se rearma con lo editado; si ya está en juego, sale una copia, como las otras. Probado en el mapa (Sapo guardián).
    **⚔ Bonos del arma natural** (dueño, 2026-12-08, P455; ✅ programado, también en la Transformación): +1 punto de armamento (Invocación 7,
    Transformación 11); **hasta 2 puntos en bonos, 1 cada uno, y se acumulan**. T4 Lisiado 25 % · Crítico potente +2 · Veneno 1 stack siempre · PdG de
    oportunidad +1 · Perfora +1; T6 Sangrado 3 turnos 25 % · Crítico frecuente +1 · Parry +1 · Iniciativa +1; T8 Rompe armadura 33 % · Bloqueo +1 ·
    Derribar 25 %; T10 Demora 33 % · Bloqueo +1 · Pajaritos 25 % · Derribar 25 %; cualquiera: +1 al daño, +1 al PdG (cada punto suma lo mismo otra vez).
    Los bonos de la armadura natural: a definir (P455).
    **🏹 Arma natural a distancia** (dueño, 2026-12-08: «que el aguijón lanzado sea lo mismo que un arco básico común… no debería costar punto…
    el rango debería ser el mismo rango de cualquier arma»; y: «usamos la regla del arco para definir los números, pero no es lo mismo que un arco… no
    necesita un carcaj»; ✅ programado): gratis, «¿Cómo ataca? Cuerpo a cuerpo / A distancia»; los números del arco común (la mitad de la Fuerza al
    daño, Rango +3) pero sin ser arco: no pide flechas ni carcaj (`armaDeRango` + `natural`: `Combatiente.naturalADistancia`).
    **🕊🔥 Rasgos gratis** (dueño, 2026-12-08: «vuela y es débil al fuego, como todos los insectos. No todos los insectos vuelan, pero sí son todos
    débiles al fuego»; ✅ programado): «🕊 Vuela» (la pasiva Vuela) y «🔥 Débil al fuego (insecto)» (el estado con `debilElem`, el fuego ×2). La Transformación
    puede elegir Vuela, no Débil al fuego (dueño, 2026-12-08). **Sin d12 ni Res. a crítico Tipo 12** (dueño, 2026-12-08: «vamos a ir con armas de 4 a 10»).
    **🎚 Los atributos se reparten** (dueño, 2026-12-08: «el promedio, con la excepción del especial, es 7, pero se pueden redistribuir… lo de 7 por
    stat es un parámetro de cantidad de puntos»; ✅ programado): **28 puntos** entre F, C, D y A, 1 como mínimo cada uno (sin moverlos, 7 cada uno;
    `S.meta.creepInvocado.atrib`); la vida sigue a la Constitución (× 5). Solo la Invocación: la Transformación sigue en 9 (a confirmar con el dueño).
    **La Resistencia especial ya no se compra con puntos** (dueño, 2026-12-08: «se la va a dar la Constitución como cualquier otra»; vale también
    para la Transformación; ✅ programado). **🎒 La bolsa de invocaciones** (en diseño, 2026-12-08): al usar Invocación por primera vez, antes de la
    ventanita, ofrecer elegir una de la bolsa (una por rol) o armarla de cero; dueño: no usar la palabra «modelo» («algo como elegir de la bolsa»). Se
    diseña **de a una**, en este orden: Warrior, Tanque, Asalto ligero, Shooter, Mago, Support, Debuffer. Pendiente: el arma a distancia (Shooter) y si
    se guarda una por rol o una sola.
    - ✅ **🗡 Warrior: Lobo de guerra** (dueño, 2026-12-08: «el lobo está bien»): F/C/D/A 7, el Especial de quien lo invoca, 35 de vida.
      Colmillos 1d8 de peso 1 (cuerpo a cuerpo). Los 6 puntos: peso 1 (2), Defensa +2 (2), Res. a crítico Tipo 6: 1 (1), Def. especial +1 (1).
      Desde que el peso 1 es gratis, los 2 puntos que sobran van al **peso 2** (dueño, 2026-12-08: «le subiría el peso del arma, definitivamente»):
      Colmillos 2d8. Atributos propuestos: F 10 · C 7 · D 6 · A 5 (a confirmar: el dueño va a revisar el diagrama de Invocar Creep).
      El punto 7 (bonos del arma): **Rompe armadura 33 %** (dueño, 2026-12-08).
    - ✅ **🛡 Tanque: Tortuga de piedra** (dueño, 2026-12-08: «me parece bien»): F 6 · C 11 · D 6 · A 5, vida 60 (con Robustez). **Mordisco d6**, peso 1
      (1d6 + 6). Los 6 puntos: Defensa +4, Def. especial +1, Res. a crítico Tipo 8: 1. Pasiva Robustez; habilidad Taunt (1 SP, del Tanque).
      El punto 7 (bonos del arma): **Sangrado 25 %, 3 turnos** (dueño, 2026-12-08).
    - [x] **🐍 Asalto ligero: Comadreja sombría** (✅ aprobada, 2026-12-08): F 6 · C 6 · D 8 · A 8, vida 30. Garras Tipo 4, peso 2 (2d4 + 6). Los 7 puntos: peso 2 (2),
      Defensa +1, Def. especial +1, Res. a crítico Tipo 4: 1 y Tipo 6: 1, **Perfora +1** (dueño, 2026-12-08). Pasiva Pies ligeros; habilidad Lisiar.
    - [x] **🏹 Shooter: Avispa arquera** (✅ aprobada, 2026-12-08): F 5 · C 6 · D 10 · A 7, vida 30. Aguijón lanzado Tipo 4, peso 2, a distancia (2d4 + 3, Rango D + 3).
      Los 7 puntos: peso 2 (2), Defensa +1, Def. especial +1, Res. a crítico Tipo 4: 1, Veneno 1 stack, Crítico potente +2.
      Vuela y débil al fuego. Pasiva Puntería; habilidad Marcar.
    - [x] **🔮 Mago: Fuego fatuo** (✅ aprobado, 2026-12-08, con el punto libre sin usar): F 4 · C 7 · D 7 · A 10, vida 35. **Sin arma** (dueño, 2026-12-08: «simplemente no le vamos a poner
      un arma»; la ventanita tiene «🚫 Sin arma»: no ataca, pelea con su habilidad). Los 7 puntos: Defensa +2, Def. especial +3, Res. a crítico Tipo 4: 1,
      y 1 libre. Vuela. Pasiva Puntería arcana (+1 PdG.Esp); **dos habilidades** (dueño, 2026-12-08): Chispazo (1 SP, 1 No2) y **Blink** (el Parpadeo de
      los creeps magos: hasta 3 casillas, sin ataques de oportunidad, 4 SP; se elige entre las del Mago; ✅ programado para invocaciones: `ui.blink`).
    - [x] **🧚 Support: Hada de la suerte** (✅ aprobada, 2026-12-08; dueño, 2026-12-08: «que no sea sanadora, porque ya existe el duende aguatero… apoyo en combate,
      tipo un empower o un blessing»): F 4 · C 7 · D 9 · A 8, vida 35. Sin arma. Los 7 puntos: Defensa +2, Def. especial +2, Res. a crítico Tipo 4, 6 y 8:
      1 cada una. Vuela. Pasiva Marcar el ritmo; **dos habilidades** (dueño, 2026-12-08: «las dos ya que no tiene arma»): Blessing (5 SP, 1 No2:
      Bendecido 2 turnos, +1 a todas las tiradas) y Empower (2 SP: +3 a la próxima tirada de un aliado). Las dos van por el duelo, a un aliado.
    - [x] **🦇 Debuffer: Murciélago de la peste** (✅ aprobado, 2026-12-08; cambiado el mismo día): F 4 · C 6 · D 9 · A 9, vida 30. **Mordisco** d4, peso 1
      (gratis), con **Perfora 1** y **Herida sombría** (si hace daño, el mordido no se cura con nada por 2 turnos; dueño: «prefiero que dure 2 turnos»).
      Los 7 puntos: Defensa +2, Def. especial +2, Res. a crítico Tipo 4: 1, y los 2 bonos del arma (salieron de las Res. a crítico 6 y 8). Vuela.
      Pasiva Puntería arcana (+1 PdG.Esp); habilidad Maldición debilitante (5 SP, 3 No2: Debilitado 2 turnos, −1 a todas sus tiradas). El Veneno se sacó
      (dueño, 2026-12-08: «le vamos a reemplazar el veneno por un arma natural»). ✅ Programado: el bono «Herida sombría» (Tipo 4, un punto alcanza) sirve
      también para cualquier invocación o transformación, y el duelo ya sabe aplicar «Herida sombría» de cualquier arma (`comun/duelo.js`).
    - ✅ **🎒 «Elegir de la bolsa» programado** (2026-12-08, `Transformacion.BOLSA` / `deLaBolsa`): la primera vez que se usa Invocación, antes de la
      ventanita, se elige una de las 7 o «Armarla de cero»; la elegida se abre en la ventanita para retocarla. Con una ya guardada, «🎒 Cambiarla por una de
      la bolsa». Decidido (dueño, 2026-12-08): **una sola guardada por esta skill**; si después elige otra, la reemplaza (`meta.creepInvocado`).
      Pasiva Golpe fuerte (+1 al daño: 1d8 + 8); habilidad Golpe brutal (3 SP, del Warrior).
  - 🎲 **Creep al azar** (dueño, 2026-12-07: «invocar un creep random del pool de nivel 1»): una habilidad nueva. Sale un creep de **nivel 1 al azar de
    toda la bolsa** (comun/creeps-base.js) y aparece con **sus stats, su equipo y sus habilidades, pero con el Especial del summoner**; jugar su turno,
    1 No2 del summoner; mantenerlo, 1 SP al empezar su turno (como la Wallnut). Si sale uno que ya está en juego, el nuevo sale como copia.
    **Cuesta 5 SP y 1 No2** (dueño, 2026-12-07, P452 ✅). **Sin humanos** (dueño, 2026-12-07, P454 ✅: «la 2», y
    después: «solo quitaría humanos»): no salen mercenarios, bandidos, reclutas…; los humanoides (goblins, kobolds, hombres cabra) sí. Quedan 43 de 88. **Programado** (2026-12-07): `invocaCreep: {nivel: 1, azar: true}`; `elegirCreepBolsa` (sortea, o
    elige en dos pasos sin `azar`), `plantillaDeCreep` y `tarjetaDeCreep` (comun/ficha-acciones.js; la bolsa se carga recién al usarla).
  - 🔥 **Invocar Elemental** (dueño, 2026-12-07): **8 SP y 1 No2**; jugar su turno, 1 No2 del summoner (como las demás); **no cobra SP por
    mantenerlo** (dura 3 turnos). Se elige el elemento (Rayo, Hielo, Fuego, Tierra); **los cuatro como en el diagrama** («así, y lo ajusto después»).
    Al terminar sus 3 turnos **o al morir, explota en una flor** (su casilla y las 6 de alrededor): Especial del summoner × 2 − Res.M, **solo a
    rivales** (sin fuego amigo).
    **Programado** (2026-12-07): `summoner-invocar-elemental` (comun/skills-clase.js), con `variantesElegir` y una `invocaPlantilla` por elemento;
    `tarjetaDeVariante` (comun/ficha-acciones.js: una tarjeta por elemento, `deVariante`; otra vez el mismo, copia). Vida y No2 del diagrama con el
    estado «Elemental» (Hp.Max y No2 de más). Los golpes de rayo, hielo y fuego usan los estados del Arma elemental del Support, permanentes
    (Arma eléctrica / helada / ígnea). 3 turnos (`cooldown: 4`, `turnosMas1`). La explosión (`explota`, publicada por comun/ficha-resumen.js y
    vtt js/01): al morir, sola; al agotarse los turnos, «💥 Explota» primero en el aviso de turnos agotados (con Sumar turnos y A mano). Es un área
    con el centro donde estaba el elemental, lanzada por el summoner: Especial × 2 contra Res.Mt, el daño la diferencia (vtt js/54
    `elementalExplotar`). Probado en el mapa (morir → explota → duelo con el rival de al lado). P453 ✅: la Tierra tiene el **Golpe de tierra** (cono,
    Fuerza contra Agilidad, 2d10 y Sentado, 2 No2 suyos; probado en el mapa).
  - 🐺 **Transformación** (en diseño, dueño, 2026-12-07): 8 SP; F 9 · C 9 · D 9 · A 9, conserva su Especial, No2 9. **Dura hasta que la corta o
    cae.** **Comparte la vida** (no tiene vida aparte) y su vida máxima es **la que da su C 9**, como siempre (no los 90 del diagrama). **La forma se
    arma una vez** en la ficha y queda guardada (editable): +1 pasiva, **+1 habilidad de cualquier clase** (solo transformado) y +10 de armamento
    natural. **Pelea con lo natural**: sus armas y armaduras no se usan; lo pasivo del equipo sigue valiendo. No puede usar sus otras habilidades,
    pero sigue comandando a sus invocaciones. **✅ Tanda 1 programada (2026-12-07, `comun/transformacion.js`)**, con los costos de prueba del
    «⚖ Armamento natural por puntos»: la ventanita para armar la forma (nombre, arma natural, tipo d4–d12 y los 10 puntos), transformarse (8 SP y
    1 No2; el estado «Transformado» lleva F/C/D/A a 9 y suma lo comprado; el arma natural queda en la mano), sin armas ni armaduras (lo demás del
    equipo sí), el aviso al usar otra habilidad (deja seguir), volver con la misma habilidad (sin costo) y volver al caer. Probado en el mapa.
    **✅ Tanda 2 (2026-12-07, dueño: «la pasiva es cualquiera… también se puede armar a mano; la habilidad se elige de cualquier clase y cuesta lo
    mismo; se eligen una sola vez; en principio una, pero tiene que permitir elegir más»):** en la misma ventanita, 🧬 la pasiva (del catálogo o
    armada a mano: nombre, qué hace y bonos opcionales) y ✨ la habilidad (primero la clase, después cuál; cuesta lo mismo que en su clase). Se
    guardan con la forma; transformado se suman a la ficha (sin Job) y al volver se van. La habilidad de la forma no avisa «estás transformado».
    Una de cada en principio; el botón deja sumar otra. Probado en el mapa (Olfato de lobo +2 Percepción, Aguante de Tanque).
  Después, las habilidades de a una, empezando por Flor Deku (propuesta de Claude).
- [ ] **➕ Repensar el menú «Nueva habilidad» (+ Habilidad)** (dueño, 2026-11-30: «este menú tampoco me termina de cerrar, para sumar una
  habilidad; cuando terminemos con este laburo lo elaboraría un poco más»): hoy son tres botones arriba (Habilidad custom / 🧩 Pool custom /
  🐾 De creep) y abajo uno por clase. Se retoma **después de programar lo de las clases** (el ítem de arriba).
  **Hecho (2026-12-01):** las clases van ordenadas: primero tu principal (botón dorado ★), después las desbloqueadas (verde 🔓) y después las demás;
  en el texto de arriba, los nombres con el mismo color.
  **Ideas del dueño:** un buscador de texto (escribir «defensa» o «nitros» y que aparezcan las que lo tienen); y quizás un botón «Ver todas»
  que despliegue otro menú con filtros, más parecido al de las pasivas (los botoncitos de Rol / Estilo / Función).
- [ ] **👢 Más piezas que den Suela gruesa** (dueño, 2026-11-24). Hoy la da una sola: «Suelas de cuero de dragón del pantano» (pies, Buena
  Calidad, Suela gruesa 2). Cada punto resta 1 al daño de lo que se pisa (zonas y trampas del piso).
- [ ] **🧪 ¿Quién puede subir consumibles al catálogo?** (P317, dueño, 2026-11-24: «no sé bien si quiero que cualquiera pueda subir
  consumibles»). Ya decidido: los consumibles propios «a mano» (narrativos, de la partida) no van nunca al catálogo. Queda por pensar el resto
  (consumibles con efectos que sube el grupo, y si se ven en el catálogo sin el 👁).
- [x] (✅ aprobado el boceto el 2026-11-25 → cola para programar) **🧍 El Equipo en una silueta del cuerpo** (dueño, 2026-11-25, con un boceto suyo; «a grandes rasgos me parece un buen comienzo»): cada lugar
  del equipo sobre la silueta (ocupado en verde con el nombre / vacío punteado), «Mano 1» y «Mano 2» a los costados, la espalda (mochila, carcaj)
  arriba, el detalle con el mouse, y la mochila al costado. Boceto de Claude en el scratchpad (`silueta/`). **Falta la silueta**: el dueño va a pasar
  una imagen y Claude solo le ajusta los colores. Después, a la cola para programar (reemplaza la lista de «Equipado»; junto con los títulos de
  las manos y la división Mano 1 / Mano 2 / Equipado al cuerpo, ya en la cola).
- [ ] **🪤 Revisar la creación de trampas** (dueño, 2026-11-24): que el creador de trampas del programa (⚙ Terreno y Formas → 🪤 Trampas, y donde
  más se armen) ofrezca **funciones simples**: daño, aplicar algún estado y alguna otra básica; las trampas de **mecánicas más complejas o efectos
  específicos se resuelven a mano** («✋ A mano»). Revisar qué ofrece hoy el paso a paso y simplificarlo.
- [ ] **🏷 Marcas de las pasivas: racial, criatura, solo personajes** (dueño, 2026-11-24: «no tenemos muy
  delimitadas esas categorías y es un asunto pendiente de diseño que llevará tiempo y dedicación»). Ver `docs/etiquetas-pasivas.md`.
- [ ] **🧙 Más pasivas para Mago, Support y Debuffer** (dueño, 2026-11-24: «pendiente para meterle tiempo y
  dedicación de diseño»): hoy tienen 5–6 pasivas propias cada uno contra 23 del Warrior; tampoco hay ninguna de control.
  **En curso (2026-12-21, P485):** las 7 del Mago elegidas; hechas las 7 (Mente blindada, Concentración, Hechizo veloz, Sangre por maná, Afinidad elemental, Eco arcano y Precisión arcana). Faltan Support y Debuffer.
- [ ] **🏷 Pasivas** — [`etiquetas-pasivas.md`](etiquetas-pasivas.md) (etiquetas hechas; abajo, lo que quedó de diseño).
  **Revisar las etiquetas de las 47 pasivas de fábrica, en 5 tandas de a 10** (pasó de la cola a esta lista, dueño 2026-11-26): mostrarle cada
  tanda de la tabla de la sección 3 de `etiquetas-pasivas.md` y aplicar lo que corrija. Tanda 1 ya mostrada (2026-11-26), sin respuesta; sugerencias de
  Claude: Voluntad de hierro +🌐; Temple mágico 🌐 🛡 (sin Mago); Vuela solo 🌐.
- [ ] **🧑 Clases / roles de los personajes de los jugadores** — hoy el personaje no dice qué clase es (anotado en la cola como tarea de
  desarrollo para más adelante; el «qué es una clase» es de diseño).
- [x] **✅ Hecho (corroborado 2026-12-22: las 97 skills de las 9 clases tienen nivel 2) · Diseñar el nivel 2 de las skills de clase** (dueño, 2026-12-02: «diseñar level 2 de las skills de clase»): una versión de nivel 2 para cada
  skill de las clases (comun/skills-clase.js).
- [ ] **🐾 Las skills de la clase Summoner** (dueño, 2026-12-02: «creá la clase Summoner… todavía no le pongas skills, pero ya tiene que existir la piedra
  Summoner»): la clase y su piedra ya existen. **Cargadas (2026-12-02), sin auditar ni automatizar** (se anuncian y se resuelven a mano), las 10 del
  diagrama del dueño («Clases Sistema 2024.drawio», pestaña Summoner): Invocar Creep (10), Wallnut (5), Enredadera (5), Nube de mosquitos (3),
  Duende aguatero (7), Flor Deku (4), Raíz Tentacular (3), Frenesí (7 + 5 No2), Invocar Elemental (8; Rayo, Hielo, Fuego, Tierra) y Transformación
  (8), con las fichas de las criaturas adentro del texto. Falta (dueño: «hasta que tenga tiempo de diseñar exactamente cómo es el mecanismo y las
  reglas del summoner, que todavía están como work in progress»): diseñarlas una por una y las reglas del summoner, incluida la del **armamento
  natural** del diagrama (el daño del arma natural es la mitad de una tirada de Fuerza × el Tipo; cada punto se cambia por +1 Defensa, +1 Res.
  mágica, +1 Res. Crit contra un tipo de daño, +1 al arma natural o un arma natural extra de peso 0; 1 de stat = 2 puntos). La «I» de las fichas es la
  Inteligencia del sistema viejo, que hoy es el Especial (dueño, 2026-12-02): adaptado en los textos, lo que falta decidir en la P443. Duda: las «X»
  de la armadura y el arma natural. La columna de la izquierda del diagrama (Alimaña, Companion, Deidad…,
  con Acciones y Bonos) parecen apuntes del sistema viejo: no se cargaron.
- [ ] **⚖ Armamento natural por puntos** (dueño, 2026-12-07, con la Transformación del Summoner: «hay que definirlo… es un tema de balance y
  diseño»). Cómo se gastan N puntos de armamento natural (la Transformación trae 10): **primero se elige el tipo de arma**; después se reparten los
  puntos entre **peso del arma**, **armadura (Defensa)**, **Defensa especial** (dueño, 2026-12-07) y **resistencia a críticos** (por tipo), cada
  cosa con su costo. **Cada punto de peso tiene
  que costar mucho más que un punto de armadura** («1 punto por punto de peso me parece mucho»). Hay que costear también la resistencia a críticos.
  **Punto de partida** (dueño, 2026-12-07: «sirve como referencia, podemos partir de ahí»; la «Res. mágica» de ese texto es la **Resistencia
  especial**): el texto que se leyó el 2026-12-02 en «Clases Sistema 2024.drawio»,
  pestaña Summoner (ver «Cargar la clase del Summoner», arriba): cada punto = +1 Defensa, +1 Res. mágica, +1 Res. Crit
  contra un tipo, +1 al arma natural o un arma natural extra de peso 0; 1 de stat = 2 puntos. Sirve también para razas y criaturas (las marcas
  «racial / criatura»). **Lo espera:** la Transformación del Summoner.
  **🧪 Costos de prueba (dueño, 2026-12-07: «probemos así como sugerís»)**, sobre 10 puntos: el tipo de arma, gratis (se elige primero); el arma arranca en **peso 1 gratis** (no hay peso 0; dueño, 2026-12-08) y
  cada +1 de peso del arma natural cuesta **2 puntos** (eran 3; dueño, 2026-12-08); +1 Defensa, +1 Defensa especial y +1 de Resistencia a crítico de un tipo, **1 punto**
  cada uno (la Resistencia especial salió el 2026-12-08: la da la Constitución). Ya los usan la Transformación y la Invocación (`Transformacion.COSTO`); se ajustan después de jugarla.
- [ ] **🧬 Razas** (y las marcas de las pasivas «racial / criatura / solo personajes», de abajo).
- [ ] **👹 Creeps** — los roles y sus ideas: [`diseno-roles-creep.md`](diseno-roles-creep.md); los humanoides nuevos:
  [`creeps-humanoides.md`](creeps-humanoides.md); la auditoría de skills: [`auditoria-skills-creep.md`](auditoria-skills-creep.md).
- [ ] **🎯 La «Apuntada firme» de las ballestas** (dueño, 2026-11-24, junto al catálogo): las dos ballestas que la tienen (de mira, de vigía) están
  archivadas; decidir si vuelven al catálogo ampliado (y entonces probarla con clics: misma pieza que la apuntada simple).
- [ ] **📦 Catálogo y tiers más altos del equipo** — [`hoja-de-ruta-rework-catalogo.md`](hoja-de-ruta-rework-catalogo.md) (fases, lo decidido, lo
  pendiente), [`rework-armas.md`](rework-armas.md), [`rework-anillos.md`](rework-anillos.md), [`talismanes.md`](talismanes.md).
- [ ] **🎨 Ilustraciones con IA, con un estilo propio** (dueño, 2026-12-07): «una herramienta de IA que genere imágenes a la cual yo pueda entrenar
  para ilustrar con una identidad… defino el estilo de un ilustrador, y voy afinando el estilo… que ya quede definido… y después integrar el mismo
  programa para que genere imágenes con esa IA sobre la marcha». **Existe** (se llama entrenar un estilo, *style LoRA*): con 10–30 imágenes
  parejas en estilo y de temas variados se entrena en minutos (unos pocos dólares), queda guardado con una palabra clave y se afina reentrenando.
  - **Opciones** (investigado 2026-12-07): **Scenario** (scenario.com: pensado para arte de juegos, se entrena sin programar y tiene API; la más
    indicada), **fal.ai** / **Runware** (más baratos, más técnicos), **Midjourney** (moodboards para explorar y encontrar el estilo; sin API
    conocida).
  - **Primer paso propuesto**: el dueño prueba Scenario sin programar nada (juntar la muestra, entrenar, afinar) hasta que el estilo convenza.
    La muestra conviene que sea propia (dibujos del grupo o imágenes generadas y elegidas), un estilo *inspirado*, no dibujos de un artista real.
  - **Integración (después)**: un botón «🎨 Ilustrar» en creeps, ítems y personajes que pide la imagen en el momento. La llave del servicio no puede
    ir en el código (el sitio es público): hace falta una pieza intermedia (p. ej. una función de Firebase) que la guarde y ponga un tope de gasto.
  - **A decidir**: si es una excepción a «el catálogo va sin imágenes mientras dura el desarrollo» (2026-09-17) o queda para después; dónde se
    guardan las imágenes; quién puede pedir ilustraciones y con qué tope.
- [ ] **🐉 Bestiario esencial: un pool esencial de creeps NO humanoides** (dueño, 2026-12-08: «crear un bestiario esencial, que va a ser parecido a
  esto, pero en vez de humanoides, no humanoides… distintos animales y criaturas tipo criptozoología, criaturas faéricas»). Como el ⭐ Pool esencial
  de humanoides ([`creeps-humanoides.md`](creeps-humanoides.md), `comun/creeps-esenciales.js`: 36 líneas por rol, niveles 1 a 5, 180 creeps), pero con
  bestias y criaturas. **Primer paso**: definir qué criaturas entran (animales, criptozoología, faéricas…) y cómo se reparten por rol, como se hizo
  con la bolsa de invocaciones; después se diseñan de a una línea y se programan como las humanoides.
  **En curso (2026-12-08) → [`bestiario-esencial.md`](bestiario-esencial.md)**: el método y la lista de zonas.
  **⏸ Pausado (2026-12-08, dueño)** con el Jabalí hecho (1 de 14 del Bosque), para terminar antes el catálogo de Buena calidad (abajo).
- [ ] **🛒 Catálogo: lo que falta de Buena calidad** (dueño, 2026-12-08: «tanto armas como las equipables en el cuerpo, vamos a avanzar con las de
  buena calidad»). Relevado el 2026-12-08 en `comun/catalogo.js` (lo activo, sin lo archivado):
  - Cuerpo a cuerpo Tipo 4/6/8/10: Común 28/25/23/24 · Buena 21/20/18/19 ✅. Armas especiales: 36 / 38 ✅. Escudos 54 / 47 ✅.
  - Cuerpo (cabeza, torso blando y rígido, manos, piernas, pies, cinturón, mochila): las Buenas cargadas y aprobadas en octubre ✅ (`rework-defensa.md`).
  - **🎯 Ballestas: 25 Comunes y 19 Buenas ✅** (2026-12-08: cargadas las 18 nuevas, con Recarga 1 «rápida», Doble cuerda 2-2-4-6-8,
    «Dado cargado» y el bono nuevo contra los que están a media vida, «Leña al caído»). **← siguen los arcos.**
  - **🏹 Arcos: 25 Comunes y 20 Buenos ✅** (2026-12-08: rearmados con la calculadora al día; 7 con Rango de más, los demás con Rango +3, el
    normal; Dado cargado, Tiro al vuelo, Leña al caído, Apuntada firme, Tirador de apoyo, Punta de diamante —ahora contra Defensa 10—, Remachadora;
    afuera la estopa).
  - **🪨 Hondas: 13 Comunes y 11 Buenas ✅** (2026-12-08: reglas nuevas —alcance = promedio de Rango y Fuerza, suma el Dmg entero, cada tiro cuesta como cualquier arma de su Tipo (se probó 3, 6, 9 y se volvió), no pega de cerca: 2 casilleros libres—; fuera
    las 3 viejas que no eran hondas; la familia: Derribar, Pajaritos, Demora, Tiro al vuelo, más Leña al caído, Blanco en movimiento, Emboscada y
    Matabestias; las Buenas, 1 dado con más porcentaje y Aturdir; las de 2 dados quedaban el doble que cualquier arma de distancia).
    ✅ Revisado (2026-12-08): los arcos Buenos «bajos» a nivel 3 eran culpa del simulador — sus rivales (CURVA de balance_combate.py: Defensa 6/10/14,
    Res. Tipo 4 de 2-3) son mucho más duros que los creeps reales del Pool esencial (nivel 3: Defensa 1–8, mediana 4; Res. Tipo 4 mediana 1). Con la
    Defensa real, arcos Buenos ≈ ballestas Buenas ≈ arcos Comunes a nivel 1. Lo que sí salió: las hondas quedaban en la mitad → **la honda suma el
    Dmg entero** (dueño, 2026-12-08: «es la fuerza de tu brazo»). ⚠ La CURVA del simulador conviene ponerla al día con los creeps reales.
  - Anillos: 41 Comunes y 56 Buenos (2026-12-09: + el Bueno de cada Común, aprobados por el dueño del cuadro comparativo; + el maldito del hambre Bueno; 2026-12-08: + caracol, péndulo, regateo y hambre; espejito de colores, transmutación y pastor). Carcaj: 1 / 2.
- [ ] **📋 Lo de diseño que ya estaba en pendientes** — [`pendientes.md`](pendientes.md), secciones «4. Diseño pendiente», «5. Contenido a
  revisar», «7. Skills de clase» y «8. Crítico y rework del catálogo» (se van pasando acá cuando se retomen).

## Puntuales
- ✅ (2026-12-24, N6: quedan como están; el tope lo resuelve el cartel al elegirla) 🎒 **Revisar una por una las invocaciones ya armadas** (dueño, 2026-12-22: «habría que revisarlas una por una y rediseñarlas»), con el tope nuevo: ningún
  atributo repartido más alto que el Especial del summoner. Las 7 de la bolsa de Invocación, con su atributo más alto: Lobo de guerra (Fuerza 10), Tortuga de
  piedra (Constitución 11), Comadreja sombría (8), Avispa arquera (Destreza 10), Fuego fatuo (Agilidad 10), Hada de la suerte (Destreza 9), Murciélago de
  la peste (9). Mientras tanto se pueden elegir: la ventanita marca lo que se pasa y hace repartirlo antes de guardar.
- 🌋 **¿Frenar el juego para el Flash del Topo?** (dueño, 2026-12-11: «hay que evaluar que si alguien pasa caminando por un área, tal vez el juego tenga como que frenarse a preguntarle al GM si quiere usar el temblor del topo»): cuando un rival pasa pegado al montículo de un creep bajo tierra con el Temblor subterráneo, que el movimiento se frene y le pregunte al GM si lo usa (como una oportunidad). Va con la revisión del Flash.
- ⚡ **Revisar el Flash de los creeps: el concepto y su costo** (dueño, 2026-12-11: «cuando terminamos de definir el topo, revisemos el concepto de flash, el costo de flash para creeps»). Va después del Topo excavador, la Rata de socavón y el Gusano de roca (orden del dueño, 2026-12-11).
- 🪤 **Una animación por trampa** (dueño, 2026-12-06): «siempre, en principio, vamos a poner la misma animación genérica y después iré más a detalle a ver si vale la pena distintas animaciones para distintas trampas». Hoy todas las que se pisan muestran el cepo (vtt js/157 `cepoDibujar`; las que explotan, su explosión).

## ⏱ Revisión de los cooldowns de las skills de creep (2026-12-16, pedido del dueño)

«Recién viendo a uno de los magos… la bola de fuego tiene 2 de cooldown… ¿por qué esa habilidad tiene un cooldown tan bajo que, antes de la subida
de cooldowns, ya seguía siendo bajo? Tendremos que hacer una revisión de los cooldowns». Hoy la Bola de fuego es cooldown 2 en la receta (3 en el
juego con el +1 del 2026-12-10), para un área de diámetro 3 con 2d6 + fuego y Quemadura. Revisar skill por skill el cooldown contra lo que hace
(área, control, daño), y decidir qué hacer con los creeps ya puestos en partidas, que conservan el cooldown viejo.
✅ **Hecho (2026-12-17):** [`revision-cooldowns-creep.md`](revision-cooldowns-creep.md). Las «5 y arranca» de antes pasaron a 4 y arranca.
