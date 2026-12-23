/* Catálogo base de habilidades pasivas (las que cuestan puntos de Job).
   La ficha las ofrece en "+ Pasiva → Elegir del catálogo" (junto con las que
   el dueño del proyecto aprueba desde Firebase, ver comun/biblioteca.js) y
   las copia tal cual al personaje.

   Una pasiva no es solo un bono a un stat: es una habilidad con efectos.
   Los que se pueden automatizar funcionan solos al cargarla:
   - mods: [{stat, val}] — bonos a stats (mismos ids que MOD_TARGETS de la
     ficha). Con varias compras se multiplican.
   - regenHp: HP que recupera en cada Mantenimiento, por compra.
   - estado: el nombre de un preset (comun/estados-presets.js) que queda puesto, permanente, mientras se tenga la pasiva
     (Combatiente.sincronizarEstadosDePasivas; 2026-10-16, Vuela).
   Lo que no se puede automatizar va en `detalle` como recordatorio.

   Campos: poolId (estable, no cambiar: marca de dónde salió la copia y sirve
   para acumular compras), nombre, jobCosto (1, 2 o 3), detalle, etiquetas.
   Tope de compras de cada pasiva: mitad del nivel, redondeada hacia abajo
   (mínimo 1) — ver PASIVA_TOPE en ficha.html.

   Escalón = lo que da 1 punto del atributo del que sale el stat (Hp.Max 5,
   SP 3, el resto 1). Excepciones decididas (docs/preguntas-abiertas.md
   P70): Res.CC da +2. Los +1 de los stats restantes se cargaron el 2026-09-19 a pedido del dueño;
   los marcados ⚠ (No2, Rng, Crit) son los que más hay que revisar. */
const PASIVAS_BASE = [
  // 🪨 Inmunidad tóxica (2026-10-28, dueño: «a Larry una habilidad pasiva racial que es inmunidad a efectos tóxicos; Larry es una roca en un robot»):
  // racial (no cuesta Job). Res. tóxico 99 (el daño tóxico no entra: zonas, armas, flechas, habilidades) y el estado «Inmune a lo tóxico» (el Veneno no entra).
  {poolId: 'inmunidad-toxica', nombre: 'Inmunidad tóxica (racial)', jobCosto: 0, etiquetas: ['cualquiera', 'resistencias', 'racial'], estado: 'Inmune a lo tóxico',
   mods: [{stat: 'restoxico', val: 99}],
   detalle: 'Racial. Lo tóxico no le hace nada: el daño tóxico no entra (Res. tóxico 99) y no se le puede aplicar Veneno. ⚙ Automatizado: las dos cosas.'},
  /* 🧪 Débil / Resistente / Inmune a un elemento, y Resistencia elemental (N10 + N11, dueño, 2026-12-22). `configura: 'elementos'`: al sumarla se eligen los
     elementos y si es racial (PasivaElemental, más abajo); el costo es por cada elemento. `unaCompra`: no se compra dos veces. */
  {poolId: 'debil-elemento', nombre: 'Débil a un elemento', jobCosto: 0, etiquetas: ['cualquiera', 'resistencias'], mods: [], configura: 'elementos', elemTipo: 'debil', unaCompra: true,
   detalle: 'El elemento que elijas te hace el doble de daño: es tu punto flaco. No cuesta Job.',
   reglas: ['Podés marcar más de un elemento. Para cambiarlos, volvé a elegirla en «+ Pasiva».', 'Si también sos Resistente a ese elemento, se anulan; si sos Inmune, gana la inmunidad.', '⚙ Automatizado: en los golpes, las habilidades, las zonas y las trampas; al fuego, también la Quemadura.'].join('\n')},
  {poolId: 'resistente-elemento', nombre: 'Resistente a un elemento', jobCosto: 1, etiquetas: ['cualquiera', 'resistencias'], mods: [], configura: 'elementos', elemTipo: 'resistente', unaCompra: true,
   detalle: 'El elemento que elijas te hace la mitad de daño.',
   reglas: ['1 de Job por cada elemento que marques; si es racial, no gasta Job. Para cambiarlos, volvé a elegirla en «+ Pasiva».', 'La mitad se redondea para arriba y va antes que la Defensa especial y las resistencias con número.', '⚙ Automatizado: en los golpes, las habilidades, las zonas y las trampas; al fuego, también la Quemadura.'].join('\n')},
  {poolId: 'inmune-elemento', nombre: 'Inmune a un elemento', jobCosto: 3, etiquetas: ['cualquiera', 'resistencias'], mods: [], configura: 'elementos', elemTipo: 'inmune', unaCompra: true,
   detalle: 'El elemento que elijas no te hace nada.',
   reglas: ['3 de Job por cada elemento que marques; si es racial, no gasta Job. Para cambiarlos, volvé a elegirla en «+ Pasiva».', 'Inmune al fuego: no te puede quedar Quemadura. Inmune a lo tóxico: tampoco Veneno.', '⚙ Automatizado: todo.'].join('\n')},
  {poolId: 'resistencia-elemental', nombre: 'Resistencia elemental', jobCosto: 2, etiquetas: ['cualquiera', 'resistencias'], unaCompra: true,
   mods: ['resfuego', 'reshielo', 'resrayo', 'restoxico', 'resacido', 'resluz', 'ressiniestro'].map(stat => ({stat, val: 2})),
   detalle: 'Recibís 2 menos de cualquier daño elemental.',
   reglas: ['Los siete elementos: fuego, hielo, eléctrico, tóxico, ácido, luz y siniestro. Se compra una sola vez.', '⚙ Automatizado: se suma a tus resistencias, con lo que den tus ítems.'].join('\n')},
  // 🪨 Cuerpo de piedra (2026-12-15, dueño, la Roca viva: «no le entra el sangrado ni el veneno… lo tóxico no le hace daño… el fuego le hace la mitad…
  // el ácido le hace el 50 % más… y 50 % más las armas contundentes, que son tipo 10»; eléctrico, normal). Racial, como la Inmunidad tóxica.
  {poolId: 'cuerpo-de-piedra', nombre: 'Cuerpo de piedra', jobCosto: 0, etiquetas: ['tanque', 'resistencias', 'racial', 'criatura'], estado: 'Cuerpo de piedra',
   mods: [{stat: 'restoxico', val: 99}],
   detalle: 'Racial. Es de piedra: no le entran el Sangrado ni el Veneno y lo tóxico no le hace daño (Res. tóxico 99). El fuego le hace la mitad; el ácido, 50 % más, y las armas contundentes (Tipo 10), 50 % más. ⚙ Automatizado: todo.'},
  // 🦔 Púas (2026-12-15, dueño, el Puercoespín de las rocas: «de pasiva, definitivamente púas»): las Espinas, siempre puestas.
  {poolId: 'puas', nombre: 'Púas', jobCosto: 2, etiquetas: ['tanque', 'defensa', 'cuerpo a cuerpo', 'criatura'], estado: 'Púas', mods: [],
   detalle: 'El cuerpo lleno de púas: cada ataque cuerpo a cuerpo que recibe le devuelve al atacante 1/4 del daño del golpe, directo a la vida (las Espinas, siempre puestas). ⚙ Automatizado en el duelo.'},
  // ❄ Estela helada (2026-12-15, dueño, el Zorro de escarcha: «camina y deja una estela congelada… cuando empieza el próximo turno se borra… y va dejando
  // un charco de agua»; «las criaturas con estela helada no se resbalan con piso congelado nunca»). Lo hace el mapa (js/171).
  {poolId: 'estela-helada', nombre: 'Estela helada', jobCosto: 2, etiquetas: ['cualquiera', 'control', 'movilidad', 'criatura'], estado: 'Estela helada', mods: [],
   detalle: 'Cada casilla que pisa al caminar queda congelada hasta que empieza su próximo turno: quien la pisa tira Agilidad contra su Ef.Esp o resbala y queda Sentado. Al empezar su turno la estela se derrite, de la casilla más lejana a la más cercana, y deja un charco de agua (3 turnos). Él nunca se resbala en el hielo, tampoco en el de otros. ⚙ Automatizado en el mapa (volando no deja estela).'},
  // 🦡 Ensañamiento (2026-12-15, dueño, el Tejón de las cumbres: «+2 al daño contra cualquiera que tenga un estado alterado negativo, un debuff»).
  {poolId: 'ensanamiento', nombre: 'Ensañamiento', jobCosto: 1, etiquetas: ['asalto', 'warrior', 'cuerpo a cuerpo', 'ataque'],
   mods: [{stat: 'ensana', val: 2}],
   detalle: '+2 al daño contra cualquiera que tenga un estado alterado negativo (un debuff). ⚙ Automatizado en el mapa: al aplicar el daño mira los estados del golpeado.'},
  // 💥 Explota al morir (2026-12-17, dueño, P477: «al seleccionarlo te pida que le configures: daño (cantidad y tipo), efectos adicionales, tamaño
  // de la explosión»; «se puede esquivar con dodge roll, siempre que tenga No2»; les pega también a sus aliados; puede dejar una zona). Se configura al
  // sumarla (comun/explota-morir.js, `explota`); lo hace el mapa (js/175) cuando el creep o la invocación cae. Para creeps e invocaciones
  // (dueño, 2026-12-17: «disponible tanto para creeps como para invocaciones, dentro de un rol misceláneo, que no ocupe ningún rol en específico»).
  {poolId: 'explota-al-morir', nombre: 'Explota al morir', jobCosto: 2, etiquetas: ['cualquiera', 'ataque'], mods: [], configura: 'explota',
   explota: {dano: '2d6', tipo: 'fisico', directo: false, radio: 1, efectos: [], zona: null},
   detalle: 'Al caer, explota alrededor: daño a todos los que estén en la flor (rivales y aliados), que se esquiva con un dodge roll (si le quedan No2). Al sumarla se elige el daño y su tipo, los efectos, el tamaño y si deja una zona. ⚙ Automatizado: el mapa la hace estallar cuando cae (en los creeps).'},
  // 🕊 Vuela (2026-10-16, dueño: «Vuela debería ser una habilidad pasiva también… en la abeja»): da el estado Vuela, permanente.
  // Un personaje también la puede elegir, justificándola con el GM (dueño, 2026-10-17, P202); jobCosto 3 provisorio.
  {poolId: 'vuela', nombre: 'Vuela', jobCosto: 3, etiquetas: ['asalto', 'cualquiera', 'movilidad', 'criatura'], estado: 'Vuela', mods: [],
   detalle: 'Vuela bajo: nunca toca el piso y pasa por encima de los tokens.',
   reglas: ['No lo frena el terreno lento, no pisa trampas y no lo tocan las zonas del piso.', 'Al cruzar por encima de un rival, antes le da su ataque de oportunidad.', 'No le entran Sentado ni Rengo.', '−1 a la Evasión contra disparos.', '⚙ Automatizado: mientras la tenga, lleva puesto el estado Vuela.', '✋ A mano: un personaje la elige justificándola en la historia con el GM.'].join('\n')},
  {poolId: 'robustez', nombre: 'Robustez', jobCosto: 1, etiquetas: ['cualquiera', 'tanque', 'warrior', 'aguante'],
   detalle: '+5 Hp.Max.', mods: [{stat: 'hpmax', val: 5}]},
  {poolId: 'reserva-de-poder', nombre: 'Reserva de poder', jobCosto: 1, etiquetas: ['mago', 'support', 'debuffer', 'mágico', 'recursos'],
   detalle: '+3 SP.', mods: [{stat: 'sp', val: 3}]},
  {poolId: 'recuperacion-mental', nombre: 'Recuperación mental', jobCosto: 1, etiquetas: ['mago', 'support', 'debuffer', 'mágico', 'recursos'],
   detalle: 'Recuperás +1 SP por turno (en el Mantenimiento).', mods: [{stat: 'spregen', val: 1}]},
  {poolId: 'regeneracion', nombre: 'Regeneración', jobCosto: 1, etiquetas: ['cualquiera', 'tanque', 'warrior', 'aguante'],
   detalle: 'Recuperás 3 HP por turno (en el Mantenimiento).', mods: [], regenHp: 3},
  {poolId: 'voluntad-de-hierro', nombre: 'Voluntad de hierro', jobCosto: 1, etiquetas: ['tanque', 'warrior', 'resistencias'],
   detalle: '+2 a la resistencia al crowd control.', mods: [{stat: 'rescc', val: 2}]},
  {poolId: 'percepcion-aumentada', nombre: 'Percepción aumentada', jobCosto: 1, etiquetas: ['shooter', 'asalto', 'cualquiera', 'percepción'],
   detalle: 'Tus tiradas de percepción usan un dado más alto, las trampas ocultas cercanas te avisan y no tenés punto ciego para el sigilo.',
   reglas: ['El dado más alto: cada dado sube un escalón.', 'Las trampas: si en tu camino quedás justo al lado de una oculta, el movimiento se interrumpe y corresponde una tirada de percepción.', 'El sigilo: un personaje en sigilo pegado a tu espalda también te da la tirada para descubrirlo (la casilla de atrás cuenta como zona de alerta).', '⚙ Automatizado en el mapa.'].join('\n'),
   mods: [], percepcionAumentada: true},
  {poolId: 'ojo-avizor', nombre: 'Ojo avizor', jobCosto: 1, etiquetas: ['shooter', 'cualquiera', 'percepción'],
   detalle: '+2 al campo de visión (radio en hexágonos). Solo para personajes.', mods: [{stat: 'vision', val: 2}]},   // (dueño, 2026-11-11: «subile +2 al ojo avizor»; es para jugadores, no para creeps)
  // Resto de los stats secundarios (escalón +1 = lo que da 1 punto de su atributo).
  {poolId: 'temple-magico', nombre: 'Temple mágico', jobCosto: 1, etiquetas: ['tanque', 'mago', 'resistencias'],
   detalle: '+1 Res.Esp (resistencia mágica).', mods: [{stat: 'resmg', val: 1}]},
  {poolId: 'golpe-fuerte', nombre: 'Golpe fuerte', jobCosto: 1, etiquetas: ['warrior', 'asalto', 'cuerpo a cuerpo', 'ataque'],
   detalle: '+1 Dmg (daño).', mods: [{stat: 'dmg', val: 1}]},
  // 🗡 Perforante (2026-10-30, dueño, P236: «hacemos como decís vos»): Perfora 2 por 1 Job, al lado de Golpe fuerte (+1 al daño). La Perfora no suma
  // daño: asegura que lastime (y que entren los efectos «si lo lastima»); por eso 2 y no 1. Da el estado Perforante (comun/estados-presets.js).
  {poolId: 'perforante', nombre: 'Perforante', jobCosto: 1, etiquetas: ['warrior', 'asalto', 'shooter', 'cuerpo a cuerpo', 'distancia', 'ataque'], estado: 'Perforante', mods: [],
   detalle: 'Perfora 2: en cada golpe, 2 puntos del daño pasan siempre la Defensa del rival.',
   reglas: ['No suma daño: asegura que lastime aunque tenga mucha armadura (y que entren los efectos «si lo lastima», como el veneno); con crítico no hace falta.', 'Se suma a la Perfora del arma.', '⚙ Automatizado: mientras la tenga, lleva puesto el estado Perforante y el mapa lo cuenta en cada golpe.'].join('\n')},
  {poolId: 'guardia-firme', nombre: 'Guardia firme', jobCosto: 1, etiquetas: ['tanque', 'warrior', 'cuerpo a cuerpo', 'defensa'],
   detalle: '+1 Bloqueo.', mods: [{stat: 'bloqueo', val: 1}]},
  {poolId: 'espalda-de-mula', nombre: 'Espalda de mula', jobCosto: 1, etiquetas: ['cualquiera', 'carga'],
   detalle: '+1 Crg.Max (carga máxima).', mods: [{stat: 'crgmax', val: 1}]},
  {poolId: 'pies-ligeros', nombre: 'Pies ligeros', jobCosto: 1, etiquetas: ['cualquiera', 'asalto', 'shooter', 'defensa'],
   detalle: '+1 Eva (evasión).', mods: [{stat: 'eva', val: 1}]},
  // 💨 Prisa (2026-10-15, dueño: reemplaza a «Reflejos de gato», +1 Iniciativa). 2026-11-20: ya no pone primero, +5 a la Iniciativa. Desde el 2026-11-22
  // (dueño: «la Prisa quiero que sea +5 al resultado de la tirada. Fijo») suma 5 al RESULTADO (stat `inifijo`), no al número que da el tamaño del dado.
  // Las copias viejas (stat `prisa` o `ini` +5) pasan solas a esta al cargarse (Combatiente.pasivasAlDia). El texto está también en
  // Combatiente.PRISA_DETALLE (el mapa no carga este archivo).
  {poolId: 'prisa', nombre: 'Prisa', jobCosto: 1, etiquetas: ['cualquiera', 'asalto', 'turnos'],
   detalle: '+5 fijo al resultado de tu tirada de Iniciativa: el dado no cambia (con Iniciativa 6 tirás 1d6+5). No te pone primero por sí sola: el orden lo decide el resultado, como con cualquiera. ⚙ Automatizado: se suma solo al tirar la Iniciativa (en el mapa y en la ficha).', mods: [{stat: 'inifijo', val: 5}]},
  // 👣 Pasos silenciosos (2026-10-15, dueño: «puede ser una pasiva de job, que además te da un +1 adicional a la pdg»): un sigilo suave.
  // 2026-10-21 (dueño): se llama «Paso ligero» (el id y el stat siguen igual).
  {poolId: 'pasos-silenciosos', nombre: 'Paso ligero', jobCosto: 1, etiquetas: ['asalto', 'cuerpo a cuerpo', 'sigilo', 'ataque'],
   detalle: 'Nadie te oye acercarte por la espalda (no es sigilo: se te ve): se te ve recién al quedar pegado, y no le das tiempo a darse vuelta. Atacar por la espalda te suma +1 PdG más (+2 en total). ⚙ Automatizado: el mapa no te hace oír a 3 casilleros y suma el PdG en el duelo.', mods: [{stat: 'pasossilenciosos', val: 1}]},
  // 🐝 Zumbido (dueño, 2026-12-09, el Avispón del bestiario: «cualquier persona que esté adyacente tiene que tirar su resistencia al crowd control
  // contra un valor fijo de 10, y si pierde tiene -2 a la probabilidad de golpe»; al quedar pegado, mientras siga pegado, solo a sus rivales, se suma;
  // el mismo día: «que sea una tirada de destreza contra la tirada de resistencia al control»).
  {poolId: 'zumbido', nombre: 'Zumbido', jobCosto: 2, etiquetas: ['debuffer', 'cuerpo a cuerpo', 'control', 'criatura'],
   detalle: 'Un zumbido que no deja concentrarse: cada rival que queda pegado a vos tira su Res.CC contra tu Destreza (el empate lo resiste); si no la resiste, tiene −2 PdG mientras siga pegado a vos. Dos con Zumbido se suman (−2 por cada uno al que no resistió). ⚙ Automatizado: el mapa abre la tirada al quedar pegado, pone el estado Zumbido y lo saca al despegarse.', mods: [{stat: 'zumbido', val: 1}]},
  // 🍄 Esporas de confusión (dueño, 2026-12-09, el Hongo de esporas del bestiario: «las esporas de confusión exploten a su alrededor cada vez que le
  // pegan. Con un golpe físico»; «cada golpe, le llega solo a los rivales, cualquier golpe físico»).
  {poolId: 'esporas-confusion', nombre: 'Esporas de confusión', jobCosto: 2, etiquetas: ['debuffer', 'cuerpo a cuerpo', 'control', 'criatura'],
   detalle: 'Cada golpe físico que te pega (de cerca o de lejos) te hace explotar esporas alrededor: tu Ef.Esp contra la Res.Mt de cada rival pegado a vos (el empate lo resiste); el que no la resiste queda Confundido 1 turno. ⚙ Automatizado: el mapa abre las tiradas después del golpe.', mods: [{stat: 'esporas', val: 1}]},
  // 🍄 Esporas que asfixian (dueño, 2026-12-10, el Hongo de galería de las cuevas: «quiero que se activen al pegarle»; «solo alrededor. A rivales y a
  // aliados. Y el daño es tóxico»; «reduce un nitro más un nitro por cada 5 puntos de diferencia en la tirada»).
  {poolId: 'esporas-asfixian', nombre: 'Esporas que asfixian', jobCosto: 2, etiquetas: ['debuffer', 'cuerpo a cuerpo', 'control', 'criatura'],
   detalle: 'Cada golpe físico que te pega (de cerca o de lejos) te hace explotar esporas alrededor: tu PdG especial contra la Res. especial de cada uno pegado a vos, rivales y aliados (el empate lo resiste); el que no la resiste recibe 1d6 de daño tóxico y pierde 1 No2 más 1 por cada 5 de diferencia. ⚙ Automatizado: el mapa abre las tiradas después del golpe.', mods: [{stat: 'asfixia', val: 1}]},
  {poolId: 'impulso', nombre: 'Impulso', jobCosto: 1, etiquetas: ['cualquiera', 'recursos'],
   detalle: '+1 No2 (nitros). ⚠ De las más fuertes para 1 Job: a revisar.', mods: [{stat: 'nitros', val: 1}]},
  // 🔭 La única de +1 Rango (dueño, 2026-11-25): era «Vista de halcón» (el id queda); «Largo alcance arcano» se retiró (Combatiente.pasivasAlDia).
  {poolId: 'vista-de-halcon', nombre: 'Rango amplificado', jobCosto: 1, etiquetas: ['shooter', 'mago', 'distancia', 'mágico', 'ataque'],
   detalle: '+1 Rango: tus armas a distancia, tus hechizos y todo lo que tiene alcance llegan una casilla más lejos.', mods: [{stat: 'rng', val: 1}]},
  {poolId: 'punteria', nombre: 'Puntería', jobCosto: 1, etiquetas: ['warrior', 'asalto', 'shooter', 'cuerpo a cuerpo', 'distancia', 'ataque'],
   detalle: '+1 PdG (probabilidad de golpe).', mods: [{stat: 'pdg', val: 1}]},
  {poolId: 'ojo-critico', nombre: 'Ojo crítico', jobCosto: 1, etiquetas: ['asalto', 'shooter', 'warrior', 'cuerpo a cuerpo', 'distancia', 'ataque'],
   detalle: '+1 Crítico frecuente.', mods: [{stat: 'crit', val: 1}]},   // (dueño, 2026-11-05: «le sacamos el revisar a ojo crítico»)
  // 🦅 Ojo de carancho (dueño, 2026-11-07, del boceto del L1 Sangrador nivel 4: «una pasiva general: +1 PdG contra cualquier rival con algún
  // debuff… sube la probabilidad de golpe, el stat probabilidad de golpe»). Corrección del mismo día: «a cualquier tirada que use Probabilidad de Golpe, armas y hechizos» (PdG y PdG.Esp).
  {poolId: 'ojo-de-carancho', nombre: 'Ojo de carancho', jobCosto: 1, etiquetas: ['asalto', 'debuffer', 'shooter', 'ataque'],
   detalle: '+1 a la Probabilidad de Golpe contra cualquier rival que tenga algún estado malo encima: el carancho huele al que está flojo.',
   reglas: ['Vale para la PdG con armas y la PdG.Esp con hechizos.', 'Estados malos: Sangrado, Veneno, Rengo, Armadura rota…', '⚙ Automatizado: el duelo lo suma solo y se ve «+1 Ojo de carancho» en la tirada.'].join('\n'), mods: [{stat: 'ojocarancho', val: 1}]},
  // 💀 Huele la muerte (dueño, 2026-12-17, el Cóndor maldito: «como pasiva, huele la muerte»). La suma el duelo (vtt-hexgrid/js/13 hueleBono).
  {poolId: 'huele-la-muerte', nombre: 'Huele la muerte', jobCosto: 1, etiquetas: ['debuffer', 'mago', 'mágico', 'ataque'],
   detalle: '+2 a la Probabilidad de Golpe especial contra un rival que tenga la mitad de la vida o menos: huele la muerte y va por el que está por caer.',
   reglas: ['Vale para la PdG.Esp (los hechizos y las habilidades que la tiran).', 'Cuenta la vida del rival al declarar el ataque.', '⚙ Automatizado: el duelo lo suma solo y se ve «+2 Huele la muerte» en la tirada.'].join('\n'), mods: [{stat: 'huelemuerte', val: 2}]},
  // 🐝 Táctica de enjambre (dueño, 2026-11-20: «tenés +1 a la pdg por cada aliado adyacente. cuesta 2 puntos de job»). Lo suma el mapa al atacar
  // (vtt-hexgrid/js/65, enjambreDeToken → Duelo.crear). Solo los ataques con arma y el PdG común, mientras tanto: P249 en docs/preguntas-abiertas.md.
  {poolId: 'tactica-de-enjambre', nombre: 'Táctica de enjambre', jobCosto: 2, etiquetas: ['warrior', 'asalto', 'cuerpo a cuerpo', 'ataque', 'en grupo'],
   detalle: '+1 a la Probabilidad de Golpe por cada aliado que tengas pegado (a 1 casilla tuya) en el momento de atacar con tu arma, sin tope: solo sos uno más, en enjambre sos un problema. ⚙ Automatizado en el mapa: al atacar cuenta a tus aliados pegados (los de tu bando que están en pie; vos no te contás) y se ve «🐝 Táctica de enjambre +2: 2 aliados al lado» en el cuadro del duelo y en la tirada. Vale también en el contraataque y en el ataque de oportunidad. ✋ Fuera del mapa (la ficha suelta) no suma: ahí se suma a mano.',
   mods: [{stat: 'enjambre', val: 1}]},
  // 🛡 Aguante de trinchera (dueño, 2026-11-20: «un skill pasiva por 2 puntos de Job que te dé +1 la defensa y +1 la defensa especial por cada enemigo
  // adyacente»; el nombre lo eligió él). El espejo de la Táctica de enjambre: lo cuenta el mapa cuando le llega el golpe (vtt-hexgrid/js/65 y js/10).
  {poolId: 'aguante-de-trinchera', nombre: 'Aguante de trinchera', jobCosto: 2, etiquetas: ['tanque', 'warrior', 'cuerpo a cuerpo', 'defensa'],
   detalle: '+1 a la Defensa y +1 a la Defensa especial por cada enemigo que tengas pegado (a 1 casilla tuya) en el momento en que te llega el golpe, sin tope: cuanto más te rodean, más aguantás. ⚙ Automatizado en el mapa: al recibir daño cuenta a los enemigos pegados que se ven (no los escondidos ni los caídos; un tótem o un estandarte no cuenta) y se ve «🛡 Aguante de trinchera +2: 2 enemigos pegados» en el cuadro del duelo y en la cuenta del daño; la 🔍 de Defensa dice cuánto suma en ese momento. Un golpe crítico ignora la Defensa, como siempre. ✋ Fuera del mapa (la ficha suelta) no suma: ahí se suma a mano.',
   mods: [{stat: 'trinchera', val: 1}]},
  // 🛡 Resistencia a crítico (2026-11-05, dueño: «si no existe ninguna pasiva… que interactúe con la resistencia del crítico, ya diseñaría alguno»;
  // docs/propuesta-pasivas-consumibles-res-critico.md). Las de la vida las suma el duelo al calcular el crítico (Combatiente.resCritPorVida).
  {poolId: 'callo-de-batalla', nombre: 'Callo de batalla', jobCosto: 1, etiquetas: ['tanque', 'warrior', 'cualquiera', 'defensa'],
   detalle: '+1 Res. crítico Tipo 4: de tanto ligarla, ya ni se mosquea. ⚙ Automatizado.', mods: [{stat: 'tipo1', val: 1}]},
  // Cuero duro (dueño, 2026-11-05: «Cuero duro queda»).
  {poolId: 'cuero-duro', nombre: 'Cuero duro', jobCosto: 1, etiquetas: ['tanque', 'warrior', 'cualquiera', 'defensa'],
   detalle: '+1 Res. crítico Tipo 6 y +1 Res. crítico Tipo 8: el pellejo curtido aguanta los cortes y los hachazos. ⚙ Automatizado.', mods: [{stat: 'tipo2', val: 1}, {stat: 'tipo3', val: 1}]},
  // 🥁 Orden de turnos (dueño, 2026-11-05: «marcar el ritmo como pasiva me gusta… es una pasiva, punto»; «bloodlust… cuando un rival cae por tu golpe sube 2
  // lugares»). Las mueve la pantalla del GM (vtt-hexgrid/js/102), con las reglas del orden (comun/orden-turnos.js): nadie juega dos veces, subir y bajar
  // se cancelan, uno por ronda.
  {poolId: 'marcar-el-ritmo', nombre: 'Marcar el ritmo', jobCosto: 1, etiquetas: ['support', 'warrior', 'cuerpo a cuerpo', 'turnos', 'en grupo'],
   detalle: 'Al empezar cada ronda, un aliado pegado a vos sube 1 lugar en el orden de turnos (si tenés varios al lado, elegís a cuál): vas marcando el paso y te sigue. ⚙ Automatizado: lo hace el mapa del GM al empezar la ronda (como mucho un efecto de orden por personaje y por ronda).', mods: [{stat: 'ritmo', val: 1}]},
  // ⚔ Devolver gentileza (dueño, 2026-11-05: «una habilidad pasiva que sí habilite el contraataque… tenés que ganar el parry y el bloqueo, y solo en
  // ese contexto te permite contraatacar»). El contraataque libre tras un Bloqueo exitoso se fue: ahora hace falta esta pasiva o la habilidad Contraataque.
  {poolId: 'devolver-gentileza', nombre: 'Devolver gentileza', jobCosto: 1, etiquetas: ['warrior', 'tanque', 'cuerpo a cuerpo', 'ataque', 'defensa'],
   detalle: 'Si ganás el Parry y el Bloqueo contra un golpe cuerpo a cuerpo, podés contraatacar al que te atacó, sin bonus. Cuesta los No2 de tu primer ataque del turno.',
   // 📋 el detalle aparte (dueño, 2026-11-27): las minucias, en renglones cortos.
   reglas: ['Con un arma cuerpo a cuerpo: con un arma de rango o una varita no; si tenés una cuerpo a cuerpo en la otra mano, contraatacás con esa.',
     'No cuenta como tu ataque del turno.',
     '⚙ Automatizado: el duelo te pregunta «¿Contraatacás?».'].join('\n'), mods: [{stat: 'gentileza', val: 1}]},
  {poolId: 'sed-de-sangre', nombre: 'Sed de sangre', jobCosto: 1, etiquetas: ['warrior', 'asalto', 'turnos'],
   detalle: 'Cuando un rival cae por tu golpe, el subidón te pone primero en la fila: subís 2 lugares en el orden de turnos (si ya jugaste esta ronda, al empezar la próxima). ⚙ Automatizado: lo hace el mapa del GM cuando el golpe del duelo lo deja en 0.', mods: [{stat: 'sedsangre', val: 2}]},
  // 🩸 Drenar esencia (dueño, 2026-12-12, P465: «Robar SP» del Asalto pasa a ser una pasiva para todos, «algo como drenar esencia, y los 2 SP se los
  // robás al otro»).
  {poolId: 'drenar-esencia', nombre: 'Drenar esencia', jobCosto: 1, etiquetas: ['asalto', 'recursos', 'ataque'],
   detalle: 'Cada crítico tuyo le roba 2 SP al golpeado y te los pasa.',
   reglas: ['Si tiene menos de 2 SP, te llevás lo que tenga; si no tiene, nada.', 'No te pasa de tu SP máximo (lo que sobra, igual se lo sacás).',
     'Con cualquier golpe crítico: un ataque con tu arma o una habilidad.', '⚙ Automatizado: lo hace el mapa cuando el golpe crítico entra, y les avisa a los dos.'].join('\n'),
   mods: [{stat: 'drenaesencia', val: 2}]},
  // ⚔ Sed de batalla (dueño, 2026-11-05, del boceto del W1 Hachero: «sumamos Sed de batalla como pasiva, que la puedan elegir los jugadores también»).
  {poolId: 'sed-de-batalla', nombre: 'Sed de batalla', jobCosto: 1, etiquetas: ['warrior', 'asalto', 'recursos'],
   detalle: 'Cuando un rival cae por tu golpe, el envión te devuelve el aire: ganás 3 No2, aunque pases de tu máximo.',
   reglas: ['Los de más no se pierden al empezar tu turno: la recarga solo sube hasta el máximo, nunca baja.', '⚙ Automatizado: lo hace el mapa cuando el golpe del duelo lo deja en 0, y te avisa.'].join('\n'), mods: [{stat: 'sedbatalla', val: 3}]},   // (2026-11-05, dueño: «más que 2 le pondría 3… puede ser superior al máximo»)
  // 🦎 Escurridizo (dueño, 2026-11-07: «vamos a crear una pasiva que sea algo parecido [al Paso atrás], pero un poco menos fuerte»): sin el +2 y pagando
  // el No2 del paso. Lo ofrece el mapa de quien esquivó (vtt-hexgrid/js/107-liviano.js).
  {poolId: 'escurridizo', nombre: 'Escurridizo', jobCosto: 1, etiquetas: ['asalto', 'cuerpo a cuerpo', 'movilidad', 'defensa'],
   detalle: 'Cuando ganás la Evasión contra un ataque cuerpo a cuerpo, podés moverte 1 casilla sin dar ataques de oportunidad, pagando el No2 de ese paso como siempre. ⚙ Automatizado: al esquivar te aparece el aviso «¿Querés dar un paso?» y la casilla se elige con un clic.', mods: [{stat: 'escurridizo', val: 1}]},
  // 💚 Manos de curandero (dueño, 2026-11-06: «una pasiva que cada cura… +1 me parece muy poco, probemos +5»; el mismo día: «+5 en curas directas o
  // individuales y +2 en curas en área y regeneraciones; y que también aplique a pergaminos y a pociones»).
  {poolId: 'manos-de-curandero', nombre: 'Manos de curandero', jobCosto: 1, etiquetas: ['support', 'curación'],
   detalle: 'Cada cura que das cura más: +5 si es a uno solo y +2 a cada uno si es en área o por turno.',
   reglas: ['A uno solo: Sanar, Purificar, una varita o un arma que cura, una poción.', 'En área: la Oleada sanadora, un pergamino de grupo. Por turno: cada turno de Regeneración, Bálsamo, Círculo o Aura sanadora.', 'También sobre vos.', 'No vale para la Transfusión (no es una cura: pasa vida).', '⚙ Automatizado: el duelo, el mapa y los consumibles la suman solos.'].join('\n'), mods: [{stat: 'curamas', val: 5}, {stat: 'curamasarea', val: 2}]},
  // 🕊 Pasivas nuevas del Support (dueño, 2026-12-21, P486).
  {poolId: 'bendicion-duradera', nombre: 'Bendición duradera', jobCosto: 1, etiquetas: ['support', 'curación'],
   detalle: 'Los estados buenos que das duran 1 turno más.',
   reglas: ['Cuenta lo que ponen tus habilidades, tus armas y tus varitas, sobre un aliado o sobre vos: Empower, Regeneración, Escudo…', 'Solo los que duran turnos: uno permanente o «hasta que…» queda igual.', '⚙ Automatizado: el estado entra con su turno de más.'].join('\n'),
   mods: [{stat: 'bendicion', val: 1}]},
  {poolId: 'escudo-de-aliento', nombre: 'Escudo de aliento', jobCosto: 1, etiquetas: ['support', 'curación', 'defensa'],
   detalle: 'A quien curás le das también +1 Defensa y +1 Res.Esp por 1 turno.',
   reglas: ['Vale para toda cura que das: a uno solo, en área o por turno (al ponerle la Regeneración), también sobre vos.', 'Si la cura no entró (está caído, una Herida sombría…), no hay escudo.', '⚙ Automatizado: le queda el estado «Escudo de aliento».'].join('\n'),
   mods: [{stat: 'aliento', val: 1}]},
  {poolId: 'cura-desbordante', nombre: 'Cura desbordante', jobCosto: 1, etiquetas: ['support', 'curación'],
   detalle: 'Tus curas pueden pasar el máximo: lo que sobra queda como Vida extra hasta el fin del combate.',
   reglas: ['Con el tope de siempre de la Vida extra: la mitad de su vida máxima como mucho.', 'De a un aliado por vez: mientras alguien tenga Vida extra de tu Cura desbordante, a los demás tus curas les llegan solo hasta el máximo.', 'Vale para las curas a uno solo y en área (no las por turno).', '⚙ Automatizado en el mapa.'].join('\n'),
   mods: [{stat: 'desborda', val: 1}]},
  {poolId: 'manas-de-sobreviviente', nombre: 'Mañas de sobreviviente', jobCosto: 1, etiquetas: ['cualquiera', 'tanque', 'warrior', 'defensa'],
   detalle: 'Con la vida a la mitad o menos: +1 Res. crítico contra todos los Tipos. ⚙ Automatizado: el duelo lo suma al calcular el crítico, mirando tu vida en ese momento.', mods: [{stat: 'rescritmitad', val: 1}]},
  {poolId: 'contra-las-cuerdas', nombre: 'Contra las cuerdas', jobCosto: 1, etiquetas: ['cualquiera', 'tanque', 'warrior', 'defensa'],
   detalle: 'Con la vida en menos de un cuarto: +2 Res. crítico contra todos los Tipos (se suma a Mañas de sobreviviente). ⚙ Automatizado: el duelo lo suma al calcular el crítico, mirando tu vida en ese momento.', mods: [{stat: 'rescritcuarto', val: 2}]},
  {poolId: 'desvio-habil', nombre: 'Desvío hábil', jobCosto: 1, etiquetas: ['warrior', 'tanque', 'asalto', 'cuerpo a cuerpo', 'defensa'],
   detalle: '+1 Parry.', mods: [{stat: 'parry', val: 1}]},
  // 🔨 Maestría en armas pesadas (dueño, 2026-11-20: «da +2 a pdg en armas de tipo 10, y además da +1 al parry con ese tipo de armas», para jugadores y
  // creeps). jobCosto 1 (confirmado por el dueño, P248).
  {poolId: 'maestria-armas-pesadas', nombre: 'Maestría en armas pesadas', jobCosto: 1, etiquetas: ['warrior', 'tanque', 'cuerpo a cuerpo', 'ataque', 'defensa'],
   detalle: '+2 a la Probabilidad de Golpe con armas de Tipo 10 (contundentes) y +1 al Parry cuando parás con un arma de Tipo 10. ⚙ Automatizado: el PdG de más se suma solo al atacar con un arma de Tipo 10, y el Parry de más solo al parar con ella (no con un escudo ni con un arma de otro Tipo); se ve en la 🔍 de Atacar y de Parry.',
   mods: [{stat: 'pdgt10', val: 2}, {stat: 'parryt10', val: 1}]},
  /* ⚔ Las otras cinco maestrías (dueño, 2026-11-20; docs/cola-de-pruebas.md, con los «ajustes del dueño»): 1 Job cada una, para jugadores y creeps. Cada
     bono vale SOLO con un arma de esa familia en la mano (Combatiente.familiaDeArma / MAESTRIA_STATS): punzante = Tipo 4 cuerpo a cuerpo, cortante = Tipo 6
     cuerpo a cuerpo, hacha = Tipo 8 cuerpo a cuerpo; arco y ballesta, como los distingue el juego (la ballesta es el arma de rango con Recarga). */
  {poolId: 'maestria-armas-punzantes', nombre: 'Maestría en armas punzantes', jobCosto: 1, etiquetas: ['asalto', 'cuerpo a cuerpo', 'ataque'],
   detalle: 'Con un arma punzante cuerpo a cuerpo: +1 al daño de cada golpe, y +1 a la Probabilidad de Golpe en un ataque de oportunidad y al pegar por la espalda.',
   reglas: ['Arma punzante: Tipo 4; no arcos, ballestas ni proyectiles.', 'Lo de la espalda se suma al +1 que ya da la espalda.', 'Con otra arma no suma nada.', '⚙ Automatizado: el daño y el ataque de oportunidad se suman solos al tirar; lo de la espalda lo suma el mapa al abrirse el duelo. Se ve en la 🔍 de Atacar y de Daño y en el cuadro del duelo.'].join('\n'),
   mods: [{stat: 'dmgt4', val: 1}, {stat: 'oport4', val: 1}, {stat: 'espaldat4', val: 1}]},
  {poolId: 'maestria-armas-cortantes', nombre: 'Maestría en armas cortantes', jobCosto: 1, etiquetas: ['warrior', 'asalto', 'cuerpo a cuerpo', 'defensa', 'ataque'],
   detalle: 'Con un arma cortante de mano: +1 al Parry y al Bloqueo cuando parás con ella, y +1 a la Probabilidad de Golpe en un contraataque hecho con ella.',
   reglas: ['Arma cortante: Tipo 6; no una ballesta.', 'El Parry y el Bloqueo, solo con esa arma (no con un escudo ni con un arma de otro Tipo).', '⚙ Automatizado: se suma solo al tirar; se ve en la 🔍 de Parry, de Bloqueo y de Atacar.'].join('\n'),
   mods: [{stat: 'parryt6', val: 1}, {stat: 'bloqueot6', val: 1}, {stat: 'contrat6', val: 1}]},
  {poolId: 'maestria-hachas', nombre: 'Maestría en hachas', jobCosto: 1, etiquetas: ['warrior', 'cuerpo a cuerpo', 'ataque', 'defensa'],
   detalle: 'Con un hacha (Tipo 8, cuerpo a cuerpo): el segundo ataque del turno con ella y los siguientes cuestan 2 No2 menos (6 en vez de 8), y +1 al Bloqueo cuando bloqueás con el hacha. ⚙ Automatizado: el botón Atacar ya muestra el costo rebajado desde el segundo ataque y su 🔍 dice por qué; el Bloqueo de más se ve en la 🔍 de Bloqueo.',
   mods: [{stat: 'ahorrot8', val: 2}, {stat: 'bloqueot8', val: 1}]},
  {poolId: 'maestria-arcos', nombre: 'Maestría en arcos', jobCosto: 1, etiquetas: ['shooter', 'distancia', 'ataque'],
   detalle: 'Con un arco: +1 a la Probabilidad de Golpe y +2 al Crítico potente. ⚙ Automatizado: se suma solo al disparar con un arco (no con una ballesta ni con otra arma de rango); se ve en la 🔍 de Atacar y en el cuadro del duelo.',
   mods: [{stat: 'pdgarco', val: 1}, {stat: 'critpotarco', val: 2}]},
  {poolId: 'maestria-ballestas', nombre: 'Maestría en ballestas', jobCosto: 1, etiquetas: ['shooter', 'distancia', 'ataque'],
   detalle: 'Con una ballesta: +1 a la Probabilidad de Golpe y Perfora +1 (1 punto más del daño pasa siempre la Defensa del rival; se suma a la Perfora que ya tengan la ballesta y el virote). ⚙ Automatizado: se suma solo al disparar con una ballesta (no con un arco); se ve en la 🔍 de Atacar y en el cuadro del duelo.',
   mods: [{stat: 'pdgballesta', val: 1}, {stat: 'perforaballesta', val: 1}]},
  {poolId: 'punteria-arcana', nombre: 'Puntería arcana', jobCosto: 1, etiquetas: ['mago', 'debuffer', 'mágico', 'ataque'],
   detalle: '+1 PdG.Esp (probabilidad de golpe mágico).', mods: [{stat: 'pdgmg', val: 1}]},
  {poolId: 'potencia-especial', nombre: 'Potencia especial', jobCosto: 1, etiquetas: ['mago', 'support', 'debuffer', 'mágico', 'ataque', 'curación'],
   detalle: '+1 Ef.Esp (efecto especial).', mods: [{stat: 'dmgesp', val: 1}]},
  // 🧙 Pasivas nuevas del Mago (dueño, 2026-12-21, P485).
  {poolId: 'concentracion', nombre: 'Concentración', jobCosto: 1, etiquetas: ['mago', 'mágico', 'ataque'],
   detalle: '+1 a la Probabilidad de Golpe especial (PdG.Esp) si no te moviste en esta ronda: quieto, apuntás mejor el hechizo.',
   reglas: ['Vale para los hechizos y las habilidades que tiran PdG.Esp.', 'Como la Apuntada: desde la ronda 2 del combate, y moverte por tu cuenta la apaga (que te empujen, no).', '⚙ Automatizado: el duelo lo suma solo, junto con el Foco del anillo.'].join('\n'),
   mods: [{stat: 'concentra', val: 1}]},
  {poolId: 'hechizo-veloz', nombre: 'Hechizo veloz', jobCosto: 1, etiquetas: ['mago', 'mágico', 'recursos'],
   detalle: 'El primer hechizo de cada turno cuesta 1 No2 menos: el primero sale de memoria.',
   reglas: ['Hechizo = una habilidad que cuesta SP (no las que se cobran «como un ataque» ni un Flash).', '⚙ Automatizado: la Botonera ya muestra el costo rebajado («−1 por Hechizo veloz») y lo cobra; desde el segundo hechizo del turno, el costo normal.'].join('\n'),
   mods: [{stat: 'hechizoveloz', val: 1}]},
  {poolId: 'sangre-por-mana', nombre: 'Sangre por maná', jobCosto: 1, etiquetas: ['mago', 'mágico', 'recursos'],
   detalle: 'Si te falta SP para una habilidad, pagás lo que falta con vida: 2 de vida por cada SP.',
   reglas: ['⚙ Automatizado: al ejecutarla sin SP suficiente, te pregunta antes («los 2 SP que faltan los pagás con 4 de vida») y deja la línea en la Mesa.', 'Si la vida no alcanza, avisa: podés quedar caído.', '✋ A mano: las habilidades de SP X y las armas especiales (varitas, báculos) siguen con su regla de siempre.'].join('\n'),
   mods: [{stat: 'sangremana', val: 2}]},
  {poolId: 'afinidad-elemental', nombre: 'Afinidad elemental', jobCosto: 1, etiquetas: ['mago', 'mágico', 'ataque'], mods: [], configura: 'elemento',
   detalle: 'Elegís un elemento: +1 al daño de ese elemento que hacés, y la Carga Elemental de ese elemento te cuesta 1 SP menos.',
   reglas: ['El elemento se elige al sumarla (para cambiarlo, se saca y se vuelve a sumar).', '⚙ Automatizado: el +1 lo suma el duelo, como un anillo elemental (habilidades de ese elemento y el daño elemental de un arma; si el rayo salta, se suma una sola vez, en el primer golpe); la Carga Elemental ya cobra 1 SP menos con ese elemento.'].join('\n')},
  {poolId: 'eco-arcano', nombre: 'Eco arcano', jobCosto: 1, etiquetas: ['mago', 'mágico', 'recursos'],
   detalle: 'Si un área tuya le pega a 3 o más, recuperás 2 SP: el hechizo resuena y te devuelve algo.',
   reglas: ['Cuenta a los que recibieron el golpe (entero o a la mitad); los que lo esquivaron o lo pararon, no.', 'No vale para las áreas que curan o que son solo para aliados.', '⚙ Automatizado en el mapa: al terminar el área, el SP vuelve solo (sin pasar de tu máximo), con su aviso y la línea en la Mesa.'].join('\n'),
   mods: [{stat: 'ecoarcano', val: 1}]},
  {poolId: 'precision-arcana', nombre: 'Precisión arcana', jobCosto: 1, etiquetas: ['mago', 'mágico', 'ataque', 'en grupo'],
   detalle: 'Tus áreas no le pegan a un aliado que elegís: lo esquivás con precisión.',
   reglas: ['Al lanzar el área, si alcanza a algún aliado, te pregunta a cuál no le pega (o a ninguno).', '⚙ Automatizado en el mapa; queda la línea en la Mesa.'].join('\n'),
   mods: [{stat: 'precisionarc', val: 1}]},
  {poolId: 'mente-serena', nombre: 'Mente serena', jobCosto: 1, etiquetas: ['cualquiera', 'tanque', 'mago', 'resistencias'],   // +2 desde el 2026-12-21 (dueño: reemplaza a Mente blindada)
   detalle: '+2 Res.Mt (resistencia mental): el control, el miedo y la confusión te cuestan más.', mods: [{stat: 'resm', val: 2}]},
  // Otros stats (fuera de los cinco atributos).
  {poolId: 'piel-curtida', nombre: 'Piel curtida', jobCosto: 1, etiquetas: ['tanque', 'warrior', 'cualquiera', 'defensa'],
   detalle: '+1 Defensa.', mods: [{stat: 'def', val: 1}]},
  {poolId: 'bolsillos-extra', nombre: 'Bolsillos extra', jobCosto: 1, etiquetas: ['cualquiera', 'support', 'carga'],
   detalle: '+1 ranura de cinturón para consumibles.', mods: [{stat: 'capcinturon', val: 1}]},
];

/* 🏷 Etiquetas y filtros de las pasivas (2026-11-24, dueño; docs/etiquetas-pasivas.md). Tres familias: 🎭 Rol (las 7 clases + 🌐 Cualquiera),
   🤺 Estilo (cuerpo a cuerpo, distancia, mágico) y 🧩 Función. Las etiquetas siguen siendo la lista `etiquetas` de cada pasiva, con estas palabras.
   Filtrar: dentro de una familia, cualquiera de las marcadas; entre familias, todas. Una pasiva SIN ninguna etiqueta de una familia cuenta como
   «cualquiera» en esa familia (así «sin estilo» sirve con cualquier estilo, y una pasiva subida antes de esto —sin etiquetas nuevas— nunca queda
   escondida por un filtro: se ve con «🏷 sin etiquetar»). «Sumar las de Cualquiera» (tildado al abrir): con un rol marcado, aparecen también las de
   🌐 Cualquiera. Las etiquetas sueltas de antes que no son de ninguna familia (racial) se conservan, pero no son filtro. Desde el
   2026-12-09, 🐾 Criatura es una cuarta familia (estricta: marcada, solo las de criaturas y bestias).
   Reemplaza a las 5 categorías del asistente de personaje nuevo (CATEGORIAS_PASIVA / categoriaDePasiva, retiradas). */
const FiltroPasivas = (() => {
  const GRUPOS = [
    {id: 'rol', nombre: '🎭 Rol', comodin: 'cualquiera', tags: ['warrior', 'tanque', 'asalto', 'shooter', 'mago', 'support', 'debuffer', 'cualquiera']},
    {id: 'estilo', nombre: '🤺 Estilo', tags: ['cuerpo a cuerpo', 'distancia', 'mágico']},
    {id: 'funcion', nombre: '🧩 Función', tags: ['ataque', 'defensa', 'aguante', 'resistencias', 'curación', 'recursos', 'movilidad', 'turnos',
      'percepción', 'sigilo', 'en grupo', 'carga', 'control']},
    // 🐾 Criatura (dueño, 2026-12-09: el Zumbido, «ponerlo en la pasiva, pero bajo el filtro de criaturas o bestias»): las pasivas de criaturas y
    // bestias (Vuela, Zumbido…). Estricta: marcada, muestra solo las que la llevan (en las otras familias, una pasiva sin etiqueta no se esconde).
    {id: 'criatura', nombre: '🐾 Criatura', tags: ['criatura'], estricto: true},
  ];
  const ROTULO = {warrior: '⚔ Warrior', tanque: '🛡 Tanque', asalto: '🗡 Asalto', shooter: '🏹 Shooter', mago: '✨ Mago', support: '💚 Support',
    debuffer: '🧿 Debuffer', cualquiera: '🌐 Cualquiera', criatura: '🐾 Criaturas y bestias', 'cuerpo a cuerpo': '🤜 Cuerpo a cuerpo', distancia: '🎯 Distancia', 'mágico': '🔮 Mágico',
    ataque: 'Ataque', defensa: 'Defensa', aguante: 'Aguante', resistencias: 'Resistencias', 'curación': 'Curación', recursos: 'Recursos',
    movilidad: 'Movilidad', turnos: 'Turnos', 'percepción': 'Percepción', sigilo: 'Sigilo', 'en grupo': 'En grupo', carga: 'Carga', control: 'Control'};
  const AYUDA = {ataque: 'Pegar más seguido o más fuerte: PdG, daño, crítico, Perfora, Rango', defensa: 'Que no te peguen o te peguen menos',
    aguante: 'Más vida o recuperarla vos mismo', resistencias: 'Res.Esp, Res.Mt, resistencia al crowd control, inmunidades',
    'curación': 'Curar a otros (o curar mejor)', recursos: 'No2 y SP: más, o que vuelvan', movilidad: 'Moverse mejor o distinto',
    turnos: 'La iniciativa y el orden de turnos', 'percepción': 'Ver, notar, encontrar lo escondido', sigilo: 'Que no te noten',
    'en grupo': 'Depende de los aliados o los ayuda', carga: 'Mochila y cinturón', control: 'Frenar, mover o trabar al rival',
    cualquiera: 'Le sirve a cualquiera', criatura: 'Pasivas de criaturas y bestias: Vuela, Zumbido…'};
  const TODAS = new Set(GRUPOS.flatMap(g => g.tags));
  const norm = t => String(t == null ? '' : t).trim().toLowerCase();
  const nuevas = et => (Array.isArray(et) ? et : []).map(norm).filter(t => TODAS.has(t));
  const sinEtiquetar = et => !nuevas(et).length;
  const rotulo = t => ROTULO[norm(t)] || String(t);
  // ¿Pasa los filtros? `filtros`: las etiquetas marcadas (Set o lista); `o.cualquiera` (por defecto true): sumar las de 🌐 Cualquiera.
  function pasa(etiquetas, filtros, o){
    const et = new Set(nuevas(etiquetas)), marcadas = new Set([...(filtros || [])].map(norm)), sumar = !o || o.cualquiera !== false;
    return GRUPOS.every(g => {
      const pedidas = g.tags.filter(t => marcadas.has(t));
      if(!pedidas.length) return true;
      if(g.estricto) return pedidas.some(t => et.has(t));   // 🐾 Criatura: solo las que la llevan
      if(!g.tags.some(t => et.has(t))) return true;   // sin etiquetas de esta familia: cuenta como cualquiera (nunca se esconde)
      if(pedidas.some(t => et.has(t))) return true;
      return !!(g.comodin && sumar && et.has(g.comodin));
    });
  }
  // El texto de las etiquetas de una fila: las de las familias con su rótulo (en el orden de las familias) y después las sueltas de antes.
  function rotular(etiquetas){
    const et = (Array.isArray(etiquetas) ? etiquetas : []).map(norm);
    if(sinEtiquetar(et)) return '🏷 sin etiquetar' + (et.length ? ' · ' + et.join(' · ') : '');
    const orden = GRUPOS.flatMap(g => g.tags).filter(t => et.includes(t)).map(rotulo);
    return [...orden, ...et.filter(t => !TODAS.has(t))].join(' · ');
  }
  // Etiquetas sugeridas para una pasiva propia, por lo que suma (al subirla a la Biblioteca; quien sube las cambia).
  const POR_STAT = {
    ataque: ['pdg', 'dmg', 'crit', 'critpot', 'rng', 'pdgmg', 'dmgesp', 'ojocarancho', 'huelemuerte', 'concentra', 'precisionarc', 'enjambre', 'sedsangre', 'gentileza', 'pdgopor', 'pdgcontra'],
    defensa: ['def', 'eva', 'parry', 'bloqueo', 'tipo1', 'tipo2', 'tipo3', 'tipo4', 'tipo5', 'trinchera', 'rescritmitad', 'rescritcuarto', 'escurridizo', 'armadmg'],
    aguante: ['hpmax'], resistencias: ['resmg', 'resm', 'rescc', 'restoxico', 'resfuego', 'reshielo', 'reselectrico', 'resacido', 'resluz', 'ressiniestro'],
    recursos: ['sp', 'spregen', 'nitros', 'sedbatalla', 'drenaesencia', 'hechizoveloz', 'sangremana', 'ecoarcano'], 'curación': ['curamas', 'curamasarea', 'bendicion', 'aliento', 'desborda'], turnos: ['ini', 'inifijo', 'ritmo'],
    'percepción': ['vision', 'percepcion'], sigilo: ['sigilo', 'pasossilenciosos'], carga: ['crgmax', 'capcinturon'], 'en grupo': ['enjambre', 'ritmo'],
  };
  const MAGICOS = ['pdgmg', 'dmgesp', 'sp', 'spregen'];
  function sugeridas(datos){
    const stats = ((datos && datos.mods) || []).map(m => m && m.stat).filter(Boolean), out = [];
    Object.keys(POR_STAT).forEach(f => { if(stats.some(s => POR_STAT[f].includes(s))) out.push(f); });
    if(datos && Number(datos.regenHp) > 0 && !out.includes('aguante')) out.push('aguante');
    if(stats.some(s => MAGICOS.includes(s))) out.unshift('mágico');
    return out;
  }
  // Las etiquetas con que arranca la subida de una pasiva: las nuevas que ya tenga (una copia de fábrica) o, si no tiene, las sugeridas.
  const paraSubir = datos => { const ya = nuevas(datos && datos.etiquetas); return ya.length ? ya : sugeridas(datos); };
  // El rol de un creep, si se conoce (para abrir «+ Pasiva» con el rol marcado): sus etiquetas, o las de la entrada de la biblioteca de la que
  // salió (bibOrigen). El Híbrido de los esenciales = warrior y tanque. Sin nada que lo diga: [] (no se marca nada).
  const DE_ETIQUETA = {melee: 'warrior', warrior: 'warrior', brutal: 'warrior', tanque: 'tanque', asalto: 'asalto', liviano: 'asalto',
    rango: 'shooter', shooter: 'shooter', 'mágico': 'mago', mago: 'mago', apoyo: 'support', support: 'support', debuffer: 'debuffer'};
  function rolesDeCreep(sc, o){
    if(!sc) return [];
    const id = String((sc.bibOrigen && sc.bibOrigen.id) || '');
    if(/^base-esencial-h\d/i.test(id)) return ['warrior', 'tanque'];
    let et = Array.isArray(sc.etiquetas) ? sc.etiquetas : [];
    if(!et.length && id){
      const base = ((o && o.base) || []).find(b => b && 'base-' + b.poolId === id);
      const sub = ((o && o.subidos) || []).find(e => e && e.id === id);
      et = (base && base.etiquetas) || (sub && sub.etiquetas) || [];
    }
    return [...new Set(et.map(norm).map(t => DE_ETIQUETA[t]).filter(Boolean))];
  }
  // Estado de los filtros de una ventana.
  const inicial = roles => ({filtros: new Set((roles || []).map(norm).filter(t => TODAS.has(t))), cualquiera: true});
  // Las filas de botoncitos (sin estilos de la herramienta: `o.chip` es la clase de cada botón y `o.on` la de uno marcado).
  function filasHtml(st, o){
    const e = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const cl = (o && o.chip) || 'fp-chip', on = (o && o.on) || 'on';
    const chip = t => `<button type="button" class="${cl}${st.filtros.has(t) ? ' ' + on : ''}" data-fp-tag="${e(t)}"${AYUDA[t] ? ` title="${e(AYUDA[t])}"` : ''}>${e(rotulo(t))}</button>`;
    const filas = GRUPOS.map(g => `<div class="fp-fila"><span class="fp-nom">${e(g.nombre)}</span>${g.tags.map(chip).join('')}${g.comodin
      ? `<button type="button" class="${cl} fp-sumar${st.cualquiera ? ' ' + on : ''}" data-fp-cualquiera="1" title="Con un rol marcado, mostrar también las que le sirven a cualquiera">${st.cualquiera ? '☑' : '☐'} sumar las de 🌐 Cualquiera</button>` : ''}</div>`).join('');
    const n = o && o.n !== undefined ? o.n : null, total = o && o.total !== undefined ? o.total : null;
    const cuenta = n === null ? '' : o.orden && st.filtros.size ? `${n} coinciden (van primero) · abajo siguen las demás: ${total} en total` : o.orden ? `${total} en total` : `Mostrando ${n} de ${total}`;
    const pie = `<div class="fp-pie">${cuenta}${hayAlgo(st, o) ? ` · <button type="button" class="${cl}" data-fp-limpiar="1">✕ Limpiar filtros</button>` : ''}</div>`;
    return `<div class="fp-filas">${filas}${pie}</div>`;
  }
  // ¿Hay algo que limpiar? Un botoncito marcado, «sumar las de Cualquiera» destildado o algo escrito en el buscador (`o.hayTexto`).
  const hayAlgo = (st, o) => !!(st.filtros.size || !st.cualquiera || (o && o.hayTexto));
  // Un clic en las filas: true si lo atendió (marca o desmarca, «sumar las de Cualquiera»), 'limpiar' si fue «✕ Limpiar filtros».
  // P358 (dueño, 2026-11-27): «Limpiar» deja todo como al abrir: ningún botoncito marcado (tampoco el rol que venía marcado: es limpiar)
  // y «sumar las de Cualquiera» tildado otra vez. El buscador lo vacía quien lo tiene (la Biblioteca y el asistente, al ver 'limpiar').
  function clic(el, st){
    const b = el && el.closest && el.closest('[data-fp-tag], [data-fp-cualquiera], [data-fp-limpiar]');
    if(!b) return false;
    if(b.dataset.fpTag){ const t = b.dataset.fpTag; if(st.filtros.has(t)) st.filtros.delete(t); else st.filtros.add(t); }
    else if(b.dataset.fpCualquiera) st.cualquiera = !st.cualquiera;
    else { st.filtros.clear(); st.cualquiera = true; return 'limpiar'; }
    return true;
  }
  // El rol de una clase del asistente de personaje nuevo (P315: abre con ese rol marcado). Las clases se llaman como los roles.
  const rolDeClase = claseId => { const t = norm(claseId); return GRUPOS[0].tags.includes(t) && t !== 'cualquiera' ? t : ''; };
  function css(){
    if(typeof document === 'undefined' || document.getElementById('fp-css')) return;
    const s = document.createElement('style'); s.id = 'fp-css';
    s.textContent = `.fp-filas{display:flex;flex-direction:column;gap:5px;width:100%}
.fp-fila{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.fp-nom{font-size:12px;font-weight:700;min-width:84px;opacity:.85}
.fp-sumar{margin-left:6px;font-style:italic}
.fp-pie{font-size:12px;opacity:.85;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.fp-filas .ap-chip.on{border-style:solid;border-color:var(--pap-laton,#c98545);color:var(--pap-laton,#c98545);background:rgba(201,133,69,.15);font-weight:700}`;
    document.head.appendChild(s);
  }
  // El filtro para la ventana de la Biblioteca (`opts.filtro` de Biblioteca.abrir): `roles` = los que vienen marcados.
  /* 🔽 Ordenar en lugar de esconder (dueño, 2026-11-30: «que se muestren primero las que uno seleccione, pero si seguís scrolleando que estén las
     47 siempre»): 0 = coincide con lo marcado; 1 = solo por 🌐 Cualquiera (si «sumar» está tildado); 2 = el resto. Sin nada marcado, todas 0. */
  function nivel(etiquetas, st){
    if(!st.filtros.size) return 0;
    if(pasa(etiquetas, st.filtros, {cualquiera: false})) return 0;
    return st.cualquiera && pasa(etiquetas, st.filtros, {cualquiera: true}) ? 1 : 2;
  }
  // 🔎 Lo que suma una pasiva, en palabras para el buscador: el id, el nombre corto y el largo de cada stat («pdg PdG Probabilidad de golpe»).
  function statsTexto(datos){
    const d = datos || {}, mods = [...(Array.isArray(d.mods) ? d.mods : []), ...(Array.isArray(d.efectoMods) ? d.efectoMods : [])].filter(m => m && m.stat);
    const FC = typeof FichaCalculo !== 'undefined' ? FichaCalculo : null;
    return mods.map(m => [m.stat, FC && FC.STAT_LABEL ? FC.STAT_LABEL[m.stat] : '', FC && FC.STAT_FULL ? FC.STAT_FULL[m.stat] : ''].join(' ')).join(' ');
  }
  function paraBiblioteca(roles){
    return {inicial: () => inicial(roles), pasa: (e, st) => pasa(e.etiquetas, st.filtros, st), clic, rotular: e => rotular(e.etiquetas),
      nivel: (e, st) => nivel(e.etiquetas, st),
      html: (st, o) => { css(); return filasHtml(st, {chip: 'bib-chip', on: 'on', n: o.n, total: o.total, hayTexto: o.hayTexto, orden: o.orden}); },
      grupos: () => grupos(), rotulos: ROTULO};   // (el «✎ Etiquetas» del dueño usa los mismos botoncitos que «⬆ Subir», P316)
  }
  // Lo que «Subir a la biblioteca» necesita para etiquetar con los mismos botoncitos (Biblioteca.guardar).
  function grupos(){ return GRUPOS.map(g => ({nombre: g.nombre, tags: [...g.tags]})); }
  return {GRUPOS, ROTULO, AYUDA, TODAS, nuevas, sinEtiquetar, rotulo, rotular, pasa, nivel, statsTexto, sugeridas, paraSubir, rolesDeCreep, rolDeClase, inicial, filasHtml, clic, hayAlgo, css,
    paraBiblioteca, grupos};
})();

/* 🔥 Afinidad elemental (pasiva del Mago, 2026-12-21, P485): la que se configura con un elemento (`configura: 'elemento'`). Al sumarla se elige y queda
   `elemento` y `masDanoElem: {el, n: 1}` (el mismo +N al daño de un elemento de los anillos: CreepCalculo.masDanoElem, FichaResumen → masDanoElem).
   La rebaja de la Carga Elemental: `cargaRebaja(pasivas, el)` (lo cobra FichaAcciones). */
const AfinidadElemental = (() => {
  const es = d => !!d && d.configura === 'elemento';
  const nombreEl = el => { const k = typeof Combatiente !== 'undefined' && Combatiente.CARGAS ? Combatiente.CARGAS[el] : null; return k ? `${k.icono} ${k.nombre}` : String(el || ''); };
  async function pedir(titulo, actual){
    const C = typeof Combatiente !== 'undefined' ? Combatiente.CARGAS : null;
    if(!C || typeof Confirmar === 'undefined') return null;
    const el = await Confirmar.elegir('¿Con qué elemento tenés afinidad? +1 al daño de ese elemento y su Carga Elemental te cuesta 1 SP menos.', {titulo: titulo || 'Afinidad elemental', icono: '🔥',
      opciones: Object.entries(C).map(([k, x]) => ({valor: k, texto: `${x.icono} ${x.nombre}${k === actual ? ' (la que tenés)' : ''}`})), no: 'Cancelar'});
    return el && C[el] ? el : null;
  }
  const con = (datos, el) => ({...datos, elemento: el, masDanoElem: {el, n: 1}});
  const falta = p => es(p) && !(p.masDanoElem && p.masDanoElem.el);
  const cargaRebaja = (pasivas, el) => (Array.isArray(pasivas) ? pasivas : []).filter(p => es(p) && p.masDanoElem && p.masDanoElem.el === el)
    .reduce((a, p) => a + Math.max(1, Math.floor(Number(p.compras)) || 1), 0);
  return {es, pedir, con, falta, cargaRebaja, nombreEl};
})();
if(typeof window !== 'undefined') window.AfinidadElemental = AfinidadElemental;

/* 🧪 Las pasivas Débil / Resistente / Inmune a un elemento (dueño, 2026-12-22). `pedir(datos, {titulo, els, racial})`: el menú «¿A qué elemento?» con
   casillas y, si `racial` no es undefined (un personaje), «Es racial (no gasta Job)» → {els, racial} o null. `con(datos, els)`: la pasiva ya armada
   («Débil al ácido»): el nombre, lo que hace, el estado que mantiene puesto y el costo (el de fábrica por cada elemento). */
const PasivaElemental = (() => {
  const es = d => !!d && d.configura === 'elementos' && !!d.elemTipo;
  const falta = d => es(d) && !(Array.isArray(d.elementos) && d.elementos.length);
  const costoUno = d => { const b = PASIVAS_BASE.find(p => p.poolId === d.poolId); return Math.max(0, Number(b ? b.jobCosto : d.jobCosto) || 0); };
  function con(datos, els){
    const e = Combatiente.estadoElemental(datos.elemTipo, els);
    return e ? {...datos, nombre: e.nombre, estado: e.nombre, detalle: e.detalle, elementos: e.elementos, jobCosto: costoUno(datos) * e.elementos.length} : datos;
  }
  function pedir(datos, o){
    o = o || {};
    const uno = costoUno(datos), conJob = o.racial !== undefined;
    return EstadoPreguntas.preguntar({titulo: o.titulo || 'Pasiva', nombre: datos.elemTipo ? Combatiente.NIVELES_ELEM[datos.elemTipo].nombre : datos.nombre,
      detalle: (PASIVAS_BASE.find(p => p.poolId === datos.poolId) || datos).detalle}, [{clave: 'els', tipo: 'elementos', etiqueta: 'Elemento', texto: '¿A qué elemento? (podés marcar más de uno)', inicial: o.els || [],
      ...(conJob && uno ? {casilla: {clave: 'racial', texto: '🧬 Es racial (no gasta Job)', inicial: !!o.racial}} : {}),
      ...(conJob ? {alPie: c => !uno || c.racial ? 'No gasta Job.' : `Cuesta ${uno} de Job por elemento${c.els.length ? `: ${uno * c.els.length} en total` : ''}.`} : {})}],
      r => ({els: r.els, racial: !!('racial' in r ? r.racial : o.racial)}));
  }
  return {es, falta, con, pedir};
})();
if(typeof window !== 'undefined') window.PasivaElemental = PasivaElemental;

// Una pasiva del catálogo (o de la biblioteca) lista para un creep o una invocación (2026-10-16: la usan GM Tools y la ficha): lo que suma,
// la vida por turno, el estado que da y las compras (sin Job). `id`: el id nuevo.
function pasivaParaCombatiente(datos, id){
  const clave = datos.poolId || String(datos.nombre || '').toLowerCase();
  return {id, poolId: clave, nombre: datos.nombre, detalle: datos.detalle || '', mods: (datos.mods || []).map(m => ({...m})),
    regenHp: Number(datos.regenHp) || 0, ...(String(datos.estado || '').trim() ? {estado: String(datos.estado).trim()} : {}),
    ...(datos.explota && typeof datos.explota === 'object' ? {explota: JSON.parse(JSON.stringify(datos.explota))} : {}),
    ...(datos.elemTipo ? {elemTipo: datos.elemTipo, elementos: [...(datos.elementos || [])]} : {}), ...(datos.unaCompra ? {unaCompra: true} : {}),   // 🧪 (2026-12-22)
    ...(datos.configura ? {configura: datos.configura} : {}), ...(datos.masDanoElem && datos.masDanoElem.el ? {masDanoElem: {...datos.masDanoElem}, elemento: datos.masDanoElem.el} : {}), compras: 1};   // 💥 su configuración (2026-12-17)
}

/* 🧹 Las descripciones cortas (2026-12-01, estilo aprobado por el dueño: una o dos oraciones y el resto en «📋 Detalle», `reglas`). `antes`: cómo
   empezaba la descripción vieja, para poner al día las copias que ya tienen guardadas los personajes, las invocaciones y los creeps sin tocar las que se
   cambiaron a mano (Combatiente.pasivasAlDia); `v`: la versión del texto (si se corrige otra vez, se sube y se suma el comienzo anterior a `antes`). */
const PASIVAS_SINTESIS = {"devolver-gentileza": {"antes": "Si ganás el Parry y el Bloqueo", "v": 1}, "vuela": {"antes": "Vuela bajo: nunca toca el piso", "v": 1}, "percepcion-aumentada": {"antes": "Tus tiradas de percepción usan", "v": 1}, "perforante": {"antes": "Perfora 2: en cada golpe, 2 pu", "v": 1}, "ojo-de-carancho": {"antes": "+1 a la Probabilidad de Golpe ", "v": 1}, "sed-de-batalla": {"antes": "Cuando un rival cae por tu gol", "v": 1}, "manos-de-curandero": {"antes": "Cada cura que das cura más: +5", "v": 1}, "maestria-armas-punzantes": {"antes": "Con un arma punzante cuerpo a ", "v": 1}, "maestria-armas-cortantes": {"antes": "Con un arma cortante de mano (", "v": 1}};
if(typeof window !== 'undefined') window.PASIVAS_SINTESIS = PASIVAS_SINTESIS;
