# Memoria de Claude (para las sesiones en la nube)

> Copia limpia de lo que Claude aprendió trabajando con el dueño (Saulo). Las sesiones de la compu lo tienen además en su memoria local;
> **las sesiones en la nube no**: por eso vive acá, en el repo. Pasada el 2026-10-31. El repo es **público**: acá no van emails, ids de
> partidas, de personajes ni de cuentas. Cuando aprendas algo nuevo que tenga que valer en cualquier sesión, sumalo acá (una línea, con
> fecha y las palabras del dueño si las hay).

## Cómo hablarle y presentarle las cosas

- **Siempre en español rioplatense**: avisos cortos, propuestas, resumen final y commits. Pasó varias veces que se pasó al inglés después de
  mucho trabajo técnico o de un resumen automático: revisar el idioma antes de cada mensaje.
- **No es técnico**: explicar qué va a ver o hacer el jugador, no cómo funciona por dentro. Preguntar el objetivo antes de proponer arquitectura.
  A veces dicta por voz, en partes.
- **Celular**: si está en el teléfono o en la calle, **nada de tablas**: cada cosa como «Título: texto», un párrafo por cosa. En la compu, a lo
  sumo tablas de dos columnas. Las tablas detalladas pueden ir a los docs.
- **Una skill o un ítem para decidir**: primero el texto original tal cual (con su costo y de qué clase es), una explicación corta de lo que no sea
  obvio y, si sirve, skills parecidas ya auditadas; recién después la pregunta. Si la pregunta va en un cuadro de opciones, repetir la cita adentro
  (el cuadro tapa el texto de antes).
- **Atributos: cada nombre con su número al lado** (dueño, 2026-12-09: «es muy molesto… tengo que estar como haciendo un paralelismo mental»):
  «Constitución 13 · Fuerza 8 · Agilidad 3 · Destreza 5 · Especial 4», nunca «(Con · Fue · Agi · Des · Esp): 13 · 8 · 3 · 5 · 4». Lo mismo con
  cualquier lista de valores: el nombre y el número juntos.
- **Áreas por diámetro**: «diámetro 3 (7 casillas)», nunca «radio N» ni «flor de N». Las luces de varitas y bengalas: diámetro 3.
- **Vocabulario**: «cooldown», no «espera». «SP» es siempre Special Power; «Esp/Especial» es el atributo (ex Inteligencia): se escribe **Especial**, nunca «Espíritu» (dueño, 2026-12-10: «no sé en qué momento flasheaste espíritu en lugar de especial»). La clase/rol se llama
  **Asalto** (no «emboscador»); la de hechizos, **Mago** (él a veces dice «caster»). «Equipo/equipado» incluye las armas. La palabra «trampa», solo
  para lo que coloca una trampa real en el mapa. «Rol Pintoísta» = el sistema y el proyecto; «Piratas en el espacio» = la campaña vieja.
- **Nombres de armas e ítems**: mitad clásico, mitad criollo/rioplatense o fantasía absurda; nada de palabras raras en Argentina (húsar,
  matarife, alfanje). El renombrado de lo viejo está en pausa.
- **«Botón instantáneo»** = los botones flotantes de `comun/flotantes.js` (Empower, Golpe de suerte —el ex «Re-roll» del Support—, Flash…), que se mudan a «Podés usar» del duelo.

- **Las propuestas de las bestias van en el texto del mensaje, no en un archivo .md** (dueño, 2026-12-14: «no me lo pases en archivo MD, pásamelo así en texto»).

## Cómo trabajar

- **Subir sin pedir permiso**: apenas algo queda probado (al menos sin errores), commit + push a `nueva-version` y avisar. Cada push se publica
  solo en GitHub Pages en 1–2 minutos. Si depende de reglas de Firestore, subirlo igual y recordarle que las pegue en la consola (las pega él).
- **Lo estructural, sin reportes intermedios**: en cambios internos que él no puede ver, encadenar los pasos (probar, subir, documentar) y cortar
  solo para una decisión suya o si algo se rompe. Al terminar un tramo largo, un reporte completo para que lo lea en la compu.
- **La cola, por orden de antigüedad** (dueño, 2026-11-29): «retomemos la lista por orden de antigüedad, sin mandar al final nada, no importa que yo
  te haya pedido para revisar con tiempo. Yo a lo sumo, si llega una tarea que veo que no tengo tiempo, la vuelvo a pasar al final». Al proponer «la
  siguiente», tomar la **más vieja** de `docs/cola-de-pruebas.md` (no la recién anotada), incluidas las «(revisar con tiempo)» y «(conversación)»;
  las de «Probar con clics» se agrupan aparte. Lo nuevo que pide se anota al final y espera su turno, salvo que él diga «hacelo ahora» / «primero».
- **Sistema prolijo antes que rápido**: una sola pieza común en `comun/` usada por ficha, GM Tools y mapa; sin copias «por ahora» ni caminos viejos.
- **Mudar código**: copiarlo tal cual y comparar CADA función movida contra el original (un error así llegó a publicarse).
- **La regla manda**: una regla del juego vale en todos los caminos (duelo, botón, personaje, creep, invocación). Las reglas de combate son
  **iguales para personajes, invocaciones y creeps**: nunca dejar a uno «para más adelante».
- **Automatizar o aclarar**: si se puede automatizar, se automatiza; si no, se aclara (⚙ Automatizado / ✋ A mano, en «Detalles técnicos»).
  **Sin silencio**: lo automático tiene su Anuncio para quien lo dispara y para quien lo recibe (patrón de `vtt-hexgrid/js/66-zona-extra.js`).
  **Salida a mano**: en cada automatización nueva, preguntar en una línea si vale «Aplicar automático» / «Resolver a mano» (decide él).
- **Las tiradas las hace el involucrado, con el cuadro del duelo de siempre** (dueño, 2026-11-10: «no quiero que las tiradas las haga sola el mapa…
  le quitan la sensación de que el jugador está involucrado»; y «¿por qué no usás el menú del duelo habitual?… no entiendo por qué de pronto empezaste a
  usar este menú que te inventaste de la nada»): cada uno tira con su botón; el mapa no tira solo. **No inventar carteles nuevos para tirar: una
  contienda va en el cuadro del duelo de siempre** (`contiendaDuelo`, vtt-hexgrid/js/78), con el GM tirando por el ausente y ✋ a mano como en
  cualquier duelo. Lo que falta convertir: `docs/pendientes.md`, «Tiradas que todavía hace sola el mapa».
- **Excepción a propósito**: los efectos de arma sobre el golpeado (`efectosGolpe`) se recuerdan y se tiran, no se aplican solos, salvo pedido.
  Las «inmunidades a X» de ítems nuevos son un estado recordatorio «Inmune a X (origen)», sin mecánica (6 anillos/pergaminos viejos sí la tienen).
- **Texto de una skill o ítem**: el efecto práctico en números primero, la tirada después, las notas al final. El texto visible dice solo qué pasa:
  los términos llevan su globo del glosario (`comun/glosario.js`) y lo técnico va a «Detalles técnicos».
- **Redondeo**: los debuffs para abajo, los buffs para arriba, salvo aviso.
- **Preguntas de diseño** sin decidir → `docs/preguntas-abiertas.md` (número, contexto, fecha; ✅ al decidir). **Ideas que dicta al pasar** →
  `docs/pendientes.md`, «💡 Ideas del dueño para retomar». Lo que necesita que él esté en la compu → la sección «🖥» de `docs/pendientes.md`; cuando
  dice «estoy en la compu», leerla y proponer. Lo que deja «para más adelante», anotado en el repo (nunca solo en el chat) y preguntarle si lo suma
  también a «Herramientas de diseño» (`preguntas-diseno/`, pestaña «A desarrollar»; solo se suma ahí cuando él lo pide).
- **Avanzar antes que trabarse** en balance y diseño: medir lo justo, decidir con criterio, anotar lo abierto y seguir. El GM afina lo puntual.
  La prueba a fondo («romper el juego») va al final.
- **Simuladores de balance**: con el inventario real del catálogo, no con curvas de diseño.
- **Decisiones relajadas**: es un juego entre amigos; lo que se relaja en anti-trampa o privacidad se anota en la tabla «Antes de abrirlo al
  público» de `docs/plan-sistema-nuevo.md`.
- **Solo compu**: no adaptar ni probar nada para pantallas de celular salvo pedido (la excepción es `preguntas-diseno/`).
- **«La otra conversación»** que dejó trabajo hecho suele ser el mismo dueño desde otra cuenta o la otra máquina: continuar su trabajo, revisando
  `git log` y los docs antes de tocar algo grande. Antes de un cambio grande en `ficha.html` o `gm-tools.html`: `git status` y `git log --oneline -5`.

## Diseño del juego

- **Los textos que ve el jugador no llevan notas de desarrollo** (dueño, 2026-11-27: «hay muchas notas y aclaraciones tipo "fecha, dueño:" todo eso no
  debe llegar al jugador»): la descripción de una habilidad, ítem, pasiva, estado, trampa o creep dice solo qué hace (con «⚙ Automatizado / ✋ A mano»);
  las fechas, las citas del dueño y el porqué de un cambio van a `docs/` (cola, preguntas) o a un comentario del código, nunca al texto visible.
- **Descripciones sintéticas; las minucias, en un cuadro aparte** (dueño, 2026-11-27, sobre el Contraataque: «es muy reiterativo, se entiende con
  menos… que todas las aclaraciones de las minucias vayan en un cuadro aparte, que sea el detalle, que la descripción de la habilidad sea bien
  sintética y clara»): la descripción dice en una o dos frases qué hace y cuánto cuesta; las excepciones, los casos raros, lo que pasa con el Bloqueo,
  el turno ajeno, lo automatizado, etc., van al **detalle** (cuadro aparte). Nada que hable de otra habilidad o pasiva («sin esta habilidad…»).
  **El criterio** (dueño, 2026-11-27): la descripción, que es la que se muestra al lado del duelo mientras pasa la habilidad, dice **qué hace y cuál es
  el efecto** («Ataca con su arma en un giro a todos a su alrededor.»; «Tira una nube que envenena.»); el detalle, las minucias mecánicas: qué se tira,
  con qué se resiste, en qué momento se dispara el efecto, las excepciones, las dudas. Un solo cuadro de detalle (P361).
  **Empezar por el efecto puntual** (dueño, 2026-11-30, sobre Mala sombra: «tuve que leer muchísimo texto antes de tener la menor idea para qué
  servía»): arranca con qué hacés y qué efecto puntual tiene, corto y concreto (ejemplo del dueño: «Le echás una mala sombra a alguien dentro de
  tu Rango. Los personajes a su alrededor deben resistir para no perder 1 lugar en el orden de turnos.»); recién después, cómo se resiste, cuánto
  dura y lo demás (y las minucias, al detalle).
  Versión que le gustó («así me gusta mucho»): «Los rivales pegados a quien tenga Mala sombra resisten al empezar cada ronda o bajan 1 lugar en
  el orden de turnos. Se la ponés a cualquiera dentro de tu Rango (un aliado, vos o un rival) y dura 2 turnos.» + 📋 Detalle: quién se resiste
  con qué, el empate, lo ⚙ automatizado. El costo no se repite en el texto (ya está en «Costo»).

- **La Percepción siempre incierta** (2026-11-11, dueño: «que no se sepa bien para qué estás tirando… no importa si es el máster o un jugador»):
  todo cartel que pide Percepción nombra solo a quien percibe con una frase incierta («Fulano siente un movimiento extraño…»,
  `Combatiente.percepcionIncierta`) — nunca quién está escondido, cuántos, qué hace (moverse, poner una trampa, robar), dónde ni el paso. El
  detalle, plegado y solo para el GM. Ver `docs/guia-de-diseno.md`.
- **El escondido sí sabe quién lo puede notar** (2026-11-11, dueño): la Percepción es incierta para quien la tira y para la mesa, pero al
  escondido se le nombra a quien lo puede notar («Rata de prueba 1 podría haberte notado — tirá tu Sigilo»); «Alguien» solo si ese también está
  escondido.
- **Esencia sandbox**: plataforma, no corsé. Avisar en vez de bloquear, salida manual siempre, no imponer balance; la creación es colectiva (del grupo).
- **Nitros (No2) muy preciados**: un costo bajo en No2 es una ventaja grande; lo barato en No2 es de calidad baja o tiene límites.
- **Habilidades que se sientan**: si gasta la acción, además del estado suma algo de daño o algo concreto; ante la duda, un poco para arriba.
- **Creeps agresivos**: los jugadores tienen muchas herramientas (consumibles, support, re-roll, wildcards); ante la duda, la opción más agresiva.
  La alarma es lo contrario: una acción que no le hace nada a nadie.
- **Visión y Percepción en un creep** (dueño, 2026-11-09): la Visión y el Campo de visión no le dan ninguna ventaja a un creep (el GM ve todo el
  mapa), pero la **Percepción sí le sirve**: «los jugadores en sigilo el GM no los ve», y es la Percepción la que los descubre. No decir que un
  +Percepción «no le sirve» a un creep.
- **Versión creep, más potente**: al adaptar una skill de clase a creep, proponerla un escalón arriba (tienen menos skills y menos combos).
- **Vida de un creep = Con × 5 + bonos**, sola. Al editar un creep por script, recalcular con `CreepCalculo.actualizarHpMaxPorCon` (y el No2 con
  `actualizarNo2PorAgl`).
- **Creeps base** (`comun/creeps-base.js`) y las skills de creep anteriores a la tanda de 20 por rol: no son referencia; no condicionar el diseño.
- **Skills de creep, rol por rol** (`docs/diseno-roles-creep.md`): al entrar a un rol, primero la lista completa de conceptos (y las skills de clase de
  ese rol), después elegir; siempre avanza el rol con menos conceptos. **Diseñar todo, programar después**: cuando él lo pide, se definen sin programar
  y se programan juntas cuando dice «ahora programalos».
- **Auditorías**: se define → se programa → pruebas automáticas → se sube → se anota «para probar» en `docs/pruebas-en-el-mapa.md`. Las pruebas en
  el mapa, todas juntas cuando él dice «corré/probá todo»; no ofrecerlas en el momento.
- **Elementos por rol** (estilo, no regla): Mago arcano/fuego/hielo/rayo/ácido; Debuffer siniestro y tóxico; Support luz.
- **Encuentros** («lo mismo que con las minas»): `docs/metodo-diseno-encuentros.md` (grupo → cada creep → progresión → botín).
- **Rework de armas**: Tipo por Tipo y calidad por calidad (`docs/rework-armas.md`), nunca completar calidades de un saque; anotar el porqué y lo
  descartado (sale de ahí un manual del criterio de diseño). **Trampas**: solo se auditan las que se compran (`docs/rework-trampas.md`).
  **Testear un tipo de arma en una calidad**: `docs/metodo-testeo-armas.md`. **Balance de defensas**: tabla «Antes → después» por slot, las
  resistencias elementales aparte.
- **Catálogo**: sin imágenes de ítems durante el desarrollo (la función de cargar imagen queda). El «Detalle» manda: si promete algo que sus
  números no tienen, se corrige el ítem; descripciones narrativas vacías, se completan; «resistencia a crítico Tipo N» sin número = +1. El Excel
  se retiró: el catálogo es `comun/catalogo.js`. **Subir/bajar/auditar** cualquier elemento: un solo mecanismo (`docs/plan-subida-unificada.md`).
- **Clases**: `docs/clases-borrador.md` (el PDF viejo) no es referencia: se adapta a las decisiones nuevas. Las skills de clase se cargan en
  `comun/skills-clase.js` solo cuando él las cierra.
- **Reglas de casteo**: proceso por pasos en `docs/proceso-casteo.md`; decisiones antes que código.
- **El origen de las especies**: la única partida real. Los drops los decide él al terminar cada combate (no plantearlos como duda). Su ficha
  «Estrella culona» es de prueba (se puede tocar). Lo demás de esa partida no se modifica sin su permiso explícito; leer sí.

## Probar

- **El chequeo previo**: `comun/pruebas.html` en verde (`window.PRUEBAS = {total, fallas}`).
- **Probar desde el mapa** con la Botonera, con capturas, con tokens visibles (salvo que la prueba sea de lo oculto), en las partidas de prueba
  («Claude · pruebas», «Renacuajos no binaries», «Test con claude elsaulo», «Test29-9»: crear, modificar y borrar libre, sin restaurar después).
  Al terminar: duelos con «Terminar duelo» (la ✕ solo esconde), carteles aceptados, menús cerrados, el mapa limpio. Si una tirada tiene que salir
  alta o baja: «✍ Elegir manualmente» con un número fijo.
- **«Claude · pruebas 2» tiene las tres cuentas de prueba, con un solo personaje por jugador** (2026-11-20, dueño: «que cada jugador tenga
  asignado un solo personaje para que sea más claro, porque rara vez un jugador va a tener más de un personaje en su control, salvo que sea una
  invocación… para las pruebas me gustaría mantenerlo así»): el GM, el Jugador 1 («Blanco J1») y el Jugador 2 («Blanco J2», igual al otro:
  nivel 1, 10/6/6/6/8, vida 50, un Cuchillo de cazador). Los dos tienen token en el mapa «Prueba · R4 M4». «Blanco J1 b» (el segundo personaje
  que tuvo el Jugador 1) se sacó ese día: **no volver a darle un segundo personaje a un jugador**; si hace falta otro rival, un creep o Blanco J2.
  **Lo que necesita dos personas distintas** (pasar cosas, aceptar ofertas, duelos entre jugadores) **se prueba con J1 y J2**, cada uno en su
  pantalla. Un jugador pone su token con 🎭 → «Traer a … ya». Al terminar: narrativo, sin orden de turnos, sin ofertas pendientes.
  **El nombre visible de J1, de J2 y del GM de pruebas es el de su cuenta** (2026-11-20, dueño: «ponerles el nombre que sea igual al email asociado
  a esa cuenta»; «quiero lo mismo para la cuenta del GM de pruebas»): en
  «Claude · pruebas 2» y en el clon de El origen cada uno se llama como la parte de su email anterior a la arroba (se cambia en el inicio, «✎ Mis
  nombres»). **Ese nombre no va al repo** (ni en docs, ni en commits, ni en nombres de archivos): acá se sigue diciendo «Jugador 1 / Jugador 2» y
  «GM de pruebas». Las capturas lo muestran: quedan fuera del repo.
  **Las capturas y videos que se le mandan al dueño no se borronean** (dueño, 2026-12-06: «borronear el nombre de cuenta y el log de la Mesa no es
  necesario, no me cambia absolutamente nada»): ni la barra de arriba, ni la Mesa, ni el nombre del token. Lo que sigue valiendo: nada de eso al repo.
- **Dónde se prueba** (2026-11-21, dueño): las pruebas generales van siempre en «Claude · pruebas 2»; el clon de El origen queda solo para
  las pruebas específicas que él pida.
  (2026-12-10, dueño: «quitemos esa regla de que no se puede usar el clon… usemos por default clon pruebas pero de vez en cuando te voy a pedir
  pruebas en el clon»): el clon se abre sin problema cuando lo pide; la original, nunca.
  **Desde el 2026-11-24 arrancan siempre en el mapa «Prueba · General»** de «Claude · pruebas 2» (dueño: un mapa fijo «para no armar y desarmar
  cada vez»), y **al terminar se corre la vuelta**: cerrar el mapa, las fichas y GM Tools de la partida y `node herramientas/mapa-general/restaurar.js`
  (con `MAPA_FOTO_DIR` = la carpeta de la foto, fuera del repo; leer su `LEEME.md`): deja el mapa, las fichas y los creeps como en la foto y dice si
  quedó igual. Qué tiene: **un personaje por jugador** (Blanco J1, Blanco J2 y Blanco J3, este del Jugador 3, igual a los otros dos) a la izquierda;
  **dos invocaciones** puestas, **la Abeja de prueba del Jugador 1, que VUELA** (pasiva Vuela) y **la Abeja de prueba 2 del Jugador 2, que no
  vuela**; a la derecha **siete creeps del pool esencial, de nivel 1, nombrados por su rol** (Warrior · Hachero, Tanque · Escudero, Liviano ·
  Sangrador, Rango · Tirador, Mago · Piromante, Support · Sanador, Debuffer · Maldito), todos a la vista; en el medio **seis sólidos separados**
  (dos columnas, dos cajas, una roca grande de 7 casillas y un muro corto de 3) y **lugar libre** al sur. Narrativo, sin orden de turnos, sin
  niebla, y publicado. Si una prueba necesita otra cosa (un ítem, una habilidad, un charco), se arma ahí y la vuelta lo saca. Si se cambia a
  propósito el punto de partida, sacar una foto nueva (`foto.js`) y anotarlo acá.
- **Ojo con los respaldos «restaurar todo» de una partida de prueba** (2026-11-05: se borraron los 17 tokens y el estado de «Mapa 1» de
  «Claude · pruebas»): el primer mapa puede tener un documento en `mapas/_principal` (solo el nombre, si se lo renombró), pero sus tokens y su
  estado viven en `tokens/` y `mapa/`. Un script que recorre `mapas/*` y guarda `mapas/<id>/tokens` bajo la clave `_principal` pisa lo de
  `tokens/` con vacío, y al «restaurar» borra todo. Saltear `_principal` al recorrer `mapas`, y no borrar nunca una colección entera porque el
  respaldo la tenga vacía.
- **Sin el mapa disponible, no se prueba «por detrás»** (con funciones o datos simulados): se anota en `docs/pruebas-en-el-mapa.md` y se prueba
  apenas se pueda.

- **El clon de El origen: «El origen · CLON de pruebas»** (2026-11-20, dueño: «una partida que sea clon del origen de las especies… para hacer
  pruebas pertinentes al origen… cada tanto te voy a pedir que la actualices… exclusivamente para pruebas»). Es una copia de la partida real
  para probar ahí lo que es de El origen (el anillo y las abejas de Bizzante, la rata, Prisa de Rocardo) con sus mapas, creeps, tienda y
  fichas de verdad. Tiene solo a **Bizzante, Larry y Rockardo** (sin Aurelius ni la Estrella culona, ni sus tokens). El GM es la cuenta GM
  de pruebas; **Bizzante lo maneja el Jugador 1, Rockardo el Jugador 2 y Larry el Jugador 3** (se le pasó desde el inicio de la partida, «⚙ Partida» →
  «Pasar un personaje a otro jugador»; visto el 2026-11-28. Desde el 2026-12-17 la herramienta del clon asigna también J3, así Larry queda directo a nombre del Jugador 3). Ahí se puede crear, cambiar y
  borrar libre: en la próxima actualización se pisa todo.
  **Reglas**: la original **solo se lee, nunca al revés**, y nunca abriendo ahí el mapa, la ficha ni GM Tools (escriben solas). El clon se
  **actualiza cuando el dueño lo pide** («actualizá el clon») con `herramientas/clon-de-partida/` (leer su `LEEME.md`): lee la original con
  una página que tiene todas las escrituras apagadas, guarda todo en un archivo fuera del repo, vacía el clon y lo vuelve a llenar con una
  página que solo deja escribir adentro del clon, y al final compara una «foto» de la original de antes y de después (tienen que dar
  iguales). Variables: `CLON_ORIGEN="El origen de las especies"`, `CLON_DESTINO="El origen · CLON de pruebas"`,
  `CLON_PERSONAJES="Bizzante,Larry,Rockardo"`, `CLON_ASIGNAR="Bizzante=J1,Rockardo=J2,Larry=J3"` (el dueño dicta por voz: «Vicente» = Bizzante), `CLON_DIR=` una carpeta fuera del repo (los
  volcados tienen ids: no se suben). Tarda unos 3 minutos. No copia tiradas, historial, duelos, botín ni el combate a medias: el clon
  arranca en narrativo. Al actualizar, avisarle qué personaje quedó sin jugador si cambió algo.

## Sesiones en la nube (desde el 2026-10-31)

- **Armar las condiciones para probar, no darlo por «sin probar»** (2026-11-11, dueño, sobre «no hay invocaciones vivas» y «ningún creep la tiene»:
  «para probar estas cosas vos deberías poder crear las condiciones necesarias»). Si falta algo para una prueba en el mapa (una invocación, un creep
  con cierta habilidad, un personaje con un arma a distancia, una pared, un charco…), se crea en «Claude · pruebas» (foto antes, restaurar después,
  borrar lo creado). «Sin probar» queda solo para lo que de verdad no se puede (los dados 3D sin internet, una segunda persona real).
- **De a una tarea de programación por vez** (2026-11-10, dueño: «las tareas no las hagas en simultáneo: andá poniéndolas en cola y cuando
  terminás una avanzás a la siguiente»). Con varios pedidos, primero se definen las ideas con el dueño; después van a una **cola de
  programación** (`docs/cola-de-pruebas.md`, sección de programación) y se hacen **una por vez**: un solo ayudante programando a la vez, y al
  terminar (probado y subido) arranca la siguiente. (Antes se lanzaban ayudantes en paralelo y se pisaban los archivos.)
  **Un solo ayudante a la vez, para TODO** (2026-11-11, dueño: «por esto pedí que cada pedido nuevo se agregue a una cola… y no que se realicen
  en simultáneo»): también las pruebas en el mapa, armar mapas o revisar datos, no solo programar — usan las mismas cuentas de prueba y se pisan
  (un ayudante armando un mapa con J1 le «robó» el aviso al que probaba el escudo).
  ~~La cola avanza sola~~ (2026-11-18; **reemplazado el 2026-11-22**, ver abajo).
  **Se avanza de a una, con el ok del dueño** (2026-11-22, dueño: «tengo muchos resultados del día de ayer sin leer y sin revisar… si se
  sigue acumulando, se genera una lista muy larga»): la cola se mantiene, pero **solo se arranca una tarea cuando el dueño dice «avanzá»
  (o «podés avanzar»)**. Al terminarla se le pasan los resultados y **se espera**: él los lee y comenta; lo que corresponda de sus comentarios
  se agrega **al final de la cola** (`docs/cola-de-pruebas.md`); cuando vuelve a decir «avanzá», se toma la siguiente. Nunca encadenar dos
  tareas sin su ok. **«Avanzá con el resto» NO es permiso para encadenar** (2026-11-23: se encadenaron cuatro y el dueño lo frenó: «cuando termines me
  contás y no seguías automáticamente… te tengo que decir yo avanzá después de ver los resultados de cada trabajo»): un «avanzá» = una tarea. El dueño (2026-11-23): «por default vamos a ir avanzando de a una tarea. Puede que en algún contexto yo te
  pida que sigas con la siguiente, si veo que tengo más tiempo y atención… pero si no, vamos de a una» (solo si lo pide con claridad).
  **«Avanzá con la siguiente» = avanzar con la DISCUSIÓN de la siguiente, no programarla** (dueño, 2026-12-22): se le pasa cuál es, cómo la anotó él,
  cómo la interpreta Claude y qué propone, y se discute. No se toca código (ni para arreglar algo que aparezca al mirar) hasta que diga que se programa.
- **Videos de las animaciones, no capturas** (2026-11-10, dueño: «si pudieras mandarme videítos de las animaciones en lugar de capturas, sería
  genial»). Para todo lo que se mueve (pulsos, duelos que se despliegan, vaquita, lava, rayos…), grabar con Playwright
  (`newContext({recordVideo: {dir, size: {width: 1280, height: 720}}, viewport: {width: 1280, height: 720}})`, cerrar el contexto para que se
  guarde el .webm) y pasarlo a mp4 para el celular con ffmpeg (`ffmpeg -y -i in.webm -vf "scale=1280:-2" -c:v libx264 -pix_fmt yuv420p
  -movflags +faststart out.mp4`, recortado con `-ss`/`-t`): cortos (5–15 s) y livianos (< 5 MB). Lo quieto, con capturas.
  **Ajuste (dueño, 2026-11-14):** «no hace falta que hagas videos de todas las pruebas, con capturas me alcanza; cuando necesite video te los pido;
  me interesan para entender cuando hay animaciones involucradas». O sea: video solo cuando hay una animación (nueva o en juego); el resto, capturas.
- **La publicación del sitio a veces falla** (2026-11-10: al dueño le llegan mails «pages build and deployment: Some jobs were not successful»,
  y los ignora). Es un tropiezo de GitHub: el código queda subido, pero el sitio sigue con la versión anterior hasta que una publicación salga
  bien. **Al terminar cada tanda de trabajo, revisar que la ÚLTIMA publicación de `nueva-version` haya salido bien** (herramienta de GitHub:
  `actions_list` / `list_workflow_runs`) y, si falló, volver a lanzarla (`actions_run_trigger` / `rerun_failed_jobs`).
- **Lo oculto, para el GM** (dueño, 2026-11-24): el GM siempre sabe que hay un jugador escondido y quién es (lo ve en la tabla de turnos con su
  nombre); lo que no tiene que saber es **dónde** está. Esconder de la tabla de turnos es solo para los creeps que los jugadores no ven («Es el
  turno del GM»).
- **«Ver detalle» dice las reglas generales, no cada caso específico** (dueño, 2026-11-24, al sacar la Suela gruesa del Muro de fuego: «no
  vamos a poner en los cuadros de detalle cada caso específico, sino que vamos a poner las reglas generales»).
- **Tres listas** (dueño, 2026-11-24, «para ordenar el desarrollo»): **desarrollo** = la cola (`docs/cola-de-pruebas.md`, «🛠 Cola de
  programación»); **para ver en la compu** = `docs/pendientes.md` «🖥 Para recordarle al dueño…»; **diseño** = `docs/lista-de-diseno.md` (catálogo,
  tiers altos, razas, creeps, pasivas… lo que necesita tiempo y dedicación). Cada cosa nueva va a la lista que le corresponde. La cola queda en su orden de siempre; **la de diseño y la de la compu van ordenadas de lo más corto / simple a lo más largo** (dueño, 2026-11-24): lo nuevo se ubica según eso.
  **Cuarta lista, la de la taberna** (dueño, 2026-12-22): `docs/pendientes-taberna.md`, el minijuego que se desarrolla en paralelo; mismo ciclo de a una.
- **«Cuando esté en la compu»**: lo que el dueño deja para revisar en la compu va a `docs/pendientes.md`, sección «🖥 Para recordarle al dueño
  cuando esté en la compu». Cuando escriba que está en la compu (o pida «la lista de pendientes de la compu»), pasarle esa lista entera y
  revisarla una por una.
- **Subir directo a `nueva-version`** (`git push origin HEAD:nueva-version`), no a una rama `claude/…`: lo que no llega a `nueva-version` no se
  publica. Antes de empezar, partir de la última `nueva-version`. Para ver que se publicó: `curl` al archivo en `https://elsauloel.github.io/rolpintoista/`.
- **Tres cuentas de prueba en la nube (desde el 2026-10-31)**: el entorno tiene `ROL_GM_EMAIL`/`ROL_GM_CLAVE`, `ROL_J1_…` y `ROL_J2_…` (nunca
  mostrarlas en el chat ni escribirlas en el repo). Con ellas: leer las partidas por la API REST de Firebase (login `accounts:signInWithPassword`
  con la `apiKey` de `comun/sesion.js`, después Firestore con el token) y **probar en el mapa** con el Chromium sin pantalla (Playwright ya instalado:
  entrar por `index.html` con `#in-email`/`#in-clave`, abrir el mapa con `?partida=`, apretar los botones de verdad y sacar capturas). Para probar
  antes de subir, servir la carpeta en `localhost` (`python3 -m http.server`): Firebase acepta `localhost`. La cuenta GM es GM en «Claude ·
  pruebas» y jugador en El origen (ahí no puede editar fichas ajenas). Las pruebas que igual no se puedan hacer, a `docs/pruebas-en-el-mapa.md`.
- **Pantalla de las pruebas y capturas** (2026-10-31, dueño: «el programa está pensado para la computadora: las capturas y las pruebas tienen que
  ser en una resolución horizontal de pantalla promedio»): el navegador sin pantalla va a **1920 × 1080** (Playwright: `viewport`), nunca tamaño celular.
- **Pruebas automáticas**: necesitan un navegador; si la máquina no tiene uno, decirlo y anotarlo, no darlas por buenas.
- **Seguramente está en el celular**: nada de tablas, mensajes cortos.
- **En la compu**: Claude usa «Claude in Chrome» con dos perfiles (uno es GM en «Claude · pruebas» y jugador en El origen; el otro es GM en El
  origen y jugador en «Claude · pruebas»); mirar siempre con qué cuenta y rol está antes de escribir. Si una pestaña queda frizada, cerrarla y abrir
  otra. Al volver a la compu, **traer primero lo que se hizo en la nube** (`git pull`).
- **Co-GM en El origen** (2026-11-03): desde el 2026-11-03 la cuenta de Claude puede ser co-GM de El origen: igual, ahí solo se lee salvo que el
  dueño pida explícitamente cambiar algo. Ojo: abrir GM Tools o el mapa como GM escribe solo (historial, republicar tarjetas, poner al día creeps):
  para solo mirar, leer Firestore directo con un script.
- **Creeps esenciales: SP o turnos de espera** (dueño, 2026-11-03): los de Especial como atributo principal (magos, debuffers, el Sanador) juegan con SP; el resto, con turnos de espera. Al diseñar uno de Especial, hacer las cuentas con SP.
- **Creeps esenciales: no importa repetir habilidades** (dueño, 2026-11-03): lo que importa es que cada uno tenga identidad y estrategia propias (skills + stats + equipo) que exploten las mecánicas del juego. No marcar las superposiciones como problema.

- **Mover una tarea «al final» de la cola es una sola vez** (dueño, 2026-12-01: «cuando te pedí que pasaras esta tarea al fondo la seguiste empujando
  como última. la idea era moverla al final y después que siguiera su flow»): lo que va al final queda fijo en ese lugar; las tareas nuevas se
  agregan después, no antes. Pasó con el bloque «🔥 Zonas, todas juntas al final» de `cola-de-pruebas.md`.
- **Para costear una skill**: la calculadora de daño por SP está en `guia-de-diseno.md`, «🧮 Calculadora» (≈ 7 puntos por SP; lo gradual, un poquito más barato).
- **No gastarle el cupo de Firebase al dueño** (2026-12-26: se acabó el uso gratis del día y no pudo jugar). Las pruebas en pantalla, contra el emulador local: [`../herramientas/firebase-local/LEEME.md`](../herramientas/firebase-local/LEEME.md). La partida de pruebas de verdad, solo si no hay otra, y sin abrir el mapa de más.
