# vtt-hexgrid/

## Qué es

Mapa de hexágonos compartido en vivo (VTT — virtual tabletop) del sistema
nuevo de Rol Pintoísta. Paso 2 de
[`../docs/plan-sistema-nuevo.md`](../docs/plan-sistema-nuevo.md).

## Estado actual

**👥 Personajes y tokens: un solo botón** (2026-11-22, dueño, opción A: «¿no son medio redundantes? ¿No podrían unificarse?»; «que el botón esté en
el menú lateral izquierdo»; «que a los jugadores también se les ofrezca la opción de agregar un token suelto. Que le puedan cargar una imagen, un
nombre y una descripción»). **Reemplaza** al 👥 Personajes de la cabecera (`#personajes-caja`, retirado), al 🎭 del borde izquierdo y a la ventana
«＋ Token nuevo» (`abrirTokenNuevo`, `#btn-nuevo`, retirados, con su «⬇ Traer a … ya»). Las secciones viejas de más abajo («👥 Personajes», «🎭
Poner tu personaje en el mapa: tres entradas», «Tokens: botón 🎭», «"+ Token" abre una ventana propia», «⬇ Traer mi token al mapa») quedan como
historia.
- **El botón**: `#toolkit-tokens` (el mismo lugar del 🎭, ahora 👥) abre `#tokens-menu` (`renderTokensMenu`, js/13). **Una fila por personaje**
  (`TokensAuto.filasPersonajes`, comun/tokens-auto.js): 📜 su nombre abre la ficha en otra pestaña · «✔ en el mapa» (el que se está viendo) o
  «🎭 Ponerlo en el mapa» (su dueño, o el GM, que lo trae **a nombre del jugador**: `ponerPersonajeEnMapa` pone `duenoUid` = el del personaje) · el GM,
  ✓/💤 (inactivo) y la ✕ de borrar (`borrarPersonajeGM`, js/04, con sus dos confirmaciones). Debajo de cada personaje, **sus invocaciones** (solo para
  quien las puede poner), con el mismo «🎭 Ponerlo» (`fichaId~invId`: era el único camino que había, por «＋ Token nuevo»). Abajo: **«＋ Token suelto
  (NPC, objeto…)»** para todos y, para el GM, **«👥 Poner a todos los que faltan…»** (`traerTokensDeJugadores`, apagado si no falta nadie) y **«👹
  Traer creeps…»** (`traerCreepsElegidos`). Se cierra con Esc, tocando afuera o con el mismo botón; se redibuja solo si cambian los tokens o las fichas.
  El cartel al entrar («X todavía no está en este mapa») sigue igual; su «Ahora no» recuerda el 👥 del borde.
- **＋ Token suelto** (`abrirTokenSuelto(editId?)`, js/09): un paso (nombre, **descripción** hasta 600, imagen recortada con `recortarImagen`, color)
  y después la casilla y hacia dónde mira. El de un jugador es tipo `pj` **sin ficha** (lo mueve él); el del GM, tipo `creep` sin ficha (un NPC, borde
  gris, como siempre). Campo nuevo del token: **`descripcion`** (`escucharTokens` lo copia; `TokensAuto.sueltoNorm` limpia nombre y descripción).
  **Se lee** al pasar el mouse por el token (`hoverEstadosHtml`, js/30: el nombre y la descripción, y debajo los estados si tiene) y en su **tarjeta 🪪**
  (`hudSueltoTarjetaHtml`, js/10: imagen grande, descripción, «Token suelto · lo puso X» y ✎ Editar), que va en el primer anillo del HUD para todos; la
  F/📜 de un token suelto abre esa tarjeta. **Lo edita y lo borra quien lo puso y el GM** (`TokensAuto.sueltoPuedeEditar`; `puedoBorrar`); «✎ Editar
  token» de un suelto abre esta ventana (con «Sacar del mapa»), así que un suelto ya no se vincula a una ficha o un creep desde ahí (P276). Un token
  sin ficha ya no muestra el «0» gris de vida (`hudDatos`).
- **Reglas de Firestore** (hay que pegarlas): `descripcion` (texto ≤ 600) en `tokenValido`, y el GM puede cambiar `nombre`, `descripcion`, `imagen`
  y `color` de un token `pj` **sin ficha** de un jugador. Sin pegarlas: crear o guardar un suelto **con descripción** avisa «faltan pegar las reglas
  nuevas de Firestore (descripción de los tokens sueltos). Avisale al GM» y no se crea; sin descripción anda igual.
- **📦 Token suelto paso a paso: iniciativa y vida** (2026-11-23, dueño: «esto es para objetos inanimados»): `abrirTokenSuelto` tiene tres pasos
  (`ve` Cómo es · `ini` «¿Ocupa lugar en la iniciativa?» · `vida` «¿Tiene vida?», con cuánta). Campos nuevos del token: `iniciativa` (bool; lo lee
  `OrdenTurnos.ocupaLugar`), `hp` y `hpMax` (`escucharTokens` los copia; lo puro en `TokensAuto.sueltoNorm/sueltoCampos/sueltoVida/sueltoGolpe/
  sueltoVidaAMano/sueltoRasgos`). Uno nuevo arranca en No / No (P305); uno viejo sin el campo sigue ocupando lugar. Con vida: `hudDatos` la muestra
  (la del GM, secreta para los jugadores, P308), `puedoCambiarVida` deja a quien lo puso y al GM, `cambiarVidaSuelto` (js/10, también Ctrl+Z);
  tarjeta 🪪 y hover con `sueltoRasgos`. **Atacarlo**: `sueltoHooksDuelo` (js/13, en `hooksLocal` antes de `zonaGmHooksDuelo`, solo en la pantalla de
  quien lo puso) ofrece «🪨 Evasión 1 (es un objeto)» sin tirar, resistencia a crítico 0, sin Parry; `dueloAplicarDano` → `dueloDanoSuelto`: el golpe
  entra entero (sin Defensa ni nada), `hp` no baja de 0, «✍ Otro valor» tal cual (P306, P307). Reglas nuevas (`tokenValido` y la rama del GM):
  sin pegarlas, `crearToken` y el Guardar ponen el token sin esos campos y avisan.
  **El menú de la vida de un suelto** (2026-11-25): «1 · Recibe daño» le baja el golpe entero (sin Defensa, como al atacarlo) y «+N» no pasa del máximo
  ni ofrece Vida extra (`hudHpHtml`, `hudHpPrevia`, `hudHpAplicar`, `hudSumarVida`, js/10); antes buscaba una ficha y fallaba.
  **Sin crítico, sin estados, sin vida no se ataca y el aviso de roto** (2026-11-25, P306 b, P307 d): `Duelo.crear` marca `defensor.objeto` (lee el
  token entero con `window.dueloTokenDe`, js/13) y frena a un suelto sin vida (`TokensAuto.sueltoSinVida`); en el duelo, `entrarCritico` lo deja sin
  crítico («📦 SIN CRÍTICO: ES UN OBJETO») y `objetoSinEstados` omite los efectos que dejan un estado, curan o tocan los No2. En el mapa,
  `sueltoNoAtacable(t)` (js/13: un suelto sin vida, salvo el token viejo de un creep sin vincular que el GM puede vincular) no brilla ni se elige en
  `dueloElegirObjetivoMapa`, no entra en un área (`dueloElegirAreaMapa`) ni en el Barrido (js/108), el Salto (js/105), la Carrera (js/55) o el Choque
  (js/78), y no da oportunidad (js/06). Al pasar a 0, `escucharTokens` (js/09) llama a `sueltoRotoAviso(id)` en la pantalla de quien lo puso:
  «💥 X se rompió… ¿Lo sacás del mapa?» (Sacarlo / Dejarlo). Dudas: P346 (¿espalda?), P347 (si no estaba conectado).

**🎚 El GM cambia a mano vida, SP y No2 de un personaje** (N18, 2026-12-23; `js/186-aviso-vital.js`): los círculos del token usan `puedoEditarVital` (`puedoCambiarVida`
sigue siendo de quien lo maneja: decide también quién rompe el sigilo); `vitalAvisar` le manda el momento `vital-gm` a su jugador, que ve un cartelito arriba
(«Aceptar» o 30 s). Un cambio a mano nuevo del GM sobre un personaje llama a `vitalAvisar`.

**⚡ La Botonera se cierra sola** (N17, 2026-12-23; `js/185-cerrar-al-usar.js`): un botón nuevo de la Botonera o las Acciones que sea una acción va en `UsoBotonera.USOS`; se cierra cuando llega `usoHecho` (el personaje cambió o salió su línea en la Mesa). 📌 = `localStorage` `botonera-fija`. **Si hay que elegir algo en el mapa se cierra sí o sí, también con el 📌** (`usoElegirEnMapa`, desde `elegirDestino` e `iniciarColocacion`): una elección nueva en el mapa va por `elegirDestino`.

**🕊 Pasivas del Support, tanda 1** (2026-12-21, P486; `js/184-pasivas-support.js`): Bendición duradera, Escudo de aliento y Cura desbordante de
quien cura (lo congela su pantalla en el pedido de «Aplicar»: `supportExtraCongelar`; lo lee `supportExtraDe`) las aplica `dueloAplicarEfectoBase`
(js/13): el estado bueno con +1 turno (`PasivasSupport.conBendicion`, comun/estados-aplicar.js), «Escudo de aliento» si la cura entró
(`alientoPoner`) y `dueloCurar(t, n, {desborda, fuente})` deja lo que sobra como Vida extra («Cura desbordante · <quien cura>»). **De a un aliado**:
`desbordaOcupada(d, t)` busca otro token con Vida extra de ese origen; si hay, la cura no desborda y el duelo lo dice. Probado con clics (GM).

**👹 Ver como los creeps** (2026-12-18, dueño: «que los jugadores tengan un botón donde puedan ver como los creeps… siempre dentro de lo que ellos
mismos pueden ver… para ubicarse tras la niebla para que no le agarren los ataques de rango»; `js/177-vista-enemiga.js`): el 👹 de arriba a la
derecha (`#btn-vista-enemiga`, solo jugadores y con niebla; se recuerda en `localStorage` `vista-enemiga`) pinta, sobre lo que el grupo ve ahora
(`nieblaVista`), en rojo lo que ve el bando de los creeps que esta pantalla ve (`celdasVisionDe` de cada uno) y en gris lo que no ven. Un creep
escondido no cuenta (no se delata). **Los creeps solo tienen la niebla gris** (dueño: «la niebla negra no tiene sentido porque el GM ya sabe la
forma del mapa»): también la 👹 Visión de los creeps del GM pasó a gris. **La casilla desde donde ataca un jugador** (dueño: «que el hexágono desde
donde hace esa acción quede visible por una ronda entera»): `delatadasPjCeldas()` (js/82) = las casillas de los personajes e invocaciones delatados en
esta ronda (la casilla, aunque se haya ido); la usan `creepsVen` (js/03), `visionCreepsCalcular` y el 👹. Probado en «Prueba · General» (J1, luz 12 y 2).

**🗂 La columna de avisos de la vista** (2026-12-18, dueño: «unificar el lenguaje y ordenarlas en una columna vertical junto al log de la mesa»;
`js/179-avisos-vista.js`, se carga antes que js/01): los carteles que dicen cómo mira esta pantalla son tarjetas iguales en `#avisos-vista` (arriba a la
derecha del lienzo, pegada a la Mesa): ícono, título, detalle chico, botón a la derecha y el color en el borde izquierdo. `avisoVista(id, o | null)`, orden
fijo `AV_ORDEN`: 🌫 Tu niebla (js/178) · 👁 Como jugador y 👁 Revelando (js/03, `renderNiebla` / `renderOjo`) · 🕵 Zonas de riesgo (js/124: con alguien en
sigilo, la tarjeta violeta que late «Ver»; prendidas, la leyenda con «Ocultar»; el `#btn-vision-sigilo` de arriba queda escondido) · 👹 (js/177) · 👓
lentes (js/02). Se retiraron `#riesgo-aviso`, `#vista-enemiga-aviso`, `#lentes-aviso`, `#ojo-revelando-cartel` y los banners de js/03 y js/178. Un
cartel nuevo de este tipo va acá (sumar su id a `AV_ORDEN`).
**▶ Siguiente con el orden plegado y la C del GM** (2026-12-18, dueño): `turnoDelGM()` (js/04) = el que juega es un creep, un token suelto del GM o un
personaje/invocación que el GM controla (🎮, `bnManejo`). Con la lista achicada, la cabecera muestra `#ini-siguiente-cab` (lo mismo que ▶ Siguiente /
↩ Volver). En combate, la C (js/06) centra en ese token antes que en el seleccionado.
**— Achicar un aviso de combate** (2026-12-18, dueño, con el cartel «La línea de tiro está tapada»: «no me permite ver el mapa… debería poder
minimizarlo»): todo `AvisoCombate.mostrar` (comun/aviso-combate.js) trae «—» en la cabecera: la ventana se va (el mapa se puede mirar y tocar) y abajo
queda un botón «… · ▲ Ver» que la vuelve a abrir; sigue esperando la respuesta. Esc la vuelve a abrir. `minimizable: false` lo saca.

**Ajustes de la pelea de prueba** (2026-12-18, dueño, P482):
- **Los carteles de lo seleccionado, en la columna** (js/179): `#token-etiqueta`, `#elemento-etiqueta` y `#hex-info` se mudan arriba de `#avisos-vista`
  (se apilan con los avisos en vez de pisarse).
- **⚙📌↻ de la forma seleccionada, encima de los tokens** (js/05, `elemBotonesPend`): se dibujan después del recorrido de los tokens.
- **⚙ Editar elemento, en la mitad derecha** (`js/180-editar-forma.js`): envuelve `renderEditorElemento`/`cerrarEditorElemento`; dos columnas
  (`.ee-cuerpo`), Cancelar / Guardar siempre abajo (`.ee-pie`) y la cámara en la forma, en la mitad izquierda (`imgLibreLibre`/`imgLibreIr` de js/172);
  al cerrar vuelve si nadie movió la vista.
- **🏹 Puntería certera / Foco / Apuntada como estado** (js/126 `quietoEstados`, sumado a `estadosDeArea`): mientras el bono está activo sale alrededor
  del token, en su globo y en ◎, con de dónde viene («Viene de tu anillo…»). Lo ven quien maneja al token y el GM. js/88 deja pasar `e.quieto`.
- **😈 Enyetar apagado con el motivo** (js/137): si hay una tirada de un rival pero falta SP, está fuera de alcance o no se lo ve, el botón sale
  apagado («No se puede: …») en vez de no aparecer.
- **🔘 Los avisos de la vista, bolitas** (js/179, dueño: «reducirlos a una bolita del mismo tamaño que la paloma… y que al apretar la bolita sí se
  despliegue»): cada tarjeta arranca como una bolita de 58 px con su ícono y el borde de su color (`.av-bolita`); un clic la despliega (`avisosAbiertos`) y
  otro la cierra. El botón de la tarjeta (Apagar, Ver…) sigue andando desplegada.
- **÷2 en su cajita roja** (comun/duelo.js `formulaModHtml`): en el botón de tirar y en las opciones de defensa del duelo, lo que parte o multiplica la
  tirada por un estado (÷2, ×2) va en rojo con un recuadro: se ve que es un modificador temporal.
- **💍 El equipo de quien pega, en «otros modificadores»** (comun/duelo.js `danoSinEquipo`; js/13 marca con `eq` los renglones del anillo de elemento y
  la Botella): en la cuenta del daño, el bando rival de quien pega (un jugador ante un creep) y la Mesa ven «+ otros modificadores N» en vez del nombre
  del ítem. Lo de una habilidad que se jugó sigue con su nombre.
- **💧 La barra de SP en «¿Apura habilidades?»** (js/04 `creepApurarBarra`): «SP 30 / 39 · regenera 6 por turno» y la barra.
- **🔁 «¿Apura habilidades?» sobrevive a recargar** (js/04): mientras espera respuesta queda en `localStorage` `apurar-pend-<partida>` ({ficha, paso,
  nombre, rep}; `apurarPendGuardar`, se borra al cerrarlo); al volver, si sigue el mismo paso, el turno es de ese creep y tiene algo apurable, sale otra vez.
- **🪪 La tarjeta del token, debajo de los botones de arriba** (js/10 `hudAcomodarGlobo`): si el globo cae a la altura de `#flotantes-mapa`, baja.
- **💍 El anillo de un creep no se anuncia en la Mesa** (js/53): la línea «… +N al daño de …» sale solo si quien pega no es un creep (delataba su equipo).
- **🔘 El aviso de sigilo vuelve al recargar** (js/124): un reloj de 1 s llama a `renderBotonVisionSigilo`.
- **✏️ Un solo menú para el dibujo** (`js/181-dibujo-opciones.js`, dueño: «todas las opciones deberían estar disponibles en todo momento»): el panel del
  lápiz (js/14) y el ⚙ de un dibujo ya hecho (js/34 `trazoCfgAbrir`) usan `dibujoOpcionesHtml(o, {nuevo, estilo, iman})`: Color (con ◌ y color libre) ·
  Trazo (solo al crear) · Forma (cerrada, solo la línea) · En el mapa (permanente, fijado y, el GM, 🧱 pared, deja ver y deja disparar a través). Todas
  se ven siempre; prender una que depende de otra prende también esa (`lapizOpcionTocar`). Lo nuevo al crear: `lapizCamposExtra` (js/07 `guardarTrazo`).
- **⏱ El duelo resuelto cuenta en su tira** (comun/duelo.js `resueltoCuentaChip`): «… · se cierra en N s» también en la pantalla de los jugadores.
- **😈 Enyetar en un duelo ajeno se nombra** (comun/duelo.js `filaHtml`): la fila plegada de un duelo donde no estás dice «⚡ Podés usar acá: 😈 Enyetar ·
  tocá para verlo» (antes «Tenés algo para usar acá (1)», y no se entendía que era Enyetar). Sale recién cuando las dos tiradas del contacto están hechas.
- **🪤 El cartel de una trampa seleccionada dice solo el efecto** (dueño: «acá debería decir solamente el efecto concreto… solo al apretar "ver detalles"
  debería estar la info más fina»): «🪤 Cepo del cazador: 3d6 de daño y Inmovilizado (2 turnos)» (`elementoQueEs`, js/10, con `ZonaDetalle.trampaEfectoTxt`,
  la misma línea que «Ver detalle»); sin nada automático, su descripción; disparada, «💥 … ya se disparó». Quién la puso, mecánica o mágica, quién la
  dispara y a quién afecta, solo en «🔍 Ver detalle». Los carteles con botones (`#elemento-etiqueta.con-detalle`) van con el texto a todo el ancho y los botones abajo.
- **💎 El Cebo, como un Provocar** (js/80, dueño: «apenas puse el cebo… caminaron hacia el cebo, y no es así como debe funcionar… Cuando le toca su
  turno… deben caminar hasta el casillero contiguo, y ahí les debe aparecer una opción de levantar el cebo»): perder la Res.Mt lo deja tentado (la lista
  `tentados` en el `trampaEstado` del cebo) y no lo mueve; al empezar su turno camina hacia el brillo (`ceboInicioTurno`); pegado, 🪨 «Levantar el cebo» en
  el primer anillo de su token (`ceboLevantable`, js/10) → `ceboLevantar` (un jugador se lo pide al GM con el momento `cebo-levantar`, js/16) →
  `ceboDarVuelta`. Ya no se da vuelta solo al quedar pegado. **🐛 2026-12-22**: si
  el jugador aplica el inicio de su turno con su «✔ Aplicar», su pantalla se lo pide a la del GM (momento `cebo-turno`, `ceboTurnoDelGM`): antes no
  caminaba salvo que aplicara el GM. Una vez por turno (`ceboTurnos`); el duelo se llama «Algo brilla…» (antes decía «cebo» y delataba). Probado con clics en «Prueba · General» (GM y J1).
- **📌 La cabecera de la Botonera y de las Acciones, fija** (`PANEL_CSS`, js/11; dueño: «esta cabecera debe estar fija, y el resto es lo que scrollée… tanto
  para jugadores como para creeps»): el nombre, los No2/SP y Cerrar quedan arriba al bajar.
- **🔘 🌫 Niebla y 👁 Como jugador, bolitas fijas** (dueño: «el botón de la niebla quiero que esté siempre como un círculo ahí, y desde ahí se activa o
  no… "ver como jugador" también… que simplemente apretándolo se active o desactive»): para el GM, dos bolitas siempre a la vista arriba de la columna
  `#avisos-vista` (`avisoVista` con `toggle: true` y `on`, js/179: no se despliegan, un clic llama a `alAccion`; apagadas, tenues). Las pone `renderNiebla`
  (js/03) y llaman a los botones viejos `#btn-niebla` / `#btn-niebla-jugador`, que quedaron escondidos (salieron del menú 👁). Probado con clics (GM).
- **🖌 El pincel de la niebla, en el menú del 👁** (dueño: «el botón del lateral izquierdo de tapar o destapar niebla, ahora quiero que esté en el menú
  desplegable del ojo»): «🖌 Tapar o destapar niebla» (`#btn-niebla-pincel`, js/14) prende o apaga el mismo modo `niebla` de siempre (su panel abajo a la
  derecha); en `HERRAMIENTAS` quedó con `enOjo: true`, así no sale en la caja de herramientas. Probado con clics (GM).
- **🔘 👹 Ver como los creeps, bolita para los jugadores** (dueño: «que este botón… también sea un botón redondo en el lateral derecho que se enciende
  y se apaga, con el menú desplegándose con la explicación»): `ve-boton` en la columna de avisos (js/177 `renderBotonVistaEnemiga`, `toggle`); prendida,
  abajo sale la explicación `vista-enemiga` ya desplegada (`alternarVistaEnemiga` la suma a `avisosAbiertos`; un clic la achica). El 👹 cuadrado de arriba
  (`#btn-vista-enemiga`) quedó escondido y se sacó el toast. Probado con clics (J1).
- **⚔ Elegí a quién atacás: un solo cartel negro abajo** (dueño: «aparecen dos cuadros con la misma información… dejemos solo el de fondo negro…
  alineado abajo… que se extienda a lo ancho»; «los botones "ver mis objetivos" y "tirada suelta" no son necesarios»): `dueloAvisoObjetivo` (js/13)
  esconde `#colocando-aviso` y pone `#duelo-objetivo` abajo, a lo ancho (hasta 1300 px, mapa.css), en una línea, con «Esc o clic derecho cancelan» y
  «arrastrá el mapa, usá las flechas del teclado o la rueda». Sin botones (se fueron 🔭 Ver mis objetivos y Sin objetivo · tirada suelta). Probado (J1).
- **÷2 una sola vez en el botón de defensa** (dueño: «el ÷2 rojo está dos veces… que aparezca solo una vez; el porqué se ve en la lupa o en el hover»):
  se sacó el renglón «Modificado por: …» de la Evasión y el Parry del duelo (comun/ficha-duelo.js, creep-duelo.js, inv-duelo.js); queda el ÷2 de la fórmula.
- **💰 Los caídos ya cobrados, en el fin del combate** (2026-12-22; `comun/combate-fin.js`: `cobradosEnMapa`, `rep.recobrar`, `marcarCobrados`): se listan con su
  casilla («☠ Sumar a todos»); `recompensado` se escribe solo en los que cayeron. **✕➕ Traer tokens** ofrece volver a sumar a los sacados con la ✕
  (`ordenOfrecerSacados`, js/136) y, con el combate empezado y nadie nuevo, no toca el orden.
- **↺ Mudar de mapa un creep que ya peleó** (2026-12-22): `CreepsMapas.usado` / `preguntarReset` (comun/creeps-mapas.js); en el mapa, `creepsOfrecerReset`
  (js/101); en GM Tools, `ofrecerResetGM` (js/09). Ofrece resetearlo; a la Reserva no pregunta.
  Al pasar a Combate, `creepsCobradosAlCombate` (js/101) lista los ya cobrados del mapa para resetear los que se elijan.
- **🌫👹 Las dos nieblas, por quién mira** (2026-12-22, dueño): 🌫 **niebla de los jugadores** (negra = sin explorar; gris = fuera de la vista; no pinta nada en
  la pantalla del GM) y 👹 **niebla de los creeps** (js/178, solo gris, solo en la pantalla del GM). Usar siempre estos nombres. Las bolitas 🌫 👹 👁 tienen
  lugar fijo (`AV_ORDEN`, js/179); el botón de los jugadores (js/177) es 👀 «Dónde te ven los creeps», ya no 👹. Se fueron el gris suave y el
  naranja del GM (`gmNieblaCreeps`, `visionCreepsActiva`, `tapadas`): lo de abajo y toda mención a «👹 Visión de los creeps» quedó viejo.
- **(Viejo) 🌫 La niebla del GM muestra lo que ven los creeps** (dueño: «la niebla de guerra del master… NO debe mostrar la visión de los jugadores, sólo
  la visión de los creeps»): con la niebla prendida y sin «Ver como jugador», el GM ya no ve la niebla insinuada de los jugadores (`pintarNiebla` solo
  corre para quien ve como jugador) sino la 👹 Visión de los creeps (js/05, `gmNieblaCreeps`): gris sobre lo que ningún creep ve, naranja lo que les
  tapan los sólidos. Los jugadores siguen con su niebla de siempre. Probado con clics (GM).
  **«👹 Visión de los creeps» salió del menú del 👁** (dueño: «sí», era redundante): `#btn-vision-creeps` quedó escondido y `visionCreepsActiva` siempre apagada.

**🌫 La niebla propia del GM** (2026-12-18, dueño: «una herramienta para probar como máster… que el GM tenga una niebla de guerra gris que le
permita ver solamente lo que ve sus fichas, sus tokens»; `js/178-niebla-gm.js`): en el menú 👁, «🌫 Mi niebla (la de los creeps)» (`nieblaPropiaGM`,
js/02, `localStorage` `niebla-propia-gm`). Encima de los tokens, la niebla gris sobre todo lo que no ven sus creeps (`visionCreepsCalcular`, js/03; un
creep caído no ve), y un personaje, invocación o token suelto de un jugador se ve solo si `creepsVen(t, true)` (js/03, desde `tokenVisiblePorNiebla`).
Anda aunque la niebla del mapa esté apagada; sin creeps no se ve nada; «Ver como jugador» la tapa. Reemplaza a la niebla insinuada y a la 👹 Visión
mientras está prendida. Cartel arriba para apagarla. Solo cómo se ve esta pantalla. Probado en «Prueba · General» (GM).
**🔘 Una sola bolita 👹** (2026-12-18, dueño: «hay tres botones… debería manejarse todo desde un único botón redondo. El del menú desplegable ya no debería
estar»): la niebla propia se prende y se apaga solo con la bolita 👹 de la columna de avisos (`avisoVista('niebla-propia', {toggle})`, js/178); salió
del menú 👁 (`#btn-niebla-propia` escondido). Lo de «en el menú 👁» y el «cartel arriba» de arriba quedó viejo.
**👥 Ver u ocultar a los jugadores** (2026-12-18, dueño): con la niebla propia prendida, una bolita 👥 (toggle) en la columna de avisos (`niebla-propia-pj`;
`nieblaPropiaVerPj`, `localStorage` `niebla-propia-ver-pj`): prendida, los tokens de los jugadores se ven siempre (`tokenVisiblePorNiebla`, js/03);
apagada, solo los que ven sus creeps. Es solo de la pantalla del GM: a los jugadores no les cambia nada.
**👹 La gris, encima de los tokens propios** (2026-12-18, dueño: «para que sea muy claro que la niebla sí ocupa ese hex»): `vistaEnemigaGrisEncima` (js/177),
llamada por js/05 después de los tokens; semitransparente (el token se ve). Lo rojo sigue debajo.

**🙈 El jugador ciego ve borroso más allá de 2 casillas** (2026-12-17, dueño: «comparte la visión de todos, pero por fuera de los dos casilleros
donde puede ver efectivamente, lo demás se ve como blureado»; `js/176-ceguera-borrosa.js`): si un personaje propio (no una invocación) está ciego
(`ciegoDe`), la pantalla de su jugador pone `#ciego-velo` justo encima del lienzo (los carteles y botones quedan nítidos): `backdrop-filter: blur`
y un velo oscuro, con un agujero redondo de `CEGUERA_VISION + 0,5` casillas alrededor del token (`mask-image` radial). Sigue al token y al zoom
(envuelve `dibujar`; solo toca el estilo si cambió). El GM no lo ve. Solo es cómo se ve: las reglas de la Ceguera no cambian.

**👁 La Vigilancia se termina al disparar** (N21, 2026-12-23; js/58): `vigilanciaQuitar` saca el estado directo de la ficha (`editarPersonajeMapa`; si no puede,
por aviso). Nivel 2: `vigilanciaAnotar` guarda `vigTiros` y `vigBlancos` (el resumen los publica; `vigilantesDe(t, id)` saltea al vigilante que ya le tiró a
ese token). Hasta que el resumen se pone al día, `vigilanciaRecien` (lo marca `oporMomento` en todas las pantallas) no la deja saltar. Usarla de nuevo no pregunta nada
(dueño, 2026-12-23).

**👁 La Vigilancia, solo con lo que tiene adelante** (2026-12-17, dueño: «la vigilancia se activó porque el creep está dentro de su rango, pero no
dentro de su campo de visión… que sólo se active si además el creep está dentro de su campo de visión»; js/58): `vigilanciaLoVe` pide además
`vigilanciaEnCampo` = el cono de la vista (sin el punto ciego de atrás, `offsetsVision`) estirado hasta el alcance; con el 👁 Ojo, para todos lados;
ciego, solo a 2 casillas. El alcance naranja del mapa dibuja solo esas casillas (`dibujarRangoConVision` con `filtro`, js/05) y gira con el token.
**Los No2 y la niebla** (N20, dueño, 2026-12-23): el disparo es una reacción fuera de turno (`ataque.fueraTurno` en el duelo): con 0 No2 o más paga
entero y queda debiendo (`FichaAcciones.atacarConArma` con `ui.fueraTurno`; `CreepAcciones.pagarAtaque(sc, 'normal', 'deuda')`), sin otra pregunta; ya en
negativo, `oporAtacar` (js/17) muestra ⚖ `Combatiente.reglaNo2` antes de abrir el duelo. El cartel dice el costo (`oporVerCosto`,
`vigilanciaCostoTxt`). `vigilanciaSeVe(t, casilla, vigilante)`: con la niebla de guerra solo frena donde el bando de quien vigila lo ve (o lo oye, o
está Marcado, o lleva luz a la vista). 🌱 Al acecho comparte esta última regla.

**🌫 Pasar a Combate con la niebla apagada** (2026-12-17, dueño): `modoPasarA('combate')` (js/04), si el mapa no estaba en combate y la niebla está
apagada, pregunta antes «La niebla está desactivada en este mapa. ¿Querés activarla?» (`nieblaOfrecerAlCombate`): Sí la prende; No sigue igual.

**🦶 Mover libre se apaga solo al mover** (2026-12-16, dueño: «al soltar el token después de arrastrarlo, o al clickear en el hex de destino y se
mueva, se desactive el modo»): `moverTokenLibre` (js/07) pone `moverLibre = null` apenas cambia la casilla; para otro movimiento, M o 🦶 otra vez.
Lo de «el modo sigue prendido después de cada movimiento» de más abajo quedó viejo.

**⏸ «Traer tokens» avisa de los creeps sin token** (2026-12-17, dueño): después de armar el orden, `iniciativaAvisoSinToken` (js/04) busca los creeps
de este mapa sin token y no caídos (`creepsSinTokenEnMapa`, con `CreepsMapas.mapaDe`) y pregunta «… son de este mapa pero no tienen token» con «👹 Traerlos
al tablero…» (`traerCreepsElegidos` y, cuando aparecen los tokens, `iniciativaPonerTodos({sinAviso: true})`) o «Seguir sin ellos». Solo el GM.

**👑 El jefe, con corona** (2026-12-16, dueño: «al marcar a un creep como jefe, encima del token aparezca una coronita, y que el token tenga un glow
sutil en el borde»; `js/174-jefe-corona.js`): `jefe` va en lo público del creep (`CreepCalculo.tarjetaPublica`, lo copia `escucharVinculables` js/09);
js/05 llama a `jefeGlowDibujar` (resplandor dorado quieto antes del borde; no si está caído) y `jefeCoronaDibujar` (la coronita arriba del lado de
arriba; caído, más tenue). La ven todos los que ven el token. Un creep ya marcado se publica con la corona la próxima vez que GM Tools lo guarda.

**🖼 Imagen en el mapa** (2026-12-16, dueño: «un png que yo pueda agregar al mapa y mover… para crear como barricada y bloquear alguno de los
caminos»; «se va a ver como una parte del mapa, al liberarse la niebla»; `js/172-imagen-mapa.js`). En ⬡ Terreno y Formas, «🖼 Imagen»: se elige un
archivo (`imagenMapaNueva`; se recorta lo transparente y se guarda en WebP, que conserva la transparencia, < 125 000 letras), se coloca con la vista
previa siguiendo al mouse (`imgLibreMover` desde js/06, `imgLibrePreviaDibujar` desde js/05) y un panel (`#img-libre-panel`: nombre, tamaño en casillas,
transparencia, «🧱 Bloquea el paso», ↻ Girar; teclas R, + y −) y un clic la crea. **Es un elemento común, sin reglas nuevas**: lo que la distingue va en
el dato de la imagen, `data:image/webp;libre=1;w=<ancho en columnas>;base64,…` (`imgLibreDe`); sus `celdas` son las casillas que tapa la parte que se ve
(`imgLibreHuella`), que con «Bloquea el paso» son sólidas (y `verEntero`). js/05 la dibuja entera, sin recortarla a las casillas (`imgLibreDibujar`; las
casillas punteadas solo seleccionada o mientras se arrastra); la niebla la tapa como al resto. Se mueve, gira, fija y borra como cualquier elemento; su ⚙
(envuelve `abrirEditorElemento`) cambia nombre, descripción y transparencia, y «↔ Tamaño, giro o bloqueo» la vuelve a colocar (crea otra y
borra la vieja: las reglas no dejan cambiar `celdas` ni `solido`). El cartel: envuelve `elementoQueEs`. La manija, el 📌 y el ⚙ los dibuja el recorrido de siempre de js/05 (`esImgLibre` solo saltea el relleno y el contorno común). Probado con clics en «Prueba · General» (GM y J1).
**Un solo menú, quieta mientras se edita** (2026-12-17, dueño: «al apretar el engranaje se desplegara un solo menú con todas las opciones…
que el menú se alinee en la mitad derecha del mapa, y la mitad disponible se centre en la imagen, al igual que en el duelo»; «el objeto persigue
al puntero»): al poner una nueva, la vista previa sigue al mouse hasta el clic y ahí queda quieta; el ⚙ de una ya puesta la esconde y edita una copia
quieta en su lugar (`imgPon` con `reemplaza`, `imgLibreEditada`). El mismo menú `#img-libre-menu` (`imgLibreMenu`, centrado en la mitad derecha del
lienzo): nombre y descripción · Cómo se ve (tamaño, giro con ↺ ↻, transparencia) · En el juego (bloquea el paso, 📍 Cambiar el lugar) · Cancelar /
Poner en el mapa o Guardar (`imgLibreGuardar`: `update` si tapa las mismas casillas y el bloqueo no cambió; si no, la crea de nuevo y borra la vieja).
La cámara pone la imagen en el medio de la mitad izquierda (`imgLibreCamara`) y al cerrar vuelve si nadie la movió. Esc cierra sin guardar. Se
retiraron `#img-libre-panel` y el ⚙ viejo en `#elem-edit`. Probado con clics en «Prueba · General» (GM).
**Libre de la grilla** (2026-12-16, dueño: «que pueda tener un posicionamiento y tamaño libre y aún así que preserve su calidad de sólido y bloquear
la vista (o no)»): el centro de la imagen = el centro de la casilla de origen + `imgDX`/`imgDY` (`imgLibreCentro`); el tamaño va de a 0,05 casillas y el
giro es libre (deslizador 0–359, R / Mayús+R de a 15°), guardado en el marcador (`;g=<grados>`, `rotacion` queda en 0; una imagen de antes sin `g` usa su
`rotacion`). Arrastrarla la mueve sin encajar (`imgLibreArrastrar`, js/06) y la manija la gira de a 5° (Mayús: de a 1°, `imgLibreGirar`); al soltar,
`imgLibreGuardarMovida`: si tapa las mismas casillas, un `update`; si no, la crea de nuevo y borra la vieja. La manija, el 📌 y el ⚙ giran alrededor del
centro de la imagen (envuelve `elementoManijaMundo` y compañía). Probado con clics en «Prueba · General» (GM y J1).

**⭕ Una figura cerrada con colisión se ve entera** (2026-12-16, dueño: «el interior de la figura cerrada queda cubierto por la niebla… nunca se ve
qué es lo que está tapando la vista»): si alguien ve una casilla pegada a la figura, sus casillas de adentro (`figuraCeldas`, js/34) van a
`nieblaEnteros` (js/03), como un Sólido con «se ve entero»: se ven, pero lo de atrás sigue tapado y un token parado adentro tampoco se ve.
**Se va descubriendo** (2026-12-17, dueño: «apenas un pj vio un hexágono se mostró la figura cerrada entera… quisiera que se fuera revelando al igual
que la neblina en general, pero no detrás de la figura»): ya no entera de una. Una casilla de adentro se ve si está al alcance de la vista de alguien
(su radio y su cono, `celdasVisionDe(t, true)`) y la línea hasta ella entra a la figura desde una casilla que ese token ve y ya no sale
(`figuraAdentroVisible`, js/03). Probado con una figura local en la pantalla de J1: lejos 6 de 36 casillas, más cerca 24, de espaldas 6.

**🪤 Trampas, con su propio recuadro** (2026-12-16, dueño: «el menú de las trampas tiene que tener su propio recuadro en este menú»): en la caja de
herramientas va entre ⬡ Terreno y Formas y 🌫 Niebla (`HERRAMIENTAS`, js/14, sin `sub`); ya no cuelga de ⬡. Hace lo mismo de siempre (modo `trampa`).
Al tocarlo, primero `trampaComoEmpezar` (js/14, `Confirmar.elegir`): «📚 Elegir una del catálogo» (`abrirCatalogoTrampas`) · «🪄 Crear una de cero» (el
paso a paso) · «💾 Usar una de mis guardadas» · «↪ Seguir con …». El panel del costado ya no tiene forma, color, transparencia, imagen ni turnos (dueño:
«quedó obsoleto, se reemplaza por el menú paso a paso»): muestra la trampa armada, cómo dibujarla, «Elegir otra», «Cambiarla paso a paso», guardar y las guardadas.
**🎯 Qué casillas la disparan y cuáles reciben el efecto** (dueño: «en el menú de superficie te debe permitir elegir cuál parte de la superficie es trigger y
cuál es efecto»; `js/173-trampa-gatillo.js`): en el paso Superficie del asistente (comun/asistente-trampa.js, `disparoHtml`; antes «¿Qué la dispara?»
estaba en el paso Zona) se elige 🟩 Toda · 🎯 El centro · ✍ Casilla por casilla (`disparo: 'marcar'`, solo con `cfg.marcar`, el mapa). Con ✍, al crearla
(`guardarElemento` → `trampaMarcarEsperar`) o al editarla, un panel con dos pinceles (🎯 La disparan / 💥 Efecto) y clics en sus casillas; «✔ Listo» guarda
en `trampaEstado` las máscaras `gm` y `em` (hexadecimal sobre el orden de `celdas`; sin la máscara, todas; `TokensAuto.estadoJson` las conserva).
`trampaCeldasDisparo`, `trampaCeldasEfecto` y `trampaAfectados` (js/08) las leen; quien pisa una casilla que solo la dispara no recibe el efecto. Quien ve la
trampa ve las que la disparan con borde dorado y las que no reciben el efecto oscurecidas. La zona que deja al dispararse ocupa toda la trampa (las reglas no
dejan cambiar `celdas`). Probado con clics en «Prueba · General» (GM).

**◌ «Transparente» en la paleta del lápiz** (2026-12-16, dueño: «entre los colores de relleno debería existir transparente»): un círculo a cuadritos al final
de los colores (`lapizTransparente`, js/01; en `localStorage` `lapiz-transparente`). El dibujo nuevo nace con `transparente: true` (lo mismo que «◌ Sin
relleno» del ⚙ del dibujo, js/34): sin color ni relleno; una pared queda solo con su borde finito con rayitas y el resplandor. Sin reglas nuevas.

**🧱 Las paredes, con rayitas** (2026-12-16, dueño: «afean bastante el mapa… cómo se verían si fueran líneas punteadas, con rayitas»; eligió rayitas
cortas y bien separadas): las paredes del lápiz (`colision`, js/34) se dibujan punteadas, el resplandor y la línea oscura de abajo
(`dibujarParedDebajo`) y la línea de color (js/05). La medida, en píxeles de pantalla: `PARED_RAYITAS = [10, 18]` (largo, hueco; `[]` = entera).
Solo cambia el dibujo: siguen cortando el paso y la vista igual.

**🌫 Destapar del todo (sin la gris)** (2026-12-16, dueño: «destapar niebla sólo destapa la niebla negra opaca, pero la gris no… que la niebla
desbloqueada así quede siempre liberada hasta que el GM la vuelva a bloquear (sin mostrar trampas o pj ocultos)»). El pincel 🌫 Niebla, en Destapar,
tiene la casilla «También la gris: queda siempre a la vista» (`nieblaLiberar`, prendida de entrada): esas casillas van al campo nuevo `liberadas`
del documento de la niebla (lo escribe solo el GM: sin reglas nuevas) y `nieblaActualizar` (js/03) las suma a `nieblaVista`, como si alguien mirara
(se ven los creeps ahí). Lo escondido sigue con sus reglas (Sigilo, oculto, invisible, nubes, trampas). Tapar saca de las dos; Reiniciar vacía las dos.
Probado con clics en «Prueba · General» (GM y J1: gris = el creep no se ve; liberada = se ve; tapada otra vez = no).

**Desde el 2026-10-02 está partido en archivos** (paso 5 nivel A, como la ficha y GM Tools): `mapa.html` es solo la pantalla
(~260 líneas) y carga `mapa.css` (los estilos) y los 14 tramos de su código en `js/`, en este orden:
`01-base-y-mapas` (cabecera, Firebase, geometría de hexágonos, estado, lápiz, terreno y formas, varios mapas guardados) ·
`02-modo-niebla-sigilo` (modo narrativo/combate, niebla, sigilo, rango, polilla, detección, oportunidad, menú de trampas) ·
`03-asistente-trampa` · `04-mantenimiento-e-iniciativa` (Mantenimiento del GM, lista de personajes, iniciativa) ·
`05-vista-y-dibujo` · `06-mouse` · `07-tokens-y-elementos` (tokens y elementos en Firestore, formas con turnos, colisión,
copiar/pegar, editar un elemento) · `08-mover-trampas-y-zonas` (mover con No2, deshacer, trampas ocultas, terreno incendiado,
motor de zonas) · `09-colocar-y-panel` (colocar un token, panel del costado, botón de mapas) · `10-hud-y-vida` (HUD, vida y daño,
rayo en cadena, creeps privados) · `11-botonera-nueva` (la Botonera de la ficha en el marco y la Botonera nueva ⚗) ·
`12-acciones-nuevas` (Acciones nuevas de un creep ⚗) · `13-tokens-portal-duelo` (botón 🎭, portal, zonas de habilidad, duelo,
hechizos de área, dodge, muerte) · `14-herramientas-y-arranque` (caja de herramientas, bitácora, Mesa y el arranque) ·
`15-ficha-lite` (la ficha lite, 2026-10-02: va después del arranque porque solo define funciones y escuchas) · `16-momentos` · `17-oportunidad` ·
`18-ventanas-gm` (las ventanas del GM de fin de combate, 2026-10-02, A6a) · `19-trampa-paso-a-paso` (caer en una trampa, 2026-10-04) ·
`20-confusion` (la Confusión, 2026-10-04).
**Es el mismo programa de antes, en el mismo orden**: comparten las variables globales. Cuidados (los mismos que la ficha): una
línea que se ejecuta **al cargar** (no adentro de una función) solo puede usar lo de su archivo o de los anteriores — el arranque
(`iniciar()`) está al final de `14-…`; cada archivo lleva su `?v=` en `mapa.html` y se sube solo el del que cambia. Para buscar algo,
`grep` en `vtt-hexgrid/js/` (los números de línea viejos de `mapa.html` ya no valen).

- Grilla de hexágonos "de lado arriba" (un lado horizontal, no una punta;
  `ESQUINAS`, `hexCentro`, `mundoAHex`, `hexACubo` — girada 30° contra la
  vieja grilla "de punta arriba" para que el frente por defecto, mirando
  abajo, caiga en un lado y no en un vértice; ver más abajo), sin bordes (se
  desplaza y hace zoom libremente). Columnas impares corridas medio
  hexágono; cada token guarda su casilla como `{col, fila}`. La vista
  (desplazamiento y zoom) se recuerda por navegador en `localStorage`
  (`mapa-vista`).
- Dibujado en un `<canvas>`, solo las casillas visibles.
- Tokens en Firestore `campanas/{id}/tokens` (esquema en
  [`../docs/workflow-firebase.md`](../docs/workflow-firebase.md)): hexágono
  del mismo tamaño y orientación que la casilla (calza con la grilla; no
  rota con el frente), con la ilustración adentro (o la inicial) y el
  nombre debajo. Borde (`BORDE`/`claseToken()`): dorado = tuyos, verde =
  personajes de otros jugadores, rojo = vinculados a un creep de gm-tools,
  gris = NPC (token del GM sin creep vinculado).
- **Frente y rotación** (`rotacion` en grados: 0/60/120/180/240/300, 0 =
  abajo, que es como vienen casi todas las ilustraciones de token): el lado
  que mira la ilustración se resalta en celeste (`FRENTE_COLOR`, distinto
  de dorado/verde/rojo/gris para no confundirse con el dueño). Se rota
  arrastrando el handle celeste ↻ del HUD (aparece al lado del anillo,
  mismo permiso que 🦶 Mover libre — el dueño en su PJ, el GM en cualquier
  token); el arrastre snapea a esas 6 direcciones, que son las 6 casillas
  vecinas del hexágono (`hudAcomodarRotar`, `rotando`). Por ahora es solo
  visual — todavía no hay cono de visión ni sigilo que lo use (ver
  "Sigilo (en diseño)" en `../docs/plan-sistema-nuevo.md`); cuando se
  construya, el lado opuesto al frente es el punto ciego.
- **Cabecera en una línea** (2026-09-19): para que entre, salieron de la
  cabecera el **switch de modo y el zoom −/+** (ahora flotan sobre el mapa, arriba a
  la derecha, `#flotantes-mapa`; los carteles del token y del elemento
  seleccionado bajaron debajo de ellos) y **+ Token** (que después de pasar por una
  barra del costado volvió a la cabecera, con el (?) de la guía de colores adentro del botón, `#ayuda-token`; y "Personalización 🎲" de los dados pasó al pie de la grilla de dados);
  y la niebla y el ojo pasaron al menú 👁. La cabecera quedó con: ☰, título y
  estado, Mapas, + Token (?), GM Tools/Mi ficha, Personajes, Fondo y Centrar (Dados pasó al borde izquierdo del mapa).
  📋 Tablero se sumó después, junto a GM Tools/Mi ficha (ver más abajo).
- **⌨ Lista de atajos** (2026-09-19): un ícono a la derecha de todo de la
  cabecera (`#ayuda-atajos`) que al pasar el mouse muestra el globo con todos
  los atajos de teclado y del mouse (D, H, L, F, M, B, Ctrl+B, Enter, Esc,
  Supr; clic derecho, rueda, arrastrar). **Es texto fijo en el HTML: al
  sumar, sacar o cambiar un atajo, hay que actualizar esa lista.**
- **👁 Menú del ojo (GM)** (2026-09-19; ahora entre el zoom y el switch de modo, en el grupito flotante `#flotantes-mapa`, antes en la cabecera): un botón cuadrado con el ícono 👁 en
  ese grupo (`#btn-ojo-menu`, solo para el GM) abre hacia abajo un
  desplegable (`#ojo-menu`, `abrirMenuOjo`; se cierra al elegir algo, al tocar
  afuera o con Esc) con: **🌫 Niebla: sí/no**, **👁 Como jugador** (solo con la
  niebla prendida), **👁 Revelar lo oculto** y **↺ Restablecer niebla**
  (`nieblaReiniciar`: vuelve a tapar todo lo descubierto, con confirmación, y **borra también las marcas de "última posición vista"** de personajes y creeps en todas las pantallas).
  El botón cuadrado se resalta si la niebla está prendida o en "Como
  jugador", y va en rojo mientras se está revelando lo oculto. Reemplaza a
  los tres botones sueltos que había, para que la cabecera entre en una línea.
- **👁 Qué revela «Revelar lo oculto»** (relevado el 2026-11-24, dueño: «revisemos bien qué hace exactamente revelar lo oculto»). Es la visión del
  GM, mientras está prendido (`ojoRevelando`, js/03; se apaga al recargar); no revela nada a nadie. **Ve:** los personajes e invocaciones en
  Sigilo o invisibles (`tokenVisiblePorNiebla`, `ocultoPorSigiloParaMi`) y adentro de una nube (`tapadoPorNiebla`), con su estela y su fila del
  orden de turnos; las trampas de los jugadores sin descubrir (`puedeVerElemento`, js/07); el duelo y el círculo del área de un escondido
  (`dueloVeOculto`, js/130; `Duelo.refiltrarOcultos` lo vuelve a mirar al toque al prender o apagar, y al apagarlo cierra el que tenía abierto) y lo
  puede resolver a mano como cualquier duelo; las líneas de la Mesa y los momentos de un escondido (`escondidoLoVeo`, js/29) y el detalle de la
  trampa que puso un jugador (`incierta-pj`). **Ya lo veía siempre** (sin el ojo): los tokens ocultos por el GM, los creeps, lo invisible para los
  jugadores, lo que está bajo tierra y lo que tapa la niebla de guerra (salvo con «Como jugador», que dibuja como un jugador y no aplica el ojo).
  **Queda privado a propósito:** los mensajes secretos entre jugadores (`comun/mensajes.js`). **Cómo se nota:** un cartelito fijo arriba
  «👁 Revelando lo oculto · Apagar» (`#ojo-revelando-cartel`), y lo que se ve SOLO por el ojo (`reveladoPorOjo` / `elementoReveladoPorOjo`, que
  miran lo mismo con el ojo apagado con `conOjoApagado`) va con un contorno rojo punteado y un 👁: el token (js/05), la trampa (`ojoMarcaCeldas`),
  la fila del orden de turnos (js/04), el cartel de la casilla («👁 la ves porque estás revelando lo oculto», js/104), el área (en rojo,
  `areaOcultaPorOjo`) y el duelo (un cartel arriba y un 👁 en su botón; `cfg.veOcultoPorOjo`, comun/duelo.js). Lo de la Mesa se decide al llegar:
  lo que llegó con el ojo apagado no aparece al prenderlo. Probado con clics en «Claude · pruebas 2» (GM, Jugador 1 y Jugador 2).
  **El ojo es solo para mirar** (2026-11-28, P322 ✅): nada del juego mira `ojoRevelando`; lo que decide algo se mira con **`sinOjo(f)`** (js/03, sobre
  `NoVisto.sinOjo`; `f` sincrónica) = como con el ojo apagado: `areaOcultosDe` (js/130: el escondido sigue con su duelo aparte), el objetivo de un ataque
  o una habilidad y quién brilla (js/13: `escondidoParaMi(t)` = en Sigilo, invisible o en una nube, sin el ojo; `NoVisto.elegible` — a un escondido no
  se lo elige con un clic, ni con el ojo ni sin él, P391; lo propio y lo que se maneja, sí; también los misiles), `tiroTokenVisible` (js/32), lo que
  corta el paso y la casilla ocupada (js/06), el Salto (js/105), el Barrido (js/108), el Flash de un creep (js/71), Enyetar (js/38, js/137), la trampa a
  la vista de un rival (js/79), `escondidoDe` (js/29: las tarjetas del turno y las zonas) y la marca «?» (`sigiloFantasmasActualizar`). Lo que sigue con
  el ojo, a propósito: el dibujo, el duelo y el área que el GM ve (`dueloVeOculto`, con «✋ Terminar a mano»), la Mesa y los momentos (P322 2).
  **Una decisión nueva del juego que mire si se ve a alguien va con `sinOjo`.**
- **🥷 El Barrido / Remolino contra un escondido** (2026-11-29, P391 y P394 ✅, dueño: «está bien que le peguen, e inclusive si le pegan se revela. Si
  esquiva no se revela»; el duelo aparte, «sí»; js/108). `barridoElegirPrimero` separa con `NoVisto.barridoSeparar(rivales, barridoEscondido)`
  (`barridoEscondido(t)` = `escondidoParaMi(t)` y no lo maneja esta pantalla): la cascada (brillo, cuenta, orden, línea de la Mesa) va solo con los que se
  ven. Los escondidos van a `barridoOcultosLanzar` (desde `barridoUnGolpe(…, alCreado)`, apenas se creó el duelo del primero, así lo cobrado va con ese;
  sin el Aguante): `dueloElegirObjetivoMapa` con `barridoOculto` = el grupo `{id: 'barrido-…', oculto: true, atq: true}` (js/13: sin el filtro de
  `NoVisto.elegible` ni las preguntas que lo delatarían; `Duelo.crear({…, grupo})`). El duelo aparte lo ve quien lo maneja (`dueloVeOculto`, js/130) y lo
  de quien ataca lo tira su pantalla sola (`atqOcultoRevisar` en comun/duelo.js, con los ganchos `vista` de siempre; espera a que el servidor tenga el
  duelo). Al resolverse, comun/duelo.js llama `cfg.ocultoResuelto` (js/14) → `barridoOcultoResuelto(d)`: si `NoVisto.golpeRevela(d.resultado)` ('pego'
  o 'mitad'), `barridoRevelar` le saca el Sigilo (línea «… recibió el golpe de Barrido y salió del sigilo») o, invisible, `delatar(id)` (js/82, el GM);
  lo hace quien lo maneja y, si a los 6 s sigue escondido, el GM. Esquivó o lo paró: sigue escondido. **El cartel del duelo aparte** (todo
  `grupo.oculto`: áreas y Barrido): `ocultoCartelHtml` (comun/duelo.js, texto `NoVisto.cartelDueloOculto`) solo en la pantalla de quien maneja al
  escondido; y su duelo se le abre aunque esté mirando otro. Probado con clics en «Prueba · General»; lo que falta, en `docs/pruebas-en-el-mapa.md`.
  **⏱ Los 40 s esperan si está con otro duelo** (2026-11-29, P321 ✅, P421): el mapa de quien maneja al escondido marca `grupo.espera = {uid, ocupado,
  latido}` en el duelo aparte (comun/duelo.js `marcarEsperaOcultos`, cada 3 s y con cada cambio; solo las pantallas con `cfg.veOculto`, o sea el mapa)
  cuando tiene a la vista otro duelo suyo sin terminar o tiene otro duelo propio no oculto sin terminar (`ocultoOcupado`, pura); la pantalla del GM
  (`revisarOcultos` → `ocultoPlazo`, pura) no cuenta los 40 s mientras el latido sigue llegando (lo mide con su propio reloj: 30 s de vigencia) y, a los
  3 min de creado (`OCULTO_TOPE_MS`), tira igual. Sin regla nueva (va dentro de `grupo`). Probado con clics (cola190).
- **🌀 El Barrido / Remolino «contra el aire»** (2026-11-29, P394 agregado y P402, dueño: «sí, quiero que se pueda hacer contra el aire»; js/108). Si
  `NoVisto.barridoAire({visibles})` da 'preguntar' (ningún rival a la vista al lado), `barridoElegirPrimero` llama `barridoContraElAire`:
  `Confirmar.preguntar(NoVisto.BARRIDO_AIRE_PREGUNTA)` «No tenés ningún rival visible adyacente. ¿Querés ejecutarlo igual?» Sí / No. **No** (o ✕ / Esc)
  → `barridoCancelado` (devuelve lo cobrado, como cancelar). **Sí** → `Duelo.pagoHab(ref, null)` (lo cobrado queda y no viaja en ningún duelo, ni en
  el del escondido), la línea `NoVisto.barridoAireLinea` («🌀 X: Barrido — gira sin ningún rival a la vista», sin nombrar a nadie), el giro
  (`ondaFxPublicar`, sin ángulo) y los escondidos al lado con `barridoOcultosLanzar` (su duelo aparte de siempre). Probado con clics (creep); lo que
  falta, en `docs/pruebas-en-el-mapa.md`.
  **La pregunta, antes de todo** (2026-11-29, P402 punto 4, P405): `barridoAvisoHab(tokenId, h)` (js/108) se llama al tocar Ejecutar, **antes de
  cobrar**, desde js/11 (personaje y su invocación, junto a `quietoAvisoHab`) y js/12 (creep): si `barridoSinNadieAlAlcance` (ningún rival a la vista
  al lado ni, en el Remolino, al lado de alguna casilla de `ondaGiroPasos`, js/43) pregunta; No → no usa nada; Sí → queda en `barridoAireSi` y
  `barridoPreguntaAntes` (llamada en `dueloElegirObjetivoMapa`, js/13, antes del aguante) lo pasa como `msg.aireRespuesta: true` (también pregunta
  ahí si se llegó por otro camino). En el Remolino, `ondaConGiro(mio, hab, lanzar, antesDeMover)` llama el gancho con la casilla elegida antes de
  mover el token: si la casilla lo deja sin nadie a la vista al lado, pregunta (No → `barridoCancelado`, sin moverse). La decisión, pura:
  `NoVisto.barridoAireCuando({momento: 'inicio'|'casilla'|'giro', visibles, respuesta})` (comun/no-visto.js). Probado con clics (personaje).
- **🌀 El paso del Remolino cuenta como moverse** (2026-11-30, P330 decidida, P430): en `ondaConGiro` (js/43), después de `antesDeMover` (el «¿Querés
  ejecutarlo igual?») y antes de mover el token, `quietoAvisoAntes(id)` (js/126): con Puntería certera, Foco o una Apuntada activos, «Si te movés, lo
  perdés» [Moverme igual] [Cancelar]. Cancelar → gira desde su casilla (lo cobrado ya se pagó); Moverme igual → se mueve y `marcarMovido(id)` (js/04:
  los bonos de quieto, Lento y Pasos de baile). Probado con clics (personaje, Puntería certera).
- **🐝 «invocación de …» en el cuadro del duelo** (2026-11-30, cola): `window.dueloDuenoInv(ref)` (js/13) da el nombre del token del personaje dueño de
  una invocación para `Duelo.tipoTxt` (comun/duelo.js).
- **🌫 Niebla de guerra** (2026-09-19, primer paso; diseño en `../docs/preguntas-abiertas.md`
  P47–P54). Doc `campanas/{id}/mapa/niebla` (o `mapas/{id}/estado/niebla`) =
  `{activa, descubiertas:[celdas empaquetadas con nbPack], actualizado}`.
  **Doble niebla**: negra (nunca vista: no se ve ni mapa ni tokens) y gris
  semitransparente (ya descubierta, fuera de la visión de ahora: se ve el
  mapa, no los tokens que no sean aliados). Se dibuja en `dibujar` entre los
  trazos y los pings (evenodd: cuadro entero menos casillas descubiertas o
  a la vista). **Campo de visión por defecto** (`offsetsVision`,
  `celdasVisionDe`): radio `VISION_RADIO` = 6 menos una cuña ciega de 120°
  hacia atrás (las diagonales traseras sí se ven); gira con el frente del
  token. Todos los tokens `pj` — **incluidas las invocaciones mientras estén invocadas y vivas** (`daVision`) — salvo los ocultos, dan visión y
  cada jugador ve la **unión** de todos; los tokens `pj` se ven siempre, el
  resto solo dentro de esa unión (`tokenVisiblePorNiebla`, usado en
  `calcularDisposicion`, auras y estelas). Lo descubierto es **del grupo y
  persiste**: `nieblaActualizar` (al empezar a dibujar, solo si algo se
  movió) anota las casillas nuevas de los tokens que cada uno puede mover
  (el GM, todas) y `nieblaProgramarGuardado` las sube con `arrayUnion`
  (400 ms de espera). **Última posición vista**: `nieblaFantasmas`, una
  marca "?" atenuada donde se vio por última vez a un token no aliado que
  salió de la visión (solo en memoria de cada navegador). **GM**: botón
  `🌫 Niebla: sí/no` en la cabecera (prende/apaga por mapa) y, con la niebla
  prendida, `👁 Como jugador` (por navegador, `niebla-como-jugador`); sin él,
  la niebla se le insinúa (negra al 40 %, gris al 25 %), **pintada por debajo de las estelas, las auras y los tokens** (`pintarNiebla`, 2026-09-21) para que se lean bien los nombres y las estelas aunque estén en zona tapada; a los jugadores y con "Como jugador" tapa todo, encima de los tokens. Herramienta
  `🌫 Niebla` (solo GM) en la caja de herramientas: pincel de radio 0–5 para
  **destapar o tapar a mano** (`nieblaPintar`, `arrayUnion`/`arrayRemove`) y
  "Reiniciar (tapar todo)". Pendiente: obstáculos que tapen la vista (P52),
  filtrar el orden de turnos y otras listas que nombran tokens fuera de la
  visión, y ocultar de verdad (hoy es solo visual, P54).
- **🕶 Sigilo, pasos 1 y 2** (2026-09-19; diseño en `../docs/plan-sistema-nuevo.md`,
  "Sigilo"). Todo visual. **Estado:** preset de estado alterado **"Sigilo"**
  (no vence) en la ficha (`EFECTOS_PRESET`) y en gm-tools
  (`ESTADOS_PRESET_GM`); el mapa lo detecta por el nombre en el resumen de la
  ficha o del creep (`enSigilo`). Un token en sigilo se dibuja
  semitransparente; **un creep en sigilo no lo ven los jugadores** y **un
  personaje en sigilo no lo ve el GM** (`tokenVisiblePorNiebla`); quien tiene
  un personaje suyo en sigilo ve el mapa con un **filtro violáceo tenue**
  (`yoEnSigilo`, al final de `dibujar`). **Ojo del GM:** botón
  `👁 Revelar lo oculto` en la cabecera (`ojoRevelando`, `#btn-ojo`, se apaga
  al recargar): al prenderlo se publica en la Mesa una línea
  `desde: 'alerta'` que en **todas las pantallas** de la partida (mapa,
  ficha, gm-tools; `comun/mesa.js`, `mesaAlertaOjo`) sale como fila roja y
  dispara un destello rojo con un ojo 👁 grande que aparece de golpe y a ~1 s
  se apaga con fade (el ojo es el PNG `comun/ojo.png`, con fondo transparente; si no carga, queda el emoji 👁).
  Al volver a la visión normal (apagar el 👁) también queda una línea común en la Mesa: "El GM dejó de revelar lo oculto", sin destello. Si no se puede publicar el aviso de revelar,
  no se revela nada. Un token seleccionado que deja de verse (niebla o
  sigilo) se suelta solo. **Botón directo en la ficha:** quien tiene la
  habilidad "Sigilo" ve arriba de la Botonera `🕶 Entrar en sigilo · 1 No2`
  (`alternarSigilo`, `IT2.nitrosSigilo`, a revisar) que aplica el estado sobre
  uno mismo, y `🕶 Salir del sigilo` (gratis) — sin pasar por "+ Estado", y
  sin aviso en la Mesa. (Que el GM abra la ficha del que está en sigilo está bien: no dice dónde está.) Todavía falta:
  la ruptura automática y el aviso de tiradas (ver el paso 3).
- **🕶 Sigilo, paso 3: cono, alerta y girar** (2026-09-19). **Cono** de 16
  hexágonos (`zonasSigilo`, `CONO_LADO`): rombo de 4 × 4 que arranca delante
  del token (filas de 1, 2, 3, 4, 3, 2 y 1) y **zona de alerta**: el anillo
  alrededor del cono más los vecinos del token salvo el de atrás. Entrar en
  sigilo prende el modo lentes para poder verlos (ver "Entrar en sigilo ya
  no muestra todas las zonas de una", 2026-09-22, más abajo). Los elementos
  **Sólidos tapan la vista** (`solidosSet`, `lineaLibre`): lo que queda detrás de uno
  no cuenta ni para las zonas ni para la visión de la niebla. **Al caminar el
  token queda mirando hacia donde fue** (último paso de la ruta, gratis;
  `moverToken`). **Girar con el handle ↻ NO cuesta No2** (2026-09-24: se sacó la regla
  anterior de 1 No2 por giro de 60° en combate; `COSTO_GIRO_NO2 = 0`, el código
  de cobro quedó por si se quisiera volver a poner). Todavía falta: la ruptura automática del
  sigilo al entrar en un cono, el aviso de tiradas por pasos en la alerta y
  que el sigilo tenga en cuenta las invocaciones.
  **(Ya sin efecto desde 2026-09-24, girar es gratis siempre; `abrirGiroLibre` no hace nada con `COSTO_GIRO_NO2 = 0`.) Giro gratis después de moverse** (2026-09-19, en combate): al soltar un
  movimiento el token (personaje, creep o invocación) tiene **derecho a elegir
  hacia dónde queda mirando sin gastar No2** — su primer giro con el ↻ es
  gratis (`giroLibre`, `abrirGiroLibre`); una vez establecida esa dirección,
  cada giro cuesta 1 No2 por giro de 60°. **Si decide quedarse mirando hacia
  donde llegó, esa es su elección (el giro gratis se gastó sin girar)**: la
  ventana se cierra con **cualquier acción que venga después, propia o ajena**
  (`cerrarGirosLibres`): que ese u otro token se mueva, que avance el turno de
  la iniciativa, o que llegue una tirada nueva a la Mesa que no sea un aviso
  del sistema (ataque, habilidad, tirada libre: `mesaAlAccionNueva`, avisado por
  `comun/mesa.js`); también con el próximo Mantenimiento o al cambiar de mapa.
  **Con 🦶 Mover libre prendido el HUD se limpia** (2026-09-19): solo queda el pie, en rojo y pulsando, y el ↻ (`libreActivo` en `hudHtml`); desaparecen los demás botones del anillo y los globos abiertos, para que se note que el modo está activo. **Girar no cuesta nada** con 🦶 Mover libre prendido, ni cuando el GM gira el token de un jugador (no puede tocar su ficha, así que antes fallaba con "No se pudo cobrar el giro"); en esos casos tampoco se gasta el giro gratis.
  Vive en cada navegador (recargar la página la pierde).
- **Entrar en sigilo ya no muestra todas las zonas de una** (2026-09-22, a pedido del dueño; reemplaza el párrafo de "quien está en sigilo ve las zonas..." de más abajo): antes, apenas un jugador (o el GM con un creep) entraba en sigilo, se dibujaban automáticamente **todas** las zonas de los rivales visibles (`zonasParaVer()`, ya eliminada). Ahora eso solo **prende el modo lentes** (`verZonas = true`, `revisarAutoLentes()`, disparado desde `escucharVinculables` al detectar la transición false→true de `huboAlguienEnSigilo()` — jugador: `yoEnSigilo()`; GM: algún creep suyo en sigilo) y las zonas se ven igual que con 👓 Ver conos normal: tocando un token puntual, o con "👁 Ver todas las zonas" si se quiere ver todo junto. **Acceso directo al 👁** (mismo pedido): con el modo lentes prendido y el menú del 👓 cerrado, un botón cuadrado 👁 queda flotando justo debajo del 👓 (`#btn-zonas-todas`, mismo dato que "Ver todas las zonas" del menú) para no tener que abrir el desplegable cada vez.
- **🕶 Sigilo, paso 4: detección** (2026-09-19). **Ruptura automática**: un
  token en sigilo que queda dentro del **cono** de un rival (creep si es
  personaje; personaje si es creep) pierde el sigilo solo —
  `sigiloRevisar`, en cada `dibujar` pero solo si algo cambió; lo hace el que
  maneja ese token (el dueño, o el GM con sus creeps) sacando el estado con
  `hudEstadoCambiar` — y sale una línea en la Mesa ("perdió el sigilo · lo
  detectó X"). **Al soltar** el token (no mientras se arrastra para evaluar
  rutas: P18), `sigiloEvaluarRuta` **corta la ruta en la primera casilla
  que cae en un cono**: aparece donde lo detectaron (P9). **Tiradas**: cada paso
  que da dentro de la **zona de alerta** de un rival cuenta como una tirada
  de detección; el mapa solo cuenta y publica en la Mesa "X dio N pasos en la
  zona de alerta de Y → N tiradas de detección" cuando el movimiento se guarda
  (`sigiloPublicarAvisos`); la tirada es manual (en principio Destreza contra
  Especial, P3). Caminar de espaldas al rival no cuenta (su punto ciego).
  **Marca de última posición** (P8): quien se esconde a la vista deja un "?" atenuado en su última posición vista por 2 turnos (`sigiloFantasmas`, `SIGILO_MARCA_TURNOS`, cuenta los Mantenimientos; solo en cada navegador). Pendiente de probar: las invocaciones.
- **Miniatura de reserva de los tokens** (2026-09-19): si una ficha no tiene
  `miniatura` publicada (el token se vería con la inicial), el mapa arma una
  desde su retrato (`fichas/{id}/partes/retrato`) una vez por sesión y la usa
  en memoria (`miniaturaDesdeRetrato`, `miniaturasLocales`); no escribe nada. También se usa si la miniatura publicada está rota o vacía (`verificarMiniatura`), y busca la foto en la parte `retrato` y, si no, en `general` (fichas viejas).
- **📜 en un creep vinculado** (solo GM): el HUD suma un botón que abre en otra
  pestaña **GM Tools con la ficha completa de ese creep** (`gm-tools.html?partida=…&editar=<creep>`;
  gm-tools abre su ventana "Editar creep" al cargar). Los tokens de personaje ya
  tenían su 📜 a la ficha.
- **Barra superior unificada** (`../comun/barra.js`, `barraTexto()`, sin
  personaje acá): `#estado` muestra "Partida · Usuario · GM"; ya no hay
  botón "⌂" (lo reemplaza el menú ☰, `../comun/menu-sitio.js`). Es la que
  copian las otras tres herramientas.
- **Modo narrativo / combate** (switch flotante arriba a la derecha del mapa, junto al zoom −/+ — `#flotantes-mapa`, 2026-09-19; antes estaba en la cabecera —, `modoMapa`, doc
  `campanas/{id}/mapa/modo` = `{modo}`): lo cambia el GM y lo ven todos.
  Narrativo (verde): la estela se ve pero mover no gasta No2
  (`costoMoverDe` devuelve null). Combate (rojo): mover gasta No2 y la
  confirmación solo aparece si el movimiento se pasa de los No2 que quedan;
  si alcanzan, se descuenta directo.
  Varios en la misma casilla se acomodan en ronda. La ficha también
  escucha este mismo doc (`modoMapaEscuchar`, su propio `modoMapa`) para
  reordenar la Botonera: habilidades sociales al final en combate, arriba
  de todo en narrativo — ver [`../ficha-personaje/CLAUDE.md`](../ficha-personaje/CLAUDE.md).
- **Clic derecho mientras arrastrás un token cancela el movimiento** y vuelve a su casilla (`cancelarArrastreToken`, 2026-09-19).
- Se mueven arrastrando; se escribe **una sola vez al soltar** (no durante
  el arrastre) por el tope de escrituras del plan gratis. Los demás ven el
  token deslizarse a la casilla nueva.
- **Ruta y estela** (`extenderRuta`, `lineaHex`): al arrastrar, la ruta
  sigue al token casilla por casilla (volver sobre una casilla la recorta;
  los saltos del mouse se completan en línea recta). Los otros tokens no
  bloquean. Se guarda en `ruta` del token y todos ven la estela
  `ESTELA_MS` (4 s). Un PJ vinculado a su ficha (no invocación) gasta
  Nitros: pasarse se permite (quedan en negativo), pero avisa y los
  casilleros de más se pintan en rojo (`resumen.nitros`,
  `resumen.costoMover`: 2 con Rengo, 0 con Inmovilizado), al soltar pide
  Confirmar/Cancelar (`rutaPendiente`) y `gastarNitros` descuenta en la
  ficha con una transacción. Sin las reglas nuevas publicadas, se mueve
  igual pero sin estela para los demás.
- **Creeps gastan No2 al moverse** (solo el GM): el mapa escucha la parte
  privada de cada creep con token (`creepsPriv`, `actualizarEscuchasCreeps`)
  y cobra con las mismas reglas (`costoMoverCreep`: 1 por casillero, 2 con
  Rengo, 0 con Inmovilizado). `gastarNitrosCreep` descuenta `sc.nitros`
  vía `modificarCreep` (transacción sobre `privado/ficha` + resumen +
  firma, la misma que usa `cambiarVidaCreep`). El panel del creep le
  muestra al GM sus No2.
- Panel del costado: Mantenimiento (GM) y, cuando hace falta, el panel de Editar token / Mapas / Fondo (2026-09-19: ya no hay barra de arriba con + Token, el (?) y Personalización). Los datos
  del token van en el HUD flotante (no se repiten acá). "✎ Editar token"
  está en el globo del ⚙ del HUD: abre en el panel el vínculo, nombre,
  color, dueño (GM) y "Sacar del mapa" (`editandoToken`).
- **Vida y SP desde el mapa** (`cambiarVidaPj`, `cambiarVidaCreep`): el
  dueño de un PJ (o invocación) y el GM en sus creeps escriben un valor o
  +N/-N. Se guarda en una transacción sobre la parte de la ficha
  (`general` o `invocaciones`) + su resumen, o sobre
  `creeps/{id}/privado/ficha` + `resumen.hpPct` + `firma` (con el mismo hash
  que gm-tools, así la otra herramienta se entera y lo trae). Topes: vida
  entre 0 y el máximo; SP hasta el máximo. El GM ve los números de sus
  creeps escuchando la parte privada del seleccionado.
- **▲▼ y la ronda** (2026-10-29, dueño: «cada uno tiene un turno por ronda»; «lo visual regula el orden»; el número de iniciativa solo sirve para
  Ordenar al empezar): la lista se ve en el orden de verdad (gira desde el que juega; el que ya jugó y quedó más abajo, apagado en su lugar).
  ▲▼ cambian con el vecino que se ve (`iniDisplay`) sin cruzar la línea de la ronda (`iniciativaMover`); si el que juega baja, se demora
  (`iniciativaDemorarTurno`: le toca al de abajo, él juega después sin repetir el inicio, `iniciativa.empezados`). Si a ▶ Siguiente le toca uno que
  ya jugó, el GM elige si vuelve a actuar (`iniciativaPreguntarRepite`; `iniciativa.repite`: sin inicio ni fin de turno, tampoco con el ▶ Turno
  normal a uno que ya jugó). La Demora (`dueloDemora`, js/13) ya no queda a mano: en su propio turno baja al terminarlo (`iniciativa.demoras`).
  Y avisa (`demoraAviso`, js/13): «⏬ Fuiste demorado» al centro para quien juega con el demorado (su lugar nuevo; en su turno, «cuando lo termines
  bajás…»; al bajar, «bajaste…: ahora estás N.º»), la Crónica para los demás.
- **Quién ya jugó la ronda** (2026-10-10, regla del dueño con Degollar): `iniciativa.actuaron` (en el documento de la iniciativa) = los que ya
  terminaron su turno en esta ronda; ▶ Siguiente los saltea aunque algo los haya movido más abajo (Degollar, o el GM con ▼), y se vacía al
  empezar la ronda. La lista los muestra con los apagados. `dueloTerminaTurno(d)` (js/04): un ataque con `terminaTurno` que se resuelve manda
  a quien atacó al final del orden y, si era su turno, pasa el turno (`iniciativaSiguiente({orden, termina, desde})`). Expuesto: sin oportunidad
  (`expuestoPub`, js/17) ni dodge roll (`tokenExpuesto`, js/13).
- **📣 Llamar refuerzos** (2026-10-16, dueño; js/31): una habilidad de creep ✨ con `refuerzos: {cant}` → `CreepAcciones.terminarHab` llama
  `ui.refuerzos` → `llamarRefuerzos(sc, h)`: un `elegirDestino` por cada uno (casilla libre), `duplicarCreepDesdeMapa(id, {refuerzo: true})`
  (vida y No2 llenos, sin estados, cooldowns como al empezar, sin las habilidades de refuerzos; «… (refuerzo)») y `refuerzoAlOrden` (desde el
  2026-11-24: tira su Iniciativa y entra en su lugar con `OrdenTurnos.entrarConTirada`, mareado en su primer turno; antes, detrás de
  quien llamó con su misma iniciativa). La usa la «Plaga en la galería» de las ratas.
- **▶ Es su turno** (2026-10-15, dueño): clic derecho del GM en una fila de la iniciativa → `iniciativaDarTurno(id)` (js/04) pregunta
  (Confirmar.elegir) *Turno normal* = `iniciativaSiguiente({a: id})` (el mismo pase de turno, directo a ese, sin cambiar de ronda) o *Turno
  libre* = `iniciativa.libre = {id, vuelve}` (turno se mueve sin fin/inicio de turno ni `paso`; ▶ Siguiente pasa a ser «↩ Volver a…» →
  `iniciativaVolverDeLibre`). `guardarIniciativa` conserva `libre` (también cuando escribe un jugador); Ordenar y Limpiar lo terminan. La
  lista muestra arriba al del turno libre (⚡) y gira desde `vuelve`.
- **💾 Guardar el orden de turnos sin pisar a otra pantalla** (2026-11-29, cola «después de ▶ Iniciar combate, el combate queda como sin iniciar»):
  `guardarIniciativa(cambios, {si})` (js/04) es la ÚNICA que escribe `…/iniciativa` (salvo `TokensAuto.limpiarIniciativa`, el vaciado del fin del
  combate, y el `update` de `movidos.<id>` de js/126). Lee en una transacción lo de Firebase y escribe la mezcla `OrdenTurnos.mezclarGuardado(base,
  mio, serv)` (base = `iniciativaBase`, lo último que leyó el escucha, serializado con `iniciativaDatos`; `iniciativaLeer` = el mismo parseo del
  escucha). Cada guardado sube `ver` y la función vuelve cuando el escucha ya trajo esa versión (los que siguen usan `iniciativa.paso`, el turno…).
  Recién cambiado de mapa espera el primer snapshot (`escucharIniciativa.listo`). `si(serv)`: condición contra Firebase (null = no escribió; Iniciar
  combate no se repite). Sin conexión no guarda (avisa). El «volvió a narrativo» del escucha del modo relee el modo en el servidor antes de apagar.
- **✅ Terminar mi turno** (2026-10-22, dueño): un jugador termina el turno de su token desde la cabecera del orden de turnos (se ve también
  achicado). Como las reglas no le dejan tocar `turno`, publica un momento `turno-fin` {tokenId, paso} y la pantalla del GM lo toma (transacción,
  una sola) y hace `iniciativaSiguiente()` por él — js/04 `finTurnoMio/finTurnoPedir/finTurnoDelJugador`, js/16 `momentoRecibido`.
- **Orden de turnos (iniciativa)**: tablero flotante y plegable arriba a la
  izquierda del mapa (`#iniciativa`, estilo "Turn Order" de Roll20) — **de
  siempre** (decidido 2026-09-22: antes visible solo en modo combate y
  quedaba escondido sin avisar; ahora aparece solo con cualquier miembro
  conectado, en narrativo también — vacío, muestra "Sin orden todavía").
  Vive en `campanas/{id}/mapa/iniciativa`
  (`{orden: [{id, valor}], turno, ronda}`): lo ven todos. El GM tiene
  "Traer tokens" (suma todos los del mapa conservando valores), carga la
  tirada de cada uno, "Ordenar" (de mayor a menor, empates en el orden
  previo), "▶ Siguiente" (avanza y suma una ronda al dar la vuelta) y
  "Limpiar" — eso sigue siendo solo del GM. **El valor de cada fila** (algo
  puede cambiarlo a mitad de combate) lo edita el GM en cualquier fila, o
  cada jugador en la propia (`puedeEditarIniciativa`; reglas de
  `mapa/{doc}`: cualquier miembro puede escribir `mapa/iniciativa` mientras
  no toque `turno`/`ronda` ni el largo de `orden` — eso lo sigue rechazando
  la regla salvo que sea el GM). Cada cambio de valor se anuncia en la Mesa
  (`publicarCambioIniciativa`, `desde: 'recordatorio'`). Tocar una fila
  selecciona y centra ese token. Plegado por navegador en `localStorage`
  (`mapa-iniciativa-plegada`).
- **El GM puede ocultar cualquier fila del orden de turnos** (2026-09-19): en
  cada fila el GM tiene un botón 👁/🙈 (`data-ini-ocultar`) que la oculta o la
  muestra a los jugadores, sin importar el token (guarda `oculto: true` en esa
  entrada de `mapa/iniciativa`; antes solo se escondían las de tokens ocultos).
  Los jugadores no ven esa fila (el turno pasa igual cuando le toca, sin que se
  note que estuvo); el GM la ve marcada con 🙈. Hoy es solo visual: los datos
  llegan a todos, como el resto de lo oculto.
  **Flotante y arrastrable** (2026-09-19): el orden de turnos ya no queda tapado
  por los botones del dock de la izquierda — arranca a la derecha del dock y se
  **arrastra desde la cabecera** (`iniciativaEncuadrar`, posición relativa al
  mapa guardada por navegador en `mapa-iniciativa-posicion`, como la Bitácora);
  un clic sin arrastrar la achica o agranda, y **achicada se ve medio
  transparente** (55 %, se opaca al pasar el mouse).
  **Sigilo y orden de turnos** (2026-09-19): quien está en sigilo desaparece
  solo de la lista para el bando rival mientras dure — los jugadores no ven
  a los creeps en sigilo; el GM no ve a los personajes en sigilo salvo con su 👁
  (`ocultoPorSigiloParaMi` en `renderIniciativa`). El turno pasa igual cuando le toca. (2026-11-23: lo que le pasa al empezar su turno, a sus
  aliados sí y a sus rivales no — ver «🙈 El inicio de turno de un escondido», al final.)
- **Controles flotantes sobre el token seleccionado** (`hudUbicar`,
  `hudHtml`): tres círculos editables con Vida (rojo), SP (azul) y No2
  (verde) repartidos en ronda alrededor del token (`hudAcomodarAnillo`), 📜 abrir la ficha en otra pestaña, ◎ estados alterados (ver con su descripción al pasar el mouse, ±turnos, sacar y "+ Estado", que abre el selector de presets de la ficha o de gm-tools en el iframe del mapa), ⚙ barras y aura del
  token, ⚡ Botonera (PJ propio o su invocación) o Acciones (creep del GM).
  **🤝 De mano a mano** (2026-11-01, dueño): en el token de OTRO personaje (no invocación ni creep) pegado a uno que maneja esta pantalla
  (`manosMiPersonaje(t)` en js/11: sus personajes, o los que el GM controla con 🎮; caído o no), un 🤝 en el primer menú → `Intercambio.abrirManos`
  (darle o pedirle un ítem; costos y cartel en `comun/CLAUDE.md`, «de mano a mano»).
  **🎯 Débil / Resistente / Inmune** (2026-11-01, dueño: «al momento de seleccionar los posibles objetivos, donde los tokens laten, ahí ya diga
  débil o resistente»; «que no se sepa, pero una vez que se revela, ya quede marcado»; por creep, no por tipo: «van a venir por equipo… que hagan sus
  apuestas»; «el GM siempre tiene la información desde el principio»): `js/89-debil.js`. Mientras se elige el objetivo (`debilApuntar` desde
  `dueloElegirObjetivoMapa` y `dueloElegirAreaMapa`; `debilApuntarFin` en `dueloAvisoObjetivoOcultar`), cada candidato que late lleva arriba una
  etiqueta («DÉBIL AL FUEGO», «RESISTENTE AL HIELO», «INMUNE A LO TÓXICO», «DÉBIL A DISPAROS», «DÉBIL A LO SAGRADO», «DÉBIL (MATABESTIAS)»), según
  `debilDelAtaque` (el elemento de la habilidad o de su segundo daño, el daño mágico de los efectos del arma o de la flecha, el Arma elemental de los
  estados de quien ataca, si es un disparo, lo sagrado, el Matabestias) contra `debilSabido` (resistencias: creep → `CreepCalculo.resElemental` solo
  el GM; personaje → `resumen.res<el>`, todos; res ≥ 99 = inmune; Vuela → débil a disparos; tipo de criatura → la luz ×1,5 y lo siniestro ×0).
  Un jugador, de un creep, ve solo lo revelado (`creeps/<id>.revelado = {el: debil|resistente|inmune}`, que lee `escucharVinculables`) y lo que está a
  la vista (vuela, su tipo de criatura); sobre personajes, todo (decisión de Claude). Lo revela `debilRevelar` desde `dueloAplicarDano` (solo el mapa del
  GM: el daño de la habilidad o el elemental del arma que entró con resistencia ≠ 0 o ×0): lo guarda, abre un momento para todos y deja la línea en la
  Mesa. Debajo de las barras de un creep, una marca chica persistente (🔥▼ débil, ❄▲ resistente, ⛔ inmune); el GM la ve completa, lo que los
  jugadores todavía no descubrieron, tenue. En la tarjeta 🪪 del creep, «Débil / resistente» y, el GM, «🙈 Olvidar lo descubierto»
  (`data-debil-olvidar`, borra `revelado`). Sin reglas nuevas (el GM ya escribe `creeps/<id>`; GM Tools publica con `mergeFields`, no lo pisa).
  Pendiente: las zonas que pegan y las trampas no revelan (solo el duelo).
  **🫧😱💤 Íconos de los estados alrededor del token** (2026-11-01, dueño: «iconos para los estados… que vayan apareciendo alrededor del token»;
  «circulitos… primero en los vértices del hexágono y luego en los lados; borde verde los beneficiosos y rojo los malos»; «agruparlos cuando son
  similares… mejor emojis»): `js/88-iconos-estados.js` (`iconosEstadosDibujar`, llamado desde el recorrido de tokens de js/05). Un circulito por estado
  (fondo oscuro, borde verde buff / rojo debuff / gris ninguno) con un emoji por familia (`ICONOS_ESTADO`, la tabla única: clave = nombre en minúsculas
  sin tildes; «Regeneración (túnica)» toma el de Regeneración; uno inventado lleva la inicial). Lugares: los 6 vértices (arriba primero) y después los 6
  medios de los lados, hasta 12 (el último, «+N» si hay más; **desde el 2026-11-26, solo los 6 vértices, agrupados o de lejos: ver «Más estados que lugares»**); orden de llegada y lugar estable mientras dura (`iconosOrden`). Animaciones chicas
  (burbujas del Veneno, gotita del Sangrado, llamita, chispazo, Z del Sueño, estrellitas del Stun) mantienen `animando`. Si ocupan abajo, las
  barras bajan. No muestra los derivados ni los apagados; el Sigilo (🕶) solo si está de verdad en sigilo, y como se dibuja en el recorrido de
  tokens visibles, un rival no ve nada. Reemplazan a los circulitos con la inicial del seleccionado y a la insignia 🥷 (quedan 🙈 y ✋, más adentro).
  Las invocaciones ya tienen las mismas funciones que un creep (No2,
  estados, habilidades — ver [`../ficha-personaje/CLAUDE.md`](../ficha-personaje/CLAUDE.md)):
  su dueño ve el mismo ⚡ que en su propio personaje (`propio` en
  `hudHtml` ya no excluye tokens de invocación) y abre la Botonera de esa
  invocación puntual (`abrirBotonera(fichaId, mensaje, invId)`, que suma
  `&inv=<id>` a la URL del iframe o lo manda por `postMessage` si ya
  estaba cargado — `ficha-personaje/ficha.html` lo lee con
  `modoBotoneraInv`). Vida/SP/No2 se
  guardan en la ficha o en la parte privada del creep; barras y aura, en el
  propio token (`barras {hp,sp,no2}`, `aura {radio, forma, color}`: radio en casilleros enteros, forma `hex` (casillas a ≤ radio pasos, `dibujarAuraHex`; por defecto) o `circulo`). La ronda de botones va por fuera de las casillas vecinas (1,5 casilleros, tope 200 px). Un token sin ficha ni creep
  vinculado puede llevar su propia `imagen` (cuadrada, 96 px, < 60 KB;
  `prepararImagenToken`), que se elige en ese mismo panel o ya al crearlo
  (panel "Nuevo token": el selector de imagen aparece sin vincular, se
  esconde al elegir un vínculo). El panel se
  acomoda para no salirse del mapa (`hudAcomodarGlobo`). Ojo: lo que
  `escucharTokens` no copie del documento se pierde al volver de Firebase.
  **🪪 Tarjeta del creep** (2026-09-22, `hudTarjetaHtml`): en cualquier
  token de creep (no en los de PJ), sin importar quién lo tenga
  seleccionado — su miniatura más grande, el equipo (solo nombres, sin
  DEF/mods/detalle) y los estados alterados (de solo lectura, sin los
  botones de editar de ◎), más la Nota narrativa si tiene una. Todo de
  solo lectura, pensado para que un jugador la abra desde el mapa sin
  preguntarle al GM. **Corregido 2026-10-09** (siempre decía «Sin equipo.»
  y nunca mostraba la nota: la ficha del creep es privada del GM y el
  documento público no traía esos datos): ahora GM Tools (`creepPublico`)
  y el mapa (`modificarCreep`) publican `armaNombre`, `armaNatural`,
  `equipoNombres` y `notas` con `CreepCalculo.tarjetaPublica` (solo
  nombres); `escucharVinculables` los lee y la tarjeta muestra **el arma
  primero** (🗡, también la natural, marcada «natural») y después el
  equipo. Los creeps guardados antes se republican solos la próxima vez
  que el GM abre GM Tools. La imagen es `tarjeta` (400 px) o la
  `miniatura`; la original sigue siendo del GM (`privado/imagen`).
  Estados fuera de la tabla (2026-11-01, dueño): `ICONOS_FAMILIAS` les da el ícono de su familia por palabra del nombre (cuero/piel/coraza → 🪨 buff, veneno → 🤢, sangr → 🩸, fuego → 🔥, hielo → ❄️, rayo → ⚡, miedo → 😱, sueño → 💤, cura → ✚, marca → 🎯, maldi → 💀, lent → 🐌, veloz → ⏩, fuerza → 💪, suerte → 🍀, bendi → ✨), con la polaridad de la familia si el estado no trae la suya; «Cuero duro» está en la tabla. Solo cae en la inicial si no matchea nada. ✋ Nada en la mano (2026-11-01, dueño: «que la mano se ubique como el resto de los estados»): ya no es una marca grande de js/05, es un circulito más de la ronda, borde gris, al final, solo en modo combate (`__mano` en la tabla). 💉 Adrenalina, 🔋 Pila pila; `Baja cooldowns` con `spRecupera` (Pila pila) le da SP a un creep en modo SP (js/13).
- **"+ Token" abre una ventana propia** (**retirada el 2026-11-22**: la reemplaza «＋ Token suelto» del panel 👥, ver arriba; `#nuevo-token-capa`/
  `#nuevo-token-ventana`, centrada con el fondo oscurecido; antes se armaba
  en la barra lateral, decidido 2026-09-19), ordenada por campos (tipo,
  vínculo, dueño, nombre, imagen, color) con Cancelar / Poner en el mapa
  al pie. Se cierra sin crear con la ✕, Cancelar, **Esc** o **clic
  derecho** (fuera de un campo de texto) — `cancelarNuevoToken`. La barra
  lateral queda con su panel de siempre mientras tanto.
- **Elegir lugar y orientación al crear un token** (2026-09-19): "Poner en el
  mapa" ya no lo tira en el centro de la vista. Cierra la ventana y entra en
  `colocando` (`iniciarColocacion`): **1)** se elige la casilla con un clic
  (vista previa del token siguiendo al mouse) y **2)** se elige hacia dónde
  mira moviendo el mouse (queda a uno de los 6 lados, con una flecha) y un clic
  que lo crea (`crearToken` recibe `col`, `fila` y `rotacion`). Un cartel fijo
  (`#colocando-aviso`) dice qué paso toca; **Esc o clic derecho cancelan** y no
  se crea nada.
- **El GM crea un token de "pj" a nombre de otro jugador** (ventana "Nuevo
  token", solo si `soyGM`): la lista de "Vincular a" muestra las fichas de
  todos los jugadores (no solo las del GM, que normalmente no tiene) con
  el dueño al lado (`opcionesVinculo(tipo, elegido, todasLasFichas)`), y
  aparece un selector "Dueño" (`opcionesDueno`, mismo formato que "Cambiar
  dueño" del panel de edición) que arranca en el dueño de la ficha
  elegida y se puede cambiar a mano. Sirve para armar de antemano el token
  de cada jugador en un mapa guardado que todavía no se publicó (ver
  "Varios mapas guardados" más abajo) — el jugador después ya lo puede
  mover, no hace falta reasignarlo aparte. Las reglas lo permiten: crear
  un token "pj" con `duenoUid` de otro solo si `esGM(c)`.
- **Cartel del token seleccionado** (`#token-etiqueta`, `actualizarEtiquetaToken`,
  llamada desde `hudUbicar`): fijo arriba a la derecha del mapa, con el
  nombre y, entre paréntesis, el dueño (el jugador, o "GM" en un creep o
  NPC) — no se achica con el zoom, a diferencia del nombre que se dibuja
  en el canvas debajo del token.
- **🦶 Mover libre** (`moverLibre`, `moverTokenLibre`): botón del HUD que
  prende un "modo" (no una acción de una vez — decidido 2026-09-19): con
  el botón activo, se arrastra el token o se toca la casilla destino
  tantas veces como haga falta, sin No2, sin estela, ignorando
  Inmovilizado, y el modo sigue prendido después de cada movimiento — ya
  no hay que volver a tocar 🦶 para el siguiente. Lo apaga el mismo
  botón (toggle), Esc, clic derecho en el mapa (en vez del ping), o cambiar la selección a otro token. Lo ve el
  dueño en su PJ y el GM en cualquier token. Borra `ruta` del documento;
  las reglas dejan al GM tocar `col`, `fila` y `ruta` de un PJ.
- **🦶 Un escondido que se mueve fuera de su turno** (2026-11-30, cola, P424): `avisarFueraDeTurno` (js/04) mira `escondidoFueraDeTurno(id)`
  (`ocultoParaMesa` o `escondidoDe` de js/29: Sigilo, oculto, invisible, en una nube, un creep que los jugadores no ven). Al moverse (también con
  🦶 Mover libre, js/06), un personaje o invocación escondido publica con `fueraDeTurnoEscondidoMesa` las líneas de `NoVisto.fueraDeTurnoMover`:
  `oculta-pj:recordatorio` (la de siempre, para sus aliados y el GM con 👁; con Mover libre, ninguna) y `sinoculta-pj:recordatorio` («🦶 X se movió
  fuera de su turno (escondido)», para el GM con el ojo apagado), sin casilla. El cartel solo-GM con «Entendido» sigue. Un creep escondido: nada.
- **👑 «Es el turno del GM»** (2026-11-30, cola, P425; js/04): `turnoDeQuien(id, fila)` → {nombre, esc, todos, rivales, igual} (textos de
  `OrdenTurnos.turnoComo/turnoTexto`): lo usan ▶ Siguiente (y ⏭ Pasar de ronda), ▶ Iniciar combate, la demora con ▼ y la vuelta de un turno libre para
  el título de la tarjeta («Es el turno de X», marcada `escondido` si lo está) y la tarjeta aparte para los que no lo ven (`titRivales` = `rivales`,
  siempre que esté escondido). `turnoMesa(q, pre, post)` deja en la Mesa, en cada turno, «▶ Es el turno de X» (una línea; o `oculta-<tipo>` con el
  nombre y `sinoculta-<tipo>` con el texto de los que no lo ven). La tabla (`renderIniciativa`): si el que juega no está en la lista de esta pantalla,
  `iniTurnoAusente` pone arriba la fila `.ini-turno-ausente` «👑 Es el turno del GM» (al GM, «… de alguien escondido» para un personaje que no ve); la
  cabecera achicada dice lo mismo. js/29: `noVistoDecidir` pasa el contexto por `NoVisto.permitirTurno`, así «Es el turno de <creep conocido>» no se
  vuelve «acción incierta». Probado con clics en «Prueba · General»; lo que falta, en `docs/pruebas-en-el-mapa.md`.
- **👑 El GM siempre ve a los jugadores en la tabla de turnos** (2026-11-30, cola, P426; reemplaza el «de alguien escondido» de arriba): de un personaje
  (o invocación) escondido, el GM sin 👁 sabe **quién es** pero no **dónde está**. `renderIniciativa` ya no le saca la fila (`NoVisto.identidadALaVista`),
  con 🥷 y el globo «Escondido: sabés quién es, no dónde está»; tocarla (`iniDondeNoSe`) no selecciona ni centra: avisa. Lo del turno usa
  `escondidoTurnoDe` (js/29 = `NoVisto.marcaTurno(escondidoDe(…))`: solo un creep va marcado): `turnoDeQuien`, `turnoMarcar`, `turnoDeToken` (su reporte
  en la Mesa, sin marca), `inicioTurnoPendiente`, Provocado, «Quedan N turnos sin jugar», «Es su turno» / «↩ Volver a…». Para nombrar en el orden
  (Demora, Arrojo, pasar de ronda, turno libre, ➕ a mano, js/102): `nombreEnOrden(t, fila)` (js/29). Sin el 👁 sigue sin ver el token, la casilla,
  el rastro, el anillo de su turno (`anunciarTurnoEnMapa`), su duelo o su área (P263). Probado con clics en «Prueba · General».
- **🧰 Caja de herramientas** (`#toolkit`, `HERRAMIENTAS`, `renderToolkit`):
  barra vertical escondida a la izquierda del mapa; la pestaña del borde la
  abre y cierra deslizándola (abierta o no se recuerda en `localStorage`
  `mapa-toolkit-abierto`; abierta, corre el orden de turnos). La barra
  solo lista los botones (icono + nombre + detalle) — Lápiz y Terreno y
  Formas ya están armadas (una herramienta lista lleva `lista: true` y se
  activa en `herramientaActiva`). Preguntas en `docs/preguntas-abiertas.md`
  (P41 sigue abierta: los efectos mecánicos del Terreno al pisarlo, más
  allá de lo visual). **📖 Bitácora** es la excepción: no es un modo de
  dibujo, así que su clic no toca `herramientaActiva` — abre o cierra del
  todo `#bitacora-flotante` (`abrirBitacoraFlotante`, recordado en
  `localStorage` `mapa-bitacora-abierta`).
  - **Ventanita propia por herramienta** (decidido 2026-09-19: antes las
    opciones se desplegaban adentro de la barra lateral, una debajo de la
    otra — incómodo y sin límite de alto): la herramienta activa (Lápiz o
    Terreno y Formas — nunca las dos a la vez) muestra sus controles en
    `#herramienta-flotante` (`renderHerramientaFlotante`), una ventanita
    aparte a la derecha de la barra (no tapa `#elem-edit`, que vive del
    otro lado del mapa). Tiene su propia ✕ para salir.
  - **Salir de la herramienta activa**: la ✕ de su ventanita, tocar el
    mismo botón de nuevo, **Esc**, o **clic derecho en el mapa**
    (`desactivarHerramienta`) — decidido 2026-09-19, porque no quedaba
    claro cómo volver al cursor normal sin ir a buscar el botón. Con
    ninguna herramienta activa, el clic derecho hace otra cosa: mandar un
    ping (ver más abajo) — nunca las dos a la vez, se decide por si
    `herramientaActiva` tiene algo.
- **✏️ Lápiz** (cualquier miembro): dibuja a mano sobre el lienzo mientras
  `herramientaActiva === 'lapiz'` (arrastrar el mouse/dedo con el botón
  primario). El trazo se suaviza y se achica con **Douglas-Peucker**
  (`simplificarTrazo`, tolerancia `2.5/zoom`, en unidades del mapa — saca
  puntos de más sin cambiar la forma, así el temblor del pulso no queda)
  y se dibuja con curvas cuadráticas por los puntos medios (`trazarSuave`,
  no polígono recto). Vive en `campanas/{id}/trazos` (o
  `mapas/{id}/trazos` — mismo patrón de mapa principal/guardado que
  tokens) como `{puntos:[x1,y1,…] relativos a origen, origen:{x,y},
  rotacion, color, grosor, permanente, duenoUid, creado}`.
  - **Por defecto (`lapizPermanente=false`)**: es una estela más — se ve
    `TRAZO_MS` (3 s) y se borra sola. El que la ve programa su propio
    borrado al llegar el snapshot (`escucharTrazos`); las reglas dejan
    borrar un trazo no permanente a cualquier miembro, así no importa si
    el que la dibujó ya se fue.
  - **"Dibujo permanente" tildado**: queda como un objeto que se
    selecciona (clic sobre la línea, `trazoEn`, hit-test contra cada
    segmento en el sistema propio del trazo — deshace traslación y
    rotación), se arrastra para moverlo (traslada `origen`) y se rota
    con un handle celeste a `HEX*0.9` de su centro
    (`trazoManijaMundo`/`rotandoTrazo`, mismo criterio 0°=abajo/sentido
    horario que el de los tokens, pero rotación libre, sin encajar en 60°).
    Delete/Backspace lo borra. Lo mueven, rotan o borran su dueño o el GM
    (`puedeManipularTrazo`); cualquiera lo ve.
  - Color (paleta `COLORES`) y el tilde de permanente están en su
    ventanita (`#herramienta-flotante`) mientras está activo, se recuerdan
    por navegador (`lapiz-color`, `lapiz-permanente`).
  - `trazoSeleccionado` y la selección de token (`seleccion`) son
    mutuamente excluyentes (`trazoSeleccionar`/`seleccionar` se limpian
    entre sí).
  - **Atajos** (2026-09-19; no andan mientras se escribe en un campo; los botones lo avisan en su cartel al pasar el mouse): **`H`** abre y cierra la caja de herramientas, **`F`** Terreno y Formas, **`M`** 🦶 Mover libre del token seleccionado (el mismo botón del HUD; con el modo prendido, otra `M` lo apaga), **`B`** la Botonera del personaje principal (solo jugadores; el primer token de personaje suyo en el mapa, o su primera ficha; se cierra con Esc o con otra `B`, tanto con el foco en el mapa como adentro de la Botonera — la ficha en `?modo=botonera` lo maneja igual que Escape). **`Ctrl+B`** abre y cierra la bitácora (anda incluso escribiendo en ella). **`Ctrl+Z`** (2026-09-19) deshace solo el último movimiento o giro propio: vuelve el token a su casilla y orientación, devuelve los No2 que costó y vuelve a tapar la niebla que ese paso descubrió; no anda después de un Mantenimiento (`deshacerUltimoMovimiento`). **`L`** prende o apaga el Lápiz (2026-09-19; no
    anda mientras se escribe en un campo). `Ctrl+L` se sacó (2026-09-19): el navegador lo usa para la barra de direcciones.
  - **Dos estilos** (`lapizEstilo`, `localStorage` `lapiz-estilo`, selector
    en su ventanita, decidido 2026-09-19): **Libre** (lo de arriba) y **Por
    casilleros**, un marcador de trayectoria como la estela de movimiento
    de un token pero sin token, sin costo de No2 y sin que los sólidos lo
    frenen: se arrastra casillero por casillero (`extenderRuta` con
    `marcador: true`; volver sobre una casilla recorta) y se dibuja con
    `dibujarRutaHex` en el color elegido. Mismo tilde: sin tildar se borra
    solo (`TRAZO_MS`); tildado ("Trayectoria fija") queda atado a la
    grilla. Vive en la misma colección `trazos` con `hex: true` y `puntos`
    = `[col,fila,col,fila,…]` (tope `RUTA_MAX_CELDAS`); en memoria se lee
    como `celdas`. Un fijo se selecciona (clic sobre cualquiera de sus
    casillas, saliendo de la herramienta) para borrarlo con Suprimir; **no
    se mueve ni se rota** (sigue a la grilla). Reglas: `hex` opcional, y
    con `hex` alcanzan 2 números (una casilla).
- **⬡ Terreno y Formas** (cualquier miembro; una sola herramienta desde
  2026-09-19 — antes eran dos separadas, con el mismo dato y mecanismo
  por debajo, así que quedó un solo botón con un tilde de "Sólido" en vez
  de duplicar todo el panel): crea elementos atados a la grilla
  hexagonal — nubes, humo, charcos, fuego, muros, cajas, lo que haga
  falta narrativamente — transitables o sólidos según ese tilde, con
  color o imagen y transparencia. Vive en `campanas/{id}/elementos` (o
  `mapas/{id}/elementos`, mismo patrón que tokens/trazos) como
  `{tipo:'flor'|'linea'|'libre', origen:{col,fila}, celdas:[dq1,dr1,…]
  (offsets en cubo desde origen, sin rotar), rotacion (0/60/…/300),
  color, alfa (10-100), solido, invisible, imagen, imgZoom/imgDX/imgDY,
  fijado, duenoUid, creado}`. Estado del panel en `elemTipo`/`elemTamano`/
  `elemColor`/`elemAlfa`/`elemSolido`/`elemInvisible`/`elemImagen`
  (`localStorage` `elem-*`, menos la imagen que no se recuerda entre
  sesiones a propósito).
  - **Borrador antes de crear** (2026-09-19): al soltar el dibujo, el
    elemento no se guarda: queda como `borradorElemento`, pintado igual
    que uno de verdad (mismo código, con `ID_BORRADOR`; color, opacidad,
    imagen, Sólido e Invisible del panel se ven en vivo) y con contorno
    blanco punteado. Se crea con un clic en otro lado del mapa (ese clic no
    empieza otro dibujo), Enter, "✔ Crear", o al salir de la herramienta o
    cambiar a otra; se tira con Esc, clic derecho (el siguiente ya sale de
    la herramienta) o "Descartar", y al cambiar de forma en el selector.
    `consolidarBorradorElemento`/`descartarBorradorElemento`.
  - **Actualización 2026-09-19 — ni la Línea ni la Flor llevan número:**
    el tamaño lo da el arrastre y no hay campo `#elem-tamano-input`. Línea:
    casilleros hasta donde está el mouse, en la dirección de las 6 más
    cercana (tope `LINEA_MAX_CELDAS` = 100). Flor: el clic fija el centro
    y el radio es la distancia hasta el mouse (tope `TAMANO_ELEMENTO_MAX`
    = 30); un clic sin arrastrar deja una sola casilla. Lo de "radio/largo
    en un `<input type=number>`" más abajo quedó viejo.
  - **3 formas al crear**: **Flor** (radio, mismo cálculo de anillos que
    `dibujarAuraHex`, `celdasFlor`) se crea de un solo clic; **Línea**
    (largo, `celdasLinea`) y **Forma libre** (`dibujandoElemento`, agrega
    cada casilla que el mouse pisa) se arman arrastrando desde el primer
    clic hasta soltar. El radio/largo se escribe en un
    `<input type=number>` (`#elem-tamano-input`, `TAMANO_ELEMENTO_MAX` =
    30, decidido 2026-09-19 sobre los botones 1/2/3 de antes — se puede
    pedir uno mucho más grande). El `input` actualiza en vivo sin
    recortar (para no pelear con lo que se está tipeando); el `change`
    (al salir del campo) sí lo encaja entre 1 y 30 y lo guarda en
    `localStorage`. El tope real de casilleros lo pone Firestore
    (`celdas.size() <= 6000`, ver `docs/workflow-firebase.md`) — a radio
    30 una Flor usa ~2800.
  - Una vez creado: se selecciona (clic sobre cualquiera de sus casillas,
    `elementoEn`, hit-test exacto por casillero — no por geometría como
    el trazo libre), se arrastra para reubicarlo (traslada `origen`,
    sigue atado a la grilla) y se rota de a 60° con un handle celeste a
    `HEX*1.6` de su casillero origen (`elementoManijaMundo`/
    `rotandoElemento`, mismo criterio 0°=abajo/sentido horario que
    tokens y trazos, pero encajado a 60° como un token). Delete/Backspace
    lo borra. Lo mueven, rotan o borran su dueño o el GM
    (`puedeManipularElemento`); cualquiera lo ve y lo selecciona (para
    mirarlo), aunque no lo pueda mover.
  - `celdasDeElemento(el)` calcula las casillas absolutas que ocupa ahora
    (origen + cada offset, rotado con `rotarCubo`) — ahí se apoya
    selección, arrastre, hit-test y la colisión de un sólido
    (`elementoSolidoEn`, ver abajo). **`cuboACol`/`cuboAFila`** son la
    inversa de `hexACubo` (col es literalmente `q`; fila hay que
    reconstruirla con el mismo ajuste de paridad que usa `hexACubo`, pero
    sobre `col`, no sobre `r`) — antes de este arreglo (2026-09-18) la
    fórmula vieja de `cuboACol` desplazaba mal las casillas rotadas o
    vecinas, bug que ya traía `dibujarAuraHex` desde antes (las auras de
    radio > 0 podían quedar corridas) y que se coló acá al compartir la
    función; se corrigieron los dos usos.
  - `elementoSeleccionado` es mutuamente excluyente con `seleccion` y
    `trazoSeleccionado` (`elementoSeleccionar` limpia los otros dos).
  - Se dibuja en el piso, debajo de los tokens y encima del fondo.
  - **Sólido** (`elem-solido-check`): bloquea ese casillero para cualquier
    token y cualquier ruta que lo cruce (`elementoSolidoEn(col, fila)`,
    recorre `elementos` filtrando por `solido`) — **"avisa y bloquea"**
    (decidido 2026-09-18, sobre pathfinding automático — ver
    `docs/preguntas-abiertas.md` P46): al soltar un arrastre de token con
    `pasos > 0`, si algún casillero de la ruta (menos el de partida)
    tiene un sólido encima, no se mueve — toast avisando y listo, el
    jugador vuelve a arrastrar a mano por otro lado. No hay rodeo
    automático. Por ahora la colisión es contra sólidos nomás, para
    cualquier token sea o no aliado — la colisión token-contra-token
    (aliado/enemigo/neutral) y el "no compartir hexágono en combate"
    quedan para cuando se sume el concepto de bando, ver "Pendiente" más
    abajo. Sin tildar, es transitable (Terreno de siempre) sin efecto
    mecánico todavía más allá de lo visual (P41 sigue abierta).
    Destildarlo después de crear el elemento no se puede — es de las
    cosas fijas al crear (junto con tipo/celdas), para eso se borra y se
    crea uno nuevo (ver ⚙️ más abajo).
  - **Cartel del elemento seleccionado** (`#elemento-etiqueta`, `actualizarEtiquetaElemento`, 2026-09-19): arriba a la derecha, igual que el del token, dice la forma, su creador y en grande si es **🧱 SÓLIDO (bloquea el paso, borde rojo)** o **🚶 TRANSITABLE (borde verde)**, más si es invisible o está fijado.
  - **Actualización 2026-09-19 — el token se choca:** en vez de dejar
    cruzar el obstáculo y cancelar recién al soltar, `extenderRuta`
    corta el avance en la última casilla libre (devuelve `chocado`) y el
    token se queda apoyado ahí (a lo sumo `HEX*0.3` hacia el mouse, cursor
    "no permitido") mientras el mouse siga del otro lado; volver hacia
    atrás lo suelta. Al soltar chocado, se mueve hasta esa casilla libre y
    avisa con un toast. Lo de "no se mueve, toast y listo" de arriba ya no
    aplica; queda el chequeo viejo solo como resguardo. Sigue sin haber
    rodeo automático (P46).
  - **Actualización 2026-09-19:** "Invisible para jugadores" ya no
    depende de Sólido: el GM lo tilda al crear o después desde el ⚙️
    (`elem-edit-invisible`, en vivo como el resto), y lo ven el GM **y el
    creador** (`puedeVerElemento`), no solo el GM. La transparencia puede
    ser 0: el GM y el creador ven el contorno punteado igual; el resto no
    ve nada (salvo un sólido, que siempre muestra su borde rojo). Lo de
    abajo quedó desactualizado en esos puntos.
  - **Invisible para jugadores** (checkbox que solo aparece con Sólido
    tildado y siendo GM): pensado para marcar sobre el fondo ya dibujado
    del mapa qué zonas son intransitables sin agregar un dibujo de más —
    el GM ve el contorno punteado violeta (bien distinto del rojo de un
    sólido visible), los jugadores no ven nada ahí (`elementos.forEach`
    se la salta del todo si `el.invisible && !soyGM`), pero la colisión
    sigue aplicando igual (`elementoSolidoEn` no mira `invisible`). Solo
    se puede activar siendo `soyGM` (cliente: el checkbox ni aparece si
    no; reglas: `invisible: true` exige `esGM(c)` al crear). No se puede
    seleccionar (`elementoEn` se lo salta) si no se ve. Destildar Sólido
    no borra el tilde de Invisible por debajo (`elemInvisible` sigue en
    memoria), pero no importa: `guardarElemento` solo lo manda si
    `elemSolido` también está tildado, así que nunca se filtra un
    invisible sin sólido.
  - Un sólido visible (no invisible) se dibuja con un borde de
    advertencia fijo (rojo) además de su color elegido, para que se note
    que bloquea el paso más allá de qué color tenga.
  - **Imagen de fondo** (opcional): bajo la transparencia, "Elegir
    imagen"/"Cambiar"/"Quitar" (`imagenElementoOpcionHtml`,
    `#elemento-imagen-archivo`) sube una textura que queda guardada en
    `elemImagen` (data URL, **no** se recuerda entre sesiones a
    propósito — a diferencia de color/tipo/tamaño/sólido) y se pega al
    próximo elemento que se cree. `prepararImagenElemento` la achica
    preservando el alto/ancho (no la recorta cuadrada — no tiene sentido
    para una figura larga como una Línea) con tope ~120 KB
    (`ELEMENTO_IMG_LADO`/`ELEMENTO_IMG_MAX`). Al dibujar, la imagen cubre
    ("cover", `cajaCeldas` calcula la caja que envuelve todas las
    casillas) el área del elemento, clipeada a su forma real (igual que
    la imagen de un token); si no tiene imagen, sigue siendo el color
    plano de siempre. **La imagen gira con el elemento** (arreglado
    2026-09-19): se calcula sobre las casillas sin rotar
    (`celdasDeElemento(el, true)`) y el canvas se rota alrededor de la
    casilla origen; `imgDX`/`imgDY` están en ese marco sin rotar, y el
    visor del ⚙️ también lo muestra sin rotar.
  - **📌 Pinear / 🔓 despinear** (botón que aparece junto a la manija de
    rotar al seleccionar un elemento que se puede manipular,
    `elementoPinMundo` — mismo radio que la manija pero siempre del lado
    opuesto, así nunca se pisan): un elemento pineado (`fijado: true`)
    pasa a comportarse como el terreno de abajo — no se puede mover ni
    rotar (la manija ni aparece) y clickear-y-arrastrar sobre él mueve
    el mapa (paneo) en vez de arrastrarlo. Sigue siendo seleccionable
    con un clic (sin arrastrar) para poder despinearlo después. Lo
    pinea/despinea su dueño o el GM, igual que mover/rotar (reglas:
    `fijado` sumado a los campos que se pueden tocar en un `update`).
    Pensado para "asentar" un elemento ya bien puesto y no volver a
    tocarlo por accidente al arrastrar el mapa alrededor.
  - **⚙️ Editar un elemento ya creado** (botón que aparece junto a rotar
    y pinear al seleccionarlo, a 90° de la manija de rotar —
    `elementoGearMundo`, `abrirEditorElemento`/`renderEditorElemento` en
    `#elem-edit`, panel flotante a la derecha del mapa, sin tapar la
    Mesa): deja cambiar color, transparencia e imagen (elegirla,
    cambiarla, quitarla, y si tiene, arrastrarla/hacerle zoom dentro de
    su forma — mismo mecanismo de cover que al dibujarla, con
    `imgZoom`/`imgDX`/`imgDY` guardados en el elemento). Todo se aplica
    **en vivo** sobre el elemento de verdad apenas se toca un control
    (`vivo()` muta el objeto en memoria y llama `pedirDibujo()`), así se
    ve cómo queda en el mapa de una, sin adivinar — recién se guarda de
    verdad en Firestore al tocar "Guardar"; "Cancelar", la ✕ o Esc
    reponen los valores de antes de abrir el editor
    (`editandoElemento.original`). `tipo`/`celdas`/`solido` no se pueden
    tocar ahí — para eso hay que borrar el elemento y crear uno nuevo.
    Cambiar de elemento seleccionado, o que lo borren mientras se edita,
    cierra el editor solo (cancelando lo que no se había guardado).
- **Bitácora flotante** (`#bitacora-flotante`): mismo dato y mismos
  permisos que la de la ficha (`campanas/{id}/bitacora/{página}` +
  `entradas/{id}`, todos leen, cualquiera suma/corrige, borra el autor o
  quien creó la página o el GM — ver
  [`../ficha-personaje/CLAUDE.md`](../ficha-personaje/CLAUDE.md)), pero
  acá vive en una cajita arrastrable en vez de una tarjeta fija, con el
  mismo patrón que `#mesa` en `comun/mesa.js`: se arrastra desde la
  cabecera, un clic la achica o la agranda (`localStorage`
  `bitacora-colapsada` y `bitacora-posicion`, sin el prefijo `mapa-`) y ✕
  la cierra del todo (vuelve a abrirse con 📖 en la caja de
  herramientas). Se conecta a Firestore recién al abrirla la
  primera vez (`bitacoraEscuchar`, con guarda para no duplicar
  suscripción), no de arranque como la Mesa. **🎚️ en la cabecera** abre un
  desplegable con la transparencia (30–100 %, `localStorage`
  `bitacora-opacidad`): solo cambia el fondo de la cajita
  (`colorConAlfa(--panel, …)`, la misma función que usan las auras), el
  texto y los botones quedan siempre nítidos.
- **Páginas de la Bitácora, de una por vez** (arreglado 2026-09-19: antes
  se listaban todas juntas en una fila que se agrandaba sin límite a
  medida que se sumaban páginas): en vez de una pestaña por página,
  `#bitacora-tabs` muestra solo la activa con flechas ◀/▶ a los costados
  (`bitacoraIrPagina(±1)`, según el orden de `bitacoraPaginas` —
  `orderBy('creado')`) y un contador "2/4". Deshabilitadas en las puntas
  (no da la vuelta). Renombrar (el input) y borrar (×) siguen igual,
  ahora sobre la página activa nomás.
- **⚔ Acciones** (solo GM, en un creep vinculado): la misma capa carga
  `gm-tools.html?modo=acciones&creep=<id>`, que muestra solo la ventana de
  Acciones del creep (mensajes `acciones-lista`, `acciones-cerrada`,
  `abrir-acciones`). El botón de edición del panel se llama "✎ Editar token".
  Como la Botonera y el Mantenimiento en segundo plano, este iframe carga
  con `sinCache()` (agrega `_v=Date.now()` a la URL, antes del `#` si trae
  uno) para que el sitio publicado no sirva una ficha o gm-tools vieja
  desde la caché de 10 minutos de GitHub Pages.
- **👥 Personajes** (cabecera, azul, todos los miembros; **retirado el 2026-11-22**: la lista pasó al panel «👥 Personajes y tokens» del borde izquierdo, ver arriba): despliega las
  fichas de la partida (`fichasPub`, `renderListaPersonajes`); cada una abre
  `ficha.html?partida=…#<fichaId>` en otra pestaña. El GM además ve un ✕
  por fila para borrar ese personaje (`borrarPersonajeGM`: confirmar +
  escribir el nombre, borra la ficha con sus partes y los tokens que la
  usan — ver [`../docs/workflow-firebase.md`](../docs/workflow-firebase.md)).
  **⟳ Mantenimiento** (solo GM) va en verde arriba de todo en la barra lateral
  (`#caja-mantenimiento`).
- **🎭 Poner tu personaje en el mapa: tres entradas, un solo camino** (desde el 2026-11-22 son dos: «🎭 Ponerlo en el mapa» del panel 👥 y el cartel al entrar; 2026-11-20, dueño: «lo del botón de personajes y el botón de tokens es
  poco claro»; js/09 `ponerPersonajeEnMapa`, `misPersonajesSinToken`; quiénes faltan: `TokensAuto.sinToken`, `comun/tokens-auto.js`). (1) El 🎭 →
  «⬇ Traer a … ya» de siempre. (2) En la lista **👥 Personajes**, al lado de cada personaje PROPIO sin token en el mapa que se está viendo, el
  botón **«🎭 Ponerlo en el mapa»** (`.pj-poner`; la lista se redibuja sola si está abierta cuando cambian los tokens). (3) **El cartel al entrar**
  (`#sin-token-aviso`, `avisoSinTokenRevisar`): «<Personaje> todavía no está en este mapa. [🎭 Ponerlo ahora] [Ahora no]»; con varios personajes
  propios, un botón por cada uno. Se mira **una sola vez por mapa en cada entrada** (cuando ya llegaron los tokens y las fichas): si dijo «Ahora no»
  no insiste hasta recargar, si el GM le saca el token con el mapa abierto no sale nada, y si el token aparece el cartel se va solo. **Nunca al GM.**
  Los tres terminan en lo mismo: elegir la casilla con un clic y hacia dónde mira. Hoy lo único que limita a un jugador para poner su token es ser
  miembro de la partida; si algún día hay mapas donde no puede, el corte va en `misPersonajesSinToken` (así no se ofrece en ningún lado).
- **⚡ Botonera** (solo en tu propio personaje): abre la ficha en un iframe
  a pantalla completa con `?modo=botonera`, que muestra solo la Botonera.
  Se hablan con `postMessage` (`botonera-lista`, `botonera-cerrada`,
  `abrir-botonera`); el iframe queda cargado para reabrir al instante.
- Token vinculado (`fichaId`): usa el nombre y la miniatura de la ficha,
  la invocación (`<fichaId>~<idInvocación>`, sale del resumen de la ficha —
  vida, No2 y estados, apagada si no está invocada) o el creep, y dibuja debajo la barra de vida (roja), en PJ la de SP
  (azul), y en cualquiera la de No2 (verde, si su dueño la prende); arriba, circulitos con la inicial de cada estado (verde
  beneficio, violeta perjuicio). Caído/derrotado: oscurecido con una ✕.
  Lee `fichas` y `creeps` (solo lo público). De los creeps solo llega el
  porcentaje de vida.
- **Imagen propia de un token sin vincular** (NPC, objeto, etc.; `t.imagen`,
  botón "Elegir imagen"/"Cambiar" del HUD, `elegirImagenToken`): se recorta
  a un cuadrado chico (`TOKEN_IMG_PX` 96px, tope `TOKEN_IMG_MAX` 60 KB) con
  `comun/recorte-imagen.js`, que antes de achicarla deja arrastrar y hacer
  zoom para elegir qué parte de la foto se ve — no siempre el centro. Igual
  al crear un token nuevo con imagen desde el formulario "+ Token". Dibujada
  en el canvas, la imagen queda recortada al hexágono del token
  (`ctx.clip()` sobre sus vértices), no a un círculo — el recuadro del
  recorte es cuadrado nomás, alcanza para elegir la zona sin tener que
  calcar el hexágono exacto.
- **Ocultar tokens** (`oculto` en el token, botón 👁/🙈 del HUD, solo GM):
  para armar creeps/tokens antes de que entren en la partida y mostrarlos
  cuando corresponda. Un token oculto no aparece para los jugadores (ni se
  dibuja ni se puede tocar, `calcularDisposicion`/aura filtran por
  `soyGM`); el GM lo sigue viendo, más transparente para acordarse y con
  🙈 antes del nombre en el orden de turnos, que a los jugadores
  directamente no les muestra esa fila (`renderIniciativa`; el turno pasa
  igual cuando le toca, solo que no se nota que estuvo ahí). Es solo una
  comodidad para preparar la mesa, no un sistema de sigilo (eso es aparte,
  ver "Sigilo (en diseño)" en `../docs/plan-sistema-nuevo.md`) — un
  jugador que mire la base de datos directamente podría ver el token
  igual, las reglas no lo esconden a ese nivel.
- **🗺 Varios mapas guardados** (botón de la cabecera, con el nombre del (2026-09-21: "+ Nuevo mapa" está ARRIBA del panel, con Cerrar, porque con muchos mapas abajo quedaba fuera de la vista; el panel del costado se desplaza si es largo, y el botón de la cabecera lleva una ▾)
  mapa que se está mostrando; solo el GM puede abrirlo y hacer algo,
  jugadores lo ven pero deshabilitado): el GM arma de antemano escenarios
  con su propio fondo, sus tokens, su modo narrativo/combate y su orden de
  turnos (`MAPA_PRINCIPAL`, `mapaActivo`, `mapaMostrado`,
  `mapaEligiendoGM`, `mapasLista`, `cambiarMapaMostrado`,
  `recalcularMapaMostrado` — esquema completo en
  [`../docs/workflow-firebase.md`](../docs/workflow-firebase.md)). "Ver"
  cambia lo que el GM está mirando (y armando) en su propia pantalla;
  "Publicar" cambia lo que ven los jugadores — pueden ser mapas distintos
  a la vez, así el GM arma el escenario 2 sin que nadie lo vea todavía. El
  botón de la cabecera se resalta cuando el GM está viendo un mapa
  distinto del publicado. Sin límite de mapas guardados; se renombran y se
  borran (salvo el primero, `MAPA_PRINCIPAL`, que sigue siendo el que
  había antes de esta función — no se le movió ningún dato).
- **📋 Tablero de combate** (botón de la cabecera, `#btn-tablero`, junto a
  "⚔ GM Tools"/"📜 Mi ficha" — para cualquiera: GM o jugador, no se
  esconde; **no** está en la pila de botones del borde izquierdo, ver
  abajo): tarjetas con HP/SP y estados de todo lo que tiene token en el
  mapa **publicado** (`mapaActivo`, no `mapaMostrado` — sigue mostrando el
  mismo tablero aunque el GM esté mirando/armando otro escenario,
  `tableroTokensEscuchar`). Los datos salen de `fichasPub`/`creepsPub`
  (ya en vivo); lo nuevo es solo saber quién tiene token ahí. A los
  jugadores no les aparecen los personajes/creeps ocultos (`oculto`) ni
  los que están en sigilo (`enSigilo`) — el GM los ve igual
  (`tableroFichaIds`/`tableroCreepIds`); las invocaciones no entran (el
  Tablero es de personajes y creeps). Mismo propósito que el panel
  Tablero de `gm-toolset/gm-tools.html`, pero sin código compartido (ver
  [`../gm-toolset/CLAUDE.md`](../gm-toolset/CLAUDE.md)) — acá además hace
  falta el filtro de oculto/sigilo porque lo ve cualquiera, no solo el GM.
- **Botones apilados del borde izquierdo** (🧰 pestaña, 🎲 Dados, 🎭
  Tokens, 🎁 Despojos, 🗺 Mapas — cada uno `position:absolute` con
  `bottom:calc(24px + Npx)`, ancladas al borde de ABAJO de la pantalla, no
  al centro vertical): si se suma un botón más al stack, va arriba del
  último (`bottom` más grande) manteniendo los 77px de separación entre
  uno y el siguiente. **Ancladas abajo a propósito** (2026-09-22): con el
  centro vertical, cada botón nuevo necesitaba más alto libre arriba del
  centro, y en una ventana de ~720px de alto (común) el de más arriba
  terminaba tapado por la cabecera. Antes de agregar otro botón al stack,
  probar con `resize_window` a una altura chica (~700px) que el de más
  arriba siga visible — y si un botón es para cualquiera (no solo GM),
  mejor ponerlo en la cabecera como 📋 Tablero, no acá: el stack ya está
  bastante lleno y la cabecera tiene de sobra.
  - **`#tokens-menu`/`#mapas-menu`** (los desplegables de 🎭/🗺, al costado
    del stack): van con `top` Y `bottom` puestos (sin `height`) para que
    el navegador les dé el alto que entra justo entre la cabecera y el
    piso, con scroll propio si el contenido no entra — **no** están
    pegadas a la altura de su botón. Antes colgaban del mismo `bottom`
    que su botón y con contenido largo (muchos mapas guardados) crecían
    para arriba y se cortaban con el borde de la ventana (2026-09-22).
- Fondo (botón 🖼 Fondo, solo GM): imagen en `mapa/fondo`, achicada sola;
  el GM ajusta el ancho en casillas y puede arrastrarla para alinearla con
  la grilla.
- Mesa al costado: mismas tiradas en vivo que ficha y gm-tools, más una
  "tirada libre" por fórmula (`desde: 'mapa'`). El GM ve 🗑 para borrar el
  historial y al entrar se limpian las de más de 48 h
  (`../comun/mesa-historial.js`, igual que en ficha y gm-tools).
- **Grilla de dados** (`../comun/grilla-dados.js`, como la de Roll20): botón
  🎲 (`#toolkit-dados`, 2026-09-19: antes era "🎲 Dados" en la cabecera; atajo **`D`**) en el borde izquierdo del mapa, justo arriba de la pestaña de la caja de herramientas y del mismo tamaño y forma — lo ven jugadores y GM por igual; se despliega al costado con D4…D100 × 1–6 y
  cada clic publica la tirada en la Mesa. En ficha y gm-tools el botón está
  al pie de la Mesa flotante y la grilla se abre al costado.
- **Ping (clic derecho en el mapa)**: un anillo que se expande y se apaga
  solo (`PING_MS` 1,8 s), con el nombre de quién lo mandó — "miren acá",
  para todos, sin tener que ir a buscar ningún botón (decidido
  2026-09-19: clic derecho, no doble clic — hoy no hace nada en el
  lienzo, así que no choca con nada; `contextmenu` se cancela ahí para
  que no salga el menú del navegador). Anda con cualquier herramienta
  activa, sin tocar selección ni arrastre. Vive en `campanas/{id}/pings`
  (o `mapas/{id}/pings`, mismo patrón que trazos/elementos): `{x, y,
  duenoUid, creado}`, siempre efímero — nadie lo edita ni lo borra a
  mano, se borra solo (`escucharPings`, mismo mecanismo de auto-borrado
  que un trazo no permanente).

Los permisos los imponen las reglas (`../firebase/firestore.rules`), no solo
la interfaz: el GM **no** mueve un token de PJ ya creado (solo reasigna el
dueño); sí puede crear uno nuevo a nombre de otro jugador (ver arriba).

- **Dados 3D** (`../comun/dados3d.js`, también en gm-tools): cada tirada
  nueva de la Mesa rueda encima del mapa y cae en el resultado real. En la
  cabecera de la Mesa, 🎲 prende o apaga la animación y "⚙ dados" abre
  `../comun/prueba-dados.html` para elegir el estilo (por navegador, en
  `localStorage` 'dados3d'). No escribe nada en Firebase.

- **🔗 El token de un creep y su mapa en GM Tools, vinculados** (2026-11-05, dueño: «los tokens y la ficha de los creeps de GM Tools deben estar
  vinculados… la mayor parte del juego va a suceder a través del mapa»): `js/101-creeps-mapas-sync.js`, solo el GM. Al **aparecer** el token de un
  creep en el mapa que mira (crearlo, 🎭, Ctrl+V, refuerzos…; `escucharTokens` js/09 → `creepMapaRevisar`), a los 2,5 s el creep queda en ese mapa
  (`modificarCreep`). Si tiene tokens en **dos mapas**: «El <creep> aparece en dos mapas: «A» y «B». Un creep puede estar en un solo lugar. ¿Dónde
  queda?» (un botón por mapa; en el otro se le saca el token, `CreepsMapas.quedarEn`). Al **sacar del tablero** su token (`borrarToken`) sin que le
  quede otro: «Sacaste al <creep> del tablero. ¿Qué hacemos con él?» → 🗑 Eliminarlo (pide confirmación; se borra como en GM Tools) · 🎒 Guardarlo
  en la Reserva · ⏸ Dejarlo en este mapa, fuera del tablero («Después» no toca nada). Al entrar el GM, `creepsMapasReconciliar` (6 s después de
  arrancar) corrige los desfasados y pregunta por los que están en dos mapas. Un creep sin token se respeta. Probado en «Claude · pruebas».

- **🎺🔄🥁🩸🐈‍⬛ El orden de turnos a favor o en contra** (2026-11-05, dueño): `js/102-orden-turnos.js` + las reglas puras en `comun/orden-turnos.js`
  (`OrdenTurnos.mover/aplicar/intercambiar/costoToque`: nadie juega dos veces, nadie pasa por encima del que tiene el turno, subir y bajar se cancelan,
  uno por personaje y por ronda). Lo escribe la pantalla del GM (`ordenPedir` → si no es el GM, un momento `orden-pedido` que toma `ordenPedidoDelGM`,
  js/16). En la iniciativa: `ordenPendientes` (lo de la próxima ronda), `ordenUsados` {ronda, ids} y `mufas` {portador: {de, esp, por}} (los conserva
  `guardarIniciativa`; Ordenar y Limpiar los vacían). Toque de carga = el efecto «Toque de carga» del duelo (js/13 → `ordenSubir`); Cambio de guardia =
  `cambioGuardiaMapa` → `cambio-guardia-habilidad` → dos clics (`cambioGuardiaDeHabilidad`) → pendiente; Sed de sangre = `dueloAplicarDano` (si quedó
  en 0) → `ordenSedDeSangre`; la Mufa = el estado entra como siempre y `ordenMufaPoner` anota quién la echó y su Ef.Esp. Al empezar la ronda **(Desde el 2026-11-05 se llama «Mala sombra», la habilidad y el estado; dueño: «le echás un estado a un aliado, pero la sombra es lo que hace mal». Lo guardado como «Mufa» se sigue leyendo.)**
  (`iniciativaSiguiente`, js/04, antes de guardar la ronda nueva) `ordenInicioRonda`: los cambios de guardia, lo pendiente, Marcar el ritmo
  (`resumen.ritmo`; con varios aliados pegados, momento `ritmo-elegir` → `ritmoElegirMomento`: elige el dueño, o el GM por él a los 30 s) y la Mufa (Res.Mt contra Ef.Esp, en la Mesa); después le da el turno al primero que puede jugar. Aviso/Crónica con `ordenAvisar`.

- **🦘 El Salto eligiendo dónde caer** (2026-11-05, dueño: «uno debe poder elegir el casillero… si hay más de un objetivo posible… elegí el
  objetivo»; «si hay algún objeto sólido, una advertencia de discutir con la mesa… con Aceptar o Cancelar»): `js/105-salto-casilla.js`.
  `dueloElegirObjetivoMapa` (js/13), para un ataque con `saltoHab` que **no** sea el Takle (`corre`, que sigue por `saltoHab` de js/55), llama a
  `saltoElegirCasilla(msg, yo, ataque, conSalto)`: se pintan las casillas libres a `saltoHab` o menos (la propia también, para atacar sin saltar si ya
  está pegado; `saltoCasillaDibujar`, gancho en js/05) y laten más fuertes las que quedan pegadas a un rival visible (o al objetivo ya elegido) → clic
  (`elegirDestino`; una casilla sin rival o fuera del área vuelve a pedir) → si la línea del salto cruza un Sólido o una pared, `AvisoCombate.preguntar`
  «¿Se puede saltar?» Aceptar/Cancelar (Cancelar vuelve a elegir casilla) → mueve el token (sin No2 ni oportunidad, como antes), línea en la Mesa y
  momento chico `salto`; Salto aplastante aplasta ahí (`saltoAplastar`) → un solo rival pegado: el duelo contra él; varios: «Elegí el objetivo» con
  un clic → vuelve a `dueloElegirObjetivoMapa` con `msg.saltoHecho` + `msg.objetivoFijo` (los dos llamados a `saltoHab` de js/13 lo saltean).
  Esc o clic derecho **antes de caer** cancelan sin cobrar (`msg.alCancelar`).

- **🛡 Escudo elemental** (2026-11-06, dueño; reglas en `../docs/creeps-humanoides.md`, M1 nivel 4): `js/106-escudo-elemental.js`. `dueloElegirObjetivoMapa`
  (js/13) lo desvía a `escudoElementalDirecto` (sin tirada: pone el estado con `escudoDe` y `escudoEsp`, línea en la Mesa y un momento). El anillo
  (6 casillas, `escudoAnilloDe`) lo dibuja cada pantalla desde js/05 (`escudoElementalDibujar`, un estilo por elemento, solo si el portador se ve).
  Las quemaduras: `escudoRevisar` (cada 700 ms) compara los pares portador–vecino con los de antes: un par nuevo quema; al cambiar el turno, quema al
  que empieza pegado. Los primeros 9 s después de cargar solo anota. **Una sola pantalla resuelve cada víctima** (`escudoResuelvoYo`: creep → el GM;
  personaje o invocación → quien tiene el 🎮 control, si no su dueño; antes un personaje controlado por el GM se quemaba dos veces) y una vez por ronda
  (`escudoQuemados`). `escudoQuemar`: 1d6 con resistencia elemental, identidad y ×1,5 del fuego, directo (`magico`); los efectos con Res.Esp contra el
  Ef.Esp guardado (no tira si el elemento no tiene efecto, como el fuego). Probado con clics en «Claude · pruebas», «Encuentro 2» (GM, J1, J2):
  entrar al anillo, el inicio de turno, una sola quemadura por víctima, el portador no se quema; capturas `p8-escudo-*`.
  **En dos tiempos** (2026-11-05, dueño: «al caer… te pregunta atacar… puede existir la ocasión en la que uno simplemente quiera saltar… dividiría
  el costo»): se puede caer en **cualquier** casilla libre del área (no solo pegada a un rival) y, al caer (y después de aplastar, si es el aplastante),
  siempre `AvisoCombate.preguntar` «¿Atacar?» → Sí: un rival pegado, el duelo directo; varios, «Elegí el objetivo» (Esc ahí = no ataca); el bono del
  Salto viaja en el ataque como antes. No (o sin ningún rival pegado): `saltoSinAtacar` toma lo cobrado (`Duelo.pagoHabTomar(yo.ref)`, lo anota quien
  ejecutó la habilidad) y devuelve **solo los No2** (los de «lo de un ataque») y la cuenta del ataque del turno — creep: `CreepAcciones.devolverAtaque`
  con `acCambiarCreep`; personaje: `editarPersonajeMapa` + `FichaCombate.desregistrarAtaque` —; los turnos de espera / el SP de la habilidad quedan
  cobrados. Línea en la Mesa «🦘 X saltó y no atacó…» y `msg.alSoloSalto` (js/11 y js/12: vuelve a mostrar la Botonera / las Acciones). El Takle no cambia. Probado en «Claude · pruebas» con tokens
  locales y las escrituras reemplazadas (capturas `v-salto-*`): Esc, el aviso del Sólido con Cancelar y Aceptar, y «Elegí el objetivo» con dos goblins.

- **🛢 El charco de aceite y el aceite encendido** (P447, 2026-12-03, `js/50-superficies.js`): `esAceite(el)` = una zona que no es fuego con
  `superficie: 'aceite'` o «aceite» en el nombre (las dos varitas del aceite, la trampa Aceite resbaladizo). `aceiteDibujar`: la orilla de `aguaForma`
  alisada (60 pasadas) con 2 a 4 lóbulos grandes y quieta; adentro oscuro con franjas de colores que siguen la forma hacia el centro (degradé cónico que
  gira despacio, la línea tres veces en vez de un desenfoque). `aceiteRevisarFuego` (pantalla del GM, cada 1,5 s, junto al secado del agua): una zona
  de fuego que toca una casilla prende el charco entero — las reglas no dejan cambiarle nombre/efecto a una zona, así que se crea «Aceite encendido»
  en las mismas casillas (1d6 de fuego, `{altura: 'piso', alEmpezar, porPaso}`, los mismos `turnos`/`venceMant`/reloj) y se borra la de aceite;
  `esNapalm` también lo reconoce (se dibuja como el napalm).

- **💧 El charco ondulado y las ondas de los pasos** (2026-11-05, dueño: «el borde del charco parece una nube; tiene que ser una ondulación, como
  agua»; «cada paso deja ondas que se abren y se apagan detrás del token»), en `js/50-superficies.js`. `aguaDibujar` reemplaza al manchón de
  semicírculos: `aguaContornos` encadena los lados de afuera de las casillas en lazos y `aguaLado` ondula cada lado con una onda que corre y vale cero
  en las esquinas; adentro, dos ondas más chicas y tenues y brillos que se mecen; la orilla, una línea clara que late (ahora el agua anima). Los pasos:
  `aguaPasos(id, celdas)` agrega anillos (`aguaOndas`, 3 por casilla, uno por paso cada 170 ms) en las casillas del camino que son agua y que el token
  toca (`enAgua`: levitando o volando no; bajo tierra no); `aguaOndasDibujar` (gancho en js/05, debajo de los tokens) no los muestra si el token está
  oculto para ese jugador o tapado por la niebla. Lo llaman `moverToken`/`moverTokenLibre` (js/07, la pantalla que mueve) y el listener de los tokens
  (js/09, las demás: con la ruta, o la casilla nueva); no escribe nada nuevo en Firebase. Capturas `v-agua-*`, `v-pasos-*` (GM, todo local).
  **Mancha redondeada** (2026-11-05, dueño: «sigue manteniendo muchísimo la línea hexagonal… que los bordes generales sean más redondeados; no importa
  si se salen un poco»): `aguaForma(celdas)` (guardada por charco) toma ese contorno, lo remuestrea, lo suaviza fuerte (promedio con los vecinos, 36 veces),
  le devuelve la superficie que tenía y lo corre un poco afuera; `aguaTrazar(forma, amp, adentro, fase)` le pasa la onda a lo largo de la orilla. La
  línea punteada sigue marcando las casillas exactas.
  **Dos charcos que se tocan son uno** (2026-11-10, dueño: «cuando dos charcos se superponen, se deberían fusionar»): `aguaRevisarFusion` (js/50,
  el GM, cada 1,5 s junto al secado) junta los charcos que comparten casilla o están pegados en uno nuevo con todas las casillas (las reglas no dejan
  cambiar `celdas` de un elemento ya creado) y borra los de antes. Su id sale de los ids juntados (`aguaHash`), así dos pantallas del GM no hacen
  dos copias. Duración: un charco no vence, así que el junto tampoco (si todos tuvieran turnos, el que dura más). El hielo y la lava no se juntan.
  Probado en «Claude · pruebas» / «Prueba · Escudo de rayo» (dos que se pisan, un tercero pegado, uno suelto que queda aparte).

  **🫧 Las superficies que se tocan se ven como una sola** (2026-12-15, dueño: «si hay superficies de agua que se tocan, quiero que se
  presionen como si fuera un solo charco. Lo mismo con la mayoría de los elementos»): solo el dibujo (los datos siguen aparte, salvo el agua, que
  además se fusiona). `superficieClase(el)` (js/50: napalm, aceite, hielo, agua, lava, nube de un color, fuego); `superficieGrupoDe(el)` junta las de la
  misma clase que comparten casilla o son vecinas y la líder dibuja la unión; las demás no se dibujan (`superficieDibujar`). No se juntan mientras
  aparecen o se derriten. El derretido de la Estela helada sale como un solo charco que crece (`estelaDerriteDibujar`, js/171).
  **El agua ya no se junta en los datos** (2026-12-15, dueño: «si un charco se evapora más temprano que otro, ¿cómo se decide cuál es la duración?…
  que sean áreas separadas también el agua»): `AGUA_FUSIONAR = false` apaga `aguaRevisarFusion` (lo de arriba queda como historia); cada charco
  conserva su reloj. El rayo sigue corriendo por todos los charcos que se tocan: `charcoCeldas` junta los que comparten casilla o están pegados.

- **🌀 Las estelas de los elementales del Summoner** (2026-12-15, dueño: «incluidas en cada elemental, programalas»; js/171): el mismo mecanismo de
  la Estela helada, para los 8 (`ESTELA_TIPOS`; de qué elemento es: `estelaTipoDe`, por la explosión publicada de la invocación o la Estela helada de
  un creep). La crea la pantalla que mueve el token (el GM un creep; el dueño o quien la controla, una invocación), solo en combate y con él en el
  orden; dura hasta que empieza su próximo turno y se alarga si camina otra vez. **Fuego amigo** (dueño, 2026-12-15): con Invocar Elemental en
  nivel 1 afecta a todos menos al elemental (`zonaAmiga`; los escombros sin `lentoRival`; el rayo salta también a aliados); en nivel 2, solo a los rivales
  (`resumen.nivel2` de la invocación, comun/ficha-resumen.js; `estelaConFuegoAmigo`). La del creep de hielo, a todos. 🔥 1d6 de
  fuego por paso (seca charcos, prende aceite) · ❄ la Estela helada · ⚡ 1d4 eléctrico directo por paso, 20 % de Parálisis (la chance sale sola), y el daño salta
  (`salta` en zonaEstado → `estelaRayoSalta`, llamado desde el cartel de la zona en js/08: `rayoCadena` desde quien lo recibió) · 🪨 `lento: 2` ·
  ☠ Especial contra Res. especial, 2 de Veneno · 🌑 una niebla oscura (`niebla` con `color: NIEBLA_OSCURA_COLOR`; js/05 la dibuja negra) · ☀ `zonaLuz`
  con Marcado 1 turno y `revela` · 🧪 Armadura rota. El dibujo del rayo, los escombros, la luz y el ácido: `estelaOtraDibujar` (gancho en
  `superficieDibujar`, js/50). Probado con clics en «Prueba · General» (las 8 creadas y alargadas, las sombras que esconden, el daño eléctrico de J1).
- **⚡ Llamar al rayo** (2026-12-15, dueño; la Arpía de tormenta): un Meteoro con `meteoro.rayo = {dano, paralisis}` (js/74). `marcarMeteoro` guarda
  `sc.meteoro.rayo`; lo público lleva `meteoroRayo` (CreepCalculo, js/09) y js/74 dibuja un **nubarrón** (`nubarronDibujar`: nube gris azulada, un
  relámpago cada ~2,3 s, borde celeste) en vez de la sombra; el aviso «Un nubarrón se arremolina arriba tuyo» va solo a los rivales (`rayoDe`). Al caer
  (`meteoroCaer`), la explosión con `tono: 'rayo'` (js/19: azul, rayos que bajan con `lluviaRayo`) y el área de siempre (js/118) con daño eléctrico que
  ignora la Defensa (la frena la Defensa especial), la Parálisis con chance y **sin fuego amigo**; textos ⚡ en el duelo (comun/duelo.js, `hab.rayo`) y
  en el dodge (js/13). Si el creep cae antes, el nubarrón se disipa.
- **🌩☄ La Tormenta arcana y el Meteoro, de a uno** (2026-11-13, dueño; `js/118-secuencia-area.js`): `dueloElegirAreaMapa` (js/13) los manda a
  `secuenciaArea`, que lleva la pantalla que la lanzó: un área con estado `secuencia-mapa` (la ven todos; la cascada de js/13 no la toca, solo la
  cierra si queda 40 min) → la Tormenta: el d20 en el cuadro del duelo (`hab.soloTirada` en comun/duelo.js: «🎲 Tirar proyectiles · 1d20», termina sin
  aplicar nada) → la ronda de «¿Esquiva?» de a uno, en el orden de la iniciativa desde el que tiene el turno (`hab.esquiva`: directo a la fase dodge con
  Sí / No; «Sí» aparta el cuadro y `dueloDodgeSi` muestra el cartel para arrastrar el token; al soltar se revisa solo, y si el token se movió y quedó
  quieto, también lo revisa la pantalla que la lanzó) → la lluvia (la Tormenta): el reparto al azar entre los que quedaron, en `centro.lluvia.seq` del
  área; cada pantalla dibuja los rayos con el contador sobre cada token (`lluviaDibujar`, desde js/05) → el daño de a uno (`contiendaDuelo` sin
  oposición: lo tira quien la lanzó, lo aplica el afectado o el GM por él). Creeps: Nd4+1 (el +1 una vez). El Meteoro: igual, sin d20 ni lluvia.
  **Vista previa del área** (`areaPrevia(radio, color)`, llamado justo después de `elegirDestino`): la flor sigue al mouse mientras se marca el centro
  (áreas de duelo, el Meteoro, las zonas y la niebla).
- **🪱 La Sanguijuela, orden y carteles** (N25, 2026-12-24, dueño; cambia lo del punto de abajo): el inicio del turno → la cura que se lleva → la mordida →
  «¿Se la arranca?» (textos propios: `soltarTextos`, js/54). (1) `transfusionFxEmpezar` (js/92) ya no espera a que se cierre el duelo: solo si un cuadro **tapa**
  a alguno de los dos tokens (`transfusionFxTapado`). (2) La cura robada lleva `datos.robo`: a quien la tiene y a quien la lanzó les sale
  `sanguijuelaRoboCartel` (js/119) a la derecha, con la cámara en los dos (`dcCartelFoco`, js/155: el encuadre del duelo sin un duelo; sirve para otros
  carteles). (3) La mordida en el cuadro: `mordidaSangHtml` (comun/duelo.js). (4) `sanguijuelaInicioAnotar` (desde js/16): el «Empieza tu turno» de cada token,
  también en la pantalla de su dueño (ahí no queda en `momentosFeed`); la mordida espera a que se aplique y a que se vea la cura robada.
- **🪱 La Sanguijuela que muerde, dibujada, y la vida que viaja** (2026-11-14, dueño; `js/119-sanguijuela.js`): (1) al empezar el turno de quien la tiene
  pegada, la pantalla que lo maneja (js/54 `soltarAlEmpezarRevisar`) espera el «▶ Empieza tu turno» y lo que haya al centro, avisa «tenés una sanguijuela»
  y abre `danoDuelo` (js/78, con `danoExtra` nuevo: `drena`/`drenaPct`/`sinIdentidad`): 1d6 siniestro directo que tira quien la lanzó (`chupaDe`),
  quien se cura la mitad; después, el «¿se suelta?» de siempre. Sin lanzador en el mapa (o caído), no muerde. (2) El gusanito sobre el token mientras
  está pegada (`sanguijuelaDibujarToken`, desde js/05): late; chupa fuerte cuando sale una Transfusión de ese token; al irse se suelta y cae (cuando no lo
  tapa el cuadro ni un aviso). (3) **Toda transferencia de vida usa la animación de la Transfusión** (js/92): `dueloDrenar` (js/13) la publica del
  golpeado a quien pegó (habilidades y armas que drenan, la Varita chupasangre (ex Varita sanguijuela); no la Luz sanadora), y `EstadosAplicar.curaRobadaEnviar` (envuelta acá,
  con `fuente` opcional) del que tiene la sanguijuela al que la lanzó, más el aviso «la cura no fue para vos» a quien lo maneja. La animación espera a que
  esa pantalla no tenga el cuadro del duelo ni un aviso al centro (máx. 25 s).
- **🎲 Las tiradas las hace el involucrado, en el cuadro del duelo de siempre** (2026-11-10, dueño: «no quiero que las tiradas las haga sola el
  mapa»; «¿por qué no usás el menú del duelo habitual?»): `contiendaDuelo({yo, deTokenId, aTokenId, hab, pdgCompartido?, esperar?})` (js/78) abre un
  duelo de habilidad común (`Duelo.crear` con `ataque.hab`: tira, contra, efectos, `empatePierde` / `empateGana` —nuevo en comun/duelo.js: el empate lo
  gana quien la usa—). Con `esperar`, → {gana, d} | {cancelado} | {aMano} | {tiempo} | {falla}. Lo usan Golpe en la sien y Carga que derriba (js/78,
  tras `contiendaPausa`, sobre el mismo golpeado: Stun 1 turno / Sentado por el «Aplicar» de siempre), Salto aplastante (js/55: un rival por vez y la
  Fuerza del primero como `pdgCompartido` para los demás), `dueloAtraer` (Ef.Esp contra Fuerza; empate: no lo mueve) y `dueloTolera` (js/13: el Ef.Esp
  fijo de quien la usó como `pdgCompartido`, el golpeado tiene que superarlo). El cartel propio `js/115-tirada-involucrado.js` se retiró.
  **Tanda 1 de `docs/auditoria-tiradas.md` (2026-11-10)**, también con `contiendaDuelo`: el efecto del Escudo elemental (js/106), la Anulación contra una
  zona o una invocación (js/13 `anulaContienda`), el aura espeluznante (js/52 `auraResolver`), la Mala sombra al empezar la ronda (js/102
  `ordenMalaSombraDuelo`) y el Cebo (js/80). Las zonas con «tirada de la zona» van como las de duelo (`zonaDueloCompatible`, js/112).
  **Tanda 2 (2026-11-10), los daños sueltos:** `danoDuelo({yo, deTokenId, aTokenId, nombre, formula, tipo, fisico?, directo?, esperar?})` (js/78) abre un
  duelo de habilidad sin oposición que va directo al daño (lo tira quien lo causa con su botón; lo aplica `dueloAplicarDano`). Lleva `ataque.secundario`
  (ni Espinas ni Espejo) y `ataque.danoSuelto` (sin la Botella, los anillos, el Orbe salvaje ni Sed de sangre). Lo usan el riesgo de la Varita inestable
  (`dueloRiesgo`, js/13: un duelo sobre sí mismo), el virote que estalla (`virotEstalla`, js/33: uno por afectado, también al errar) y la mordida o el
  agarre que no suelta (`mordidaDano`, js/54: con la Defensa). `yoDeToken(id)` arma el «quien lo causa».
  **Tanda 3 (2026-11-10), las chances «entra / no entra»:** `chanceDuelo({yo, deTokenId, aTokenId, nombre, detalle, efectos, esperar?})` (js/78) abre un
  duelo de habilidad sin oposición directo en los efectos (quien causa el efecto tira «🎲 Tirar el efecto (1dN)»; entra con el «Aplicar»), y
  `chancesEnSecuencia(d, [{tokenId, efectos}], nombre)` hace uno por token, de a uno, sin frenar a quien la llama (un token oculto: a mano). Lo usan la
  Parálisis del Escudo eléctrico (js/106, después del duelo de resistencia), los saltos del rayo (`dueloCadena` js/13, el agua js/50, la flecha js/33)
  y Romper armadura contra el escudo (`dueloRompeEscudo` js/26: el `item` del escudo viaja en el spec del duelo, comun/duelo.js `limpiarSpec`).
  **🔮 El d6 del Orbe salvaje, a la vista** (2026-11-19, dueño: «la solución sería que esta tirada no fuera automática»; #21): ya no sale solo con el daño.
  Al tirar el daño especial, `comun/duelo.js` pregunta con el gancho `orbeSalvajeTipo` (js/14 → `talSalvajeTipo`, js/53) si quien atacó lo lleva y deja
  `dano.salvaje.pend`; en el paso Daño del mismo cuadro sale «🔮 Orbe salvaje · 🎲 Tirar 1d6» (con «✍ Elegir manualmente») para quien maneja al atacante
  (el GM por un creep o «por» quien no está), el d6 rueda en la Mesa y recién después se aplica el daño (como el daño de elemento `magico.pend`;
  `tirarSalvaje`, `salvPend`). El 1 sigue con `talSalvajePropio` y su aviso. El d6 automático al aplicar queda solo para un daño tirado fuera del mapa.

- **✨ La animación de la Lanza arcana** (2026-11-19, dueño: «me gusta así»; `js/120-lanza-fx.js`): `dueloElegirAreaMapa` (js/13), con una línea y
  `lanzaFxEs(hab)` (la Lanza arcana, o `hab.fxLanza`), publica el momento `lanza-fx` ({de, desde, celdas, atraviesa, semilla}) y espera `LANZA_DUR` antes de
  crear la cascada: la carga violeta, la lanza con su estela hasta el final de la línea y las chispas en cada uno. `dueloGrupoResuelto` (el GM) publica
  `lanza-golpe` ({a}) a quien no la esquivó: el destello blanco de ~1 s (aparta el cuadro del duelo abierto mientras dura). Sin tarjeta (js/16); dibuja
  desde js/05 (`dibujarEfectosLanza`). **📺 El Intercambio arcano** (2026-11-19) usa el televisor del Parpadeo con los dos tokens a la vez
  (`blinkTvPublicarVarios`, js/111, un solo momento `blink-tv` con `mas`), desde `cambiarLugarResuelto` (js/107); «Cambiar de lugar» sigue con su arco.
  **📺 Todo teletransporte usa la tele** (2026-11-23, dueño: «imagino que la teletransportación tiene la animación de la tele encendiendo/apagando, ¿no?»):
  `blinkTvPublicar` antes de mover el token en `trampaTeleportar` (js/02: los portales de Invocar portal y la Trampa de teleport) y en
  `trampaPortalMover` (js/19: el Portal trampa de los creeps, el Glifo de teletransporte, la Varita del portal). Los pulsos violeta/azul de
  `teleportEfecto` siguen (P289). El Town portal (js/84 `townPortalRevisar`) publica `blinkTvPublicar(id, de, null)` = `sale: true`: solo se apaga y
  queda apagado (`BLINK_TV_SALE`, 6 s como mucho) hasta que se borra el token. **La tele espera al token** (`blinkTvMs`): si se terminó de apagar y el
  token todavía no está en la casilla de llegada (el momento y el movimiento llegan por separado, y a la pantalla que mueve el movimiento recién sale
  cuando el servidor confirmó el momento), se queda apagada hasta que llegue (`BLINK_TV_ESPERA`, 5 s como mucho); vale también para el Parpadeo y el
  Intercambio. Probado con clics en «Claude · pruebas 2» (el Glifo, Invocar portal, el Town portal; GM, J1, J2).
  **🙈 Cada lado, solo si se lo ve ahí** (2026-11-24, probado con clics: la salida de adentro de una niebla): `blinkTvVeoEn(id, casilla)` pone el
  token un instante en esa casilla y mira `tokenVisiblePorNiebla`; `blinkTvPosToken` y `dibujarEfectosBlinkTv` no dibujan la parte de la salida
  (o de la llegada) donde esta pantalla no lo vería. Antes miraba solo dónde estaba el token ahora: si la casilla nueva llegaba mientras se apagaba,
  quien no lo veía en la nube alcanzaba a ver el final del apagado. Probado: en Sigilo, el GM no ve nada y J1/J2 todo; saliendo de la niebla, el GM
  solo la llegada; entrando, solo la salida; con «reducir movimiento», salta sin tele en las tres. Los pulsos del portal: P323.
  **📺 Mientras dura la tele, se ve** (2026-11-29, dueño: «minimizar los menús, enfocar en los tokens durante la animación, y después volver a abrir el
  menú»; `js/141-tele-foco.js` + las cuentas en `comun/tele-foco.js`): `blinkTvEmpezar` llama a `teleFocoEmpezar(fxs)` (solo si esta pantalla ve al
  token en la salida o la llegada, `blinkTvVeoEn`), que repliega el cuadro del duelo abierto (`Duelo.apartar(id, 0)`), pone `tele-foco` en `<html>`
  (desvanece `.aviso-combate-fondo`, los carteles de `AvisoCombate.cartel`, `#botonera-capa`, `#hud`, `#ficha-lite`, `.cfj-fondo`) y lleva la cámara
  (`TeleFoco.vistaPara`: centrada entre los dos puntos, aleja si no entran; no se mueve si ya se veían, ni si se está arrastrando o eligiendo una
  casilla) en `TELE_FOCO_VIAJE` ms; la tele arranca cuando terminó todo eso (devuelve la espera). Un reloj (`teleFocoRevisar`) mira cuándo ya no queda
  ninguna de esas teles en `BLINK_TV` y, a los `TELE_FOCO_RESPIRO` ms, `teleFocoTerminar` saca la clase, vuelve el duelo y la cámara (salvo que el usuario
  la haya movido: `movio`). Una tele que llega con otra en foco se suma a la espera. **La tele del Portal sin esperas** (js/19, P393): quien elige el
  destino la publica en el acto (`trampaPortalElegido`); si puede mover el token, lo mueve en paralelo con `trampaTomar` (`trampaPortalMoverToken`,
  mover dos veces a la misma casilla no cambia nada) y anota el paso (`trampaPortalAnotar`); si no, deja `destino` y `teleYa` con una escritura simple
  y la pantalla de quien maneja a la víctima (`trampaPasoPortalMover`, una sola vez: `trampaPortalMoviendo`) mueve el token apenas lo ve y después
  anota. `BLINK_TV_ESPERA` pasó a 8 s. De 2–5 s a 0,1–1,7 s hasta que arranca la tele (medido con clics; el detalle en la cola).
  **🌀 Los pulsos del portal, solo para quien ve al token** (2026-11-30, P323 ✅, P423): ya no salen del cambio del elemento (`disparada` de la Trampa de
  teleport, `usoEn` de los portales y del Town portal en js/07; el `destino` del Portal en js/19), que no dice quién pasó: viajan con la tele del token
  (`blinkTvPublicar(id, de, a, {pulsos: {de, a}})` en `trampaTeleportar` js/02, `trampaPortalTele` js/19 y el Town portal js/84 → `datos.pulsos` del
  momento «blink-tv»). Cada pantalla (`teleportPulsosTele`, js/111, desde `blinkTvEmpezar`, con la espera del foco) pregunta `TeleFoco.pulsos` con
  `blinkTvVeoEn` de la salida y de la llegada: cada punto solo si lo vería ahí, el hilo si los dos; con «reducir movimiento» (`blinkTvPoco`), un
  destello de 0,7 s sin ondas (`corto` en `dibujarEfectosTeleport`, js/02). `teleportEfecto` quedó sin uso; `usoEn` se sigue escribiendo (para
  pantallas viejas). **Un teletransporte nuevo que quiera pulsos los pasa en `blinkTvPublicar`.** Probado con clics (cola192).

- **🎲 La chance del estado de una zona, a la vista** (2026-11-19, #19 de `docs/auditoria-tiradas.md`; dueño: «aunque se tire sola, debe aparecer la
  instancia de chance de que salga, se debe ver el dado rodando y el resultado»): en el cartel de la zona (js/08, `zonaResolverBanner`), un estado con
  `pct` pasa por `zonaChanceAVista`: «Chance de que entre X · N %: sale con … en 1dN», el dado rodando (la tirada va a la Mesa: los dados 3D en todas las
  pantallas; espera a `dados-quietos`, máx. 7 s) y el veredicto «¡Entra X!» / «No entra» ~1,6 s; la Crónica (el momento de la zona) lo cuenta. Sigue
  saliendo sola (la tira la pantalla que resuelve la zona).
- **🎲 El daño de una zona lo tira el dueño de quien la creó** (2026-11-19, #9 de `docs/auditoria-tiradas.md`; dueño: «prefiero que lo tire el
  propietario de quien creó la zona»): en el cartel de la zona (js/08), si no resiste y el daño tiene dados, va a `danoDuelo` (js/78) con `yo` =
  `zonaDanoQuien(el)` (quien la colocó, `colocadorDe`; si no, el GM o el primer personaje del jugador que la puso). El GM sin creep detrás es un lado
  `{tipo: 'creep', ref: ''}` que contesta `zonaGmHooksDuelo` (en `hooksLocal`, js/14). `hab.dano.suela` resta la Suela gruesa en `dueloAplicarDano`
  (js/13). A un token oculto, sin dados o sin `danoDuelo`, como antes. Casos raros: P245.
  **📣 Con aviso al afectado** (2026-11-19, P245 ✅): lo que el cartel aplica solo (número fijo, la diferencia sola, un token oculto) lo cuenta
  `zonaDanoCuenta` («4 − Defensa 1 = 3») y lo avisa `zonaDanoAvisar`: a quien maneja al que lo recibe (el jugador del personaje aunque el GM tenga 🎮
  el control; un creep, el GM) en el veredicto del cartel de la zona si lo resolvió su pantalla, o un momento `zona-dano` con `aviso` al centro; línea
  en la Mesa (no si está oculto). Otros daños directos sin aviso: P246.
  **📣 El mismo aviso para los otros daños directos** (2026-11-19, P246 ✅: «ponele a todos el mismo aviso»): la función es `danoDirectoAvisar(t, o)`
  (js/08; `zonaDanoAvisar` la llama con `enCartel`) y el atajo `danoDirectoCuentaYAviso(t, monto, res, o)` (la cuenta con `zonaDanoCuenta` + el aviso).
  La usan 🔥 `fuegoAplicarA` (al entrar y en el Mantenimiento), ⛈ `tormentaAlMoverse`, 🦵 `tendonAlMoverse` (js/107), 🛡 `mitiMitiCobrar` (js/10, a quien
  protege), ⚡ `rayoCadenaAplicar` (js/10: el rayo por el agua y la flecha que salta; `mesa: false`, la línea la deja el reporte del rayo) y 🪞🔮
  `talEspejito` / `talSalvajePropio` (js/53). Sin cartel de zona, el Aviso al centro sale también en la misma pantalla que lo aplicó. Los saltos de una
  varita o del Relámpago van por `dueloCadena` (un duelo por salto, con su cuadro): esos ya se ven. En js/16, un aviso `zona-dano` espera a que se
  cierre el aviso que haya abierto y sale una sola vez (`avisosDanoVistos`); el reporte del rayo (js/110, `rayoFxReporte`) también espera.

- **☥ Ya no se elige con qué volver** (2026-12-04, dueño: «vamos a quitar que el jugador elija con qué revivir… primero la poción del Fénix,
  segundo el pacto, tercero el Ankh»): con varias formas se usa sola la primera del orden fijo (🔥 Llama de Fénix → 😇 Pacto → ☥ Ankh del cinturón;
  `FichaAcciones.revisarAnkh`, el orden de `formasDeVolver`); `danioPj` ya no deja `elige`, `volverPendiente` da [] y `volverFormas` (js/98) null, así no
  sale el cartel ni el ☥ ni el botón de la pantalla roja. Lo de abajo queda como historia.
- **☥ ¿Con qué volvés?** (2026-11-20, dueño: «si un jugador tiene un pacto activo y un ankh en el cinturón, al jugador le debe aparecer la opción de qué
  usar»): con MÁS DE UNA forma de volver (Pacto, Ankh de Reencarnación en el cinturón, Llama de Fénix) el personaje ya no revive solo. `danioPj` (js/10)
  lee también la parte `cinturon` y, si hay más de una, lo deja en 0 (`res.elige`); `vidaCeroRevisar` (js/98) lo deja caído (`revisarAnkh` no revive con
  más de una) y avisa en la Mesa (`Combatiente.volverPendienteTxt`). El resumen publica `volver` ([{id, hp, u}], `FichaAcciones.formasDeVolver`); con la vida
  en 0 y dos o más, a quien lo maneja (`bnManejo`) el cartel `Confirmar.elegir` le sale solo (una vez por caída; al recargar, de nuevo) y queda el ☥ en el
  anillo del token (`volverPuede`: el dueño o el GM, que elige por él) y el botón «☥ ¿Con qué volvés? Elegí» de la pantalla roja (js/13). `volverPreguntar`
  aplica SOLO la elegida (`FichaAcciones.volverCon` por `editarPersonajeMapa`), con su toast, la línea de la Mesa (`Combatiente.volverTxt`) y el Anuncio.
  Con una sola forma, automático como siempre. Mientras no elige, sigue caído (los turnos para morir corren).
- **☥ Al volver de la muerte se van los estados, y el mapa lo cuenta** (2026-11-20, dueño; `js/123-al-volver.js`): los estados los saca
  `Combatiente.volverLimpio` (comun/CLAUDE.md). Lo que se VE pasa por un solo lugar: **`resurreccionAnunciar({t | fichaId, nombre?, forma, sacados})`**
  (toast, línea de la Mesa «☥ X volvió: se le fueron N estados (…)» y el Aviso al centro para el jugador dueño; un creep oculto no deja línea).
  **✨ Las animaciones de resurrección se enganchan ahí** (llega el token, la forma —'llama' | 'pacto' | 'ankh' | 'revive'— y es el momento en que
  volvió; hoy, sin estados que sacar, no hace nada). Llegan: un personaje por `resurreccionRevisarPj(fichaId, S)` desde `editarPersonajeMapa` y
  `bnRevisarVida` (js/11: cubre el Ankh y el Pacto de `vidaCeroRevisar`, «¿Con qué volvés?», el ✚ del token, el ✚ de la pantalla roja, el Revive que
  le llega por aviso y el Mantenimiento) y desde `danioPj` (js/10: el Pacto o la Llama que saltan con el golpe; ahí la lista es la de la transacción,
  con `Combatiente.alVolver`, y también limpia `resumen.estados`); un creep desde `danioCreep` (la Llama), `revivirToken` (js/98, también una
  invocación) y `revivirElegido` (js/22, el Revive). Probado con clics en «Claude · pruebas 2» (Pacto, Ankh, Fénix, Revive de J2, ✚ del GM a un
  personaje y a un creep).
- **☠ Al caer se van los estados, y el mapa lo cuenta** (2026-11-28, dueño: «que cuando mueran se le borren los estados alterados»; P387; js/123):
  lo que se VE pasa por **`caidaAnunciar({t | fichaId, nombre?, sacados, demora?})`** (toast, la línea «💀 X cayó: se le fueron N estados (…)» en la
  Mesa —de un creep, solo si los jugadores lo conocen— y el Aviso al centro para el jugador dueño de un personaje o una invocación). Llegan:
  `danioPj` (js/10: **el personaje los pierde en el golpe**, en la transacción, aunque su jugador no esté; `vidaCeroRevisar` después lo deja
  inconsciente), `danioInv` (js/10) y `cambiarVidaPj` (js/09) para una invocación (`Combatiente.caerInvLimpio`, y sus estados públicos con
  `caidaInvPub`), `modificarCreep` (`creepCaidaContar`, js/09), `vidaCeroRevisar` (js/98, después del 💔) y `caidaRevisarPj(fichaId, S)` desde
  `editarPersonajeMapa` y `bnRevisarVida` (js/11: zonas, Pedos, Mantenimiento, la Botonera; también las invocaciones). `caidaContarPj` se retiró.
- **✨ Las animaciones de resurrección** (2026-11-20, dueño: «me encantan tus propuestas de animación»; `js/125-resurreccion-fx.js`): ~3 s cada una,
  dibujadas en el lienzo. ☥ `ankh` (un ankh dorado gira, se raja y se parte; el polvo baja en espiral; el token se enciende de dorado) · 🔥 `llama`
  (llamarada, cenizas, un ave de fuego que sube y se deshace en chispas, borde de brasa) · 💉 `revive` (el frasquito viaja desde quien lo usó —sin
  nadie, el líquido cae de arriba—, llena el token como un vaso y un corazón late dos veces) · 😇 `pacto` (el círculo con símbolos trazo por trazo,
  la columna de luz oscura, el círculo que se quema hacia adentro). `resurreccionAnunciar` (js/123) llama a `resuFxPublicar({a, forma, de})`: la
  arranca acá y publica el momento `resu-fx` (sin tarjeta, js/16 → `resuFxRecibido`) para las demás pantallas; un token no repite la suya en 6 s
  (`resuFxUltimo`). El toast, la línea de la Mesa y el cartel «Volviste…» de js/123 salen cuando terminó; los avisos al centro que lleguen mientras
  tanto esperan (`resuFxAvisoEspera` en `momentoAvisoCentro`, js/16; `resuFxOcupado`). **Quién usó el Revive:** sobre un creep va directo (`de`);
  sobre un personaje, la animación la publica en el momento quien lo usa (`adelanto`, desde `revivirElegido`, js/22, con `reviveOrigenId`; 2026-12-22)
  y la que manda después la pantalla del caído se descarta. El caído queda leído de antemano (`vidaCeroTener`, js/98) y, si su jugador no está, a los
  6 s lo levanta la pantalla del GM (`recibidosRevivirAusentes`, js/11). **El token mientras dura** (ganchos en js/05): `resuFxAlfa(id)` (el
  Fénix lo hace desaparecer), `resuFxPosToken(id)` → {s, dy} en `calcularDisposicion` (el latido del Revive, el levantarse del Pacto),
  `resuFxDibujarPiso` (debajo de los tokens: el círculo) y `dibujarEfectosResu` (encima); arranca «apagado» (`resuOscuro`) aunque el dato ya diga
  que vive. Si hay un cuadro de duelo abierto, se aparta (`Duelo.apartar`). **Otra vía** (alguien que esta pantalla veía caído y aparece vivo sin
  animación: la vida a mano, la ficha, GM Tools) y «reducir movimiento»: el resplandor corto de ~1 s (`resuDibujarCorta`; lo detecta cada pantalla,
  un reloj de 450 ms). Lo que la pantalla no ve no se dibuja. Probado con clics en «Claude · pruebas 2» (GM, J1, J2): las cuatro, el ✚ del GM a un
  personaje y a un creep, y la vida a mano. Sin probar: una invocación, el Fénix de un creep, con un duelo abierto. A las otras pantallas les llega
  ~1 s después que a la que revive (lo que tarda el aviso).
- **💨 La Prisa al tirar la iniciativa y «🎲 Tirar iniciativa de los creeps»** (2026-11-22, dueño): `iniciativaTirar` (js/04) tira el dado de la Iniciativa
  SIN la Prisa y le suma el fijo al resultado (`Combatiente.conIniFijo`): creep → `iniciativaDeCreep(sc)` (`CreepCalculo.statValor` + `iniFijo`);
  personaje → `iniciativaDePj(fichaId)`, con `resumen.iniFijo`; un resumen de antes del 2026-11-20 trae `prisa` (+5 por cada una) y uno del 2026-11-20 al
  2026-11-22 no dice nada (su `ini` puede traer el +5 adentro): ahí se lee la ficha (`cargarPiezas(BN_PIEZAS)` + `FichaGuardado.cargar`), así no se duplica.
  El botón del GM dice **«🎲 Tirar iniciativa de los creeps»** (el globo explica que con uno tira la de todos los creeps; el de los jugadores sigue «🎲 Tirar
  iniciativa»). Probado con clics en «Claude · pruebas 2».
- **🎲 Quién ocupa lugar en el orden de turnos** (2026-11-23, dueño: «metió al tótem y al estandarte. No deberían ir»): una sola regla,
  `OrdenTurnos.ocupaLugar(t, vinculo(t))` (comun/orden-turnos.js; en el mapa, `iniciativaOcupaLugar(id)` de js/04: un id sin token, sí). No: el tótem y
  el estandarte (`estandarteRadio` en lo público, como `esInerte`) y una trampa; sí: personajes, invocaciones, creeps y tokens sueltos; el campo
  `t.iniciativa` (true/false) manda sobre todo (lo va a escribir el token suelto paso a paso, cola). La usan «Traer tokens» (`iniciativaPonerTodos`: no
  los trae y, si estaban, los saca), `iniciativaTirar` (no les tira), Ordenar (js/86: los saca), `iniciativaSiguiente` (los saltea sin darles turno, y
  ⏭ Pasar de ronda no les hace pasar el turno), `iniciativaIniciarCombate` (`OrdenTurnos.primero` y los No2 llenos), `iniciativaPendientesRonda`,
  `invocacionAlOrden` y `refuerzoAlOrden` (js/31). **Un camino nuevo que sume tokens al orden tiene que pasar por esta regla.** Para sumar a mano lo que
  la regla deja afuera: el ➕ del «⋯» (abajo). Probado con clics en «Claude · pruebas 2».
- **➕➖ Sumar o sacar a mano del orden de turnos** (2026-11-24, dueño, P291; `js/136-sumar-al-orden.js`): en el «⋯» del token (js/10, `orden-sumar` /
  `orden-sacar`; la firma del HUD mira si está en el orden), solo el GM con el orden armado (`ordenManoPuede`). Sumar (`ordenSumarAMano`): «🎲 Tirar su
  Iniciativa» (`ordenManoTirar`: `iniciativaDeCreep`, `iniciativaDePj` con el sobrepeso, `invocacionIniciativa`) o «✍ Escribir el número»
  (`OrdenTurnos.numeroAMano`); entra con `OrdenTurnos.entrarConTirada` (P301), sin Mareo; si la regla lo deja afuera le escribe `iniciativa: true`
  (`OrdenTurnos.campoAlSumar`; solo en un creep o un token sin ficha: las reglas). Sacar (`ordenSacarAMano`): `temporalFueraDelOrden` (js/54: si era su
  turno, pasa al siguiente con su inicio) y, si tenía la marca, `iniciativa: false` (`campoAlSacar`). Línea en la Mesa (`ordenDondeQueda`, js/04) salvo
  que los jugadores no lo vean (`ordenManoPublico`). Dudas: P328. Probado con clics en «Claude · pruebas 2».
  **Desde P328 (2026-11-24) no hay ➖ en el token**: se saca con la ✕ de la fila (`ordenSacarDeTabla`, js/136, sin confirmación): `temporalFueraDelOrden`
  (si era su turno, empieza el del siguiente de verdad), la línea de la Mesa y `iniciativa.sacados` (`OrdenTurnos.sacado/conSacado/sinSacado`):
  `iniciativaPonerTodos` (Traer tokens) no los trae; el ➕ lo saca de la lista; Limpiar (`sacados: []`) y el fin del combate (`limpiarIniciativa`) la vacían.
- **🐝 Una invocación entra al orden con su tirada** (2026-11-23, dueño, P275): `invocacionAlOrden` (js/04, la pantalla del GM al aparecer el token de una
  invocación con el orden armado) tira su Iniciativa (`invocacionIniciativa`: `bnCargarPiezas` + `invDeToken` + `InvCalculo.statValor(x, 'ini')` +
  `Combatiente.conIniFijo`), la publica en la Mesa («Iniciativa · <invocación>», salvo oculta) y la ubica con `OrdenTurnos.entrarConTirada` (si su lugar ya
  pasó en la ronda, juega igual al final de esta ronda y desde la próxima en su lugar: P301 b, ver abajo); sin datos, al final con 0 y un aviso al GM. Mareo y Crónica como antes
  (`invocacionAlOrdenLineas`). Al borrarse el token de una invocación que está en el orden, la pantalla del GM la saca (`escucharTokens` js/09 →
  `temporalFueraDelOrden` js/54, que ahora va una sola vez por token: `fueraDelOrdenSacando`). Dudas: P301–P304. Probado con clics en «Claude · pruebas 2».
- **🐝 Su lugar ya pasó: juega al final de esta ronda** (2026-11-26, dueño, P301 b; lo mismo para el ➕ a mano, P328 2): `OrdenTurnos.entrarConTirada`
  lo pone al final del orden (después de todos) y devuelve `finRonda` y `reubicar`, que guardan los tres caminos (`invocacionAlOrden` js/04,
  `refuerzoAlOrden` js/31, `ordenSumarAMano` js/136). `iniciativa.finRonda` (los que entraron así; la fila lleva un ⤵ con su globo) se vacía al pasar de
  ronda, con Limpiar y con Ordenar; al pasar de ronda, `reubicar` los lleva a su lugar por su número (lo mismo que el sobrepeso, js/132). Varios en la
  misma ronda: al final, por su tirada (P349). La Crónica y la Mesa: `ordenLineaFinRonda` (js/04). Con el Mareo, si su primer turno es ese del final,
  lo pierde ahí y el mareo se va al terminarlo. Probado con clics en «Prueba · General».
- **😵 El Mareo de invocación: pierde solo su primer turno** (2026-11-24, dueño: «una invocación o un refuerzo, el turno en que entra, tira su
  iniciativa automáticamente y se ubica en el orden»; P327: «la primera vez que le toque actuar a una invocación, no puede actuar»;
  `js/135-mareo-invocacion.js`). `invocacionAlOrden` (js/04) y `refuerzoAlOrden` (js/31, que ahora también tira su Iniciativa) le ponen
  `mareoEstadoNuevo(pre, invocador)`: el preset con `permanente`, `hasta` = «que termine su primer turno» (`OrdenTurnos.mareoHasta`) y `mareoDe` (el
  token de quien invocó: el personaje dueño, `mareoDuenoDeInvocacion`, o el creep que llamó). Mientras dura, `stunAntes` (js/20) frena las acciones
  («No actúa en su primer turno»). Lo saca la pantalla del GM con `mareoRevisar({termina | empieza})` (`OrdenTurnos.mareoSeVa`), lo que pase primero:
  al terminar su turno (`iniciativaSiguiente`, también si pasa sin jugar al ⏭ Pasar de ronda o caída) o al empezar el de quien la invocó
  (`iniciativaSiguiente`, `iniciativaIniciarCombate`); y `mareoRevisarLuego()` desde `escucharIniciativa` si ella salió del orden. Línea en la tarjeta
  del turno y en la Mesa. Probado con clics en «Claude · pruebas 2» (la Abeja de J1, también sacando más que J1, y un refuerzo de Blanco creep).
- **⚖ El sobrepeso** (2026-11-23, dueño, P312 y P313; `js/132-sobrepeso.js`): (1) los carteles al jugador dueño cuando el `sobre` publicado de un
  personaje suyo cambia («Tenés sobrepeso / subió / bajó / Ya no tenés sobrepeso», `Combatiente.sobrepesoAviso`), solo si el cambio lo guardó esta
  pantalla (`window.FICHA_PANTALLA`, lo pone js/132 al cargar) o lo guardó otra persona (`sobrepesoFichaCambio`, desde `escucharVinculables` js/09;
  junta 0,9 s los cambios seguidos). P313: en combate el GM cambia SOLO el número (`OrdenTurnos.cambiarValor`) y el orden se acomoda al empezar la ronda;
  (2) la Iniciativa: `iniciativaTirar` (js/04) resta el sobrepeso (`Combatiente.conSobrepesoIni`) y la fila guarda `sobre` (`ordenSerial` lo conserva;
  la lista muestra «⚖−N» con la cuenta); la pantalla del GM (`sobrepesoIniRevisar`, al cambiar las fichas o la iniciativa) ajusta el número si cambia
  (tirada − sobrepeso de ese momento) con `OrdenTurnos.cambiarValor` (sin mover a nadie) y deja la línea en la Mesa; a quien le tocaría otro lugar lo
  anota en `iniciativa.reubicar` e `iniciativaSiguiente` lo acomoda al empezar la ronda (`OrdenTurnos.reubicarAlEmpezar`); Ordenar y Limpiar lo vacían.
  Probado con clics en «Claude · pruebas 2». Dudas: P313. (3) **El ⚖ alrededor del token** (2026-11-23, dueño: «que el sobrepeso además aparezca como
  un estado alrededor del token»): `iconosLista` (js/88) deja pasar el derivado «Sobrepeso» (ícono ⚖️ en `ICONOS_ESTADO`); el globo (js/30) dice
  «mientras cargue de más» y el detalle corto que publica la ficha (`FichaResumen.estadoSobrepeso`, en tercera persona, ≤ 160).
- **🔘 Más estados que lugares: agrupados de cerca, los 3 principales de lejos** (2026-11-26, P350, dueño: «la B, cuando se acerca, agruparlos por
  familia, pero la A, cuando está alejado, que te muestre los 3 principales, pero que abajo haya un cosito con el número en rojo de los debuff y en verde
  de los buffs»). Reemplaza los 12 lugares y el «+N» de los íconos (más abajo). En js/88: `ICONOS_GRUPOS` (6 familias en orden de importancia: control,
  daño por turno, marcas y debilidades —con ✋ `__mano`, 🕶 y ⚖—, defensas, buffs, otros; adentro, el orden de `claves` dice cuál manda),
  `iconosFamiliaDe(clave, e)` (la tabla; si no está: `esCC` → control, vida por turno negativa → daño, debuff → marcas, buff → buffs o defensas,
  si no «otros»; «En la zona: …» va al daño o a los buffs según su polaridad), `iconosPolaridad` y `iconosArmar(lista, lejos)` (puras, con pruebas).
  **De cerca** (`vista.zoom ≥ ICONOS_LEJOS` = 0,7): hasta 6, uno por vértice en orden de llegada (`iconosOrden`); con más, un circulito por familia con
  el ícono del primero y un numerito dorado (borde del color de todos, gris si se mezclan). **De lejos**: los 3 más importantes y una pastilla abajo
  del token («+9 +4»: rojo debuffs, verde buffs, gris lo demás; sin escondidos, no hay), que corre las barras. `iconosHit` guarda `grupo: {fam, items}`
  o la pastilla (`resto`, con `w`/`h`); `iconoEn` la toma como rectángulo; `hoverIconoHtml` (js/30) arma «💫 Lo que no deja actuar o controla · 5» y un
  renglón por estado. **Se pintan después de todos los tokens**: `iconosEstadosDibujar` arma, anota el lugar y deja en `iconosPend` el dibujo (con la
  vista y la transparencia de su token); js/05 llama a `iconosPintarPendientes()` al terminar el recorrido, así la barra del token de arriba no tapa
  los iconitos del de abajo. Lo oculto no cambia: solo se arman en el recorrido de los tokens que se ven. Dudas: P351.
- **🔘 El globo de cada iconito dice solo el efecto; el detalle, en ◎** (2026-11-23, dueño: «al poner el hover en el icono, que solamente diga
  sobrepeso: número, y en qué consiste… si querés ver el detalle… apretando el icono de estados alterados»): js/88 anota dónde quedó cada iconito
  (`iconosHit`, coordenadas del mapa; el «+N» con `resto`) e `iconoEn(x, y)` lo busca, solo en los tokens que esta pantalla ve (`disposicion`). js/30:
  con el mouse sobre un iconito, `hoverIconoHtml` (ese estado: «Nombre N», el efecto en corto y los turnos que quedan); sobre el token, un renglón así por
  estado (`estadoCortoFilaHtml`); `estadoCortoOpc(t)` da el sobrepeso y su cuenta del resumen y cómo nombrar a otro token sin delatar a uno que no se
  ve. js/10 `hudEstadosHtml` (◎): debajo de cada estado, `.hud-estado-det` con lo corto, la descripción entera y de dónde viene
  (`EstadoCorto.detalle`); el ⚖ del Sobrepeso y el 🛠 de la Armadura rota de las piezas en lugar del ✦ de las pasivas. La pieza: `comun/estado-corto.js`.
  Lo que no se guarda (quién puso un Veneno): P314 (dueño: no hace falta). **Ajuste** (2026-11-23): «Nombre: N»; el corto nunca pierde el número (la
  vida por turno, los stacks y los números que publican ahora la ficha, GM Tools y `modificarCreep`, con `EstadoCorto.pub`); el Sobrepeso «−X a Evasión,
  salvo que pague 1 No2 · Parry/escudo/dodge roll +1 No2 · −X a Iniciativa»; al pie de los dos globos, `hoverDetallePie()` (dónde ver el detalle: ◎ o E).
  **📜 La descripción entera en ◎** (2026-11-26, dueño: «debería haber alguna forma de poder leer el texto completo»): lo publicado de un estado llega
  cortado (300 letras). Uno de la lista común va entero desde `ESTADOS_PRESET` (`EstadoCorto.detalle`); uno propio sale con «…» y «ver entera»
  (`hudEstadoDescHtml`), que lee la parte `efectos` (o `invocaciones`) de la ficha y busca el mismo estado más largo (`hudEstadoEntera` →
  `EstadoCorto.entera`); queda abierto en `hudEnteras` mientras dure la página.
- **🥷 «Seguís escondido»: el daño que no alcanza para delatarlo** (2026-11-24, dueño: «te hicieron tanto de daño, pero no alcanzó tu nivel de sigilo,
  por lo cual seguís escondido»): en `sigiloDelatarPorDano` (js/03, el chequeo de todo daño que puede delatar: áreas, zonas, trampas), si le sacó vida
  sin pasar su Sigilo, `sigiloAguantaAvisar` publica un momento `sigilo-aguanta` con `paraUids` = quien lo maneja (`sigiloManejaUids`: un personaje o
  su invocación, `resumen.control` o su dueño; un creep, los GM). js/16 no lo pone en la Crónica de nadie y lo abre al centro solo para ellos (espera
  a que se cierre otro aviso, como `zona-dano`). Los textos, `Combatiente.sigiloAguanta/sigiloAguantaTxt`. Probado con clics en «Claude · pruebas 2».
- **🙈 «Alguien clava un tótem…»** (2026-11-26, dueño, P311 b; js/73 `estandarteOcultoCtx` / `estandarteAnunciar`): si quien clava el tótem o el
  estandarte está escondido (`escondidoDe`), la línea de la Mesa y la tarjeta de la Crónica salen con el contexto del escondido de js/130
  (`areaOcultaConCtx`: marcadas `oculta-creep` / `datos.escondido`, con el nombre, para el GM y quien lo vea) y otra vez con `sin: true` (marcadas
  `sinoculta-creep` / `datos.sinEscondido`, con «Alguien», para los que no lo ven; `mesaOcultaVer` en js/29 y `mesaOcultaSinMapa` en comun/mesa.js
  las reparten). El ⚡ de la habilidad (`acMesaHabilidad`, js/12) va marcado `oculta-creep:habilidad`. Probado con clics en «Prueba · General».
- **🤐 El Tótem de silencio pone el estado Silencio de verdad** (2026-11-24, dueño: «mientras estás en el efecto, te tiene que aparecer el estado de
  silencio. Y cuando te vas, se te va»; `js/134-totem-silencio.js`): a los rivales de quien lo clavó que están adentro del aura de un tótem en pie, el
  estado «Silencio» de siempre con `totemSilencio`, `permanente` y `hasta` = «mientras esté en el aura del tótem» (sin turnos; el globo lo dice así,
  `Combatiente.hastaTxt`). Se va al salir, al romperse/borrarse el tótem o si quien lo clavó clava otro lejos. Un reloj de 1 s (`totemSilRevisar`);
  lo escribe UNA pantalla por token (`totemSilManejo`: un creep el GM; un personaje o invocación, `bnManejo`) con `modificarCreep` /
  `editarPersonajeMapa`, mirando adentro antes de poner (no duplica). Lo frena `Combatiente.inmunidad` (cartel «INMUNE A SILENCIO» y línea en la
  Mesa, una vez por entrada). Un Silencio de otro origen no se toca ni se pisa (P319). El aviso al usar SP es el del estado (preguntaSilencio);
  `silencioDeLugar` (js/73) queda de respaldo y no avisa a quien es inmune (`totemSilPuedeEntrar`). js/103 ya no arma «Silenciado (tótem)».
- **▶ Iniciar combate** (2026-11-20, dueño: «al apretar Ordenar al GM le aparezca un botón… que diga Iniciar combate, y ahí se inicia con el primer
  turno del primero de la lista»; js/04): el orden de turnos lleva `porIniciar` (lo pone Ordenar, js/86, con `OrdenTurnos.marcasAlOrdenar(iniciativa,
  modoMapa)`) e `iniciado` (true / false / sin marca = un orden de antes del botón); `guardarIniciativa` las conserva. Con `OrdenTurnos.porIniciar`
  el pie de la lista suma `#ini-iniciar` (`.ini-iniciar`, verde y pulsando, mapa.css). `iniciativaIniciarCombate()`: en narrativo ofrece
  `modoPasarA('combate')` (el interruptor de modo ahora llama a esa función); `combateNo2Llenos()` (creeps con `modificarCreep`, personajes e
  invocaciones del orden con `editarPersonajeMapa`; solo escribe a quien le faltaban); guarda `{turno: el primero no caído, ronda: 1, paso + 1,
  actuaron: [], iniciado: true}`; y le empieza el turno al primero como `iniciativaSiguiente` (`zonasDelQueLaTiro`, `inicioTurnoPendiente` → el cartel
  «▶ Empieza tu turno» del jugador; un creep, `inicioDeTurno`), con la línea de la Mesa y el momento `turno` «Empieza el combate: turno de X».
  `escucharIniciativa` anuncia el turno también cuando `iniciado` pasa a true. El botón ▶ Siguiente pasa por `iniciativaSiguienteBoton()`: sin
  iniciar, avisa y ofrece iniciar o pasar igual (deja `iniciado`). Las marcas se van con Limpiar y cuando el mapa pasa de Combate a narrativo
  (`escucharModo`, la pantalla del GM); «Traer tokens» las conserva. Sin reglas nuevas. Dudas: P257.
- **😇 Renovar el Pacto desde el mapa** (2026-11-19, dueño): en el ⋯ del token de un personaje (no una invocación) con el Pacto gastado, el 😇 para el GM y
  el jugador dueño (`pactoPuedeRenovar` / `pactoRenovar`, js/83): confirma, `editarPersonajeMapa` marca `S.meta.pacto` (tarda unos segundos: avisa
  «Renovando…»), línea en la Mesa (`Combatiente.pactoRenovadoTxt`) y un momento `pacto` con el Aviso al jugador (`Combatiente.PACTO_AVISO`). La ficha
  pregunta si el jugador lo pasa a «Sí» a mano (`pactoCambioAMano`, ficha js/06). Dudas chicas: P244.
  **😇🚫 Quitarlo** (2026-11-19, dueño, P244 ✅; ícono del 2026-11-26: el 😇 con un círculo rojo tachado en SVG, `PACTO_QUITAR_ICONO` / `.hud-sin-pacto`; la 🕊 quedó para los mensajes): con el Pacto activo, el 😇🚫 en el mismo ⋯ para los mismos (`pactoPuedeQuitar` / `pactoQuitar`, js/83):
  confirma, apaga `S.meta.pacto`, línea en la Mesa (`Combatiente.pactoQuitadoTxt`: «El GM le quitó el Pacto a…» / «… dejó su Pacto») y el Aviso al jugador
  (`Combatiente.pactoQuitadoAviso`).

- **🕊️ Mensajes secretos en la Crónica** (2026-11-22, dueño; la pieza es `comun/mensajes.js`): `window.mensajesCronica(m)` (js/16) pone en
  `momentosFeed` una tarjeta `tipo: 'mensaje'` (clave `msj:<id>`, ~20 s, solo en esta pantalla, no escribe nada) que `renderMomentosFeed` dibuja
  con `Mensajes.cronicaHtml` (entra con un fogonazo, borde y fondo que brillan; las animaciones arrancan en negativo según la edad porque la
  Crónica se redibuja cada medio segundo). Tocarla abre la conversación (`data-mensaje-abrir`). El 🕊️ flotante va abajo a la derecha del lienzo.

- **🚩 Un objeto dentro de un área: «¿Lo afecta?»** (2026-11-27, dueño, P372 ✅: «en vez de abrirse el duelo de manera directa con los objetos que
  tienen HP… una notificación… ¿Lo afecta? Sí, no. Y si lo afecta, se resuelve a mano»; `js/139-objeto-en-area.js`). Objeto = el tótem y el estandarte
  (`esInerte`) y los tokens sueltos con vida. `objetoFueraDelArea(t)` los saca de la cascada de `dueloElegirAreaMapa` (js/13: ondas, conos, líneas,
  áreas, Meteoro, Tormenta), de `barridoRivales` (js/108: Barrido, Coletazo, Remolino) y de `saltoAplastar` (js/55); las zonas ya no los contaban
  (`zonaAplicaA`, js/08: sin ficha o inerte). `objetoEnAreaEs(t, id)` = objeto con vida (el tótem en pie, el suelto con vida > 0). Los que quedaron
  adentro (del bando rival, o todos con fuego amigo / línea; nada en lo de apoyo ni en una cura) van a `objetosEnAreaAvisar(lista, {efecto, quienTokenId,
  quienNombre, demora})`: un momento `objeto-area` por objeto con `paraUids` = `TokensAuto.objetoQuienDecide` (el jugador que lo puso y los GM; un
  inerte o un objeto del GM, solo los GM) y `estado: 'esperando'`; la onda lo publica después de la animación (2,2 s), el Barrido al elegir el primero.
  js/16 lo pasa a `objetoAreaMomento` (sin tarjeta en la Crónica): un `AvisoCombate.cartel('objarea:<id>')` con Sí / No (al GM, si el objeto es de un
  jugador, «Lo decide <jugador>…; si no está, decidí vos»). Contesta el primero (transacción sobre el momento → `listo`; las otras pantallas cierran el
  cartel). «Sí»: línea en la Mesa (`TokensAuto.OBJETO_AREA_SI_TXT`) y `objetoVidaAMano(tokenId)`: minimiza el duelo abierto, selecciona, centra y abre
  `hudGlobo = 'hp'` («1 · Recibe daño»). **Zonas:** la pantalla del GM, cada 1,5 s (`objetoZonaRevisar`), pregunta una vez por zona y objeto
  (`objetoZonaPreguntados`, también en `localStorage` `objeto-zona-preguntados`; `objetoZonaLeToca`: no a quien la creó, a todos si es amiga, si no a
  los rivales; sin agua ni curación). Probado con clics en «Prueba · General». Dudas: P373.
- **🚩 «¿Lo afecta?» espera a que termine el duelo** (2026-11-28, dueño, opción A; P375; js/139): el momento `objeto-area` lleva `datos.espera`:
  `{areas: [id]}` (la cascada de `dueloElegirAreaMapa`, js/13: se publica después de crear el área, con su id; sin combatientes a la vista, sin
  espera) o `{seq: true}` (el Barrido js/108, el Salto aplastante js/55, la Tormenta y el Meteoro: quien lo lanzó lo suelta al terminar o cortarse con
  `objetosEnAreaSoltar(ids)`, que deja `datos.espera = {}`). `objetosEnAreaAvisar` devuelve los ids; ya no usa `demora`. En la pantalla de quien
  decide, `objetoAreaMomento` lo guarda en `objetoAreaPend` y un reloj (700 ms, `objetoAreaRevisarPend`) lo muestra (`objetoAreaMostrar`) cuando
  `TokensAuto.objetoAreaEspera` dice que ya: las áreas terminadas (`objetoAreaEstado`: `areasActivas` o, si no está, una lectura cada 4 s), la
  secuencia soltada (se relee el momento cada 4 s, por si quedó fuera de los últimos 20) y ningún duelo abierto a la vista (`Duelo.abiertoId()`).
  Las zonas del suelo, sin `espera`: solo lo del duelo a la vista. Tope: 5 minutos y medio desde que se publicó. Probado con clics en «Prueba · General».

- **⟳ Si el jugador no está, el GM le pasa la ronda** (2026-11-28, P389 ✅ la A; `js/140-mant-ausentes.js`): `escucharMantenimiento` (js/04), en la
  pantalla del GM, llama a `mantAusentesProgramar(numero)`: a los 6 s (`FichaMantenimiento.AUSENTE_ESPERA_MS`) `mantAusentesRevisar` lee
  `partes/mantenimiento` de cada personaje que no maneja (`bnManejo`) y decide con `FichaMantenimiento.cubrir`: al día = su jugador está; atrasado =
  `mantenimientoPersonaje(id, numero, {porGM})` (js/11: la misma transacción `reclamar`, nunca dos veces; el reporte sale «Turno N · ⟳ lo pasó el GM»),
  todos a la vez; 💤 inactivo = solo `reclamar` (queda al día sin aplicar). Los que cubrió quedan en `mantAusentes`; con el orden de turnos,
  `inicioTurnoPendiente` (js/04) les programa `mantAusenteInicioTurno(momId)`: si a los 6 s el «▶ Empieza tu turno» sigue esperando, lo aplica el GM
  (`inicioTurnoAplicar(…, true)`). Sin reglas nuevas (el GM ya escribe fichas y sus partes). Dudas: P390. Probado con clics en «Prueba · General»
  (sin el orden de turnos ni el inactivo: `docs/pruebas-en-el-mapa.md`).

- **☥ Volver a la vida adentro de una zona = entrar; 🛡 un invulnerable en una zona mala no tira nada** (2026-11-29, dueño, P401; cambia P388 1):
  `js/142-volver-en-zona.js` mira cada 500 ms quién está fuera de combate (`tokenFueraDeCombate`) y, al que pasa de caído a vivo
  (`ZonaDetalle.volvieron`; al cargar no cuenta), la pantalla que lo resuelve (`zonaResuelvoYo`) le corre `zonaRevisarToken(t, false, false, false,
  null)` (sin casilla de salida = entrar desde afuera), cuando no hay animación de resurrección (`resuFxOcupado`) ni aviso al centro hace 1,5 s
  (tope 30 s). En js/08, `zonaInvulnerableFrena(el, t)` (desde `zonaEncolar` y `zonaDueloAfectados` de js/112): si es Invulnerable / Titilando
  (`Combatiente.titila`) y la zona solo hace cosas malas (`ZonaDetalle.soloNegativa`, con `zonaPolaridadEstado`), no encola nada: `inmuneCartel`
  «INVULNERABLE» y la línea `ZonaDetalle.invulnerableTxt` en la Mesa (una vez cada 8 s por zona y token; no anota `zonaResueltos`). Lo bueno sigue
  como siempre. Probado con clics en «Prueba · General».
- **🌀 «¿Cuenta como escapado?»** (2026-11-29, cola; P418; `js/143-escapados.js` + `comun/escapados.js`): cuando un creep sale del mapa por un portal
  durante un combate (hoy solo el Town portal: `townPortalEscapo`, js/84, desde `townPortalRevisar`; **cualquier otro «blink out» que saque un token de
  creep tiene que llamar a `Escapados.anotarFS`**), queda pendiente en `gm/escapados` y la pantalla del GM (escucha ese documento) muestra
  `AvisoCombate.cartel('escapo:<creep>')` con Sí / No (transacción: contesta la primera pantalla; las otras cierran el cartel). En combate =
  `Escapados.enCombate(modoMapa, iniciativa)` (modo Combate u orden de turnos iniciado); en narrativo, nada. Si no se contestó, sale al abrir el mapa,
  y lo que siga pendiente lo pregunta 🏁 Finalizar combate antes del reporte (`CombateFin.creepsEnMapa` → `Escapados.resolverPendientes`, que cierra el
  cartel del mapa con `escapadoCartelCerrar`). Ctrl+Z de la entrada al portal lo saca (`Escapados.quitarFS`).

- **😈 Lo que le pasa a quien atacó por pegarle a un escondido, al final del turno y explicado** (2026-11-29, dueño; P420; js/130, js/53, js/08, js/16):
  mientras se aplica lo de un duelo oculto (`talNeutro`), el aviso a quien atacó lleva `datos.finTurno` (`NoVisto.finTurnoMarca`: el `paso` del turno en
  curso, o `sinOrden`) y el texto de `NoVisto.ocultoExplica` («Había alguien oculto y tu ataque lo alcanzó: esa tirada se hizo a escondidas. En el daño
  salió un 1: el diablito…»). Lo llevan: el diablito (`talBotella`: `datos.explica`; `diablitoMomento` lo muestra en el paso «🙈 Había alguien oculto»,
  con «Aplicar», así que la quemadura también espera), el Espejito y el Orbe salvaje con 1 (`danoDirectoAvisar` con `o.ocultoFin = {que, …}`: el daño ya
  entró, espera el aviso) y el Relicario y la Cruz de plata (`ocultoFinAvisar(t, o)`: un momento `oculto-fin` con `aviso`, y la línea neutra de la Mesa en
  `mesaFin`). En la pantalla a la que va, `momentoRecibido` (js/16) lo pasa primero por `ocultoFinRetener` (lo guarda en `ocultoFinPend` y lo saca de la
  Crónica) y un reloj de 1 s (`ocultoFinRevisar`) lo suelta con `NoVisto.finTurnoListo` (cambió el turno y no hay duelo ni aviso abierto; sin orden, a
  los 3 s de estar libre): vuelve a entrar por `momentoRecibido` como siempre (de a uno). Al soltarlo lo anota en `localStorage` (`ocultoFinVisto:…`); al
  recargar, `ocultoFinRecuperable` trae los que no salieron. Probado con clics en «Prueba · General» (el diablito de J1 contra un creep en Sigilo); lo
  demás, en `docs/pruebas-en-el-mapa.md`.

- **🎲 La fuerza de una trampa mágica: la tira quien la puso** (2026-11-29, cola «🌀 Ajustes del Portal cósmico», P422; js/19): si la salvación trae
  `tira` (comun/CLAUDE.md), el primer paso del momento es `dif` («La fuerza de la trampa»), de la trampa como el daño (`trampaFaseDeLaTrampa`): la pantalla
  de quien la puso (el GM por un creep, o «tirá por» quien no está, con el respaldo de 6 s) tira su Ef.Esp con `Combatiente.tirarStat`, o ✋ a mano;
  `trampaDifDeTirada` (pura) = max(min, tirada + mas); queda en `salva.dif` y `difHecha`, y sigue `salva` (la víctima). Va antes de `salva` en los dos
  órdenes (con el daño primero: daño → dif → salva). La Descarga que salta no vuelve a tirar. El Portal cósmico: rango 5.
- **🟦 Las casillas que se pueden elegir, a la vista** (2026-11-29, dueño: «debería aplicar a la gran mayoría, si no todas, los efectos que tienen un área
  donde pueden ser ejecutados»; `js/144-casillas-validas.js`): `elegirDestino(cb, texto, libre, alCancelar, marca)` (js/02) con `marca` = {desde, rango,
  minimo, conDesde, libre: 'token'|'solido', quien, ver (token: solo lo que ve), ok, lista, fuertes, color} → `casillasMarcar` / `casillasValidas`
  (`casillasEnRango` y `casillasBorde`, puras): un tinte suave en cada casilla y el contorno de todas juntas (`casillasPintar`, respira despacio; quieto
  con «reducir movimiento»), dibujado desde js/05 (`casillasMarcaDibujar`); se apaga sola al elegir o cancelar (atada a esa elección). Los tokens que esta
  pantalla no ve no se descuentan. El Salto y el Liviano siguen con `saltoCasillas` pero se pintan con `casillasPintar`. La usan: el Portal (js/19), las
  áreas de duelo (js/13, `areaCentroMarca`: `centroAlcance` o el alcance; sin alcance propio, el Rango de quien la usa, que ahora también pregunta «¿Lanzar
  igual?»), las nubes y zonas con Rango/vista (`zonaDondeCaeMarca`), las trampas (`elegirCasillaTrampa`, js/79, `trampaMarcaDe`: Rango y vista), Invocar
  portal, el blink/Parpadeo, la Varita del portal, el Glifo, la invocación, el chorro de lava (js/13), el Acelerador (js/40), el Estandarte (js/73), el
  Meteoro (js/74), el Cebo (js/80), el Town portal (js/84), el Remolino (js/43) y el dodge roll de Reflejos (js/23). **Un efecto nuevo que pida una
  casilla le pasa su `marca`.** Lo que no marca: P422 6. Probado con clics (cola191).

- **👂👀 Los dos avisos de la espalda** (2026-11-30, cola, dueño: «a alguien en sigilo no se lo escucha llegar»; P427 1, P429; js/49): a
  **`ESPALDA_RADIO` = 2** casillas (constante propia: `OIDO_RADIO` = 3 de js/02 sigue para la niebla y lo que se oye). Cada 700 ms `vueltaRevisar`
  anota quién estaba a la vista de cada bando (`vueltaALaVista`, con `vueltaRivalPresente(id, r, bando)` = no oculto, no bajo tierra, en juego y no
  `escondidoParaBando(r, bando)`: Sigilo, invisible, nube; delatado o revelado cuenta como a la vista). Un rival que entra a la cuña ciega
  (`vueltaOidos`) se clasifica con **`NoVisto.espaldaAviso({nuevoEnMapa, estabaALaVista, seMovio, pasosSilenciosos})`**: `'pasos'` (caminó a la
  vista) → «👂 Pasos a tu espalda»; `'aparecio'` (no estaba a la vista —salió del Sigilo, se delató, lo descubrieron, el GM lo mostró— o recién llega
  al mapa) → «👀 Alguien apareció a tus espaldas» con «↻ Darse vuelta» / «Seguir así»; `''` → nada y no se anota (en Sigilo ni entra: no está a la
  vista). `vueltaOfrecer(id, rid, aviso)`: los textos, el flanqueado y la Crónica de cada uno. Probado con clics en «Prueba · General».
- **🥷 «👁 ¡Revelado!»: la sombra que se deshace** (2026-11-30, dueño, la B; P429; `js/145-revelado-fx.js` + `comun/fx-revelado.js`): cuando un token
  pasa a verse en ESTA pantalla porque dejó de estar escondido para ella. Cada 250 ms `reveladoAnotar` guarda cuándo se lo vio escondido por última vez
  (`reveladoEscondidoParaMi`: oculto por el GM para un jugador, `ocultoPorSigiloParaMi`, `tapadoPorNiebla`; no la niebla de guerra ni bajo tierra);
  `calcularDisposicion` (js/05) le pasa los ids que dibuja a `reveladoFxRevisar`, que con `FxRevelado.revelados` toma los nuevos que estaban
  escondidos hace ≤ 1,5 s (salvo `reveladoPorOjo`). `reveladoFxEmpezar`: el token aparece en 0,5 s (`reveladoFxAlfa`, en el dibujo de cada token), el
  humo gris violáceo se abre y se va en 0,9 s (`reveladoFxDibujar`, después de los efectos del gancho) y el cartel «👁 ¡Revelado!» con
  `ganchoEvaEmpezar({color: 'revelado'})` (js/96, `GANCHO_EVA_COLOR.revelado`; **local**, no se publica, no espera al duelo). Con «reducir
  movimiento», solo el cartel. Nada por cuadro sin animación. Probado con clics (video en la pantalla del GM; J1 y J2, que ya lo veían, nada).

- **⚔ ¡Empieza la batalla!: la tirada de iniciativa de todos y los empates** (2026-12-01, dueño, P434; `js/146-arranque-combate.js`): `modoPasarA('combate')`
  (js/04) → `arranqueEmpezar`: `iniciativa.arranque = {fase: 'gm'|'jugadores'|'ordenado', tiraron: {id: true}, ppt: {…}, empates: [renglones]}` y los
  números en 0 (`iniciativaLeer`/`iniciativaDatos` lo conservan; los jugadores escriben `tiraron` y la mezcla de `guardarIniciativa` junta). El cartel
  (`arranqueCartel`, desde `escucharModo` al pasar a combate en vivo) y la ventana `#arr-ventana` (`arranqueRender`, al final de `renderIniciativa`).
  `iniciativaTirar` (js/04): un jugador, también sus invocaciones (`invocacionIniciativa`) durante el arranque; no tira en la fase del GM; el GM, al
  tirar, pasa a 'jugadores'. Tiraron todos → la pantalla del GM llama `iniciativaOrdenar` (js/86), que siempre pasa por `arranqueDesempatar`
  (`OrdenTurnos.desempatar` con `arranqueBase`: la Iniciativa base) y le suma a `iniciativaAvisarPuestos` los renglones del empate de cada jugador.
  Piedra, papel o tijera: `arranquePptRevisar` (cada 2,5 s) lo crea en la pantalla del primero del par (`PPT.docNuevo`) y la del GM, al terminar,
  pone primero al ganador.

- **🙈 Un escondido en la zona «por duelo» de un creep va por el cartel** (2026-12-04, cola, prueba 14 de P342): `zonaDueloEscondido(el, t)` (js/112:
  un personaje o invocación escondido —`zonaOcultaDe`— en una zona que no puso un jugador) lo saca de la tanda del duelo (`zonaDueloAfectados`) y
  `zonaEsDueloPara(el, t)` (js/08: `zonaEncolar`, el movimiento, la cola del inicio de turno, `zonaInmediataRevisar`) lo manda al cartel de siempre, en su
  pantalla, marcado como lo oculto (P342 c). Antes el cuadro del duelo lo veía y lo tiraba el GM. **El contexto de lo oculto espera a lo de adentro**
  (js/130): lo que arranca dentro del contexto del mismo escondido y sigue solo (el cartel de la zona siguiente, que espera su clic) se anota
  (`hijos`) y `areaOcultaConCtx` no suelta la marca hasta que termina.

- **🏷 Nombre y descripción de una forma** (2026-12-04, dueño): en el ⚙ de una forma común (no trampas, zonas, fuego, portales, armas, colisiones,
  aceleradores ni nieblas: `formaConNombre`, js/07), los campos `formaNombre` (≤40) y `formaDetalle` (≤600). Se ven en el cartel de arriba al
  seleccionarla (js/10), en el globo al pasar el mouse sin token encima (`formaConNombreEn`, js/30: respeta `puedeVerElemento` y la niebla) y en
  «Ver detalle» de la casilla (`HexInfo.describir`). Sin las reglas nuevas, se guarda lo demás y avisa (`FORMA_NOMBRE_SIN_REGLAS`); Ctrl+V los copia.

- **🪟 Los carteles de las zonas y el cuadro del duelo** (2026-12-04, cola): el cartel de una zona (#zona-banner) espera mientras haya un cuadro del duelo
  abierto en esa pantalla (`zonaCuadroOcupado`, js/08; el resto de los carteles sigue por encima del cuadro, a propósito), y una zona cuya única tirada
  es el daño con dados, sin resistir (el Muro de fuego), va derecho al cuadro sin el «le toca a X» (`zonaDirectoAlCuadro`).

- **🧪 La explosión ácida de la abeja** (2026-12-08, dueño: «que el token se empiece a hinchar… como un blob, primero unas grietas… líquido verde
  flúo, y ahí explota en un charco de ácido»; `js/158-acido-fx.js`): toda invocación con `explota.modo === 'vida'`. Al morir, el vigilante de js/54
  publica el momento `acido-fx` (`acidoFxPublicar`: {de, col, fila, color, letra}; sin tarjeta, js/16 → `acidoFxRecibido`) y espera `acidoEstallaMs()`
  (1,8 s; 0,3 con «reducir movimiento») antes de sacar el token y lanzar el duelo de la explosión; el «💥 Explota» de los turnos agotados, igual. Cada
  pantalla la arranca una sola vez por token (la publican el GM y el dueño a la vez). Mientras dura, `acidoFxAlfa(id)` esconde el token de verdad (js/05)
  y lo reemplaza el blob: se hincha y se redondea (con su color y su letra), se agrieta con luz verde flúo que chorrea, estalla (fogonazo y gotas) y
  queda el charco burbujeando ~5 s (`acidoFxDibujar(z, 'piso')` debajo de los tokens, `'aire'` encima). No escribe nada más en Firebase.
- **⚔ Las animaciones del ataque común** (2026-12-09, dueño: «después de cada resultado de los pasos del ataque, en los tokens aparezca un mensajito o
  algún tipo de animación»; `js/159-ataque-fx.js` + lo puro en `comun/fx-ataque.js`): solo ataques con arma cuerpo a cuerpo (no habilidades, ni
  disparos, ni el parry a distancia: `FxAtaque.esComun`). Un reloj de 250 ms mira `Duelo.lista()` y, con `FxAtaque.pasos(d, vistos)`, dispara cada
  paso una sola vez (los duelos que ya estaban al abrir el mapa no se animan) y después de que los dados 3D quedan quietos (`ataqueTrasDados`):
  **contacto ganado** = la espada sale del atacante y hace un swing con chispas y sacudida del defensor (`pego`); **esquivó** = el swing pasa de largo,
  el defensor se bambolea de costado y «¡ESQUIVÓ!» (`esquivo`); **parry ganado** = dos espadas (o espada contra escudo, `d.defensa.escudo`) que chocan
  y «¡PARRY!»; **bloqueo ganado** = el mismo choque y «¡BLOQUEADO!»; **al aplicar el daño** (`d.dano.aplicado`, pegó o mitad) = el tajo rojo y blanco
  sobre el defensor; el número rojo de js/156 sale `ATAQUE_FX_DEMORA_NUM` ms después (`resDano`). El movimiento del token: `ataqueFxPosToken` (gancho en
  `calcularDisposicion`, js/05); el dibujo: `ataqueFxDibujar` (js/05, antes de `resDibujar`). Solo si esta pantalla ve al defensor (`dcVisible`); sin el
  atacante a la vista, no hay espada. Con «reducir movimiento», solo los carteles. Local: no escribe nada en Firebase. Probado con clics en «Prueba ·
  General» (los cuatro casos, con video).
  **💀 La ✕ de «caído» espera al tajo** (mismo día, dueño): la vida en 0 llega antes que el «daño aplicado» del duelo; `ataqueCaidaEspera(id)` (js/159)
  hace que js/05 lo dibuje en pie mientras el daño de un ataque común contra él está tirado y el tajo no salió (y la primera mitad del tajo), 2 s como mucho.
  **💤 «¡INCONSCIENTE!»** (mismo día, dueño): `ataqueVigilarCaidas` (js/159, cada 250 ms) pone ese cartel debajo de cualquier token que esta pantalla ve
  y pasa a caído (`tokenFueraDeCombate`), por cualquier causa; si el tajo no salió, espera a la ✕. Los que ya estaban caídos al abrir el mapa, no.
- **🐝 La pasiva Zumbido** (2026-12-09, dueño, el Avispón del bestiario; `js/160-zumbido.js`): quien la tiene (`zumbido` en la tarjeta pública del creep,
  `CreepCalculo`, o en el resumen del personaje, `FichaResumen`; el GM mira también la ficha privada) «zumba». En combate, la pantalla que maneja cada
  token (`zumbManejo`, como js/134) anota cada 700 ms qué rivales que zumban tiene pegados (`zumbPegadosA`: a 1 casilla, en pie, no bajo tierra); uno
  nuevo encola (`zumbCola`) un `contiendaDuelo`: la Destreza del que zumba (`tira: {stat: 'des'}`, la tira quien lo maneja; antes, 10 fijo) contra su `rescc`, `empatePierde` (el empate lo resiste). Si no la resiste,
  `zumbGuardar` le pone (o le suma un stack a) UN estado «Zumbido» (−2 PdG por stack, `permanente`, `hasta` = ZUMB_HASTA, `zumbidoDe` = los tokens a los
  que no resistió; la ficha publica `zumbidoDe`); `zumbLimpiar` le saca los que ya no están pegados o no zumban, y sin ninguno borra el estado. Antes de
  escribir vuelve a mirar los pegados de ahora; reserva por pestaña (`zumbReservar`). Ícono 🐝 (js/88). Inmunidades: `Combatiente.inmunidad`. Si el
  duelo no se abre, una línea en la Mesa para hacerlo a mano. Probado con clics en «Prueba · General» (GM y J1: uno, dos, se va uno, se van los dos).
- **💀 Cuando tu personaje cae** (2026-12-04, dueño; `js/148-caida-fx.js`): solo en la pantalla del jugador dueño. `actualizarMuerteMapa` (js/13), cuando
  la pantalla roja recién aparece, llama a `caidaEntrada` (fogonazo, el contador grande que se asienta arriba, la cámara viaja al token; no al abrir el
  mapa). `resuFxEmpezar` (js/125) suma antes de la animación lo que devuelve `caidaSalvado(t, forma)`: la muerte de mentira (si la roja no estaba) y
  «…pero no te moriste: tenés …» con el ícono y el color de la forma (`CAIDA_FORMAS`), y la cámara al token. El «Zafaste de morir» del Pacto (tipo
  `fenix`) espera en `resuFxAvisoEspera`. Con «reducir movimiento», nada.
  **El cartel «TE RE KBIÓ» también en el mapa** (2026-12-04, dueño): `caidaKbio(alAceptar)` (el de la ficha, con «Aceptar»; Enter/Esc; solo a los 25 s).
  **Sin botón** (2026-12-04, dueño): dura `CAIDA_KBIO_MS` (4 s) con una barrita que se vacía y sigue solo; el duelo abierto baja a la tira en el acto
  (`Duelo.bajarALaTira(id, true)`). «…pero te salvaste» conserva su «Aceptar».

- **💨 Que ninguna zona desaparezca de golpe** (2026-12-05, dueño: «lo dejo a tu criterio… los gases ya están resueltos… los líquidos, como que los
  absorbe el suelo… el hielo se convierte en agua»; `js/149-zonas-se-van.js`): cada pantalla guarda una copia de la zona al borrarse o al perder casillas
  (`zonaSeFue(previo, nuevo)`, llamada desde el escucha de los elementos de js/07) y dibuja su salida desde js/05 (`zonasSeVanDibujar`, debajo de las
  nubes que se van). `zonaSeVaTipo`: 💧 agua (el suelo la absorbe: se encoge hacia el centro y deja una mancha húmeda que se seca) · ♨ vapor (agua que
  se secó bajo fuego: se va rápido y sube vapor blanco) · 🛢 aceite (más lento, con el brillo tornasolado, y una mancha oscura) · 🔥 fuego y napalm (las
  llamas bajan y se achican; quedan brasas, humo gris y una mancha chamuscada) · 🌋 lava (se enfría en piedra oscura con grietas naranjas que se apagan,
  y la piedra se desvanece) · común (se apaga desde la orilla hacia el centro, con un anillo claro). Sin salida propia: las nubes (ya la tenían, js/91),
  el hielo (se vuelve charco, js/50), la niebla, colisiones, aceleradores, portales, formas con imagen y trampas que no son zona. Solo anima las casillas
  que quedaron al descubierto (`zonaSeVaDescubiertas`: un charco que se rehace con menos casillas o que se junta con otro no se "seca" entero) y una
  zona nueva sobre otra igual que está o se fue hace < 3 s no vuelve a aparecer (`zonaApareceHeredada`, llamada desde `zonaApareceK` de js/50). Respeta
  `puedeVerElemento` y la niebla. Probado con clics en «Prueba · General» (las seis lado a lado y el agua bajo fuego).
  **🧱🪤🌀🚩 Lo demás, tampoco de golpe** (2026-12-05, dueño: «programá todo a tu criterio»; mismo archivo): `elemSeFue` (desde `zonaSeFue`) guarda un
  fantasma de las formas (`forma`; sólidas `muro`, con imagen también; el Acelerador), las trampas, los portales (y el Town portal) y la Colisión. js/05 suma
  los fantasmas a `listaElementos` (`elemSeVanLista`, ids «~sv…») y los envuelve con `elemSeVaEmpezar` / `elemSeVaTerminar`, así se dibujan con el mismo
  código de siempre: ⬡ la forma se desarma de a casillas (cada una se achica a su tiempo, `zsvEscalaCelda`), 🧱 la sólida además levanta polvo y suelta
  piedritas, 🪤 la trampa se cierra girando hacia su centro con chispitas (doradas; rojas si estaba disparada), 🌀 el portal implota girando y termina
  en un destello (azul el Town portal). La Colisión (se dibuja toda junta) va en `colisionesSeVanDibujar`, también cuando el GM le borra casillas.
  **Las auras que se terminan** (`auraSeVaRevisar(tipo, vistos, dibujar, crece)`): el estandarte y el tótem (`estandarteDibujarUno`, js/73) y el Escudo
  elemental (`escudoDibujarUno`, js/106) pasan los que dibujaron en el cuadro; el que estaba y ya no (lo sacaron, se rompió, se le fue el estado) sigue
  ~1 s apagándose y abriéndose. No si el token dejó de verse ni al cambiar de mapa. Probado en «Prueba · General» (en la pantalla del GM, sin escribir
  en la partida: los elementos y las auras de prueba eran locales).
- **🌫 La niebla de guerra se abre y se cierra suave** (2026-12-05, dueño: «hacelo y mostrame un videito»; `js/150-niebla-suave.js`): `pintarNiebla`
  (js/05) llama a `nieblaSuaveRevisar()`, que compara lo descubierto (`nieblaDescubierta`) con el cuadro anterior: la casilla que se destapa (el pincel
  🌫 del GM, lo que destapan los tokens al caminar) se aclara en ~0,9 s y la que se tapa (el pincel en Tapar, «Reiniciar (tapar todo)») pasa del gris al
  negro, cada una con un desfase propio (`nieblaSuaveK`, hasta 0,35 s). Lo que se está tapando sigue siendo un agujero de la negra mientras dura. No
  anima la primera foto del mapa (`nieblaSuaveBase`, desde `escucharNiebla` de js/03) ni al cambiar de mapa, ni con «Menos animaciones». Solo dibujo.
  Cae sin volver: sale después del fogonazo y al aceptar viaja la cámara. Vuelve: `caidaSalvado` devuelve -1 y la animación del token queda en pausa
  (`t0 = Infinity`) hasta el «Aceptar»; ahí «…pero te salvaste» + el nombre (Ankh de Reencarnación, El Pacto, Llama de Fénix, Revive) y
  `resuFxSoltar(a, ms)` la arranca. Los avisos esperan hasta 40 s (`resuFxAvisoEspera`, js/123).
  **«…pero te salvaste» con su propio «Aceptar»** (2026-12-04, dueño): recién al aceptarlo la cámara viaja y se acerca (`caidaCamara`: zoom ×1,6,
  mínimo 1,75) y arranca la animación del token; también al caer sin volver, la cámara se acerca.

## Pendiente (más adelante)

Alcance y movimiento; niebla; tiradas desde el token.

**Colisión token-contra-token de Formas** (decidido 2026-09-18: "Todos
los PJ aliados, creeps enemigos por default" — ver
`docs/preguntas-abiertas.md` P40): falta sumar un campo `bando` al creep
(`enemigo` default | `aliado` | `neutral`, editable por el GM en
gm-tools.html) y, en mapa.html, el chequeo simétrico al de
`elementoSolidoEn` pero entre tokens (un PJ colisiona con un creep salvo
que sea `aliado`; un creep colisiona con todo lo que no sea de su mismo
bando; `neutral` colisiona con cualquiera, incluso otro neutral) más la
regla aparte de que, en modo combate, ningún personaje comparte
hexágono con otro sin importar bando. Todavía no está construido.

**Hecho en parte (2026-10-12, dueño: «los tokens de otros personajes sí obstaculizan el paso»; «solo los rivales», «solo en modo combate»)**:
sin campo `bando` todavía (rival = `dueloEsRival`: personajes contra creeps). En combate, `celdasQueTapan(id)` (js/06) da las casillas de los
rivales que esta pantalla ve (los ocultos o en sigilo que no se ven, no); `extenderRuta` se choca con ellas y `rutaRodeo(desde, hasta, tapan)`
las rodea como a un Sólido. Por un aliado se pasa, pero `rutaSoltada` no deja terminar encima de ningún token a la vista: recorta el final
(«No podés terminar en la casilla de X: quedás antes»). Con 🦶 Mover libre y en narrativo, nada de esto. Probado en el mapa.
**Por encima de un caído se pasa** (N19, dueño, 2026-12-23): `tokenFueraDeCombate` no tapa en `celdasQueTapan`, ni en el Dash (`dashCamino`: no le pega ni
lo cuenta; `queda` = la casilla libre a la que vuelve si el rival de atrás lo para), ni en Tomar carrera (js/55). Terminar encima, nunca.

## Dependencias con otras carpetas

- `../firebase/firestore.rules` — reglas de `tokens` y `tiradas`.
- `../comun/sesion.js` — cuenta y partida (`?partida=<id>`); sin sesión o
  sin ser miembro vuelve al inicio (`../index.html`). El botón ⌂ vuelve a
  la partida.
- `../comun/mesa.js` y `../comun/tiradas.js` — la Mesa y las fórmulas de
  dados, compartidas con la ficha y gm-tools (el mapa define
  `MESA_DESDE = 'mapa'` y `mesaQuien()`, y tiene su propio HTML de Mesa).

- **❤ El ◎ del token guarda el personaje entero** (2026-11-28, cola: «la barra de vida del token no coincidía con la de la ficha», con Larry en el
  clon): `hudEstadoCambiar` (js/10: sacar un estado, ± turnos, la Vida extra o un escudo a mano, la Armadura rota; lo usan también la Polilla, las
  trampas, el sigilo que se va al atacar, Revelar, la Anulación, los anillos y el Estado del grupo) ya no escribe la parte `efectos`/`invocaciones` y
  `resumen.estados` en su propia transacción: para un personaje o una invocación pasa por `editarPersonajeMapa` (js/11, como «+ Estado»), así el
  resumen se recalcula entero (antes, sacar un estado de +10 de vida máxima dejaba la ficha en 47/25 y el token en 47/35). Una invocación que pierde un
  estado de Con o Vida máx. recalcula su máximo (`InvCalculo.actualizarHpMaxPorCon`). Los creeps, igual que antes (`modificarCreep`). El número del
  círculo rojo es vida + `Combatiente.vidaExtraDe` del resumen (sin los escudos solo físicos o especiales; ver comun/CLAUDE.md). Duda: P386.
- **Vida desde el círculo rojo del HUD** (2026-09-19): el clic abre un mini
  menú (`hudHpHtml`) con dos modos que se cambian ahí mismo: **1 · Recibe
  daño** (por defecto: se escribe el daño del golpe, se le resta la Defensa,
  con Invulnerable y Escudo mágico — `resolverGolpe`, `danioCreep`,
  `danioPj`) y **2 · HP directo** (el de siempre: valor, +5, −3). Explica lo
  que va a pasar y muestra una vista previa en vivo. Para un PJ la Defensa
  sale de `resumen.def` que publica la ficha (`fichaResumen`; una ficha que
  no se guardó desde entonces no la tiene y avisa); para un creep, del
  creep privado (solo GM, `creepDefensaMapa`). Las invocaciones siguen con
  el campo simple.

- **Alertas rojas y sin No2** (2026-09-19; reemplaza a la primera versión): ya no hay No2 negativos. Mover o girar sin No2 suficientes se bloquea con un aviso (para eso está 🦶 Mover libre); en la ficha, atacar, usar una habilidad, consumir o entrar en sigilo sin No2 abren un pop-up con Cancelar o "Realizar de cualquier modo" (`avisarSinNitros`), que gasta los No2 que haya (hasta 0) y deja una línea roja en la Mesa (`desde: 'alerta-roja'`, `gastoNitrosForzado`). Además, si un personaje **en sigilo** entra en
  🦶 Mover libre, o se pasa de sus No2 al moverse o girar, se publica una línea
  roja en la Mesa (`desde: 'sigilo-alerta'`, `sigiloAlertaRoja`; se dibuja en
  `comun/mesa.js` sin el destello del ojo) — "⚠ X (en sigilo) entró en Mover
  libre". Solo avisa, no impide nada; sirve para que la mesa vea las reglas que
  se salen de lo normal. Las acciones de la ficha (atacar, habilidades) ya se
  frenan solas sin No2, así que no hacen falta.

- **Detección inmediata al caminar** (2026-09-19, escenario 2, P85): quien camina (sin estar en sigilo) y en algún casillero de su ruta deja a un rival en sigilo dentro de su **cono** (`percepcionEvaluarRuta`): el movimiento **se corta ahí**, el oculto **pierde el sigilo solo** (`sigiloRevisar`, lo hace su dueño o el GM) y su token aparece para todos. **Sin tirada** (se ve de manera directa). La zona de alerta no interrumpe a quien camina. Igual para personajes y creeps. (Se sacó el cartel de tirada de percepción de la primera versión.)

- **Movimiento y zona de alerta** (2026-09-19, escenario 1: se mueve el oculto):
  entrar en la zona de alerta (roja) da **una tirada de detección por paso**,
  anunciada en **rojo** en la Mesa, anónima: "Hace falta una tirada de percepción" (`sigiloEvaluarRuta` cuenta los pasos,
  `sigiloPublicarAvisos` la publica). **No se interrumpe** el movimiento: el
  oculto ve las zonas y decide cuándo entrar, y cada paso es consciente. Solo el
  cono (azul) corta. Falta el escenario 2 (se mueve el que ve al oculto: hoy
  solo cuenta el cono).

- **👓 Ver conos** (2026-09-19): botón cuadrado en el grupo flotante `#flotantes-mapa`
  (junto al zoom, antes del 👁 y del switch de modo) que prende y apaga el dibujo de
  los **conos de detección (azul) y zonas de alerta (naranja)** de **todos** los
  tokens que se ven (`verZonas`, en `dibujar`; se recuerda por navegador en
  `localStorage` `mapa-ver-zonas`). Colores más opacos que los de sigilo para que se
  vean bien. Un token oculto, en sigilo que no ves o muerto no muestra sus zonas
  (no delata nada).

- **👓 Lentes con menú** (2026-09-19; reemplaza al botón simple): el 👓 abre hacia
  abajo un menú (`#lentes-menu`) con **Modo lentes: sí/no** y, cuando está prendido,
  un filtro **Todos / Aliados / Rivales / NPC** (`lentesCategoria`: personajes,
  creeps vinculados, tokens grises) o una lista de **tokens para marcar** y ver solo
  sus zonas (la selección manda sobre el filtro; "quitar selección" la limpia).  Apagado, el mapa funciona como siempre. Se recuerdan por navegador el modo
  (`mapa-ver-zonas`) y el filtro (`mapa-lentes-filtro`).
  **Actualización 2026-09-19:** el menú quedó solo con **Modo lentes** y el filtro
  (Todos / Aliados / Rivales / NPC); ya no tiene lista de tokens. Para ver solo un
  token se lo **selecciona en el mapa** (`seleccion`): con un token seleccionado se
  muestran solo sus zonas; al soltar la selección vuelve al filtro.
  **Atajo `Ctrl+L`** (2026-09-19): prende y apaga el modo lentes (`alternarLentes`);
  la `L` sola sigue siendo el Lápiz. Está en la lista de atajos del mapa.
  **Actualización 2026-09-22 — se sacó el filtro Todos/Aliados/Rivales/NPC:**
  "👁 Ver todas las zonas" ya no es configurable por categoría — ahora siempre
  muestra solo las de **riesgo** (nunca las de tus propios aliados): para un
  jugador, las de los creeps; para el GM, las de los personajes de los
  jugadores (`lentesMuestra`, ver más abajo). Seleccionar un token puntual
  sigue funcionando para cualquiera (aliado, rival o NPC), sin este límite.

- **Lápiz por casilleros numerado** (2026-09-20): cada casillero de una
  trayectoria del lápiz lleva su número (1, 2, 3…) en un círculo del color del
  trazo, para contar recorridos (`dibujarRutaHex`).
- **Arreglo del ping** (2026-09-20): con la hora de la compu atrasada respecto del
  servidor, la confirmación del servidor dejaba la hora del ping en el futuro, el
  radio de la animación daba negativo y `ctx.arc` fallaba, cortando el dibujo (el ping
  aparecía recién con el siguiente, "en eco"). Ahora el ping se anota una sola vez
  con la hora local, ignora el 'modified' y la edad nunca es negativa
  (`escucharPings`).

- **Trampas ocultas** (2026-09-20, P78–P84): un elemento de Terreno y Formas con
  la casilla **"Trampa (oculta a los rivales)"** (nombre y "qué hace") — al crearlo
  (panel de la herramienta) o desde el ⚙ de uno ya creado. Campos del elemento:
  `trampa`, `trampaNombre`, `trampaDetalle`, `disparada`. La ven solo su dueño y el
  GM hasta que se dispara (`puedeVerElemento`); armada se dibuja ámbar con ⚠,
  disparada roja con ✖ para todos. **Quién la dispara** (`trampaDispara`): los
  creeps si la puso un jugador, los personajes si la puso el GM; los aliados nunca.
  Al soltar una ruta (`trampasEvaluarRuta`), si algún casillero pisa la trampa el
  movimiento se corta ahí, se marca `disparada: true` (las reglas dejan que
  cualquier miembro cambie solo ese campo) y sale una línea roja en la Mesa:
  "⚠ Trampa de *dueño*: *nombre* — *token* la activó — *qué hace*". Los efectos se
  resuelven a mano. **Percepción aumentada** (pasiva de `comun/pasivas.js`,
  `resumen.percepcionAumentada`): además, al quedar justo **al lado** de una trampa
  (una vez por trampa) el movimiento se interrumpe y aparece "corresponde una tirada
  de percepción" (aviso propio + línea roja anónima en la Mesa). Tirada:
  🔎 **Tirar percepción** en la Botonera (`tirarPercepcion`: Destreza, con un dado más
  alto por escalón si tiene la pasiva). Pendiente: tiradas para detectar/desarmar y
  límites para crearlas.

- **Trampas: fuego amigo y recurrentes** (2026-09-20): la trampa lleva `fuegoAmigo`
  (casilla "Fuego amigo: SÍ/NO" al crearla y en el ⚙): con SÍ la disparan también
  los aliados y su dueño (`trampaDispara`). **💾 Guardar como recurrente** deja la
  trampa (nombre, qué hace, fuego amigo, forma, tamaño, color y transparencia)
  en la lista "Trampas guardadas" del panel; tocar su nombre la carga para
  colocarla, ✕ la borra. Se guardan **por navegador** (`localStorage`
  `mapa-trampas-guardadas`), no en la nube.
  **Catálogo de trampas** (2026-09-20): cada trampa guardada tiene 📤 para
  **proponerla** al catálogo (`Biblioteca.guardar`, tipo `trampas`, colección
  `propuestas_trampas`); el dueño del proyecto las audita desde la pestaña
  Propuestas y pasan a `biblioteca_trampas`. El botón **📚 Catálogo de trampas**
  del panel abre la lista oficial (con buscador y etiquetas) y carga la elegida
  para colocarla (`abrirCatalogoTrampas`, `cargarTrampaEnPanel`). Usa
  `comun/biblioteca.js`, que ahora también carga el mapa (con sus propios
  estilos de ventana).

- **Catálogo base de trampas y asistente** (2026-09-20, `comun/trampas-base.js`, `TRAMPAS_BASE`): 24 trampas
  inventadas (oso, foso, red, brea, dardos, mina, barril de pólvora, nube de veneno, runas, escarcha, portal…) con
  nivel 1–5, todas marcadas "(Trampa creada automáticamente: requiere auditar.)" en su descripción y con la etiqueta
  `auditar`. Aparecen en **📚 Catálogo de trampas** (opción `base` de `Biblioteca.abrir`, con filtros agrupados).
  Ahí mismo, **"+ Crear una trampa custom (paso a paso)"** abre `abrirAsistenteTrampa` (`wt`): 1 clase de trampa,
  2 qué hace (daño, estado, tirada para evitarla, extra), 3 forma y tamaño, 4 nombre y aspecto, 5 resumen editable
  → "Cargar para colocarla" o "💾 Guardar como recurrente".
  **Daño automático** (`trampaDano`, campo nuevo del elemento, tirada tipo `2d6`, ≤12 letras; hace falta publicar
  las reglas): al dispararse el mapa tira el daño (`trampaAplicarDano`), lo aplica con `danioPj`/`danioCreep` a quien
  la activó (restando su Defensa) y, si es de área, a los creeps de adentro cuando mueve el GM; a los demás se les
  avisa en la Mesa. Los estados y las tiradas para evitarla siguen a mano y el texto lo aclara.

- **Tokens automáticos y fin de combate en el mapa** (2026-09-20, solo GM, en `#caja-mantenimiento`): **📥 Importar tokens** (elige un grupo de creeps de GM Tools; crea sus tokens ocultos), **👥 Tokens de jugadores** (los personajes de la partida, visibles) — ambos en fila al centro de lo que se ve (`mapa-centro` en `localStorage`, `guardarVista`), en el mapa mostrado y salteando los que ya tienen token (`comun/tokens-auto.js`); **🏁 Finalizar combate** y **🎁 Botín** abren GM Tools en un iframe (`abrirModoGM`).

- **Tokens: botón 🎭 del borde izquierdo** (2026-09-21; **desde el 2026-11-22 es el 👥 «Personajes y tokens»**, ver arriba): la gestión de tokens salió de la cabecera (el "+ Token" quedó oculto, lo sigue usando el código; el (?) de la guía de colores quedó suelto en la cabecera) y de la barra lateral (ya no están "Importar tokens" ni "Tokens de jugadores"). Ahora hay un tercer botón junto a los dados y la caja de herramientas (`#toolkit-tokens`, `#tokens-menu`): **jugador** → abre directo la ventana de "Nuevo token"; **GM** → menú con "＋ Token nuevo", "👥 Traer tokens de jugadores" y "👹 Traer tokens de creeps" (submenú de grupos; los grupos vinculados a este mapa van marcados ★ y hay un botón para traerlos todos juntos). **Grupos ↔ mapas** (`campanas/<id>/gm/gruposMapas = {enlaces: [{grupo, mapaId}]}`, `TokensAuto.enlacesEscuchar/enlacesGuardar/vincular`): en el panel **🗺 Mapas** cada mapa muestra sus grupos vinculados (chips con ✕ y "＋ vincular grupo…"), y en GM Tools cada grupo tiene su selector "🗺 mapa"; ambos editan el mismo dato. Un grupo tiene a lo sumo un mapa; un mapa puede tener varios grupos. "Finalizar combate" y "Botín" siguen en la barra lateral.

- **Ventana del botín para los jugadores** (2026-09-21): cuando el GM confirma el fin del combate y aparece botín nuevo (`escucharBotinParaJugador`, solo jugadores; ignora el botín que ya estaba al entrar), se abre sola la ventana del botín de la ficha propia (`fichaPrincipalId`, mismo iframe de la Botonera con el mensaje `abrir-botin`): lista de equipos y trofeos para "Sumar a la mochila" o Comparar. En la barra lateral del GM, **🧰 Despojar** reemplaza al viejo "🎁 Botín".

- **Batalla terminada y botón 🎁 Despojos** (2026-09-21): el borde izquierdo tiene ahora **🎁** (arriba de 🎭 y 🎲, mismo formato, `#toolkit-botin`), para jugadores y GM, **apagado salvo con el botín publicado** (late cuando lo está). La ventana de la batalla (la del GM y la de los jugadores, en el iframe de la Botonera) ocupa **todo el centro** (`botonera.completa`). A los jugadores se les abre sola al llegar un combate nuevo (`escucharBotinParaJugador`, lee `combate/actual`; no reabre el que ya estaba al entrar) y se cierra sola cuando el GM despoja. Se sacó "🧰 Despojar" de la barra lateral (queda "🏁 Finalizar combate").

- **🗺 Mapas y Fondo en el borde izquierdo** (2026-09-21; reemplaza al botón de la cabecera y a los paneles de la barra lateral): un cuarto botón cuadrado del dock (`#toolkit-mapas`, arriba de 🎁, solo GM) abre un menú al costado (`#mapas-menu`, `renderMapasMenu`, `abrirMapasMenu`, mismo estilo que el de 🎭) con **+ Nuevo mapa**, la lista de mapas (Ver / Publicar / ✎ / ✕ y los grupos de creeps vinculados) y, abajo, **🖼 Fondo de este mapa** (cargar, quitar, ancho, arrastrar). Se cierra con el mismo botón o con Esc (no con un clic afuera, para poder acomodar el fondo con el menú abierto); el botón late cuando el GM mira un mapa distinto del publicado. Se sacaron el botón "🗺 Mapa ▾" y "🖼 Fondo" de la cabecera y las variables `panelMapas`/`panelFondo`. **Regla del dueño (2026-09-21): el espacio de la barra lateral donde está la Mesa no se usa para menús de otras funciones**; ahí solo quedan Mantenimiento y Finalizar combate (el panel "Editar token" todavía vive ahí: candidato a mudarse).
- **🖼 El fondo, adentro de la tarjeta del mapa** (2026-11-03, maqueta aprobada por el dueño: «me gusta la maqueta»): en el menú 🗺 Mapas ya no hay
  bloque «Fondo de este mapa» al final. Cada tarjeta tiene **🖼** al lado del ✎: despliega ahí mismo «🖼 Fondo de <nombre>» (Cambiar/Cargar imagen,
  Quitar, Ancho + Aplicar, Arrastrar el fondo; los mismos ids de siempre, `fondoMapaHtml`/`conectarMapasMenu` en js/09). Si ese mapa no es el que el
  GM está viendo, primero pasa a verlo (`verMapa`). La tarjeta del que está viendo va con borde dorado y «LO ESTÁS VIENDO». Se cierra con 🖼 de nuevo
  o al pasar a ver otro mapa (`mapasFondoAbierto`, en memoria).
- **☁ Las nubes se disipan** (2026-11-03, dueño: «todo lo que es nubes y gases… que el humo se disipe, que no haga tipo blink out»): `js/91-nubes-que-se-van.js`.
  Cuando una nube o un gas se va del mapa (vence por turnos, lo borra el viento, la Anulación o alguien a mano) o el viento le saca casillas, cada
  pantalla guarda una copia «fantasma» de lo que se fue y la dibuja ~1,8 s: se abre un poco y se desvanece. Nube = `niebla: true` (varita, Bomba de
  humo) o una zona con `nubeColor` (js/50; nunca fuego). Lo engancha `escucharElementos` (js/07: el 'removed', y el 'modified' con menos casillas —
  moverla no deja fantasma) y lo dibuja js/05 (`nubesFantasmaDibujar`: las zonas debajo de los tokens, la niebla encima). El fantasma no es del juego:
  no se selecciona, no tapa la vista; solo lo que esa pantalla veía, y nada al cargar el mapa. Probado en «Claude · pruebas» desde Prueba Uno.
- **☁ Las nubes aparecen expandiéndose** (2026-11-09, dueño: «todas las nubes que son en área… desde el centro hacia afuera»): la contracara de lo
  anterior. Toda nube recién puesta (zona con duelo, zona con `nubeColor` —Nube tóxica, de veneno, Gas adormecedor, humo, Niebla de confusión,
  vapor…— y la niebla `niebla: true` de la varita o la Bomba de humo) se abre desde el centro ~2,2 s con bocanadas de su color
  (`zonaDueloVista`/`zonaDueloExpansionDibujar`, js/112; la niebla en `dibujarNieblaVarita`, js/05). Los Pedos, además: una sola tirada de Ef.Esp
  para todos los duelos de la nube (`zonaDueloTiradaGuardada`), el 20 natural mata (`muere`) y Protección de jefe lo frena (`zonaDueloJefe`).
- **🩸 La animación de la Transfusión** (2026-11-03, dueño: «un chorro de sangre que va de uno hacia el otro… gotitas que vayan girando… un
  líquido flotando en el espacio»): `js/92-transfusion-fx.js` + la geometría en `comun/fx-transfusion.js`. Quien hace la Transfusión (js/45, de
  jugador o de creep) publica un momento `transfusion` con `{de, a, semilla}`; cada pantalla (js/16 → `transfusionFxRecibido`) lo dibuja ~3,3 s (2026-11-03, dueño: «un poquito más lenta»; antes 2,2 s; las fases fijas se estiran con `transfusionFxEsc`)
  desde js/05 (`dibujarEfectosTransfusion`): un chorro ondulante de grosor variable (halo, cuerpo y brillo), la cabeza que tiembla, gotitas que
  giran y algunas se sueltan, y un salpicón al llegar. Misma semilla = misma animación en todas. Si uno de los dos tokens no se ve en esa
  pantalla, no se dibuja. Con «reducir movimiento», más corta y sin gotitas. Queda la tarjeta en la Crónica. **Cuánta vida** (2026-11-03, dueño: «uno escribe el valor, no una opción de múltiplos de 5»): `transfusionPedirCantidad` (js/45) abre `Confirmar.texto` con el máximo ya escrito y atajos 1 / la mitad / el máximo; lo que no va (no es número, < 1, > máximo) lo valida `FxTransfusion.cantidad` y vuelve a pedirlo con el aviso. Igual para la de creep.
- **💥 La animación del Shockwave** (2026-11-03, dueño: «que también tuviera algún tipo de animación acorde», después de la de la Transfusión):
  `js/94-onda-fx.js` + la geometría en `comun/fx-onda.js` (pieza para cualquier «onda alrededor»; hoy solo el Shockwave, `ondaFxEs`). Al lanzar la
  onda, `dueloElegirAreaMapa` (js/13) publica un momento `onda` ({de, radio, semilla}): todas las pantallas ven ~1,7 s el golpe al piso, el anillo
  que llega hasta pasar las casillas de al lado (que se encienden), grietas, polvo y piedritas en arco y una sacudida corta del lienzo (CSS, no toca
  coordenadas; nada con «reducir movimiento»). Cuando cada rival resuelve su resistencia, el GM (`dueloGrupoResuelto`) publica `onda-golpe` ({a,
  cayo}), que va sin tarjeta (js/16 corta antes de la Crónica): sobre el que no la resistió, un estallido y estrellitas girando ~2,6 s; sobre el que
  sí, un destello chico. Dibuja desde js/05 (`dibujarEfectosOnda`); si el token no se ve en esa pantalla, no se dibuja.
  **Las otras ondas** (2026-11-03, dueño: «aprobada la animación, avanzá con el resto»): la misma pieza, con variantes (`FxOnda.VARIANTES` /
  `varianteDe(nombre)` en comun/fx-onda.js; `ondaFxVariante(hab)` en js/94): Shockwave (tierra), Pisotón (tierra más fuerte, Pajaritos), Nova arcana
  (violeta, chispas; flechitas de empujón), Sonic Boom (en cono: un abanico hacia el centro de sus casillas, `ang`; gotitas verdes = No2 perdidos),
  Remolino / Barrido / Coletazo (un tajo que gira; línea de corte) y Grito espeluznante (tres anillos; 😱). El momento `onda` lleva `variante` (y
  `ang`); `onda-golpe`, `variante` y `de` (quien la lanzó, para la dirección del empujón). Vale para `objetivo` 'onda' o 'cono'; el duelo espera a
  que termine (DURACION + 400 ms, `conOnda` en `dueloElegirAreaMapa`).
- **🛡 La animación del Escudo humano** (2026-11-03, dueño: «que visualmente se entienda que el daño se está distribuyendo entre los dos
  tokens»; «en el token de la persona protegida… un brillo, como un reflejo metálico de protección»): `js/95-escudo-humano-fx.js` + la geometría en
  `comun/fx-escudo-humano.js` (vale también para el Miti-Miti de clase). Cada pantalla saca los pares de los estados públicos (`protege` en el
  resumen del guardián: lo publican ahora el mapa `modificarCreep` js/09, GM Tools `creepPublico` y el resumen de un personaje) y dibuja desde js/05
  (`dibujarEfectosEscudoHumano`) el lazo dorado que respira y el reflejo que barre al protegido. Cuando el mapa cobra el reparto (`mitiMitiCobrar`,
  js/10) publica el momento `escudo-golpe` ({de, a, total, va}; js/16, sin tarjeta): destello, el número que se parte, la esquirla por el lazo y el
  pulso en el guardián (~1,5 s). Al vencer, el lazo se corta y se apaga. No se dibuja lo que esa pantalla no ve; «reducir movimiento» sin viaje.
- **🪝 La animación de Arrastrar** (2026-11-04, dueño: «una animación de grappling hook, una cadena con un gancho…»): `js/96-gancho-fx.js` + la
  geometría y los tiempos en `comun/fx-gancho.js`. La pantalla que resuelve el enganche (js/78 `arrastrarEnganche`/`arrastrarTraer`, la del GM si el
  rival es un creep) publica, ya con las tiradas hechas, el momento `gancho-fx` ({de, a, resultado 'falla'|'suelta'|'trae', celdas, semilla}; js/16,
  sin tarjeta) y espera que termine antes del aviso, la trampa del camino o el golpe. 'trae': mueve el token recién cuando la cadena se tensa
  (`ganchoFxAntesDeArrastrar`) y, mientras dura, `calcularDisposicion` (js/05) dibuja al arrastrado donde va la cadena (`ganchoFxPosToken`), sin saltar.
  No se dibuja si uno de los dos no se ve en esa pantalla; «reducir movimiento»: más corta, sin temblor.
- **Editar token en ventana emergente** (2026-09-21): "✎ Editar token" ya no usa la barra lateral; abre una ventana centrada (`#editar-token-capa`/`#editar-token-ventana`, mismo estilo que "Nuevo token") que se cierra con Volver, clic en el fondo, clic derecho fuera de un campo o Esc (`cerrarEditarToken`). La barra lateral queda solo con Mantenimiento y Finalizar combate.

- **📏🔮 Visualizador de rango** (2026-09-22): dos botones cuadrados junto a 👓 lentes (`#btn-rango`, `#btn-rango-magico`), para cualquier jugador: muestran, con la misma superficie hexagonal que usan las auras (`dibujarAuraHex`), el área de **Rango** (de Destreza, azul) o **Rango de casteo** (de Especial, violeta) alrededor de **tu propio token** en el mapa. Los números salen de `resumen.rng`/`resumen.rangocasteo`, que la ficha ya calculaba pero no publicaba (`fichaResumen()`). Atajos: **R** prende/apaga el normal, **Shift+R** el mágico (Ctrl+R se descartó: el navegador lo usa para recargar la página). Es local a cada navegador, no se sincroniza ni queda guardado. Por ahora solo para el propio PJ del jugador — no hay botón equivalente para que el GM lo vea en un creep.

- **Aviso de ataque de oportunidad** (2026-09-22): cuando un token deja de estar adyacente a un rival (`rivalesDe`) durante un movimiento, se publica una línea roja en la Mesa ("Fulano se alejó de Mengano: posible ataque de oportunidad", `oportunidadEvaluarRuta`/`oportunidadPublicarAvisos`) — no corta el movimiento ni resuelve nada, es solo el aviso; la tirada sigue siendo a mano. No aplica con 🦶 Mover libre (que ya ignora sigilo/trampas por igual). Regla completa en el manual, nota "Ataque de oportunidad".
- **Zona de alerta, escenario 2: falta el aviso cuando camina el que detecta** (2026-09-22, corrige el "Falta el escenario 2" de más abajo): antes, si un personaje en sigilo se quedaba quieto y era el RIVAL el que caminaba hasta dejarlo dentro de su zona de alerta, no pasaba nada (solo el cono cortaba el paso e inmediata detección); ahora `percepcionEvaluarRuta` también cuenta, paso a paso de la ruta de quien camina, cada casillero que cae en la zona de alerta de un oculto (antes de llegar a su cono, si llega) y `percepcionPublicarAvisos` (llamada desde `moverToken` al confirmarse el movimiento, igual que `sigiloPublicarAvisos`) publica la misma línea roja anónima "Hace falta una tirada de percepción" — así da lo mismo quién de los dos camina.
- **👓 Lentes: aviso en vez de mostrar todo de una** (2026-09-22, reemplaza el comportamiento de arriba): con el modo prendido y nada seleccionado, ya no se dibujan todas las zonas de una — es un cartel fijo arriba del mapa (`#lentes-aviso`) que recuerda "Seleccioná un token…". El menú suma **👁 Ver todas las zonas** (`lentesTodos`, recordado por navegador en `mapa-lentes-todos`): con eso prendido sí se ven todas, filtradas por Todos/Aliados/Rivales/NPC como antes. Seleccionar un token sigue mostrando solo las suyas, con o sin "Ver todas".

- **Arreglo: la ruptura de sigilo dependía de que se estuviera dibujando** (2026-09-22, reportado por el dueño — "pasa mucho tiempo entre el anuncio y que el token se vea"): `sigiloRevisar()` (la que detecta y saca el estado Sigilo) solo corría adentro de `dibujar()`, programado con `requestAnimationFrame` — en una pestaña de fondo el navegador frena esos frames, así que la detección podía demorar mucho aunque el token ya se hubiera movido en Firebase. Ahora `sigiloRevisar()` también se llama directo desde `escucharTokens`/`escucharVinculables` (la llegada del dato por Firebase), sin depender de que el canvas esté dibujando.
- **Zona de alerta del escenario 2: solo cuenta si te quedás parado** (2026-09-22, P105 resuelta): `percepcionEvaluarRuta` (quien camina, sin estar en sigilo, detecta a un oculto) sigue chequeando la **zona propia del que camina**, no la fija del oculto que dibuja 👓 (eso es a propósito: importa hacia dónde presta atención quien camina). Lo que cambió: el **cono** (visión directa) se mira en cada paso de la ruta — cruzarlo delata igual, de paso o no; la **zona de alerta**, en cambio, ya no acumula pasos — pasar de largo sin quedarse ahí no dispara nada, se mira solo en la casilla **donde termina la ruta**, orientada hacia el último paso dado. `rotacionDePaso(pa, pb)` (nueva, compartida entre el chequeo del cono y el de la alerta final).

- **📜 Historial** (2026-09-24): el mapa le pasa cada segundo a `historialObservarCreeps` los creeps con token (`creepsPriv`, solo GM) y arma el botón del historial (`comun/historial.js`); si gm-tools está abierto en otra pestaña, solo una de las dos registra.

- **Estela: color, numeritos y quién la ve** (2026-09-24, pedido del dueño): (1) la estela es **roja saturada** con contorno oscuro (se perdía con la niebla) y los casilleros que **no alcanzan los No2** van en **magenta** (antes eran rojos); (2) cada casillero lleva su **numerito** = los No2 que suma hasta ahí (`porCasillero × pasos`; en narrativo o en la estela de otro, la cuenta de pasos); (3) `estelaVisibleDe(t)` decide al dibujar: un token **oculto** por el GM no deja estela para los jugadores, y uno **en sigilo** solo la deja ver al propio usuario y sus aliados (los demás personajes; nunca los creeps); el GM ve la de sus creeps y la de un personaje en sigilo solo con el 👁; (4) mientras se **arrastra un token en combate** queda pegada al token una **esferita de No2** con los que le quedarían al llegar al mouse (verde; magenta si se pasa), independiente del anillo del HUD.

- **🧱 Colisión del mapa** (2026-09-24, pedido del dueño): en el desplegable **Forma** de Terreno y Formas, el GM tiene una opción más, **"🧱 Colisión del mapa"**, ya configurada como *forma libre + Sólida + visible para todos + fijada* (`colision: true`, `solido: true`, `tipo: 'libre'`, `fijado: true`). Se pinta arrastrando o con clic de a uno (`pintandoColision`, sin borrador ni confirmación; completa los casilleros del medio con `lineaHex`); **Shift** al empezar el arrastre **borra** casilleros. Los casilleros pegados se **fusionan solos**: `colisionPintar` junta lo nuevo con todas las formas de colisión vecinas, crea UNA forma con la unión y borra las viejas; `colisionBorrar` reemplaza cada forma tocada por las partes que quedan (`componentesConexos`, una por grupo pegado). `colisionInfo()` (cacheada) da todas las casillas de colisión juntas: con ella se dibuja **un único contorno** alrededor de todo lo fusionado (rojo con borde oscuro, visible para todos) y se **saltea la grilla** adentro (`dibujar`, el `continue` de `sinGrilla`), así el fondo se ve sin líneas. Como es sólida, bloquea el paso y la vista igual que cualquier Sólido. Se puede seleccionar (clic fuera de la herramienta, se panea porque está fijada) y borrar entera con Suprimir. Las formas de colisión no se dibujan por el camino común de elementos (solo su selección). **Requiere reglas nuevas** (campo `colision` en `elementoValido`, solo el GM lo crea): sin publicarlas avisa "faltan publicar las reglas". El resto de sólidos invisibles que el GM ya tenía siguen igual.

- **El GM maneja los estados de TODOS los personajes** (2026-09-24, pedido del dueño): en el globo de estados del HUD (`puedoCambiarEstados`), el GM ve y usa **+ Estado**, **⚙**, **✕** y los **±** de turnos de cualquier personaje o invocación (antes solo su dueño; la vida de un personaje sigue siendo solo de su dueño). Sacar o cambiar turnos escribe en la parte `efectos` de la ficha y su resumen (`hudEstadoCambiar`, las reglas ya dejan al GM escribir fichas); **+ Estado** y **⚙** abren la ficha del personaje en la Botonera y la ficha pasa sola a "editar como GM" (`fichaEditarComoGMSilencioso`) y sube los cambios al cerrarse.

- **👹 Visión de los creeps** (2026-09-24, pedido del dueño; solo GM): botón nuevo en el menú del ojo 👁 (junto a Niebla, Como jugador, Revelar lo oculto). Prendido, se ve lo que ven los creeps del mapa: una **niebla semitransparente** (no la negra opaca de los jugadores) sobre las casillas que ningún creep alcanza a ver, y en **naranja** las que verían si los objetos **Sólidos** no les taparan la vista (cuánta visión les bloquean, para pensar objetivos de ataques a distancia). Usa el mismo cono que los personajes (`celdasVisionDe`: radio, punto ciego y sólidos que tapan) para todos los tokens de tipo creep, ocultos incluidos (`visionCreepsCalcular`, cacheada por posición/giro de los creeps y sólidos; `celdasVisionDe(t, true)` ignora los sólidos). Es un estado por navegador (`localStorage` `vision-creeps`) y no cambia la niebla real de los jugadores.

- **⬇ Traer mi token al mapa** (2026-09-24, jugadores; **retirado el 2026-11-22**, lo hace «🎭 Ponerlo en el mapa» del panel 👥): botón arriba en la ventana "Nuevo token"; pone en el mapa al primer personaje propio que todavía no tiene token, ya vinculado a su ficha (mismo paso de elegir casilla y orientación de siempre). Si todos sus personajes ya están, cierra la ventana y centra la vista en ellos.

- **Tabla de iniciativa: Tirar, mover y seleccionar** (2026-09-24, pedido del dueño): (1) **🎲 Tirar iniciativa** abajo de la lista, para todos (`iniciativaTirar`): un jugador tira la de su personaje (Iniciativa publicada en `resumen.ini` de su ficha; la tirada queda en la Mesa) y el GM tira la de **todos los creeps** de la lista (Agilidad + modificadores, `creepIniMapa`; no publica cada tirada a la Mesa, solo un aviso, para no mostrar creeps que los jugadores no ven); el número se carga solo junto al nombre, sin agregar ni sacar filas (los tokens los trae "Traer tokens"); **Ordenar** sigue siendo manual. (2) **▲ ▼** por fila (solo GM, `iniciativaMover`): cambia el lugar a mano y el turno sigue con quien lo tenía. (3) **Clic en un nombre**: selecciona el token como si se hubiera tocado (se despliega su menú alrededor), centra la vista y un **anillo pulsante** (`iniResaltado`) lo marca 3 segundos. Las tiradas de creeps visibles/no visibles para los jugadores quedó como tarea aparte en "A desarrollar".

- **🏪 Tienda en el borde izquierdo y botones centrados** (2026-09-24, pedido del dueño): los botones cuadrados del borde izquierdo (☭ herramientas, 🎲 dados, 🎭 tokens, 🏪 tienda, 🎁 despojos, 🗺 mapas) van dentro de `#toolkit-dock`, una columna **centrada en vertical** (antes estaban apilados desde abajo con `bottom` a mano; el orden de abajo hacia arriba es ☭ 🎲 🎭 🏪 🎁 🗺 y el 🗺 solo lo ve el GM). El **🏪** (solo jugadores) mira `tienda/publicada`: con la tienda cerrada avisa "Tienda cerrada"; abierta, abre la ficha del personaje principal en el iframe de la Botonera con el mensaje `abrir-tienda`, y la ficha abre la misma ventana de tienda de siempre (`abrirVendedor`).

- **Visualizador de rango: del token seleccionado** (2026-09-24, cambio pedido por el dueño; reemplaza lo de "tu propio token" del punto anterior): **R** (Rango, Destreza) y **Shift+R** (Rango de casteo, Especial) —o los botones 📏 🔮— muestran el rango del **token seleccionado**, sea personaje o (para el GM) creep; sin token seleccionado avisan "Seleccioná un token para ver su rango". Prendido, **sigue a la selección**. Personajes: `resumen.rng/rangocasteo` de su ficha; creeps: su Destreza y Especial más lo que los sube (`rangoDeToken`, `creepModTotalMapa`); las invocaciones no tienen rango publicado.

- **B abre la Botonera del token seleccionado** (2026-09-24, pedido del dueño): con un token seleccionado, **B** abre su Botonera (jugador: su personaje o una invocación suya) o, para el GM, las **Acciones del creep** (`abrirBotoneraDeSeleccion`, `botoneraDeToken`); sin token seleccionado, un jugador abre la de su personaje principal como siempre y el GM recibe "Seleccioná un creep para abrir sus Acciones". B (o Esc) la cierra, también para el GM. Con la ventana ya abierta, **seleccionar otro token que también tenga la suya la cambia sola** a ese token (`seleccionar`).

- **Cerrar la Botonera o las Acciones con B y con clic derecho** (2026-09-24): con la ventana abierta, **B** la cierra tanto con el foco en el mapa como adentro de la ventana (gm-tools en modo Acciones ahora lo maneja igual que la ficha: B se hace como Escape), y el **clic derecho sobre el mapa** (afuera de la ventana) también la cierra (`escapeABotonera`).

- **T = 🔮 Rango de casteo** (2026-09-24): además de Shift+R, la tecla **T** prende y apaga el rango de casteo del token seleccionado (Ctrl+R/Ctrl+Shift+R son del navegador y recargan la página, por eso se evita depender de Shift+R). R sigue siendo el Rango (Destreza).

- **C centra el mapa** (2026-09-24): la tecla **C** lleva la vista al token seleccionado (el GM, cualquiera, por ejemplo un creep; un jugador, uno suyo); sin selección, como el botón Centrar (tu personaje, o los tuyos). También quedó actualizada la lista de atajos ⌨ (R, T y C).

- **Activar una trampa rompe el sigilo** (2026-09-24, regla dicha por el dueño): en `trampaResolver`, cuando un token en sigilo pisa una trampa y se dispara, pierde el estado Sigilo (`romperSigilo(id, "", motivo)`, con su aviso en la Mesa "activó una trampa") antes de aplicarle el daño y el estado de la trampa. Vale para personajes y creeps.

- **Descubrir una trampa la hace visible** (2026-09-24, regla dicha por el dueño): cuando salta el aviso de percepción por quedar al lado de una trampa oculta, esa trampa pasa a verse para quien la descubrió (`descubrirTrampa`, `trampasVistas`, recordado en `localStorage` por partida; los elementos ahora traen `id`); no rompe el sigilo. Es solo para esa persona (no se sincroniza).

- **Trampas: el daño puede ignorar la Defensa** (2026-09-24, pedido del dueño): al automatizar el daño de una trampa hay un tilde **"El daño ignora la Defensa"** (en el panel de Terreno y Formas → Trampa y en el paso 🪤 Trampa del editor de habilidades de creep). Se guarda en el elemento como `trampaIgnoraDef` (o `ignoraDef` en `trampaColocar` / catálogo guardado) y `trampaAplicarDano` lo pasa a `danioCreep`/`danioPj` (`ignoraDef`): sin tildar, se resta la Defensa como un golpe; tildado, el daño es directo (Invulnerable y el Escudo especial siguen valiendo). **Requiere reglas nuevas** (campo `trampaIgnoraDef`).

- **Insignias de oculto y sigilo en el token** (2026-09-24, pedido del dueño): un token oculto por el GM y uno en sigilo se dibujaban igual (media transparencia) y se confundían. Ahora llevan una insignia en la esquina de arriba a la derecha del hexágono, siempre en el mismo lugar: **🙈** = oculto por el GM, **🥷** = en sigilo (con los dos a la vez, el 🥷 va pegado al lado). Solo la ven quienes ya ven ese token (nada nuevo se delata). También en la lista de iniciativa: 🥷 antes del nombre de quien está en sigilo (el 🙈 ya estaba). El botón 👁/🙈 del HUD sigue siendo solo el interruptor de "oculto".

- **Frente más claro y foto que no gira** (2026-09-24, pedido del dueño): (1) la línea del frente pasó de celeste a **celeste eléctrico saturado** (`FRENTE_COLOR = '#00D0FF'`, también en el handle ↻) y **solo esa línea** lleva un **contorno negro** (`trazarFrente`, `FRENTE_CONTORNO`; más gruesa que antes), en el token y en la vista previa de "Poner en el mapa". (2) **La foto del token ya no rota**: se ve siempre de arriba para abajo, como en la ficha (se sacó el `ctx.rotate` al dibujar la ilustración, en el token y en la vista previa); lo único que gira es el marco, y el lado que mira se lee por esa línea. Lo de "rotar el token solo gira la imagen" del punto de Frente y rotación quedó viejo. Además, como alternativa propuesta por el dueño, un **triangulito** flota justo por fuera de la línea apuntando hacia donde mira, del mismo color y con contorno negro (`FRENTE_TRIANGULO`; la línea se puede sacar con `FRENTE_LINEA = false` si se prefiere solo el triángulo). Si se prefiere rojo en vez del celeste, es cambiar `FRENTE_COLOR` (ojo: el borde de los creeps ya es rojo).

- **Formas con turnos** (2026-09-24, pedido del dueño): en Terreno y Formas hay un campo **"Turnos que dura (opcional)"** (0 o vacío = sin límite; `elemTurnos`, no se recuerda entre sesiones a propósito). La forma se guarda con `turnos: N` y `venceMant: (Mantenimiento actual) + N`; cada **⟳ Mantenimiento** del GM cuenta un turno y, cuando el número llega a `venceMant`, **se elimina sola** (`elementosVencidosBarrer`: la borra siempre el GM —al llegar el Mantenimiento y al cargar los elementos, por si no estaba conectado— y solo barre el mapa que el GM está mirando). Mientras tanto muestra un cartelito **⏳ N** con los turnos que le quedan (quien ve la forma; desde el 2026-11-28, el relojito de abajo). Se puede cambiar desde el ⚙ ("Turnos que le quedan"). **Requiere publicar las reglas nuevas** (`turnos` 1–99 y `venceMant` en `elementoValido` y en las dos listas de update); sin eso, crear una forma CON turnos avisa "faltan publicar las reglas" (las demás siguen andando). Sirve para efectos que afectan un área durante X turnos.

- **Trampas base: cuáles van directo a la vida** (2026-09-24, auditoría con el dueño): de las 11 trampas base con daño automático, las **físicas respetan la Defensa** (Trampa de oso, Foso con estacas, Dardos envenenados, Cuchillas de guadaña, Derrumbe) y las **elementales y explosivas van DIRECTO a la vida** (`datos.ignoraDef: true` en `comun/trampas-base.js`): Llamarada (fuego), Trampa de escarcha (hielo), Descarga eléctrica, Mina explosiva, Barril de pólvora y Bomba de esporas. Vale para las que se cargan desde el 📚 Catálogo de trampas (mapa) y desde 📚 Trampas preconstruidas de las habilidades de personaje y de creep (antes esas dos ponían siempre "respeta la Defensa"). Las trampas ya colocadas y las guardadas como recurrentes antes de este cambio conservan lo que tenían. Falta hacer la misma auditoría con las trampas de las habilidades de creep (`skills-creep-base.js` y `creeps-base.js`).

- **Estado automático en las trampas del mapa y debuff Escarcha** (2026-09-24, pedido del dueño): (1) nuevo debuff **Escarcha**: **−1 a los No2 máximos** (`mods: [{stat:'nitros', val:-1}]`) por los turnos que se elijan; está en el menú de estados de la ficha, en gm-tools y en `EstadosAplicar.DEBUFFS`. (2) El panel de Terreno y Formas → Trampa suma **"Estado que deja (automático)"** (los debuffs con duración de `EstadosAplicar`: Escarcha, Pajaritos, Cansado, Exhausto, Stun, Lisiado, Inmovilizado, Rengo) y **"Duración del estado (turnos)"**: se guarda en `trampaEstado` (`{nombre, turnos}`, el campo que ya existía) y al pisarla se aplica solo a quien la activa (y a los de adentro si es de área; creeps directo si mueve el GM, personajes por aviso a su ficha). Las trampas guardadas y las del catálogo llevan `estado`/`estadoTurnos`. La **Trampa de escarcha** del catálogo ahora: 2d6 directo a la vida + Escarcha (2 turnos por defecto, se cambian al colocarla), en vez de "pierde 2 No2 y queda Rengo" a mano.

- **Escudo especial en el globo de estados** (2026-09-24): el estado con escudo muestra **− 🛡a/m +** (`data-hud-escudo`, `hudEstadoCambiar(…, 'escudo', texto)`, `escudoParsear`: número, +N/−N o `max N`). Lee `escudo`/`escudoMax` del `resumen.estados` público (ficha, invocaciones, creeps y los tres armadores de resumen del mapa); los jugadores no ven el escudo de un creep. Hay que recargar/guardar cada ficha una vez para que publique el dato.

- **Imagen más grande en la tarjeta del creep** (2026-09-24, el dueño notó que se veía muy borrosa): además de la `miniatura` de 96 px (la del token), gm-tools publica en el documento público del creep una imagen `tarjeta` de **hasta 400 px** (`CREEP_TARJETA_PX`, JPEG, cuadrada, sin agrandar más que la foto original) que arma junto con la miniatura al cambiar la imagen; los creeps que ya estaban en la mesa la reciben **una vez, sola, la próxima vez que el GM abre GM Tools** (`gmTarjetasFaltantes`, en segundo plano). La tarjeta 🪪 del mapa usa `tarjeta` y, si todavía no está, cae en la miniatura (`hudTarjetaHtml`). La imagen original completa sigue siendo privada del GM (`privado/imagen`).

- **SP máximo editable a mano desde el token** (2026-09-24, pedido de los jugadores): en el globo ⚙ del token de un personaje, el máximo del SP (la parte de "/ 12") ahora es un campo: se escribe el máximo nuevo, **+N / −N** o **`auto`** y Enter (`hudAplicarMax`, `cambiarSpMaxPj`). No toca la fórmula de la ficha: se guarda como un **ajuste** `S.meta.spMaxExtra` (puede ser negativo) que `spMaximo()` de la ficha suma al máximo calculado (Especial × 3 + bonos); `auto` lo deja en 0. El SP ya gastado se conserva: subir el máximo suma SP disponible, bajarlo lo resta (sin pasar de 0). Solo personajes (no invocaciones ni creeps); pide que la ficha se haya abierto una vez con la versión nueva (`resumen.spMax`).

- **Aviso de a quién le toca** (2026-09-25, pedido del dueño): cuando el GM aprieta **▶ Siguiente** (o cambia el turno o la ronda de cualquier modo), el token al que le toca se rodea **5 segundos** de un anillo dorado que pulsa **y de dos ondas que se expanden**, en la pantalla de **todos** (`anunciarTurnoEnMapa`, usa el mismo `iniResaltado` que tocar un nombre en la lista, ahora con `turno: true`). El primer snapshot al abrir el mapa no anuncia nada. Respeta lo que cada uno ve: si el token está oculto por el GM, en sigilo para vos o fuera de tu visión (niebla), no se marca. Es solo visual y local a cada pantalla, no escribe nada.

- **Atajos nuevos y Ctrl+Z encadenado** (2026-09-25, pedido del dueño): (1) **E** abre o cierra el globo de **estados alterados** del token seleccionado. (2) **Ctrl+C / Ctrl+V** copian la forma seleccionada (`copiarElementoSeleccionado`, `portapapelesElemento`) y la pegan centrada en la casilla donde está el mouse (`pegarElemento`); las de Colisión no se copian, una trampa pegada vuelve a estar sin disparar y los turnos se recuentan. (3) **Ctrl+Z ahora se encadena**: `deshacerPila` guarda los últimos **30** pasos de esa pantalla (movimientos, giros y **cambios de HP, SP y No2 hechos desde el token**, incluido "Recibe daño") y se van deshaciendo del más nuevo al más viejo; el límite es 30 pasos y que **no pase un Mantenimiento** (ahí se pierde la pila). Un cambio de HP vuelve al valor de antes, pero un escudo que absorbió el golpe no se recarga. (4) **Armadura rota desde el token**: en el globo de estados, el estado Armadura rota muestra **− ×N +** (tocar ×N para escribir un número, +N/−N; 0 la repara), igual que el escudo; el resumen público lleva `stacks` de ese estado. (5) **Escudo especial vuelve a tener actual/máximo y recarga** (2026-09-25, se revirtió el cambio a valor neto): `🛡a/max`, se recarga entera en cada Mantenimiento, `max N` cambia el máximo. Para el caso excepcional (una habilidad que drena vida y deja pasar el máximo de HP) hay un estado aparte, **Excedente de vida** (`excedenteVida: true`, preset en ficha y gm-tools): valor neto sin tope ni recarga, se sube/baja a mano (`❤+N`), no vence salvo que se le pongan turnos, y absorbe el daño **después** de los escudos con máximo. El resumen público lleva `escudo` + `escudoMax` (escudo) o `escudo` + `excedente:true`.

- **Trampas: criterio de fuego amigo** (2026-09-25, regla del dueño; reemplaza lo de "Trampas: fuego amigo y recurrentes"): **los aliados nunca disparan una trampa** (`trampaDispara`: solo la activan los rivales de quien la puso). `fuegoAmigo` pasó a ser del **efecto**: en una trampa de área, `trampaAfectados` alcanza a todos los de adentro si tiene fuego amigo (lo **físico y explosivo**: púas, cuchillas, derrumbes, gases, minas — daño y estado), y solo a quien la activó y a los rivales si no (lo **mágico**: arcano, relámpago, runas, que distinguen aliados). En el catálogo base (`comun/trampas-base.js`, `FISICAS`) las físicas vienen con fuego amigo y las mágicas/elementales sin él. Pendiente: aplicar el mismo criterio a las trampas de las habilidades de creep base (hoy `amiga` queda en falso salvo que se marque en el menú).
- **Menú paso a paso de trampas: solo al configurar** (2026-09-25): el menú de `comun/asistente-trampa.js` se abre al **configurar** una trampa (tildar Trampa en Terreno y Formas, crear la habilidad, editar con ⚙); ejecutar una habilidad que ya tiene su trampa configurada la coloca directo, sin preguntar nada.

- **Trampa de teleport** (2026-09-25, diseñada a pedido del dueño): un paso nuevo **"Teleport"** en el menú de trampas del mapa (`teleport`, no en habilidades) y una entrada en el catálogo base ("Trampa de teleport", mágica). Al configurarla te pide **un clic en el mapa** para marcar el destino (`elegirDestino`, campo `trampaDestino: "col,fila"`; el ⚙ de la trampa tiene "Cambiar el destino"); el destino se ve como un 🌀 morado para quien ve la trampa. **Regla (dicha por el dueño): el destino tiene que ser un punto transitable a pie** = una casilla que no ocupa un Sólido ni la Colisión del mapa (no hace falta camino hasta ahí); si se elige una casilla no transitable, avisa y pide otra. Al dispararse, `trampaTeleportar` mueve solo a **quien la activó** (no a los de adentro) a la casilla libre más cercana al destino (sin Sólido ni token; hasta 4 anillos), tras aplicar el daño y el estado si los tiene, y lo anuncia en la Mesa. Es de un solo uso (queda "disparada"; ⚙ → Rearmar). Las reglas de Firestore suman `trampaDestino` (create y update): hay que publicarlas.

- **Invocar portal** (Mago, 2026-09-25, pedido del dueño): skill de clase (`mago-invocar-portal` en `comun/skills-clase.js`, `portalMapa: {turnos: 3}`; SP 6 / No2 3 / 3 turnos son propuestas a definir en mesa). Al ejecutarla la ficha le manda al mapa `portal-habilidad` (`avisarZonaAlMapa`), el mapa cierra la Botonera y pide **dos clics** (`portalDeHabilidad`, con `elegirDestino`): cada punto tiene que estar **dentro del Rango** del token (`rangoDeToken(t).rng`; el Rango de casteo del Especial se fue el 2026-10-07) y ser **transitable a pie**. Crea dos elementos `portal: true` (`portalDestino: "col,fila"` del gemelo, con `turnos`/`venceMant`, así se van solos) visibles para todos (anillo morado 🌀). **Solo los aliados de quien los invocó los usan** (`trampasEvaluarRuta`: `!trampaDispara`; los rivales pasan de largo): al pisar uno el movimiento se corta ahí y `trampaTeleportar` lo pasa a la casilla libre más cercana al otro, gratis y sin alertas; no se "disparan", quedan hasta vencer. Los portales no se copian con Ctrl+C. Reglas nuevas: `portal` y `portalDestino` en `elementoValido` (hay que publicarlas). Esc cancela mientras se eligen los puntos (los SP ya se gastaron).

- **Orden de turnos: los caídos y derrotados se saltean** (2026-09-25, de "A desarrollar"; ampliado a creeps el mismo día): un **personaje** con HP 0 (o `resumen.muerto`) o un **creep** derrotado (`resumen.muerto`, y el GM además su HP exacto) queda fuera del orden mientras lo esté: **▶ Siguiente** lo saltea (`iniciativaFueraDeJuego`; si cayeron todos, avanza normal) y la lista lo muestra apagado, tachado y con 💀. Si se recupera (HP > 0) vuelve solo.

- **Crítico en "Recibe daño"** (2026-09-25): el menú de vida del token (1 · Recibe daño) suma una fila **Sin crítico / Doble ×2 / Triple ×3 / Cuádruple ×4** (`hpCritMult`) y un 🎯 que abre la Calculadora de crítico (`comun/critico.js`). Con un multiplicador elegido, el daño escrito se **multiplica y NO se resta la Defensa** (va directo, `ignoraDef`); el escudo especial y Invulnerable siguen valiendo. La vista previa lo muestra ("10 × 2 = 20 (ignora la Defensa) → HP a → b"). Vuelve a "Sin crítico" cada vez que se abre.

- **Globos del token con la Botonera abierta** (2026-09-25): la Botonera ocupa la mitad izquierda del mapa; el globo del HUD (vida, estados…) ahora se acomoda solo en la mitad libre (`hudAcomodarGlobo`, `minX`) en vez de quedar tapado o cortado. La fila de crítico de "Recibe daño" quedó compacta (Normal · ×2 · ×3 · ×4 · 🎯) para que el menú no genere barra horizontal.

- **Globos del token arrastrables** (2026-09-25, pedido del dueño): el globo del HUD (vida, estados, ajustes) se **arrastra desde su título** y queda donde lo dejes (posición de pantalla, se recuerda por navegador en `hud-globo-pos`; ya no sigue al token); **doble clic en el título** vuelve al acomodo automático. Además el texto del globo no se selecciona por accidente. `criticoFuentes()` arma para la Calculadora de crítico la lista de tokens con sus datos.

- **Terreno incendiado** (2026-09-25, pedido del dueño; **desde el 2026-11-25 va por el motor de las zonas, de piso y aire, al empezar el turno: ver «🔥 El terreno incendiado y las zonas del asistente» más abajo**): en Terreno y Formas hay una casilla **🔥 Terreno incendiado** con el **daño de fuego** (`fuego: true`, `fuegoDano`, valor inicial 5, editable al crear y desde el ⚙). Se dibuja con llamitas y el daño en el medio. **Al ENTRAR** (viniendo de afuera; cada entrada del recorrido cuenta) lo aplica quien mueve el token (`fuegoEntrada`, desde `moverToken`) y **en cada ⟳ Mantenimiento** cada cliente aplica lo suyo a los que siguen adentro (`fuegoMantenimiento`: el GM a los creeps, cada jugador a sus personajes; las invocaciones se avisan a mano; el fuego que vence justo en ese Mantenimiento no cuenta). El daño es **directo a la vida** (`ignoraDef`). Se apaga solo con "Turnos que dura". Pendiente: que el hielo lo apague y que una habilidad (bola de fuego, llamarada en cono) lo coloque sola. Reglas nuevas: `fuego` y `fuegoDano` (create y update): hay que publicarlas.
- **Corrección** (2026-09-25): `escucharElementos` copiaba campo por campo y **no traía** `trampaDestino`, `portal` y `portalDestino` (la trampa de teleport y los portales no funcionaban al leerse desde Firestore); ahora los trae, junto con `fuego` y `fuegoDano`.

- **Efecto de la trampa de teleport** (2026-09-25, pedido del dueño; desde el 2026-11-23 además el token se apaga y se prende como un televisor, ver
  «📺 Todo teletransporte usa la tele»): al dispararse, **todos** ven unos 4 s de **círculos que pulsan** en el punto donde saltó la trampa (violeta) y en el destino (azul), con un hilo punteado entre los dos, para que se entienda que entre esos dos puntos pasó algo. No escribe nada extra: cada pantalla lo dispara sola cuando le llega el cambio `disparada: false → true` de una trampa con `trampaDestino` (`teleportEfecto`, `dibujarEfectosTeleport`, `efectosTeleport`).

- **Pulsos también en los portales** (2026-09-25, pedido del dueño): cuando un aliado usa un portal de **Invocar portal** se ven, en todas las pantallas, los mismos pulsos que en la trampa de teleport (violeta donde entró, azul donde salió, con el hilo punteado). Quien pasa deja en el portal la hora de uso (`usoEn`, `trampaResolver`) y cada pantalla dispara el efecto al ver el cambio (`teleportEfecto(el, portalDestino)`). Regla nueva: cualquier miembro puede escribir solo `usoEn` en un portal (create y update): hay que publicar las reglas; sin eso el teleport del portal anda igual pero sin pulsos para los demás.

- **⚡ Rayo en cadena** (2026-09-25, regla del dueño, P118): en "Recibe daño" del token hay un botón **⚡ Rayo en cadena**: el daño va **directo a la vida** y salta al más cercano de los del **mismo bando** hasta **3 casillas**, una vez por objetivo, con la **mitad del daño (hacia arriba)** en cada salto (`rayoCadena`, `rayoCadenaAplicar`); la vista previa muestra la cadena. Aplica solo lo que ese cliente puede y avisa el resto en la Mesa.

- **💡 Luz de la escena** (2026-09-26, pedido del dueño / Pablo): el GM fija el **radio de visión base de cada mapa** en el menú del ojo 👁 → «💡 Luz de la escena» (presets: 1 Ceguera casi total · 2 Oscuridad · 3 Penumbra · 4 Noche de luna · 5 Anochecer · **6 Normal** · 8 Día claro · 10 Pleno día · 12 Cielo despejado, o un número de 1 a 20). Se guarda en el mismo doc de la niebla (`estado/niebla.luz`, sin reglas nuevas: el GM ya escribe ese doc) y lo ven todos. **A más luz, más se ve** (con la niebla prendida). El radio de cada personaje es `luzEscena + (Visión de su ficha − 6)`: la ficha ahora publica `resumen.vision` (base 6 + ítems, pasivas y estados: Ojo avizor, gafas de aviador, yelmos de vigía…), así que **las piezas de visión del catálogo por fin se notan en el mapa**. Los creeps y las invocaciones usan solo la luz de la escena. Código: `luzEscena`, `radioVisionDe(t)`, `offsetsVision(k, R)` (caché por frente y radio), `fijarLuz`, `renderLuz`. Sigue la cuña ciega de 120° hacia atrás.
- **Luz portada y «Ve lo oculto»** (2026-09-26): la ficha publica `resumen.luz` y `resumen.veoculto` (radios). `luzPortadaDe(t)` suma a `celdasVisionDe` un **disco completo sin punto ciego** (`celdasDisco`); `revelarActualizar()` calcula `reveladas` (casillas de su campo de visión a ≤ `veoculto`) y con eso `ocultoPorSigiloParaMi` / `tokenVisiblePorNiebla` dejan ver a los creeps en sigilo y `descubrirTrampa` marca las trampas escondidas como vistas. Ver `docs/rework-consumibles-visibilidad.md`.
- **Rango con línea de visión** (2026-09-26, pedido del dueño): el visualizador 📏 (R, Rango) y 🔮 (T, casteo) ahora se recorta como la visión: `dibujarRangoConVision` usa `lineaLibre` + `solidosSet()` (los objetos **Sólidos** y las **Colisiones** tapan el paso). Lo que queda detrás de un obstáculo **no** está en el rango; la pared misma sí. Sin sólidos en el mapa se dibuja el círculo completo de siempre.

- **Atajos (2026-09-26):** **F** abre el menú de la ficha del token seleccionado (jugador: su personaje; GM: la ficha del creep) y se cierra con F o Esc; **Terreno y Formas pasó a la G** (antes F). **Muerte:** el mapa tiñe de rojo suave la pantalla del jugador con su personaje inconsciente y le da el botón ✚ Revivir (`actualizarMuerteMapa`, lee `resumen.muerto` de su ficha).

- **📋 Tablero de combate** (2026-09-22, dock izquierdo `#toolkit-tablero`, para cualquiera —
  GM o jugador): muestra el estado (HP, SP, estados) de todo lo que tiene token en el **mapa
  publicado** (`mapaActivo`), no en el que se está mirando ni en todo lo que exista en la
  partida — `tableroTokensEscuchar()` abre un listener aparte de `coleccionTokensDe(mapaActivo)`
  que sigue al mapa publicado aunque el GM esté mirando otro mientras arma un escenario
  (`escucharMapaActivo` lo reinicia si `mapaActivo` cambia con el Tablero abierto). Los
  jugadores no ven ahí lo **oculto** (`oculto: true`) ni lo que está en **sigilo**
  (`tableroFichaIds`/`tableroCreepIds`, `!soyGM && (t.oculto || enSigilo(t))` los saca); el GM ve
  todo. Los datos salen de `fichasPub`/`creepsPub` (ya en vivo); de un creep solo llega
  `hpPct` (sin números, como en cualquier otra pantalla de jugador). **GM Tools conserva el
  suyo** (`gm-toolset/CLAUDE.md`), con el mismo filtro de mapa publicado pero sin el de
  oculto/sigilo (ahí solo lo ve el GM). `coleccionTokens()` de acá quedó como un alias de
  `coleccionTokensDe(mapaMostrado)` para que ambos compartan la función de base.

- **🦋 Polilla mística, portada del mapa** (2026-09-27): la ficha ya tenía un botón flotante
  siempre visible (🦋, abajo a la izquierda) mientras el estado «Polilla revoloteando» está
  activo, para sumar +2 a tu última tirada sin tener que volver a tirar nada. Acá se armó una
  versión propia con el mismo lugar y estilo (`renderPolillaBoton`/`usarPolillaMapa`,
  `polillaIndice` busca el estado en `fichasPub.get(miToken.fichaId).resumen.estados`), porque
  el botón de la ficha vive en `dadosHistorial` (memoria de esa pestaña, no llega al mapa). Para
  saber "cuál fue mi última tirada" sin duplicar historial, `comun/mesa.js` ahora mantiene
  `mesaMiUltima` (la tirada real más reciente del usuario actual, entre las que trae la Mesa) y
  llama a `renderPolillaBoton()` si existe (`typeof === 'function'`, no rompe gm-tools ni la
  ficha, que no la necesitan ahí). Al usarla, `usarPolillaMapa` saca el estado con
  `hudEstadoCambiar` (la misma transacción que ya usa el HUD para cualquier estado propio) y
  publica el aviso con `desde: 'recordatorio'`, igual que `publicarRecordatorios` de la ficha.

- **Armadura mágica resta en vez de nada, solo en el daño de casteo** (Paso 7 de las reglas de casteo, 2026-09-27,
  `docs/reglas-casteo.md` §1.4): `danioPj`/`danioCreep` reciben un parámetro nuevo `restaIgnorando` (antes, con
  `ignoraDef`, siempre restaban `0`) — sigue en `0` por defecto para **todos** los llamados existentes (crítico real,
  trampas, fuego de terreno, Rayo en cadena: sin cambios), y solo `dueloAplicarDano` (el daño real de una habilidad que
  "ignora la Defensa", Paso 6) le pasa la Armadura mágica del objetivo (`creepArmadmgMapa(sc)` para un creep, o
  `resumen.armadmg` de la ficha) en vez de `0`. La Armadura mágica es la resistencia al daño de casteo del Paso 1, no un
  "ignora-ignorar" general — decisión tomada al programarlo, no viene de una respuesta explícita del dueño; si la mesa
  quiere que también frene crítico/trampas/fuego, es una pregunta nueva. El resumen del duelo en la Mesa ("Daño: X −
  Defensa Y") ahora muestra la Armadura mágica restada en vez de "Defensa 0" cuando corresponde.

- **🌀 Hechizos de área — cascada de duelos (Paso 7b de las reglas de casteo, 2026-09-27, reemplaza una primera versión
  del mismo día con una herramienta aparte del GM, retirada a pedido del dueño)**: un hechizo de área NO tiene su propia
  ventana — usa el **mismo cuadro de duelo paso a paso** de `comun/duelo.js` (Paso 6), encadenado, un sub-duelo por
  objetivo, visible a toda la mesa y minimizable como cualquier duelo. `comun/asistente-duelo-hab.js` suma el objetivo
  **"A un área"** con un **radio**; al ejecutar la habilidad, `dueloElegirObjetivoMapa` detecta
  `ataque.hab.objetivo === 'area'` y deriva a `dueloElegirAreaMapa(msg)`, que pide el **centro** (`elegirDestino`, como
  el destino de un teleport) y arma los objetivos (rivales adentro del radio, sin el propio casteador ni ocultos —
  mismo criterio que `trampaDispara`; sin "fuego amigo" todavía, simplificación consciente).
  - **Documento nuevo** `campanas/<id>/areas/<id>` (`coleccionAreas()`, NO anidado por mapa, como `duelos`):
    `{casteador, hab, centro, radio, objetivos:[tokenId,…], duelos:[dueloId|null,…], indice, estado, creadoPor, creado}`.
    `escucharAreas()` (todos) escucha las `en-curso` para dibujar el **círculo compartido** (`dibujarAuraHex`, violeta,
    visible a cualquiera, no solo al GM) y, si `soyGM`, es **autocurativo**: cada snapshot revisa si al índice actual
    le falta su sub-duelo y lo crea (`areaCrearSiguienteSubDuelo`) — cubre tanto el primer objetivo como cualquier
    corte a mitad de camino, sin necesitar transacciones de "reserva" (riesgo chico y aceptado de duplicar si dos
    pestañas del GM coinciden exactamente).
  - **`comun/duelo.js`**: cada sub-duelo lleva `d.grupo = {id, indice, total}` (limpiado por `limpiarGrupo`, ahora
    campo escribible de `duelos` en las reglas). `cerrarPar` desvía a una **fase nueva, `dodge`**, en vez de terminar
    en "SE RESISTIÓ", cuando el defensor gana el contacto Y el duelo tiene `grupo`: el cuadro (`dodgeHtml`) muestra
    "🏃 ¡GANÓ LA EVASIÓN!" con un botón que llama al hook `chequearDodge` (solo el mapa lo define — `dueloChequearDodge`,
    por `distanciaHex` contra `areasActivas`) y, si no hay mapa, botones "a mano" para el GM o el propio defensor;
    `resolverDodge(id, logroSalir)` decide el fin (esquivó = "fallo" sin efecto; no esquivó = "pego", sigue a daño/
    efectos igual que si hubiera perdido el contacto — 4e, no hay término medio). El movimiento en sí no necesitó
    código nuevo: ya cuesta No2 con el arrastre normal del token; el HUD dibuja un anillo de 2 casilleros de
    referencia sobre el defensor mientras dura la fase (`dueloParesActivos` ahora manda también `fase`, y el pulso ya
    existente lo usa). Un hook nuevo más, `grupoResuelto` (solo GM), avisa cuando un sub-duelo con `grupo` se resuelve
    — `dueloGrupoResuelto` avanza `indice` o cierra el área (`estado:'terminado'`).
  - **Bug real corregido de paso**: `Duelo.crear` ponía siempre `atacante.uid = yo()` (la sesión que llama) — para el
    1er objetivo eso es correcto (lo crea el propio casteador, vía su iframe → su mapa), pero del 2do en adelante lo
    crea el mapa del **GM** (`areaCrearSiguienteSubDuelo`), así que sin arreglo el GM terminaba "siendo" el casteador
    para efectos de permisos (`esMio`). Ahora `cfg.yo.uid` (si se pasa) manda sobre `yo()`; el orquestador del área lo
    pasa (`a.casteador.uid`, capturado una sola vez al lanzar el hechizo).
  - **Reglas nuevas: hay que pegarlas** — `grupo` y `pdgCompartido` sumados a `duelos`/`areas`, y la colección `areas` completa.
  - **Simplificaciones conscientes**: sin verificación de alcance al marcar el centro (no bloquea, tampoco resalta
    nada); el orquestador de la cascada corre solo en la pantalla del GM (necesita al GM conectado para avanzar).
  - **Corrección del dueño, probando en mesa (2026-09-27): el casteador tira PdG.Esp/PdG UNA SOLA VEZ para toda la
    cascada, no de nuevo en cada objetivo.** El área doc suma `pdgCompartido` (`{total,formula,rolls,mod}`): el
    primer objetivo hace el duelo completo (tira el casteador y ese objetivo); al resolverse, `dueloGrupoResuelto`
    guarda esa tirada del casteador en `pdgCompartido` (solo si el área todavía no tenía una). Los objetivos
    siguientes se crean con `Duelo.crear({..., pdgCompartido: a.pdgCompartido})` — `comun/duelo.js` la sanea
    (`limpiarTiro`) y la precarga en `inicial.pdg`, así el sub-duelo nace con el contacto "medio hecho": solo le
    falta la Evasión de ESE objetivo, contra la misma tirada de siempre (mismo camino visual que cuando un lado
    tira antes que el otro en cualquier duelo — no hizo falta ningún cambio de render).
  - **Corrección del dueño, probando en mesa (2026-09-27): elegir el centro bloqueaba poder arrastrar el mapa** para
    llegar a un token que no se veía en pantalla — `elegirDestino` resolvía el clic en el mismísimo `pointerdown`,
    así que cualquier intento de arrastrar para hacer paneo quedaba interpretado como "ya elegiste acá". Se separó
    en dos tiempos: el `pointerdown` con `elegirDestinoCb` activo ahora arranca un `paneo` normal (se puede arrastrar
    el mapa como siempre) y recién en `soltar()` se mide si hubo arrastre de verdad (`Math.hypot(vista.x-paneo.x,
    vista.y-paneo.y) >= 6` px) — si no, era un clic quieto y ahí sí se resuelve el destino. Vale para **cualquier**
    uso de `elegirDestino` (el centro de un área, el destino de un teleport, los dos puntos de Invocar portal), no
    solo para el área. El cursor `crosshair` de "elegir destino" también se restauró para cuando no se está arrastrando.
  - **Corrección del dueño, probando en mesa (2026-09-27): la fase `dodge` minimiza el cuadro solo y muestra los No2.**
    Dos hooks nuevos de `escuchar(cfg)`, con edge-detection propio en `comun/duelo.js` (`dodgeActivos`, un Set —
    avisa una sola vez al entrar y una sola vez al salir de la fase, sin importar cuántos snapshots pasen mientras
    dura): `dodgeEmpieza(d)` y `dodgeTermina(d)`. En la pantalla del **defensor mismo o del GM** (`d.defensor.uid ===
    fbUsuario.uid || soyGM`; para cualquier otro cliente no hacen nada): `dodgeEmpieza` llama `Duelo.abrir(d.id)` +
    `Duelo.minimizar()` (el mapa queda libre) y `seleccionar(d.defensor.tokenId)` (así se ve su HUD, con el
    circulito de No2 — arrastrar el token ya cuesta No2 solo, sin cambios); aparece además un cartel nuevo
    (`dodgeBanner`, `#dodge-banner`, mismo patrón visual que `#duelo-objetivo`) con **"🔎 Ver el duelo"** (reabre el
    cuadro grande) y **"✋ No me quiero mover"** (`dodgeDeclinar`, llama a `dueloChequearDodge` + `Duelo.resolverDodge`
    directo, sin pasar por el cuadro — mismo camino que el botón "revisar" de adentro). `dodgeTermina` saca el
    cartel y reabre el cuadro (`Duelo.abrir`) para esa misma pantalla, para que se vea el veredicto. No hace falta
    ninguna regla de Firestore nueva (es puramente local a cada pantalla).

- **🔔 Pulso de duelo minimizado** (2026-09-27, pedido del dueño): mientras un duelo (`comun/duelo.js`)
  queda minimizado o de fondo **para esta pantalla** (no mientras el cuadro grande de ESE duelo está
  abierto acá mismo), los dos tokens involucrados (atacante y defensor) laten despacio en el mapa —
  mismo estilo que el anillo de "a quién le tocó el turno" (`iniResaltado`), pero persistente
  mientras el duelo siga activo, no solo unos segundos. `dueloParesActivos(pares)` (llamada por
  `comun/duelo.js` cada vez que cambia qué se muestra como chip) guarda `duelosPulsoPares` y pide
  redibujar; `dibujar()` traza el anillo rojo pulsante alrededor de cada token (`tokens.get(id)`,
  respeta oculto/niebla — un token que no ves no late) y mantiene `animando = true` mientras haya
  algún par activo, para que sigan latiendo cuadro a cuadro.

- **Elegir objetivo sugiere el bando, no lo impone (2026-09-27, pedido del dueño)**: `dueloEsRival(yo, t)` (nueva,
  compartida) dice si `t` es rival de quien castea (personajes atacan creeps, creeps atacan personajes — no
  depende de quién mira el mapa). `dueloElegirObjetivoMapa` arma `esValido` a partir de `ataque.hab.objetivo` (sin
  habilidad, o "Ataque con mi arma, con arreglos" sin objetivo explícito, cuenta como `'enemigo'`) y se lo pasa a
  `dueloResaltarObjetivos`: una habilidad hostil resalta solo rivales, una positiva solo aliados — pero es nomás
  una ayuda visual. **Se puede clickear cualquier token igual** (primer intento: se dejaba elegir cualquiera sin
  avisar nada, corregido el mismo día): si no es del bando esperado, un `confirm()` nativo pregunta antes de abrir
  el duelo ("¿Igual atacarlo?" / "¿Igual apuntarle con esta habilidad pensada para aliados?") — cancelar vuelve a
  pedir el objetivo, sin bloquear la posibilidad de todo lo demás (mismo criterio que el resto del juego: avisa y
  deja seguir, no prohíbe — no hay ninguna razón mecánica para impedir un golpe a un aliado a propósito).
  `dueloElegirAreaMapa` (hechizos de área) usa el mismo `dueloEsRival` para su lista de objetivos (esa sí sigue
  siendo un filtro real, no una sugerencia — el área no pide confirmar objetivo por objetivo).

- **Zona con efecto persistente (2026-09-28, pedido del dueño): generaliza 🔥 Terreno incendiado sin tocarlo.**
  Además de daño puede dejar un estado, con o sin resistencia, y la coloca una habilidad (de jugador o de
  creep) marcando el centro con un clic, no solo el GM armándola a mano. Motor completo (detección al entrar y
  en cada Mantenimiento, el cartelito `#zona-banner` que SIEMPRE muestra el momento antes de aplicar nada, la
  resolución de la resistencia y del efecto) documentado en `comun/CLAUDE.md` — ahí está el detalle grande,
  porque lo dispara el 🎯 de `comun/asistente-duelo-hab.js`, compartido con la ficha y con gm-tools. **Requiere
  publicar las reglas nuevas de Firestore** (campos `zona*` del elemento). Pendiente (Etapa 2): un tercer modo
  del botón ⬡ del toolkit para colocar una zona directo, sin pasar por una habilidad, y la misma opción en el
  asistente de trampas.

- **⬡ Terreno y Formas se abrió en tres (2026-09-28, pedido del dueño)**: el clic despliega Formas libres /
  Trampas / Zonas con efectos persistentes en vez de entrar directo a un modo; Zonas abre un asistente paso a
  paso nuevo (`comun/asistente-zona.js`). Detalle grande en `comun/CLAUDE.md` (comparte motor y datos con la
  Etapa 1 del mismo día). 🔥 Terreno incendiado ya no se crea desde acá — lo reemplaza una zona sin estado.

- **Trampas guardadas en la subida unificada** (2026-09-29, paso 4 de `../docs/plan-subida-unificada.md`): "Guardar como
  recurrente" guarda también el teleport y "deja una zona al dispararse" (y `cargarTrampaEnPanel` los recupera — antes se
  perdían). Cada trampa guardada tiene **⬆** (subir al catálogo compartido: al instante para todos, corrección / nueva
  si salió del catálogo) y **🔔** si la del catálogo de la que salió se corrigió (`elemTrampaBibOrigen`,
  `trampasSubidas`, `versionNuevaDeTrampa`, cartel `Biblioteca.avisoVersion`).

- **Trampas: cada bando ve las suyas; y trampas de habilidades con clic** (2026-09-30, regla del dueño): una trampa sin disparar
  la ve solo **su bando** (`trampaDeMiBando`: las de un jugador, todos los jugadores; las del GM, el GM) — **el GM ya no ve
  dónde están las de los jugadores** (se entera por el anuncio en la Mesa). La detección por "Ve lo oculto" usa solo los tokens
  del propio bando. Una habilidad ✨ automática con trampa le manda al mapa `trampa-habilidad` y el mapa pide la casilla con un
  clic (`trampaDeHabilidad` → `TokensAuto.colocarTrampas({…, celda})`).


- **⚗ Botonera nueva (prueba, paso 4 etapa 3b, 2026-10-01, `docs/plan-paso4-etapa3.md`)**: interruptor `#btn-botonera-nueva` (`localStorage` `botonera-nueva-prueba`; hasta la 3c solo el GM, desde la 3d —P140— cualquiera de la partida, opt-in; abrirla ya no precarga la ficha en el marco: el Editar del Ver la carga sola). Prendido, `abrirBotonera` de un personaje (sin mensaje ni invocación) abre `abrirBotoneraNueva(fichaId)`: carga recién ahí `comun/ficha-calculo/combate/habilidades/guardado/sesion/botonera.js` y `skills-clase.js` (`BN_PIEZAS`, mismas versiones que la ficha) y el `ficha.css` (con `:root` → `:host`), lee al personaje con `FichaSesion` (solo mirar) y lo dibuja con `FichaBotonera.html` en `#botonera-nueva` (shadow DOM, z-index 89, debajo de `#botonera-capa`). Cada botón se lo pide a la ficha escondida del marco (`bnDelegar` → `botonera-delegar`; la ficha busca el mismo `data-*` en su Botonera y lo toca). Escape, B o clic en el fondo la cierran. Sin 🔍 todavía. **3c** (2026-10-01): las tiradas de stats y la Percepción ya las hace el mapa (`bnTirarAca`, con `FichaBotonera.tiradaStat`/`tiradaPercepcion`, publicadas a nombre del personaje y con su `ficha`); **Sigilo y Levantarse** también (`bnAccionAca`, con `comun/ficha-acciones.js`): ahí **el mapa guarda al personaje** él mismo (`FichaSesion.guardar` con `bnOpcionesGuardado`: solo las partes que cambió la acción y el resumen de `FichaResumen`), si quien mira es el dueño o el GM con el control; el cartel de "sin No2" vive dentro del recuadro (`bnSinNitros`). **Consumir** también (paso 3; con el catálogo cargado como la ficha: `catalogo.js` + `items-subidos.js`, `bnMezclarCatalogo`), salvo las trampas consumibles y el Ankh manual. **Esquivar, Parry, Bloqueo, Fuerza del golpe y Daño** también (paso 4a, `bnCombateAca`/`bnCombateUi`: carteles de sobrepeso y "¿Con qué arma?" en el recuadro, el Parry pendiente en `bn.parryPendiente`). **Atacar** también (paso 4b, `bnPreguntarTipoAtaque`/`bnAtacar`: el cartel "¿Qué ataque es?" y el objetivo con `dueloElegirObjetivoMapa`, que acepta `alSuelto`/`alCancelar` para no hablarle al marco); **las tiradas que pide el duelo** también (paso 4c, `bnHooksDuelo` → `hooksLocal` de `Duelo.escuchar`, con `comun/ficha-duelo.js`:
el PdG, la defensa, el daño, la Fuerza del golpe, el Bloqueo, el crítico, el Flash, la Moneda Re-Roll, una habilidad dirigida,
el contraataque; `bnPublicar` avisa `tirada-registrada` para que el duelo la recoja) — solo para el personaje de la Botonera
nueva, si quien mira puede guardarlo y, si es GM, con ⚗ prendido; sus invocaciones y los creeps siguen por el marco. **Las
habilidades** (paso 5a, `bnHabAca`/`bnHabUi`/`bnMesaHabilidad`): las 📣 manuales, las 💰 semiautomáticas sin trampa/zona/portal,
el ⚡ Flash fuera del duelo, el costo X (cartel `#bn-costox` en el recuadro), el arma de un costo "como un ataque" y la 🎲
segunda tirada las hace el mapa, y desde el 5b también las ✨ automáticas (`bnElegirObjetivo` → `dueloElegirObjetivoMapa`;
`bnRecordatorios`); desde el 5c, también las que colocan trampa, zona o portal (`bnAlMapa` llama directo a `portalDeHabilidad`,
`zonaDeHabilidad`, `zonaPersistenteDeHabilidad` o `trampaDeHabilidad`; `bnHabAca` ya acepta todas). Desde el paso 6, **la 🔍 y el
"Ver"** (`comun/ficha-lupa.js`): `lupaContenido` (global del mapa, para el personaje de la Botonera nueva; `lupa.js` y
`ficha-lupa.js` van en `BN_PIEZAS`, y los estilos del 🔍 se copian al recuadro), el Ver adentro del recuadro (`#bn-ver`,
`bnVer`/`bnVerAccion`: Eliminar lo hace el mapa; Editar manda `editar-en-ficha` a la ficha escondida con `bnAlMarco`), y Esc
cierra primero el cartel abierto del recuadro. Desde el paso 7, también tirar un talento, las trampas consumibles y el Ankh
manual (`bnAccionAca`): **la Botonera nueva ya no delega ningún botón**; solo el Editar del Ver va a la ficha escondida.
**Ojo con el recuadro aislado**: en un listener del recuadro (`bn.host`), `e.target` es siempre el recuadro aunque el clic sea
adentro — usar `e.composedPath()[0]` (así se arregló el "clic en el fondo cierra", que antes cerraba con cualquier clic).

- **⚗ Acciones nuevas de un creep** (2026-10-01, paso 4 etapa 4b, `docs/plan-paso4-etapa4.md`): con el mismo interruptor ⚗, el
  ⚡ o la B de un creep (GM) abren `abrirAccionesNuevas`: un recuadro aislado (`#acciones-nuevas`, shadow DOM con `gm-tools.css`)
  dibujado con `comun/creep-botonera.js` a partir de `creepsPriv` y redibujado con cada cambio (`acDibujar`). Cada botón se le
  pide a GM Tools en el marco (`acDelegar` → `acciones-delegar`; si el marco no tiene GM Tools, lo carga con `precarga=1`).
  `abrirAcciones(id, mensaje, sinNueva)`: con un mensaje (Ver, estados) sigue yendo al marco. Sin 🔍 todavía. Desde la 4c, el mapa
  hace solo (`acAccionAca`, con `comun/creep-acciones.js`): tiradas de stats, Esquivar, Fuerza del golpe, Daño (con los efectos al
  golpear), Levantarse, Parry y Bloqueo — publica con `acPublicar` (`desde: 'gm'`) y guarda con `acCambiar` → `modificarCreep`; y
  Atacar (`acAtacar`: el menú en el recuadro, el objetivo con `dueloElegirObjetivoMapa`, o suelto). Y lo que el duelo le pide a
  **cualquier** creep con token (`acHooksDuelo`, con `comun/creep-duelo.js`, en `hooksLocal`) si el GM tiene ⚗ prendido: el mapa
  carga las piezas al prender ⚗ o al entrar con él prendido (`cargarPiezas`, que no repite scripts). Desde la tanda 5, **las
  habilidades** también (`acEjecutarHab`, con `CreepAcciones.ejecutarHab`/`terminarHab` y `acHabUi()`): 📣 anunciar, 💰 y ✨
  (cobrar con `modificarCreep`, la Mesa, el duelo, la trampa, la zona), ⚡ Flash fuera del duelo (`acFlashFuera`), la 🎲 segunda
  tirada y el − / + / ↺ del cooldown; "¿A quién le pegó?" es un cartel del recuadro (`#ac-objetivo`, `acElegirObjetivoEstado`).
  Desde la tanda 6, **la 🔍 y el Ver** (`comun/creep-lupa.js`): `lupaContenido` reconoce la clave de un creep
  (`"creepId|tipo|ref"`) y el Ver de una habilidad se muestra en el recuadro (`#ac-ver`, `acVerHab`); solo Editar, Subir y
  Reemplazar van a GM Tools (`acDelegar(datos, boton)`). La 4c quedó terminada: falta la 4d (probarlas en una sesión real).
- **Las reglas de los creeps, comunes** (2026-10-01, paso 4 etapa 4a): el mapa carga `comun/creep-calculo.js` siempre;
  `creepModTotalMapa`, `creepIniMapa`, `creepDefensaMapa`, `creepArmadmgMapa`, `defensaCreepMapa` y `zonaStatCreep` son atajos a
  `CreepCalculo` (antes eran copias propias). `zonaStatCreep` (la resistencia de un creep a una zona) ahora da lo mismo que GM
  Tools: suma lo que sube el atributo y el +1 de Res.Esp de los jefes.
- **Arreglo: las zonas persistentes no se podían crear** (2026-10-01): `crearElementoZona` mandaba `celdas` como objetos
  `{dq, dr}` en vez de la lista plana `[dq, dr, …]` que guardan todas las formas (`guardarElemento`) y que exigen las reglas, así
  que Firestore rechazaba toda zona —por habilidad o por el asistente de zonas— desde que existe (2026-09-28), con un cartel que
  culpaba a "las reglas sin publicar". Ahora va plana.

- **⚗ La Botonera nueva de una invocación** (2026-10-01, paso 4 etapa 4e, tanda 2): con ⚗, el ⚡ o la B de una invocación propia
  (`abrirBotonera(fichaId, undefined, invId)`) abren la Botonera nueva del dueño en modo invocación (`abrirBotoneraNueva(fichaId,
  invId)`, `bn.invId`): la dibuja `bnDibujarInv` con `comun/inv-botonera.js` a partir de `bn.S.invocaciones` (una copia migrada con
  `InvCalculo.migrar`). Por ahora cada botón se lo pide a la ficha del marco (`bnDelegar` manda `inv`). Sin 🔍 todavía.
  Desde la tanda 3, **los botones de la invocación los hace el mapa** si puede guardar al personaje (`bnInvAca`, con
  `comun/inv-acciones.js`): tiradas de stats, Esquivar, Parry, Bloqueo, Daño y Atacar (`bnInvAtacar`); publica a nombre de la
  invocación (`bnPublicarInv`) y guarda la parte `invocaciones` (`bnUi`). El Parry pendiente, en `bn.invParry`. Ver, Ejecutar y la
  🎲 segunda tirada siguen yendo a la ficha.
  Desde la tanda 4, **lo que el duelo le pide a esa invocación** también lo contesta el mapa (`bnHooksDueloInv`, con
  `comun/inv-duelo.js`, en `hooksLocal` después de `bnHooksDuelo`): si puede guardar al personaje y con ⚗. Publica con
  `bnRegistrarInv` y guarda la parte `invocaciones`.

- **Daño a una invocación en el duelo, automático** (2026-10-01, paso 4 etapa 4e): `dueloAplicarDano` ya no lo deja a mano: lee la
  invocación de la parte `invocaciones` de su dueño (`invDeToken`), su Defensa y Armadura mágica con `comun/inv-calculo.js`
  (`defensasDeInv`) y escribe con `danioInv` (transacción: HP, escudos y `resumen.invocaciones`). Las Espinas también valen con invocaciones (2026-10-02):
  `dueloEspinas` mira las de la invocación golpeada y le devuelve el daño a una invocación que atacó.
  Desde la tanda 5, **las habilidades de la invocación** también (Ejecutar/Anunciar y la 🎲 segunda tirada: `bnInvAca` con
  `comun/inv-habilidades.js` y `bnInvHabUi`). Solo el Ver sigue yendo a la ficha (tanda 6).
  Desde la tanda 6, **la 🔍 y el Ver** de la invocación también (`comun/inv-lupa.js`: `lupaContenido` reconoce `inv:…`; el Ver en
  `#bn-verinv`). Con ⚗, la Botonera nueva de una invocación ya no le pide nada a la ficha.

- **📜 Ficha lite** (2026-10-02, pedido del dueño; reemplaza a la "ficha liviana" que abría la ficha en el panel izquierdo, encima
  de la Botonera): el 📜 de un token o la **F** abren una ventanita **centrada, sin oscurecer el mapa**, con lo que hace falta a mano
  en un combate: arriba, en una franja, **qué hay en cada mano**, la **Defensa** y las **cinco resistencias a crítico** (T4…T12) —
  al pasar el mouse por cada número, **de dónde sale** (qué ítem, estado o pasiva; una pieza rota va tachada) —; abajo, el resto del
  equipo puesto, los estados alterados (con su detalle al pasar el mouse) y, en un personaje, DDE y Despojos. Se cierra con F, Esc,
  ✕ o un clic afuera. Quién la ve: **un personaje o una invocación**, su dueño, o el GM con 🎮 el control (el GM sin el control sigue
  abriendo la ficha completa en otra pestaña); **un creep**, el GM. Botones: personaje → 📊 Stats (mensaje nuevo `abrir-stats` a la
  ficha del marco), 🎒 Abrir la mochila (`abrir-equipo`), 🏪 Tienda (solo con la tienda abierta), 🎁 Botín (solo con el botín
  publicado) y 📜 Ver mi ficha completa (otra pestaña); invocación → ⚡ Botonera y la ficha completa del dueño; creep → ⚡ Acciones,
  🔍 Ver todo (la ventana «Ver» de GM Tools) y ⚔ Editar en GM Tools (otra pestaña). El dibujo es común (`comun/ficha-lite.js`); acá
  (`js/15-ficha-lite.js`: `abrirFichaLite`, `cerrarFichaLite`, `flDibujar`, `flBoton`) el personaje se lee en vivo con
  `FichaSesion` (solo mirar, nunca guarda) y el creep de `creepsPriv` (se redibuja con cada cambio, `flCreepCambio`). Recuadro
  aislado (shadow DOM), z-index 88 (debajo de la Botonera nueva y del marco). `abrirFichaDeToken` (js/10) y la F (js/06) la usan;
  el mensaje `abrir-ficha-mapa` y la ficha liviana vieja de la ficha (`fichaMapaAbrir`, `#scrim-ficha-mapa`) quedaron sin uso.

- **Zonas: daño «la diferencia», tirada extra y resistir evita todo** (2026-10-02): el elemento de una zona suma `zonaDanoDif`,
  `zonaDanoTipo` (la etiqueta: "tóxico"), `zonaTiraExtra` y `zonaNota` (`crearElementoZona`, `escucharElementos`). En `zonaResolverBanner`:
  si quien entra resiste, no recibe nada (antes el daño de fórmula entraba igual); si no, el daño es la fórmula o, con `zonaDanoDif`, la
  tirada guardada menos la suya (empate = 0, sin daño ni tirada extra); si el daño entró, se tira `zonaTiraExtra` y se publica en la Mesa
  con `zonaNota` (`mesaConTexto`). Reglas nuevas de Firestore.
- **Arreglo: el cartelito de las zonas nunca aparecía** (2026-10-02, encontrado probando Pedos Tóxicos): el motor de zonas leía `t.id`, pero
  los tokens no llevan su id adentro (es la clave del Map `tokens`); ahora usa `zonaIdDe(t)`. Además, en una zona **de habilidad** cuyo daño
  ignora la Defensa se resta la **Armadura mágica** de quien lo recibe, como en el duelo (P142 ✅: el tóxico también); la tirada extra sale
  solo si algo llegó a la vida. El cartelito usa 🔥 solo para el daño de fuego (si no, 🌫).
- **Zonas de habilidad: la zona tira en cada exposición** (2026-10-02, P143): el elemento guarda `zonaTiraStat` + `zonaTiraValor` (el stat
  de quien la creó y su valor al crearla) y `zonaResolverBanner` lo tira cada vez (publica «Pedos Tóxicos (de Silvia) · Dmg.Esp» en la Mesa)
  contra la resistencia de quien entra. Las zonas viejas, las del GM y las de trampas siguen con su número fijo (`zonaResistValor`).
  Reglas nuevas de Firestore (esos dos campos).
- **Percepción aumentada: «Algo está fuera de lugar» con las trampas** (2026-10-02, P145; reemplaza el aviso que mostraba la trampa):
  al quedar al lado de una trampa oculta de un rival que todavía no ve, el movimiento se corta sin nombrar nada y aparece un cartelito
  (`#percepcion-banner`, `renderPercepcionBanner`/`percepcionResolverBanner`) «🔎 Algo está fuera de lugar… tirá Percepción». La tirada
  (`FichaBotonera.tiradaPercepcionValor` con `resumen.percepcion`, dado un escalón más alto) sale en la Mesa como una Percepción
  cualquiera. Si llega a `trampaDetectar` (8 si no tiene), la trampa queda `descubierta: true` y la ve **todo su equipo**
  (`puedeVerElemento`); si no, «Mmm... Puede que estés flasheando.» y sigue: pisarla la detona, y otro casillero al lado vuelve a pedir la tirada
  (`trampasAvisadas` por casillero). Ya no sale la línea roja «Hace falta una tirada de percepción». La dificultad se arma en el
  paso nuevo «¿Qué tan difícil es detectarla?» del asistente (`elemTrampaDetectar`); las de habilidad la toman de la Destreza o del
  Efecto especial de quien las coloca. Reglas nuevas (`trampaDetectar`, `descubierta`). **Falta** la parte del sigilo de P145.
- **Momentos (2026-10-02, P146)**: `js/16-momentos.js`. La percepción, las zonas, las trampas que se disparan y el sigilo roto son un
  documento de `campanas/<id>/momentos` (`momentoAbrir`/`momentoActualizar`) que ven todas las pantallas: quien tiene que tirar algo lo
  resuelve en un cartelito al **centro** (`momentoEstiloCentro`: el de las zonas, el de Percepción y el del GM); los demás lo ven en la
  **esquina de arriba a la derecha** del mapa (`#momentos-feed`), el título apenas empieza y el resultado al resolverse; se van solos a
  los ~14 s. Se cuenta solo lo público. El GM barre los de más de 2 h al entrar. Reglas nuevas (`momentos`).
  **Nombres (dueño, 2026-10-02): la esquina es «la Crónica»** (siempre el mismo lugar y la misma tarjeta) **y el cartel del centro para
  quien le pasó algo es «el Aviso»** (`momentoAvisoCentro`, `datos.paraUid`; con `datos.aviso: true` le llega aunque lo haya publicado su
  propia pantalla). Lo que la mesa tenga que enterarse va por `momentoAbrir`, no por un cartel propio.
- **Trampas automáticas (2026-10-02, regla del dueño: "las que puedan ser full automáticas, mejor, pero siempre anunciando"; desde el 2026-10-04, paso a paso con las tiradas de la víctima: ver «Caer en una trampa, paso a paso», más abajo)**:
  `trampaAplicarEfectos(t, el)` en `js/08`, para cada afectado: **la salvación** (`salva` = {stat, etq, dif, que} **adentro del JSON de
  `trampaEstado`**, así no hizo falta un campo ni reglas nuevas; la tira el mapa con el stat de quien la pisó y la publica en la Mesa;
  llegar a la dificultad alcanza; `que`: 'todo' la evita entera, 'efecto' evita el estado, 'mitad' la mitad del daño), **el daño** (una
  tirada para todos; a un creep lo aplica el GM, a un personaje o invocación su dueño o el GM, como en el duelo) y **el estado** (a un
  creep directo; a un personaje o invocación, por `EstadosAplicar.encolarPj` → `comun/recibidos.js`). Después, **el Aviso** al afectado
  (a un creep, al GM) y **la Crónica** para los demás, con lo que quedó a mano (las frases «(a mano).» del detalle). Duraciones: regla
  general **3 turnos; Stun 1**; Sentado y Sangrado no vencen solos; el Veneno dura sus stacks. Probado en vivo en "Claude · pruebas":
  Trampa de oso menor sobre Clementino (−4 de vida, Inmovilizado 3 turnos encolado, la Crónica en el GM) y Bomba de esporas menor sobre
  un creep (Res.CC en la Mesa, −6 directo, Veneno ×3, el Aviso en el GM).
- **Percepción aumentada y sigilo (2026-10-02, P145)**: con la pasiva, la zona de alerta de quien camina cuenta en cada paso
  (`percepcionEvaluarRuta` → corte `percibe`, una vez por oculto y casillero, `percepcionChequeados`); al llegar, «Algo está fuera de
  lugar… tirá Percepción» (`percepcionAbrir`). Como la Destreza de un creep es privada, el momento pasa a `esperandoGM` y **la pantalla del
  GM** muestra al centro «… tira Destreza» (`deteccionGMAbrir`/`deteccionGMResolver`): si la Percepción es mayor (empate: sigue
  escondido), `romperSigilo` le saca el Sigilo. Hace falta el mapa del GM abierto.
- **Probado en vivo (2026-10-02, "Test con claude elsaulo", con las reglas publicadas):** trampa fácil (dificultad 1): corte al lado, cartel
  al centro sin nombrarla, Percepción 1d6+1 (d4 → d6), descubierta y su momento; imposible (99): «Mmm... Puede que estés flasheando.», el
  mismo casillero no vuelve a pedir y otro al lado sí; pisarla la detona. Pedos Tóxicos sobre un creep: cada exposición tira un Ef.Esp
  nuevo (9 y después 2), con su d20 y su momento. Sigilo: el camino que deja al creep en la zona de alerta se corta solo con la pasiva; el
  pedido llegó al GM, que tiró Destreza 1 contra Percepción 6 y le sacó el Sigilo; el cartel del jugador pasó a «¡Encontraste a alguien!».
  La esquina mostró un aviso de trampa pisada. Todo restaurado y borrado (verificado).
- **Ataque de oportunidad que frena (2026-10-02, pedido del dueño; `js/17-oportunidad.js`)**: en modo combate, si un token se aleja de un
  rival que puede aprovecharlo (le alcanzan los No2 con alguna mano: `resumen.opor` de un creep, `nitros ≥ oporCosto` de un personaje o
  invocación; sin el dato, se pregunta igual), `rutaSoltada` (js/06, lo que antes estaba suelto en `soltar`) lo frena en el último casillero
  al lado y guarda el resto del camino. Quien decide por el rival (el GM si es un creep o tiene 🎮 el control; si no, el jugador dueño) ve al
  centro «¿Ataque de oportunidad?» → No: el otro sigue su camino tal cual (`oporContinuar`, por las mismas reglas); Sí: «¿con qué arma?» si
  tiene más de una con No2, y se abre el duelo (tipo 'oportunidad'). Quien se aleja espera al centro (con «Seguir sin esperar»); el resto
  lo ve en la esquina. La oportunidad dura lo que dura el contacto (regla del dueño, 2026-10-02): ofrecida (Sí, No, nadie contesta o sin No2) queda usada
  mientras los dos sigan pegados (`oportunidadUsadas`, un Set de pares; `oporLimpiar` borra los que ya no están al lado, también al llegar
  los tokens por Firebase en js/09, así que vale si se mueve el rival); separarse la renueva, aunque sea en el mismo turno o dentro del mismo
  camino (`oportunidadCorte` lleva `usada` por rival y la apaga al alejarse). Sin tope: tantos como alcancen los No2. En la Mesa queda el
  registro (pedido del dueño): la línea roja «posible ataque de oportunidad» al frenarse (`oporMesa`) y cómo terminó («dejó pasar», «ataca
  de oportunidad con…», «siguió sin esperar»). **Probado en vivo** (combate, Silvia con el control del GM): No → el creep
  siguió y se volvió a frenar al alejarse de Xeena; «Seguir sin esperar» → siguió; Sí → duelo de oportunidad con la Cimitarra (pagó 3 No2,
  pegó 7), «Terminar duelo»; todo restaurado.
- **🥷 Un escondido que se aleja no da oportunidad a quien no lo ve** (2026-11-29, dueño; P395): `oporEscondidoPara(t, r)` (js/17) =
  `escondidoParaBando(t, bando del rival)` (js/03: Sigilo salvo revelado por ese bando —Ve lo oculto con la casilla a la vista, luz que revela— o
  delatado; invisible; una nube sin nadie de ese bando pegado; sin el ojo del GM; la cuenta pura, `NoVisto.escondidoParaRival`). Lo miran, rival por
  rival, `oportunidadCorte` (también la Vigilancia), `oportunidadEvaluarRuta` (js/02, el aviso sin No2) y `oporNegadaAvisar`: a ese rival ni cartel,
  ni Mesa, ni momento. Reemplaza el «en Sigilo, a nadie» de antes. Probado con clics («Prueba · General», GM y Jugador 1, en los dos sentidos).
- **☁🔦 Atacar desde una nube te delata, como en la niebla de guerra** (2026-11-29, dueño, P396 la A): la marca «delatado» (js/82: quien crea un
  duelo contra un rival o deja una zona queda a la vista en su casilla hasta moverse o pasar la ronda) **gana sobre la nube**. Una sola regla:
  `tapadoPorNiebla(t)` (js/02) devuelve false si `delatadoToken(t)`, y `NoVisto.escondidoParaRival` mira `delatado` antes que `tapado` (lo usa
  `escondidoParaBando`, js/03). Así, con lo que ya miraba la nube: se lo ve (`tokenVisiblePorNiebla`), se dibuja la animación entera (la de la
  Transfusión de Drenar vida, flechas, hechizos: cada pantalla la dibuja si ve a los dos), se lo puede elegir de objetivo (`escondidoParaMi`,
  `NoVisto.elegible`, el brillo de js/13, la línea de tiro de js/32, el Barrido) y da oportunidad (js/17). `visibleParaJugadores` (js/29, la cuenta
  del GM de qué ven los jugadores) también lo mira primero. Personajes, invocaciones y creeps, en los dos sentidos. Probado con clics en «Prueba ·
  General» (GM, Jugador 1, Jugador 2): Blanco J1 con Drenar vida desde adentro de un humo contra el Hachero (el GM lo ve y ve el chorro; al moverse
  vuelve a quedar tapado) y el Tirador desde adentro de un humo contra Blanco J2 (los jugadores lo ven; al ⟳ Pasar de ronda, tapado de nuevo).
- **Ataque de oportunidad sin No2: no frena, pero avisa** (2026-10-02, pedido del dueño): si el rival del que se aleja NO tiene los No2
  (`!oporPuede`), `oportunidadEvaluarRuta` (js/02; solo en combate, no oculto ni en sigilo, par no usado) lo cuenta sobre el camino hecho y
  `oportunidadPublicarAvisos` publica en la Mesa (`desde: 'alerta-roja'`) «⚔ Fulano se alejó de Mengano: no hay ataque de oportunidad
  (Mengano no tiene No2 suficientes)» y un momento `oportunidad-sin` para la esquina (no hace falta marcar el par: al alejarse ya no
  están pegados). Probado en vivo (creep con 0 No2: avisó al
  alejarse). **Probado en vivo con la regla del contacto**: dos veces en el mismo turno pegarse-alejarse → dos preguntas (las dos «No», la
  Mesa con las 4 líneas); con la oportunidad usada y pegada, alejarse no frena; en un mismo camino alejarse, volver a pegarse por otro
  casillero y alejarse → frena; si el creep se separa, la marca se borra.
  **Lado del jugador** (2026-10-02, "Claude · pruebas" con la cuenta de Saulo-Prueba): un creep que se aleja de Clementino → la pregunta le
  sale al jugador al centro (no en la esquina); «Sí» con dos armas equipadas → «¿Con qué arma?» con el costo de cada una; el duelo de
  oportunidad se abre con el arma elegida.
- **La Botonera nueva es la de todos (2026-10-02, decisión del dueño: "vamos a dejar solo la botonera nueva y trabajar sobre eso")**:
  `BN_SIEMPRE = true` en `js/11` hace que `bnActiva()` dé siempre sí y esconde el botón ⚗. Vale para la Botonera de un personaje, la de
  sus invocaciones y las Acciones de los creeps (GM). Lo que sigue usando el marco, a propósito: el Editar del Ver (la ficha / GM Tools
  escondida), Equipo y mochila, Tienda, Botín, Mantenimiento en segundo plano, el Ver de un creep y los estados. **Para volver atrás**:
  `BN_SIEMPRE = false` (vuelve el interruptor y cada navegador elige). **El duelo ya no depende de haber abierto la
  Botonera** (2026-10-02, A1): `bnHooksDuelo`/`bnHooksDueloInv` abren la sesión del personaje sin mostrarla (`bnAbrirSesion`,
  `bnSesionLista`, `bnPrepararParaDuelo`; `bnManejo(fichaId)`: su dueño sin el GM con el control, o quien tiene 🎮 el control) y
  devuelven una promesa con los ganchos; no cambian de personaje si la Botonera está a la vista con otro. Los títulos ya no llevan ⚗.
- **El Mantenimiento de los personajes lo hace el mapa** (2026-10-02, hoja de ruta A2): en cada ⟳, `mantenimientoPersonajes(numero)`
  (js/11, llamado desde `escucharMantenimiento` en js/04) recorre los personajes que maneja este usuario (`bnManejo`: los suyos, o los
  que el GM controla con 🎮) y, de a uno (`mantPersonajesCola`), los lee (la sesión de la Botonera nueva si está abierta; si no,
  `mantSesionTemporal`), toma sus turnos con `FichaMantenimiento.reclamar` (la misma transacción de la ficha), aplica
  `FichaMantenimiento.aplicar`, publica el reporte y los recordatorios en la Mesa y guarda (`opcionesGuardadoMapa`, compartida con
  `bnOpcionesGuardado`). Ya no se carga la ficha en el marco invisible para eso. **Los creeps tampoco** (A2b, 2026-10-02):
  `mantenimientoCreeps(numero)` (js/12, solo el GM) toma los turnos con `CreepAcciones.reclamarMantenimiento` (`gm/mantenimiento`),
  pasa el turno de cada creep de la partida con `modificarCreep` + `CreepAcciones.mantenimiento`, sube `gm/estado.turno` y anota en el
  📜 Historial. El marco invisible del Mantenimiento (`mantenimientoEncolar`…) quedó sin uso: va a la limpieza (A′).
- **"+ Estado" lo hace el mapa** (2026-10-02, hoja de ruta A3): `abrirEstadoNuevo(t)` (js/10) carga `SE_PIEZAS` (`estado-preguntas.js`,
  `asistente-estado.js`, `comun/selector-estados.js`) y abre `SelectorEstados.abrir`; el estado se arma con
  `SelectorEstados.estadoPersonaje/estadoInvocacion/estadoCreep` y se agrega con `Combatiente.agregarEstado`. Personajes e invocaciones:
  `editarPersonajeMapa(fichaId, cambiar)` (js/11, también la usa el Mantenimiento: sesión de la Botonera nueva si está abierta, si no
  una de un rato); creeps: `abrirEstadoNuevoCreep` con `modificarCreep`. El ⚙ de un estado (`abrirEditarEstado`) sigue yendo al
  editor de la ficha / GM Tools (A6).
- **Equipo y mochila lo muestra el mapa** (2026-10-02, hoja de ruta A4): `abrirEquipoMapa(fichaId)` (js/11; lo llaman el 🛡 del HUD y
  el 🎒 de la ficha lite) abre la Botonera nueva de ese personaje (si no estaba a la vista, `bn.soloEquipo`: al cerrar el Equipo se
  cierra todo) y muestra encima `#bn-equipo` con `FichaEquipo.html`. Los clics (`bnEquipoClic`): equipar/sacar y reemplazar con
  `FichaEquipo.equipar/reemplazar` (`bnEquipoUi`: el cartel de sin No2 del recuadro, `modoMapa`, guarda con `bnUi`), «slot lleno»
  (`#bn-slot-lleno`) y Comparar (`#bn-comparar`, `bnComparando`); Ver con `bnVer`; Editar → `bnAlMarco('editar-en-ficha')` (A6). Escape
  cierra primero el cartel de más arriba.
- **El botín y la tienda los muestra el mapa** (2026-10-02, hoja de ruta A5): adentro del recuadro de la Botonera nueva, como el Equipo.
  Botín: `abrirBotinMapa(fichaId)` (al terminar un combate, el 🎁 y la ficha lite) con `comun/ficha-botin.js` (`#bn-botin`, `bnBotinLoot`
  escuchando `botin`, `bnBotinCombateCerrado` cuando el GM lo cierra); Ver de un ítem ajeno con `bnVerItemSuelto`. Tienda:
  `abrirTiendaMapa(fichaId)` (el 🏪 y la ficha lite) con `comun/ficha-tienda.js` (`#bn-tienda` con sus filtros `data-bn-tf`, `#bn-vender`,
  `#bn-reparar`, `#bn-aleatorio`; el estado en `bnTiendaSt`; `bnTiendaClic`; escucha `tienda/publicada` mientras está abierta). Comparar
  (`bnComparando = {item, equipadoId}`) sirve para la mochila, el botín y la tienda. Siguen yendo a la ficha / GM Tools escondidas: el
  Editar del Ver y el ⚙ de un estado (el editor, A6), 📊 Stats de la ficha lite, la Moneda Re-Roll fija, el 🔍 Ver de un creep y las
  ventanas del GM de fin de combate (Finalizar / Despojar).
- **Hoja de ruta A6a: las ventanas sueltas, hechas por el mapa** (2026-10-02):
  - **📊 Stats** (`abrirStatsMapa`, js/11; el 📊 de la ficha lite) y **🪙 Moneda Re-Roll** (`abrirRerollMapa`, js/11; el 🪙 fijo y la
    Botonera): adentro del recuadro de la Botonera nueva (`#bn-stats`, `#bn-reroll`), con `comun/ficha-stats.js` y `comun/ficha-duelo.js`.
    Sus listeners frenan la propagación: si no, el manejador general del recuadro también atendía el clic (el 🎲 tiraba dos veces).
  - **🔍 Ver todo de un creep** (`abrirVerCreepMapa`, js/12; el de la ficha lite): `#ac-vercreep` adentro del recuadro de las Acciones
    nuevas, con `CreepLupa.verCreep`; se redibuja con cada cambio del creep (`acDibujar`) y, si las Acciones no estaban a la vista, se
    abren solo para esto (`ac.soloVer`). ✎ Editar abre GM Tools en otra pestaña.
  - **🏁 Finalizar combate y 🎁 Despojos del GM** (`js/18-ventanas-gm.js`: `abrirFinalizarMapa`, `abrirBotinGMMapa`): un recuadro aislado
    propio (`#ventanas-gm`, z-index 90, con el `gm-tools.css`) con `comun/combate-fin.js`. Los creeps del reporte se leen de su parte
    privada (`vgLeerCreeps`); al publicar se marcan recompensados con `modificarCreep`; el catálogo es el de fábrica + lo subido, en la forma
    de `CreepCalculo.itemParaCreep` (`vgCatalogo`). El Ver de un ítem, con `CreepLupa.verItem`. `abrirModoGM` quedó sin uso (limpieza A′).
    **🌿 Al terminar, el mapa vuelve a narrativo** (2026-11-20, dueño): al cerrar el botín (o al publicar sin ítems) `CombateFin` pasa el mapa
    publicado de Combate a Narrativo con la misma escritura del interruptor (`TokensAuto.ponerModo`, que desde ese día usa también `#modo-switch`,
    js/04); el toast del GM lo dice. Simular no cambia nada. Pasar a narrativo no abre ningún cartel (los carteles son los de pasar a combate).
    **El aviso va adentro del cartel «🩺 Cómo quedó el grupo»** (2026-11-20, dueño: «el cartelito verde ese pasa bastante desapercibido»):
    `abrirEstadoDelGrupo('fin', {narrativo: res.narrativo})` (`vgDespojar` y `vgPublicar` sin ítems) → franja verde arriba de todo (`.eg-narrativo`,
    js/81): «🌿 Terminó el combate: el mapa volvió a modo narrativo». Solo si ese fin de combate lo cambió de verdad: con el mapa ya en narrativo,
    o cuando el cartel sale al pasar a combate, no va. A los jugadores, un renglón «🌿 Modo narrativo» en su «🎁 Botín concluido»
    (`recompensaAnuncio`, js/11, por el `narrativo: true` de la recompensa; ver `comun/CLAUDE.md`). El toast queda como estaba.
- **Hoja de ruta A6b: el editor de la ficha, hecho por el mapa** (2026-10-02, `../docs/plan-a6b-editor.md`): el **Editar** del Ver y del
  Equipo abren el editor común (`comun/ficha-editor.js`) adentro de la Botonera nueva (`#bn-editor`, `bnEditar`, `bnCrearEditor`; las piezas en
  `ED_PIEZAS`; la categoría de un ítem en `#bn-tipoitem`; los estados de la lista con `SelectorEstados`). Guarda con `bnUi`. El **⚙ de un
  estado** del HUD (`abrirEditarEstado` → `abrirEditarEstadoMapa`) abre ese editor (la Botonera se abre solo para eso, `bn.soloEditor`); el GM
  sin 🎮 el control también puede (`bnUi(antes, comoGM)`, como "Editar como GM"); una invocación abre su Botonera. El **✚ Revivir** de la
  pantalla de muerte abre `#bn-revivir` (`abrirRevivirMapa`). Los creeps (su ⚙ y su editor) siguen en GM Tools: A6c.
- **Hoja de ruta A6c: el editor de creeps, hecho por el mapa** (2026-10-02, `../docs/plan-a6c-editor-creeps.md`): desde el Ver de una
  habilidad de las Acciones nuevas, **✎ Editar** (`acEditarHab`, el componente de `comun/creep-editor.js` adentro del recuadro, guarda con
  `acCambiarCreep`), **⬆ Subir** (`acSubirHab`) y **↻ Reemplazar** (`acReemplazarHab`; carga `creeps-base.js` + `skills-creep-base.js`,
  `ACE_BASE`); el **⚙ de un estado de un creep** (`abrirEditarEstadoCreepMapa`, `CreepEditor.crearEstado`; las Acciones se abren solo para eso,
  `ac.soloEstado`). Los estados para la Ejecución, con `SelectorEstados`. Ya no se usa `acDelegar` para nada de esto (limpieza A′).
- **Lo que le llega a un personaje, aplicado por el mapa** (2026-10-02, hoja de ruta B-8): `recibidosEscuchar` (js/11, arranca en
  `arrancarEnVivo`) escucha los avisos de `campanas/<id>/estados` y `campanas/<id>/recompensas` y, para los personajes que maneja este
  usuario (`bnManejo`), los aplica con `editarPersonajeMapa` (`comun/recibidos.js`: estados al personaje o a su invocación; XP, DDE,
  despojos y trampas que vuelven). Antes quedaban esperando a que se abriera la ficha. En el duelo, `dueloAplicarEfecto` ya no deja «a
  mano» a una invocación: el estado va con el mismo aviso (`fichaId~invId`) y la cura con `dueloCurarInv` (js/13, transacción sobre la
  parte `invocaciones`, como `danioInv`).
- **Creeps por mapa, no por grupo** (2026-10-02, pedido del dueño; `comun/creeps-mapas.js`): el 🎭 del GM tiene **«👹 Traer los creeps de este
  mapa»** (`traerCreepsDelMapa`, `creepsDelMapa`: los que GM Tools tiene en ese mapa) en lugar del submenú de grupos; el panel 🗺 Mapas muestra
  cuántos creeps tiene cada mapa con **«Traer sus tokens»** (`creepsDeMapaHtml`). «Vincular a un creep» lista por mapa (este primero, la
  Reserva, los demás). Crear o vincular un token de un creep de otro mapa lo **muda a este** (`creepLlegoAlMapa`: `sc.mapa` con
  `modificarCreep`, que ahora también escribe `mapa` en lo público, y su token se va del otro mapa). El auto-vínculo por nombre del duelo
  prefiere los creeps de este mapa. Se sacaron `enlacesGM`, `escucharEnlaces` y los grupos del panel de Mapas.
- **Cabecera por rol** (2026-10-02, pedido del dueño): `#estado` dice «Partida · GM · Usuario» para el GM y «Partida · Personaje · Usuario» para un
  jugador (`actualizarCabecera`, js/01, con `barraTextoRol` de `comun/barra.js`; el personaje es `fichaPrincipalId`: el de su token en el
  mapa que se ve o su primera ficha). Se rearma al llegar miembros, fichas y tokens.
- **Tanda 6 del paso a paso** (2026-10-02, `../docs/plan-paso-a-paso.md`): **＋ Token nuevo** (`abrirTokenNuevo`, js/09: Qué es · Cuál · Cómo se ve ·
  Dueño · Listo; el jugador ve «⬇ Traer a … ya») y **Editar token** (`abrirEditarToken`, desde el ✎ del HUD: Vinculado a · Cómo se ve · Dueño, Guardar
  siempre, «Sacar del mapa» en el pie) en la ventana común; **＋ Nuevo mapa** con `comun/asistente-mapa.js` (los creeps marcados se mudan con
  `modificarCreep` + `CreepsMapas.mudarTokens`). El mapa carga `comun/paso-a-paso.js` de entrada (ya no como pieza). Se sacaron `#nuevo-token-capa`,
  `#editar-token-capa` y `#bn-editor` (el editor común de la Botonera nueva abre la ventana común adentro del recuadro).

- **Por la espalda** (2026-10-03): `porLaEspalda(atq, def)` (js/13) — quien ataca está en sigilo (`enSigilo`) y en la cuña ciega del defensor (la misma de la visión, `VISION_CUNA_CIEGA`: el casillero justo de atrás). Se pasa a `Duelo.crear` en el ataque normal (en un try: nunca traba el ataque). Ver `comun/CLAUDE.md`.

- **Duelos en la Crónica** (2026-10-03, P151): `dueloPasoCronica` (js/16) recibe los pasos de un duelo que esta pantalla no tiene abierto (hook `paso` de `Duelo.escuchar`, js/14) y arma una tarjeta por duelo en `#momentos-feed`, con un renglón por paso (`lineas`; el último resaltado). Es local, no escribe nada.

- **Demora en el duelo** (2026-10-03): `dueloDemora(tokenId)` (js/13) baja al golpeado 1 lugar en `mapa/iniciativa` (como el ▼ del GM, el turno sigue con quien lo tenía; `guardarIniciativa` ahora devuelve si pudo). A mano si es su turno, si ya actuó y quedaría después del que tiene el turno, o si no está en el orden.

- **Trampa de muro** (2026-10-03, pedido del dueño): una trampa con `muro` adentro del JSON de `trampaEstado` ({largo: 3 | 5, turnos}; `TokensAuto.muroNorm`) levanta al dispararse una forma Sólida y fijada **delante de quien la pisó**, según hacia dónde caminaba (`trampaPendiente.desde`, js/06): 3 = el frente y las dos diagonales de adelante, 5 = además los costados (`trampaCeldasMuro`, `trampaLevantarMuro`, js/08). Se va sola a los turnos (4 si no dice); deja libres las casillas con un token o ya sólidas. Sin campos ni reglas nuevas.

- **Caer en una trampa, paso a paso** (2026-10-04, pedido del dueño: «con su momento para cada tirada y su anuncio de cada resultado»; «que lo
  tire la víctima»; `js/19-trampa-paso-a-paso.js`): al dispararse, `trampaAplicarEfectos` (js/08) ya no resuelve nada: crea un momento por
  afectado (`trampaMomentoNuevo`, tipo `trampa`, `datos.fase` = salva → dano → estado → fin). Lo resuelve la pantalla de quien maneja a la
  víctima (`trampaMeToca`: su dueño, el GM con 🎮 el control, el GM para un creep) en el cuadro del duelo (`AvisoCombate.mostrar` con `clave`):
  «🎲 Tirar Evasión (fórmula)» → los dados ruedan y recién quietos se anuncia («Evasión 3 contra 7 → no la esquivó»); «🎲 Tirar el daño» → se
  anuncia la tirada y queda el paso `dano-aplicar`: «💔 Aplicar el daño (N)» (2026-10-17, dueño: un clic para que el jugador se entere) lo
  descuenta y lo anuncia (Defensa, escudo, Invulnerable, «✔ ya se descontó de la vida (A → B)»; la de un creep no se muestra); lo que le deja se aplica solo y dice cómo soltarse; al final el
  cartel grande y «Entendido». Cada paso se escribe en el momento (`datos.pasos`, `datos.lineas`) y el resto lo sigue en la Crónica renglón por
  renglón. Un paso se toma con una transacción (`datos.tirando`). Cerrar el cuadro sin terminar deja la tarjeta en la Crónica con «🪤 Seguir»;
  el GM puede resolver por un jugador que no está con «🎲 Tirar por él». En una trampa de área, cada afectado tira su propio daño. Sin reglas
  nuevas (`momentos.datos` es libre). Probado en vivo (creep, personaje ajeno con «Tirar por él», cerrar y «Seguir»).
- **El Anuncio y cada efecto en su momento** (2026-10-04, dueño): la ventana del centro se llama **el Anuncio** (antes «el Aviso»; la esquina sigue
  siendo **la Crónica**). En una trampa cada efecto tiene su paso: `datos.fase` = empuje → salva → dano → estado → mano → muro → zona → fin; los
  pasos sin tirada (`TRAMPA_INFO`) tienen «▶ Seguir» (el estado se aplica al apretarlo). **Pilar** (`muro.largo` 1) y muros con un token encima:
  `trampaLevantarMuro` crea un momento «Sale despedido» para ese token (`trampaMomentoEmpuje`): tira 1d6 (las 6 vecinas en ronda desde el frente,
  `trampaVecinaLibre`), se mueve y recibe 1d6 directo; sin vecina libre, esa casilla queda sin muro. Probado en vivo.
- **Terreno lento** (2026-10-04, dueño: arena movediza): una trampa ya disparada con `lento: N` adentro del JSON de `trampaEstado` hace que cada paso
  que **sale** de una de sus casillas cueste N No2 (o lo de siempre si es más, como Rengo). `lentoEn(col, fila)`, `costoPasos(ruta, porCasillero)` y
  `costoRuta` (js/04); los usan el costo de la ruta (`rutaPendiente.costo`, js/06), el cartel y el cobro (js/08: «salir de la arena cuesta más»), los
  numeritos de la estela y la esferita de No2 (js/05). Solo en modo combate (en narrativo moverse no cuesta). La Arena movediza: Inmovilizado 1 turno,
  🔓 Soltarse con Fuerza 6 (1 No2; si falla, se hunde: +1 turno) y, ya libre, 2 No2 por cada paso que sale de la arena.

- **😵 Confusión, automatizada** (2026-10-04, regla del dueño; `js/20-confusion.js`; el Anuncio pide antes «anunciá en la Mesa tu intención de acción»: con «al azar» hace esa misma acción contra el objetivo que toque): en modo combate, un token con Confusión (marca `confusion`
  del estado; el resumen público de la ficha la publica) que intenta su **primera acción del turno** —soltar una ruta (`rutaSoltada`, js/06) o
  apretar una acción de la Botonera nueva o de las Acciones (`confusionEsAccion`: atacar, una habilidad, un consumible, levantarse, soltarse,
  sigilo; **las defensas y las tiradas sueltas no**)— ve antes el Anuncio «Estás confundido: tirá antes» y tira 1d4: 1 decide el GM, 2 pierde el
  turno, 3 objetivo al azar entre los tokens que ve (numerados en el mapa, `dibujarConfusionNumeros`; dado común más chico que alcance, se repite
  lo que se pase), 4 actúa normal. **Una vez por turno** (`token@Mantenimiento`), el resultado vale todo el turno: queda en un momento
  `tipo: 'confusion'` (lo ven todas las pantallas, `confusionMomento`; una pantalla que abre después lo busca, `confusionBuscar`). Con 4 o 3, «Seguir»
  hace la acción (la ruta, o vuelve a apretar el botón: `confusionReclic`/`confusionPase`); con 1 o 2 avisa y deja «Hacerlo igual». Lo que pasa con
  el objetivo al azar se resuelve a mano. Solo en el mapa (la ficha suelta y GM Tools no preguntan). Probado en vivo con un creep.
- **Quemadura** (2026-10-04): estado estándar, 2 de daño por turno, 3 turnos; reaplicarla solo reinicia los turnos; la Res. fuego le resta a cada
  turno (`Combatiente.pasarTurnoEstados`, `resFuego`).
- **Anuncio de una trampa: daño primero y qué se resiste** (2026-10-04, norma general del dueño): si la salvación resiste solo el efecto
  (`que: 'efecto'`), el orden es daño → resistir (`trampaDanoPrimero`, `trampaFaseInicial`); el paso de la tirada dice «Para resistir: Parálisis»
  y el botón «Tirar Res.CC para resistir Parálisis» (`trampaQueSeResiste`). El cartel de una zona también nombra lo que se resiste. Un salto de la
  Descarga que llega con otro Anuncio abierto espera en la fila y su rayo se ve al cerrarlo, 2,5 s antes de su Anuncio (`rayoPendientes`).

- **`js/21-chance.js`** (2026-10-04, piernas y pies): las mecánicas «con chance» (stat en %, 1d6). `chanceDe(t, stat)` (el % de un token: creep por sus
  datos, personaje por su resumen), `chanceCartel(o)` (el cartel paso a paso con su tirada: nunca en silencio — Crónica y Mesa), y **Recuperarse rápido**
  (revisa cada 1,5 s los tokens que maneja esta pantalla; a un estado que traba NUEVO, cartel y, si sale, 1 turno menos). Lo usan la Retirada limpia
  (js/17) y el paso a paso de las trampas (js/19: Reflejos de mangosta, Inamovible). En js/04: `marcarMovido` / `seMovioEsteTurno` / `window.mapaSeMovio`
  (Lento y Pasos de baile) y `lentoRecargo` (el primer casillero doble).
- **Invocaciones iguales en el mapa** (2026-10-04, dueño): `resumenDeInv(t)` (js/04) lee lo que la ficha publica de cada invocación; con eso se
  mueven pagando No2 (`costoMoverInv`, `gastarNitrosInv` — `gastarNitros` deriva solo a la invocación si el id lleva `~`), con Lento y Pasos gratis,
  y les valen las chances (`chanceDe`), Recuperarse rápido y Pisada atenta (también a los creeps). **Reflejos de mangosta = dodge roll**: fase
  `reflejos-dodge` de js/19 (`trampaPasoDodge`: elegir casilla a 1–2, pagar el movimiento; afuera de la trampa la esquiva; «✋ No me tiro»).

- **Menú del token en dos niveles** (2026-10-06, dueño): al seleccionar un token se ve solo lo del combate (vida, SP, No2, ◎ estados,
  ⚡ Botonera/Acciones y **⋯**); el **⋯** muestra el resto (🪪 tarjeta, 📜 ficha, ⚙ ajustes, 🦶 mover libre, 👁 ocultar, 🛡 equipo y **↩**,
  que vuelve). `hudNivel` / `hudPonerNivel` (js/10; va en la firma del HUD). El clic en un token y seleccionar otro vuelven a lo del combate.
  **El clic derecho NO se usa para esto** (dueño, el mismo día: «dejemos sólo esa ruta»): sigue siendo ping y cancelar.

- **Titilando** (2026-10-06, `js/22-titilando.js`): `tokenTitila(t)` (cualquier estado invulnerable) hace que el token prenda y apague en el dibujo (js/05, cada 260 ms). Titilando lo ponen solo los efectos que reviven (✚ Revivir, el Ankh; ver comun/CLAUDE.md). **Una cura no levanta a un caído**: `dueloCurar`/`dueloCurarInv` devuelven `caido` sin curar; el círculo de vida del token, si se le sube la vida a un caído, pregunta «¿Cambiarle la vida igual, a mano?» (lo decide la mesa) y, si sigue, `cambiarVidaPj(…, levantar)` lo saca de inconsciente.

- **Reflejos de mangosta, antes del disparo** (2026-10-06, dueño, P164; `js/23-reflejos.js`, reemplaza a la chance y el dodge que estaban dentro del paso a paso de js/19): al pisar una trampa, `trampaResolver` (js/08), si quien la pisó tiene Reflejos, llama a `trampaReflejosAntes` ANTES de marcarla disparada: el Anuncio dice «pisó una trampa» sin nombrarla; tira la chance de Reflejos (si no es siempre), Evasión contra la dificultad de la trampa (`trampaDetectar`, 8 si no tiene) y, si llega, el dodge roll (casilla libre a 1 o 2, paga el movimiento). Después se dispara: `trampaAfectados(t, el, celda, esquive)` solo lo cuenta si sigue dentro del alcance (la casilla pisada, la flor o las casillas de la trampa); si quedó afuera, «¡Zafó!» en la Crónica y la Mesa, y el teleport no se lo lleva. Si no llega o no se tira, se dispara donde está. Las chances de js/21 y la de Inamovible muestran el dado que toca (ya no siempre 1d6).

- **Versiones de lo que carga la Botonera nueva** (2026-10-06, error repetido): `js/11` y `js/12` cargan piezas de `comun/` con su propio `?v=` (`BN_PIEZAS`, `ED_PIEZAS`…). Al cambiar una de esas piezas, `bump.py` actualiza el número adentro de js/11, pero **hay que subir también el `?v=` de `js/11` (y de js/12) en `mapa.html`**: si no, el navegador sigue usando el js/11 viejo, que pide las piezas viejas.

- **Bolsillo de emergencia** (2026-10-06, `js/24-emergencia.js`): en modo combate, cada pantalla mira la vida de lo que maneja (sus personajes; el GM, los creeps) con `emergencia` > 0; al cruzar el 25 % hacia abajo, se toma sola la mejor poción del cinturón (sin No2; `editarPersonajeMapa` / `modificarCreep`), lo cuenta en la Mesa y la Crónica (de un creep, sin números) y marca `emergenciaUsada`; al volver a narrativo, la marca se libera. Ninguna pieza del catálogo lo trae todavía (es de Raro).

- **Anillos al empezar y terminar el combate** (2026-10-06, `js/25-anillos.js`): cada pantalla, con lo que maneja, al estar en modo combate y sin `anillosDados`: pone la Cáscara protectora, pregunta el elemento del Cambiante (cartel) y da los estados de atributo (botón 💍 abajo a la izquierda, como la Polilla: `renderImpulsoBoton`/`usarImpulso`); absorbe la primera Armadura rota (`absorbeUsada`); al volver a narrativo saca los estados `anillo` y libera las marcas (y `primeraSangreUsadas` de js/13). `js/07` cuenta los casilleros de cada token por ronda (`window.mapaCasillerosRonda`, el Paso fantasma); `js/13` calcula `quietoDe` (Pulso quieto / Foco) y `primeraSangreDe` al crear el duelo.

- **✚ Revive** (2026-10-06, `js/22-titilando.js`): `elegirCaidoParaRevivir({fichaId, bando, rango, pct, item})` abre el cartel «¿A quién revivís?» con los aliados caídos a `rango` casillas o menos (`caidosParaRevivir`: personajes inconscientes que no murieron del todo; para un creep, otros creeps en 0) y `revivirElegido(c, pct, origen)` lo revive (un personaje por aviso a su pantalla; un creep directo con `modificarCreep`, con Titilando). Lo usan el Consumir de la Botonera nueva (js/11) y el de las Acciones de un creep (js/12). Sin nadie a tiro, no se gasta.

- **Escudos de Buena calidad** (2026-10-06, `js/26-escudos.js`): `muroDe(t)` (Muro de escudos: lo suman `danioCreep/Pj/Inv` como el Guardián, con `muroAviso` en la Crónica), `dueloEmpujon(d)` (el hook `bloqueado` de `Duelo.escuchar`, js/14: baja al atacante con `dueloDemora`), `orbeCustodioMapa(o)` (lo llaman el `ui.custodio` de la Botonera nueva y `acUsarEspecial`) y `aliadosAlLado(t)`. El Orbe de absorción vive en `danioPj` (js/10): los llamados que traen daño mágico o elemental pasan `{magico: true}` (duelo, arma mágica, zonas, fuego, trampas, Rayo en cadena).

- **🗡 El arma en el piso** (2026-10-07, dueño; `js/27-armas-en-el-piso.js`): el Desarmado del duelo (Varita del manotazo; con `vuela`, la del desarme, 2 casillas al azar) deja el arma en el mapa como un elemento `arma: true` (`armaNombre`, `armaDe` = "fichaId|tipo", `armaItem` = el ítem en JSON), dibujado con 🗡 y su nombre (`armaDibujar`). A un personaje se le saca de su inventario (después de crear el elemento); un creep o una invocación conserva sus datos de arma y queda Desarmado, con su arma hecha ítem en el piso (`armaComoItem`, la del catálogo si se llama igual). **La levanta cualquiera que esté encima o al lado** (`armasCercaDe`, a 1 o menos; más lejos pregunta), por 1 No2, desde su Botonera (`bnLevantarArma`, `bnInvLevantarArma`) o las Acciones de un creep (`acLevantarArma`): se borra el elemento y el ítem pasa a quien la levantó; si estaba Desarmado, deja de estarlo y (un personaje) la tiene en la mano. Con su arma en el piso, el botón «Levantar el arma» sin ir no aparece (`armaPropiaEnElPiso`). **Reglas nuevas** (los 4 campos y que cualquiera borre un elemento `arma`): hay que pegarlas; sin eso, el arma queda a mano.

- **🪤 Desarmar trampas** (2026-10-08, dueño; `js/28-desarmar-trampas.js`): el talento «Desarmar trampas» (en los Talentos del personaje; la ficha
  publica su tirada en `resumen.desarmaTrampas` y prende `pisadaAtenta`) detecta trampas como la Percepción aumentada, solo trampas. Si la
  encuentra (js/16), el cartel ofrece «🪤 Desarmarla» (en combate 1 No2): la tirada del talento contra `trampaDetectar` (común 8); si llega, la
  trampa sale del mapa y pasa a su mochila como consumible (`trampaComoItem`: la del ítem que la colocó o una armada con los datos del
  elemento; también las mágicas); si no, sigue ahí. Al terminar el combate (cuando se cierra el botín), `desarmarAlTerminar` le pregunta a quien
  maneja un personaje con el talento por las trampas rivales que quedaron: una tirada por trampa, sin No2; la que no desarma, se rompe.
  En combate, **fallar es perder** (dueño): si falla la Percepción o el desarme con una trampa, no vuelve a intentarlo con esa (`trampaIntentoPerdido`),
  tampoco al terminar el combate. **Fallar el desarme en combate** (dueño, 2026-10-08): 1d10, 1–7 se rompe, 8–10 se dispara sobre quien la desarmaba.
  Al terminar el combate se pregunta «¿Querés detectarlas?»: Percepción por cada trampa (`desarmarDetectar`) y, la que encuentra, el desarme.
  **Lo propio sin usar → despojos** (2026-10-08): la Polilla activa (`polillaAlTerminar`, js/25) y las trampas propias (`Recibidos.trampasADespojos`).
  **Regla nueva** (cualquiera de la partida borra un elemento `trampa`): hay que pegarla.

- **🪤 La ficha redonda de una trampa** (2026-10-08, dueño; `trampaFichaDibujar` en `js/05-vista-y-dibujo.js`): quien ve la trampa (`puedeVerElemento`: su equipo, la descubierta, el GM, una luz) la ve además con una ficha redonda en su centro (`trampaCentro`) con un cepo de oso dibujado a mano (no hay emoji de cepo): borde dorado armada, roja con ✖ disparada. Reemplaza el ⚠ / ✖ que había. La superficie dorada y la flor celeste siguen igual.
- **Atajos de teclado y campos de la Botonera nueva** (2026-10-08): adentro de un recuadro aislado `e.target` es el recuadro, no el campo, así que el mapa tomaba
  como atajos las letras escritas en el buscador de la tienda. `escribiendoEnCampo(e, sel)` (js/06) mira `e.composedPath()[0]`. Un atajo nuevo de teclado: chequearlo
  con eso.

- **✊ Piedra, papel o tijera** (2026-10-08, pedido del dueño; `comun/ppt.js`): botón `#btn-ppt` arriba a la derecha (junto a 📏 y 🪙), para
  jugadores y GM: elegís contra quién (otro jugador o el GM) y para qué. A los dos les aparecen las tres manos en triángulo y el resultado
  cuando eligieron los dos; la Mesa y la Crónica lo cuentan. `PPT.iniciar()` en `arrancarEnVivo` (js/14). El botín usa lo mismo para disputar
  un ítem: ver `comun/CLAUDE.md` (ficha-botin.js). En js/11, los clics del botín: `data-botin-tomar` (reclamar), `-disputar`, `-soltar`, `-ppt`.

- **🎭 Acción incierta y creeps sin revelar** (2026-10-09, idea de Pablo del 30/9; `js/29-accion-incierta.js`). Para los jugadores: un creep que
  todavía no vieron no existe (ni en el orden de turnos ni en la Mesa ni en el «Empieza el turno de…»); cuando lo ven por primera vez, el mapa
  del GM le pone `revelado: true` al token (`inciertaRevisar`, cada 1,5 s, solo en el mapa publicado; `visibleParaJugadores(t)` = la unión de
  lo que ven los personajes) y desde ahí su lugar en el orden no desaparece aunque se esconda (sin el 🥷 para los jugadores). Ocultarlo con el
  👁 del HUD le saca la marca. **La Mesa**: `mesaFiltrar(docs)` (lo llama `comun/mesa.js` antes de dibujar) decide una vez por línea
  (sessionStorage) — lo de un creep que no se ve: «🎭 X está realizando una acción incierta» si ya lo conocen, si no nada; moverse no se
  anuncia. **Colocar una trampa** deja una línea `incierta-pj` / `incierta-creep` (`TokensAuto.colocarTrampas`): su bando ve el detalle, el
  rival «acción incierta» si quien la puso está a la vista (un creep conocido, aunque no se vea). El consumo de un creep escondido va a la
  Mesa con su nombre (`anunciarConsumo(a, oculto, quien)`, js/21) para que el filtro decida. Regla nueva: `revelado` en `tokenValido`.
  Limitación: la ficha suelta y GM Tools no filtran (solo el mapa sabe qué ve cada uno).
- **👆 Estados al pasar el mouse** (2026-10-09, pedido del dueño; `js/30-hover-estados.js`): con el mouse quieto un momento (350 ms) sobre un token que
  se ve, un cartelito al lado del puntero lista sus estados (nombre en su color, turnos, escudo y stacks, descripción corta). Mismos datos que el
  resumen público (el escudo de un creep, solo el GM). Se esconde al arrastrar, hacer clic, usar la rueda o salir del mapa.
- **📋 Copiar y pegar un token** (2026-10-09, pedido del dueño; `js/31-copiar-token.js`, solo el GM): Ctrl+C con un token seleccionado, Ctrl+V lo pega donde
  está el mouse. Un creep pregunta «¿Querés crear su ficha?»: sí → `duplicarCreepDesdeMapa` crea un creep nuevo «… (copia)» con lo mismo que guarda GM
  Tools (lo público con su firma, la ficha privada y la imagen; GM Tools lo levanta solo) y el token queda vinculado; «Solo el token» → un token sin
  ficha (NPC). Un personaje se pega sin vincular. Del lado de GM Tools, al crear, duplicar o agregar un creep que queda en un mapa pregunta si
  crear su token (`ofrecerTokenEnMapa`, gm-toolset/js/09).

- **🏹 Línea de tiro** (2026-10-09, dueño; `js/32-linea-de-tiro.js`): al atacar con un arma de rango, mientras se elige el objetivo se dibuja una línea
  recta desde quien dispara hasta el mouse (verde libre, ámbar roza, roja tapada, con la distancia), con las casillas que la tapan marcadas
  (`tiroPreview`, `dibujarTiroPreview`). La tapan los Sólidos y cualquier token que se vea, aliado o rival (`lineaDeTiro`); la línea se mira corrida
  apenas a cada lado: si un lado está libre y el otro no, «roza». Al elegir un objetivo tapado o rozado (`tiroRevisar`), el Anuncio pregunta: «Tiro
  alto (PdG −2)» si el arma lo tiene, el objetivo está a 4+ y solo tapan tokens; «Ignorar obstáculo» (lo decide la mesa), con línea roja en la Mesa; o
  «Elegir otro». Los objetivos en la **distancia ideal** del arma brillan con un anillo celeste (`objetivosIdeal`, `tiroResaltarIdeal`) y el bono
  viaja al duelo en `cfg.tiro`. Los resaltes se rehacen cada vez que se vuelve a elegir (`resaltar()` en `dueloElegirObjetivoMapa`).

- **🧱 Paredes de línea fina y 📐 el lápiz en rectas** (2026-10-10, pedido del dueño; `js/34-paredes.js`): el lápiz suma el estilo **📐 En rectas**
  (como los polígonos de Paint: cada clic suma un punto y una recta desde el anterior; doble clic o Enter termina, clic en el primer punto cierra la
  figura, Retroceso saca el último, Esc descarta; con **🧲 Imán**, prendido por defecto, cada punto se pega a la esquina de hexágono más cercana). Se
  guarda como un trazo más con `recto: true` (sin suavizar). **Cualquier dibujo permanente (a mano alzada o en rectas) puede ser una pared**
  (`colision: true`, solo el GM): la casilla «🧱 Con colisión» del lápiz o el botón 🧱 del dibujo seleccionado (del lado opuesto a la manija de
  rotar). Una pared no ocupa casilleros: corta el paso y la vista **entre** casilleros — `paredCorta(a, b)` mira si la línea entre sus centros la
  cruza. La usan `lineaLibre` (la vista, conos, rango, visión: `sinParedes` para la visión «sin sólidos» de los creeps), `extenderRuta` y el soltar
  del arrastre (el token se choca), `lineaDeTiro` (js/32) y el vuelo de una flecha (js/33). `solidosFirma()` incluye `paredesFirma()` para que los
  cachés de la visión se rehagan. Se ve con un borde oscuro (la línea roja cortada de encima se sacó el 2026-10-27, dueño: «con los bordes negros de contraste alcanza»). Reglas nuevas (`recto`, `colision` en `trazoValido`; la colisión
  la crea o la cambia solo el GM): hay que pegarlas.

- **🏹 Flechas especiales** (2026-10-09, dueño): atacar con un arco con flechas en el carcaj abre «¿Qué flecha?» (`bnElegirFlecha`, js/11); la
  elegida va en `ataque.flecha` y se gasta (con su No2) justo antes de crear el duelo (`msg.alDisparar` → `bnDispararFlecha`). **Si erra**
  (`js/33-flechas.js`, hook `flechaErrada` del duelo, en la pantalla de quien disparó): **queda en el piso siempre**, en la casilla más lejana de su
  alcance siguiendo la línea del disparo; si choca contra un Sólido o la Colisión en el camino, moneda: 1 se rompe, 2 cae justo antes. Queda como un
  elemento `arma` (se levanta como un arma, js/27; se dibuja con 🏹). La Perfora de la flecha la aplica `dueloAplicarDano` (js/13): desde el 2026-10-10, N puntos del golpe pasan siempre la Defensa.
  **🦶 Moverla (o un arma del piso)** (2026-11-27, dueño: «quise moverla y no encontré cómo, debería poder hacerse con mover libre»): va `fijado`,
  pero el GM y quien la dejó (`puedeManipularElemento`) la arrastran con el mouse, sin No2 (js/06: `objetoPiso` no panea; al soltar sin moverla,
  `levantar` pregunta si la levanta como antes —`armaClicLevantar` ya no la toma si esta pantalla la puede mover—). Debajo de un token que esta
  pantalla no mueve, el clic va al objeto (`armaMovibleEn`, js/27). Seleccionada: contorno punteado (`armaDibujar(el, z, sel)`) y el cartel dice
  «la tiró X» (una flecha) y «🦶 Para moverlo, arrastralo con el mouse». Sin reglas nuevas (`origen` ya lo cambian el dueño y el GM). Dudas: P369.
  Probado con clics en «Prueba · General» (J1 la arrastra, también desde debajo de un token ajeno; J2 no puede; el GM sí; el clic que pregunta).

- **🏹 Mecánicas de arco al apuntar** (2026-10-11, `js/35-arcos.js`): después de la línea de tiro y la apuntada, `arcoBonos(mio, t, ataque, tiro)`
  suma al `tiro` del duelo el Largo alcance (más allá del alcance; los objetivos brillan hasta `Combatiente.alcanceMaximo`), la Emboscada
  (`emboscadaUsadas`, se libera al volver a narrativo en js/25), Matabestias (`vinculo(t).tipoCriatura`, que lee js/09), Contra el Marcado
  (`marcado(t)`) y Espalda a distancia (`arcoPorLaEspalda`: todas las casillas de `tiroCeldas` en la cuña ciega). `arcoTensar(ataque, msg, tiro)`
  pregunta Tensar si quien dispara trae `msg.alTensar` (la Botonera nueva: `bnTensar`, js/11). La Afinidad elemental se aplica a la flecha en js/13.
- **💪 Empower** (2026-10-12, Support; `js/37-empower.js`): en combate, el personaje que maneja esta pantalla y tiene la habilidad (`resumen.empower`)
  ve el botón fijo 💪 (`Flotantes.empower`, arriba como la Polilla; el brazo hace fuerza). `abrirEmpower(tokenId)` lista las tiradas a las que se le
  puede sumar +3 (la de cada lado de un duelo reciente de vos o un aliado dentro de tu Rango, `Duelo.tiradaSumable`; si no, su última tirada de la
  Mesa) con su costo (2 SP + 1 por cada Empower que ya lleva esa tirada; Flash: 4 + … en turno ajeno, `ConfirmarTurno.flash`); `empowerUsar` cobra
  el SP (`editarPersonajeMapa`) y suma con `Duelo.sumarATirada(…, 'Empower')` (el duelo se vuelve a resolver). El Ejecutar de la Botonera abre lo mismo.
- **⟳ Pasar de ronda** (2026-10-12, dueño; antes «⟳ Mantenimiento», mismo botón `#btn-mantenimiento` y mismo `pasarMantenimiento`): en combate
  con la lista de turnos armada **no aparece** (`mantBotonActualizar`, js/04): ahí la ronda la pasa sola ▶ Siguiente al dar la vuelta, y apretarlo
  además le contaba un turno de más a los que no están en la lista. Fuera de eso (narrativo, o un combate sin la lista) es como corre el tiempo.
- **⏳ Pasar de día** (2026-10-12, `js/41-dia.js`): el GM aprieta «⏳ Pasar de día» (caja del Mantenimiento) → `campanas/<id>/mapa/dia` = {dia,
  manual} sube 1; la cabecera muestra «☀ Día N» (`actualizarCabecera`, js/01). Cada pantalla, para lo que maneja (`bnManejo`), aplica
  `FichaMantenimiento.descansar(S)` (vida, SP y No2; terminan los estados con turnos; `S.reparadoTalento` a 0; sus invocaciones) una sola vez
  (`S.diaAplicado`); el GM termina los estados con turnos de sus creeps con token y repone la góndola (`tienda/stock.gondola`). «✎ Corregir el día»
  (`manual: true`) solo cambia el número.
- **🧚 Golpe de suerte (ex «Re-roll»)** (2026-10-12, Support; `js/39-reroll.js`, absorbió a Afortunado): botón fijo 🧚 (`Flotantes.reroll`, `resumen.reroll`; una copia
  vieja de Afortunado con `suerte` cuenta igual); `abrirReroll` lista las tiradas recientes tuyas o de un aliado en tu Rango que se puedan cambiar y
  `rerollUsar` cobra 2 SP (Flash, 4 en turno ajeno; sin No2) y llama a `Duelo.enyetarTirada(id, lado, 'mejor')`: queda la más alta (marca 🍀).
  **Desde el 2026-11-27 se llama «Golpe de suerte»** (el nombre visible; los ids internos —`support-reroll`, `reroll`, `abrirReroll`, `rerollUsar`,
  `#reroll-flotante`— siguen igual). Antes de cobrar, `confirmarTurnoListo()` (js/11) carga `comun/confirmar-turno.js` si la Botonera todavía no lo
  trajo: sin eso, el Golpe de suerte, el Empower (js/37) y Desarmar (js/62) fallaban («ConfirmarTurno is not defined») si quien los usaba no había
  abierto antes su Botonera.
- **🦋 La Polilla revoloteando se ve** (2026-10-12, dueño): `polillaRevolotea(est)` / `dibujarPolillita` (js/05): una polillita celeste da vueltas
  alrededor del token mientras dura el estado.
- **🐈‍⬛ Enyetar** (2026-10-12, Debuffer; `js/38-enyetar.js`): botón fijo como Empower (`resumen.enyetar`, `Flotantes.enyetar`); su menú lista la
  tirada más reciente de cada enemigo a tu alcance que se pueda cambiar y ejecuta la habilidad contra él sin marcarlo (`bn.objetivoFijo` →
  `dueloElegirObjetivoMapa({objetivoFijo})`). Si gana la maldición, el efecto «Enyetar» (js/13 → `enyetarAplicar`) llama a `Duelo.enyetarTirada`
  (repite los mismos dados, queda la peor, el duelo se vuelve a resolver) y publica la tirada repetida en la Mesa.
  **😈 La pausa (2026-11-27, P363 parte A):** elegir la tirada (`enyetarElegir`) pone el duelo en pausa con `Duelo.yetaPausar` (`ataque.yeta`: quién,
  a quién, qué tirada) y recién ahí ejecuta la habilidad; si no se puede ni abrir, `Duelo.yetaSeguir`. La lista sale de `Duelo.tiradasEnyetables`
  (también las tiradas de habilidades; una por lado de cada duelo; avisa «ya terminó, pero…»; `enyetarCandidatos(yo, {incluirCerrados})` para la B).
  `enyetarAplicar` busca el duelo en pausa de quien la echó contra ese enemigo y repite **esa** tirada (`enyetarTirada(id, lado, 'peor', {campo,
  yeta: true})`, que saca la pausa); sin pausa, ✋ a mano (ya no adivina «la más reciente»). Lo demás de la pausa (el cartel, «▶ Seguir sin la yeta»,
  qué frena, quién la levanta) está en `comun/duelo.js` (ver comun/CLAUDE.md). El 🧿 Mal de ojo (js/60) usa la misma lista y repite el `campo` elegido,
  sin pausa. Probado con clics en «Prueba · General».
- **🎯 Mecánicas de ballesta al apuntar** (2026-10-11, también en `js/35-arcos.js`): alcance con caída, apuntada firme (`seMovioTurnoAnterior`, js/04:
  ahora se guardan los movimientos de este turno y del anterior), tirador de apoyo (`arcoAliadoPegado`), remate (`arcoQuieto`) y el +1 dado del primer
  disparo (`primerDisparoUsados`). La Remachadora la lleva el mapa del GM (`remachadoraCuenta`, `remachadoraPerfora` en `dueloAplicarDano`, js/13;
  `remachadoraErro` desde el hook del duelo, js/14) y la Punta de diamante también (contra Defensa 12+). El Cargador, en `bnDispararFlecha` (js/11,
  `cargadorUsados`); el virote recuperable, en `flechaErrada` (js/33). Todo se libera al volver a narrativo (js/25).
- **🏹 Proyectil perforante** (2026-10-13, Shooter; `js/42-perforante.js`): un ataque con `perforante` (la Ejecución «con tu arma» de la skill,
  `Combatiente.ataqueConArreglos`) al terminar, en la pantalla de quien disparó (hook `disparoResuelto` de js/14, junto a `arcoResuelto`), sigue la
  línea más allá del blanco con `flechaLinea` (js/33) hasta el Rango (`rangoDeToken`): un Sólido o una pared lo frenan; el primer token que se ve
  (`tiroTokenVisible`, aliado incluido; un caído no, `iniciativaFueraDeJuego`) recibe un segundo duelo con `pdgCompartido` = la tirada del primero y
  `sinEfectos` (sin la flecha). Pegue o no al primero. La Mesa cuenta a quién atravesó.
- **🌀 Remolino** (2026-10-13, Warrior; `js/43-remolino.js`): una onda con `giro` (`Combatiente.habEjecucion` → `hab.giro`). En `dueloElegirAreaMapa`
  (js/13), antes de lanzar, `ondaConGiro` pide una casilla al lado (o la propia: sin moverse), mueve el token gratis (sin No2 ni oportunidad) y lanza
  con `otro` = la casilla de salida: los objetivos son los de al lado de las dos posiciones. Si la casilla no sirve o se cancela, gira sin moverse.
- **🏃 Sprint** (2026-10-13, Asalto): el estado Sprint (`sprint` = casilleros pagos que quedan, publicado en `resumen.estados`) entra en
  `costoMoverDe` de un personaje (`sprint`) y en `costoPasos(…, sprint)` (js/04): los primeros casilleros pagados, después de los gratis, cuestan solo
  el recargo (Rengo, terreno lento). Al confirmar el movimiento (js/08), `sprintUsar(t, n)` los descuenta del estado de la ficha (con
  `editarPersonajeMapa`; en 0, el estado se va). El Ctrl+Z no los devuelve. Solo personajes.
- **🌩 Tormenta arcana** (2026-10-13, Mago; `js/44-tormenta.js`): un área con `hab.tormenta` (y `soloDodge`). En `dueloElegirAreaMapa` (js/13),
  `tormentaRepartir` tira los proyectiles y reparte cada uno al azar entre los de adentro (rivales y aliados, sin caídos), lo cuenta en la Mesa y deja
  `hab.tormenta.cuenta`; solo entran a la cascada los que recibieron alguno. `areaCrearSiguienteSubDuelo` arma el daño de cada uno con
  `tormentaHabDe` (k × 1d4, directo). Cada sub-duelo arranca en el dodge roll (comun/duelo.js).
- **✨ Lo sagrado** (2026-10-13, Smite): una habilidad con `hab.sagrado` (`Combatiente.habEjecucion`) contra un creep de tipo no-muerto o demonio
  (`vinculo(t).tipoCriatura`) tira el doble de dados de daño: `sagradoContra(ataque, t)` en `dueloElegirObjetivoMapa` (js/13), con una línea en la Mesa.
- **🔁 Repetición** (2026-10-13, Shooter; en `js/35-arcos.js`): el estado Repitiendo (publicado como `repetir` = {quedan, hechos, arma, blanco}) lo
  lee `repeticionBonos` dentro de `arcoBonos` (+n PdG y +n dados del Tipo del arma en `tiro`) y `repeticionGastar` (js/13, junto a `arcoApuntarGastar`)
  cuenta el disparo en la ficha o corta la cadena si cambió el arma o el blanco.
- **🩸 Transfusión sanguínea** (2026-10-13, Debuffer; `js/45-transfusion.js`): mensaje `transfusion-habilidad` (`FichaAcciones.avisarZonaAlMapa`,
  `transfusionMapa`). `transfusionDeHabilidad` pide con dos `elegirDestino` quién da y quién recibe (personajes; fuera del Rango avisa y deja seguir),
  calcula el máximo con lo público (quien da queda en 1, quien recibe no pasa su máximo) y el cartel de cuánto; `transfusionAplicar` manda a cada uno
  el aviso «Transfusión» (`EstadosAplicar.encolarPj`, `vida` ±n —no `hp`: una pantalla sin recargar lo tomaría como «por turno»—), que aplica `FichaAcciones.aplicarEstadoRecibido` en la pantalla que maneja a cada uno.
- **⚡ Salto eléctrico, regla general** (dueño, 2026-10-13): `rayoCadena` (js/10) arma el camino a 4 casillas (`RAYO_SALTO_MAX`); `rayoCadenaAplicar(cadena,
  {callado})` lo recorre: cada salto, la mitad de lo que le entró al anterior (cadena[0].dano = lo que entró al primero), menos la Res. eléctrica; corta
  cuando no llega a 1 y devuelve los saltos que hubo. Lo usan el duelo (`dueloCadena`, con lo que entró; sin tope de `saltos`), la flecha que salta
  (js/33, con `magico.recibido`), el ⚡ del menú de vida y, aparte, la trampa Descarga (js/19: `danoEntro`). `dueloPorDano` (js/13): el estado según el
  daño que entró (`hab.dano.porDano`, Carga Elemental); el +50 % de fuego (`hab.dano.mult`) en `dueloAplicarDano`.
- **🪪 La tarjeta del creep, a medias** (2026-10-13): `hudDatos` (js/10) le da al GM los nombres de la ficha privada y a los jugadores lo publicado
  (de un creep vivo, solo qué es cada pieza, `CreepCalculo.tarjetaPublica`), con la nota «Se ve qué lleva; cómo es, recién al derrotarlo».
- **🕳 Bajo tierra: Excavar y Emerger** (2026-10-13, dueño, el Kobold tunelero; `js/46-bajo-tierra.js`): una habilidad con `excavar: true` (✨, sobre
  - **La tierra removida cuesta** (dueño, 2026-12-11): cada casilla de la estela del túnel (`t.tunel`) y la del montículo (el token bajo tierra) cuesta 2 No2 atravesarla (`tunelCostoEn` en js/46, que suma `lentoEn` de js/04: como la arena movediza, se cobra el paso que sale de ella). No paga quien está bajo tierra ni quien vuela. El montículo no tapa el paso (`celdasQueTapan`, js/06) pero en combate no se puede terminar encima («🚧 No se puede terminar encima del montículo de tierra»).
  - **Cooldown 1 al salir** (dueño, 2026-12-11): Excavar tiene cooldown 1 tal cual (`cdExacto`, sin el +1 de los creeps) que arranca al salir, atacando o con ⬆ Salir, también en modo SP (`excavarEsperaAlSalir` en js/46; `CreepCalculo.bloqueoHab` no se lo saca en modo SP): no se vuelve a meter hasta su próximo turno. Si cancela el ataque y vuelve abajo, queda en 0. Las guardadas antes se ponen al día solas (la migración de piezas, creep-calculo.js). La Excavar de jugador (Misceláneas) no tiene cooldown: queda como estaba.
  - **Excavar por piezas** (dueño, 2026-12-11, el Topo): la base «Excavar» (`excavar: true`, entrar 1 No2, salir gratis, cooldown 1 al salir) y piezas aparte con `piezaDe: 'Excavar'`, que la tarjeta muestra debajo con «↳ »: **Golpe subterráneo** (`emerger: {pdg: 3}`, Crítico +1, Rengo; cooldown 3 y 2 SP, `cdExacto`): desde abajo sale y pega, o recién salido (⬆ Salir en esa misma celda y ronda, `bajoTierraRecienSalido`); si se movió, ya no. Si sale y no pega, solo corre el cooldown de Excavar. **Temblor subterráneo** (`temblorAbajo`, ⚡ Flash, sin No2, cooldown 3 y 2 SP; dueño: «si tiene flash nunca cuesta nitros»): onda de radio 1 que deja Sentado (Fuerza contra Res.CC o Eva, sin daño) y después un d10 (`temblorAbajoSalida`, js/46): 1–4 sale (sin el bono del golpe), 5–10 sigue abajo. Las Excavar viejas con `emerger` se parten solas en base + «Golpe subterráneo» (creep-calculo.js).
  - **Excavar de jugador, con el temblor** (dueño, 2026-12-11: «la misma habilidad, pero para jugadores con el temblor y todo»): una sola habilidad (`miscelaneas-excavar`, con `temblorAbajo`); abajo, el botón pregunta «¿Qué hacés desde abajo?»: salir apuñalando (2 SP y lo de un ataque) o el Temblor subterráneo (2 SP, Flash, sin No2; sigue el camino de una habilidad común y el d10 va al lanzarse la onda: `alLanzar` en `dueloElegirAreaMapa`, js/13). Recién salido con ⬆ Salir, el botón da el golpe con su bono (`ui.recienSalido`, comun/ficha-acciones.js). Sin cooldowns; la copia de antes se pone al día sola (`migrarExcavarJugador`).
  - **La estela llega al montículo** (dueño, 2026-12-11: «terminan en contacto con el montículo»): la última casilla de la estela sigue hasta la del token y ahí lleva su medio tramo, debajo del montículo (`dibujarTuneles`, js/46).
  - **«Subterráneo»** (dueño, 2026-12-11): las piezas se llaman Golpe subterráneo y Temblor subterráneo (en el Topo, Zarpazo subterráneo); las guardadas «desde abajo» se renombran solas (creep-calculo.js). El Temblor subterráneo de jugador también es ⚡ Flash: sin No2, 2 SP en su turno y 4 en turno ajeno (`turnoAjenoSp`, comun/ficha-acciones.js).
  - **La tierra removida se ve** (dueño, 2026-12-11): cuesta 2 No2 **salir** de una casilla excavada (entrar desde una común, 1). Mientras se arrastra o espera confirmación, cada casilla de la ruta de la que sale por tierra removida (también la de partida) late en rojo con un cartelito «2 No2» (`tunelMarcarRuta`, js/46, desde js/05); al caminar, al dejarla flota «−2 No2» en rojo (`tunelFlotantesAnotar`, desde `caminataEmpezar` de js/157). Solo en combate.
  - **Zonas sobre alguien bajo tierra** (dueño, 2026-12-11): no se aplican solas; sale un cartel «está bajo tierra dentro de X… resolvelo a mano» para el GM y el dueño del token, una vez por zona, token y ronda (`bajoTierraZonaAviso`, js/46).
  - **Zonas sobre alguien bajo tierra** (dueño, 2026-12-11): ninguna zona le hace nada sola (`zonaEncolar`, js/08, lo deriva a `bajoTierraZonaAviso`, js/46): sale un cartel «está bajo tierra dentro de …: si lo afecta, resolvelo a mano» en la pantalla que lo resuelve (GM y dueño), una vez por zona, token y ronda.
  sí, sin tiradas) le pide al mapa `ui.excavar` (`CreepAcciones.terminarHab` → `excavarToken`): el token guarda `bajoTierra: true` (reglas:
  `tokenValido`). Los jugadores no lo tienen en `calcularDisposicion` y ven el pozo (`dibujarPozos`, js/05); el GM lo ve transparente encima. No se lo
  elige de objetivo (`dueloResaltarObjetivos`, el clic, el área, la línea, los misiles, js/13), no le llega el salto eléctrico (`rayoCadena`, js/10) y
  no da ni recibe oportunidad (js/17). Una habilidad con `emerger: {distancia, pdg}` (ataque con el arma; `pdg`: lo que suma a la Probabilidad de Golpe si sale de abajo, la Puñalada +1) en `acLanzarAtaqueDeHab` (js/12): si está bajo
  tierra, `emergerToken` pide la casilla de salida (libre, a `distancia` o menos del pozo; Esc = sigue abajo), borra `bajoTierra`, la tierra salta
  (`dibujarEfectosEmerger`) y sigue la elección del objetivo. `acEjecutarHab` avisa antes de cobrar: sin token, ya bajo tierra, o «no está bajo
  tierra: ¿usarla igual como un ataque común?». Hoy, creeps; personajes e invocaciones, pendiente (docs/pendientes.md).
- **👁 Pared que deja ver** (2026-10-27, dueño: «que una pared marque solidez, pero al mismo tiempo deje ver a través de sí»): el ⚙ de un dibujo que es pared
  suma (solo el GM) «👁 Deja ver a través»: `veTraves` del trazo. Frena el paso como cualquier pared, pero la vista no (`paredCorta(a, b, {vista: true})` desde
  `lineaLibre`, js/02: visión, conos, rango). Si además lleva «🏹 Deja disparar a través» (`disparoTraves`, dueño: «que sea una opción más»), la línea de
  tiro (js/32), las flechas (js/33) y el perforante (js/42) la cruzan (`paredCorta(a, b, {tiro: true})`); si no, la chocan. Y cualquier dibujo puede
  quedar con «◻ Solo la línea» (`sinRelleno`, dueño: «se ven las líneas, pero el relleno transparente»): la figura cerrada no se rellena. **Reglas nuevas**
  (`veTraves`, `disparoTraves`, `sinRelleno` en `trazoValido`): hay que pegarlas.
- **📌 Fijar un dibujo** (2026-10-14, dueño: «no veo el botón para fijar figuras al mapa, en particular líneas libres que marqué como sólidas»):
  un dibujo permanente del lápiz (a mano alzada o en rectas) seleccionado muestra un 📌 (js/34, `dibujarBotonPinTrazo` / `clicBotonPinTrazo`,
  a 90° de la manija). Fijado (`fijado` del trazo; reglas: `trazoValido` y los `update`) no se arrastra, no se rota ni se borra con Supr (hay que
  soltarlo con 🔓); se sigue pudiendo seleccionar. Al ponerle la pared 🧱, queda fijado solo.
- **⚙ Configuración de un dibujo, ◌ sin relleno y ⭕ figuras cerradas** (2026-10-14, dueño): un dibujo permanente seleccionado muestra un ⚙
  (js/34, `trazoGearMundo`, a 270° de la manija) que abre `#trazo-cfg`: color (paleta o libre), relleno (`transparente`: no se pinta el color ni
  el borde grueso; una pared queda como una línea oscura finita, la línea cortada roja solo para el GM; un dibujo común, tenue), puntas cerradas
  (`cerrada`: `trazarTrazo` cierra el trazado, `paredesSegs` suma el tramo que une el final con el principio, y una figura cerrada se rellena
  tenue), fijado y, el GM, la pared. El lápiz suma «⭕ Cerrar la figura» (`lapizCerrar`); en rectas, el clic sobre el primer punto la guarda
  cerrada. **Una figura cerrada con pared es sólida por dentro** (`figurasSolidas`, `celdaEnFiguraSolida`: la casilla cuyo centro cae adentro no
  se pisa —`elementoSolidoEn`, js/07— y no dibuja la grilla —js/05—). Un dibujo viejo que termina donde empezó cuenta como cerrado. Reglas:
  `transparente`, `cerrada` (y `color` en los `update`).
- **👁 Ver como jugador, completo** (2026-10-14, dueño: «como GM tengo la opción de ver como creep pero no de ver como jugador»): el botón del
  menú del ojo (`#btn-niebla-jugador`, `nieblaComoJugador`) ya no depende de la niebla. `dibujar()` (js/05) hace lo suyo como GM (niebla,
  sigilo, que pueden escribir) y después dibuja el lienzo (`dibujarLienzo`) con `soyGM = false` por un momento: sin ocultos, sin trampas
  ocultas ni lo invisible, con la niebla de los jugadores y el pozo del que está bajo tierra. Un cartel arriba (`#banner-como-jugador`) recuerda
  que se está viendo así y se toca para volver.
- **🫳 Robar** (2026-10-14, dueño: «tendríamos que desarrollar el robo, puede ser divertido»; `js/47-robo.js`): una habilidad con el efecto
  «Robo» en su Ejecución (dirigida, pegado; el Ladrón: Sigilo contra Percepción) — al aplicarse (`dueloAplicarEfecto` → `roboAplicar`; solo el GM,
  `aplicaSolo` de js/14) saca una unidad al azar del cinturón del personaje (lo que publica `resumen.cinturon`), la pasa al cinturón del creep
  ladrón (`CreepAcciones.alCinturon`, la del catálogo si se llama igual; con el cinturón lleno, igual) y le manda a la ficha el aviso «Robo»
  (`FichaAcciones.aplicarEstadoRecibido` descuenta esa unidad). La Crónica lo cuenta y el ladrón huye: el cartel del dodge roll (`dodgeBanner.robo`,
  hasta 3 casilleros, sin oportunidad). `roboBono` (antes de `Duelo.crear`, js/13): +2 a su tirada si viene en sigilo o por la espalda
  (`enPuntoCiego`). Si lo matan, lo robado vuelve con el botín (es su cinturón). Pendiente: un personaje que le roba a un creep, robar oro.
  **Bolsillo ajeno de jugador** (2026-12-04, Asalto, `asalto-bolsillo-ajeno` en comun/skills-clase.js): un personaje que le roba a un creep con el
  cinturón vacío se lleva un consumible de `Combatiente.roboConsumible` (los 10 esenciales de curas; 10 % Buena Calidad, 2 % Raro), por «Robo
  ganado» con `itemId`. Entre jugadores, el oro: el «Robo» lleva `ladron`, y la ficha del robado le manda al ladrón solo lo que de verdad tenía.
  Desde el 2026-12-04 también oro de un creep humano (1d12 × nivel) o humanoide (1d6 × nivel), además del ítem (`roboPjACreep`, `roboOroDeCreep`), y
  lo que se lleva un personaje viaja a su pantalla (`botin` en `roboHuidaDe` / el momento `robo-huida`): `roboBotinCartel` muestra «¡Le robaste a …!»
  y, si le queda lugar en el cinturón (`resumen.cinLibre`), pregunta cinturón o mochila; recién ahí manda el «Robo ganado» (`donde`).
  Desde el 2026-12-04 (b): el 10 % Buena / 2 % Raro de un personaje vale siempre, con el cinturón lleno también (`Combatiente.roboCalidad`), y un creep
  que le roba a un personaje se lleva un consumible al azar y 1d12 × su nivel de oro (el doble con el cinturón vacío; hasta lo que tenga:
  `roboCreepAPj`, `roboOroCreepAPj`, suma a `oroRobado`); el «Robo» a la ficha lleva `oro` y la ficha lo descuenta.
- **👂 El oído** (2026-10-15, regla del dueño: «si alguien se acerca por la espalda, el personaje lo escucha»): `nieblaOida` (js/02, se calcula
  en `nieblaActualizar`, js/03) = la flor de `OIDO_RADIO` (3) alrededor de cada token que da visión, para todos lados, tapada por paredes y
  Sólidos. `oidoPorJugadores(t)` la usan `tokenVisiblePorNiebla`, `visibleParaJugadores` (js/29) y la última posición vista: un rival ahí se
  ve aunque esté en el punto ciego o en la oscuridad, salvo en sigilo (lo decide antes el sigilo) o con `pasosSilenciosos(t)` (un estado con
  `pasosSilenciosos` o llamado «Pasos silenciosos»; quién lo da, P200). No descubre el terreno: el token se ve atenuado bajo la niebla gris.
- **🗡 Ataque por la espalda, 👣 Pasos silenciosos y ↻ darse vuelta** (2026-10-15, reglas del dueño, P200): `enCunaCiega(atq, def)` (js/13, la
  geometría de la cuña ciega; `porLaEspalda` la usa con sigilo) y `espaldaBono(atq, def, ataque)` = +1 PdG a cualquier ataque (no una habilidad
  dirigida) desde el punto ciego, +1 más con `pasosSilenciosos(atq)`; viaja a `Duelo.crear` como `cfg.espaldaPdg` (también el de oportunidad,
  js/17). `pasosSilenciosos(t)` (js/02) mira el estado, la pasiva publicada (personaje: `resumen.pasosSilenciosos`; creep: `pasosSilenciosos` de su
  tarjeta pública, que lee js/09; el GM, la ficha privada) y hace que se lo oiga recién pegado (`nieblaOida1`, js/03). **`js/49-darse-vuelta.js`**:
  cada 700 ms, para los personajes e invocaciones que maneja esta pantalla (`bnManejo`), en combate, si un rival sin sigilo ni pasos silenciosos
  entra en su cuña ciega a `OIDO_RADIO` o menos (sin pared en el medio), el propio no se movió ni giró **y el otro sí se movió** (2026-11-30: `vueltaSeMovio`,
  `vueltaPosTokens`; quien aparece en la cuña sin cambiar de casilla —se delata, sale del sigilo, el GM lo muestra— no da pasos ni queda anotado como oído;
  un token que recién llega al mapa cuenta como antes; dudas en P427), pregunta «¿Se da vuelta?» **(Desde el 2026-11-30 la distancia es
  `ESPALDA_RADIO` = 2 y hay dos avisos: ver «👂👀 Los dos avisos de la espalda», abajo.)**
  (`Confirmar.preguntar` → `editarToken` con `rotacionDePaso`); con otro rival pegado y a la vista, «¡Flanqueado!» (`AvisoCombate.mostrar`). Las dos
  cosas van a la Crónica. Desde el 2026-10-30 (P201) también los creeps: la pantalla del GM pregunta por los suyos (la Crónica no nombra a uno que
  los jugadores no ven). Desde el sigilo (`porLaEspalda` → `cfg.espalda`) no se suma el +1: `Duelo.crear` marca `ataque.sorpresa` y la defensa vale 1.
- **🕊 Vuela** (2026-10-16, dueño): el estado (`comun/estados-presets.js`) pone Levitar en `VUELA_LEVITAR` (100) y la marca `volador`. En el mapa:
  `vuelaToken(t)` (js/04: `statPiesDe(t, 'levitar') >= 100`); no aterriza (`levitarAterrizar`); `celdasQueTapan` (js/06) no le pone rivales en el
  camino (pasa por encima; terminar encima de alguien sigue sin poderse); `oportunidadCorte` (js/17) lo frena ANTES de entrar a la casilla de un
  rival (`cruza: true`: los carteles dicen «pasa por encima de»). La inmunidad a Sentado y Rengo es de `Combatiente.inmunidad`.
- **💥 Trampas que explotan** (2026-10-17, dueño): `explota: true` en la trampa (asistente de trampas, paso «Daño»; en `trampaEstado` vía
  `TokensAuto.estadoJson(..., {explota})`; en una habilidad, `trampaColocar.explota`). Al dispararse, js/08 `trampaAplicarEfectos` arma
  `explota: {clave, celdas}` (`trampaCeldasEfecto`: la flor del efecto, las casillas de la trampa o la pisada) y js/19 `trampaMomento` →
  `explosionEmpezar`: la primera vez por clave dibuja la explosión (`dibujarEfectosExplosion`, desde js/05) y pone el velo `#explosion-congela`
  1,5 s (`EXPLOSION_MS`); el Anuncio de quien la resuelve espera con `trampaRetenidas`.
- **▶ Empieza tu turno** (2026-10-17, dueño): js/04 `iniciativaSiguiente` → para un personaje o invocación, `inicioTurnoPendiente` calcula el
  inicio sobre una copia de la ficha (`editarPersonajeMapa` sin guardar) y abre el momento `inicio-turno` (esperando, `datos: {tokenId, clave,
  paraUid, pasos}`); js/16 `inicioTurnoMomento` lo muestra al centro de su dueño (o de quien tiene 🎮 el control) con «✔ Aplicar»;
  `inicioTurnoAplicar` lo aplica de verdad (`turnoDeToken`, misma clave: nunca dos veces); el GM, «▶ Aplicar por él» desde la Crónica; al
  pasar el turno, `inicioTurnoForzar` lo aplica si quedó pendiente. Un creep sigue como siempre (solo el GM).
  **🏁 Con el combate terminado (2026-11-30, P428):** la vigencia es `OrdenTurnos.inicioVigencia` (comun/orden-turnos.js: '' / 'fin' = mapa en
  narrativo u orden vacío / 'paso'); js/04 `inicioTurnoMotivo` (lo de la pantalla) e `inicioTurnoMotivoServidor` (lee modo e iniciativa en Firebase).
  `inicioTurnoAplicar` (y el automático de js/140) primero mira en Firebase y, si no corresponde, `inicioCerrarMomento` (listo, `datos.noAplicado`,
  `datos.motivo`); si corresponde, `inicioTomarMomento` (transacción esperando → aplicando: una sola pantalla; `inicioTurnoForzar` también lo toma).
  js/16 `inicioRevisarVigentes` (desde escucharIniciativa y escucharModo): 'fin' cierra la ventana ya (`inicioCerrarVentana`, aviso corto, tarjetas
  de sus zonas cerradas) y el GM cierra los que esperan en su Crónica; 'paso', a los 6 s si sigue sin aplicar. Al entrar, las tarjetas de zona de la
  misma cuenta que siguen «tirando» y no abrió esta pantalla (`zonaMomentosMios`, js/08) se cierran. `TokensAuto.limpiarIniciativa` ya no vuelve el
  `paso` a 0 (las marcas «mapa:paso» no se repiten entre combates).
  **🔁 Una sola pasada por paso (2026-11-30, cola «La línea "Empieza su turno" sale repetida»):** `iniciativaSiguiente` guarda con
  `{si: serv => OrdenTurnos.mismoPaso(serv, pasoFin)}`: si otra pasada ya movió el paso (doble clic en ▶ Siguiente, o el GM justo cuando llega el
  «terminé mi turno»), `guardarIniciativa` devuelve null y esta no publica nada (antes salían dos «▶ Es el turno de X», dos Mantenimientos de la
  ronda y dos ventanas «Empieza tu turno» para la misma clave). El «Empieza su turno» doble de antes del 2026-11-30 venía de aplicar el mismo momento
  en dos pantallas a la vez (dos pestañas, o el jugador y el GM): lo cerró `inicioTomarMomento`.
- **🧊 El hielo y el 💧 agua** (2026-10-17, dueño; `js/50-superficies.js`): una zona cuyo `zonaEstado` (JSON) lleva `superficie: 'hielo'` y
  `tiraPaso: true` (el «suelo congelado» de la Varita de la ventisca, `zonaQueda` con `inmediata`): quien está parado cuando aparece tira, y
  después **cada paso** sobre el hielo es una tirada (js/08 `zonaRevisarEntrada` → `zonaEncolar(el, t, pasos)`; el cartel tira una por paso y
  a la primera que falla aplica el estado); no se anota resuelta ni cuenta en el Mantenimiento. Se dibuja celeste, con bordes de cristal
  irregulares (`trazarHielo`) y una franja de brillo que la cruza (`superficieDibujar`, desde js/05: `superficiesAnimando`). Al irse (el GM la
  borra, js/07) queda un **charco** permanente (`superficieAlIrse`: `superficie: 'agua'`, sin estado ni turnos; dibujado como una mancha
  ondulada). Quien está parado en el agua (sin levitar ni volar, `enAgua`) recibe el rayo ×1,5 (`aguaRayo`: el duelo, el salto, las zonas y
  las trampas) y la Parálisis con el doble de chance (comun/duelo.js `aguaParalisis`; el salto, js/13); el fuego lo seca (`aguaRevisarFuego`, el GM).
  Resbalarse en el hielo lo deja en esa casilla y le devuelve los No2 de los pasos que no dio. **Nubes**: una zona de gas (tóxica, o «gas, nube,
  humo, miasma, pedos, esporas, vapor, niebla» en el nombre) y la niebla de una varita se dibujan como una mancha de borde desparejo y borroso
  (`nubeColor`, `nubeDibujar`: verde lo tóxico, violeta el resto de los gases, gris la niebla). Con una línea punteada tenue en el borde exacto de sus casillas (2026-10-26, dueño: la mancha se puede salir un poco sin dudas de qué toca).
  **Fuego**: el terreno incendiado y las zonas de fuego (`esFuego`, también la zona de una trampa de fuego) se dibujan con una textura propia
  (`fuegoDibujar`: mancha de brasas, resplandor que titila y chispas que suben; reemplaza las llamitas 🔥).
  **🔥☁ El contorno de las zonas** (2026-11-28, dueño: «subirle el brillo y ponerle una línea/contorno. Lo mismo para las nubes»; js/50 `zonaContorno`):
  las zonas de fuego (`fuegoDibujar(celdas, z, {zona: true})` desde `superficieDibujar`, y la lava), las nubes (`nubeDibujar`) y las zonas comunes
  (js/05, `zonaConContorno(el)`: `zona` visible, ni sólida, ni invisible, ni de transparencia 0) llevan una línea alrededor de toda la zona (los lados
  de afuera de sus casillas, un `Path2D` guardado por forma en `zonaContornoCaminos`): resplandor ancho del color, filo oscuro y la línea clara
  (`zonaColorBorde`), con ancho en píxeles de pantalla. El fuego late (`o.pulso`; quieto con `prefers-reduced-motion`, `zonaQuieta`). Relleno más vivo:
  `FUEGO_VIVO` (el manchón del fuego, con su propia clave en `fuegoManchones`, y focos +0,1) y `nubeRelleno` (la verde y la violeta; humo, talco y
  niebla iguales). El Escudo elemental de fuego llama `fuegoDibujar` sin `o` y queda como antes (con la punteada). Detalles: P377.
  **☁🔥 Con la forma de la nube y de las llamas** (2026-11-28, dueño eligió «C» y «E» entre ideas dibujadas; «siempre y cuando no ralenticen el
  programa»; js/50): `zonaForma(celdas)` guarda por forma los lados de afuera, la caja y la línea de algodón (`zonaFormas`); `zonaEnPantalla(f)`.
  **El punteado de las casillas, más visible** (2026-11-28, segunda vuelta, dueño: «en la nube de pedos tóxicos no se aprecia bien la línea punteada»):
  `casillasPunteado(celdas, z, k, color)` (lo usan la nube y el fuego): dos pasadas del camino guardado con las mismas rayitas, un filo oscuro finito
  debajo y encima la rayita casi blanca con el tinte del color (`zonaColorClaro(color, 0.7, 0.9)`). Se lee sobre fondos y nubes claras y oscuras. P382.
  **Nubes**: `nubeDibujar(celdas, color, z, o)` → la mancha (con `o.guardada`, desenfocada una vez por forma, color y zoom en `nubeManchon`) y
  `nubeContorno`: el borde de las casillas punteado y tenue (quieto) y la línea de algodón (`nubeAlgodon`: tramos de puntos de las panzas de
  `trazarManchon` que no caen adentro de otra ni de una casilla, más las puntas de las casillas que asoman; `nubeAlgodonCamino(alg, t)` la ondula
  con `o.anima`, nada con `zonaQuieta()`), con un resplandor de trazo ancho (sin desenfoque). La niebla de js/05 va con `{guardada: true}` (quieta);
  la que se expande (js/112) y la que se desvanece (js/91), quietas y sin guardar. **Fuego** (`fuegoDibujar` con `{zona: true}`; segunda vuelta del
  2026-11-28, dueño: «la animación del fuego no estaba alrededor del hexágono sino alrededor del contorno mismo del efecto de fuego»): el borde de
  las casillas tenue, punteado y quieto (como la nube) y `fuegoLenguetas`, que nacen en el **contorno de la mancha del fuego**: `manchaBorde(f, R)`
  (el mismo cálculo de la línea de algodón, con las panzas del fuego `FUEGO_PANZAS` = las de `fuegoManchon`) y `fuegoLlamas(f)` guarda en la forma
  los puntos de base cada 0,2 casilla (normal y azar) y el camino del anillo. Por cuadro: un anillo naranja con resplandor (trazo ancho, quieto) y
  las lengüetas en dos rellenos lisos (cuerpo y punta); las de fuera de la pantalla no se arman; una sí y una no con más de 420 o de muy lejos;
  quietas con `zonaQuieta()`. Detalles: P379.
  `superficieDibujar`: una nube o un fuego fuera de la pantalla no se dibuja; los que se ven piden cuadros con `pedirAnimacionLenta` (~30 por
  segundo) en vez de `anima`. `trazarManchon(celdas, o, g)` acepta otro contexto. La lava y el Escudo elemental no cambian. Detalles: P378.
  **⚡💧 El rayo corre por el agua** (dueño, 2026-10-17): en el duelo, si el golpeado está en un charco, el mismo golpe eléctrico (de una
  habilidad de rayo o el daño eléctrico de un arma) les llega a los demás parados en ese charco (`aguaConduceRayo`, desde `dueloAplicarDano`
  de js/13): ×1,5, menos su Res. eléctrica, y la Parálisis del golpe con el doble de chance. Crónica y Mesa. (Las zonas y trampas de rayo, no.)
  **Cambiado el 2026-10-20 (P214, dueño: «el salto no repite objetivo y cada salto pega menos»):** ya no les llega el golpe entero a todos. El salto
  (`rayoCadena`, js/10) desde alguien en un charco llega a todos los de ese charco sin límite de distancia (`charcoCeldas`, js/50), primero a ellos y a
  cualquier bando; cada salto, la mitad de lo que le entró al anterior y × 1,5 si está mojado (75 %). Un golpe de rayo que no salta usa la misma cadena
  solo por el charco (`aguaConduceRayo(d, t, entro)`, `{soloAgua: true}`).
- **😤 Bronca acumulada** (2026-10-18, dueño, el Capataz kobold; `js/51-bronca.js`): un creep con `sc.bronca = {max, radio, dados, cuenta}` suma 1
  por cada golpe que le saca vida (`broncaSumar`, adentro de la transacción de `danioCreep`, js/10); cada golpe se anuncia (Crónica y Mesa) y se ve
  como el estado «Bronca» con sus stacks. Al llegar a `max` estalla (`broncaEstallar`): el momento `estallido` hace la explosión en todas las
  pantallas (js/16 → `explosionEmpezar`) y sale una onda de `radio` (`dueloElegirAreaMapa`: su PdG contra la Evasión de cada rival, dodge roll)
  con su arma a `dados` dados y Sentado. Vuelve a 0.
- **😱 El Miedo y 💀 el aura de la Calavera con vela** (2026-10-18, dueño; `js/52-miedo.js`): el Miedo lleva `miedoDe` (el token que lo asustó;
  en el duelo, `dueloAplicarEfectoBase` lo completa con el atacante). `miedoFuentes(t)` → `costoPasos(…, miedo)` (js/04): cada paso que lo
  acerca a quien lo asustó cuesta `MIEDO_NO2` (2), también los gratis; `miedoContra(atq, def)` → `Duelo.crear({miedo})` (js/13 y js/17): −1 PdG y
  −1 al daño. El aura: quien lleva un ítem con `auraMiedo` (el radio; la ficha lo publica en `resumen.auraMiedo` y `dmgesp`, un creep en su
  tarjeta: `auraMiedo`, `auraEfEsp`) asusta a los rivales que entran: `auraRevisar` (cada 700 ms y al moverse, en combate, para lo que maneja
  esta pantalla) los encola y `auraResolver` abre el Anuncio: Ef.Esp contra Res.Mt (empate: la calavera), Miedo si no llega, Crónica y Mesa.
  **Reglas nuevas (dueño, 2026-11-01):** `MIEDO_PENA` = 2 (−2 PdG/PdG.Esp y −2 al daño común o especial) y `miedoPasoAsusta(a, b, fuentes)`: el paso
  que termina a `MIEDO_RADIO` (3) o menos de una fuente y no se aleja de ella (misma distancia o más cerca) cuesta el doble de lo normal
  (`Math.max(porCasillero, lento) × 2`); uno de los pasos gratis cuesta `porCasillero` (el doble de 0 no tendría efecto); alejarse, lo normal.
  **😱 Pánico** (`panicoDe`, por la marca `panico` o el nombre): las fuentes son todos sus rivales a la vista (`panicoRivales`: `rivalesDe`, js/02,
  sin los que están en sigilo) y `miedoContra` da −2 contra cualquier rival (creep ↔ personaje). ✋ A mano: el −2 en un área (los sub-duelos
  del área no lo llevan).
- **💤 El Sueño** (2026-11-01, dueño: «es un stun que igual se termina con daño y también puede haber algunas situaciones específicas que lo
  despierten»; `js/87-sueno.js`): el preset lleva `stun` (todo lo del Stun: `stunAntes` de js/20 muestra «está dormido») y `sueno`. Se despierta
  (1) con daño: `danioCreep` / `danioPj` / `danioInv` (js/10) llaman `suenoQuitarDe(estados)` dentro de su transacción cuando `r.recibido > 0`
  (en el personaje también lo saca de `resumen.estados`; en la invocación, de `resumen.invocaciones`), y la Mesa dice «💤 Fulano se despertó: recibió
  daño»; el veneno y el sangrado del Mantenimiento no pasan por ahí (✋). (2) Decisión de Claude: un aliado pegado lo sacude por 1 No2 — el botón
  💤 del HUD (`suenoDespertadorDe(t)`: un token mío del mismo bando, despierto, a 1 casilla, en combate) → `suenoSacudir(t)`: cobra el No2 (sin
  No2, «¿Hacerlo igual?»; ya en negativo, no) y, si esta pantalla maneja al dormido o es el GM, `suenoDespertar(t)`; si no, el momento
  `sueno-despertar` (js/16 → `suenoMomento`: lo toma con una transacción la pantalla que lo maneja o la del GM).
- **🔮 Talismanes en el combate** (2026-10-18; `js/53-talismanes.js`): `talismanDe(t, campo)`, `talEspejito(d, entro)` y `talRelicario(d, mato)` (los llama
  `dueloAplicarDano`, js/13, después del Espejo) y `talismanUnaVez(d, ef)` (`dueloAplicarEfectoBase`: el efecto «🔮 …» de un talismán entra una vez por
  turno de quien usó la varita, `talismanUsados`).
  **😈 La Botella de un creep en la pantalla del jugador** (2026-11-26, cola: «te va a entrar 6» y le entraban 8): el jugador no ve la ficha del
  creep, así que `talismanDe(t, 'botella')` la lee de lo público (`creepsPub` → `botella`, que publica `CreepCalculo.tarjetaPublica`; GM Tools la
  vuelve a publicar si no coincide). Así la cuenta del daño del duelo da lo mismo en las dos pantallas.

- **🦷 Mordisco feroz** (2026-10-21, dueño; en `js/54-soltarse-al-empezar.js`): el efecto «Mordido» de la habilidad (un ataque con el arma) lleva en su
  `soltar` quién lo tiene agarrado (`de`, el token; lo pone `mordidaEmpezar`, llamado desde `dueloAplicarEfectoBase` de js/13) y el daño que se repite
  (`danoFalla`, lo resuelve `Combatiente.ataqueConArreglos` con `o.danoGolpe`). La bestia recibe «Mordiendo» (`muerdeA`, `desde`). Al empezar el turno
  del mordido, el cartel de Soltarse de siempre; si falla, `mordidaDano` le aplica el daño otra vez (con su Defensa; Mesa y Crónica). Al empezar el
  turno de la bestia, `mordidaSoltar` (el GM) les saca los dos estados; si el mordido se zafa antes, un revisado cada 2 s (el GM, desde los 8 s de
  morder) le saca «Mordiendo» a la bestia.
- **🐂 Tomar carrera** (2026-10-21, dueño, la Cornada; `js/55-carrera.js`): una Ejecución «con tu arma» con `embestida` lleva `ataque.embestidaHab`;
  `dueloElegirObjetivoMapa` (js/13) llama a `cargaEmbestida(mio, t, ataque, yo)` al elegir el objetivo: si no está al lado, el creep corre por
  `lineaHex` hasta quedar al lado (sin Sólidos, paredes ni tokens en el camino; cobra `n × porCasillero` de `costoMoverCreep`), y el ataque suma +n PdG,
  +n al daño y +n al `empuja` de sus efectos (n = casilleros que corrió). Sin línea libre, sin poder moverse o si no es un creep: avisa y deja atacar sin
  la carrera. Mesa y Crónica.
- **🤼 El agarre** (2026-10-21): «Agarrado» / «Agarrando» van por el mismo camino que el Mordido / Mordiendo (`AGARRES` en js/54: quién agarra, el daño
  que se repite, se suelta al empezar el turno de quien agarra). Lo usan el Agarrón (sin daño) y el Abrazo aplastante (con daño).
- **🛡 Aguante** (2026-10-21, `js/56-aguante.js`): el estado `aguante` cuenta los golpes (`aguanteSumar`, desde `dueloAplicarDano` de js/13); al empezar
  su turno pasa a `sc.aguanteListo` (`CreepAcciones.inicioCreep`); el Atacar de las Acciones (js/12) llama a `aguanteAtacar`: cartel, cobro (No2 del ataque
  + 1 SP por dado, o +1 de cooldown a Aguante por dado) y un ataque con arreglos (+N dados) al duelo. `habilidadAnuncio(sc, h)`: el `h.anuncio` de una
  habilidad de creep (Mesa y Crónica).
- **💨 Hit and run** (2026-10-21, «picar y alejarse»; `js/57-alejarse.js`): un ataque con `alejarse` (lo guarda `Duelo.crear`); al resolverse, en la pantalla de quien
  atacó (`disparoResuelto` de js/14) `alejarseResuelto` abre el cartel del movimiento libre (`dodgeBanner.alejarse`): sin oportunidad y los primeros N
  casilleros gratis (js/06).
- **🦘 El Salto** (2026-10-21, en `js/55-carrera.js`, `saltoHab`): una Ejecución «con tu arma» con `salto` (→ `ataque.saltoHab`); al elegir el objetivo
  (`dueloElegirObjetivoMapa`, js/13) el creep cae en la casilla libre pegada al objetivo más cercana, a `saltoHab` o menos, por encima de tokens (no de
  paredes ni Sólidos), sin No2 ni oportunidad. Lo usan Salto y Salto aplastante.
- **👁 Vigilancia** (2026-10-21, `js/58-vigilancia.js`): el estado `vigilancia` (creep y Shooter) publica en el resumen el alcance del disparo (`vigilancia: N`:
  `CreepCalculo.alcance`, o el arma a distancia del personaje en `FichaResumen`); `oportunidadCorte` (js/17) frena al primer rival que se mueve en la mira
  (`vigilantesDe`, `vigilanciaLoVe`) y el cartel de la oportunidad pregunta «¿Dispara?» (`vigilanciaArmasDe`: su ataque normal; `vigilanciaQuitar` al
  disparar). El alcance se dibuja con `vigilanciaDibujar` (js/05).
- **🎲 La tirada extra de una zona, para quien la creó** (2026-10-22, `js/66-zona-extra.js`): si el daño de la zona de un personaje entra,
  `zonaResolverBanner` (js/08) no tira el `zonaTiraExtra`: `zonaExtraPedir` abre el momento `zona-extra` para quien maneja a quien la creó (`paraUid`);
  esa pantalla muestra el Anuncio «🎲 Tirá para el efecto de … contra …» (`zonaExtraMomento`, de a uno) y `zonaExtraTirar` lo publica en la Mesa a
  su nombre; el GM, «🎲 Tirar por él» en la Crónica. Y `zonasDelQueLaTiro(tokenId, mantNuevo)` (js/07): después de un cambio de ronda, la zona que se
  va espera a resolver su efecto de esa ronda (`venceMant` = ese Mantenimiento) en vez de borrarse en el acto.
  **🎲→◎ Lo que sale se aplica solo, nunca en silencio** (2026-10-22, dueño): si la zona trae la tabla «según la tirada» (`porTirada` adentro del
  JSON de `zonaEstado`; `Combatiente.porTiradaNorm/efectoPorTirada`; «cae» = la vida a 0), `zonaExtraTirar` muestra «Salió 18 → Stun (1 turno) a
  X» con «✔ Que se aplique» (el momento pasa a `tirado` → `aplicar`); `zonaExtraAplicarMomento` lo encola en la pantalla que maneja a quien lo recibe
  (`zonaExtraManejo`: el GM para un creep, `bnManejo` para un personaje) con el Anuncio «Te aplican …» y `zonaExtraAplicar` lo aplica al aceptar
  (`modificarCreep` + `EstadosAplicar.aplicarACreep`, o `editarPersonajeMapa` + `FichaAcciones.aplicarEstadoRecibido`; «cae»: `sc.hp = 0` /
  `fijarHp(S, 0)`). Las zonas que tiran solas (js/08) abren el momento directo en `aplicar` (`zonaExtraAplicarDirecto`). El GM, desde la Crónica,
  «✔ Que se aplique (por él)» y «◎ Aplicar por él».
- **🤝 Zafarse con ayuda, en simultáneo** (2026-10-23, dueño; js/54): al tirar para soltarse al empezar su turno, si el estado lleva `soltar.ayuda` y
  hay aliados pegados (`aliadosParaZafar`), el momento `soltar-ayuda` le pregunta a la pantalla de cada uno «¿Lo ayudás?» (`soltarAyudaMomento`,
  js/16); las tiradas se suman (`conAyudaSumada`) y con ayuda paga 1 No2 cada uno (el atrapado también); sola sigue gratis. Ayudar es defensivo:
  se puede quedar en No2 negativos, no si ya estaba en negativo. `difMin` (comun/combatiente.js): la dificultad de un pergamino nunca baja de eso.
- **🐝 Táctica de enjambre** (2026-11-20, `js/65-patota.js`): pasiva (stat `enjambre`), +1 PdG por cada aliado pegado a QUIEN ATACA, sin tope. `enjambreDeToken(tokenId)` → `{pdg, n}` o null; la llama `Duelo.crear` (comun/duelo.js) en todo ataque con arma (normal, habilidad con arma, contraataque, oportunidad) y viaja en `ataque.enjambre`; se suma al PdG al guardarlo («+N enjambre») y se ve en el cuadro. `aliadosAlLado(mio, centro, sin)` es el criterio de aliado común (lo usa también la Patota; la cuenta pura, `Combatiente.aliadosPegados`). El valor: personaje e invocación, de su resumen (`enjambre`); creep, de su ficha privada (pantalla del GM). Alcance: P249.
- **👊 Patotear / Jauría** (2026-10-21, `js/65-patota.js`): un ataque con `manada` (el tope); `patotaBonos` (desde `dueloElegirObjetivoMapa`, js/13, después de
  la herida) cuenta los aliados del mismo tipo pegados al objetivo (`patotaAliados`: sin caídos ni bajo tierra) y suma +1 dado por cada uno, hasta el tope.
- **🩸 Sal en la herida / Morder la herida** (2026-10-21, `js/64-herida.js`): un ataque con `abrirHerida`; `heridaBonos` (desde
  `dueloElegirObjetivoMapa`, js/13, después de la puñalada) mira los estados del objetivo (`heridaEstados`) y, si ya sangra, suma +2 dados.
- **🪓 El que avisa no traiciona / Zarpazo erguido** (2026-10-21, `js/63-golpe-anunciado.js`): la habilidad (`golpeAnunciado`, con la Ejecución del golpe en
  `golpeAnunciado.duelo`) deja el estado «Golpe anunciado» (`alEmpezarTurno`; `cortaDano`: se corta con 10 de daño acumulado, js/10); `golpeAnunciadoActivado` (desde js/12) pide a quién apunta y lo
  anuncia; `CreepAcciones.inicioCreep` lo pasa a `sc.golpeListo` y `acAtacar` (js/12) llama `golpeAnunciadoAtacar` (descargar o ataque común, `golpeSaltear`);
  la oportunidad (js/17) suma `golpeAnunciadoOpcion` (los No2 de una oportunidad y los 3 SP: `alUsar` los cobra y gasta la carga; sin los No2, no se ofrece).
- **🤺 Desarmar** (2026-10-21, `js/62-desarmar.js`): cada pantalla escucha los duelos abiertos (`desarmeEscuchar`) y, en el paso del Bloqueo con un creep con
  `desarmar` (el GM) o un personaje con la skill del Warrior (`resumen.desarmar`, quien lo maneja: `bnManejo`), muestra el botón instantáneo 🤺 (`Flotantes.desarmar`); `desarmarUsar` cobra y marca el duelo (`Duelo.marcarDesarme`). Si gana, el duelo termina
  «desarmado» y el gancho `desarmado` (js/14) llama `desarmadoResuelto`: el momento «desarme» hace la ruleta de casillas en todas las pantallas
  (`desarmeRuleta`, `dibujarEfectosRuleta`, js/05 y js/16) y `armaSoltar(t, 0, {celda, itemId, itemNombre})` (js/27) deja el arma o el escudo en el piso.
  Desde el 2026-10-23 (dueño) la ruleta es `desarmeConRuleta(t, {gano, itemId, itemNombre, dueloId, casillas})`, que usan también la **Expelliarmus** y el
  Desarmado de la Varita del caos (`desarmeVolando`, desde `dueloAplicarEfecto` y `caosAplicar` de js/13, con el `vuela` del efecto). **El ícono de lo
  que queda en el piso** sale de `iconoDeItem` / `iconoDeElemento` / `iconoDeArmaDe` (js/27): 🗡️ Tipo 4 y 6 · 🪓 8 · 🔨 10 · 💣 12 · 🛡️ escudo ·
  🔮 talismán y orbe · 🏹 arco y ballesta · ➹ flecha especial · 🪄 varita y báculo · 🪨 honda.
- **⚡ Botones Flash** (2026-10-21, `js/61-botones-flash.js`): Blindaje, Shield, Estoicismo y Shockwave tienen su botón fijo, como el 💪 de Empower
  (`FLASH_BOTONES`, `resumen.flashBotones` de la ficha, `Flotantes.blindaje/shield/estoicismo/shockwave`); aparece si le alcanza el SP (el de turno ajeno
  si no es su turno) y `flashBotonUsar` ejecuta la habilidad como desde la Botonera.
  **Por familias (2026-12-11, P461)**: `FLASH_FAMILIAS` (🛡️ proteccion, 💥 onda, 🐂 arremetida) → `Flotantes.flashFamilia(fam)`; con una lista la usa
  directo, con más abre `flashElegir`. Si los botones visibles de `Flotantes.ORDEN` pasarían de `FLASH_TOPE` (6), `flashAgrupado` = true: se esconden las
  familias y el ✨ de creeps (js/71) y queda `Flotantes.flashTodo` ⚡ con todo. Los ids viejos blindaje/shield/estoico/shock de `flotantes.js` quedan sin uso.
- **🧿 Mal de ojo** (2026-10-21, `js/60-mal-de-ojo.js`): el Enyetar (js/38) para creeps. Un creep con una habilidad `malDeOjo` → el botón fijo del GM
  (`Flotantes.malDeOjo`, `renderMalDeOjoBoton`); `abrirMalDeOjo` lista las tiradas recientes de los personajes (`enyetarCandidatos`) y `malDeOjoUsar` ejecuta la
  habilidad sin marcar (`ac.objetivoFijo`, js/12); en turno ajeno cobra el doble. El efecto «Mal de ojo» → `enyetarAplicar` (js/13).
- **🎯 La Presa** (2026-10-21, el Disparo señalador): `presaContra(atq, def)` (js/13) da +2 si el defensor tiene el estado Presa y quien ataca es su rival;
  va a `Duelo.crear({presa})` → `ataque.presa` (+2 al daño en `guardarDano`). La Evasión −1 es un mod del estado.
- **🎯 Tiro a la cabeza** (2026-10-21): un estado de creep con `apunta` ({pdg, crit, critpot}) lo suma `arcoBonos` (js/35, `apuntaCreep`) a su próximo disparo
  y `arcoApuntarGastar` lo saca; con `pierdeAlDano`, `danioCreep` (js/10) se lo saca si le entra daño (Mesa y Crónica).
- **🗡 La puñalada** (2026-10-21, `js/59-punalada.js`): un ataque con `punalada` ('espalda' | 'trapera', de `Combatiente.ataqueConArreglos`); al elegir el
  objetivo, `punaladaBonos` le suma +1 dado y Crítico frecuente +1 (`mods.dados`, `mods.critBono`) si está en la cuña ciega (`enCunaCiega`); la trapera en
  sigilo, el doble de dados; de frente, avisa y deja seguir. La pasiva «Pasos silenciosos» se llama **Paso ligero** (`pasosSilenciosos` reconoce los dos nombres).
- **🔥 Arma elemental** (2026-10-21): el daño elemental de un arma (`dano.magico`) con `mult` sale ×1,5 (para arriba), con `porDano` deja su estado según
  lo que entró (`dueloPorDano(d, entro, p)`) y con `cadena` salta como el rayo (`dueloCadena`, ahora también sin habilidad). `vigilanciaActivada` (js/58)
  cuenta como ataque del turno también una habilidad con `cuentaComoAtaque`.
- **✋ Sin arma en la mano** (2026-10-22, paso 5 de `../docs/plan-inventario-creeps.md`): Desarmado ya no es un estado; en combate, un token sin
  nada en la mano lleva la insignia ✋ (`tokenSinArma`, js/27, con lo publicado `sinArma`) y pega sin arma (1d4 + Daño). **✨ Armas invocadas**
  (`js/67-armas-invocadas.js`): lo de una invocación se desvanece de donde esté cuando ella ya no está; y una invocación que muere o termina sus
  turnos desaparece del mapa (js/54, todas, no solo las temporales).
- **🕸 Lo que atrapa, a la vista** (2026-10-23, dueño; `js/68-atrapa.js`): un token con un estado cuyo `soltar.visual` es `'telarana'` (Red
  Nerubian, Tela de araña) o `'red'` (Red de caza, la Red de un creep) lleva encima, mientras dura, una telaraña o una red de soga con pesitos y
  borde desparejo (solo líneas: el token se ve a través), con un rebote elástico cada ~3,6 s. Lo público lo lleva como `atrapa`
  (`Combatiente.atrapaPub`, en los seis armadores del resumen); una copia vieja sin el dato se reconoce por el nombre de la habilidad
  (`dueloAplicarEfectoBase`, js/13, `Combatiente.atrapaDeNombre`). Las trampas armadas de telaraña o de red llevan el mismo dibujo en sus casillas
  (`atrapaDibujarSuelo`, desde js/05). Solo dibuja.
- **🗡 Remate / Ir por el herido** (2026-10-23, `js/69-remate.js`): un ataque con `remate`; al elegir el objetivo (js/13, después de la herida) `remateBonos`
  mira la vida del objetivo (`remateVida`: la ficha privada del creep para el GM, si no `hpPct`; el resumen de un personaje o de una invocación) y suma
  `Combatiente.remateDados` (la mitad o menos +2, un cuarto o menos +3). Mesa y Crónica.
- **🎯 Objetivos que califican y ↩ devolver al cancelar** (2026-10-23, dueño: «que te muestre los objetivos que califican, y si cancelás, se cancela el
  cooldown y el costo que hayas pagado»): `OBJETIVO_CONDICIONES` / `objetivoCalifica(ataque, t)` (js/13): cada habilidad con condición suma una función
  (el Remate, js/69); al elegir el objetivo brillan solo los que califican y uno que no califica pregunta «¿Atacarlo igual, como un ataque común?». En
  las Acciones de un creep (js/12), `acEjecutarHab` deja en `ac.devolucion` lo que cobró (cooldown, SP, No2) y, si se cancela al elegir el objetivo,
  `acDevolver` lo repone (toast y Mesa). Los No2 de «lo de un ataque» se cobran en el duelo. Falta lo mismo para las habilidades de los personajes.
- **💚 Curación por pulsos** (2026-10-23, `js/70-curacion.js`): la zona de curación (`zonaEstado` = {cura, pulsos}; el motor de siempre la saltea en
  `zonaLeFalta`, js/08) y el estado «Aura sanadora» de un creep: en cada Mantenimiento nuevo, la pantalla de quien la creó tira una vez y cura a todos sus
  aliados adentro (o a 5 casillas) con `dueloCurar`, hasta 4 pulsos: al ponerla y al empezar cada turno de quien la creó, o cada ronda (`curaMomento`; anotados
  en `zonaResueltos` «cura@momento» o en el estado, `pulsos`); cura un número fijo (4). Las dos se ven como un contorno de línea verde ondulada que respira (`curaContorno`; ni nube ni
  hexágonos, a pedido del dueño) con chispitas que suben (`curaDibujarZona` desde js/05; el aura, `curaDibujarAuras`, debajo de los tokens);
  `curaBurbujas` suma chispitas un momento sobre cada uno que se cura.
- **✨ Flash de un creep, con botón instantáneo** (2026-10-24, dueño: «el GM debería tener el botón instantáneo disponible todo el tiempo, también en la
  columna anexa al menú de duelos»; `js/71-flash-creep.js`): una habilidad de creep con `flash` (Bendecir el arma; no el Mal de ojo ni el Desarmar, que
  tienen el suyo) se ve en el botón fijo ✨ del GM (`Flotantes.bendecir`, arriba y en «Podés usar» del duelo). Al tocarlo, qué creep y a quién (sus aliados
  en su Rango; primero el que ataca en el duelo abierto: la usa en ese golpe si llega antes de tirar el daño, aunque ya haya tirado el PdG — `cargaAlGolpeAbierto`, js/13,
  engancha la carga a ese duelo) y se ejecuta como desde sus Acciones (`ac.objetivoFijo` +
  `acEjecutarHab`, que en turno ajeno cobra el doble con `CreepAcciones.ejecutarHab(…, {doble})`).
- **🚩 El Estandarte de guerra** (2026-10-24, Support; `js/73-estandarte.js`): `plantarEstandarte(sc, h)` (desde `ui.estandarte` de js/12) pide una casilla libre
  dentro del Rango del creep (`rangoDeToken`) y crea un creep nuevo (ficha, imagen de bandera dibujada, token; `sc.estandarte = {de, radio, pdg, dano}`, `recompensado`, todo en 1, la vida
  por un estado con `hpmax`). Lo público lleva `estandarteRadio/Pdg/Dano` (`CreepCalculo.tarjetaPublica`, leído en js/09). `estandarteBonus(mio)` → `{pdg,
  dano}` para un creep a `radio` o menos de uno en pie; js/13 y js/17 lo pasan a `Duelo.crear({estandarte})`. La pantalla del GM saca los rotos (token y
  ficha). El aura, `estandarteDibujar(z)` desde js/05.
  **No entran al duelo de nada de área; a quien decide, «¿Lo afecta?»** (2026-11-27, dueño, P372 ✅; corrige lo del mismo día, que solo los sacaba): ver
  «🚩 Un objeto dentro de un área» más abajo. Un ataque o una habilidad dirigida a él sí le pega (se lo rompe).
  **El nombre no delata al creep** (P281, 2026-11-23): el token, su ficha y su nota se llaman como la habilidad («Estandarte de guerra», «Tótem de silencio»;
  `ZonaDetalle.nombreInerte` / `notasInerte`), sin «de <creep>»; de quién es lo dice «Ver detalle» con su regla (P259 4). Los clavados antes («Estandarte de
  <creep>») los renombra una vez la pantalla del GM (`estandarteRenombrar`, en el mismo intervalo que saca los rotos): token, ficha pública y privada y nota.
- **🚩 Estandartes: qué hacen y sus áreas como estados** (2026-11-05, dueño; `js/103-estandartes-info.js`). Nombres para el usuario: **«objetos inertes»**
  (lo general, `esInerte` de js/73) y **«estandartes»** (el poste con aura: Estandarte de guerra, Tótem de silencio). (1) `estandarteTexto(id, t)` arma el
  globito `#inerte-globo` (aura con radio y diámetro, efecto, vida: el GM ve hp/hpMax, el resto el % público); sale al pasar el mouse por el token o
  por `#token-etiqueta` con el estandarte seleccionado (el cartel tiene `pointer-events: none`, así que se mira el rectángulo desde el mousemove del
  lienzo). (2) Un inerte no abre ficha lite (`abrirFichaDeToken` muestra la tarjeta) y su carnet 🪪 va en el primer anillo del HUD (el GM conserva ⋯).
  (3) `estadosDeArea(t)` → `[{nombre, polaridad, detalle, derivado: true, area: true}]` **según la posición, sin guardar**: «Bajo el estandarte» (creep
  aliado en el aura de uno en pie que no es tótem; el mejor), «Silenciado (tótem)» (bando distinto dentro del tótem), «En el aura sanadora» (creep a
  `AURA_CURA_RADIO` o menos de otro con Aura sanadora, js/70). Se suman al final de `hudDatos(t).estados` (marca ⬡ sin botones, así no corre los
  índices de edición), a los circulitos (js/88: `iconosEstadosDibujar`; `iconosLista` deja pasar `derivado` si es `area`) y a la ficha lite (js/15,
  `estadosDeAreaRef(ref)`). Son informativos: el bono lo sigue sumando `estandarteBonus` en el duelo y el silencio `silencioDeLugar`. **Desde el 2026-11-05 (cola 17, dueño:
  «que esté el iconito de estás en una nube tóxica y uno pueda ver qué implica… al llegar tal momento se te va a aplicar tal efecto»)** también:
  «Muro de escudos (+N Def)» (🛡, buff) para quien tiene `muroescudos` (Escudo de la falange) mientras `muroDe(t)` (js/26) encuentre un aliado con
  escudo al lado — solo informa, el +Defensa lo sigue sumando el golpe — y «En la zona: <nombre>» (⬡) por cada zona persistente que le aplica
  (`zonaAplicaA`, js/08) y tiene su casilla adentro (`zonasComoEstados`; celdas en caché por elemento, `zonaCeldasSet`): `zonaEstadoDetalle(el, t)`
  explica cuándo (al entrar / aunque solo la cruce `zonaCadaPaso` / en cada paso las superficies / en cada Mantenimiento si `zonaEnMantenimiento` no
  es false), qué tira contra qué (`zonaResistStat` contra `zonaResistValor` o contra la tirada de la zona `zonaTiraStat`), qué le deja (estado con
  `EstadosAplicar.texto`, daño), el «+1 stack» (`sumaUno`), el `unaVez`, si es del piso y los turnos que le quedan. El agua sin efecto no cuenta;
  la zona oculta solo la ve el GM. Lo que la zona deja (el Veneno…) sigue entrando como siempre. Íconos en js/88 (`'muro de escudos'`,
  `'en la zona'`). No se agrega el miedo (es un estado propio; el dueño todavía no decidió). Prueba pura en
  comun/pruebas.html (carga el archivo con `fetch` y le arma un tablero a mano).
  **☁ «En la nube»** (2026-11-29, dueño: «mientras estés parado en la nube te aparece el estado alterado, pero cuando caminás afuera se borra solo»;
  P398): `nubeComoEstado(t)` suma a `estadosDeArea` el derivado «En la nube» (ícono ☁️ en `ICONOS_ESTADO`, familia «marcas») si la casilla está en
  `nieblaSet()` (js/02: solo las nubes que ocultan, no las de daño); el texto, `NoVisto.estadoNube` (gris si está delatado o Marcado; «un rival
  pegado» en el detalle). Lo ven su bando y el GM (`soyGM || t.tipo !== 'creep'`), nunca el rival. Probado con clics en «Prueba · General».
- **☄ El Meteoro** (2026-10-24, Mago; antes «Lluvia de meteoros»; `js/74-meteoro.js`): `marcarMeteoro(sc, h)` (desde `ui.meteoro` de js/12) pide el centro dentro del Rango y guarda
  `sc.meteoro = {col, fila, radio, fisico, fuego, paso, mant}`; lo público lleva `meteoroCol/Fila/Radio` (la sombra, `meteoroDibujar` desde js/05). La pantalla del GM
  la hace caer (`meteoroCaer`) al empezar el próximo turno del creep (o el próximo cambio de ronda sin orden): el momento «estallido» y
  `dueloElegirAreaMapa({centroFijo})` con `soloDodge` y `dano.extra` (el fuego, que el duelo pasa a `dano.magico`).
- **🥷 Entrar en sigilo a la vista se anuncia** (2026-10-24, regla del dueño; `js/72-sigilo-a-la-vista.js`): cada 700 ms, la pantalla que maneja un token
  (el GM a un creep; a un personaje o invocación, `bnManejo`) mira si pasó a estar en sigilo; si en ese momento algún rival lo ve (`rivalesDe` +
  `celdasVisionDe`; un creep con la niebla de guerra apagada, siempre) y no está en el cono de un rival (ahí lo detectan en el acto), Mesa y Crónica
  «entra en sigilo a la vista». Escondido tras un Sólido, una pared o en la niebla: nada.
- **✨ El Anuncio de un buff** (2026-10-24, dueño: «aunque no se tire nada y se aplique directo, tiene que haber un anuncio»): `dueloBuffMomento` (js/13), desde
  `dueloAplicarEfecto`: un estado con polaridad buff que entró → momento `tipo: 'buff'` con el Anuncio a quien lo recibe (dueño; de un creep, el GM) y la
  Crónica para todos, con los turnos y lo que hace (el `detalle` del preset hasta las notas ⚙/✋). Sobre sí mismo, solo la Crónica. Como `dueloCuraMomento`.
- **⬆⬇ Flechitas al recibir un buff o un debuff** (2026-10-25, dueño; `js/75-flechitas-estados.js`): `flechitasRevisar()` (js/05, una vez por dibujo)
  compara los estados públicos de cada token (`estadoDe`) con los de antes y, por cada estado nuevo con polaridad buff o debuff, `flechitasDibujar` (en el
  recorrido de los tokens que se ven) dibuja ~1,2 s de chevrones verdes que suben o rojos que bajan. No anima la primera vez que ve un token (al cargar el
  mapa o al cambiar de vínculo), ni los derivados, ni a un caído; un token oculto o en la niebla no se delata. Solo dibuja.
- **💨 El Dash** (2026-10-26, dueño; `js/76-dash.js`): `dashEjecutar(tokenId, {nombre, casillas, atacar, alTerminar})` pide la dirección con `elegirDestino` (el vecino más
  cercano a la casilla tocada), arma el camino (`dashCamino`: 3 en línea recta; atraviesa a UN rival y suma una casilla; lo frenan Sólidos, paredes y un segundo
  token) y mueve el token directo (`dashMover`, sin No2 ni oportunidad). Con rival: lo deja antes, guarda `dashPendientes` y llama `atacar(rivalId)` (el creep:
  `CreepAcciones.pagarAtaque` + `acElegirObjetivo` con `ac.objetivoFijo`, js/12 `ui.dash`; el personaje: `FichaCombate.costoAtaque/registrarAtaque` +
  `FichaAcciones.ataqueDeHabArma` + `bnElegirObjetivo` con `bn.objetivoFijo`, js/11 `ui.dash`). `dashResuelto(d)` (el gancho `disparoResuelto`, js/14): si lo
  paró con Parry o lo bloqueó, se queda; si no, sigue hasta el final.
- **😤 Tirar la bronca y el Anuncio del Provocado** (2026-10-26, dueño; `js/77-provocado.js`): `provocarAliado(sc, h)` (desde `ui.provocarAliado` de js/12) pide el
  aliado (en su Rango, o él mismo) y lanza el área en cascada con el centro fijo en ese aliado (`dueloElegirAreaMapa({centroFijo})`), con el Provocado que lleva
  `provocaDe`/`provocaDeNombre` (como el Miedo: duelo.js `limpiarSpec`, `EstadosAplicar`, `FichaAcciones`, el resumen de la ficha). El aviso de un personaje o una
  invocación va como primer paso de «▶ Empieza tu turno» (js/04 `inicioTurnoPendiente`; al «✔ Aplicar», `inicioTurnoAplicar` hace brillar a quien provoca); el de un
  creep, y el de un inicio aplicado sin ese reporte, es el Anuncio de siempre del Provocado (js/04 `provocadoAvisar`), que dice «Estás provocado por Fulano»; al Aceptar (js/16 `momentoAvisoCentro` →
  `provocadoBrilloPedir`), el momento `provocado-brillo` (js/16 → `provocadoBrilloRecibido`) hace brillar al que provoca en todas las pantallas hasta que pasa el turno (`provocadoDibujar`, js/05).
- **⚔🛡 La tanda del Choque pesado** (2026-10-27, dueño; `js/78-choque-pesado.js`): **🛡 Interponerse** (el botón ✨ de los Flash de creep, js/71: aparece
  solo cuando un aliado creep es atacado a 2 o menos y todavía no eligió cómo defenderse; `interponerObjetivos` escucha los duelos abiertos;
  `interponerseUsar` cobra, le pone Interpuesto, lo mueve al lado del aliado y cambia el `defensor` del duelo) · **⚔ Dos al hilo** (y la **🐛 Doble mordida**, 2026-12-11: `repite` en el ataque → `dobleMordidaResuelto`, el segundo duelo contra el mismo rival si sigue pegado y en pie), **⚖ Arrastrar** y el
  derribo de la **Carga que derriba** (`choquePesadoResuelto`, desde el gancho `disparoResuelto` de js/14). La carrera de la Carga (hasta 4, +X, sin
  empuje) es una variante de `cargaEmbestida` (js/55, `ataque.cargaDerriba`). El **Escudo humano** de los creeps es el Miti-Miti entre creeps
  (`mitiMitiDe` y `danioCreep` en js/10; la marca la pone `dueloAplicarEfectoBase`, js/13, a 3 casillas o menos); **Desafiante** (el del Provocar) va a quien
  provoca (js/13). El ✨ de un Flash «sobre sí» (el Blindaje) no ofrece aliados (js/71). El Segundo aliento pregunta qué debuff saca antes de cobrar (js/12).
  **Después (el mismo día, decisiones del dueño):** la marca del creep se llama **«Escudo humano»** (`ESCUDO_HUMANO_NOMBRES` en js/10 acepta también
  «Miti-Miti», el de las copias de antes; `r.mitiMitiTxt` → «se llevó N (Escudo humano)» en el cuadro del daño y la Mesa); **«una vez por combate»** se libera
  al «Finalizar combate» (`unaVezAlTerminar`, js/25, la pantalla del GM, P223); las **zonas del camino de un arrastrado** las revisa la pantalla de su dueño
  (el momento del arrastre lleva `datos.arrastre = {tokenId, celdas}` → `arrastreZonasMomento`, js/78, desde `momentoRecibido`, js/16). La Botonera nueva
  pone al día las **habilidades de clase** del personaje al abrirlo y las guarda enseguida, con un aviso (`FichaGuardado.migrarHabsDeClase`, js/11, P222).
- **🪤👁 Una trampa no se coloca a la vista de un rival** (regla del dueño, 2026-10-27; `js/79-trampas-a-la-vista.js`): al elegir la casilla de una trampa
  (habilidad `trampaDeHabilidad`, consumible `trampaConsumibleEnMapa`, el glifo y el portal; los pilares no) se ven los conos y la alerta del sigilo de los
  rivales que esta pantalla ve (`elegirCasillaTrampa` → `trampaConosRivales`, lo pinta `trampaConosDibujar` desde `dibujar`, js/05); una casilla dentro del
  cono azul de alguno no sirve (`trampaALaVista`, sumado a `trampaFueraDeAlcance`): avisa y la vuelve a pedir. Sin el token de quien la pone (el GM a mano),
  no se mira nada. La zona naranja de alerta sí sirve y no dispara ninguna detección (P226 ✅, dueño).
- **Las ocho del camino a 20 por rol** (2026-10-26, dueño): **😤 Golpe desesperado** (`desesperadoBonos`, js/69: los bonos según la vida PROPIA, con
  `Combatiente.desesperadoBonos`); **💥 Takle** (`saltoHab` de js/55 con `corre`: corre hasta quedar pegado, sin pasar paredes; vale también para una
  habilidad sin arma: `ataque.hab.saltoHab`, js/13; el efecto «Al final del orden» → `alFinalDelOrden`, js/04: se le corta el turno o, si ya era el último,
  pierde el de esta ronda); **💨 Envión** (el efecto «Sube en el orden» → `dueloAdelanto`, js/13: no pasa por encima del que tiene el turno); **🎯 ¡Al
  frente!** (`blinkDeHabilidad` con `alFrente`: a un aliado en el Rango, a una casilla pegada a un rival; `blinkAlFrente` pone el estado y revisa la zona de
  llegada); **💨 Bomba de humo** (`bombaDeHumo`, js/57: `crearNiebla` a sus pies, Sigilo y el cartel del movimiento libre del Hit and run; la usan las
  Acciones de un creep, `ui.bombaHumo` de js/12, y el Asalto por el aviso `bomba-humo-habilidad`, js/11 y js/13). La `dueloDemora` ahora baja N lugares
  (el Cascotazo, Demora 2). El botón ✨ de los creeps (js/71) ofrece rivales cuando la habilidad Flash va contra un rival (el Takle).
- **🕳 Excavar, una sola habilidad, y la estela del túnel** (2026-10-27, dueño, el Goblin tunelero de El origen): una habilidad con `excavar` y `emerger` a la
  vez (`Excavar` de fábrica) usa el mismo botón para las dos cosas: arriba, `acExcavarMeterse` (js/12) cobra `excavarNo2` (1) y lo mete bajo tierra, sin
  cooldown ni SP; abajo, sigue como un ataque que sale apuñalando (`acLanzarAtaqueDeHab` + `emergerToken`, el cooldown arranca ahí). Lo que recorre bajo
  tierra queda en el token como `tunel` ([col, fila…]; `tunelTrasMover` desde `moverToken`, js/07, y el tramo hasta donde sale en `emergerToken`) y todos
  lo ven (`dibujarTuneles`, desde js/05): tierra removida con piedritas que aparece de a una casilla, de atrás para adelante, y se va igual cuando el GM lo
  borra (`tunelBorrar`: al empezar su próximo turno, `turnoDeToken` de js/04; sin orden de turnos, con el ⟳ de la ronda, `tunelMantenimiento`). En la
  niebla no se ve; un token oculto no delata su túnel. **Regla nueva** (`tunel` en `tokenValido`): hay que pegarla.


- **🩺 Cómo quedó el grupo · 🔦 quien ataca se delata · 😇 el Pacto** (2026-10-28, dueño): `js/81-estado-del-grupo.js` (ventana del GM con vida, SP y No2
  con máximo y los estados de cada personaje del mapa; − turnos + y ✕ Sacar en los temporales; se abre sola al cerrar el botín o al publicar sin botín, y al
  pasar a combate). `js/82-delatado.js` (quien crea un duelo contra un rival o una zona queda a la vista en esa casilla hasta moverse o pasar la ronda;
  `mapa/delatados`, lo escribe el GM, sin reglas nuevas). `js/83-pacto.js` (el botón 😇 de arriba; el pacto se gasta en `danioPj`, js/10, y en
  `FichaAcciones.revisarAnkh`). El máximo de vida, SP y No2 se ve debajo de cada circulito del token.
- **🌀 Town portal** (2026-10-29, dueño): `js/84-town-portal.js`. El consumible clásico (`townPortal` en el ítem, `cat-town-portal`) pide una casilla al
  lado del token (`townPortalColocar`, desde `ui.townPortal` de js/11; si se cancela no se gasta) y deja un elemento `townPortal: true`: no es trampa,
  lo ven todos y queda hasta que el GM lo borra. Se dibuja con `townPortalDibujar` (espiral azul que gira; js/05 lo llama en vez del relleno). La pisada,
  `townPortalRevisar` desde `moverToken` (js/07): cualquier token que pasa se va del mapa (se borra su token; la ficha queda) y `usoEn` dispara los
  pulsos en todas las pantallas. Pasar al mapa de la aldea, a mano (GM). Reglas nuevas: el campo `townPortal` y su `usoEn`.
- **🗿 Estoicismo** (2026-10-30, dueño; el Warrior): `js/85-estoicismo.js`. Con el estado (preset `Estoicismo`, `estoico: 2`), el daño (js/10: `danioPj`,
  `danioCreep`, `danioInv`, y la vista previa de «Recibe daño») suma +2 a la Defensa por cada rival pegado que se ve (`estoicoRivales`: ni oculto, ni en
  sigilo, ni bajo tierra, ni etéreo, ni muerto, ni estructura), contado en el momento del golpe (`estoicoDe`), con su renglón en el desglose. Cada pantalla
  mira lo público en cada dibujo (`estoicoRevisar`, como las flechitas de js/75): a quien lo maneja, el Aviso al activarse y en cada cambio (`estoicoAvisar`:
  Aplicar / Resolver a mano, y «No volver a mostrar» hasta que termine, `estoicoCallados`); a todos, el ±N 🛡 flotando (`estoicoDibujar`). La ficha lite (js/15) y la Botonera (js/11, «Def N 🗿») suman el bono de este momento (`estoicoAhora`, con
  `estoicoToken`) y se redibujan cuando cambia la cuenta (`estoicoRefrescar`).

- **🗺 Mapas: el publicado arriba y en verde, el resto por último uso** (2026-10-31, dueño: «que el mapa que está publicado destaque… ubicarlo
  siempre arriba, reordenando los mapas de acuerdo a su último uso, para que los que se usen menos vayan quedando abajo y se pueda considerar
  borrarlo»). `renderMapasMenu` (js/09) ordena con `mapaUsoMs` (js/01): el publicado primero (`.mapa-fila.activo`, fondo verde), después del uso
  más reciente al más viejo; cada mapa dice «Último uso: hace N días» (`mapaUsoTxt`, `haceTxt`). El uso se anota al publicar (`publicarMapa`: el
  que entra y el que sale) en `campanas/<id>/mapa/usos = {ids: {mapaId: fecha}}` (`escucharMapasUsos`; va en `mapa/`, que ya escribe el GM: sin
  reglas nuevas). Se registra desde ese día: los mapas que nunca se publicaron después dicen «Creado hace N · sin uso registrado» y se ordenan
  por fecha de creación.

- **☠ Nube tóxica: ya envenenado, +1 stack por activación** (2026-10-31, dueño: «una vez que estás envenenado, la nube tóxica solamente suma un
  stack cada vez que se activa; puede ser al entrar o al momento de activación dentro del turno»). Reemplaza al «resetea» del 2026-10-26 (que le
  volvía el Veneno a 3). `zonaEstado` lleva `unaVez` + `sumaUno` (la del Debuffer de los jugadores, `comun/skills-clase.js`, y la de los creeps,
  `comun/skills-creep-base.js`): la primera vez, resistencia, daño y Veneno 3; después, al que ya tiene el Veneno y entra (viniendo de afuera) o
  sigue adentro en el Mantenimiento, sin tirada ni daño, `zonaSumarStack` (js/08) le manda `{nombre, stacks: 1}` (Veneno suma sus stacks), con la
  Crónica y la Mesa. Moverse adentro no cuenta. Las zonas ya puestas con `resetea` hacen lo mismo. Probado en el mapa con un creep (3 → 4 → 5).

- **☠ El Veneno de una zona, con cartel y salida a mano** (2026-10-31, dueño: «Cada vez que se aplica el veneno o se suma un stack, tiene que aparecer
  una notificación comunicando esto está sucediendo. Aplicar, resolver a mano.»). Antes de poner Veneno (la primera vez, tras no resistir, en
  `zonaResolverBanner`) o de sumar el +1 (`zonaSumarStack`), la pantalla que resuelve ese token ve un cartel (`zonaVenenoPreguntar`: «☠ <zona>: <quién>»,
  «Veneno 3 → 4», «✔ Aplicar» / «✋ Resolver a mano»). Es un `AvisoCombate.cartel` (no el Aviso modal, que otro Aviso pisaría) y van en fila
  (`zonaVenenoCola`), de a uno; `zonaVenenoRecien` recuerda lo recién aplicado para que el siguiente muestre el número nuevo. Resolver a mano no toca
  el estado y lo deja en la Mesa y la Crónica; al aplicarse, `zonaVenenoContar` pone la Mesa y la Crónica y, si quien lo resolvió no es el jugador del
  personaje (`zonaVenenoJugador`: el dueño de la ficha, aunque lo resuelva el GM con 🎮 el control), le manda su Aviso al centro («Tu Veneno sube:
  3 → 4»). Los stacks de un personaje salen de los turnos de su Veneno en el resumen (el resumen no publica los stacks). Probado en el mapa: un creep
  (GM: aplicar, +1 en el Mantenimiento, a mano, dos seguidas en fila) y Prueba Uno (el jugador decide lo suyo; con el control, el GM decide y al
  jugador le llega el Aviso).

- **🕶 El daño en área delata** (2026-11-01, dueño: opción «el golpe le saca más que su Sigilo», sin tirada): `sigiloDelatarPorDano(tokenId, saco, origen)`
  y `sigiloValorDe(t)` en js/03. Si un golpe de ÁREA le saca a alguien en Sigilo más vida que su valor de Sigilo (personaje: `resumen.sigilo`, o la
  Destreza en fichas viejas; creep: `CreepCalculo.statValor(sc, 'sigilo')` — el mismo número de js/16), se le saca el estado Sigilo con
  `hudEstadoCambiar` (no con `romperSigilo`: **sin** el Marcado 2 turnos de cuando lo descubren) y va a la Mesa «🕶 Fulano se delató y salió del sigilo».
  Lo llaman: `dueloAplicarDano` (js/13) si `d.hab.objetivo` es área, onda, cono o línea (los misiles van por la cascada de áreas pero son de objetivo
  único: no cuentan); `zonaResolverBanner` (js/08), con lo que perdió de vida por la zona; `trampaPasoDanoAplicar` (js/19), el daño de una trampa
  (el que la pisa ya perdió el sigilo al activarla; esto alcanza a los de alrededor de una que explota). «Saca» = vida perdida (lo que se come un
  escudo o la Vida extra no cuenta). La pantalla que aplica el daño necesita poder tocar sus estados (el dueño o el GM); si no, avisa para hacerlo a mano.


- **👑 La corona es el contador** (2026-12-24, `js/174`): una punta por carga, de `jefePuntas` = [quedan, máximo] en lo público del creep
  (`CreepCalculo.tarjetaPublica`). `jefeCoronaEstado` compara con lo último dibujado y arma la animación (romper / recargar).
- **💥 La Protección de jefe se rompe** (N24, 2026-12-24; cuentas en `Combatiente.jefeGastar/jefeVuelve/jefeProtege`, mapa en `js/90`): `jefeFreno` gasta una
  carga y muestra el cartel; en 0, `sc.jefeRota` = {ronda, turno, id}. `jefeRondaRevisar` (js/04, al cambiar el turno, pantalla del GM) la devuelve cuando
  en la ronda siguiente llega ese turno, y llena todas al iniciar un combate. A mano: `jefeAMano` (👑 de la ficha lite). Las rotas a mano sin combate
  cuentan la ronda desde el primer cambio de turno. `zonaDueloEsJefe` lee en una transacción (la copia de la pantalla puede venir atrasada).
- **👑 Protección de jefe sin ventana** (N23, 2026-12-23; `js/90`): la regla se aplica sola; flota un cartel dorado de dos renglones que ven todos
  (`ganchoEvaPublicar(…, {color: 'jefe', sub})`, js/96) y el GM tiene 15 s un botón DOM unido al token (`jefeBoton(tokId, texto, que, alClic)`): «Aplicar igual» /
  «Aplicar completo» / «Que muera igual» (`jefeSalvado`, desde js/13 + js/112 y js/66). Los 15 s corren cuando el cuadro del duelo no tapa el mapa. Reemplaza a la ventana de abajo.
- **🛡 Protección de jefe como recordatorio** (2026-11-01, dueño: «no obligatorio, un recordatorio de reglas y una opción de automatización; que el GM pueda
  definir sobre la marcha»), `js/90-proteccion-jefe.js`: Combatiente aplica la regla por defecto (inmune a Stun, Sueño, Parálisis, Confusión, Pánico; máximo 1
  turno a Pajaritos, Miedo, Provocado, Silencio, Ceguera, Inmovilizado, Agarrado, Sentado, Exhausto) y llama a `window.avisoJefe(info)`: en la pantalla del GM,
  el cartel «Aplicar la regla» / «Aplicar igual» (o «Aplicar completo (N turnos)»); lo segundo se lo vuelve a poner al creep con `{sinJefe: true}`
  (`modificarCreep`). En otra pantalla, la regla con su línea en la Mesa. GM Tools tiene el mismo cartel (`gm-toolset/js/03`).

- **💨 El viento despeja nubes y gases** (2026-11-01, dueño): `despejarEn(celdas, nombre)` (js/13, lo llama el área con `hab.despeja`: cono, línea o flor)
  saca la niebla, el fuego y **las zonas que se dibujan como nube** (`nubeColor`, js/50: tóxica, humo, talco, miasma, gas, vapor, esporas, niebla/bruma)
  **solo en las casillas que toca**: la zona pasa a forma libre con las que le quedan (y sigue funcionando igual: al entrar, en el Mantenimiento, el
  dibujo); sin ninguna, se borra. Toast y línea en la Mesa («💨 Ráfaga de viento despejó N casillas de nube tóxica»). Sin las reglas nuevas pegadas
  (`zona` en «El viento que despeja» de firestore.rules), el recorte de una nube ajena lo rechaza Firestore: el GM o quien la puso la vuelve a crear
  con las casillas que quedan (`add` + `delete`; el id de la zona cambia). Lo usan: Varita del vendaval, Varita de la ráfaga helada (`despeja` en su
  duelo; las copias viejas se ponen al día con `Combatiente.ponerAlDiaItemsFabrica`) y la Ráfaga de viento de creep (`migrarLuzSanadora` le suma
  `despeja` a la guardada).

- **💨 Empujones en línea recta** (2026-11-03, probando Clavar a la pared en el mapa): `dueloEmpujar` (js/13) sigue la dirección tirador → empujado
  (la casilla vecina mejor alineada; si hay dos igual de alineadas, la libre). Antes elegía cualquier casilla más lejana libre y rodeaba la pared o
  el token de atrás, así que Clavar a la pared casi nunca clavaba. Ahora, si lo que tiene atrás es un Sólido, una pared o un token, choca ahí.

- **👁 Sólidos que «se ven enteros»** (2026-11-03, dueño: «que se vea el carruaje también»): casilla **«👁 Se ve entero (carruaje, roca)»** en
  Formas libres (solo con Sólido tildado; `elemVerEntero`, `localStorage` `elem-ver-entero`) y en el ⚙ de un Sólido ya creado; campo del elemento
  `verEntero` (lo copian `escucharElementos`, Ctrl+C/V y el borrador). En `nieblaActualizar` (js/03), si alguna casilla de un Sólido con `verEntero`
  está a la vista, el resto de sus casillas va a `nieblaEnteros` (js/02): se pintan sin niebla (`pintarNiebla`, js/05) y se suman a lo descubierto,
  pero **no** entran en `nieblaVista`, así que lo de atrás sigue tapado (el Sólido corta la vista igual) y un token parado adentro no se ve. Sin
  tildar (los de antes), opaco por dentro como siempre. Reglas nuevas (`verEntero` en `elementoValido`, `elementoCambioValido` y las dos listas de
  update): hay que pegarlas; sin ellas, Guardar avisa «faltan publicar las reglas». Probado en «Claude · pruebas» (capturas `solido-1103-*`).

- **💔 Vida en 0, venga de donde venga** (2026-11-04, dueño: «Bizzante quedó en 0 HP —HP directo— y no se murió, ni se activó su pacto»):
  `js/98-vida-en-cero.js`. Cada segundo mira `fichasPub`: un personaje con `resumen.hp` 0 que no está `muerto` ni `muertoDef`, y que maneja esta
  pantalla (`bnManejo`: el dueño, o el GM con 🎮 el control), pasa a los ~1,5 s por `editarPersonajeMapa` con `FichaAcciones.revisarAnkh` (Fénix,
  Pacto, Ankh del cinturón) + `revisarMuerte` (inconsciente, 5 turnos), y lo anuncia. Antes eso solo lo hacía la ficha cuando su dueño tocaba algo;
  «HP directo» (`cambiarVidaPj`) no revisaba nada y un golpe (`danioPj`) revisaba Pacto y Fénix pero no dejaba caído. Un intento cada 30 s como mucho.
- **⬡ Qué afecta a una casilla** (2026-11-05, dueño: «que uno pueda seleccionar un hexágono libre y que donde hoy muestra… el nombre, que diga hexágono
  libre… y los distintos efectos aplicados a ese hexágono»; `js/104-hex-info.js` + `comun/hex-info.js`). **Gesto**: un clic quieto (se mueve menos de 5 px)
  en una casilla **sin token**, sin herramienta prendida (`herramientaActiva`), sin estar eligiendo un destino (`elegirDestinoCb`), colocando un token
  (`colocando`), en Mover libre ni creando una forma, y sin Alt/Ctrl/Shift. Si en la casilla hay un elemento, se selecciona como siempre (js/06) y además
  sale el cartel. No toca js/06: escucha `pointerdown`/`pointerup` del lienzo en captura, así el paneo, el ping (clic derecho), mover, las herramientas y
  la elección de objetivos siguen igual. Se cierra con Esc, el ✕, un clic afuera del lienzo, un clic en un token o seleccionando uno. **El cartel**
  (`#hex-info`, mismo estilo que `#token-etiqueta`/`#elemento-etiqueta`, debajo de ellos) se rearma cada 0,5 s mientras está abierto y la casilla se
  marca en el lienzo con un borde dorado punteado (`hexInfoDibujar`, gancho en js/05). Título «Hexágono libre», «Hexágono bloqueado» (Sólido o pared) o
  «Hexágono sin explorar». **Qué lista**: los elementos que la cubren y `puedeVerElemento` deja ver (las trampas ajenas sin descubrir no; un invisible
  solo el GM o su dueño, marcado «👁 los jugadores no lo ven», igual que una trampa del GM sin descubrir), con los turnos que les quedan (la misma cuenta
  que el ⏳ de js/05); las auras de estandarte y tótem (`estandarteInfo`, js/73/103) y el aura sanadora (js/70) de tokens que esa pantalla ve (ocultos y
  tapados por la niebla, no); y, con niebla de guerra y una luz distinta de la normal, la luz de la escena. Con la niebla aplicada (jugadores, o el GM
  «como jugador»), una casilla que nunca se vio dice solo «🌫 Sin explorar» y una ya vista que ahora nadie mira suma «👁 Fuera de la vista».
  `HexInfo.describir(el, {quedan, oculto})` y `HexInfo.armar({items, sinExplorar, recordada})` son puras (pruebas en `comun/pruebas.html`): un elemento
  nuevo con efecto se cuenta sumando su línea en `describir`. Probado en «Claude · pruebas» como GM y J1 (capturas `hex-GM-*`, `hex-J1-*`): el jugador no
  ve la trampa del GM ni la forma invisible.

- **🔍 «Ver detalle» de una zona puesta en el mapa** (2026-11-20, dueño: «invoqué el Muro de fuego y después, cuando quería recordar bien qué hacía,
  tenía que ir a la ficha del personaje que lo invocó… arriba, donde aparece el título, a la derecha, un botoncito que diga "ver detalle"»; «siempre
  primero el detalle de cuánto daño hace y en qué contexto, y después todo lo demás»): `js/127-zona-detalle.js` + lo puro en `comun/zona-detalle.js`.
  **📖 Con el glosario al pasar el mouse** (2026-11-22): `zonaDetalleHtml` e `inerteDetalleHtml` arman la tarjeta con `ZonaDetalle.html` (estados,
  resistencias, PdG/Defensa/Evasión, fuego amigo, Mantenimiento…, una vez por tarjeta; ver comun/CLAUDE.md). El globo (`#glo-pop`, z-index 100200)
  queda por encima de la tarjeta (26).
  El cartel del elemento seleccionado (`actualizarEtiquetaElemento`, js/10) suma el botón **🔍 Ver detalle** (`[data-zona-detalle]`, clase
  `con-detalle`) a todo lo que `ZonaDetalle.tiene(el)`: zonas, trampas que esa pantalla ve, terreno en llamas, nubes, portales, Acelerador. De paso,
  la nube y el terreno en llamas ahora dicen qué son en el cartel («☁ NUBE», «🔥 TERRENO EN LLAMAS»; antes «Flor · TRANSITABLE»). La tarjeta
  (`#zona-detalle`, debajo del cartel; ✕, Esc o soltar la selección la cierran; se rearma cada 0,7 s) sale de los DATOS del elemento: arriba y
  destacada UNA frase (cuánto daño o qué efecto, a quién y cuándo) y debajo fuego amigo, de quién es, con qué se puso, cuánto le queda, cuándo se
  dispara, tirada para evitarla, estado que deja, qué frena el daño, altura y la descripción. **Lo que sabe el mapa** (`zonaDetalleCtx`): quién la
  puso (`colocadorDe`; si esta pantalla no ve su token —oculto, en sigilo, bajo la niebla: `loVeoAhora`, el criterio de js/29— dice «No se sabe:
  quien la puso no está a la vista» y no lo nombra en ningún renglón); cuánto le queda (la cuenta del ⏳: turnos de quien la puso si está en el orden,
  si no rondas); y la descripción de la habilidad, que la zona NO guarda: la de un creep sale de su parte privada (solo el GM; al jugador se le
  dice que la ve solo el GM), la de un personaje o invocación se lee de su ficha (`partes/habilidades` / `invocaciones`, por el nombre de la zona).
  Lo que el elemento no guarda dice «a mano» (una nube —Polvareda, Bomba de humo— no guarda quién ni con qué se puso). **«Cuándo» dice lo que hace
  el motor** (js/08): al entrar (o al cruzarla con `zonaCadaPaso`) y, mientras se siga adentro, cada vez que se pasa de ronda (el Mantenimiento) —
  el texto de algunas habilidades dice «al empezar su turno», y no es así. Los tótems y estandartes son tokens (otro cartel): no llevan el botón.
  Probado con clics en «Claude · pruebas 2» (GM y J1: Muro de fuego, Nube tóxica y Bomba de humo de un creep, comparado con lo que hicieron) y en
  el clon de El origen (la Polvareda de la rata).

- **🎁 El botín del jugador: minimizar, y cerrarlo no lo pierde** (2026-11-20, dueño; lo común en `comun/ficha-botin.js`): la ventana «⚔ Batalla
  terminada» (`#bn-botin`, js/11) tiene **«— Minimizar»** en la cabecera (`data-bn-eq="botin-min"` → `bnBotinMinimizar`: cierra la ventana y deja
  la pastilla «🎁 Botín abierto · tocá para volver», que la reabre con `abrirBatallaDeJugador`). **Cerrar, Esc y el clic afuera** pasan por
  `bnBotinPedirCerrar` (`FichaBotin.pedirCerrar`): el cartel «Tranqui: el botín no se pierde…» la primera vez en cada combate. `bnBotinCerrar`
  queda para los cierres internos (pasar a la mochila, el GM que cerró el botín). `abrirBotinMapa` saca la pastilla; `escucharBotinParaJugador`
  (js/12) la saca cuando el GM cierra el botín y, con cada cambio del combate, `bnBotinPastillaAlDia` la vuelve a poner si esa pantalla lo había
  minimizado (al recargar). El 🎁 del borde izquierdo late con «🎁 Botín abierto · tocá para verlo» mientras esté publicado (ya latía; cambió el
  texto). La ventana del GM («🎁 Despojos», js/18) no se tocó. Probado con clics en «Claude · pruebas 2» (GM y J1): Cerrar, Esc, clic afuera,
  minimizar, la pastilla, el 🎁, recargando minimizado y sin minimizar, y que todo se va cuando el GM despoja.

- **🦵🩸👣🦎🔄 La tanda del choque liviano** (2026-11-07, dueño): `js/107-liviano.js`. Tendón cortado (`tendonAlMoverse`, desde `confirmarRuta` js/08:
  1 de vida directa por casilla mientras sangre); Corte en la arteria (`arteriaBonos`, desde `dueloElegirObjetivoMapa` js/13 →
  `Combatiente.arteriaAtaque`); Paso atrás y Escurridizo (`pasoTrasEvasion`, gancho `evasionGanada` de `Duelo.escuchar` en js/14: aviso al centro para
  quien maneja el token, casilla con un clic pintada como las del Salto, minimiza el duelo; Paso atrás gratis con `moverToken`, Escurridizo por
  `confirmarRuta` con `oportunidad: []`); Cambiar de lugar (`cambiarLugarResuelto`, gancho `disparoResuelto`, solo la pantalla del GM, Inamovible
  primero). Detalle en `../docs/auditoria-skills-creep.md`.

- **🕶 El Sigilo de un personaje lo tira su jugador** (2026-11-11, dueño; `js/116-sigilo-jugador.js`): momento `sigilo-pedido` con estados nuevos.
  `percepcionGM` (el escondido —un personaje— caminó y quedó en la zona de alerta de un creep: `sigiloPublicarAvisos`, js/03, lo pide en vez del aviso
  anónimo; al GM, «<creep> percibe movimientos cerca — tirá Percepción») → `sigiloJugador` (quien maneja al escondido tira su Sigilo con su botón; la
  pantalla avisa que lo vio en `datos.visto` y, si no, a los 6 s el GM tira por él) → `listo`. También lo usa `percepcionResolverBanner` (js/16) cuando
  el que camina tiene Percepción aumentada y el escondido es un personaje. Privado (`datos.privado`): lo ven solo el GM y quien maneja al escondido
  (`sigiloMomentoVisible`, js/16). Cada paso lo toma una transacción (`sigiloTomar`). Un creep escondido sigue con el `esperandoGM` de siempre.
  **Una tirada por paso** (corrección del dueño el mismo día): `datos.paso`/`datos.pasos`; al resolverse uno sin descubrirlo, la pantalla que lo
  resolvió abre el siguiente (`Combatiente.sigiloPasoSiguiente`). **El visible que termina el movimiento sin Percepción aumentada** con un escondido
  en su zona de alerta (js/08 `percepcionPublicarAvisos`) ya no publica el aviso anónimo: abre la tirada de verdad (`percepcionAbrir`, en cola
  `percepcionColaFin` si son varios, js/16). **Modo narrativo:** un token con un estado que traba el movimiento se mueve igual, preguntando al
  soltar «¿Moverlo igual?» (js/06 `soltar`).

- **🐞 Dos cambios al mismo personaje a la vez ya no se pisan, y un aviso tomado no se pierde** (2026-11-20, dueño: Bizzante «dejó de recibir los
  debuffs»; js/11). Se vio con Firebase de verdad: en la pantalla de quien maneja al personaje, un aviso de la cola que llegaba justo mientras otra
  cosa lo estaba guardando (un cobro, un anillo, el inicio del turno) quedaba tomado y sin escribir — con la sesión de la Botonera abierta (queda
  abierta desde el primer duelo) el segundo cambio no se guardaba nunca y la acción siguiente lo marcaba como guardado; sin ella, cada cambio leía su
  copia y el último en guardar borraba lo del otro. Ahora: `editarPersonajeMapa(fichaId, cambiar, o)` comparte la sesión de un rato mientras alguien
  la usa (`mantSesiones`: una sola copia en memoria por personaje; `mantSesionTemporal` / `mantSesionSoltar` / `mantSesionAbrir`), usa
  `FichaSesion.marcar` (la deuda) y `asentar`, y con `o.exigirGuardado` tira `Error('NO_GUARDADO')` si no quedó escrito; la deuda de la sesión de la
  Botonera se reintenta sola cada 4 s (antes un guardado fallido no se reintentaba nunca). `recibidosAplicar`: un estado tomado que falla al
  aplicarse o cuya ficha no se pudo guardar vuelve a la cola (`Recibidos.noAplicados`: se reintenta solo, línea roja en la Mesa; a la tercera, «aplicáselo
  a mano»); con la Botonera abierta lo aplicado sigue en memoria y el guardado se reintenta, así que se avisa sin devolverlo (no se aplica dos veces).
  Lo que frena una inmunidad queda en la Mesa con el motivo (comun/ficha-acciones.js). Las recompensas siguen como antes (no vuelven a la cola).
- **🛡 El cartel flotante «INVULNERABLE» / «INMUNE A …»** (2026-11-20, dueño: «que también salte el cartel flotante desde el token, en un
  azul-plateado»): `js/121-cartel-inmune.js`. Reusa el texto flotante del «−2 EVA» (js/96: `ganchoEvaPublicar(id, texto, {color: 'inmune', dur})`, el
  momento sin tarjeta `gancho-eva`; `GANCHO_EVA_COLOR` tiene los colores; el texto ahora admite 40 letras y `datos.ref` = «fichaId» o «fichaId~invId»
  cuando quien publica no sabe el token, como la ficha suelta). `inmuneCartel(tok, texto)` lo publica (no repite el mismo en 1,5 s). De dónde sale:
  **estados** → `window.avisoInmune(info)`, que llama `Combatiente.agregarEstado` cada vez que una inmunidad frena uno (el token por `info.ref`, por el
  id del creep o por el nombre); **golpes frenados por la invulnerabilidad** → `inmuneCartelDano(t, r)` en `danioCreep` / `danioPj` / `danioInv`
  (js/10: por ahí pasan el duelo, las zonas, las trampas, el rayo y el Escudo elemental; no en la vista previa `simular`); **daño de un elemento al que
  es inmune** (resistencia ≥ 99 o identidad ×0) → `inmuneCartelElemento(t, el, res, id)` donde se lee la resistencia: `dueloAplicarDano` (js/13, la
  habilidad y el elemental del arma), el cartel de la zona (js/08), la trampa (js/19), el Escudo elemental (js/106) y el rayo en cadena (js/10); el texto
  es «INMUNE » + `DEBIL_NOMBRE_INM` (js/89). La Protección de jefe: el cartel sale cuando el GM elige «Aplicar la regla» (js/90). En cada pantalla, un
  cartel de inmunidad espera a que no haya cuadro del duelo ni aviso al centro (máx. 25 s, como la Transfusión), no se repite si ya flota el mismo sobre
  ese token y, si flota otro distinto, va una fila más arriba (`ganchoEvaEmpezar`). No llevan cartel: Marcado, la Vaquita, la Piedra bezoar, «no tiene
  armadura». Sin cubrir: el Veneno / Sangrado ya puesto que no hace daño en el Mantenimiento y la Maldición tormentosa sobre un invulnerable.
  Probado con clics en «Claude · pruebas 2» (GM y J1; ver `docs/cola-de-pruebas.md`).
- **⏳ «Hasta el fin del turno de…» y ⚔ la cuenta de ataques al empezar un combate** (2026-11-20, dueño, jugando El origen). **(1)** El
  Desequilibrado de Arrastrar se guarda «no vence» cuando quien arrastró está en el orden de turnos (lo saca `desequilibradosFinTurno`), y por eso se
  leía «∞ / no vence». Ahora `desequilibradoPoner` (js/78) le pone además `hasta: 'el fin del turno de <quien arrastró>'`, y todo lugar que escribe la
  duración de un estado pregunta primero `Combatiente.hastaTxt(e)`: el globo de estados y la tarjeta (js/10, renglón `.hud-estado-hasta`), el hover
  (js/30), el Tablero (js/07), «Cómo quedó el grupo» (js/81), el registro (js/99), las listas de Anular / Disipar (js/13) y el Anillo del curandero (js/25).
  Es solo lo que se muestra: no decide cuándo se va. Un estado nuevo de ese tipo (se guarda permanente, lo saca el sistema) lleva `hasta` en su spec y
  listo (o en su definición de `comun/estados-presets.js`, como **Vigilancia y Aguante**: «hasta que empiece su próximo turno», 2026-11-20). **(2)** `ataquesACeroAlEmpezar` (js/04): al pasar el mapa a Combate con el interruptor, la pantalla del GM pone en cero la cuenta de ataques
  «de este turno» de los personajes (con sus invocaciones) y los creeps con token en el mapa (`Combatiente.ataquesACeroPj / ataquesACeroCreep`); solo
  escribe a quien tenía algo anotado y no toca No2, vida, estados ni cooldowns. Antes, al primero del orden de un combate nuevo le quedaba la cuenta del
  combate anterior (su primer ataque costaba como segundo), porque esa cuenta solo la vacía el inicio de turno y a él nadie se lo empieza.
  Probado con clics en «Claude · pruebas 2» (ver `docs/cola-de-pruebas.md`).

- **👁 Revelar a mano lo que está oculto** (2026-11-20, dueño: «yo como GM no tenía una forma de revelar lo que estaba oculto… Tanto para GMs como
  para jugadores, uno tiene que poder hacerles clic y revelarlas»; `js/122-revelar.js` + las reglas puras en `comun/revelar.js`). **Elementos:** en el
  cartel de la casilla (js/104; cada línea lleva `elId`), arriba y también plegado, `revelarBotonesHex` pone «👁 Revelar «nombre»» (trampa armada sin
  `descubierta`: el GM con cualquiera que vea; un jugador con las suyas, `revelarEsMio`: la creó él o la puso un personaje que maneja), «🙈 Volver a
  ocultar» (trampa `descubierta`, solo el GM) o «👁 Revelar a los jugadores» (algo `invisible`, el GM). Revelar = `descubierta: true`, el mismo campo
  de cuando la detectan (no hay otra lógica de quién la ve: `puedeVerElemento`). Volver a ocultar = `descubierta: false` (**regla nueva, solo el GM:
  hay que pegarla**; mientras no esté, `revelarOcultarTrampa` la vuelve a colocar igual, con otro id, si es del GM o dice quién la puso). Al
  apagarse, cada pantalla la olvida de «las que vi» (`trampaOlvidar`, js/07). **Tokens:** `revelarHudIcono` suma «👁» al primer anillo del token
  (js/10): el GM con uno `oculto` (lo mismo que el 🙈 del ⋯, sin línea en la Mesa) o en sigilo; un jugador con el suyo en sigilo. Sacar el sigilo a
  mano es `hudEstadoCambiar(…, 'quitar')`: sin tirada y sin el Marcado de `romperSigilo` (P254). **✋ Resolver a mano la tirada de detectar una
  trampa:** js/16 guarda `datos.trampaId` y `datos.detector` en el momento de la Percepción; al GM esa tarjeta le queda 3 min en la Crónica con
  «✋ Resolver a mano» (`revelarBotonFeed`, también si el pedido lo creó su pantalla) y, si tiró él, el botón está en su cartel
  (`#percepcion-banner-amano`). `revelarAManoAbrir` → «👁 La detectó» / «🙈 No la detectó»: marca o apaga `descubierta`, corrige el resultado del
  momento (`datos.aMano`) y cada pantalla olvida la trampa si fue «no» (`revelarMomento`). Todo deja su línea en la Mesa (`Revelar.linea` /
  `Revelar.aMano`, por `sigiloAviso`): nombra lo revelado, no lo que se vuelve a ocultar. Dudas: P254. Probado con clics en «Claude · pruebas 2».
  **Ajustes del mismo día (dueño):** (1) **el circulito de la trampa**: con el cartel de la casilla abierto, `revelarCirculoUbicar` (js/122, lo llama
  `hexInfoDibujar` en cada dibujo) pone en `#revelar-hud` un circulito 👁 / 🙈 arriba a la derecha de la casilla por cada cosa que esa pantalla puede
  revelar o volver a ocultar (las mismas opciones que el cartel, `revelarOpcionElemento`); se ve como los botones de un token y hace lo mismo que el
  botón del cartel, que **queda** (dice con palabras qué trampa es). Un clic en el circulito no cierra el cartel (js/104). (2) **El ojo de un token
  oculto por el GM va adentro del «⋯»** (el 🙈 de siempre): `Revelar.token` lo devuelve con `enMenu` y `revelarHudIcono` no lo pone entre los botones
  a la vista; el del sigilo sigue a la vista. (3) **Con «👁 Revelar lo oculto» del menú del ojo prendido, el GM ve las trampas de los jugadores**
  (`puedeVerElemento`, js/07: `soyGM && ojoRevelando`): es solo su visión mientras está prendido, no las marca `descubierta`. (4) Comprobado: el cartel
  de Percepción al caminar al lado de una trampa sale solo con Percepción aumentada (la pasiva o el anillo) o Pisada atenta (`atento`, js/08).
- **🙈 Lo que hace alguien que no se ve, no lo nombra** (2026-11-20, dueño: «no puede suceder que la rata haga algo y se revele»; «si la rata está
  bajo la niebla… no tiene que decir "la rata usó Polvareda"; si está a la vista, ahí sí»). **Un solo criterio para todo texto que le llega a un
  jugador**, en `js/29-accion-incierta.js` + las cuentas con textos en `comun/no-visto.js`: se mira **a quién NOMBRA** el texto (lleve o no «quien»:
  casi ningún `mesaLinea` / `momentoAbrir` del mapa lo lleva, y por eso se escapaban). Nombra a un creep que esta pantalla no ve (niebla, sigilo,
  oculto, tapado por una nube) → solo a él: no aparece, o «🎭 Alguien está realizando una acción incierta» si ya lo conocen (sin su nombre; varias
  seguidas son una; lo del Mantenimiento, nada); a él y a alguien que sí se ve (un personaje) → aparece con «Alguien» en su lugar (lo que le pasa a un
  personaje no se esconde). El GM ve todo. Pasan por ahí: **la Mesa** (`mesaFiltrar` → `inciertaDecidir`), **la Crónica, los Avisos y los toasts de un
  momento** (`momentoRecibido`, js/16, llama a `inciertaMomento(id, d)`: desde ahí `d` va sin el nombre y `nv.modo` dice si va a la esquina) y **la
  tarjeta de un duelo ajeno** (`dueloPasoCronica`). «No se ve» = `loVeoAhora(t)` (lo mismo que dibuja el mapa), con dos márgenes: visto hasta
  `NO_VISTO_MS` (8 s) antes de que llegara la línea cuenta como visto (no para uno que el GM oculta a mano), y lo recién llegado que se escondió se
  vuelve a mirar a los 3 s (`noVistoReintentar`, `momentoNoVistoReintentar`) por si se lo vio enseguida. **Una línea nueva no necesita nada especial:**
  alcanza con que nombre al creep por su nombre de token. La Polvareda / Bomba de humo (js/57) anuncia ANTES de crear la nube (si no, la nube ya
  tapó a quien la usa cuando llega el anuncio). **El 📜 Historial de los jugadores** (js/99 `regVisible`, js/09 `publico`) ahora usa
  `visibleParaJugadores` (antes no miraba la niebla: salían los movimientos, con casillas, de creeps que nunca habían visto) y al entrar el GM ya no
  anota «entró al mapa» de todos. No se tocó: el cuadro del duelo (nombra a quien ataca: atacar delata), el orden de turnos (un creep conocido
  conserva su fila) y el lado del GM con un personaje en sigilo — P255. Probado con clics en «El origen · CLON de pruebas» (GM, J1 y J2).
- **🕵 Zonas de riesgo** (2026-11-20, dueño, jugando de GM con una rata en sigilo: «apretaba Control L… pero me mostraba el cono de visión propio de la
  rata… tiene que haber algún comando… que le permita ver exclusivamente los conos de visión de los rivales… cuáles son las zonas de riesgo y cuáles
  las zonas liberadas»): `js/124-zonas-riesgo.js` + las cuentas en `comun/zonas-riesgo.js` (`ZonasRiesgo.unir / estado / referencia / camino / leyenda`).
  Con un token EN SIGILO que esta pantalla maneja (`zonasRiesgoCandidatos`: el jugador, su personaje o invocación; el GM, un creep o un personaje con 🎮
  el control), el modo (`zonasRiesgoActivas`, no se guarda) pinta desde js/05 (`zonasRiesgoDibujar`) SOLO lo que miran sus rivales: **rojo** = el cono
  de alguno (lo descubren al entrar y el camino se corta ahí), **naranja rayado** = la zona de alerta (cada paso pide una tirada de Percepción), sin
  color = libre; el cartel `#riesgo-aviso` (arriba, al centro) lleva la leyenda. Es la misma cuenta que la detección (`zonasSigilo` de cada rival de `rivalesDe`, la
  que usan `sigiloRevisar` y `sigiloEvaluarRuta`). Mientras está prendido **no se dibujan los 👓 lentes** (así no se mezcla el cono propio del token
  seleccionado). De quién: el seleccionado si es uno mío en sigilo; si no, el primero mío en sigilo. **Solo cuentan los rivales que la pantalla ve**
  (`zonasRiesgoRivales`: `tokenVisiblePorNiebla`, vivos y despiertos): un creep oculto, en sigilo o en la niebla no pinta (no se delata), aunque el
  que está en sigilo o en la niebla sí descubre de verdad; por eso al jugador el cartel le dice «solo de los rivales que ves».
  **Se prende y se apaga** con `#btn-vision-sigilo` («🕵 Ver zonas de riesgo (Ctrl + L)», late arriba a la derecha mientras hay alguien propio en
  sigilo), con **Ctrl + L** (js/06: con alguien en sigilo es este modo; sin nadie, los lentes de siempre) o con el **🕵 del anillo del token**
  (`zonasRiesgoHudIcono`, js/10). Se apaga solo cuando no queda nadie propio en sigilo. `zonasRiesgoEstadoDe(col, fila)` contesta 'riesgo' / 'alerta' /
  'libre' (para las pruebas). Reemplaza al «👁 Ver campo de visión de los rivales» del 2026-11-09 (js/79), que prendía los lentes con «ver todas»: con
  un token seleccionado los lentes muestran solo las zonas de ESE token (`lentesMuestra`), o sea el cono de la rata. **Entrar en sigilo ya no prende
  los lentes solos** (`revisarAutoLentes`, js/03, solo refresca el botón).
  **Qué hace cada modo de visión** (relevado ese día): 👓 lentes (botón, o Ctrl + L sin nadie en sigilo): cono azul + alerta naranja del token
  seleccionado, de cualquiera que se vea; con «👁 ver todas», sin selección, las de los rivales (GM: los personajes; jugador: los creeps que ve).
  👁 del GM → 🌫 Niebla sí/no; «Como jugador» (el GM ve con la niebla de los jugadores); «Revelar lo oculto» (ve a los personajes en sigilo, avisa a
  todos); «👹 Visión de los creeps» (velo sobre lo que ningún creep ve, con `celdasVisionDe`: radio de luz y punto ciego — es la visión de la niebla,
  NO la detección del sigilo); «💡 Luz de la escena». 📏 R / T: el rango del token seleccionado.
  **Lo que descubre sin ser el cono ni la alerta, y NO se pinta** (no son zonas fijas): un rival que camina y deja al escondido en SU cono
  (`percepcionEvaluarRuta`: el cono se mueve con él; con Percepción aumentada, también su alerta en cada paso); «Ve lo oculto» de un rival (lo deja
  ver, `reveladas`); entrar en sigilo a la vista (js/72); pisar una trampa; atacar (js/109, js/82); un golpe de área que saca más vida que su Sigilo
  (`sigiloDelatarPorDano`); Marcado; «Revelar lo oculto» del GM. El oído (`oidoPorJugadores`) y la luz portada son de la niebla: no sacan del sigilo.
  Detalle a saber: adentro de la niebla de una varita solo descubre un rival pegado (`sigiloRevisar`), pero el camino se corta igual en el cono
  (`sigiloEvaluarRuta`); se pinta rojo (lo prudente). Probado con clics en «Claude · pruebas 2» (GM y Jugador 1).
- **🏷 Los tokens de un personaje se llaman como su ficha** (2026-11-20, dueño: «estaría bueno que lo solucione la pantalla del jugador y que además el
  GM tenga permiso para modificarlo»): `tokensSincronizarNombres` (js/09, cada 5 s). **Jugador:** por cada personaje suyo llama a
  `TokensAuto.nombresPonerAlDia({fichaId, nombre})` (comun/tokens-auto.js), que recorre TODOS los mapas de la partida (el primero y los guardados) y
  renombra sus tokens que digan otra cosa; una vez por personaje y por nombre (si lo renombra, de nuevo). **GM:** como antes con los creeps del mapa
  abierto, y ahora también lo intenta con los tokens de personaje: lo permiten las reglas nuevas (solo el campo `nombre`; **hay que pegarlas**) y, si
  todavía no, falla en silencio. Las invocaciones (`fichaId` con `~`) guardan su propio nombre. La ficha hace lo mismo al abrirse y al guardar un
  nombre nuevo (ficha js/12, `FichaSesion.guardar`). Probado en «El origen · CLON de pruebas» (los seis tokens de Rockardo).


- **💍 «Quieto»: Puntería certera y Foco, con lo anotado en la partida** (2026-11-20, dueño: «le aparecía el bono… independientemente de si se
  había cumplido la condición»; `js/126-quieto.js` + las cuentas en `comun/quieto.js`). **Quién se movió en cada ronda** ya no es memoria de una
  pantalla: con orden de turnos se anota en el documento del orden, `iniciativa.movidos` = {tokenId: [rondas]} (js/04 lo lee en
  `escucharIniciativa` y `guardarIniciativa` lo vuelve a guardar podado a esta ronda y la anterior; «Iniciar combate» lo vacía). Lo escribe la
  pantalla que mueve (`quietoMarcar(id, si)`, con `arrayUnion` / `arrayRemove`; sin reglas nuevas: cualquier miembro ya puede tocar ese documento
  si no cambia turno, ronda ni la cantidad de filas). `marcarMovido` (js/04: caminar, Salto, Carga, Takle, y el deshacer) lo llama; además el Dash
  (`dashMover`, js/76), el Parpadeo (`blinkDeHabilidad`, js/13) e interponerse (js/78). **No** lo llaman los empujones, arrastres, trampas, el
  Cebo ni el 🦶 Mover libre. `quietoActivo(id)` = no se movió en esta ronda ni en la anterior **y la ronda es la 2 o más**; `quietoDe` (js/13) lo
  usa para `ataque.quieto`. Sin orden de turnos: como antes (`seMovioEsteTurno` / `seMovioTurnoAnterior`, por Mantenimiento, en esa pantalla).
  **El cartel**: `quietoRevisar` (cada 700 ms) mira los tokens que maneja la pantalla (el GM, todos) y, cuando el bono pasa de apagado a activo
  en combate, arranca el texto flotante de js/96 con `color: 'quieto'` (dorado): «🎯 Puntería certera» / «🔮 Foco». No se publica (cada pantalla lo
  deduce); la primera mirada solo toma nota (al entrar no salta). **El aviso**: `quietoAvisoAntes(id)` desde `confirmarRuta` (js/08), con
  `AvisoCombate.preguntar` → «Moverme igual» / «Cancelar» (Cancelar = `cancelarRuta`); al GM que mueve a otro, en tercera persona. Lo elegido
  «mientras tanto»: P258. Probado con clics en «El origen · CLON de pruebas» (Jugador 1 y GM, con y sin 🎮 el control).
  **Antes del ataque de oportunidad** (P266, 2026-11-24): si el arrastre se frena en el primer paso (se aleja de un rival pegado), `rutaSoltada`
  (js/06) llama a `oportunidadTrasAvisoQuieto` (js/17) en vez de `oportunidadResolver`: primero `quietoAvisoAntes` (que deja `o.pregunto`); Cancelar
  = sin moverse ni oportunidad (el par no queda usado); «Moverme igual» = `quietoMarcar` (lo pierde ya) y recién ahí la oportunidad. Si se frena más
  adelante, el aviso ya salía antes, en `confirmarRuta`. **La vigilancia** (2026-11-30, mismo orden) cae siempre en este segundo caso: frena en la
  primera casilla pisada en la mira (índice ≥ 1), así que el aviso del anillo sale antes de preguntarle al vigilante.
- **⚔ Maestrías por familia de arma** (2026-11-20; la cuenta está en `comun/combatiente.js`, ver comun/CLAUDE.md): del lado del mapa, solo dos cosas.
  `espaldaBono(atq, def, ataque)` (js/13) suma `ataque.espaldaMas` (el +1 PdG por la espalda de la Maestría en armas punzantes, que trae el ataque);
  y los lugares que arman un ataque (js/11 `bnAtacar`, js/12, js/17 oportunidad, js/58 vigilancia, js/78) le pasan a `Combatiente.ataqueDeArma` /
  `ataqueConSuArma` los bonos de quien ataca (`valorDe`), para la Perfora de la ballesta y el texto del cuadro del duelo.
- **🛡 Aguante de trinchera** (2026-11-20, `js/65-patota.js` + `js/10`): `trincheraValor(t)` (la pasiva del token: creep = ficha privada, solo el GM;
  personaje e invocación = el resumen), `trincheraAhora(t)` → `{def, n}` con los rivales de `estoicoRivales` (js/85: los que se ven, en pie, sin
  estructuras), `trincheraDeToken(id)` (lo llama `Duelo.crear`), `trincheraLineaTxt(t)` (🔍 y ficha lite) y `trincheraRevisar()` (redibuja la
  Botonera si cambió la cuenta; lo llama el dibujo, js/05). **La suma está en el daño**: `danioPj` / `danioCreep` / `danioInv` (js/10) cuentan de
  nuevo y la agregan a la Defensa, o a la Defensa especial si el duelo dice `o.frenaEsp` (js/13); sale en `defensaPartes` como un renglón propio.
  La 🔍 de Defensa la completa `lupaContenido` (js/11, sección «En el mapa, ahora»). Lo provisorio: P261.
  **Con cualquier daño** (2026-11-22, dueño): la regla de a dónde va (Defensa / Defensa especial / nada) es `Combatiente.trincheraDelGolpe`, que
  usan las tres funciones del daño; los que llaman solo dicen `o.frenaEsp` cuando lo frena la Defensa especial (el duelo js/13, la zona js/08, la
  trampa js/19). Lo que el bono sumó se lee de `r.defPartes` con `Combatiente.trincheraEnPartes` y se muestra aparte en el aviso del golpe
  (`golpeTexto`), la cuenta de una zona o de un daño directo (`zonaDanoCuenta`, js/08), la línea de la trampa (js/19) y la vista previa de «Recibe
  daño». No suma en lo que no resta defensas (crítico, daño directo, el elemental del arma, lo escrito a mano). GM Tools no lo cuenta: avisa (P283).
- **💨 La Prisa ya no ordena** (2026-11-20, dueño: +5 a la tirada de Iniciativa): `ordenarIniciativa` (js/04) ordena solo por el valor; se fueron
  `tokenTienePrisa`, la 🏃 de la lista y el cartel «Aplicar / Resolver a mano». `js/86-prisa.js` conserva el nombre pero ahora es el botón Ordenar
  (`iniciativaOrdenar`, que deja listo «▶ Iniciar combate» con `OrdenTurnos.marcasAlOrdenar`) y el aviso de los puestos (`iniciativaAvisarPuestos`).
  `iniciativaTirar` suma el +5 a un personaje cuyo resumen todavía trae `prisa` (publicado antes del cambio, con la Iniciativa sin el +5).

- **🎁 Dar un ítem (o DDE, o despojos) desde el token** (2026-11-21, dueño; `js/128-dar-jugador.js`): en el menú «⋯» del token de un personaje (no una
  invocación), solo para el GM, «🤝» (desde el 2026-11-23, P278; antes 🎁) (`darJugadorPuede`, `darJugadorAbrir`; `icono('dar')` en js/10) abre la ventana común `DarJugador.abrir`
  (comun/dar-jugador.js) con ese personaje ya marcado; carga antes `bnCargarPiezas` (catálogo, filtro), `acCargarPiezas` (el Ver) y el asistente de
  ítems. Quien recibe: `recibidosAplicar` (js/11) muestra `DarJugador.cartel` en vez de «Botín concluido» cuando la recompensa es un regalo.

- **🤝 Dar, el botón del borde izquierdo** (2026-11-22, dueño, opción A: «un solo botón 🤝 Dar… que abre una ventana distinta según quién lo toca»;
  `js/128-dar-jugador.js`, `#toolkit-dar`, entre el 🎁 y el 🗺 del dock, mismo estilo cuadrado en mapa.css): `DarJugador.puerta({gm: soyGM, propios:
  darDockPropios()})`. El GM → `darDockAbrirGM` («🤝 Dar a un jugador», sin nadie marcado; carga las mismas piezas que el 🤝 del «⋯»). Un jugador →
  `darDockAbrirPasar(fichaId)`: abre la sesión del personaje sin mostrar la Botonera (`bnAbrirSesion` + `bnSesionLista`; si la Botonera de OTRO
  personaje estaba abierta, la cierra) y `Intercambio.abrirDar`. `darDockPropios` = los personajes que maneja esta pantalla (`bnManejo`: los suyos o
  los que el GM tiene con 🎮), así el GM con el control elige «Dar como GM» o «Pasar algo de la mochila de X», y un jugador con varios elige desde cuál.
  En combate, si el elegido no está pegado: «… La regla no permite pasarle cosas en modo combate… ¿Querés dárselo igual?» (`Intercambio.avisoNoAlLado`,
  «Dar igual» / «Cancelar»). El 🎁 sigue siendo solo el del botín.

- **⏭ Pasar de ronda** (2026-11-21, dueño: «un botón para el GM que diga PASAR DE RONDA, que se saltee todos los turnos pendientes de la ronda y
  vuelva al primero»; js/04): en el pie del orden de turnos, solo el GM, cuando hay orden y el combate no está «por iniciar» (`#ini-pasar-ronda`).
  `iniciativaPasarRonda()`: si quedan turnos sin jugar (`OrdenTurnos.pendientesRonda(iniciativa, iniciativaFueraDeJuego)`) pregunta con
  `Confirmar.preguntar` nombrándolos; después `iniciativaSiguiente({pasarRonda: true})`: termina el turno en curso (en un turno libre, el de quien lo
  tenía), los que faltaban (`saltaRonda`, también los caídos) pasan su turno sin jugar (inicio y fin con la clave `mapa:paso:ronda:id`, sus zonas un
  turno menos; quien demoró con ▼ no repite el inicio), el Mantenimiento de la ronda y el turno queda en el primero que puede jugar, con su «▶ Empieza tu
  turno». Mesa: «⏭ El GM pasó de ronda: se saltearon los turnos de …» (sin nombrar a los que no se ven). Lo elegido «mientras tanto»: P269.
- **Turno libre, revisado** (2026-11-21, dueño: «¿retoma la ronda de turnos como venía antes de otorgarle el turno libre? Debería ser la segunda»):
  ya era así. Con «✅ Terminar turno» del jugador (o «↩ Volver a…» del GM) el turno vuelve a quien lo tenía (`iniciativaVolverDeLibre`), sin cambiar
  de ronda ni recargar. Probado con clics.
- **☠ A un caído no lo afecta nada** (P387 5, dueño, 2026-11-28; P388): `tokenFueraDeCombate(id | token)` (js/98, la cuenta en
  `Combatiente.fueraDeCombate`) es EL criterio para dejar afuera a quien está en 0 de vida (personaje, invocación o creep) de todo lo que alcanza a varios:
  áreas, ondas, conos y líneas (js/13, y el sub-duelo de la cascada si cayó en el medio), Meteoro y Tormenta (js/118), Barrido / Remolino (js/108), Salto
  aplastante (js/55), rayo (js/10), perforante (js/42), zonas (`zonaAplicaA`, `zonaEsMia`; js/08 y js/112), trampas (`trampasEvaluarRuta` no las dispara
  —un portal sí lo lleva—, `trampaAfectados` no lo alcanza), el Silencio del tótem (`totemSilQueCubre`, js/134; `silencioDeLugar`, js/73), los
  estandartes (js/53), la Calavera (js/52) y `aliadosAlLado` (js/26). Un camino nuevo que alcance a varios, que use este. Al volver a la vida cuenta desde
  el próximo chequeo normal. **`aliadosAlLado` es la de js/26** (`{id, t}`); la de la Patota se llama `patotaAliadosAlLado` (js/65: antes tenía el mismo
  nombre y la pisaba, y desde el 2026-10-21 el Muro de escudos, el Orbe, la Campana, el Mate y los Estandartes no encontraban aliados).
- **🔁 Un nombre global no se repite entre archivos** (2026-11-29): todos los `js/*.js` del mapa (y lo de `comun/` que se carga suelto) comparten
  los nombres; una `function` con el mismo nombre en otro archivo pisa sin aviso a la anterior. Pasó dos veces: `aliadosAlLado` (arriba) y
  `renderRerollBoton` (la del 🧚 Golpe de suerte, js/39, pisaba la de la 🪙 Moneda, js/02, desde el 2026-10-12: el mapa no mostraba la 🪙 ni la 🃏
  del rincón; ahora se llama `renderGolpeSuerteBoton`; P403). Lo vigila una prueba de `comun/pruebas.html` («🔁 Ningún archivo…») para el mapa,
  la ficha, GM Tools y el generador de tiendas: antes de sumar una función nueva, un nombre propio (con el prefijo del archivo).
- **💀 Un caído queda como cayó** (P257, dueño, 2026-11-21; la cuenta en comun/: `FichaMantenimiento`, `CreepAcciones`, `Combatiente.estaCaido`):
  «▶ Iniciar combate» no le llena los No2 (`combateNo2Llenos` saltea a `iniciativaFueraDeJuego`); al empezar su turno, al saltearlo y al pasar de ronda
  no recarga ni regenera nada (solo la cuenta para morir; un creep con la Llama de Fénix sí revive). **Al caer se le van los estados**: un personaje en
  `FichaAcciones.revisarMuerte` (js/98 `vidaCeroRevisar` lo cuenta en la Mesa), un creep en `modificarCreep` (js/09: si la vida pasó a 0,
  `Combatiente.caerLimpio` y `creepCaidaContar`). Las invocaciones no se reviven: al caer se desinvocan (dueño). Dudas: P270.
- **🎯 Las Apuntadas de las ballestas, compartidas entre pantallas** (2026-11-21, dueño: «arreglalo también»; js/126 + `Quieto.apuntada` /
  `Quieto.apuntadaFirme` en comun/quieto.js): con orden de turnos, «se movió» sale de lo anotado en la partida (`iniciativa.movidos`), como Puntería
  certera: `apuntadaActiva(id)` (Apuntada: no se movió en esta ronda; desde el 2026-11-23, desde la ronda 2) y `apuntadaFirmeActiva(id)` (ni en esta ni en la anterior,
  desde la ronda 2). Las usan js/13 (la Apuntada, al apuntar) y js/35 (`arcoBonos`, la firme). Cuenta lo que el token hace (caminar, Salto, Dash…);
  que lo muevan (empujón, Mover libre) no. Sin orden de turnos, como antes. (El cartel y el aviso, desde el 2026-11-23: abajo.) Probado con clics: J1 camina
  en su pantalla y el GM con 🎮 el control dispara desde la suya → sin Apuntada; ronda nueva, quieto (y con un Mover libre del GM) → «+2 PdG».
  **Como el anillo (P271, 2026-11-23)**: ya no vale en la ronda 1 (la simple tampoco; `apuntadaActiva` exige ronda ≥ 2). En js/126: `apuntadaValores(t)`
  (personaje e invocación por su resumen; un creep, del arma en la mano, solo el GM), `quietoBonos` suma las Apuntadas y cada bono se mira con su regla
  (`quietoBonoActivo`): el cartel dorado «🎯 Apuntada» / «🎯 Apuntada firme» y el aviso antes de caminar (`quietoAvisoAntes`) y antes de una habilidad
  que mueve (`quietoAvisoHab`) nombran solo los activos (con el anillo, un solo aviso). **Por qué no suma**: `quietoFiltroAtaque(ataque, arma)` (con
  arma: Puntería certera y las Apuntadas de ESA arma; una habilidad de PdG.Esp: el Foco), `quietoExplicar`, `quietoNoSumaTxt` (js/13 lo manda al duelo
  como `quietoNo`: «🎯 Apuntada +2: no suma — es la ronda 1 del combate…») y `quietoLupaHtml` (js/11 lo agrega a la 🔍 de Atacar de un personaje, un
  creep o una invocación: «En el mapa, ahora»). Probado con clics en «Claude · pruebas 2». Dudas: P293.
- **🔥 El Muro de fuego quema al empezar el turno** (P259, dueño, 2026-11-21: «debería hacer daño a un personaje/token al iniciar el turno del mismo, si
  este está parado sobre el muro»; js/08): una zona con `alEmpezar` adentro del JSON de `zonaEstado` (sin regla nueva de Firestore) no pega en el
  Mantenimiento a quien está en el orden de turnos (`zonaPorTurno`) sino al EMPEZAR SU TURNO: `zonasAlEmpezarTurno()` (llamada desde
  `escucharIniciativa`, js/04, cuando cambia el turno; una vez por token y ronda, `zonaTurnoVisto`; no en un turno libre ni en uno repetido) revisa
  solo esas zonas para el token del turno, en la pantalla que lo resuelve (`zonaResuelvoYo`), con el cartel de siempre. Sin orden de turnos (o un
  token que no está en la lista), como antes: en cada Mantenimiento. Al entrar o cruzarlo, igual que siempre. «Ver detalle», el cartel de arriba
  (`ZonaDetalle.cuandoZona`) y el globo de estados (js/103) dicen «al empezar el turno de quien la puso (P432, 2026-11-30; antes, el de cada uno de adentro)». Las copias guardadas en creeps se ponen al día solas
  (`Combatiente.migrarLuzSanadora`). Probado con clics: lanzado desde las Acciones de un creep; al pasar de ronda le salió el cartel solo al que
  empezaba su turno (J1) y no a J2, también encima; a J2, recién al empezar el suyo. **La Varita del muro de fuego, igual desde el 2026-11-23**
  (P272): su `especial.duelo` trae `zonaEstado: {alEmpezar: true}` (sin estado: `crearElementoZona`, js/13, guarda el JSON también cuando solo trae
  `alEmpezar`) y `zonaCadaPaso` (quema al cruzarlo, P294); las copias viejas, `ITEMS_AL_DIA` de `Combatiente.ponerAlDiaItemsFabrica`. «Ver detalle»
  (js/127, `zonaDetalleDescripcion`) muestra el texto de un ítem si la zona no sale de una habilidad (la mochila de quien la puso, puesta al día con el
  catálogo; carga el catálogo con `bnCargarPiezas` si hace falta). Otras zonas «en cada Mantenimiento» sin tocar: P295.
- **▶🔥 La zona como un renglón de «Empieza tu turno»** (dueño, 2026-11-22, opción A: «esta superposición de menús no me gusta»; js/08 + js/16): las
  zonas de «al empezar su turno» (`alEmpezar`, el Muro de fuego) ya no abren su cartel cuando a ese token le sale la ventana «▶ Empieza tu turno» en
  esta pantalla (un personaje o una invocación: `inicioTurnoTarjetaSobra`). `zonasAlEmpezarTurno` las junta (`zonaJuntar`, que intercepta
  `zonaEncolar`) y `zonaInicioOfrecer` las suma a la ventana (`inicioZonasSumar`) o las deja esperando (`zonaInicioEspera`, 15 s; si la ventana no
  llega, o ya se cerró en ese turno —`inicioYaCerrado`—, el cartel de siempre). En js/16, `inicioVentanas` (por momento) y `inicioVentanaDibujar`: un
  renglón por zona (`zonaInicioRenglon`: el texto de `zonaCartelAntes`, el mismo del cartel) con su botón adentro del paso (`AvisoCombate`, `pasos[].botones`),
  habilitado después de «✔ Aplicar» (P274); con zonas pendientes, «✔ Aplicar» no cierra (`sinPie` mientras falta algo; «Entendido» al final). El botón
  (`inicioZonaIr` → `zonaInicioResolver`) esconde la ventana (`AvisoCombate.esconder`) y resuelve con `zonaResolverBanner` de siempre (`zonaBanner.enInicio`:
  sin cartel; `renderZonaBanner` devuelve el resultado); `inicioVentanaVolver` la muestra de nuevo cuando no hay otro aviso ni cuadro del duelo abierto.
  Un reloj (500 ms) la aparta mientras haya un cuadro del duelo abierto en esta pantalla (`inicioDueloAbierto`) y la vuelve a mostrar si otro aviso la
  reemplazó. «▶ Aplicar por él» del GM o aplicado al pasar el turno: la zona sigue con su botón. Un creep, sin cambios. Probado con clics (cola 2026-11-22).
  **Recargar la página con el inicio sin aplicar** (cola 2026-11-23): antes se perdían la ventana y el renglón (la zona no se aplicaba nunca; el inicio,
  solo al pasar el turno). Ahora el listener de momentos deja pasar el «inicio-turno» viejo de esta pantalla que sigue esperando (`inicioRecuperable`:
  de la última media hora) y `inicioRecuperar` espera al orden de turnos y al modo del mapa (`iniciativaCargada`, `escucharModo.listo`), mira que siga
  siendo su turno (`inicioTurnoVigente`, js/04), vuelve a abrir la ventana y, 1,5 s después, `zonasAlEmpezarTurno()` junta otra vez las zonas (sin el
  inicio aplicado ninguna se pudo haber tirado: P274). El momento recuperado sigue recibiendo sus cambios (el GM lo aplica / pasa el turno). La frase
  del veredicto: «Se aplicó solo al pasar el turno.» + «Lo de la zona sigue pendiente: tiralo igual.» solo mientras falte alguna. Dudas: P299, P300.
- **🔥 El daño de una zona sin tirada: lo que lo frena, a la vista** (2026-11-23, dueño: «en el Muro de fuego, si bien no se resiste, el daño sí lo
  frena la resistencia al fuego»): el daño ya restaba la resistencia a su elemento en los tres caminos (al entrar, al cruzar, al empezar el turno: el
  cartel de la zona → `danoDuelo` → `dueloAplicarDano`); ahora el texto lo dice. `zonaCartelAntes` (js/08) le pasa a `ZonaDetalle.sinTiradaTexto` el
  elemento, la resistencia de quien lo recibe (un personaje: su resumen; un creep: solo en la pantalla del GM; una invocación: sin número) y su Suela
  gruesa si la zona es del piso → «No hay tirada para esquivarla: le entra 1d4 de daño de fuego (lo frena su resistencia al fuego 2)»; con 99, «es
  inmune al fuego». `zonaDanoCuenta` y la fila de la cuenta del duelo (js/13) dicen «resistencia al fuego» (`Combatiente.resElementalCuenta` /
  `resElementalNombre`). Probado con clics en «Claude · pruebas 2» (cola 2026-11-23). Dudas: P296 (la varita, sin «directo», la frena también la
  Defensa especial), P297.
- **🔥 La resistencia de quien recibe, con número solo para su bando** (P297, dueño, 2026-11-23: «que el equipo rival no vea el número, pero que sí
  diga resistente al fuego»): `zonaCartelAntes` (js/08) le pasa `sinNumero` a `sinTiradaTexto` si la pantalla es del bando rival
  (`Combatiente.verResDe(soyGM, t.tipo)`: el GM, el de los creeps; un jugador, el de los personajes); de un creep, a un jugador le arma la resistencia
  con lo descubierto (`vinculo(t).revelado`, js/89). El resultado del cartel (`zonaBanner.resultado`) sin el número si es del rival; el del momento
  (Crónica) y la línea de la Mesa del daño directo (`danoDirectoAvisar`), siempre sin el número (`Combatiente.resSinNumero`). js/10: el renglón de la
  resistencia de `defensaPartes` lleva `res: 1` y js/13 `armarCuenta` lo pasa a `dano.cuenta`: el cuadro del duelo (comun/duelo.js, `danoSinRes`) lo
  muestra sin valor al bando rival y la Mesa siempre sin el número. El aviso de los saltos del rayo (js/10), sin el número. Dudas: P298.
- **🔥 La Varita del muro de fuego, daño directo** (P296, dueño, 2026-11-23): `danoDirecto` en su `especial.duelo` (comun/catalogo.js) → el muro sale con
  `zonaDirecto` (no lo frenan la Defensa ni la Defensa especial; sí la resistencia al fuego y la Suela gruesa). Las copias guardadas se ponen al día
  solas (`Combatiente.ponerAlDiaItemsFabrica`, lista `ITEMS_AL_DIA`). Probado con clics en «Claude · pruebas 2» (cola 2026-11-23).

- **📋 Respuestas a P252, P256, P259, P260 y P262** (2026-11-22, cola): (1) el fin del combate vacía también el orden de turnos (comun/tokens-auto.js).
  (2) `hudAplicar` (js/10): subirle la vida a mano a un caído pregunta «¿Querés resucitarlo con N de vida?» (Sí = `revivirToken(t, {val, aMano: true})`,
  js/98: sin preguntar cuánta, forma `'corta'` —la animación corta de js/125—, línea «…subiéndole la vida a mano»; No = nada). (3) `crearNiebla` (js/13)
  guarda `zonaCasteadorRef`/`zonaCasteadorTipo`/`zonaNombre` (desde la habilidad o varita, la Bomba de humo de js/57 y el virote de humo de js/33; campos
  que las reglas ya aceptaban); `nubeColocador` (js/127) los lee —`colocadorDe` no, a propósito: la nube sigue venciendo por Mantenimientos— y el cartel
  de arriba (`elementoQueEs`, js/10) dice «(alguien)» si esta pantalla no ve a quien la puso. (4) **«🔍 Ver detalle» de los tótems y estandartes**: el
  botón va en `#token-etiqueta` (js/10, `data-inerte-detalle`) y abre la misma caja `#zona-detalle` (js/127: `inerteDetalleCtx/Html/Refrescar`; un
  detalle por vez, `c.dataset.de`). El estandarte guarda con qué se clavó (`estandarte.con`, js/73); lo público, `estandarteDe/DeId/Con` (js/09).
- **🙈 Un área contra alguien que no se ve va aparte** (2026-11-22, P263, dueño: «no se debería abrir el duelo para el atacante… si lo logra, todo
  eso debería pasar desapercibido por el equipo rival»; «si el que está escondido tarda… el juego se frenaría»), `js/130-area-oculta.js`.
  `dueloElegirAreaMapa` (js/13) separa con `areaOcultosDe(hab, objetivos)` a los que la pantalla que la lanza no ve (`loVeoAhora`, sin contar los
  propios; solo si `areaOcultable(hab)`: de rivales, con tirada de quien la lanza; afuera aliados, Tormenta/Meteoro, misiles, zonas con duelo, daño
  contra cada uno). Su cascada sigue con los visibles (las chispas de la Lanza, solo sobre ellos); si no quedó ninguno: el mismo «No hay nadie
  adentro del área» y sin animación. `areaLanzarOcultos` crea **un área por escondido** con `hab.oculta` (y `hab.ocultaDe` = el área de los
  visibles), `pdgCompartido` = la tirada de quien la lanza hecha ya (`areaTiroOculto`: la fórmula de `habValor` de sus ganchos —Botonera nueva,
  invocación o Acciones del creep—, con sus «÷2»; si no, el número de su ficha) y `hab.danoCompartido` (`areaDanoOculto`, si es de una tirada para
  todos). `areaCrearSiguienteSubDuelo` le pone `grupo.oculto` al sub-duelo. El resto lo hace `comun/duelo.js` con dos ganchos de `Duelo.escuchar`
  (js/14): `veOculto` = `dueloVeOculto` (quien lo maneja, el GM con 👁, o quien lo ve ahora) y `valorOculto` = `dueloValorOculto` (el valor de un stat
  para la tirada que hace sola la pantalla del GM a los 40 s). El círculo de esa área solo se dibuja para quien lo ve (`areaOcultaLaVeo`, js/05); el
  golpe de la onda y de la Lanza (`dueloGrupoResuelto`) y el «débil/resistente» (`dueloAplicarDano`) no salen sobre un escondido; un cartel que
  flota sobre un token (`ganchoEvaEmpezar`, js/96: inmunidades, «−2 EVA») no sale en una pantalla que no ve ese token. La Mesa: js/29
  `mesaOcultaVer` (las líneas `oculta-<pj|creep>:<desde>`: su bando, el GM con 👁 o quien lo ve; decidido una vez por línea, `mesaOcultaDecision`).
  Si el daño le saca más que su Sigilo, se delata como siempre (`sigiloDelatarPorDano`; P288). Dudas: P287.
- **🙈 Lo que salta con el golpe a un escondido no lo delata** (2026-11-24, P320, dueño: «como propusiste»; `js/130-area-oculta.js`, al final):
  `dueloAplicarDano` (js/13) corre con `areaOcultaCon(d, …)` y los ganchos del duelo `aplicarEfecto`, `habResistida` y `orbeSalvajeAnunciar` (js/14),
  también. Mientras dura: `mesaLineaMarca(desde)` (la piden `mesaLinea` y `mesaPublicar` de comun/mesa.js) marca la línea `oculta-<pj|creep>:<desde>`
  con la ficha del escondido; `momentoMarcaOculta` (js/16 `momentoAbrir`) le pone `datos.escondido` (a quien va dirigido, `paraUid` o `paraUids`, le
  llega igual); `areaOcultaCalla` frena `toast` (js/01) en la pantalla que no lo ve. Lo de quien lanzó va con `areaOcultaAfuera` y texto neutro
  (`talNeutro`, `talLineaAfuera`, js/53: el diablito con `sinPorque`, «un Espejito», Relicario, Cruz de plata, «su objetivo» en el Orbe salvaje). El
  «se delató» se mira antes de los talismanes, va afuera, y `areaOcultaDelatado` corta la marca. El contexto es de la pantalla: lo de un escondido
  espera a que termine lo que corre y viceversa (como mucho 8 s). comun/duelo.js: `pdgEspGanado` y `habResistida` recorren `todosDuelos` (también los
  ocultos) y el d6 del Orbe salvaje va con `conOculta`. Probado con clics en «Claude · pruebas 2».
- **🙈 El inicio de turno de un escondido: a sus aliados sí, a sus rivales no** (2026-11-23, dueño: «en realidad a los rivales no les debería salir
  nada, a sus aliados sí»). **Una sola regla de «quién ve a quién»**: `NoVisto.loVeElEscondido({tipo, soyGM, ojo, loVe})` (comun/no-visto.js) — lo de
  un escondido lo ve su bando (personaje o invocación → los jugadores; creep → el GM), el GM con 👁 y quien lo ve ahora (`loVeoAhora`). En js/29:
  `escondidoLoVeo(tipo, tok)` (la usan `mesaOcultaVer` —las líneas `oculta-…` de la Mesa, también las del duelo oculto— y los momentos),
  `escondidoDe(id, fila)` → `{tipo, tokenId}` o null (sigilo sin delatar, oculto por el GM, su fila 🙈, adentro de una nube, invisible; un creep que
  ningún jugador ve: `NoVisto.escondido`) y `momentoEscondidoVer(d)`. **Cómo se marca**: un momento con `datos.escondido` lo ven solo los que lo ven;
  con `datos.sinEscondido`, solo los que NO lo ven (js/16 `momentoRecibido`, después de `inicioTurnoMomento`; a quien va dirigido, `paraUid`, le llega
  siempre). En js/04: `turnoDeToken` ya no tira las líneas de un escondido, las devuelve marcadas (`turnoMarcar`) y su reporte de la Mesa sale
  `oculta-pj:reporte` / `oculta-pj:recordatorio` con la ficha (`FichaMantenimiento.publicarReporte(…, oculta)`, `marcaOculta`); `turnoTarjetasAbrir`
  reparte con `NoVisto.tarjetasTurno`: la tarjeta de quien empieza lo nombra y va marcada si está escondido; a sus rivales, aparte, lo de los demás
  (o «Ronda N · Pasa el turno»); otro escondido (el que terminó), su propia tarjeta. Lo usan ▶ Siguiente, ▶ Iniciar combate, ⏬ Demorar y ↩ el fin
  del turno libre; «▶ Empieza tu turno» (`inicioTurnoPendiente`) y el Provocado van marcados. El anillo dorado ya respetaba lo que ve cada pantalla.
  Para el GM, un personaje escondido ya no deja «▶ Aplicar por él» (salvo con 👁): se aplica solo al pasar el turno. Probado con clics en «Claude ·
  pruebas 2» (GM, J1, J2): Blanco J2 en sigilo y envenenado, y un creep en sigilo y envenenado. Dudas: P290.
  **(2026-11-24, probado con clics las cuatro tarjetas y el fin de turno)** Lo que se va al terminar el turno (Tropezado, Acelerado) ahora deja su
  línea («se terminó»), así el fin de turno de un escondido tiene su tarjeta aparte. Al GM sin 👁 tampoco se le nombra al escondido en el botón
  «↩ Volver a…» (solo si está en su lista), en el cartel de «Es el turno de…» (`iniciativaDarTurno`) ni en el de ⏭ Pasar de ronda (cuenta solo a los
  que ve); la línea «se saltearon los turnos de…» nombra solo a los que se ven (ya no dice «alguien más»). Duda: P325.

- **💀 Caer, el mismo corte en todos lados** (2026-11-23, P270): `modificarCreep` (js/09) usa `Combatiente.caerSiCayo` (el mismo que GM Tools, que desde hoy
  también limpia al creep que cae ahí: gm-toolset/CLAUDE.md). Un personaje que cae desde la Botonera nueva (`bnRevisarVida`) o en su pase de turno
  (`mantFijarHp`) ya perdía los estados en `FichaAcciones.revisarMuerte`; ahora además deja la línea «💀 X cayó: se le fueron N estados (…)»
  (`caidaContarPj`, js/11), como `vidaCeroRevisar` (js/98).
- **🌋 La Fogata y el Chorro de lava, al empezar el turno; la lava, por paso** (P295, dueño, 2026-11-25; js/08): las dos varitas llevan `alEmpezar` en
  `especial.duelo.zonaEstado` (como el Muro de fuego: renglón de «▶ Empieza tu turno», no en el Mantenimiento si está en el orden). La lava suma
  `porPaso` (adentro del mismo JSON, sin reglas nuevas): `zonaRevisarEntrada` cuenta las casillas del camino que pisa adentro (no levitando ni
  volando) y las encola con `zonaEncolar(el, t, n)`; `zonaResolverBanner` tira el daño `golpes` veces (cada golpe con su cuenta, «paso k:» en el
  resultado; corta si cae) y `zonaCartelAntes` dice «Dio N pasos…: le pega una vez por paso». **👟 La Suela gruesa solo en lo que es SOLO del piso**
  (`suelaFrena(el)` = `alturaDe(el) === 'piso'`, en vez de `tocaElPiso`; también js/19 para las trampas de «piso y aire» y `ZonaDetalle.frenoDe`).
  `zonaEncolar`: si el cartel de esa zona y ese token ya muestra el resultado, lo nuevo va a la fila (antes se perdía). «Ver detalle» y el globo de
  estados (js/103) dicen «al entrar, en cada paso que dan adentro y al empezar el turno de quien la puso (P432, 2026-11-30; antes, el de cada uno de adentro)». Las zonas ya puestas terminan como estaban; las
  copias de las varitas se ponen al día solas (`ITEMS_AL_DIA`). Probado con clics en «Prueba · General» (cola 2026-11-25). Duda: P333.
- **☠ La Varita de miasma, al empezar el turno; 💨 los Pedos, todos juntos en el Mantenimiento** (P295, dueño, 2026-11-25). La miasma: `alEmpezar`
  en su `zonaEstado`, 2 turnos y `zonaAltura: 'ambos'` (comun/catalogo.js; las copias, `ITEMS_AL_DIA`); va por el cartel de siempre (tiene chance de
  Veneno: no es `zonaDueloCompatible`), como renglón de «▶ Empieza tu turno». Los Pedos (`zonaDueloJunta`, js/112: zona con `duelo` y ese nombre):
  `zonaRevisarMantenimiento` (js/08) marca `zonaDueloEnMant` mientras revisa y `zonaDueloPedir` no pide la tanda de cada pantalla
  (`zonaDueloMantPedido`); la pantalla del GM arma UNA tanda por nube con todos los de adentro (`zonaDueloMantenimiento`, id fijo
  `zmant-<zona>-<Mantenimiento>` con transacción: dos pantallas del GM no la duplican) con `hab.mant`. Si no aparece en 5 s (el GM mira otro mapa),
  cada pantalla pide la suya con la misma marca. La tirada: `zonaDueloTiradaGuardada(zonaId, mant)` (js/13 `areaCrearSiguienteSubDuelo`) solo toma la
  de ese Mantenimiento, así que en el primer duelo el dueño tira de nuevo con su botón y vale para todos; quien entra usa la última. Los 40 s:
  comun/duelo.js `venceSolo` (un duelo con `hab.zonaId` y `hab.mant`) entra a `revisarOcultos` como el duelo oculto (también tira la fórmula de quien
  la creó). `Duelo.limpiarHab` conserva `mant` (solo con `zonaId`). Probado con clics en «Prueba · General» (cola 2026-11-25). Dudas: P334, P335.
- **☠ Las Nubes tóxicas y 🔥 el piso de la Mina napalm, al empezar el turno** (P295, dueño, 2026-11-25). Las dos Nubes llevan `alEmpezar` en su
  `zonaEstado` y `zonaAltura: 'ambos'` (comun/skills-clase.js, comun/skills-creep-base.js; los creeps guardados, `Combatiente.migrarLuzSanadora` con
  `NUBE_TOXICA_CREEP`; las copias de los personajes, `FichaGuardado.migrarHabsDeClase`). La de la clase lleva además `tiraSuya`: `zonaDueloHab` (js/112)
  le pone `tira: {stat}` (el Especial de verdad de quien la tiró, con su botón) y `areaCrearSiguienteSubDuelo` (js/13) no usa la tirada guardada
  (`zonaDueloTiraSuya`): una tirada nueva en cada tanda. **El que ya tiene el estado** (`zonaSoloSuma`, js/08): al empezar su turno va como renglón de
  «▶ Empieza tu turno» («☠ Sumar 1 stack», `zonaInicioRenglon`/`zonaInicioResolver`; `zonaSumarStack` devuelve false si se resolvió a mano) y, sin
  ventana (un creep), `zonaInicioOfrecer` le suma el stack (no un duelo). **La Mina napalm**: `trampaDatos.zonaModo` = {altura: 'piso', alEmpezar,
  porPaso} (comun/catalogo.js; `Plantillas.TRAMPA` y `TokensAuto.estadoJson` lo guardan como `zm` en `trampaEstado`); al dispararse, la conversión a
  zona (js/08) lo pasa al JSON de la zona (las reglas no dejan sumar `zonaAltura` ahí: `alturaDe` lee `altura` del JSON en la zona de una trampa);
  `zonaLeFalta` ya no la cuenta «una vez por ronda» si pega al empezar o por paso; `zonaIconoDe` le deja el 🔥 (`zonaDeTrampaDeFuego`); el cartel de la
  trampa («Queda en el piso», js/19) lo dice con `zonaComo`. Las minas de antes se ponen al día (`ITEMS_AL_DIA`). Probado con clics en «Prueba ·
  General» (cola 2026-11-25). Dudas: P336, P337.
- **🔥 El terreno incendiado y las zonas del asistente, al empezar el turno** (P295, dueño, 2026-11-25). **El terreno incendiado** (`fuego: true`)
  va por el motor de las zonas: al leerlo (js/07, `escucharElementos`) `fuegoComoZona` (js/08) le suma SOLO EN PANTALLA los campos de una zona
  (`zona`, `terrenoFuego`, `zonaNombre` «Terreno incendiado», `zonaDano` = `fuegoDano`, directo, `zonaDanoTipo` 'de fuego', `zonaAmiga`, `zonaAltura`
  'ambos', `zonaCadaPaso`; nada nuevo en Firestore) y `zonaSpecDe` le da `{alEmpezar: true}`: pega al entrar (o cruzarlo), al empezar el turno de quien
  está adentro (renglón de «▶ Empieza tu turno», también las invocaciones) y, sin orden, en el Mantenimiento; alcanza a quien vuela o levita; sin Suela.
  Como antes: sin la resistencia al fuego (`elZ` vacío con `terrenoFuego`, P338), el que se apaga en ese Mantenimiento no pega (`zonaRevisarToken`,
  `zonaEsperaSuFin`) y no se anota `zonaResueltos`. Se sacaron `fuegoEntrada`, `fuegoMantenimiento`, `fuegoAplicarA` y `fuegoCeldas`. «Ver detalle»
  (`ZonaDetalle.armar`), el cartel de arriba (js/10) y `HexInfo` lo cuentan como «Terreno en llamas» antes que como zona. **Las zonas del asistente**
  (`abrirAsistenteZonaNueva`, js/13): `zonaModoAsistente(r)` suma al zonaEstado `alEmpezar` (si siguen afectando a quien se queda) y `porPaso` (solo
  de piso; `zonaCadaPaso` en false); `crearElementoZona` guarda el JSON también con solo `porPaso`. Las ya puestas, como estaban. **🙈 P326 en lo fijo**:
  `zonaQuienPublico(t)` — la Crónica de la zona y `danoDirectoAvisar` (Mesa y Crónica) dicen «Un personaje oculto» si quien lo recibe está escondido
  (`escondidoDe`); el daño con dados en el cuadro del duelo sigue en la cola. Probado con clics (cola 2026-11-25). Dudas: P338, P339.
- **💤 El Gas adormecedor y el Gas somnífero, al empezar el turno** (P295, dueño, 2026-11-25): las dos trampas llevan `trampaDatos.zonaModo =
  {altura: 'aire', alEmpezar: true}` (comun/catalogo.js; el mismo camino que la Mina napalm: `zm` en la trampa puesta → el JSON de la nube al
  dispararse). La nube pega al detonar, al entrar y al empezar el turno de quien está adentro (renglón de «▶ Empieza tu turno»; sin orden, en el
  Mantenimiento). **Al empezar su turno le vuelve a tocar aunque ya la haya sufrido en esa ronda** (P341): `zonaRevisarToken` con `soloAlEmpezar`
  marca la nube de estado de una trampa (sin daño) en `zonaInicioToca` (`elId|tokenId`), `zonaLeFalta` la deja pasar y `zonaResolverBanner` la borra
  al resolverla (la clave por ronda de `zonaClave` no cambia: moverse adentro no lo repite). El estado repetido se renueva (`agregarEstado`: el mismo
  nombre reemplaza al de antes) y `zonaRenuevaTxt` lo dice también para un estado de una zona `alEmpezar` que no se apila: «Cansado: ya lo tenía,
  vuelve a 2 turnos». La tirada de resistencia de un escondido sale en la Mesa con `zonaQuienPublico` («Un personaje oculto · Res.Mt», P326; vale para
  cualquier zona). `HexInfo` (🔍 de la casilla) dice «a quien entra y a quien sigue adentro al empezar el turno de quien la puso (P432)» para toda zona `alEmpezar`; `ZonaDetalle`, que
  quien ya lo tiene vuelve a tirar; el cartel de la trampa (js/19), «lo sufre quien entra y quien sigue adentro al empezar el turno de quien la puso (P432)». De paso se arregló
  `trampaSaltar` (js/19: usaba `p.zonaComo` sin `p`, y cortaba el salto de la Descarga eléctrica). Probado con clics en «Prueba · General». Dudas:
  P341–P343.
- **🙈 Un personaje escondido dentro de una zona: solo su bando** (2026-11-25, dueño, P342 c: «que solamente lo vean los aliados del personaje
  escondido… el GM ni siquiera vea que el jugador esté dentro de la nube»): js/130 `zonaOcultaCon(t, fn)` / `zonaOcultaSinc(t, fn)` arman, para un
  personaje o una invocación escondidos (`escondidoDe`; no un creep ni un token oculto por el GM), el mismo contexto que el duelo oculto
  (`areaOcultaConCtx`): las líneas de la Mesa van `oculta-pj:<desde>` con su ficha y los momentos con `datos.escondido` (js/29: él, sus aliados y el GM
  con 👁). Lo usan en js/08 `zonaResolverBanner` (envuelve a `zonaResolverBannerBase`), `zonaMomentoAbrir`, `zonaVenenoContar`, `zonaRenovarEstado` y
  `zonaSumarStack` (estas tres ahora escriben con `mesaLinea`). Marcado, `zonaQuienPublico` lo nombra (`zonaOcultaMarcando`). El daño con dados que va al
  cuadro del duelo (P326) corre fuera de la marca (`areaOcultaAfuera`), y si el daño lo delata, desde ahí todo a la vista (`areaOcultaDelatado`). Dudas: P345.

- **⚡ La fila entre tiradas del cuadro del duelo** (2026-11-27, Enyetar A2 y A3; `js/137-fila-duelo.js`): `dueloOpcionesFila(d)` (lo que puede usar
  esta pantalla sobre una tirada de ese duelo: 🦋 la Polilla de su personaje, 😈 Enyetar si le alcanza el SP, 🧚 el Re-roll del Support, 🧿 el Mal de ojo
  del GM con un creep listo, 💪 el Empower a sí mismo o a un aliado del duelo; `filaManejo` = `bnManejo`) y `dueloUsarFila(d, o)` (pausa con
  `Duelo.yetaPausar` y lo de siempre: `enyetarElegir` js/38 —que ahora abre el cuadro de ese duelo—, `polillaDespues` js/02 —salió de
  `usarPolillaMapa`—, `rerollUsar` js/39 con `campo`, `malDeOjoUsar` js/60 + `Duelo.yetaMarcar(…, {echado})`, `empowerUsar` js/37; las cuatro
  devuelven true/false). Se engancha en `Duelo.escuchar` (js/14: `opcionesFila`, `usarFila`). `enyetarAplicar` pasa `hijo` y mira solo pausas de
  Enyetar; `malDeOjoTirar` repite con `{yeta: true, tipo: 'maldeojo'}` y, si ya no se puede, sigue el duelo. Lo que se ve y la pausa: comun/CLAUDE.md.
  Probado con clics en «Prueba · General» (GM, J1, J2); falta lo anotado en `docs/pruebas-en-el-mapa.md`. Dudas: P365.

- **↩ Enyetar parte B: deshacer el último duelo terminado** (2026-11-27, P363 B; `js/138-deshacer-duelo.js`; dudas P366). La lista del 🐈‍⬛
  (`enyetarCandidatos(yo, {incluirCerrados: true})`, js/38) y la fila del cuadro (js/137, si `Duelo.ultimoTerminadoAhora()` es ese duelo) ofrecen sus
  tiradas con «↩ … 🔒». `enyetarConfirmarDeshacer(tokenId, o)` muestra el cartel con `Duelo.deshacerPlan` («⚙ Aplicar automático / ✋ Resolver a
  mano» si hay algo a mano; si no se puede, dice por qué) y llama a `enyetarElegir` con `deshacer`. Si la maldición gana, `enyetarAplicar` (pantalla
  del GM) va a `deshacerYReabrir(id, x, y, hijo)`: `deshacerDefensor` (personaje e invocación con `editarPersonajeMapa`, creep con `modificarCreep`:
  la vida, los estados, Pacto / Ankh / Anillo del último aliento / SP de la Llama, la durabilidad y la Armadura rota de las piezas; `muerto` vuelve a
  inactivo sin `volverLimpio`), `deshacerAtacante` y `Duelo.enyetarTirada(…, {deshacer: true})`; después `deshacerTacharMesa` (sin la regla:
  'sin-regla' → aviso), la línea «↩ Deshecho…» y la tarjeta `deshecho` de la Crónica. `deshacerFoto(d)` (lo llaman `dueloAplicarDano` y
  `dueloAplicarEfecto`, js/13) guarda `ataque.previo` antes de lo primero que le pasa a quien recibe. Probado con clics en «Prueba · General».

- **😈 Enyetar C: cualquier tirada, y la Moneda / el Golpe de suerte que deshacen** (2026-11-27; dudas P368; lo puro en comun/duelo.js). El 🐈‍⬛
  (`enyetarCandidatos(yo, {incluirCerrados: true, todas: true})`, js/38) y la fila (js/137, `todas: true`) listan cada tirada del enemigo como
  «Daño de Warrior · Hachero (14)»: en curso, las que todavía se pueden cambiar (el daño tirado y sin aplicar, los d20); del último duelo terminado,
  todas con «↩». **El Golpe de suerte** (js/39 `abrirReroll` y la fila): `Duelo.tiradasEnyetables(…, {todas: true, marca: '🍀'})` sobre tiradas propias
  o de aliados; una del último duelo → `rerollConfirmarDeshacer(porId, o)` (js/138: el cartel, la pausa `tipo: 'reroll'` con `deshacer`, `rerollUsar(…,
  {deshacer: true})` cobra y marca `listo`). **La Moneda / WC:** el 🪙 fijo (js/02) prueba primero `monedaUltimoAbrir(fichaId)` (js/138: tus tiradas del
  último duelo, si es de hace menos de 10 min, y «🪙 Otra tirada» → `abrirRerollMapa`); la fila trae «↩ Re-roll (WC-Moneda) y deshacer»
  (`filaMonedaDeshacer`); los dos van a `monedaConfirmarDeshacer(d, o)` → `Duelo.monedaDeshacer`. **El GM** (`deshacerPausa(d)`, gancho
  `deshacerPausa` de js/14, con `Duelo.yetaReclamar`) corre `deshacerYReabrir`, ahora para los tres (`DESHACER_QUE`): Enyetar y el Golpe de suerte con
  `Duelo.enyetarTirada(…, {tipo, deshacer: true})` (la peor / la mejor), la Moneda con `Duelo.reabrirDeshecho` (la tirada se borra y se vuelve a tirar con
  el botón). El cartel de confirmación es uno solo, `deshacerConfirmar(tipo, o)`. Probado con clics en «Prueba · General» (GM, J1, J2): el daño y los d20
  del último duelo enyetados, la Moneda de J1 sobre su defensa, el Golpe de suerte de J2 sobre la Evasión de J1 y el daño en curso desde la fila.

- **🔥 El Arma elemental va con el arma** (2026-11-28, P374): `js/97` suma `armaElementalRevisarPj(S, sinArma)` y `armaElementalRevisarCreep(sc)`: si el
  arma encantada ya no está en la mano, el estado se va, con toast y línea en la Mesa («🔥 X ya no tiene Daga en la mano: se apagó …»). Las llaman
  `bnRevisarVida` (cada cambio de la Botonera, Equipo y mochila incluido), `editarPersonajeMapa` (sin Botonera abierta), `modificarCreep` (js/09) y
  `armaSoltar` (js/27, el desarme de un personaje: con `sinArma` = el arma que cayó). GM Tools: `cambiarPiezaCreep` avisa con `r.apagados`.

- **⏳ El relojito de las zonas con duración** (2026-11-28, dueño: «que las zonas que están en el mapa por un tiempo determinado muestren un iconito con
  un reloj de arena que muestre cuántos turnos les queda»; P380): todo elemento con `venceMant` que esa pantalla ve lleva «⏳ N» (`relojesDibujar`, js/05:
  se juntan en el recorrido de los elementos —así respeta `puedeVerElemento`— y se dibujan después de los tokens y las nubes, debajo de la niebla de
  guerra). **La cuenta es una sola**: `elementoTurnosQuedan(el)` (js/07) → `ZonaDetalle.turnosQuedan(el, {mant, enOrden})` (comun/zona-detalle.js, pura,
  en `pruebas.html`), la misma con la que se borra (`zonasDelQueLaTiro` / `elementosVencidosBarrer`): sin quien la puso en el orden, Mantenimientos que
  faltan; con él, sus `turnos` (una zona de habilidad, portal o Acelerador: lo que pase primero con `venceMant`; una trampa, solo sus turnos). La usan
  también el cartel de la casilla (js/104), el de arriba (js/10) y «Ver detalle» (js/127, `zonaTurnosQuedan`). **Dónde**: `ZonaDetalle.relojLugar` (la
  casilla más cerca del centro sin token a la vista ni el dibujo propio —ficha de trampa, 🌀, número del fuego—; si no hay, `corrido` a la esquina de
  arriba a la derecha); el Acelerador, debajo del círculo. Tamaño de pantalla 11–16 px; rojizo con 1 o 0. **Rendimiento**: `relojCache` guarda por
  elemento el número (firma: `venceMant`, `turnos`, Mantenimiento, quién la puso, el orden) y el lugar (firma: sus casillas y las de los tokens a la
  vista); `relojAnchos`, el ancho del texto. Reemplaza al «⏳N» viejo, que iba debajo de los tokens en la casilla del medio de la lista.
  **Desde el 2026-11-28 (P384) va sobre un VÉRTICE** (dueño: «si está en el centro… lo tape un token… algún vértice en el perímetro»):
  `ZonaDetalle.relojVertice(celdas, {esquinas, obstaculos, radio, previo})` (pura, con pruebas) reemplaza a `relojLugar` en el mapa: los vértices de
  las casillas (`relojEsquinas`, de `ESQUINAS`); del borde si alguna de sus tres casillas queda afuera; «tapado» si hay un token a la vista (o la ficha
  de la trampa, el 🌀, el número del fuego: `relojIcono`) en alguna de sus tres casillas. Elige libre del borde · libre de adentro · el menos tapado,
  y el de más arriba (y a la derecha); `previo` (el `c.lugar` guardado) lo deja quieto mientras siga libre. El Acelerador sigue debajo de su círculo.
- **⏳ Duración de lo que ya está puesto** (2026-11-28, dueño: «poder programarle contador a las formas colocadas manualmente»; P384): en el cartel
  del elemento seleccionado (`actualizarEtiquetaElemento`, js/10) el botón `[data-elem-duracion]` («⏳ Duración» / «⏳ N · cambiar»), solo si
  `puedeManipularElemento` (su dueño o el GM) y no es Colisión ni arma; abre el ⚙ (`elementoDuracionAbrir`, js/07) con el campo `#elem-edit-turnos`
  enfocado (`elementoDuracionHtml`: arranca en `elementoTurnosQuedan`, «Sin límite» `#elem-edit-sin-limite`, la frase `elementoDuracionAyuda`). En
  vivo con `ZonaDetalle.turnosCambio(n, mantenimientoNumero)` → `{turnos, venceMant}` | null (sin límite); se guarda con el Guardar del ⚙ (que ya no
  le pone `turnos: 1` a una zona en su último paso). `guardarElemento` usa la misma función. Sin reglas nuevas.
- **⏳ El relojito cuenta por los turnos de quien la puso, sin cero, y se configura tocándolo** (2026-11-28, dueño; P385, revisa P380): **quién
  cuenta** = `relojQuienDe(el)` (js/07) → `ZonaDetalle.relojQuien(el, colocadorDe(el))`: `relojModo: 'ronda'` → por ronda; `relojDe: "fichaId|pj|creep"` →
  ese token; si no, quien la puso (`colocadorDe`, que ahora suma el Acelerador). `colocadorEnOrden` exige que siga en juego (un caído cuenta por ronda);
  `relojPorTurnos(el)`. **Con quien cuenta en el orden, solo sus turnos**: `zonasDelQueLaTiro` (al empezar su turno, cualquier elemento con `turnos`)
  usa `ZonaDetalle.turnoBaja(el, {mant, esperaEfecto})` → bajar (`turnos` y `venceMant` al día) / esperar su efecto del Mantenimiento (no las de
  `alEmpezar` en combate) / borrar; `elementosVencidosBarrer` no toca lo que cuenta por turnos (se acabó «lo que pase primero» y la ronda de respaldo de
  `crearElementoZona`, `portalesCrear` y el Acelerador). `zonaEsperaSuFin` no espera a quien está en el orden por una zona de «al empezar su turno».
  Por ronda: `relojesAlDia()` (js/07, desde el Mantenimiento en js/04) deja `turnos` al día (`ZonaDetalle.rondaAlDia`). **Sin cero**:
  `ZonaDetalle.turnosQuedan` ya no hace el mínimo con `venceMant`; con 0 `relojMuestra` es falso (el lienzo no lo dibuja; el cartel de la casilla y «Ver
  detalle» dicen «se está yendo»). **Al crear** (`guardarElemento`, `pegarElemento`, `crearElementoZona` sin casteador): `relojAlCrear(n, elegido)` (un
  jugador: su personaje, `miTokenPrincipal`; el GM: `elemRelojDe`, js/01, del selector `#elem-reloj-de` del panel, js/14). **⚙**: `elementoDuracionHtml`
  suma para el GM `#elem-edit-reloj-de` (`relojDeSelectHtml`, `relojDeOpciones`: los pj y creeps del mapa; `relojDeCampos`); se guarda con
  `elementoGuardarConReloj` solo si cambió. **Sin las reglas** (`relojModo`/`relojDe`): se guarda sin esos campos y avisa `RELOJ_SIN_REGLAS`
  (`sinReloj`, `conReloj`). **El reloj es un botón**: `relojesDibujar` guarda `c.caja` (para quien `puedeManipularElemento`); `relojEn(x, y)` (js/05) y
  el `pointerdown` del lienzo (js/06, antes que los tokens, sin herramienta activa) seleccionan el elemento y abren `elementoDuracionAbrir`. **«⏳ –»**
  (`ZonaDetalle.RELOJ_SIN`, `relojSinPuede`: sin `venceMant`, no Colisión, arma ni sólido), tenue y punteado, solo para quien puede configurarlo.
- **💨 Una zona con duelo por token se resiste al ENTRAR, no al caminar adentro** (2026-11-28, dueño, «la B»; P381): en `zonaRevisarToken` (js/08), al
  moverse (no en el Mantenimiento ni al empezar el turno), una zona con `zonaEsDuelo` (js/112: los Pedos Tóxicos, la Nube tóxica de los creeps, las de
  «tirada de la zona») y sin `porPaso` solo cuenta si el movimiento arrancó fuera de ella (`ZonaDetalle.entraDesdeAfuera(celdas, desde)`,
  comun/zona-detalle.js, pura; sin `desde`, cuenta). Antes, cada paso que terminaba adentro abría otro duelo (la zona con daño «se vuelve a chequear
  siempre»). Un solo arrastre que sale y vuelve a entrar no cuenta; salir en un movimiento y entrar en otro, sí. Probado con clics en «Prueba · General».


- **⚔ Cancelar al elegir el objetivo devuelve el ataque del turno** (2026-11-29, P406): `acDevolver` (js/12, creeps: `ac.devolucion.ataque`),
  `bnDevolverSiCancelo` (js/11, personajes: `FichaCombate.devolverAtaqueDeHab`) y, nuevo, `bnInvDevolverSiCancelo` (js/11, invocaciones: antes su
  `alCancelar` no devolvía nada; ahora `InvAcciones.devolverHab`, con la línea «↩ X: canceló … — se le devolvió …» en la Mesa). Ver comun/CLAUDE.md.
- **☁ Nubes que tapan: lo decidido el 2026-11-29** (dueño; P408, P409, P410, P412, P414, P415, P264, P417; resumen en `../docs/nubes-que-tapan.md`):
  **P408** el reloj de una nube (`niebla`) cuenta los turnos de quien la puso: `relojQuienDe` (js/07) = `ZonaDetalle.relojQuien(el, colocadorDe(el) ||
  ZonaDetalle.nubeColocador(el))` (colocadorDe sigue sin mirar las nubes: lo usan la Anulación y el bando de las trampas). **P409** la niebla de la
  Varita y de la Bola de humo pasa por `zonaDondeCae(msg)` (js/13: `ZonaDetalle.dondeCae` / `dondeCaeAviso`, el mismo control que la Bombucha de talco;
  una nube siempre mira Rango y que la veas, también las copias viejas). **P412** `zonasSigilo(t, o)` (js/02) corta el cono y la alerta con
  `NoVisto.nubeCortaVista` (lo pegado se ve); los conos de un área pasan `{area: true}` y no se cortan (js/13 `zonaDeHabilidad` y `conoDeArea`, js/05
  el cono que se dibuja). **P414** `nubeColor` (js/50): una ZONA que se llama niebla, neblina, bruma o humo va `NUBE_ROSA` (rosado; sus bocanadas en
  js/112); el gris es solo para el elemento `niebla`. **P264** (js/82): js/12 llama a `anuncioRetener(creepId, nombre)` si
  `CreepAcciones.anuncioTrasDelatar(h, p, hayDuelo)` y el creep está tapado para los jugadores; mientras, `mesaLinea`, `mesaPublicar` y
  `acMesaHabilidad` (envueltas en js/82) guardan las líneas que son de ese creep (`NoVisto.esDe`) y `anuncioSoltar(tokenId)` las manda en orden
  después de escribir la marca (`delatar`), al crear el duelo (que ahora delata ANTES de `Duelo.crear`) o la zona, al cancelar (`elegirDestinoCancelar`,
  `acDevolver`) o al minuto (`ANUNCIO_ESPERA_MS`). **P417** `nubeLoTapaDeJugadores(t)` (js/82): en la pantalla del GM, `visibleParaJugadores` (js/29)
  ya cuenta la nube (en la nube, sin Marcado, sin delatar y sin un pj pegado). Probado con clics en «Prueba · General».

- **🌿 La Enredadera del Summoner: el dibujo** (2026-12-05, dueño; `js/151-enredadera.js`; la habilidad en `docs/lista-de-diseno.md`, Summoner): una zona
  con `superficie: 'enredadera'` (o que se llama «Enredadera…»), `esEnredadera(el)`. `superficieDibujar` (js/50) la manda a `enredaderaSuperficie`:
  raíces que se enroscan, se unen con las casillas vecinas, con hojas, rulos y espinas (`enredaderaDibujar(celdas, z, {crece, seco, quema, alfa})`).
  **Crece** de un hexágono al siguiente (`ENR_PASO` / `ENR_CRECE`) en el orden del trazo si es forma libre (como la lava), si no desde el centro.
  **Se va** (js/149, tipo `enredadera`): se seca y se mete en el suelo de la última casilla a la primera. **Se quema**: `enredaderaRevisarFuego` (la
  pantalla del GM, cada 1,5 s) la borra si una zona de fuego pisa una casilla, con un momento «El fuego quema la enredadera»; js/149 la ve como
  `enredaquema` (`zonaSeVaBajoFuego`) y `enredaderaQuemaDibujar` la recorre desde esa casilla, cada anillo más rápido (`ENR_QUEMA_ACELERA`), con
  brasas y humo. Falta la habilidad (atrapar, los 2 No2 por paso, sin fuego amigo). Videos en «Prueba · General» (GM).

- **🌿 La Enredadera del Summoner: la habilidad** (2026-12-06): zona con duelo (`zonaDuelo`, js/112) de forma `mancha` (js/13 `elegirCamino(…, mancha)`:
  cada casilla pegada a cualquiera de las marcadas). En su `zonaEstado`: `reatrapa` (js/08 `zonaLeFalta`: vuelve a tirar a quien entra si no sigue
  atrapado), `atrapaAlEmpezar` (js/151 `enredaderaAlEmpezarTurno`, desde js/04 al cambiar el turno: al rival que empieza su turno adentro y sin estar
  atrapado, su duelo) y `lento: 2` + `lentoRival` (js/04 `lentoEn(col, fila, quien)`: el costo `quien` viaja en `costoMoverDe(t).quien`, así no frena a
  los aliados). El atrapado: `soltar.visual: 'enredadera'` → js/05 llama `enredaderaAtrapaDibujar` (tallos que le trepan enroscándose).
  `frena` (P451 b): al soltar el arrastre (js/06) `enredaderaCorte(t, ruta, levita)` corta la ruta en la primera casilla de la enredadera que pisa.
- **🦟 La Nube de mosquitos del Summoner: el dibujo** (2026-12-06, dueño: «una especie de nube que cambia de forma», con las bandadas de estorninos de
  referencia; `js/152-mosquitos.js`, solo el dibujo: la habilidad está en `docs/lista-de-diseno.md`). `esMosquitos(el)` = una zona con `superficie:
  'mosquitos'` o que se llama «Nube de mosquitos…» (`nubeColor` la saca de los gases). Cada pantalla simula su bandada (`mosqNubes`, nada en Firebase):
  320 mosquitos con las reglas de las bandadas (separarse de todos los muy cercanos; ir como y hacia unos 7 vecinos), dos imanes que pasean y giran por
  la flor, la bandada entera que se busca y una fuerza que la ata a sus casillas. js/50 la llama (`mosquitosSuperficie`: avanza la simulación y pinta la
  sombra en el piso) y js/05 pinta los mosquitos **encima de los tokens** (`mosquitosEncima`, solo las que se dibujaron en el piso en ese cuadro). Al
  crearse (menos de 5 s), sale en un chorro desde `zonaEstado.desde` o el token de quien la puso (`zonaCasteadorRef`) y frena en la flor; al moverse
  (cambia `origen`), la masa sigue sola. `mosquitosPicar(elId, tokenId)` = el puño sobre un token (se le tiran encima, lo rodean y se abren; hoy no lo
  llama nadie: será al empezar el turno del summoner). Lleva la línea punteada de sus casillas (`casillasPunteado`, dueño, 2026-12-06). Al irse (js/149, tipo 'mosquitos'): `mosquitosSeVaPreparar/SeVaDibujar` la dispersan. Con
  «Menos animaciones», quieta. Videos en «Prueba · General».
- **🦟 La Nube de mosquitos, la habilidad (etapa 1, 2026-12-06)**: una invocación (`comun/skills-clase.js` `summoner-nube-mosquitos`, `anim:
  'mosquitos'`) con su zona de flor pegada. js/13 `invocacionDeHabilidad` → js/152 `mosqZonaPoner` crea la zona (duelo al empezar el turno del
  summoner: Ef.Esp contra Constitución, daño = la diferencia, físico directo; `zonaEstado.nube` = el `fichaId` del token; 99 turnos, sin ⏳: dura
  lo que la Nube). Al mover el token (js/07 `moverToken`) `mosqZonaSeguir` le corre el `origen`; mientras camina (js/157), `mosqBase` dibuja la
  bandada alrededor del token; la bandada **lo persigue a su propio paso** (2026-12-07, dueño: `MOSQ_VIAJE_V`, su centro
  `n.lx/n.ly`; viajando, `n.viaje` la estira en la dirección en que va y al alcanzarlo vuelve a girar en la flor; con «Menos animaciones», corrida entera). Si se va el token (js/09), `mosqZonaHuerfana` borra la zona. **No ocupa lugar** (dueño:
  «algo intermedio entre un token y una zona»): `nubeSinLugar(t)` (js/06 `nubeLibre`) → no tapa ni la tapan, puede terminar encima de otro y
  otro encima de ella, ni da ni recibe ataques de oportunidad (js/17). **No es etérea**: se la puede golpear, y la frenan Sólidos y paredes.
  **Pica a los que atraviesa** (dueño, 2026-12-06, «el mismo efecto, pero a la inversa»): `mosqBarridos(el, celdas)` = los rivales que la flor tapó
  en alguna casilla del camino y no estaban adentro al salir; `mosqZonaSeguir` les arma una tanda (`zonaDueloLanzar`) al terminar de caminar. A
  quien ya estaba adentro no le vuelve a picar por moverse.
  **Se agarra desde cualquier casilla de su flor** (dueño, 2026-12-07): `nubeAgarrableEn(m)` → el id de la Nube que esta pantalla puede mover
  si el clic cae en una casilla de su flor sin token; js/06 lo usa en el clic (como si fuera su token: se arrastra corrida lo mismo que el mouse) y en
  el cursor («grab»). **Se le pega desde su flor** (2026-12-07): `distanciaAObjetivo(mio, t)` = a la casilla más cercana de su flor (js/13
  `dueloResaltarObjetivos` y el aviso «Fuera de alcance»), y `nubeEnFlor(h)` la elige con un clic en una casilla de su flor sin otro token. El daño de la picadura no lo frena la Defensa (`ignoraDef` + `directo`).
  Falta (etapa 2): el −1 al PdG adentro, que la rompan fuego o viento.
- **🦟 La Nube de mosquitos: −1 PdG, fuego, viento y vuela (2026-12-07)**: `nubeRestaPdg(t)` (js/152) → el duelo lleva `mosquitos` (comun/duelo.js lo resta del PdG, «−1 mosquitos»). El estado «Débil al fuego» (`debilElem: 'fuego'`, `natural: true`) se publica en el resumen (`debilElem`, comun/ficha-resumen.js) y `identidadElemento` lo duplica. El viento que despeja (`despejarEn`, js/13) llama `nubeVientoEn`: si toca el centro, `nubeDisipar` le pone la vida en 0 (el resto lo hace la muerte de siempre). `vuelaToken` (js/04) incluye a la Nube (`nubeSinLugar`) y `trampasEvaluarRuta` (js/08) no le dispara trampas ni portales.
- **🌱 La Raíz Tentacular del Summoner: el dibujo** (2026-12-06, dueño; más grande y más grueso el mismo día, «definitivamente lo quiero más grande y más grueso»; `js/153-raiz-tentacular.js`, solo el dibujo y solo local: la habilidad está en
  `docs/lista-de-diseno.md`). `raizAtaca(tokenId)`: el piso se raja al costado de abajo a la izquierda de la casilla, brota el tentáculo ondulando, se
  arquea hacia atrás, le da un latigazo al token (destello y aro de polvo) y se mete. `raizAtrapa(tokenId)`: brota y se enrosca en espiral (2,4 vueltas,
  en perspectiva) y queda latiendo (`raizAgarres`) hasta `raizSuelta(tokenId)`, que lo desenrosca y lo hunde. Dos capas desde js/05: `raizDibujar(z,
  'piso')` antes de los tokens (la grieta y los tramos del espiral que pasan por detrás) y `raizDibujar(z, 'aire')` después (lo demás). Solo si esta
  pantalla ve al token. Con «Menos animaciones»: el golpe es un destello y el agarre queda quieto. Lo llama la habilidad (2026-12-06): `raizVigilar()` (cada medio segundo) mira los duelos recientes con `hab.anim === 'raiz'`
  (`Duelo.lista()`) y, cuando hay contacto, lanza el latigazo (salvo un Atrapar que pegó); el agarre lo prende js/05 al dibujar un token con
  `atrapa: 'raiz'` (`raizAtrapa`) y `raizVigilar` lo suelta cuando el estado ya no está.
- **💧 El Duende aguatero del Summoner: el dibujo** (2026-12-06, dueño; `js/154-duende-aguatero.js`, solo el dibujo y solo local; la habilidad está en
  `docs/lista-de-diseno.md`). Estilo: los goblins de Clash Royale (personaje propio). `duendeAparece(id)` (cae y rebota) y `duendeCura(de, a, n)` (la
  bola de agua en arco y el «+n»; `de === a`: el balde en la cabeza). Se dibuja encima de los tokens (js/05 → `duendeDibujar`), solo lo que se ve.
- **🎬 El duelo al costado** (2026-12-06, dueño: «reubicar el menú del duelo… a la derecha del mapa, ocupando la mitad, para dejar la otra mitad
  libre para mostrar los tokens involucrados… si están cuerpo a cuerpo acercar la cámara, si están lejos, alejarla»; para todos los duelos: ataques,
  habilidades…). `js/155-duelo-al-costado.js`: el cuadro de comun/duelo.js (`#duelo-fondo`, y `#duelo-fondo-sale`) va a la mitad derecha del lienzo
  (clase `dc-costado`, sin tapar la Mesa; con el lienzo < 900 px, al centro como antes); al abrirse un duelo (`Duelo.abiertoDato`) la cámara encuadra
  al atacante y al defensor en la mitad izquierda con el zoom que los entra (0,6 a 2,2), sin encuadrar a quien esta pantalla no ve; al cerrarse vuelve
  a la vista de antes si nadie la movió. La ficha y GM Tools siguen con el cuadro al centro. Probado en «Prueba · General» (GM y J1).
- **💥 Lo que pasó, al aplicar, y ⭕ quiénes están en el duelo** (2026-12-06, dueño). `js/156-resolucion-fx.js`: cada pantalla mira su lista de
  duelos (`Duelo.lista()`) y, cuando se aplica el último paso, dibuja sobre el token «−N» en rojo (0 en gris; «INVULNERABLE»), «¡CRÍTICO ×N!»
  arriba y «RESISTENTE» / «DÉBIL» abajo (sin número, P297; js/13 suma `resiste` / `debil` al daño aplicado), y «+N» en verde para las curas
  de los efectos, Drena y Luz sanadora (la del Duende ya trae el suyo). `RES_DEMORA_ANIM` lo atrasa hasta que pega la animación (la Raíz,
  0,95 s). Las animaciones de las habilidades van en ese mismo momento (dueño: «cuando ya está resuelta toda la acción»): la Raíz (js/153)
  y el Duende, que con el cuadro al costado ya no espera a que se cierre (js/154). En `js/155`, `dcDibujar(z)`: un aro que late debajo del
  atacante (naranja) y del defensor (celeste) mientras el cuadro está abierto; la cámara deja un poco más de lugar arriba para los carteles.
  Probado el mismo día con un escenario armado (warrior con espada ígnea rodeado por tres creeps —resistente, débil y neutro al fuego— y un
  support a 6): js/13 marca también la parte de fuego del Arma elemental (`magico.resiste` / `magico.debil`, por el signo de la resistencia);
  el número tiene un tamaño mínimo en pantalla (con la cámara lejos se sigue leyendo); y la cámara espera 3 s antes de volver al cerrarse un
  duelo (`DC_VOLVER_MS`): en una cascada (Remolino, Barrido) va de un duelo al siguiente sin alejarse entre medio.
- **🚶 El token camina su recorrido** (2026-12-06, dueño; `js/157-caminata.js`): al arrastrar con recorrido, el token se queda en su casilla y al mouse lo
  - **La trampa cae al llegar** (dueño, 2026-12-06): con una trampa en el camino, la línea con numeritos se sigue viendo entera (`rutaVista`, js/06 → `moverToken(..., vista)`), el token camina hasta la casilla de la trampa y recién ahí se corta todo; `caminataEspera(id)` (js/157) hace que `moverToken` espere el fin de la caminata antes de `zonaRevisarEntrada` y de `trampaResolver`, que dice el «⚠ Pisaste algo» (`avisoPisa` en `trampaPendiente`). Igual el «🌿 La enredadera lo frena»: aparece al llegar.
  - **Más lenta, el amago y el cepo** (dueño, 2026-12-06): `CAMINA_PASO_MS` 290 (antes 190). Si algo corta el recorrido (oportunidad, sigilo, la Enredadera, una trampa que se ve de cerca), al llegar **amaga** hacia la casilla que seguía, vuelve y tiembla (`freno` = esa casilla: js/06 `frenoDe` → rutaPendiente / `moverToken(..., vista, freno)` → `caminataEmpezar(id, celdas, freno)`; frenado en el primer paso: `caminataFrenoSolo`); el cartel sale después (`caminataEspera` incluye el amago). Una trampa que se **pisa** no amaga: sale el **cepo** genérico (`cepoEmpezar`/`cepoDibujar`, del suelo y se cierra; `caminataSacudir`), lo lanza trampaResolver (js/08) al llegar y, en las otras pantallas, el momento de la trampa (js/19, `cepoVistos`), que retiene el cartel hasta que termina (como la explosión). ⏱ `caminataAnticipar`: confirmarRuta lo hace caminar ya, mientras cobra los No2 (si llega antes espera en la última casilla; si el cobro falla, `caminataCancelar`). El amago lo ven todos (dueño, 2026-12-06): el token guarda `freno: [col, fila, n]` (`caminataFrenoDato`; `caminataGuardar` lo guarda sin él si las reglas no lo aceptan; frenado en el primer paso: `caminataFrenoPublicar`) y js/09 lo repite con `caminataFrenoRecibido` (un `n` nuevo; `frenoN` en el token). Reglas pegadas por el dueño el 2026-12-06. La pregunta «¿Ataque de oportunidad?» del rival espera a que el que se aleja termine de caminar y amagar en su pantalla (js/17 `oporTrasCaminata`). Prueba: «🚶 La caminata (js/157…)».
  sigue una sombra (`caminataSombra`); al soltar (o al confirmar el cobro) camina casilla por casilla (`caminataEmpezar`, desde `moverToken` js/07 y, en las
  otras pantallas, desde el cambio con `ruta`, js/09), y la estela con los números se borra detrás de él (js/05 `dibujarEstela(…, desde, tokPos)`,
  `caminataDesde`). La posición la pone `calcularDisposicion` (`caminataPosToken`). Con «Menos animaciones», salta como antes.

- **🍄 Las esporas que explotan al pegarle** (2026-12-10; `js/161-esporas.js`, ahora con `ESP_TIPOS`): un mismo mecanismo para las pasivas
  **Esporas de confusión** (`esporas`: el Hongo de esporas; Ef.Esp contra Res.Mt de cada rival pegado, Confusión 1 turno) y **Esporas que asfixian**
  (`asfixia`: el Hongo de galería; PdG.Esp contra Res.Esp de cada uno pegado, rivales y aliados, 1d6 tóxico y «Pierde No2» con `no2DifCada: 5` =
  1 + 1 cada 5 de diferencia, js/13 `dueloAplicarEfecto`). Cada golpe físico que pega (js/13 → `esporasAlGolpe`) encola una explosión por clase;
  una nueva clase de esporas es un renglón más de `ESP_TIPOS`.
- **💥 Toda nube de gas explota con el fuego** (2026-12-10, dueño, P459; `js/162-gas-explota.js`): la pantalla del GM, cada 1,5 s (`gasRevisarFuego`),
  busca zonas de gas (`ZonaDetalle.esGas` por `zonaNombre`/`trampaNombre`; una trampa, solo disparada) que toquen una casilla de fuego (`esFuego`, js/50).
  `gasExplotar`: borra la nube, el momento `estallido` (`explosionEmpezar`), la línea de la Mesa y un área sin tirada con el centro fijo en la nube
  (`dueloElegirAreaMapa` con `centroFijo`, `sinOposicion`, `fuegoAmigo`, `incluyePropio`): 2d6 de fuego, `ignoraDef`. Probado con clics en «Prueba · General».

- **🧠 Control Mental: el jugador maneja al creep** (2026-12-14, dueño, P476; `js/164-control-mental.js`): el hechizo es un duelo (Especial contra
  Res.Mt, efecto `controlMental`, que no es un estado: `dueloAplicarEfecto` js/13 → `controlMentalEmpezar`). Contra un creep, un momento `control`
  (estado pidiendo → activo → listo; no va a la Crónica, js/16) hace de puente: la pantalla del GM le llena los No2 (como si empezara su turno) y
  publica la copia del creep (`datos.copia`, solo cuando cambia en su pantalla); en la de quien controla, la copia entra en `creepsPriv` (con
  `control: true`, que `actualizarEscuchasCreeps` no toca) y todo el código del creep anda igual: `modificarCreep` (js/09) → `controlModificar`
  (aplica en la copia, pide los cambios `p_<id>` y cobra los SP a quien controla: durante el cambio el creep «tiene» 9999 SP) y `moverToken`
  (js/07) → `controlMover`; el GM toma cada pedido con una transacción. `controloCreepYo(id)` abre el token (`puedoMover` js/04, `costoMoverCreep`,
  el HUD con solo 🧠 js/10, la Botonera js/11/13) y la Botonera reducida (`CreepBotonera.html(sc, {control})`: Atacar y las habilidades, sin las que
  cuestan vida, y «🧠 Finalizar control»); el duelo que abre lleva `atacante.control` (sus tiradas, de él; las defensas del creep, del GM). Sin No2,
  avisa y ofrece terminar. Contra un personaje: a mano. Limitación: las áreas del creep controlado las resuelve la pantalla del GM.

- **❄ La Estela helada** (2026-12-15, dueño; `js/171-estela-helada.js`): pasiva de creep (estado «Estela helada», `estelaHelada` en el preset). Al
  caminar (`moverToken` js/07 → `estelaHeladaTrasMover`, la pantalla del GM, solo en combate con el creep en el orden, no volando) deja una zona de
  hielo (`superficie: 'hielo'`, `tiraPaso`, `estela: true`, Agilidad contra su Ef.Esp, `turnos: 1`): un movimiento más la reemplaza por una con todas
  las casillas en el orden en que las pisó (las reglas no dejan cambiar `celdas`). Se dibuja casilla por casilla (`estelaHieloDibujar`). Al vencer
  (empieza su turno) `superficieAlIrse` (js/50) deja el charco con `enOrden`, que se derrite de lo más lejano a lo más cercano (`estelaDerriteDibujar`).
  Quien la tiene nunca resbala en el hielo (`estelaHeladaInmune` en `zonaAplicaA`, js/08). **Todo charco que deja el hielo dura `CHARCO_TURNOS` = 3**
  (antes no vencía); el que rehace el fuego conserva su reloj y uno recién hecho no se junta con otro por 12 s (que termine de derretirse).


**💨💥 Desinvocar una que explota** (2026-12-22, dueño; js/54 `desinvocarElegir`, `invocacionExplotar`): el 💨 del token pregunta «Explota / No explota», con
«No volver a preguntar» (localStorage `desinvocar-explota`, por personaje y nombre; clic derecho en el 💨 lo olvida). Misma explosión que al morir, gratis.
La que se va por no pagar el SP no explota.

**💥 Explota al morir** (2026-12-17, P477; `js/175-explota-morir.js`): solo la pantalla del GM. Cada 700 ms mira qué creeps cayeron
(`tokenFueraDeCombate`); el que pasa de en pie a caído y tiene la pasiva con `explota` se encola y estalla cuando no hay otro duelo o área abierta
(espera hasta 90 s): momento `estallido`, línea de la Mesa, `explosionEmpezar` y `dueloElegirAreaMapa` con `centroFijo` = su casilla y la habilidad de
`ExplotaMorir.hab`. Va por `secuenciaArea` (js/118, con `hab.estalla`): «¿Esquiva?» de a uno (dodge roll si le quedan No2), le pega también a sus
aliados, una tirada de daño para todos con el tipo elegido, los efectos y la zona que deja (`zonaQueda`). Probado con clics en «Prueba · General».
  **Invocaciones** (2026-12-17, dueño: «disponible tanto para creeps como para invocaciones»): la configuración viaja en el resumen de la ficha del
  dueño (`explotaPasiva`, comun/ficha-resumen.js → `vinculo` en js/01). La dispara js/54 al sacar del mapa a la invocación que murió (la pantalla que
  se queda con el borrado) con `explotaInvocacionEstallar(t, cfg, ficha)`: misma cola y misma secuencia, lanzada por el personaje dueño (`yo` pj).
  Probado con clics (la abeja de prueba de J1 al lado del Hachero: ¿esquiva?, daño tóxico y Veneno).
  **La animación** (2026-12-17, dueño: la de la abeja «asociada y adaptada para cada caso»): antes del área, la explosión de la abeja (js/158) del
  color de su elemento (`acidoFxPublicar(t, id, tipo)`; `ACIDO_PALETA` gira los verdes al tono del elemento; ácido y tóxico, el verde de siempre). La
  invocación la hace js/54 antes de sacar su token; el creep, js/175 (su cuerpo caído vuelve a verse cuando se seca el charco).
  **💥 Revienta** (2026-12-21, dueño, P484): una habilidad de creep con `h.revienta` → el gancho `revienta` de las Acciones (js/12) llama a
  `reventarDeHabilidad(sc, h)` (js/175): misma cola y misma explosión (`explotaHacer(…, verbo)`: «¡X revienta!»), centrada en su casilla; salvo
  `sobrevive`, le baja la vida a 0. Para no explotar dos veces si además tiene «Explota al morir», se lo anota en `explotaReventados` antes de bajarle
  la vida y el vigilante lo saltea (marcarlo en `explotaVisto` no alcanzaba: el vigilante podía ver la vida vieja antes de que llegara el 0).
  Probado con clics (muere con la pasiva: una sola explosión; sobrevive: sigue en pie; Veneno al Blanco J1).
  **Primero la Evasión** (dueño, 2026-12-17: «hay que tirar una tirada de evasión contra la explosión primero para poder hacer el dodge roll»):
  la tirada es la **Constitución de quien explota** (dueño, mismo día; `hab.explotaPdg`: el creep, `CreepCalculo.statValor(sc, 'con')`; la invocación,
  `explotaPasiva.con` que publica su dueño). **Una sola explosión**: con la animación de la abeja, sin el estallido del Meteoro (`explosionEmpezar`). En la ronda de js/118, antes del «¿esquiva?», un duelo de
  contacto: la tirada contra la Evasión de cada uno; si la pierde, se queda adentro sin dodge roll. Probado con clics y grabado (físico y fuego con zona).

**✏ Ctrl+Z borra lo dibujado con el lápiz** (2026-12-17, dueño): `guardarTrazo` / `guardarTrazoHex` (js/07) anotan el dibujo que queda (permanente o
pared) en la pila del deshacer (`tipo: 'trazo'`); `deshacerUltimoMovimiento` (js/08) lo borra («Deshecho: se borró el dibujo / la pared»); si ya lo
habían borrado, sigue con el paso anterior. Lo efímero no entra. Probado con clics (J1).

**⏱ Tres modos: Narrativo libre · Narrativo con rondas · Combate** (2026-12-17, dueño, P478: «un punto medio… que se cuenten los nitros… y un
conteo de ronda», para la antorcha, los estados por turno, el Veneno, las regeneraciones). El interruptor (`#modo-switch`) es un grupo de tres botones
(`data-modo-ir`). «Con rondas» se guarda como `{modo: 'narrativo', rondas: true, rondaDesde}` en el documento del modo (`modoPasarARondas`, js/04;
el GM ya lo escribe: sin reglas nuevas), así que **para el resto del juego es narrativo** (`modoMapa` = 'narrativo': sin oportunidad, sin orden de
turnos…). Cambia: moverse gasta No2 como en combate, y si te pasás avisa y deja seguir (`cuentaNo2Mover()`, js/02: `costoMoverDe`, la esferita del
arrastre); el GM pasa la ronda con «⟳ Pasar de ronda» (el Mantenimiento de siempre: estados, Veneno, regeneración, lo que vence, la recarga de No2),
y el número de ronda se ve en el interruptor (`modoRondaActual()` = Mantenimientos desde `rondaDesde` + 1; la línea de la Mesa dice «⏱ Ronda N»).
En **Narrativo libre** el tiempo no corre: «⟳ Pasar de ronda» no está, ni en el mapa ni en GM Tools (gm-toolset/js/11). Probado con clics en «Prueba · General».
- **🍺 La taberna** (`js/182-taberna.js`, 2026-12-18): el botón 🍺 del borde izquierdo (entre 🏪 y 🎁) abre `../taberna/taberna.html` en otra pestaña y late (`.abierta`) si hay una mesa de Tres copas abierta. `momentoRecibido` (js/16) ignora los momentos tipo `'taberna'` y `recompensaAnuncio` (js/11) no anuncia las recompensas `taberna`. Ver `docs/minijuego-tres-copas.md`.

**🧘 Concentración, pasiva del Mago** (2026-12-21, P485): `concentra` en el resumen (FichaCalculo.EXTRA). `quietoBonos` (js/126) la pasa a
`Quieto.bonos` (cartel dorado, aviso antes de moverse, estado alrededor del token «Viene de tu pasiva «Concentración»»); `quietoFiltroAtaque` la
cuenta en una habilidad que tira PdG.Esp; `quietoDe` (js/13) la suma a `quieto` si `apuntadaActiva` (no se movió en esta ronda), también en las
áreas, y deja el nombre en `quietoDe.que` → `quietoQue` del duelo (comun/duelo.js: «🧘 concentración: +1 PdG.Esp»).

**🔊🎯 Eco arcano y Precisión arcana** (pasivas del Mago, 2026-12-21, P485; `js/183-pasivas-mago.js`): `pasivaMagoDe(t, stat)` (creep →
`CreepCalculo.modTotal`, personaje → su resumen). **Precisión**: `dueloElegirAreaMapa` (js/13) pasa los objetivos por `precisionArcana(mio, yo, hab, ids)`
antes de crear la cascada: un `Confirmar.elegir` entre los aliados de adentro («A ninguno» corta), una vez por compra; línea en la Mesa. **Eco**:
`dueloGrupoResuelto` (js/13) cuenta en `hab.ecoPego` los que recibieron el golpe entero o la mitad y, al terminar, `ecoArcano(a)` da 2 SP por compra
con 3 o más (creep: `acCambiarCreep`, tope `spMax`; personaje: `editarPersonajeMapa` + momento). La Tormenta / el Meteoro (js/118) lo llaman con lo que pegó.

- **✕ Cancelar la batalla** (2026-12-22, dueño: «que esta parte de empieza la batalla se pueda cancelar con un botón al poner modo combate»): la
  ventana «¡Empieza la batalla!» (js/146) tiene, solo para el GM, «✕ Cancelar» al lado de «Achicar», hasta «▶ Iniciar combate». `arranqueCancelar`:
  la tabla vuelve a sus números de antes, el mapa al modo de antes (narrativo libre, o con rondas con la misma cuenta: `arranque.antes`, que guarda
  `arranqueEmpezar(vuelve)` con lo que le pasa `modoPasarA`), se cancelan los piedra, papel o tijera en juego y se cierran el Estado del grupo y el
  cartel del Registro («Seguir con el mismo»). El cartel del Registro, al lado, ya no tapa la ventana (`pointer-events`). Si se cancela antes de que
  salgan el Registro y el Estado del grupo, `modoPasarA` no los abre. Probado con clics (canc1).

- **💡 Lo que alumbra** (N31, dueño, 2026-12-24; `js/187-luz.js`, `js/03`, `FichaCalculo.lucesDe`): el bono `luz` SUMA al radio de visión (`radioVisionDe`)
  y deja ver ese disco también a la espalda; los creeps ven de lejos ese disco con quien esté adentro (`lucesDe('pj')` en `celdasVisionDe`; el sigilo
  lo pide sin luces, js/72). Un Arma ígnea alumbra 1 (sin apagarse); la Quemadura, no. Se apaga desde la 💡 del token (`S.luzApagada` = claves apagadas; `resumen.luzTotal/luzFija/luzOff`), salvo los
  destellos y lo fluorescente. Con luz prendida no hay sigilo. El fuego del piso (`esFuego`) alumbra su área + 1. De día (`LUZ_DE_DIA` = 8) nada de esto.
- **La luz propia se ve desde cualquier distancia** (dueño, 2026-12-22, por Bizzante con su antorcha bajo «Tu niebla» del GM): un personaje con luz
  (antorcha, Iluminado) lo ve un creep con la línea libre, esté donde esté (`creepsVen`, js/03). Decidido así: no lleva límite.

- **⏭ Una habilidad de creep que termina el turno** (dueño, 2026-12-22, el Tiro a la cabeza): el estado que pone lleva `cierraTurno`
  (comun/estados-presets.js) y `CreepAcciones.cierraTurno(h, presets)` lo reconoce, también en las copias ya guardadas. `acEjecutarHab` (js/12) avisa
  antes de cobrar (Confirmar / Cancelar) y, después de usarla, llama a `iniciativaSiguiente()`. Solo en combate y si es su turno (`acEsElTurnoDe`).

- **⛓ Inmovilizado, 1 turno (N27, 2026-12-24)**: `Combatiente.soltarEspera(estado)` da el aviso si se lo pusieron en este mismo turno (`recien`) y hay orden de
  turnos (`soltarHayTurnos`, js/54): «🔓 Soltarse» queda gris y dice «desde tu próximo turno» (Botonera, Acciones e invocaciones). Desde la N39, también los `alEmpezar`.
- **🔁 Soltarse pagando (N39, 2026-12-24)**: `Combatiente.soltarPago(estado)` da el No2 y el `menos` del próximo intento según `estado.soltarPagos` (vuelve a cero
  en `contarEstados` al empezar el turno); `estadoZafable` dice de qué se puede (la Sanguijuela no). En el mapa hay un solo camino, `soltarIntentar(tokenId)`
  (js/54): lo usan el 🔓 del token, la Botonera, las Acciones y el «Volver a intentar» del cartel. En `tiradaSoltarse(x, gratis)`, `gratis` es la de js/54.
  El anillo del token (js/10) lleva la clase `hud-urgente` si está atrapado o Sentado: su botón brilla y los demás van grises, sin dejar de andar.
- **🤝 Pedir ayuda para soltarse (N40, 2026-12-24)**: el cartel lo dice siempre (`soltarAyudaInfo`, js/54) y trae el botón si hay un aliado pegado; tirar ya no les
  pregunta solo. `Combatiente.soltarConAliado(estado)`: todo lo que atrapa, lleve o no la marca `ayuda` (la Sanguijuela, no). En un intento pago,
  `soltarIntentar(id, {pedir: true})`, y la suma entra por `ui.sumar` en la ficha.
