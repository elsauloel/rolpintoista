# Preguntas abiertas de diseño

Lista única de huecos de diseño y reglas sin decidir de Rol Pintoísta.
Sirve para no depender de lo que se habló en cada conversación: cuando
algo queda sin decidir, se anota acá; cuando se decide, se pasa a donde
corresponda (plan, manual, código) y se saca de acá (o se marca ✅ con
la respuesta y la fecha, y se limpia de vez en cuando).

**Cómo se usa (regla para todas las conversaciones):**
- Toda pregunta de diseño que quede abierta se agrega acá, en su tema,
  con un número nuevo (no se reutilizan), el contexto mínimo para
  entenderla sin la conversación, y de dónde salió (fecha y tema).
- Si la pregunta tiene una recomendación, se anota como "Propuesta".
- Al responderla: se aplica, se documenta donde corresponda y se marca
  ✅ acá con la respuesta y la fecha.
- Lo marcado `PLACEHOLDER` en el código también cuenta como pregunta
  abierta y tiene que estar listado acá.

Estados: 🔲 abierta · ✅ respondida (pendiente de limpiar)

---

## Sigilo

Diseño en curso: ver "Sigilo (en diseño)" en [`plan-sistema-nuevo.md`](plan-sistema-nuevo.md).

- ✅ **P1. Costo de entrar en sigilo.** Respondido 2026-09-19: se deja en 1 No2 (`IT2.nitrosSigilo`); el usuario lo va a revisar después con sus colegas.
- ✅ **P2. Moverse en sigilo.** Respondido 2026-09-19: cuesta lo mismo que moverse normal (*a debatir*).
- 🔲 **P3. Tirada de detección: qué se tira.** En principio **Destreza (el que se esconde) contra Especial (el que vigila)**, anotado el 2026-09-19 y "a debatir". No hace falta cerrarlo para programar el mecanismo: la tirada no es automática, la resuelve la mesa a mano.
- ✅ **P4. Tirada de detección: quién tira.** Respondido 2026-09-19: tiran los dos, cada uno con su stat (en principio Destreza el que se esconde y Especial el que vigila, P3).
- ✅ **P5. Tirada de detección: cuántas.** Confirmada 2026-09-19 (escenario 1, se mueve el oculto): **una por cada paso que da dentro de la zona de alerta**, sin interrumpir el movimiento (el oculto sabe dónde están las zonas y cada paso es consciente); el mapa solo anuncia en rojo en la Mesa que corresponde la tirada. Escenario 2 (se mueve quien ve al oculto): pendiente (cada casillero de la ruta que cae en la alerta cuenta como una tirada). Como la tirada es manual, el mapa solo cuenta y avisa cuántas hay que hacer.
- ✅ **P6. Otras formas de detectar.** Respondido 2026-09-19: sí, se puede buscar a propósito (sin automatizar: la resuelve la mesa a mano, como el resto de la detección).
- ✅ **P7. Qué es "acción hostil".** Respondido 2026-09-19: cualquier acción con efecto directo sobre un enemigo: un ataque o una skill individual (invocar una nube tóxica en área, no; a debatir). **Es una regla, pero no se puede automatizar su detección: queda entre los jugadores.** Quien la hace sale del sigilo a mano con el botón de la Botonera (o el GM saca el estado del creep).
- ✅ **P8. Última posición conocida.** Respondido 2026-09-19: sí, quien se esconde a la vista de otro deja una marca "?" en su última posición vista **por dos turnos** (`SIGILO_MARCA_TURNOS`, los que pasa el Mantenimiento). Construido; vive en cada navegador.
- ✅ **P9. Dónde aparece al ser detectado.** Respondido 2026-09-19: donde lo detectaron.
- ✅ **P10. La ficha del que está en sigilo.** Respondido 2026-09-19: el GM **no** la ve. Tiene un botón con un ojo 👁 que revela todos los ítems y personajes ocultos (pronto habrá trampas); al apretarlo, los jugadores reciben un aviso muy evidente: mensaje en la Mesa con fondo rojo y un efecto tipo filtro rojo de la muerte con un ojo grande en el centro que aparece de golpe y se apaga con fade en 1–2 s (idea: PNG de ojo de Sauron con fondo transparente, a conseguir).
- ✅ **P11. Tiradas en la Mesa del que está en sigilo.** Respondido 2026-09-19: sus tiradas se ven en la Mesa.
- ✅ **P12. Sigilo como estado alterado.** Respondido 2026-09-19: en principio sí.

## Orientación y campo de visión (mapa)

- ✅ **P13. Grilla.** Resuelto (2026-09-17): la grilla se giró a "de lado arriba" y los tokens miran a uno de los 6 lados.
- ✅ **P14. Girar cuesta No2.** **Revertido 2026-09-24: girar ya NO cuesta No2** (`COSTO_GIRO_NO2 = 0`). Lo que sigue es el historial de la regla anterior. Respondido 2026-09-19: sí, **1 No2 por giro de 60° y solo en combate** (en narrativo es gratis), abierto a debate. Construido en el mapa (COSTO_GIRO_NO2). Caminar deja al token mirando hacia donde fue, gratis (P15). Lo de "cada movimiento que desbloquee niebla cuesta 1 No2" se dejó de lado ("lo pasamos por alto"). **Actualización 2026-09-19:** en combate, después de moverse el token elige hacia dónde queda mirando gratis (su primer giro, o quedarse como llegó); esa ventana se cierra con cualquier acción posterior, propia o ajena; desde ahí cada giro cuesta 1 No2.
- ✅ **P15. Mirada al moverse.** Respondido 2026-09-19: el token queda mirando hacia donde caminó, salvo que gaste más No2 en girarse.
- ✅ **P16. Diagonales de atrás.** Respondido 2026-09-19: los dos hexágonos rojos del costado (las diagonales traseras del token) son parte de la zona de alerta; solo queda libre el de justo atrás.
- ✅ **P17. Obstáculos.** Respondido 2026-09-19 (junto con la P52): se prueba que los elementos sólidos tapen la vista.
- ✅ **P18. Automático o manual.** Respondido 2026-09-19: el mapa rompe el sigilo solo únicamente si el personaje entra en el campo de detección automática (el cono) del enemigo. El jugador puede arrastrar el token para evaluar rutas, pero la ruta no se efectiviza hasta que lo suelta en una ubicación. La tirada de detección es manual.
- ✅ **P19. Cuándo se muestra el cono.** Respondido 2026-09-19: cuando un personaje está en sigilo, ve automáticamente el cono de detección y la zona de alerta dibujados semitransparentes.
- ✅ **P20. Quién tiene orientación.** Respondido 2026-09-19: los creeps y las invocaciones tienen orientación, zona de detección y alerta, y punto ciego atrás, igual que los personajes.
- ✅ **P21. Tamaño del cono.** Respondido 2026-09-19: hoy son 16 hexágonos (rombo de 4 × 4), pero el cono y la superficie de visión se pueden modificar por efectos de distintas fuentes (ítems, skills, estados…).

## Combate y reglas (Iteración 2)

Valores que el código usa pero están marcados `PLACEHOLDER` (bloque `IT2` de `ficha-personaje/ficha.html`; se ven con ⚠ en la ficha).

- 🔲 **P22. Tipo de un ataque sin arma.** Hoy 4 (`IT2.tipoSinArma`). *(código)*
- 🔲 **P23. Redondeo del primer ataque con Tipo impar.** Hoy Tipo ÷ 2 redondeado para arriba (`IT2.redondeoPrimerAtaque`). Con la escala de Tipos 4–12 todos los Tipos son pares, así que solo importa sin arma o con valores cargados a mano. *(código)*
- 🔲 **P24. Rengo e Inmovilizado.** Hoy Rengo cobra 2 No2 por casillero y Inmovilizado no deja moverse. *(código)*
- 🔲 **P25. Tope de X en costos variables.** Hoy no hay tope (solo frena lo que tengas). ¿Hay un máximo, ej. según Especial? *(código)*
- 🔲 **P26. Penalidad por sobrecarga.** Llevar más peso del que se puede no resta nada hoy (antes restaba de Bonos). ¿Qué penaliza? *(código)*
- 🔲 **P27. Conversión de Bonos viejos a SP.** Equipo, estados y catálogo que daban "+N Bonos" hoy dan "+N SP" (1 a 1, `IT2.spPorBono`). ¿Es la conversión correcta? *(código)*
- 🔲 **P28. Estados que tocaban Acciones/Movimiento.** Stun, Hypeado, Inmovilizado y Rengo pasaron a Nitros 1 a 1, sin recalibrar. ¿Qué valores llevan? *(código)* **Ya recalibrados (2026-09-21):** Cansado corta los No2 máximos a 2/3 (pierde un tercio, redondeado hacia abajo, sobre el modificador sumable); Exhausto los corta a un tercio del máximo natural (redondeado hacia abajo, con tope — no se acumula con Cansado, gana el más restrictivo), la misma lógica de cuando 1 Acción (de un máximo de ~3) equivalía a un tercio de la capacidad del turno.
- ✅ **P29. SP Regen como stat.** Decidido 2026-09-24 (regla por defecto del dueño): **todos los jugadores regeneran SP en el Mantenimiento, automatizado, al principio del Mantenimiento y por la mitad del Especial redondeada hacia abajo** (base `floor(esp/2)`, sigue sumando lo de habilidades, equipo y estados). Las fichas con la base vieja (0) pasan a la nueva una sola vez (`spRegenAuto`). *(2026-09-16)*
- 🔲 **P43. Mecánica de armas de dos manos.** El asistente de ítems
  (`comun/asistente-item.js`) ya deja elegir "Arma de dos manos" (ocupa las
  dos manos: no se puede llevar escudo ni segunda arma), pero no tiene
  ninguna regla mecánica propia todavía (¿bonus de daño, Tipo, algo más
  frente a una de una mano?). Queda de lado a propósito hasta nuevo aviso
  — no tocar sin que se pida. *(2026-09-17)*

## Recompensas

- 🔲 **P30. Experiencia por creep.** Fórmula actual: 40 × nivel + 5 × nivel × (nivel − 1) → 40/90/150/220 (el ejemplo original decía 200 para nivel 4). ¿Se cambia? ¿Tiene que importar el nivel de los jugadores o cuánto costó la pelea? Escapados: 20 %. *(2026-09-16)*

## Herramientas

- 🔲 **P31. Tiradas desde el mapa.** Hoy salen a nombre del usuario. ¿Usan el nombre del token que tengas seleccionado? *(2026-09-16)*
- 🔲 **P32. Hora en el Historial de la sesión.** Se sacó de la Mesa. ¿Se saca también del Historial de la ficha y gm-tools? *(2026-09-16)*
- 🔲 **P33. Catálogo y Excel.** Siguen con los stats viejos (Bonos, sin SP, Nitros ni SP Regen). ¿Se actualizan para que los ítems del catálogo puedan dar esos stats? *(2026-09-16)*
- 🔲 **P34. Dado Fudge** en la grilla de dados. ¿Se agrega? *(2026-09-15)*
- 🔲 **P35. Accesos repetidos.** Con el menú ☰ quedaron duplicados "⌂ Inicio", "🗺 Mapa", "⚔ GM Tools", "⌂ Partida" en las barras de cada herramienta. ¿Se sacan o quedan como atajo? *(2026-09-16)*
- 🔲 **P36. Defensa de los creeps en las Acciones.** La Botonera de los personajes muestra Defensa y Resistencia a críticos con su 🔍. ¿Se suma lo mismo en las Acciones de los creeps? *(2026-09-17)*
- 🔲 **P37. Versión para celular.** Decidido: por ahora solo compu. Se retoma solo si se pide. *(2026-09-17)*
- ✅ **P38. Caja de herramientas del mapa: quién usa qué.** Respondido
  2026-09-18: Lápiz, Terreno y Formas son de cualquier miembro por igual
  (crear); mover/rotar/borrar lo que creó cualquiera de las tres, solo su
  dueño o el GM. La única excepción es puntual: dentro de Formas, marcar
  un sólido como "invisible para jugadores" es solo del GM (checkbox que
  ni aparece si no lo es).
- ✅ **P39. Lápiz.** Respondido 2026-09-18: por default el trazo se ve unos
  segundos y se borra solo (como una estela); tildando "Dibujo
  permanente" queda como un objeto que se mueve y rota. Colores: paleta
  fija de 10, sin grosor configurable. Lo borra su dueño o el GM
  (si es permanente); si no es permanente, cualquiera (para que no quede
  huérfano). Construido en `vtt-hexgrid/mapa.html` ✏️, ver
  [`../vtt-hexgrid/CLAUDE.md`](../vtt-hexgrid/CLAUDE.md).
- ✅ **P40. Formas hexagonales.** Respondido y construido 2026-09-18: son
  objetos sólidos (bloquean casillero y trayectoria contra Formas,
  "avisa y bloquea" sin rodeo automático — ver P46), a diferencia de
  Terreno que es transitable; el GM además puede crear sólidos
  **invisibles para los jugadores** (él ve el contorno punteado violeta,
  ellos nada) para marcar sobre el fondo del mapa qué partes ya dibujadas
  son intransitables, sin que se note un dibujo extra. Ver
  [`../vtt-hexgrid/CLAUDE.md`](../vtt-hexgrid/CLAUDE.md). Queda pendiente
  (sección "Pendiente" de ese mismo archivo) la colisión
  token-contra-token: se decidió "todos los PJ aliados, creeps enemigos
  por default, el GM puede marcar un creep aliado o neutral" — falta
  sumarle el campo `bando` al creep y el chequeo en el mapa, más la regla
  de que en combate nadie comparte hexágono sin importar bando.
- 🔲 **P41. Terreno (arena movediza, veneno, arena tóxica…).** La parte
  visual (color + transparencia sobre la grilla, sin base de imágenes) ya
  está construida — ver P45 y
  [`../vtt-hexgrid/CLAUDE.md`](../vtt-hexgrid/CLAUDE.md). Sigue sin
  responder la parte mecánica: ¿qué hace cada uno al pisarlo o al
  quedarse (daño, No2 extra, estado alterado)? ¿Se aplica solo o es un
  recordatorio para el GM? *(2026-09-17)*
- ✅ **P45. Terreno con imágenes/texturas en vez de colores.** Respondido
  y construido 2026-09-19: no hace falta elegir entre una cosa u otra —
  Terreno y Formas dejan subir una imagen de fondo opcional (sin base
  propia, la sube cada uno; se achica y cubre la forma del elemento) que
  se usa en vez del color plano si está puesta, ver
  [`../vtt-hexgrid/CLAUDE.md`](../vtt-hexgrid/CLAUDE.md).
- ✅ **P46. Colisión de Formas con pathfinding automático.** Se eligió
  "avisa y bloquea" (si la ruta arrastrada cruza un sólido, se bloquea la
  confirmación y el jugador la vuelve a dibujar a mano) en vez de que el
  mapa calcule solo el rodeo más corto; queda anotado para evaluar más
  adelante si conviene sumar pathfinding automático. *(2026-09-18)*
  **Decidido (dueño, 2026-10-12): que el mapa calcule el rodeo.** Al arrastrar un token, mientras el camino directo no choca, la ruta sigue al
  mouse como siempre; cuando choca con algo Sólido o una pared de línea, el mapa busca solo el camino más corto (A*) hasta la casilla del mouse,
  rodeando (un paso que sale de terreno lento cuesta más). Si no hay paso, el token se choca como antes. **En modo combate, los rivales también
  cortan el paso** (el camino los rodea; los que no se ven, no) **y por un aliado se pasa, pero nadie termina el movimiento encima de otro**
  (dueño, el mismo día; es lo de P40). En narrativo, los tokens no tapan.
  (`rutaRodeo` en `vtt-hexgrid/js/06-mouse.js`.)
- 🔲 **P42. Grilla del mapa girada 30° (código).** La grilla pasó de hexágonos "de punta arriba" a "de lado arriba" para poder rotar tokens con el frente alineado a un lado (no a un vértice). Esto corre la posición en pantalla de todo lo que ya estaba puesto: el fondo (imagen del mapa) va a quedar desalineado y hay que volver a ajustarlo (arrastrar + ancho en casillas), y los tokens que ya estaban en el tablero conviene revisarlos y, si hace falta, reacomodarlos a mano. *(2026-09-17)*
- ✅ **P44. "Esp" con dos significados en `docs/clases-borrador.md`.**
  Respondido 2026-09-18: **Special Power se abrevia siempre "SP"**, nunca
  "Esp" — regla fija de acá en adelante (código, docs, fichas de skill). El
  usuario aclaró además que ese archivo no es una referencia a preservar:
  se adapta a las decisiones que se van tomando, no al revés. Con eso ya
  actualicé la terminología de `clases-borrador.md` (todo "Int"/
  "Inteligencia" pasó a "Esp"/"Especial"); la mecánica de cada skill sigue
  ⏳ sin confirmar, eso lo sigue revisando el usuario skill por skill.

## Niebla de guerra (mapa)

Diseño recién empezado (2026-09-19). Idea del usuario: el GM tiene un botón
para activarla/desactivarla en cada mapa; **doble niebla** — negra (no deja
ver ni mapa ni tokens) y gris semitransparente (deja ver el mapa ya
descubierto pero no los tokens fuera del campo de visión); cada personaje
tiene un campo de visión que descubre niebla frente a él; a futuro items,
efectos, skills y estados lo amplían o reducen. Los colores naranja/azul del
diagrama del campo de visión son del sistema de sigilo (más arriba), no de
esto.

- ✅ **P47. Forma del campo de visión por defecto.** Respondido
  2026-09-19 con un diagrama (token mirando hacia arriba): la visión
  general es el **disco de radio 6 hexágonos** alrededor del token, **menos
  una cuña de 120° hacia atrás** (punto ciego: el hexágono de atrás y los
  que quedan entre las dos diagonales traseras; las diagonales mismas sí se
  ven, y con ellas 5 de los 6 vecinos). Adentro van anidados el
  cono de 16 hexágonos (azul) y la zona de alerta (naranja/rojo), que son del
  sigilo y no cambian la niebla. Medido a ojo del diagrama (radio 6, cuña
  de 120°) — confirmar. *(2026-09-19)*
- ✅ **P48. Quién ve por quién.** Respondido 2026-09-19: todos los aliados jugadores ven lo mismo (la unión de sus campos de visión).
- ✅ **P49. Memoria de lo descubierto.** Respondido 2026-09-19: es por grupo, se guarda entre sesiones (Firestore) y el GM la puede reiniciar y destapar/tapar a mano.
- ✅ **P50. Qué ve el GM.** Respondido 2026-09-19: todo, con la opción "Como jugador" (sin ella, la niebla apenas se le insinúa).
- 🔲 **P51. Creeps y niebla.** ¿La niebla es solo para jugadores (los creeps
  no la usan)? ¿Los creeps que están dentro de la visión se ven, y los
  demás desaparecen del mapa del jugador? *(2026-09-19)*
- ✅ **P52. Obstáculos y niebla.** Respondido 2026-09-19: se prueba que los elementos Sólidos tapen la vista (misma respuesta que la P17).
- ✅ **P53. Tokens vistos y luego perdidos.** Respondido 2026-09-19: queda una marca de "última posición vista" (hecho, anotada en memoria local de cada navegador; no se guarda entre sesiones).
- 🔲 **P54. Alcance de lo oculto.** Por ahora, ¿alcanza con ocultarlo en lo
  visual (un jugador técnico que mire la base de datos vería todo), como el
  token "oculto"? *(2026-09-19)*

## Habilidades automatizadas

- 🔲 **P55. "Otro recurso" en el costo de una habilidad.** El asistente
  ya automatiza No2, SP y HP. El usuario mencionó "u otro recurso": ¿cuál?
  (¿municiones, cargas de un ítem, un recurso propio de una clase?). Además,
  hoy pagar HP no deja usarla si te dejaría en 0 (hay que tener más vida que
  el costo): ¿está bien, o se puede pagar con la vida entera? *(2026-09-19)*

## Biblioteca de creeps y de skills (GM)

Idea del usuario (2026-09-19): una base de datos de **creeps** y otra de
**skills**, parte del juego y no de una campaña — para que cualquier GM no
tenga que crear creeps/skills de cero en cada partida. "Crear creep nuevo"
ofrece: elegir de la biblioteca, o crear de cero. Solo texto, sin imágenes.
Filtros por categoría. Ejemplos de creeps: bandidos, criaturas de bosque,
de cavernas, adefesios infernales. Ejemplos de skills: rango, melee, daño
físico, daño mágico, tanque.

- ✅ **P56. Dónde vive la biblioteca.** Hecho 2026-09-19: Firebase, colecciones globales (ver workflow-firebase.md). Pregunta original: ¿Firebase (colección global, se
  edita en vivo, más simple) o archivo en el repo sincronizado por GitHub
  como el catálogo (versionable, igual para todos)? Recomendación: ver
  conversación 2026-09-19. *(2026-09-19)*
- ✅ **P57. Quién puede editarla.** Respondido 2026-09-19: dos niveles.
  **Biblioteca oficial**: solo el dueño del proyecto la edita, todos los GM
  la leen. **Propuestas**: cualquier GM aprieta "Guardar en la biblioteca" y
  el creep/skill queda como propuesta pendiente (con quién la mandó); el
  dueño las audita, ajusta y etiqueta una por una, y recién ahí pasan a la
  oficial. Los jugadores comunes no ven la biblioteca. Falta confirmar si
  mandan propuestas solo los GM (sugerido) o cualquier cuenta.
- 🔲 **P58. Categorías.** Hoy las etiquetas son libres (con sugerencias). Definir la lista de etiquetas (creeps: ambiente,
  tipo, rol, nivel; skills: rol, tipo de daño, alcance) y si un ítem puede
  tener varias. *(2026-09-19)*

## Pool de habilidades pasivas

Idea del usuario (2026-09-19): un pool prefabricado de pasivas que se
eligen con puntos de Job (hoy cada pasiva ya cuesta 1 Job y da `mods`).
Ejemplo: por 1 Job, +1 a un stat secundario; si es HP, no es +1 sino el
equivalente que da Con (5), o sea +5 HP máx.

- ✅ **P59. Escalado.** Respondido 2026-09-19: tabla de escalones. 1 Job =
  un escalón del stat (HP máx = 5, SP = 3…). Se carga como tabla única.
- 🔲 **P60. Valor del escalón de cada stat.** Hay que fijar la tabla
  completa (HP 5 y SP 3 salen de las reglas; faltan No2, Crg.Max, Res.Mt,
  PdG, etc.). *(2026-09-19)*
- ✅ **P61. Regeneración.** Respondido 2026-09-19: valores arbitrarios por
  ahora: **1 SP por turno y 3 HP por turno** por cada compra.
- ✅ **P62. "FP".** Era SP.
- ✅ **P63. Apilar.** Respondido 2026-09-19: sí, la misma pasiva se puede
  comprar más de una vez.
- ✅ **P64. Tope de compras.** Respondido 2026-09-19: el tope es la **mitad
  del nivel, redondeada hacia abajo, y es POR CADA PASIVA
  (ej. nivel 6 → hasta 3 copias de cada una). *(2026-09-19)*
- 🔲 **P65. Pasivas situacionales.** Se van viendo más adelante
  (2026-09-19).
- ✅ **P66. Quién las carga.** Respondido 2026-09-19: mismo esquema que la
  biblioteca: el desarrollador carga las oficiales; **cualquier usuario,
  también los jugadores** (no solo los GM), puede mandar propuestas. Esto
  cierra la duda que quedaba en P57: mandan propuestas todas las cuentas.
- ✅ **P67. Qué es una pasiva.** Aclarado 2026-09-19: una pasiva **no es un
  bonus a un stat**: es una habilidad que se carga y tiene efectos, ligados
  o no a stats (ej. regeneración de HP —ligada a Constitución en concepto
  pero no es un stat—, +2 a las tiradas contra crowd control, +1 al campo
  de visión). Regla de construcción: **si el efecto se puede automatizar,
  se automatiza al cargar la pasiva**; si no, queda como recordatorio.
- 🔲 **P68. Lista de efectos automatizables de las pasivas.** Ver la lista
  propuesta en la conversación del 2026-09-19 (bonos a stats, regeneración
  por turno, bonus a tiradas por situación, campo de visión, resistencias).
  Falta que el usuario la revise efecto por efecto. *(2026-09-19)*
- ✅ **P69. Campo de visión en la ficha.** Hecho 2026-09-19: stat `vision`
  (radio en hexágonos, base 6 por la P47), en un cuadro "Campo de visión"
  debajo de Defensa; se puede modificar con mods de pasivas, ítems y
  estados (aparece en "Otros" al elegir el stat). La niebla del mapa todavía
  no lo lee.
- ✅ **P70. Escalones excepcionales.** Respondido 2026-09-19: la pasiva de
  Res.CC da **+2** por 1 Job (excepción a "+1"); la de campo de visión da
  **+1**. Resto de la tabla de escalones (P60) sigue pendiente.
- ✅ **P71. "+ Pasiva" con catálogo.** Hecho 2026-09-19: "+ Pasiva" pregunta
  "Crear de cero" o elegir del catálogo (`comun/pasivas.js` + aprobadas en
  `biblioteca_pasivas`). Se compra varias veces (`compras`, efectos y Job
  multiplicados; tope por pasiva = mitad del nivel redondeada hacia abajo,
  **con mínimo 1** para que a nivel 1 se pueda comprar; confirmado 2026-09-19). Efectos
  automatizados: bonos a stats y regeneración de HP en el Mantenimiento
  (`regenHp`). Cada pasiva propia tiene "📚 Proponer" (cualquier jugador) y
  el dueño las audita desde la pestaña Propuestas. Tanda inicial: Robustez
  (+5 Hp.Max), Reserva de poder (+3 SP), Recuperación mental (+1 SP Regen),
  Regeneración (3 HP/turno), Voluntad de hierro (+2 Res.CC), Ojo avizor (+1
  visión). Faltan las de 2 y 3 Job y el resto de la tabla (P60).
- ✅ **P72. Pasivas de los demás stats secundarios.** Cargadas 2026-09-19 a
  pedido del usuario, 1 Job cada una, +1 (Res.Mg, Dmg, Bloqueo, Crg.Max, Eva,
  Iniciativa, No2, Rng, PdG, Crit, Parry, PdG.Mg, Res.Mt, Rango de casteo).
  Marcadas "⚠ a revisar" No2, Rng y Crit (fuertes para 1 Job). No se
  cargaron Defensa, Ranuras de cinturón ni Res.Crit (Tipo 4–12): esperan
  decisión. Falta seguir con las de 2 y 3 Job. *(2026-09-19)*
  **Actualización 2026-09-19:** se sumaron Defensa (+1) y Ranuras de
  cinturón (+1); las resistencias a críticos quedan afuera por ahora.

## Estados alterados (buffs y debuffs)

- 🔲 **P73. Repasar todos los buffs y debuffs, uno por uno.** Pedido del
  usuario 2026-09-19: revisar, auditar y modificar cada estado alterado
  (presets de `EFECTOS_PRESET` en `ficha-personaje/ficha.html` y
  `ESTADOS_PRESET_GM` en `gm-toolset/gm-tools.html`), uno a uno con el usuario.
  Empezó con Armadura rota (P74). Lista actual: Veneno, Regeneración,
  Pajaritos, Cansado, Exhausto, Stun, Hypeado, Armadura rota, Armadura
  arruinada, Veneno severo, Sangrado, Lisiado, Inmovilizado, Rengo,
  Invulnerable, Inmunidad a CC, Espinas, Escudo mágico, Afortunado, Sangre
  pura, Coagulación extrema, Blindado, Sigilo. *(2026-09-19)*
- ✅ **P74. Armadura rota.** Hecho 2026-09-19: ya no corta a la mitad
  Defensa y Res. a crítico. Cada acumulación resta **1 de Defensa** (solo
  Defensa), es permanente y acumulable: activar el estado de nuevo suma un
  stack en vez de duplicarlo. Se cura solo con ítem/habilidad especial
  (Oleo reparador la quita entera). El chip tiene **− / +** para ajustar los
  stacks (al llegar a 0 se repara), en la ficha, en las invocaciones y en
  los creeps de gm-tools. Los estados viejos se convierten solos. En la
  ficha el −1 es un mod de Defensa del estado (se ve en el desglose de
  Defensa); en creeps e invocaciones se aplica por la marca.

## Parry y Bloqueo

- ✅ **P75. Parry con arma: costo y Bloqueo.** Decidido 2026-09-19: el **Parry
  siempre cuesta No2**, lo mismo que un primer ataque con esa arma (Tipo ÷ 2),
  sin importar los ataques que ya hiciste en el turno. El **Bloqueo** se tira
  con el substat Bloqueo (deriva de Fuerza) **más el peso del arma**. Con dos
  armas equipadas se elige con cuál en los dos casos. Hecho en la ficha
  (`parryConArma`, `bloqueoConArma`, `elegirArmaDefensa`). Sin arma: el Parry
  cuesta lo de un ataque sin arma (provisorio) y el Bloqueo no suma peso.
  **Actualización 2026-09-19:** el Bloqueo del defensor usa solo el arma con la
  que hizo el Parry (no vuelve a preguntar); si no hubo Parry antes (ej. el
  Bloqueo del atacante), se elige el arma como siempre.
- 🔲 **P76. Parry con escudo.** Distinto al de arma; falta definir su paso a
  paso (costo, qué se tira, con qué se suma). *(2026-09-19)*
- 🔲 **P77. Cadena Parry → Bloqueo.** Sin resolver: si es el Bloqueo del
  atacante contra el del defensor, y qué pasa si gana el Parry pero pierde el
  Bloqueo. Hoy cada tirada es suelta y la resuelve la mesa. *(2026-09-19)*

## Trampas (mapa)

Idea del usuario (2026-09-19): jugadores y GM pueden crear objetos en el mapa y
asignarles el rol de **trampa**; cuando un personaje **rival** del dueño la
pisa, se dispara y se avisa en el log (la Mesa). Diseño recién empezado.
Propuesta de base: la trampa es un elemento del mapa (Terreno y Formas) con una
marca `trampa` (nombre y descripción de qué hace, escritos por quien la crea);
al confirmar un movimiento, el mapa mira si alguna casilla de la ruta cae en una
trampa enemiga y publica una línea roja en la Mesa. Solo avisa (los efectos se
resuelven a mano, como el resto de los avisos).

- ✅ **P78–P84 (trampas, primera versión hecha 2026-09-20; ver vtt-hexgrid/CLAUDE.md).** P78 (rival). Trampa de un jugador: ¿la disparan los creeps y
  también otros jugadores, o solo los creeps? Trampa del GM: ¿los personajes?
  ¿Los aliados del dueño nunca la activan? *(2026-09-19)*
- 🔲 **P79. Visibilidad.** ¿La trampa la ven solo su dueño (y el GM), o también
  sus aliados? ¿Se ve distinto a los demás objetos (marca de trampa)? Los rivales
  no la ven hasta que se dispara. *(2026-09-19)*
- 🔲 **P80. Cuándo se dispara.** ¿Al pasar por la casilla en cualquier punto de
  la ruta (y el movimiento se corta ahí, como con los conos de detección) o solo
  si termina el movimiento encima? Propuesta: cualquier casilla de la ruta, y se
  corta ahí. *(2026-09-19)*
- 🔲 **P81. Una vez o siempre.** ¿Se gasta al dispararse (desaparece o queda
  marcada como disparada) o sigue armada? Propuesta: una vez, con opción de
  dejarla armada. *(2026-09-19)*
- 🔲 **P82. Qué hace.** ¿Solo aviso con el texto que puso el creador, o más
  adelante daño/estado automáticos? Propuesta: solo aviso por ahora. *(2026-09-19)*
- 🔲 **P83. Detectar y desarmar.** ¿Hay tirada para verla o desarmarla, o eso
  queda entre los jugadores a mano? *(2026-09-19)*
- 🔲 **P84. Quién puede crear.** ¿Cualquier jugador, en cualquier lugar del mapa,
  o con algún límite (cantidad, costo de No2, solo en combate)? *(2026-09-19)*

## Sigilo: detección durante el movimiento del rival

- ✅ **P85. Detección a lo largo de la ruta del que camina (hecho 2026-09-19, ver vtt-hexgrid/CLAUDE.md).** Hoy, cuando se
  mueve el personaje oculto se revisa casillero por casillero, pero cuando se
  mueve el rival (el oculto queda quieto) solo cuenta la posición final. Se
  quiere revisar también los casilleros del medio del rival (con su cono mirando
  hacia el siguiente paso). **Decidido 2026-09-19: el sistema tiene que ser el
  mismo en las dos direcciones** — creep que camina y personaje oculto, o
  personaje que camina y creep oculto. Falta: si el movimiento del que camina se
  corta ahí, y si el sigilo se rompe solo o dispara una tirada de detección a
  mano. Se puede resolver junto con las trampas (P78–P84), que necesitan la misma
  revisión de la ruta. *(2026-09-19)*

- 🔲 **P86. Trampas como consumibles del catálogo.** Pedido del usuario
  2026-09-20 (anotado): crear trampas en el catálogo de consumibles — un
  consumible "trampa" que, al usarlo, arma una trampa en el mapa (con nombre,
  qué hace y fuego amigo ya cargados). Falta definir cómo se coloca desde el
  consumible y si gasta la unidad al colocarla o al dispararse. Hoy las trampas
  recurrentes se guardan por navegador (P78–P84, primera versión). *(2026-09-20)*
- ✅ **P87. Armas de dos manos.** 2026-09-20: se había descartado y se sacó del
  asistente de ítems, pero el usuario **se arrepintió el mismo día**: la opción
  de arma de una o dos manos queda como estaba (revertido).

- 🔲 **P88. Auditoría del catálogo (2026-09-20, hecha sin preguntar; a corregir).**
  Qué se hizo, para que el usuario ajuste lo que no le cierre:
  - **Resistencia a críticos en defensas, por tier** (Tipos 4, 6, 8, 10, 12):
    Común solo Tipo 4 y 6; Buena Calidad hasta Tipo 8; Raro hasta Tipo 8 (Tipo 10
    solo en armadura rígida o con Defensa ≥ 9); Excepcional hasta Tipo 10;
    Legendario hasta Tipo 12 (1 punto). Los valores altos (Tipo 10 y 12) son
    raros, y tope de +1. Lo que sobraba se bajó al Tipo más alto permitido (no se
    sumó, se tomó el mayor). Excepciones a propósito: Casco de Magnetto y
    Guanteletes de Adamantium (+2 a todos). 57 ítems cambiaron; su Detalle se
    reescribió para que diga lo mismo que los números.
  - **Se completó**: 36 ítems sin Detalle (texto armado con sus números), 37 sin
    precio (mediana de su rubro y tier) y **35 ítems que estaban ocultos
    (`ocultoEnCatalogo`) ahora se ven** (los de la tanda "ia-").
  - **Pool nuevo (32 ítems)**: armas a distancia (no había ninguna salvo el
    Lanzallamas) — honda, ballesta de mano, pistola de chispa, pistola de duelo,
    revólver, arcos y ballesta pesada; 9 armas de dos manos cuerpo a cuerpo
    (bastón ferrado a Espadón del Titán caído); 4 escudos de dos manos (no había
    ninguno); 5 anillos de Buena Calidad (había 0) y 5 consumibles Legendarios
    (había 0). Todos con precio, narrativa, Detalle y estados/efectos al golpear
    cuando corresponde.
  - **Sin tocar (a decidir)**: los mods `mov` siguen (la ficha los convierte a
    No2 al abrir); el `crit +10` de la Cachiporra y el Martillo de sargento
    parece un valor de la escala vieja; los precios de anillos (1200–3000) son
    muy altos comparados con el resto del catálogo; Lanzallamas es el único
    arma de rango antiguo y ahora conviven con los nuevos.

- 🔲 **P90. Trampas: catálogo base y daño automático (2026-09-20).** Se inventaron 24 trampas
  (todas a auditar) y un asistente paso a paso para crear las propias. Se automatizó lo único que hoy se
  puede: el **daño** (`trampaDano`). Sigue a mano: estados sobre otros, tiradas para evitarla, alarmas.
  Pendiente de decidir: ¿aplicar estados automáticamente a quien la activa (habría que poner el estado en su
  ficha)? ¿el daño de área debería alcanzar también a los personajes de otros jugadores (hoy solo se les avisa)?
  Las **dificultades y los daños** del catálogo son una guía mía (6 + 2 por nivel; 1d6 a 5d6).
- 🔲 **P89. Manual nuevo (2026-09-20).** Se escribió el manual completo (13 capítulos,
  ~110 notas, navegable como un vault: `manual-usuario/notas/*.md` → `datos/manual.json`).
  **Todas las dudas quedaron dentro del propio manual** como recuadros `> [!question]`,
  que se juntan en la pantalla 📌 Pendientes (hoy ~50). Cosas puntuales que conviene
  mirar primero: (1) reglas que puse como "confirmadas" aunque salgan solo del código
  (Regeneración de 5 HP, Sigilo a 1 No2, etc.); (2) el ejemplo de "Un turno de ejemplo";
  (3) las notas de clase de Asalto/Mago/Shooter/Support/Debuffer, que solo listan el
  borrador sin automatizar; (4) el crítico y las resistencias, que siguen "en pausa".
  `datos/reglas.json` (el borrador viejo) quedó como archivo histórico. La página ya no
  tiene modo de edición: se edita el `.md` y se recompila.

- 🔲 **P91. Botín, experiencia y despojos (en debate, 2026-09-20; todavía sin construir).**
  **Cerrado:**
  1. Los ítems que sueltan los creeps derrotados (arma y equipo) se publican a los jugadores en una lista con **"Sumar a la mochila"**; el primero que lo toca se lo lleva.
  2. Un ítem que **no está en el catálogo** se convierte en un ítem **compatible con la ficha** (equipable), con sus mismos números; el precio lo fija Claude por comparación con ítems parecidos del catálogo, ajustado por efectos.
  3. **Filtro del GM** antes de publicar (destildar ítems, sumar botín extra) y **XP editable** (cálculo automático + sumar/restar del GM).
  4. **Mochila llena**: no deja cargar; lo que no entra pasa a **despojos**. Lo que nadie toma, también.
  5. Los jugadores ven **solo el nombre** (características al pasar el mouse); si el ítem se puede equipar en una ranura ya ocupada, botón **Comparar**; acceso fácil a la mochila y cuántas ranuras libres quedan.
  6. **Quién puede tomar**: sin regla programada (lo decide la narrativa).
  7. **"Loot" pasa a llamarse "despojos"** (incluido el contador de la ficha).
  8. **Despojos** = lo que los creeps dropean y los jugadores no se llevan. El GM aprieta **"Despojar"** y se reparte entre los jugadores (fracción: redondeo hacia arriba). Son una **moneda intermedia** (a futuro, crafteo).
  9. **Valor**: si un ítem se despoja, al **vender los despojos** se obtiene la **mitad de su valor de venta** en **doblones del espacio (DDE)**. Los despojos se venden en **cualquier tienda** (opción nueva en el menú del Vendedor).
  **Abierto:** (a) tratamiento de los tres tipos actuales del contador (Normal, Mágico, Especial); (b) qué más se puede hacer con los despojos; (c) si los creeps sin ítems también dan despojos (ej. "Piel de lobo"); (d) confirmar que "valor de venta" = precio de catálogo; (e) el resumen de XP/loot que ve hoy solo el GM, ¿lo ven también los jugadores?
  **Aclaración (2026-09-20, sobre P91):** el **valor de venta** de un ítem es lo que el jugador recibe al vendérselo a una tienda; si el ítem no tiene un valor de venta propio, es **la mitad de su precio de compra** (así funciona hoy la ficha, `precioVentaDe`). Los **despojos de un ítem** valen la mitad de su valor de venta (= un cuarto del precio de compra si no tiene uno propio), a 1 DDE por despojo, redondeando hacia arriba. **Vender ítems** hoy solo existe en la ventana "Ver" de cada ítem; falta la opción **"Vender"** dentro del Vendedor (abre la mochila, elegir varios ítems y despojos). Sin decidir: ¿se mantiene la venta fuera de la tienda?, ¿el ajuste de precios de la tienda afecta lo que paga?, ¿cada tienda compra de todo?
  **Tiendas, decidido (2026-09-20, sobre P91):** (1) **no se puede vender fuera de la tienda**: se quita el botón "Vender" de la ventana de cada ítem; (2) **el GM decide cuándo la tienda está accesible**: hoy cualquier jugador ve la tienda publicada en cualquier momento y lugar con el botón 🏪; (3) el **ajuste de precios de la tienda rige para comprar y para vender**; (4) **cualquier tienda, de cualquier tamaño y característica**, compra tanto despojos como los ítems de los jugadores. Falta cerrar: cómo se abre/cierra la tienda (¿interruptor aparte de Publicar?), y si el ajuste al vender es el mismo número que al comprar o uno propio.
  **Oro y reparto, decidido (2026-09-20, sobre P91):** (1) el master define **cuánto oro (DDE) carga cada creep**; al final del combate aparece junto al botín. (2) Escala para probar: **humanos 15/40/75/120/175** por nivel 1–5; **humanoides (todo lo etiquetado así) la mitad, redondeada a múltiplos de 5**: 10/20/40/60/90; **jefes el doble**; **no humanoides, 0**; **variación al azar de ±20%**. (3) **Despojos y DDE se cargan solos en la ficha de cada jugador**, con un aviso claro (pop-up o línea en la Mesa) que diga cuántos se sumaron a cada uno. (4) **Antes de publicar, el GM puede dejar a un jugador afuera** de las recompensas (no estuvo en el combate por una razón excepcional, etc.). (5) **Experiencia por estado**: consciente 100%; **inconsciente (no muerto) 25%**; muerto 0%. (6) En la lista donde los jugadores toman ítems se ve **en cuántos despojos se convertiría cada uno**. **Falta cerrar:** qué es "inconsciente" y "muerto" en la ficha (HP 0 dentro de los 5 mantenimientos vs. muerte definitiva), si el 25% también rige para oro y despojos, cuándo se acreditan XP, oro y despojos (al publicar vs. al despojar), a quién van los despojos de un ítem que no entró en la mochila, y cómo se redondea la XP por jugador.
  **Cierre parcial (2026-09-20, sobre P91):** aviso de recompensas = **línea verde en la Mesa** (no pop-up), siempre verde; **"muerto" pasa a llamarse "inconsciente"** y **"muerte definitiva/permadeath" pasa a llamarse "muerto"**; el **25% rige solo para la XP**: la XP se divide entre la cantidad de jugadores como si todos estuvieran vivos (redondeo hacia arriba) y el inconsciente recibe el 25% de lo suyo (redondeo hacia abajo), el muerto 0; la **XP también se carga sola** en la ficha y, si sube de nivel, sale un **pop-up de felicitación en el mapa y/o la ficha, donde esté el jugador**; los ítems que no entran en una mochila llena **quedan en la lista**; flujo: lista de ítems → los jugadores toman → el master pregunta y aprieta **"Despojar"** → todo lo que queda se convierte en despojos y se carga solo (redondeo hacia arriba). **Despojos mágico y especial: se dejan como están** hasta definir cómo calcularlos. **Tienda**: **interruptor abierta/cerrada del GM**; cerrada, el botón 🏪 del jugador aparece **desactivado** y al pasar el cursor dice **"Tienda cerrada"**; **dos ajustes de precio** (comprar y vender), y el de vender también rige para los despojos. **Creeps sin ítems**: el usuario lo desarrolla en el próximo mensaje.
  **Oro del creep, precisiones (2026-09-20, sobre P91):** cada creep tiene un **valor base fijo de oro** (campo editable); la **variación de ±20% se tira una sola vez** al finalizar el combate y **no se recalcula** al reabrir el reporte (el GM puede ajustar el total a mano). En la **herramienta para crear un creep** tiene que haber un lugar para el **oro que carga**, con un ícono **"?"** al lado de la casilla que, al apoyar el cursor, muestre la sugerencia (la escala: humanos 15/40/75/120/175 por nivel 1–5; humanoides la mitad a múltiplos de 5; jefes el doble; no humanoides 0; variación ±20%).

- 🔲 **P92. Asistente paso a paso para crear un creep entero (en debate, 2026-09-20; todavía sin construir).**
  Aparece en **+ Creep → "Crear paso a paso"** (junto a biblioteca y "de cero"). Pasos: 1) qué es (nombre, nivel, **tipo de criatura con la opción "Otros" donde se escribe cuál**, jefe, color, imagen, nota); 2) atributos con **presets por nivel/rol que se cargan solos y se pueden modificar a mano** (el presupuesto 33 + 3 por nivel es esa guía); 3) arma y 4) armadura/equipo, del catálogo o propios, con **sugerencia de rareza según el nivel**; 5) habilidades: **crear una custom** con el asistente existente y, a futuro, un **pool de habilidades prediseñadas (pendiente, se diseña después)**; 6) recompensas: oro que carga (con "?" y sugerencia), XP informativa, si suelta sus ítems; 7) resumen tipo "Ver" y crear (o crear y proponer a la biblioteca). Campos nuevos: **tipo de criatura** y **jefe**. **Faltan por responder** (el usuario las va a redactar): si el asistente sirve solo para crear o también para editar, y si se puede volver a pasos anteriores sin perder lo cargado.
  **P92, cerrado (2026-09-20):** el asistente **sirve también para editar** un creep ya creado (los pasos se abren con sus datos) y **se puede volver a pasos anteriores sin perder lo cargado**.

- 🔲 **P93. Armas naturales y trofeos (cerrado el diseño, 2026-09-20; sin construir).**
  Hoy todos los creeps "sueltan" su arma como botín, aunque sea un colmillo. **Criterio:** campo del creep **"arma natural"**: si está marcado, el arma es parte del cuerpo y **no se suelta como arma sino como un trofeo**. Por defecto natural: bestias, plantas, elementales y alienígenas; objeto: humanos y humanoides; constructos y no-muertos se revisan uno por uno. **Trofeo:** ítem **no equipable** con nombre inspirado en el creep ("Garra de topo excavador"), que el jugador guarda en la mochila y **vende en una tienda o convierte en despojos**. **Apilable en una sola ranura** de la mochila. **Precio** (solo por nivel del creep, siempre por debajo del arma equivalente): **compra 16/30/50/75/110** para nivel 1–5, venta la mitad, despojos un cuarto (4/8/13/19/28); **jefes el doble**. **Trofeos especiales**: el GM puede ponerle **nombre y valor propios** a un creep (dragón, jefe…); ese campo va en el editor del creep **con una ayuda ("?") clara que explique en qué caso conviene usarlo**. Los trofeos son ítems del catálogo **ocultos de las tiendas**. En el reporte, un creep sin nada dice "no suelta ítems".

- ✅ **P94. Pool de armas naturales (hecho 2026-09-20: `comun/armas-naturales-base.js`, 66 armas generales con efectos, botón 🐾 en gm-tools).** Diseñar un **pool de armas naturales con distintas variantes** (garras, colmillos, tentáculos, puños…) para cargarlas en un creep de manera automática sin configurar sus stats paso a paso. Se conecta con P92 (asistente de creeps) y P93 (trofeos). Sin fecha.

- ✅ **P91, tanda 1 hecha (2026-09-20):** renombres (loot → despojos en la ficha y el manual; "muerto" → **inconsciente** y "permadeath" → **muerto**), **tienda abierta/cerrada** con interruptor del GM, **dos ajustes de precio** (comprar y vender), **venta solo dentro de la tienda** (botón 💰 Vender: mochila con casillas + despojos) y se quitó el "Vender" de la ventana de cada ítem. Sin cambios de reglas de Firebase. **Faltan las tandas 2 (campos del creep y su asistente), 3 (fin del combate y publicación) y 4 (botín de los jugadores y despojar).**

- ✅ **P91/P92, tanda 2 hecha (2026-09-20):** campos del creep (tipo, jefe, oro base, arma natural, trofeo especial), sección **Recompensas** con ayudas "?", **asistente paso a paso** para crear y editar creeps (con preset de atributos por rol y nivel y sugerencia de rareza), y los **120 creeps base** ya cargados (17 jefes, oro por escala, 51 con arma natural y su trofeo con nombre propio). Nota: los trofeos viven en el creep; se convierten en ítem de mochila (no equipable) en la tanda 4. Faltan las **tandas 3 y 4**.

- ✅ **P91, tanda 3 hecha (2026-09-20):** reporte de fin de combate con jugadores (estado y exclusión), XP (ajuste del GM, base ⌈total÷jugadores⌉, inconsciente ⌊25%⌋), oro (±20% tirado una vez, ajuste del GM), botín con filtro y publicación a las fichas (`recompensas`, `botin`), línea verde en la Mesa, aplicación automática en la ficha y pop-up de subida de nivel (ficha y mapa). **Hay que pegar las reglas nuevas** (`recompensas` y `botin`). Falta la **tanda 4**.
- ✅ **P95 (versión inicial, 2026-09-21: jefe = inmune a Stun y +1 Res.Mg, automático; ampliar después con resistencia a controles o fases).** Antes: **P95. "Boss protection" (jefes, 2026-09-20; a diseñar).** Los creeps marcados como **jefe** tendrían por defecto una condición **"boss protection"** que los protege de efectos brutales (Stun, muertes instantáneas, control total…). Sin diseñar: qué efectos bloquea exactamente (¿Stun, Inmovilizado, Exhausto, Control mental, Confusión, muerte instantánea/Ejecución?), si es inmunidad total o **reducción** (por ejemplo, el Stun dura la mitad o tiene chance de fallar), si se **rompe/decae** durante el combate (por ejemplo, tras N usos o al bajar de cierto HP), si es un **estado visible** en el creep (con su descripción) y si el GM puede **quitarla**. Se conecta con la regla de inmunidades ("inmunidad a X" es hoy un recordatorio manual) y con P73 (repasar buffs y debuffs).

- 🔲 **P96. Creeps en el reporte, grupos de creeps y tokens automáticos (2026-09-20; en debate).**
  **Hecho:** el reporte de fin de combate solo cuenta los creeps con un **token vinculado en el mapa publicado** (en GM Tools puede haber muchos creeps armados de antemano). **Pedido, sin construir:** (1) el botón **🏁 Finalizar combate también en el mapa** (solo GM); (2) **grupos o pestañas de creeps** en GM Tools (por escenario, ej. "5 creeps para tal combate, 4 para otro") y, con un grupo abierto, un botón **CREAR TOKENS** (desde GM Tools) o **IMPORTAR TOKENS** (desde el mapa) que cree **un token por cada creep del grupo**; (3) en cualquier mapa nuevo, un botón **"Crear tokens de jugadores"** que cree automáticamente los tokens de los personajes. Faltan definir: dónde se ponen los tokens (posición y hacia dónde miran), en qué mapa (el publicado o el que el GM está viendo), qué pasa con los que ya tienen token, si un creep puede estar en más de un grupo, y si los nuevos tokens arrancan ocultos.

- ✅ **P91, tanda 4 hecha + pedidos de P96 (2026-09-20):** **grupos de creeps** en GM Tools (pestañas; un creep en un solo grupo, para repetirlo se duplica) con **🎯 Crear tokens** (GM Tools) / **📥 Importar tokens** (mapa): un token por creep del grupo, en una fila al centro de lo que el GM ve, en el mapa que está viendo, salteando los que ya tienen token y **ocultos**; **👥 Tokens de jugadores** en el mapa (visibles); **🏁 Finalizar combate y 🎁 Botín en el mapa** (solo GM, `comun/tokens-auto.js`). **Botín en la ficha**: botón 🎁 del dock con contador, lista con nombre (hover con características, "≈ N despojos"), **Sumar a la mochila** (el primero se lo lleva; mochila llena = no entra; trofeos iguales se apilan), **Comparar** si el slot está ocupado, ranuras libres y **Abrir mochila**; los trofeos no se equipan. El GM aprieta **Despojar** en 🎁 Botín: lo que quedó se convierte en despojos y se reparte entre los jugadores (hacia arriba). Necesita las reglas `botin`/`recompensas` pegadas en la consola.

- ✅ **P97. Reglas de casteo con SP — los 5 pasos de decisión cerrados (2026-09-21 a 2026-09-27; reglas completas en [`reglas-casteo.md`](reglas-casteo.md); nada implementado en código todavía, eso sigue en `pendientes.md`).** Definido: **por defecto, todo daño de casteo ignora armadura**, sea cual sea el elemento — la única excepción es un objeto físico arrojado (aguja de hielo, piedra, dardo), que respeta la armadura como cualquier proyectil físico; un mismo elemento puede ser las dos cosas según cómo se lo narre (Paso 1); qué tira cada lado según la habilidad (proyectil: PdG.Esp vs Evasión; efecto abstracto: PdG.Esp vs Res.Esp; control mental: PdG.Esp por defecto vs Res.Mt, salvo que la habilidad diga otra cosa); una habilidad mixta (daño + debuff) tira **una sola vez**, el debuff se aplica solo si conecta; sobre uno mismo o un aliado **no se tira nada, pero se abre igual el cuadro de duelo sin oposición** (visible a toda la mesa, con botón «Aplicar» para el estado — ya construido, [`duelo-de-habilidades.md`](duelo-de-habilidades.md)); el formato de la descripción usa el campo `duelo` cuando la habilidad ya está automatizada, o una frase tipo "Tirás PdG.Esp contra el Res.Esp del objetivo" si todavía no (Paso 2); los críticos y las Resistencias a crítico (Tipo 4–12) no aplican al daño de casteo; el daño de trampas depende de cada trampa; la resistencia al daño de casteo es un solo stat nuevo, **Armadura mágica** (número fijo, no por elemento, no deriva de ningún atributo, solo en ítems de tier alto), distinta del estado Escudo especial y de la skill **Armadura arcana** del Mago (renombrada 2026-09-27, antes "Armadura Mágica", para no confundirla con el stat — Paso 3); un área se esquiva primero con el contraste de siempre (PdG.Esp o PdG del que actúa contra la Evasión de cada defensor); solo si el defensor gana esa Evasión gana el derecho a un **dodge roll** (moverse hasta 2 casilleros, 1 No2 por casillero, doble con Rengo, imposible con Stun o Inmovilizado); **no hay término medio** — fuera del área del todo o efecto completo, nunca mitad; las trampas no se esquivan así, elemento sorpresa (Paso 4); el daño genérico se llama **"arcano"** (ya usado en el catálogo), "Mg" se renombró a "Esp" (PdG.Esp, Res.Esp — los ids `pdgmg`/`resmg` no cambiaron), "Hechizo" se mantiene (Paso 5). **Sigue:** Pasos 6–8 (implementación en código y auditoría de contenido) — ver [`proceso-casteo.md`](proceso-casteo.md) y `pendientes.md`.

- 🔲 **P98. Tres velocidades de habilidad para creeps: rápida, intermedia y lenta (idea conceptual, 2026-09-21; sin diseñar ni construir — "las vamos a ir viendo").**
  Hoy hay dos: **rápida** (CD 2–3) y **lenta** (CD 4–6, arranca con el cooldown activo; en el código `lenta = cd >= 4`, `comun/skills-creep-base.js`, y el filtro "Velocidad" de la biblioteca de habilidades de gm-tools). **Idea del usuario:** pasar a tres, con la velocidad **equivalente al poder del efecto** (más lenta, más potente):
  · **Rápida:** CD 2 o 3.
  · **Intermedia:** CD 3 o 4, **empieza con el CD activo**.
  · **Lenta:** CD 5 o 6, **empieza con el CD activo**.
  El mensaje del usuario se cortó en "Debería haber una equi…" (probablemente una **equivalencia entre poder y velocidad**); pendiente completarlo. **Por decidir:** (1) esa equivalencia (cuántos dados de daño, cuánta cura o qué tipo de efecto corresponde a cada velocidad); (2) el CD 3 cae en rápida **y** en intermedia, así que el CD solo no alcanza: ¿cada habilidad guarda su velocidad, o se distingue por poder?; (3) qué pasa con las habilidades actuales (321 del catálogo y las de los creeps base): ¿se reclasifican solas —las de CD 4 pasarían de lentas a intermedias— o se revisan una por una?; (4) cómo se ve en el asistente de habilidades y en el filtro de la biblioteca.

- ✅ **P99. Habilidad social "Reparar equipo" (idea, 2026-09-21). Decidida y construida el 2026-10-12 (dueño): es un talento (cualquier talento con «repar» en el nombre), sin tirada: 2 despojos por punto, una pieza rota al doble hasta quedar entera; tope de 3 puntos por nivel por día (se renueva con ⏳ Pasar de día); fuera de combate, desde Equipo y mochila. El Óleo reparador vuelve (3 puntos a una pieza dañada, no a una rota). En la tienda, un solo botón de reparar para todo (no por sección).** Lo de abajo, historia: Sumar al pool de habilidades sociales (las que se aprenden con puntos de Inteligencia, junto a las demás) una nueva: gasta **despojos** (loot) para reparar escudos y armaduras — pensada como alternativa a **Oleo reparador** para sacarse Armadura rota (Armadura arruinada se eliminó del repaso de debuffs, 2026-09-21) — y quizás reparar equipo dañado en general, si en algún momento existe ese concepto más allá de ese estado. **Por decidir:** nombre definitivo, cuántos despojos por punto de reparación (o por stack de Armadura rota), si repara Armadura arruinada entera o de a poco, si tiene nivel/tirada como las demás sociales o es un efecto fijo, si tiene cooldown o límite de usos, y si además del gasto de despojos hace falta una tirada.

- ✅ **P100. Las invocaciones no tiran dos veces con Afortunado (bug encontrado 2026-09-22; resuelto 2026-09-30: personaje, invocación y creep tiran un stat con la misma función, `Combatiente.tirarStat` en comun/combatiente.js).** El PJ y los creeps de gm-tools, con el estado Afortunado activo, tiran PdG/Parry/Evasión dos veces y se quedan con la mejor. Las invocaciones (`tirarValorStatInv` en ficha.html) no tienen esa lógica: el estado se puede aplicar pero no hace nada. Falta sumarle el mismo mecanismo (`conVentaja`/doble tirada) que ya tienen los otros dos.
- ✅ **P101. Pajaritos ya está implementado para creeps (arreglado 2026-09-22).** `ESTADOS_PRESET_GM` y `comun/estados-aplicar.js` llevan `mitadPdgEva:true`; `creepStatValor` lo aplica a PdG/Evasión (mismo `floor`) y `FLAGS_ESTADO_CREEP` lo copia al aplicar el preset. Si un creep tiene Pajaritos y Lisiado juntos, el PdG se parte al medio dos veces (igual que en la ficha).

- ✅ **P102. Mecánica de Wildcards (2026-09-22; decidida 2026-10-15).** **Decidido (dueño, 2026-10-15):** al pasar el día el GM elige el descanso:
  normal = 1 wildcard al que no tiene, reparador = quedan en 2; se usan igual que la Moneda Re-Roll (repetir una tirada tuya), pero se gastan
  siempre; cartita 🃏 que gira en el rincón. Ver `docs/reroll.md`. Pregunta original: El contador volvió a la ficha (panel ⭐ Exp y Job, `S.meta.wildcards`/`wildcardsMax`, los dos a mano, sin fórmula ni tope) pero todavía sin ninguna regla de juego. La idea original (de una versión anterior, ver el manual) era un recurso diario para repetir una tirada. **Por decidir:** ¿se usa para eso?; ¿cuántos por día o por descanso; se acumulan?; ¿se puede usar para repetir la tirada de otro jugador?; ¿tiene botón propio en la Botonera (como Afortunado) o queda a mano, tildando el estado?

- 🔲 **P103. Biblioteca abierta a habilidades y personajes de jugador (idea a futuro, 2026-09-22).** Hoy la biblioteca (`comun/biblioteca.js`) sirve para creeps, pasivas, trampas y habilidades de creep — la sube cualquier GM como propuesta y el dueño del proyecto la aprueba. La idea es extender el mismo mecanismo a las habilidades de clase y a personajes enteros creados por un jugador, para cuando el proyecto se abra a más gente que el grupo actual. **Por decidir:** ¿qué tipos nuevos hacen falta (`habs_pj`, `personajes`)?; ¿un jugador propone desde su propia ficha, o sigue siendo el GM el que sube?; ¿qué datos de un personaje tiene sentido compartir (solo la idea/las habilidades, o la ficha completa)?; nada de esto es urgente — es la dirección a seguir cuando se retome el tema.

- ✅ **P104. Ataque de oportunidad (regla establecida, 2026-09-22; costo cerrado 2026-09-27: siempre la MITAD del Tipo del arma, redondeado para arriba, sin sumar al conteo de ataques del turno; ya lo hace el botón Atacar → «de oportunidad»).** Cuando dos fichas de bandos distintos están adyacentes y una se aleja, la otra tiene un ataque de oportunidad: se puede hacer con No2 disponibles y cuesta lo mismo que un primer ataque. El mapa no frena el movimiento ni resuelve la tirada — solo avisa en rojo en la Mesa ("Fulano se alejó de Mengano: posible ataque de oportunidad", `oportunidadEvaluarRuta`/`oportunidadPublicarAvisos` en `vtt-hexgrid/mapa.html`). **Pendiente de diseño** (para cuando se retome): habilidades con más PdG/Evasión en ataques de oportunidad; habilidades que dejan bloquearlos; ¿corresponde también entre aliados en algún caso (PvP), o solo entre bandos distintos como está ahora (reusa `rivalesDe`)?

- ✅ **P105. La zona de alerta del escenario 2, resuelta (2026-09-22): solo cuenta si te quedás parado.** `percepcionEvaluarRuta` (cuando quien camina NO está en sigilo y se acerca a un rival oculto) sigue chequeando la zona **propia de quien camina** (no la fija del oculto que dibuja 👓 — eso se mantiene: importa hacia dónde presta atención quien camina). Lo que cambió: **el cono** (línea de visión directa) se sigue mirando en cada paso de la ruta — cruzarlo delata igual, de paso o no. **La zona de alerta** en cambio ya no acumula pasos: pasar de largo por ahí sin quedarse ya no dispara nada; se mira nomás en la casilla donde termina la ruta, orientada hacia el último paso dado. Antes contaba cada paso de más adentro de la zona (aunque fuera solo de paso), lo que generaba pedidos de tirada que no coincidían con lo que se veía dibujado con 👓. `rotacionDePaso(pa, pb)` nueva (comparte la fórmula que antes estaba repetida en el bucle).

- 🔲 **P106. ¿Qué efectos de ítems y pasivas se muestran como estado alterado y cuáles no? (2026-09-24, dicho por el dueño).** Todavía no se encontró el criterio conceptual. **Por ahora** solo la pasiva de **regeneración** (`regenHp`) aparece entre los estados alterados activos (como estado derivado de solo lectura, `estadosDePasivas` en la ficha, con ✦; también en el resumen que ve el mapa). Los efectos de ítems equipados que ya se muestran (los que llevan `origenItem`, marcados con ⚙) siguen como estaban. Falta decidir la regla general (¿solo lo que tiene HP por turno o duración?, ¿todos los bonos de pasivas?).
- ✅ **P107. Activar una trampa rompe el sigilo (2026-09-24).** Regla dicha por el dueño: un personaje (o creep) en sigilo que dispara una trampa pierde el sigilo. Hecho en `trampaResolver` (mapa). **Descubrir una trampa (sin pisarla) NO rompe el sigilo, pero la trampa se vuelve visible para quien la descubrió** (dicho por el dueño, 2026-09-24; `descubrirTrampa`, por navegador: la ve solo esa persona). Queda abierto si al descubrirla debe verla también su equipo, y si la vista debe depender del resultado de la tirada de percepción (hoy se revela apenas salta el aviso).

- ✅ **P108. Sobrepeso: CERRADA (2026-09-27, dueño):** la regla de abajo queda como está — **el pago de 1 No2 vale solo para esa tirada de Evasión; el sobrepeso solo afecta a la Evasión (no al movimiento ni al Parry/Bloqueo); no se aplica a creeps.** Historial: **P108. Sobrepeso: regla en prueba (2026-09-24, dicha por el dueño).** Si el equipo pesa más que la Crg.Max, aparece el estado derivado **Sobrepeso** (⚖, no se guarda): −1 a la Evasión por cada punto de más, **solo al tirar Evasión**. Al apretar Esquivar (o el 🎲 de Evasión) sale un pop-up: **pagar 1 No2 y tirar sin penalidad**, o **tirar con la penalidad** (`tirarValorStat`, ficha). Reemplaza la regla vieja (−SP máximo). **Por decidir:** ¿el pago vale solo para esa tirada (como está hoy) o para todo el turno? ¿Afecta también al movimiento o a Parry/Bloqueo? ¿Se aplica a creeps? Hoy no.

- 🔲 **P109. ¿Tiene sentido que Sonic Boom se use con Flash en turno ajeno? (2026-09-24, dicho por el dueño).** Por ahora sí: se deja con Flash (SP x 2 = el doble, 4 SP en turno ajeno, a mano). Falta decidir con el grupo si conviene, porque es un cono de control (quita No2 y puede dejar Sentado) que se usaría fuera de turno. Cargada también en las preguntas de las 🛠 Herramientas de diseño.

- 🔲 **P110. Daño en área del Tanque: ¿se esquiva normal o exige dodge roll? ¿Se puede parrear? (2026-09-24, dicho por el dueño).** Por ahora el texto dice que los afectados **pueden** esquivar con dodge roll (a mano); no define si la Evasión común también sirve ni si el Parry puede pararlo. Cargada también en las preguntas de las 🛠 Herramientas de diseño. Se relaciona con el paso 5 de `proceso-casteo.md` (esquivar áreas).

- ✅ **P111. Flash: SIEMPRE cuesta 0 Nitros (decidido por el dueño, 2026-09-27).** Además de poder usarse en turno ajeno, **la skill en sí no cobra ningún No2 adicional**, pero **el movimiento que incluya cuesta sus No2 de siempre** (Takle: 1 No2 por casilla, hasta 2; el dueño lo aclaró el mismo día). Aplicado: Blindaje, Shockwave, Sonic Boom y Takle ya tenían `nitrosCosto: 0`; el texto de Takle lo aclara. *(Sin definir todavía: si el ataque de Takle paga los No2 de un ataque o va incluido en el 0 de la skill.)* *(La skill sin auditar «Parry» del Warrior, «No2 1 + Flash», se audita en su momento: al dueño le parece medio obsoleta.)* Historial: **P111. Flash: ¿siempre significa que no cuesta Nitros, o solo que se puede usar en turno ajeno? (2026-09-24, dicho por el dueño).** La regla general de `clases-borrador.md` dice "Flash = no cuesta Nitros y se puede usar durante el turno de cualquier jugador". Se duda si la parte de "no cuesta Nitros" es parte de la definición o si Flash solo habilita usarla fuera de turno. Afecta a Blindaje, Shockwave, Sonic Boom y Takle (que incluye ataque y desplazamiento). **Ejemplo para pensar el costo — Takle:** Flash, con un desplazamiento de hasta 2 casillas y un ataque con +1 PdG: ¿0 No2 en total, o 2 No2 de movimiento más lo que cuesta un ataque? Cargada también en las preguntas de las 🛠 Herramientas de diseño.
- 🔲 **P112. Peso de cada efecto de arma y fórmula de calidad/precio (2026-09-25, idea del dueño).** Cada efecto de arma (Rompe armadura, Sangrado, Envenenar, Knockdown…) tendría un **peso** según cuán relevante es en combate, para calcular la **calidad y el precio** de un arma y, eventualmente, una mecánica de balance. Hoy `comun/guia-diseno.js` tiene pesos provisorios de 1 a 5. Falta decidir: la escala, cómo suman varios efectos, cómo entran el Tipo/Peso del arma, la rareza y el nivel de la familia (🏠 casa / 🤝 habilitado / ✨ excepcional: ¿un efecto excepcional cuesta más o menos?) y si el resultado sugiere el precio o lo calcula solo.
- 🔶 **P113. Cómo funciona el golpe crítico (regla dicha por el dueño, 2026-09-25; en elaboración).** **Decidido:** quien ataca con un arma tira su probabilidad de golpe (PdG) y el otro tira Evasión; **el crítico lo determina el TIPO del arma: si la diferencia PdG − Evasión es igual o mayor al Tipo del arma, es golpe crítico.** Un crítico **ignora la armadura** en el daño y **además se tira un dado para ver qué otro efecto tiene** (la tabla de efectos la pasa el dueño después). **Choca con lo que hace hoy la ficha y dice el manual** (nota "Golpe crítico": la chance sale del stat **Crítico (Crit)**, de Destreza, con "Crítico +1/+2" en armas y skills): hay que decidir qué pasa con el stat Crit y con esos bonos (¿bajan el umbral? ¿suman a la diferencia?). **Dado del crítico (dicho el mismo día): se tira 1d20 y el resultado da el multiplicador de daño: 7 o más → **doble daño (×2)**; 17 o más → **triple daño (×3)**; 20 → **cuádruple daño (×4)**** (**con menos de 7 no hay multiplicador (×1): solo ignora la armadura; el multiplicador se aplica a TODO el daño del golpe** —dados del arma, bono de Fuerza y cualquier otro bono—, confirmado por el dueño). **Doble crítico (dicho el mismo día): si la diferencia PdG − Evasión es el DOBLE del Tipo (o más), es un doble crítico.** Su efecto: si el defensor tiene equipo que **bloquea un crítico**, ese bloqueo se lleva el primero y **con el segundo se activa el efecto crítico igual** (la Resistencia a crítico funcionaría como "cuántos críticos anula", por Tipo de arma). **Generalización (dicha el mismo día): el nivel del crítico es N = diferencia ÷ Tipo (redondeado hacia abajo); con nivel N se tira el d20 N veces y se queda con el MEJOR dado** (ej.: arma Tipo 4 y diferencia de 8 o más = doble crítico = 2d20, el mejor; 12 o más = 3d20…). La **Resistencia a crítico resta niveles**: el defensor con resistencia R contra ese Tipo se lleva R críticos, o sea que se tira con N − R dados (si N − R ≤ 0, no hay crítico). **Confirmado por el dueño: un punto de resistencia = un nivel menos** (doble crítico contra 1 punto cuenta como crítico simple; crítico simple contra 1 punto no es crítico). **Pendiente:** (a) ya cerrado el dado (queda por ver si el crítico tiene más efectos además del multiplicador); (b) cómo entra la **Resistencia a crítico** (el dueño está por explicar el dilema; hoy es un número por Tipo 4/6/8/10/12 que se acumula en la armadura); (c) después, el peso de la resistencia a crítico y de cada efecto en la calidad/tier/precio de un ítem (P112). Hasta que se cierre, no se cambia el código.
  - ✅ **Resistencia a crítico, corregida (dueño, 2026-11-04: «hubo un error grave a la hora de diseñar la resistencia a los críticos… si alguien tiene resistencia a crítico tipo 4 ×1, para hacerle crítico tienen que hacerle una diferencia de 5, y de 6 si tuviera ×2. Esto cambia todos los cálculos del juego»)**: cada punto de resistencia **suma 1 al rango** del crítico, en cada nivel (Tipo 4 ×1: 5, 10, 15…), y ya no resta niveles. Con el Crítico frecuente se compensan punto por punto y el mínimo de 2 va al final: rango = Tipo − frecuente + resistencia, mínimo 2. Hecho en `comun/critico.js` (lo usan el duelo, la calculadora y el simulador). Queda rehacer los balances que contaban con la regla vieja (la tabla de máximos de `guia-de-diseno.md`, los simuladores y reportes de encuentros).
- 🔶 **P114. Escasez de la Resistencia a crítico por slots (idea del dueño, 2026-09-25; en elaboración).** **Dilema:** las resistencias a crítico de Tipo alto tienen que ser MUCHO más escasas que las de Tipo bajo (Res. Tipo 10 ≪ Res. Tipo 4), pero sin volver a nadie inmune a los críticos. **Idea:** regularlo por **slots elegibles**: cada Tipo de resistencia solo la pueden dar ciertos slots de equipo, así el máximo que se puede juntar equipado queda limitado por diseño. Ejemplo del dueño: **Tipo 10 solo en cascos** (un solo ítem equipado a la vez, pocos cascos y de buena calidad); **Tipo 8 en solo dos slots (y no el casco)**; **Tipo 6 en solo tres slots**; **Tipo 4 compartido en más slots** ("tipo 2" fue un error de tipeo: **no existe**, los Tipos son 4, 6, 8, 10 y 12). Falta definir: qué slots exactamente, qué pasa con el **Tipo 12**, y el balance (con el nivel de crítico N = diferencia ÷ Tipo, un máximo de resistencia R alto anula los críticos de ese Tipo). **Datos del catálogo hoy** (`tipo1`=Tipo 4 … `tipo5`=Tipo 12, ítems con esa resistencia por slot): Tipo 10 en cabeza 4, armadura rígida 8, piernas 2, pies 3, manos 3, escudos 2, anillos 1; Tipo 12 en 7 ítems (cabeza 2, manos 2, piernas 1, pies 1, armadura rígida 1). Aplicar esta regla obligaría a auditar y reubicar esas resistencias. Sigue la convención suave por rareza de la nota "Resistencia a crítico" del manual.
  **Anillos (aclaración del dueño, 2026-09-25):** los anillos son **mágicos y de a uno por mano (2 slots, como ya limita la ficha: `max: 2`)**. Dan **más libertad** de efectos, pero tienen que ser **más escasos y caros** que el resto del equipo. Todo esto son **preceptos para un futuro rework completo del catálogo** (el dueño va dando líneas cada vez más específicas).
- ✅ **P115. Dos formas de mejorar el crítico (dicho y cerrado por el dueño, 2026-09-25).** Se diseñan armas, ítems y skills con dos palancas, con estos nombres: **(1) Crítico FRECUENTE (frecuencia)**: baja el "rango" del crítico, o sea el número contra el que se compara la diferencia PdG − Evasión (un arma Tipo 4 con crítico frecuente ×1 hace crítico con diferencia 3 y **doble crítico con diferencia 6**; el **mínimo siempre es 2**). Como cambia el valor de referencia, cambia también el nivel N = diferencia ÷ rango. **(2) Crítico POTENTE (potencia)**: baja el umbral del d20 para los multiplicadores (ej. doble daño con 6+ en vez de 7+). **En principio baja TODOS los umbrales juntos** (7→6, 17→16, 20→19); si hiciera falta afinar, se puede jugar con que baje uno y no otro. Los nombres definitivos son **frecuencia** y **potencia** del crítico: todo va a estar explicado en las herramientas (Guía de diseño, ítems y skills). **Vocabulario fijado:** **doble crítico** = la diferencia es el doble del rango: el crítico se activa dos veces (2d20, vale el mejor); **doble daño / triple daño / cuádruple daño** = el multiplicador que da el d20 (×2 / ×3 / ×4). **Skills existentes que ya lo tocan:** "+1 al crítico" (Lisiar, Tajear, Degollar, Headshot, Apuntar…) pasa a ser **Crítico frecuente**; "crítico mejorado" (Headshot) pasa a **Crítico potente**. **Decisiones del mismo día:** (a) **el mundo del crítico corresponde a las armas de Tipo 4 y 6** (punzantes y cortantes): **las de Tipo 4 tienen como universo el Crítico FRECUENTE y las de Tipo 6 el Crítico POTENTE** (cambio de opinión del mismo día; **ambas familias juegan con las dos herramientas, pero con ese acento**: un Tipo 4 usa más frecuente y algo de potente; un Tipo 6, más potente y algo de frecuente; y pueden aparecer en otras armas). Las pesadas (Tipo 8+) quedan para sus efectos de casa (Rompe armadura, Knockdown…). (b) **Cómo baja cada umbral con Crítico potente ×P (dicho por el dueño, 2026-09-25):** **doble daño 1 a 1** (7 − P); **triple daño 1 a 2** (baja 1 cada 2 puntos: 17 − P÷2, hacia abajo); **cuádruple daño 1 a 3** (baja 1 cada 3 puntos: 20 − P÷3, hacia abajo). Ejemplo: P=1 → 6 / 17 / 20; P=2 → 5 / 16 / 20; P=3 → 4 / 16 / 19; P=4 → 3 / 15 / 19; P=5 → 2 / 15 / 19; P=6 → 1 / 14 / 18. **Piso (confirmado por el dueño):** el umbral del doble daño llega como mínimo a **1** (con el d20 siempre hay doble daño); **seguir sumando puntos de potente sigue bajando los otros umbrales, cada uno a su propia escala** (triple 1 cada 2 puntos, cuádruple 1 cada 3). Ejemplos: P=8 → 1 / 13 / 18; P=12 → 1 / 11 / 16. (c) **Los estados de crítico (frecuente y potente) se pueden dar tanto a otros como a uno mismo.** (d) Aprobadas por el dueño las skills **Punto débil** (Debuffer) y **Temple** (Tanque). **Pendiente:** un set corto de skills que definan la regla (propuesta del asistente, a auditar por el dueño) y cargar la mecánica en la ficha y el mapa.
- 🔶 **P116. Armas mágicas y armas para mago (dicho por el dueño, 2026-09-25; en elaboración, "vamos por partes").** Hoy el catálogo casi no tiene (solo el Báculo mágico es realmente mágico; los otros bastones son físicos). **División decidida: armas mágicas de DAÑO y armas mágicas de EFECTO.** **Armas de efecto:** dan **pequeños efectos mágicos / pequeños hechizos que se castean con el arma**, tiran **probabilidad de golpe mágico** (Hechizo: PG con Especial) y se pagan **generalmente con 1 Nitro (No2) y SP según el efecto**. **Aclaraciones del mismo día:** un arma de efecto lleva **uno o más efectos, escalando con la calidad y la potencia** de los efectos; **no se diferencian necesariamente de las skills de Mago**: un buen arma de mago puede tener efectos potentes; **1 a 3 SP es un costo barato**. **Aporte de Seba (amigo del dueño, consultado sobre cómo encarar esto):** las armas mágicas, aunque tengan efectos parecidos a hechizos (como un proyectil mágico), **no usan SP pero SÍ escalan con ataques sucesivos en un turno** (como una arma física); ejemplos: **Varita de heal** (útil para llevar en la mano izquierda), **Varita de translocación** (mueve una unidad 2 o 3 espacios; tira Res. mágica), **Varita de hongo venenoso** (deja un hongo, no es invisible, es gratis); "y así, podés hacer lo que se te ocurra". **CONTRADICCIÓN a resolver:** el dueño había dicho "1 Nitro + SP según el efecto" y Seba propone "sin SP, con costo que escala por ataque sucesivo": falta decidir cuál rige o cómo se combinan. **Armas de DAÑO — el mínimo (dicho por el dueño el mismo día):** lo más básico es una **Varita de proyectil mágico** (un arma mágica **común, de calidad baja**; no es un buen arma, es el piso): **1d4 de daño directo a la vida** (ignora la Defensa), cuesta **1 Nitro y nada de SP**, y tira **probabilidad de golpe mágico contra Evasión**. (Para comparar: el Chispazo de la clase Mago es T4 P1 que ignora armadura, SP 1 y No2 3.) **Escala de calidad de la varita (mismo día):** una Varita de proyectil mágico de **buena calidad** cuesta lo mismo (**1 Nitro**, sin SP) pero hace **1d6** en vez de 1d4 (misma idea: la calidad sube el dado del daño con el mismo costo). **Cambio de Chispazo (mismo día):** la skill **Chispazo** de la clase Mago pasa de SP 1 / No2 3 / T4 a **SP 1 / No2 1 / T6 (1d6)** para equipararla a la varita de buena calidad ("3 Nitros por un d4 es carísimo"); queda **marcada a auditar** (el dueño la va a revisar con sus colegas). **Regla de diseño del daño mágico (mismo día): no existe la "defensa mágica"; el daño mágico va directo a la vida.** Las skills que hacen daño mágico con el Especial como daño **tienen que ser muy caras**; la alternativa equilibrada es un efecto que **use el Especial del usuario para calcular la potencia pero haga daño FÍSICO** (ej.: estalactita de hielo), de modo que la armadura del defensor sí cuente. Skills de Mago a revisar con este criterio (además de Chispazo, ya rebalanceado): Rayo Mágico, Orbe arcano, Tormenta arcana y Ráfaga arcana. **El SP como palanca de balance de la magia (mismo día):** quienes se enfocan en magia tienen **bastante SP al inicio del combate** y, por las reglas del juego, una **regeneración de SP mayor que el promedio** (la regeneración base depende del Especial, hoy "en definición"). Por eso el SP es un **buen regulador**: cobrar SP en los efectos mágicos equilibra lo que pueden hacer, mientras que los Nitros (escasos para todos) se reservan como costo más pesado. (Aclaración: en el dictado "LSP"/"LCP" era "el SP", no una sigla.) **Tipos de daño mágico (mismo día):** **Arcano** = el daño más puro, **sin efectos adicionales y directo a la vida**. **Elementales, por ahora tres: fuego, hielo y rayo** (el dueño acepta sugerencias). Los elementos también abren **espacio de diseño en el equipo defensivo** (resistencias o protecciones elementales). **Sugerencias del asistente (a aprobar):** cada elemento con su efecto de casa ya existente en el juego: **fuego → Prende fuego** (daño por turnos), **hielo → Escarcha** (−1 No2 máx.), **rayo → Stun/Aturdir** (sin No2); candidatos futuros: **ácido → Rompe armadura**, **veneno → Veneno**, **sagrado** (ya hay "holy" en Smite) y **sombra/sangre** (Drenar vida). **Efectos de los elementos (mismo día):** **hielo = Escarcha** (−1 a los No2 máximos), confirmado. **Rayo = Parálisis** (nuevo debuff): más suave que un Stun; **una mezcla de Lisiado y Pajaritos: corta a la mitad los tres stats que cubren esos dos (PdG, Parry y Evasión)**; se aplica una sola vez a cada stat (no se acumula con Lisiado ni Pajaritos). **Fuego (definido en principio, mismo día): trabaja en ÁREA y deja el terreno INCENDIADO** (no es un daño por turnos sobre la víctima, que sería igual a Veneno o Sangrado): p. ej. una **bola de fuego (flor)** o una **llamarada (cono)**; el terreno incendiado sería una forma del mapa con turnos. **Escarcha pasa a ser ACUMULABLE**: el personaje "se va congelando" con cada stack (hoy es un solo −1 No2 máx.). **Fuego y hielo se cancelan entre sí.** Falta definir: cuánto quita cada stack y qué pasa al llegar a cierto número de stacks (¿congelado del todo?), y cómo se cancelan en detalle (¿un golpe de fuego quita stacks de Escarcha? ¿el hielo apaga el terreno incendiado?). **El peso como palanca de balance de las armas mágicas (mismo día):** también se juega con el **peso**: una **varita pesa 1**, un **báculo puede pesar mucho**. El peso del arma debe tener **relevancia INTERMEDIA como drawback** (ni baja ni alta; el dueño aclaró que no es baja) — ver la tabla de relevancias en `docs/guia-de-diseno.md` §0b, porque el Sobrepeso hoy es un castigo moderado (P108: −1 a la Evasión por punto de más al tirar Evasión, o pagar 1 No2). **Pendiente:** (a) el resto de las armas de daño (cómo escalan sobre esa base y se equilibran contra las físicas); (b) cómo se elige el efecto al castear cuando el arma tiene varios y cuál es la regla de costo (SP, Nitros escalados, o ambos); (c) qué mecánicas nuevas piden los ejemplos de Seba (mover unidades a la fuerza 2–3 casillas con tirada de Res. mágica, mano izquierda/off-hand, un hongo visible que se deja en el mapa —ojo: la palabra "trampa" es solo para colocar trampas ocultas—); (d) el peso de cada efecto en calidad y precio (P112) y la libertad creativa de efectos con un balance equiparable al de las armas físicas.
- 🔶 **P116 (actualización, 2026-09-25): estados de los elementos ya creados.** Se crearon **Escarcha acumulable** (stacks, −1 No2 máx. por stack, renueva la duración), **Parálisis** (PdG, Parry y Evasión a la mitad, una vez por stat) y el **Terreno incendiado** del fuego (forma del mapa con daño 5 editable, al entrar y en cada Mantenimiento, directo a la vida). **Falta:** que fuego y hielo se cancelen solos (hoy a mano), cuánto quita cada stack de Escarcha al llegar a muchos stacks (¿congelado?), y colocar el fuego desde una skill (bola de fuego en flor, llamarada en cono).
- 🔶 **P117. Armas híbridas: físicas con efectos y daño mágico (idea del dueño, 2026-09-25, para el rework del catálogo).** Puede haber **armas de tier alto con efectos mágicos** que además **suman daño mágico** con los efectos ligados al **tipo de daño mágico** (arcano, fuego, hielo, rayo: ver P116). Son **armas híbridas** y tienen que ser **raras como mínimo, si no excepcionales o legendarias** (nunca comunes ni de buena calidad). Al calcular su calidad y precio (P112) hay que sumar lo físico (Tipo, Peso, crítico, efectos de familia) y lo mágico (daño mágico directo a la vida, efecto del elemento, costo en Nitros y SP), con los Nitros como recurso muy preciado.
- ✅ **P118. Efecto de cadena del rayo (dicho por el dueño, 2026-09-25; regla cerrada).** El **daño de rayo** puede **saltar de un personaje a otro**: **hasta 3 casillas de distancia** del último golpeado, **una sola vez por objetivo**, y **cada salto hace la mitad del daño del anterior, redondeado hacia abajo** (cambiado por el dueño el 2026-10-07: «salta tantas veces como le permita el número»: 8 → 4 → 2 → 1; el salto que llega con 1 es el último; vale para todo el rayo: armas, habilidades, la ⚡ del token y la Descarga eléctrica; antes, hacia arriba). Implementado como **⚡ Rayo en cadena** en "Recibe daño" del token (mapa): el daño va **directo a la vida** (magia, sin Defensa) y salta al **más cercano** de los del **mismo bando** que el primer golpeado (los rivales de quien lanza el rayo), hasta que no quede nadie a ≤ 3 casillas; aplica solo lo que ese cliente puede (creeps si es el GM, sus propios personajes) y avisa en la Mesa el resto para aplicarlo a mano. Pendiente: que una skill o arma de rayo lo dispare sola; si alcanza a aliados; su peso en calidad y precio (P112).
- 🔶 **P116 (actualización, 2026-09-25): el hielo y el rayo NO aplican siempre Escarcha y Parálisis.** Son dos debuffs muy poderosos, así que el daño de hielo y de rayo tiene sus **propias características** y **un porcentaje de probabilidad de aplicar** Escarcha o Parálisis (no una regla fija). Así esas armas y skills se pueden usar **con más frecuencia o pagando menos costo**. Esos estados **valen mucho al cotizar**: en recursos (Nitros, SP), en skills, y en dinero y rareza de ítems y armas (P112). Idea de implementación: reutilizar el sistema de **efectos al golpear con probabilidad** de las armas (50 % = moneda, 25 % = d4…).
- ✅ **P115 (corrección, 2026-09-25): se invierten las casas del crítico.** Dueño: "Vamos a revertir las casas: que las de **Tipo 6** sean **Crítico frecuente** y las de **Tipo 4** sean **Crítico potente**." → **Tipo 6 (cortantes) acentúa el Crítico FRECUENTE; Tipo 4 (punzantes) acentúa el Crítico POTENTE** (siguen pudiendo llevar las dos herramientas). Encaja con la regla del rango: un Tipo 4 solo aprovecha 2 puntos de Frecuente, un Tipo 6 hasta 4.
- ✅ **P116 (regla, 2026-09-25): el daño mágico no hace crítico.** Arcano, eléctrico y de fuego no critican; solo critican los ataques físicos (aunque salgan de un hechizo, como una estaca de hielo). Ver guía de diseño §0.

- ⏸ **P-Explosión (en pausa, 2026-09-26).** Definición del efecto Explosión (Tipo 12) — 2026-09-26.** El T12 es exclusivamente del efecto Explosión (regla del dueño). Falta definir: **(a)** radio (propuesta: flor de radio 1; radio 2 solo en las legendarias), **(b)** cuánto daño recibe el área (propuesta: la mitad del golpe, sin tirar de nuevo), **(c)** si el objetivo principal recibe el golpe completo (propuesta: sí), **(d)** fuego amigo (propuesta: alcanza a todos, aliados incluidos), **(e)** probabilidad (propuesta: siempre, es el efecto del arma), **(f)** si se automatiza el área en el mapa (propuesta: sí, con la flor de la trampa) o queda a mano. Mientras tanto las 5 armas dicen «daño del área a confirmar». Además: qué hacer con **Lanzallamas** y **Martillo del Titán** del catálogo.

  *Pausada por el dueño: el mundo T12 no se inventa hasta que esté consolidado el resto. Martillo del Titán quitado; Lanzallamas Excepcional; tanda 6 retirada.*

- ⬜ **P-Duelo. Ataque paso a paso en vivo entre atacante y defensor — 2026-09-26.** Idea del dueño: al atacar se elige el token objetivo y se abre un menú compartido donde ambos ven y tiran cada etapa (PdG vs Evasión, Parry, Bloqueo, crítico y su resistencia, daño y defensa, efectos), con aviso al defensor y cada paso bien visible. Propuesta y 8 preguntas en [`ataque-paso-a-paso.md`](ataque-paso-a-paso.md).
  *P-Duelo, avance 2026-09-26:* decididos defensor ausente (GM tira por él), efectos con botón «Aplicar», 1 contra 1 primero y hacerlo ya. **Nueva pregunta P-Duelo-efectos:** cada efecto de golpe lleva «se aplica solo si hace daño / aunque no pase»; los valores por defecto propuestos están en `ataque-paso-a-paso.md` (falta confirmar).

- ✅ **P-Empate. Empate de PdG contra Evasión — decidido 2026-09-26.** Regla del dueño: si empatan y **solo una** de las dos tiradas lleva un «+» fijo (el +1 de los stats impares), **gana la que NO lo lleva**; si las **dos** lo llevan (o ninguna), se resuelve con **par o impar**: cualquiera de los dos elige, **el primero que elige decide**, se tira un dado (d6) y gana el que acierta. Automatizado en `comun/duelo.js` (estado `empate`). Interpretación a confirmar: «lleva +» = la tirada tiene un bono fijo mayor que 0.

- ✅ **P-Duelo-defensa. Etapa 2 del duelo: Evasión / Parry / Bloqueo desde el defensor — decidido 2026-09-26.** Elige la defensa a ciegas (antes de ver el PdG); Parry ganado + Bloqueo perdido = pasa la mitad del daño y se gasta 1 punto de durabilidad (ver P-Durabilidad); **el crítico contra un Parry se calcula igual que contra Evasión, con el Parry**; **el contraataque solo se ofrece si se gana el Bloqueo**; **sin tiempo límite** para elegir la defensa. Detalle en `ataque-paso-a-paso.md`.

- 🔶 **P-Durabilidad. Durabilidad de armas, escudos y armaduras — 2026-09-26 (reglas casi cerradas).** Decidido: 3 puntos por Peso (mínimo 3), se gasta 1 al perder el Bloqueo (mitad del daño, redondeo hacia arriba) y con Rompe armadura (nunca con crítico; pieza al azar entre las equipadas), aviso al quedar en 1, no se repara en combate (Óleo reparador —ya no de cinturón—, herrero y talentos con despojos), creeps sin durabilidad pero Rompe armadura les baja la Defensa. Confirmado: al llegar a 0 la pieza queda rota; Armadura rota sigue para todos; Parry sin perder el Bloqueo no gasta durabilidad. Faltan: cómo conviven Armadura rota y la durabilidad de la pieza, y el Peso 0 de armas y escudos (precios de reparación decididos: herrero 1 de oro por punto, talento 2 de despojos por punto; el Óleo en stand-by) en [`durabilidad.md`](durabilidad.md).

- ✅ **P-Grupos-mapa. Los tokens de un mapa y los creeps del grupo de gm-tools tienen que ser lo mismo — 2026-09-26.** **Resuelta (2026-10-02, pedido del dueño: «los grupos en realidad son mapas… un creep en un grupo es como una piedrita»): cada creep está en UN mapa (`sc.mapa`, `comun/creeps-mapas.js`) o en la Reserva; las pestañas de GM Tools son los mapas; «🗺 Mover a…» lo muda con su token; vincular en el mapa un token a un creep de otro mapa lo muda a ese mapa; los grupos viejos se convirtieron solos (con token → el mapa del token; vinculado → su mapa; si no, un mapa nuevo con su nombre). Se sacaron los grupos, el vínculo grupo↔mapa (`gm/gruposMapas`) y el arrastre. Decisiones del dueño: al mover un creep, su token se muda; un grupo sin mapa pasa a ser un mapa vacío.**

- ⬜ **P-Ficha-mapa. «Ficha light» de los jugadores dentro del mapa — 2026-09-26.** Idea del dueño: que el 📜 del token propio abra una **versión liviana de la ficha** en el mapa, que sea un **menú de botones** (no un gran despliegue de información) y que **cada módulo conceptual se abra en su propia ventana emergente**: Botonera, Equipo y mochila, Habilidades, Estados, (Atributos y stats), Tienda y Botín cuando corresponda, y un botón **«Ver ficha completa»** que la abre en otra pestaña. **Es viable y de riesgo bajo** porque la ficha ya sabe abrirse en el mapa como iframe con ventanas sueltas (Botonera, Equipo, Botín, Tienda y Estados ya tienen su mensaje); falta el menú-hub y, para lo que hoy no tiene ventana propia (Atributos, Pasivas, Sociales, Notas), ventanas nuevas de solo lectura. Preguntas: (1) qué módulos entran; (2) si el hub muestra arriba un resumen chico (nombre, nivel, vida/SP/No2, Defensa); (3) si al GM le sirve el mismo hub para los creeps (hoy ve la ventana «Ver»); (4) si se puede editar desde esas ventanas o algunas son solo de lectura.

- ✅ **P119. Fórmulas de daño variable en el duelo de habilidades (2026-09-27, salió al auditar Rayo Mágico; resuelta el mismo día auditándolo paso a paso).** El duelo de habilidades (`comun/duelo.js`, `hab.dano.formula`) tiraba siempre una fórmula fija por habilidad. **Método encontrado:** mismo criterio que ya usa el modo "ataque con mi arma, con arreglos" para su X (`dadosPorX`/`fijoPorX`, resuelta ANTES de crear el duelo, en el momento de pagar el costo) — se sumó `duelo.danoFijoPorX` (cuánto suma la fórmula por cada punto de X) al 🎯, visible solo si la habilidad ya tiene costo variable (`cfg.costoVariable`, derivado de `spVariable`/`nitrosVariable`); `habDueloDe(it, xSp, xNitros)` arma la fórmula final (`base + danoFijoPorX * X`) con la X que ya se eligió en `#scrim-costox`, justo antes de crear el duelo — no hace falta que el duelo mismo sepa nada de X. **Rayo Mágico** quedó auditada con esto (`danoFijoPorX: 2`). **Simplificación consciente (b) elegida:** el tope "X no puede ser mayor a Especial" queda ✋ a mano (no hay un límite por habilidad todavía — ver el placeholder general `IT2.limiteXSp`, sin confirmar); no se armó una fórmula con dados extra por X (`danoDadosPorX`), solo el caso fijo, ampliable si alguna skill lo necesita. (c) Las demás skills de casteo con X se resuelven de a una si hace falta, con este mismo mecanismo ya construido — no hacía falta una pasada masiva.

- ✅ **P121. ¿Las invocaciones y los creeps también deberían perder el Parry sin arma ni escudo? — 2026-09-28,
  resuelta el mismo día.** Sí, la misma regla: el dueño confirmó "invocaciones y GM Tools van a seguir las
  mismas reglas". Se sacó Parry del combate de una invocación (`ficha.html`, cuando `!inv.armaNombre`) y de un
  creep (`gm-tools.html`, cuando `!sc.armaNombre`), tanto de su fila de combate propia como del menú "Elegí
  cómo te defendés" del duelo — un arma natural (garras, colmillos…) puesta en `armaNombre` sigue contando
  como arma, así que esos creeps no pierden Parry. **Cambiado el 2026-09-30 (dueño):** un arma natural ya NO da Parry ni Bloqueo, por ahora; un escudo sí (ver P127).

- ⏸ **P120. Reglas de arma de rango, pendientes — 2026-09-27 (auditando la clase Shooter).** Al llegar a la clase **Shooter** en `docs/clases-borrador.md`, la mayoría de sus 10 skills piden mecánicas que todavía no existen en el juego: **cooldown de arma para personajes** (Acelerado — hoy el cooldown solo existe en las habilidades de creep), **reaccionar a un ataque entrante con un disparo propio** (Parry a distancia), **un ataque normal (no hechizo de área) que pegue a más de un objetivo** (Proyectil perforante, Disparo múltiple — el sistema de área en cascada de `comun/duelo.js` hoy es solo para habilidades tipo hechizo), **una marca sobre el objetivo que da bono mientras lo ataques** (Marcar — `efectoMods` de hoy siempre es sobre quien lo tiene, no "bono contra X"), y **línea de tiro esquivando obstáculos** (Tiro con comba). El dueño decidió **dejar Shooter en pausa entera hasta definir las reglas generales de arma de rango** (el módulo "Reglas del tiro" al pie de `clases-borrador.md`, hoy solo la fórmula vieja del PDF con 1d20 y distancia máxima = DES, sin uso real en el juego) — de ahí probablemente salgan resueltas varias de estas mecánicas de una. **Solo 2 de las 10 cerraban limpio con lo que ya existe** (Enfocado con `duelo:{modo:'arma', arma:{fijo:2}}`; Headshot igual salvo la salvedad "falla si no es crítico", que no se puede automatizar) y una a medias con precedente (Apuntar, como Cañón Vasco: cobra No2/SP variable pero el bono en sí queda a mano) — no se cargó ninguna todavía, para no auditarlas a medias antes de la base. Se sigue con **Support** mientras tanto.

- ✅ **P122. ¿Habilidades de jugador y de creep deberían ser un solo tipo de elemento? — 2026-09-29 (paso 0e de
  `docs/plan-subida-unificada.md`), decidida el mismo día.** Al escribir las plantillas quedó a la vista que son casi iguales: comparten
  nombre, descripción, costos, tirada, efecto propio, trampa y la Ejecución completa; el creep suma cooldown,
  "habilidad lenta" y el estado que deja al golpear, y el jugador suma HP de costo, zona/portal y etiquetas.
  **Decidido (dueño): sí, un solo tipo, con una condición** — mientras los creeps paguen con cooldown y los
  jugadores con SP (ver P125), **cada habilidad tiene que dejar bien claro y a la vista para quién es y con qué se
  paga**: marca `para: 'jugador' | 'creep'` en la habilidad, y en la lista, el detalle y al agregarla una etiqueta
  visible (🧙 Jugador · SP / 🐾 Creep · cooldown). Usar una de creep en un personaje (o al revés) se avisa, no se
  bloquea (esencia sandbox).

- ⬜ **P125. ¿Los creeps pasan a pagar sus habilidades con SP, como los jugadores? — 2026-09-29.** Hoy los creeps
  usan cooldown como costo para simplificar el trabajo del GM; el dueño lo está evaluando a nivel diseño del juego.
  Si se unifica (todos con SP), la marca `para` de P122 deja de separar recursos y una habilidad sirve igual para los
  dos. Mientras tanto, la distinción tiene que quedar visible.

- ✅ **P123. ¿Una sola forma de trampa? — 2026-09-29 (paso 0e), decidida y hecha el mismo día.** Había dos: la del mapa
  ("Trampas guardadas": forma, color, daño, estado, zona que deja) y la que coloca una habilidad (`trampaColocar`: radio,
  cantidad, daño, estado). **Decidido (dueño): unificarlas.** La de la habilidad usa la forma del mapa más `cant`
  (`Plantillas.trampaDesde`/`radioDeTrampa` en `comun/plantillas.js`; las viejas se traducen solas al leerlas). El
  asistente de trampas en una habilidad tiene ahora los mismos pasos que en el mapa (forma flor o línea, color, zona que
  deja al dispararse, cuánto dura) **salvo el teleport** (su destino se marca con un clic en el mapa) y la forma libre
  (se pinta a mano). Una trampa del catálogo elegida desde una habilidad conserva su estado, su color y su zona.

- ✅ **P124. Ítems subidos por jugadores: ¿viven en Firebase o van al catálogo de GitHub? — 2026-09-29 (paso 0e), decidida el mismo día: en Firebase; y además se simplificó todo el circuito del catálogo (ver `docs/plan-subida-unificada.md`, paso 5).**
  La decisión 4 del plan dice "lo subido vive en Firebase"; el catálogo de ítems hoy vive en `datos/catalogo.json`
  (rama `main`, Excel, `importar_json.py`, catálogo copiado adentro de los HTML). **Propuesta**: los ítems subidos
  viven en Firebase igual que el resto (disponibles al instante, sin token), con id `usr-<slug>`; el catálogo de
  GitHub queda como "de fábrica" y cada tanto una conversación pasa a él lo aprobado. Se decide en el paso 5.
- 🔶 **P126. Talentos (antes "habilidades sociales") e Inteligencia — 2026-09-30, regla fijada, mecanismo abierto.** Dueño:
  "La inteligencia arranca con 6 puntos. Se puede invertir un punto de inteligencia en cargar un talento. Por cada un punto
  de inteligencia se suman dos puntos de los talentos [= 2 caras del dado]. Eso por default. Pero hasta que terminemos de
  definirlo, dejemos que cada jugador pueda gestionar sus propios puntos… Establezcamos la regla, pero dejemos libre el
  mecanismo por ahora." → **Regla:** Inteligencia 6 + 3 por nivel del personaje (confirmado); 1 punto invertido = +1 nivel
  del talento = +2 caras del dado (d2, d4, d6…); tirada 1d(nivel × 2) + Inteligencia sin invertir; +1 nivel gratis por
  tirada máxima. **Mecanismo libre:** el total de Inteligencia se edita a mano (ya existía) y cada talento se ajusta a mano
  con **± Nivel → ✎ A mano** (Inteligencia invertida y niveles extra, para arriba o para abajo; avisa si se invierte de
  más, no bloquea). En pantalla se llaman **Talentos** (los datos siguen en `S.sociales`). **Queda por definir:** el
  catálogo de talentos, Carisma/Persuasión/Intuición y cómo cerrar el mecanismo (ver "A desarrollar").
- ✅ **P127. El peso del arma en el Bloqueo: ¿mínimo 1 para creeps e invocaciones? — 2026-09-30, resuelta el mismo día.** Regla del dueño: **Parry y Bloqueo solo con un arma o un escudo**; sin nada no hay opción, y **un arma natural tampoco** (garras, colmillos: circunstancial y narrativo, se evalúa más adelante). El caso "sin arma" desaparece: el Bloqueo suma el peso del arma o escudo con el que se para (`Combatiente.armaParaDefensa`). Pregunta original:
  El Bloqueo es tu Bloqueo + el Peso del arma, y esa suma es el dado (igual en los tres). Diferencia encontrada: al
  **personaje** sin arma se le suma 0 y con un arma de Peso 0, 0; a un **creep** o una **invocación** se le suma **como
  mínimo 1** (`pesoArmaCreep`/`pesoArmaInv`: `Math.max(1, armaPeso)`), aunque no tenga arma. Lo mismo pasa en la
  Fuerza del golpe de un creep. ¿Cuál vale para todos: 0 sin arma (como el personaje) o mínimo 1? Hasta decidirlo quedan
  como están.
- ✅ **P128. Bloqueo sin Parry — 2026-09-30, regla y concepto del dueño.** El Parry (Destreza) es interceptar el arma del
  rival con tu arma o escudo; si sale, el Bloqueo (Fuerza + pesos) es aguantar el golpe. **No hay Bloqueo sin Parry** (salvo
  un contexto especial que se diseñe más adelante). En personaje, invocación y creep el botón de Bloqueo se ve siempre,
  apagado y con lo que tirarías (para decidir entre Parry y Evasión), y se habilita recién después de un Parry, con la
  misma arma o escudo (`Combatiente.BLOQUEO_SOLO_TRAS_PARRY`). En el duelo ya era así.
- ✅ **P129. ¿El bono a Parry/Bloqueo de un escudo cuenta solo cuando parás con ESE escudo? — 2026-09-30, resuelta el mismo día: SÍ, "cada uno con lo suyo"** (dueño). En la ficha, `statParaArma` ya no suma al Parry/Bloqueo los bonos de OTRA arma o escudo en mano; los botones y el duelo muestran la tirada de cada uno ("Espada 1d2 · Escudo 1d3"). Los creeps y las invocaciones tienen una sola defensa (arma, o escudo si no hay arma) y siguen sumando todo su equipo: pendiente si alguna vez llevan arma y escudo a la vez. Pregunta original: Surge del
  espacio de diseño de escudos ("un escudo con +1 al Parry, otro con +1 al Bloqueo", ver `guia-de-diseno.md`). Hoy, en la
  ficha, el bono de un **arma** solo cuenta cuando se usa esa arma (`statParaArma`), pero el de un **escudo** cuenta para
  **cualquier** Parry o Bloqueo: con espada y escudo +1 Parry, parar con la espada también suma el +1 (y el +1 Parry de la
  espada NO cuenta al parar con el escudo). Propuesta: que cada uno cuente solo con lo suyo (el escudo al parar con el escudo,
  el arma con el arma), igual que el PdG y el Crítico de cada arma.
- ✅ **P130. "Forzar Nitros máx. a N": ¿tope o fija el máximo? — 2026-09-30, resuelta el mismo día: es un TOPE** (dueño). Solo
  puede bajar el máximo de No2, nunca subirlo (para subir están Hypeado o un bono a Nitros). Diferencia encontrada al unificar
  (paso 1 de la consolidación): creeps e invocaciones ya lo tomaban como tope; el personaje lo tomaba como "fijar" y un estado
  armado a mano con N más alto le subía el máximo. Ahora los tres usan `Combatiente.nitrosMax`.
- ✅ **P131. Un estado sin turnos y sin marcar "permanente" (dato a medio cargar) — 2026-09-30, resuelta: hace su efecto una vez y se
  va en el próximo pase de turno** (dueño). Diferencia encontrada en el paso 2 de la consolidación: el personaje lo dejaba para
  siempre (como permanente) y el creep lo borraba. Ningún estado de fábrica ni de ítems equipados cae en este caso; solo uno
  armado a mano sin turnos. Regla en `Combatiente.pasarTurnoEstados`. De paso: un estado con 0 stacks se termina en los tres.
- ✅ **P132. Un estado que ya tiene y que no se acumula — 2026-09-30, resuelta: SE RENUEVA** (dueño). Queda uno solo, con los
  números nuevos (turnos, bonos, escudo). Veneno, Sangrado, Escarcha y Armadura rota siguen con su regla de acumular. Diferencia
  encontrada en el paso 2 de la consolidación: lo que llegaba a un creep desde una habilidad o trampa ya renovaba, pero el
  "+ Estado" a mano (personaje, invocación, creep), el formulario completo y lo que le llegaba al personaje dejaban dos iguales.
  Los estados que da un ítem equipado no se renuevan (el de a mano va aparte). Regla en `Combatiente.agregarEstado`.
- ✅ **P133. Qué se cobra al usar una habilidad — 2026-09-30, resuelta: LO QUE LA HABILIDAD TENGA CARGADO, SEA DE QUIEN SEA**
  (dueño). Antes cada uno pagaba distinto: el personaje SP + No2 + vida (y algunas curaban), el creep No2 + cooldown (y cura),
  la invocación No2 + cooldown, sin vida ni cura. Ahora creeps e invocaciones también pueden costar vida (campo "Vida (HP) que
  cuesta" en su editor y en el paso Costo de la ✨ Ejecución, que antes se mostraba y no se guardaba) y curar; hace falta que
  sobre vida después de pagar ("Sin vida"). El SP sigue siendo solo del personaje; el cooldown, de creeps e invocaciones.
  Regla en `Combatiente.bloqueoHab` / `costoNitrosHab` (paso 3 de la consolidación).
- ✅ **P134. Ataque con arma, Flash y zona en creeps e invocaciones — 2026-09-30, resuelta: SE AVISA AHORA, SE SUMA DESPUÉS** **(2026-10-02: ya se sumó la zona persistente de las invocaciones, y sus trampas — etapa 4f.)**
  (dueño). La ✨ Ejecución deja elegir "Ataque con mi arma, con arreglos" y "⚡ Reacción Flash", pero solo andaban en
  personajes: en un creep armaban un cuadro de habilidad que no correspondía y en una invocación (igual que la zona) se
  ejecutaban como semiautomáticas sin decir nada. Ahora se avisa ("todavía no anda para creeps/invocaciones: se ejecutó como
  semiautomática", `Combatiente.ejecucionNoDisponible`) y sumarlos queda en `pendientes.md` para una tanda propia.
  **Creeps e invocaciones: hecho el mismo día** (pedido del dueño): ataque con arma con arreglos y ⚡ Flash (ver P135; la
  invocación paga el Flash como un creep: cooldown y vida, el doble en turno ajeno). Falta la zona persistente y las trampas
  de las invocaciones.
- ✅ **P135. Qué le cuesta un ⚡ Flash a un creep — 2026-09-30, resuelta: SOLO COOLDOWN** (dueño). Igual que en el personaje
  (que paga solo SP), no gasta No2: su límite es el cooldown de la habilidad, y la vida si la habilidad la cuesta. En el duelo,
  el botón del Flash dice "cooldown N" en vez de "N SP"; en cooldown aparece apagado.
- ✅ **P136. El costo de un Flash en turno ajeno — 2026-09-30, regla del dueño: EL DOBLE, SIEMPRE.** "Una habilidad con Flash
  funciona siempre así: en tu turno cobra un costo; en turno ajeno, el doble. No importa si es con duelo o con el
  semiautomático: esa es la regla del juego, y la implementación se adapta a la regla, no al revés." Vale para personajes
  (SP) y creeps (cooldown), y la vida también se duplica. Al usar un ⚡ Flash (en el cuadro del duelo o con el botón
  Ejecutar) un cartel pregunta de quién es el turno; sin nada que cobrar, no pregunta. Nunca cuesta No2. Si la habilidad tiene
  cargado a mano otro SP para turno ajeno (`turnoAjenoSp`), manda ese. Regla en `Combatiente.costoFlash`; cartel en
  `ConfirmarTurno.flash` (`comun/confirmar-turno.js`). Manual: 09-habilidades.
  **Actualización 2026-12-11 (dueño), creeps con cooldown**: un Flash **nunca cuesta No2** (ni Takle ni Sonic Boom); en su turno
  cobra solo el cooldown; en turno ajeno el cooldown sube un 50 % (mínimo +1) **y además paga el SP de la habilidad** (el que
  normalmente no se paga). Sin SP suficiente, avisa y deja seguir (queda en 0). Los creeps con SP siguen pagando el doble de SP.
  En `CreepAcciones.ejecutarHab`/`confirmarSP` (`comun/creep-acciones.js`) y `pagarFlash` (`comun/creep-duelo.js`); probado en el mapa.
- ✅ **P137 — resuelta 2026-10-01 (dueño): (1) "no vence" en los tres — la habilidad/ítem lo marca o lo desmarca (casilla "No vence" / "Sin límite"); si nunca se tocó, manda el estado (`Combatiente.efectoPermanente`). Los creeps ganan la casilla en su editor (las invocaciones ya la tenían). (2) El Excedente de vida que da una habilidad **reemplaza** al que había, en los tres (los creeps lo sumaban).** Aplicado en `comun/combatiente.js`, `ficha-habilidades.js`, `creep-acciones.js`, `ficha-personaje/js/04` y el editor de habilidades de creep de GM Tools. Revisado: ningún ítem del catálogo cambia de comportamiento. Lo que sigue es el planteo original:
  🔲 **P137. "Permanente" y el Excedente de vida en el efecto de consumo: la ficha, gm-tools e invocaciones no hacen lo mismo (2026-10-01, encontrado al mover `aplicarEfectoDeConsumo` al motor — paso 5, nivel B, área 3).** El "estado del sistema anterior" que una habilidad/ítem aplica al ejecutarse/consumirse (`efectoNombre`, `efectoTurnos`, `efectoHpTurno`, `efectoEscudo`, `efectoStacks`…) tiene dos puntos donde las tres copias difieren: (1) **¿quién decide si el estado queda permanente?** La ficha (ítems y habilidades de personaje) siempre usa el campo propio `efectoPermanente` de la habilidad/ítem (hasta puede CONTRADECIR al preset). gm-tools (habilidades de creep) no tiene ese campo en su editor: siempre usa el `permanente` del preset, sin poder pisarlo. Las invocaciones tampoco tienen el campo. (2) **Escudo de tipo Excedente de vida**: en gm-tools, si el preset es "Excedente de vida" y la habilidad da más escudo (`efectoEscudo`), se SUMA al que ya tenía puesto (`excPrevio + suma`); en la ficha y en las invocaciones, el nuevo valor REEMPLAZA al anterior. **Por decidir**: ¿se le agrega a las habilidades de creep (y a las de invocación) un campo propio de "no vence", como ya tiene la ficha? ¿El Excedente de vida se suma o se reemplaza, y vale igual para los tres? Una vez decidido, se puede terminar de unificar `aplicarEfectoDeConsumo`/`aplicarEfectoDeConsumoCreep`/el bloque equivalente de `invEjecutarHab` en `comun/ficha-habilidades.js` (o un lugar común a los tres, ya que no es solo de la ficha).

- ✅ **P138. "Mis últimas tiradas" (Moneda Re-Roll y Polilla) — 2026-10-01, resuelta: SALEN DE LA MESA** (dueño). Antes vivían solo en la memoria de la ficha abierta (se perdían al recargar y no veían lo tirado en otra ventana); para que el mapa pueda hacer las tiradas de la Botonera (paso 4, etapa 3c) cada tirada de un personaje se publica con su `ficha` y la ficha escucha las de su personaje (`comun/tiradas-propias.js`), juntadas con las de esa ventana. La marca "ya usó su moneda" se guarda en la ficha (`S.rerollUsados`, hasta 50). Cambio visible: la lista muestra también lo tirado en otra ventana o antes de recargar. Regla nueva de Firestore (campo `ficha` de `tiradas`): hasta pegarla, se comporta como antes (solo lo de esa ventana).

- ✅ **P139 — resuelta 2026-10-01 (dueño): por definición, SOLO se contraataca después de un Parry Y un Bloqueo exitosos, los
  dos.** "En el menú de duelo, si alguien siendo atacado tiene éxito en el Parry y en el Bloqueo, el siguiente paso debería
  ser una pregunta: ¿tenés posibilidad de contraatacar? Sí o no. Si acepta sí, se inicia el menú de duelo paso a paso, pero
  ahora invertido: quien defendía ataca, quien atacaba defiende." Aplicado en `comun/duelo.js`: con «bloqueado» el
  defensor (o el GM) ve «¿Contraatacás a X? Sí / No»; Sí abre el duelo nuevo al revés (como ya hacía el botón), No anota
  `contra: 'no'` (sin reglas nuevas: el campo ya estaba) y los demás ven «decidió no contraatacar». Fuera del duelo, el
  Contraataque del menú de Atacar no puede saber si se ganaron los dos: su texto lo recuerda ("solo tras ganar un Parry y un
  Bloqueo") y deja seguir (avisar, no bloquear). Lo de "¿cuántos por turno?" queda contestado por la misma definición: uno
  por cada Parry + Bloqueo ganados. Manual (Contraataque) actualizado. Lo que sigue es el planteo original:
- ~~P139. El contraataque fuera del duelo: ¿exige ganar el Parry/Bloqueo? ¿cuántos por turno? (2026-10-01, pasado acá desde el manual — `manual-usuario/notas/06-combate.md`, nota Contraataque — y `docs/pendientes.md` §104, al empezar el paso 3c-4b; la regla es del 2026-09-26).** Lo decidido: el contraataque es **regla a prueba**; lo habilita un Parry (con arma o escudo); **siempre cuesta lo de un primer ataque** (Tipo ÷ 2) y **no suma al conteo** de ataques del turno; con escudo se pega con la otra arma; las armas Tipo 6 pueden traer **PdG en contraataque** (`pdgcontra`). **Dentro del duelo ya está decidido** (P-Duelo-defensa, 2026-09-26): el botón ⚔ Contraatacar **solo aparece si el defensor gana el Bloqueo**, y abre un duelo nuevo (`contraDe`). **Abierto, para el botón Atacar → Contraataque suelto** (fuera del duelo): hoy es libre, la mesa lo usa cuando corresponde. (1) ¿Exige haber **ganado** el Parry y/o el Bloqueo, como en el duelo, o basta con haber parado? (2) ¿Se puede contraatacar **más de una vez por turno** (uno por cada Parry)? Hoy nada lo limita salvo los No2. Al mudar Atacar al mapa (3c-4b) se conserva tal cual está.~~

- ✅ **P140 — resuelta 2026-10-01 (dueño): las dos propuestas.** (1) Primero la prueba el GM en una sesión real (con 🎮 el control de un personaje); después la prende el jugador que quiera: el interruptor ⚗ ya lo ve cualquiera de la partida (opt-in, por navegador). (2) Editar carga la ficha escondida recién cuando se toca (abrir la Botonera nueva ya no la precarga). Lo que sigue es el planteo original:
- ~~**P140. La Botonera nueva del mapa: ¿cómo se prueba con jugadores y qué hace "Editar"? (2026-10-01, al terminar la etapa 3c del paso 4 — `docs/plan-paso4-etapa3.md`).** La Botonera que dibuja el mapa ya hace todos los botones sin la ficha escondida, pero hoy solo la ve el GM con el interruptor ⚗. Antes de que sea la de todos (3d) hay que decidir: (1) **cómo se prueba en una partida de verdad**: que el GM la use un rato con 🎮 el control de un personaje en una sesión real, o abrir ⚗ a los jugadores (cada uno la prende en su navegador, opt-in). (2) **Qué hace "Editar"** desde el Ver de la Botonera cuando la ficha ya no se cargue escondida para abrirla: abrir la ficha en otra pestaña (simple) o mudar los editores al mapa (grande). Propuesta: (1) primero el GM en una sesión real, después ⚗ para los jugadores que quieran; (2) abrir la ficha escondida solo cuando se toca Editar (como hoy, sin precargarla).~~

- ✅ **P141 — resuelta 2026-10-01 (dueño): (1) creeps primero; (2) el mismo interruptor ⚗; (3) P137, esperar.** Lo que sigue es el planteo original:
- ~~**P141. Etapa 4 del paso 4 (Acciones de los creeps y Botonera de las invocaciones en el mapa): orden e interruptor (2026-10-01, `docs/plan-paso4-etapa4.md`).** (1) ¿Creeps primero o invocaciones primero? *Recomendado: creeps* (es lo que el GM usa en cada combate; después las invocaciones reusan sus reglas). (2) ¿El mismo interruptor ⚗ "Botonera nueva" para las Acciones nuevas de los creeps? *Recomendado: sí, uno solo*. (3) P137 (diferencias entre ficha, GM Tools e invocaciones) hace falta decidirla antes de las invocaciones, no antes de los creeps. Mientras no se conteste, se avanza con lo recomendado (la 4a, las reglas de los creeps en `comun/creep-calculo.js`, ya está hecha y sirve para cualquier orden).~~

- ✅ **P142 — resuelta 2026-10-02 (dueño): la Armadura mágica reduce el daño tóxico** (en el duelo ya pasaba; ahora también en las zonas de habilidad). Planteo original:
- ~~**P142. El daño «Tóxico»: ¿qué lo frena? (2026-10-02, al sumar el tipo Tóxico para Pedos Tóxicos).** El dueño dijo que el daño tóxico
  «a fines prácticos no es igual al arcano». Por ahora Tóxico es un tipo más del paso «Daño» (etiqueta propia: "4 de daño tóxico") y,
  como los mágicos, arranca con «Ignora la Defensa» tildado (un gas pasa la armadura; se puede destildar). Abierto: en un duelo, el daño
  de habilidad que ignora la Defensa se reduce con la **Armadura mágica** del objetivo — ¿también el tóxico, o lo frena otra cosa
  (Inmunidad a veneno, Constitución…)? En las zonas persistentes hoy no resta Armadura mágica (ningún tipo).~~

- **P143. Zonas persistentes de habilidad (Pedos Tóxicos): ¿la fuerza de la nube se decide al lanzarla o en cada exposición? Y las **Actualización (dueño, 2026-10-05):** el daño tóxico (el que se respira, y los venenos) **se resiste con Res.Esp**, la que da la Constitución; no es exactamente mágico pero no contempla armadura. **Y no lo frena la Armadura mágica** (dueño, mismo día): solo la Res. tóxico (`Combatiente.frenaArmaduraMagica`).
  peculiaridades del daño tóxico (2026-10-02, abierta a pedido del dueño para que la discutan Enro y Seba — también va en la pestaña
  💬 Preguntas de las Herramientas de diseño).** (1) a) **Al lanzarla**: una tirada al crear la zona, el mismo número para todos los que
  entren durante sus turnos; b) **en cada exposición**: la habilidad no falla (la nube aparece siempre) y cada vez que afecta a alguien (al
  entrar o en cada Mantenimiento) se tira de nuevo el stat de quien la lanzó (con el valor que tenía al lanzarla) contra la resistencia de
  ese alguien. **Mientras se decide, quedó armado como (b)** (2026-10-02). ¿Vale igual para todas las zonas de habilidad o depende de cada
  una? (2) Daño tóxico: hoy va directo a la vida por defecto (se puede destildar) y lo reduce la Armadura mágica (P142). ¿La Inmunidad a
  veneno lo anula? ¿Algo más lo frena (Constitución, una máscara…)? ¿Otra peculiaridad frente al arcano (acumular, dejar Veneno…)?
  **Planteo del dueño (2026-10-02):** el tóxico ya trae de por sí una resistencia propia — quien lo recibe tira **Res.Esp** contra el
  daño —, y el daño arcano esa resistencia no la tiene. Entonces no es daño físico (que frena la Defensa) ni arcano (que va directo,
  solo con la Armadura mágica): es un **lugar intermedio**. ¿Lo consolidamos como **regla del tipo tóxico** (todo daño tóxico se resiste
  con Res.Esp) o es una **peculiaridad de esta skill puntual** (Pedos Tóxicos)?

- ✅ **P144. La Armadura mágica: ¿un stat más o un bono excepcional?** **Decidida (dueño, 2026-10-12: «esto ya lo definimos, existe la armadura especial»): es un stat, la **Defensa especial** (`armadmg`, «Def. especial»), que se resta al daño especial como la Defensa al físico.** Lo de abajo queda como historia.
  ~~ (2026-10-02, abierta a pedido del dueño para que la discutan Enro y
  Seba — también va en la pestaña 💬 Preguntas de las Herramientas de diseño).** Hoy existe como stat (`armadmg`, paso 7 de las reglas de
  casteo, 2026-09-27): arranca en 0, no sale de ningún atributo, la dan ítems (por criterio, Raros o mejores) y se resta al daño mágico
  que ignora la Defensa (en el duelo, en las zonas de habilidad y al tóxico, P142). Planteo: ¿debería ser un **stat** como los demás (que
  aparece en la ficha, sube con pasivas, etc.) o un **bono particular y excepcional**, que se mantenga en valores bajos y solo lo
  otorguen algunos equipos, efectos, habilidades o consumibles, y cuyo único trabajo sea reducir el daño mágico? ¿Qué topes o valores
  típicos? ¿Debería reducir todo daño mágico o solo algunos tipos?~~

- **P145. Percepción aumentada: "algo está fuera de lugar" (2026-10-02, pedido del dueño; reemplaza el aviso actual).** **Respondido el mismo día:** (a) la trampa tiene su dificultad para detectarla — de fábrica o armada a mano, un número (común 8: espacio de diseño, trampas de buena o mala calidad); colocada por una habilidad, la Destreza (física) o el Efecto especial (mágica) de quien la coloca; (b) en sigilo, Percepción contra Destreza; (c) descubierta, la ve todo el equipo; (d) la tirada nunca dice para qué es. **Trampas y sigilo: hechos (2026-10-02; el sigilo lo resuelve la pantalla del GM — empate: sigue escondido).** Lo decidido:
  con la pasiva, (1) **trampas**: al quedar al lado de una trampa oculta de un rival, el movimiento se corta **sin revelar nada ni decir
  "trampa"** — solo «Algo está fuera de lugar… tirá Percepción»; si gana contra la dificultad de la trampa, recién ahí la ve; si pierde,
  sigue moviéndose libre: pisarla la detona, y pasar por **otro** casillero al lado vuelve a cortar y pedir tirada. (2) **Sigilo**: la zona
  de alerta de quien camina cuenta **en cada paso** (sin la pasiva sigue como P105: solo donde termina); si alguien en sigilo queda en ella,
  mismo corte y misma tirada; si gana, lo descubre (pierde el sigilo). Abierto: (a) ¿de dónde sale la **dificultad para detectar una
  trampa** (campo nuevo del asistente con un valor por defecto, algo de quien la puso, o un número fijo)? (b) en sigilo, ¿Percepción
  **contra qué** (una tirada de Destreza del que se esconde —cerca de P3— o un número fijo)? (c) al descubrir una trampa, ¿la ve solo
  quien la descubrió o todo su bando? (d) la tirada sale en la Mesa como una Percepción cualquiera, sin decir para qué (propuesta).

- ✅ **P146 — resuelta 2026-10-02 (dueño): cartelito al centro para quien resuelve; para los demás, flotando en la esquina de arriba a la derecha del mapa, contando lo que pasa sin interrumpir; eventos: percepción, zonas, trampas disparadas y sigilo roto; se cuenta solo lo que ya es público (el daño, no la vida que le queda a un creep; el nombre de una trampa descubierta). Hecho: `vtt-hexgrid/js/16-momentos.js`.** Planteo original:
- ~~**P146. Que los eventos tengan "su momento" para toda la mesa (2026-10-02, pedido del dueño: "no quiero que las cosas queden
  simplemente comunicadas en el log… pasa como silbando bajito").** Hoy solo el duelo se abre en todas las pantallas; la percepción
  («algo está fuera de lugar»), las zonas (resistir, daño, el d20 de Pedos Tóxicos), las trampas disparadas y el sigilo roto quedan en
  un cartelito de una sola pantalla + una línea en la Mesa. Propuesta: una **escena común** — una tarjeta grande en todas las pantallas
  que encadena el momento (texto → dados 3D → resultado) y se va sola; los botones de tirar, solo en la pantalla de quien tira. Abierto:
  (1) qué eventos la tienen (propuesta: percepción, zonas, trampas, sigilo roto); (2) cuánto se cuenta (sin la vida de los creeps; un
  oculto sin descubrir es "alguien"; ¿el nombre de la trampa?); (3) ¿tapa el centro del mapa unos segundos o va arriba sin tapar?~~
- ✅ **P147 — resuelta 2026-10-02 (dueño): el DDE inicial de un personaje nuevo es 300 doblones del espacio, salvo que el GM fije otro para su
  partida** («⚙ Partida» en la página de inicio; `campanas/<id>/ajustes/partida`). El acompañante del asistente de personaje nuevo sugiere los
  atributos con los repartos de los roles de creeps (siempre como orientación). Hecho: `comun/asistente-personaje.js`.
- ✅ **P148 — resuelta 2026-10-02 (dueño): las trampas hacen solas todo lo que se pueda (daño, estado y la tirada para evitarla), siempre
  anunciándolo: al afectado con **el Aviso** (cartel al centro de su pantalla) y al resto con **la Crónica** (las tarjetas de arriba a la
  derecha del mapa, siempre iguales). Duración de los estados de trampa: **3 turnos como regla general; Stun 1** (sugerencias aceptadas:
  Sentado y Sangrado no vencen solos —se paran / los curan—; el Veneno dura sus stacks).** Hecho: `vtt-hexgrid/js/08` (`trampaAplicarEfectos`),
  `comun/trampas-base.js` (`FICHA_TRAMPAS`) y las 72 trampas consumibles del catálogo. Quedan a mano (dicho en cada texto, «(a mano)»):
  liberarse de Inmovilizado / Arena, pararse con No2, la confusión, el silencio de SP, drenar SP, −2 a todas las tiradas, ver aliados como
  enemigos y el teletransporte del portal.

- 🔲 **P150. El daño de un ataque sin arma** (2026-10-03, apareció probando un duelo: juan atacó sin arma y el duelo quedó «Tirando…» porque no
  había daño definido). **Provisorio:** 1 dado del Tipo sin arma (P22: 4) + Dmg = `1d4 + Dmg` (`FichaCombate.danoSinArmaTxt`), en el duelo y en el
  botón Daño de la Botonera. ¿Así, o los puños pegan distinto (sin Dmg, mitad, un efecto propio)? *(código)*
  **Desde el 2026-10-22 (D4, paso 5 de `docs/plan-inventario-creeps.md`)** el mismo `1d4 + Dmg` vale también para un creep o una invocación
  sin nada en la mano. Sigue abierta la pregunta de si los puños pegan distinto.

- ✅ **P151. Qué ve de un duelo ajeno quien lo minimizó** — **Decidido (dueño, 2026-10-03): (c), las dos.** Hecho: el botón dice el
  último paso ya revelado y el mapa arma una tarjeta por duelo en la Crónica con un renglón por paso (`Duelo.pasosDe`, hook `paso` de
  `Duelo.escuchar`, `dueloPasoCronica` en `vtt-hexgrid/js/16`); cada paso espera a los dados. Probado en vivo con dos cuentas. (2026-10-03, probado en vivo: GM con el control de juan contra un creep, mirado
  desde la cuenta de un jugador). Hoy el cuadro se le abre solo a todos con el paso a paso; minimizado queda el chip «⚔ Ver duelo: A → B»
  **sin cambiar de texto** hasta que el duelo termina (ahí desaparece), y los pasos solo llegan como tiradas sueltas en la Mesa (PdG,
  Evasión, Daño) más el resumen al final. **Nada va a la Crónica ni al Aviso.** Propuesta: (a) el chip dice en qué va («PdG 6 contra
  Evasión 4 → pegó», «Daño 4 → 0»); (b) cada momento clave (pegó/falló, crítico, daño aplicado, fin) como tarjeta de la Crónica para
  quien lo tiene minimizado; (c) las dos. *(código)*

- 🔲 **P152. ¿El precio de un arma tiene que contar la velocidad (el costo en Nitros)?** (2026-10-03, pregunta del dueño durante el rework del
  Tipo 10). Hoy `precio_libre` cuenta el daño de los dados por golpe, no por Nitro: una daga 1d4 (2 No2) y un martillo 1d10 (5 No2) se valoran por
  lo que pegan en un golpe. El Tipo sí cuenta en el daño fijo / Dmg (valen más en Tipos bajos), en el crítico y en el daño amplificado (un dado más
  del Tipo: un d10 amplificado vale 5,5 y un d4, 2,5). Lo que lo compensa hoy: la Defensa se resta en cada golpe (golpes chicos rinden poco contra
  armadura) y el techo de cada calidad es el mismo para todos los Tipos. **Decisión provisoria del dueño: seguir así; lo vuelve a evaluar con
  más tiempo.** *(diseño, `herramientas/calculadora_armas.py`)*

- 🔲 **P153. ¿El fuego amigo en área vale también para las habilidades?** (2026-10-03). El dueño fijó como regla general que **lo que es de área
  tiene fuego amigo** (salvo lo que salta de enemigo en enemigo, como el rayo en cadena, que no es de área). Ya se aplica a las **trampas**. Hoy,
  en cambio, un **hechizo de área** y la **onda** alrededor de quien la usa eligen solo rivales (`dueloElegirAreaMapa`, js/13), y una **zona
  persistente** deja elegir si afecta a los aliados (`zonaAmiga`). ¿Pasan todas a pegarle también a los aliados? *(diseño + código)*
  **Para debatir con el grupo** (dueño, 2026-10-03): publicada en 🛠 Herramientas de diseño → 💬 Preguntas.
- 🔲 **P154. ¿El sobrepeso baja la Iniciativa?** (2026-10-04, del rework de la defensa). Idea: que llevar de más (armaduras pesadas) cueste
  Iniciativa, como contrapeso natural de mucha Defensa. Al dueño le parece que «puede ser exactamente la solución que estábamos buscando»;
  **lo va a consultar con sus colegas**. Por ahora las penalidades de sobrepeso quedan como están. *(diseño, para el grupo)* **Publicada en 🛠 Herramientas de diseño → 💬 Preguntas (2026-10-04).**

### P155 — Confusión: cómo se automatiza (2026-10-04) ✅ decidida y hecha el mismo día (ver `rework-trampas.md`)
**Contexto:** la Niebla de confusión deja Confusión. El dueño: la tirada tiene que ser **antes** de moverse o de cualquier acción (si no, el
jugador gasta los No2 moviéndose y saca provecho): al confirmar la ruta o la acción, antes de que pase, aparece el Anuncio «Estás confundido:
tirá antes» con qué significa cada resultado y el botón; según lo que salga se resuelve. El objetivo al azar se elige entre los tokens visibles.
**Propuesta (2026-10-04, esperando OK):** 1d4 — 1 el GM elige (destino u objetivo, en el mapa, como el Portal); 2 pierde la acción (se cobra
igual, para que no se pueda reintentar); 3 al azar (ataque/habilidad: a cada candidato visible a su alcance se le pone un número en el mapa y se
tira el dado estándar más chico que alcance, repitiendo lo que se pase; movimiento: 1d6 para la dirección, los mismos pasos); 4 normal.


- 🔲 **P156. Lanzamiento: tirar un consumible o colocar una trampa a distancia** (2026-10-04, del rework del cinturón). ¿Cómo se tira un frasco o una bomba, o se coloca una trampa lejos (alcance, puntería, qué pasa si falla)? Hasta definirlo queda en pausa la mecánica de cinturón «Brazo de lanzador» (+N casilleros al tirar o colocar algo). También anotada en las Preguntas de las Herramientas de diseño.

- ✅ **P157. Pasar objetos entre jugadores y el baúl del grupo** (2026-10-05, dueño: «que uno pueda abrir la mochila, o la tarjeta del ítem, y decir ofrecerlo a otro jugador o moverlo al baúl del inventario compartido»). **Decidido y hecho (2026-10-05, `comun/intercambio.js`)**, reemplaza a la «mesa común»: (1) **fuera de combate se ofrece a cualquiera** («los jugadores determinan cuándo sí y cuándo no»): 🤝 Dar en cada ítem de la mochila y el cinturón (ficha y ventana 🛡 Equipo del mapa) y 🤝 Pasar (oro y despojos); (2) **el ítem queda reservado hasta que el otro acepta** (ocupa lugar y no se usa, equipa ni vende; se puede cancelar); el oro y los despojos se apartan al ofrecerlos; al aceptar, línea en la Mesa; si rechaza, vuelve; (3) **el baúl reemplaza a la mesa común**, **no se usa en combate** y **se abre solo desde una tienda abierta** (dueño: «como el cajero del centro Pokémon»); (4) **lugar limitado, mejorable**: **10 ranuras por integrante del grupo** (cada personaje de la partida; el oro y los despojos no ocupan); (5) **registro de movimientos** (quién guardó y quién sacó cada cosa, `baulLog`) y línea en la Mesa; (6) lo que había en la mesa común vuelve solo a quien lo ofreció. (7) **en combate** (hecho el mismo día): solo ítems y solo a un aliado al lado (el mapa mira los tokens a 1 casillero); 1 No2 desde el cinturón (0 con **Pasamanos**), 2 desde la mochila, se paga al ofrecer (si lo rechaza, los No2 no vuelven); lo que llega va al cinturón si entra; **Alforja compartida**: el aliado al lado saca él mismo un consumible de tu mochila por 1 No2 (paquete `pedido`, lo entrega sola la pantalla del dueño). **Falta**: los baúles móviles (a futuro, por quest: en `pendientes.md`). Reglas de Firestore nuevas (`paquetes`, `baul`, `baulLog`).
- ✅ **P158. ¿Cuántas ranuras de mochila ocupa un arma o una pieza de equipo?** (2026-10-05, encontrado probando el baúl: 541 ítems del catálogo tenían `ranuras: 0` y 9 piezas viejas usaban el número como «ranuras de cinturón que da»). **Decidido (dueño, 2026-10-05): «todo elemento debe cobrar al menos 1 slot en la mochila, por ahora, salvo que diga lo contrario (objetos stackeables)».** Hecho: el catálogo entero en 1 (550 ítems corregidos; los cinturones viejos ya daban sus ranuras con `capcinturon`); `FichaEquipo.ranuras` cobra mínimo 1 (también a las copias que ya están en las mochilas) salvo `sinRanura: true`; una pila de algo apilable (consumibles, trofeos iguales) ocupa 1 por pila; el asistente de ítems no deja poner 0. Una mochila que con esto quede pasada no pierde nada: solo no entra nada más hasta hacer lugar.
- 🔲 **P159. ¿Cuánto tiene que pegar un mago contra un guerrero?** (2026-10-05, salió de la calculadora de armas especiales). Con las varitas Comunes
  (1, 2, 3 No2 por uso + el SP de su efecto), un mago con Especial 6 hace en un combate de 4 turnos unas **2 a 3 veces** el daño por turno de un guerrero
  con un arma física Común; y la habilidad **Chispazo** (1d6 directo, 1 No2 + 1 SP, sin incremento ni límite por turno) rinde todavía más por SP. A
  favor del mago: menos vida y menos defensa, y gasta su SP (que no usa en otras habilidades). Pregunta para cuando se trabajen las clases: ¿está bien
  esa diferencia?, ¿Chispazo necesita un freno (costo que sube, una vez por turno)? La herramienta para medirlo: `herramientas/calculadora_especiales.py`.
- ✅ **P160. ¿Un arma especial se puede usar como ataque de oportunidad o contraataque?** (2026-10-05). **Decidida por el dueño el mismo día: no** —
  «no es dentro de sus opciones; que cada botón tenga su recorrido propio». El «✨ Atacar» de una varita va directo a sus reglas, sin el cartel «¿Qué ataque es?».
  Pregunta original: Desde que las armas especiales se
  usan desde Atacar (dueño: «se tratan como un ataque»), el cartel «¿Qué ataque es?» solo ofrece el **ataque normal** con sus reglas (1 No2 + 1 por
  uso + su SP). ¿Una varita puede ir de oportunidad (cuando un rival sale de tu alcance) o de contraataque (tras ganar Parry y Bloqueo)? ¿Con qué
  costo, y solo las que apuntan a un rival? Mientras tanto, no aparecen (la mesa lo puede hacer a mano).
- ✅ **P161. Turno continuo: ¿opción completa o intermedia?** (2026-10-06). **Decidida por el dueño el mismo día: el turno completo**, para
  probarlo (en Herramientas de diseño quedó como comunicado, no como pregunta). Con el orden de turnos del mapa, cada uno tiene su reloj: **al
  empezar su turno** recarga No2 y SP, bajan sus cooldowns (y la espera de sus varitas), corren las pasivas que curan y la cuenta de muerte, y
  **se dispara** lo que se dispara (veneno, sangrado, regeneración, el escudo); **al terminarlo** baja el contador de sus estados. **Lo que se
  dispara pega también apenas te lo ponen** (dueño: «aunque te apliquen un antídoto, por lo menos una vez va a haber tenido efecto»): cada
  estado pega una vez por vuelta, así uno de N turnos pega N veces. **El ⟳ Mantenimiento sigue** fuera de combate y para quien no está en el
  orden; con orden de turnos lo pasa solo el **cambio de ronda** (la línea de la lista de turnos: formas que vencen, zonas, fuego, trampas) y a
  quien tuvo turno propio no le toca nada. **Las rondas se siguen contando.** Una **invocación nueva** entra al final del orden con **Mareo de
  invocación** (su primer turno no hace nada). Cada pase de turno se cuenta en la Crónica y en la Mesa. Después: revisar Pajaritos, Stun y los
  estados fuertes por 1 turno (`pendientes.md` §6) y pensar la herramienta de «pasa el tiempo» (fuera de combate).
- ✅ **P162. Un estado que te ponen durante tu propio turno, ¿cuenta ese fin de turno?** (2026-10-06). **Decidida por el dueño el mismo día: sí**
  (lo de 1 turno que cae en tu turno dura el resto de ese turno; se valora barato al diseñarlo, y la Barrera pasó a 2 turnos) — la regla limpia y pareja: el contador baja al terminar el turno del afectado, aunque se lo hayan puesto en ese mismo turno (un
  Stun de 1 turno puesto en tu turno se va al terminarlo; el veneno igual ya pegó al aplicarse). Consecuencia de diseño: lo que se activa en
  tu propio turno (sobre todo las **trampas**: Pajaritos, Stun) nunca dura menos de 2 turnos. La alternativa: que empiece a contar en el
  próximo (la marca `pasoTurno` de cada estado ya lo permitiría).
- **P163. Defensas en No2 negativos** (2026-10-06, idea del dueño, a probar). Las defensas que cuestan No2 (Parry, la Evasión que paga el
  sobrepeso, el dodge roll) se pueden hacer sin No2: quedás en negativo y la deuda se descuenta en tu próxima recarga. Solo las defensas; lo demás
  sigue sin pasar de 0. Se avisa muy claro: a quien la hace, un cartel (como el Aviso); a los demás, la Crónica. Las acciones fuera de turno
  también van a la Crónica. A revisar después de probarlo en mesa.
  **No aplica al ataque de oportunidad ni al contraataque** (dueño, 2026-10-06): son ataques, siguen sin bajar de 0 (sin No2 avisan y gastan lo
  que haya, con la línea roja, como siempre).
  Subida a 🛠 Herramientas de diseño → Preguntas (2026-10-06) como decisión ya establecida, **sujeta a la aprobación del grupo**.
  **Ajuste del dueño (2026-10-23):** «se puede siempre y cuando no tengas ya nitros negativos. Una vez que ya estás en nitros negativos, no podés
  seguir gastando nitros para acciones defensivas». Defensivas: Parry, dodge roll, la Evasión que paga el sobrepeso, ayudar a zafar a alguien.
  Hecho: `Combatiente.defensaSinNo2` (Parry de personajes, invocaciones y creeps; la Evasión pagando; el dodge roll del mapa; la ayuda para
  zafar; en el duelo la opción queda apagada con el motivo).
  **Cambio del dueño (2026-11-01):** «Vamos a dejarlo para acciones ofensivas tipo ataque de oportunidad también. Pero ahora sí la restricción es
  siempre que tengas 0 nitros o más. Si ya tenés nitros negativos, ahí no podés hacer ninguna acción que te siga restando.» Hecho: el ataque de
  oportunidad y el contraataque van a negativo como una defensa (sin preguntar); ya en negativo, nada que cueste No2 (tampoco el «¿Hacerlo igual?»
  de ninguna acción ni pasar un ítem). Ver `comun/CLAUDE.md`, «💸 No2 negativos».
- ✅ **P164. Reflejos de mangosta: ¿tirada contra la trampa?** (2026-10-06, idea del dueño revisando los pies). Hoy: al pisar una trampa, con la
  chance de Reflejos (las Sandalias de mangosta, siempre) se ofrece un dodge roll (salir a 1–2 casilleros pagando el movimiento). El dueño
  propone que active un anuncio/duelo: la dificultad de la trampa contra tu Evasión (o el dodge). **Propuesta**: con Reflejos, el Anuncio
  pide «Tirar Evasión contra N» (N = la dificultad de evitarla de la trampa si tiene; si no, su dificultad de detección, 8 la común);
  si llega, el dodge roll de siempre (elegís la casilla, pagás el movimiento); si no, la trampa se dispara. Falta decidir: ¿qué número
  es N?, ¿la tirada reemplaza a la chance o se suma (primero la chance, después la tirada)?
  **Dueño (2026-10-06)**: el dodge roll no tiene que ser garantía de zafar — tiene que haber una tirada; definirla juntos.
  **Decidido y hecho (dueño, 2026-10-06)**: se juega ANTES de que la trampa se dispare. «Pisaste una trampa» (sin decir cuál: es una apuesta,
  no sabés el efecto ni el área) → la chance de Reflejos → **Evasión contra la dificultad de la trampa** (siempre la suya, la de detectarla; 8
  la común) → si llega, dodge roll en la dirección y distancia que elijas (hasta 2, pagando el movimiento) → se dispara la trampa: si quedaste
  fuera de su área, zafaste; si seguís adentro, se aplica. Las trampas no tienen tirada de evasión propia (la «salvación» es resistir efectos).
- ✅ **P165. Titilando: ¿hasta cuándo?** (2026-10-06, hecho a pedido del dueño; **confirmado por el dueño el mismo día**: sí, revivido en su propio turno se le va al terminar ese turno). Quien vuelve de estar caído titila y es invulnerable hasta
  que **empieza** su próximo turno. Dos casos a confirmar en mesa: (1) si lo reviven **en su propio turno** (un Ankh que salta por el
  veneno al empezar), se le va al terminar ese mismo turno (el contador baja al terminar el turno, P162); (2) sin orden de turnos, dura
  hasta el próximo ⟳ Mantenimiento. Cualquier estado invulnerable (Invulnerable, Titilando) hace titilar el token.
  **Solo lo ponen los efectos que reviven** (dueño, 2026-10-06): ✚ Revivir y el Ankh. Una poción o una cura normal no revive a un inconsciente.
- ✅ **P166. Una cura no levanta a un caído** (dueño, 2026-10-06): con la vida en 0, una poción, la cura de una habilidad o la regeneración
  del turno no suben la vida (el daño sí sigue entrando). Para levantarlo hace falta un efecto que diga «revivir» (✚ Revivir, Ankh), que
  además lo deja Titilando. Salida a mano: el círculo de vida del token avisa y deja cambiarla igual (lo decide la mesa).
- ⬜ **P167. ¿Cuánto cura una poción?** (dueño, 2026-10-06: «dejalo planteado como pregunta»; también en Herramientas de diseño → Preguntas).
  Los valores vienen de la escala vieja: Poción de HP (Común, $25) cura 25; la grande, 3 cargas de 25 (Raro, $80); la mayor, 100 (Raro, $100);
  la mayor grande, 3 × 100 (Excepcional). Hoy la vida de un personaje liviano ronda 25–35: una poción Común lo llena casi entero y la mayor
  sobra de lejos. Opciones: (a) números más chicos (Común 8–10, Buena 15, Rara 25…); (b) un porcentaje de la vida máxima, como la Poción de
  SP (Común 30 %, Buena 50 %, Rara 100 %); (c) dados (2d6, 4d6…), que suman azar. Se suma la Mano de boticario (+N por poción).
  **Propuesta de Claude (2026-10-08, el dueño la revisa en la compu):** número fijo (no %), cada calidad ≈ el doble; Común $1 por punto. Sifón 10 ($10) ·
  Poción de HP 20 ($20) · grande, Buena, 3 × 20 ($70) · mayor, Rara, 45 ($110) · mayor grande, Excepcional, 3 × 45 ($350). Nivel 1: 25–40 de vida (Con × 5); +5 por nivel.
- 🔶 **P168. ¿Qué hace «Buena calidad» en una varita?** (2026-10-07, repaso de las armas especiales de Buena: ver «Armas especiales de Buena
  calidad» en `docs/rework-armas.md`). El SP sube con la fuerza del tiro, así que «lo mismo, más grande» rinde igual o menos por turno que la
  Común. Opciones: (a) la escala de SP corre un escalón en Buena (más efecto por el mismo SP); (b) la escala igual y Buena trae formas y
  efectos nuevos; (c) las dos (propuesta de Claude).
  **Dueño (2026-10-07): (c), «probemos por acá»** (a probar).
- ✅ **P169. El daño mágico que suma Ef.Esp escala con el nivel** (dueño, 2026-10-07, mirando los báculos de Buena). El Ef.Esp de quien
  ataca sube con el nivel, pero la Res.Esp y la Evasión de quien recibe no suben igual: un báculo que suma el Ef.Esp (o la mitad) se vuelve
  cada vez más fuerte. Lo mismo vale para lo físico invocado (púa, canto rodado, granizo), aunque ahí frena la Defensa. Opciones en
  `docs/rework-armas.md` (Armas especiales de Buena calidad).
  **Dueño (2026-10-07):** el tope por calidad «terminaría siendo lo mismo que ponerle +3, +5, que sea un daño fijo». Claude: casi —para un
  mago, sí—; la diferencia está en quien tiene poco Especial (un guerrero con un báculo suma menos), que es justo el freno del tanque con el
  báculo de sangre. Dicho de otra forma: «+3 fijo, pero nunca más que tu Ef.Esp». A decidir: eso o el fijo a secas.
  **Dueño (2026-10-07, segunda vuelta):** como el Especial da el SP y todos usan SP, casi nadie va a tener Ef.Esp bajo: el tope es, en la
  práctica, un fijo («+3 fijo, nunca más que tu Ef.Esp: me parece bien, pero terminemos de pensar el dilema»). **La clave: qué salvación y qué
  defensa tiene el daño mágico frente al físico** («es clave en el sistema de juego»). Hoy: lo físico se frena con Evasión, Parry o Bloqueo para
  no recibirlo y con la Defensa (todo el equipo, sube con la calidad) para bajarlo; lo mágico solo con Evasión (o Res.Esp en los que no se
  esquivan; dodge roll en las áreas) y casi nada para bajarlo (Armadura mágica solo desde Raro; Res. elemental chica y de tema). Propuesta de
  Claude: el daño lo marca el arma (fijo por calidad, con tope en tu Ef.Esp) y la defensa la marca el equipo (Armadura mágica escasa desde
  Buena); opciones en `docs/rework-armas.md`.
  **Provisorio (dueño, 2026-10-07):** hasta resolverlo con el grupo, ninguna arma especial suma el Ef.Esp: daño fijo (dados o neto).
  **✅ Resuelta (dueño con el grupo, 2026-10-07): existe la Defensa especial.** Hay Defensa física y **Defensa especial**; la especial se
  equipa como cualquier otra (todo el catálogo defensivo hay que revisarlo para sumarla). Algunos efectos especiales llevan el tag **True
  Damage**: ignoran la Defensa especial — para los proyectiles chicos. **Todo daño que sume el Ef.Esp del personaje sí choca con la Defensa
  especial.** Con esto vuelve el Ef.Esp al daño (como la Fuerza contra la Defensa). Plan y preguntas: `docs/rework-armas.md`
  («Defensa especial»).
  **Corrección (dueño, 2026-10-07):** **True Damage** = ignora toda defensa (física, especial, cualquier armadura), muy controlado. **Daño
  directo** = daño especial que ignora la Defensa especial, para los proyectiles chicos («como un crítico que ignora armadura, sin
  multiplicador»). El Ef.Esp siempre choca con la Defensa especial.
- ✅ **P170. Dos Vida extra (ex Escudo especial / Excedente de vida) a la vez** (dueño, 2026-10-07): **se suman**, cada una aparte con su
  duración (antes la nueva reemplazaba a la anterior, P137). Un drenaje solo agrega lo que falta para su tope. La Vida extra es neta: solo se
  renueva la que el efecto marca con `recarga`.
- ✅ **P171. Equipo que se repara solo (la piel de troll)** (nota del dueño, 2026-10-07, mirando el Chaleco de piel de troll del torso Común:
  «se cierra sola cuando se raja»). Le encanta como diseño. Falta definir **en qué contexto y con qué frecuencia** se repara (durabilidad y/o
  Armadura rota): si se regenerara cada turno, anularía por completo el Rompe armadura. **Dueño (2026-10-08): 1 punto al terminar cada combate**
  (por turno sería casi indestructible: rara vez baja más de 1 por turno). Hecho: `autoRepara` en el ítem (el Chaleco de piel de troll, 1); lo aplica el
  mapa al salir del modo combate (js/25). Más adelante, ver un pulso intermedio entre «por turno» y «por combate».
- ✅ **P172. La duración de una zona cuenta los turnos de quien la tiró** (dueño, 2026-10-07, con el fuego que deja la Bola de fuego): hoy una
  zona vence por Mantenimientos (la ronda). Propuesta: con orden de turnos, una zona de N turnos se va al empezar el N-ésimo turno siguiente de
  quien la tiró (así el fuego de 1 turno quema a todos los que actúan antes de que el mago vuelva a jugar); sin orden de turnos, como hoy.
  **Hecho (2026-10-07, «sigamos»):** con orden de turnos, al empezar el turno de alguien sus zonas pierden un turno y con 0 se van (js/07
  `zonasDelQueLaTiro`, desde ▶ Siguiente); el vencimiento por Mantenimiento queda una ronda más tarde, de respaldo. Sin orden de turnos, como antes.
  **Ampliado (dueño, 2026-10-07: «siempre los turnos contando al caster»):** también las trampas que coloca alguien y la zona que dejan al
  dispararse (la trampa guarda quién la puso; mientras esa persona esté en el orden de turnos, no las vence el Mantenimiento).
- 🔲 **P173. Grupos de buffs y debuffs** (dueño, 2026-10-07, con el Maleficio de Buena): «tener un crit plus cada turno me sigue pareciendo
  mucho; dejémoslo para cuando tenga desarrollados los grupos de buffs y debuffs». El dueño va a desarrollar los grupos (qué buffs y debuffs se
  apilan entre sí y cuáles no, por familia). Mientras tanto, la **Varita del maleficio** (−1 a la Res. crítico de un tipo a elección, 2 turnos,
  no acumulable) queda en espera, fuera de la primera tanda de Buena.
- ✅ **P174. El rango lo da la Destreza, siempre** (dueño, 2026-10-07): «no existe el rango mágico por Especial». **Hecho:** se fue el Rango de
  casteo (`rangocasteo`) de la ficha, los creeps, las invocaciones y el mapa (el botón 🔮 y la tecla T); las varitas, los báculos y las
  habilidades usan el **Rango** (`rng`, de la Destreza): `Combatiente.alcanceHab` (una habilidad vieja con alcance «casteo» usa el Rango). Lo
  que daba +Rango de casteo: **los consumibles se eliminaron** (pergaminos y pociones de Extensión del Conjuro) y **los equipables pasan a
  +Rango** (9 piezas Raras o mejores, archivadas, y sus copias en el equipo de los creeps; la pasiva Largo alcance arcano, +1 Rango). Una copia
  vieja con «+Rango de casteo» en un inventario suma al Rango.


- ✅ **P175. Varita del vendaval: el empuje ahora se resiste (Res.Esp) — ¿qué le damos a cambio?** (dueño, 2026-10-08). Ya quedó: PdG.Esp contra
  Res.Esp para el empuje; despejar niebla y fuego no se resiste y solo saca las casillas que toca. Opciones: bajarle el precio (80 → 65), sumarle daño
  directo (1d4 arcano) o un % de Escarcha (se pisa con la Ráfaga helada, que es la de hielo). Propuesta: precio 65 y sin daño (es una de utilidad). **Decidido (dueño, 2026-10-08): 65 DDE, sin daño, y tiene fuego amigo** (empuja también a los aliados del cono). Hecho.
- ✅ **P176. Varita inestable: afinar el riesgo** (dueño, 2026-10-08, «cómo era antes, afinemos»). Antes (Buena): 2d6 y, si salía algún 1, 2d4 a vos
  (≈30 % de las veces, ≈1,5 de daño propio en promedio). Ahora: 1d4 por cada 1 (≈0,8 en promedio). Común: 1d8 y 1d4 con el 1 (≈0,3). **Decidido (dueño, 2026-10-08): Buena 2d6 y 1d6 por cada 1; Común 1d8 y 1d6 con el 1.** Hecho.
- ✅ **P177. ¿Los turnos de un estado se descuentan al EMPEZAR el turno (antes de que pegue) en vez de al terminarlo?** (dueño, 2026-10-08, «ayudame a
  pensarlo»). Hoy: lo que «sucede» (veneno, regeneración) pega al empezar el turno de quien lo tiene; el contador baja al terminar su turno. Ver la
  respuesta del 2026-10-08 en la conversación (y `docs/estados-turnos.md`). **Decidido y hecho (dueño, 2026-10-08):** el contador baja al EMPEZAR
  el turno de quien lo tiene, antes de que pegue; lo puesto fuera de su turno no descuenta en su primer inicio (le toca el turno entero). Así uno de N
  turnos dura N rondas completas desde que se aplica. El ⟳ Mantenimiento de la ronda (sin orden de turnos) sigue como antes. `Combatiente.empezarTurnoEstados`
  / `terminarTurnoEstados`, la marca `recien` que pone `agregarEstado`.
  **Ajuste (dueño, 2026-10-24, con Ojo certero): turnos completos para los efectos ACTIVOS.** «Los buffs relevantes durante las acciones de la persona
  beneficiada —más daño, más probabilidad de golpe— cuentan turnos completos; los defensivos está bien que resulten desde el momento en que son
  casteados»; «lo mismo a la inversa: los debuffs relevantes durante acciones activas —menos probabilidad de golpe, menos daño— también completos; los
  que afectan una variable o un efecto pasivo, como menos Defensa o menos Evasión, no». Un efecto activo (`Combatiente.efectoActivo`: cambia PdG,
  PdG.Esp, daño, Ef.Esp o crítico; suma a los golpes; o es Pajaritos, Lisiado, Ceguera, Silencio, Confusión, Extenuado, Atormentado, Maldito) no cuenta el
  turno en que se lo ponen aunque sea el propio: un estado de N turnos se tiene durante N turnos completos. Los pasivos, como antes. Stun y Miedo, con su
  propia regla.
- ✅ **P178. Daño de colisión** (dueño, 2026-10-08, vendaval): si un empujón choca contra algo (un Sólido, un token, el borde) antes de recorrer todo, hay
  daño de colisión — a definir cuánto y a quién (¿también a aquello contra lo que choca?). **Decidido (dueño, 2026-10-21): «Tira Constitución por cada
  casillero que le faltó recorrer, menos armadura. Y si es contra otro pj, cada uno usa la Constitución del otro».** Contra algo sólido, la Constitución
  es la del empujado; contra otro token, el empujado recibe la del otro y el otro la del empujado. Automatizado en el empujón del duelo (`avisoColision`,
  vtt-hexgrid/js/13): Mesa, Crónica y el Anuncio a quien maneja a cada uno.
- ✅ **P179. Identidad de las tiendas: ¿qué hacemos con Ramos generales?** (dueño, 2026-10-08: «quedó medio borrosa y redundante… quizás quitarla o
  buscarle una vuelta»). Hoy: Herrero (armas cuerpo a cuerpo, escudos, armaduras), Bazar arcano (consumibles, varitas, orbes, anillos, piezas de caster)
  y Ramos (un poco de todo + trampas, mochilas, cinturones y consumibles básicos). Propuesta: reconvertirla en la tienda del **cazador / talabartero**
  (cuero, madera y cuerda: armas a distancia, armaduras blandas, botas, piernas, cinturones, mochilas, trampas y lo de explorar), así las tres quedan
  ligadas a los tres estilos: Herrero = metal y Defensa (Fuerza/Constitución), Cazador = Destreza/Agilidad (distancia, sigilo, trampas), Bazar = Especial.
  También ordena la reparación por tipo de tienda. Detalle en `docs/rework-tiendas.md` («Identidad de las tiendas»).
  **Decidido y hecho (dueño, 2026-10-08): una tienda, tres «habitaciones»** — ⚒ Herrería (guerra pesada), 🧵 Talabartería (cuero, madera y
  cuerda) y ✨ Bazar arcano, que abren a la vez como pestañas de la misma tienda («ir a más de una tienda es burocratizar»; así cada estilo sabe
  dónde buscar y no está todo mezclado). El GM tilda qué secciones abre (por defecto las tres; el tamaño es el total y se reparte); sin pestaña
  «Todo», pero si lo que se busca está en otra pestaña, se avisa. Un solo carrito. La reparación sigue siendo un solo botón que repara todo; se
  separa por sección cuando se defina si existe el «loot mágico».
- ✅ **P180. Consumibles que curan estados, por grupo** (dueño, 2026-10-08: «crear un ítem para cada debuff es un pésimo diseño; agruparlos
  conceptualmente: lisiado y sangrado, todo tipo de venenos, confusión, miedo e ilusiones… para tener consumibles útiles y que la única salida no sea
  el Cura Plus, y que el Cura Plus además sea caro»). Retoma el pendiente del 2026-09-22 («cura estados» por familia) y se cruza con P173 (grupos
  de buffs y debuffs). Propuesta en la conversación del 2026-10-08: Heridas (Vendas), Venenos (Antídoto), Mente (Té de tilo), Aturdimiento
  (Sales aromáticas), Elementales (Ungüento), Fatiga (Mate cebado); lo que no se cura con un consumible queda afuera; Cura Plus = todo, caro.
  **Decidido y hecho (dueño, 2026-10-08):** los seis grupos como se propusieron (Ceguera en Mente, Lento en Fatiga) y sus curas, Comunes, «legacy»
  (en toda tienda) y a 25 DDE: Vendas (heridas: + Rengo), Antídoto (venenos), Té de tilo (mente), Sales aromáticas (aturdimiento), **Ungüento de la
  Turca** (elementales, nombre del dueño) y Mate cebado (fatiga). El **Cura Plus** cura todos los grupos, Buena calidad, 120 DDE. Automático al usarlos
  (`Combatiente.GRUPOS_CURA`, `grupoCuraDe`, `curaDeItem`, `curarEstados`; el ítem lleva `curaEstados`).
- ✅ **P181. Disponibilidad y variedad de cada sección de la tienda** (dueño, 2026-10-08: «¿cuánta disponibilidad tiene que haber? … en la
  talabartería tiene que haber muchas trampas. Trampas, pociones que no son de curación y pergaminos: los jugadores no gastan plata en eso hasta
  que están sobrados… amplia disponibilidad, para fomentar el uso; y frecuentes en los drops de los creeps… definir un porqué a la disponibilidad
  y la variedad de cada tipo»). Hoy una capital trae ~2 trampas, 3 pociones y 1 pergamino (los gastables compiten con el equipo y casi no son
  Comunes). Propuesta del 2026-10-08: equipo (piezas únicas, pocas) y **góndola de gastables** aparte (muchas variedades, no se agotan) por sección;
  drops de gastables más frecuentes. Ver la conversación.
  **Decidido y hecho (dueño, 2026-10-08):** se separan equipo y **góndola de gastables** (trampas, pociones que no curan, pergaminos, luces: no compiten
  con el equipo, 3 unidades de cada uno, se reponen al volver a publicar); la calidad de un consumible pesa más en los drops que en la tienda (el
  precio ya filtra; a nivel bajo salen más los de calidad baja). Más ítems por pestaña: el tamaño pasa a ser por sección. La Talabartería trae siempre
  una mochila y un cinturón desde pueblito. Drops: humanos 60 %, humanoides 45 %, el resto 15 %; un jefe, uno seguro y chance de otro. Todos los
  consumibles se van a revisar más adelante (los diseñó a ojo); las clasificaciones ya quedan armadas.
- ❓ **P182. ¿La Moneda Re-Roll cuesta No2? — 2026-10-09, abierta para la mesa** (dueño: «teníamos un hueco legal ahí»). Hoy la moneda se usa en
  cualquier momento **sin pagar No2**, esté en el **cinturón o en la mochila** (cualquier otro consumible cuesta 1 No2 desde el cinturón y 2 desde la
  mochila), y después se tira la moneda: par se conserva, impar se rompe. **Por ahora queda así, como excepción al uso de No2** (dueño). Para
  debatir con el grupo: ¿debería costar como un consumible (1 cinturón / 2 mochila)? ¿Solo desde el cinturón? ¿Una por turno o por combate?
  Va también a Herramientas de diseño → Preguntas (para los colegas).
- ❓ **P183. La distancia mínima del arco — 2026-10-09, abierta para la mesa** (dueño: «lo podemos dejar como discutible»). **Por ahora**: con el
  arco hacen falta **al menos 2 casilleros libres** entre el arquero y el objetivo (objetivo a 3 o más), con el arco no se pega cuerpo a cuerpo ni se
  hacen ataques de oportunidad. Para debatir con el grupo: ¿se puede disparar más cerca, **con desventaja**? Por ejemplo, **cara a cara** (adyacente)
  el rival tiene un **ataque de oportunidad** («hay algo en tensar el arco que lleva tiempo»); y a **2 o 3 casilleros**, ¿alguna desventaja extra?
  Ver [`rework-armas-rango.md`](rework-armas-rango.md). Va también a Herramientas de diseño → Preguntas (para los colegas).
- ❓ **P184. El arco y el sigilo — 2026-10-09, para afinar más adelante** (regla provisoria desde el 2026-12-22: ver P489) (dueño: «el dilema eterno… un dilema filosófico previo a
  Aristóteles»). Regla de hoy: quien es atacado por alguien **en sigilo** tira **1 de Evasión**. Con el arco eso arma un francotirador: dispara
  escondido desde lejos, sin riesgo, y la Evasión de 1 le da muchos niveles de crítico (el Tipo 4 es el de rango más chico). Para debatir:
  ¿disparar rompe el sigilo (o lo rompe después del primer tiro)? ¿El primer disparo desde el sigilo vale como «sorpresa» y los siguientes no?
  ¿La Evasión 1 vale a cualquier distancia o solo cerca? ¿Hace falta una tirada de sigilo al disparar? Ver P183 (distancia mínima) y
  [`rework-armas-rango.md`](rework-armas-rango.md).
  **Decidido en parte (dueño, 2026-10-09; sin programar todavía, «después evaluamos cómo funciona el resto»):** **disparar rompe el sigilo**;
  **solo el primer disparo cuenta como sorpresa**; **la Evasión 1 vale solo de cerca**. Idea para después: el arco hace ruido y, si se dispara
  desde el sigilo, hay que tirar para que no te escuchen (y se complica con las armas de fuego). Sigue abierto el resto.
- ❓ **P185. La comba (tiro curvo) — 2026-10-09, para pensar** (dueño: «no le veo tanta diferencia [con el tiro alto]… lo pensaría»). Propuesta: la
  flecha dobla y rodea un obstáculo **Sólido** (alguien detrás de una columna), algo que el tiro alto no hace (pasa por encima de los tokens, no de
  los muros); regla posible: «la línea puede quebrarse una vez» (vale si hay una casilla intermedia que ve al objetivo y que se ve desde el
  arquero), desde Raro, con PdG −1. **No se programa** hasta que el dueño decida. **Dueño (2026-10-09): «la comba podemos incluirla, pero habría
  que establecer cuán curva es… dejémosla para después».** Lo que falta definir: cuánto dobla (¿una casilla de desvío? ¿un ángulo?). Lo ya decidido y programado: la línea de tiro, el tiro alto y la
  distancia ideal (ver [`rework-armas-rango.md`](rework-armas-rango.md)).

- ❓ **P186. La armadura pesada contra quien no suma Fuerza — 2026-10-10, del estudio de peleas** ([`balance-peleas.md`](balance-peleas.md)). En las peleas simuladas, el Tanque (Defensa 11 / 15 / 20) es casi intocable para el tirador y el asalto (0 %), y el rango se cae desde nivel 3 contra armadura media: la Defensa sube más rápido que el daño de las familias que no suman Fuerza. Palancas medidas (ninguna aplicada): Perfora por calidad en dagas y ballestas (arregla contra armadura media, no contra el tanque), armadura al 75 %, y un daño mínimo de ¼ (arregla al tanque pero se pasa). Medido después: la que mejor acomoda es **un daño mínimo de 1 por dado** (si el golpe entra y la armadura lo frena todo, pasa 1 por cada dado del arma): el tanque deja de ser intocable sin cambiar al guerrero contra el tanque; la Perfora sin tope se pasa contra armadura media. Propuesta: probar esa regla y ajustar fino con la Perfora de cada arma. **Decide el dueño.**
  **Dueño (2026-10-10):** el daño mínimo **no**: «ponerle un daño arbitrario es un parche poco sofisticado»; **amerita un debate más profundo**.
  Además, **las habilidades del asalto y del mago van a cumplir esa función** (mejorar el crítico, etc.): medir la armadura pesada con ellas.
  **Dato (2026-10-10, peleas simuladas):** las dagas **con Crítico frecuente rinden peor** que las que no lo tienen (asalto contra guerrero, nivel 3:
  22 % contra 59 %; nivel 5: 34 % contra 73 %): la Resistencia a crítico Tipo 4 lo apaga y esas dagas resignan la Perfora. Hoy el Crítico
  frecuente en dagas está sobrevaluado frente a la Perfora (entra en la revisión de sinergias de bonos).
- ❓ **P187. Varitas Raras — 2026-10-10, del estudio de peleas** ([`balance-peleas.md`](balance-peleas.md)). No hay varitas de calidad Rara en el
  catálogo (solo Comunes y Buenas): en las peleas simuladas el mago con varita gana 72 % a nivel 1 y cae a 46 % a nivel 5 (usa Buenas). Opciones:
  crear varitas Raras (y Excepcionales), o que el daño de las varitas escale con el Especial. **Decide el dueño.**
- ❓ **P188. La hacha a dos manos frente a espada y escudo — 2026-10-10, del estudio de peleas.** El guerrero con hacha a dos manos gana
  20–43 % contra las otras clases; con espada y escudo, 57–61 %. Revisar cuánto vale el arma a dos manos frente al escudo (Defensa, Parry contra
  disparos, Bloqueo) en la calculadora y el catálogo. **Decide el dueño.**
  **Dueño (2026-10-10): sí, darle más valor a lo de dos manos.** Falta definir cómo (más dados o daño por el mismo puntaje en la calculadora,
  un rasgo propio de las armas a dos manos…) y rehacer el catálogo con eso.
- ❓ **P189. Ignora Resistencia a crítico como identidad del Tipo 4 — 2026-10-10** (dueño: «la clave es ignora N resistencias al crítico,
  definitivamente va por ahí»). Hoy la Resistencia a crítico es tan abundante que el Crítico frecuente casi no suma contra armadura (peleas
  simuladas: una daga con +1 pasa de 2,1 a 2,1 de daño por ataque ante el guerrero). Plan a decidir: ¿de qué partes de la armadura se saca la
  Resistencia a crítico? ¿cuánto «Ignora N» llevan las Tipo 4 por calidad (y las Tipo 6, menos)? Rework de esas armas y medir con el simulador.
  **La cuenta (2026-10-10):** piezas de defensa con Res. crítico — Común (245): T4 12 %, T6 3 %, T8 1 %, T10 1 %; Buena (208): T4 18 %, T6 6 %,
  T8 3 %, T10 3 % (todas de a 1; no hay defensas Raras). Con ~7 piezas, un personaje junta ~1 de Res. T4. Armas que la ignoran: T4 Común 0/36,
  Buena 0/26, Rara 5/22, Excepcional 4/20; T6 Buena 1/33, Rara 1/33; T8+ ninguna. **Propuesta (dueño: «una frecuencia similar»):** T4 Común ~12 %
  e Ignora 1, Buena ~18 % e Ignora 1, Rara/Excepcional Ignora 1–2; T6 1–2 por calidad con Ignora 1. **Ojo:** el simulador de peleas usa la curva de
  Defensa máxima (Res. T4 2–3 en armadura media), más que el catálogo real (~1): antes de reworkear, medir con armaduras armadas del catálogo.
  **Corrección (2026-10-10, peleas con armaduras reales del catálogo, Común y Buena):** con las piezas reales, el guerrero de armadura media
  tiene Res. T4 ~0,7–0,9 (no 1–2) y **el Crítico frecuente sí rinde** (daga nivel 3: 7,3 → 9,3 de daño por ataque contra el guerrero; 1,6 → 3,0
  contra el tanque; tanto o más que Perfora 2). La «abundancia» venía de la curva máxima del simulador. Lo que sí aparece: **la armadura media
  real protege poco y el guerrero queda muy flojo** (ver [`balance-peleas-armadura-real.md`](balance-peleas-armadura-real.md)). Revisar antes
  de sacar Resistencia a crítico de la armadura.
- ❓ **P190. La armadura media — 2026-10-10** ([`diagnostico-armadura-media.md`](diagnostico-armadura-media.md)). No existe una armadura media: las
  piezas son o muy defensivas (el torso rígido) o utilitarias (Defensa 0); la mitad o dos tercios de cabeza, manos, piernas y pies no dan
  Defensa; el presupuesto se va en Defensa especial y resistencias elementales; ir pesado casi no tiene contras. El guerrero con piezas «medias»
  pierde casi todo (14–16 %) y con las más defensivas le gana al asalto y al tirador (76–81 %). Soluciones posibles: A tres pesos por parte
  (liviana / media / pesada), B contras reales para lo pesado, C Defensa más barata en las partes chicas, D encarecer o enrarecer la Defensa
  especial y las resistencias, E bono de conjunto, F posturas del guerrero. El dueño eligió **A + B + D** (2026-10-10). Medido con kits de prueba: −4 Evasión no alcanza (lo pesado sigue dominando); **−2 PdG con la
  pesada completa sí** (la media pasa a ser la mejor del guerrero), pero el tanque queda sin poder cerrar peleas (empata casi todo); −1 PdG se queda
  corto. Recomendación: −2 PdG + una habilidad del tanque que lo compense (F). **En pausa (dueño, 2026-10-10):** los pesos con contra que se acumula le parecen enroscados; si el desbalance no es desmedido,
  se regula con las habilidades y con el equipo que el GM pone a disposición. Se retoma cuando tenga tiempo para pensarlo.
- ❓ **P191. Backstab y el ataque por la espalda — 2026-10-10** (auditoría de skills de clase, Asalto). Hoy el mapa da el bono «por la
  espalda» solo si el atacante está **en sigilo** y en el **punto ciego** del rival. Backstab (2 SP): «Únicamente por la espalda. +5 de daño
  fijo. Ignora 1 de resistencia a crítico». Preguntas: (1) ¿exige sigilo, como la regla general, o le alcanza con el punto ciego (flanquear en
  pleno combate)? (2) ¿+5 de daño e ignora 1 por 2 SP? (se apila con el bono por la espalda del arma, +1/+2); (3) fuera de la espalda, ¿se usa
  igual como ataque común sin bono, o no se puede? Propuesta de Claude: la regla común (sigilo + punto ciego), los números así, y avisar sin
  bloquear; sumar «ignora resistencia a crítico» al bono por la espalda (sirve también para armas). **El dueño lo habla con el grupo**
  (anotada en 🛠 Herramientas de diseño → Preguntas).
- ❓ **P192. Paredes de línea: ¿cuándo una línea cierra un hexágono? — 2026-10-10** (mapa, las paredes de línea fina, `vtt-hexgrid/js/34-paredes.js`).
  Hoy una pared nunca ocupa un casillero: solo impide pasar de un casillero al de al lado si la línea queda entre sus centros (con el imán, la
  pared va siempre por los bordes y no hay duda). Un garabato a mano que cruza un hexágono por el medio deja que un token se pare ahí. Opciones:
  (1) dejarlo así; (2) cerrar el hexágono si la línea pasa cerca de su centro (por ejemplo, a menos de un tercio del radio); (3) cerrar todo
  hexágono que la línea toque (pared «gruesa», como la Colisión de casilleros). Propuesta de Claude: la (2). **El dueño lo define conversando.**
- ❓ **P193. Tronco de huída: ¿2 SP fijos o el doble en turno ajeno? — 2026-10-10** (auditoría de skills de clase, Asalto). Todo Flash cuesta el
  doble en turno ajeno (P136). Tronco de huída casi siempre se usa en el turno del rival (es una defensa), así que con la regla común costaría 4 SP.
  **El dueño la dejó en 2 SP fijos** (`turnoAjenoSp: "2"`), con la duda para el grupo (anotada en 🛠 Herramientas de diseño → Preguntas):
  ¿los Flash defensivos deberían pagar igual el doble, o tener su propio costo de turno ajeno?
- ❓ **P194. En pausa, ¿equipar o desequipar cuesta No2? — 2026-10-10** (pausa de la partida, probándola). Si el mapa quedó en modo combate al pausar,
  la ficha sigue cobrando como en combate: desequipar la ballesta pidió 1 No2 (con «Realizar de cualquier modo» si no alcanzan). Entre sesiones
  parece más natural que la pausa cuente como modo narrativo (sin costos de combate). Propuesta de Claude: mientras dure la pausa, la ficha no
  cobra No2 por equipar, desequipar ni pasar cosas a la mochila. **A decidir por el dueño.**
- ❓ **P195. Recargar en vez de disparar (la Manivela) — 2026-10-11** (ballestas). El dueño: «parece interesante, para cuando no puede atacar por lo
  que sea, adelanta los No2, ¿correcto?» — **Sí**: en un turno sin disparar se pagan los No2 de un disparo (la Recarga) y el primer disparo del
  turno siguiente sale gratis; no ahorra No2, los mueve a un turno en que sobraban. Falta decidir: (a) ¿regla de todas las ballestas o un rasgo de
  algunas (y en qué calidad)?; (b) ¿se paga con un botón propio «⚙ Cargar» en la Botonera? Propuesta de Claude: regla de todas las ballestas, con
  el botón; «Llega cargada» queda como la versión mejor (gratis, sin pagar antes). **A decidir por el dueño.**
- ❓ **P196. Anillo de armadura indestructible: ¿demasiado poderoso? — 2026-10-12, EN PAUSA (dueño: «lo vamos a revisar, ponelo en pausa porque
  puede ser demasiado poderoso»).** Absorbe la primera Armadura rota de cada combate (`absorbearmadura`). Ese mismo día se arregló para que funcione en
  personajes (antes no hacía nada: la rotura va a las piezas). Mientras se revisa, el anillo está **archivado** (`archivo: true` en
  `comun/catalogo.js`): no sale en las tiendas ni en el catálogo para comprar; quien ya lo tenga, lo conserva y le sigue funcionando. Falta decidir:
  ¿se baja (una sola vez por día, solo una pieza, Raro en vez de Común, más caro) o se saca?
- ✅ **P197. Invi (Asalto): ¿qué es frente al Sigilo? — 2026-10-13, EN PAUSA (dueño: «la dejamos como está, como anunciar, hasta que la debata
  con mis colegas»).** Original: «Invi [5] — Invi × 2 turnos. Se detecta con Percepción (DES). El rango para esta tirada depende de a qué velocidad
  se mueva: a velocidad normal (1 No2 por casillero) el rango es una flor de 3; a velocidad lenta (2 No2 por casillero), una flor de 2» (el pool
  decía «(ESP)»). Preguntas: (1) ¿un Sigilo mejorado (estado Invisible 2 turnos que no rompe el cono; solo lo descubre la Percepción de un rival
  dentro de su flor: diámetro 7 caminando normal, diámetro 5 caminando lento) o invisibilidad total sin tirada?; (2) la Percepción, ¿contra su
  Sigilo (Destreza) o contra su Especial?; (3) ¿se tira a cada paso dentro de la flor o una vez por turno?; (4) ¿la rompe una acción hostil (como
  el Sigilo) o solo el tiempo / ser descubierto?; (5) ¿5 SP + el No2 de entrar en sigilo (1)? Propuesta de Claude: la primera opción de cada una.
  Mientras tanto queda en el pool como «(Sin auditar)»: solo se anuncia.
  **Cerrada (dueño, 2026-12-12, P465): Invi se retira; la reemplaza la Bomba de humo con 3 casillas.**
- ✅ **P198. La honda: ¿cuánto alcanza? — 2026-10-14.** **Decidido (dueño, 2026-12-08):** «la mitad de tu destreza más la mitad de tu fuerza… es directamente la fuerza de tu brazo» → el promedio de Rango y Fuerza, para arriba (`Combatiente.alcanceHonda`). Suma el Dmg entero («la fuerza de tu brazo») y el tiro cuesta como cualquier arma de su Tipo (5 y 10): se probó 3, 6, 9 y se volvió el mismo día, porque con el Dmg entero quedaba estrictamente mejor que una maza. El +2 de daño propuesto, no. Y no pega de cerca: necesita 2 casilleros libres, pega desde el tercer anillo (dueño, 2026-12-08: `HONDA_LIBRES`), así no gana sin más contra una maza. Planteo original: El dueño creó la categoría «honda» (arma de rango contundente: suma la mitad del
  Dmg, le tira al de al lado, sin tiro alto ni flechas, sin oportunidad) y pidió que el alcance no sea fijo sino «el rango con alguna
  penalidad». Idea del dueño: que la penalidad salga de la diferencia entre Fuerza y Destreza (pero, si la Fuerza es menor, el alcance
  terminaría siendo la Fuerza: «hay que pensarlo»). **Provisorio (Claude):** la mitad del Rango, para abajo (`Combatiente.HONDA_RANGO`,
  `alcanceHonda`). Falta: auditar la categoría y armar la serie de hondas del catálogo (ver `pendientes.md`).
- ✅ **P199. El robo en sigilo, sin anuncio — 2026-10-14.** **Decidido (dueño, el mismo día):** la víctima tira Percepción sin saber para qué («¿Sentiste un movimiento raro?»); si pierde, «Mmm… puede que estés flasheando» y se entera al empezar su próximo turno («sentís el cinturón más liviano… te falta X»); si gana, «¡juan pescó a X metiendo mano en su cinturón!» y el ladrón queda Marcado 2 turnos. Quien pierde el sigilo porque lo descubren queda Marcado 2 turnos; salir por las suyas no marca. Construido (vtt-hexgrid/js/47, js/03). Planteo original: El dueño: el robo puede dejar al ladrón en sigilo si sale bien, y «preferiría que la
  acción no sea necesaria, no sea anunciada» (hoy el cuadro se le abre a todos con «Sigilo contra Percepción», el jugador tira su Percepción, la Mesa
  anuncia la habilidad y la Crónica lo cuenta). Propuesta: si el ladrón está en sigilo, el robo es secreto — lo ve solo el GM, la Percepción del
  personaje se tira sola con su valor publicado, y nada va a la Mesa ni a la Crónica pública. Falta decidir: (a) si sale bien, ¿el robado se entera
  en el momento («te falta algo del cinturón»), recién al buscarlo, o nunca hasta que mire? (b) si sale mal, ¿lo pillan (queda revelado y se anuncia
  «juan pilló a X metiéndole la mano»)? Sin sigilo, el robo sigue siendo un duelo a la vista.
- ✅ **P200. Pasos silenciosos: cómo se consiguen — 2026-10-15.** **Decidido (dueño, el mismo día):** «Ataque por la espalda» = +1 PdG
  para cualquiera en el punto ciego del defensor; «Pasos silenciosos» es una **pasiva de job** que suma +1 PdG más por la espalda, y a quien
  la tiene se lo ve recién pegado, sin darle tiempo al otro a darse vuelta. Sin pasos silenciosos, al oírlo a 3 casilleros el personaje puede
  darse vuelta gratis, salvo que esté **flanqueado** (enfrentando a otro rival). Construido (comun/pasivas.js, vtt-hexgrid/js/02, 13, 17, 49;
  comun/duelo.js). Planteo original: Regla nueva (dueño, el mismo día, hecha): **el oído** — un rival a 3 casilleros
  o menos de un personaje se ve aunque esté en su punto ciego (salvo en sigilo; las paredes y los Sólidos tapan; no descubre el terreno;
  `OIDO_RADIO`, vtt-hexgrid/js/02–03). La excepción, en palabras del dueño: «ahí ya podemos jugar con habilidades, pasos silenciosos, sin que
  sea necesariamente sigilo, como un sigilo soft». El mapa ya la respeta: un estado con `pasosSilenciosos` (o llamado «Pasos silenciosos»)
  no se oye. Falta decidir quién lo tiene y cómo: ¿una pasiva (para personajes y creeps), un estado que da una habilidad (cuántos turnos,
  cuánto cuesta), o algo propio de ciertos creeps (lobos, felinos, goblins exploradores)? ¿Pisar ciertos terrenos (hojas secas, agua) lo anula?
- ✅ **P201. ¿Los creeps también se dan vuelta? — 2026-10-15.** *(Lo de «reemplaza» cambió el 2026-12-22, P489: ahora se suman.)* **Decidido (dueño, 2026-10-30):** «los creeps también» (la pregunta le sale al GM por sus creeps visibles), y «la del sigilo reemplaza a la otra, no se suman»: atacar por la espalda desde el sigilo deja la defensa del defensor en 1, sin el +1 PdG. Las dos, automatizadas (vtt-hexgrid/js/49, comun/duelo.js `ataque.sorpresa`). Planteo original: La regla del dueño habla del personaje: «el pj debe tener la opción de darse
  vuelta». Hoy la pregunta le aparece solo a quien maneja un personaje o una invocación (vtt-hexgrid/js/49); a un creep que un personaje se le
  acerca por la espalda, el GM lo gira a mano si quiere. ¿Va también para los creeps (la pregunta al GM), o los creeps «poco inteligentes» no
  se dan vuelta? Y, relacionado: la Evasión 1 de atacar desde el sigilo por la espalda (regla del 2026-09-26, a mano), ¿sigue además del +1 PdG?
- ✅ **P202. ¿Un personaje puede comprar la pasiva «Vuela»? — 2026-10-16; decidida 2026-10-17.** **Decidido (dueño):** sí, «pero va a haber
  que justificarla narrativamente con el máster» (lo dice el detalle de la pasiva); el costo sigue en Job 3, provisorio. Pregunta original: El dueño pidió Vuela como pasiva para las abejas de Bizzante; como
  las pasivas de creeps e invocaciones salen del mismo catálogo que las de los personajes, también aparece en «+ Pasiva» de la ficha. Quedó con
  **Job 3, provisorio** (comun/pasivas.js). ¿Se ofrece a los personajes, a qué costo, o es solo de criaturas?

- ✅ **P203. El charco de agua y el rayo — 2026-10-17; decidida el mismo día (provisorio).** **Decidido (dueño):** vale para cualquiera
  (personajes, invocaciones, creeps) salvo que levite o vuele; el fuego lo seca; y «si hay algún efecto eléctrico que tiene probabilidad de
  dejar parálisis, que esa probabilidad aumente y que el daño también aumente, todo en un 50 % o el doble» (escuchaba sugerencias). **Quedó:**
  el daño de rayo ×1,5 (para arriba, `AGUA_MULT_RAYO`) y la Parálisis con el doble de chance, a quien está parado en el agua
  (vtt-hexgrid/js/50; comun/duelo.js `aguaParalisis`). Si en la mesa se siente poco, subir a ×2.

- ✅ **P204. La Calavera con vela (talismán) — 2026-10-18; decidida el mismo día.** **Decidido (dueño):** Luz portada +2, Visión +1, Defensa especial +2, y «siempre que te hagan objetivo de un ataque o habilidad, esto incluye los ataques con varitas, tienen que tirar un dado y tienen 50 % de tener miedo. Igual el miedo se resiste con resistencia mental». **Decisión final del dueño (mismo día), reemplaza a lo de abajo:** «mientras tengas la calavera, tenés un aura espeluznante de tres casilleros alrededor tuyo. Al ingresar a ese aura, tenés la tirada de resistencia contra miedo. Si pega, tenés miedo». Y el Miedo pasa a ser (para todo el juego): «cualquier movimiento en dirección al objetivo que te dio miedo cuesta 2 nitros. Y cualquier acción que lo tenga como objetivo tiene −1 a la probabilidad de golpe y −1 al daño, tanto comunes como especiales». Los detalles que faltan, en P209. Antes: **Corregido por el dueño el mismo día:** «la primera vez que te hacen objetivo en cada ronda, esa persona tiene que tirar resistencia mental para no quedar con miedo» (sin moneda). Quedó: el primero que te elige de objetivo en cada ronda tira Res.Mt contra el Ef.Esp de quien lleva la calavera; si no llega, queda con Miedo (el estado de siempre: −2 PdG, −2 Daño, 2 turnos, no se acerca a quien lo asustó). Provisorio: la dificultad (Ef.Esp) la propuso Claude. Pregunta original: El dueño: «me gusta, pero provocar miedo de forma constante y pasiva me parece medio
  broken. busquémosle la vuelta». Opciones: (a) activa: una vez por combate, 1 No2, alzás la calavera y los rivales a 2 casillas que te ven
  tiran Res.Mt o quedan con Miedo 1 turno; (b) una vez por rival: el primero que llega a pegado tuyo tira Res.Mt (una sola vez por combate cada
  uno); (c) de reacción: cuando te pegan cuerpo a cuerpo, 25 % de que quien te pegó tire Res.Mt o Miedo 1 turno. Hoja: docs/talismanes.md.
- ✅ **P205. La Estampita del Gauchito Gil (talismán) — 2026-10-18; decidida el mismo día.** **Decidido (dueño):** pasa a ser la **Estatuilla del Gauchito Gil**: «la primera tirada de probabilidad, evasión o parry de una ronda se tira como afortunado, se tira doble y se elige la mejor», y Defensa especial +2. (Claude: «probabilidad» = PdG o PdG.Esp; una sola tirada por ronda, la primera de esas.) Pregunta original: ¿Afortunado una tirada o N turnos? Opciones: (a) una tirada: una vez por
  combate repetís una tirada tuya que ya salió y te quedás con la mejor (como el 🧚 Re-roll, sin SP); (b) una vez por combate te ponés
  Afortunado 1 turno (PdG, Parry y Evasión dos veces, la mejor); (c) empezás el combate Afortunado 2 turnos.
- ✅ **P206. El Muñeco vudú (talismán) — 2026-10-18; decidida el mismo día.** **Decidido (dueño, la recomendación de Claude):** PdG.Esp +1 y, la primera vez en cada turno que pegás con una varita, el objetivo queda Debilitado 1 turno (se apila con la Maldición debilitante). Antes, **el dueño (mismo día):** PdG.Esp +1, y en vez de inventar «Embrujado», usar un estado que ya exista y quede parecido (a elegir). Lo de abajo es la propuesta original: Idea del dueño: al usar la varita contra un rival, queda marcado 1 turno. Falta: (a) solo
  tus golpes le pegan +1, sin tirada aparte (si la varita entró, queda); (b) +1 al daño de todo el grupo contra él (más fuerte, para más
  calidad); (c) +1 PdG y +1 daño tuyos. Va con un estado propio («Embrujado»), no con Marcado (que es del sigilo).
- ✅ **P207. El estado Sueño (para el Atrapasueños) — 2026-10-18; decidida el mismo día.** **Decidido (dueño):** el Atrapasueños da Defensa especial +2 y Res.Mt +3 (sin inmunidad). El estado Sueño no se crea por ahora (queda en GRUPOS_CC.mental por si vuelve; la Campana de bronce saca Pajaritos y Confusión). Pregunta original: Propuesta: Dormido no actúa ni se mueve, su Evasión es 1 (como Stun), el
  primer daño que recibe lo despierta; 2 turnos; se resiste con Res.Mt; control (lo frena la Inmunidad a CC). ¿Quién lo da (una varita, creeps)?
  Si no se define ahora: el Atrapasueños da inmunidad a Pajaritos y Confusión hasta que exista Sueño.
- ✅ **P208. La maldición de la Cabeza reducida (talismán) — 2026-10-18; decidida el mismo día.** **Decidido (dueño):** «a la cabeza reducida le vamos a dar +1 al daño especial. Y siempre que pegue con una varita por primera vez en un turno, el objetivo queda maldito» (el estado Maldito de siempre: cada SP que gaste le saca 1 de vida, 2 turnos). Confirmado (dueño): el +1 es al Ef.Esp y conserva la Res.Mt +2. Pregunta original: Al pegar con una varita (una vez por turno), opciones: (a) la idea
  original: se le critica más fácil, −1 Res. crítico a todos los Tipos por 2 turnos (le sirve al grupo); (b) Debilitado 1 turno (−1 a sus
  tiradas; ya existe, pero pisa la Maldición debilitante del Debuffer); (c) Maldito 1 turno (cada SP que gaste le saca vida; pisa la Maldición
  de la sangre).
- ✅ **P209. El Miedo nuevo: los detalles — 2026-10-18; decidida el mismo día.** **Decidido (dueño):** dura hasta que empieza el próximo turno de quien lo tiene; se tira cada vez que se entra al aura; la tirada es el Ef.Esp de quien lleva la calavera contra la Res.Mt de quien entra; solo a los rivales; reemplaza al Miedo de antes. **Quedó** (2026-10-18): el preset Miedo (`miedo`, `miedoDe`, `alEmpezarTurno`), el costo de 2 No2 por paso hacia quien asustó (vtt-hexgrid/js/04 `costoPasos`), el −1 PdG y −1 al daño en el duelo (`ataque.miedo`) y el aura (vtt-hexgrid/js/52). El empate lo gana la calavera (como las zonas). ✋ A mano: el −1 en un área u onda. Pregunta original: El dueño redefinió el Miedo (P204): moverse hacia quien te asustó cuesta 2 No2 por
  casillero, y todo lo que hagas contra él va con −1 PdG/PdG.Esp y −1 al daño (común y especial). Faltan: (1) ¿cuánto dura? — 2 turnos como
  hoy, o mientras sigas adentro del aura de la Calavera; (2) ¿se vuelve a tirar cada vez que alguien entra al aura, o una vez por combate por
  rival?; (3) la Res.Mt, ¿contra el Ef.Esp de quien lleva la calavera o contra un número fijo?; (4) el aura afecta solo a rivales (propuesta);
  (5) el Miedo de las habilidades de creeps y del catálogo pasa a ser este (sin el −2/−2 general de antes).
- ✅ **P210. Separar el control (CC) de lo mental — 2026-10-18; decidida el mismo día.** **Decidido (dueño):** sirven los grupos, las inmunidades y que el estado mande la resistencia por defecto. **Quedó:** `Combatiente.GRUPOS_CC` — 🧠 mentales (Miedo, Confusión, Provocado, Sueño, Silencio: Res.Mt), 💫 aturdimiento (Stun, Pajaritos, Parálisis, Exhausto: Res.CC), 🦵 heridas (Lisiado, Rengo: Res.CC), 👁 sentidos (Ceguera: Res.CC), ⛓ atrapar (Inmovilizado, Lento: Fuerza), 🤸 equilibrio (Sentado: Agilidad), ✋ desarme (Desarmado: Fuerza). La Inmunidad a CC frena todos; la Inmunidad mental (preset nuevo), solo los mentales. Los asistentes de la Ejecución y de las trampas proponen la resistencia del estado. Silencio como mental y Ceguera con Res.CC: confirmados por el dueño el mismo día. **Precisión del dueño (mismo día):** «lo que hoy llamamos crowd control debería englobar todos los efectos de crowd control. Y ahí tiene que haber uno que divida entre los que se defienden con resistencia mental y los que se defienden con algún otro stat, que depende de cómo podemos definir todos los de crowd control que no son mentales». O sea: CC es el paraguas; adentro, los mentales (Res.Mt) y los no mentales, con su stat por definir. Lo de abajo es la primera propuesta (queda superada en lo de las dos familias separadas): El dueño: «tenemos que separar lo que es crowd control, lo que es efectos
  mentales, sobre todo para definir las resistencias y algunos efectos de inmunidad». Hoy: 14 estados llevan la marca de control (`esCC`:
  Pajaritos, Exhausto, Stun, Confusión, Lisiado, Inmovilizado, Rengo, Lento, Miedo, Provocado, Parálisis, Silencio, Sentado, Desarmado) y la
  Inmunidad a CC los bloquea a todos, aunque su texto nombra solo los físicos. Con qué se resiste lo elige cada habilidad o trampa (Res.CC,
  Res.Mt o Res.Esp), sin regla. Propuesta de Claude: dos familias — **control** (el cuerpo; Res.CC, de Constitución; lo frena la Inmunidad a
  CC): Stun, Inmovilizado, Rengo, Lento, Sentado, Lisiado, Exhausto, Parálisis, Pajaritos, Desarmado — y **mental** (la cabeza; Res.Mt, de
  Especial; lo frena una Inmunidad mental nueva): Miedo, Confusión, Provocado, Sueño y quizás Silencio y Ceguera. El estado dice con qué se
  resiste por defecto; la habilidad lo puede cambiar (el asistente lo propone solo).

- ✅ **P211. Auditoría de los pergaminos — 2026-10-19; cerrada el 2026-10-20** (todo lo decidido, en la hoja; los 69 en uso, auditados). El dueño: «los pergaminos los creé hace siglos: pegate una auditada». Hoja
  completa en [`auditoria-pergaminos.md`](auditoria-pergaminos.md). Lo principal: los «todo el combate» no terminan nunca (error); Piernas de
  Viento e Ímpetu hoy dan No2 (muy baratos); Ojo del Verdugo +3 de Crítico frecuente; Buena Fortuna, Inmunidad a CC y Blindaje fuertes para
  un combate entero a 125; Regeneración y Escudo Especial flojos; los seis «de crafteo» sin efecto definido; Velo Eterno ¿Res.Esp o Def.Esp?
- ✅ **P212. Auditoría de las pociones — 2026-10-20; cerrada el mismo día** (todo lo decidido, en la hoja). Hoja completa en [`auditoria-pociones.md`](auditoria-pociones.md): Sangre de
  dragón no termina nunca; Piernas de Viento, Ímpetu, Segundo aire e Hypeado dan No2 baratos; Ojo del Verdugo +3; Buena Fortuna, Inmunidad a CC,
  Blindaje y Escudo Especial caros; Invulnerabilidad barata; las «grandes» de 3 cargas mal de precio; Elixir de Fénix flojo; falta SP Común.

- ✅ **P213. Etéreo como estado — 2026-10-20; decidida el mismo día.** El dueño: «podemos definir ya etéreo como un estado para futuros usos». Hoy es una marca propia del
  Ojo de Kicillof (se ve medio transparente; no es objetivo de nada; atraviesa personajes, Sólidos y paredes; no pisa trampas ni zonas; sin
  oportunidad). Propuesta de Claude: un estado **Etéreo** por turnos con todo eso, que cualquiera puede poner; el Ojo lo lleva puesto. Tampoco
  lo pueden elegir los aliados (ni curar ni bufear); la excepción futura sería Dispel Magic. **Falta decidir**: ¿un etéreo puede atacar o usar
  habilidades sobre otros? Propuesta: no (solo moverse y usar cosas sobre sí mismo); el mapa avisa con «hacerlo igual (lo decide la mesa)».
  **Decidido (dueño)**: «un personaje etéreo no puede atacar ni puede ser atacado; solamente puede observar hasta que se pierda el estado».
  Hecho: preset «Etéreo» (2 turnos), `Combatiente.etereo`; en el mapa nadie lo elige de objetivo y atacar, habilidades y consumibles avisan
  con «Hacerlo igual»; moverse sí. El Ojo de Kicillof lo lleva puesto. Probado en el mapa. Nota del manual «Etéreo».

- ✅ **P214. El rayo en el charco: ¿salto y corriente, o una sola cosa? — 2026-10-20; decidida el mismo día.** Probado en el mapa (Varita de chispa eléctrica contra
  Silvia parada en un charco, con el Lobo en el mismo charco): el Lobo recibió **dos veces**, el salto eléctrico (6, la mitad de lo que le
  entró a Silvia, ×1,5 por el agua) y además la corriente por el agua (9, el golpe entero ×1,5). Hoy las dos reglas se suman. Propuesta de
  Claude: la corriente le llega a todos los del charco y el salto arranca desde ahí pero **saltea a los que ya recibió el agua** (salta al más
  cercano que no esté en el charco). Alternativa: dejarlo como está (el agua es muy mala idea con un rayo cerca).
  **Decidido (dueño): el salto nunca repite objetivo y cada salto pega menos que el anterior.** Regla: cada salto, la mitad de lo que le entró al
  anterior (para abajo), menos su Res. eléctrica; si el que recibe está en el agua, × 1,5 (para arriba): en el agua cada salto pega el 75 % del
  anterior. Desde alguien en un charco, el salto llega a todos los de ese charco sin límite de distancia (primero ellos, del más cercano) y después
  sigue afuera (4 casillas, al mismo bando). Un golpe de rayo que no salta, contra alguien mojado, igual salta solo por el charco. Se fue el «todos los
  del charco reciben el golpe entero». Ejemplo, 10 a cinco en fila: sin agua 10, 5, 2, 1; todos en el charco 15, 11, 8, 6, 5.

- ✅ **P215. ¿La recarga mínima de 1 SP por turno vale también para los personajes? — 2026-10-20; decidida: sí (dueño).** El dueño la fijó para los creeps con SP («aunque
  tenga tres, uno de Especial recarga uno de SP»). Hoy un personaje recarga la mitad de su Especial (`spregen: floor(esp/2)`): con Especial 1, 0 por
  turno. Propuesta: la misma regla para todos (mínimo 1). **Hecho:** `FichaCalculo.calcular` deja el SP Regen final en 1 como mínimo.
- ⏳ **P216. La economía del SP: ¿las habilidades que suman Efecto especial están baratas? — 2026-10-21 (dueño, con la Bola de fuego de creep).**
  El dueño: «puede ser que los skills también estén baratos… el sistema de cooldown termina siendo o muy rápido (uno sí, uno no) o muy lento (uno sí,
  dos no); el SP debería poder tener más matices. Un caster con Especial 15 debería tener una amplia regeneración, pero las habilidades que le suman
  Efecto especial al daño tienen que costar mucho más».
  **Los números (2026-10-21):** jugadores y creeps tienen la misma cuenta: SP máximo = Especial × 3 (un caster de Especial 15: 45 SP) y recarga =
  la mitad del Especial (7 por turno). Una pelea dura 3 a 5 turnos: el caster tiene unos 45 + 4 × 7 ≈ 73 SP para gastar en toda la pelea, así que
  cualquier habilidad de hasta ~7 SP se puede tirar **todos los turnos** sin agotarse (ya lo había mostrado la simulación del 2026-10-07: «el SP casi
  no frena»). El freno real por turno es el No2: el Orbe arcano del Mago (1d12+4 directo en área) cuesta 4 SP y **5 No2**, y eso lo deja en uno por
  turno. Comparación de daño: Orbe arcano ≈ 10 por objetivo (4 SP); Bola de fuego de creep con ¼ del Ef.Esp ≈ 8 por objetivo + Quemadura (3 SP):
  **la del creep está a la par de la del jugador; las dos están baratas en SP.** El Toque mágico del Mago suma el Ef.Esp entero (3d6 + Ef.Esp) por 3 SP.
  **Propuesta de Claude — el costo en SP según cada cuánto se quiere que salga:** con la recarga R ≈ la mitad del Especial, una habilidad que cuesta
  ~R sale todos los turnos; ~2R, uno sí y uno no; ~3R, uno de cada tres; el resto del SP (el máximo) da un arranque fuerte de 2 o 3 usos. Para que
  escale sola con el caster, **las que suman Efecto especial cuestan su Especial en SP** (≈ 2R: uno sí, uno no, sea del nivel que sea); en modo
  cooldown, cooldown 2. Las grandes de área, 1,5 × Especial (≈ uno de cada tres). Y quizás bajar el SP máximo de los creeps (Especial × 2) para que
  el arranque no sea tan largo. Falta decidir: el criterio, si vale también para los jugadores (el Toque mágico, el Orbe arcano) y una simulación
  con el criterio elegido. **La página para debatirla con la mesa:** https://claude.ai/artifact/C7VPwWPg9BpWfF1L1hUGb6 (dueño: «dejemos la pregunta
  abierta para debatir con mis colegas»). Mientras tanto, la Bola de fuego de creep ya usa «cuesta su Especial en SP», para probarla.
  **Decidido el criterio general (dueño, 2026-10-23):** «cualquier skill que sume Efecto especial en su daño va a tener un costo proporcional al
  Efecto especial; después afinamos el caso particular». Por ahora, como la Bola de fuego: cuesta su Especial en SP (`spCosto: 'esp'`). Una skill de
  daño fijo (sin Ef.Esp) lleva un costo fijo. Sigue abierto: la proporción de cada caso, si vale igual para los jugadores, y la recarga.
  **Otra posibilidad (dueño, 2026-10-21): reducir la recarga, o quitarla.** La cuenta: en una sola pelea la recarga casi no pesa (el mago de
  Especial 13 tiene 57 SP con la de hoy, 48 con la mitad, 39 sin recarga: en los tres casos, una habilidad de 3 SP sale todos los turnos); donde
  cambia todo es entre peleas: hoy el SP también se recarga fuera de combate (cada pelea empieza llena). Si se quita la recarga y el SP vuelve solo
  al descansar o al pasar de día, pasa a ser un recurso del día entero (3 o 4 peleas por día: ~10 a 13 SP por pelea). Opciones: 1) subir el costo de
  las que suman Ef.Esp; 2) reducir la recarga (sola, cambia poco); 3) quitarla y que vuelva al descansar (cambia la forma de jugar); 4) combinar.
  **Simulación de un día (2026-10-21; 3 peleas, mago de Especial 13 con Toque mágico; usos del Toque por pelea · daño por pelea):**
  hoy 4/4/4 · 90/90/90; cuesta su Especial 4/4/4 (igual: el SP guardado, Especial × 3, alcanza para todo); cuesta su Especial + SP guardado × 2
  3/3/3 · 71; cuesta su Especial + recarga a la mitad 3/3/3 · 71; las dos cosas 2/2/2 · 52; barato + sin recarga (SP por día) 4/4/4 (igual);
  cuesta su Especial + sin recarga, SP por día 3/0/0 · 69/8/8 (se gasta todo en la primera pelea); cuesta su Especial + recarga a la mitad, SP
  por día 3/1/1 · 71/33/33. Con peleas de 6 turnos: hoy 6 usos, cuesta su Especial 5. **Conclusión: ninguna opción sola cambia una pelea de 4
  turnos; lo que manda es el SP guardado. Lo que de verdad da matices es combinar el costo con un SP guardado más chico o una recarga menor.**
  **En pausa (dueño, 2026-10-21): «déjalo pendiente para cuando tenga tiempo de encarar el tema de la recarga».**
  **Análisis con la recarga (2026-10-22, Claude, a pedido del dueño: «contemplando que existe la regeneración, lo cual hace que el SP sea más
  barato»).** Simulado con Especial 9 y 15 (arranca lleno, recarga al empezar cada turno, una por turno). Hoy el SP máximo (Especial × 3) son seis
  turnos de recarga: en una pelea de 4 turnos el de Especial 15 tiene 45 + 3 × 7 = 66 SP y la recarga es solo un tercio; todo lo que cueste hasta
  su Especial sale todos los turnos, y para «uno sí, uno no» tendría que costar 2 × Especial. **Propuesta:** SP máximo = Especial × 2 (la recarga
  pasa a ser el 41 % del SP de la pelea) con la recarga igual, y costos por familia: utilidad 2–5 fijos (XXXX); suma Ef.Esp a uno = su Especial
  (XX·X); suma Ef.Esp en área = 1,5 × (X·X·); las que definen la pelea = 2 × (X···). Da lo mismo con Especial 9 y 15 porque escala sola. Fuera,
  por ahora: el SP por día (sin recarga entre peleas) y bajar la recarga. **El dueño lo llevó a debatir con sus colegas (2026-10-22): «después lo
  elaboro con vos».**

### P217 — ¿Una bestia puede hacer Parry con sus garras? (2026-10-21) ✅ decidida y hecha el mismo día
**Decisión (dueño): mecánicamente sí, para todos —si en cada caso tiene sentido lo decide la mesa—; el peso es el del arma (el ítem del catálogo que se le equipa y se marca natural), 1 si no tiene.** El arma natural va última: un arma o un escudo de verdad, primero. Y no se cae al desarmar.
Contexto: la habilidad **Desarmar** (choque pesado) funciona en el paso del Bloqueo, que solo existe después de un Parry. El dueño dijo que una
bestia (un oso hormiguero) «puede parrear con sus garras y obligar a desarmar a su rival». Pero hoy un arma natural **no** sirve para Parry
(`Combatiente.armaParaDefensa`: «un arma natural tampoco, por ahora», regla del 30/9). Mientras tanto, una bestia con Desarmar solo desarma
**atacando** (cuando el personaje le hace Parry a ella). Pregunta: ¿se permite el Parry con armas naturales (para todos, o solo para bestias)?
¿Con qué peso para el Bloqueo?

- ✅ (decidida 2026-10-22, «dale con las recomendaciones»: D1–D7 de `docs/plan-inventario-creeps.md`; Desarmado = no tener nada en la mano, sin arma se ataca como en P150, cualquiera levanta cualquier arma, creeps e invocaciones con ítems guardados; en construcción por pasos) **P217. Desarmado deja de ser un estado, y el arma de un creep que levanta otro** (2026-10-22, dueño: «desarmado no debería ser un
  estado: desarmado es no tener un arma equipada»). Contexto: a un **personaje** el arma ya le sale del inventario al caer, así que el estado
  sobra. A un **creep o una invocación** el arma no es un ítem (es parte de sus datos): hoy el estado Desarmado es la forma en que el mapa sabe
  que la perdió; se reemplazaría mirando si su arma está en el piso. Falta decidir: (a) **atacar sin nada en la mano**: hoy hay un provisorio
  (P150: 1d4 + Daño); el dueño dijo «se tira a mano y se resuelve en la mesa hasta que definamos» — ¿se saca el 1d4 + Daño y queda un aviso
  ✋, o queda como sugerencia editable? (b) **si otro levanta el arma de un creep** (hoy se puede): el creep que la perdió sigue teniéndola en
  sus datos (cuando le sacan el Desarmado vuelve a pegar con ella como si nada) — ¿pasa a pegar «sin arma» hasta conseguir otra? Y el creep
  que la levanta la guarda en su equipo, pero sigue atacando con su arma de siempre — ¿se puede cambiar de arma? *(código, cuando se decida)*
  **Dirección del dueño (2026-10-22):** «todo lo que tenga manos debería poder usar lo mismo»: un creep humanoide (y una invocación) usa las
  mismas armas, escudos y talismanes que un jugador, con una especie de inventario: si levanta un arma, guarda la suya y después las cambia.
  Implica que el arma del creep deje de ser un dato fijo y pase a ser un ítem (como la del jugador): ver el plan, cuando se arme.

### P218 — Consumibles con dificultad mínima: ¿a cuáles se les aplica? (2026-10-23) ✅ decidida y hecha el mismo día

**Decidido en parte (dueño, 2026-10-23):** (1) **sí, el mínimo para detectar las trampas compradas, por calidad: Común 6, Buena 8, Rara 10**
— hecho (`Combatiente.DETECTAR_MIN_TIER` / `detectarMinDe`, `detectarMin` en `trampaDeHab`; personaje y creep); las flechas especiales no dejan
en No2 negativos (el creep, igual que el personaje: gasta hasta 0 y avisa en rojo). Los puntos 2–4 («los cauces, efectivamente»): a confirmar
qué quiso decir antes de programarlos.
**Y el Efecto especial de los pergaminos (dueño, 2026-10-23: «lo mismo el especial para pergaminos que lo requieran: la calidad mínima de algunos
efectos de consumibles»):** un consumible con Ejecución que usa tu Ef.Esp —para tirar o como dificultad— lo toma como mínimo según su calidad
(Común 6, Buena 8, Rara 10): `Combatiente.conMinimoDeCalidad` (en `habDeConsumible`), `tira.min` en el duelo. La Red Nerubian (Buena) pasa de
mínimo 6 a **8**. El PdG.Esp con que se tira la Red queda sin mínimo (dueño: «está bien que sea PdG.Esp»).
**Trampas mágicas (dueño, 2026-10-23, «sí»):** las 9 que se compran con escape (Trampa de escarcha, Runa de debilidad, Arena movediza, Lluvia de
cascotes, Runa de silencio, Succión arcana, Tumba de hielo, Espejo de discordia, Portal cósmico): evitarlas o soltarse es contra el **Ef.Esp de quien
la puso, con el número de la tabla como mínimo** (`difStat: 'dmgesp'` + `difMin` en `salvacion` / `soltar`); la Arena movediza (Buena) pasó de 6 a
8 para entrar en el patrón (evitar: Común 7, Buena 9, Rara 11; soltarse: 6, 8, 10). Las físicas siguen fijas. ✅ P218 cerrada (lo de «los cauces»,
descartado por el dueño).
**Ajuste (dueño, 2026-10-23, el mismo día): todo pasa a 7, 9, 11** («la dificultad en 7 para las comunes, partiendo de ahí»): detectar una
trampa comprada, el mínimo del Ef.Esp de los pergaminos (la Red Nerubian, mínimo 9) y soltarse de cualquier trampa comprada (Trampa de oso y Red
de caza 7; Cepo reforzado, Cola de carpintero y Arena movediza 9; Cepo de dientes de sierra, Resina de árbol negro y Tumba de hielo 11). Evitarlas
ya era 7, 9, 11. Una sola tabla: `Combatiente.DETECTAR_MIN_TIER`.

Regla del dueño (2026-10-23), ya aplicada al **Pergamino de red Nerubian**: la dificultad para soltarse es el **Efecto especial neto** de quien lo
usa (su valor, no una tirada), **con un mínimo de 6** («es algo que vos pagaste, es consumible, solo funciona una vez»); si quien lo usa tiene más,
sube. En el código es el dato `difMin` (en `soltar`, `salvacion`, la zona que deja: `Combatiente.efectoDeEjecucion`, `trampaDeHab`,
`zonaEstadoDe`). Candidatos para la misma regla (propuesta de Claude, a decidir):
1. **Las ~40 trampas consumibles** (Trampa de oso, Red de caza, Arena movediza, Runas, Portal cósmico…): la **dificultad para detectarlas** hoy es
   tu Destreza (físicas) o tu Efecto especial (mágicas), **sin mínimo**: con un stat bajo, tu trampa comprada es fácil de ver. Propuesta: mínimo
   por calidad (Común 6, Buena 7, Rara 8…).
2. **La salvación / el soltarse de las trampas mágicas** (Arena movediza, Tumba de hielo, Runa de debilidad, Succión arcana, Portal cósmico,
   Espejo de discordia): hoy es un número fijo (6, 7…). Propuesta: tu Efecto especial neto, **con ese número como mínimo** (como la Red). Las
   físicas (Trampa de oso: Fuerza contra 6) quedarían fijas: no dependen de quien la arma.
3. **Los pergaminos que tiran** (Pergamino de luz cegadora: tu Ef.Esp contra su Res.CC; la Red: tu PdG.Esp contra su Evasión): no es una
   dificultad sino una tirada. Variante de la misma idea: «tirás como si tuvieras al menos 6» (un piso para la tirada).
4. **Los consumibles de zona** (Bengalas, Bomba de humo, Bombucha de talco): si su zona se resiste contra un stat tuyo, mínimo igual.
Las pociones y los pergaminos de bono (Furia, Escudo Arcano…) no aplican: su efecto es fijo, no depende de quien los usa.

### P219 — ¿El daño eléctrico (rayo) se esquiva? (2026-10-25) ⏸ en pausa (2026-10-30): caso por caso, desde Carga Elemental

**Contexto:** al armar **Zap** (Mago, creep) el dueño decidió que no se esquiva con la Evasión: el daño pasa siempre y la Res.Esp solo resiste el
estado (marca `danoSiempre` del duelo, `comun/duelo.js`). Hoy cada rayo lo hace a su manera: la Cadena de rayos, las varitas y las flechas de rayo
se esquivan con la Evasión; Zap no. Pregunta anotada también en las 🛠 Herramientas de diseño (pestaña Preguntas), a pedido del dueño: si no se
esquiva, ¿qué pasa cuando suma el Efecto especial?; si se esquiva, ¿cómo?; ¿se resiste el daño, el estado o los dos?
**Propuesta del dueño (2026-10-25):** «poner como característica del daño de relámpago que no se esquive, y para balancearlo, que haga menos
daño por costo que el fuego, y que tenga más costo en general, que es más o menos lo mismo».
**Falta:** confirmar que vale para todo el rayo (habilidades de creep y de clase, varitas, flechas, trampas de descarga) y repasarlos uno por uno
(el costo o el daño, contra el fuego); decidir qué se tira entonces para sus estados (Zap: PdG.Esp contra Res.Esp) y si suma el Ef.Esp.
**En pausa (dueño, 2026-10-30: «deberíamos ver caso por caso… me gustaría que fuera una regla general, pero tal vez algún ejemplo amerite
revisarlo»; después: «anotá este tema como pendiente para otro momento»).** Se retoma **caso por caso, uno por mensaje** (efecto, texto original,
descripción actual, cómo funciona hoy y cómo quedaría con la regla), empezando por el **caso 1 de 12, Carga Elemental ⚡ (Mago)**, que ya se le
presentó (hoy: el primer golpe usa la tirada de la skill cargada y se esquiva con Evasión; los saltos no se esquivan, al mismo bando, 4 casillas, la
mitad cada vez, sin tope; dudas: el eléctrico quedaría como el único elemento de la Carga que no se esquiva; con la Ráfaga arcana, todo el cono).
Inventario del 2026-10-30:
- **Hoy se esquivan (12):** Carga Elemental ⚡; Cadena de rayos (creep); Varita de chispa eléctrica, Varita de la flor de chispas, Varita del relámpago;
  Arma eléctrica (creep), Lanza del alba, Ballesta Tormenta del Plata, Flecha y Virote de tormenta (el rayo va pegado a un golpe de arma: sugerencia,
  que esos sigan esquivándose); Flecha y Virote relámpago (sin daño eléctrico, solo Parálisis).
- **Ya no se esquivan (8):** Zap, Centella, Misil elemental ⚡, Varita del campo de estática (zona), Descarga eléctrica (trampa consumible y la base),
  Descarga oculta, el ⚡ Rayo en cadena del GM.
- **A mano (19):** Chispa, Rayo y Descarga eléctrica (biblioteca) y 16 habilidades de creeps sueltos (Chispita, Golem de cobre, Nube de estática,
  Chamán del rayo, Arquero de tormenta, Espíritu de la tormenta, Arpía de tormenta, Chamán de la tormenta, Kobold chamán de la tormenta, Hombre cabra
  oráculo, Cigarra de tormenta…); la mitad tira PdG físico por la expresión `MAGICA_RE`.
- **Desajustes:** la Varita de chispa eléctrica dice «salta hasta llegar a 1» pero tiene `saltos: 2`; la trampa Descarga eléctrica (ítem) dice 3
  casillas y el salto llega a 4; la trampa base deja Stun en vez de Parálisis.

### P220 — Los tótems y estandartes: ¿cómo se llama esa categoría? (2026-10-25) ✅ «estructuras», por ahora

**Contexto:** el Estandarte de guerra y el Tótem de silencio ponen un token propio que no actúa (tiene vida y se rompe). El dueño: «los tótems serían
otra categoría, no sé, invocaciones inertes, no sé bien cómo llamarlas». **Decidido el mismo día:** las ondas y áreas de apoyo («a sus aliados») no
los cuentan; los ataques sí (vtt-hexgrid/js/73 `esInerte`, js/13). En el código se llaman «inertes» por ahora.
**Falta:** el nombre para el juego (¿inertes? ¿estructuras? ¿objetos invocados?) y si otras cosas entran en la categoría (pilares, muros con vida).
**Decidido (dueño, 2026-10-30):** «vamos a llamarlos estructuras por ahora, a falta de un mejor nombre; igual te acepto más sugerencias». En el juego se
dicen **estructuras** (en el código siguen como `esInerte`). Sugerencias que quedaron sobre la mesa: emplazamientos, construcciones, fetiches, artefactos
plantados. Sigue abierto si entran otras cosas (pilares, muros con vida).

### P221 — ¿Daño de luz y daño siniestro, como contrapuntos? (2026-10-25) ✅ decidida (2026-10-26)

**Decidido (dueño, 2026-10-26: «me gusta esa definición»; «hagamos que el daño oscuro deje eso, un estado de no se puede curar»):** ☀ **Luz** — revela y castiga lo oscuro: si entra daño, **Marcado** hasta su próximo turno; ×1,5 contra no-muertos y demonios. 🌑 **Siniestro** — la herida que no cierra: si entra daño, **Herida sombría** (no se cura con nada hasta el final de su próximo turno); a no-muertos y demonios no les hace nada. Con sus resistencias (Res. luz, Res. siniestro). Hecho en `Combatiente.identidadElemento` / `sinCura` (comun/combatiente.js), el duelo y las zonas (vtt-hexgrid/js/13, js/08). La primera habilidad siniestra: la **Sanguijuela** del Mago.


**El dueño (2026-10-25, al hacer el Grito de pánico arcano):** «vamos a evaluar la posibilidad de que exista el daño de luz y el daño siniestro como
contrapuntos, pero solo si podemos encontrarle alguna identidad que lo justifique, alguna característica, así como los demás elementos tienen sus propias
características». Hoy: arcano (puro, directo), fuego (quema; seca el agua), hielo (Escarcha; el suelo resbala), rayo (salta; no se esquiva, P219), ácido
(rompe armadura), tóxico (envenena).
**Ideas para evaluar (Claude, a decidir):** *Luz* — revela: lo que golpea queda Marcado (no entra en sigilo, se lo ve en la niebla) o Deslumbrado; pega más
a no-muertos y sombras; podría curar a un aliado si lo alcanza. *Siniestro* (sombra) — corta la curación del golpeado un turno (la Sequía chica) o le roba
vida a quien lo lanza; pega más a lo vivo y nada a no-muertos; puede asustar (Miedo). Falta: ver si alcanza para una identidad propia y no pisar al arcano.

### P222 — ¿Las habilidades de clase que ya tiene un personaje se actualizan solas cuando cambia la clase? (2026-10-27) ✅ decidida (2026-10-27)

Al cambiar el Taunt (PdG.Esp + nivel), el Golpe brutal (+1/+1 críticos y +2 al daño) y el Contraataque (Flash, 1 SP), solo cambian las que se
agregan de ahora en más: un personaje que ya las tenía conserva su copia (probado en el mapa: el Contraataque de juan seguía con su costo viejo).
**A decidir:** ¿se actualizan solas las copias que no se editaron a mano (por su id de clase), se ofrece un botón «traer la versión de la clase», o
queda así (cada mesa decide)?

**Decidido (dueño, 2026-10-27):** «las habilidades de clase que un personaje ya tiene, podrías detectarlas vos y reemplazarlas». Hecho:
`FichaGuardado.migrarHabsDeClase` (la ficha al dibujarse y la Botonera del mapa al abrirse, que la guarda enseguida y avisa «🔄 se pusieron al día…»).
Cada copia guarda `claseHuella` (cómo era la de clase al copiarse o ponerse al día): si la clase cambia, la copia toma la versión nueva; **si se
editó a mano después, se respeta** (sigue siendo de quien la editó). Lo del personaje (Job, imagen, origen) y del turno (cooldown, cargas) se
conserva; una subida de la biblioteca sigue con su 🔔. Probado en el mapa: juan puso al día 6 (Contraataque a 1 SP, Re-roll, Transfusión…).

### P223 — El Segundo aliento «una vez por combate»: ¿cuándo se libera? (2026-10-27) ✅ decidida (2026-10-27)

Hoy queda marcado en la habilidad del creep («Ya la usó en este combate») hasta que el GM lo edite: no hay un «empieza el combate» que lo libere solo.
Casi siempre da igual (un creep pelea un combate). **A decidir:** ¿se libera al «Finalizar combate», al pasar a narrativo, o queda así?

**Decidido (dueño, 2026-10-27):** «se desbloquea al finalizar el combate». Hecho: `unaVezAlTerminar` (vtt-hexgrid/js/25), con lo demás de
«Finalizar combate»: la pantalla del GM libera las habilidades de los creeps del mapa. Probado en el mapa con el Tanque (prueba).

### P224 — Arrastrar en una sola tirada (2026-10-27) ✅ decidida (2026-10-29) · 🔄 redefinida (2026-11-04)
**Flujo nuevo (dueño, 2026-11-04; reemplaza todo lo de abajo):** «el arrastre es una acción en sí misma». (1) Ejecutar → elegir el objetivo a 3 casillas o
menos, con la línea libre. (2) Sale la animación del gancho hacia el rival. (3) Se abre un duelo a la vista: quien la usa tira su **PdG** con su botón, el
rival tira su **Evasión** (si es un creep, la tira el GM); empate: no engancha. (4) Si engancha, la animación del gancho arrastrándolo hasta dejarlo pegado;
si no, el gancho vuelve. Fin de la acción. **Ya no hay tirada de Constitución + Fuerza** ni golpe incluido. (5) El siguiente ataque contra ese rival,
en el mismo turno, tiene **+2 PdG**. Vale para la de clase (Tanque: 2 No2 fijos + 2 SP) y la de creep (sigue costando lo de un ataque, cooldown 2 o
2 SP; el dueño todavía no decidió si pasa a 2 No2 fijos). Hecho en `vtt-hexgrid/js/78-choque-pesado.js` (`arrastrarDueloGancho`, `dueloGanchoTraer`,
`arrastreBonoUsar`) y `comun/duelo.js` (el efecto `trae` y `empatePierde`).

**Cambio (dueño, 2026-11-04): el enganche tira la Probabilidad de Golpe, no la Destreza** («no debe tirar Destreza sino PdG»). Lo de abajo que dice «Destreza» es la versión anterior.

Lo definido decía «Destreza contra la Evasión; si lo engancha, lo arrastra y le pega con su arma con +2 PdG» (dos tiradas). Se programó en una sola: un
ataque con su arma a 3 casillas o menos con +2 PdG (contra la Evasión o el Parry); si pega, lo trae y le hace el daño. **A confirmar** (o separarlo en dos).

(2026-10-27, dueño: «anotalo pendiente para que lo revise cuando esté en la compu» → `docs/pendientes.md`, sección 🖥.)

**Decidido (dueño, 2026-10-29): «vamos con la B»** — en dos tiempos, como estaba definido. Primero el **enganche**: la Destreza de quien lo tira contra la
Evasión del rival (empate: no lo engancha; no se parrea). Si lo engancha, **lo trae hasta quedar pegado aunque después falle el golpe**, y sigue el ataque
con su arma con +2 PdG contra la defensa que elija. Si no lo engancha, no hay golpe (el ataque se gastó). Si ya estaba pegado, va directo al golpe.
**Hecho** (2cda7122): `arrastrarEnganche` / `arrastrarTraer` en `vtt-hexgrid/js/78-choque-pesado.js`, llamado desde `dueloElegirObjetivoMapa` (js/13);
el texto en `comun/skills-creep-base.js`. Probado en «Claude · pruebas» (el Warrior contra juan): falla («Destreza 2 contra su Evasión 3: no lo engancha. No
hay golpe») y engancha («Destreza 14 contra su Evasión 6»: lo trae 2 casilleros y se abre el duelo con +2 PdG). Los creeps que ya tenían Arrastrar guardado
siguen con el texto viejo (la mecánica nueva les vale igual); el del Warrior de pruebas se actualizó.

### P225 — ¿Las áreas alcanzan a un personaje caído? (2026-10-27) ✅ decidida (2026-10-27)

Probando el Sonic Boom se vio que un área (cono, onda, flor) también le pega a un personaje con la vida en 0: así funcionó siempre el motor
(junta a todos los rivales que quedan adentro). Un caído no se defiende, y el daño de más puede acercarlo a morir del todo.
**A decidir:** ¿las áreas lo saltean (como si no estuviera), lo alcanzan igual (como hoy), o lo alcanzan solo si quien la tira lo elige?

**Decidido (dueño, 2026-10-27):** «los personajes con 0 HP son un cuerpo esperando a ser resucitado. Nada más.» Hecho: ningún área (flor, cono, onda,
línea), zona, trampa de área ni salto eléctrico alcanza a un caído (personaje o invocación en 0, creep derrotado): `iniciativaFueraDeJuego` en
`dueloElegirAreaMapa` (js/13), `zonaRevisarToken` y `trampaAfectados` (js/08) y `rayoCadena` (js/10). Lo que sí le sigue pasando: su cuenta de muerte
y lo que ya tenía encima (su turno). La idea de usar los consumibles de un caído quedó en `docs/pendientes.md` (Ideas del dueño).
**Agregado (dueño, 2026-10-27):** «puede que haya efectos de movimiento, de desplazamiento que los afecte, pero vamos a dejarlo a mano, no lo vamos a
programar por ahora». Un empuje, un arrastre o una atracción sobre un caído: ✋ a mano (el GM mueve el cuerpo si corresponde). El resto, como quedó.


### P226 — Colocar una trampa en la zona de alerta (naranja) de un rival (2026-10-27) ✅ decidida (2026-10-27)

Regla nueva del dueño (2026-10-27): «una trampa no se puede poner en el campo de visión directa de un enemigo»; al colocarla se ven los conos del
sigilo. Hecho: el **cono azul** no sirve (avisa y la vuelve a pedir). La **zona de alerta naranja** (en el sigilo, la que pide una tirada de
Percepción) por ahora **sí sirve**. **A decidir:** ¿se deja así, se prohíbe también, o se puede pero el rival tira Percepción para verla colocar?

**Decidido (dueño, 2026-10-27):** «la zona naranja no dispara nada de detección de trampas»: queda como está (se puede, sin tirada).

### P227 — Escudo y Vida extra: ¿lo que absorbe cuenta como daño? (2026-10-27) ✅ decidida y programada

**Dueño (2026-10-27):** «el escudo especial… a fines prácticos funciona como si fuera una barra de vida extra, que al consumirse se consumió el
escudo. Pero eso no cuenta como daño, cuenta como el escudo… una trampa que perfora uno a alguien que tiene un escudo especial, no le aplica el
veneno. Por otro lado, la vida extra de Larry sí, porque no es un escudo, es vida extra… solamente se llena cuando está full vida… me gustaría
distinguir que los escudos especiales que funcionan como una barra de HP sí frenan los efectos que solo aplican al pasar algo de daño».

**Cómo está hoy:** desde el 2026-10-07 (P170) el Escudo especial y el Excedente de vida son un solo estado, **Vida extra** (los alias se juntaron);
aparte están Shield, Envión y Barrera. Y las dos cuentas no coinciden: en el **duelo**, lo que absorbe cualquiera de ellos **cuenta** como daño (el
veneno de un arma entra); en las **trampas**, lo que absorbe cualquiera **no cuenta** (el Dardo no envenena).

**Regla nueva:** dos clases. **Escudo** (Shield, Envión, Barrera/Blindaje, Escudo especial…): lo que absorbe no es daño; si se come todo el golpe,
no entra nada de lo que pide lastimar. **Vida extra** (lo que sobra de una cura o un drenaje, como el de Larry): es vida; lo que absorbe sí es daño.
La misma cuenta en el duelo, las trampas y las zonas. **Falta:** confirmar qué va en cada clase (los ~20 ítems y habilidades que hoy dan «Vida extra»).

**Criterio ✅ (dueño, 2026-10-27: «me sirve ese criterio»):** **Vida extra** = solo lo que sobra cuando una cura o un drenaje pasa del máximo (Drenar
vida, el Colmillo de la Reina Araña). Todo lo que da «absorbe N» es un **Escudo**. Claros como escudo: Pergamino y Poción de Escudo especial, Pociones
de Cuero duro, Piel de cristal y Aguante, Shield, Envión, Barrera (Blindaje), los 5 del Escudo humano, «No siente el dolor» (El origen). **Dudosos,
llevados al dueño:** Relicario de sangre, Anillo de la siesta, Anillo del sereno, Anillo del escudo de la mañana, los Orbes de resguardo y del custodio,
Escudo de caparazón y Anillo de cáscara protectora.

**Clasificación ✅ (dueño, 2026-10-27):** «cuando se habla de vida extra es así: la vida extra solo aplica si te subiste de tu máximo; si no, es
simplemente una curación». O sea, **«Vida extra N» = te curás N y lo que pasa del máximo queda como Vida extra** (con la vida llena, son N de Vida
extra). **Vida extra:** Drenar vida, Colmillo de la Reina Araña, **Relicario de sangre** (cambia: «cada vez que matás a alguien con daño especial, te
curás 10; si te pasás de tu máximo, eso se convierte en vida extra»), **Anillo de la siesta**, **Anillo del sereno** y **Anillo del escudo de la mañana**
(siguen frenando solo su tipo de daño). **Escudo:** los Orbes de resguardo y del custodio, el Escudo de caparazón, el Anillo de cáscara protectora y
todos los «claros» de arriba. **Programado (2026-10-28):** el Relicario ya estaba; los Orbes, el Escudo de caparazón y la Cáscara ya eran escudo; los anillos de la siesta, del sereno y del escudo de la mañana pasaron a Vida extra (lo que se llevan cuenta como daño). **El Envión cambió de nombre** (dueño: «no me cierra nada el nombre»): ahora es **Arrojo** (2026-10-27; «Envión» quedó como alias).

**Relicario de sangre, efecto nuevo (dueño, 2026-10-27):** «sumale como efecto al relicario de sangre que toda curación cuenta como vida extra. Por
ejemplo, te puedes tomar una poción y que suba como vida extra hasta el final del combate. Obviamente que si te la bajan también». Con el Relicario
equipado, **cualquier curación que pase del máximo queda como Vida extra** (no se pierde), y esa Vida extra dura **hasta el «Finalizar combate»**; el daño
la gasta como siempre. A confirmar: si tiene un tope (el Drenar vida llega hasta +50 % del máximo).
**Tope ✅ (dueño, 2026-10-27):** la Vida extra del Relicario de sangre llega hasta **un 50 % por encima del máximo**, como el Drenar vida.

### P228 — El veneno de las trampas: ¿se resiste? (2026-10-27) ✅ decidida

**Dueño (2026-10-27):** «depende de cómo se ejecutan. Si el veneno es por una nube, ahí sí hay una resistencia. Si es por daño físico, siempre que
pase el daño físico, el veneno no se resiste». **Por golpe** (Aguja, Dardos envenenados, Espina de mantícora): sin tirada; entra si lastima (lo que
absorbe un escudo no cuenta, P227). **Por nube o gas** (Nube de veneno, Bomba de esporas, las zonas tóxicas): Res.Esp, como hoy. **Programado** en
la auditoría de trampas (2026-10-27). **2026-10-28 (dueño):** los Dardos quedan como el auditado (1d6+3, el veneno si lastima) y se borró la versión vieja del
📚 del GM (que se esquivaba con Evasión contra 10); la plantilla «☠ Veneno» del asistente arranca igual. La **Espina de mantícora**, por ser Rara, pasa a **2d6+3**.

### P229 — El Pacto: ¿con cuánta vida revive y en qué orden va? (2026-10-28) ✅ decidida

**Contexto:** el Pacto (dueño, 2026-10-28: «cuando alguien tiene un pacto y su hp llega a cero, revive de forma automática y queda titilando
(invulnerable) hasta el inicio de su próximo turno; el pacto se gasta») no dice con cuánta vida vuelve. **Hoy (PLACEHOLDER, `Combatiente.PACTO_VIDA_PCT`):**
con **un cuarto de la vida máxima** (mínimo 1), como el Ankh de Reencarnación. **Orden** cuando hay varias cosas que levantan: primero la Llama de Fénix
(no gasta el pacto), después el Pacto, después el Ankh del cinturón (no se gasta si lo levantó el pacto). Para confirmar o cambiar: ¿un cuarto, la mitad,
toda, 1? ¿El Pacto antes o después del Ankh?

**Dueño (2026-10-28): «correcto»** a las dos: revive con **un cuarto de la vida máxima** y el orden es **Llama de Fénix → Pacto → Ankh**. Y al revivir, **un solo
anuncio**: «Zafaste de morir: te salvó el pacto» para quien cae (en la Crónica, «X zafó de morir: lo salvó el pacto»), sin cartelito ni línea en la Mesa.

### P230 — 🧿 Mal de ojo: ¿sigue habiendo una tirada para echarlo? (2026-10-28) ✅ decidida

**Contexto:** el dueño pidió (2026-10-28) que el Mal de ojo se viva así: «el jugador tira PdG en su duelo; el rival tira "mal de ojo"; selecciona la
tirada; al jugador le aparece "fulano te tiró mal de ojo: volvé a tirar PdG y quedate con el peor resultado", botón "tirar PdG"». Antes había una
contienda previa (el PdG.Esp del creep contra la Res.Esp del personaje; si el personaje ganaba, no pasaba nada). **Hoy (programado así):** sin esa
contienda: el GM elige la tirada, se cobra el costo (el doble en turno ajeno) y el personaje la repite sí o sí. ¿Va así, o se vuelve a poner la tirada de
resistencia antes del aviso? (El Enyetar de los jugadores sigue con la contienda: si se cambia uno, ¿se cambia el otro?)

**Dueño (2026-10-28): «está bien que no tire resistencia; vamos a dejarlo así para hacer un paso menos. Debería ser bastante costoso, así que recordame eso
para corroborar».** Queda sin la contienda. Pendiente: revisar el costo (hoy 5 SP o cooldown 3; el doble en turno ajeno) — anotado en `docs/pendientes.md`.

### P231 — 🕳 Excavar: ¿bajo tierra ve? ¿Con qué arma sale? ¿Cancelar el ataque deja salir gratis? (2026-10-28) ✅ decidida

**Contexto (visto probando Excavar con la cuenta del GM, «Claude · pruebas»):**
1. El Tunelero, **moviéndose bajo tierra**, entró en un cono que tocaba a juan (en sigilo) y **lo detectó**: «juan perdió el sigilo». ¿Un creep bajo tierra
   ve (y detecta en sigilo), o mientras está abajo no ve nada hasta salir?
2. Al salir, el ataque de Excavar usa **el arma que tiene en la mano**: como venía de disparar, preguntó «¿Qué flecha?» y apuntaba con el arco a 14 casillas,
   aunque la habilidad dice «sale apuñalando» (y antes salía con la Daga). ¿Sale siempre con un arma de mano (la daga), o con la que tenga?
3. Si al salir se cancela el ataque (Esc), se le devuelve el costo y el cooldown («canceló Excavar»), **pero igual queda afuera**: salir le salió gratis.
   ¿Cancelar lo deja abajo, o salir sin atacar está bien (y entonces, ¿cuesta algo?)?

**Propuesta:** 1) bajo tierra no ve ni detecta (sale y recién ahí); 2) sale con su arma de mano (la daga), como dice el texto; 3) cancelar el ataque lo deja
abajo (no pasó nada). — sin decidir.

**Dueño (2026-10-28):** bajo tierra **ve** (detecta en sigilo, como pasó). Sale atacando **solo con un arma cuerpo a cuerpo de Tipo 4 a 10** (ni de rango ni
especial). Si se cancela el ataque al salir, **se le pregunta: ¿vuelve bajo tierra o queda afuera?** Además: mientras está bajo tierra, **un botón flotante**
abajo, donde aparece «Limpiar dados»: «⬆ Salir» y, si está pegado a un rival, también «⚔ Atacar». Y **Excavar también para jugadores**, en una clase
«Misceláneas». **Hecho:** `Combatiente.sirveParaEmerger` / `armaParaEmerger`; js/12 (creep) y `FichaAcciones.ejecutarHabilidad` + js/11 (jugador); botones en
js/46; la habilidad `miscelaneas-excavar` en `comun/skills-clase.js`. **Costos (dueño, el mismo día):** meterse, 1 No2 y 1 SP (`excavarSp`); salir atacando,
2 SP y los No2 de un ataque, con los bonos del creep: +3 PdG, +1d6 de daño, Crítico frecuente +1 y Rengo 1 turno (crítico: Rengo 2 y Lisiado 1).
Salir con el botón es **sin costo** (a confirmar). Las reglas de Firestore nuevas (la estela de un jugador, `tunel`) hay que pegarlas.


### P232 — 🏪 Los otros tamaños de tienda, con el criterio del ambulante (2026-10-28) ✅ decidida

**Contexto:** el ambulante pasó a una lista fija por sección (lo esencial) y su góndola, a cantidades por categoría (`FIJO_AMBULANTE`,
`gondolaPorCategoria`, `docs/rework-tiendas.md`). El dueño (2026-10-28): «habría que hacer un paralelismo con el resto de tamaños de local, tirame
sugerencias». Hoy pueblito…capital siguen sorteando con la receta de pesos (8–10 / 12–15 / 18–22 / 26–32 piezas por sección).

**Propuesta (sin decidir):** cada tamaño = un **núcleo fijo** que crece (más armas de familias distintas, más defensivas distintas, la utilitaria) +
**un resto al azar** con la receta de siempre, cada vez más grande; los totales quedan como hoy. Góndola por categoría que crece con el tamaño
(pergaminos, trampas, pociones de otros usos, munición, enfermería; la capital, todo). Un lugar del núcleo sin ítem: en el ambulante queda vacío; en
los demás, se rellena con la receta. Detalle de los números en la conversación del 2026-10-28.

**Dueño (2026-10-28):** «así» (base fija más un resto al azar), «va así» (rellenar el lugar vacío fuera del ambulante) y el carcaj también en el
pueblito. **Hecho** (7d79a3af): `FIJO_POR_TAMANO` y `gondolaPorCategoria` en `comun/generador-tiendas.js`; la capital, 8 por categoría (con «todo lo
que haya» daba 236). Detalle en `docs/rework-tiendas.md`.


### P233 — ↩ Cancelar el duelo de una habilidad que ya se cobró (2026-10-29) ✅ decidida

**Contexto:** probando el modo SP de los creeps. Una habilidad que va al duelo (Disparo señalador, Excavar…) cobra su SP, sus No2 y su cooldown al
ejecutarla, antes del duelo. Si el duelo se cancela antes de tirar, no se devuelve nada ni se pregunta. Con un ataque común, en cambio, «Cancelar duelo»
pregunta «¿Cuenta como un ataque hecho?» y, si no cuenta, devuelve los No2 (2026-10-15). Desde hoy está además «✋ Terminar a mano», que a propósito no
devuelve nada.

**Propuesta (sin decidir):** el mismo criterio que el ataque: al cancelar el duelo de una habilidad ya cobrada, preguntar «¿Cuenta como usada?»; si no
cuenta, devolver lo que pagó (SP, No2, vida) y sacarle el cooldown.

**Dueño (2026-10-29):** «está bien, me parece bien que preguntes si se cobra o no». **Hecho** (34d5e76c): la pantalla que ejecuta la habilidad anota lo
que pagó (`Duelo.pagoHab`) y el duelo lo lleva (`ataque.pagoHab`); «Cancelar» pregunta «¿Cuenta como usada?» y, si no, quien maneja al atacante lo
devuelve (gancho `devolverHab` de CreepDuelo, FichaDuelo e InvDuelo). Probado con el Tunelero: «se le devolvió 4 No2, 2 SP». También desde GM Tools suelto
(9a874b70, probado: 8 → 4 No2 y cooldown 3; «No cuenta» → 8 No2 y cooldown 0).


### P234 — 🪝 Arrastrar: si lo engancha pero no hay por dónde traerlo, ¿le pega igual? (2026-10-30) ✅

**Contexto:** probando el empate del gancho en el mapa (Warrior contra juan, con el Tanque en el medio). Enganchó, empató la fuerza, ganó
piedra, papel o tijera y… no había casilla libre para traerlo: la Crónica dijo «No hay por dónde traerlo: queda donde está». Hoy el código igual
abre el duelo del golpe (como si lo hubiera traído), y la Mesa dice «lo trae y le pega».

**Propuesta (sin decidir):** si no lo puede mover ni un casillero, no hay golpe (como cuando pierde la fuerza: «no pasa nada») y la Mesa lo dice
así; si lo mueve aunque sea uno y queda pegado, le pega. Alternativa: le pega igual (el gancho ya lo tiene agarrado).

**✅ Decidido (dueño, 2026-10-30):** «tiene que haber un camino libre. Si hay cualquier obstáculo entre medio, no se puede tirar la habilidad, y
si el obstáculo roza, ahí lo decide la mesa. Es como un proyectil.» El gancho usa la línea de tiro de los disparos (`vtt-hexgrid/js/78`,
`arrastrarLinea`): tapada → «Elegir otro» sin gastar nada (salida a mano: «Ignorar obstáculo»); roza → «Pasa» / «No pasa». Con la línea libre
siempre hay por dónde traerlo (salvo una trampa del camino, que lo frena ahí), así que el caso de la pregunta ya no se da.

### P235 — 🥷 Oportunidad de un rival escondido: ¿se frena y se lo nombra? (2026-10-30) ✅

**Contexto:** probando el ataque de oportunidad desde el sigilo: el Warrior estaba en sigilo a la espalda de juan y juan se alejó. Al jugador le salió
al centro «Te alejás de Warrior (prueba)… esperando a ver si aprovecha» y en la Mesa «juan se alejó de Warrior (prueba): posible ataque de
oportunidad». O sea, el juego delata al escondido (su nombre y que está ahí), aunque el GM después decida no atacar.

**Propuesta (sin decidir):** si quien se aleja no ve al rival (sigilo, oculto, niebla), no se frena ni se avisa nada: al GM (o a quien maneje al
escondido) le sale la pregunta en silencio y, si ataca, recién ahí se revela (el duelo ya dice «desde el sigilo»). Alternativa: se frena igual pero
sin nombre («algo se mueve a tu espalda…»).

**✅ Decidido (dueño, 2026-10-30):** «tu propuesta me parece bien. Que solo avises si la persona decide hacer el ataque de oportunidad.» Hecho en
`vtt-hexgrid/js/17-oportunidad.js` (`oportunidadSecretas`, `datos.secreto`): no frena ni avisa; la pregunta en silencio a quien maneja al escondido; si ataca,
se abre el duelo y queda en la Mesa y la Crónica (y quien se alejó recibe «¡… te ataca de oportunidad desde las sombras!»); si no, ningún rastro.

### P236 — ¿Perfora como habilidad pasiva? ¿Cuánto vale contra «+1 al daño»? (2026-10-30) ✅ pasiva Perforante, Perfora 2 por 1 Job

**Contexto:** el dueño, al diseñar la Rata de galería: «perfora armadura podría ser una habilidad pasiva… si hay una pasiva que da más uno al daño, no sé
si perfora uno es igual, mejor o peor». La Perfora N **no se suma**: es un piso (N puntos pasan siempre la Defensa; si el golpe ya pasa más, no cambia
nada; `Combatiente.perforaPasa`). Así que vale **menos** que +N al daño: solo sirve cuando la Defensa frenaría casi todo (Petro, Defensa 12), no hace
nada en un crítico (ya ignora la Defensa) y el +1 al daño sí se multiplica en el crítico. Su gracia: asegura que el golpe lastime, y con eso entran los
efectos «si lo lastima» (veneno). Propuesta: una pasiva de 1 Job con **Perfora 2** (al lado de Golpe fuerte, +1 al daño). Falta: que el dueño decida y
programarla (los estados ya traen `perforaGolpe`, como Armas perforantes).
**Decidido (dueño, 2026-10-30: «respecto a la pasiva con perfora, hacemos como decís vos»)** y programado: pasiva **Perforante** (1 Job, `comun/pasivas.js`)
que da el estado permanente **Perforante** (`perforaGolpe: 2`, `comun/estados-presets.js`); el mapa la suma a la Perfora del arma (js/13,
`Combatiente.perforaDeEstados`). Falta probarla en el mapa.

### P237 — La XP de un creep repartida en sus partes (nivel, habilidades, pasivas, equipo) (2026-10-31) ✅ la propuesta, programada

**Contexto:** el dueño, 2026-10-31: «esa proporción de experiencia me parece bien en principio… me gustaría que esté distribuida en nivel de creep,
cantidad de habilidades, habilidades pasivas, equipo; que cada elemento que se le sume, sume un poquito más de experiencia… evaluar cuáles son los
estándares para diseñar creeps por nivel… todos los creeps tengan por estándar una habilidad pasiva incluida y contemplada; si un GM le quiere agregar una
pasiva más, está bien, solo que ese creep va a dar más experiencia». Hoy la XP sale solo del nivel (`xpBasePorNivel`: 40/90/150/220/300).
**El estándar por nivel** (ya decidido en `creeps-humanoides.md`, más la pasiva nueva): atributos 33 + 3 por nivel; habilidades nivel + 1; **1 pasiva**;
equipo: N1 arma + 2 Comunes · N2 las manos + 4 Comunes · N3 + 4 Comunes y 1 Buena · N4 + 3 Comunes y 2 Buenas · N5 + 3 Comunes y 3 Buenas.
**Propuesta de Claude:** un creep estándar da exactamente la XP de hoy, repartida: **50 % el nivel** (atributos), **35 % habilidades + pasiva** (cada una
vale lo mismo: la parte ÷ (nivel + 2)), **15 % el equipo** (en puntos: Común 1, Buena 2, Raro 3; estándar N1 3 · N2 5 · N3 7 · N4 8 · N5 10, el arma
cuenta). Cada habilidad, pasiva o punto de equipo de más suma su parte; de menos, resta. Ejemplos: N3 (150) = 75 + 10,5 por habilidad/pasiva + 3,2 por
punto de equipo; N5 (300) = 150 + 15 + 4,5. La Rata de la grieta (N3: 4 habilidades, 1 pasiva, arma Buena + 4 Comunes = 6 puntos) daría ~147; con una
pasiva más, ~157.
**Falta decidir:** si se reparte así o se suma encima de lo de hoy; los porcentajes; si lo de menos resta; si cuentan los puntos de atributo de más; el
jefe (hoy duplica oro y trofeo, no XP); y dónde se ve el desglose (el paso Recompensas del asistente y «Batalla terminada»).
**Decidido (dueño, 2026-10-31: «podemos partir de ahí; si te parece, queda más o menos bien»)** y programado: la propuesta tal cual (repartida, 50/35/15,
lo de menos resta). Lo que no se definió queda como estaba: los puntos de atributo no cuentan y el jefe no da más XP. `CombateFin.xpDeCreep(sc)` /
`xpDesgloseTxt` (comun/combate-fin.js), en «Batalla terminada», en el estimado del grupo y en el paso Recompensas del asistente (con el desglose).
**Atributos y jefe (dueño, el mismo día: «los puntos de atributo además pueden sumar, aunque generalmente no los usamos; y el jefe da un 25 % más»):** el
50 % del nivel se reparte entre los puntos de atributo del presupuesto (33 + 3 por nivel): cada punto de más suma esa parte (N3: 75 ÷ 39 ≈ 1,9) y cada
uno de menos la resta; un jefe da el total × 1,25 (`XP_JEFE`).

### P238 — 🪱 Sanguijuela: si quien la lanzó está caído o ya no está en el mapa, ¿qué pasa con la cura? (2026-11-03) ✅

**Contexto:** desde el 2026-11-03 (dueño: «toda curación a alguien con una sanguijuela le va al debuffer. Y si tiene full vida, le va como vida extra»),
la cura que recibiría el portador se la lleva quien lanzó la Sanguijuela. Caso borde: el lanzador está caído (0 de vida) o su token ya no está.
**Decidido (dueño, 2026-11-03: «claro que la cura se pierde simplemente»):** la cura se pierde — al portador tampoco le entra. Programado
(`Combatiente.repartoCuraRobada`: caído → `perdida`; un creep que ya no existe, el aviso lo descarta con una línea en la Mesa).

### P239 — ❤ Una sola Vida extra, venga de donde venga (2026-11-03) ✅

**Contexto:** en la prueba del mapa, el Maldito lleno se robó dos curas (25 y 5) y le quedaron dos estados «Vida extra 25» y «Vida extra 5» (desde
el 2026-10-07 cada Vida extra quedaba aparte, con su duración). Dueño: «la vida extra debería ser la misma independientemente si viene de la
Sanguijuela o no… un valor que, independientemente de su fuente, debería mostrarse igual».
**Decidido y programado** (`Combatiente.sumarVidaExtra` / `juntarVidaExtra` / la rama de Vida extra de `agregarEstado`): la Vida extra común es **un
solo estado** «Vida extra N» por personaje, creep o invocación; toda fuente suma ahí (Relicario, Drenar vida, la Sanguijuela, Escudo arcano y los
efectos que dan «Vida extra», el Anillo de la siesta, a mano). Al juntar dos: **dura lo de la más larga** (permanente si alguna lo es; si no, los
turnos más altos) y **se va al terminar el combate solo si todas se iban** (criterio de Claude: la más simple que no hace perder vida de más). Los
**topes** (+50 % del Relicario y del Drenar vida) se siguen midiendo sobre el total. El **Anillo de la siesta** sigue sin sumarse de descanso en
descanso: al descansar, la Vida extra queda en lo que tenía o en la del anillo, lo que sea más. **No se juntan** los escudos de los anillos del sereno
y de la mañana (solo contra un tipo de daño) ni los escudos que no son Vida extra (Arrojo, Orbe de resguardo, Armadura mágica…). Las guardadas aparte
se juntan solas al empezar el turno de quien las tiene.

### P240 ✅ — 💪 ¿El escudo atado al antebrazo vale también con un arma a dos manos? (2026-11-03)

**✅ Decidida (dueño, 2026-11-03): «Sí, un escudo puede ir con un arma de dos manos.»** Queda como está programado (no ocupa la mano).

**Contexto:** el dueño pidió el rasgo «Atado al antebrazo» para escudos (2026-11-03: «alguien que tiene dos armas no puede tener escudo, salvo la
excepcionalidad de un escudo que se ate en el antebrazo… que sea bastante bueno»): el escudo no ocupa la mano, así que entra con dos armas. Quedó
programado como «no ocupa la mano» en general (`Combatiente.manosQueOcupa`), así que **hoy también entra con un arma a dos manos**.
**Pregunta:** ¿se deja así (dos manos + escudo atado) o se limita a las armas de una mano? Claude propuso «sí, porque va atado y no se agarra», pero
el dueño todavía no lo decidió.

### P241 ✅ — 🪤 La dificultad de una trampa puesta por habilidad: ¿tirada al colocar o valor fijo? (2026-11-03)
Hoy la dificultad es el **valor fijo** de la Destreza de quien la pone (las compradas, el mínimo por calidad: 7 / 9 / 11), y solo tira el que la pisa.
Opciones: A) valor fijo; B) tirada al colocar; C) tirada al colocar con ventaja. **Decidido (dueño, 2026-11-03): la A, «vamos con la recomendación A»** —
la trampa ya paga un costo con resultado incierto (puede que nadie la pise); el valor fijo compensa ese riesgo. No cambia nada del código.


### ✅ P242 — 💚 Manos de curandero: ¿suma también a las curas por turno? (2026-11-06) — RESUELTA
**✅ Decisión del dueño (2026-11-06): «+5 en curas directas o individuales y +2 en curas en área y regeneraciones; y que también aplique a
pergaminos y a pociones».** Aplicado: a uno (Sanar, Purificar, varitas/armas que curan, Segundo aliento, una poción) +5; en área (la Oleada,
cada curado de un sub-duelo de área) y por turno (cada pulso del Círculo y del Aura sanadora, cada turno de una Regeneración que da —el Bálsamo, un
pergamino de Regeneración, también a cada aliado del pergamino de grupo—) +2. La Transfusión, no. Texto viejo de la pregunta:
La pasiva **Manos de curandero** (dueño, 2026-11-06: «+1 me parece muy poco, probemos +5») suma **+5 a cada cura directa** que da quien la tiene:
las curas de habilidades y armas que pasan por el duelo (Sanar, Oleada sanadora —+5 a cada curado—, Purificar, la Varita de cura y las curas de
clase con `cura`) y las que se hace él mismo (el Segundo aliento, la cura sobre sí). **No** suma (por ahora) a las curas **por turno**:
Regeneración, Bálsamo, el Círculo de sanación y el Aura sanadora (cada pulso), ni a la Transfusión (no es una cura: pasa vida) ni a las pociones.
**Pregunta para el dueño:** ¿las curas por turno también deberían llevar el +5 (en cada pulso, o solo en el primero)? Hoy, con +5 en cada pulso,
un Aura sanadora de 4 pulsos daría +20 por aliado.

### ✅ P243 — 🔀 Intercambio arcano: ¿un aliado Inamovible tira su chance? (2026-11-18, Claude)
**✅ Decidido (dueño, 2026-11-19: «está bien. con un rival debe aparecer el recordatorio de que el rival es inamovible (no debería poder moverlo)»)**: el aliado acepta el cambio sin tirar; con un rival Inamovible tiene que aparecer el recordatorio de que es Inamovible (si su Inamovible aguanta, no se mueve nadie). A la cola: revisar que el recordatorio salga.
El Intercambio arcano (M4 Arcano nivel 5) reusa el cambio de lugar de «Cambiar de lugar», donde un rival **Inamovible** (las Botas de estibador,
por ejemplo) tira su chance y, si le sale, no se mueve nadie. La skill aprobada no dice qué pasa con un aliado Inamovible. **Elegido lo más simple
mientras tanto**: a un rival, el Inamovible tira su chance como en Cambiar de lugar; a un aliado, no (el aliado acepta el cambio, igual que le entra
sin tirada). **Pregunta para el dueño:** ¿está bien así, o el Inamovible también frena el cambio con un aliado?

### ✅ P244 — 😇 Renovar el Pacto: los detalles chicos (2026-11-19, Claude)
**✅ Decidido (dueño, 2026-11-19, en la compu: «bien, renovarlo desde el token como gm me gustó cómo quedó. Técnicamente también debería poderse quitar. Desde el mismo lugar no estaría mal»)**: los tres detalles quedan como están; el botón sigue en el menú «⋯» del token; se suma **quitar el Pacto** desde el mismo menú. A la cola.
Al programar «Renovar el Pacto» (cola de programación, 2026-11-19) quedaron tres cosas que el pedido no decía. **Elegido mientras tanto**: (1) el botón
😇 del menú del token sale **solo con el Pacto gastado** (con el Pacto activo no hay nada que renovar); (2) en la ficha, el cartel «El Pacto lo renueva el GM
cuando la historia lo da. ¿Lo cambiás igual?» sale solo al pasarlo de «No» a «Sí» y solo al jugador (si lo marca el GM, se renueva sin preguntar y la
línea dice «El GM le renovó el Pacto a…»); (3) pasarlo a mano de «Sí» a «No» no pregunta ni deja línea en la Mesa (como antes). **Pregunta para el
dueño:** ¿está bien así, o querés el botón también con el Pacto activo, o una línea en la Mesa cuando alguien lo saca a mano?

### ✅ P245 — 🎲 El daño de una zona que tira el dueño de quien la creó: los casos raros (2026-11-19, Claude)
**✅ Decidido (dueño, 2026-11-19: «me parece bien, con una salvedad… un daño fijo sin dados… igual tiene que comunicarse, sobre todo la persona afectada. Si te entra un daño directo, te tiene que aparecer una notificación que diga, te ingresó tanto de daño por tal razón»)**: lo oculto sale solo y la zona puesta a mano la tira el jugador, como quedó; el daño fijo se aplica directo pero con un aviso al afectado («Te entraron N de daño por <zona>»). A la cola.
Al programar que el daño de las zonas con cartel lo tire, en el cuadro del duelo, quien maneja a quien creó la zona (#9 de `auditoria-tiradas.md`),
quedaron casos que el pedido no decía. **Elegido mientras tanto**: (1) si el que entra está **oculto** (el GM lo escondió), el cuadro del duelo lo
delataría: el daño sigue saliendo solo, como antes (igual que las chances con un token oculto); (2) una zona que un jugador puso **a mano** (sin un
personaje detrás) la tira él, a nombre de su primer personaje; (3) un daño **sin dados** (un número fijo, o «la diferencia» sola) no se tira: se
aplica directo, como antes; (4) lo aplica el camino de siempre del cuadro del duelo («💔 Aplicar el daño» del que lo recibe), con la Defensa, la
Defensa especial (solo en las zonas de habilidad o con elemento, como antes), las resistencias y la Suela gruesa de lo que se pisa. **Pregunta para el
dueño:** ¿está bien así, o preferís otra cosa en alguno de estos casos?

### ✅ P246 — 📣 Otros daños directos que entran sin aviso al afectado (2026-11-19, Claude)
**✅ Decidido (dueño, 2026-11-19: «ponele a todos el mismo aviso»)**: los seis daños directos de la lista llevan el mismo aviso al afectado que el daño fijo de las zonas («Te entraron N de daño por …»). **✅ Hecho (2026-11-19)**: una sola función para todos, `danoDirectoAvisar` (`vtt-hexgrid/js/08`, la misma del daño fijo de las zonas), con la cuenta, la línea en la Mesa, la Crónica y el Aviso al centro con «Entendido» para quien maneja al que lo recibe (el GM, en tercera persona, para un creep). Si llegan dos avisos juntos, el segundo espera a que se cierre el primero. Probados en el mapa: Terreno incendiado (al entrar y en el Mantenimiento), Maldición tormentosa, Tendón cortado, Escudo humano, Espejito y el salto del rayo por el agua. Sin probar en el mapa (anotado en `pruebas-en-el-mapa.md`): el Orbe salvaje con 1 (el d6 sale al azar; usa el mismo camino que el Espejito). Los saltos de una varita o del Relámpago se resuelven cada uno en su propio cuadro del duelo, que ya se ve; el aviso nuevo es para los saltos sueltos (el rayo por el agua y la flecha que salta).
Al sumar el aviso del daño fijo de una zona (P245) se revisaron los otros daños que el mapa aplica solo. **No se tocaron**; hoy se cuentan solo en la
Mesa (a veces en rojo) y un toast en la pantalla que los aplica, sin el Aviso al centro para quien maneja al que lo recibe: (1) 🔥 **Terreno incendiado**
al entrar y en cada Mantenimiento (`fuegoEntrada` / `fuegoMantenimiento`, js/08); (2) ⛈ **Maldición tormentosa** al moverse (`tormentaAlMoverse`,
js/08); (3) 🦵 **Tendón cortado** al caminar sangrando (`tendonAlMoverse`, js/107); (4) 🛡 **Miti-Miti / Escudo humano**: lo que se lleva quien protege
(`mitiMitiCobrar`, js/10); (5) ⚡ los saltos del **Relámpago en cadena** (`rayoCadenaAplicar`, js/10: Mesa y Crónica); (6) 🪞🔮 el **Espejito** y el
**Orbe salvaje** con 1, que le pegan a quien atacó (js/53). Las Espinas y el Espejo se ven en el cuadro del duelo; las trampas y el Escudo elemental ya
tienen su cartel para la víctima. En los tres primeros, casi siempre los aplica la pantalla de quien maneja al que lo recibe (la que lo movió), salvo
con el GM con 🎮 el control. **Pregunta para el dueño:** ¿les sumamos el mismo aviso («Te entraron N de daño por…») a todos, a algunos, o así está bien?

### P247 — 🪵 Un tótem o un estandarte, ¿cuenta para «Flanqueado» y para «Pasos a tu espalda»? (2026-11-19, Claude)
Probando el Tótem de silencio del D4 en «Claude · pruebas 2»: al clavarlo detrás de Blanco J1 b, a Jugador 1 le salió «👂 Pasos a tu espalda · Blanco J1 b
oye a Tótem de silencio de Control mental 4 acercarse por la espalda… ¡Flanqueado!» (`vtt-hexgrid/js/49-darse-vuelta.js`). **Arreglado** lo evidente: un
objeto inerte (tótem, estandarte: `esInerte`, js/73) no camina, así que ya no da «Pasos a tu espalda». **Queda la duda:** un tótem o un estandarte
**pegado** a alguien, ¿cuenta como «está enfrentando a un rival» (`vueltaFlanco`)? Hoy sí: con un tótem pegado de frente, si otro rival se le acerca por
atrás no se le ofrece darse vuelta (sale «Flanqueado»). Propuesta de Claude: que no cuente (un objeto no lo tiene ocupado); sin tocar hasta que decida el dueño.


### P248 — ✅ 🔨 Maestría en armas pesadas: ¿las maestrías de las otras familias? (2026-11-20, Claude)
La pasiva nueva (dueño: «da +2 a pdg en armas de tipo 10, y además da +1 al parry con ese tipo de armas», `comun/pasivas.js`) quedó con **jobCosto 1**
(confirmado por el dueño el mismo día). Para el Parry se sumó el stat `parryt10` («Parry con contundentes»): se suma solo al parar con un arma de Tipo 10,
nunca con un escudo ni con otra arma, y el asistente de ítems lo ofrece como bono. La cuenta (`Combatiente.parryExtraArma`) ya sirve para `parryt4/6/8`,
pero no se registraron (dueño: solo lo de Tipo 10 por ahora). **Para el dueño:** ¿querés las maestrías de las otras familias (Tipo 4, 6 y 8)?
**✅ Resuelta (2026-11-20):** sí; el dueño definió las cinco (punzantes, cortantes, hachas, arcos y ballestas) y quedaron programadas — ver P253 y P260.

### P249 — 🐝 Táctica de enjambre: ¿también el PdG especial y los ataques con habilidad? (2026-11-20, Claude)
La pasiva nueva (dueño: «tenés +1 a la pdg por cada aliado adyacente. cuesta 2 puntos de job», `comun/pasivas.js`, stat `enjambre`) quedó, **mientras
tanto, con lo mínimo**: suma solo al **PdG común** y solo en los **ataques con arma** (el normal, el de una habilidad «con tu arma» como Pegar fuerte,
el contraataque y el de oportunidad), +1 por cada aliado pegado a quien ataca, **sin tope**, contado al abrirse el duelo. No suma al PdG.Esp (hechizos),
ni a las habilidades que no pegan con el arma, ni a los daños sueltos. Los aliados son los de la Patota (mismo bando, con ficha, en pie, no bajo
tierra): cuentan también las invocaciones y los que están escondidos; un tótem o estandarte con ficha también cuenta. Si se compra dos veces, da +2 por
aliado. No hay indicador sobre el token: se ve en el cuadro del duelo y en la tirada. **Para el dueño:** ¿la querés también para el PdG.Esp / los
hechizos? ¿Con algún tope? ¿Los objetos inertes (tótem, estandarte) cuentan como aliado?

### P250 — ✅ 🏹 Carcaj incluido: detalles que quedaron elegidos «mientras tanto» (2026-11-20, Claude)
El carcaj incluido (dueño: «que cualquier jugador tenga por default un carcaj de 5 slot para virotes/flechas especiales incluído, sin peso adicional,
por cargar cualquier arco o ballesta»; `comun/ficha-equipo.js`) quedó así, **mientras tanto**: (a) el **Carcaj integrado +N** de una ballesta también
le suma al incluido (5 + N), igual que a uno de verdad; (b) con un carcaj de verdad puesto vale **solo** ese (no se suman los 5 del incluido);
(c) si el arco se le cae o se lo sacan por un camino que no es «Sacar» (desarme, soltarlo en el mapa), las flechas del incluido **quedan guardadas**
y se ven en Equipo como «Carcaj incluido (sin arco ni ballesta)» con «→ Mochila»: al volver a equipar un arco siguen ahí; (d) **«Cargar todo lo que
entre» y «Vaciar a la mochila»** cobran, en combate, una acción de equipar **por cada clase** de flecha que se mueve (la misma regla que pasarlas de
a una); (e) al comprar un arco se sigue regalando el **Carcaj de cuero (10)** si no tenía ninguno, y su texto del catálogo («Viene con cada arco o
ballesta que se compra») no se tocó. **Para el dueño:** ¿está bien así? ¿El Carcaj de cuero se sigue regalando con cada arco, ahora que hay uno incluido?
**✅ Decidido (dueño, 2026-11-20):** «NO»: el **Carcaj de cuero ya no se regala** con cada arco o ballesta (se compra aparte: es el de 10 lugares; todo
arco o ballesta trae el incluido de 5), y **con un carcaj de verdad puesto vale solo ese** (b). Aplicado el mismo día (`comun/ficha-tienda.js`, texto
del Carcaj de cuero en `comun/catalogo.js`); a quien ya tenía uno regalado no se le saca. Lo demás (a, c, d) queda como está.

### P251 — ☥ ¿Con qué volvés?: detalles que quedaron elegidos «mientras tanto» (2026-11-20, Claude)
Con más de una forma de volver (Pacto, Ankh de Reencarnación en el cinturón, Llama de Fénix) ahora elige quien maneja al personaje. Quedó así,
**mientras tanto**: (a) mientras no elige está **caído como cualquier caído**: los 5 turnos para morir corren igual (no se frenan por tener opciones);
(b) un Ankh **en la mochila** no cuenta como opción (como siempre: solo el del cinturón se usa solo; el de la mochila, con su botón Consumir);
(c) si mientras está caído se queda con **una sola** forma (por ejemplo le quitan el Pacto), esa se usa sola en la próxima revisión, como siempre con
una sola; (d) al GM el cartel le sale solo únicamente si tiene 🎮 el control; si no, elige por el jugador con el ☥ del token cuando quiera (la Mesa le
avisa que hay alguien eligiendo); (e) con una sola forma **no se pregunta** (ni «¿querés usar tu Ankh?»): automático. **Para el dueño:** ¿está bien así?
¿Los turnos para morir tendrían que esperar mientras elige?

### P252 — 🌿 Al terminar «Finalizar combate», ¿se limpia también el orden de turnos? (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** «sí, la lista de iniciativa se limpia al terminar el combate» (en la cola).
> ✅ **Hecho (2026-11-22):** al terminar el combate se vacía el orden de turnos (`TokensAuto.limpiarIniciativa`); el interruptor a mano no lo toca.
Desde el 2026-11-20, cuando el proceso de «🏁 Finalizar combate» termina (se cierra el botín, o se publica sin ítems), el mapa publicado vuelve solo a
modo narrativo, igual que si el GM tocara el interruptor. **El interruptor no limpia el orden de turnos** (si había uno armado, la lista queda como
estaba y el GM la borra con «Limpiar»), así que el cambio automático **tampoco lo limpia**: se eligió lo más conservador, no borrar nada que el GM no
haya pedido. **Para el dueño:** ¿querés que al terminar el combate también se limpie sola la lista del orden de turnos (y, en ese caso, también al
pasar a narrativo a mano con el interruptor)?

### P253 — ✅ ⚔ Maestrías de Tipo 4, 6 y 8: lo que quedó sin definir (2026-11-20, Claude)
El dueño definió las tres (ver `docs/cola-de-pruebas.md`): punzantes melee (+1 daño, +2 PdG en oportunidad), cortantes (+1 Parry, +1 Bloqueo, +1 PdG
en contraataque) y hachas (el segundo ataque del turno cuesta 2 No2 menos). **(a) ✅ la de hachas cuesta 1 Job** (dueño, 2026-11-20). ~~quedó en
2, provisorio~~ **(b) ✅ de rango, dos maestrías** (dueño, 2026-11-20): arcos = +1 PdG y +2 Crítico potente; ballestas = +1 PdG y Perfora +1; 1 Job cada una.
**✅ Resuelta (2026-11-20):** programadas con los ajustes del dueño (punzantes: +1 al daño, +1 PdG en oportunidad —ya no +2— y +1 PdG por la espalda;
hachas: 2 No2 menos desde el segundo ataque y +1 Bloqueo). Lo que quedó elegido «mientras tanto» al programarlas: P260.

### P254 — 👁 Revelar a mano lo oculto: lo que quedó elegido «mientras tanto» (2026-11-20, Claude)
Al programar «👁 Revelar» (`docs/cola-de-pruebas.md`; `vtt-hexgrid/js/122-revelar.js`) se eligió lo más conservador. **Para el dueño:**
**(a) Un jugador revela solo LO SUYO** (la trampa que puso él o un personaje que maneja; su token en sigilo). No revela la trampa de otro jugador
(aunque la vea, por ser del mismo bando) ni nada que no vea. ¿Está bien, o cualquier jugador debería poder revelar las trampas de su bando?
**(b) «🙈 Volver a ocultar» una trampa es solo del GM.** Un jugador que reveló su trampa no la puede volver a esconder (se lo pide al GM).
**(c) El GM revela lo que VE.** Las trampas de los jugadores el GM no las ve (regla del 2026-09-30: se entera de que la pusieron, no de dónde), y
el «👁 Revelar lo oculto» del menú del ojo le muestra a los personajes en sigilo pero NO esas trampas. ¿Tendría que mostrárselas también?
**(d) Revelar a mano a alguien en sigilo le saca el estado y nada más**: sin tirada y **sin el «Marcado» 2 turnos** de cuando lo descubren
(ese es de la detección de verdad). Si el GM lo quiere marcado, se lo pone con «+ Estado». ¿O revelar a mano debería marcarlo también?
**(e) Bajo tierra no tiene «Revelar»**: no está oculto del todo (se ve el montículo) y sale con su habilidad. ¿Hace falta un «sacarlo a mano»?
**(f) No hay «detectada solo por Fulano»:** hoy una trampa detectada la ven todos (`descubierta`), así que revelar es siempre «a todos».
**✅ Respuestas del dueño (2026-11-20):** (a) correcto. (b) correcto. (c) correcto que el GM no vea las trampas de los jugadores, **pero el «👁 Revelar
lo oculto» del menú del ojo SÍ se las tiene que mostrar** (en la cola). (d) correcto: revelar a mano no deja Marcado. (f) correcto, revelar es para todos;
queda como conversación de diseño pendiente poder revelar solo para un jugador (`docs/pendientes.md` §4). (e) sin responder. Además: el botón de revelar
una trampa va como circulito que sale de la propia trampa, y el 👁 de un token oculto por el GM vuelve adentro del «⋯» (en la cola).

### P255 — 🙈 Lo que hace alguien que no se ve: lo que quedó elegido y la propuesta de «percibís algo raro» (2026-11-20, Claude)

Contexto: el dueño pidió que un creep en sigilo (o en la niebla, u oculto) no quede delatado por la Mesa ni por la Crónica (`docs/cola-de-pruebas.md`,
«🐀 Un creep en sigilo…»). Quedó un solo criterio (`comun/no-visto.js` + `vtt-hexgrid/js/29`): un texto que nombra a un creep que el jugador no ve
no lo nombra. Al aplicarlo hubo que elegir algunas cosas; quedan así salvo que el dueño diga otra cosa:

**(a) «Acción incierta», ahora sin nombre.** Desde el 2026-10-09 (idea de Pablo) un creep conocido que no se ve dejaba «🎭 Rata de la grieta está
realizando una acción incierta». Eso era justo lo que delataba. Ahora dice «🎭 Alguien está realizando una acción incierta» (y varias líneas seguidas
de una misma acción cuentan como una sola). De un creep que nunca vieron no sale nada. ¿Está bien que quede «Alguien…», o preferís que no salga nada
tampoco de los conocidos?

**(b) El cuadro del duelo sí lo nombra.** Si un creep que no se ve ataca (o le tira una habilidad) a un personaje, a todos se les abre el cuadro del
duelo con su nombre («ATACA Rata de la grieta. 2»). Con un ataque es la regla de siempre (atacar saca del sigilo y lo deja delatado en esa casilla).
Con una habilidad que no es un ataque (un mal de ojo desde la niebla, por ejemplo) hoy también lo nombra. No se tocó. ¿Tendría que decir «Alguien»
hasta que se lo vea?

**(c) El orden de turnos.** Un creep que ya vieron conserva su fila con su nombre aunque se esconda (decisión del 2026-10-09), y se marca cuando le
toca. No dice dónde está, pero sí que sigue en juego y cuándo actúa. No se tocó (la tarjeta «Empieza el turno de…» de la Crónica sí se esconde).

**(d) Del otro lado: un personaje en sigilo visto por el GM.** El GM no ve el token, pero en su Mesa y su Crónica sí lee todo lo que ese personaje
tira o hace, con nombre (salvo colocar una trampa, que ya le sale «acción incierta»). No se tocó: el GM modera y resuelve las tiradas. ¿Querés que al
GM también le salga «Alguien…» de un jugador en sigilo?

**(e) Al entrar de nuevo al mapa**, las líneas viejas de la Mesa se vuelven a decidir con lo que se ve en ese momento: lo que hizo una rata cuando
estaba a la vista puede quedar como «Alguien…» si ahora está escondida. (Sin recargar, cada línea queda como salió.)

**(f) Propuesta, sin programar: «percibís algo raro → tirada de Percepción».** Hoy ya existe para moverse (el escondido que camina por la zona de
alerta de un rival, o el rival que termina su movimiento con un escondido en su zona de alerta: «Fulano siente un movimiento extraño…», con la
Percepción siempre incierta). Lo que se podría sumar, con la misma tirada y el mismo cartel (nunca dice quién, qué ni dónde):
1. **Usar una habilidad ruidosa estando escondido** (el Chillido que llama a otra rata, un grito, un golpe al piso): tirada para quien lo tenga en su
   zona de alerta. *Recomendado.* Haría falta una marca «hace ruido» en la habilidad.
2. **La Polvareda / Bomba de humo desde donde no se ve**: la nube ya se ve; no hace falta tirada. *No recomendado.*
3. **Colocar una trampa** a la vista de un rival (en su zona de alerta): tirada; si la gana, ve la trampa (no a quien la puso). *Recomendado.*
4. **Recibir daño estando escondido** (pisar fuego, una zona, un área que lo alcanza): se queja. Tirada para los que estén a 3 casillas o menos.
   *Recomendado para el daño; para un estado que no duele, no.*
5. **Curarse, tomar una poción, cambiar de arma, tiradas sueltas del GM, cooldowns, su Mantenimiento**: nada. *No recomendado: es ruido para la mesa.*
6. **Empezar su turno pegado a un personaje** (a 1 casilla, fuera del cono): una tirada por turno. *Para pensar: puede ser mucho.*
7. **Llamar refuerzos**: el que llega aparece a la vista si cae a la vista; el que llamó, como el punto 1.
Si gana la Percepción, lo de siempre: el escondido tira su Sigilo y, si pierde, queda a la vista.
**✅ Respuestas del dueño (2026-11-20):** (a) «Alguien está realizando una acción incierta» está bien. (b) El cuadro del duelo nombra a quien ataca
desde donde no se ve: está bien, «al atacar se revela su posición». (c) El orden de turnos mantiene la fila del creep conocido que se escondió:
correcto. Lo de «percibís algo raro» por habilidades ruidosas: «por ahora afuera». (d) y (e) sin responder; quedan como están.

### P256 — ☥ Al resucitar se van los estados: lo que quedó elegido «mientras tanto» (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** (a), (c), (e) y (g) «correcto», como están. (i): «si le subís la vida a mano, te debe aparecer una notificación que diga: el personaje está caído, ¿querés resucitarlo con esa cantidad de vida? Sí / No» (en la cola). El resto, como está.
> ✅ **(i) hecho (2026-11-22):** Sí = el ✚ Revivir con esa vida (estados, Titilando, Mesa, animación corta); No = no se le sube y sigue caído. Duda: P280.
El dueño: «al resucitar se le borran todos los estados alterados, los temporales, circunstanciales, los de alguna habilidad o alguna poción o algún
pergamino. Tanto los buenos como los malos». Se hizo así (`Combatiente.quedaAlVolver`, comun/combatiente.js); estas son las dudas, con lo elegido:
- (a) **La Llama de Fénix que no se usó** (volvió con el Ankh o el Pacto teniendo las dos): **queda**, porque el cartel «¿Con qué volvés?» promete
  que las otras formas «te quedan guardadas». El Pacto sin gastar también queda (no es un estado).
- (b) **Veneno severo, Sangrado, Marcado, Mala sombra, Sanguijuela, Maldito** y cualquier otro «permanente» que puso un golpe o una habilidad: **se
  van** (es lo que dice la frase). ¿Alguno debería sobrevivir a la muerte?
- (c) **Armadura rota:** **queda** (en un personaje es de las piezas; en un creep o una invocación se dejó igual, por ser daño a la armadura y no un
  estado «de paso»). **Desarmado:** queda (el arma sigue en el piso). ¿Está bien?
- (d) **Sigilo y Sentado:** se van (vuelve de pie y a la vista). **Agarrado / Mordido** (y Agarrando / Mordiendo): se van; el otro lado se suelta
  solo cuando le toca.
- (e) **Un estado «sin límite» puesto a mano** (por el GM o el jugador, con nombre propio: un rasgo, una maldición de la historia): hoy **se va**,
  porque no hay forma de distinguirlo de uno que dejó una poción. Los que el sistema reconoce como rasgo sí quedan: Vuela, «Inmune a …», lo de las
  pasivas y lo del equipo. ¿Hace falta una marca «rasgo: no se va al morir» para los estados a mano?
- (f) **La Bronca de un creep y los Toques de carga:** quedan (son cuentas del combate, no estados de paso). **La Vida extra** (también la del
  Relicario): se va.
- (g) **Los cooldowns, el SP y los No2:** no se tocan (no son estados). **Los estados de las invocaciones del que vuelve:** no se tocan (solo se
  limpia quien vuelve). ¿Alguno debería reiniciarse?
- (h) **Una invocación que revive a mano desde la ficha** (subiéndole la vida): no pasa por el punto común (solo el ✚ de su token en el mapa).
- (i) **Subirle la vida a mano a un caído** (HP directo desde el token): cuando su pantalla lo saca de «inconsciente», cuenta como volver y se le
  van los estados. ¿O eso no debería contar como resucitar?

### P257 — ▶ «Iniciar combate»: lo que quedó elegido «mientras tanto» (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** «todo es correcto», como está.

> ✅ **Decidida (dueño, 2026-11-21):** «un caído queda como estaba al caer. Mismos nitros, no hay recarga ni regeneración de nada. También al momento de morir se le eliminan todos los estados alterados». Se programa en la cola («🔁 Turnos, caídos y resurrección»).
El botón del orden de turnos (dueño, 2026-11-20). Dudas chicas, con lo elegido:
- (a) **Los estados del primero:** su turno empieza como cualquier otro (regeneración, recarga, lo que se dispara al empezar); los turnos de sus
  estados bajan al TERMINAR su turno, como siempre. No se hizo nada distinto por ser el primer turno del combate.
- (b) **Cooldowns, SP y vida:** «Iniciar combate» solo llena los No2 (y, al primero, lo de su inicio de turno). ¿Los cooldowns o el SP deberían
  arrancar de alguna forma especial al empezar un combate?
- (c) **Cuándo se vuelve a ofrecer:** después de que el mapa vuelve a narrativo (o de «Limpiar») y de apretar Ordenar otra vez. Si un combate termina
  y el siguiente empieza sin pasar por narrativo ni Limpiar, el botón no aparece (se juega como antes). «Traer tokens» a mitad de combate no lo
  vuelve a ofrecer, para que no se recarguen los No2 por accidente. ¿Está bien, o preferís un botón chico «reiniciar combate» siempre a mano?
- (d) **«Siguiente» sin haber iniciado:** avisa y ofrece iniciar o «pasar el turno sin iniciar» (no bloquea). ¿O debería iniciar directo?
- (e) **Los caídos:** también quedan con los No2 llenos; el primero que juega es el primero de la lista que no está caído.
- (f) **La ronda:** al iniciar vuelve a «Ronda 1» aunque el orden viniera con otra cuenta de un combate anterior.


### P258 — 💍 Puntería certera y Foco: qué cuenta como «moverse» y qué pasa en la ronda 1 (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** «es correcto, así como lo planteás».

El ítem dice «si no te moviste ni en esta ronda ni en la anterior». Al arreglar que el bono saliera de más (ahora «quién se movió» se anota en la
partida y lo ven todas las pantallas) hubo que elegir algunas cosas que el texto no dice. Quedó así, «mientras tanto» (se cambia fácil):
- (a) **La ronda 1 del combate no da el bono.** Como no hubo una ronda anterior, se tomó «dos rondas quieto» al pie de la letra: lo más temprano
  que se activa es al empezar la ronda 2 (si no se movió en la 1). Antes lo daba desde el primer ataque del combate. ¿Está bien, o en la ronda 1
  vale con no haberse movido desde que empezó el combate?
- (b) **Cuenta como moverse** lo que el personaje hace por su cuenta: caminar (también el dodge roll), la Carga, el Takle, el Salto, el Dash, el
  Parpadeo / teletransporte propio, interponerse.
- (c) **No cuenta que lo muevan:** un empujón, que lo arrastren (el gancho, Atraer), tropezar en una trampa, el Cebo; ni el 🦶 Mover libre (la
  salida «sin reglas», que también usa el GM para acomodar). ¿Un empujón debería hacerle perder la puntería? ¿Y pasar por un portal?
- (d) **La «ronda»** es la del orden de turnos (la misma para todos), no «de tu turno a tu turno». Con eso, el que juega último y se mueve en su
  turno recupera el bono antes (en rondas) que el que juega primero. ¿Lo preferís contado por turno propio?
- (e) **El cartel «🎯 Puntería certera» / «🔮 Foco»** lo ven quien maneja al personaje y el GM (no el resto de la mesa, para no llenar la pantalla
  de carteles ajenos). ¿Lo ven todos?
- (f) **El aviso antes de moverse** («Si te movés, la perdés») sale cada vez que vas a caminar con el bono activo (si cancelás y volvés a
  arrastrar, pregunta de nuevo; después de «Moverme igual» ya no hay bono que perder). Solo al caminar: el Salto, el Dash, la Carga y el Parpadeo
  no preguntan (son habilidades que ya elegiste usar). El dodge roll tampoco. ¿Alguno de esos debería preguntar?
- (g) **Sin orden de turnos** (narrativo, o combate sin lista) sigue como antes: lo recuerda solo la pantalla que movió, sin cartel ni aviso.
- (h) ✅ (dueño, 2026-11-21: «arreglalo también»; hecho, ver P271) La **Apuntada** y la **Apuntada firme** de las ballestas («si no te moviste…») siguen con la memoria de una sola pantalla: tienen el mismo
  problema que tenía el anillo. ¿Las paso al mismo mecanismo?

### P259 — 🔍 «Ver detalle» de una zona: lo que quedó elegido «mientras tanto» (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** (3) «sí vale la pena»: que la nube guarde quién la puso y con qué (sin delatar al que está escondido); (4) «Ver detalle» de los tótems y estandartes, también (los dos en la cola). (2) como está.
> ✅ **(3) y (4) hechos (2026-11-22):** la nube guarda quién y con qué (no hicieron falta reglas nuevas) y lo muestra salvo a quien no ve a quien la puso («Alguien»); los tótems y estandartes tienen su «🔍 Ver detalle». Duda: P281.

> ✅ **Muro de fuego decidido (dueño, 2026-11-21):** «debería hacer daño a un personaje/token al iniciar el turno del mismo, si este está parado sobre el muro». Se corrige el mapa (cola: «🔥 Muro de fuego al empezar el turno»). Lo demás de P259 sigue abierto.
> ✅ **Hecho (2026-11-21):** el mapa, el texto de la habilidad, «Ver detalle» y el cartel de arriba dicen «al empezar su turno adentro». Queda P272 (la Varita del muro de fuego).

Contexto: la tarjeta «Ver detalle» de una zona (`vtt-hexgrid/js/127-zona-detalle.js`, `comun/zona-detalle.js`). Para que el dueño decida:

1. **«Empieza su turno adentro» o «al pasar de ronda».** El texto del Muro de fuego (y de otras zonas) dice que quema a quien «empieza su turno
   adentro»; el mapa, hoy, lo hace **cada vez que se pasa de ronda** (el Mantenimiento), a todos los que siguen adentro a la vez. La tarjeta dice
   lo que el mapa hace. ¿Se corrige el texto de las habilidades, o se cambia el mapa para que sea al empezar el turno de cada uno?
2. **La descripción de la habilidad de un creep, al jugador.** Hoy el jugador ve todo lo que la zona hace (daño, estado, tirada), pero no el texto
   de la habilidad del creep (trae costos y cooldowns). ¿Está bien así, o que la vea?
3. **La nube (Polvareda, Bomba de humo) no guarda quién la puso ni con qué.** La tarjeta dice «a mano». Guardarlo pide permisos nuevos de
   Firebase (y habría que no mostrárselo al jugador si quien la puso está escondido, que es justo el caso de la Polvareda). ¿Vale la pena?
4. **Tótems y estandartes.** Son tokens, no zonas: su cartel es otro y no llevan el botón. ¿Se les suma un «Ver detalle» propio?

### P260 — ⚔ Las cinco maestrías: lo que quedó elegido «mientras tanto» (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** (4) «las armas naturales sí se ven afectadas por las maestrías del mismo tipo de arma»; (7) «volver a cargar una misma pasiva que uno ya tiene cuesta un punto de Job más que la carga anterior: si cuesta 1, la segunda copia cuesta 2 y la tercera 3» (verificar si ya está así). Los dos en la cola. El resto, como está.
> ✅ **(4) y (7) hechos (2026-11-22):** lo natural y el puño cuentan por su Tipo (duda: P282); la copia N de una pasiva cuesta N − 1 más (no estaba así: cada copia costaba lo mismo).
Las maestrías de punzantes, cortantes, hachas, arcos y ballestas (`comun/pasivas.js`; la cuenta, `Combatiente.familiaDeArma` / `MAESTRIA_STATS`) quedaron
con estas decisiones conservadoras. **Para el dueño**, cuando quieras:
1. **El Bloqueo de cortantes y de hachas vale al bloquear CON esa arma** (como el Parry de las armas pesadas: no con un escudo). Dijiste «+1 al
   bloqueo, siempre» para las hachas: lo tomé como «no importa qué ataque sea». ¿O querías que valga también bloqueando con el escudo, mientras
   tengas el hacha en la otra mano?
2. **«Ballesta» = el arma de rango con Recarga** (así las distingue el juego para los virotes): entran también los **arcabuces**, que usan la misma
   mecánica. La **honda** no es ni arco ni ballesta: no recibe ninguna de las dos. ¿Los arcabuces afuera?
3. **Un arma de rango nunca es punzante, cortante ni hacha**, tenga el Tipo que tenga (una ballesta de Tipo 6 no recibe la de cortantes; un arcabuz
   de Tipo 8, la de hachas tampoco).
4. **Las armas naturales** (garras, colmillos, aguijón) y **el puño** no cuentan para ninguna maestría, aunque sean de Tipo 4. (Los guantes de «PdG
   con punzantes» sí las cuentan, como antes.) ¿Un creep de garras tendría que poder usar la de punzantes?
5. **Hachas:** la rebaja es por arma (el segundo ataque del turno *con esa hacha*), igual que el «primer ataque a mitad de precio». No rebaja el
   ataque de oportunidad ni el contraataque (ya cuestan lo de un primer ataque).
6. **Punzantes por la espalda:** el +1 se suma al +1 de siempre (y al de Paso ligero). Desde el sigilo no suma, porque ahí la defensa del rival ya
   vale 1 (la regla que ya había).
7. **Comprada dos veces**, cada bono se duplica (como cualquier pasiva): la de hachas llegaría a 4 No2 menos. ¿Tope de una compra para las maestrías?

### P261 — 🛡 Aguante de trinchera: lo que quedó elegido «mientras tanto» (2026-11-20, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** «correcta como está planteada».
La pasiva (dueño: «+1 la defensa y +1 la defensa especial por cada enemigo adyacente», 2 de Job; `comun/pasivas.js`, stat `trinchera`) quedó así:
1. **Sin tope**, como la Táctica de enjambre. ¿Le ponés uno?
2. **Qué cuenta como enemigo pegado:** los rivales que se ven y están en pie — ni los escondidos (ocultos, en sigilo, bajo tierra, etéreos), ni los
   caídos, ni los tótems o estandartes. Es la cuenta que ya aprobaste para el **Estoicismo** («+Defensa por cada enemigo adyacente»), y no la del
   enjambre (que cuenta a los aliados escondidos y a los tótems). Me pareció más coherente que las dos cosas que dicen «enemigo pegado» cuenten
   igual, y además así la Defensa de más no delata a un rival escondido. ¿Preferís que cuente como el enjambre?
3. **Cuándo se cuenta:** en el momento en que le llega el golpe (si entre el ataque y el daño alguien se movió, vale lo del momento del daño). El
   cuadro del duelo lo anuncia al abrirse cuando esa pantalla puede saberlo; si un jugador ataca a un creep que la tiene, recién se ve en la cuenta
   del daño (la pasiva de un creep solo la ve el GM).
4. **Qué daño:** todo el que aplica el mapa con la Defensa (duelos, trampas, zonas). La **Defensa especial** de más, por ahora, solo en los duelos
   (un hechizo, una habilidad): el daño especial de una zona o una trampa no la suma. Un **crítico** ignora la Defensa entera, también esta.
5. **Comprada dos veces**, +2 por enemigo.
6. **Fuera del mapa** (la ficha suelta) no suma: se suma a mano.


### P262 — 🎁 Dar a un jugador: ¿una casilla «en secreto»? y lo que quedó elegido «mientras tanto» (2026-11-21, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** (5) «está bien que la ventana le avise al GM» si la mochila queda llena (en la cola). El resto, como está.
> ✅ **(5) hecho (2026-11-22):** la ventana lo dice abajo y «🎁 Dar» pregunta «¿Dar igual?» (no bloquea).
La ventana «🎁 Dar a un jugador» (`comun/dar-jugador.js`) deja siempre una línea en la Mesa que ven todos («🎁 El GM le dio a Fulano: …»).
1. **¿Una casilla «en secreto»?** Para que esa línea no la vean los demás (un ítem que el GM le pasa a uno solo por la historia). No se programó:
   falta decidir si la línea directamente no sale, o si sale solo para el GM y para quien lo recibe.
2. **Los consumibles nuevos:** «✎ Ítem nuevo» usa el asistente de ítems, que no arma consumibles; para dar un consumible hay que elegir uno del
   catálogo. ¿Hace falta poder inventar un consumible en el momento?
3. **El ítem nuevo no se sube al catálogo:** queda solo en la mochila de quien lo recibe (desde ahí lo puede subir con «⬆ Subir al catálogo»).
   ¿Querés un botón para subirlo en el mismo paso?
4. **Hasta 50 unidades** de un mismo ítem por vez (cada unidad viaja escrita en el aviso). ¿Alcanza?
5. **La mochila llena** se mide por ranuras (el peso solo cuenta para lo equipado): se da igual, lo avisa el cartel del jugador y una línea en la Mesa.
   El GM no lo ve antes de dar. ¿Querés que la ventana le avise de antemano?
6. **Experiencia:** la ventana no da XP (no estaba en el pedido). ¿La sumo?


### P263 — ✅ 🙈 Cuando un jugador le pega con un área a alguien que no ve, el cuadro del duelo lo nombra (2026-11-21, Claude)

> ✅ **Decidida y hecha (dueño, 2026-11-22):** «no se debería abrir el duelo para el atacante. Al personaje en sigilo sí se le debe ofrecer la
> oportunidad de esquivar, si correspondiera, y en el caso de que lo logre, todo eso debería pasar desapercibido por el equipo rival»; y «si el que
> está escondido tarda en hacer su tirada, el juego se frenaría… habría que encontrar alguna forma creativa». Quedó así (`vtt-hexgrid/js/130`,
> `comun/duelo.js`): el escondido va en un área aparte, que corre en paralelo; su duelo solo lo ve quien lo maneja (o quien lo ve); el bando que
> la lanzó no espera nada, no ve cuadro ni Crónica ni líneas de la Mesa (ni si esquivó, ni si le pegó); si nadie contesta en 40 s, la pantalla
> del GM lo resuelve sola. Lo que quedó elegido «mientras tanto»: P287. Cuánto daño delata a alguien en sigilo: P288.
Visto en el clon de El origen: la rata estaba en sigilo, pegada a Rockardo, y él usó el Shockwave (la onda alcanza a los enemigos pegados). A los
dos jugadores se les abrió el cuadro del duelo con «Rockardo Pedruscko VS **Rata de la grieta. 2**», aunque ninguno la veía. Después todo salió bien:
la Mesa dijo «le hizo Shockwave a **Alguien**», el «Ver detalle del duelo» también, y la rata siguió en sigilo. La regla escrita hoy dice que
«atacar saca del sigilo y abre el cuadro con el nombre», pero eso es cuando ataca el escondido; acá el escondido es el que recibe.
1. ¿El cuadro del duelo tiene que decir «Alguien» (o «algo que no ves») en lugar del nombre mientras el objetivo siga escondido?
2. ¿O que un área que le pega a un escondido lo delate (como cuando un creep ataca desde la niebla)?
3. ¿O queda así (el jugador se entera del nombre porque «sintió que le pegó a algo»)?

### P264 ✅ — 🔦 Un creep que pone una zona desde la niebla: ¿se lo nombra o no? (2026-11-21, Claude)

> **Retomada (2026-11-29, `docs/nubes-que-tapan.md`):** lo 1 quedó resuelto con la P396 (la A): poner una zona o atacar delata, también desde
> una nube. Lo 2 sigue abierto. **Recomendación:** que el anuncio salga recién después de delatarlo, así lo nombra igual en todas las pantallas.

Dos reglas tuyas se cruzan. La del 28/10: un creep que afecta a un rival con un área o una zona **queda delatado** (se lo ve en su casilla hasta
que se mueva o pase la ronda). La del 20/11: lo que hace alguien que no se ve, **no lo nombra**. Probado en el clon con el Goblin Alquimista
tirando el Muro de fuego desde la niebla: mientras elegía el largo, a los jugadores les salió «🎭 Alguien está realizando una acción incierta»
(bien); al aparecer el muro, el goblin quedó delatado y a la vista. Pero la línea de la Mesa quedó distinta en cada pantalla: a un jugador le
pasó a decir «Goblin Alquimista ⚡ Muro de fuego…» (lo vio enseguida) y al otro le quedó «Alguien…».
1. ¿Poner una zona delata al creep (como hoy) o tendría que seguir escondido, y solo verse la zona?
2. Si lo delata: ¿la línea de la Mesa tiene que nombrarlo en todas las pantallas por igual (hoy depende de cuántos segundos tardó cada una en verlo)?

**✅ Decidido (dueño, 2026-11-29): «hacé lo que sugerís»** (el anuncio sale después de delatarlo, igual en todas las pantallas).
**Aplicada (2026-11-29):** si los jugadores no ven al creep y lo que hace lo delata (`CreepAcciones.anuncioTrasDelatar`: zona, ataque con el arma, habilidad dirigida), la pantalla del GM guarda sus líneas de la Mesa y las manda recién después de escribir la marca de delatado (js/82, `anuncioRetener` / `anuncioSoltar`); en un duelo, la marca se escribe antes de crearlo. Si cancela o no se delata, salen igual (al cancelar, al terminar o al minuto). Probado con clics: el Mago · Piromante adentro de una nube con el Muro de fuego y con Lengua de fuego: la Mesa lo nombró igual en la pantalla del GM y en la del Jugador 1.


### P265 — 🏹 Los arcabuces del catálogo no tienen Recarga: la Maestría en ballestas no les suma (2026-11-21, Claude)

> ⏸ **Para después (dueño, 2026-11-22: «me parece bien»):** se decide cuando toque la pólvora en el rework de las armas de rango (`docs/rework-armas-rango.md`); hoy las cinco armas de pólvora están archivadas.
En P260 quedó escrito que «ballesta» es el arma de rango con Recarga y que ahí «entran también los arcabuces». Visto con clics en la pasada de
pruebas: con la Maestría en ballestas y un **Arcabuz de cubierta**, la 🔍 de Atacar no suma nada. El motivo: los dos arcabuces del catálogo
(Arcabuz de cubierta y Arcabuz de mecha, los dos archivados) no tienen el dato de Recarga, así que el juego no los cuenta como ballesta (cobran
como un arma común: Tipo ÷ 2 y después el Tipo). No se tocó nada.
1. ¿Los arcabuces tienen que llevar Recarga (y entonces reciben la maestría y usan virotes), o quedan afuera de la maestría?

### P266 — 💍 Puntería certera y Foco: el ataque de oportunidad se pregunta antes que el aviso «si te movés, lo perdés» (2026-11-21, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** el aviso del anillo sale **primero**, antes de ofrecerle al rival el ataque de oportunidad («está bien como lo planteás vos»). **Aplicada el 2026-11-24** (`oportunidadTrasAvisoQuieto`, vtt-hexgrid/js/17): Cancelar = sin moverse, sin oportunidad y sin perder nada; «Moverme igual» = lo pierde y recién ahí la oportunidad. **La vigilancia, igual** (dueño, 2026-11-30: «el mismo orden»; ya lo hacía: la vigilancia frena después del primer paso, así que el aviso sale antes en `confirmarRuta`; probado con clics ese día).
Visto con clics (Blanco J1 con el Anillo de Foco Arcano, pegado a un creep): al arrastrar el token, primero sale «⚔ Te alejás de … esperando a
ver si aprovecha el ataque de oportunidad» y el GM decide; recién después le aparece al jugador «Tenés Foco activo (+2 a PdG.Esp). Si te
movés, lo perdés. [Moverme igual] [Cancelar]». Si el GM ya atacó y el jugador elige Cancelar, el token se queda donde estaba pero el ataque
de oportunidad ya se jugó. Pasa igual con Puntería certera (es la misma pieza). No se tocó.
1. ¿El aviso del anillo tiene que salir primero (antes de ofrecerle al rival el ataque de oportunidad)?

### P267 — 🔮 Foco arcano: lo que quedó elegido «mientras tanto» (2026-11-21, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** (1) vale también en áreas y misiles, bien; (2) no suma al Ef.Esp, bien; (3) castear no cuenta como moverse, correcto. Queda como está.
El Anillo de Foco Arcano quedó como el de Puntería certera (ronda 1 sin bono, «se movió» anotado en la partida, cartel «🔮 Foco», aviso antes de
moverse, que te muevan no lo apaga). Lo propio de un anillo de casteo:
1. **Vale para toda tirada de PdG.Esp de una habilidad o una varita**, también la Varita de misiles (cada misil suma su +2) y las áreas o
   líneas (ahí el casteador tira una sola vez para todos: se suma una vez). Antes solo lo sumaba la habilidad de un solo objetivo. ¿Está bien, o
   en un área no tendría que valer?
2. **No vale para lo que tira Ef.Esp** (una zona como la Nube tóxica) ni para lo que no tira nada. ¿Tendría que sumar también al Ef.Esp?
3. **Castear no cuenta como moverse**; el Parpadeo / teletransporte propio sí (como en Puntería certera).

### P268 — 🌫 Una zona hecha a mano «de fuego» ahora es de fuego de verdad (2026-11-21, Claude)
El asistente de «Zonas con efectos persistentes» dejaba elegir el tipo de daño (fuego, hielo, eléctrico, tóxico, luz, siniestro), pero la zona se
guardaba sin ese dato: el daño entraba siempre directo. Se arregló (se guarda), y eso cambia cómo pegan esas zonas: ahora le restan la
resistencia a ese elemento **y la Defensa especial** del que la pisa (como cualquier daño especial que no es «directo»), sale el cartel «INMUNE
AL FUEGO», una de fuego se dibuja como fuego y una tóxica cuenta como nube (el viento la despeja). Las «arcanas» y las físicas siguen igual.
1. ¿Las zonas hechas a mano por el GM tienen que restar la Defensa especial (como quedó), o su daño elemental tendría que ser directo (solo la
   resistencia al elemento), como el de las varitas y el Muro de fuego?

### P269 — ⏭ Pasar de ronda: qué les pasa a los que se saltean (2026-11-21, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «correcto»: a los que se saltean se les aplica lo de «al terminar tu turno» y el Muro de fuego no los quema.
El botón nuevo «⏭ Pasar de ronda» (orden de turnos, solo el GM) hace lo mismo que apretar ▶ Siguiente con cada uno que faltaba. Quedó elegido
«mientras tanto» (lo más parecido a pasar esos turnos uno por uno, como ya se hacía con los caídos que se saltean):
1. **Cada uno que se saltea pasa su turno sin jugar**: le empieza (recarga No2 y SP, bajan sus cooldowns, pegan su Veneno o su Quemadura) y le
   termina (lo de «al terminar tu turno»: la Calma le devuelve No2 si no atacó, un estado que explota al vencer explota) y sus zonas pierden un turno.
   ¿Está bien, o preferís que se salteen «congelados» (sin recargar ni que les pase nada)?
2. **Un caído que se saltea** solo baja su cuenta para morir (como con ▶ Siguiente).
3. **El Muro de fuego** (que desde el 2026-11-21 quema al empezar el turno de quien está parado encima) **no les quema** a los que se saltean con
   «⏭ Pasar de ronda»: solo al que empieza a jugar. ¿Les tendría que quemar también?

### P270 — 💀 «Al morir se van los estados»: ¿al caer o al morir del todo? (2026-11-21, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «sí»: al caer en 0 se borran los estados. «Si un creep cae desde GM Tools… no debería ser así»: tiene que perderlos también (en la cola).
> ✅ **Hecho (2026-11-23):** un creep que cae desde GM Tools (por cualquier camino) pierde los estados igual que en el mapa, con la misma línea en la Mesa; la ficha suelta y, en el mapa, la Botonera nueva y el pase de turno de un personaje ahora también cuentan la caída. Lo que quedó elegido: P292.
P257 dice «al momento de morir se le eliminan todos los estados alterados». Se tomó **morir = caer** (la vida a 0, inconsciente o derrotado), porque
la decisión venía con «un caído queda como estaba al caer». Así quedó:
1. **Al caer** se le van todos los estados, menos lo del equipo, lo derivado y la Llama de Fénix sin usar (el mismo criterio que al volver de la
   muerte). La Mesa lo cuenta («💀 X cayó: se le fueron 2 estados (…)»). ¿O tendría que ser recién al morir del todo (cuando se le acaban los turnos)?
2. **Un creep** que cae desde el mapa (un golpe, la vida a mano en el token) también los pierde. Si se le baja la vida a 0 desde GM Tools suelto,
   todavía no (ahí no se tocó nada).
3. **Caído = queda como cayó** al empezar su turno, al pasar de ronda y al «Iniciar combate»: no recarga No2 ni SP, no regenera vida, no bajan sus
   cooldowns. Sus invocaciones que siguen de pie, sí. Lo único que corre es la cuenta para morir (y la Llama de Fénix de un creep, que lo revive al
   empezar su turno).

### P271 — 🎯 Las Apuntadas de las ballestas: ¿cartel y aviso como el anillo? (2026-11-21, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** (1) «sí, sumale el aviso» (y el cartel), como el anillo; (2) la Apuntada firme no vale en la ronda 1, «y de hecho la Apuntada simple tampoco debería valer desde la ronda 1. Tampoco en el anillo» (el anillo ya no daba bono en la ronda 1). En la cola.
> ✅ **Hecho (2026-11-23):** el cartel «🎯 Apuntada» / «🎯 Apuntada firme» y el aviso antes de moverse (también antes de Dash, Salto, Carga, Takle y Parpadeo; con el anillo, un solo aviso), ninguna Apuntada en la ronda 1 (el anillo tampoco, verificado), y la 🔍 de Atacar y el cuadro del duelo dicen si suma y por qué. Probado con clics en «Claude · pruebas 2». Dudas: P293.
Las Apuntadas ya usan lo anotado en la partida (lo que se movió cuenta en todas las pantallas; que te muevan, no), como pediste. Lo que NO se les sumó
(no estaba en el pedido): el cartel dorado cuando se activa y el aviso «si te movés, la perdés» que tienen Puntería certera y Foco. Además, la
**Apuntada firme** quedó como el anillo: recién desde la ronda 2 (en la 1 no hay «turno anterior» quieto); la Apuntada simple vale desde la ronda 1.
1. ¿Les sumo el cartel y el aviso?
2. ¿La Apuntada firme en la ronda 1, sí o no?

### P272 — 🔥 La Varita del muro de fuego: ¿también al empezar el turno? (2026-11-21, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «sí»: la Varita del muro de fuego también pega al empezar el turno (en la cola).
> ✅ **Hecho (2026-11-23):** el mapa, el texto de la varita, «Ver detalle» y el cartel de arriba dicen «al entrar o cruzarlo y al empezar su turno adentro»; las copias viejas se ponen al día solas. Dudas: P294 y P295.
El Muro de fuego (la habilidad de los magos creep) ya quema al empezar el turno de quien está parado encima (P259). La **Varita del muro de fuego**
(Buena Calidad, 1d4 de fuego, 3 casillas) dice otra cosa en su texto: «a cada rival que entra y, en cada Mantenimiento, al que sigue adentro», y así
sigue (no se tocó: el pedido era el Muro). ¿La paso al mismo comportamiento (y cambio su texto), o queda distinta a propósito?

### P273 — 💍 El aviso de los anillos antes de una habilidad que mueve: ¿cuándo sobra? (2026-11-21, Claude)
Con Puntería certera o Foco activos, el Dash, el Salto, el Takle, la Carga que derriba, el Parpadeo y la Varita del blink apagan el anillo como
caminar (ya lo hacían) y ahora, además, avisan **al tocar Ejecutar, antes de cobrar**: «Si te movés con Dash, los perdés. [Usarla igual] [Cancelar]».
Se pregunta ahí porque después ya está cobrado. Dos casos en los que el aviso puede sobrar:
1. **La Varita del blink sobre un aliado**: el aviso sale igual (todavía no se eligió a quién); si teletransportás a otro, tu anillo no se apaga.
2. **El Salto, el Takle o la Carga con el objetivo ya pegado**: no se mueve (ataca sin saltar ni correr) y el anillo sigue, pero el aviso salió.
¿Está bien así (el aviso dice «si te movés…»), o preferís que en esos casos no avise?

### P274 — 🔥 Al empezar el turno sobre una zona: ¿primero lo del turno y después la zona? (2026-11-22, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «el orden me parece bien»: primero lo del turno y después la zona.
Ahora la zona que pega al empezar el turno (el Muro de fuego) es un renglón más de «▶ Empieza tu turno», con su botón. **Elegí, por lo más seguro,
que el botón de la zona se habilite recién después de «✔ Aplicar»**: primero lo del turno (los estados bajan, la regeneración, los No2) y después
el fuego. El orden importa en un caso: si el fuego te deja en 0 antes de aplicar el turno, el turno empieza «caído» y no regenera nada; así, primero
regenerás y después te quemás. Si el GM aplica el turno por el jugador (o se aplica solo al pasar el turno), el botón de la zona queda habilitado
igual. ¿Está bien ese orden, o preferís que la zona vaya primero (o que se pueda en cualquier orden)?

### P275 — 🐝 Una invocación fuera del orden de turnos parada en una zona: ¿también adentro del cartel? (2026-11-22, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «una invocación debería ubicarse en la lista en el orden de turnos», con su propia tirada de iniciativa al invocarse (en la cola). **Aplicado (2026-11-23):** al aparecer con el orden armado tira su iniciativa (va a la Mesa) y entra en su lugar; al irse, sale del orden. Dudas: P301–P304.
Visto en el mapa: la abeja de Blanco J1 (una invocación que **no** está en el orden de turnos) estaba dentro de una zona. Como no tiene turno propio,
la zona le pega al pasar de ronda, con su cartel de siempre, en la pantalla de su dueño. Ese cartel queda esperando y, cuando después empieza el turno
del personaje, sale «▶ Empieza tu turno» y se ven los dos a la vez (son de dos fichas distintas). Si el jugador toca el de la abeja y se abre el
cuadro del daño, la ventana del turno ya se aparta (no lo tapa). ¿Querés que la zona de una invocación sin turno propio también vaya como renglón del
«Empieza tu turno» de su dueño (pegaría al empezar el turno del dueño en vez de al pasar de ronda), o está bien así?

### P276 — 🔗 Un token suelto, ¿se puede vincular después a una ficha o a un creep? (2026-11-22, Claude)
Con el panel «👥 Personajes y tokens», «✎ Editar token» de un token sin ficha abre la ventana del token suelto (nombre, descripción, imagen, color) y
ya no la de antes, que dejaba elegir «Vinculado a…». **Elegí lo más simple: un suelto queda suelto.** Para un creep, el GM lo trae con «👹 Traer
creeps…» (y saca el suelto); para un personaje, «🎭 Ponerlo en el mapa». Los tokens **vinculados** siguen con su «✎ Editar token» de siempre
(cambiar el vínculo y el dueño). ¿Hace falta poder convertir un suelto en el token de un creep (por ejemplo, un NPC que se vuelve enemigo), o así está bien?

### ✅ P277 — 🪨 El token suelto de un jugador: ¿cómo se comporta en combate? (2026-11-22, Claude)

> ✅ **Resuelta (dueño, 2026-11-22, «token suelto paso a paso»; aplicado el 2026-11-23):** al crearlo se pregunta «¿Ocupa lugar en la iniciativa? Sí / No» y «¿Tiene vida? Sí / No»; con vida, se lo puede atacar y hasta ahí. Lo que quedó abierto de eso: P305–P308. Ocultarlo (👁 del GM) sigue como estaba.
El de un jugador es un token «de personaje» sin ficha (lo mueve él, borde de los suyos); el del GM, un NPC (borde gris). **Elegí no cambiar nada de lo
que ya hacía un token sin ficha**: se mueve sin costo de No2, no tiene vida ni estados, y entra en «Traer tokens» del orden de turnos igual que
cualquier token del mapa (como ya pasa con los NPC; está en la cola el pedido de que «Tirar iniciativa» no meta lo que no va). ¿Un token suelto de
jugador debería quedar fuera del orden de turnos siempre? ¿Y el GM debería poder ocultarlo (hoy sí puede: 👁 en su HUD)?

### P278 — 🤝 Las otras puertas de «Dar» y «Pasar»: ¿se dejan o se sacan? (2026-11-22, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «reemplazá el emoji del regalito por el emoji de las manos… que el regalo quede solo para el botín» (en la cola). Las puertas se quedan; cambia el ícono.
> **Aplicada (2026-11-23):** el 🤝 en el «⋯» del token, en cada fila de 👥 Personajes, en el Ver de un ítem, en la ventana «Dar a un jugador», en su cartel «El GM te dio algo», en «Dar como GM» y en «Darle un ítem» de mano a mano. El 🎁 quedó en Despojos / botín (y en dos lugares que no son ni dar ni botín: P309). Ojo con el 🤝 repetido en el token: P310.
Con el botón **🤝 Dar** del menú de la izquierda (mapa, ficha y GM Tools) quedan varias puertas que llevan a las mismas dos ventanas. **Elegí no sacar
ninguna** y anotarlas: (a) en la ficha, «🤝 Pasar» arriba de la mochila y «🤝 Pasar a un aliado» en la ventanita «💰 DDE y despojos» abren
exactamente lo mismo que el 🤝 Dar del jugador (las más redundantes; la de la ventanita de DDE es la candidata a irse); (b) el «🤝 Dar» / «🤝 Pasar a
un aliado» de cada ítem de la mochila sirve para no buscar el ítem en la lista (se queda); (c) el 🎁 del «⋯» del token (mapa) y el 🎁 de cada fila de
👥 Personajes (GM Tools) abren «Dar a un jugador» con ese personaje ya marcado (atajo; se queda); (d) «🎁 Dar a un jugador» en el Ver de un ítem de GM
Tools, con el ítem ya puesto (se queda); (e) el 🤝 de mano a mano del token pegado también deja **pedir** (se queda). ¿Saco (a)? ¿Y el 🎁 del «⋯» y de
👥 Personajes pasan a ser 🤝, para que el 🎁 sea siempre y solo el botín?

### P279 — 💨 La Prisa con la tirada partida a la mitad o con Afortunado: ¿el +5 se suma antes o después? (2026-11-22, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «dejalo así como lo decidiste»: el +5 de la Prisa se suma después y entero.
La Prisa pasó a ser +5 fijo al RESULTADO de la tirada de Iniciativa (el dado sale de la Iniciativa sin la Prisa: 1d6+5). Si un estado partiera la tirada de
Iniciativa a la mitad (hoy ninguno lo hace: Pajaritos, Lisiado, Parálisis y Sentado tocan PdG, Evasión o Parry) o con Afortunado, **elegí sumar el +5
después**, entero: primero el dado (con su mitad o su segunda tirada) y al final el +5. Con Afortunado, las dos tiradas llevan su +5. ¿Va así, o el +5
también tendría que partirse? Además, «Iniciativa fija» quedó como un bono más (stat `inifijo`): cualquier ítem o estado podría dar un fijo a la
Iniciativa con ese mismo mecanismo (hoy solo la Prisa lo usa).

### P280 — ☥ La vida subida a mano a un caído: ¿queda Titilando? (2026-11-22, Claude)
Con el «Sí» del cartel nuevo (P256 (i)) el caído vuelve como con ✚ Revivir: se le van los estados y **queda Titilando** (Invulnerable hasta que empieza
su próximo turno), con la línea «✚ X vuelve con N de vida, Titilando… (lo revivió el GM, subiéndole la vida a mano)» y la animación corta. Antes, la
vida a mano lo levantaba **sin** Titilando. Además, ese cambio no se deshace con Ctrl+Z (es una resurrección, no un número). ¿Va con Titilando, o la
vida a mano lo levanta sin él?

### P281 — 🤐 El nombre del tótem o del estandarte delata a quien lo clavó (2026-11-22, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «correcto, sacale el nombre del creep» al token del tótem y del estandarte (en la cola).
> ✅ **Aplicada (2026-11-23):** el token, su ficha y su nota se llaman como la habilidad («Estandarte de guerra», «Tótem de silencio»). Los ya clavados con el nombre viejo los renombra solo la pantalla del GM al verlos. «Ver detalle» sigue diciendo de quién es con la regla de P259 (4). Duda que salió: P311.
El «Ver detalle» nuevo (P259 (4)) no nombra a quien clavó el tótem si esa pantalla no lo ve («Alguien»), pero **el token** se llama «Tótem de silencio
de <creep>» / «Estandarte de <creep>» (así se crea desde el 2026-10-24), y ese nombre se ve debajo del token y en el cartel de arriba. ¿Se le saca
el nombre del creep al token («Tótem de silencio», a secas)?

### P282 — 👊 El puño cuenta como punzante (2026-11-22, Claude)

> ✅ **Decidida (dueño, 2026-11-22):** «por ahora está bien», pero «el puño todavía es toda una gran incógnita de desarrollo»: queda así hasta que se diseñe el puño.
Desde P260 (4) las armas naturales y el puño cuentan por su Tipo. El puño es Tipo 4, así que **suma la Maestría en armas punzantes** (+1 al daño, +1
PdG de oportunidad y por la espalda). Lo elegí así porque el pedido decía «y el puño si tiene Tipo». ¿Está bien, o el puño queda afuera? (Los guantes
de «PdG con punzantes» siguen como antes: al puño de un personaje no le suman; al de un creep sin arma, sí.)

### P283 — 🛡 Aguante de trinchera con cualquier daño: lo que quedó elegido «mientras tanto» (2026-11-22, Claude)

**Punto 1 decidido (dueño, 2026-11-23): alcanza con el aviso** («casi siempre todo esto va a suceder en el mapa»). Idea para más adelante: que GM Tools avise cuando en el mapa pasan cosas que requieren ir ahí (anotada en la cola).

Pedido del dueño (2026-11-22): «debería contemplarse para cualquier daño que tenga en cuenta esas defensas, independientemente si es trampa, ataque u
otra cosa». Ahora la regla de a dónde va el bono está en un solo lugar (`Combatiente.trincheraDelGolpe`) y todo daño del mapa pasa por ahí. Quedan dos
cosas chicas para decidir:
1. **GM Tools no lo cuenta.** El cuadro «daño» de un creep en GM Tools resta la Defensa pero no sabe quién lo tiene pegado (eso lo sabe el mapa).
   Mientras tanto, si el creep tiene la pasiva, el aviso del daño dice «el Aguante de trinchera no se cuenta acá (lo cuenta el mapa): si tiene enemigos
   pegados, sumalo a mano» (lo mismo que la ficha suelta, P261 punto 6). ¿Alcanza así, o querés que GM Tools mire el mapa?
2. **Las Armas perforantes contra la Defensa especial.** «Pasan N siempre» se cuenta contra la Defensa especial del equipo; el +N del Aguante se resta
   después, así que puede frenar parte de lo que «pasaba siempre». (Contra la Defensa común sí está bien: la Perfora se cuenta con el Aguante incluido.)
   Mientras tanto queda así (es un caso muy raro). ¿Lo emparejo?
   **Decidido (dueño, 2026-11-24): (a)** — emparejarlo con la Defensa común: el Aguante se suma a la Defensa especial antes de contar la Perfora
   («pasan N siempre» es siempre). De paso, la cuenta muestra la Defensa especial real (no lo que frenó).
   ✅ **Aplicado (2026-11-24):** `Combatiente.perforaContraEsp` / `perforaEspPartes` (comun/combatiente.js), usados por el daño del duelo (vtt-hexgrid/js/13)
   y su cuenta (js/10). Probado con clics en «Claude · pruebas 2».

**Diagnóstico (2026-11-24):** el caso existe de verdad, pero es raro: hoy lo único que «perfora» la Defensa especial es el estado **Armas perforantes**
(lo da el Armero, creep Support, desde nivel 2) y solo cuenta en una habilidad con daño especial (no directo) contra alguien con Aguante de trinchera
y enemigos pegados. Ejemplo: daño especial 8, Defensa especial 6, Aguante +2, Perfora 3 → hoy entran **1** (la cuenta dice «pasan 3» y después el
Aguante resta 2); contra la Defensa común, con los mismos números, entran **3**. Opciones: (a) emparejarlo, contar el Aguante dentro de la Defensa
especial antes de la Perfora (entran 3, como en la común; recomendada); (b) dejarlo así (entra 1); (c) dejar el resultado pero arreglar la cuenta
para que diga claro que el Aguante frenó 2 de los 3 que pasaban (hoy muestra «Defensa especial 5», que confunde). Espera la respuesta del dueño.

### P284 — ✋ Consumibles propios, a mano: lo que quedó elegido «mientras tanto» (2026-11-22, Claude)

> ✅ **Respondida (dueño, 2026-11-22):** (1) y (3) «están bien resueltas», como están. (2) «no estaría mal agregarle como opción tirar un dado»: el consumible propio puede llevar una tirada opcional que sale al consumirlo (en la cola).
> ✅ **(2) aplicada (2026-11-24):** el asistente tiene «🎲 Tirada al consumirlo (opcional)» en el paso Unidades; al consumirlo se tira sola (a nombre de
> quien lo consume) y sale en la Mesa junto al «✋ a mano»; el Ver dice «🎲 al consumirlo: 2d4+1». Ver `docs/cola-de-pruebas.md`.

Pedido del dueño (2026-11-22): «que +ítem te deje crear ítems consumibles, pero sin automatización… que los efectos de los consumibles custom se
resuelvan a mano». Ya está: en el asistente de ítems, la categoría Consumible tiene un camino corto (qué es · unidades · precio/peso · listo) y el ítem
queda marcado «✋ A mano: el efecto lo resuelve la mesa.». Quedan tres cosas chicas para decidir:
1. **GM Tools, «✎ Ítem custom»**: se puede armar un consumible propio, pero **no se le equipa a un creep** (el cinturón de un creep usa los consumibles
   del catálogo, por nombre): «Crear y equipar» avisa y deja subirlo al catálogo (⬆) o dárselo a un jugador (🎁 Dar a un jugador). ¿Querés que un
   creep pueda llevar uno propio?
2. **Una tirada propia**: hoy un consumible propio no tira nada al usarse (la Mesa muestra qué hace y listo). ¿Querés que pueda llevar una tirada
   opcional (ej. «tira 1d6») que salga sola al consumirlo, como el «✋ A mano» de las varitas?
3. **Mismo nombre que uno del catálogo**: el cinturón junta las pilas por nombre; un consumible propio que se llame igual que uno de fábrica
   (ej. «Poción de vida») se apilaría con él. Mientras tanto queda así (es raro); ¿avisamos al crearlo?

### ✅ P285 — 🕊️ Mensajes secretos: lo que quedó elegido «mientras tanto» (2026-11-22, Claude)

> ✅ **Aplicada (2026-11-24):** paloma siempre a la vista y ruta principal (con algo sin leer abre esa conversación; si no, «Mensaje secreto» /
> «Mensaje a todo el grupo»); 📣 mensaje público; `/r` responde al último que me escribió; además (directrices del 2026-11-24) los mensajes
> en la Mesa de quien puede verlos, la paloma que vibra y el aviso flotante. Lo nuevo que quedó elegido: P318.

> ✅ **Respondida (dueño, 2026-11-22):** (1) «está bien que se borre» así; (2) «me gusta la sugerencia»: `/r` responde al último que me escribió; (3) «la paloma flotante me gusta que quede y que de hecho esa sea la ruta principal para abrir el mensaje, más que la Mesa; de última que sean ambas»; (4) paloma en todos lados, bien; (5) no hace falta «responder a todos». Lo que cambia, en la cola.

Pedido del dueño (2026-11-22, «✉ Mensajes secretos entre usuarios», decisiones (a)–(g) en `docs/cola-de-pruebas.md`). Está hecho
(`comun/mensajes.js`); quedan cosas chicas para decidir:
1. **Qué es «limpiar el registro general».** Elegí los dos botones del GM que ya limpian la Mesa: el **🗑 de la Mesa** borra *todos* los mensajes
   secretos (junto con todas las tiradas) y el **🆕 Registro nuevo** (📜 Historial, y el recordatorio al pasar a combate) borra los de *antes del
   combate anterior*, igual que las tiradas. La limpieza automática (lo de más de 30 días o de antes del combate anterior, cuando entra el GM) **no**
   los toca: no se borran solos. ¿Está bien así?
2. **`/r` hace lo mismo que `/m`.** En otros juegos `/r` es «responder al último que me escribió» (sin poner el nombre). ¿Lo querés así?
3. **El 🕊️ flotante aparece recién cuando hay algún mensaje** (mandado o recibido) en el registro; sin mensajes no se ve (para mandar está el 🕊️ de la
   Mesa). ¿O preferís que esté siempre?
4. **La paloma en todos lados** (dueño, 2026-11-22: «el botoncito flotante… podría tener el icono de una paloma blanca, como si fuera una paloma
   mensajera. El emoji»): la usé también en el botón del pie de la Mesa, en la fila de la Mesa, en la tarjeta de la Crónica y en las ventanas, para
   que todo lo de los mensajes se reconozca igual. ¿Te gusta así o la dejamos solo en el flotante?
5. **Un mensaje a varios**: cada uno lo ve en la conversación con quien lo mandó, con «También para: …»; si responde, le contesta solo a quien lo
   mandó (no a todos). ¿Hace falta «responder a todos»?

### P286 — 📖 Glosario en «Ver detalle»: los textos nuevos y qué se marca (2026-11-22, Claude)

> ✅ **Respondida en parte (dueño, 2026-11-22):** (1) los textos de las resistencias quedan «como ok hasta que te diga lo contrario» (los va a ver en el mapa); (4) «una marca por tarjeta está bien». (2) y (3) siguen como están, sin respuesta todavía.

Pedido del dueño (2026-11-22: «en el menú de "Ver detalle" de las trampas y las zonas… le agregaría el glosario con hover»). Está hecho
(`comun/zona-detalle.js` → `ZonaDetalle.html`, `comun/glosario.js`); quedan cosas chicas para mirar:
1. **Las tres resistencias.** Antes su globo decía solo el nombre largo («Resistencia especial»). Les escribí un texto sacado de la nota
   «Resistencias» del manual: **Res.Esp** (de la Constitución) contra el daño y los efectos especiales; **Res.CC** (de la Constitución) contra los
   estados de control (Stun, Inmovilizado, Rengo, Lisiado, Pajaritos, Exhausto); **Res.Mt** (del Especial) contra el control mental y las maldiciones
   de la mente (ejemplo: la Mala sombra). El manual dice que las tres están «en pausa, mezcladas». ¿Los textos te sirven así?
2. **PdG, Defensa y Evasión se marcan solo en «Ver detalle».** En el resto del juego siguen sin globo a propósito (la regla de 2026-10-09: «llenarían
   todo de vínculos»). ¿Los querés también en otros lados (el Ver de las habilidades, la Mesa)?
3. **Fuego amigo y Mantenimiento** tienen entrada nueva, así que ahora llevan su globo **en todo el juego** (el Ver de las habilidades y los ítems, la
   Mesa), no solo en la tarjeta. ¿Está bien?
4. **Una marca por tarjeta:** un término se marca la primera vez que aparece en toda la tarjeta (lo destacado de arriba primero). Si aparece de nuevo
   más abajo (por ejemplo, «Expuesto» en «Estado que deja»), ahí va sin marcar. ¿O preferís que se marque en cada fila?

### P287 — 🙈 Un área contra alguien escondido: lo que quedó elegido «mientras tanto» (2026-11-22, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** «lo que elegiste mientras tanto está bien».
Hecho con P263 (el escondido va en un área aparte, en paralelo; solo lo ve quien lo maneja). Probado con clics en «Claude · pruebas 2». Quedaron
elegidas estas cosas, todas cambiables:
1. **Dos tiradas de quien la lanza.** Para no hacer esperar a nadie, contra el escondido la tirada de quien lanza el área (y el daño, si es de «una
   tirada para todos») se hace sola al lanzarla, sin que la vea nadie; contra los que sí ve, la tira él con su botón, como siempre. O sea: puede
   salir un número contra los visibles y otro contra el escondido (en la prueba: 4 contra el Protector, 1 contra la rata). ¿Está bien, o preferís
   que el escondido espere la tirada de los visibles (a riesgo de frenarlo un poco)?
2. **Si le pega, el bando que la lanzó tampoco ve nada** (lo más conservador): ni «Alguien» en la Mesa ni el golpe en el mapa. Lo único que
   puede enterarlo es la regla de siempre: si el daño le saca más vida que su Sigilo, se delata (P288) y ahí sí aparece con su nombre. ¿Querés que
   al atacante le llegue algo cuando le pega («sentís que le diste a algo»)?
3. **Si en el área solo había escondidos**, quien la lanza ve «No hay nadie adentro del área» (lo mismo que si no hubiera nadie) y la animación de
   la onda no sale (para que no se note la diferencia). Lo malo: el escondido tampoco ve la onda. ¿Te parece?
4. **El tiempo: 40 segundos** sin que nadie haga nada en el duelo del escondido. Pasado eso, la pantalla del GM lo hace por él: tira su
   resistencia con el valor de su stat (sin anillos ni Flash: el número de la ficha o del creep, como «🎲 Tirar a mano»), no se mueve en el dodge
   roll, acepta el daño y tira/aplica los efectos. Necesita la pantalla del GM abierta. ¿40 s está bien? ¿Querés un aviso en su pantalla antes?
5. **Quién lo ve:** quien lo maneja (su jugador, el GM si es un creep), el GM con 👁 Revelar lo oculto, y quien lo ve en ese momento (un aliado
   de un personaje escondido lo ve). Lo que una pantalla no vio mientras pasaba no lo ve después aunque el escondido quede a la vista (la Mesa
   también se decide una vez).
6. **Qué áreas van aparte:** las de rivales con una tirada de quien la lanza (área, onda, cono, línea). Siguen como antes (a la vista): las de
   aliados, la Tormenta arcana y el Meteoro, los misiles repartidos, las zonas con duelo y las que tiran el daño contra cada uno.
7. **El escondido no salta al frente:** si a quien lo maneja ya se le abrió otro duelo, el suyo queda como botón abajo (como cualquier duelo).
8. **La tirada hecha de antemano** sale de lo que la Botonera de quien la lanza dice que tiraría (con Pajaritos y esas mitades), sin Flash, sin el
   Foco ni el Ojo de carancho; si no la tiene a mano, del número de su ficha.

### P288 — 🕶 ¿Cuánto daño tiene que recibir alguien en sigilo para que se revele dónde está? (2026-11-22, dueño)
Dueño: «también tenemos que definir conceptualmente cuánto daño tiene que recibir un personaje en sigilo para que se revele su ubicación». Para
conversarlo; no se tocó nada. **Cómo funciona hoy** (regla del 2026-11-01, «el golpe le saca más que su Sigilo», sin tirada): si un golpe le saca
más vida que su valor de Sigilo (personaje: su Sigilo; creep: su stat de Sigilo), pierde el estado Sigilo (sin el Marcado de cuando lo descubren) y
va a la Mesa «🕶 Fulano se delató y salió del sigilo». **Solo lo miran:** el daño de un área, onda, cono o línea (`dueloAplicarDano`), el de una
zona al entrar o en el Mantenimiento, y el de una trampa (también a los de alrededor si explota). «Le saca» = vida perdida (lo que se come un
escudo o la Vida extra no cuenta). **No lo miran:** el veneno, el sangrado y lo demás que pega al empezar el turno; un golpe directo (para pegarle a
uno hay que verlo); el daño de colisión. En la prueba de P263, Blanco J2 (Sigilo 6) recibió 7 y 8 de la Nova arcana y se delató las dos veces.
1. ¿Más que su Sigilo está bien como umbral, o preferís otra cosa (cualquier daño, la mitad de su vida, una tirada de Sigilo contra el daño)?
2. ¿El veneno y el sangrado también tendrían que poder delatarlo?
3. ¿Delatarse = se sabe dónde está (como ahora: se le saca el sigilo) o solo un «?» en esa casilla, como cuando entra en sigilo a la vista?

### P289 — 📺 La tele en todos los teletransportes: lo que quedó elegido (2026-11-23, Claude)

> ✅ **Punto 1 decidido (dueño, 2026-11-23):** los círculos de luz del teletransporte «que queden», junto con la tele. El punto 3 («reducir movimiento») queda para verlo en la compu.
Ahora todo teletransporte de un token se apaga como un televisor viejo donde estaba y se prende donde llega (el Portal trampa, el Glifo de
teletransporte, la Varita del portal, Invocar portal, la Trampa de teleport), como el Parpadeo. Quedaron elegidas estas cosas, todas cambiables:
1. **Los pulsos se quedan además de la tele**: los círculos violeta (donde entró) y azul (donde salió) con el hilo punteado, ~4 s. La tele dice «se
   fue y apareció»; los pulsos, entre qué dos puntos pasó (sirve sobre todo si el token se va lejos o a una parte del mapa que no se está mirando).
   ¿Te gustan juntos, o preferís solo la tele?
2. **El Town portal solo se apaga**: el token se va del mapa, así que la tele se apaga sobre el portal y no se prende en ningún lado.
3. **«Reducir movimiento»**: la tele no sale (el token salta, como el Parpadeo), pero los pulsos se siguen viendo como siempre (eso ya era así).
   ¿Los achicamos también?

### P290 — 🙈 El inicio de turno de alguien escondido: lo que quedó elegido (2026-11-23, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** «las dudas nuevas están bien como están».
Ahora lo que le pasa a alguien escondido al empezar (y terminar) su turno —la tarjeta «Empieza el turno de…», el «▶ Empieza tu turno» en la Crónica,
el reporte del veneno en la Mesa, el anillo dorado— lo ven sus aliados con su nombre (los jugadores si es un personaje; el GM si es un creep) y sus
rivales no ven nada (ni «Alguien»). Quedaron elegidas estas cosas, todas cambiables:
1. **El GM pierde «▶ Aplicar por él»** del inicio de turno de un personaje escondido (no le llega esa tarjeta). Si el jugador no lo aplica, se aplica
   solo al pasar el turno, como siempre; con 👁 Revelar lo oculto prendido, el GM sí lo ve y tiene el botón. ¿Está bien?
2. **El orden de turnos sigue marcando el turno de un creep conocido** aunque esté escondido (decisión del 2026-10-09, P255 c): los jugadores ven
   en la lista «le toca a Blanco creep», aunque no les llegue nada más. ¿Lo dejamos así o la lista tampoco debería marcarlo mientras esté escondido?
3. **Si el escondido es el primero de una ronda nueva**, a sus rivales les llega igual una tarjeta «Ronda N · Pasa el turno», sin nombre (para que
   sepan que cambió la ronda). ¿O preferís que no les llegue nada?
4. **El 📜 Historial del GM** sigue anotando la vida y los estados de un personaje escondido (lo escribe mirando los datos, sin saber quién lo
   ve). ¿También habría que esconderlo ahí, o es el registro del GM y está bien que lo tenga?

### P291 — 🎲 Quién ocupa lugar en el orden de turnos: lo que quedó elegido (2026-11-23, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** (1), (3) y (4) bien como están; (2) «sí, quiero que lo hagas»: «➕ Sumar al orden de turnos» en el menú del token para el GM (en la cola).
> ✅ **(2) Aplicada (2026-11-24):** «➕ Sumar al orden de turnos» / «➖ Sacar del orden» en el «⋯» del token, para el GM (`vtt-hexgrid/js/136`). Dudas: P328.

Ahora hay una sola regla para saber si un token va al orden de turnos (`OrdenTurnos.ocupaLugar`, en `comun/orden-turnos.js`): el **tótem y el
estandarte no** (ni con «Traer tokens», ni con «🎲 Tirar iniciativa de los creeps», ni con Ordenar, ▶ Siguiente, ▶ Iniciar combate o ⏭ Pasar de
ronda); los **personajes, las invocaciones, los creeps y los tokens sueltos sí**. Quedaron elegidas estas cosas, todas cambiables:
1. **Los tokens sueltos siguen entrando** (un NPC puede jugar; un cofre no). Hasta que llegue el «Token suelto paso a paso» con su «¿Ocupa lugar en
   la iniciativa? Sí / No» (en cola), el GM saca a mano con ✕ el que no juega. Ojo: un token suelto del GM cuenta como creep, así que «🎲 Tirar
   iniciativa de los creeps» lo nombra en «Sin datos de: …» (no tiene nada que tirar) y el número se escribe a mano. ¿Preferís que mientras
   tanto no entren y se sumen a mano?
2. **Sumar a mano algo que la regla deja afuera**: hoy el orden de turnos no tiene un botón para agregar una fila suelta (las filas salen de «Traer
   tokens»). La regla ya mira un campo del token (`iniciativa: sí / no`) que es el que va a usar el token suelto paso a paso, pero nada lo escribe
   todavía. ¿Querés un «➕ Sumar al orden de turnos» en el menú del token (para el GM), por si alguna vez un tótem tiene que jugar?
3. **Un orden armado antes del arreglo** con el tótem o el estandarte adentro: siguen viéndose en la lista hasta que el GM toca Traer tokens u
   Ordenar (ahí salen); mientras tanto Tirar no les tira y ▶ Siguiente los saltea sin darles turno (ni inicio ni fin de turno). ¿Está bien?
4. **El Ojo de Kicillof** (la invocación que solo observa) sí entra: se mueve en su turno. ¿Lo dejamos adentro?

### P292 — 💀 Un creep que cae desde GM Tools: lo que quedó elegido (2026-11-23, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** (1) «prácticamente irrelevante… los jugadores matan a los creeps»: queda como está; (2) «sí, corregilo para que la vida no baje de cero» en GM Tools (en la cola).
> ✅ **(2) Aplicada (2026-11-24):** en GM Tools la vida de un creep queda en 0 por cualquier camino («Daño», el recuadro de HP con aviso, habilidades y
> Flash que cuestan vida); un creep guardado con vida negativa se ve y se guarda en 0. Dudas: P329.

Desde hoy un creep que llega a 0 por cualquier camino de GM Tools pierde sus estados como en el mapa (P270), con la línea «💀 X cayó: se le fueron N
estados (…)». Quedaron elegidas estas cosas, todas cambiables:
1. **Quién ve la línea**: va a la Mesa solo si los jugadores conocen al creep (su token no está oculto, ya lo vieron y no estaba en Sigilo al caer); si
   no, el GM ve solo el aviso en su pantalla. Es el mismo criterio del mapa. ¿Está bien?
2. **La vida en negativo**: en GM Tools, «Daño» puede dejar la vida por debajo de 0 (un golpe de 999 a un creep con 5 de vida la dejó en −989), y el
   recuadro de HP también acepta un número negativo; en el mapa la vida nunca baja de 0. Para caer da lo mismo, pero se ve raro y «revivir» desde ahí
   cuenta desde el negativo. ¿Hacemos que en GM Tools tampoco baje de 0?

### P293 — 🎯 Las Apuntadas como el anillo: lo que quedó elegido (2026-11-23, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** (1) está bien que el aviso salga igual («el juego no sabe con qué arma vas a atacar»; además la ballesta es de dos manos); (2) sin orden de turnos, bien; (3) el texto queda como está.

Desde hoy la Apuntada y la Apuntada firme de las ballestas tienen el cartel dorado y el aviso «si te movés, la perdés» del anillo, y ninguna vale en la
ronda 1 (P271). Quedaron elegidas estas cosas, todas cambiables:
1. **Con dos armas en la mano**: el cartel y el aviso salen si cualquiera de las armas en la mano tiene Apuntada, aunque después ataques con la otra
   (el bono sí se suma solo con la ballesta). ¿Está bien, o el aviso debería salir solo si la ballesta es el arma elegida?
2. **Sin orden de turnos** (narrativo o combate sin lista) la Apuntada sigue como antes: vale si no te moviste desde el último Mantenimiento, sin
   «ronda 1», sin cartel ni aviso (igual que el anillo, P258 g).
3. **La 🔍 y el cuadro del duelo** dicen el porqué en tercera persona («no suma: se movió en esta ronda», «es la ronda 1 del combate: vale recién desde
   la ronda 2»), para que sirva igual a quien lo ve desde otra pantalla. ¿Te gusta así o preferís «te moviste»?

### P294 — 🔥 La Varita del muro de fuego ahora también quema al CRUZARLO (2026-11-23, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** «está bien, le pega a quien lo atraviesa».
Para que la varita haga lo mismo que el Muro de fuego (y diga «al entrar o cruzarlo»), su muro ahora pega también a quien lo atraviesa de paso
sin terminar adentro (antes, solo a quien terminaba el movimiento encima). Es lo mismo que hace la habilidad. ¿Está bien, o la varita (más barata,
1d4) solo al terminar adentro?

### ✅ P295 — 🔥 Otras zonas que pegan «en cada Mantenimiento» a quien sigue adentro: ¿también al empezar su turno? (2026-11-23, Claude)

> ✅ **Cerrada (2026-12-04):** la última duda, la Nube de veneno sobre quien ya está envenenado → **(b)** le suma 1 stack, sin tirar ni daño, como la Nube tóxica (dueño). El Aceite ya se resistía con Agilidad en el charco.

> ✅ **Respondida (dueño, 2026-11-23):** «habría que verlas una por una… agruparlas de a dos; en una ronda vemos dos, en otra dos, y así». En la cola, de a dos.
Con orden de turnos, el Muro de fuego y la Varita del muro de fuego ya pegan al empezar el turno de quien está encima. Estas siguen pegando a todos a
la vez al pasar de ronda (no se tocaron):
1. **Con daño**: Varita de la fogata (fuego), Varita del chorro de lava (fuego), Varita de miasma (tóxico + Veneno), Pedos Tóxicos (un duelo por
   token), la Nube tóxica (clase y creep: con el Veneno puesto, +1 stack), la Mina napalm (el piso queda ardiendo: 1d6 de fuego), el 🔥 terreno
   incendiado viejo (ya no se crea) y las zonas que se arman a mano con el asistente de zonas.
2. **Solo un estado**: las nubes y pisos de trampas (Gas adormecedor, Gas somnífero, Nube de veneno, Aceite resbaladizo, Brea pegajosa, Cola de
   carpintero, Resina de árbol negro, Arena movediza, las trampas de arena de varita) y las varitas del aceite, del farol, de arena movediza (y la
   mayor) y de la luz flotante.
¿Pasamos alguna (o todas las de daño) a «al empezar su turno», o quedan así?

### P296 — 🔥 La Varita del muro de fuego: ¿la frena también la Defensa especial? (2026-11-23, Claude)

Probado con clics: el muro de la **habilidad** Muro de fuego es daño **directo** (no lo frena la Defensa especial; sí la resistencia al fuego), pero
el de la **Varita del muro de fuego** no está marcado como directo, así que hoy le resta **la Defensa especial y la resistencia al fuego** de quien lo
recibe (como cualquier daño de fuego de una habilidad). El texto de la varita no dice nada de eso. ¿Queda así (la varita, más barata, la frena también
la Defensa especial) o la paso a daño directo, como el Muro de la habilidad?

> ✅ **Respondida (dueño, 2026-11-23):** «probablemente sea un daño bajo (1d4) y debería ser daño directo». Hecho: la varita es daño directo (no la
> frenan la Defensa ni la Defensa especial; sí la resistencia al fuego y la Suela gruesa); las ya guardadas se ponen al día solas.

### P297 — 🔥 ¿Lo que frena el daño de una zona, con el número de quien la recibe? (2026-11-23, Claude)

El cartel de la zona y el renglón de «Empieza tu turno» ahora dicen qué frena el daño, y con un personaje muestran su número: «(lo frena su
resistencia al fuego 2)», «(es inmune al fuego: su resistencia al fuego es 99)», y la Suela gruesa si la tiene. De un **creep** el número solo lo ve
el GM (a un jugador no se le cuenta la resistencia de un rival); de una **invocación** no se muestra el número (se lee aparte y el cartel sale antes):
dice «lo frena su resistencia al fuego» a secas, y la cuenta del cuadro del duelo sí trae el número. ¿Está bien así, o preferís el texto sin números
para todos (el número, solo en la cuenta)?

> ✅ **Respondida (dueño, 2026-11-23):** «me gustaría que el equipo rival no vea el número, pero que sí diga resistente al fuego, resistente a lo
> tóxico, pero que no diga cuánto». Hecho: el número lo ve solo el bando de quien recibe el daño (el GM, el de los creeps; los jugadores, el de los
> personajes); el rival lee «es resistente» / «es inmune» / «es vulnerable» (de un creep, solo lo ya descubierto); en la cuenta del duelo, «−
> Resistencia al fuego» sin valor; en la Mesa y la Crónica (las ven todos), siempre sin el número. Lo que quedó elegido: P298.

### P298 — 🔥 La resistencia sin número para el rival: lo que quedó elegido (2026-11-23, Claude)

> ✅ **Respondida (dueño, 2026-11-23):** (1) «el GM está bien que lo vea» (el número de la resistencia de los jugadores); «el tema son los jugadores a los creeps» (en la cola). (2) bien, «si el jugador deduce la resistencia tampoco es tan grave». (3) Mesa sin números, bien. (4) la Suela gruesa: «no me acuerdo bien qué es», revisarla (en la cola).

1. **El GM ante un personaje**: como pediste («el equipo rival no vea el número»), el GM tampoco ve el número de la resistencia de un personaje en el
   cartel ni en la cuenta del duelo (es del bando de los creeps), aunque igual lo puede ver en la ficha. ¿Está bien, o el GM («ve todo») lo ve siempre?
2. **Se puede deducir restando**: la cuenta muestra la tirada (4) y lo que entra (2), así que el rival puede sacar la cuenta. Lo dejé así para que la
   cuenta se siga entendiendo. ¿Alcanza, o preferís esconder también el «pasa»?
3. **La Mesa, sin número para todos**: la línea del daño en la Mesa la ven los dos bandos, así que ahí la resistencia va siempre sin número (también
   para su propio bando, que lo ve en el cuadro). ¿Está bien?
4. **La Suela gruesa del rival**: en el cartel, al rival no se le nombra la Suela gruesa de quien lo recibe (es parte de lo que lo frena, con número).
   ¿Se nombra sin número, o queda así?

### ✅ P299 — 🐝 «Empieza tu turno» de una invocación no dice de quién es el turno (2026-11-23, Claude, cola de pruebas)

**Decidido (dueño, 2026-11-23): sí, que diga su nombre** («▶ Empieza el turno de Abeja de prueba»). **Aplicado (2026-11-23):** el título dice «▶ Empieza el turno de <invocación>», el primer renglón «🐝 Es el turno de <invocación>: empieza el turno de tu invocación, no el de <personaje>», «Sus estados» en vez de «Tus estados», el renglón de la zona «<invocación> está adentro al empezar su turno» y «⏱ YA NO ES SU TURNO» (vtt-hexgrid/js/16 `inicioDeInvocacion`, js/04).

Probando la Abeja de prueba (una invocación del Jugador 1 con turno propio en el orden) parada sobre el Muro de fuego: al empezar su turno, al Jugador 1
le sale la ventana de siempre, «▶ Empieza tu turno», con «Lo que pasa al empezar: nada que cambie» y el renglón del Muro («le entra 3d4 de daño de
fuego…»). En ningún lado dice que es el turno de **la abeja** y no el de su personaje (el título es el mismo; el renglón dice «le entra», sin nombre).
Con un personaje y una invocación en el orden, el jugador puede confundirse. ¿Le sumamos el nombre («▶ Empieza el turno de Abeja de prueba», o «Abeja de
prueba: le entra 3d4…»), o se deja así?

### ✅ P300 — 🔥 «Lo frena su resistencia al fuego» cuando la resistencia es 0 (2026-11-23, Claude, cola de pruebas)

**Decidido (dueño, 2026-11-23): opción (a)**: la frase sale solo cuando de verdad tiene algo de resistencia; con 0, no se nombra. **Aplicado (2026-11-23):** `ZonaDetalle.frenoCorto` (comun/zona-detalle.js) no nombra la resistencia cuando se sabe que es 0; sin el número (una invocación, o un creep que los jugadores no descubrieron) sigue como antes.

El cartel y el renglón de una zona de fuego dicen «No hay tirada para esquivarla: le entra 1d4 de daño de fuego (lo frena su resistencia al fuego)»
también cuando quien lo recibe tiene resistencia 0 (lo vi en la pantalla del GM con Blanco creep, resistencia al fuego 0: el GM ve el número de los
creeps, y ahí no hay nada que frene). Con un número se lee «(lo frena su resistencia al fuego 2)»; con 0 queda como si algo frenara. Opciones:
(a) con 0, no nombrar la resistencia («le entra 1d4 de daño de fuego»); (b) dejarla como recordatorio de que existe; (c) «(sin resistencia al fuego)».
En una invocación (que no tiene el número a mano) se seguiría diciendo como hoy.

### ✅ P301 — 🐝 Una invocación que entra al orden en un lugar que ya pasó en esta ronda: ¿juega recién en la próxima? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (b)** — si su lugar ya pasó, en esta ronda juega igual al final, y desde la próxima en su lugar. **Hecho (2026-11-26)**, también para los refuerzos y el ➕ a mano (P328 2); varios al final, por su tirada (P349).

Desde hoy, al invocar con el orden de turnos armado, la invocación tira su iniciativa y entra en su lugar según la tirada (P275). Si ese lugar queda
**antes** de quien tiene el turno (por ejemplo, el Jugador 1 tiene 0, invoca en su turno y la abeja saca 3), su lugar ya pasó en esta ronda.
**Elegí lo más conservador: en esta ronda no juega y juega desde la próxima** (nadie juega fuera de su lugar). La Crónica lo dice: «Su lugar ya pasó
en esta ronda: juega desde la próxima». Ojo con el Mareo de invocación: su primer turno (el mareado) es el de la próxima ronda, así que recién actúa
de verdad en la siguiente. Antes entraba siempre al final, jugaba mareada en esta misma ronda y actuaba en la próxima. Opciones:
(a) como quedó: juega desde la próxima ronda;
(b) en esta ronda juega igual, al final (o justo después de quien tiene el turno), y desde la próxima en su lugar;
(c) como (a), pero si su lugar ya pasó, entra sin Mareo (para que no pierda una ronda más que antes).
Salida a mano: el GM la mueve con ▲▼ o le da el turno con clic derecho en su nombre.

### ✅ P302 — 🐝 ¿Quién tira la iniciativa de la invocación? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (a)** — la tira sola la pantalla del GM, como quedó.

Pediste que la invocación «venga acompañada de una tirada de iniciativa» y que se ubique sola. **Quedó automática: la tira la pantalla del GM** al ver
aparecer el token (como hasta ahora la metía al final del orden), con la Iniciativa de la invocación (la de sus datos: Agilidad y lo que la suba, más
lo fijo como la Prisa). La tirada va a la Mesa como cualquier tirada de iniciativa («Iniciativa · Abeja de prueba», con los dados 3D), firmada por el GM.
Choca un poco con la regla «las tiradas las hace el involucrado»: si preferís, al invocar le puede salir al jugador un botón «🎲 Tirar la iniciativa de
<invocación>» y recién al tocarlo entra al orden. Opciones: (a) automática, como quedó; (b) la tira el jugador con su botón (si no la tira en un rato,
el GM puede tirarla por él). Además: si el GM no tiene el mapa abierto, la invocación no entra al orden (igual que antes); si no se pueden leer sus datos,
entra al final con 0 y se le avisa al GM para que escriba el número.

### ✅ P303 — 🐝 Empate de iniciativa entre la invocación y alguien que ya estaba (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (a)** — en un empate queda después de los que ya estaban, su invocador incluido, como quedó.

Si la invocación saca lo mismo que alguien del orden (por ejemplo, su invocador), **queda después de los que ya estaban** (como Ordenar, que deja los
empates en el orden previo). Opciones: (a) como quedó, después; (b) antes; (c) siempre justo después de su invocador, saque lo que saque si empata con él;
(d) desempate al azar o por Agilidad.

### P304 — 🐝 Las invocaciones que ya estaban en el mapa: ¿también tiran iniciativa? (2026-11-23, Claude, cola de programación)

Lo nuevo vale para la invocación que **aparece** en el mapa con el orden ya armado. Quedan afuera, sin cambios:
1. Las que ya están en el mapa cuando el GM arma el orden con «Traer tokens»: entran con 0 y ni «🎲 Tirar iniciativa» del jugador ni la del GM («de los
   creeps») les tira, así que con Ordenar quedan últimas. ¿Querés que el «🎲 Tirar iniciativa» del jugador tire también la de sus invocaciones del orden?
2. Las que quedaron **fuera** del orden (como la Abeja de prueba hasta hoy: el GM la sacó con ✕, o estaba antes de armar el orden): siguen fuera, sin
   turno propio (les toca con su dueño o al pasar de ronda). ¿Pasan todas a tener turno, o se deja como decisión del GM?
3. Una invocación con el token puesto de antemano (sin invocar) que después se invoca: el token no aparece de nuevo (ya estaba), así que no tira.

### ✅ P305 — 📦 El token suelto paso a paso: ¿con qué respuesta arranca cada pregunta? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (a)** — arranca en «No» para la iniciativa y «No» para la vida, como quedó.

Crear un token suelto ahora son tres pasos: «Cómo es» (nombre, descripción, imagen, color), «¿Ocupa lugar en la iniciativa? Sí / No» y «¿El token tiene
vida? Sí / No» (con cuánta). Como dijiste «esto es para objetos inanimados», **uno nuevo arranca con las dos en «No»** (queda afuera del orden de turnos
y sin vida); se cambia con un clic. Los que ya estaban puestos antes (sin la respuesta guardada) siguen como hasta ahora: ocupan lugar. Opciones:
(a) como quedó: «No» y «No»; (b) la iniciativa en «Sí» (un NPC que actúa) y la vida en «No»; (c) sin nada marcado: hay que elegir las dos para poder
ponerlo. Esto resuelve la primera parte de P277 (el token suelto de un jugador fuera del orden: lo decide quien lo crea).

### ✅ P306 — 📦 Atacar a un objeto: ¿Evasión 1 y crítico como siempre? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (b)** — sin crítico contra objetos. En la cola de programación.

Pediste que al token suelto con vida «se lo pueda elegir como objetivo de ataques… y hasta ahí nomás». Quedó así: **se defiende solo con «🪨 Evasión 1
(es un objeto)»** (la Evasión nunca baja de 1, como con el Stun), sin tirar; **no tiene Defensa, escudos, resistencias ni estados**, así que el golpe
entra entero a su vida. Contesta la defensa la pantalla de quien lo puso (si no está, el GM lo escribe a mano en el cuadro). Como la Evasión es 1,
**casi siempre sale crítico** y el daño se multiplica (las reglas de siempre). Opciones: (a) como quedó; (b) a un objeto no se le hace crítico (el
golpe entra con su daño normal); (c) que quien lo crea le ponga una Defensa (un número que se resta, como la armadura). Con una habilidad dirigida pasa
lo mismo: su resistencia vale 1 (la Evasión) o 0 (las demás).

### ✅ P307 — 📦 Un objeto que llega a 0 de vida: ¿qué pasa? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (d)** — al llegar a 0, le llega un aviso a quien lo puso para que lo saque. En la cola de programación.

**Elegí lo más conservador: queda en el mapa, «💥 Roto»** (lo dicen su tarjeta 🪪 y el globo al pasar el mouse), y lo saca quien lo puso o el GM. No
cuenta como caído (no tiene ✚ Revivir ni turnos de muerte) y se lo puede seguir atacando (no le baja de 0). Opciones: (a) como quedó; (b) que se borre
solo del mapa al llegar a 0; (c) que quede roto y ya no se lo pueda elegir como objetivo (como un caído); (d) un aviso al que lo puso: «X se rompió:
¿lo sacás del mapa?».

### ✅ P308 — 📦 La vida de un objeto del GM, ¿la ven los jugadores? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (a)** — los jugadores no ven los números de la vida de un objeto del GM, como con los creeps.

La vida del token suelto **de un jugador** la ve todo el mundo (en el círculo rojo del token y en su tarjeta). La de uno **del GM** se maneja como la de
un creep: los jugadores no ven los números, solo «❤ Tiene vida · se lo puede atacar» y, al llegar a 0, «💥 Roto». Opciones: (a) como quedó; (b) que la
de todos los objetos se vea (una puerta no tiene secretos); (c) que lo elija el GM al crearlo.

### ✅ P309 — 🎁 Dos 🎁 que no son ni «dar» ni botín: ¿se quedan? (2026-11-23, Claude, cola de programación, de P278)

**Dueño (2026-11-23): «ponelo al final de la cola para ver en detalle».** En la cola de programación.

Al pasar el «dar» a 🤝 (P278: «que el regalo quede solo para el botín»), quedaron dos 🎁 que no son del botín ni sirven para dar algo, y no los toqué:
(a) en el **Generador de tiendas**, la casilla «🎁 Permitir agregar gratis» (deja que los jugadores sumen ítems de la tienda sin pagar);
(b) en la **📐 Guía de diseño**, la tarjeta «Ver todos los efectos» y el título «🎁 Efectos para un arma» (la lista de efectos al golpear).
Opciones: (1) dejarlos así; (2) cambiarles el ícono para que el 🎁 sea de verdad solo el botín (por ejemplo, (a) 🆓 o 💸 y (b) 💥 o 🗡).

> ✅ **Decidida (dueño, 2026-11-26): (2).** Hecho: la casilla del generador de tiendas pasó a «🆓 Permitir agregar gratis» y la Guía de diseño a «💥 Efectos para un arma» (y su tarjeta). El 🎁 queda solo para el botín.


### P310 — 🤝 Dos 🤝 en el menú de un token, con funciones distintas (2026-11-23, Claude, cola de programación, de P278)

Con el cambio de P278, en el menú de un token de personaje hay dos 🤝, en anillos distintos (nunca los dos a la vista a la vez):
(1) en el **primer anillo**, el de **mano a mano** (ya estaba): sale cuando el token está pegado al tuyo; abre «Con X: 🤝 Darle un ítem / 🙋 Pedirle un
ítem» (el otro acepta o rechaza; en combate cuesta No2). Lo ve un jugador, y también el GM cuando tiene 🎮 el control de un personaje pegado;
(2) en el **«⋯»**, solo para el GM: «Dar un ítem (o DDE, o despojos)», que entra **directo**, con su cartel, sin costo.
Hacen cosas parecidas pero con reglas distintas. Opciones: (a) dejarlo así (los dos son «pasar cosas», que es lo que pidió el dueño); (b) diferenciar
uno (por ejemplo, el del GM con 🤝 y el de mano a mano con 🫴, o al revés). Mientras, quedó (a).

### ✅ P311 — 📣 El aviso de la Mesa al clavar un tótem o un estandarte nombra al creep aunque esté escondido (2026-11-23, Claude, de P281)

**Decidido (dueño, 2026-11-23): (b)** — si el creep está escondido, la Mesa y la Crónica dicen «Alguien clava…». En la cola de programación.

> ✅ **Aplicada (2026-11-26)** (`vtt-hexgrid/js/73` `estandarteAnunciar`, js/12, js/130, js/29, `comun/mesa.js`): con el creep escondido, la versión con
> el nombre va marcada para el GM (y quien lo vea) y la de «Alguien» para los demás; la línea ⚡ de la habilidad, solo para los que lo ven. Probado con clics.

Con P281 el token ya no nombra al creep, y «Ver detalle» dice «Alguien» si quien lo clavó no está a la vista. Pero al clavarlo, la Mesa y la Crónica
siempre dicen «Blanco creep clava un tótem de silencio…» (y el ⚡ con el nombre de la habilidad), aunque el creep esté oculto o en sigilo. ¿Se hace como
con otras acciones de un creep escondido (una frase incierta, «Alguien clava un tótem…», o solo para el GM), o queda así? Mientras, quedó como estaba.

### ✅ P312 — 🎒 La mochila pasada de ranuras, ¿suma al sobrepeso? (2026-11-23, Claude, cola de programación)

**Decidido (dueño, 2026-11-23): (a)** — cada ranura de más de la mochila pesa 1 y se suma al peso del equipo contra la Carga máxima. Además:
- **Emparejar los avisos**: el baúl y lo que te pasa otro jugador avisan y dejan seguir (como el 🤝 Dar); el cartel muestra la cuenta.
- **Cartel «⚖ Tenés sobrepeso»** con todo el detalle de lo que implica y «Aceptar», donde sea que pase (ficha, mapa…): al equiparse algo, y también
  al recibir cosas en la mochila (GM, botín, otro jugador, baúl, tienda) que lo hagan pasar a tener sobrepeso o se lo suban.
- **Regla nueva: cada punto de sobrepeso resta 1 a la iniciativa.** Al iniciar el combate: tirada − sobrepeso es el número de la tabla. Si en medio
  del combate cambia el sobrepeso (sube o baja), sale el cartel, se ajusta el número y se reordena la tabla; si le corresponde otro lugar se lo
  mueve, pero **nadie repite ni pierde turno**: si ya jugó esta ronda no vuelve a jugar; si no jugó, juega igual esta ronda; desde la próxima, en su
  lugar nuevo. Si baja o se va el sobrepeso, **recupera** (siempre es tirada − sobrepeso de ese momento).
- Creeps e invocaciones siguen sin sobrepeso.

> ✅ **Hecho (2026-11-23):** la cuenta en `FichaCalculo.calcular` (`ranurasDeMas`, `pesoTotal`); el cartel «⚖ Tenés sobrepeso» en la ficha suelta
> (`sobrepesoVigilar`, ficha js/02) y en el mapa (js/132, también para lo que cambia la ficha lite o la Botonera); la Iniciativa −sobrepeso (la
> tirada, la fila del orden recuerda `sobre`, y el GM la acomoda en combate con `OrdenTurnos.reubicarPorValor`); los avisos de aceptar de otro jugador
> y del baúl, que preguntan y dejan seguir. Dudas que salieron: P313.

Pedido del dueño (2026-11-22): «revisar el sobrepeso y evaluar que la mochila sobrecargada también se sume al de sobrepeso». Viene de P262 (5).

**Cómo funciona hoy (diagnóstico):**
- **El sobrepeso** sale de sumar el peso de **lo equipado** (armas incluidas) contra la **Carga máxima**, que por defecto es igual a la
  **Fuerza** (fórmula `crgmax: 'fue'`, `comun/ficha-guardado.js`; se puede cambiar en la ficha y sumar bonos, ej. la pasiva «+1 Crg.Max»). La
  cuenta es `FichaCalculo.calcular` (`comun/ficha-calculo.js`: `pesoEquipado`, `sobrecarga = peso equipado − Carga máxima`). Lo de la mochila
  y el cinturón no pesa nada.
- **Qué hace** (P108, recargos del 2026-11-11): aparece el estado derivado **⚖ Sobrepeso** (`FichaResumen.estadoSobrepeso`, no se guarda; el
  mapa lo lee del resumen con `sobrepesoDeToken`, `vtt-hexgrid/js/04`). (1) **Evasión con −1 por cada punto de más**, o pagar **1 No2** para tirar
  sin penalidad (se elige en el cuadro del duelo, `comun/ficha-duelo.js`, o en el cartel «Tenés sobrepeso» de la ficha y la Botonera). (2) **+1 No2
  fijo** al Parry y «Poner escudo» (2 No2; con Parada fácil, 1) y al dodge roll (`Combatiente.recargoSobrepeso` / `costoParrySobrepeso`,
  `comun/combatiente.js`; dodge en `vtt-hexgrid/js/06-mouse.js`). Solo personajes: ni creeps ni invocaciones.
- **Dónde se ve:** la barra «Peso equipado N / Crg.Max» y el renglón rojo «Te pasás por N…» de la ficha; el panel 🛡 Equipo (`comun/ficha-equipo.js`);
  el estado entre los estados alterados; la cuenta en cada botón de defensa del duelo.
- **Las ranuras de la mochila:** cada ítem no equipado ocupa al menos 1 (una pila de apilables, 1; con Morral de cazador los trofeos no ocupan).
  Capacidad = **20** por defecto (número editable en la ficha) + lo que dé la mochila equipada (`FichaEquipo.mochilaUsada` / `capMochila`). Pasarse
  **no tiene ningún efecto de juego**; solo avisos, y no parejos entre caminos: «🎁 Dar a un jugador» avisa al GM y da igual, y al que recibe le sale
  «Tu mochila quedó pasada: 32 de 20 ranuras…» y una línea en la Mesa (`comun/dar-jugador.js`); el botín avisa «ojo: tu mochila no da» y llega igual
  (`comun/ficha-botin.js`); la tienda no mira; en cambio **aceptar lo que te pasa otro jugador y sacar del baúl sí se frenan** («Mochila llena: no
  entra», `comun/intercambio.js`).
- **El cinturón:** 5 ranuras (1 por unidad) + lo que dé el cinturón equipado. Ese sí es un tope: lo que no entra queda en la mochila.

**Opciones** (ejemplo: Fuerza 8 → Carga máxima 8; equipo que pesa 7; mochila con 24 de 20 ranuras = 4 de más):
- **(a) Cada ranura de más pesa 1** y se suma al peso del equipo. 7 + 4 = 11 contra 8 → sobrepeso 3: Evasión −3 (o 1 No2), Parry 2 No2. Con 32/20
  serían 12 de más → sobrepeso 11. Simple, una sola cuenta; el que tiene Fuerza de sobra «carga» la mochila pasada sin castigo. Contra: se dispara
  rápido si la mochila está muy pasada (aunque pagando 1 No2 la Evasión sale sin penalidad igual).
- **(b) Un punto de sobrepeso cada 5 ranuras de más** (o fracción), aparte del peso del equipo. 24/20 → +1; 32/20 → +3. Con el equipo de 7 (sin
  sobrepeso propio) queda sobrepeso 1. Más suave y no depende de la Fuerza. Contra: dos cuentas para explicar.
- **(c) Pasarse de ranuras da Sobrepeso directo, fijo**: 21/20 o 32/20, igual: el +1 No2 a Parry/dodge y Evasión −1 (o pagar). Clarísimo, pero da lo
  mismo una ranura que doce.
- **(d) Solo avisar**: un estado recordatorio «🎒 Mochila pasada», sin penalidad (lo de hoy, más visible).

En todas: el cinturón no cambia, los creeps e invocaciones siguen sin sobrepeso, y la salida a mano es la de siempre (la capacidad de la mochila
y la fórmula de la Carga máxima se editan en la ficha). Aprovechando el cambio, se pueden emparejar los avisos (que aceptar de otro jugador y el
baúl avisen y dejen seguir, como el 🎁 Dar) y poner la cuenta en el cartel: «tu equipo pesa 7 + 4 ranuras de más en la mochila = 11; tu Carga
máxima es 8».
**Recomendación de Claude: (a)**, por simple y porque usa la Fuerza («lo que no entra lo llevás colgado»). Mientras, queda como está.

### ✅ P313 — ⚖ Lo que quedó elegido «mientras tanto» al programar el sobrepeso con la mochila (2026-11-23, Claude, cola de programación, de P312)

**Decidido (dueño, 2026-11-23)** — **cambio de opinión sobre P312**: si en medio del combate cambia el número de iniciativa (por el sobrepeso) y eso
moviera a alguien en la tabla, **el reacomodo se hace al pasar de ronda, no en el momento** (el número se ajusta en el momento; el orden, en la
ronda siguiente). Con eso el punto 1 ya no hace falta. **2:** el cartel sale solo en la pantalla donde se hizo el cambio. **3:** sí, cartel
«ya no tenés sobrepeso» cuando se va. **4:** bien como quedó (el número escrito a mano ya viene con el sobrepeso restado).
> ✅ **Hecho (2026-11-23):** el GM cambia solo el número (`OrdenTurnos.cambiarValor`) y anota en `iniciativa.reubicar` a quien le tocaría otro lugar;
> `iniciativaSiguiente` lo acomoda al empezar la ronda (`reubicarAlEmpezar`); ya no sale «🔁 Le vuelve a tocar» por esto. El resumen dice qué pantalla
> guardó el cambio (`pantalla`) y el cartel sale solo ahí (`Combatiente.sobrepesoAviso`); lo que guarda otra persona (el GM directo) lo muestra el mapa
> del dueño. Carteles «tu sobrepeso bajó» (corto, como el de «subió») y «Ya no tenés sobrepeso» (qué tenía antes y qué recupera).

1. **«Ya jugó: no vuelve a jugar»**: cuando el sobrepeso le baja el número a alguien que ya jugó y queda después de quien tiene el turno, se lo anota
   como que ya jugó (como un ▼ del GM). Al llegarle de nuevo en la ronda, el mapa le pregunta al GM lo de siempre, «🔁 Le vuelve a tocar: ¿vuelve a
   actuar? Sí / No, se saltea» (la regla del 2026-10-29 para cualquiera que bajaron después de jugar). ¿Lo salteamos sin preguntar en este caso?
   Mientras, queda la pregunta (es la salida a mano: el GM contesta «No»).
2. **El cartel sale en cada pantalla abierta del dueño**: si el jugador tiene el mapa y la ficha suelta abiertos a la vez, le sale en las dos (en el
   mapa, con la Botonera o la ficha lite, una sola vez). ¿Está bien, o solo en la pantalla donde hizo el cambio?
3. **Bajar el sobrepeso no tiene cartel** (solo la línea de la Mesa si está en el orden de turnos y el ⚖ desaparece de la ficha). ¿Querés un aviso
   «ya no tenés sobrepeso»?
4. **Un número de iniciativa escrito a mano**: si el GM (o el jugador) escribe el número de una fila que ya tenía el sobrepeso restado, se toma como
   que el número nuevo ya lo tiene restado (si después el sobrepeso cambia, se ajusta desde ahí). Una fila sin tirar no se toca hasta que se tira.


### ✅ P314 — 🔘 Guardar quién puso cada estado y con qué (2026-11-23, Claude, cola de programación: el globo de los iconitos y el detalle en ◎)

**Decidido (dueño, 2026-11-23): «en principio no hace falta».** Los estados no guardan quién los puso; queda como está.

**Contexto.** El dueño pidió (2026-11-23) que el globo de los iconitos de alrededor del token diga solo el efecto y que el detalle —«cuál es el
origen, por qué, quién es el caster»— vaya en la ventana ◎ Estados alterados del token. Hecho con lo que hoy se guarda: la cuenta del sobrepeso, de
qué pasiva o pieza viene un estado derivado, a quién protege, a quién marcó, de quién tiene miedo, quién lo provocó, quién le pegó la Sanguijuela,
quién le puso un Escudo elemental y en qué arma va un Arma elemental. **Lo que hoy NO se guarda en el estado**: quién se lo puso y con qué (un
Veneno, una Quemadura, un Stun de un creep o de un jugador). El aviso que le llega al personaje sí trae ese texto (`origen`, p. ej. «Arcano 3:
Lengua de fuego»), pero al aplicarlo se pierde; en un creep, no se anota nada.

**Propuesta.** Que todo estado que se pone sobre otro guarde `puestoPor` ({nombre, id del token}) y `con` (el nombre de la habilidad, el arma o la
zona), lo publique el resumen y la ventana ◎ lo muestre («Lo puso Arcano 3 · con Lengua de fuego»), respetando lo oculto: un creep escondido o en
sigilo sale como «alguien que no se ve» para los jugadores (ya lo hace así con el Miedo y los demás nombres). Toca varios caminos (el duelo, las
zonas, las trampas, las habilidades sobre sí, GM Tools, los avisos a la ficha), por eso no se hizo de una.

**Mientras tanto (lo conservador):** la ventana ◎ muestra solo lo que ya existe; no se inventa el origen de los que no lo traen.

### ✅ P315 — 🏷 ¿El asistente de personaje nuevo marca el rol de la clase que se eligió? (2026-11-24, Claude, al programar las etiquetas de las pasivas)

En el asistente de personaje nuevo, la clase se elige en el primer paso (Warrior, Tanque, Asalto…), así que ahí sí se sabe el rol cuando se llega a
«Pasivas». El pedido decía que en los personajes de los jugadores no se marque ningún rol (todavía no dicen su clase en la ficha), así que no se marca.

**Recomendación:** marcarlo en el asistente (es justo el momento en que el jugador eligió la clase; se saca con un clic y el «Mostrando N de 47» dice
cuántas quedan afuera).

**Mientras tanto (lo conservador):** el asistente abre las pasivas sin ningún rol marcado, como «+ Pasiva» en la ficha.

> ✅ **Decidida (dueño, 2026-11-27, la recomendación):** sí: el asistente de personaje nuevo abre las pasivas con el rol de la clase elegida ya marcado. **Aplicada el 2026-11-27.**


### ✅ P316 — 🏷 Las pasivas subidas antes de las etiquetas nuevas, y el «✎ Etiquetas» del dueño (2026-11-24, Claude)

Hoy hay una sola pasiva subida a la Biblioteca: la **corrección de Regeneración** (auditada), sin etiquetas. Como reemplaza a la de fábrica, en
«+ Pasiva» se ve como «🏷 sin etiquetar» y aparece con cualquier filtro (nunca se esconde). Para que se filtre como las demás, hay que ponerle
etiquetas: el dueño puede hacerlo con «✎ Etiquetas» en la Biblioteca (hoy es un campo de texto: escribir `cualquiera, tanque, warrior, aguante`).

**Pregunta:** ¿que «✎ Etiquetas» del dueño use también los botoncitos por familia (como «Subir a la biblioteca»)? **Recomendación:** sí, para no tener
que escribir las palabras a mano.

**Mientras tanto (lo conservador):** las que no tienen ninguna etiqueta nueva se muestran siempre, marcadas «🏷 sin etiquetar»; una pasiva con
etiquetas nuevas en una familia y ninguna en otra cuenta como «cualquiera» en la que le falta.

> ✅ **Decidida (dueño, 2026-11-27, la recomendación):** sí: el «✎ Etiquetas» de la Biblioteca usa los mismos botoncitos por familia que «Subir». **Aplicada el 2026-11-27.**


### ✅ P317 — 🧪 Los consumibles que sube el grupo no se ven en el catálogo abierto (2026-11-24, Claude)

**Dueño (2026-11-24):** pasa a la lista de diseño («no sé bien si quiero que cualquiera pueda subir consumibles»). Y **decidido**: los
consumibles propios «a mano» **no van al catálogo**: «es para uso específico, narrativo de la partida. No quiero que nada de eso vaya al
catálogo». O sea: un consumible a mano no se puede subir al catálogo (sin «⬆ Subir al catálogo»), y el editor del catálogo de fábrica no los ofrece.

En el «Catálogo del fabricante» de la ficha (sin tienda) los consumibles se esconden salvo los esenciales; para ver uno subido por el grupo (por ejemplo un
consumible propio «✋ a mano») hay que tocar el 👁 (ver el catálogo completo). En una tienda se ve solo si el GM lo pone.

**Pregunta:** ¿un consumible subido por el grupo debería verse en el catálogo abierto sin el 👁? **Recomendación:** sí, los subidos por el grupo (son pocos
y alguien los subió para usarlos).

**Mientras tanto (lo conservador):** queda como está: se ven con el 👁.

### P318 — 🕊️ Ajustes de los mensajes (P285): lo que quedó elegido «mientras tanto» (2026-11-24, Claude)

**Respuestas del dueño (2026-11-24):** (2) «en la crónica se debería poder leer el mensaje directamente» (la tarjeta de la Crónica muestra el
texto del mensaje; el aviso nuevo también queda). (4) «habría que corregirlo»: `/r Nombre hola` no tiene que mandar el nombre como texto. El
resto (1, 3, 5, 6) sin objeciones: queda como está. Varias conversaciones: la propuesta (a)(b)(c) le gusta; (d) cambia: **un jugador sí
puede borrar lo suyo**; chat grupal con nombre opcional, archivar en vez de cerrar, sin salirse de un chat grupal por ahora.

> ✅ **Aplicado (2026-11-24):** (2) la tarjeta de la Crónica muestra el mensaje entero (antes se cortaba a 220 letras; si es muy largo, se
> desplaza adentro de la tarjeta). (4) `/r Nombre hola`: si lo que sigue a `/r` empieza con el nombre de alguien de la partida (persona o
> personaje, como lo reconoce `/m`), el nombre sale del texto y se le responde **a esa persona**; si no calza ningún nombre, va todo como texto
> al último que te escribió.

Pedido del dueño (P285 y sus directrices del 2026-11-24). Está hecho (`comun/mensajes.js`); quedan cosas chicas para decidir:
1. **El 📣 mensaje a todo el grupo vive en la Mesa** (es una línea de la Mesa, como una tirada, sin reglas nuevas de Firebase). Por eso se borra
   igual que las tiradas: con el 🗑, con «Registro nuevo» **y con la limpieza automática de lo viejo** (los secretos no se borran solos). Lo ve
   también quien entra después a la partida. ¿Está bien? **Recomendación:** sí; si se quiere que duren como los secretos, hace falta una
   colección propia y reglas nuevas.
2. **En el mapa, al llegar un secreto salen dos cosas**: la tarjeta de la Crónica (la de antes, con brillo) y el aviso flotante nuevo junto a la
   paloma. ¿Las dos o solo el aviso? **Recomendación:** dejar las dos un par de sesiones y ver si molesta. **Mientras tanto:** las dos (un
   📣 público solo da el aviso, no la tarjeta).
3. **«Leído» de lo público es por navegador**: si el mismo jugador lo leyó en otra compu, ahí le sigue apareciendo sin leer. Lo público que ya
   estaba antes de abrir por primera vez no cuenta como sin leer. ¿Alcanza? **Recomendación:** sí.
4. **`/r` responde al último que te mandó un secreto** (no a un 📣 público). `/r` sin texto abre esa conversación. Si alguien escribe por
   costumbre `/r Nombre hola`, el nombre va como parte del texto, al último que le escribió. ¿Bien? **Recomendación:** sí.
5. **Lo que mandé, en mi Mesa con otro tono** (sin brillo, borde punteado: «🕊️ Tu mensaje secreto para X»), para que no se confunda con lo que
   me llega. ¿Bien?
6. **El aviso flotante** dura 7 segundos, muestra el principio del texto y se apilan hasta 3. Con «reducir movimiento» del sistema, la paloma no
   vibra: se le marca un contorno. ¿Bien?

### ✅ P319 — 🤐 El Silencio del Tótem: cuando ya estaba silenciado por otra cosa (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): como lo recomendado** — queda así (el tótem nunca saca un Silencio que no puso él; si se lo sacan estando adentro, le vuelve a entrar).
Desde el 2026-11-24 el aura del Tótem de silencio le pone el estado Silencio de verdad a los rivales que están adentro y se lo saca al salir
(`vtt-hexgrid/js/134-totem-silencio.js`). Un mismo personaje no puede tener dos «Silencio» a la vez (el nuevo renueva al que hay). Quedó así,
mientras tanto (lo conservador: nunca le saca un Silencio que no puso el tótem):
1. **Entra al aura con un Silencio que ya tenía** (una Runa, un golpe): no se le pone el del tótem; queda el suyo, con sus turnos. Si ese se le
   vence estando adentro, ahí entra el del tótem. Al salir, el suyo no se toca.
2. **Le cae otro Silencio estando adentro** (con turnos): reemplaza al del tótem (el nuevo renueva al viejo); al salir del aura no se le saca.
   Cuando se le vence, si sigue adentro, vuelve el del tótem.
3. **Le sacan el Silencio del tótem estando adentro** (Purificar, «Limpiar», a mano): vuelve a entrarle al segundo, mientras siga adentro.
¿Está bien así? **Recomendación de Claude:** sí; lo único discutible es el 3 (si una limpieza debería protegerlo un rato del aura).

### ✅ P320 — 🙈 Un área le pega a alguien escondido: ¿los talismanes de quien la lanzó le avisan? (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): como lo propuesto.** (1) Lo que le pasa a quien lanzó el área por sus talismanes (la quemadura del diablito,
curarse, el Orbe salvaje…) pasa igual, pero sin que el aviso deje en evidencia que le pegó a alguien escondido (p. ej. que le aparezca al GM
recién al terminar el turno, o sin decir por qué). (2) Lo que le cae al escondido por esos talismanes (el Maldito de la Cabeza reducida, el +2 de
la Botella…) lo ve solo su bando, como el resto de su duelo secreto. **Aplicado (2026-11-24)**: se eligió «sin decir por qué» (le llega en el
momento, con un texto que no nombra al escondido ni dice que fue por el golpe); ver la cola y `vtt-hexgrid/js/130`.
Probado con clics en «Claude · pruebas 2»: el Grito espeluznante de un creep le pegó 1 de daño a Blanco J1 escondido (no alcanzó para delatarlo,
bien) y el GM no vio el duelo. Pero el creep lleva la **Botella con un diablito**: al aplicar el daño sumó +2 y, como en los dados salió un 1, a la
pantalla del GM le llegó el cartel «😈 El diablito se ríe: 2 de fuego para Control mental 4» y la línea en la Mesa. O sea: el GM se enteró de que el
grito le pegó a alguien. Con la Nova arcana de otro creep que lleva la **Cabeza reducida**, la Mesa de todos dijo «Blanco J1 queda Maldito», con el
nombre, antes de que se delatara. Lo mismo pasaría con otros talismanes y anillos que actúan al pegar.
1. **Los efectos sobre quien lanzó el área** (la quemadura del diablito, el Orbe salvaje que le devuelve el daño, curarse con Luz sanadora o al drenar):
   ¿pasan igual, aunque eso le avise que le pegó a algo? ¿O se guardan sin anunciar, y el diablito le quema sin decir por qué?
   **Recomendación:** que pasen (es su equipo y lo siente), pero sin nombrar a nadie: «el diablito se ríe» sin decir a quién le pegó.
2. **Lo que le pasa al escondido por esos talismanes** (Maldito de la Cabeza reducida, el +2 de la Botella): que vaya marcado como el resto del duelo
   oculto (lo ve solo su bando, o quien lo vea). **Recomendación:** sí.

### P321 ✅ — 🙈 El escondido con dos duelos a la vez: ¿cuentan los 40 segundos? (2026-11-24, Claude)
Probado con clics: la Lanza arcana de un creep le pegó en la misma línea a la Abeja de Blanco J1 (a la vista) y a Blanco J1 (escondido). Al
Jugador 1 se le abrió primero el duelo de la Abeja; el de Blanco J1 quedó como botón abajo («Ver ejecución…»). Mientras resolvía el de la Abeja
(tirar la Evasión, el dodge roll), pasaron los 40 segundos y la pantalla del GM tiró sola la Evasión de Blanco J1 («solo: no contestó»). Esta vez
salió bien (empató y ganó), pero el jugador no eligió su tirada.
1. ¿Los 40 s tendrían que esperar mientras el jugador está resolviendo otro duelo (empezar a contar recién cuando se le abre el del escondido)?
   **Recomendación:** sí; y si pasa mucho más (2–3 minutos), que lo resuelva solo igual.
2. ¿O alcanza con un aviso en su pantalla antes de que se cumplan (P287, punto 4, ya lo preguntaba)?

**✅ Decidido (dueño, 2026-11-29): la recomendación** — los 40 s esperan mientras el jugador resuelve otro duelo (cuentan recién cuando se le abre el del escondido); pasados 2–3 minutos, se resuelve solo igual.
**Aplicado el 2026-11-29** (comun/duelo.js, `ocultoOcupado` / `ocultoPlazo` / `marcarEsperaOcultos`): el tope quedó en 3 minutos. Lo que se eligió: P421.


### ✅ P322 — 👁 Con «Revelar lo oculto» prendido, ¿los creeps «ven» al escondido? (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): «tenés razón»** — el ojo es solo para mirar (como con las trampas). **Aplicado el 2026-11-28** (`sinOjo`, vtt-hexgrid/js/03; ver vtt-hexgrid/CLAUDE.md, «Qué revela»). El clic a ciegas: P391.
Revisando qué hace «👁 Revelar lo oculto» (cola de pruebas, 2026-11-24): es la **visión del GM**, pero el mapa del GM usa esa misma visión para
algunas cosas del juego. Por código (no probado con clics): con el ojo prendido, (a) un área que tira un creep alcanza al escondido como un **duelo
normal** y no como el duelo aparte de P263 (lo de «No hay nadie adentro del área» y que lo resuelva quien lo maneja); (b) el GM puede **elegir de
objetivo** a un personaje en sigilo o adentro de una nube, y la línea de tiro no lo descarta. Con el ojo apagado, todo como siempre.
1. ¿El ojo tendría que ser **solo para mirar** (el creep sigue sin ver al escondido: el área va aparte y no se lo elige de objetivo; si el GM
   quiere, lo hace a mano)? **Recomendación:** sí, solo para mirar, como ya se decidió con las trampas de los jugadores («es su visión, no las
   revela a nadie»).
2. Lo de la Mesa se decide una vez, al llegar: lo que llegó con el ojo apagado no aparece al prenderlo (y lo que vio con el ojo prendido no se
   borra al apagarlo). **Recomendación:** dejarlo así (el cuadro del duelo, el mapa y el orden de turnos sí cambian al toque).

### ✅ P323 — 🌀 Los pulsos del portal, ¿también para quien no ve al que lo usa? (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): como lo recomendado** («esto está bien», «lo mismo»): (1) los pulsos del portal se ven solo en las pantallas que ven al token (el portal en sí se sigue viendo); (2) con «reducir movimiento», un destello corto sin ondas. En la cola de programación.
**Aplicado el 2026-11-30** (vtt-hexgrid/js/111 `teleportPulsosTele`, `TeleFoco.pulsos`). Lo que se eligió: P423.
Probado con clics (la tele con un token oculto): el Jugador 1, en Sigilo, pasó por un portal de Invocar portal. El GM no vio la tele ni el token
(bien), pero sí vio los **pulsos violeta/azul con el hilo punteado** entre los dos portales: se entera de que alguien de los jugadores usó el portal
y hacia dónde (no quién). Con la Trampa de teleport pasa algo parecido: la Mesa dice «Alguien fue teletransportado…». Además, esos pulsos se
siguen animando con «reducir movimiento» (la tele no).
1. ¿Los pulsos del portal tendrían que verse solo en las pantallas que ven al token (como la tele)? **Recomendación:** sí, para quien no lo ve,
   nada (el portal en sí se sigue viendo).
2. Con «reducir movimiento», ¿los pulsos sin animación (un destello quieto) o sin nada? **Recomendación:** un destello corto, sin ondas.

### P324 ✅ — 🙈 «Cómo quedó el grupo» al empezar el combate, ¿muestra al escondido? (2026-11-24, Claude)

Probando el inicio de turno de un escondido (cola de pruebas, 2026-11-24): al pasar a combate, la ventana del GM «🩺 Cómo quedó el grupo»
(`vtt-hexgrid/js/81`) mostró a Blanco J1, en Sigilo, con su vida, sus estados y «No vencen: Sigilo», **con el 👁 apagado**. Es una herramienta del GM
para ajustar los turnos de los estados (como GM Tools, que también tiene las fichas), pero en el mapa todo lo demás de ese escondido se le tapa.
1. ¿Se deja así (es la ficha del grupo, no el mapa) o el escondido sale solo con el 👁 prendido? **Recomendación:** dejarlo así: es para que el GM
   acomode los estados de todos al empezar, y no dice dónde está.

**✅ Decidido (dueño, 2026-11-30): la recomendación** (queda así).


### ✅ P325 — 🙈 El GM sin 👁 no puede demorar al que juega por debajo de un escondido (2026-11-24, Claude)

**✅ Resuelta por la cola «👑 El GM siempre ve a los jugadores en la tabla de turnos» (2026-11-30):** el GM ve la fila del personaje escondido
(con su nombre y 🥷) aunque tenga el 👁 apagado, así que el ▼ del que juega se aprieta y lo demora por debajo del escondido como con cualquiera.
Probado con clics: Blanco J2 jugando, Blanco J1 en Sigilo justo abajo; el GM aprieta ▼ y «Es el turno de Blanco J1». Ver P426.

Probando ⏬ Demorar con un escondido (cola de pruebas): con Blanco J2 jugando y Blanco J1 (en Sigilo) justo abajo, el GM con el 👁 apagado no ve la
fila de J1, así que el ▼ de J2 queda apagado: no puede demorarlo. Con el 👁 prendido sí puede (y ahí ve todo). Si lo hace, las tarjetas salen bien
(el GM ve «Pasa el turno» sin nombre). Es lo mismo que pasa con cualquier cosa del orden que el GM no ve.
1. ¿Queda así (para demorar a alguien por debajo de un escondido, el GM prende el 👁 un momento)? **Recomendación:** dejarlo así: es raro y el 👁
   es justo para eso.
2. ¿O el ▼ del que juega se deja apretar igual, y se demora por debajo del siguiente aunque el GM no lo vea (el GM no se entera a quién le toca)?

### ✅ P326 — 🙈 La zona de un creep le pega a un jugador escondido: ¿quién tira el daño? (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24), distinto de lo recomendado:** «prefiero que el daño lo tire el propietario de la zona, que se revele que hay
alguien ahí pero no se descubra. El personaje puede seguir moviéndose. Que en ese caso, si pasa daño, diga "el muro le hizo N de daño a un
personaje oculto". Es un punto medio entre descubrirlo y que no pase nada; además evita trampitas y gente que se haga la pilla». O sea: tira
el dueño de la zona (el GM si es de un creep), el cuadro / la Crónica / la Mesa dicen «a un personaje oculto» (sin nombre), el token sigue sin
verse y el escondido sigue escondido (si el daño no lo delata). Lo mismo para el caso inmune («…no le hizo nada a un personaje oculto»).
Probado con clics (cola de pruebas): Blanco J1 en Sigilo, parado sobre el Muro de fuego de un creep; al empezar su turno el muro le pega 3d4 de
fuego. Hoy ese daño va al cuadro del duelo y lo tira el GM (P245: «el daño de una zona lo tira el dueño de quien la creó»), así que al GM se le abre
«Blanco creep VS Blanco J1», y la Crónica y la Mesa le dicen que el muro le pegó. El GM sabe que J1 está escondido, pero así sabe **dónde**. Lo mismo
pasa con cualquier zona con daño de dados que puso el GM o un creep. Las áreas ya tienen su solución (P263: el escondido va aparte y el bando que
la lanzó no ve nada), pero las zonas quedaron afuera a propósito.
1. ¿Quién tira el daño cuando el que recibe está escondido para el que puso la zona? **Recomendación:** que lo tire solo la pantalla de quien lo
   maneja (el jugador), sin cuadro del duelo, con el dado a la vista para él (como las zonas de número fijo de P245), y que el GM no vea nada: ni
   el duelo, ni la Crónica «… está en Muro de fuego», ni la línea de la Mesa (lo ve solo su bando, como el duelo oculto). Si el daño lo delata, desde
   ahí todo normal.
2. ¿Y si el GM prende el 👁? **Recomendación:** que vea todo, como en el duelo oculto, pero sin tener que tirar él.

### ✅ P327 — 😵 La invocación o el refuerzo que saca más iniciativa que quien lo invocó: ¿queda mareado en su primer turno de la ronda siguiente? (2026-11-24, Claude, cola de programación)

**Decidido (dueño, 2026-11-24):** «lo importante es que la primera vez que le toque actuar a una invocación, no puede actuar. Tan simple como
eso». O sea: el Mareo de invocación le hace perder **solo su primer turno** (nunca más de uno), en cualquier orden y con P301 b; se va al
terminar ese turno o al empezar el turno de quien la invocó, lo que pase primero. Vale igual para los refuerzos (con o sin el creep que los llamó).

Desde hoy (lo definiste vos), una invocación o un refuerzo entra al orden con su tirada y queda con **Mareo de invocación hasta que empieza el próximo
turno de quien lo invocó** (antes: solo su primer turno propio). Aplicado así, literal. Un caso que queda raro: si saca **más** que quien lo invocó, su
lugar está antes que el de él. Ejemplo: Blanco J1 (10) invoca la Abeja en su turno y la Abeja saca 15. Hoy su lugar ya pasó en esta ronda (P301: juega
desde la próxima; P301 b, en la cola: juega igual al final de esta ronda). En la ronda 2 le toca a la Abeja **antes** que a J1, así que todavía está
mareada: no actúa. Recién actúa en la ronda 3 (o en la 2 si J1 la deja jugar después de él). Con P301 b serían dos turnos mareada seguidos.
**Mientras tanto quedó lo literal** (lo más conservador: tu regla tal cual).
1. ¿Queda así, literal? **Recomendación:** que el mareo se vaya con lo que pase primero: el inicio del turno de quien invocó **o** el final del
   primer turno propio de la invocación. Así nunca pierde más de un turno: si le toca antes que su invocador, pierde ese y listo; si le toca
   después, como ahora.
2. ¿O al revés: si saca más que quien la invocó, entra justo después de él (para que su primer turno caiga siempre después del de su invocador)?
3. Refuerzos: si el creep que lo llamó no está en el orden (lo raro: un creep copiado a mano no es un refuerzo), el refuerzo queda con el mareo de
   antes (solo su primer turno), porque el GM no tiene turno propio. ¿Está bien?

### ✅ P328 — ➕➖ Sumar o sacar a mano del orden de turnos: lo que quedó elegido (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): todo como lo recomendado** (1 sí; 2 sí, cuando se haga P301 b; 3 sí; 4 lo sacado queda afuera hasta que el GM
lo vuelva a sumar; 5 la ✕ de la tabla hace lo mismo que sacar del orden cuando saca al que tiene el turno). Y además: **no tiene que existir el
«➖ Sacar del orden» en el token** («hay muchos botones alrededor del token. Para quitar un token de la tabla, lo hace el GM desde la tabla
misma»); el «➕ Sumar al orden de turnos» sí queda.

Desde hoy el GM tiene en el «⋯» de cualquier token «➕ Sumar al orden de turnos» (o «➖ Sacar del orden» si ya está). Quedaron elegidas estas cosas,
todas cambiables:
1. **El número**: si el token tiene datos (personaje, invocación, creep, tótem) se elige entre «🎲 Tirar su Iniciativa» (la tirada de siempre, que va a
   la Mesa) y «✍ Escribir el número»; un token suelto no tiene nada que tirar, así que pide el número directo. ¿Está bien?
2. **Si su lugar ya pasó** en esta ronda (por ejemplo, entra con 30 cuando ya está jugando el de 25), juega desde la próxima, igual que hoy las
   invocaciones. Cuando se haga P301 b (en la cola), ¿lo hacemos igual para esto (juega al final de esta ronda)?
3. **Sin Mareo**: lo que se suma a mano no queda mareado (tampoco una invocación que el GM suma a mano): no está entrando sola. ¿Está bien?
4. **Sacar a un personaje, una invocación o un creep** es como la ✕ de la tabla: «Traer tokens» lo vuelve a traer. Lo que la regla deja afuera (el
   tótem, un token suelto con «No») y se sumó a mano, al sacarlo vuelve a quedar afuera. ¿O preferís que sacar sea «para siempre» hasta que lo sumes?
5. **La ✕ de la tabla y el que tiene el turno**: el «➖ Sacar del orden» termina su turno y le da el turno al siguiente con su «Empieza el turno» (como
   cuando se va una invocación). La ✕ de la tabla, en cambio, lo saca y el turno queda en el siguiente sin «Empieza el turno» (sin recargar No2 ni
   bajar cooldowns). ¿Hacemos que la ✕ haga lo mismo que el ➖?

### ✅ P329 — 🩸 La vida de una invocación escrita a mano puede quedar negativa (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): sí** — la vida de una invocación escrita a mano tampoco baja de 0 (queda en 0 con el mismo aviso que los creeps). En la cola.

Al hacer P292 (la vida de un creep no baja de 0 en GM Tools) se revisó la ficha suelta: la vida de un **personaje** nunca baja de 0 (todo pasa por
`fijarHp`). La de una **invocación** sí puede: en su tarjeta de la ficha, el recuadro de HP acepta un número negativo escrito a mano (por ejemplo −5)
y queda así. Lo demás (daño, estados, Pasar de ronda) ya la corta en 0. ¿Hacemos que el recuadro de una invocación también quede en 0 (con el mismo
aviso que el de un creep), o lo dejamos como está porque es escrito a mano?

### ✅ P330 — 🌀 El paso del Remolino, ¿apaga la Apuntada? (2026-11-24, Claude)

**Decidido (dueño, 2026-11-24): como lo recomendado** — el paso gratis del Remolino cuenta como moverse: con un bono de «quieto» activo (Apuntada, Puntería certera, Foco) sale el aviso antes y, si sigue, lo pierde. En la cola.
Probando el aviso de la Apuntada antes de una habilidad que mueve (cola de pruebas, P271): el Dash, el Salto, el Parpadeo y el Takle avisan y la
apagan. El **Remolino** (que deja moverte 1 casilla gratis antes de girar) no avisa y **no la apaga**: ese paso no cuenta como «se movió», ni para la
Apuntada ni para Puntería certera o Foco. ¿Queda así (es un paso chiquito, parte del giro), o el paso del Remolino tendría que contar como moverse
(con el aviso antes, como las otras)?

### ✅ P331 — 🔥 Una invocación con resistencia al fuego 0 sobre un muro: «lo frena su resistencia al fuego» (2026-11-24, Claude, cola de pruebas)

**Decidido (dueño, 2026-11-24): como lo recomendado** — se lee también el número de la resistencia de la invocación, así con 0 no la nombra (como con los personajes). En la cola.

Probando la Abeja de prueba (resistencia al fuego 0) sobre el muro de la Varita del muro de fuego, el renglón de «▶ Empieza el turno de Abeja de
prueba» dice «le entra 1d4 de daño de fuego (lo frena su resistencia al fuego)», aunque no tiene nada. Con un personaje o un creep (P300) con 0 ya no
la nombra; con una invocación quedó así a propósito porque el renglón no lee su número (la cuenta del duelo sí lo usa bien: con 2, «− Resistencia al
fuego 2»). Opciones: (a) leer también el número de la invocación, para que con 0 no la nombre (como los demás); (b) dejarlo así.

### ✅ P332 — 😵 La invocación mareada: ¿la ventana del turno lo dice? (2026-11-24, Claude, cola de pruebas)

**Decidido (dueño, 2026-11-24):** «el mareo y la zona no tienen nada que ver entre sí, así que no hay por qué vincularlas». Pero sí: que en su primer turno la invocación muestre el iconito 😵 y que «Mareo de invocación» aparezca entre sus estados. En la cola.

En su primer turno (mareada), la ventana «▶ Empieza el turno de Abeja de prueba» dice «Lo que pasa al empezar: nada que cambie» y el renglón del muro.
Que no actúa recién se ve al intentar algo («😵 Abeja de prueba recién llega: está mareada — No actúa en su primer turno»). ¿Sumamos un renglón en la
ventana («😵 Está mareada: en este turno no actúa; la zona igual le pega»), o alcanza con el cartel al intentar actuar?

### ✅ P333 — 🌋 El Chorro de lava «por cada paso»: ¿entrar cuenta como el primer paso? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25): como lo recomendado** — entrar a la lava cuenta como el primer paso (entrar y dar 2 pasos más = 3 golpes). Queda como está.

Desde hoy el Chorro de lava le pega a quien camina por adentro **una vez por cada casilla de lava que pisa**, y la casilla por la que entra cuenta
como uno de esos pasos (entrar desde afuera y dar 2 pasos más adentro = 3 golpes; arrancar adentro y dar 2 pasos = 2 golpes). O sea, «el daño al
entrar» y «el de cada paso» no se suman en la misma casilla (sería entrar = 2 golpes). Lo elegí así por ser lo más conservador. ¿Está bien, o al
entrar tiene que pegar dos veces (una por entrar y otra por el paso)?
Además: si alguien sigue caminando mientras se está tirando el daño de sus pasos anteriores, los pasos nuevos salen en otro cartel después.

### ✅ P334 — ☠ La Varita de miasma: ¿también les pega a los aliados? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25): queda como está** — la miasma pega solo a los rivales (el texto nuevo dice «a cada rival»).

El texto de antes decía «a quien está adentro o entra (aliados incluidos)», pero la nube nunca les pegó a los aliados de quien la tira (no tiene
la marca de «fuego amigo», como sí la tienen los Pedos y el Chorro de lava). Al reescribir el texto (P295) puse lo que hace de verdad: **«A cada
rival…»**, sin tocar cómo funciona (lo más conservador). ¿Queda así, solo a los rivales, o le pongo el fuego amigo (aliados incluidos, como decía)?

### ✅ P335 — 💨 Los Pedos Tóxicos: quien ENTRA a la nube, ¿con qué tirada? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25): queda como está** — quien entra usa la última tirada del dueño; a los 40 s, la pantalla del GM resuelve por quien no contesta.

Desde hoy, en cada Mantenimiento el dueño de la nube tira su Ef.Esp una vez para todos los de adentro (P295). Pero quien **entra caminando** en el
medio de la ronda sigue como antes: su duelo al entrar, contra **la última tirada** del dueño (la del último Mantenimiento, o la de cuando la tiró),
sin tirar de nuevo (lo más conservador). Opciones: (a) así; (b) que cada vez que alguien entra, el dueño tire de nuevo. Además, cuando alguien no
contesta en 40 s, la pantalla del GM hace por él todo lo que le falta del duelo (su Res.Esp con su número, aceptar el daño, el 1d20), igual que en
el duelo de un escondido; si el dueño de la nube no tira su Ef.Esp en 40 s, también se la tira la pantalla del GM. ¿Está bien?

### ✅ P336 — ☠ La Nube tóxica de la clase: al aparecer, ¿una tirada del Especial para todos o una por cada uno? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25): como lo recomendado** — una sola tirada del dueño para todos los que agarra al aparecer (como los Pedos).

Desde hoy (P295) quien tira la Nube tóxica de la clase tira **su Especial de verdad, con su botón, cada vez que la nube afecta a alguien**: al empezar
el turno de cada rival que está adentro, una tirada nueva para ese. Pero cuando la nube **aparece** y agarra a varios a la vez (o entran varios
juntos), tira **una sola vez para todos los de esa tanda** (como los Pedos y la Nube de los creeps), y cada uno resiste con su Res.Esp. Lo dejé así
por ser lo más conservador. ¿Está bien, o al aparecer tiene que tirar una vez por cada rival?

### ✅ P337 — 🔥 La Mina napalm: quien la pisa, ¿recibe también el 1d6 del piso por ese paso? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25): como lo recomendado** — quien pisa la Mina recibe solo el 2d6, sin el 1d6 del piso por ese paso.

Desde hoy el piso ardiendo de la Mina napalm pega por cada paso que se da adentro y al empezar el turno adentro (P295). Quien **pisa la mina** recibe
el golpe de 2d6 (la explosión) y el movimiento se corta ahí; ese paso **no** suma además el 1d6 del piso (el piso empieza a pegar desde el paso
siguiente o al empezar su turno). Lo dejé así (lo más conservador: «el golpe de 2d6 al dispararse queda igual»). ¿Está bien, o ese primer paso tiene
que pegar también el 1d6 del piso?

### ✅ P338 — 🔥 El terreno incendiado: ¿lo frena la resistencia al fuego? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25): como lo recomendado** — al terreno incendiado también lo frena la resistencia al fuego, como a las demás zonas de fuego. En la cola.

Desde hoy el terreno incendiado pega como las demás zonas (al entrar y al empezar el turno de quien está adentro; de piso y aire, P295). Su daño
sigue siendo **directo a la vida y sin nada que lo frene**, como siempre: tampoco la **resistencia al fuego** (un creep inmune al fuego se quema igual).
Las otras zonas de fuego directo (la Fogata, el Muro de fuego, la Varita del muro de fuego) sí restan la resistencia al fuego de quien lo recibe. Lo
dejé como estaba (lo más conservador). ¿Queda así, o le resta la resistencia al fuego como a las demás (con «INMUNE AL FUEGO» si es 99)?

### ✅ P339 — 🔥 El terreno incendiado ya no se puede crear desde el menú: ¿vuelve? (2026-11-25, Claude)

**Decidido (dueño, 2026-11-25):** por ahora el botón no vuelve: «vamos a esperar al momento de rediseñar el asistente de zonas». Revisar el asistente de zonas quedó en la lista «para ver en la compu».

El botón «🔥 Terreno incendiado» de Terreno y Formas se sacó el 2026-09-28 (lo reemplazó el asistente de zonas: una zona con solo daño). Hoy solo anda
el que ya estaba puesto o el que se copia con Ctrl+C / Ctrl+V de uno puesto; para probarlo lo puse por datos. Algunas habilidades de creep dicen
todavía «deja terreno incendiado (a mano, con Terreno y Formas → Fuego)» (Rastro de llamas, Bola de fuego de los elementales). Opciones: (a) dejarlo
así (para un fuego nuevo, el asistente de zonas: «de piso y aire», con daño); (b) volver a poner un botón «🔥 Terreno incendiado» (con su daño fijo)
en Terreno y Formas; (c) que esas habilidades lo pongan solas. Mientras tanto, nada cambió.

### ✅ P340 — 🧍 Arrastrar a la «Mano 2»: ¿elige la mano? (2026-11-25, Claude)
**Desestimada (dueño, 2026-11-25):** «hoy en día es irrelevante en qué mano se ocupa qué equipo… no importa cómo se resuelva, va a estar bien». Queda como está (a).

En la silueta del Equipo, arrastrar un arma de una mano a la Mano 1 o a la Mano 2 la equipa igual (aprieta su «Equipar»): queda en la mano que
diga la regla de siempre (la «mano preferida» del ítem, si tiene; si no, la primera libre). Opciones: (a) dejarlo así; (b) que soltarla en la
Mano 2 le marque la mano preferida 2 (y en la 1, la 1). Mientras tanto, (a).

### ✅ P341 — 💤 El Gas adormecedor: ¿le vuelve a tocar al empezar su turno si ya lo sufrió en esa misma ronda? (2026-11-25, Claude)

Desde hoy la nube del Gas adormecedor y del Gas somnífero pega al entrar y al empezar el turno de quien está adentro (P295). Un caso: la trampa se
dispara en el turno de Blanco J1 y alcanza también a Blanco J2, que juega **después en la misma ronda**. Hasta hoy, la nube de una trampa le tocaba a
cada uno **una sola vez por ronda**, así que al empezar su turno J2 no habría tirado de nuevo. Lo dejé como las demás zonas que pegan al empezar el
turno (la Fogata, la miasma, el Muro de fuego): **al empezar su turno le vuelve a tocar** (otra tirada; si falla, el estado vuelve a contar 2 turnos),
aunque lo haya sufrido un rato antes. Lo que no cambia: moverse adentro no lo repite, y al entrar le toca una vez por ronda. ¿Queda así, o al empezar su
turno solo le toca si en esa ronda todavía no la sufrió?

> ✅ **Respondida (dueño, 2026-11-25):** «está bien como está» (al empezar su turno le vuelve a tocar).

### ✅ P342 — 🙈 La tirada de un escondido en una zona: la Mesa dice qué jugador tiró (2026-11-25, Claude)

Cuando alguien escondido (en Sigilo) resiste una zona (el Gas adormecedor al empezar su turno), la tira su pantalla y la Mesa la muestra como «Un
personaje oculto · Res.Mt» (P326), pero al lado sale, como en toda tirada, **el nombre de la cuenta del jugador que tiró**. Como cada jugador maneja
un solo personaje, el GM sabe igual **quién** es (no dónde). Pasa lo mismo con el daño fijo de una zona (el terreno incendiado, P326), que también lo
aplica la pantalla de quien lo recibe. Opciones: (a) dejarlo así; (b) que esa línea no diga qué jugador tiró (por ejemplo «—»); (c) que esa línea la
vea solo su bando, como las de un duelo oculto (P263), y el GM solo la Crónica sin nombre. Mientras tanto, (a).

> ✅ **Decidida (dueño, 2026-11-25): (c)** «que solamente lo vean los aliados del personaje escondido. Cosa que el GM ni siquiera vea que el jugador esté dentro de la nube. El GM siempre va a saber cuando un jugador está escondido o no. Lo que no debería saber es dónde, y ya la nube le da esa pista.»
>
> **Aplicada (2026-11-25)** (`vtt-hexgrid/js/130` `zonaOcultaCon`, `js/08`): lo que resuelve la pantalla del escondido en una zona (su tirada para
> resistir, la tirada de la zona, la chance, el daño fijo, el estado, el +1 stack, la Crónica «… está en …» y sus avisos) va marcado como las líneas
> del duelo oculto: lo ven él, sus aliados y el GM solo con 👁. Como lo ven los suyos, la línea lo nombra («Blanco J2 · Res.Mt»). Probado con clics.
> El daño con dados que tira el dueño de la zona (P326) quedó como estaba: ver P345.


### ✅ P343 — 🪤 Al detonar una trampa, una invocación resiste con los números de su dueño (2026-11-25, Claude)

Visto probando el Gas adormecedor: la trampa alcanzó a la Abeja de prueba (la invocación de Blanco J1) y su Res.Mt salió **igual a la de J1** (con un
estado de prueba de J1: «Afectada por Prueba: Res.Mt −20»). Al empezar el turno de la abeja, la nube sí usó la de ella (Res.Mt 1d2). Parece un error
del paso a paso de la trampa (no de la nube), de antes de este cambio, y no lo toqué. ¿Lo arreglo (que la invocación tire con sus propios números al
detonar una trampa)? De paso: el 🔍 de la casilla de una nube que alcanza a todos dice «a favor de los aliados de quien la puso», que se entiende al
revés (quiere decir que también les pega a ellos); ¿lo cambio por «también a los aliados de quien la puso»?

> **Dueño, 2026-11-25:** «ponela al final de la cola para revisarla» (en la cola).
>
> ✅ **Hecho (2026-11-30, dueño: «avanzar con las dos»):** la invocación resiste la trampa con sus números y sus estados (`statYEstadosDe`, js/08; probado con la Abeja de prueba: Res.Mt 1d2, no el 8 de su dueño), y el 🔍 dice «también a los aliados de quien la puso».

### ✅ P344 — 🐝 Una invocación que murió: ¿la habilidad que invoca la vuelve a usar o crea otra copia? (2026-11-25, Claude)

Visto probando la habilidad que invoca (cola, P275): cuando la invocación ya está en juego, la habilidad crea una copia («Abeja de prueba 2») y, si hay
una copia **dormida** (se le acabaron los turnos), la reusa. Pero una que **murió** no queda dormida: queda en la ficha con la vida en 0 y «activa».
Así, cada vez que se vuelve a invocar después de una muerte se crea **otra copia más** («… 3», «… 4»), y las muertas se van juntando en la sección
Invocaciones de la ficha. Pasa también con la original: si la Abeja de prueba muere y se la vuelve a llamar, sale «Abeja de prueba 2» en vez de ella.
Opciones: (a) dejarlo así (se borran a mano las copias muertas); (b) que una muerta se reuse como una dormida (vuelve con la vida y los No2 llenos y
el mismo nombre; recomendado); (c) que al morir una copia se borre sola de la ficha (la original queda). Mientras tanto, (a). No toqué nada.

> ✅ **Decidida (dueño, 2026-11-25):** (b), y además sin estados: «se reúsa, vuelve con la vida y los No2 [llenos] y además vuelve sin ningún estado alterado… como si recién la invocaran de cero». En la cola.

### ✅ P345 — 🙈 La zona de un creep le pega con dados a un jugador escondido: ¿choca con la P342 (c)? (2026-11-25, Claude)

Con la P342 (c), el GM ya no ve nada de lo que le pasa a un jugador escondido dentro de una zona: ni su tirada, ni la Crónica, ni los avisos. Pero la
P326 (decidida el 24/11, en la cola: «🙈 La zona de un creep que le pega a un jugador escondido…») dice lo contrario para el daño con dados de la zona
de un creep: lo tira el dueño de la zona (el GM) y el GM ve «el muro le hizo N de daño a un personaje oculto». Hoy ese daño se abre en el cuadro del
duelo del GM (no lo toqué), así que con el Muro de fuego de un creep el GM sigue enterándose de que hay alguien escondido **ahí**.
1. ¿Gana la P342 (el GM no ve nada; el daño lo tira la pantalla del escondido, como el daño fijo) o la P326 (lo tira el GM y ve «a un personaje
   oculto»)? **Recomendación:** la P342, que es la más nueva y sigue tu regla («lo que no debería saber es dónde»): el daño lo tira la pantalla del
   escondido, con el dado a la vista para él y sus aliados.
2. Elegido mientras tanto en la P342: como esas líneas las ven solo los suyos, nombran al escondido («Blanco J2 · Res.Mt», «Blanco J2 está en Gas
   adormecedor…») en vez de «Un personaje oculto». ¿Está bien?

> ✅ **Decidida (dueño, 2026-11-25):** 1) gana la P342: «vamos a resolver definitivamente esta con tu recomendación» — el GM no ve nada y el daño de la zona de un creep sobre un escondido lo tira la pantalla del escondido (reemplaza lo de la P326 de que el GM tire y vea «a un personaje oculto»). 2) «está bien como está por ahora»: las líneas que ven solo sus aliados lo nombran.

### P346 — 📦 Un objeto, ¿tiene espalda? (2026-11-25, Claude, cola de programación)

Probando el ataque a un objeto (la caja del Jugador 2), el Jugador 1 sumó **«🗡 por la espalda: +1 PdG»**: el objeto se pone en el mapa mirando
hacia un lado (el paso de la casilla y hacia dónde mira) y el mapa lo trata como a cualquiera. Como un objeto se defiende siempre con Evasión 1 y ya no
tiene crítico (P306), ese +1 casi nunca cambia nada, pero se ve en el cuadro y en la Mesa. Opciones: (a) dejarlo así (no molesta); (b) contra un
objeto no hay «por la espalda» (ni el +1 ni lo que suman algunas armas por la espalda). **Recomendación:** (b), porque un barril no tiene frente ni
espalda; es un cambio chico.

### P347 — 📦 El aviso de «se rompió» si quien lo puso no estaba conectado (2026-11-25, Claude, cola de programación)

El aviso «💥 X se rompió (llegó a 0 de vida). ¿Lo sacás del mapa?» (P307 d) le aparece a quien puso el objeto **en el momento** en que llega a 0, si
tiene el mapa abierto. Probando, el GM aplicó por el Jugador 2 (que no estaba) el golpe que dejó su caja en 0: al Jugador 2 no le llegó nada (el objeto
quedó «💥 Roto» en el mapa, como siempre, y lo puede sacar él o el GM). Opciones: (a) así: el aviso solo en el momento; (b) que al volver a abrir el
mapa le aparezca una vez por cada objeto suyo que esté roto; (c) que si quien lo puso no está, el aviso le aparezca al GM. **Recomendación:** (a) por
ahora: el objeto queda a la vista como roto y cualquiera de los dos lo saca.

### P348 — 🤝 El GM le da algo a un personaje que él mismo tiene con 🎮 el control: ¿quién ve el cartel? (2026-11-26, Claude, cola de pruebas)

Probando con clics: el GM tomó con 🎮 el control de Blanco J2 y le dio una Misericordia con «🤝 Dar como GM». El ítem entró bien, pero el cartel
**«El GM te dio algo»** le salió **al GM** (en su propia pantalla: el que dio y el que recibe son la misma persona) y **al Jugador 2 no le salió
nada** (solo ve la línea de la Mesa «El GM le dio a Blanco J2: Misericordia»). Pasa porque lo recibido lo aplica la pantalla que maneja al
personaje, y mientras el GM tiene el control es la del GM; así estaba pensado (`docs/pruebas-en-el-mapa.md`, «Dar a un jugador»: «el cartel le
tendría que salir al GM, que es quien lo aplica»), pero nunca se decidió qué ve el jugador. Opciones: (a) dejarlo así (el jugador está en solo lectura y la Mesa lo dice);
(b) que al GM no le salga el cartel (ya sabe lo que dio) y al jugador le salga igual, aunque no tenga el control; (c) las dos cosas: al GM un
cartelito corto «Le diste a Blanco J2…» y al jugador el cartel de siempre. **Recomendación:** (b): el cartel es el «enterado» del jugador, y el
GM no necesita enterarse de lo que él mismo hizo. Mientras, quedó (a).

### ✅ P349 — 🐝 Varios que entran con su lugar ya pasado en la misma ronda: ¿en qué orden juegan al final? (2026-11-26, Claude, cola de programación)

Con P301 b, una invocación, un refuerzo o algo sumado a mano con el ➕ cuyo lugar ya pasó en esta ronda juega igual **al final** de la ronda. Si
entran **varios** así en la misma ronda, hubo que elegir el orden entre ellos al final. **Elegí: por su tirada** (el que sacó más juega primero; con el
mismo número, el que entró antes), y los que entran en su lugar de siempre no se meten entre ellos. Ejemplo probado con clics: le tocaba al Mago
(20) y el GM sumó al Sanador con 27 y después al Debuffer con 29: al final jugaron Debuffer, Sanador (y después Blanco J3, sumado con 21). Opciones:
(a) por su tirada, como quedó; (b) en el orden en que entraron (el primero que llegó, primero). **Recomendación:** (a), que es lo mismo que pasa en
la ronda siguiente, cuando cada uno va a su lugar por su número.
De paso: si el GM saca con la ✕ a alguien que **ya jugó** esta ronda y lo vuelve a sumar con el ➕ en un lugar que ya pasó, va al final igual, pero
al llegarle el turno el mapa le pregunta al GM si vuelve a actuar (como con cualquiera que ya jugó y quedó más abajo). No se cambió nada de eso.

> ✅ **Decidida (dueño, 2026-11-26):** por su tirada, como quedó («un poco da igual… porque tiene el mareo de invocación»).

### ✅ P350 — 🔘 Cuando hay más estados que lugares alrededor del token, ¿cómo se muestran? (2026-11-26, Claude, cola de pruebas)

Evaluado con capturas en «Claude · pruebas 2» (Blanco J1 con 3 y con 12 estados, la Abeja con 9, un Tanque con 6 y el Warrior con 16, todos pegados,
con el zoom normal, acercado y alejado). **Hoy** hay 12 lugares (los 6 vértices y después los 6 lados), en el orden en que llegaron; desde el 13 el último
lugar es un «+N» gris y su globo lista los que no entraron. Lo que se vio: (1) con el zoom normal cada circulito mide unos 13 píxeles: los emojis se
adivinan más de lo que se leen, y con 12 forman un anillo cerrado que tapa la cara del token; (2) con el mapa alejado (a la mitad o menos) no achican
igual que el token: se pisan entre ellos y con los de al lado, y el token desaparece; (3) cuando los de abajo ocupan lugar, las barras de vida bajan y
quedan encima de los iconitos del token de abajo; (4) el «+N» esconde **los últimos que llegaron**, sin mirar cuáles importan: en la prueba, los 4
buffs del Warrior (Empower, Bendecido, Endurecido, Hypeado) quedaron todos adentro del «+5», y el gris no dice si lo escondido es bueno o malo; el ✋
«Nada en la mano» va siempre al final, así que es lo primero que se esconde; (5) el «+N» se entiende al pasar el mouse («5 estados más» con la lista),
pero el número es muy chico; (6) el globo del token entero con 16 estados ocupa casi toda la altura de la pantalla. Con 3 estados se ve bien.
Opciones (bocetos con los mismos tokens):
(a) **Prioridad y «+N» con colores**: los mismos 12 lugares, pero primero lo más importante (lo que no deja actuar, el daño por turno, las marcas y
debilidades, ✋ y 🕶, después defensas y buffs); lo que sobra va en una pastilla debajo del token con dos números, «+1» en rojo y «+4» en verde. Con el
mapa alejado, solo los 3 más importantes y la pastilla. Es el cambio más chico, pero con el zoom normal sigue siendo un anillo apretado.
(b) **Agrupar por familia cuando no entran**: hasta 6 estados se ven como hoy, cada uno con su ícono, solo en los vértices. Si hay más de 6, los de la
misma familia se juntan en un solo circulito con un numerito (💫4 = cuatro controles: Stun, Miedo, Provocado, Ceguera; 🤢3 = tres de daño por turno),
con el ícono del más importante de la familia. Nunca más de 6, así que no tapa la cara del token y los circulitos pueden ser un poco más grandes.
Con el mapa alejado, solo los 3 primeros. El globo de cada circulito agrupado lista los de esa familia.
(c) **Segunda corona más chica**: los 6 más importantes en los vértices, del tamaño de hoy, y el resto en una segunda corona de circulitos chicos, más
afuera. Se ve todo, pero la corona de afuera se mete en las casillas vecinas y se pisa con los tokens pegados.
**Recomendación:** (b), con el orden por importancia de (a) para elegir qué familia va primero: es la que mejor se lee con el zoom normal y la única
que no se pisa con los tokens de al lado; no esconde nada (todo queda contado en algún circulito) y en el caso común (pocos estados) no cambia nada.
En cualquiera de las tres, con el mapa alejado conviene mostrar menos (2 o 3) en lugar de achicar todo.

> ✅ **Decidida (dueño, 2026-11-26): B de cerca y A de lejos.** «me gusta que la B, cuando se acerca, agruparlos por familia, pero la A, cuando está alejado, que te muestre los 3 principales, pero que abajo haya un cosito con el número en rojo de los debuff y en verde de los buffs». En la cola para programar.

> **Programada (2026-11-26):** de cerca, hasta 6 uno por vértice y con más agrupados en 6 familias con numerito; de lejos (zoom menor a 0,7), los 3 más importantes y la pastilla. Las familias y lo que quedó por decidir: **P351**.

### ✅ P351 — 🔘 Iconitos de estado agrupados: tres detalles que eligió Claude (2026-11-26, Claude, al programar la P350)

Al programar la P350 quedaron tres cosas que el dueño no dijo y que Claude eligió para poder seguir (se cambian fácil, en `vtt-hexgrid/js/88-iconos-estados.js`):
(a) **Lo que no es ni buff ni debuff en la pastilla de lejos**: el ✋ «Nada en la mano», Agarrando / Mordiendo, los Escudos elementales (ígneo, helado…),
la Mala sombra y los Toques de carga no son ni rojos ni verdes. Hoy suman un **tercer número, en gris** («+9 +4 +1»), para que no quede nada sin contar.
¿Va así, o se cuentan como debuffs (rojo) o no se cuentan?
(b) **Con más de 6, se agrupa todo**: con 7 estados en 3 familias quedan 3 circulitos aunque sobraría lugar para ver alguno suelto (así estaba en el boceto
B). La otra forma: juntar solo las familias necesarias para que entren en 6 (empezando por la que más estados tiene), y dejar sueltas las demás.
(c) **Los «controles» incluyen todo lo que el juego marca como control (CC)**: además de Stun, Sueño, Parálisis, Miedo, Pánico, Confusión, Provocado,
Silencio y Ceguera, entran Inmovilizado, Agarrado, Mordido, Tropezado, Sentado, Exhausto, **Desarmado, Lisiado, Rengo y Lento** y el Mareo de
invocación. ¿Desarmado, Rengo, Lisiado y Lento van ahí o con las «marcas y debilidades»?

> ✅ **Respondida (dueño, 2026-11-26):** «está bien como resolviste» (a, b y c quedan así).

### ✅ P352 — 🔘 La «Armadura rota» de un personaje no tiene iconito alrededor del token (2026-11-26, Claude, al probar los estados puestos por creeps)

En la prueba, el Warrior · Hachero le hizo «Romper armadura» a Blanco J1 y le quedó «Armadura rota ×2» (se ve en la ventana ◎ Estados alterados), pero
**no aparece entre los iconitos del token** (ni de cerca ni contada en la pastilla de lejos). Es a propósito del programa: en un personaje la Armadura
rota no es un estado suelto sino que **viene de su equipo** (las piezas rotas, hasta que las reparen), y los iconitos no muestran lo que viene del
equipo (salvo el Sobrepeso ⚖, que se sumó a pedido). En un creep sí es un estado común y sí se ve.
¿Se deja así (es del equipo, se ve en ◎), o la Armadura rota de un personaje también lleva su iconito (🛡 roto, en «marcas y debilidades»), como el Sobrepeso?

> ✅ **Decidida (dueño, 2026-11-26):** «sigamos tu recomendación»: la Armadura rota de un personaje (que viene del equipo) también tiene su iconito alrededor del token. En la cola.

### ✅ P353 — ❤ «Vida extra»: ¿«tu máximo» o «su máximo» cuando es de otro? (2026-11-26, Claude, al acortar la descripción)

La Vida extra ahora dice en corto «+25 de vida por encima de tu máximo» (la frase que propuso el dueño) en la ventana ◎ Estados alterados, en el globo
del iconito y en el globo del token, y abajo de dónde viene: «Viene de Relicario de sangre.», «Cargado a mano.» o «Viene de Relicario de sangre (y una
parte, cargada a mano).». La frase dice **«tu»** también cuando uno mira la Vida extra de otro (un jugador que mira el token de otro, el GM que mira a un
personaje o a un creep). ¿Se deja «tu» siempre (es corto y se entiende), o cuando es de otro dice «su máximo»?
Además: una Vida extra que ya estaba guardada de antes de este cambio no sabe de dónde vino, así que dice «Cargado a mano» aunque la haya dado un ítem.

> ✅ **Decidida (dueño, 2026-11-26):** cuando es de otro, «su máximo» (al final de la cola).

### ✅ P354 — 🪱 ¿La Vida extra que trae la Sanguijuela tiene tope? (2026-11-26, Claude, al probar la Vida extra con Drenar vida y la Sanguijuela)

**Drenar vida** dice: «lo que pase de tu vida máxima queda como Vida extra, **hasta un 50 % por encima del máximo**» (contando la que ya tenías). Se
probó con clics: Blanco J1 (vida 50) llegó a +25 de Vida extra y un drenaje más ya no le sumó nada. **La Sanguijuela** dice: «toda cura que reciba […]
te la llevás vos, hasta tu vida máxima, y **lo que sobra te queda como Vida extra**», sin tope. En la prueba, con +25 (el tope del Drenar vida) la cura
que robó la Sanguijuela le sumó 5 más: quedó en +30 (más del 50 %).
¿La Vida extra de la Sanguijuela queda sin tope (como dice hoy), o tiene el mismo tope del 50 % que el Drenar vida y el Relicario de sangre?

> ✅ **Decidida (dueño, 2026-11-26):** «que la vida extra siempre tenga el tope de 50%» — para toda fuente, no solo la Sanguijuela.
> **Aplicada (2026-11-26):** un solo tope en `comun/combatiente.js` (`vidaExtraEntra`, `Combatiente.agregarEstado` con `hpMax`, `sumarVidaExtra(…, {hpMax})`,
> `vidaExtraAMano` para lo que se escribe a mano). Si se pasa, entra hasta el tope y el aviso lo dice («+6, pero el tope es +25 (50 % de tu máximo):
> quedó +25»). Ver la cola, «❤ La Vida extra siempre con tope del 50 % (P354)». Dudas que quedaron: P355–P357.

### ✅ P355 — ❤ ¿Qué pasa con la Vida extra si baja la vida máxima? (2026-11-26, Claude, al aplicar la P354)

Hoy la Vida extra es un estado con su número: **si baja la vida máxima (por ejemplo, se va un buff de Constitución o se saca un ítem que daba vida),
la Vida extra que ya tenía no se toca**, aunque quede por encima del nuevo tope. Lo único que cambia es que ya no le entra más (cualquier fuente suma
0 hasta que baje de ese tope) y que, si alguien la escribe a mano, se recorta al tope nuevo. Ejemplo: Blanco J1 con 50 de vida tiene +25; si su máximo
baja a 40, el tope pasa a +20 pero se queda con +25.
¿Se deja así (lo que ya tenía, lo conserva), o se recorta sola al tope nuevo apenas baja el máximo (con un aviso)?

> ✅ **Decidida (dueño, 2026-11-26, «como sugerís»):** recortarla sola: si baja la vida máxima, la Vida extra que pase el tope nuevo se recorta (el tope es siempre el mismo).


### ✅ P356 — ❤ ¿Hace falta una salida a mano para pasar el tope de la Vida extra? (2026-11-26, Claude, al aplicar la P354)

Desde la P354, también lo que se carga a mano (el número del chip ❤, el «+ Estado» → Vida extra, el sobrante al curarse) se recorta al 50 % del máximo,
y el aviso lo dice («Pusiste +40 de Vida extra, pero el tope es +25 (50 % de tu máximo): quedó +25»). No hay forma de pasarlo, ni para el GM.
¿Hace falta una salida a mano («Dejarlo igual» / «Aplicar el tope»), por ejemplo para un jefe o algo narrativo, o así está bien?

> ✅ **Decidida (dueño, 2026-11-26, «como sugerís»):** el GM sí puede pasar el tope a mano, con un aviso (para no encerrar a la mesa); los jugadores no.


### ✅ P357 — ❤ Los escudos de los anillos y el tope de la Vida extra (2026-11-26, Claude, al aplicar la P354)

El Escudo del sereno (solo contra lo físico) y el Escudo de la mañana (solo contra lo especial), de los anillos, por dentro son una Vida extra aparte
(cuenta como daño lo que se llevan), pero se muestran como escudos con su nombre. Al aplicar la P354 **quedaron fuera del tope**: no cuentan para el
50 % ni se recortan. ¿Está bien así, o tienen que contar dentro del mismo tope que la Vida extra?

> ✅ **Decidida (dueño, 2026-11-26, «como sugerís»):** está bien así: los escudos de los anillos no son Vida extra y quedan fuera del tope.


### ✅ P358 — 🏷 ¿«✕ Limpiar filtros» de «+ Pasiva» también vuelve a tildar «sumar las de 🌐 Cualquiera»? (2026-11-26, Claude, probando las etiquetas)

En la ventana de «+ Pasiva» (y en el paso Pasivas del asistente de personaje nuevo), «✕ Limpiar filtros» desmarca los botoncitos de Rol, Estilo y
Función, pero deja la casilla «sumar las de 🌐 Cualquiera» como estaba: si la habías destildado, sigue destildada, y el próximo rol que marques
muestra solo las de ese rol (sin las que le sirven a cualquiera). No es un error (la casilla se ve), pero puede confundir. ¿«Limpiar» tiene que
dejar todo como al abrir la ventana (la casilla tildada otra vez), o así está bien? Recomendación: que vuelva a tildarla (es un cambio de una línea en
`FiltroPasivas.clic`, comun/pasivas.js).

> ✅ **Decidida (dueño, 2026-11-27, la recomendación):** sí: «✕ Limpiar filtros» deja todo como al abrir (también vuelve a tildar «sumar las de Cualquiera»). **Aplicada el 2026-11-27**: también vacía el buscador, y el rol que venía marcado (un creep, la clase del asistente) también se desmarca («Limpiar» es limpiar; se vuelve a marcar con un clic).


### ✅ P359 — 🔮 En la simulación del fin del combate, ¿el oro y los consumibles al azar de un creep que se marca «cae» van como una tirada de muestra o como un rango? (2026-11-27, Claude, al programar «Simular quién cae»)

En 🔮 Simular ahora se puede marcar que cae un creep que sigue en pie. Para la cuenta, su oro sale con la variación de siempre (±20 %) y, si es un
creep viejo sin consumible al azar, su consumible sale con la chance de siempre: **se tira una vez, como muestra**, y queda fijo mientras dure la
simulación (destildarlo y volver a tildarlo no lo cambia; 🎲 cambia un consumible). La lista lo avisa: «son un **estimado**». Es lo mismo que ya
hacía la simulación con los creeps caídos de verdad. ¿Está bien así, o preferís que en la simulación se vea un rango («entre 32 y 48 DDE», «45 % de
soltar un consumible») como en 💰 Botín estimado del mapa? Recomendación: dejarlo así (se ve lo mismo que en Avanzar y se puede mirar ítem por ítem).

> ✅ **Decidida (dueño, 2026-11-27):** «queda así» — una tirada de muestra, avisada como «estimado».


### P360 — 🏹 El «Parry a distancia» del Shooter y el contraataque solo cuerpo a cuerpo (2026-11-27, Claude, al aplicar «Contraataque solo con armas cuerpo a cuerpo»)

Desde hoy (dueño, 2026-11-27) **el contraataque es solo cuerpo a cuerpo**: el ataque que se recibe tiene que ser cuerpo a cuerpo y se contesta con un
arma cuerpo a cuerpo (no con un arco, una ballesta, un arma de fuego ni una varita). Vale para la habilidad Contraataque y para la pasiva Devolver
gentileza. Pero la habilidad **Parry a distancia** (Shooter) dice: «si ganás, el golpe queda anulado y cuenta como un Parry ganado: **podés
contraatacar**. Con un arco, para contraatacar, antes tenés que hacer el dodge roll…; con una ballesta no hace falta». Con la regla nueva, quien
para con el arco o la ballesta ya no puede contraatacar con esa arma (solo si tiene un arma cuerpo a cuerpo en la otra mano, y nunca contra un
disparo). Hoy el sistema aplica la regla nueva (no ofrece el contraataque con el arco), pero el texto del Parry a distancia sigue prometiéndolo.
¿Qué hacemos?
- (a) **La regla nueva manda**: se saca del Parry a distancia lo del contraataque y el dodge roll del arco (queda como una defensa más).
- (b) **El Parry a distancia es una excepción**: con él sí se contraataca con el arma de rango (habría que programarla como excepción).
Recomendación: (a), para que la regla sea una sola.

### ✅ P361 — 📋 Dos cuadros debajo de una habilidad: «📋 Detalle» y «Detalles técnicos» (2026-11-27, Claude, al hacer el detalle aparte)

Con el detalle aparte (`reglas`), el «Ver» de una habilidad muestra ahora **tres cosas**: «Qué hace» (la descripción corta), el **📋 Detalle** (las
reglas finas, con el «⚙ Automatizado») y, debajo, el recuadro gris **«Detalles técnicos»** que ya existía (de qué texto del borrador de clases se
adaptó, y las notas ⚙/✋ que hayan quedado dentro de la descripción). En las **habilidades de creep**, además, el programa le pega a toda descripción
una línea armada sola («⚙ Automatizado: cuesta 0 No2; cooldown 2 (con SP: 2 SP); … ✋ A mano: nada…»), que termina en «Detalles técnicos»; en el
editor del creep esa línea se ve dentro de la Descripción. ¿Qué hacemos?
- (a) **Dejarlo así**: 📋 Detalle para las reglas; «Detalles técnicos» para el origen y lo que arma el programa.
- (b) **Un solo cuadro**: lo de «Detalles técnicos» pasa al final del 📋 Detalle (y en los creeps la línea armada sola va al Detalle, no a la
  descripción), así hay un cuadro debajo de la descripción y no dos.
Recomendación: (b), cuando se haga la limpieza general («🧹 Descripciones sintéticas con el detalle aparte»).

> ✅ **Decidida (dueño, 2026-11-27):** se unifica en un solo cuadro de detalle (el «📋 Detalle», los «Detalles técnicos» y la línea ⚙ que el programa le pega a las habilidades de creep). Primero se unifica el cuadro y después se auditan las descripciones (ver la cola).
> **Paso 1 aplicado (2026-11-27):** un solo cuadro «📋 Detalle» en habilidades y pasivas (ver la cola, «🧹 Descripciones sintéticas…»). Lo que quedó: P362.

### P362 — 📋 El cuadro único de detalle: ¿también para los ítems? y la línea ⚙ en la biblioteca de habilidades de creep (2026-11-27, Claude, al hacer el paso 1 de P361)

Con el paso 1 de P361, las **habilidades y las pasivas** tienen un solo cuadro «📋 Detalle» (las reglas escritas y, al final, lo técnico). Quedan dos cosas:
1. **Los ítems** (armas, armaduras, consumibles, trampas del catálogo) siguen con su recuadro gris «Detalles técnicos» debajo del «Detalle» (que en un
   ítem es la descripción). ¿Pasan también al cuadro único «📋 Detalle», con la descripción como «Qué hace»?
   - (a) Sí, igual que las habilidades, para que todo se lea igual.
   - (b) No: un ítem queda como está (su «Detalle» es la descripción y lo técnico va aparte).
   Recomendación: (a), en otra tanda (toca el catálogo, la tienda, el generador y la mochila).
2. **La biblioteca de habilidades de creep** («+ Habilidad» de un creep) muestra la descripción y las reglas escritas, pero no la línea «⚙ Automatizado:
   cuesta…; cooldown…» porque esa línea se arma con el nivel del creep al agregarla (en el «👁 Ver» de cada una sí aparece, calculada). ¿Se muestra
   también en la fila, calculada para el nivel del creep que se está editando?
   - (a) Sí. (b) No: alcanza con el «👁 Ver». Recomendación: (b).

### ✅ P363 — 😈 Enyetar sobre un duelo que ya avanzó o se cerró: ¿hasta dónde se vuelve atrás? (2026-11-27, Claude, investigando el pedido del dueño)

Pedido del dueño (cola, «😈 Enyetar puede reabrir un duelo y volver atrás»): «que enyetar te permita reabrir un duelo y volver atrás con la resolución…
se deshaga todo lo que se resolvió a raíz de ese tiro en adelante y se recalcule con enyetar».

**Cómo está hoy.** Enyetar (Debuffer, Flash, 5 SP; 10 en turno ajeno; sin No2): el botón fijo 🐈‍⬛ lista la última tirada de cada enemigo a tu alcance,
de los duelos de los últimos 10 minutos. Se tira tu PdG.Esp contra su Res.Esp. Si ganás, esa tirada se repite y queda la peor. Después el duelo se
vuelve a resolver desde ahí. **Por qué no anda con un duelo cerrado:** una tirada se puede cambiar solo hasta que se tira el daño, los d20 del crítico o
un efecto. Es la misma regla que la Moneda Re-Roll y la Polilla. Que el cuadro se cierre solo a los 10 s no tiene nada que ver: es solo lo que se ve.
Encima, la maldición es un duelo aparte, y mientras se resuelve el duelo original sigue andando. Cuando gana, casi siempre llega tarde y sale
«✋ a mano». Además, al aplicar no usa la tirada que elegiste en la lista: busca de nuevo la más reciente de ese enemigo. Y las tiradas de
habilidades no aparecen en la lista.

**Qué pasa al resolver un golpe, fuera del duelo:** la vida del que recibe (el duelo guarda la de antes y la de después), los estados aplicados (el
duelo los anota), la durabilidad del Bloqueo, Espinas, Espejo, Drenar y Luz sanadora (la vida del atacante), el salto del rayo a otros, Sed de
sangre, el Último aliento, la Llama de Fénix y el Ankh, el empujón, cambiar de lugar, la flecha clavada, «termina el turno», el contraataque (otro duelo),
la cascada de un área (los que siguen), la Mesa y la Crónica.

**Opciones**
- **(A) Que Enyetar llegue a tiempo, sin deshacer nada.** (1) Al elegir la tirada en la lista, ese duelo queda **en pausa**: «😈 X le está echando la
  yeta a Y…». No se puede tirar el daño hasta que termine la maldición, y la maldición se aplica a **esa** tirada. (2) Opcional: cuando un enemigo
  tira y hay alguien con Enyetar (o Mal de ojo, o Re-roll) a tu alcance que puede pagarlo, el duelo espera un momento antes del daño, con un aviso
  «😈 ¿Alguien quiere enyetar? · Seguir». (3) Las tiradas de habilidades también entran en la lista.
  Lo bueno: no se rompe nada ni se deshace nada, y cubre el caso de quien lo dice «en el momento». Lo malo: si ya se tiró el daño, sigue sin poder.
  La espera del punto 2 frena un poco los duelos donde hay un Debuffer. Trabajo: 2 o 3 tareas chicas.
- **(B) A + deshacer el último golpe, con límite.** La lista suma las tiradas de duelos ya cerrados (marcadas «🔒 ya resuelto: se deshace»). Al elegir
  una y ganar la maldición: se devuelve lo que anotó ese duelo (la vida del que recibió, los estados que le puso, la vida que ganó o perdió el atacante
  por Espinas o Drenar, la durabilidad del Bloqueo), el duelo vuelve a esa tirada con la yeta y se sigue resolviendo como siempre. Lo que no se
  puede devolver solo aparece en un cartel «✋ Revisá a mano: …» (el empujón, el salto del rayo, cambiar de lugar, la flecha). **No se deja si**: ya
  empezó el turno de otro, o hay un duelo más nuevo con alguno de los dos tokens, o el golpe lo hizo caer y usó el Ankh, la Llama de Fénix o el Último
  aliento, o fue parte de un área en cascada, o abrió un contraataque que ya se tiró. En esos casos dice por qué y ofrece «✋ a mano».
  Lo bueno: cubre el «lo dije tarde» en lo común (un golpe y su daño) y no inventa nada que no esté anotado. Lo malo: hay casos que no se pueden
  deshacer y quedan a mano; la vida vuelve con la diferencia (si mientras tanto se curó, se respeta la cura). Trabajo: unas 6 tareas
  (2 medianas: devolver vida y estados por cada camino —personaje, invocación, creep— y las verificaciones).
- **(C) Deshacer cualquier duelo y todo lo que vino después.** Lo mismo que B, pero sin límite: deshace en cadena los duelos y efectos posteriores.
  Lo bueno: es lo más fiel al pedido. Lo malo: hoy no hay registro de «qué cambió por qué» para cada cosa, así que habría que armar un registro de
  deshacer en cada uno de los más de veinte efectos del golpe. Es frágil, y puede volver atrás cosas que la mesa ya dio por buenas (movimientos,
  turnos). Trabajo: grande (más de 15 tareas, varias medianas).

**En la Mesa y en la Crónica:** no se borra nada. Se suma una línea «↩ Deshecho por 😈 Enyetar de X: el golpe de A a B (N de daño) se vuelve a
resolver», y el duelo se marca «deshecho» en su «🔍 Ver detalle». Para **tachar** la línea vieja de la Mesa hace falta una regla nueva de Firestore
(hoy una línea publicada no se puede editar); la Crónica sí podría marcarla.

**Recomendación:** A ahora (es chica y resuelve la carrera de hoy) y B después, con el límite de «este turno y nada más nuevo con esos dos». C no.

**Preguntas para el dueño**
1. ¿A, A + B o C?
2. En A: ¿el duelo espera solo cuando se elige Enyetar, o también avisa «¿alguien quiere enyetar?» antes del daño? Si espera, ¿cuánto (unos 5 s, o hasta
   que alguien toque «Seguir»)? ¿Vale lo mismo para Re-roll, Mal de ojo, Empower y la Polilla?
3. En B, el límite: ¿solo el turno actual? ¿o los últimos X minutos? ¿Y si ya hubo otro duelo con esos tokens?
4. Si el golpe lo mató y volvió (Ankh, Fénix, Último aliento): ¿no se deja deshacer, o se deshace y se devuelve el Ankh o la Llama?
5. ¿Las tiradas de habilidades (un Rayo mágico, una Res.Esp) también se pueden enyetar?
6. ¿Tachar la línea vieja de la Mesa (regla nueva que hay que pegar) o alcanza con la línea «↩ deshecho»?
7. ¿Necesita «Aplicar automático / Resolver a mano» al deshacer? (Propuesta: sí, en el cartel de B.)

> ✅ **Decidida (dueño, 2026-11-27):** **A más B.** (2) En A, el duelo espera **solo cuando alguien elige Enyetar** (no pregunta siempre). (4) Si el golpe
> lo mató y volvió con Ankh / Fénix / Último aliento: **se deja deshacer, con mensaje y confirmación previas** (y se le devuelve lo que gastó). (5) Las
> tiradas de habilidades **también** se pueden enyetar. (6) **Se tacha** la línea vieja de la Mesa, diciendo que cambió por Enyetar (regla nueva de
> Firebase: el dueño la pega). (7) Al deshacer, **«Aplicar automático / Resolver a mano»: sí**. Sin respuesta (queda lo recomendado mientras): (2b) si
> Re-roll, Mal de ojo y Polilla también hacen esperar al duelo → por ahora solo Enyetar; (3) el límite de B → solo el turno actual y sin un duelo más
> nuevo entre esos dos.
> **(2b) cambió con la A2 (dueño, 2026-11-27):** «si alguien tira enyetar, rerroll, etc., el duelo se pausa hasta que se resuelva»: ahora todo lo de la
> fila (Polilla, Re-roll, Moneda/WC, Mal de ojo, Empower) pone la misma pausa.

> **Ajuste (dueño, 2026-11-27) al límite de la B:** «te tiene que poder permitir reabrir el último duelo concluido» — solo **el último duelo que terminó**, no cualquiera del turno.

### ✅ P364 — 😈 La pausa de Enyetar: cuánto espera y qué se puede hacer mientras (2026-11-27, Claude, al programar la parte A de P363)

Al elegir una tirada en la lista del 🐈‍⬛, el duelo queda en pausa hasta que se resuelve la maldición. Lo que quedó así mientras tanto (se puede cambiar):
1. **Si la maldición nunca se llega a echar** (por ejemplo, el jugador tocó «Cancelar» en «¿Es tu turno?»), la pantalla del GM levanta la pausa sola a
   los **60 segundos** y el duelo sigue como estaba (además del «▶ Seguir sin la yeta», que el GM y quien la echó tienen siempre). ¿Está bien ese tiempo?
2. **Mientras está en pausa, la Moneda Re-Roll, la Polilla y el Empower se pueden seguir usando** sobre esa misma tirada (no hacen esperar). Si cambian
   la tirada, la maldición se aplica sobre el número nuevo. ¿Está bien, o mientras hay una yeta encima esa tirada queda «congelada»?
3. **La lista muestra también un duelo ya terminado si esa tirada todavía se puede cambiar** (un ataque que falló, sin daño ni efectos): dice «ya
   terminó, pero esa tirada todavía se puede cambiar». Si la yeta lo da vuelta, el duelo sigue (por ejemplo, ahora pega). ¿Está bien, o solo duelos
   abiertos?

> ✅ **Decidida (dueño, 2026-11-27):** (1) sí, que siga solo a los 60 s, **avisando lo que pasó** para que no sea confuso (en el cuadro del duelo, no solo
> en la Mesa). (2) **La tirada que se está enyetando queda congelada:** «sobre la tirada que va a ser rerolleada, no, porque no serviría de nada. Primero
> se resuelve enyetar, y sobre esa misma tirada se puede aplicar otra cosa una vez resuelta». (3) Sí, la lista puede mostrar un duelo terminado si la
> tirada todavía se puede cambiar.

### ✅ P365 — ⚡ La fila entre tiradas: lo que quedó como recomendado (2026-11-27, Claude, al programar Enyetar A2 y A3)

Lo que se programó y se puede cambiar:
1. **Los botoncitos de arriba** (🐈‍⬛ 🧚 🧿 💪 🦋 🪙 🃏) se esconden mientras quien mira tiene un duelo abierto en pantalla; vuelven con el cuadro
   minimizado o cerrado. Los que no cambian una tirada del duelo (😇 el Pacto, el anillo de impulso, el trébol, Shield, Blindaje…) siguen en «Podés
   usar», al costado. ¿Está bien, o también se sacan de ahí?
2. **En un duelo ajeno** la fila sale solo si tenés algo para usar ahí, plegada en «⚡ Tenés algo para usar acá (N)»; un clic la abre. ¿Bien así?
3. **Cuándo aparece**: recién cuando ya tiraron los dos de ese par (PdG y Evasión, o Fuerza y Bloqueo), para no adelantar un número secreto (antes,
   el 🐈‍⬛ dejaba enyetar un PdG antes de que el otro eligiera su defensa). ¿Está bien, o tiene que aparecer apenas tira uno?
4. **El Empower en la fila** no cambia una tirada ya hecha (desde el 2026-10-22 es «+3 a la próxima tirada»): el botón es «💪 Empower a X: +3 a su
   próxima tirada», y el duelo espera solo hasta que se paga. ¿Así, o el Empower de la fila tendría que sumarle a la tirada que se acaba de hacer?
5. **Los 60 s** valen para todo: si en 60 s no se usó lo que se tocó, el duelo sigue con su aviso. El Mal de ojo, una vez echado, espera a que el
   jugador repita su tirada (sin límite; el GM y quien lo echó tienen «▶ Seguir sin el mal de ojo»). ¿Bien?
6. **El anillo de impulso** no va a la fila: hoy le suma el bono a la última línea de la Mesa, no a la tirada del duelo. ¿Lo pasamos a la tirada del
   duelo, como la Polilla?

> ✅ **Decidida (dueño, 2026-11-27):** 1–5 quedan como están; **6: sí**, el anillo de impulso suma a la tirada del duelo, como la Polilla (en la cola).

### ✅ P366 — ↩ Enyetar parte B: lo que quedó como recomendado al deshacer el último duelo (2026-11-27, Claude, al programar la B de P363)

Lo que se programó y se puede cambiar:
1. **Cuál es «el último duelo terminado»**: el terminado más nuevo **por la hora en que empezó** (los duelos no guardan la hora en que terminaron). Si
   dos duelos se pisan, puede quedar como «último» uno que terminó antes. No cuentan la maldición misma ni la cuenta de proyectiles de la Tormenta.
   ¿Alcanza así, o guardamos la hora de fin?
2. **La Moneda / WC Re-roll y el Re-roll del Support sobre el último duelo: por ahora no.** Se podría con el mismo camino (confirmación, deshacer en la
   pantalla del GM y volver a esa tirada), pero sin maldición de por medio: se deshace al toque. ¿Lo sumamos? (Sería una tarea chica-mediana.)
3. **«✋ Resolver a mano»** = no toca la vida ni los estados: el duelo vuelve a esa tirada con la yeta y se resuelve de nuevo; la mesa corrige a mano
   lo que había dejado (queda dicho en la Mesa). ¿Es eso, o «a mano» debería no reabrir nada?
4. **La línea «↩ Deshecho por 😈 Enyetar de X»** se suma siempre (con lo que se devolvió y lo que queda a mano), además de tachar la vieja cuando la
   regla esté pegada. ¿Bien, o con la regla pegada alcanza con tachar?
5. **Los estados**: vuelven a como estaban antes del duelo los que puso el duelo, los escudos que gastó el golpe (Vida extra, Escudo especial…) y los
   que se fueron al caer o al volver de la muerte. Si entre el golpe y el deshacer se venció otro estado en el Mantenimiento, también vuelve (riesgo
   chico: es el último duelo). ¿Bien?
6. **Si cayó y volvió**, queda con la vida de antes del golpe (no la de la resurrección) y se le devuelve el Pacto, el Ankh, la Llama o el Anillo.

> ✅ **Decidida (dueño, 2026-11-27):** 1, 3, 4, 5 y 6 quedan como están. **2: sí** — la Moneda / WC Re-roll y el Golpe de suerte también pueden deshacer el último duelo (en la cola).

### P367 ✅ — 🧚 Golpe de suerte: ¿el hada o el trébol? (2026-11-27, Claude, al cambiarle el nombre al «Re-roll» del Support)

Con el nombre nuevo, **«Golpe de suerte»**, el botón fijo, la fila «⚡ Entre tiradas», la Mesa y la Crónica siguen con el **🧚 hada** (el dueño la
eligió el 2026-10-12 entre «un trébol o un hadita»). La tirada que queda ya lleva la marca **🍀** (el trébol). ¿Pasamos el ícono del Golpe de suerte
al **🍀**, que dice «suerte» de un vistazo, o queda el 🧚? (Ojo: el 🍀 también lo usa el Anillo del trébol; si se cambia, el botón fijo sigue
teniendo su brillo verde con chispitas.) Por ahora queda el 🧚.
**✅ Decidido (dueño, 2026-11-27): «deja el hada, me gusta».** Queda el 🧚.

### P368 ✅ — 😈 Enyetar C: lo que quedó como recomendado (2026-11-27, Claude, al programar Enyetar C)

Lo que se programó y se puede cambiar:
1. **Un duelo en curso que ya aplicó el daño** (está tirando los efectos): sus tiradas no aparecen hasta que termina; ahí sí, con «↩» y deshaciendo. ¿Está
   bien, o tendría que poder deshacerse también mientras se tiran los efectos?
2. **El daño de elemento de un arma** (el 🔥 1d6 aparte) **y el d6 del Orbe salvaje no están en la lista**: se repite el daño del arma (con lo que se le
   sumó) y los d20 del crítico. ¿Los sumamos como tiradas aparte?
3. **La Moneda sobre el daño o los d20 de un duelo terminado**: se deshace y se borra esa tirada; la vuelve a tirar quien la hizo con su botón (vale la
   segunda, como siempre). En un duelo en curso la Moneda sigue como antes (no llega al daño ya tirado). ¿Bien?
4. **El 🪙 fijo** ofrece primero tus tiradas del último duelo terminado si es de los últimos 10 minutos y estuviste en él; «Otra tirada» abre la lista de
   siempre. ¿Bien, o siempre la lista de siempre con el último duelo adentro?
5. **Los d20 del crítico «peor»**: queda el multiplicador más bajo (y, si empatan, el d20 más bajo). ¿Bien?

**Respuestas (dueño, 2026-11-27):** 1 sí («se puede deshacer mientras están tirando los efectos»); 2 sí («la tirada de elemento y del orbe salvaje
también»); 3 «la moneda de reroll lo que hace es modificar una tirada, reemplaza una tirada por otra. Entonces, cualquier tirada puede ser reemplazada
por otra». Las tres, en la cola. 4: «hacerlo como lo recomendás vos» (queda como está: el 🪙 ofrece primero el último duelo). 5: «queda como está». Sin cambios de código para 4 y 5.


### P369 ✅ — 🏹 ¿Quién mueve una flecha (o un arma) que quedó en el piso? (2026-11-27, Claude, al hacer que se pueda mover)

Una flecha especial que erra queda en el piso (js/33), igual que un arma que se cae (js/27). Va fijada (para que nadie la arrastre sin querer al mover
el mapa) y no había forma de moverla. Ahora **el GM y quien la dejó** (la cuenta que tiró la flecha, o el GM si se le cayó un arma en un duelo) la
mueven **arrastrándola con el mouse**, sin No2, como un 🦶 Mover libre; un clic sin arrastrar sigue preguntando si la levanta. Si quedó **debajo de un
token que esa pantalla no mueve** (la flecha que erra suele caer en la casilla del blanco), el clic va a la flecha. Queda abierto:
1. **¿Quién más puede moverla?** Hoy, el GM y quien la tiró. ¿También el jugador del personaje al que se le cayó el arma (si se la tiró al piso el GM)?
   ¿O cualquiera?
2. **Debajo de un token que el GM mueve** (un creep parado encima de la flecha), el clic del GM toma el token: tiene que correrlo primero. ¿Hace falta
   otra forma (por ejemplo, un botón en el cartel de la flecha)?
Por ahora queda así (lo recomendado: lo mismo que cualquier elemento del mapa, que lo mueven su dueño y el GM).

**✅ Decidido (dueño, 2026-11-27): «está bien como está. Dejá los 2 puntos así como están».** Sin cambios.

### P370 ✅ — 💾 Una pantalla vieja pisó la ficha de Rockardo y le devolvió los No2 de un ataque: ¿cómo evitamos que se pisen? (2026-11-27, Claude, al investigar «un ataque de Rockardo no le bajó los nitros»)

**Qué pasó** (El origen, sesión del 26/11 a la noche; leído de la Mesa, los duelos y el 📜 Historial, sin abrir ninguna pantalla de la partida):
en el primer turno de Rockardo (23:13–23:17 hora de acá) usó **Arrastrar** sobre el Goblin Alquimista (2 No2 y 2 SP: el Historial muestra «SP 7 → 5»)
y enseguida le pegó con la **Maza** (ataque normal desde la Botonera, 25 de daño + ácido; primer ataque del turno: 5 No2). **Ocho segundos después del
ataque** el Historial muestra «SP 5 → 7»: la ficha volvió a como estaba **antes de Arrastrar**. Los No2 viven en el mismo pedazo de la ficha que los SP,
así que con esa vuelta atrás se fueron también los 2 No2 de Arrastrar y los 5 del ataque: lo que vio el jugador es que el ataque «no le bajó los No2»
(le quedaron más que antes de atacar). No hubo ningún botón de devolver ni ningún aviso en la Mesa: fue una pantalla con una copia de la ficha de un
minuto antes que la guardó encima. El resto de la sesión cobró bien (lo confirma el inicio del tercer turno: «No2 recargados a 4, se descontó la
deuda de 5» del ataque de oportunidad). En el segundo turno pasó lo mismo (23:53, «SP 1 → 5») pero a los 13 segundos otra escritura lo dejó bien;
ahí no se perdió nada.

**Por qué puede pasar:** cada pantalla que tiene abierto a un personaje (el mapa del jugador, la ficha en otra pestaña, otra ventana del mapa…) guarda
la ficha entera por partes y **gana la última que guarda**. Si una de esas pantallas quedó atrasada (por ejemplo una pestaña en segundo plano, que el
navegador «duerme» y despierta una vez por minuto: las dos vueltas atrás cayeron en el segundo :46 de su minuto) y guarda algo, pisa lo nuevo con lo
viejo. Con una sola pantalla abierta no se pudo repetir: en «Prueba · General» Arrastrar + ataque con el cuchillo cobraron bien (2 + 2 No2, sin vueltas
atrás). No se tocó código.

**Qué decidir:**
1. **¿Rockardo tenía el mapa (o su ficha) abierto dos veces?** (dos pestañas, la compu y el celular, o la ficha completa en otra pestaña). Si sí, eso lo
   explica.
2. **Cómo evitar que se pisen** (vale para todos los personajes):
   - **A (recomendada):** antes de guardar, cada pantalla mira si la ficha cambió desde la última vez que la leyó; si cambió, **no pisa**: suma lo suyo
     arriba de lo nuevo (los No2, SP y vida que gastó o ganó se aplican como diferencia, no como número fijo).
   - **B:** igual que A, pero si hay choque no guarda y avisa («tu ficha cambió en otra pantalla: repetí lo último»).
   - **C:** dejarlo así, con un aviso cuando el mismo personaje está abierto en dos pantallas («jugá con una sola»), y corregir a mano si pasa.

**✅ Decidido (dueño, 2026-11-27): la A** («vamos con la solución A»): antes de guardar, cada pantalla mira si la ficha cambió desde que la leyó; si cambió, no pisa: suma lo suyo encima (No2, SP y vida como diferencia). Va a la cola.

### P371 — 💾 Dos pantallas que cambian la misma lista de la ficha a la vez: ¿cómo se juntan? (2026-11-27, Claude, al hacer la A de P370)

**Contexto:** con la A de P370, si dos pantallas del mismo personaje guardan casi a la vez, la segunda suma lo suyo encima de lo de la primera: los
números que se gastan (vida, SP gastado, No2, ataques del turno) como diferencia, y lo que una sola tocó, de esa. Pero si **las dos cambiaron la
misma lista** (la mochila, el cinturón, los estados alterados, las habilidades, las invocaciones, la bitácora del personaje) o el mismo texto, hoy
queda **la de la pantalla que guarda última, solo en esa lista** (lo demás se junta bien). Ejemplo: en el mapa le entra un Veneno y, en una pestaña
dormida de la ficha, el jugador se saca un estado: queda la lista de la ficha (sin el Veneno). Es raro (dos pantallas tocando la misma lista en el
mismo par de segundos), pero puede pasar.

**Qué decidir:**
- **A (recomendada, la que quedó por ahora):** así: gana la última, solo en esa lista. Lo que se pierde se ve en la Mesa y se arregla a mano.
- **B:** juntar las listas elemento por elemento (por su id): lo que agregó cada una queda, lo que sacó cada una se va; si las dos cambiaron el mismo
  elemento (los turnos de un mismo estado), gana la última. Más trabajo; sirve sobre todo para los estados y la mochila.
- **C:** como A, pero con un aviso a quien guardó («otra pantalla cambió también tus estados al mismo tiempo: revisá») para que no pase callado.

Otro caso chico: los No2 «llenos» (todavía sin número, al empezar) que se gastan en dos pantallas a la vez quedan en el menor de los dos (no se suman
los dos gastos), porque la pantalla no sabe cuántos eran.


### P372 ✅ — 🚩 ¿Un área, una onda o una zona le pueden pegar a un tótem o a un estandarte? (2026-11-27, Claude, al sacar el Estandarte del Shockwave)

**Contexto:** el dueño (2026-11-27): «el estandarte de guerra no debe tirar resistencia a shockwave». Hasta ahora un tótem o un estandarte (los
«objetos inertes», que clava un creep con Estandarte de guerra o Tótem de silencio) entraba como un rival más en todo lo que pega en área: la onda
del Shockwave (y las otras ondas), los conos, las líneas, los hechizos de área, el Meteoro y las nubes o zonas del suelo; solo quedaban afuera de lo
de apoyo («a sus aliados»). Desde hoy **no entran en ninguno**: el área sigue con los demás como si el tótem no estuviera. Se los sigue pudiendo
romper con un ataque o una habilidad dirigida a ellos (se los elige con un clic, como siempre).

**Qué decidir:**
- **A (recomendada, la que quedó):** nada de lo que pega en área los cuenta, ni de daño ni de estados. Para romperlos, hay que ir a pegarles.
- **B:** las áreas que hacen **daño** sí les pegan (sin tirar resistencia: el daño entra directo, porque no tienen defensa), y las que solo ponen
  un estado (Pajaritos del Shockwave, Silencio, Veneno…) no. Así una Bola de fuego también rompe el tótem que quedó adentro.
- **C:** como A, pero con una marca en la habilidad («rompe objetos») para las pocas que sí deberían pegarles.

**Quedó sin tocar (para decidir junto con esto):** el **Barrido / Remolino** (el giro con el arma a todos los de alrededor) es un ataque con arma,
no un área, y **sí** le sigue pegando a un estandarte que esté pegado.

**✅ Decidido (dueño, 2026-11-27), ni A ni B ni C:** «hay ciertos efectos de área que sí deberían afectarlos, en particular el daño. Los estados
alterados no lo afectan, pero el daño sí… una ráfaga de fuego debería hacerle daño a un tótem, pero una nube de veneno no, porque el tótem no respira.
Entonces, en vez de estar en las minucias de los casos particulares y las excepciones… en vez de abrirse el duelo de manera directa con los objetos que
tienen HP, los efectos en área le debe aparecer al propietario del objeto o al GM en su defecto una notificación que diga: tal objeto está dentro del
área de tal efecto. ¿Lo afecta? Sí, no. Y si lo afecta, se resuelve a mano. Y listo.» Va a la cola (primero). **Hecho el 2026-11-27**
(`vtt-hexgrid/js/139-objeto-en-area.js`; ver la cola). Dudas chicas: P373.

### P373 — 🚩 «¿Lo afecta?»: los detalles que eligió Claude (2026-11-27, Claude, al programar la P372)

**Contexto:** desde la P372, un objeto con vida (tótem, estandarte, token suelto con vida) que queda dentro de un área no entra al duelo: a quien lo
decide le sale «🚩 X está dentro del área de Y (de Z). ¿Lo afecta?» Sí / No, y «Sí» abre la vida del objeto para cambiarla a mano. Quedaron elegidas
(lo recomendado; se cambia fácil):
1. **A quién se le pregunta.** El mapa no sabe si un jugador está conectado. Por eso el objeto de un jugador le pregunta **a él y también al GM** (el
   cartel del GM dice «Lo decide <jugador> (es su objeto); si no está, decidí vos»); contesta el primero y al otro se le cierra. Un tótem, un estandarte
   o un objeto del GM: solo al GM. *Otra opción:* solo al jugador (el GM se entera por la Mesa).
2. **Lo de apoyo y las curas no preguntan** (un área «a sus aliados», una cura). Tampoco el agua ni una zona de curación.
3. **Qué cuenta como «dentro»:** lo mismo que para los combatientes (las casillas del área, el cono, la línea; en el Barrido / Remolino y el Salto
   aplastante, los objetos pegados), y solo los objetos del bando rival de quien lo lanza (salvo lo que tiene fuego amigo, como la línea).
4. **Una zona del suelo** pregunta una sola vez por zona y objeto; lo recuerda la pantalla del GM (también al recargar, en ese navegador). Si el objeto
   sale y vuelve a entrar a la misma zona, no se vuelve a preguntar. Si un área deja una zona (la Bola de fuego), se pregunta por el área y después por
   la zona (son dos cosas).
5. **«No»** solo cierra el cartel, sin línea en la Mesa; **«Sí»** deja «X decidió que <efecto> afecta a <objeto>: se resuelve a mano».
6. Un cartel sin contestar se pierde al recargar la página (no vuelve a salir).


### P374 ✅ — 🔥 El Arma elemental va con el arma: ¿vuelve si la volvés a agarrar? (2026-11-28, Claude, al arreglar la cola «El Arma elemental no se va al cambiar el arma»)

**Contexto:** el dueño (2026-11-27): «un pj le tiró arma elemental a una de sus armas, después la cambió y no se le fue el estado». Desde el 2026-11-28
el estado guarda a qué arma pertenece (ya lo hacía) y **solo vale mientras esa arma esté en la mano**: si la guarda en la mochila, la cambia por otra,
la da, la vende, se le cae en un desarme o se le rompe, el estado se va (con un aviso y una línea en la Mesa: «🔥 X ya no tiene Daga en la mano: se
apagó 🔥 Arma ígnea: Daga»). Vale para personajes y creeps (las invocaciones no eligen arma: el estado vale para la que tengan).
**Elegido (lo recomendado, lo más simple):**
1. **Si la vuelve a agarrar mientras duraban los turnos, NO vuelve**: el encanto se perdió. La otra opción sería apagarlo (como un estado pausado) y
   prenderlo de nuevo al volver a la mano mientras queden turnos.
2. Un **arma rota** cuenta como «fuera de la mano» (se va el estado aunque después se repare).
3. Dos armas con el **mismo nombre** (dos Dagas) son dos armas distintas: el encanto va a la que se eligió (antes, por el nombre, valía para las dos).
4. **Arma envenenada** (Envenenar arma del Asalto) y las otras cargas **no** son de un arma: «tus próximos 2 ataques con arma», con cualquiera. No se tocaron.

**✅ Decidido (dueño, 2026-11-28): «esto está bien»** (los tres puntos quedan como están).


### P375 — 🚩 «¿Lo afecta?» espera a que termine el duelo: los bordes (2026-11-28, Claude, al hacer la cola «El cartel «¿Lo afecta?» espera a que termine el duelo», opción A del dueño)

**Contexto:** el dueño eligió la opción A: el cartel «🚩 X está dentro del área de Y. ¿Lo afecta?» ya no sale encima del duelo del área contra los
combatientes; espera a que termine (toda la cascada) y recién ahí aparece. Si el área no alcanzó a ningún combatiente, sale enseguida. Las zonas del
suelo preguntan como antes, pero si en esa pantalla hay un duelo abierto a la vista, esperan a que se cierre o se minimice.
**Elegido (lo recomendado) para lo que quedaba suelto:**
1. **También en un área, después de la cascada espera a que en esa pantalla no haya un cuadro de duelo abierto** (el último duelo suele quedar
   abierto unos segundos con «Listo, cerrar»; se cierra solo o a mano, o se minimiza). Si no, el cartel saldría encima de ese cuadro.
2. **Tope: 5 minutos y medio desde que se publicó** el aviso, sale igual (aunque haya un duelo a la vista o la cascada siga). Es medio minuto más
   que el seguro que cierra solo un área atascada (5 minutos).
3. **Cancelado el duelo, el cartel sale igual** (el área se cierra al cancelar: no se pierde la pregunta).
4. **El Barrido / Coletazo / Remolino, el Salto aplastante, la Tormenta y el Meteoro** no son una cascada de área común: el cartel espera a que
   termine la secuencia en la pantalla de quien lo lanzó (o se corte). Si esa pantalla se cierra en el medio, sale por el tope.
5. **Rivales escondidos dentro del área** (sus duelos van aparte, P263): el cartel espera solo a la cascada de los que se ven. Si los únicos
   alcanzados estaban escondidos, sale enseguida (salvo un duelo a la vista en esa pantalla).
6. Con **varios objetos** en la misma área, salen todos juntos al terminar, uno detrás de otro, como antes.


### P376 — 🔥 La silueta marca el arma encantada: los detalles (2026-11-28, Claude, al hacer la cola «La silueta del Equipo marca el arma con carga elemental»)

**Contexto:** el dueño pidió que en la silueta del Equipo, el recuadro de un arma con una carga elemental tenga un ícono o una señal. Quedó: un
circulito del color del elemento con su ícono (🔥 ❄ ⚡ 🧪 ☠ ☀ 🌑) arriba a la izquierda del recuadro, un contorno con un brillo suave del mismo color,
y en el detalle del arma (al pasar el mouse) la línea «🔥 Arma ígnea: +1d6 de fuego ×1,5 (para arriba) (quedan 3 turnos)».
**Elegido (lo recomendado) para lo que quedaba suelto:**
1. **El ícono va a la izquierda** (el 💔 / ⚠ de la durabilidad sigue a la derecha): un arma gastada y encantada muestra los dos.
2. **El brillo late despacio** (más fuerte y más suave cada 2,4 s). Con «reducir movimiento» del sistema, queda quieto.
3. **Solo el Arma elemental** (lo que va atado a UN arma). Las cargas que valen para cualquier arma (Arma envenenada, los óleos) no se marcan:
   no son de un arma puntual. Si más adelante se quiere, podrían marcarse todas las armas en la mano.
4. **Un arma de dos manos encantada** se marca en las dos manos (es la misma arma, que se ve en las dos).
5. **La leyenda de abajo** suma «encantada 🔥» solo cuando hay alguna.
6. **Creeps e invocaciones** no tienen silueta (su equipo se ve como lista): no cambia nada ahí.

### P377 — 🔥☁ El contorno de las zonas y las nubes: los detalles (2026-11-28, Claude, al hacer la cola «El Muro de fuego, que se vea mejor»)

Lo que se eligió (lo recomendado; el dueño puede cambiar cualquiera):
1. **El contorno va en el borde exacto de las casillas** (una sola línea alrededor de toda la zona, no de cada hexágono), no siguiendo la mancha
   borrosa de la nube: así no queda duda de qué casillas toca (lo que pedía la línea punteada del 2026-10-26, que reemplaza). Alternativa: una línea
   redondeada que siga la forma de la nube (y la punteada para las casillas).
2. **El ancho es casi fijo en la pantalla** (un poco más gruesa de cerca): se ve igual de lejos y de cerca.
3. **El fuego late** (la línea brilla más y menos, al ritmo de las llamas); con «reducir movimiento», quieta. **Las nubes, quietas** (no tenían
   animación salvo al aparecer y al irse, que siguen).
4. **El relleno más vivo** solo en la nube verde (veneno) y la violeta (tóxico, gases) y en el fuego. El humo, el talco y la niebla quedan con el
   relleno de antes (ya eran fuertes, y la niebla de una varita va encima de los tokens: más opaca los taparía); llevan el contorno igual.
5. **Las zonas comunes** (una zona con estado o daño que no es nube ni fuego, p. ej. la que arma el asistente de Zonas) también llevan el contorno
   y un relleno un poco más fuerte. **No cambian**: las formas libres, las trampas, el hielo, el charco, la zona de curación (su línea verde
   ondulada) ni el Escudo elemental de fuego (que usa el mismo dibujo del fuego: se separó para que quede como estaba).

### P378 — ☁🔥 El contorno con forma de nube (C) y de llamas (E): los detalles (2026-11-28, Claude, al hacer la cola «Contorno que sigue la forma de la nube y del fuego»)

Lo que se eligió (lo recomendado; el dueño puede cambiar cualquiera):
1. ~~**Las llamas nacen en el borde exacto de las casillas**~~ → cambiado el mismo día (dueño: «me gustan las nubes, no el fuego… lo preferiría
   alrededor del contorno mismo del efecto de fuego»): ver **P379**. Lo que decía: (no en el borde borroso del manchón) y debajo queda la línea de hoy (P377): así se sigue
   leyendo qué casillas queman. Las de los lados de abajo salen más cortas (las llamas se tuercen hacia arriba). Alternativa: sacar la línea y dejar
   solo las llamas.
2. ~~**Tres lengüetas por lado de casilla**~~ (cambiado en P379) (dos si la zona es enorme o se mira muy de lejos), de tres colores lisos (base roja, cuerpo naranja, punta
   amarilla), sin degradados ni desenfoque: es lo que las hace livianas.
3. **El fuego y las nubes se animan a ~20–30 cuadros por segundo** (antes el fuego pedía todos los cuadros de la pantalla) y **lo que está fuera
   de la pantalla no se dibuja ni se anima**. El parpadeo del fuego de adentro va al mismo ritmo.
4. **La línea de algodón respira toda junta y una onda lenta la recorre** (se mueve muy poco: un vigésimo de casilla). La niebla de una varita
   (encima de los tokens), la nube que aparece expandiéndose y la que se desvanece llevan la misma línea, **quieta**.
5. **No cambian**: la lava (sigue con la línea de hoy, sin lengüetas), el Escudo elemental de fuego y las zonas comunes (la línea de hoy).

### P379 ✅ — 🔥 Las llamas en el contorno de la mancha del fuego: los detalles (2026-11-28, Claude, al rehacer la «E» de P378)

El dueño vio la E: «me gustan las nubes, no el fuego. En la muestra, la animación del fuego no estaba alrededor del hexágono sino alrededor del
contorno mismo del efecto de fuego. Lo preferiría así». Lo que se eligió (lo recomendado; el dueño puede cambiar cualquiera):
1. **Las lengüetas nacen en el contorno redondeado de la mancha del fuego** (las casillas más sus «panzas»), como en la muestra, y por ese mismo
   contorno va **un anillo naranja con un resplandor suave**. El anillo late apenas con las llamas.
2. **Debajo, el borde de las casillas queda tenue, punteado y quieto**, como en la nube, para que se sepa qué casillas quema. La línea marcada de
   P377 por el borde de las casillas se saca del fuego (la lava la conserva). Alternativa: sacar también el punteado.
3. **Una lengüeta cada un quinto de casilla de contorno**, finitas, en dos colores lisos (cuerpo naranja, punta amarilla; la base roja la pone el
   anillo). Más finitas y más juntas que las de antes, como en la muestra. Si la zona es enorme o se mira muy de lejos, una sí y una no.
4. **Rendimiento**: el contorno y los puntos de las llamas se calculan una vez por zona y se guardan; las lengüetas que caen fuera de la pantalla
   no se arman; quietas con «reducir movimiento» (medido: 0 píxeles cambian en las llamas).
5. **No cambian**: las nubes (C), la lava, el Escudo elemental de fuego y las zonas comunes.

**✅ Decidido (dueño, 2026-11-28): la recomendación** (queda el punteado de las casillas debajo de las llamas).


### P380 ✅ — ⏳ El relojito de las zonas: qué número muestra (2026-11-28, Claude, al hacer «Las zonas con duración muestran un relojito»)

El dueño pidió «que las zonas que están en el mapa por un tiempo determinado muestren un iconito con un reloj de arena que muestre cuántos turnos les
queda». El número sale de la misma cuenta con la que el mapa las borra (`ZonaDetalle.turnosQuedan`, una sola para el lienzo, el cartel de la casilla,
el de arriba y «Ver detalle»). Lo que se eligió (el dueño puede cambiar cualquiera):
1. **Sin orden de turnos (narrativo), o si quien la puso no está en el orden**: cuenta las veces que falta **pasar de ronda** (⟳ / ⏭). Es lo que pasa
   siempre con las nubes de humo y las formas puestas a mano.
2. **Con quien la puso en el orden de turnos**: son **sus turnos** (baja uno cada vez que empieza su turno, P172). Una zona de habilidad, un portal o el
   Acelerador además se van igual al llegar a su ronda límite: el reloj muestra **lo que pase primero**. Una trampa (o la zona que dejó) solo cuenta los
   turnos de quien la puso.
3. **En su último paso muestra «⏳ 0»**: la zona todavía hace su efecto de esa ronda a quien sigue adentro y después se va (P172, 2026-10-05). Con
   1 o 0, el reloj se pone rojizo.
4. **Dónde va**: en la casilla de la zona más cerca de su centro que no tenga un token a la vista ni el dibujo propio (la ficha de la trampa, el 🌀); si
   están todas ocupadas, en la esquina de arriba a la derecha de la del medio. Del tamaño de la pantalla (entre 11 y 16 px según el zoom).
5. **Quién lo ve**: el que ve la zona (una trampa sin descubrir o una forma invisible tampoco muestran el reloj); la niebla de guerra lo tapa como a la zona.

**✅ Decidido (dueño, 2026-11-28): «me parece bien»** (queda como está).
**Revisada (dueño, 2026-11-28, cola «⏳ El relojito cuenta por turnos de quien la puso, sin cero…», ver P385)**: el punto 2 cambia — con quien la puso en el
orden cuentan **solo sus turnos** (ya no se va antes por llegar a su ronda límite) — y el punto 3 también: **no hay «⏳ 0»** (con 0 la zona se está yendo y
el reloj no se dibuja). N turnos = N rondas completas.

### P381 — 💨 Una zona con duelo por token: ¿quien sale y vuelve a entrar en la misma ronda la resiste de nuevo? (2026-11-28, Claude, al hacer «Pedos Tóxicos: no se tienen que disparar al caminar dentro de la nube»)

Decidido por el dueño («la B»): quien **entra desde afuera** la resiste una vez al entrar; **caminar adentro** no dispara nada; en cada Mantenimiento,
la tanda de todos juntos. Quedaba un caso abierto: alguien que sale de la nube y vuelve a entrar en la misma ronda. Lo que se eligió (lo recomendado;
el dueño puede cambiarlo):
1. **Cada entrada desde afuera es una entrada**: si sale en un movimiento y vuelve a entrar en otro, la resiste de nuevo (con la última tirada de
   quien la creó), aunque sea la misma ronda.
2. **Salvo en el mismo movimiento**: un solo arrastre que arranca adentro, sale y termina otra vez adentro no cuenta como entrar (se mira la casilla de
   la que salió el movimiento).
3. **Sin casilla de salida** (un teletransporte, un empujón que no pasa por el camino), cuenta como entrar.
Vale para todas las zonas con duelo por token (los Pedos Tóxicos, la Nube tóxica de los creeps, las zonas con «tirada de la zona»). En la Nube tóxica,
a quien ya quedó envenenado, volver a entrar le suma 1 stack (como antes).


### P382 — ☁🔥 El punteado de las casillas dentro de las nubes y del fuego: ¿cuánto se tiene que notar? (2026-11-28, Claude, al hacer «☁ Más brillo al punteado de las casillas dentro de las nubes»)

El dueño, con los Pedos Tóxicos sobre un mapa claro: «no se aprecia bien la línea punteada de los hexágonos… habría que darle un poco más de brillo».
Lo que se hizo (`casillasPunteado`, `vtt-hexgrid/js/50-superficies.js`): la rayita pasó a ser casi blanca con un tinte del color de la nube (70 % hacia
el blanco, 90 % opaca), un poco más gruesa (1,9 en vez de 1,3) y con un filo oscuro finito debajo (las mismas rayitas, negro al 42 %), así se lee
sobre una nube clara o un fondo claro (por el filo) y sobre lo oscuro (por la rayita clara). Igual para el punteado debajo de las llamas del fuego.
Sigue quieta y más fina que la línea de algodón. Se probaron tres mezclas (más o menos filo, más o menos blanco) y se eligió la del medio.
Abierto: si se siente demasiado blanca o marcada (sobre todo en las nubes oscuras), se puede bajar la mezcla hacia el blanco (0,7 → 0,5) o la
opacidad (0,9 → 0,75); si todavía no se lee en algún mapa, subir el filo (0,42 → 0,5). Son tres números en esa función.

### P383 ✅ — ⏳ El duelo que no se cierra solo: qué cuenta como «algo para usar» y cuándo vuelve a contar (2026-11-28, Claude, al hacer «⚔ Que los duelos no se cierren solos, para poder usar Enyetar», la B)

Lo decidido por el dueño (la B): el cuadro de un duelo terminado se cierra solo a los 20 s (antes 10); si esa pantalla tiene algo para usar sobre ese duelo,
no se cierra solo hasta que lo use o lo deje pasar. Lo que eligió Claude (lo recomendado), en `comun/duelo.js` (`motivoEspera`, `autoCierreArmar`):
1. **Qué cuenta**: lo que ofrece la fila «⚡ Entre tiradas» de esa pantalla (la misma función, `filaOpciones`): 😈 Enyetar, 🧚 Golpe de suerte, 🪙 Re-roll
   (WC-Moneda), 🦋 la Polilla y, para el GM, 🧿 el Mal de ojo. **El 💪 Empower no cuenta** (es para la próxima tirada, no cambia nada de ese duelo). Los
   botones fijos de arriba no se miran aparte: lo que ofrecen sobre ese duelo ya está en la fila.
2. **El cartel**: abajo, junto a «Terminar duelo», «⏳ Esperando: podés usar 😈 Enyetar (arriba, en «⚡ Entre tiradas»)» con el botón «Dejar pasar»; y la
   fila se abre sola aunque el duelo sea ajeno (antes quedaba plegada en «⚡ Tenés algo para usar acá»).
3. **Después de usarlo** (o de tocar «Dejar pasar»), ese duelo ya no espera en esa pantalla: cuando se vuelve a resolver, cuenta sus 20 s como los demás.
4. **La pausa de la yeta reinicia la cuenta en todas las pantallas**: mientras un duelo está en pausa por Enyetar, el Golpe de suerte o la Moneda, no cuenta;
   cuando se vuelve a resolver, todas cuentan 20 s desde ahí (antes, como ya habían pasado más de 15 s, quedaba abierto en las demás pantallas).
5. **Minimizado** sigue esperando (no se cierra); la tira de abajo de un duelo terminado ajeno también quedó en 20 s.
6. **Sin tope**: si nadie toca nada, el cuadro de quien puede usar algo queda abierto hasta que lo cierre, lo use, o deje de tener con qué (sin SP, otro duelo
   pasó a ser el último terminado): ahí arranca su cuenta de 20 s.
Abierto: si molesta que espere aunque la persona no piense usar nada (por ejemplo, Enyetar siempre disponible con mucho SP), se puede poner un tope (por
ejemplo 60 s) o que espere solo si el duelo es contra un rival al alcance (ya lo es: la fila solo ofrece Enyetar si el enemigo está a tu alcance y a la vista).

**✅ Decidido (dueño, 2026-11-28): un tope de 90 segundos** («efectivamente, ponele un tope de 90 segundos»): el cuadro de quien puede usar algo espera, pero a los 90 s se cierra solo igual. **Aplicado** (2026-11-28, `comun/duelo.js`, `ESPERA_TOPE_MS`): cuenta desde que el duelo terminó o se volvió a resolver (en pausa por la yeta no
cuenta), también minimizado; el cartel lleva la cuenta («· se cierra en 45 s»).

### P384 — ⏳ El contador de las formas puestas a mano y el lugar del relojito (2026-11-28, Claude, al hacer «Ponerle un contador de turnos a las formas colocadas a mano»)

El dueño pidió «poder programarle contador a las formas colocadas manualmente» y, del relojito, «si está en el centro va a haber muchos casos en los
que el contador lo tape un token… quizás en algún vértice en el perímetro de la zona». Lo que se eligió (el dueño puede cambiar cualquiera):
1. **Dónde se cambia**: al seleccionar lo que uno puso, el cartel de arriba suma **«⏳ Duración»** (o «⏳ 3 · cambiar» si ya tiene) al lado de
   «🔍 Ver detalle»; abre el ⚙ con el campo «⏳ Cuántos turnos dura (desde ahora)» listo para escribir, un botón **Sin límite** y una frase que dice qué
   va a pasar. Se ve en vivo en el mapa y se guarda con Guardar. **Quién**: quien lo puso y el GM (lo mismo que para moverlo o editarlo). No en la
   Colisión del mapa ni en un arma tirada en el piso.
2. **La cuenta**: N turnos **desde ahora**, la misma que al colocarla (baja uno cada vez que se pasa de ronda; si quien la puso está en el orden de
   turnos, con sus turnos). «Sin límite» le saca el reloj. Vale también para zonas, trampas, nubes y fuegos que uno puso (no solo las formas).
3. **Dónde va el reloj**: sobre un **vértice** de la zona (donde se juntan tres casillas). Primero uno del **borde** que no toque ninguna casilla con
   token; si no hay, uno libre de adentro; si todos tocan un token, el que toque menos. Entre esos, **el de más arriba** (y a la derecha). La ficha de la
   trampa, el 🌀 del portal y el número del fuego cuentan como un token. El Acelerador sigue con el reloj debajo de su círculo.
4. **Estable**: si el vértice de antes sigue libre, se queda ahí aunque se muevan los tokens; se muda solo si lo tapan.
5. **Reglas de Firestore**: no cambian (el dueño y el GM ya podían cambiar `turnos` y `venceMant`).

### P385 ✅ — ⏳ El relojito por los turnos de quien la puso: los casos de borde (2026-11-28, Claude, al hacer «El relojito cuenta por turnos de quien la puso, sin cero, y se configura tocándolo»)

Lo pedido por el dueño: N turnos = N rondas completas; el número baja al **empezar el turno de quien la puso** y, cuando le tocaría llegar a 0, se va
(sin «⏳ 0»); sin orden de turnos (o si quien la puso no está en el orden), baja al pasar de ronda; el GM elige «al empezar cada ronda» o «al empezar el
turno de» un token; un jugador, siempre sus turnos; se configura desde el ⚙ o tocando el reloj; sin contador, «⏳ –» solo para el GM y quien la puso.
Lo que eligió Claude (lo recomendado; el dueño puede cambiar cualquiera):
1. **Quien la puso cae** (0 de vida, o un creep derrotado): pasa a contar por ronda con lo que le quedaba (antes, una trampa de alguien caído no se iba
   nunca; una zona de habilidad se iba por la ronda).
2. **Ya no hay «ronda de respaldo»**: una zona de habilidad, un portal o el Acelerador de alguien que está en el orden se van solo con sus turnos.
3. **Cambia de modo a mitad de camino**: cada vez que baja (por turno o por ronda) se guardan los dos números al día, así si empieza el combate o el GM
   cambia el modo, sigue con lo que le quedaba.
4. **Una zona que pega en el Mantenimiento** y llega a 0 justo al empezar el turno de quien la puso (primero en la ronda): espera a que se resuelva ese
   efecto de la ronda y se va (como antes). **Una de «al empezar su turno»** (el Muro de fuego) en combate se va en el acto: ya no se queda hasta 2
   minutos esperando un efecto del Mantenimiento que no tiene (antes le podía pegar de más al primero de la ronda). Quien la puso, si está adentro de su
   propio Muro, no recibe el golpe del turno en que se va (como antes).
5. **«⏳ –»** va en todo lo que no tiene contador **menos lo sólido** (paredes, rocas, columnas: casi siempre quedan para siempre), la Colisión y un arma
   en el piso; a lo sólido se le pone desde «⏳ Duración» o el ⚙. Es tenue y punteado, para que no se confunda con un contador.
6. **El GM, al elegir «al empezar el turno de»**: la lista son los personajes, invocaciones y creeps del mapa; si el que contaba ya no está en el mapa,
   aparece como «quien la puso (no está en este mapa)». El asistente de zonas del GM cuenta por ronda (no pregunta).
7. **Un jugador sin personaje en el mapa** (o el GM que maneja uno con 🎮): su forma cuenta por ronda.
8. **«Ver detalle»** nombra a quien cuenta el reloj solo si esa pantalla lo ve (un creep oculto: «quien cuenta el reloj»).
9. **Reglas de Firestore**: hacen falta dos campos nuevos, `relojModo` y `relojDe` (hay que pegarlas). Mientras no estén, lo demás anda igual: la forma se
   guarda y avisa «Se guardó, pero el relojito va a contar por ronda hasta que se publiquen las reglas nuevas».

**✅ Decidido (dueño, 2026-11-28): «sobre los detalles, sí»** (quedan como están).

### P386 ✅ — ❤ La vida por encima del máximo cuando el máximo baja (2026-11-28, Claude, al hacer «La barra de vida del token no coincidía con la de la ficha»)
Si Larry tiene 35 de vida con un estado que le da +10 de vida máxima (35/35) y ese estado se va, queda en **35/25**: la vida no se recorta (ahora se ve
igual en la ficha y en el token). Después, «−3» escrito a mano (en la ficha o en «2 · HP directo» del token) lo deja en **25**, no en 32: el valor
nuevo se topa con el máximo. «1 · Recibe daño» sí resta desde 35. Con la Con pasa distinto: la ficha recorta la vida al bajar la Con, y las
invocaciones y los creeps también recortan.
Opciones: (a) dejarlo así (la vida de más queda hasta que baja, como la Vida extra de P355); (b) recortar la vida al nuevo máximo cuando se va un
estado o una pieza que lo subía (como la Con); (c) que lo que pasa del máximo se convierta en Vida extra.
**Lo que eligió Claude (lo recomendado, no se cambió nada): (a)**, por coherencia con P355 y porque ahora se ve igual en todos lados. El dueño puede
elegir (b) o (c).

**✅ Decidido (dueño, 2026-11-29): la B** — cuando se va un estado que subía la vida máxima, la vida baja en la misma cantidad que subió el máximo (35/35 → 25/25), sin bajar de 1 por eso. **Aplicado el 2026-11-29** (también sube al llegar; lo elegido, en P404).


### P387 ✅ — ☠ Al caer se van los estados: lo que quedó elegido (2026-11-28, Claude, al hacer «☠ Que al morir se borren los estados alterados»)
Desde hoy, cuando alguien queda en 0 de vida (un personaje, una invocación o un creep) se le van los estados en ese momento, buenos y malos, con el
mismo criterio que al volver de la muerte (queda lo del equipo, lo de las pasivas, la Llama de Fénix sin usar, Vuela, Armadura rota, Desarmado, la
Bronca y los Toques de carga; el Pacto y el Ankh del cinturón no son estados, así que no se tocan). Sale un aviso al jugador y una línea en la Mesa
(«💀 X cayó: se le fueron N estados (…)»). Quedaron elegidas estas cosas, todas cambiables:
1. **Caer = morir**: se aplica al caer (vida 0, inconsciente), no recién cuando se le acaban los turnos para morir (lo mismo que se decidió en P270).
   Cuando muere del todo ya no le queda nada para sacar.
2. **Un personaje los pierde en el golpe mismo**, en la pantalla de quien aplica el daño. Antes había que esperar a que su jugador (o el GM con 🎮 el
   control) estuviera conectado: si no lo estaba, el caído seguía con los estados.
3. **Una invocación en 0 también los pierde** (antes no). Si después la reinvocan o la reviven, vuelve limpia y la próxima caída los vuelve a sacar.
4. **El Sigilo se va al caer**: el caído queda a la vista.
5. **El Silencio del Tótem de silencio**: si el caído sigue adentro del aura, el tótem se lo vuelve a poner (es «mientras esté en el aura»). ¿Está bien
   o un caído no debería recibirlo?
6. **El aviso al centro** («Caíste: se te fueron los estados») le sale al jugador dueño de un personaje o de una invocación. De un creep, el GM ve un
   cartelito abajo y la línea va a la Mesa solo si los jugadores lo conocen (como antes). Con «¿Con qué volvés?» abierto, el aviso queda detrás y se ve
   al elegir.
7. **El ícono de la Mesa** sigue siendo 💀 (el mismo que ya se usaba para esta línea).

**✅ Decidido (dueño, 2026-11-28), punto 5:** «a un caído no lo afectan las áreas, las zonas, nada» (tampoco el Tótem de silencio). Lo demás queda como se eligió. Va a la cola.

### P388 ✅ ✅ (elegido por Claude, cambiable) — ☠ A un caído no lo afecta nada: lo que quedó elegido (2026-11-28, Claude, al hacer «☠ A un caído no lo afecta nada»)
Desde hoy, quien está en 0 de vida (un personaje, una invocación o un creep: caído, inconsciente o muerto) queda afuera de las ondas, conos, líneas, áreas,
el Meteoro, la Tormenta, el Barrido / Remolino, el Salto aplastante y los golpes que pasan de uno a otro (el rayo, el perforante); de las zonas y nubes (al
entrar, al empezar el turno y al pasar de ronda); de las trampas (no las dispara aunque lo arrastren encima, y si otro la dispara no lo alcanza) y de las
auras (el Silencio del Tótem de silencio, los estandartes, la Calavera y lo que se da «a los aliados al lado»: el Mate, la Campana, el Orbe del custodio,
el Muro de escudos). Es un solo criterio para todo el mapa. Quedaron elegidas estas cosas:
1. **Al volver a la vida cuenta como uno más desde el próximo chequeo normal**, sin que nada se le dispare al instante por haber vuelto (**cambiado el 2026-11-29, P401: las zonas sí se le disparan al volver, como si entrara**): una zona le pega
   al pasar de ronda (o al empezar su turno); lo que se mira todo el tiempo (el aura del tótem, el estandarte) le llega en uno o dos segundos. Si vuelve
   Titilando (invulnerable), el tótem le avisa que el Silencio no le entra y se lo pone cuando se le va el Titilando.
2. **Lo que lo cura o lo revive no cambia** (Revive, ✚ Revivir, Ankh, Llama, Pacto, curas dirigidas). Hoy ninguna habilidad de área revive; las áreas y
   zonas que curan ya no le llegaban a un caído (una cura no levanta a un caído, 2026-10-06), así que tampoco cambian.
3. **Si cae en medio de un área** (por ejemplo, por un ataque de oportunidad mientras la cascada va por otro), cuando le llega su turno en la cascada se lo
   saltea: no se le abre el duelo.
4. **Un portal sí lo lleva** si lo arrastran a uno (es un cuerpo que se traslada; las trampas no).

**✅ Decidido (dueño, 2026-11-28), distinto de lo elegido:** «si alguien revive en una zona, es como si entrara a esa zona. Así que cualquier zona que se triggerea al entrar, también se triggerea cuando alguien revive en esa zona». Va a la cola.

### P389 ✅ — ⟳ Las rondas que se perdió un personaje: ¿se le aplican todas juntas cuando vuelve? (2026-11-28, Claude, al investigar «Blanco J1 contó 5 turnos para morir de golpe»)
**Cómo anda hoy.** Cada ⟳ Pasar de ronda sube el número de la partida (`mapa/mantenimiento`). Cada personaje guarda hasta qué número se le aplicó
(`fichas/<id>/partes/mantenimiento`), y el pase lo hace **solo una pantalla de quien lo maneja** (su jugador, o el GM con 🎮 el control): el mapa
(`mantenimientoPersonajes`) o la ficha abierta. Si el jugador no está conectado, a su personaje no le pasa nada esas rondas: el veneno no baja, la
regeneración no cura, el SP no vuelve y los turnos para morir de un caído no corren. Cuando vuelve, se le aplican **todas las rondas que faltaban,
juntas** (hasta 10; `FichaMantenimiento.reclamar`): con la ficha, apenas la abre; con el mapa, recién en la próxima pasada de ronda (al abrir el mapa
no se pone al día). Probado con clics en «Claude · pruebas 2»: Blanco J1 caído, su jugador desconectado, el GM pasa 3 rondas → nada; el jugador abre
el mapa → nada; el GM pasa una más → le corren 4 juntas (5 → 1 turno para morir, cuatro reportes en la Mesa al mismo tiempo). Con 5 rondas de atraso
un caído muere de golpe sin que nadie alcance a revivirlo. (Lo que pasó hoy en la prueba fue otra cosa, del entorno: ver la cola, «⟳ Blanco J1 contó
5 turnos para morir de golpe».)
**La pregunta.** ¿Está bien que un personaje cuyo jugador no está «congele» su tiempo y lo recupere de golpe al volver?
- **A (recomendada) — que el tiempo corra igual, a su hora:** si el dueño no tiene ninguna pantalla abierta, el mapa del GM le aplica la ronda a ese
  personaje en el momento (como ya hace con 🎮 el control). Los turnos para morir, el veneno y la regeneración pasan cuando pasan, todos los ven a
  tiempo y se puede revivir al caído antes de que sea tarde. Hace falta saber si el jugador está conectado (o que lo haga siempre el GM y la pantalla
  del jugador no repita: la transacción ya lo impide).
- **B — como hoy, pero avisando:** al ponerse al día, un solo aviso «⏳ X se puso al día: pasaron N rondas» (en la Mesa y al jugador) en vez de N
  reportes sueltos, y que el mapa se ponga al día también al abrirse (como la ficha).
- **C — no recuperar las rondas perdidas:** al volver arranca desde la ronda actual, como una ficha nueva (el tiempo que no estuvo no le cuenta: un
  caído no muere mientras su jugador no está, ni se cura el veneno).

**✅ Decidido (dueño, 2026-11-28): la A** (si el jugador no está, el mapa del GM le aplica la ronda en el momento). **Aplicada el mismo día** (`vtt-hexgrid/js/140-mant-ausentes.js`; los detalles, en P390).

### P390 — ⟳ El GM le pasa la ronda al que no está: los detalles (2026-11-28, Claude, al hacer la A de P389)
Se hizo la A de P389: si nadie del jugador reclama el Mantenimiento de su personaje unos segundos después de pasar de ronda, lo reclama la pantalla
del GM (con la misma transacción, así nunca se aplica dos veces) y le aplica la ronda. Quedaron estas decisiones chicas, tomadas con lo recomendado:
1. **Cuánto espera el GM antes de cubrirlo: 6 segundos** (`FichaMantenimiento.AUSENTE_ESPERA_MS`). Más corto, le «roba» la ronda a un jugador que
   está pero tiene la pantalla lenta (no pasa nada grave: se aplica igual, una vez, solo que el reporte sale marcado «lo pasó el GM»); más largo,
   la ronda tarda más en verse. Con la lectura de la ficha, se ve a los ~10–20 s de tocar ⟳.
2. **La marca en la Mesa:** el reporte sale igual que siempre, con el título «Turno N · ⟳ lo pasó el GM». Si se prefiere que no se note nada, se saca.
3. **💤 Un personaje inactivo («no vino», el ✓/💤 del GM):** el GM no le aplica la ronda; solo le pone el número al día, así su tiempo no corre
   mientras no juega y, cuando vuelve, tampoco le corren las rondas juntas. Alternativa: tratarlo como a cualquiera (le corre el veneno, etc.).
4. **Con el orden de turnos:** el inicio del turno de un personaje cuyo jugador no estaba en la última ronda se aplica solo a los 6 s si nadie tocó
   «✔ Aplicar» (antes esperaba al «▶ Aplicar por él» del GM o al final de su turno). Si el jugador aparece a mitad del combate, el GM lo sabe recién
   en la ronda siguiente: hasta entonces, su inicio de turno se aplica solo a los 6 s (igual le sale el cartel para aplicarlo antes).
5. **Si el GM no tiene el mapa abierto**, nadie cubre a nadie (como antes: al volver, le corren juntas).

### P391 ✅ — 👁 Con el ojo solo para mirar: ¿se puede atacar a un escondido con un clic a ciegas en su casilla? (2026-11-28, Claude, al hacer P322)

Haciendo que «👁 Revelar lo oculto» no cambie nada del juego (P322) se vio, probando con clics **antes** del cambio, que **sin el ojo** el GM podía
atacar a un personaje en Sigilo con un clic en su casilla, aunque no lo viera (por ejemplo, en el «?» de su última posición vista): el ataque salía como
uno común. Con el ojo prendido era lo mismo, pero ahí lo veía. Lo mismo para un jugador con un creep en sigilo. A uno **adentro de una nube** no se lo
podía elegir sin el ojo, pero con el ojo sí.
1. ¿Un escondido (en Sigilo, invisible o adentro de una nube, sin estar delatado) se puede elegir de objetivo con un clic en su casilla?
   **Aplicado lo recomendado:** no, con el ojo prendido o apagado: el clic dice «Ahí no hay otro token» (lo mismo que una casilla vacía, así no se
   delata) y no brilla como objetivo. Se lo alcanza con un área (su duelo aparte), al descubrirlo (Percepción, una luz, cuando se delata) o a mano.
   Lo propio y lo que maneja cada pantalla (el GM sus creeps, el jugador su personaje y sus invocaciones) se sigue eligiendo siempre.
   **Alternativa:** volver a dejar el clic a ciegas (con el ojo y sin el ojo, igual).
2. Los misiles repartidos siguen la misma regla. El **Barrido / Remolino** sigue pegándole al escondido que está al lado (con o sin el ojo, como
   antes: no pasa por el duelo aparte). ¿Tendría que ir aparte como un área? **Recomendación:** sí, más adelante (queda en la cola si se decide).

**✅ Decidido (dueño, 2026-11-29):** «está bien que a un personaje escondido no se lo pueda atacar» (queda como se aplicó). **Barrido / Remolino:** «está bien que le peguen, e inclusive si le pegan se revela. Si esquiva no se revela». Además: «un personaje escondido que se aleja de un rival no debe ofrecer ataque de oportunidad». Lo segundo y lo tercero, a la cola.

### P392 — 🕊️ «Personaje (usuario)» en los mensajes: el principal, el GM con personajes y lo que queda guardado (2026-11-29, Claude, al hacer la cola «Personaje (usuario)»)

Los mensajes ahora nombran a cada uno como «Larry (ElSaulo)» (el personaje y, entre paréntesis, el usuario), el GM como «GM (usuario)» y a quien no
tiene personaje con el usuario solo; la misma regla en la conversación, la lista de conversaciones, el aviso flotante, la Mesa, la Crónica y las
sugerencias de `/m` (`Mensajes.rotulo`). Quedaron tres cosas decididas con lo recomendado:
1. **Con más de un personaje, ¿cuál es el principal?** **Aplicado lo recomendado:** el primero de la lista de fichas de esa persona (el criterio más
   simple que ya había: el orden en que las sugerencias de `/m` mostraban los personajes). Los demás se ven debajo del nombre, en la lista de
   conversaciones y en la ventana de mandar («🎭 …»). **Alternativa:** el del token que tiene en el mapa abierto (lo que usa la cabecera del mapa),
   que cambia según el mapa. Queda para cuando se revisen juntas las gestiones de quien tiene más de un personaje.
2. **El GM que tiene fichas a su nombre** (personajes sin pasar a un jugador, como Larry en el clon antes de pasárselo al Jugador 3): **aplicado lo
   recomendado:** «GM (usuario)» igual, como pidió el dueño. Si se lo busca en `/m` por el nombre de una de sus fichas, la sugerencia muestra al
   costado ese personaje («🎭 Larry»), para que se entienda por qué salió. **Alternativa:** «Larry (usuario)» cuando el GM tiene personaje.
3. **El nombre se arma al mostrarlo**, con los personajes de ahora (no se guarda en el mensaje): si alguien cambia el nombre de su personaje, los
   mensajes viejos lo muestran con el nombre nuevo. Si la persona ya no está en la partida, se ve el nombre de usuario que quedó guardado.

### P393 — 📺 La tele del teletransporte: qué se aparta, cuándo se mueve la cámara y la tele sin esperas (2026-11-29, Claude, al hacer la cola «El cartel de la trampa tapa la tele del Portal cósmico»)

Mientras dura la tele, cada pantalla que ve al token aparta lo que tapa y la cámara enfoca la salida y la llegada; al terminar vuelve todo
(`vtt-hexgrid/js/141-tele-foco.js`). Además la tele del Portal cósmico ya no espera los avisos entre pantallas. Quedaron decididas con lo recomendado:
1. **Qué se aparta:** el cuadro del duelo (se repliega a su token, como en el Intercambio arcano), el cartel de la trampa y cualquier aviso al centro,
   los carteles chicos (zonas, dodge roll…), la Botonera o las Acciones, la ficha lite, el menú del token y una pregunta abierta: se desvanecen un
   momento y vuelven. **No se apartan** el orden de turnos, la Mesa ni las tarjetitas de la Crónica (quedan en los bordes y no tapan la tele).
   **Alternativa:** apartar también esos.
2. **La cámara:** se centra entre la salida y la llegada, con el mismo zoom si entran (si no, se aleja lo justo; nunca se acerca). Si ya se veían bien
   (le faltan menos de 30 píxeles), no se mueve. No se mueve si el usuario está arrastrando algo, moviendo el mapa o eligiendo una casilla. Si el
   usuario la mueve mientras tanto, al terminar se queda donde él la dejó; si no, vuelve adonde estaba. **Alternativa:** no mover la cámara si los dos
   puntos ya se ven (aunque no estén centrados).
3. **Con «reducir movimiento»** no hay tele (el token salta), así que tampoco se aparta nada ni se mueve la cámara.
4. **Sin esperas:** quien elige el destino publica la tele en el acto y el token se mueve en paralelo con la anotación del paso (mover dos veces a la
   misma casilla no cambia nada). Cuando lo tiene que mover otra pantalla (un jugador manda a un creep), el destino se deja con una escritura simple
   en vez de una transacción: si el mismo jugador eligiera a la vez desde dos pestañas, gana la última. Y si la pantalla que mueve al token no está
   (por ejemplo, el GM cerró el mapa), la tele se apaga en la salida y, a los 8 s, el token vuelve a verse donde estaba hasta que alguien lo mueva
   (antes no pasaba nada hasta que volvía). **Alternativa:** volver a la transacción (más lento: la tele arrancaba 4 a 5 s después).

### P394 ✅ — 🥷 El Barrido / Remolino contra un escondido: ¿su golpe va en un duelo aparte, como en las áreas? (2026-11-29, Claude, al hacer la cola «Barrido / Remolino contra un escondido»)

El dueño ya había dicho (P391): «está bien que le peguen, e inclusive si le pegan se revela. Si esquiva no se revela». Revisándolo se vio que desde el
commit de P391 el giro ni le pegaba: el escondido brillaba y se contaba entre «los que tenés al lado» (lo delataba), la línea de la Mesa lo nombraba y
después su golpe se salteaba con «Ahí no hay otro token». La duda era si su golpe tenía que ir aparte, como el duelo de un escondido en un área (si es
un duelo común, quien ataca ve el cuadro y se entera de que está ahí aunque lo esquive).
**✅ Decidido (dueño, 2026-11-29): «la respuesta a esto es sí»** — va aparte. Cómo quedó:
1. El escondido (en Sigilo o invisible, mirado sin el 👁 del GM; lo que maneja esa pantalla no cuenta) **no brilla, no se cuenta, no se elige
   primero ni se nombra** en la línea del giro. Recibe su golpe en un **duelo aparte** que solo ve quien lo maneja (y quien lo esté viendo), y que no
   frena la cascada. Es un ataque con el arma de verdad: Evasión o Parry, Bloqueo, crítico, los efectos del arma. Se lanza recién cuando se creó el
   duelo del primero (así lo cobrado por la habilidad va con ese) y sin los dados del Aguante.
2. **Lo de quien ataca lo tira su pantalla sola, sin mostrarlo** (el PdG, la Fuerza del golpe, los d20 del crítico, el daño): es una excepción a «las
   tiradas las hace el involucrado», la misma que ya tiene el área contra un escondido (ahí la tirada de quien la lanza se hace de antemano). El daño
   sale en la Mesa marcado para el bando del escondido. Si la pantalla de quien ataca no está, quien maneja al escondido lo puede tirar a mano (✋) y,
   si nadie contesta en 40 s, la pantalla del GM lo hace sola (como en el área). Los efectos del arma los tira quien maneja al escondido.
3. **Si el golpe le entra (pegó entero o a medias), se revela**: sale del Sigilo (línea en la Mesa «… recibió el golpe de Barrido y salió del
   sigilo»); un invisible queda delatado hasta que se mueva o pase la ronda. **Si esquiva o lo para, sigue escondido** y nadie del otro bando se entera.
   El que lo revela es la pantalla de quien lo maneja; si a los 6 s sigue escondido (su jugador no está), la del GM.
4. Adentro de una nube no hace falta nada: pegado a un rival, la nube no lo tapa (ya se lo veía).
5. **Si no hay nadie a la vista al lado**, no hay giro («no hay ningún rival al lado», como siempre) y el escondido no recibe nada. **(Cambiado el 2026-11-29, ver el agregado de abajo y P402: ahora pregunta si gira igual.)** **Alternativa:**
   dejar girar igual contra el aire para pegarle al escondido (quien ataca pagaría la habilidad sin saber si le pegó a alguien).
6. Si el escondido gana el Parry y contraataca, el contraataque es un ataque suyo: sale del Sigilo como siempre (atacar saca del sigilo).
Además (dueño, el mismo día): en **todo duelo aparte de un escondido** (áreas, ondas, conos, líneas y este), la pantalla de quien lo maneja muestra
arriba del cuadro «🥷 Este duelo lo ves solo vos: <rival> no sabe dónde estás. Tirá tu Evasión para esquivar.» (o «Tirá Res.Esp para resistir»,
«Elegí cómo defenderte (Evasión o Parry) y tirá», y en el Barrido «Si el golpe te entra, te revelás…»; a un creep escondido, el GM lo lee en
tercera persona). No lo ve nadie más. Y ese duelo se le abre aunque esté mirando otro (antes quedaba en un botón).

**Agregado (dueño, 2026-11-29):** «sí, quiero que se pueda hacer contra el aire. De última, que aparezca una notificación: "No tenés ningún rival visible adyacente. ¿Querés ejecutarlo igual?" Sí / No». A la cola.

### P395 ✅ — 🥷 El ataque de oportunidad contra un escondido: ¿y si ese rival sí lo ve? (2026-11-29, Claude, al hacer la cola «Un escondido que se aleja de un rival no le ofrece ataque de oportunidad»)

El dueño: «un personaje escondido que se aleja de un rival no debe ofrecer ataque de oportunidad». **Cómo estaba:** con Sigilo ya no se ofrecía
(probado con clics con el código de antes: igual que ahora), pero la regla era «en Sigilo, a nadie», sin mirar si ese rival lo veía, y no contaba la
invisibilidad. **Cómo quedó (lo recomendado, aplicado):** se mira **rival por rival**, con el mismo criterio de «escondido» que no deja elegirlo de
objetivo, pero desde el bando de ESE rival (`escondidoParaBando`, js/03; la cuenta, `NoVisto.escondidoParaRival`):
1. **En Sigilo**: escondido, salvo que **alguien del bando del rival lo revele** (Ve lo oculto con su casilla a la vista, o una luz que revela) — ahí
   ese rival **sí** tiene su ataque de oportunidad, como cualquiera. Lo mismo si está **delatado** (atacó desde ahí y no se movió).
2. **Invisible**: escondido (Ve lo oculto no lo saca, como al dibujarlo). Hoy nada publica la invisibilidad de un personaje.
3. **Adentro de una nube**: lo tapa solo si nadie del bando del rival está pegado; como el rival del que se aleja está pegado, **lo ve** (regla de la
   nube: adentro se ve a 1 casilla) y la oportunidad **sí** se ofrece. **Alternativa:** que la nube también lo esconda del rival pegado (habría que
   cambiar la regla de la nube, también para elegir objetivo).
4. A quien no lo ve no se le ofrece ni se le avisa nada: ni el cartel, ni el aviso «no hay ataque de oportunidad (sin No2)», ni la oportunidad negada
   (💨), ni la Vigilancia. A otro rival que sí lo ve, todo como siempre.
5. Vale igual para personajes, invocaciones y creeps. **El ojo del GM no cuenta** (solo mira).

**✅ Decidido (dueño, 2026-11-29): «está bien como está».**

### P396 ✅ — ☁ Una acción hostil desde adentro de una nube: ¿delata y se ve la animación? (2026-11-29, Claude, al investigar la cola «¿El GM no vio la animación de Drenar vida de alguien escondido detrás de una nube?»)

El dueño (sesión real): Larry, tapado para el GM por una nube, usó Drenar vida contra un creep; el jugador vio la animación de sangre y el GM no.
«Si alguien hace una acción hostil directa detrás de la niebla de guerra, por ejemplo tirar una flecha o un hechizo de daño, su ubicación se revela.
Con la nube debería pasar lo mismo, y más allá de si no se revelara su ubicación… por lo menos la animación de esa acción yo la tendría que haber visto.»

**Qué pasa hoy (reproducido con clics en «Prueba · General», GM, Jugador 1 y Jugador 2):**
- **No es un error de la animación:** la de Drenar vida (la de la Transfusión, js/92) les llega a todas las pantallas, y cada una la dibuja solo si ve
  a los dos tokens (no delatar dónde está alguien). A la vista la ven el GM, el que la usó y un tercero. Las demás animaciones de habilidades (ondas,
  Lanza arcana, gancho, tele) siguen la misma regla.
- **Adentro de una nube** (la niebla de una varita o la Bomba de humo): el GM no ve al personaje (salvo con un creep pegado: adentro se ve a 1, P395),
  así que no ve el chorro de sangre. Sí le llegan el cuadro del duelo, la tarjeta de la Crónica («Blanco J1 le saca vida a Warrior · Hachero») y las
  líneas de la Mesa con el nombre: sabe quién y a quién, no dónde. Los jugadores, que ven a su compañero adentro, la ven entera.
- **La marca de «se delató» no alcanza adentro de una nube:** al atacar a un creep, el personaje queda «delatado» (js/82: se lo ve en su casilla hasta
  que se mueva o pase la ronda), pero la cuenta de si se lo ve (`tokenVisiblePorNiebla`, js/03) mira primero la nube y recién después la marca. Lo
  mismo al revés: un creep adentro de una nube que le dispara a un jugador queda delatado y los jugadores igual no lo ven (probado).
- **En Sigilo:** atacar saca del Sigilo (js/109), así que el GM lo ve y ve la animación entera.
- **Niebla de guerra:** un creep que ataca desde la niebla queda delatado y los jugadores lo ven al toque (probado con una flecha del Tirador). Al GM la
  niebla de guerra nunca le tapa a los personajes.

**Opciones:**
- **A (recomendada) — como la niebla de guerra:** una acción hostil directa desde adentro de una nube (atacar, una habilidad o un hechizo contra un
  rival, dejar una zona) delata: se lo ve en esa casilla, adentro de la nube, hasta que se mueva o pase la ronda, y se ve la animación entera. Mientras
  está delatado también se lo puede elegir de objetivo. Vale para personajes, invocaciones y creeps. Es coherente con la niebla de guerra y el Sigilo,
  y el cambio es chico (la marca de delatado pasa a mirarse antes que la nube).
- **B — la nube sigue escondiendo dónde está, pero la animación se ve:** el chorro sale de la nube (de su centro o de su borde más cercano al blanco)
  sin marcar la casilla exacta. Se ve que alguien atacó desde la nube, no dónde está adentro.
- **C — dejarlo como está:** la nube tapa todo; el GM se entera por el cuadro del duelo, la Crónica y la Mesa.

**✅ Decidido (dueño, 2026-11-29): la A** (como en la niebla de guerra: atacar desde una nube te delata).

### P397 — ☁ El delatado adentro de una nube: ¿se lo destaca más? (2026-11-29, Claude, al hacer la P396 la A)

Ahora quien ataca desde adentro de una nube queda a la vista en su casilla (como en la niebla de guerra), pero se dibuja **debajo del gris de la
nube**, como cuando un rival está pegado (P395: adentro se ve a 1): se lo ve, algo velado. Al delatarse aparecen 4,5 s los círculos que laten.
**Opciones:**
- **A (recomendada, aplicada) — así:** se lo ve velado por la nube, con los círculos al aparecer. Es lo mismo que pasa adentro de la nube a 1 casilla.
- **B — con un brillo fijo mientras dura** (como el Marcado adentro de una nube), para que no se pierda en el gris.
- **C — dibujarlo encima de la nube**, nítido, mientras está delatado.

Elegida la A para avanzar; se cambia si el dueño prefiere otra.

### P398 — ☁ El estado «En la nube»: detalles (2026-11-29, Claude, al hacer la cola «Estado En la nube»)

El estado aparece mientras el token está parado en una nube que oculta (la niebla de una varita, la Bomba de humo) y se va solo al salir, como
las auras. Detalles que se decidieron para avanzar (todos con la opción recomendada; se cambian si el dueño prefiere otra):
1. **Quién lo ve:** su bando y el GM (un personaje o invocación: todos los jugadores y el GM; un creep: solo el GM). El rival nunca, aunque esté
   pegado y vea el token. **Elegida.**
2. **Atacó desde la nube (delatado):** sigue el estado, en gris, con «Atacaste desde la nube: los rivales te ven hasta que te muevas o pase la
   ronda». **Marcado:** en gris, «Estás Marcado: la nube no te oculta». (Alternativa: que desaparezca mientras no oculta.) **Elegida la primera.**
3. **Un rival pegado:** el detalle (◎) suma «Ahora tenés un rival pegado: ese te ve»; el globo del iconito no cambia. **Elegida.**
4. **Caído:** se sigue mostrando (no se guarda, así que «al caer» no hay nada que sacar). **Elegida.**
5. **Dónde se ve:** el iconito ☁️ alrededor del token (con su globo), ◎ Estados alterados y la ficha lite, como las auras; la ficha completa no
   muestra los estados de un área. **Elegida.**
6. **El ícono:** ☁️ (no el 🕶 del Sigilo), en la familia «Marcas» junto al Sigilo cuando se agrupan. **Elegida.**


### P399 — 💬 La ayuda de comandos de la caja de la Mesa: detalles (2026-11-29, Claude, al hacer la cola «Ayuda de comandos al tocar la caja de texto de la Mesa»)

Al tocar la caja de la Mesa (vacía) se abre hacia arriba un cuadrito con lo que se puede escribir. Detalles que se decidieron para avanzar (todos con
la opción recomendada; se cambian si el dueño prefiere otra):
1. **Qué muestra:** solo lo que existe de verdad: 🎲 `2d6+3` y otros ejemplos de dados (`1d20`, `3d8-2`, `1d6+1d4`), 🕊️ `/m Nombre texto`,
   📣 `/m Todos texto` y ↩ `/r texto`. No hay más comandos. **Elegida.**
2. **Al tocar un ejemplo:** la caja queda con el comienzo (`/m `, `/m Todos `, `/r `, `2d6`…) y el cursor al final; no se tira ni se manda solo
   (hay que apretar Enter o «Tirar»). Con `/m ` sale el autocompletado de nombres de siempre. **Elegida.**
3. **Mientras se escribe:** con «/», «/m» o «/r» se queda mostrando solo esos comandos; con cualquier otra cosa (una fórmula, un texto, «/m » con
   espacio) se cierra. Vuelve a abrirse si se borra todo, o al salir y volver a tocar la caja. **Elegida.**
4. **Teclado:** ↑↓ marcan un ejemplo y Enter o Tab lo eligen; Esc cierra. (Alternativa: sin teclado, solo con el mouse.) **Elegida la primera.**
5. **Siempre:** se abre cada vez que se toca la caja vacía, sin «no mostrar más». (Alternativa: un «no mostrar más» por navegador.) **Elegida.**

### P400 — 💬 Texto común en la caja de la Mesa = mensaje a todos: detalles (2026-11-29, Claude, al hacer la cola «Texto común en la caja de la Mesa = mensaje a todos»)

Lo escrito en la caja de la Mesa sin comando sale como 📣 mensaje a todo el grupo (el mismo de la paloma); una tirada válida se sigue tirando y tiene
prioridad. Detalles que se decidieron para avanzar (todos con la opción recomendada; se cambian si el dueño prefiere otra):
1. **Si alguien escribe `/m Todos hola` (o `/m Todo el grupo`):** no se manda nada; sale el aviso «Para escribirle a todos, escribí el mensaje directo,
   sin /m» y en la caja queda escrito solo «hola», listo para mandarlo con Enter. (Alternativa: tratarlo como un nombre que no existe, «¿A quién?».)
   **Elegida la primera**, es más clara.
2. **Un texto que empieza con «/» pero no es `/m` ni `/r`** (por ejemplo `/x algo` o `/mGM hola`, sin espacio): no se manda a todos (casi siempre es un
   comando mal escrito y un secreto saldría público); avisa «Ese comando no existe…» y lo deja escrito para corregirlo. **Elegida.**
3. **Un número solo** («5») cuenta como tirada (la de siempre: suma 5), porque la tirada tiene prioridad. **Elegida.**
4. **Enter con la caja vacía:** no hace nada (antes decía «Fórmula no válida»). **Elegida.**
5. **El texto gris de la caja vacía:** «Mensaje a todos o 2d6+3» (corto, para que entre entero en la caja del mapa); lo demás está en la ayuda que se
   abre al tocarla. **Elegida.**

### P401 — ☥ Revivir dentro de una zona cuenta como entrar; Titilando: detalles (2026-11-29, Claude, al hacer la cola «☥ Revivir dentro de una zona cuenta como entrar»)

Cuando alguien vuelve a la vida (cualquier forma: Ankh, Llama de Fénix, Pacto, ✚ Revivir, el Revive, la vida subida a mano) parado adentro de una zona,
la zona se le dispara como si hubiera entrado desde afuera, una vez. Como vuelve Titilando (invulnerable), lo malo no le hace nada y le sale el cartel
«INVULNERABLE»; lo bueno sí le entra. Esto cambia el punto 1 de la P388 («sin que nada se le dispare al instante»). Detalles que se eligieron para avanzar
(todos con la opción recomendada; se cambian si el dueño prefiere otra):
1. **Cuándo se dispara:** cuando terminó la animación de la resurrección y el jugador cerró el aviso «… vuelve a pie» (si no lo cierra, a los 30 s
   igual), así el cartel «INVULNERABLE» no queda tapado. **Elegida.**
2. **Un invulnerable en una zona que solo hace cosas malas** (daño, un duelo para resistir como los Pedos, un estado malo) **no tira nada**: ni
   resistencia, ni el daño, ni el 20 que mata de los Pedos. Sale el cartel «INVULNERABLE» sobre el token y una línea en la Mesa («🛡 Muro de fuego:
   X está Titilando (invulnerable), la zona no le hace nada»). Vale para toda entrada o tanda de una zona, no solo al revivir (entrar caminando, el
   Mantenimiento, una zona que aparece encima). (Alternativa: hacerle tirar igual y que la invulnerabilidad frene después; se descartó porque es tirar
   para nada.) **Elegida.**
3. **No queda anotado como «ya resuelto»:** cuando se le va el Titilando, la zona le vuelve a tocar en su chequeo de siempre (al empezar su turno, en el
   Mantenimiento, o al volver a entrar). **Elegida.**
4. **Una zona que hace algo bueno y algo malo a la vez, o deja un estado que no se sabe si es bueno:** sigue como siempre (se tira y la
   invulnerabilidad frena lo malo, con su cartel). **Elegida.**
5. **La zona de curación:** cura por pulsos (al empezar el turno de quien la puso), no al entrar; al revivir adentro no cura en ese momento, le llega en
   el próximo pulso. **Elegida** (es la misma lógica de entrar).
6. **Quién la resuelve:** la pantalla que maneja al que volvió (un creep, el GM; un personaje o invocación, quien tiene el control o su dueño). Si el
   jugador no está conectado cuando lo reviven, no se le dispara (igual que una zona al entrar). **Elegida.**
7. **Una trampa armada** donde vuelve a la vida (no una zona): no se dispara (una trampa se dispara al pisarla). **Elegida.**

### P402 — 🌀 El Barrido / Remolino «contra el aire»: detalles (2026-11-29, Claude, al hacer la cola «Barrido / Remolino «contra el aire»»)

Sin ningún rival a la vista al lado, el Barrido / Remolino / Coletazo pregunta «No tenés ningún rival visible adyacente. ¿Querés ejecutarlo igual?»
(P394, agregado del dueño). Detalles que se eligieron para avanzar (con la opción recomendada; se cambian si el dueño prefiere otra):
1. **Con No (o la ✕, o Esc):** es como cancelar: se devuelve lo cobrado (los No2 y el cooldown) y la Mesa dice «canceló Barrido — se le devolvió…»,
   como cuando se cancela al elegir el objetivo. **Elegida.**
2. **Con Sí, lo cobrado queda para siempre:** no viaja con ningún duelo (ni con el del escondido), así que si ese duelo se cancela no le pregunta a
   quien atacó «¿cuenta como usada?» (esa pregunta delataría que había alguien). **Elegida.**
3. **La línea de la Mesa:** «🌀 Fulano: Barrido — gira sin ningún rival a la vista», igual para todos, haya o no un escondido. **Elegida.**
4. **El Remolino con su paso:** la pregunta sale después de elegir si se mueve (recién ahí se sabe a quién tiene al lado); con No, el paso ya
   quedó hecho y se devuelve lo cobrado (como antes, cuando se cortaba con «no hay ningún rival al lado»). (Alternativa: preguntar antes del paso.)
   **Elegida.**
5. **La pregunta sale siempre que no haya nadie a la vista**, también cuando hay un escondido al lado (es justamente para poder pegarle sin saberlo).
   **Elegida.**

**Dueño (2026-11-29), punto 4:** «antes de que se ejecute cualquier acción vinculada al remolino, se tiene que responder si sí o no. Así que el paso no lo puede dar antes de responder». A la cola. Lo demás queda como se eligió. **Aplicado el 2026-11-29: la pregunta sale antes de todo (cómo, en P405).**

### P403 — 🪙 La Moneda y la 🃏 wildcard del rincón vuelven al mapa (2026-11-29, Claude, al revisar el error viejo de los aliados)

Al buscar otros nombres repetidos como el que dejaba sin aliados a los Estandartes, el Mate, la Campana, el Orbe y el Muro de escudos, apareció
uno más: desde el 2026-10-12 el Golpe de suerte tenía una pieza con el mismo nombre que la de la Moneda Re-Roll y la pisaba. Por eso, en el mapa,
un jugador con una Moneda Re-Roll o una wildcard **no veía el botón brillante 🪙 / 🃏 arriba** (en la ficha suelta sí), aunque el diseño lo da por
hecho (el 2026-10-10 se sacó el cuadradito de la barra «porque la moneda se usa con su botón brillante», y la fila «⚡ Entre tiradas» los esconde
durante un duelo). Se arregló cambiándole el nombre a la del Golpe de suerte: **vuelven a aparecer** (probado con clics: el 🪙 abre «Repetir una
tirada»). **Elegida:** dejarlos, como se había decidido. (Alternativa: si en estas siete semanas sin ellos el dueño prefiere el mapa sin esos dos
botones, sacarlos a propósito.)

### P404 — ❤ La vida que sigue a los estados de vida máxima: lo que quedó elegido (2026-11-29, Claude, al hacer «P386 la B»)
Al irse un estado que subía la vida máxima, la vida baja lo mismo (la B de P386). Quedaron elegidas estas cosas, todas cambiables:
1. **También sube al llegar.** Un estado de +10 de vida máxima le da +10 a la vida (50/50 → 60/60; herido 40/50 → 50/60). Si no, la cuenta no
   daba pareja: 50/50 → 50/60 → se va → 40/50, el estado bueno le sacaba vida. (Antes: un personaje quedaba 50/60; un creep o una invocación llenos
   quedaban llenos y heridos no subían.)
2. **El piso es 1**, como se propuso: irse un estado no lo deja en 0. A uno que ya está en 0 (caído) no se le toca nada.
3. **El equipo no entra**: ponerse o sacarse una pieza que da vida (y el estado que pone un ítem al equiparlo, o un anillo) sigue como siempre (el
   personaje: la vida no cambia, el máximo sí; el creep y la invocación: lleno sigue lleno, si no se recorta). Tampoco las pasivas ni lo derivado.
   Subir de nivel o la Con a mano, igual que antes. Si se quiere, el equipo podría seguir la misma regla.
4. **Al volver de la muerte** la vida es la que da la forma de volver (la Llama, el Pacto, el Ankh, el Revive), medida ya sin los estados que se van;
   no se le resta nada más. Al caer, los estados se van y no se le toca la vida (ya está en 0).
5. **Lo que ya estaba puesto antes de este cambio**: la primera vez que se abre un personaje (o un creep, o una invocación) se anota que su vida ya
   trae lo de los estados que tiene puestos. Si alguno tenía un estado de vida máxima puesto de antes (con la vida sin subir), al irse le va a bajar
   la vida igual. Pasa una sola vez.
6. **Un estado apagado** (sin sacarlo) cuenta como que se fue, y al prenderlo de nuevo, como que llegó.


### P405 ✅ — 🌀 El Barrido / Remolino: cuándo sale «¿Querés ejecutarlo igual?» (2026-11-29, Claude, al hacer la cola «Remolino: preguntar antes del paso»)

El dueño (P402 punto 4): «antes de que se ejecute cualquier acción vinculada al remolino, se tiene que responder si sí o no. Así que el paso no lo
puede dar antes de responder». El problema: en el Remolino, si hay o no un rival al lado depende de a qué casilla da el paso (el paso puede
acercarlo a uno). **Lo elegido (lo recomendado, aplicado):**
1. **Al tocar Ejecutar, antes de cobrar nada**, se mira si hay algún rival a la vista **al alcance**: al lado de donde está o, en el Remolino,
   al lado de alguna casilla a la que puede dar el paso. Si no hay ninguno, la pregunta sale ahí: **No** → no usa nada (no cobra, no se mueve, no
   gira; no queda nada en la Mesa). **Sí** → sigue como hoy (cobra, el cartel del aguante si lo tiene, el paso, el giro y los duelos de los
   escondidos) y **no se vuelve a preguntar**.
2. **Si había alguno al alcance**, no pregunta al apretar: se elige el paso como siempre. Si la casilla elegida lo deja sin nadie a la vista al
   lado (ni de la salida ni de la llegada), la pregunta sale **con la casilla ya elegida y antes de moverse**: con No no se mueve ni gira, y se le
   devuelve lo cobrado (ahí ya se había cobrado al apretar, porque todavía no se sabía adónde iba a ir; la Mesa dice «canceló Remolino — se le
   devolvió…», como al cancelar). Con Sí, se mueve y gira contra el aire.
3. Si gira sin moverse y no tiene a nadie al lado, la pregunta de siempre, antes del giro (todavía no se hizo nada; con No se devuelve lo cobrado).
4. Vale igual para el **Barrido** y el **Coletazo** (sin paso: la pregunta sale al apretar, antes de cobrar) y para **personajes, invocaciones y
   creeps**. El escondido al lado no cuenta como «a la vista» (P402 punto 5, igual que antes).
**Alternativa:** en el caso 2, preguntar al apretar si hay algún rival al alcance «por si acaso» (pero preguntaría aunque después vaya hacia él),
o cobrar recién después de elegir la casilla (habría que mover el cobro de las tres Botoneras al final del paso).

**✅ Decidido (dueño, 2026-11-29): «queda como está».**

### P406 ✅ — ⚔ Cancelar una habilidad «como un ataque»: ¿se devuelve también el ataque del turno? (2026-11-29, Claude, al hacer la cola «Un creep que cancela una habilidad de ataque queda con el ataque del turno contado»)

Una habilidad que cuesta «lo mismo que un ataque» (Pegar fuerte, Romper armadura, el Barrido, el Remolino…) cuenta como el ataque del turno apenas
se paga. Al cancelarla se devolvían los No2, el SP y el cooldown, pero el ataque quedaba contado: el siguiente ataque costaba como un segundo.
**Lo aplicado (con el mismo criterio que lo demás que se devuelve):**
1. **Cancelar al elegir el objetivo** (Esc, clic derecho, el «No» del Barrido / Remolino, cerrar el «¿Qué flecha?»): todavía no pasó nada, así que se
   devuelve todo, también el ataque del turno. La Mesa: «↩ X: canceló Pegar fuerte — se le devolvió el cooldown, 4 No2 y el ataque del turno».
2. **Cancelar el duelo ya armado**: la pregunta de siempre, «¿Cuenta como usada?», ahora dice también «su ataque del turno». «No cuenta» devuelve
   todo junto (No2, SP, vida, cooldown y el ataque); «Sí, cuenta como usada» no devuelve nada (el ataque queda contado). La pregunta sale aunque el
   duelo ya haya tirado algo, como hoy con los No2: lo decide la mesa.
3. Igual para **creeps, personajes e invocaciones**. Las invocaciones, al cancelar la elección del objetivo de una habilidad, antes no recuperaban
   nada (ni No2 ni cooldown): ahora recuperan lo mismo que los demás.
**Para confirmar:** ¿está bien que en el punto 2, con el PdG ya tirado, se siga ofreciendo «No cuenta»? (La alternativa: si ya se tiró algo, que el
ataque quede contado sin preguntar, y que la pregunta sea solo por los No2 / SP / cooldown.)

**✅ Decidido (dueño, 2026-11-29): «te tomo tu sugerencia»** — queda como está: «No cuenta» se sigue ofreciendo aunque el duelo ya haya tirado algo; lo decide la mesa.

### P407 — ▶ Iniciar combate: ¿cómo nombra la Mesa al primero cuando los jugadores no lo ven? (2026-11-29, Claude, al hacer la cola «después de ▶ Iniciar combate, el combate queda como sin iniciar»)

La Mesa ahora dice siempre de quién es el primer turno. Si los jugadores no lo pueden ver, se eligió lo recomendado:
1. Un creep que todavía no conocen, o un token que el GM ocultó → «▶ Empieza el combate: turno del GM» (como en la tabla de turnos).
2. Un personaje escondido (en sigilo) → «▶ Empieza el combate: turno de alguien escondido» (su tarjeta con el nombre la siguen viendo solo los que lo ven).
**Alternativa:** en el 2, no decir nada de quién es (como ▶ Siguiente, que dice «Pasa el turno»).


### P408 ✅ — ☁ La nube que tapa cuenta por rondas, no por los turnos de quien la puso (2026-11-29, Claude, al armar `docs/nubes-que-tapan.md`)

Las nubes que tapan (Polvareda, Bomba de humo, Varita de niebla, Virote de humo; `crearNiebla`, vtt-hexgrid/js/13) vencen por Mantenimientos: cada
«⟳ Pasar de ronda» les saca un turno. La Bomba de humo de 1 turno, usada al final de la ronda, se va en el pase siguiente (casi enseguida). Las zonas
de daño, en cambio, ya pueden contar por los turnos de quien las puso (la Nube tóxica: «3 turnos, los tuyos»).
**Recomendación:** que la nube cuente como la Nube tóxica: «1 turno» = hasta que le vuelva a tocar a quien la puso. **Alternativa:** dejarlo por rondas.

**✅ Decidido (dueño, 2026-11-29): «sí, vamos con tu sugerencia»** (contar por los turnos de quien la puso).
**Aplicada (2026-11-29):** el reloj de la nube cuenta los turnos de quien la puso (`ZonaDetalle.nubeColocador`, `relojQuienDe` en vtt-hexgrid/js/07), con la regla del relojito (sin cero; fuera de combate o si no está en el orden, por ronda). Probado con clics: la Bola de humo de 2 y la Varita de niebla de 3 bajaron solo al empezar el turno del Jugador 1; la Bola se fue al empezar su segundo turno.


### P409 ✅ — ☁ La Varita de niebla y la Bomba de humo consumible se tiran a cualquier casilla del mapa (2026-11-29, Claude)

No miran el Rango ni si se ve la casilla (`zonaPersistenteDeHabilidad` con `niebla`, js/13, no pasa por el control que usa la Bombucha de talco).
**Recomendación:** dentro de tu Rango y en una casilla que veas, como la Bombucha de talco. **Alternativa:** dejarlo libre.

**✅ Decidido (dueño, 2026-11-29): «hacé lo que sugerís»** (limitarlas a tu Rango y a una casilla que veas).
**Aplicada (2026-11-29):** `ZonaDetalle.dondeCae` / `dondeCaeAviso` y `zonaDondeCae` (js/13), también para las copias viejas. Probado con clics: «⚠ Esa casilla queda a 10: tiene que estar dentro de tu Rango (6)» y «⚠ Esa casilla no la ves…»; adentro, anda.


### P410 ✅ — 💨 ¿El viento mueve las nubes? (2026-11-29, Claude)

Hoy no se mueven solas: la Ráfaga de viento, la Varita del vendaval y la de la ráfaga helada **barren** las casillas que tocan (la nube pierde esas).
La descripción narrativa de la Varita de niebla dice «El humo no se va con el viento», y el vendaval sí la saca.
**Recomendación:** que no se muevan solas (así está) y cambiar esa frase («El humo se queda quieto, salvo que lo sople un vendaval»). **Alternativa:**
que la niebla de la varita no la saque el viento.

**✅ Decidido (dueño, 2026-11-29): «corregir la frase»** (el vendaval sí la borra; la nube no se mueve sola).
**Aplicada (2026-11-29):** «Una varita de corcho que humea sola. El humo se queda quieto, salvo que lo barra un vendaval.» Las copias viejas se ponen al día solas (`ITEMS_AL_DIA`).


### P411 — 🔦 La luz que revela y el «Ve lo oculto» no ven adentro de una nube (2026-11-29, Claude)

Adentro solo se ve al Marcado. La Bombucha de talco, la luz flotante y el Ve lo oculto sacan del Sigilo, no del humo (`tokenVisiblePorNiebla` mira
la nube primero, js/03).
**Recomendación:** dejarlo así: la contra de la nube es estar pegado, Marcar o el viento. **Alternativa:** que la luz que revela deje ver adentro.

### P412 ✅ — 🥷 El cono del Sigilo atraviesa las nubes (2026-11-29, Claude)

La nube tapa la vista como una pared (con la niebla de guerra), pero el cono de detección de un rival (`zonasSigilo`, js/02) solo lo cortan los
Sólidos y las paredes: un rival descubre a uno en Sigilo que está detrás de una nube (afuera de ella) aunque no lo vea.
**Recomendación:** que la nube corte el cono como un Sólido. **Alternativa:** dejarlo (la nube solo esconde a los de adentro).

**✅ Decidido (dueño, 2026-11-29): «correcto»** (la nube corta el cono del Sigilo como una pared).
**Aplicada (2026-11-29):** `NoVisto.nubeCortaVista` en `zonasSigilo` (js/02): el cono y la alerta se cortan en la nube (lo pegado se ve siempre); los conos de un área (Sonic Boom) no se cortan (`{area: true}`). Probado con clics: el Hachero mirando a través de la nube no descubrió al Jugador 1 en Sigilo detrás de ella.


### P413 — ☁ Adentro se ve a 1, pero se puede atacar hacia afuera (2026-11-29, Claude)

Quien está adentro ve solo las casillas pegadas (con la niebla de guerra), pero puede elegir de objetivo a cualquier rival que vea su bando.
**Recomendación:** dejarlo (el bando se pasa la información y atacar ya delata, P396). **Alternativa:** que desde adentro solo se pueda atacar a 1.

### P414 ✅ — ☁ Lo gris que no tapa (2026-11-29, Claude)

Toda zona con «niebla», «neblina» o «bruma» en el nombre se dibuja gris (`nubeColor`, js/50), igual que la nube que tapa, aunque no tape: la trampa
**Niebla de confusión** (violeta en el catálogo de trampas) sale gris. Una zona llamada «humo» sale con el color del humo y tampoco tapa.
**Recomendación:** el gris, solo para las nubes que tapan; la Niebla de confusión y las zonas con esos nombres, violeta. **Alternativa:** dejarlo.

**Dueño (2026-11-29):** «no lo entiendo» — se le explicó; esperando respuesta.

**✅ Decidido (dueño, 2026-11-29): «me parece bien la 414. Pintalo de algún color medio rosado, porque ya hay algunas nubes tóxicas violetas».**
**Aplicada (2026-11-29):** el gris queda solo para las nubes que tapan (el elemento `niebla`). Una zona nunca tapa: la que se llama niebla, neblina, bruma o humo (la Niebla de confusión) va **rosada** (`NUBE_ROSA`, js/50; también sus bocanadas al aparecer, js/112). Se sumó «humo» a propósito: una zona que se llama así tampoco tapa, y el gris oscuro también se confundía.


### P415 ✅ — 💨 Dos «Bomba de humo» distintas (2026-11-29, Claude)

La **habilidad** (creep y Asalto: a tus pies, 1 turno, Sigilo y 2 o 3 casillas gratis) y el **consumible** del catálogo (donde quieras, 2 turnos, solo la
nube) se llaman igual y hacen cosas distintas.
**Recomendación:** renombrar el consumible («Bola de humo» o «Granada de humo»). **Alternativa:** dejar los dos nombres.

**✅ Decidido (dueño, 2026-11-29): «renombrá a Bola de humo»** (el consumible).
**Aplicada (2026-11-29):** «Bola de humo» en `comun/catalogo.js` (mismo id, `cat-bomba-de-humo`). Las copias que ya están en fichas, cinturones y creeps se renombran solas al abrirse (`Combatiente.ponerAlDiaItemsFabrica`); las que estén en el stock de una tienda ya armada quedan con el nombre viejo hasta que se vuelva a generar.


### P416 — ☁ Una nube de escena puesta por el GM (2026-11-29, Claude)

El dueño pensaba la niebla como «una nube que se ponía en el territorio». Hoy el GM no puede poner una nube que tape desde Terreno y Formas: solo
sale de ítems y habilidades.
**Recomendación:** sumar «☁ Nube que tapa la vista» a las zonas de Terreno y Formas (con turnos o sin fin), para un pantano, una polvareda del camino.
**Alternativa:** no hace falta (se usa una Varita de niebla).

**Dueño (2026-11-29):** «por ahora no. Ponelo al final de la cola y te digo».

### P417 ✅ — ☁ En la pantalla del GM, un creep adentro de una nube contaba como «a la vista de los jugadores» (2026-11-29, Claude)

Visto al programar la P264. `visibleParaJugadores` (vtt-hexgrid/js/29), que usa la pantalla del GM para decidir qué saben los jugadores de un creep
(marcarlo «revelado», el anuncio de un consumible, la tarjeta de su turno, darse vuelta, el registro), no miraba las nubes: en la pantalla del GM la
nube no tapa a los creeps (el GM los ve). Entonces un creep escondido en una nube contaba como visto.
**Recomendación (aplicada, «elegí lo recomendado»):** que cuente la nube, con la misma regla que ven los jugadores (en la nube, sin Marcado, sin delatar
y sin un personaje o invocación pegado): `nubeLoTapaDeJugadores` (js/82). **Alternativa:** dejarlo como estaba.

### P418 — 🌀 El creep que se va del mapa por un portal: lo que se decidió sin preguntar (2026-11-29, Claude)

Al programar «¿cuenta como escapado?» (cola, «🏃 Un creep que se va por un Town portal no cuenta como escapado»). Se aplicó lo recomendado; a confirmar:
1. **En narrativo no se pregunta ni se anota.** «En combate» = el mapa en modo combate o el orden de turnos con el combate ya iniciado (▶ Iniciar
   combate). **Alternativa:** preguntar siempre, también en narrativo.
2. **«No» = no se cuenta para nada**: como su token ya no está, el fin del combate no lo muestra (como si no hubiera estado). **Alternativa:** que
   aparezca igual en el reporte con «Escapó» destildado, para poder cambiar de idea ahí.
3. **«Ya cobrado» solo vale mientras siga caído.** Antes, todo creep del reporte quedaba marcado al publicar y no volvía a aparecer en ningún reporte
   (en el mapa no hay nada que borre esa marca; solo «↺ Reiniciar combate» de GM Tools): un creep que había escapado vivo y volvía a pelear no se
   contaba más, ni escapado ni derrotado. Ahora, si está en pie, vuelve a contar. **Consecuencia:** un creep vivo que queda en el mapa publicado de un
   combate al siguiente (por ejemplo uno 🙈 oculto armado de antemano para otro encuentro) cuenta como «Escapó» en cada combate que se publique
   mientras siga ahí (antes, solo en el primero, y después nunca más, ni muerto). **Alternativa:** que la marca se borre recién al empezar un combate
   nuevo (▶ Iniciar combate), o sacar a los ocultos del reporte.
4. **No se pudo confirmar qué pasó en la partida del 23/11** (sus datos ya no se pueden leer desde acá). Los casos que fallaban: el de arriba (un creep
   que ya había cobrado en un combate anterior —por ejemplo el que escapó por un portal el 20/11— no aparecía), y el mapa en narrativo (no se anotaba).
   Si vuelve a pasar, anotar qué creep y si el mapa estaba en Combate.

**Dueño (2026-11-29), punto 3:** «quiero que el GM tilde o destilde» (en el reporte de fin de combate, si cuenta como escapado). A la cola. Lo demás queda como se eligió. ✅ **Aplicado (2026-12-03):** casilla «Escapó» por creep en el paso Experiencia; arranca tildada, salvo los 🙈 ocultos.

### P419 — 🕊️ Varias conversaciones a la vez: lo que se eligió al programarlo (2026-11-29, Claude)

Se programó la propuesta aprobada (P318; la cola, «🕊️ Varias conversaciones a la vez»): chats de grupo, la lista de la paloma en tres partes,
archivar y borrar lo propio. Quedó así, mientras tanto (lo recomendado):
1. **Los mensajes viejos a varias personas** (antes se veían repetidos en cada conversación de a dos, con «También para: …») ahora se juntan en el
   chat de grupo de esas personas. Los de a dos siguen en su conversación de siempre. ¿Bien? **Recomendación:** sí.
2. **`/r` sin nombre** responde en la conversación del último mensaje que te llegó: si fue en un chat de grupo, les llega a todos los del chat.
   `/r Nombre texto` sigue yendo solo a esa persona. **Recomendación:** sí.
3. **El nombre del chat** lo puede poner o cambiar cualquiera del chat, y lo ven solo los del chat. El GM no lo ve si no está, pero **sí ve que existe
   un chat de grupo** (una línea sin nombres ni texto en el índice que usa para borrar): no sabe quiénes están ni qué se dicen. **Recomendación:** alcanza.
4. **Borrar lo propio se borra para todos** los de la conversación (el mensaje es uno solo). Vale también para tu 📣 mensaje a todo el grupo (se va de la
   Mesa de todos). Tus tiradas no. **Recomendación:** sí.
5. **Archivar también se puede con «📣 Todo el grupo»**, y vuelve sola cuando alguien escribe al grupo. **Recomendación:** sí.
6. **Lo archivado se guarda en Firebase** (sirve en todas tus compus). Sin las reglas nuevas pegadas, queda solo en ese navegador y lo avisa.
7. **El 🗑 de la Mesa del GM borra también los nombres de los chats**; el «Registro nuevo» no (así un chat que sigue no pierde el nombre en cada combate).
8. **`/m` no reconoce «GM» como nombre** (hay que escribir el nombre de la cuenta del GM, o elegirlo en la ventanita). Se vio probando; no se tocó.
   ¿Sumar «GM» como atajo? **Recomendación:** sí, es chico.

**Dueño (2026-11-29), punto 8:** «sumarlo como atajo» (`/m GM texto`). A la cola. Lo demás queda como se eligió.

### P420 ✅ — 😈 El aviso del diablito (y de los otros talismanes) contra un escondido, al final del turno: lo que se eligió (2026-11-29, Claude)
Programado a pedido del dueño (cola: «que aparezca una mini explicación… pero que lo diga de última, al final del turno»). Lo que se eligió, con la
recomendación de Claude; si algo no convence, se cambia:
1. **Qué turno**: el turno en curso cuando se aplicó el golpe (el de quien atacó, casi siempre). Sin orden de turnos (narrativo), sale apenas la pantalla
   queda libre (sin duelo ni aviso abierto), a los 3 s. **Recomendación:** así.
2. **El texto**: «Había alguien oculto y tu ataque lo alcanzó: esa tirada se hizo a escondidas. En el daño salió un 1: el diablito de la Botella se te ríe
   y te hace 2 de daño de fuego.» Con «🔥 Aplicar 2 de fuego». No dice quién ni dónde. Para el GM (si el que tiene la Botella es un creep): «…el ataque de
   X lo alcanzó… se le ríe y le hace…». **Recomendación:** así.
3. **La quemadura del diablito también espera**: se aplica con ese «Aplicar», al final del turno. **El daño del Espejito y del Orbe salvaje con 1 y la cura
   del Relicario** se aplican en el momento (son automáticos, como siempre) y lo que espera es el aviso: la vida baja (o sube) durante el turno sin cartel.
   ¿Que también esperen? **Recomendación:** dejarlo así (tocar eso cambia cuándo se puede caer o curar); si molesta, se hace esperar todo.
4. **El Relicario y la Cruz de plata**, que antes dejaban solo una línea neutra en la Mesa en el momento, ahora le dan a quien atacó el mismo aviso al final
   del turno con su explicación («…Lo dejaste en 0 con daño especial y tu Relicario late: se cura 5.», «…Resistió X con una Cruz de plata y te rebota:
   Maldito (1 turno).»), y la línea neutra de la Mesa sale también al final del turno (la publica la pantalla de quien atacó; si no está conectado, no
   sale). **Recomendación:** así.
5. **Si el escondido tarda en contestar** (los 40 s) y el turno ya pasó cuando se aplica el daño, el aviso queda para el final del turno siguiente.
   **Recomendación:** está bien (es raro).
6. **Al recargar la pantalla** antes de que salga, el aviso se recupera (hasta 2 horas). Si nunca termina el turno, a los 30 minutos sale igual.

**✅ Decidido (dueño, 2026-11-29): «me parece bien tus recomendaciones»** (queda así: el daño/la cura entran en el momento; solo el aviso espera).

### P421 ✅ — ⏱ Los 40 s del escondido que esperan: lo que se eligió (2026-11-29, Claude)
Programado a pedido del dueño (P321 ✅). Lo que se eligió, con la recomendación; si algo no convence, se cambia:
1. **Cuándo «está ocupado»**: mientras tiene a la vista otro duelo suyo sin terminar, o tiene otro duelo propio (a la vista de todos) sin terminar, y el
   del escondido no está abierto en su pantalla. Si el otro duelo pendiente también es de un escondido suyo, no cuenta (si no, los dos se esperarían entre
   sí hasta los 3 minutos). Apenas termina el otro duelo (o abre el del escondido), corren los 40 s de cero. **Recomendación:** así.
2. **Lo sabe solo el mapa**: es la pantalla del mapa de quien maneja al escondido la que avisa «estoy con otro duelo». Si el jugador tiene abierta solo la
   ficha suelta (sin el mapa), o ninguna pantalla, corre como antes: 40 s. **Recomendación:** así (en el juego se usa el mapa).
3. **El tope de 3 minutos** cuenta desde que se creó el duelo del escondido, esté ocupado o no; después la pantalla del GM tira por él igual (y los pasos que
   siguen van enseguida, como siempre que tira por él). **Recomendación:** 3 minutos.
4. **Una cuenta a la vista del jugador**: hoy el cartel del duelo aparte («🥷 Este duelo lo ves solo vos…») no dice cuánto falta, y a los 40 s la pantalla
   del GM tira por él sin aviso previo. ¿Sumarle «⏱ Si no tirás, en 25 s se tira solo por vos» (aproximado: el reloj lo lleva la pantalla del GM)?
   **Recomendación:** sí, es chico (ya lo preguntaba la P287, punto 4).
5. **Lo mismo para la tanda de los Pedos** (el otro duelo que vence solo a los 40 s): ¿también espera si el jugador está con otro duelo? Hoy no (solo el
   del escondido). **Recomendación:** dejarlo así por ahora; si molesta, es el mismo mecanismo.

**✅ Decidido (dueño, 2026-11-29): «sí, hacer lo que sugerís»** — el cartel del duelo aparte muestra la cuenta «⏱ Si no tirás, en N s se tira solo por vos». Lo demás queda como se eligió.
**Aplicado el 2026-11-30** (comun/duelo.js `ocultoQueda` / `ocultoCuentaTick`, comun/no-visto.js `cuentaOcultoTxt`). Lo que se eligió: P423.


### P422 ✅ — 🌀 La tirada de las trampas mágicas y las casillas a la vista: lo que se eligió (2026-11-29, Claude)
Programado a pedido del dueño (cola «🌀 Ajustes del Portal cósmico»). Lo que se eligió, con la recomendación; si algo no convence, se cambia:
1. **A cuáles va la tirada**: a toda trampa cuya tirada para evitarla o resistirla es «contra el Ef.Esp de quien la puso»: las 8 compradas (Lluvia de
   cascotes, Trampa de escarcha, Tumba de hielo, Runa de debilidad, Runa de silencio, Succión arcana, Espejo de discordia, Portal cósmico) y, por la misma
   regla, las que dejan las varitas (Varita de la trampa portal y su mayor, con su +2) y el Portal trampa de los creeps. Las del Trampero («contra la
   Destreza de quien la puso») siguen con el número fijo. **Recomendación:** así; si se quiere, la de Destreza es el mismo mecanismo.
2. **Soltarse** (Arena movediza, Tumba de hielo, varitas de arena): el «🔓 Soltarse» de cada turno sigue contra el valor fijo (el Ef.Esp de quien la puso,
   con el mínimo), sin que quien la puso tire en cada intento. **Recomendación:** así (si no, quien la puso tendría que estar tirando cada turno de la víctima).
3. **Con qué Ef.Esp tira**: con el que tenía al poner la trampa (queda guardado en la trampa; si después lo buffean o debuffean, no cambia). Sin estados que
   le sumen o le resten dados. **Recomendación:** así (la trampa ya quedó «cargada»).
4. **Quién tira si no está**: la pantalla de quien la puso; si no aparece en 6 s, el GM «tira por» él (el respaldo de siempre de las trampas), con ✋ a mano.
5. **Las casillas marcadas son una guía**: lo que vale lo sigue decidiendo cada efecto al hacer clic (avisa y vuelve a pedir, o pregunta «¿lanzar igual?»).
   **Las áreas de duelo sin alcance propio** (un arma de área, como la Varita de la bola de fuego) marcan el Rango de quien la usa y, si el centro cae afuera,
   ahora preguntan «Fuera de alcance · ¿Lanzar igual?» (antes no decían nada). **Recomendación:** así (es la regla de la Luz cegadora, «el rango del caster»).
6. **Lo que no marca** (no hay un «dónde» que mostrar): elegir un token (atacar, la Varita del caos, Transfusión, Cambio de guardia, Golpe anunciado,
   Provocar, los misiles, Dos al hilo, el Barrido), la dirección de la Varita láser y del Dash (ya tienen su vista previa), el muro en línea, los pilares,
   los refuerzos (cualquier casilla libre del mapa), el destino de la trampa de teleport del GM y el centro de una zona del asistente del GM (sin alcance:
   vale todo el mapa). **Recomendación:** dejarlos así; si el dueño quiere, los refuerzos y los pilares podrían marcar las casillas libres cercanas.

**✅ Decidido (dueño, 2026-11-29): «el resto está ok».**


### P423 — ⏱🌀 La cuenta del duelo aparte y los pulsos del portal: lo que se eligió (2026-11-30, Claude)
Programado a pedido del dueño (P421 punto 4 y P323). Lo que se eligió, con la recomendación; si algo no convence, se cambia:
1. **La cuenta es aproximada**: la lleva cada pantalla con su reloj, con la misma regla que usa la del GM para decidir (`Duelo.ocultoQueda`). Puede
   diferir unos segundos (lo que tarda en llegar un cambio y que la pantalla del GM mira cada 5 s): en la prueba, la cuenta llegó a 0 y la tirada salió
   ~2 s después («⏱ Se está tirando solo por vos…» mientras tanto). **Recomendación:** así.
2. **Después de que el GM tiró una vez por él**, los pasos que siguen van en 4 s, pero la pantalla del jugador no lo sabe y muestra 40 s. **Recomendación:**
   dejarlo así (son pasos que el jugador casi nunca toca: el daño, los efectos).
3. **«Esperando» se ve en el botón del duelo minimizado** («· ⏸ esperando: terminá el otro duelo»): mientras el duelo del escondido está abierto en su
   pantalla no está «ocupado», así que el cartel casi siempre muestra la cuenta. **Recomendación:** así.
4. **Los pulsos, punto por punto**: la salida solo si se vería al token ahí, la llegada solo si se lo vería ahí, el hilo solo si se lo ve en los dos (si
   no, el hilo diría hacia dónde fue). **Recomendación:** así (es la regla de la tele de cada lado, del 2026-11-24).
5. **Con «reducir movimiento»**: un destello de 0,7 s en los dos puntos (sin ondas) con el hilo quieto. **Recomendación:** así.
6. **Una pantalla con la página vieja** (sin recargar) sigue mostrando los pulsos como antes (salen del uso del portal) hasta que se recargue.
   **Recomendación:** nada que hacer (se arregla sola al recargar).


### P424 — 🦶 Un escondido que se mueve fuera de su turno: lo que se eligió (2026-11-30, Claude)

✅ **Punto 4 decidido por el dueño (2026-12-03): el 📜 Historial sigue guardando las casillas del escondido.** «Dejemos el historial así y confiamos
en que el GM no va a hacer trampa, porque ¿para qué vas a hacer trampa?»
Programado a pedido del dueño (cola, «Un escondido que se mueve fuera de su turno»). Lo que se eligió, con la recomendación; si algo no convence, se cambia:
1. **Los aliados ven la línea de siempre** («⏱ Blanco J1 actúa fuera de su turno: se mueve»), y el GM con el ojo apagado una con «(escondido)». El GM
   con 👁 prendido lee la de siempre (ya lo ve). **Recomendación:** así.
2. **Con 🦶 Mover libre, solo le llega al GM** (a los aliados no, como pasa con uno a la vista, que no se anuncia). **Recomendación:** así.
3. **El cartel «(oculto) actúa fuera de su turno» con «Entendido» del GM sigue saliendo** (2026-11-05: «tiene que ser con una notificación… se
   traspapela»), además de la línea. **Recomendación:** así; si molesta repetido, se saca el cartel al moverse y queda solo la línea.
4. **El 📜 Historial del GM** (lo que anota el mapa de cada movimiento, para los reclamos) sigue guardando de qué casilla a qué casilla se movió el
   escondido; a los jugadores no les llega. No se ve durante el juego, pero es un lugar donde el GM podría mirar dónde está. **Recomendación:** dejarlo
   así (es el registro para aclarar dudas después); si el dueño prefiere, se le saca la casilla mientras está escondido.
5. **Solo moverse**: usar una habilidad o atacar fuera de turno estando escondido sigue como antes (el cartel al GM, sin línea en la Mesa).
   **Recomendación:** así por ahora (no lo pidió); si se quiere lo mismo, se suma con el mismo mecanismo.

**Dueño (2026-11-30):** «pasarla al final» (de la cola).


### P425 — 👑 «Es el turno del GM»: lo que se eligió (2026-11-30, Claude, al hacer la cola «Es el turno del GM cuando los jugadores no saben de qué creep es el turno»)

✅ **Revisado por el dueño (2026-12-03): queda todo como está.** Punto 4 (la Mesa): «déjalo así». Punto 2 (el creep conocido escondido): «en la medida
que ya está en la tabla de turnos, los jugadores saben que le toca… está bien que diga es el turno de tal, porque ellos ya saben que es el turno del
personaje escondido por la tabla».

Una sola regla para la Crónica, la Mesa y la tabla de turnos (`OrdenTurnos.turnoComo` / `turnoTexto`), en **todos** los turnos (▶ Siguiente, ▶ Iniciar
combate, ⏭ Pasar de ronda, la demora con ▼ y la vuelta de un turno libre). Se eligió lo recomendado:
1. **Un creep que los jugadores no conocen** (tras la niebla sin haberlo visto nunca) **o un token / una fila que ocultó el GM** → «Es el turno del GM»,
   sin decir por qué ni cuál. **Alternativa:** «Es el turno de alguien» (dice menos que es del GM, pero suena a personaje).
2. **Un creep que ya conocen, aunque ahora esté escondido** (Sigilo, niebla, nube) → «Es el turno de <creep>» en todos lados (su fila sigue en la tabla
   desde el 2026-10-09). La Mesa y la Crónica ya no lo cambian por «🎭 Alguien está realizando una acción incierta» en esa frase (`NoVisto.permitirTurno`).
   **Alternativa:** «Es el turno del GM» también ahí.
3. **Un personaje escondido** → sus aliados lo ven normal («Es el turno de Blanco J2»); el GM sin 👁 ve «Es el turno de alguien escondido» (como P407).
   **Reemplazado el 2026-11-30 (P426):** el GM ve su nombre («Es el turno de Blanco J1») y su fila en la tabla.
   Lo del GM que ve a los jugadores en la tabla aunque estén escondidos es otra entrada de la cola (no se tocó).
4. **La Mesa dice de quién es el turno en cada turno** (antes solo al iniciar el combate): una línea «▶ Es el turno de X» (con «Ronda N · » al empezar
   la ronda); cuando unos lo ven y otros no, dos líneas marcadas (cada uno ve la suya). **Alternativa:** sin línea en la Mesa (solo Crónica y tabla).
5. **La tarjeta de la Crónica** se titula igual («Es el turno de X», antes «Empieza el turno de X» con «Le toca a X.» abajo); la del propio jugador
   sigue siendo la ventana «▶ Empieza tu turno».
6. **La tabla**: si a quien le toca no está en la lista de esa pantalla, arriba de todo una fila «👑 Es el turno del GM» (o «… de alguien escondido»),
   resaltada como la del turno; achicada, la cabecera dice lo mismo («⚔ Es el turno de X» con uno a la vista). No dice cuántos hay escondidos (es una sola
   fila, siempre igual); lo que sí se nota es que pasan varios turnos seguidos del GM.


### P426 — 👑 El GM siempre ve a los jugadores en la tabla de turnos, aunque estén escondidos: lo que se eligió (2026-11-30, Claude)

Programado a pedido del dueño (cola, aprobada el 2026-11-30; dueño: «el GM nunca deja de ver los nombres de los jugadores en la tabla, porque el GM sí
sabe lo que está pasando. Esconderlos de la tabla de turnos es solamente creeps para jugadores»). El criterio, uno solo: **del personaje (o la invocación
de un jugador) escondido, el GM ve siempre quién es; dónde está, solo si lo ve** (o con el 👁). Reemplaza el «Es el turno de alguien escondido» de P407 y
P425 (3 y 6) y resuelve P325. Se eligió lo recomendado:
1. **Lo que ve el GM**: la fila del orden de turnos con el nombre y un 🥷 («Escondido: sabés quién es, no dónde está»), «Es el turno de Blanco J1» en la
   Crónica y la Mesa, «↩ Volver a Blanco J1», «Quedan N turnos sin jugar (Blanco J1, …)», las tarjetas de Iniciar combate / Demorar / Pasar de ronda, lo
   del inicio y el fin de su turno (veneno, regeneración, la vida que le queda) y «▶ Empieza el turno de Blanco J1» con «▶ Aplicar por él».
   **Alternativa:** que lo del inicio de turno (los estados, la vida) siguiera solo para sus aliados.
2. **Tocar la fila del escondido** no lo selecciona ni centra la vista (diría dónde está): sale «🥷 Blanco J1 está escondido: sabés quién es, pero no
   dónde está». **Alternativa:** que la fila no se pueda tocar.
3. **Sigue escondido para el GM**: el token, la casilla, el rastro, el anillo que late al empezar su turno, el duelo o el área de un escondido (P263) y a
   quién le pegó. La marca «?» de donde se lo vio por última vez sigue como antes (se esconde a la vista: el GM lo vio entrar en sigilo ahí).
4. **Pista de dónde está, que queda** (para que el dueño decida): si al empezar su turno una zona de un creep le pega «a un personaje oculto» (P326), ahora
   el GM sabe de quién es el turno y puede deducir que está en esa zona. **Recomendación:** dejarlo así (P326 ya eligió ese punto medio).
5. **Atacar desde el Sigilo sin delatarse**: con un ataque o una habilidad contra un rival, el personaje sale del sigilo (js/109), así que ese caso no
   existe. La excepción es el robo (Bolsillo ajeno): un personaje que le roba a un creep estando en Sigilo abre el duelo a la vista de todos (el GM lo
   ve con el nombre y sabe que está pegado al creep). **Recomendación:** revisarlo aparte, si el dueño quiere que ese robo sea a escondidas para el GM
   (como el robo de un creep a un jugador). No se tocó.
6. **Lo de los creeps para los jugadores** no cambió: un creep que no conocen o que el GM ocultó sigue siendo «Es el turno del GM».

### P427 — 👂 «Pasos a tu espalda» y la Quemadura del Muro de fuego: lo que se arregló y lo que queda (2026-11-30, Claude)

Investigado de la cola (visto el 2026-11-24: al GM le salió «Protector 4 oye pasos…» cuando un escondido se delató **sin moverse**, y la Quemadura del
Muro entró con 2 cargas y le sacó 2 de vida en el momento). Reproducido en «Prueba · General» con Blanco J1 escondido detrás del Debuffer · Maldito,
dentro del Muro de fuego del Mago · Piromante.

1. **«Oye pasos» sin pasos (arreglado, era un error).** El aviso (js/49) miraba cada 0,7 s quién «se oye» detrás de cada token: un rival sin sigilo, a
   3 casillas o menos, en la espalda. Al delatarse con el daño del muro, el escondido pasó de «no se oye» a «se oye» **en la misma casilla**, y el mapa lo
   tomó como si se hubiera acercado: «se acerca por la espalda». La regla de siempre es «solo cuando se acerca el otro», así que ahora **solo da pasos
   quien cambió de casilla**; el que aparece en la espalda sin moverse (se delata, sale del sigilo, el GM lo muestra, sale de bajo tierra en el mismo
   lugar) no dispara nada, y si después da un paso, ahí sí se lo oye. Un token que recién llega al mapa (una invocación, uno que pone el GM) sigue como
   antes. **Queda para decidir:** el escondido que camina hasta la espalda de alguien y **lo descubren después** (con Percepción), sin volver a moverse:
   antes, al descubrirlo, salía «oye pasos… ¿se da vuelta?»; ahora no sale nada. Opciones: (a) así (caminó en silencio: no hubo pasos que oír);
   (b) que al descubrirlo por la espalda salga otro cartel, «X descubre a Y a su espalda: ¿se da vuelta?» (gratis), y lo mismo cuando se delata con un
   daño; (c) (b) solo cuando lo descubren con Percepción, no cuando se delata por un daño. **Recomendación:** (a), que es lo que dice la regla («quien
   camina con pasos silenciosos no da esta oportunidad»); si al grupo le parece injusto para el creep, (c).
2. **La Quemadura con «2» y los 2 de vida en el momento (no es un error: es la regla).** La Quemadura (`comun/estados-presets.js`) es «pierde 2 HP por
   turno, 3 turnos», y se guarda como 2 cargas de 1 HP (igual que el Sangrado): por eso el chip dice «×2»; a diferencia del Sangrado, no sube si lo
   vuelven a quemar (solo vuelven a contar los 3 turnos). Y todo lo que pega por turno **pega también apenas te lo ponen** (P161, dueño: «por lo menos
   una vez va a haber tenido efecto»). Con el muro al empezar el turno: 10 del muro + 2 de la Quemadura (50 → 40 → 38). En el turno siguiente, adentro del
   muro: −2 de la Quemadura (38 → 36) y 10 del muro (→ 26); el muro le vuelve a poner la Quemadura, pero no pega dos veces en el mismo turno.
   Opciones: (a) dejarlo así; (b) que el chip de la Quemadura diga «2/turno» en vez de «×2» (no son cargas que suban); (c) que la Quemadura de una zona
   que ya pega al empezar el turno (el Muro) no pegue al ponerse, para que no sean 3d4 + 2 de golpe. **Recomendación:** (a), y si el «×2» confunde, (b).

**Dueño (2026-11-30), punto 1:** «cuando alguien es revelado y está a espaldas de alguien, a ese alguien sí le tiene que aparecer una notificación… en vez de oye pasos, "alguien apareció a tus espaldas", ¿darte vuelta? sí/no. Y cuando alguien sí se acerca caminando, independientemente de si está en sigilo… ahí sí debería ser "se oyen pasos"». A la cola.

### P428 — 🏁 «Empieza tu turno» con el combate terminado: qué cuenta como «terminó» y qué se cierra solo (2026-11-30, Claude)

Investigado de la cola (visto el 2026-11-24: al Jugador 1 le quedó abierto «▶ Empieza tu turno» después de que el GM vació el orden y pasó a narrativo, y
al tocar «Aplicar» le bajó un turno a sus estados). Reproducido con clics en «Prueba · General»: con el orden vaciado, «✔ Aplicar» seguía y bajaba el
estado de 4 a 3 turnos. **Origen:** el cartel no escuchaba el orden ni el modo del mapa, y la revisión de «¿sigue siendo su turno?» daba por bueno un
turno **sin orden de turnos** («no hay con qué comparar»). Además, «Finalizar combate» volvía el paso de los turnos a 0: el turno 3 del combate
siguiente tenía la misma marca que el 3 del anterior (ese inicio no se aplicaba, y un cartel viejo podía coincidir con uno nuevo). Se eligió lo
recomendado (✅ aplicado, el dueño puede cambiarlo):

1. **«El combate terminó» = el mapa en narrativo o el orden de turnos vacío** (Limpiar, el interruptor del modo, «🏁 Finalizar combate», que hace las dos
   cosas). El cartel se cierra solo, con el aviso corto «🏁 El combate ya terminó: «Empieza tu turno» se cerró sin aplicar», y no aplica nada.
2. **«↺ Reiniciar combate» de GM Tools no cierra nada por sí solo**: no toca el orden ni el modo del mapa (vuelve a 0 el contador de GM Tools, los
   cooldowns y los No2 de los creeps). Si el turno del mapa sigue siendo de ese personaje, su inicio sigue valiendo. Si el GM quiere cerrar, vacía el
   orden o pasa a narrativo. *(Si preferís que Reiniciar también los cierre, se agrega.)*
3. **«Ese turno ya pasó»** (cambió el orden o el paso sin que nadie lo aplicara): se espera 6 s (al pasar el turno el GM lo aplica solo y eso llega
   primero); si sigue sin aplicar, se cierra solo con ese aviso.
4. **Si igual se toca «Aplicar»** (una pantalla atrasada), «Aplicar por él» o la aplicación automática de los 6 s: se mira en Firebase, no en lo que
   tiene la pantalla; con el combate terminado o el turno pasado no se aplica nada (el automático, sin aviso).
5. **Una sola vez:** además de la marca del Mantenimiento en la ficha (`inicioTurnoClave`, «mapa:paso»), el cartel se «toma» antes de aplicarlo
   (esperando → aplicando): lo aplica una sola pantalla. Y el paso ya no vuelve a 0 al terminar el combate.
6. **La tarjeta de la Crónica «X está en <zona>…» que quedaba «tirando»** (otra entrada de la cola, origen parecido: nadie la cerraba): al recargar, la
   pantalla nueva cierra las que dejó la de antes («⟳ Quedó sin resolver: se recargó la pantalla»; si la zona sigue pendiente, sale con su tarjeta
   nueva), y al terminar el combate se cierran las del cartel («🏁 El combate terminó: la zona no se tiró»).

**Dueño (2026-11-30):** «sí, quiero que lo cierre también» (↺ Reiniciar combate de GM Tools cierra los carteles de turno abiertos). A la cola. ✅ **Aplicado (2026-12-03).**

### P429 — 👂👀 Los dos avisos de la espalda y 🥷 «¡Revelado!»: lo que se decidió solo (2026-11-30, Claude)

Hecho de la cola (dueño, 2026-11-30: «a alguien en sigilo no se lo escucha llegar»; la B del Revelado). Se eligió lo recomendado (✅ aplicado; el dueño
puede cambiarlo):

1. **«A la vista» se mide para el bando de quien recibe el aviso** (`escondidoParaBando`: Sigilo, invisible, adentro de una nube; delatado o revelado
   por Ve lo oculto cuenta como a la vista). O sea, el que camina adentro de una nube tampoco da pasos.
2. **Un token que recién llega al mapa a tu espalda** (una invocación, un refuerzo, uno que pone el GM) da «👀 Alguien apareció a tus espaldas» (antes,
   P427, contaba como si hubiera caminado: «Se oyen pasos»).
3. **Pasos silenciosos**: quien los tiene y camina a la vista no da «pasos» (como siempre); si queda revelado a tu espalda, sí da «apareció».
4. **Flanqueado** (con otro rival pegado al frente): el aviso «apareció» sale igual pero sin poder darse vuelta, como el de los pasos.
5. **Distancia**: 2 casillas, constante propia (`ESPALDA_RADIO`, js/49). El oído de la niebla (ver a un rival a tu espalda aunque no lo mires,
   `OIDO_RADIO` de js/02) sigue en 3: no se tocó.
6. **¿Qué cuenta como «revelado» para la animación?** Dejar de estar escondido para esa pantalla: salir del Sigilo o de la invisibilidad, delatarse
   (al atacar), que lo revelen, salir de una nube, y que el GM muestre un token oculto (🙈 → 👁). **No** cuenta: entrar al campo de visión por la
   niebla de guerra, salir de bajo tierra ni lo que el GM ve con el 👁 prendido.
7. **El cartel «👁 ¡Revelado!» no espera** al cuadro del duelo ni a un aviso al centro (el de «INVULNERABLE» sí espera): sale junto con el humo, en el
   momento en que el token aparece. Con «reducir movimiento», el token aparece de golpe y sale solo el cartel.

### P430 — ❤🌀🐝😵 Cuatro de la cola (vida de una invocación, paso del Remolino, «invocación de…», el mareo a la vista): lo que se decidió solo (2026-11-30, Claude)

Hecho de la cola (P329, P330, P332 y el «personaje» del cuadro del duelo). Se eligió lo recomendado (✅ aplicado; el dueño puede cambiarlo):

1. **❤ La vida de una invocación escrita a mano (ficha suelta)**: el aviso sale **al terminar de escribir** (Enter o salir del recuadro), no en
   cada tecla; mientras se escribe un negativo, se guarda 0. Es el mismo texto que el de un creep en GM Tools («Abeja de prueba: tenía 30 de vida y
   le restaste 35: la vida no baja de 0, queda en 0»), salido de una sola pieza común.
2. **🌀 El orden de los carteles del Remolino**: primero «¿Querés ejecutarlo igual?» (si no hay nadie al alcance, como hasta hoy), después, al
   elegir la casilla del paso, «Tenés Puntería certera activa (+2 a PdG). Si te movés, la perdés». Nunca los dos juntos.
3. **🌀 «Cancelar» en el aviso del bono** no cancela el Remolino: **girás desde tu casilla** (lo cobrado ya se pagó, como cuando la casilla no
   sirve) y conservás el bono. «Moverme igual» da el paso y lo pierde.
4. **🌀 El paso cuenta como moverse para todo**, no solo para los bonos de quieto: también para Lento y Pasos de baile («ya se movió en este turno»),
   igual que caminar.
5. **🐝 «invocación de …»** usa el nombre del token del personaje dueño en el mapa; si ese token no está en el mapa, dice solo «invocación». Vale
   en el cuadro del duelo (Defiende / Se resiste / Objetivo) y en la lista «¿A quién atacás?».
6. **😵 El Mareo de invocación ya se veía** en el iconito del token, en la ventana ◎ y en la ficha lite (lo puso P327). Lo que faltaba era la ficha
   suelta: ahí sus estados solo se veían en «✎ Editar» → Estados. Se sumó, **solo para el mareo**, una franja arriba de la tarjeta de la invocación
   con la explicación breve («😵 Mareo de invocación · Recién llega: no actúa en su primer turno… · hasta que termine su primer turno»), que se va
   sola cuando el mapa le saca el estado. ¿Querés que esa franja muestre también los otros estados de la invocación?

**Dueño (2026-11-30):** «los estados alterados se deben ver en la ficha de la invocación, correcto». A la cola. Lo demás queda como se eligió.

### ✅ P431 — 🙈 El «?» que ve el GM: la última posición vista de un jugador que se escondió (2026-11-30, Claude)

Lo investigado (cola, «Revisar el «?» que ve el GM dentro de una nube»): es la **marca de la última posición vista** del Sigilo
(`vtt-hexgrid/js/03`, `sigiloFantasmas` / `dibujarFantasma`; se dibuja en js/05). Cuando alguien que se veía entra en Sigilo, los que lo estaban
viendo ven un hexágono punteado con «?» **donde estaba al esconderse**, durante 2 rondas. No lo sigue: si se mueve, el «?» se queda donde lo vieron
por última vez. Es la misma regla para los dos lados: un jugador ve el «?» de un creep que se escondió a la vista, y el GM ve el de un personaje. En
la captura, Blanco J2 se escondió adentro de la nube sin moverse, así que el «?» coincidía con donde estaba. Opciones:
(A) dejarlo como está: es lo que se vio, igual que lo ven los jugadores con los creeps (recomendado, por simetría);
(B) que el GM no vea el «?» de los personajes (solo los jugadores ven el de los creeps): el GM no sabe ni dónde se escondió;
(C) que nadie lo vea cuando se esconde adentro de una nube o una niebla (ahí ya no se lo veía bien).

> ✅ **Decidida (dueño, 2026-11-30):** (A), queda como está.

### ✅ P432 — 🔥 Un solo criterio para las zonas que pegan a los que están adentro: al empezar el turno de quien la puso (2026-11-30, dueño + Claude)

**Cómo está hoy** (relevado en el código el 2026-11-30): conviven tres momentos.
1. **En cada Mantenimiento (al pasar de ronda):** Varita del aceite, Varita gemela (Aceite), Arena movediza (y la mayor), Niebla, Farol, Luz flotante.
2. **Al empezar el turno de quien está adentro** (P295, `alEmpezar`): Fogata, Miasma, Muro de fuego, Chorro de lava, Nube tóxica, el terreno en
   llamas, las zonas de Quemadura y Veneno de los creeps y las que arma el GM con el asistente de zonas. Cada uno tira en su turno: la misma zona
   tira varias veces por ronda (una por cada uno que está adentro).
3. **Al empezar el turno de quien la puso:** el Círculo de sanación (sus «pulsos») y las auras (Aura sanadora).
Aparte: al entrar (y en cada paso, las de piso: Muro de fuego, Campo de estática…) pegan siempre, en el momento.

**Propuesta del dueño:** un solo criterio, el 3: la zona pega una vez por ronda, al empezar el turno de quien la puso, a todos los que estén adentro.
Lo de pegar al entrar sigue igual.

**Para definir:** (a) sin orden de turnos (narrativo), o si quien la puso ya no está (muerto, se fue, una zona del GM sin token): ¿al pasar de
ronda?; (b) las superficies que actúan por paso o por estar parado (hielo, aceite, arena movediza) y las de visión (niebla, luz): ¿quedan como están?;
(c) el anuncio: un solo cartel con todos los de adentro, cada uno con su tirada.

> ✅ **Decidida (dueño, 2026-11-30):** sí, el criterio 3 para las zonas que ponen un efecto o hacen daño: al empezar el turno de quien la puso, quien la controla hace su tirada (si tiene) y los de adentro resisten (si corresponde). Al castearla y al entrar sigue igual. «Eso aplica para los pedos tóxicos». A la cola, antes de «🔥 Zonas, todas juntas al final».

### ✅ P433 — 🛡 Piel de hierro desde «+ Estado»: ¿+6 fijo o +(3 + nivel)? (2026-12-01, Claude)
**Decidido (dueño, 2026-12-01): «es 3 + el nivel de quien la castea».** Desde «+ Estado» se pregunta «Nivel de quien la lanza» (viene con el nivel del
personaje en la ficha, el del creep en GM Tools y el de quien la recibe en el mapa; se cambia) y suma 3 + ese nivel (`nivelLanza` en
`comun/estados-presets.js`, `EstadoPreguntas`). La habilidad de creep ya lo calculaba sola con el nivel del creep (se la lanza a sí mismo).
Desde el 2026-12-01 los bonos de un estado de fábrica no se preguntan al activarlo (se usan los del preset; «Editar» los cambia). El preset de **Piel
de hierro** trae +6 a la Defensa y a la Defensa especial, pero su texto dice «+(3 + su nivel)» (nivel 1: +4; nivel 3: +6). Antes se podía poner el
número en la pregunta; ahora sale +6 siempre.
**Para definir:** ¿que el selector calcule 3 + el nivel de quien lo recibe, que vuelva a preguntar ese número, o +6 fijo y se corrige el texto?

### ✅ P434 — ⚔ El arranque del combate y los empates de iniciativa: los detalles (2026-12-01, Claude, sobre el pedido del dueño)
Decidido por el dueño: al pasar a modo combate, un cartel con impacto («¡Empieza la batalla!», espadas que chocan) y una ventana con la tabla de
iniciativa para todos (los jugadores ven los creeps a la vista y los personajes con 0); primero «El GM está tirando iniciativa» (el GM tira la de los
creeps ahí mismo), después cada jugador tira la suya con su botón. Empate: gana el de **más Iniciativa base**; si también empatan en eso, **piedra,
papel o tijera**; se le cuenta al jugador («Sacaste lo mismo que un creep / que <nombre>, pero vos tenés más Iniciativa base: vas primero»).
**Para definir:**
1. ¿Qué tokens entran solos a la tabla? (como «Traer tokens»: todos los del mapa; los creeps ocultos entran pero los jugadores no los ven).
2. ¿Los jugadores ven también a los personajes de los demás en la tabla, o solo el suyo?
3. Las invocaciones que ya están en el mapa: ¿las tira su dueño con su mismo botón?
4. Piedra, papel o tijera: ¿se juega de verdad (cada uno elige en secreto y se muestra a la vez; si es contra un creep, elige el GM) o lo sortea el
   sistema? Entre dos creeps, ¿lo decide el GM?
5. «Iniciativa base»: ¿el número que se tira (sin la Prisa ni el sobrepeso)?
6. Cuando ya tiraron todos: ¿se ordena sola y arranca el combate, o el GM sigue apretando «Iniciar combate»? ¿Y si un jugador no está o no tira (el GM
   tira por él, o escribe el número)?
7. ¿El cartel con sonido? (hoy el juego no tiene sonidos: quedaron para cuando se haga la música).

> ✅ **Decidida (dueño, 2026-12-01):** (1) entran los de siempre: al pasar a Combate el GM ve la tabla y usa «Traer tokens» como hoy; (2) sí, los
> jugadores ven a todos los personajes; (3) las invocaciones las tira su dueño con el mismo botón; (4) el piedra, papel o tijera que ya existe;
> (5) la base es el número que se tira, sin la Prisa ni el sobrepeso; (6) se ordena sola y el GM aprieta «Iniciar combate»; si alguien no está, el GM
> le escribe el número; (7) sin sonido por ahora. Hecho el mismo día (`vtt-hexgrid/js/146-arranque-combate.js`).

### ⬜ P435 — ± ¿La Regeneración y el Arma bendecida también con «− / +» una vez puestas? (2026-12-01, Claude)
Desde el 2026-12-01 los estados que van por stacks (Escarcha, Veneno, Sangrado, Quemadura, Debilitado) se cambian con «− ×N +» una vez puestos (ficha,
GM Tools y mapa). Otros dos del core tienen un número que puede cambiar: la **Regeneración** (cuánto cura por turno; se elige al ponerla) y el **Arma
bendecida** (sus cargas). Hoy, para cambiarlos una vez puestos, hay que sacarlos y volver a ponerlos, o usar ⚙ Editar.
**Para definir:** ¿les sumamos también el «− / +» (la cura por turno y las cargas), o alcanza con Editar?

### ✅ P436 — 🪤 La Cola de carpintero y la Resina de árbol negro: ¿con qué se resiste lo que queda en el piso? (2026-12-01, Claude; ya contado el 2026-11-25)
Al dispararse, se resisten con **Fuerza** (contra 9 la Cola, contra 11 la Resina: «arranca los pies»). Lo que queda en el piso (la zona, una vez por
ronda) se resiste con **Res.CC** contra el mismo número. Parece un error de cuando se armaron. **Recomendado:** Fuerza en los dos.

> ✅ **Decidida (dueño, 2026-12-01): «es correcto, se deben resistir con fuerza».** La zona que queda en el piso también se resiste con Fuerza (catálogo y
> las copias en mochilas y cinturones, `ITEMS_AL_DIA`).

### ⬜ P437 — ⚖ Lo que estaba anotado «a definir en mesa» adentro de las descripciones (2026-12-01, Claude, al limpiar las notas de desarrollo)
Estas dudas estaban escritas en la descripción que ven los jugadores; se sacaron de ahí (limpieza de la cola) y quedan acá:
1. ✅ **Arte de la guerra** (Warrior): sin límite por turno, no dos veces sobre la misma tirada (dueño, 2026-12-12, P464).
2. **Invocar portal** (Mago): los costos (SP 6, No2 3) y la duración.
3. **Temple** (Tanque), **Marca del cazador** (Support) y **Punto débil** (Debuffer): «propuesta a auditar con el grupo» — los críticos nuevos (Crítico frecuente
   baja el rango del crítico, mínimo 2; Crítico potente baja los umbrales del d20).

### ✅ P440 — 🔮 Telekinesis sobre un objeto (una caja): ¿cuánto cuesta y cuánto dura? (2026-12-01, Claude)
El dueño pidió que la Telekinesis agarre cualquier objeto inanimado y lo mueva (lo arraigado, como un tótem, a mano). Claude lo armó así: un arma del piso
queda flotando bajo control (como una arrebatada, con el SP por turno para conservarla); un objeto suelto (una caja) se mueve **una vez**: el costo de la
habilidad (10 SP y 3 No2) más **1 No2 por casilla**, dentro del Rango del mago, y queda ahí (no queda «agarrado» de un turno al otro). Falta que el dueño
lo confirme (¿la caja también queda bajo control y se puede volver a mover pagando solo los No2? ¿sirve para golpear con ella?).
**Costo, decidido (dueño, 2026-12-01):** sobre algo que nadie tiene agarrado (un arma del piso, un objeto suelto) cuesta **5 SP** (y los 3 No2); **10 SP**
cuando hay que arrebatárselo a alguien. Hecho: la Botonera cobra los 10 y se le devuelven 5. El texto de la habilidad, al día.
**Decidido (dueño, 2026-12-01):** «tendría que mantenerse agarrada hasta que el personaje decida soltarla, a los objetos inanimados». Hecho: la caja queda
bajo control (halo e hilo), se mueve pagando No2 por casilla, 1 SP por turno para conservarla, y se suelta con Stun, caído o cuando él decide. Golpear
con un objeto: sin pedido, no se hace.

### ✅ P442 — 🃏 ¿Las WildCards se acumulan? (2026-12-02, para el punto 3 de la cola: que el GM le sume una desde el menú ⋯ del token)
Hoy el descanso las recarga con tope: el normal deja 1 a quien no tiene y el reparador deja hasta 2 (vtt-hexgrid/js/41). Antes de que el GM pueda sumar
una desde el token: ¿se pueden tener más de 2 (o más de 1)? ¿hay un máximo? ¿y el «🃏 Reactivar una» del botón del jugador, también respeta ese máximo?
**Decidido (dueño, 2026-12-02):** «no hay un límite, el master define cuál es el límite»: la recarga automática sigue (1 con un descanso, 2 con uno
profundo) y el GM suma o resta a mano. El jugador no se la reactiva solo: se la pide al GM, que dice sí o no.

### ✅ P441 — 🔮 Telekinesis: ¿es demasiado fuerte usar el Ef.Esp en todo? (2026-12-01, dueño)
Dueño: «tirar efecto especial, que es su stat más alto para todo, puede que sea muy OP… si se te ocurren alternativas, podemos pensarlas». Hoy el
mago usa su Ef.Esp para arrebatar, para el daño del arma flotando y contra el Bloqueo (y su PdG.Esp para pegar). Alternativas que propuso Claude,
para la mesa:
1. **La mitad del Ef.Esp** (redondeado para arriba) contra el Bloqueo y en el daño: sigue escalando con el mago, pero no es su número entero.
2. **El arma pesa:** al Ef.Esp se le resta el Peso del arma (mover un hacha pesada con la mente cuesta más que una daga).
3. **El arma pega como arma:** el daño es solo el del arma (sin sumar el Ef.Esp) y contra el Bloqueo tira los dados del arma (su Peso × su Tipo),
   como si el arma tuviera fuerza propia; el Ef.Esp queda para arrebatar y sostener.
4. **Pagar para empujar:** el Ef.Esp entra solo si el mago paga SP extra en ese golpe (por ejemplo, 1 SP por cada punto que suma, hasta su Ef.Esp).
**Decidido (dueño, 2026-12-01):** «lo que en un ataque normal sumaría fuerza, en este ataque suma la mitad del efecto especial». Hecho: el daño del arma
flotando suma la **mitad del Ef.Esp** (para arriba) y contra el Bloqueo tira la mitad del Ef.Esp; arrebatar sigue con el Ef.Esp entero. Probado: con Ef.Esp 8,
daño «1d8 + 1d4» y 1d4 contra el Bloqueo.

### ✅ P439 — 🔮 Telekinesis: ¿qué tira el mago contra el Bloqueo? (2026-12-01, Claude)
En un ataque común, contra el Bloqueo el atacante tira su Fuerza. Con el arma flotando, Claude puso el **Ef.Esp del mago** (el daño también suma el Ef.Esp en
lugar de la Fuerza). Falta que el dueño lo confirme o diga otra cosa (¿la Fuerza del arma?, ¿el PdG.Esp?).
**Decidido (dueño, 2026-12-01):** «tira su efecto especial. Después vamos a ver cómo lo regulamos» → queda así; el balance, en P441.

### ✅ P438 — 🔮 Telekinesis (Mago): cómo funciona (2026-12-01, dueño + Claude)
**Decidido (dueño, 2026-12-01):** dos usos: arrebatar lo que tiene en la mano un enemigo (un arma, un escudo o un orbe; nada natural) y mover objetos
(narrativo, a mano). **Cuesta 10 SP y 3 No2.** Arrebatar: **Efecto especial contra Fuerza**; lo arrebatado queda en el mapa como un arma en el piso,
con un halo violáceo que gira en espiral y hilos de luz violácea y magenta hasta el mago. **Moverla:** los No2 del mago por casilla, sin salir de su
Rango. **Atacar** (solo con un arma; escudos y orbes solo se quitan): al seleccionar el token del arma, un botón «⚔ Atacar» si hay alguien a su alcance
(contado desde el arma: cuerpo a cuerpo, pegado a ella; a distancia, en su alcance; el mago lo tiene que ver); el duelo: **PdG.Esp contra Evasión**, o
Parry o Bloqueo si el arma lo permite (contra un arco, no); si pega, **daño del arma + Efecto especial**; paga el mago los No2 del ataque y **1 SP por
No2**. **Dura** el resto del turno; al empezar cada turno del mago, **1 SP para conservarla**; si no paga, cae al piso; también cae con Stun o si el
mago cae. **Recuperarla:** quien la quiera agarrar, **PdG contra el Especial del mago** para atraparla y **Fuerza contra el Especial del mago** para
arrancarla, sin No2. (2026-12-01, dueño: «el especial del mago es su efecto especial» → el **Ef.Esp** del mago.) Se programa por etapas (cola).

### ✅ P443 — 🐾 Summoner: la «Inteligencia» del diagrama viejo y el Especial de hoy (2026-12-02, Claude, al adaptar las skills del Summoner)

El diagrama del Summoner es del sistema viejo, donde **Inteligencia** (la «I» de las fichas) y **Especial** eran dos cosas distintas; hoy son una sola
(el Especial). Dueño, 2026-12-02: «en el sistema viejo, inteligencia es lo que hoy llamamos especial… hay que hacer una adaptación ahí».
**Lo que se hizo (provisorio, en los textos sin auditar de comun/skills-clase.js):**
- **Duende aguatero y Flor Deku** (su Especial decía «X»): la I pasa a ser su Especial → Especial 2 y Especial 3.
- **Creep, los 4 elementales y el Transformado** (el diagrama dice «comparte ESP con el summoner» / «conserva el mismo Especial»): se dejó **el
  Especial del summoner**, y entre paréntesis la Inteligencia del diagrama (7, 5 y 9).
**Para decidir:** en esos tres casos, ¿usan el Especial del summoner o el número de la vieja Inteligencia (7 / 5 / 9)? Y si es el del summoner, ¿la
Inteligencia vieja se traduce en otra cosa (un bono, más armamento natural) o se descarta?
**✅ Decidido (dueño, 2026-12-05):** el Creep, los Elementales y la Transformación usan **el Especial del summoner**; la Inteligencia vieja se
descarta. Los demás números se adaptan: cada criatura tiene sus stats y de ahí salen sus números, como un creep de hoy (ver `docs/lista-de-diseno.md`, Summoner).

### ✅ P444 — 🎲 Repetir una tirada que se cargó a mano con un número (2026-12-03, Claude, al probar el cuadro que espera)

El Enyetar, el Golpe de suerte y el Mal de ojo **vuelven a tirar los dados** de la tirada elegida. Si esa tirada se cargó con «Elegir manualmente» y
un **número** (por ejemplo, alguien tiró dados de verdad y escribió «6»), no tiene dados guardados: la «repetición» vuelve a dar el mismo número
(«6 y 6 → queda 6»), sin avisar. Si se escribió una fórmula («1d8+1»), sí se vuelve a tirar.
**Para decidir:** en ese caso, ¿qué hacemos? Opciones: (a) tirar los dados de esa tirada (la fórmula del stat: 1d8+1 para la Fuerza del Warrior);
(b) pedirle a quien la repite que escriba el número nuevo a mano (como la primera vez); (c) dejarlo como está, pero avisar «esa tirada se cargó a
mano: repetila a mano». Sin decidir, no se cambió nada.
**✅ Decidida (dueño, 2026-12-04): la (a)** — se tiran los dados de esa tirada (la fórmula del stat). A la cola de programación.


### ✅ P445 — 🚫 Qué estados son «mágicos» (los que saca la Anulación) (2026-12-03, dueño: «no tengo muy claro cuáles estados son mágicos y cuáles no; tampoco recuerdo haberlo definido»)

La Anulación (Debuffer de creep y de jugador, Pergamino y Varita de la anulación) le saca al blanco **un estado bueno mágico** que elige quien la usa
(dueño, 2026-11-01 y 2026-11-02). **Qué cuenta como mágico no lo definió el dueño**: la lista la armó Claude el 2026-11-01 al programarla
(`ESTADOS_MAGICOS` y `Combatiente.esEstadoMagico`, en `comun/combatiente.js`). Hoy cuenta como mágico un estado **bueno** que esté en esta lista:
- **Protección:** Shield, Escudo especial, Barrera, Armadura arcana, Espejo, Espinas, Endurecido.
- **Bendiciones y potencia:** Bendecido, Arma bendecida, Empower, Carga arcana, Pila pila, Adrenalina, Afortunado, Llama de Fénix.
- **Movimiento:** Acelerado, Levitando.
- **Inmunidades:** Inmunidad a CC, Inmunidad mental.
- **Armas elementales:** Arma ígnea, helada, eléctrica, ácida, venenosa, luminosa, siniestra.
- Cualquier estado con la marca `magico` (pensada para los estados que cree la mesa; ningún estado de fábrica la usa).

**No** cuenta: lo físico (pociones de cuero, Piel de hierro, Inmune a lo tóxico, Frenético, Sprint…), los estados malos (veneno, sangrado, aturdido…)
y lo que sale del equipo o de una pasiva.
**Para decidir:** revisar la lista estado por estado: cuáles son mágicos, cuáles físicos y cuáles dudosos; y si lo del equipo o las pasivas puede
anularse. Hasta que se decida, queda como está.
**Dueño (2026-12-04): «ponela al final de la cola»** — revisarla con él cuando llegue su turno.
**✅ Decidido (dueño, 2026-12-04): «No se quita ningún estado de manera automática. Al poner anulación se abre un menú de todos los efectos que
tiene ese personaje en ese momento, con una aclaración de definí con la mesa cuáles son mágicos y listo. Se discute en la mesa, se elige un estado,
se borra ese estado.»** Aplicado en vtt-hexgrid/js/13 (`anulaLista`, `ANULA_PREGUNTA`): la lista son todos sus estados activos, buenos (✨) y malos
(☠), menos lo que sale solo del equipo o las pasivas (vuelve igual); siempre pregunta, aunque tenga uno solo. `Combatiente.esEstadoMagico` ya no
decide nada en la Anulación (queda para el Disipar y lo demás que lo use). Probado con clics: el Warrior anuló el Sprint de Blanco J1 (que tenía
un escudo mágico, Sprint y Veneno).

### ✅ P446 — 🐈‍⬛ El Enyetar (y el Golpe de suerte) sobre un daño con un dado de más: ¿se repite también ese dado? (2026-12-03, Claude, al probarlo con clics)

Probado con clics: el Rango · Tirador le dispara a Blanco J1 con la **Ballesta de primer tiro** (2d6+3, y el primer disparo del combate suma **+1d6**):
salió 6, 6 y el dado de más 6 → 21. Blanco J1 le echa la yeta al daño desde su 🐈‍⬛ y gana: se repiten **solo los dos dados del arma** (1 y 1) y
**el dado de más queda en 6** → 1 + 1 + 3 + 6 = 11. Hoy el programa trata a ese dado como un bono fijo (como el «por la espalda» o el estandarte), y
en la Mesa se ve «2d6+2d6 [6, 6, 1, 1]», sin el dado de más. Lo mismo pasa con el 🧚 Golpe de suerte y con los otros «+N dados» de los arcos.
**Para decidir:** (a) se repiten **todos** los dados del daño, el de más incluido (en el ejemplo, 1 + 1 + 3 + 1 = 6), y la Mesa los muestra todos;
(b) se deja como está (el dado de más es aparte y no se repite). Recomendación de Claude: (a), porque es una sola tirada de daño.
**✅ Decidido (dueño, 2026-12-03): (a).** Aplicado en `Duelo.enyetarTirada` (comun/duelo.js): el dado de más (`ataque.tiro.dado`) se repite con
los del arma, para el Enyetar y el Golpe de suerte; la fórmula muestra el dado nuevo y la Mesa, los tres. Prueba automática «🏹 P446» y con clics:
21 → 6 (1, 1 y 1).

### ✅ P447 — 🛢 Cómo se ve la mancha de aceite en el mapa (2026-12-03, la cola: «Revisar la mancha de aceite»)
Lo que deja aceite en el suelo: la **Varita del aceite**, el modo «Aceite» de la **Varita gemela** (una zona de 7 casillas, 2 turnos: Res.CC contra el
Ef.Esp de quien la usa, si pierde queda Sentado) y la trampa **Aceite resbaladizo** (flor de 7, deja una zona 3 turnos: Agilidad contra 7 o Sentado).
**Hoy:** la de las varitas sale **verde** (el color que el mapa le pone a toda zona con un estado: el mismo del veneno y de la Nube tóxica); la de la
trampa, **mostaza** (su color propio). No tienen un dibujo propio como el hielo (cristal) o el agua (charco).
Propuesta (boceto mostrado al dueño): **A** — un charco oscuro, de forma irregular como el agua, con un brillo tornasolado que lo cruza; **B** —
hexágonos ámbar con una franja de brillo y gotitas. En los dos casos, el mismo dibujo para las tres fuentes.
Dudas aparte (no se tocan sin decisión): (1) las dos reglas distintas (Res.CC contra Ef.Esp en las varitas; Agilidad contra 7 en la trampa) ¿quedan
así?; (2) ¿el aceite se prende con el fuego (como el agua se seca)? Hoy no pasa nada.
Recomendación de Claude: **A** para el dibujo; (1) y (2) quedan como están hasta que se decida.
**✅ Decidido (dueño, 2026-12-03):** **A, el charco**, con estos pedidos: la orilla **con curvas grandes y redondas, nada de ángulos** («la
sensación de un líquido espeso y denso»), y el reflejo tornasolado **ondulado, siguiendo la forma del charco** (como las franjas arcoíris de una
mancha de aceite real, no una franja recta). (1) **Siempre se tira Agilidad** para no resbalarse, en las tres fuentes (en las varitas cambia la
Res.CC por la Agilidad). (2) **El fuego prende el aceite**: pasa a ser un **charco de aceite encendido** con **exactamente el mismo efecto que el
napalm** (el piso de la Mina napalm: pega al entrar, por cada paso adentro y al empezar el turno adentro) y con su mismo dibujo.
Boceto 2 (curvas grandes + franjas tornasoladas onduladas, en el mapa) mostrado al dueño el mismo día.
Para confirmar con el dueño al programarlo: contra qué se tira la Agilidad en las varitas (Claude propone: contra el Ef.Esp de quien la usa, como
hoy la Res.CC); cuánto dura el aceite encendido y cuánto daño hace (Claude propone: lo del piso de la Mina napalm, 1d6 por 3 turnos) y si mientras
arde sigue haciendo resbalar; qué lo prende (Claude propone: cualquier fuego que lo toque: una zona de fuego, la Bola de fuego, la Mina napalm).
**✅ Confirmado (dueño, 2026-12-03):** la Agilidad de las varitas va contra el Ef.Esp de quien la usa; mientras arde solo quema (no hace resbalar);
lo prende cualquier fuego que lo toque; el daño es el del piso de la Mina napalm (1d6 de fuego). **Duración: la que le quede a la mancha al
prenderse** (si le queda 1 turno, arde ese turno). Boceto 2 aprobado («la captura me gusta»); se le mandó un video con el movimiento.
**✅ Aplicado (2026-12-03):** vtt-hexgrid/js/50 (`esAceite`, `aceiteDibujar`, `aceiteRevisarFuego`), comun/catalogo.js (las dos varitas con Agilidad;
la trampa con Agilidad también en lo que deja), comun/trampas-base.js (la trampa base del GM: Agilidad contra 8) y `ITEMS_AL_DIA` (comun/combatiente.js).

### ✅ P448 — ❤ La vida máxima y la Vida extra: la lista y qué hacer con el equipo (2026-12-03, la cola: «Revisar sube la vida máxima vs da Vida extra»)
**Suben la vida máxima (Hp.Max):** la Con (5 por punto); la pasiva Robustez (+5); el equipo — 41 piezas de armadura, cabeza, piernas y pies (+5 a
+35: Gambesón del veterano +35, Peto del gigante +30, Yelmo del sobreviviente y Capucha de crin de chupacabras +20…) y el Anillo de Vitalidad
Extendida (+5); el Anillo maldito del berserker la baja (−5); los estados de las Pociones de Vitalidad Extendida (+10/+20/+30, 4 turnos) y de los
Pergaminos (+10/+20/+30 hasta el fin del combate; el grupal, +10 3 turnos). El Estandarte usa Hp.Max para su propia vida.
**Dan Vida extra (vida por encima del máximo, una sola barra «Vida extra N», tope en % del máximo, P354):** el Relicario de sangre (lo que la
curación pasa del máximo), Drenar vida y la Sanguijuela (lo que roban y sobra), el Anillo de la siesta (10 al descansar), cargada a mano, y las
habilidades de creep que dan «Vida extra» (Bendición escamosa, Escudo arcano y las de exceso). Aparte, como escudos que solo frenan un tipo de daño:
el Anillo del escudo de la mañana (8, solo especial) y el Anillo del sereno (8, solo físico); y los escudos de las pociones (Cuero Duro, Piel de
Cristal, Aguante, Escudo especial), que son una barra aparte que se gasta.
**¿Alguno del lado equivocado?** Claude no encontró ninguno: todo lo que dice «vida máxima» sube el Hp.Max y la Vida extra nunca lo toca.
**Lo que queda por decidir: el equipo.** Hoy, al sacarse una pieza que da vida, un personaje queda por encima del máximo (35/25) y al ponérsela no
sube (25/35); un creep o una invocación llenos siguen llenos y, si no, se recortan. Los estados ya siguen la P386/P404 (suben al llegar, bajan al irse).
Opciones: (a) dejarlo así; (b) como los estados: sube al ponerla y baja al sacarla (piso 1) — ojo, con el piso de 1 se puede ganar vida sacando y
poniendo la pieza estando herido (5 de vida, sacarse +10 → 1, ponérsela → 11); (c) **como la Con**: al sacarla, si la vida queda por encima del
nuevo máximo, se recorta al máximo (35/35 → 25/25; 20/35 → 20/25); al ponérsela no sube (25/35, hay que curarse). Igual para personajes, creeps e
invocaciones. **Recomendación de Claude: (c)** — no se puede aprovechar, es como la Con y deja la vida por encima del máximo solo para la Vida extra.
**✅ Decidido (dueño, 2026-12-03): la C.** **Aplicado el mismo día:** el personaje (FichaCalculo.vidaEstadosAlDia: si la vida quedó por encima del
máximo por algo que no es un estado, se recorta), los creeps (CreepCalculo.vidaAlDia y GM Tools al equipar/quitar) y las invocaciones (la ficha, al
equipar/quitar/guardar una pieza): `Combatiente.vidaTrasMax(…, {equipo: true})`. Quedó elegido, cambiable: en un creep las **pasivas** que se suman
en vivo siguen la misma regla (en GM Tools, al agregarle una pasiva, como siempre: lleno sigue lleno); un creep recién armado sale lleno. Probado en
vivo con Blanco J1 (50/50 → anillo +10: 50/60 → curado 60/60 → se lo saca: 50/50).


### ✅ P449 — 🙈 La zona de un aliado le pega con dados a un jugador escondido: el GM ve el duelo entero (2026-12-03, Claude, al probar el Chorro de lava)

Probando la cola («🌋 el Chorro de lava sobre un escondido»): Blanco J2 tira la Varita del chorro de lava y el camino pasa por Blanco J1, que está en
Sigilo. A J1 le sale su cartel y el daño entra bien (50 → 48), pero **ese daño lo tira Blanco J2 en un duelo que ve todo el mundo**: en la pantalla
del GM se abre el cuadro completo («Blanco J2 → Blanco J1 · 2 de daño entró a la vida de Blanco J1») y en la Mesa salen las líneas con los nombres,
mientras el mapa del GM muestra un «?» justo en esa casilla. Con la zona de **un creep** ya está resuelto (P342 y P345: el GM no ve nada y el daño lo
tira la pantalla del escondido); con la zona de **un jugador** (un aliado del escondido) no, y la regla («lo que no debería saber es dónde») se rompe.
Opciones: (a) dejarlo así (lo tira quien puso la zona, a la vista); (b) como la P345: el daño lo tira la pantalla del escondido y lo ven solo él y sus
aliados (recomendado: es la misma regla, y quien puso la zona es un aliado, así que igual lo ve); (c) que lo siga tirando quien puso la zona, pero en
un duelo oculto (solo lo ven los aliados y el GM con 👁). Mientras tanto, (a). No toqué nada.
**✅ Decidida (dueño, 2026-12-04): la (b)** — como la P345: el daño lo tira la pantalla del escondido y lo ven solo él y sus aliados. A la cola de programación. Lo de «Alguien» (abajo), a la cola para revisarlo.
De paso: si es el GM quien oculta a un personaje (el 🙈 del token, no el Sigilo), el cartel de la zona en la pantalla de **su propio jugador** dice «le
toca a **Alguien**» en vez de su nombre. ¿Lo cambio para que en su pantalla diga el nombre?

### P450 · Humanoides y «humanos»: separar las criaturas primitivas de las razas civilizadas (dueño, 2026-12-04) — abierta
El dueño: «humanoides» son los subhumanos (algún lenguaje, muy primitivos: kobolds, goblins); lo que hoy se llama «humano» son las razas
(humanos, elfos, enanos…), y hay que buscarle otro nombre («humano» queda raro para un elfo; «razas superiores» suena racista).
Hoy en el código: el tipo de criatura `humano` (oro completo, robo 1d12, 60 % de dejar un consumible) lo tienen solo las 36 líneas de
`docs/creeps-humanoides.md`; los 112 creeps base son todos `humanoide` (oro a la mitad, robo 1d6, 45 %), también los bandidos, ballesteros,
brujas, druidas, cultistas y sacerdotes, que serían de la otra categoría. Falta: (1) el nombre nuevo (propuestas: **civilizado**, pueblo, gente);
(2) reclasificar los creeps base (bandidos, brujas, cultistas… → civilizado; goblins, kobolds, hombres cabra… → humanoide; ¿ogro, troll,
gigante, hadas, duende?). Referencias: AD&D separaba los *demi-humans* (elfos, enanos, medianos) de los *humanoids* (goblins, kobolds, orcos);
D&D 5e los junta a todos en Humanoid y en 2024 cambió «race» por «species»; Tolkien habla de los Pueblos Libres.
Dueño (2026-12-04): ogro, troll y gigante → **humanoides**; «civilizado» no lo convence (pidió más nombres: «personas que tienen una economía»).
**Por ahora (dueño, 2026-12-04): «Humanos+»**, con la explicación al pasar el mouse (`CreepCalculo.tipoNombre` / `tipoAyuda`: el menú del tipo en
GM Tools, el «Ver» del creep y las etiquetas de la biblioteca). El valor guardado sigue siendo `humano`. **Sigue abierta**: el nombre definitivo,
qué son las hadas y el duende ladrón, y reclasificar los creeps base (bandidos, brujas, cultistas… hoy figuran como humanoides).
**El oro, por detrás (dueño, 2026-12-04)**: cada tipo ya trae el oro que deja (Humanos+ completo, humanoides la mitad, los demás nada) y no se
explica en ningún lado; en «otros…» el GM marca **«Deja oro»** (`sc.dejaOro`: el completo). `CreepCalculo.tipoOro` (lo usan el oro sugerido y el robo).
**Más decisiones (dueño, 2026-12-04)**: el nombre queda «Humanos+» por ahora (con su explicación); **feérico** es un tipo nuevo (hadas, duendes:
«criaturas mágicas que no se valen de la economía», dejan poco oro = la mitad, como los humanoides); los creeps base civilizados pasaron a
Humanos+ (bandidos, ballesteros, cazadores, tramperos, brujas, druida, arquero silvano, acólitos, sacerdotes, cultista, vigía, guardián de sellos,
minero poseído, zapador) y Duende ladrón, Hada rencorosa y Reina de las hadas oscuras a feérico. Los chamanes de las galerías y del viento
siguen humanoides (tribales). Queda abierto solo el nombre definitivo.

### P451 · La Enredadera: ¿atrapa al cruzarla o solo donde termina el movimiento? (Claude, 2026-12-06) — ✅ decidida
Hoy (como las demás zonas con duelo) atrapa a quien **termina** su movimiento adentro viniendo de afuera; si solo la cruza, paga los 2 No2 por paso
pero no tira. Tampoco cuenta el paso que **entra**: los 2 No2 se cobran por cada paso que **sale** de una casilla de la enredadera (el mismo criterio
que la arena movediza). Opciones: (a) dejarlo así; (b) que al pisar la primera casilla se frene y tire ahí (más fiel a «atrapa al entrar», pero corta el
movimiento a la mitad); (c) cobrar también el paso que entra.
✅ **Dueño (2026-12-06): la b.** El rival que entra se frena en la primera casilla de la enredadera que pisa (cobra solo hasta ahí) y tira ahí: `frena` en el
zonaEstado; `enredaderaCorte` (vtt js/151) corta la ruta al soltar el arrastre (js/06). Los 2 No2 siguen siendo por cada paso que sale de una casilla.

### ✅ P452 · 🎲 Creep al azar (Summoner): ¿cuánto cuesta? (Claude, 2026-12-07)
**✅ Decidido (dueño, 2026-12-07): 5 SP y 1 No2** («5 CPI y 1 litro», dictado). Aplicado en `comun/skills-clase.js`.

El dueño pidió una habilidad nueva del Summoner que invoca un creep de nivel 1 al azar de toda la bolsa (Invocar Creep queda en pausa). No se dijo el
costo: quedó **10 SP y 1 No2** (lo de Invocar Creep en el diagrama), y mantenerlo como las otras (1 No2 por su turno, 1 SP al empezar el turno del
summoner). **Para decidir:** el costo en SP y No2 (al ser al azar, ¿más barato que elegirlo?).

### ✅ P453 · 🌀 Invocar Elemental: lo que quedó para ajustar (Claude, 2026-12-07)
**✅ Respondida (dueño, 2026-12-07):** 1 «dale» → programado el **Golpe de tierra** (habilidad del elemental de tierra: cono al frente, su Fuerza
contra la Agilidad de cada rival; al que no la iguala, 2d10 —el de su puño— y Sentado; 2 No2 suyos; probado en el mapa). 2 «sí» (el puño de peso 2
con el dado de su Tipo queda así). 3 y 4 «está bien» (1 de resistencia a crítico; la Res.M sale de sus stats). Lo 5, sin objeción.

Programado «así, y lo ajusto después» (dueño). Quedaron interpretaciones a confirmar:
1. **La Tierra**: «ataca con daño en área de cono y deja sentado si gana Fuerza / Agilidad» quedó ✋ a mano (sus puños pegan normal). ¿Lo programamos?
   ¿Cada golpe en cono, o una habilidad aparte?
2. **«Puño +2 (×2)»**: se tomó como un arma natural de peso 2, del dado de su Tipo del diagrama (Tipo 1 = d4 … Tipo 4 = d10). ¿Qué es el «×2»?
3. **«Reduce críticos»**: quedó en 1 de resistencia a crítico (Tipo 1–3; la Tierra, todos). ¿Cuánto?
4. **Res.M 7** del diagrama: no se aplicó (sale de sus stats como en cualquier invocación).
5. **La explosión** se resolvió como duelo (Especial × 2 contra la Res.Mt de cada rival, el daño la diferencia), como la Nube de mosquitos, y no
   como una cuenta fija.


### ✅ P454 · 🎲 Creep al azar: ¿de qué bolsa sale? (dueño, 2026-12-07)
Salía de toda la bolsa de nivel 1, y la mitad eran personas (le salió una «Espada de alquiler novata», un mercenario). Opciones: dejarlo, sin
personas, por zona, por tipo de criatura, zonas parejas. **Decidido (dueño, 2026-12-07): «la 2», y enseguida: «yo sumaría también humanoides, solo quitaría
humanos»** — salen todos menos los de etiqueta `humano` (`creepEsCriatura` en `comun/ficha-acciones.js`): 43 de los 88 de nivel 1. Quedó la idea de sumar después la elección del tipo de criatura (bestia, planta…) pagando algo más.

### 🟡 P455 · 🐾 Bonos del armamento natural: del arma y de la armadura (dueño, 2026-12-08)
Dueño: «que el arma pueda tener un bono… vamos a sumarle un punto de armamento natural y la posibilidad de agregarle un bono por un punto»; y
«lo mismo bonos de armaduras… resistencia elemental, cosas así». Propuesta (vara: un arma o armadura **común** del catálogo; los números van
siempre, los controles y lo que se acumula, con chance):
- **Arma, por tipo:** T4 Lisiado 25 % ✔ · Crítico potente +2 ✔ · Veneno 1 stack siempre · PdG de oportunidad +1. T6 Sangrado 25 % 3 turnos ✔ ·
  Crítico frecuente +1 ✔ · Parry +1 · Iniciativa +1. T8 Rompe armadura 33 % ✔ · Bloqueo +1 ✔ · Derribar 25 %. T10 Demora 33 % ✔ · Bloqueo +1 ✔ ·
  Pajaritos 25 % · Derribar 25 % (sin Aturdir: en las armas, desde Buena). Cualquiera: +1 al daño ✔ · +1 al PdG.
- **Armadura natural:** Res. a un elemento +2 (fuego, hielo, eléctrica, tóxico, ácido, luz o siniestro; las comunes traen +1 junto a otras cosas)
  · Res. a control +1 · Vida +5 · Regeneración 1 por turno · Res. a crítico de todos los tipos… (ver la respuesta).
- **Decidido (dueño, 2026-12-08), lo del arma ✅ programado:** «los bonos que sugerís para cada tipo me gustan. Los que estén disponibles para todos
  también»; **hasta 2 puntos en bonos de arma, y se acumulan** (33 % → 66 %); al tipo 4 se suma **Perfora armadura** (+1 por punto); la
  **Transformación también**. +1 punto de armamento: Invocación 7, Transformación 11 (`Transformacion.BONOS_ARMA`, `armaBonos`).
  ✅ (dueño, 2026-12-14: «me parece bien») **Todos los bonos sirven para cualquier arma**: primero los de la familia de su Tipo de dado (con ★), después
  los generales y al final los de las otras familias (`Transformacion.bonosDeTipo`, `deLaFamilia`).
- **Sigue abierto:** la armadura natural (qué bonos y cuántos puntos; ¿suma otro punto?) y el reparto de atributos de la Transformación (36). Antes: uno solo o varios (1 punto cada uno); si la Transformación también suma el punto (10 → 11), el bono y el
  reparto de atributos (36).

## P456 · ¿Qué papel juega el Especial en los creeps que usan cooldown? (2026-12-10) ✅

Dueño: «el CD es para no usar SP, pero un poco inhabilita el efecto del stat especial en creeps… ¿habrá alguna forma de que el stat especial juegue
algún rol en los cooldowns de los creeps?». Hoy un creep con turnos de espera no usa su SP (Especial × 3) para nada: el Especial solo le da PdG.Esp,
Ef.Esp y resistencias. Opciones propuestas (Claude recomienda la A):
- **A. Apurar con SP**: cuando una habilidad está en espera, el creep puede pagar su costo en SP (el «2 SP» que ya dice cada habilidad) y usarla igual;
  la espera arranca de nuevo. El SP es el de siempre (Especial × 3, recupera la mitad del Especial por turno). Más Especial = más veces que se saltea la espera.
- **B. El Especial acorta la espera**: con Especial alto, −1 a todos sus cooldowns (mínimo 1).
- **C. Tirada en el Mantenimiento**: tira su Especial contra un número; si gana, una habilidad baja 1 turno más de espera.
- ✅ **Decidido (dueño, 2026-12-10)**: la A, así: «que pueda pagar el costo en SP de la habilidad para bajarle en 1 el valor del CD. También le sumaría
  que los creeps no regeneren SP». **Programado**: botón «💧 −1 · N SP» al lado del CD de cada habilidad en espera (Acciones del mapa y GM Tools;
  `CreepAcciones.apurarConSp` / `cdMod(…, 'sp')`); el SP del creep (Especial × 3 + equipo) ya no se recarga por turno con cooldowns, solo al Pasar de
  día (descansó); el SP se ve siempre en la cabecera. Los de **modo SP** (magos, supports) **sí** siguen recargando la mitad del Especial por turno
  (dueño: «en modo "sp" sí se regenera por turno»; y sobre el Pasar de día: «igual los creeps aparecen sólo en una pelea, no pasan de día»).
- ✅ **Ajuste (dueño, 2026-12-10)**: «que eso se pueda hacer una vez por turno, un solo punto, en el momento del inicio del turno, en el mismo menú donde se
  muestra la regeneración, la baja de CD de estados y eso». **Programado**: se sacó el botón «💧 −1» de las Acciones; al empezar el turno de un creep (en
  el orden de turnos), si tiene SP y alguna habilidad en espera, al GM le sale el cartel «▶ Empieza el turno de X» con lo que pasó y un botón por
  habilidad («💧 Nombre: espera 2 → 1 · N SP»); se elige una o «No apurar» (`CreepAcciones.apurables`, la marca `apuroClave` = la clave de ese inicio de
  turno; vtt-hexgrid/js/04 `creepApurarOfrecer`). Fuera del orden de turnos no se puede.
- ✅ **Costo (dueño, 2026-12-10)**: «el valor de SP para acelerar debería ser el doble al valor de SP "normal", el que constaría en el "modo SP"»: apurar cuesta **el doble** del SP de la habilidad (`CreepAcciones.costoApurar`).
- ✅ **Ajuste (dueño, 2026-12-11)**: «que sí se regenere SP… que no sea solamente una habilidad por turno, sino a cualquier cantidad de habilidades,
  pero solamente una vez por turno. A la misma habilidad no se le puede acelerar 3 puntos. Y que las varitas que cuestan SP no tengan cooldown, que se
  paguen con SP». **Programado**: (1) los creeps con cooldowns también recargan la mitad de su Especial en SP al empezar cada turno (`mantenimiento`);
  (2) al empezar el turno se pueden apurar **todas** las habilidades en espera que quiera, **−1 cada una, una sola vez por turno** (la marca
  `apuroClave` pasó a cada habilidad; el cartel deja elegir una tras otra y cierra con «Listo»); (3) las **varitas** (armas especiales) de un creep
  en modo cooldown se pagan con **SP**, sin espera (`pagaConSp` en comun/creep-acciones.js; `ESPERA_POR_SP` queda sin uso).
- ✅ **Costo, corregido (dueño, 2026-12-11)**: «todas las habilidades de script tienen un costo en cooldown y SP, y el costo de SP es el costo de aceleración… en modo cooldown cuesta tanto SP acelerarlo y cooldown tanto»: apurar cuesta **el mismo SP** de la habilidad (ya no el doble; `CreepAcciones.costoApurar`), y en modo cooldown la tarjeta lo muestra («· apurar N SP», `CreepCalculo.costoHabTxt`). Los costos de cada habilidad no cambian.

## P457 · ¿Un creep con arma natural puede hacer Parry? (2026-12-10) ✅
- ✅ **Dueño, 2026-12-10**: «si se puede o no va a terminar siendo muy circunstancial, así que hay que dejarlo habilitado y que el GM decida en cada caso
  si se puede o no». El botón de Parry sigue disponible también con armas naturales (aguijón, garras, mandíbulas…); no se bloquea.

## P458 · Todas las habilidades de creep, +1 al cooldown (dueño, 2026-12-10) ✅
- ✅ «Todas las habilidades de creep que ya están cargadas con su CD, le sumaría en 1 el valor de CD». **Programado**: `armarHab` (comun/creeps-base.js)
  suma `CD_MAS = 1` a toda habilidad que tenga cooldown (las de 0 siguen en 0) y pone al día los textos («cooldown 3» → «cooldown 4») en el detalle,
  el resumen del ataque y las reglas; la biblioteca de habilidades de creep (comun/skills-creep-base.js) muestra el número nuevo. Las recetas guardan el
  de antes: el +1 lo pone siempre `armarHab`, así vale para el pool, el bestiario y los creeps viejos de fábrica.
- Lo que **ya está puesto en una partida** (creeps guardados en Firebase) queda con su cooldown de antes; si se lo quiere al día, se vuelve a cargar
  el creep desde la biblioteca. Excavar (bajo tierra) queda en 4 para los creeps.

## P459 · Toda nube de gas explota con el fuego (dueño, 2026-12-10) ✅
- ✅ «Dejaría como regla que cualquier nube de gas explote al contacto con el fuego». Empezó con la Nube de metano de la 💨 Luciérnaga de gas. **Programado**
  en `vtt-hexgrid/js/162-gas-explota.js`: la pantalla del GM mira cada 1,5 s; si una zona de fuego (una chispa, un Muro de fuego, una molotov, el napalm,
  el aceite encendido) toca una casilla de la nube, la nube se va y todos los que estaban adentro, amigos y enemigos (también quien la puso), reciben
  **2d6 de fuego** (lo frenan la Defensa especial y la resistencia al fuego), en un área sin tirada con el centro en la nube.
- **Qué cuenta como gas** (por el nombre, `ZonaDetalle.esGas`): la Nube tóxica, los Pedos tóxicos, la Nube de metano, la Nube de veneno, el Gas
  somnífero, el Gas adormecedor (todo lo que diga «gas») y el miasma. **No son gas**: la niebla, el humo, las esporas, el polen, los mosquitos, la
  sílice, la estática y el vapor. Una trampa de gas cuenta recién cuando se disparó y dejó la nube. «Ver detalle» de la zona lo dice («💥 Fuego»).
- ✋ A mano: un golpe de fuego que no deja fuego en el piso (una espada de fuego, la Llamarada) no la prende solo; lo decide la mesa.
- Abierto, si se quiere: ¿2d6 para todas, o según el tamaño o el tipo de gas? ¿El Anillo de miasma (un aura que sigue al token) también? Hoy no.

## P460 · Las habilidades de creep que usan el Especial cuestan más SP (dueño, 2026-12-11) ✅
«Todas las habilidades que tengan el stat especial y sus derivados como parte de su potencia o de su probabilidad de golpe tengan un coste de SP más
alto que los skills que no se valen del mismo. Porque los skills que se valen de especial van a tener más disponibilidad de maná» (el SP de un creep
es su Especial × 3). Relevamiento (2026-12-11, las 214 auditadas): las 67 que usan PdG.Esp, Ef.Esp o el Especial cuestan 3,4 SP de promedio; las 147
que no, 2,5 (la mayoría, 2). Doce de Especial cuestan 1 o 2: Escalofrío, Espina tóxica, Punzada mental, Transfusión sanguínea (1); Aguja siniestra,
Descarga arcana, Feromona de alarma, Señalar la presa, Smite, Chasquido de mandíbulas, Rugido, ¡Tu vieeeja! (2). Propuesto: (A) piso de 3 SP para
las de Especial (cambian esas doce) o (B) +1 SP a todas las de Especial. Falta que el dueño elija.
**Decidido en parte (dueño, 2026-12-11)**: «lo del mínimo de 3 SP me gusta», con excepción para las que usan creeps que no se valen del Especial en
su build. Aplicado (3 SP): Escalofrío, Espina tóxica, Punzada mental, Transfusión sanguínea, Aguja siniestra, Descarga arcana y Smite (las usan el
Maldito, el Ladrón de fuerzas, el Tóxico, Control mental, el Mago del rayo y el Sanador: Especial 12 a 19). Las copias guardadas en una partida conservan
su costo. **Cerrado (dueño, 2026-12-11: «me cerrás por ahora tu propuesta»)**: ¡Tu vieeeja!, Rugido y Chasquido de mandíbulas quedan en 2 SP como excepción (provocar es el trabajo del tanque, de poco Especial); Señalar la presa y la Feromona de alarma suben a 3 SP. Lo que se había listado para revisar: ¡Tu vieeeja! (Escudero, Muralla con púas, Guardaespaldas… Especial 3–4), Rugido (Oso pardo joven,
Especial 4), Chasquido de mandíbulas (Escarabajo de cobre, Especial 4) y Señalar la presa (ningún creep; su versión de bestia, la Feromona de alarma,
la usa la Abeja obrera, Especial 12).

## P461 · Los botones de Flash arriba del mapa: cuántos y con qué emoji (dueño, 2026-12-11) — ✅ decidida y hecha (2026-12-11)
«Si son tantas y cada una tiene su propio botón… tiene una proyección al infinito… mostrar n cantidad de botones… y después agruparlas… puede que
tengamos que repetir emojis… para habilidades que tengan efectos dentro de un mismo universo conceptual.» Hoy: los creeps ya van agrupados (un solo ✨
«Flash de creep» que abre la lista, más 🧿 Mal de ojo y 🤺 Desarmar aparte, vtt-hexgrid/js/71, 60, 62); los personajes tienen un botón por habilidad
solo para cuatro (🛡️ Blindaje, 🫧 Shield, 🗿 Estoicismo, 💥 Shockwave, js/61) y las otras Flash (Sonic Boom, Temblor subterráneo) se usan desde la
Botonera; aparte, los de repetir o sumar a una tirada (💪 Empower, 🐈‍⬛ Enyetar, 🧚 Golpe de suerte, 🃏 Wildcard). Propuesto: un botón por familia
con emoji compartido (escudos, ondas, repetir tirada, potenciar…) y, pasado un tope, un solo ⚡ que abre la lista.
**✅ Decidido (dueño, 2026-12-11): «familia y un tope».** Hecho en `vtt-hexgrid/js/61-botones-flash.js`: un botón por familia —🛡️ Protección
(Blindaje, Shield, Estoicismo), 💥 Onda (Shockwave, Sonic Boom), 🐂 Arremetida (Takle)—; con una sola habilidad lista la usa directo, con más abre
la lista. Tope de 6 botones arriba del mapa: si se pasa, las familias y el ✨ de los creeps se juntan en un solo ⚡ con todas. Los que modifican
tiradas (💪 Empower, 🐈‍⬛ Enyetar, 🧚 Golpe de suerte, 🧿 Mal de ojo, 🃏 Wildcard) no se agrupan: siguen sueltos y en el cuadro del duelo. Temblor
subterráneo sigue en la Botonera (necesita estar bajo tierra) y las reacciones del duelo (Contraataque, Desarmar, Parry a distancia…) siguen ahí.

## P462 · Cuánto cuesta apurar una habilidad de creep en modo espera (dueño, 2026-12-11) ✅
- Duda del dueño: la recarga de SP de un creep es la mitad de su Especial (y su máximo, Especial × 3); con Especial 10 recarga 5, y apurar una habilidad
  de 3 SP todos los turnos no se le terminaba nunca. Se ofrecieron: el doble del SP de la habilidad, recargar un cuarto del Especial, o dejarlo así.
- ✅ **Dueño, 2026-12-11**: «acelerar siempre cuesta un valor igual a tu especial. Para todas las skills, siempre… va a ser siempre proporcional al
  especial. En modo espera». Programado: `CreepCalculo.costoApurar(sc)` = el Especial (mínimo 1), lo usan `CreepAcciones.costoApurar`/`apurarConSp` y la
  tarjeta («· apurar N SP», `costoHabTxt`). Sigue igual: −1 de espera por habilidad, una vez por turno, al empezar el turno. Con Especial 10: recarga 5,
  apurar cuesta 10 cada una (máximo 30 SP). El SP de cada habilidad en modo SP no cambia.
- ✅ **Dueño, 2026-12-15**: «vamos a jugar todos con cooldown y usar el SP para acelerar siempre a partir de ahora. Lo vamos a probar así». Los creeps del
  pool esencial (humanoides y bestias) ya no arrancan en modo SP (`comun/creeps-esenciales.js`: solo con `modoSP: true` a propósito). El interruptor
  💧 de cada creep sigue (GM Tools y Acciones), y los creeps ya guardados en una partida conservan su modo.

## P463 · El nivel 2 de las skills de clase: cómo funciona (dueño, 2026-12-12: «vamos con el nivel 2 de las skills») — ✅ método aprobado
Hoy una habilidad de jugador no tiene nivel (solo la Raíz Tentacular del Summoner ya prevé «peso = 2 × el nivel del skill»). El diagrama
«Clases Sistema 2024» no trae nada de nivel 2. Son 100 skills de clase (10 sin auditar). Antes de diseñar cada una, el marco. Propuesta de Claude:
1. **Cuánto cuesta subirla**: lo mismo que comprarla (1 Job de tu clase o desbloqueada, 2 de otra).
2. **Requisito**: ninguno que bloquee; de referencia, desde el nivel 3 del personaje, con aviso (como el resto: avisar, no prohibir).
3. **Qué da**: una sola mejora que se note, elegida para cada skill: más potencia, más alcance o área, menos costo (SP, No2 o espera) o un
   efecto extra. No una suma chica de números.
4. **Cómo se trabaja**: de a una clase, las propuestas de toda la clase juntas para aprobar, después se programan.
5. **¿Solo nivel 2 o se piensa ya una escalera (3, 4…)?** Propuesta: solo el 2 por ahora.
- ✅ **Dueño, 2026-12-12**: «me parece bárbaro el método, pero lo primero que hay que hacer es agarrar una clase, fijarse si están auditadas,
  auditar las que falten y recién ahí avanzar con este procedimiento». Orden por clase: 1) auditar las que falten; 2) el nivel 2 de toda la clase.

- ✅ **Programado (2026-12-12)**: cada habilidad de clase trae `nv2` (solo lo que cambia) en `comun/skills-clase.js`. En la ficha, «⬆ Nivel 2» (cuesta lo
  mismo que comprarla, avisa si el personaje es de nivel menor a 3 o si queda debiendo Job) y «⬇ Nv 1» (devuelve ese Job). La copia de nivel 2 sigue a su
  clase igual que la de nivel 1 (`FichaGuardado.habEnNivel`, `migrarHabsDeClase`); el Job de la subida queda en `jobNivel2` (`FichaLupa.jobCostoDe`).
  Primera clase con nivel 2: el Warrior (P464).

## P464 · Auditoría del Warrior antes de su nivel 2 (2026-12-12, P463) — ✅ decidida y programada
Auditadas 9 de 10. Falta **Sacadito** (en pausa desde el borrador: «SP 3. Recibe 10 Nitros que puede usar en ataques consecutivos iguales»). Propuesta:
- **A, fiel al original**: 3 SP, 10 No2 extra solo para atacar con la misma arma este turno; lo que sobra se pierde al terminar el turno.
- **B, recomendada**: 4 SP; 6 No2 extra solo para ataques con la misma arma (a quien sea) este turno; lo que sobra se pierde al terminar el turno o al hacer
  otra cosa; si un ataque usa una habilidad, esa habilidad paga su SP cada vez; al turno siguiente queda **Cansado** (No2 máximos a 2/3) — se «saca» y
  después se baja.
Sueltas del Warrior: Arte de la guerra ¿una vez por turno o sin límite? (P437 1) · Carga: ¿tope de X? (P25) · Amplificar daño: que la ficha frene X en 3 (hoy a mano).
- ✅ **Dueño, 2026-12-12**: «Sacadito A, con coste 4. Se puede usar una vez por turno» · Arte de la guerra: sin límite por turno (no dos veces sobre la
  misma tirada) · Carga: X hasta tu Agilidad · Amplificar daño: X de 1 a 3, automático. **Programado**: Sacadito (`warrior-sacadito`, estado
  «Sacadito» con la bolsa de 10 No2, `Combatiente.sacaditoCubre/Gastar/Devolver`, `FichaCombate.costoAtaque`); `xMax` acepta un número o un atributo
  («agl»: `FichaAcciones.xMaxDe/xMaxTxt`). Probado en el mapa: tres ataques con el mismo cuchillo pagados de la bolsa (2, 4 y 4), el cuarto a 4 No2.
- ✅ **Nivel 2 del Warrior (dueño, 2026-12-12)**, programado: Arte de la guerra +3 y también en la Evasión, 3 SP · Amplificar daño X de 1 a 4 ·
  Sacadito 15 No2, 6 SP · Cañón Vasco la onda deja Sentados (a mano), 3 + X SP · Carga: si pega, lo empuja 1 casilla (con daño de colisión si choca) y
  queda Sentado · Estoicismo +3 a la Defensa por enemigo pegado, 3 SP (6 en turno ajeno) · Remolino +1 dado de daño del arma en cada golpe, 4 SP ·
  Contraataque +2 al daño · Desarmar 2 SP (4 en turno ajeno) · Golpe brutal Crítico potente +4 y +3 al daño (sigue −2 a la Evasión). Probado en el mapa:
  la Carga de nivel 2 empujó al rival 1 casilla y lo dejó Sentado.

## P465 · Auditoría del Asalto antes de su nivel 2 (2026-12-12, P463) — ✅ decidida y programada
Auditadas 7 de 11 (Dash, Tajear, Envenenar arma, Degollar, Sprint, Tronco de huída, Bomba de humo; Ojo de asesino y Bolsillo ajeno son nuevas y ya
están cerradas). Faltan:
1. **Lisiar** (automatizada pero nunca cerrada): 2 SP y lo de un ataque; Crítico frecuente +1, Crítico potente +4; Lesión −1 PdG 2 turnos (con crítico,
   −2). Propuesta: confirmarla tal cual y prolijar el texto.
2. **Backstab** (sin auditar): original «+5 daño fijo, ignora 1 de Resistencia a crítico»; el pool decía «Crítico frecuente +1». Propuesta: 2 SP y lo de
   un ataque, solo desde la espalda del rival (la cuña ciega que ya calcula el mapa, con o sin Sigilo; si no, avisa y deja seguir), +5 al daño y
   Crítico frecuente +1; se suma al bono de siempre por la espalda.
3. **Robar SP** (sin auditar): «gana 2 SP por cada crítico». Propuesta: 1 SP; hasta el final de tu turno, cada crítico tuyo te da 2 SP y se los saca
   al golpeado, si tiene (sin pasar de tu máximo).
4. **Invi** (en pausa, P197): propuesta de entonces: Sigilo mejorado por 2 turnos, que no rompe el cono de visión; solo te descubre la Percepción de
   un rival cerca (3 casillas caminando normal, 2 caminando lento) contra tu Sigilo, una vez por turno de cada uno; atacar la rompe; 5 SP y 1 No2.
- ✅ **Dueño, 2026-12-12**: Lisiar y Backstab, tal cual la propuesta. **Robar SP** sale del Asalto: pasiva para todos, con un nombre más creativo (a
  elegir). **Invi** se retira: en su lugar, la Bomba de humo, igual a la de los creeps (Sigilo aunque te vean, humo y hasta 3 casillas gratis; la del
  Asalto ya existía con 2: pasa a 3). Programado: Backstab (`soloEspalda`: el mapa avisa si no está a la espalda), Bomba de humo a 3, sin Invi ni Robar SP.
- ✅ **Dueño, 2026-12-12**: la pasiva se llama **Drenar esencia** y los 2 SP se los robás al golpeado. Programada (`comun/pasivas.js`, stat
  `drenaesencia`; el mapa: `drenarEsencia`, vtt-hexgrid/js/102, la llama el daño del duelo cuando entra un crítico). 1 de Job. Probada en el mapa: un
  crítico de J1 le sacó 2 SP al creep (10 → 8) y J1 los ganó (19 → 21), con el aviso.

## P466 · Nivel 2 del Asalto (2026-12-12, P463) — ✅ decidida y programada (2026-12-12)
Propuesta de Claude (una mejora que se note en cada una; costo ajustado donde hace falta):
1. **Dash**: 4 casillas en vez de 3 y podés atravesar hasta 2 enemigos (le pegás a cada uno). 4 SP y 1 No2 (+ lo de cada ataque).
2. **Lisiar**: la Lesión pasa a −2 a la PdG por 3 turnos (con crítico, −4). 3 SP y lo de un ataque.
3. **Tajear**: Sangrado de 4 por turno 3 turnos (con crítico, 6 hasta que lo curen) y Perfora 2. Mismo costo: 3 SP y lo de un ataque.
4. **Envenenar arma**: 3 cargas en vez de 2 y Veneno ×4. 3 SP, sin No2.
5. **Backstab**: +8 al daño, Crítico frecuente +1 y Crítico potente +2. 3 SP y lo de un ataque.
6. **Degollar**: ya no quedás Expuesto (sigue terminando el turno). Mismo costo: 7 SP y lo de un ataque.
7. **Sprint**: 5 casilleros pagos en vez de 3. Mismo costo: 1 SP y 2 No2, una vez por turno.
8. **Tronco de huída**: +3 y el dodge roll hasta 3 casillas. Mismo costo: 2 SP (también en turno ajeno).
9. **Ojo de asesino**: +2 PdG, +4 al daño, Crítico frecuente +1 y Crítico potente +4. 4 SP y lo de un ataque.
10. **Bomba de humo**: la nube de diámetro 5 (19 casillas) y dura 2 turnos. Mismo costo: 3 SP y 3 No2.
11. **Bolsillo ajeno**: +2 a tu tirada y te llevás 2 unidades en vez de 1. Mismo costo: 3 SP y 2 No2.
**✅ Respuesta del dueño (2026-12-12)**: todo tal cual, salvo:
- **Tajear**: 1 SP más en nivel 2 → **4 SP** y lo de un ataque.
- **Degollar**: ya no quedás Expuesto, pero hasta tu próximo turno **−3 a la Evasión, el Parry y el Bloqueo** (estado «Al descubierto»).
- **Sprint, desde el nivel 1**: **2 SP y 1 No2**, 3 casilleros pagos. Nivel 2: **3 SP y 2 No2, 5 casilleros**.
- **Tronco de huída**: en nivel 2, **3 SP** (también en turno ajeno).
- **Bolsillo ajeno** (dueño, 2026-12-12, después): en nivel 2 también **el doble de oro** cuando el robo lleva oro (a un creep humano o humanoide, siempre; a otro personaje, con el cinturón vacío). `oroX` en el efecto Robo.
- **Bomba de humo**: la misma nube; te movés **4 casillas** y tu **próximo ataque tiene +2 a la PdG**, sin vencer con los turnos (estado «Desde el humo», una carga).
Programado: `nv2` en `comun/skills-clase.js`; el Dash atraviesa hasta 2 (`dashMapa.rivales`, vtt-hexgrid/js/76); el robo de 2 unidades
(`veces`, vtt-hexgrid/js/47, con un cartel «¡Robaste!» por cosa y una sola huida); el dodge roll del Tronco de 3 (`flash.dodgeN`); `ajustarPreset`
acepta `sprint`, `cargas` y `golpe`; la Bomba manda `estado` al mapa (js/57). Prueba: «⬆ Nivel 2 del Asalto» en comun/pruebas.html.

## P467 · Nivel 2 del Tanque (2026-12-12, P463) — ✅ decidida y programada (2026-12-12)
Temple se retiró (dueño, 2026-12-12: se superponía con Piel resistente). Propuesta de Claude para las 12 que quedan
(una mejora que se note en cada una; costo ajustado donde hace falta):
1. **Blindaje**: absorbe 14 en vez de 8. 2 SP (4 en turno ajeno), sin No2.
2. **Shockwave**: +2 a tu Fuerza y Pajaritos por 3 turnos. Mismo costo: 3 SP (6 en turno ajeno).
3. **Aura de espinas**: devuelve la mitad del daño crudo en vez de un cuarto. Mismo costo: 1 SP y 1 No2.
4. **Recuperación**: cura 15 en vez de 9. 2 SP y 2 No2.
5. **Sonic Boom**: +2 a tu Fuerza y el que pierde pierde 2 + la diferencia en No2. Mismo costo: 2 SP (4 en turno ajeno).
6. **Piel resistente**: Defensa +7, Res. Mágica +7 y +2 a las resistencias a crítico, 2 turnos. Mismo costo: 5 SP y 1 No2.
7. **Daño en área**: +2 a la PdG y +4 al daño. Mismo costo: 2 SP y lo de un ataque.
8. **Takle**: hasta 3 casillas, +2 PdG y lo empujás 3. Mismo costo: 3 SP (6 en turno ajeno).
9. **Arrastrar**: alcance 5 casillas y Desequilibrado −3 a la Evasión. Mismo costo: 2 SP y 2 No2.
10. **Taunt**: +2 a tu tirada y Provocado 3 turnos. Mismo costo: 1 SP y 1 No2.
11. **Miti-Miti**: hasta 2 protegidos a la vez. Mismo costo: 2 SP y 1 No2.
12. **Aguante**: +3 a la Defensa y a la Defensa especial, y hasta nivel + 2 dados en la revancha. Mismo costo: 1 SP y 1 No2.
**✅ Respuesta del dueño (2026-12-12)**: todo tal cual, salvo:
- **Aura de espinas**: en nivel 2 cuesta **2 SP** (y 1 No2).
- **Sonic Boom, desde el nivel 1**: Fuerza contra la **Res.CC** (no Constitución); el que pierde pierde **1 No2 + 1 por cada 2 de diferencia**.
  Nivel 2: lo propuesto (Fuerza +2; 2 No2 + 1 por cada 2 de diferencia) y **1 SP más: 3 SP** (6 en turno ajeno).
- **Takle** nivel 2: **4 SP** (8 en turno ajeno). **Arrastrar** nivel 2: **3 SP**.
- **Taunt**: en nivel 1 tira **PdG.Esp + su nivel** (ya era así en el juego); nivel 2 como se propuso, a **2 SP**.
- **Shockwave**: se defiende con **Res.CC** (como ya estaba).
Programado: `nv2` en las 12; `devuelveMitad` (Espinas a la mitad: `Combatiente.fraccionDevuelta`, vtt-hexgrid/js/13); `deseq` (el −N del
Desequilibrado, vtt-hexgrid/js/78); `protegeMax` (Miti-Miti de a 2: `Combatiente.agregarEstado`); `aguanteMas` (el tope del Aguante, js/56).
Prueba: «⬆ Nivel 2 del Tanque» en comun/pruebas.html. En el mapa: Sonic Boom de nivel 1 y 2 y Arrastrar de nivel 2 (ver docs/pruebas-en-el-mapa.md).

## P468 · Auditoría y nivel 2 del Mago (2026-12-12, P463) — ✅ decidido y programado (2026-12-12)
Se le pasaron al dueño las 11 del Mago en nivel 1 (con su costo) y la propuesta de Claude para el nivel 2:
1. **Invocar portal** (6 SP, 3 No2; duran 3 turnos): duran 5 turnos y cuesta 2 No2.
2. **Chispazo** (1 SP, 1 No2; 1d6 directo): 1d10. Mismo costo.
3. **Rayo Mágico** (X SP, 5 No2; 1d4 + 2X): 1d4 + 3X. Mismo costo.
4. **Orbe arcano** (4 SP, 5 No2; 1d12+4 en flor de 3): flor de diámetro 5 (19 casillas). 6 SP y 5 No2.
5. **Tormenta arcana** (15 SP, 5 No2; 1d20 proyectiles de 1d4): 1d6 por proyectil. Mismo costo.
6. **Ráfaga arcana** (2 SP, 3 No2; 2d4 en cono): 3d4. Mismo costo.
7. **Toque mágico** (3 SP, 4 No2; 3d6 + Efecto especial): 4d6 + Efecto especial. Mismo costo.
8. **Carga Elemental** (la mitad del SP de la habilidad): un tercio del SP (para arriba, mínimo 1).
9. **Armadura arcana** (5 SP, 3 No2; absorbe la mitad hasta 10): hasta 18. Mismo costo.
10. **Telekinesis** (10 SP / 5 SP, 3 No2): +3 a la tirada para arrebatar y cuesta 8 SP (4 si nadie lo tiene agarrado).
11. **Control Mental**: está sin auditar (SP 7, No2 3 del original); primero hay que decidir el nivel 1.
Preguntas de nivel 1: Invocar portal «3 turnos (X, a definir en mesa)»: ¿quedan 3 fijos? · Rayo Mágico: ¿se limita solo que X no pase tu Especial? · Control Mental entero.
**✅ Respuesta del dueño (2026-12-12)**: el nivel 2 tal cual, salvo:
- **Invocar portal**: nivel 1 con **3 turnos fijos**. Nivel 2: 5 turnos y 2 No2, y además «atravesar el portal te carga 3 SP y un nitro»
  → ✅ (dueño, 2026-12-12): **te los da**, y «se puede usar todas las veces que quiera, pero la recarga te la da solamente la primera vez que lo uses» en el turno. Programado: el portal guarda la recarga en `zonaNota` (sin reglas nuevas de Firestore) y el mapa se la da a quien lo cruza con la marca `ataquesArma['portal-recarga']` (se borra al empezar su turno); a una invocación o un creep, a mano (vtt-hexgrid/js/13 `portalRecargar`, js/08). Probado en el mapa: 1.ª vez +3 SP y +1 No2; 2.ª vez cruza sin recarga.
- **Chispazo** nivel 2: **2 SP**.
- **Toque mágico** (nivel 1 y 2): cuesta **la mitad de tu Especial** en SP, para arriba (`costoMitadStat: 'esp'`, FichaHabilidades.spDeStat).
- **Control Mental**: queda como el original, **semiautomático**: el costo y la tirada de Especial; lo demás a mano (`modo: 'semi'`). Su nivel 2, sin decidir.
- **Rayo Mágico**: la Botonera limita X a tu Especial (`xMax: 'esp'`).
Programado: `nv2` en 10; la Carga a un tercio (`cargaDivisor`); la Armadura arcana hasta 18 (`absorbeMax` en `ajustarPreset`); la Telekinesis
devuelve la mitad de lo que cobró sobre algo suelto (vtt-hexgrid/js/147). Prueba: «⬆ Mago» en comun/pruebas.html. Mapa: el costo del Toque
(Especial 8 → 4 SP), el Control Mental (−7 SP, −3 No2 y la tirada) y el tope de X del Rayo («de 1 a 8 (tu Especial)»).
**✅ Portales, rediseño (dueño, 2026-12-12)**: «el portal nivel 1, siempre que un aliado lo active por primera vez, recupera 2 SP. Y los rivales
también pueden usar el portal, pero siempre que un rival usa el portal, pierde 2 SP y los recupera el caster … en nivel 2 te permite sumar un
tercer portal que vos al activarlo te permite elegir a cuál destino ir … y el valor de 2 sube a 3». Reemplaza lo de «3 SP y un nitro» (el No2 ya
no va). Programado: `portalMapa: {turnos, cantidad, aliadoSp, rivalSp}`; las reglas viajan en `zonaNota` del portal (sin reglas nuevas de
Firestore); los portales se apuntan en ronda (A→B→C→A) y, con más de un destino, quien cruza elige (`portalCruzarA`, Confirmar.elegir); el SP lo
mueve `portalSpCambiar` (personaje o creep; una invocación, a mano). La Varita del portal aliado sigue igual (solo aliados, sin SP). Probado en el
mapa: nivel 1, J1 +2 SP y un creep rival −2 SP que recupera J1; nivel 2, tres portales, la ventana con los dos destinos y +3 SP.
**✅ Cierre (dueño, 2026-12-12)**: el portal de nivel 2 ya no da No2 («está bien»); un rival con menos SP que lo que cobra el portal pierde lo
que tenga y eso se lleva quien lo abrió («también está bien»). **Control Mental queda sin nivel 2 por ahora**: «supongo que el espacio que hay de
diseño es mejores tiradas para mantener el control mental… cuando lo terminemos de trabajar… después hacemos todo junto». Ese trabajo (que un
jugador maneje al creep controlado desde su Botonera) queda en la cola de programación, para después de las clases.

## P469 · Auditoría y nivel 2 del Shooter (2026-12-12, P463) — ✅ auditoría y nivel 2 programados y probados en el mapa (2026-12-13)

**Auditoría del nivel 1 (dueño, 2026-12-13), aplicada:** Parry a distancia trae su propio contraataque, con un disparo (solo el No2 del
disparo; avisa y deja seguir si faltan SP o No2) — probado en el mapa. Vigilancia, solo con un arma a distancia en la mano. Proyectil
perforante: opción A (al primero le puede tocar un crítico). Repetición: X de 2 a 3. Arreglos de texto sin preguntar: Apuntar (Crítico
potente +2X), Headshot (+4), Marcar (+2 y su costo), estados Marcando/Marcado. Con Acelerado, si se cancela el disparo se devuelve el
descuento. El Headshot avisa (y deja seguir) contra un objeto o un blanco Blindado, que nunca reciben crítico.
✅ El disparo de la Vigilancia suma Apuntar, Marcar y Tensar como un disparo normal (dueño, 2026-12-13). ✅ El contraataque del Parry a
distancia paga solo el No2 normal (dueño): el «de más» de la prueba era un cobro repetido por dos toques al botón, arreglado en `comun/duelo.js`.


Se le pasó cada habilidad de nivel 1 completa, con su costo, y la propuesta del nivel 2 (las dos sin auditar, Disparo múltiple y Tiro con
comba, también con una propuesta de nivel 1). Propuesta de nivel 2:
- Apuntar: X hasta 4. · Vigilancia: +3 PdG y hasta 2 disparos (a dos rivales distintos), 3 SP y 1 No2.
- Acelerado: arranca en 1 SP (1, 2, 3…). · Enfocado: +3 de daño por uso.
- Parry a distancia: +2 a tu Evasión al interceptar. · Headshot: +3 PdG y +7 de daño.
- Proyectil perforante: sigue hasta un tercero. · Marcar: +2 PdG, +2 de daño, Crítico frecuente +1 y Crítico potente +3; 2 SP.
- Repetición: X hasta 4 (el 4.º, +3 PdG y +3 dados).
- Disparo múltiple (nivel 1 propuesto): un disparo a X rivales más (1 o 2) dentro de un cono, una tirada de PdG contra cada uno; 2X SP + el No2
  del disparo. Nivel 2: hasta 3 más.
- Tiro con comba (nivel 1 propuesto): 1 SP; el disparo esquiva un obstáculo, con un desvío de hasta 2 casillas (cada una, +1 de distancia).
  Nivel 2: desvío de 3 y sin sumar distancia.

**Decisiones del dueño (2026-12-13), aplicadas:** la propuesta del nivel 2 queda, con estos cambios:
- Vigilancia: del texto se saca «suma Apuntar, Marcar y Tensar» (sigue andando así; es la regla de siempre, no hace falta decirlo).
- Enfocado nivel 2: +3 de daño por uso, y el costo arranca en 2 (2, 3, 4…).
- Headshot nivel 2: 1 SP más (5 SP).
- Proyectil perforante nivel 2: si llega al tercero, 1 SP más (2 SP si atraviesa a uno, 3 si atraviesa a dos); se descuenta solo.
- Marcar: nivel 1, 2 SP; nivel 2, 3 SP. **Ahora tiene tirada**: «una flecha que no hace daño», tu PdG contra su Evasión; si no entra, no queda marcado.
- Disparo múltiple: programado (`vtt-hexgrid/js/163-disparo-multiple.js`), nivel 2 con el mismo costo (2 SP por rival de más y el No2 de un disparo).
- Tiro con comba: semiautomático. Deja elegir un objetivo con algo en el medio y avisa «🌀 Tiro con comba: lo define la mesa» (Disparar con
  comba / Elegir otro), con la nota en la Mesa. Probado en el mapa.
- ✅ Parry a distancia: sigue con la Evasión (la tirada de Agilidad, como dice el original); el dueño: «lo dejamos así».

## P470 · Auditoría y nivel 2 del Support (2026-12-13) — ✅ nivel 1 y nivel 2 decididos y programados

Respuestas del dueño (2026-12-13: «1, queda como está. 2, idem 3, ok 4, 1d6+2 5, ok»):
- Smite: queda como está (Marcado y Luz sanadora).
- Adrenalina: queda como está (5 SP, 0 No2).
- Arma elemental: ok el costo (1 No2 + 2 SP al azar, o 3 SP eligiéndolo); marcada como auditada.
- Transferir SP: 1d6+2, 1 SP y 1 No2; se elige el aliado y la dirección (darle o sacarle); quien da no baja de 0 y quien recibe no pasa su máximo.
  Automática en el mapa (`support-transferir-sp`, vtt-hexgrid/js/45). Probada en el mapa.
- Marca del cazador: automatizada como el Blessing (el estado Crítico frecuente, 2 turnos; 3 SP y 1 No2). Probada en el mapa.

Nivel 2 (dueño, 2026-12-13; lo que no nombró quedó como se propuso). Se sube igual que las otras clases (`nv2` en comun/skills-clase.js):
- Empower: +4 (2 SP). Blessing: +2 a todo, 7 SP. Heal: 2d6+4, 3 SP. Milagro: 3d8+3 y saca los dos estados malos más recientes, 14 SP.
- Shield: escudo de 20, 3 SP (6 en turno ajeno). Acelerador: +3 No2. Endurecimiento: +4 Defensa y +4 Def. especial (Res. a crítico sigue +1).
- Golpe de suerte: **el nivel 1 pasa a costar 4 SP (8 en turno ajeno)**; nivel 2, la mejor +1 (en las tiradas del contacto, del Bloqueo y en el daño;
  sobre un duelo ya terminado, el +1 va a mano).
- Arma elemental: +2d6 por golpe, 1 No2 + 3 SP al azar (4 eligiéndolo). Smite: 2d4 (4d4 contra no-muertos y demonios), 2 SP.
- Ojo de Kicillof: 3 turnos. Transferir SP: 2d6+2. Adrenalina: 3 turnos. Toque de carga: sube 2 lugares. Cambio de guardia: 3 SP.
  Marca del cazador: Crítico frecuente +2, 4 SP.
- Mecánica nueva: `modsVal` en un efecto (y en la spec del estado) pone ese número en cada bono del estado; un `estadoDetalle` que empieza con «⬆»
  reemplaza la descripción del estado (Combatiente.ajustarPreset).

## P471 · Auditoría del Debuffer, nivel 1 (2026-12-13) — ✅ decidida y programada

Respuestas del dueño (2026-12-13):
- Confusión: queda como está (con 1 decide el GM, con 2 pierde el turno, con 3 objetivo al azar, con 4 actúa normal).
- Maldición debilitante: 2 No2 (antes 3).
- Maldición extenuante: el texto decía «paga 1 No2 cada 2 casillas» y parecía que una casilla por medio salía gratis. Lo correcto (y lo que ya
  hacía el mapa): además de lo de siempre, cada 2 casillas cuestan 1 No2 más (la 2.ª, la 4.ª…). Se arregló el texto de la habilidad, del estado
  y del Extenuar de los creeps.
- Drenar vida: el tope de X (tu Especial) se automatiza (`xMax: "esp"`).
- Balas de sangre: quedan como están (X d4).
- Veneno: la descripción ahora dice su costo (2 SP y 1 No2).
- Sanguijuela: la descripción ahora dice que al empezar cada turno suyo lo muerde (1d6) y te curás la mitad de lo que le entró.
- Anulación: pasa a una flor de diámetro 3 dentro de tu Rango, 7 SP y 1 No2 (al Ojo de Kicillof no se lo puede elegir y las trampas mágicas
  están ocultas): todo lo de los rivales que toca se anula — sus trampas mágicas y portales, sus invocaciones (si el invocador no resiste),
  el Ojo, cada zona (una tirada por zona; antes se elegía una) y a cada rival un estado bueno mágico (`anulaTodas`).
  - ✅ (dueño, 2026-12-13) A cada rival de adentro le saca **un solo** estado bueno mágico (el que elegís), como ya hacía.
  - ✅ (dueño, 2026-12-13) La Varita de la anulación sigue a un solo blanco. La Anulación de los creeps sigue a un solo blanco (dueño, 2026-12-13: «la de los creeps sigue igual»).

## P472 · Nivel 2 del Debuffer (2026-12-13) — ✅ decidido y programado

Propuesta de Claude con los costos del dueño («las que no comento están ok»):
- Enyetar: a la que queda (la peor) se le resta 1 (`enyetarCastigo`, el mapa lo pasa a `Duelo.enyetarTirada` como `castigo`). 5 SP (10 fuera de turno).
- Confusión: 3 turnos. Maldición debilitante: −2 por stack, **7 SP**. Maldición extenuante: 2 turnos, **4 SP**.
- Maldición tormentosa: entra con 2 stacks (cada acción le saca lo que costó; al moverse, 2 de vida cada 2 casillas).
- Drenar vida: X + 2dX, **3 No2**. Balas de sangre: X d6, **2 SP**. Transfusión sanguínea: hasta el doble de tu Especial (`transfusionMapa.veces`).
- Mala sombra: 3 turnos. Veneno: 5 stacks. Nube tóxica: diámetro 5, 5 SP.
- Anulación: diámetro 5, **9 SP**. Sanguijuela: 3d6 al lanzarla y la mordida 1d8 (`sanguijuelaMordida`), **4 SP**. Punto débil: −2, 4 SP.

## P473 · Auditoría del Summoner, nivel 1 (2026-12-14) — ✅ decidida y programada

Respuestas del dueño (2026-12-14):
- Invocación: los 28 puntos de atributos se reparten y el armamento natural es de 7 puntos (como ya hacía la ventanita); se arregló el texto de
  las reglas, que decía 6 puntos y «F, C, D y A 7».
- Wallnut, Nube de mosquitos y Flor Deku: quedan como están hoy (vida de su Constitución; la Flor Deku escupe con su Destreza).
- Frenesí: solo a las invocaciones; el invocador no tiene el bono (`efectoSoloInvocaciones`). Costo igual (3 SP + 1 por invocación, 3 No2).
- Transformación: queda como está (11 puntos, vida de la Constitución 9, 8 SP); se arregló el texto de las reglas, que decía 10 puntos.

## P474 · Summoner, nivel 2 (2026-12-14) — ✅ decidida y programada (falta probarla en el mapa)

Respuestas del dueño a la propuesta (2026-12-14), ya programadas (`comun/skills-clase.js`, campo `nv2`):
- **Invocación**: 7 SP (antes 5); nivel 2, 9 SP con 32 puntos de atributos y 9 de armamento natural (`formaPuntos`, `formaAtribTotal`;
  `comun/transformacion.js` reparte los que falten antes de invocarla). Se sacó «su vida es la que da su Constitución» del texto.
- **Creep al azar**: «sin Humanos+» (sin la lista); «Humanos+» entra al glosario (`comun/glosario.js`).
- **«Especial» → «Efecto especial»** en las tiradas de la Wallnut, la Enredadera, la Raíz y la Nube; el **Elemental** explota con el Efecto
  especial × 2 contra la **Res. especial** (`comun/ficha-resumen.js`, `vtt-hexgrid/js/54`).
- **Nube de mosquitos**: 5 SP (nivel 2, 7 SP y +3 a su tirada: `picaBono`); la mitad del daño que hace cura al summoner (`drenaPct` 50 en su
  zona, `vtt-hexgrid/js/112` y `js/152`).
- **Wallnut** nv2 Constitución 16; **Enredadera** nv2 7 casillas; **Duende** nv2 Agilidad 18; **Flor Deku** nv2 Destreza 16 y Constitución 5
  (el texto de sus semillas, simplificado: un d4). Al subir de nivel, la tarjeta de la invocación toma los números nuevos (`InvCalculo.plantillaAlDia`).
- **Raíz Tentacular**: 4 SP (nivel 2, 5 SP, 4d4 y hasta 3 turnos). ⏳ El rework (tentáculo que queda en el mapa, flor de alcance 2, ataque de
  oportunidad, dura hasta que lo maten) espera: vida y atributos, si se mantiene con SP y cuántas acciones por turno.
- **Frenesí**: sin «(vos no)» ni «Se suma con Bendecido»; nivel 2, +4 y 4 SP.
- **Transformación**: los 36 puntos (9 cada uno) se reparten entre Fuerza, Constitución, Destreza y Agilidad (dueño: «que los 9 en cada uno de
  los otros stats se puedan distribuir entre sí»; `atribForma`); nivel 2, 40 puntos y 13 de armamento natural.

Respuestas del dueño (2026-12-14, segunda tanda), programadas:
- **Creep al azar** nivel 2: «en principio los elige el jugador» — 3 puntos de atributos, uno por uno, cada vez que lo invoca
  (`invocaCreep.masPuntos`, `comun/ficha-acciones.js`). Cuando haya creeps de nivel 2 en la bolsa, se reemplaza.
- **Raíz Tentacular**: una invocación como las otras (vida de su Constitución, No2 de su Agilidad, 1 No2 por turno y 1 SP de mantenimiento).
  Atributos sugeridos: F 8 · C 7 · D 8 · A 5. No se mueve (raíz: no esquiva, el fuego le hace el doble); su Tentáculo (2d4, Tipo 4) llega a 2
  casillas; Atrapar (tu Efecto especial contra la Fuerza, Inmovilizado 2 turnos, 2 No2); Al acecho: ataque de oportunidad a quien se mueve a 2
  casillas o menos, una vez por turno a cada uno (`acecho` → `vigilancia` en su resumen; `vtt-hexgrid/js/58` y `js/17`). Nivel 2: 4d4 y 3 turnos.
- **Elementales**: los atributos propuestos y aprobados; vida de su Constitución y No2 de su Agilidad (se sacaron los bonos de vida y No2).
  Nuevos: ☠ tóxico (envenena), 🌑 siniestro (Herida sombría, dueño: «mejor que deje herida siniestra»), ☀ luz (25 %, Encandilado: −2 a la PdG)
  y 🧪 ácido (Armadura rota).

Tercera tanda (dueño, 2026-12-14), programada: los elementales reparten 28 puntos en nivel 1 (antes 24; los 4 de más, sobre todo a la
Constitución); nivel 2, 3 más (Fuerza, Constitución y Agilidad +1) y su golpe de elemento suma 1d8 en vez de 1d6. Encandilar del de luz: 50 %.
Golpe de tierra: Fuerza contra Evasión, 2 No2 y 3 SP del summoner. Raíz: Fuerza 7 y Destreza 9; Atrapar, 2 No2 y 2 SP del summoner. Tierra nivel 2: el Golpe de tierra hace 3d10 (dueño: «1 dado más»). Reparto de los 28 y los 3 de nivel 2: aprobados.

## P475 · Misceláneas: Excavar, auditoría y nivel 2 (2026-12-14) — ✅ decidida y programada (falta probarla en el mapa)

Respuestas del dueño a la auditoría de Misceláneas (2026-12-14), programadas en `comun/skills-clase.js`:
- **Quedarse abajo cuesta 1 SP por turno** (`excavarSpTurno`): al aplicar el inicio de su turno bajo tierra, el mapa le cobra 1 SP al
  personaje (`excavarCobroTurno`, `vtt-hexgrid/js/46`, llamado desde `js/04`). Si no le alcanza, lo paga igual y queda en negativo con el aviso
  en la Mesa: la mesa decide si lo saca. Solo personajes (los creeps con Excavar, sin cambios).
- **El arma tiene que ser cuerpo a cuerpo de Tipo 4 a 10**: sí, como estaba.
- **El temblor te saca con 1 a 4 en un d10 (40 %)**: sí, como estaba (ahora es un dato de la habilidad: `temblorAbajo.sale`).
- **Nivel 2**: entrar con 1 No2, sin SP; salir apuñalando con +4 a la Probabilidad de Golpe y Crítico frecuente +2; Rengo 2 turnos (con crítico,
  Rengo 3 y Lisiado 2); el temblor te saca solo con 1 o 2 (20 %).
- **Pedos Tóxicos**: se deja como está.

## P476 · Control Mental: el jugador maneja al creep (2026-12-14) — ✅ decidida y programada (falta probarla en una sesión real)

Dueño (2026-12-14): «al hacer control mental, es como si empezara el turno del creep. El creep dispone de sus nitros, completos, y vas a poder
controlarlo hasta que se le acaben. El SP que gastes del creep lo usa la persona que controla… cuando terminás las acciones, ponés Finalizar
control y se devuelve. El controlador puede seleccionar el token. Alrededor del token solamente va a haber el botón de la botonera… en la botonera
solamente los botones de atacar, probabilidad de golpe y los de los skills, con su descripción, su costo, el botón de ejecutar. Cualquier otra
tirada que requiera, evasión, resistencia, la va a hacer el controlador original».

- Hecho: el hechizo es un duelo (Especial contra Res.Mt); al entrar contra un creep, la pantalla del GM le llena los No2 y le pasa al jugador una
  copia (momento `control`, `vtt-hexgrid/js/164-control-mental.js`); el jugador lo mueve y usa la Botonera reducida (`CreepBotonera.html` con
  `control`), lo que cambia lo guarda el GM; los SP los paga el jugador; sin No2, avisa y ofrece «🧠 Finalizar control». Contra un personaje: a mano.
- Hace falta la pantalla del GM abierta en el mapa (es la que guarda lo del creep).
- **Supuestos de Claude, a confirmar**: (a) las habilidades sobre sí mismo valen; (b) puede atacar a otros creeps; (c) las que cuestan vida no
  aparecen. Limitación: las áreas que lance el creep controlado las sigue resolviendo la pantalla del GM.
- ✅ **Bando** (dueño, 2026-12-14: A): mientras está controlado, el creep es del bando de quien lo controla: sus áreas y sus zonas (muros, nubes)
  les pegan a los creeps y no a los personajes (`bandoDeToken`/`dueloEsRival`, js/13; `zonaBandoDe`, js/08). Una zona que lleva estado guarda
  `bando` en su zonaEstado y sigue así aunque el control termine; una sin estado, mientras dure el control. Las zonas con «fuego amigo» (el Muro de
  fuego) ya les pegaban a todos: lo que no se ve es que el cartel del daño de un creep le sale a la pantalla del GM, y el muro pega al cruzarlo o al
  empezar el turno de quien lo puso, no al aparecer.
- ✅ **El haz** ondula (dueño, 2026-12-14: «que no sea tan recto»): una curva que serpentea entre los dos (js/164, `controlHazDibujar`).
- ✅ **Nivel 2** (dueño, 2026-12-14: «A y B»): +3 a la tirada de Especial y el creep arranca con 2 No2 de más (`controlNo2Mas` en el efecto, `datos.no2Mas` del momento de control, vtt-hexgrid/js/164). Los supuestos (sobre sí mismo sí, atacar a otros creeps con aviso, las que cuestan vida no aparecen): confirmados («está bien»).

## P477 — 💥 «Explota al morir» para creeps (2026-12-17) ✅

Dueño: «que "explota al morir", al seleccionarlo te pida que le configures: daño (cantidad y tipo), efectos adicionales, tamaño de la explosión»;
para las ratas de la pelea final de las minas («las mismas ratas de la grieta, con +1 nivel y con "explota al morir", haciendo daño tóxico en flor
alrededor, y dejando veneno»). Hoy solo explotan las invocaciones del Summoner (vtt-hexgrid/js/54, `elementalExplotar`). Propuesta de Claude: una
pasiva de creep configurable (daño y tipo, efectos de la lista, radio) que al caer el creep arma un área con centro en su casilla, con el mismo
mecanismo. Falta decidir: ¿se esquiva (Evasión) o pega directo? ¿Les pega también a sus aliados? ¿Deja algo en el piso (charco de veneno) o solo
aplica el Veneno a los que alcanza?

✅ **Decidido y hecho (2026-12-17)**. Dueño: «se puede esquivar con dodge roll, siempre que tenga No2 disponibles»; les pega a los aliados («sí»);
y la zona, «una de las opciones: deja una zona (de acuerdo a su elemento)». La pasiva «Explota al morir» (comun/pasivas.js) se configura en GM Tools
al sumarla (o con su ⚙): daño, tipo y «directo», tamaño (radio 1–3), hasta 3 efectos con su chance y, opcional, la zona que deja según el
elemento (1–6 turnos, 2 de entrada). Al caer el creep, el mapa del GM la hace estallar: «¿Esquiva?» de a uno (dodge roll), una tirada de daño para
todos y los efectos (comun/explota-morir.js, vtt-hexgrid/js/175).

## P478 — ⏱ Un tercer modo: «narrativo con rondas» (2026-12-17) ✅

Dueño, explorando un dungeon: «tiene que existir un punto medio entre el modo combate y el modo narrativo… que no les contabilizara los nitros,
pero sí que hubiera un conteo de ronda. Entonces yo paso de ronda, se mueve cada uno de los tres, paso de ronda»; para contar los turnos de una
antorcha encendida, y otras cosas. El interruptor de dos pasaría a tres posiciones: Combate · Narrativo con rondas · Narrativo libre.
Hoy, en narrativo, el GM ya tiene «⟳ Pasar de ronda» (vtt-hexgrid/js/04, `pasarMantenimiento`), que baja los turnos de los estados, pero no se ve un
contador de rondas ni hay un modo propio. Falta decidir: (1) ¿moverse gasta No2 o no? (2) ¿hay orden de turnos, o cada uno se mueve libre y el GM
pasa la ronda? (3) ¿se ve el número de ronda (dónde)? (4) ¿la antorcha es un estado con turnos o algo nuevo con su propia duración?
Dueño (mismo día): «que el narrativo con rondas te permita llevar timer de distintas cosas: de cosas que desaparecen, de estados por turno
(veneno, por ejemplo), regeneraciones». Propuesta de Claude (a confirmar): Narrativo con rondas = moverse no gasta No2, cada uno se mueve libre,
el GM pasa la ronda con «⟳ Pasar de ronda» y ahí corre todo lo que tiene turnos (estados, Veneno, Regeneración, formas y zonas que vencen,
la antorcha como estado de N turnos), con el número de ronda a la vista al lado del interruptor. Narrativo libre = el tiempo no corre: sin
«Pasar de ronda» y nada se descuenta.
✅ **Decidido y hecho (2026-12-17)**. Dueño: «en el modo narrativo con rondas igual se pueden contar los nitros, solo que cuando llegás al final te
dice "te estás pasando", y avanzás igual… dale para adelante». Quedó así: el interruptor de tres; con rondas, moverse gasta No2 (avisa y deja
seguir), cada uno se mueve libre, el GM pasa la ronda y se ve su número; en narrativo libre no corre el tiempo. Ver vtt-hexgrid/CLAUDE.md.

## ✅ P479 · Apurar con SP: un costo fijo por habilidad, según el rol para el que está pensada (dueño, 2026-12-17)

**✅ Decidida y programada (2026-12-17)**: dueño: «Que el bajo sea 2, 3 o 4 SP. Una regla más: acelerar no puede ser un valor mayor al SP máximo del CRIP». Por cooldown del juego (3 o menos / 4 / 5 o más): **alto 9 · 12 · 15**, **medio 5 · 6 · 8**, **bajo 2 · 3 · 4**, nunca más que el SP máximo del creep (mínimo 1). El nivel sale de las etiquetas de rol de la habilidad en el catálogo (una propia del GM: medio). `CreepCalculo.costoApurar(sc, h)`, `nivelApurar(h)`, `APURAR_COSTO`; reemplaza P462. Probado en `comun/pruebas.html`; falta verlo con clics en el mapa.

Dueño: «que no sea igual al especial, pero que sí esté costeado según si es un skill… pensado para roles que tienen especial como su principal o no…
los que pueden prácticamente prescindir del especial van a tener un costo fijo bajo. Y los que son inciertos, un costo intermedio… un valor promedio
de acuerdo al rol y después más o menos caro de acuerdo al efecto del skill». Hoy (P462): apurar cuesta tanto SP como el Especial del creep, igual
para todas. Sin probar todavía en una sesión.

**Parámetros (los creeps esenciales de nivel 1):** los que viven del Especial (magos, supports, debuffers, mágicos) tienen **12 de promedio** (11 a
14); los que casi no lo usan (warriors, tanques, asalto, rango, bestias de choque) tienen **2** (2 a 4); los mixtos (Duende ladrón, Marmota, Araña,
Yarará) andan por **5 o 6**. El SP es Especial × 3 y recupera la mitad del Especial por turno.

**Propuesta de Claude:**
- El nivel lo da el rol de la habilidad: **alto** si es solo de mago, support, debuffer o summoner (89); **bajo** si es solo de warrior, tanque,
  asalto o rango (137); **medio** si mezcla los dos o no tiene rol (10: Chillido de arpía, Cambio de guardia, Milagro, Escupitajo y Chorro de ácido,
  Escudo elemental, Bolsillo ajeno y Manos largas, Golpe a la rodilla, Pisar la pata).
- Costo base = el Especial de referencia: **alto 12, medio 6, bajo 2** (≈ dos turnos de recarga de un creep de ese tipo).
- Según el efecto, por el cooldown de la habilidad: cooldown 3 → ×0,75; cooldown 4 → ×1; cooldown 5 → ×1,25. Queda: **alto 9 / 12 / 15**,
  **medio 5 / 6 / 8**, **bajo 2 / 2 / 3**.
- Consecuencia: un warrior que tenga una habilidad de mago paga el costo alto (con SP 6 casi no la puede apurar): a propósito, «pensado para el rol».
- Una habilidad propia (sin rol del catálogo): el costo medio, o lo escribe el GM.

## P479 — 👁 Los creeps atacan solo lo que ve su bando (2026-12-18) ✅

El dueño, probando «El origen» en una cueva: los jugadores solo ven y eligen objetivos dentro de su campo de visión, pero el GM elige a
cualquiera; «¿no tendría sentido aplicar la misma regla a la inversa?… que los creeps no puedan atacar más allá de su rango de visión, que
depende de la luz del escenario». Decidido (2026-12-18):
- Cuenta lo que ve **todo el bando** del GM (como los jugadores comparten la suya): la luz de la escena, el cono de cada creep y lo que tapa la vista.
- **Avisa y deja seguir**: el cartel «👁 No lo ven» con «Atacar igual» / «Elegir otro». Lo que no ven no brilla al elegir.
- **La luz delata**: quien lleva luz (o está en una luz del piso) se ve de lejos si nada tapa la línea.
- Solo con la niebla de guerra prendida. Código: `creepsVen` (`vtt-hexgrid/js/03`) y `dueloElegirObjetivoMapa` (`js/13`).
- **La luz de los creeps** (hecha el mismo día): un creep con Luz portada (el Gusano de luz) ilumina su disco para todos y se lo ve de lejos
  en la oscuridad; su visión de más se suma a su radio. Uno oculto, en Sigilo o caído no alumbra.
- **Las áreas** (dueño, el mismo día: «hacelo con la casilla central»): un hechizo de área de un creep apuntado a una casilla central que su
  bando no ve → «👁 No la ven» con «Tirarlo igual» / «Elegir otra casilla» (js/13, `dueloElegirAreaMapa`). Los conos y las líneas salen de
  quien los tira: no preguntan.

## P480 — 👹 Los jugadores ven como los creeps (2026-12-18) ✅

Pedido del dueño. Decidido por Claude, a revisar si hace falta: cuentan solo los creeps que el jugador ve (uno escondido no se delata); se pinta solo
dentro de lo que el grupo ve ahora; la luz que delata de lejos no se pinta (lo dice el cartel). La niebla de los creeps es solo la gris (dueño). La
casilla desde donde ataca un personaje queda a la vista de los creeps hasta que pase la ronda, aunque se mueva (dueño: «el hexágono»).

### P481 — 🌫 La niebla propia del GM ✅ (2026-12-18)
Dueño: «una herramienta para probar como máster… que el GM tenga una niebla de guerra gris que le permita ver solamente lo que ve sus fichas, sus
tokens». Hecho: «🌫 Mi niebla» en el menú 👁 del mapa (vtt-hexgrid/js/178). Decidido por Claude, a confirmar: anda aunque la niebla del mapa esté
apagada; los tokens del GM (creeps y NPC) se ven siempre; la casilla delatada y la luz cuentan como en `creepsVen`.

### P482 — 🗂 La columna de avisos de la vista, ▶ Siguiente plegado, la C y achicar los carteles ✅ (2026-12-18)
Dueño: «estas tres notificaciones sobre niebla y visibilización estorban… unificar el lenguaje y ordenarlas en una columna vertical junto al log
de la mesa»; «cuando es el turno de algún personaje controlado por el GM… el botón de siguiente también se vea en la barra cuando el menú está
plegado»; «en modo combate… cuando apriete C, el mapa se centre en el token… cuyo turno está vigente»; del cartel de la línea de tiro: «no me permite
ver el mapa… y no puedo minimizarlo». Hecho (vtt-hexgrid/js/179, js/04, js/06, comun/aviso-combate.js). Decidido por Claude, a confirmar:
- El orden fijo de la columna: Tu niebla, Como jugador, Revelando, Zonas de riesgo, 👹, Lentes. El botón «🕵 Ver zonas de riesgo» de arriba se retiró:
  pasó a ser la tarjeta violeta que late («Tenés a alguien en sigilo · Ver»).
- «Lo juega el GM» = un creep, un token suelto del GM o un personaje/invocación que el GM controla con 🎮.
- Todos los carteles de `AvisoCombate.mostrar` (no solo el del tiro) llevan el «—» para achicarse; Esc con uno achicado lo vuelve a abrir.

## P483 — 🍺 Taberna: ¿un tope por subida, o parroquianos que suben según lo que se juega? (2026-12-18, abierta)

Contexto: en Tres copas cualquiera puede subir lo que quiera (pedido del dueño). Los parroquianos suben números fijos (La Rica aburrida
5 a 12, La Bocona 3 a 6…): si un jugador con mucha plata sube 100, sus subidas quedan chicas y se pierde el sabor de cada personalidad.
Hoy ya hay dos frenos: un parroquiano nunca pone en una mano más que el personaje que menos tiene, y los pozos aparte (quien va con todo
con menos solo gana hasta lo que puso). Opciones:
- **A. Que las subidas de los parroquianos se midan con la entrada** de la mesa (la elige el GM): con entrada 5, La Rica sube 5 a 12; con
  entrada 50, 50 a 120. La mesa barata y la cara se sienten iguales.
- **B. Tope por subida** para todos: nadie sube más que lo que hay en el pozo (o que N entradas). Corta al rico que quiere aplastar.
- **C. Las dos.** (Propuesta de Claude: A seguro; B opcional, que el GM la prenda al abrir la mesa.)
El dueño no está convencido todavía: se decide después de probarla con el grupo. Ver `docs/minijuego-tres-copas.md`.
**Idea del dueño (2026-12-18):** que la entrada la elija un jugador: los sentados tiran un dado, el que saca más abre la mesa y elige la
entrada, y ese valor se toma como el promedio de lo que se juega (las subidas de los parroquianos se miden con él: la opción A, con la
entrada puesta por un jugador). Falta definir: ¿una vez por mesa o en cada mano?, ¿el GM sigue abriendo la taberna y los jugadores solo
eligen la entrada?
**✅ Decidido (dueño, 2026-12-18):** en cada mano los jugadores tiran un d20 (empate: piedra, papel o tijera); el que ganó la mano
anterior no tira. El que abre elige la entrada (como mucho el tope de la mesa, visible) y las subidas de los parroquianos se miden con
ella (opción A). El GM abre la taberna. El tope es para todos: nadie pone en una mano más que el personaje sentado que menos tiene.
Aplicado en `comun/tres-copas.js` y `taberna/taberna.js`.

## P484 — 💥 «Revienta» como efecto de una habilidad de creep (2026-12-21) ✅

Contexto: después de «Explota al morir» (P477), el kamikaze: un creep que revienta al usar una habilidad.
**✅ Decidido (dueño, 2026-12-21, sobre las propuestas):** 1) el creep **muere al reventar**, con una casilla «sobrevive» opcional (una bomba que
lanza y sigue en pie); 2) **estalla en su propia casilla**; 3) **se esquiva con dodge roll** si le quedan No2 y **les pega también a los aliados**,
igual que la pasiva; 4) si además tiene «Explota al morir» y muere reventando, **una sola explosión**.
Aplicado en `comun/explota-morir.js`, `comun/creep-editor.js`, `comun/creep-acciones.js` y `vtt-hexgrid/js/175-explota-morir.js`.

## P485 — 🧙 Pasivas nuevas del Mago (2026-12-21) — en curso

Contexto: punto 10 de la lista de diseño, «Más pasivas para Mago, Support y Debuffer». Empezamos por el Mago.
**✅ Elegidas (dueño, 2026-12-21):** Eco arcano (un área tuya pega a 3 o más → recuperás **2 SP**), Concentración (no te moviste → +1 PdG.Esp),
Afinidad elemental (elegís un elemento: +1 de daño de ese elemento y su Carga Elemental cuesta 1 SP menos), Sangre por maná (si te falta SP,
pagás con vida: 2 de vida = 1 SP), Hechizo veloz (el primer hechizo de cada turno cuesta 1 No2 menos), Mente blindada (+2 Res.Mt; «puede servir
para cualquiera»: etiquetas Cualquiera y Mago) y Precisión arcana (tus áreas no le pegan a UN aliado que elegís). Descartadas: Mente amplia y
Escudo de maná.
**Confirmadas (dueño, 2026-12-21):** Concentración desde la ronda 2; varitas y SP X afuera de Hechizo veloz y Sangre por maná; la Precisión solo
importa en las áreas que pegan a aliados. Falta: el costo de Mente blindada (preguntó por qué 2 de Job).
Interpretaciones de Claude (a confirmar con el dueño):
- ~~Mente blindada cuesta 2 de Job~~ → **se sacó** (dueño, 2026-12-21: «que Mente serena dé +2 a la resistencia mental. Y listo»): Mente serena pasa a +2 Res.Mt por 1 de Job, con la etiqueta Mago.
- **Concentración**: como la Apuntada de las ballestas — «no te moviste en esta ronda», desde la ronda 2 del combate; que te empujen no cuenta.
  Vale para los hechizos y habilidades que tiran PdG.Esp; se suma con el Foco del anillo. Hechas: `comun/pasivas.js`, `comun/quieto.js`
  (`CONCENTRA`), `vtt-hexgrid/js/126-quieto.js` y `quietoDe` en js/13 (el cuadro del duelo dice «🧘 concentración»).
- **Hechizo veloz**: «hechizo» = una habilidad que cuesta SP (no las que se cobran «como un ataque» ni un Flash; las de No2 en X tampoco). Las armas
  especiales (varitas) no entran: ya tienen su propia rebaja del primer uso. Hecha: `FichaBotonera.hechizoVeloz` (la marca `S.ataquesArma._hechizo`).
- **Sangre por maná**: solo en las habilidades de SP fijo (las de SP X y las varitas siguen con lo suyo); pregunta antes, deja quedar caído
  avisando. Hecha en `FichaAcciones.ejecutarHabilidad` (`Combatiente.sangrePorMana`).
- **Afinidad elemental**: el elemento se elige al sumarla (ficha, personaje nuevo, invocación y creep); para cambiarlo, se saca y se vuelve a sumar.
  El +1 es el mismo «+N al daño de un elemento» de los anillos (`masDanoElem`): vale en las habilidades de ese elemento y en el daño elemental de
  un arma. Hecha: `AfinidadElemental` (comun/pasivas.js), FichaResumen, `cargaElemental` (FichaAcciones) y js/53.
- **Eco arcano**: cuenta los que el área dejó con el golpe entero o la mitad (no los que esquivaron ni los aliados que la Precisión sacó); con 3 o
  más, +2 SP (no pasa del máximo). Vale en las áreas de duelo y en la Tormenta / el Meteoro; no en las de curar ni en las que van a aliados, ni en
  las áreas contra escondidos (su duelo va aparte). Hecha: `ecoArcano` (vtt-hexgrid/js/183), desde `dueloGrupoResuelto` (js/13) y js/118.
- **Precisión arcana**: al lanzar el área, si adentro hay aliados, pregunta a cuál no le pega (o «A ninguno»); con la pasiva dos veces, dos.
  Hecha: `precisionArcana` (js/183), desde `dueloElegirAreaMapa` (js/13). Una zona que queda en el piso no entra (solo el golpe del área).
- **Probado con clics** (2026-12-21, «Prueba · General», GM y J1): un creep con las dos lanza un área con fuego amigo sobre J1 y tres creeps;
  la Precisión pregunta y saca al elegido, el Eco da +2 SP una sola vez al terminar. Ojo: la Precisión solo importa en las áreas que pegan a aliados
  (fuego amigo o línea); las demás ya no les pegan.

## P486 — 🕊 Pasivas nuevas del Support (2026-12-21) — en curso

Elegidas por el dueño: Ángel de la guarda, Presencia tranquila (a 2), Cura desbordante (en vez de «Cura que rebota»), Bendición duradera,
Escudo de aliento (+1 Defensa y +1 Res.Esp) y Vínculo (+1 Res.Mt, +1 Res.Esp, +1 Defensa). Para las de cercanía (Presencia, Vínculo): al
entrar, aviso y el emoji entre los estados; al salir, un mensaje flotante.

**Tanda 1, hecha** (comun/pasivas.js; lo que usa el mapa, `PasivasSupport` en comun/estados-aplicar.js, porque el mapa no carga pasivas.js;
el mapa: vtt-hexgrid/js/184):
- **Bendición duradera** (`bendicion`): los estados buenos que pone quien la tiene, si duran turnos, duran 1 más (`PasivasSupport.conBendicion`).
  Uno permanente o «hasta…» queda igual. Sobre otro, en el mapa (`dueloAplicarEfectoBase`); sobre sí mismo, ficha y creep. El Empower va por su
  camino propio: no la lleva.
- **Escudo de aliento** (`aliento`): toda cura que entra deja «Escudo de aliento» (+1 Defensa, +1 Res.Esp) por 1 turno (el «hasta tu próximo
  turno», aproximado). Si la cura no entró (caído, Herida sombría…), no hay escudo. También al ponerle una cura por turno.
- **Cura desbordante** (`desborda`): lo que pasa del máximo queda como Vida extra hasta el fin del combate, con el tope de siempre (la mitad de
  la vida máxima, `vidaExtraEntra`). **De a un aliado por vez** (dueño, 2026-12-21: «solamente un aliado en simultáneo»): la Vida extra lleva de
  origen «Cura desbordante · <quien cura>»; si otro todavía la tiene (`desbordaOcupada`, js/184), la cura llega solo hasta el máximo y el duelo lo
  dice. Interpretación: cuando la Vida extra de ese aliado se gasta, se libera para otro. Las por turno no desbordan.
- Fuera de esto: las zonas de curación y la cura que un creep se da a sí mismo por fuera del duelo no las miran.
- Lo frena (el que manda en el duelo): lo congela la pantalla de quien cura (`extraEfecto` en `efAplicarPedir`, comun/duelo.js).

**Falta**: Ángel de la guarda; Presencia tranquila y Vínculo (con el aviso al entrar y salir).

## P487 — 🧪 Débil, Resistente e Inmune a un elemento (2026-12-22) ✅

Dueño: Débil recibe el doble, Resistente la mitad, Inmune nada; como estados (a mano, por turnos o permanentes) y como pasivas. Débil 0 de Job,
Resistente 1, Inmune 3 (por cada elemento); Resistencia elemental (−2 a todo daño elemental) 2. Una sola compra; las raciales no gastan Job. Débil y
Resistente al mismo elemento se anulan; Inmune gana. Vale también para las trampas y la Quemadura. Lo que decidió Claude: la mitad se redondea para
arriba y va antes que la Defensa especial y las resistencias con número (como ya era en el duelo); lo que deja una pasiva cuenta como naturaleza (ni
bueno ni malo: no se purga).

## P489 — 🥷 Atacar desde el sigilo (2026-12-22, N12) — decidido, salvo de lejos
- ✅ La Evasión de quien recibe queda en **1, sin tirar**, desde cualquier lado («siempre saca uno el que esquiva un ataque de alguien que está en
  sigilo»). Sin Parry ni dodge roll.
- ✅ **Por la espalda**, además, los bonos de siempre: se suman (antes la Evasión 1 reemplazaba al +1 PdG, P201). Y ahí no se tira Percepción.
- ❓ **De lejos** (con rango o con una habilidad, a más de 1 casillero): también Evasión 1, pero la **PdG de quien ataca se divide a la mitad**.
  Provisorio: «todavía lo tenemos que definir con mis compañeros» (con P184).
- ✅ Confirmado por el dueño (2026-12-23): vale igual para las habilidades dirigidas que se esquivan; las que se resisten con otra cosa y las áreas no cambian.

## P488 — 🧿 Pasivas nuevas del Debuffer (2026-12-22) — elegidas, sin programar

- **Maldición persistente**: los estados malos que ponés duran 1 turno más.
- **Ensañamiento**: +1 de daño contra un rival con 2 o más estados malos.
- **Contagio**: si cae un rival con un estado malo tuyo, salta a un rival pegado, que tira la misma resistencia para ver si zafa.
