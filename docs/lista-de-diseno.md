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

> **Orden (dueño, 2026-11-24):** de menos complejo / largo a más, para ir trabajando de menos a más. Lo nuevo se ubica según eso.

- [x] (✅ decidido 2026-11-25: queda una sola pasiva de +1 Rango, que pasa a llamarse «Rango amplificado» (antes Vista de halcón), para todo lo de rango; Largo alcance arcano se saca → cola) **🔭 Diseñar «Largo alcance arcano»** (dueño, 2026-11-24): hoy da lo mismo que Vista de halcón (+1 Rango); Vista de
  halcón queda. Propuesta de partida: algo propio del Mago, p. ej. +1 al alcance solo de habilidades y varitas.
- [ ] **🧑 La clase del personaje y el costo de las habilidades** (dueño, 2026-11-24; conversado el 2026-11-30, **todavía sin programar**:
  «vamos a seguir definiendo cosas»). **Lo decidido:**
  - **Rol para los filtros: la A** — «+ Pasiva» (y «+ Habilidad») abren con los botoncitos marcados según la clase la primera vez y después
    recuerdan lo último que marcaste en ese personaje. Sin campo de rol aparte.
  - **Clase principal, elegida de una lista** (las 7 u «Otra») en el asistente y en la ficha, más un **nombre libre** de cómo la llama el jugador
    (p. ej. Bizzante: clase Asalto, nombre «Asalto ligero / Apicultor»).
  - **Costo de Job:** las habilidades de tu clase principal cuestan 1; las de otra clase, 2. **Desbloquear una segunda clase cuesta 2 de Job**, y
    desde ahí sus habilidades cuestan 1. (Hoy está programado distinto: cualquier habilidad del pool cuesta 1 y solo las propias 2.)
  - **💎 Piedras de clase (dueño, 2026-12-02, reemplaza lo de arriba y la «piedra por cantidad»):** la primera piedra (la clase principal, al crear el
    personaje) cuesta 0; cada piedra nueva cuesta tantos puntos como piedras ya tengas (con 1 → 1, con 2 → 2…). Skill de una piedra que tenés: 1; custom o
    de otra clase: 2. **Sin devolución:** las skills de una clase compradas antes de su piedra siguen costando 2 (`jobCompra`). Programado:
    comun/clases-personaje.js (`costoPiedra`, `jobDesbloqueos`, `congelar`, `PIEDRA_APAGADA`).
  - **«Ver» de una habilidad dice de dónde salió** («De la clase Shooter» / «Propia» / «De la biblioteca, subida por X») y el porqué del Job
    («1 punto: es de tu clase» / «2 puntos: es de otra clase»).
  - **Sin notas de desarrollo en el «📋 Detalle»** («Auditada…», «📜 Adaptada del borrador…»): sacarlas de todas (ya era la limpieza de ~200).
  - **«Costo» dice de qué:** «3 SP · 1 No2».
  - **Primero se acomoda el sistema, después los personajes que ya existen** (p. ej. con Job «en deuda» que se recupera a medida que avanza el
    juego). Bizzante es el ejemplo: hoy tiene «Asalto ligero/Summoner/Support/Shooter/Warrior» escrito a mano.
  - **Summoner:** el dueño está definiendo las reglas con el grupo; se carga después.
    **Para esas reglas (dueño, 2026-11-30):** «el Especial y la resistencia a las tiradas que van con Especial, es muy probable que las invocaciones
    la compartan con el caster; pero la Defensa, por ejemplo, la tienen propia». Hoy (P343) una invocación resiste una trampa, una zona, etc. con
    **sus** números (Res.Mt, Res.Esp…). Cuando se definan las reglas del Summoner, revisar qué stats de una invocación salen del que la invocó
    (InvCalculo.statValor, `statYEstadosDe` en vtt-hexgrid/js/08) y cuáles son suyos.
  - **El nombre libre va en «Subclase»** (2026-11-30): el campo se queda, y el paso a paso del personaje nuevo explica bien la diferencia
    (Clase = de la lista, define el costo; Subclase = cómo la llama el jugador).
  - **Personajes que ya existen: se les recalcula el Job** con la regla nueva y quedan en negativo, provisoriamente, hasta resolver cada caso.
  - **¿Una principal o varias a 1?** Lo resuelve el dueño con Seba por su lado (2026-11-30: «desestimarlo»); queda programado con una principal + desbloqueadas.
  - **Desbloquear otra clase es narrativo** (2026-11-30): cuando la historia lo da y hay Job, se acuerda con el GM. Nada que programar ahí.
  - **Sin tope de clases** por personaje.
  - **Deuda de Job:** Job en rojo y negativo («Job −3») con un cartelito («Este personaje debe 3 puntos de Job: los va recuperando con los
    próximos que gane»). No bloquea nada.
  **«+ Habilidad»** (maqueta aprobada, 2026-11-30): el texto «Las de tu clase (X) y las de las clases que desbloqueaste (Y) cuestan 1 de Job; las de
  otra clase, 2. Te quedan N»; cada botón dice su costo (tu clase ★ resaltada, desbloqueada 🔓 con borde dorado, las demás «2 de Job»); adentro de
  una clase ajena, «X no es tu clase: cada una cuesta 2…» + botón «🔓 Desbloquear X» (la misma ventanita de la cabecera). **Misceláneas: 2 para
  todos.** **Sin clase elegida: todo a 2** (cambiado por el dueño el 2026-11-30; antes era a 1), con el aviso «Elegí tu clase principal arriba, en la cabecera».
  **«+ Pasiva»** (2026-11-30): abre con la clase principal y las desbloqueadas marcadas (+ 🌐 Cualquiera) y después recuerda lo último marcado en
  ese personaje. **Las pasivas no cuestan según la clase**: el rol solo filtra; cada una sigue con su costo.
  **Orden propuesto para programar:** 1) ✅ (2026-11-30: `comun/clases-personaje.js`, `ficha-personaje/js/15-clases.js`) cabecera (Clase de la lista, Subclase libre, «Clases» con 🔓 desbloquear / ✕ sacar); 2) ✅ (2026-11-30: `ClasesPj.jobHab`, `FichaLupa.jobCostoDe(x, meta)`; a mano en el editor = `jobCostoAMano`) el costo de Job
  (tu clase y desbloqueadas 1, otra clase / Misceláneas / propias 2, sin clase todo 1, cada desbloqueo 2) y la deuda en rojo; 3) ✅ (2026-11-30) «Ver» (Origen,
  Costo con unidades, el porqué del Job, sin notas de desarrollo en el Detalle); 4) ✅ (2026-11-30) «+ Habilidad»; 5) ✅ (2026-11-30; lo recordado, por personaje y en cada compu) «+ Pasiva»; 6) ✅ (2026-11-30) el asistente de personaje
  nuevo (explica Clase vs Subclase); 7) repasar los personajes que ya existen (elegir la clase y recalcular el Job): **lo hace el dueño con el grupo en la próxima sesión** (2026-11-30); hasta que cada uno elija su clase, todas sus habilidades de clase cuestan 2 (quedan en deuda, en rojo).
  **También decidido:** las propias (custom) siguen en 2; una ✕ en el botoncito saca una clase desbloqueada por error y devuelve los 2; desbloquea el jugador desde su ficha. Quedan los dos campos: Clase (de la lista) y Subclase (libre). **Cómo seguimos:** paso a paso desde la ficha (cómo se carga y cómo se ve), antes
  de volver a la cola general.
- [ ] **🐝 Cargar la clase del Summoner** (dueño, 2026-12-01: «otra cosa pendiente para anotar a la lista de diseño es cargar la clase del
  summoner»): sumar el Summoner como clase de la lista (hoy son 7: Warrior, Asalto, Tanque, Mago, Shooter, Support, Debuffer), con sus habilidades
  y pasivas. Depende de las reglas que el dueño está definiendo con el grupo (ver arriba, en «La clase del personaje»: qué stats de una invocación
  comparte con quien la invoca —el Especial y sus resistencias, probablemente— y cuáles son propios, como la Defensa).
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
- [ ] **🏷 Pasivas** — [`etiquetas-pasivas.md`](etiquetas-pasivas.md) (etiquetas hechas; abajo, lo que quedó de diseño).
  **Revisar las etiquetas de las 47 pasivas de fábrica, en 5 tandas de a 10** (pasó de la cola a esta lista, dueño 2026-11-26): mostrarle cada
  tanda de la tabla de la sección 3 de `etiquetas-pasivas.md` y aplicar lo que corrija. Tanda 1 ya mostrada (2026-11-26), sin respuesta; sugerencias de
  Claude: Voluntad de hierro +🌐; Temple mágico 🌐 🛡 (sin Mago); Vuela solo 🌐.
- [ ] **🧑 Clases / roles de los personajes de los jugadores** — hoy el personaje no dice qué clase es (anotado en la cola como tarea de
  desarrollo para más adelante; el «qué es una clase» es de diseño).
- [ ] **🆙 Diseñar el nivel 2 de las skills de clase** (dueño, 2026-12-02: «diseñar level 2 de las skills de clase»): una versión de nivel 2 para cada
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
- [ ] **🧬 Razas** (y las marcas de las pasivas «racial / criatura / solo personajes», de abajo).
- [ ] **👹 Creeps** — los roles y sus ideas: [`diseno-roles-creep.md`](diseno-roles-creep.md); los humanoides nuevos:
  [`creeps-humanoides.md`](creeps-humanoides.md); la auditoría de skills: [`auditoria-skills-creep.md`](auditoria-skills-creep.md).
- [ ] **🎯 La «Apuntada firme» de las ballestas** (dueño, 2026-11-24, junto al catálogo): las dos ballestas que la tienen (de mira, de vigía) están
  archivadas; decidir si vuelven al catálogo ampliado (y entonces probarla con clics: misma pieza que la apuntada simple).
- [ ] **📦 Catálogo y tiers más altos del equipo** — [`hoja-de-ruta-rework-catalogo.md`](hoja-de-ruta-rework-catalogo.md) (fases, lo decidido, lo
  pendiente), [`rework-armas.md`](rework-armas.md), [`rework-anillos.md`](rework-anillos.md), [`talismanes.md`](talismanes.md).
- [ ] **📋 Lo de diseño que ya estaba en pendientes** — [`pendientes.md`](pendientes.md), secciones «4. Diseño pendiente», «5. Contenido a
  revisar», «7. Skills de clase» y «8. Crítico y rework del catálogo» (se van pasando acá cuando se retomen).

## Puntuales
