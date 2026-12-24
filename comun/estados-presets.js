/* =========================================================
   PRESETS DE ESTADOS ALTERADOS (compartido: ficha, gm-tools, mapa, auditoría de skills)
   La lista ÚNICA de estados estándar del juego (Veneno, Sangrado, Stun, Vida extra…). Antes vivía copiada tres
   veces —`EFECTOS_PRESET` en ficha.html, `ESTADOS_PRESET_GM` en gm-tools.html y `DEBUFFS`/`BUFFS` en
   estados-aplicar.js— y las copias se habían ido separando (Sangrado, Afortunado, textos viejos de Inmovilizado y
   Rengo, Barrera que faltaba en gm-tools). Se juntaron el 2026-09-29 (paso 0d de `docs/plan-subida-unificada.md`).
   Para cambiar un preset o sumar uno nuevo, se toca SOLO acá.

   Forma: la de un creep (`hpTurno`, `stacksTurno`). Cada herramienta la pide adaptada a lo suyo:
   - `estadosPresetFicha()`  → ficha.html (`hpturno`, `stacksturno`; Armadura rota lleva su −1 Defensa como mod,
     que es como la ficha la cuenta: mods × stacks).
   - `estadosPresetCreep()`  → gm-tools.html y `EstadosAplicar` (con `stacks: 1, hpTurno: 0` por defecto; Armadura
     rota sin mod, porque los creeps la cuentan aparte, por acumulación).
   Los textos van en tercera persona para que sirvan igual a un personaje que a un creep.
   Las cantidades son el punto de partida: al activar un preset, `estado-preguntas.js` pregunta HP, escudo, stacks,
   bonos y turnos, así que acá lo que importa es QUÉ hace cada estado (sus marcas), no tanto sus números.
   ========================================================= */
const ESTADOS_PRESET = [
  {nombre:'Veneno', polaridad:'debuff', stacks:4, turnos:4, hpTurno:-1, stacksTurno:-1, esVeneno:true,
    detalle:'Pierde HP por stack cada turno. Se agota junto con los stacks.'},
  {nombre:'Regeneración', polaridad:'buff', stacks:1, turnos:3, hpTurno:5, stacksTurno:0,
    detalle:'Cura HP cada turno.'},
  {nombre:'Pajaritos', polaridad:'debuff', turnos:3, mitadPdgEva:true, esCC:true,
    detalle:'PdG, PdG.Esp y Evasión a la mitad (redondeado hacia abajo) mientras dure.'},
  // PLACEHOLDER (Iteración 2): Exhausto, Stun, Hypeado, Inmovilizado y Rengo
  // pasaron de Acciones/Movimiento a Nitros 1 a 1, sin recalibrar. Cansado ya
  // se recalibró (2026-09-21, P28): pierde un tercio de sus No2 máximos.
  {nombre:'Cansado', polaridad:'debuff', turnos:3, cansado:true,
    detalle:'Sus No2 máximos quedan en 2/3 (redondeado hacia abajo). Ej.: con 9 de máximo, pierde 3 y le quedan 6.'},
  {nombre:'Exhausto', polaridad:'debuff', turnos:3, exhausto:true, esCC:true,
    detalle:'Sus No2 máximos quedan en un tercio (redondeado hacia abajo). Ej.: con 9 de máximo, le quedan 3.'},
  // Stun (dueño, 2026-10-06): «el Stun es no poder hacer nada; y si te atacan, tu Evasión es 1. Punto.» No le toca los No2.
  {nombre:'Stun', polaridad:'debuff', turnos:2, stun:true, esCC:true,
    detalle:'No puede hacer nada mientras dura: ni atacar, ni moverse, ni usar habilidades o consumibles, ni hacer Parry. Si lo atacan, su Evasión es 1 (sin tirar). No le toca los No2. ⚙ Automatizado: la Evasión sale 1 sola; en el mapa, cualquier acción avisa que está stuneado (y la mesa puede dejarla pasar).'},
  // 💤 Sueño (dueño, 2026-11-01: «es un stun que igual se termina con daño y también puede haber algunas situaciones específicas que lo despierten»):
  // `stun` (todo lo del Stun) + `sueno`. Lo despierta el daño que le saca vida (el mapa, js/10 y js/87) o un aliado pegado que lo sacude (1 No2, js/87).
  {nombre:'Sueño', polaridad:'debuff', turnos:2, stun:true, sueno:true, esCC:true,
    detalle:'Dormido: como el Stun, no puede hacer nada mientras dura (ni atacar, ni moverse, ni usar habilidades o consumibles, ni hacer Parry) y si lo atacan su Evasión es 1 (sin tirar). Se despierta si recibe daño (cualquier golpe que le saque vida) o si un aliado pegado lo sacude (💤 en su token, 1 No2). Es un control mental: se resiste con la Resistencia mental (Res.Mt), no con la Res.CC; lo frenan la Inmunidad mental y la Inmunidad a CC, y lo cura el Té de tilo. ⚙ Automatizado en el mapa. ✋ A mano: el veneno o el sangrado del Mantenimiento no lo despiertan solos.'},
  {nombre:'Hypeado', polaridad:'buff', turnos:3, hypeado:true,
    detalle:'Sus No2 máximos suben un tercio del natural (redondeado hacia arriba). Ej.: con 9 de máximo, gana 3 y llega a 12; con 7, gana 3 y llega a 10.'},
  {nombre:'Armadura rota', polaridad:'debuff', stacks:1, turnos:0, permanente:true, armaduraRota:true,
    detalle:'−1 Defensa por cada acumulación (×N). Permanente y acumulable: cada rotura suma una. En un personaje no queda como estado: cae en una pieza de armadura equipada al azar (esa pieza pierde 1 de Defensa y 1 de durabilidad) y se arregla reparando la pieza. Los ± del chip ajustan cuántas hay.'},
  {nombre:'Veneno severo', polaridad:'debuff', stacks:1, turnos:0, hpTurno:-1, stacksTurno:1, permanente:true, esVeneno:true,
    detalle:'Hace daño apenas se lo ponen y al empezar cada uno de sus turnos. Al terminar cada turno aumenta 1 el daño para el siguiente.'},
  // Sangrado (2026-09-22): N de daño = N stacks de 1 HP, así cada reaplicación suma +1 al daño por turno.
  {nombre:'Sangrado', polaridad:'debuff', stacks:2, turnos:0, hpTurno:-1, stacksTurno:0, permanente:true, esSangrado:true,
    detalle:'Pierde HP por turno. Si se lo vuelven a aplicar mientras ya lo tiene, no se duplica: suma +1 al daño por turno.'},
  // Quemadura (2026-10-04, dueño: «como un Sangrado que se resiste con resistencia a fuego»): 2 de daño por turno, 3 turnos; si lo vuelven a
  // quemar, solo vuelven a contar los turnos (no sube, para que no sea igual al Sangrado). La Res. fuego le resta a cada turno.
  {nombre:'Quemadura', polaridad:'debuff', stacks:2, turnos:3, hpTurno:-1, stacksTurno:0, esQuemadura:true,
    detalle:'Arde: pierde 2 HP por turno, 3 turnos. Si lo vuelven a quemar, vuelven a contar los turnos (no se suma). ⚙ Automatizado: su Res. fuego le resta a cada turno.'},
  // Confusión (2026-10-04, dueño): afecta a quién elige como objetivo de una acción hostil; las defensas no. ⚙ La tira el mapa (js/20).
  {nombre:'Confusión', polaridad:'debuff', turnos:2, confusion:true, esCC:true,
    detalle:'Confundido: antes de su primera acción de cada turno (moverse incluido) tira 1d4 — 1 el GM decide qué hace, 2 pierde el turno, 3 objetivo al azar entre los que ve (toda acción hostil del turno va contra él), 4 actúa normal. El resultado vale para todo el turno. Las defensas no se tocan. ⚙ Automatizado en el mapa: la tirada aparece sola.'},
  {nombre:'Lisiado', polaridad:'debuff', turnos:3, lisiado:true, esCC:true,
    detalle:'PdG y Parry a la mitad (redondeado hacia abajo) mientras dure.'},
  {nombre:'Inmovilizado', polaridad:'debuff', turnos:1, inmovilizado:true, esCC:true,
    detalle:'No se puede mover mientras dure (los Nitros siguen sirviendo para lo demás). ⚠ Regla provisoria.'},
  // 🦷 Mordisco feroz (2026-10-21, dueño): el mordido no se mueve; al empezar su turno tira para soltarse (gratis) y, si no se suelta, el mordisco le
  // vuelve a hacer daño. Lo suelta la bestia al empezar su siguiente turno. La bestia queda «Mordiendo» (tampoco se mueve). ⚙ El mapa: js/54.
  {nombre:'Mordido', polaridad:'debuff', turnos:0, permanente:true, inmovilizado:true, esCC:true,
    detalle:'Agarrado de los dientes: no se puede mover. Al empezar su turno tira para soltarse, gratis; si no se suelta, el mordisco le vuelve a hacer daño. Lo suelta la bestia al empezar su siguiente turno. ⚙ Automatizado en el mapa.'},
  // 👁 Vigilancia (2026-10-21, dueño; creeps y Shooter): hasta que empiece su próximo turno, el primer rival que se mueva dentro del alcance de su arma, a la
  // vista y con línea de tiro, recibe un disparo (el mapa lo frena, como al ataque de oportunidad: vtt-hexgrid/js/58). Un solo disparo.
  // ⏳ `hasta` (2026-11-20, dueño: «en Vigilancia y Aguante estaría bien que en lugar de infinito dijera se van al empezar tu próximo turno»): solo lo que
  // se muestra en vez de «∞ / no vence» (Combatiente.hastaTxt → «hasta que empiece su próximo turno»); no cambia cuándo se va.
  {nombre:'Vigilancia', polaridad:'buff', turnos:0, permanente:true, hasta:'que empiece su próximo turno', alEmpezarTurno:true, vigilancia:true,
    detalle:'En vigilancia: hasta que empiece su próximo turno, puede dispararle al primer rival que se mueva a la vista y al alcance de su arma, con +2 a la Probabilidad de Golpe (el movimiento se frena ahí). Quien ya estaba adentro, solo si se mueve. Al disparar se termina (con el nivel 2 del Shooter, al segundo disparo, a otro rival). ⚙ Automatizado en el mapa.'},
  // 🛡 Aguante (2026-10-21, dueño, los creeps de choque pesado): +2 Defensa y +2 Defensa especial hasta que empiece su próximo turno; cuenta los golpes
  // que le pegan (`golpes`) y su próximo ataque suma +1 dado del Tipo de su arma por cada uno (vtt-hexgrid/js/56).
  {nombre:'Aguante', polaridad:'buff', turnos:0, permanente:true, hasta:'que empiece su próximo turno', alEmpezarTurno:true, aguante:true, mods:[{stat:'def', val:2}, {stat:'armadmg', val:2}],
    detalle:'En modo aguante: +2 a la Defensa y +2 a la Defensa especial hasta que empiece su próximo turno. Cuenta cada golpe que le pega: en su próximo turno, su primer ataque suma +1 dado del Tipo de su arma por cada uno, hasta su nivel + 1 dados (1 SP por dado; en modo cooldown, +1 turno de cooldown por dado). Si no ataca en ese turno, lo pierde. ⚙ Automatizado en el mapa.'},
  // 🤼 El agarre de las bestias (2026-10-21, dueño: «skills de agarre con y sin daño por parte de bestias»): como el Mordido, sin morder.
  {nombre:'Agarrado', polaridad:'debuff', turnos:0, permanente:true, inmovilizado:true, esCC:true,
    detalle:'Agarrado: no se puede mover. Al empezar su turno tira para soltarse, gratis (si el agarre aprieta, cuando no se suelta le vuelve a hacer daño). Lo suelta al empezar el siguiente turno de quien lo agarró. ⚙ Automatizado en el mapa.'},
  {nombre:'Agarrando', polaridad:'otro', turnos:0, permanente:true, inmovilizado:true,
    detalle:'Tiene a alguien agarrado: no se mueve. Lo suelta al empezar su próximo turno, o antes si el otro se zafa. ⚙ Automatizado en el mapa.'},
  {nombre:'Mordiendo', polaridad:'otro', turnos:0, permanente:true, inmovilizado:true,
    detalle:'Tiene a alguien agarrado de los dientes: no se mueve. Lo suelta al empezar su próximo turno, o antes si el otro se zafa. ⚙ Automatizado en el mapa.'},
  {nombre:'Rengo', polaridad:'debuff', turnos:3, rengo:true, esCC:true,
    detalle:'Moverse cuesta 2 Nitros por casillero mientras dure.'},
  // Lento (2026-10-04, dueño, con las mecánicas de los pies): el primer casillero que se mueve en cada turno cuesta el doble. Lo acorta Recuperarse rápido.
  {nombre:'Lento', polaridad:'debuff', turnos:2, lento:true, esCC:true,
    detalle:'Lento: el primer casillero que se mueve en cada turno cuesta el doble de No2 mientras dure.'},
  // Miedo (2026-10-18, dueño, con la Calavera con vela; reglas nuevas del dueño, 2026-11-01): lleva `miedoDe` = el token que lo asustó (y
  // `miedoDeNombre`). Cada paso que termina a 3 o menos de él sin alejarse cuesta el doble de No2 (el mapa, js/04 y js/52) y lo que haga contra él va
  // con −2 a la PdG (o PdG.Esp) y −2 al daño, común o especial (el duelo, `ataque.miedo`). Dura hasta que empieza su próximo turno.
  {nombre:'Miedo', polaridad:'debuff', turnos:1, esCC:true, miedo:true, alEmpezarTurno:true,
    detalle:'Asustado: cada casillero que mueve y que termina a 3 o menos de quien lo asustó, sin alejarse de él, le cuesta el doble de No2 (alejarse cuesta lo normal), y todo lo que hace contra él (un ataque, una habilidad, una varita) va con −2 a la probabilidad de golpe y −2 al daño, común o especial. Dura hasta que empieza su próximo turno. Es un control mental: se resiste con la Resistencia mental (Res.Mt), no con la Res.CC; lo frenan la Inmunidad mental y la Inmunidad a CC, y lo cura el Té de tilo. ⚙ Automatizado en el mapa. ✋ A mano: el −2 en un área o una onda que lo incluye, y el Miedo que no viene de nadie (una trampa).'},
  // 😱 Pánico (dueño, 2026-11-01: «vamos a definir miedo y pánico»): el Miedo contra TODOS sus rivales a la vista (`panico`; el mapa, js/52).
  {nombre:'Pánico', polaridad:'debuff', turnos:1, esCC:true, panico:true, alEmpezarTurno:true,
    detalle:'Aterrado de todos: como el Miedo, pero contra todos sus rivales. Cada casillero que mueve y que termina a 3 o menos de un rival a la vista, sin alejarse de ese rival, le cuesta el doble de No2, y todo lo que hace contra cualquier rival va con −2 a la probabilidad de golpe y −2 al daño, común o especial. Dura hasta que empieza su próximo turno. Es un control mental: se resiste con la Resistencia mental (Res.Mt), no con la Res.CC; lo frenan la Inmunidad mental y la Inmunidad a CC, y lo cura el Té de tilo. ⚙ Automatizado en el mapa. ✋ A mano: el −2 en un área o una onda.'},
  // 🌺 Malviaje de floripondio (dueño, 2026-11-01: «como un pánico pero contra todos, aliados y rivales; como un veneno severo [respecto del veneno], el
  // más terrible de todos»): el Pánico contra TODOS los que ve, aliados incluidos (`floripondio`; el mapa, js/52). Dura 2 turnos (decisión de Claude).
  {nombre:'Malviaje de floripondio', polaridad:'debuff', turnos:2, esCC:true, floripondio:true,
    detalle:'Malviajando: ve a todos como enemigos, aliados y rivales por igual, y les tiene terror a todos. Como el Pánico, pero contra cualquiera que vea, también sus aliados: cada casillero que mueve y que termina a 3 o menos de otro (aliado o rival) a la vista, sin alejarse de ese, le cuesta el doble de No2, y todo lo que hace contra cualquiera va con −2 a la probabilidad de golpe y −2 al daño, común o especial. Al empezar cada turno tira su Res.Mt contra el Ef.Esp de quien se lo puso: si gana, ese turno juega normal (con el −2); si pierde, 1d6: 1–3 escapa (usa su movimiento para alejarse de todos), 4–6 ataca al más cercano, aliado o rival (eso lo hace quien juega, a mano). Dura 2 turnos. Es un control mental: se resiste con la Resistencia mental (Res.Mt), no con la Res.CC; lo frenan la Inmunidad mental y la Inmunidad a CC, y lo cura el Té de tilo. ⚙ Automatizado en el mapa. ✋ A mano: el −2 en un área o una onda.'},
  {nombre:'Provocado', polaridad:'debuff', turnos:2, esCC:true,
    detalle:'Provocado (Taunt): ira dirigida. Mientras dure, su turno es para ir contra quien lo provocó: atacarlo o usar contra él una habilidad hostil (si no llega, acercarse). No se cura, no se protege ni hace otra cosa en lugar de eso (✋ a mano: lo respeta el jugador o el GM). Es un control (lo reducen la resistencia a CC y la Inmunidad a CC).'},
  {nombre:'Escarcha', polaridad:'debuff', turnos:2, stacks:1, esEscarcha:true, mods:[{stat:'nitros', val:-1}],
    detalle:'Escarcha (acumulable): se le congela el impulso, −1 a sus No2 máximos por cada stack mientras dure. Cada nueva aplicación suma sus stacks (×2, ×3…) y renueva la duración. Los stacks y la duración los elige quien la coloca, y se cambian después con el − / + del estado. Fuego y hielo se cancelan entre sí (a mano).'},
  // 1 turno (dueño, 2026-10-08; antes 2).
  {nombre:'Parálisis', polaridad:'debuff', turnos:1, paralisis:true, esCC:true,
    detalle:'Parálisis: PdG, Parry y Evasión a la mitad (redondeado hacia abajo) mientras dure, y recarga 1 No2 menos. Mezcla de Lisiado y Pajaritos, más suave que un Stun; cada stat se parte una sola vez (no se suma a Lisiado ni a Pajaritos sobre el mismo stat).'},
  {nombre:'Crítico frecuente', polaridad:'buff', turnos:2, mods:[{stat:'crit', val:1}],
    detalle:'Crítico frecuente +1: el rango del crítico baja 1 punto (un arma Tipo 4 hace crítico con diferencia 3; mínimo 2), y también la diferencia para el doble crítico. Editá el valor para darle más puntos. La duración la elige quien lo da.'},
  {nombre:'Crítico potente', polaridad:'buff', turnos:2, mods:[{stat:'critpot', val:2}],
    detalle:'Crítico potente +2: los umbrales del d20 bajan (doble daño desde 5, triple y cuádruple más lento: 1 de cada 2 y 1 de cada 3 puntos). Editá el valor para darle más puntos. La duración la elige quien lo da.'},
  // Silencio (2026-10-04, dueño: la Runa de silencio automatizada): no puede usar habilidades que cuestan SP. Se avisa al ejecutarla y se deja seguir.
  {nombre:'Silencio', polaridad:'debuff', turnos:1, silencio:true, esCC:true,
    detalle:'Silenciado: no puede usar habilidades que cuestan SP mientras dure. ⚙ Automatizado: al ejecutar una habilidad con costo en SP, avisa (y deja seguir si la mesa lo decide).'},
  // Expuesto (dueño, 2026-10-10: Degollar del Asalto): hasta que empieza su próximo turno (`alEmpezarTurno`; sin orden de turnos, hasta el ⟳).
  // Debilitado (2026-10-11, dueño: Maldición debilitante del Debuffer): −1 a todas las tiradas que salen de un stat derivado (ataque, defensas,
  // daño, resistencias, Percepción, Sigilo, Iniciativa) por 2 turnos. `apila` (Combatiente.agregarEstado): otra vez = un stack más (−1 más) y vuelve
  // a durar 2 turnos. Los mods se multiplican por los stacks en personajes, creeps e invocaciones.
  {nombre:'Debilitado', polaridad:'debuff', turnos:2, stacks:1, apila:true, mods:[{stat:'pdg', val:-1}, {stat:'pdgmg', val:-1}, {stat:'eva', val:-1}, {stat:'parry', val:-1}, {stat:'bloqueo', val:-1}, {stat:'dmg', val:-1}, {stat:'dmgesp', val:-1}, {stat:'resmg', val:-1}, {stat:'resm', val:-1}, {stat:'rescc', val:-1}, {stat:'percepcion', val:-1}, {stat:'sigilo', val:-1}, {stat:'ini', val:-1}],
    detalle:'−1 a todas sus tiradas por cada stack (ataque, defensas, daño, resistencias, Percepción, Sigilo, Iniciativa) durante 2 turnos. Si se lo vuelven a poner, −1 más y vuelve a durar 2 turnos. ⚙ Automatizado. ✋ A mano: una tirada de un atributo pelado (Fuerza, Constitución…) no lo resta sola.'},
  // Bendecido (2026-10-11, dueño: Blessing del Support): el espejo de Debilitado, +1 a las mismas tiradas por 2 turnos. No se apila: otra vez
  // renueva los 2 turnos.
  // Extenuado (2026-10-12, dueño: Maldición extenuante del Debuffer): +1 No2 por stack a todo lo que cuesta No2, y moverse cuesta 1 No2 más
  // cada 2 casillas por stack. 1 turno; se apila (`apila`) y vuelve a durar 1 turno. Lo suman Combatiente.conExtenuado y el mapa (costoPasos).
  // Acelerado (2026-10-12, dueño: Shooter): −1 No2 por stack al próximo disparo de este turno (solo armas a distancia); se apila; se va al
  // terminar el turno (`alTerminarTurno`) o lo gasta ese disparo (Combatiente.acelerado / gastarAcelerado, en FichaCombate).
  // Endurecido (2026-10-12, dueño: Endurecimiento del Support): una armadura temporal — +3 Defensa, +3 Defensa especial y +1 a la resistencia a
  // crítico contra los cinco Tipos. 2 turnos; otra vez renueva (no se apila).
  {nombre:'Endurecido', polaridad:'buff', turnos:2, mods:[{stat:'def', val:3}, {stat:'armadmg', val:3}, {stat:'tipo1', val:1}, {stat:'tipo2', val:1}, {stat:'tipo3', val:1}, {stat:'tipo4', val:1}, {stat:'tipo5', val:1}],
    detalle:'Una armadura temporal: +3 de Defensa, +3 de Defensa especial y +1 a la resistencia a crítico contra todos los Tipos (4 a 12). Dura 2 turnos; otra vez vuelve a durar 2 turnos (no se suma). ⚙ Automatizado.'},
  // 🔥 Sacadito (Warrior, dueño, 2026-12-12, P464): una bolsa de 10 No2 solo para atacar con la misma arma este turno (Combatiente.sacaditoCubre).
  {nombre:'Sacadito', polaridad:'buff', turnos:1, sacadito:10, alTerminarTurno:true,
    detalle:'Tiene 10 No2 de más para atacar con la misma arma este turno (la primera con la que ataque); lo que sobre se pierde al terminarlo. ⚙ Automatizado.'},
  {nombre:'Acelerado', polaridad:'buff', turnos:1, stacks:1, apila:true, acelera:true, alTerminarTurno:true,
    detalle:'Su próximo ataque con un arma a distancia de este turno cuesta 1 No2 menos por stack (mínimo 0). Lo gasta ese disparo; si termina el turno sin disparar, se pierde. ⚙ Automatizado.'},
  {nombre:'Extenuado', polaridad:'debuff', turnos:1, stacks:1, apila:true, extenuante:true,
    detalle:'+1 No2 por stack a todo lo que cuesta No2 (atacar, habilidades, Parry, consumir, equipar, levantarse, el sigilo…) y, al moverse, además de lo que le cuesta siempre, 1 No2 más cada 2 casillas (la 2.ª, la 4.ª…) por stack. Dura 1 turno; otra vez es +1 más y vuelve a durar 1 turno. ⚙ Automatizado.'},
  // Atormentado (2026-10-12, dueño: Maldición tormentosa del Debuffer): cada acción que cuesta No2 le saca vida (lo que costó − 1, +1 por stack de
  // más) y moverse, 1 de vida por stack cada 2 casillas. Directo a la vida. 3 turnos; se apila y vuelve a durar 3. Combatiente.cobroTormenta.
  {nombre:'Atormentado', polaridad:'debuff', turnos:3, stacks:1, apila:true, tormenta:true,
    detalle:'Cada acción que le cuesta No2 le saca vida: lo que costó menos 1 (atacar con 3 No2 = 2; algo de 1 No2, nada), +1 por cada stack de más. Al moverse, pierde 1 de vida por stack cada 2 casillas. Va directo a la vida: lo frenan los escudos, la vida extra e Invulnerable. Dura 3 turnos; otra vez es +1 más y vuelve a durar 3 turnos. ⚙ Automatizado.'},
  // 🔥 Frenesí (dueño, 2026-12-07: Frenesí del Summoner): +3 a las mismas tiradas que Bendecido, al summoner y a todas sus invocaciones, por una
  // ronda: lo saca solo el inicio del próximo turno del summoner (`frenesi`, comun/ficha-mantenimiento.js). Se suma con Bendecido.
  {nombre:'Frenesí', polaridad:'buff', turnos:0, permanente:true, frenesi:true, hasta:'que empiece el próximo turno del summoner', mods:[{stat:'pdg', val:3}, {stat:'pdgmg', val:3}, {stat:'eva', val:3}, {stat:'parry', val:3}, {stat:'bloqueo', val:3}, {stat:'dmg', val:3}, {stat:'dmgesp', val:3}, {stat:'resmg', val:3}, {stat:'resm', val:3}, {stat:'rescc', val:3}, {stat:'percepcion', val:3}, {stat:'sigilo', val:3}, {stat:'ini', val:3}],
    detalle:'+3 a todas sus tiradas (ataque, defensas, daño, resistencias, Percepción, Sigilo, Iniciativa) hasta que empiece el próximo turno del summoner. ⚙ Automatizado. ✋ A mano: una tirada de un atributo pelado (Fuerza, Constitución…) no lo suma sola.'},
  {nombre:'Bendecido', polaridad:'buff', turnos:2, mods:[{stat:'pdg', val:1}, {stat:'pdgmg', val:1}, {stat:'eva', val:1}, {stat:'parry', val:1}, {stat:'bloqueo', val:1}, {stat:'dmg', val:1}, {stat:'dmgesp', val:1}, {stat:'resmg', val:1}, {stat:'resm', val:1}, {stat:'rescc', val:1}, {stat:'percepcion', val:1}, {stat:'sigilo', val:1}, {stat:'ini', val:1}],
    detalle:'+1 a todas sus tiradas (ataque, defensas, daño, resistencias, Percepción, Sigilo, Iniciativa) durante 2 turnos. Otra vez no se suma: vuelve a durar 2 turnos. ⚙ Automatizado. ✋ A mano: una tirada de un atributo pelado (Fuerza, Constitución…) no lo suma sola.'},
  // 💪 Empower (Support; dueño, 2026-10-22: «se debe poder elegir antes de una tirada. Se aprieta y la siguiente tirada le suma el valor del
  // empower… es sólo para la siguiente tirada después de activarlo»): +3 por stack a la próxima tirada y nada más. `unaTirada`: lo gasta esa
  // tirada (FichaAcciones.tirarValorStat y el daño; las que tira el mapa, js/37 mesaTrasPublicar). Otro Empower antes de tirar = un stack más (+6).
  {nombre:'Empower', polaridad:'buff', turnos:0, permanente:true, stacks:1, apila:true, unaTirada:true, mods:[{stat:'pdg', val:3}, {stat:'pdgmg', val:3}, {stat:'eva', val:3}, {stat:'parry', val:3}, {stat:'bloqueo', val:3}, {stat:'dmg', val:3}, {stat:'dmgesp', val:3}, {stat:'resmg', val:3}, {stat:'resm', val:3}, {stat:'rescc', val:3}, {stat:'percepcion', val:3}, {stat:'sigilo', val:3}, {stat:'ini', val:3}],
    detalle:'+3 a su próxima tirada (ataque, defensa, daño, Fuerza del golpe, resistencias, Percepción, Sigilo, Iniciativa…), +3 más por cada Empower que se sume antes de tirar. Esa tirada lo gasta. ⚙ Automatizado. ✋ A mano: una tirada que no sale de un stat (un dado fijo de una habilidad) no lo usa ni lo gasta.'},
  // 👣 Paso atrás (la habilidad de creep, 2026-11-07, dueño: «te da más 2 de evasión para tu próxima tirada de evasión, y si esquiva te permite moverte
  // un casillero sin gastar nitros y sin dar ataque de oportunidad»): `unaEvasion` — lo gasta la próxima tirada de Evasión (vtt-hexgrid/js/107); si esa
  // tirada gana, aparece el aviso «¿Querés dar un paso?».
  {nombre:'Paso atrás', polaridad:'buff', turnos:0, permanente:true, unaEvasion:true, pasoAtras:true, mods:[{stat:'eva', val:2}],
    detalle:'+2 a su próxima tirada de Evasión; esa tirada lo gasta. Si esquiva con ella, puede moverse 1 casilla sin gastar No2 y sin dar ataques de oportunidad. ⚙ Automatizado: al esquivar aparece el aviso «¿Querés dar un paso?» y la casilla se elige con un clic.'},
  // 🦵 Tendón cortado (el Tajo al tendón, 2026-11-07): mientras sangre, cada casilla que se mueve le saca 1 de vida, directo (lo cobra el mapa al moverse,
  // vtt-hexgrid/js/107). Dura lo que el Sangrado: cuando no le queda ninguno, se va (Combatiente.contarEstados).
  {nombre:'Tendón cortado', polaridad:'debuff', turnos:0, permanente:true, tendonCortado:true,
    detalle:'Mientras sangre, cada casilla que se mueva le cuesta 1 de vida (daño directo: no lo frena la armadura). Se va cuando deja de sangrar. ⚙ Automatizado: el mapa le cobra la vida al moverse.'},
  // Repitiendo (Shooter, 2026-10-13): X disparos encadenados con la misma arma al mismo blanco; el 2.º +1 PdG y +1 dado, el 3.º +2 y +2. Lo cuenta el mapa.
  {nombre:'Repitiendo', polaridad:'buff', turnos:1, stacks:1, repetir:true, alEmpezarTurno:true,
    detalle:'Encadena disparos iguales (misma arma, mismo blanco): el 2.º suma +1 PdG y +1 dado de daño, el 3.º +2 y +2. Cada disparo paga sus No2. Cambiar de arma o de blanco corta la cadena; se termina al empezar su próximo turno. ⚙ Automatizado en el mapa.'},
  // Sprint (Asalto, 2026-10-13): los próximos 3 casilleros que camina están pagos (solo paga los recargos: Rengo, terreno lento). Lo descuenta el mapa.
  {nombre:'Sprint', polaridad:'buff', turnos:1, sprint:3, alEmpezarTurno:true,
    detalle:'Los próximos 3 casilleros que camina en este turno ya están pagos: solo paga lo que sumen Rengo o el terreno lento, y alejarse de un rival le da su ataque de oportunidad. Se termina al empezar su próximo turno. ⚙ Automatizado en el mapa.'},
  // Ojo certero (2026-10-24, dueño: el Support de los creeps): Crítico frecuente +2 y Crítico potente +2 (+4 desde el 2026-11-05, dueño), dos turnos completos de quien lo recibe
  // (`turnosCompletos`: el turno en que se lo dan no cuenta, aunque sea el suyo; Combatiente.terminarTurnoEstados).
  {nombre:'Ojo certero', polaridad:'buff', turnos:2, turnosCompletos:true, mods:[{stat:'crit', val:2}, {stat:'critpot', val:4}],
    detalle:'Le afinan la puntería: Crítico frecuente +2 y Crítico potente +4 durante sus próximos 2 turnos completos (el turno en que se lo dan no cuenta). Si se lo vuelven a dar, no se suma: vuelve a durar 2 turnos. ⚙ Automatizado.'},
  // Levitando (2026-10-25, dueño: el Support, «Levitar»: «que esté flotando todo el tiempo mientras tenga el estado», «+3» —leído como Evasión— y «que el
  // primer casillero de movimiento no le cueste nitros»): `levitar` en 100 como Vuela (nunca toca el piso: ni terreno, ni zonas del suelo, ni trampas;
  // pasa por encima de los tokens: vtt-hexgrid/js/04), Evasión +3 y Pasos gratis +1. Sin `volador`: sí le entran Sentado y Rengo. 2 turnos completos.
  {nombre:'Levitando', polaridad:'buff', turnos:2, turnosCompletos:true, mods:[{stat:'levitar', val:100}, {stat:'eva', val:3}, {stat:'pasosgratis', val:1}],
    detalle:'Flota todo el tiempo: no toca el piso, así que no lo frena el terreno, no pisa ni detecta trampas y no lo tocan las zonas del suelo (las del aire, como gas o humo, sí). Pasa por encima de los tokens, pero no puede terminar encima de nadie. Además, +3 a la Evasión y el primer casillero que mueve en cada turno no le cuesta No2. Dura sus próximos 2 turnos completos (el turno en que se lo dan no cuenta). ⚙ Automatizado en el mapa.'},
  // Frenético (2026-10-25, dueño: el Support, «Frenesí inducido»: «+3 a la probabilidad de golpe, +5 al daño», con −2 Evasión y −2 Defensa): 2 turnos
  // completos de quien lo recibe; y cura 4 al ponérselo y al empezar cada uno de sus turnos (el dueño, el mismo día: primero 1d6, después «que cure 4,
  // para no tirar un dado, simplemente suceda»).
  {nombre:'Frenético', polaridad:'buff', turnos:2, turnosCompletos:true, hpTurno:4, stacksTurno:0, mods:[{stat:'pdg', val:3}, {stat:'pdgmg', val:3}, {stat:'dmg', val:5}, {stat:'dmgesp', val:5}, {stat:'eva', val:-2}, {stat:'def', val:-2}],
    detalle:'Frenético: +3 a la Probabilidad de Golpe (también la especial) y +5 al daño (también al Efecto especial), pero −2 a la Evasión y −2 a la Defensa; y se cura 4 apenas se lo ponen y otra vez al empezar cada uno de sus turnos. Dura sus próximos 2 turnos completos (el turno en que se lo dan no cuenta). Si se lo vuelven a dar, no se suma: vuelve a durar 2 turnos. ⚙ Automatizado.'},
  // Enfurecido (2026-10-26, dueño: la Furia del choque pesado, «más 3 a la probabilidad de golpe y más 4 al daño… 2 turnos completos adicionales al turno
  // en el que se lo castea»), con −2 Evasión y −2 Defensa.
  {nombre:'Enfurecido', polaridad:'buff', turnos:2, turnosCompletos:true, mods:[{stat:'pdg', val:3}, {stat:'dmg', val:4}, {stat:'eva', val:-2}, {stat:'def', val:-2}],
    detalle:'Enfurecido: +3 a la Probabilidad de Golpe y +4 al daño, pero −2 a la Evasión y −2 a la Defensa. Dura el turno en que se lo pone y sus próximos 2 turnos completos. Si se lo vuelve a poner, no se suma: vuelve a durar 2 turnos. ⚙ Automatizado.'},
  // ⚔🛡 La tanda del Choque pesado (2026-10-27). Desafiante: el del Provocar de creep (dueño: «el de creep además suma 2 de defensa y 2 de defensa
  // especial»), mientras dura el Provocado (2 turnos). Piel de hierro (Piel resistente + Temple, un escalón arriba). Interpuesto: el de Interponerse, +2 a la
  // Defensa contra el golpe que se come (se va con ese golpe o al empezar su turno: `unGolpe`, vtt-hexgrid/js/10).
  {nombre:'Desafiante', polaridad:'buff', turnos:2, mods:[{stat:'def', val:2}, {stat:'armadmg', val:2}],
    detalle:'Desafiante: provocó a un rival y lo espera plantado: +2 a la Defensa y +2 a la Defensa especial, 2 turnos (lo que dura el Provocado). ⚙ Automatizado.'},
  // (P433, dueño 2026-12-01: «es 3 + el nivel de quien la castea»): desde «+ Estado» se pregunta el nivel de quien la lanza (`nivelLanza`); el +6 de los mods
  // es lo que pone si nadie pregunta (la Varita de la timba).
  {nombre:'Piel de hierro', polaridad:'buff', turnos:2, nivelLanza:{base:3, stats:['def', 'armadmg']}, mods:[{stat:'def', val:6}, {stat:'armadmg', val:6}, {stat:'tipo1', val:1}, {stat:'tipo2', val:1}, {stat:'tipo3', val:1}, {stat:'tipo4', val:1}, {stat:'tipo5', val:1}],
    detalle:'Piel de hierro: +(3 + el nivel de quien la lanza) a la Defensa y a la Defensa especial (nivel 1: +4; nivel 3: +6) y +1 a la Resistencia a crítico de todo Tipo, 2 turnos. ⚙ Automatizado.'},
  {nombre:'Interpuesto', polaridad:'buff', turnos:1, unGolpe:true, mods:[{stat:'def', val:2}],
    detalle:'Interpuesto: se metió en el golpe que iba para un aliado: +2 a la Defensa contra ese golpe (se va con el golpe, o al empezar su turno). ⚙ Automatizado.'},
  // Redoble (2026-10-25, dueño: el Support, «Redoble de tambores»): +2 a los No2 máximos durante su próximo turno completo (el No2 se recarga al
  // máximo al empezar su turno, así que ese turno tiene 2 más).
  {nombre:'Redoble', polaridad:'buff', turnos:1, turnosCompletos:true, mods:[{stat:'nitros', val:2}],
    detalle:'El redoble de tambores lo empuja: +2 No2 en su próximo turno completo (el turno en que se lo dan no cuenta). Si se lo vuelven a dar, no se suma: vuelve a durar 1 turno. ⚙ Automatizado.'},
  // 💉 Adrenalina (2026-11-01, dueño: «mantener la del jugador y adaptarla para creeps»; el Support): +1 Destreza, +1 Fuerza y +1 Agilidad 2 turnos.
  // Acumulable (`apila`): otra vez suma un stack (+1 más a los tres) y vuelve a durar 2 turnos. Los mods cuentan × stacks (ficha y creep).
  {nombre:'Adrenalina', polaridad:'buff', turnos:2, stacks:1, apila:true, mods:[{stat:'des', val:1}, {stat:'fue', val:1}, {stat:'agl', val:1}],
    detalle:'Un torrente de adrenalina: +1 a Destreza, Fuerza y Agilidad (y a todo lo que sale de ellas) por cada stack, durante 2 turnos. Acumulable: otra Adrenalina suma +1 más a los tres y vuelve a durar 2 turnos. ⚙ Automatizado.'},
  // 🔋 Pila pila (2026-11-01, dueño: la idea 13 del Support de creep, él la nombró): +2 PdG y PdG.Esp desde que se lo dan y hasta el final de su próximo
  // turno completo (`turnosCompletos`: si se lo dan en turno ajeno —es Flash— vale para esa tirada y para todo su próximo turno; decisión de Claude).
  {nombre:'Pila pila', polaridad:'buff', turnos:1, turnosCompletos:true, mods:[{stat:'pdg', val:2}, {stat:'pdgmg', val:2}],
    detalle:'Cargado de energía: +2 a la Probabilidad de Golpe (común y especial) desde ya y hasta el final de su próximo turno completo. Si se lo vuelven a dar, no se suma: vuelve a durar. ⚙ Automatizado.'},
  // Armas perforantes (2026-10-25, dueño: el Support, que la nombró y le dio 3 turnos «porque al poder fallar, prefiero que dure un turno más»; «un estado que le hace perforar 3 de defensa y 3 de defensa especial»): en
  // cada golpe que da, la Perfora de siempre (N puntos pasan siempre) contra la Defensa y contra la Defensa especial (js/13, Combatiente.perforaDeEstados).
  {nombre:'Armas perforantes', polaridad:'buff', turnos:3, turnosCompletos:true, perforaGolpe:3, perforaEsp:3,
    detalle:'Sus golpes atraviesan la guardia: en cada golpe que da, 3 puntos de daño pasan siempre la Defensa del rival y 3 pasan siempre su Defensa especial (el resto va contra ellas como siempre). Dura sus próximos 3 turnos completos (el turno en que se lo dan no cuenta). ⚙ Automatizado en el mapa.'},
  // 🎯 Punto débil (2026-10-26, dueño: la Aguja siniestra del Debuffer, el Punto débil de la clase): −1 a la Resistencia a crítico contra todos los Tipos
  // (puede dejarla en negativo: achica el rango del crítico como un Crítico frecuente, 2026-11-05), 2 turnos.
  {nombre:'Punto débil', polaridad:'debuff', turnos:2, mods:[{stat:'tipo1', val:-1}, {stat:'tipo2', val:-1}, {stat:'tipo3', val:-1}, {stat:'tipo4', val:-1}, {stat:'tipo5', val:-1}],
    detalle:'−1 a su Resistencia a crítico contra todos los Tipos de arma durante 2 turnos: al que le pega le hace falta 1 menos de diferencia para cada nivel de crítico (sin resistencia queda en −1: como si tuviera Crítico frecuente +1). ⚙ Automatizado.'},
  // 🌑 Herida sombría (2026-10-26, dueño: la identidad del daño siniestro, «un estado de no se puede curar»): no le entra ninguna cura hasta el final de su
  // próximo turno (Combatiente.sinCura → curaQueEntra). La deja todo daño siniestro que entra.
  {nombre:'Herida sombría', polaridad:'debuff', turnos:1, turnosCompletos:true, sinCura:true, mods:[],
    detalle:'Una herida de sombra que no cierra: no se cura con nada (pociones, habilidades, Regeneración, lo que cura cada turno) hasta el final de su próximo turno. La deja el daño siniestro. ⚙ Automatizado.'},
  // 🥶 Escalofrío (2026-11-03, dueño: la rápida siniestra del Debuffer): −2 a su PdG hasta el final de su próximo turno.
  // ☀ Encandilado (P474, 2026-12-14: el golpe del Elemental de luz, «puede encandilar al rival»): −2 a su Probabilidad de Golpe, la común y la especial.
  {nombre:'Encandilado', polaridad:'debuff', turnos:1, turnosCompletos:true, mods:[{stat:'pdg', val:-2}, {stat:'pdgmg', val:-2}],
    detalle:'La luz lo encandiló: −2 a su Probabilidad de Golpe (y a la especial) hasta el final de su próximo turno. ⚙ Automatizado.'},
  {nombre:'Escalofrío', polaridad:'debuff', turnos:1, turnosCompletos:true, mods:[{stat:'pdg', val:-2}],
    detalle:'Un frío de sombra que le mete miedo en el cuerpo: −2 a su Probabilidad de Golpe hasta el final de su próximo turno. ⚙ Automatizado.'},
  // 🧠 Mente abierta (2026-11-03, dueño: la Punzada mental del Debuffer): −2 a la Res.Mt hasta el final de su próximo turno.
  {nombre:'Mente abierta', polaridad:'debuff', turnos:1, turnosCompletos:true, mods:[{stat:'resm', val:-2}],
    detalle:'Una punzada le dejó la mente abierta: −2 a su Resistencia mental hasta el final de su próximo turno. ⚙ Automatizado.'},
  // 🐛 Sanguijuela (2026-10-26, dueño, la Sanguijuela del Mago): pegada 4 turnos. Se la arranca al empezar su turno con Fuerza contra el Efecto especial
  // de quien la lanzó (el `soltar` lo trae el efecto de la habilidad). 🪱 (2026-11-03, dueño) Ya no bloquea la cura: toda cura que le entraría se la
  // lleva quien la lanzó (`robaCura`; quién: `chupaDe`/`chupaUid`/`chupaNombre`), hasta su máximo y el resto como Vida extra (Combatiente.curaRobada).
  {nombre:'Sanguijuela', polaridad:'debuff', turnos:4, robaCura:true, mods:[],
    detalle:'Tiene una sanguijuela pegada: mientras esté, toda cura que reciba (poción, cura de un aliado, Regeneración, la de cada turno) no le entra a él: se la lleva quien la lanzó, hasta su vida máxima, y lo que sobra le queda como Vida extra (con su tope: el 50 % de su vida máxima). Dura 4 turnos; al empezar cada turno suyo la sanguijuela muerde (1d6 de daño siniestro directo que tira quien la lanzó, y él se cura la mitad) y después puede arrancársela con Fuerza contra el Efecto especial de quien la lanzó. ⚙ Automatizado.'},
  // Sequía (2026-10-24, dueño: la Maldición de la sequía del Debuffer, «sólo corta las regeneraciones de SP y HP propias, no las externas»).
  {nombre:'Sequía', polaridad:'debuff', turnos:2, sequia:true,   // (2026-12-09, dueño: «toda curación y regeneración sea negativa», 2 turnos)
    detalle:'Una maldición que lo seca por dentro: durante 2 turnos toda cura y regeneración le saca vida en lugar de dársela (pociones, habilidades, la de un aliado, una zona, sus pasivas, su equipo; nunca baja de 0), y el SP que recuperaría al empezar el turno lo pierde. ⚙ Automatizado.'},
  // Coraza maldita (2026-10-24, dueño: la Maldición de la coraza del Debuffer): −2 a la Defensa y a la Defensa especial; todos le pegan más.
  {nombre:'Coraza maldita', polaridad:'debuff', turnos:3, mods:[{stat:'def', val:-2}, {stat:'armadmg', val:-2}],
    detalle:'Una maldición le ablanda la armadura: −2 a su Defensa y −2 a su Defensa especial durante 3 turnos, contra todos. Si se la vuelven a poner, no se suma: vuelve a durar 3 turnos. ⚙ Automatizado.'},
  {nombre:'Expuesto', polaridad:'debuff', turnos:1, expuesto:true, mitadEva:true, alEmpezarTurno:true,
    detalle:'Quedó al descubierto: hasta que empieza su próximo turno, su Evasión se parte a la mitad (al resultado, para abajo) y no puede reaccionar con nada que cueste No2: ni Parry (y por lo tanto ni Bloqueo ni contraataque), ni ataque de oportunidad, ni dodge roll. ⚙ Automatizado: la Evasión, las defensas del duelo, la oportunidad y el dodge roll.'},
  // 🪢 Tropezado (dueño, 2026-11-03, el Cordón oculto): no puede moverse más en este turno; puede levantarse y usar el resto de sus No2 ahí mismo.
  // Es un Inmovilizado que se va solo al terminar su turno (`alTerminarTurno`, como el Acelerado).
  {nombre:'Tropezado', polaridad:'debuff', turnos:1, inmovilizado:true, alTerminarTurno:true, mods:[],
    detalle:'Tropezó con un cordón: no puede moverse más en este turno. Puede levantarse (si quedó Sentado) y usar el resto de sus No2 en ese lugar (atacar, habilidades, consumibles). Se va solo al terminar su turno.'},
  // 🪝 Desequilibrado (dueño, 2026-11-05, Arrastrar: «le da −2 a la Evasión a la persona arrastrada… dura solamente hasta el final del turno de la
  // persona que ejecutó arrastrar»). Lo pone el mapa del GM al terminar el arrastre (js/78) y lo saca al terminar el turno de quien arrastró
  // (desequilibradosFinTurno, js/78); sin orden de turnos, vence como cualquiera de 1 turno.
  {nombre:'Desequilibrado', polaridad:'debuff', turnos:1, mods:[{stat:'eva', val:-2}],
    detalle:'Lo arrastraron con un gancho y quedó a los tumbos: −2 a la Evasión. Se va al terminar el turno de quien lo arrastró.'},
  // 🐈‍⬛ Mufa (dueño, 2026-11-05, «Echar la mufa» del Debuffer; vtt-hexgrid/js/102). Puede llevarla un aliado o un rival: al empezar cada ronda, los
  // rivales de quien la lleva que están pegados a él tiran Res.Mt contra el Efecto especial de quien la echó; el que pierde baja 1 lugar en el orden.
  // 🌑 Se llama «Mala sombra» desde el mismo día (dueño: «uno le puede echar la mufa a un aliado y eso no suena bien… le echás un estado a un aliado,
  // pero la sombra es lo que hace mal»). Lo guardado con el nombre viejo «Mufa» se sigue leyendo igual (js/13, js/102, js/88).
  {nombre:'Mala sombra', polaridad:'otro', turnos:2, mods:[],
    detalle:'Lleva una mala sombra: mientras le dure, al empezar cada ronda, los rivales que estén pegados a él tiran Res.Mt contra el Efecto especial de quien se la puso; el que pierde baja 1 lugar en el orden de turnos. ⚙ Automatizado: lo resuelve el mapa del GM al empezar la ronda.'},
  // 🎺 Toque de carga (dueño, 2026-11-05): cuántas veces lo usó en este combate; cada uso sube 2 SP el próximo (3, 5, 7…). Se va al «Finalizar combate».
  {nombre:'Toques de carga', polaridad:'otro', permanente:true, turnos:0, apila:true, stacks:1, finCombate:true, mods:[],
    detalle:'Cuántas veces tocaste el Toque de carga en este combate: cada vez cuesta 2 SP más que la anterior (3, 5, 7…). Se va solo al «Finalizar combate».'},
  {nombre:'Sentado', polaridad:'debuff', permanente:true, turnos:0, sentado:true, esCC:true,
    detalle:'Está en el piso: su Evasión se parte a la mitad (al resultado de la tirada, redondeado hacia abajo), no puede atacar y no puede hacer dodge roll (✋ a mano). No vence solo: levantarse cuesta 1 No2 (botón Levantarse de la Botonera o de las Acciones del creep).'},
  // Desarmado (dueño, 2026-10-07, la Varita del manotazo): el arma cae al piso. Desde el 2026-10-22 no queda como estado (Combatiente.agregarEstado):
  // es el efecto; se queda acá para la inmunidad (es un control) y para el caos.
  {nombre:'Desarmado', alias:['Desarme'], polaridad:'debuff', permanente:true, turnos:0, desarmado:true, esCC:true,
    detalle:'Se le cayó el arma: no puede atacar con ella hasta levantarla, que cuesta 1 No2 (el botón «Levantar el arma» de la Botonera). ⚙ Automatizado: al atacar, avisa (y deja seguir si la mesa lo decide); en el mapa el arma queda en el piso (🗡 con su nombre) y la levanta cualquiera que esté al lado, desde su Botonera.'},
  // Ceguera (dueño, 2026-10-07, la Varita del eclipse): 1 turno, solo ve a 1 casilla y −2 PdG.
  {nombre:'Ceguera', alias: ['Cegado', 'Cegada'], polaridad:'debuff', turnos:1, ceguera:true, esCC:true,
    detalle:'Ciego: ve solo a 2 casillas alrededor, no puede elegir objetivos más lejos y sus tiradas de PdG y PdG.Esp valen la mitad (para abajo); contra un ataque a distancia, su Evasión también, y contra un disparo, poner el escudo. ⚙ Automatizado: la mitad y, en el mapa, lo que ve (2 casillas, ni su propia luz) y el aviso al elegir un objetivo más lejos.'},   // (2026-10-20, dueño: antes 1 casilla y −2 PdG)
  // Invulnerable = Titilando (2026-10-08, dueño: «son lo mismo»): siempre que alguien es invulnerable, titila. Al revivir se pone Invulnerable
  // hasta su próximo turno (Combatiente.estadoTitilando); `Titilando` queda como otro nombre de lo mismo (los estados ya puestos).
  {nombre:'Invulnerable', alias:['Titilando'], polaridad:'buff', turnos:3, invulnerable:true,
    detalle:'No recibe daño de ninguna fuente (golpes, veneno, sangrado, etc.) y no se le puede aplicar ningún debuff. En el mapa, su token titila.'},
  {nombre:'Inmunidad a CC', polaridad:'buff', turnos:2, inmunidadCC:true,
    detalle:'Inmune a todos los controles, los del cuerpo y los mentales: Stun, Pajaritos, Parálisis, Exhausto, Lisiado, Rengo, Ceguera, Inmovilizado, Lento, Sentado, Desarmado, Miedo, Pánico, Confusión, Provocado, Silencio (no se le pueden aplicar mientras dure). Veneno y Sangrado no cuentan como control.'},
  // Inmunidad mental (2026-10-18, dueño, P210): solo los controles mentales (Combatiente.GRUPOS_CC.mental). La dan el Atrapasueños y otros talismanes.
  {nombre:'Inmunidad mental', polaridad:'buff', turnos:2, inmunidadMental:true,
    detalle:'Inmune a los controles mentales: Miedo, Pánico, Malviaje de floripondio, Confusión, Provocado, Sueño y Silencio (no se le pueden aplicar mientras dure). Los del cuerpo (Stun, Inmovilizado…) le entran igual.'},
  {nombre:'Espinas', polaridad:'buff', turnos:3, espinas:true,
    detalle:'Mientras dure, cada ataque cuerpo a cuerpo que recibe le devuelve al atacante 1/4 (25 %) del daño del golpe (con el crítico, antes de la Defensa), redondeado hacia arriba, directo a la vida. Solo un golpe directo: un área, un veneno, una trampa o cualquier daño indirecto no se devuelve. ⚙ Automatizado en el duelo; ✋ a mano fuera de él.'},
  // Espejo (dueño, 2026-10-07): el espejo de las Espinas para el daño especial — a cualquier distancia (la magia se tira de lejos).
  {nombre:'Espejo', polaridad:'buff', turnos:3, espejo:true,
    detalle:'Mientras dure, cada ataque de daño especial que recibe (varita, báculo, habilidad, o el daño elemental de un arma; a cualquier distancia) le devuelve al que lo tiró 1/4 (25 %) de ese daño (antes de la Defensa especial), redondeado hacia arriba, directo a la vida. Solo un ataque directo a él: un área, un veneno, una trampa o cualquier daño indirecto no se devuelve. ⚙ Automatizado en el duelo; ✋ a mano fuera de él.'},
  // Vida extra (dueño, 2026-10-07): el ex Escudo especial y el ex Excedente de vida son lo mismo — vida de más, NETA (lo que se gasta no
  // vuelve), salvo que el efecto diga que se renueva (`recarga: true`). Absorbe el daño de cualquier fuente, también el True Damage. Sin turnos,
  // dura hasta gastarse; con turnos, vence. Si llega otra, se suma: cada una aparte, con su duración (dueño, 2026-10-07; antes reemplazaba, P137).
  // (2026-10-27, dueño, P227: se vuelven a separar.) La Vida extra es solo lo que una cura o un drenaje pasa del máximo («la vida extra solo aplica si te
  // subiste de tu máximo; si no, es simplemente una curación»): es vida, así que lo que se lleva cuenta como daño. Todo lo que da «absorbe N» es un escudo.
  {nombre:'Vida extra', alias:['Excedente de vida'], polaridad:'buff', permanente:true, turnos:0, escudoMagico:5, excedenteVida:true,
    detalle:'Vida de más (lo que una cura te pasó del máximo): se gasta antes que la vida y absorbe el daño de cualquier fuente, también el True Damage. Es vida: lo que se lleva cuenta como daño (un veneno que pide lastimar entra igual). Es neta: lo que se gasta no vuelve. Sin turnos dura hasta gastarse; si el efecto le pone turnos, vence. Tope: el 50 % de la vida máxima, venga de donde venga. Se sube o baja a mano desde el chip.'},
  // Escudo especial (2026-10-27, P227): una barra de HP aparte que absorbe el daño; lo que se come el escudo NO es daño (lo que pide lastimar no entra).
  {nombre:'Escudo especial', alias:['Escudo mágico'], polaridad:'buff', permanente:true, turnos:0, escudoMagico:5, sinRecarga:true,
    detalle:'Un escudo: una barra de HP aparte que absorbe el daño de cualquier fuente antes que la vida. Lo que se come el escudo no es daño: si se come todo el golpe, no entra nada de lo que pide lastimar (veneno, sangrado…). Sin turnos dura hasta gastarse; si el efecto le pone turnos, vence.'},
  // Shield (Support, dueño 2026-10-11): absorbe 14 de daño y dura hasta gastarse — no vence por turnos ni se recarga; gastado, se va (seGasta).
  {nombre:'Shield', polaridad:'buff', permanente:true, turnos:0, escudoMagico:14, sinRecarga:true, seGasta:true,
    detalle:'Shield del Support: absorbe 14 de daño, de un golpe o de varios, como una barra de HP secundaria (🛡). Dura hasta gastarse: no vence por turnos ni se recarga.'},
  // Envión (2026-10-26, dueño: el Support, «un escudo de 10 de HP que absorbe daño. Del tipo vida extra»; «dura hasta que se gaste. El escudo reemplaza,
  // no se suma»): como el Shield, absorbe 10 y dura hasta gastarse; otro Envión lo renueva (no se suma, a diferencia de la Vida extra).
  // (2026-10-27, dueño: «no me cierra nada el nombre en envión» → Arrojo; el nombre viejo queda como alias.)
  {nombre:'Arrojo', alias:['Envión'], polaridad:'buff', permanente:true, turnos:0, escudoMagico:10, sinRecarga:true, seGasta:true,
    detalle:'Arrojo del Support: un escudo que absorbe 10 de daño, de un golpe o de varios, como una barra de HP secundaria (🛡). Dura hasta gastarse: no vence por turnos ni se recarga. Otro Arrojo lo deja otra vez en 10 (no se suma). ⚙ Automatizado.'},
  // Al frente (2026-10-26, dueño: el Support, «¡Al frente!»: «que dé más 2 a la probabilidad de golpe y más 2 a la evasión hasta el final de su próximo
  // turno»): el turno en que se lo dan no cuenta (`turnosCompletos`).
  {nombre:'Al frente', polaridad:'buff', turnos:1, turnosCompletos:true, mods:[{stat:'pdg', val:2}, {stat:'pdgmg', val:2}, {stat:'eva', val:2}],
    detalle:'Al frente: +2 a la Probabilidad de Golpe (también la especial) y +2 a la Evasión, hasta el final de su próximo turno. ⚙ Automatizado.'},
  // 🗿 Estoicismo (2026-10-30, dueño: el Warrior; «hasta el final del próximo turno»; «que se te suba automáticamente la defensa por cada enemigo adyacente
  // mientras el estado esté activo»; «sin tope»): +1 a cada Resistencia a crítico y `estoico` = +2 a la Defensa por cada rival pegado que se ve, contado en
  // vivo en cada golpe (lo suma el mapa: vtt-hexgrid/js/26 estoicoDe).
  {nombre:'Estoicismo', polaridad:'buff', turnos:1, turnosCompletos:true, estoico:2,
    mods:[{stat:'tipo1', val:1}, {stat:'tipo2', val:1}, {stat:'tipo3', val:1}, {stat:'tipo4', val:1}, {stat:'tipo5', val:1}],
    detalle:'Estoicismo: +1 a cada Resistencia a crítico y +2 a la Defensa por cada enemigo pegado (los que se ven: no los que están en sigilo ni las estructuras), contado en el momento de cada golpe, sin tope. Hasta el final de su próximo turno. ⚙ Automatizado.'},
  // Barrera (dueño, 2026-10-06): 2 turnos — con el turno propio, la de 1 turno que uno se pone en su turno se iba antes de que lo atacaran.
  {nombre:'Barrera', polaridad:'buff', turnos:2, escudoMagico:8,
    detalle:'Blindaje del Tanque: absorbe daño de la próxima fuente de daño, como una barra de HP secundaria (🛡). Si la fuente hace más, el resto entra normal. Dura 2 turnos de quien la tiene (si se la pone en su turno, lo cubre hasta el final del siguiente).'},
  {nombre:'Afortunado', polaridad:'buff', turnos:3, afortunado:true,
    detalle:'Toda tirada de PdG, Parry o Evasión se hace dos veces y se queda con la mejor.'},
  {nombre:'Sangre pura', polaridad:'buff', turnos:3, sangrePura:true,
    detalle:'Inmune a todo tipo de Veneno: no se le puede aplicar y el que ya tenga puesto no le hace daño mientras dure.'},
  // 🪨 Inmune a lo tóxico (2026-10-28, dueño: «Larry es una roca en un robot: ningún efecto tóxico le hace nada»). Lo deja puesto la pasiva racial
  // «Inmunidad tóxica» (comun/pasivas.js), que además suma Res. tóxico 99 (el daño tóxico no entra). Frena el Veneno como Sangre pura.
  // 🗡 Perforante (2026-10-30, dueño: «perfora armadura podría ser una habilidad pasiva»; P236: Perfora 2 vale menos que +2 al daño —es un piso, no
  // suma, y con crítico no hace nada—, así que va como pasiva de 1 Job): lo da la pasiva Perforante (comun/pasivas.js), permanente. Se suma a la del arma.
  {nombre:'Perforante', polaridad:'buff', permanente:true, perforaGolpe:2,
    detalle:'Pasiva: en cada golpe que da, 2 puntos de daño pasan siempre la Defensa del rival (el resto va contra ella como siempre; con crítico no hace falta, ya la ignora). Se suma a la Perfora del arma. ⚙ Automatizado en el mapa.'},
  {nombre:'Inmune a lo tóxico', polaridad:'buff', permanente:true, sangrePura:true,
    detalle:'Lo tóxico no le hace nada: el daño tóxico no entra, no se le puede aplicar Veneno y el que tuviera no le hace daño.'},
  // 🦔 Púas (2026-12-15, el Puercoespín de las rocas): las Espinas permanentes; lo deja la pasiva del mismo nombre (comun/pasivas.js).
  {nombre:'Púas', polaridad:'buff', permanente:true, turnos:0, espinas:true,
    detalle:'El cuerpo lleno de púas: cada ataque cuerpo a cuerpo que recibe le devuelve al atacante 1/4 (25 %) del daño del golpe (con el crítico, antes de la Defensa), redondeado hacia arriba, directo a la vida. Solo un golpe directo: un área, un veneno o una trampa no se devuelven. ⚙ Automatizado en el duelo.'},
  // ❄ Estela helada (2026-12-15): lo deja la pasiva del mismo nombre (comun/pasivas.js); lo lee el mapa (js/171, `estelaHelada`).
  {nombre:'Estela helada', polaridad:'buff', permanente:true, turnos:0, estelaHelada:true,
    detalle:'Deja una estela de hielo por donde camina (dura hasta su próximo turno; al derretirse queda un charco). Nunca se resbala en el hielo.'},
  // 🪨 Cuerpo de piedra (2026-12-15, la Roca viva): lo deja la pasiva racial del mismo nombre (comun/pasivas.js). `multElem` y `debilTipo`: Combatiente.identidadElemento / debilTipoArma.
  {nombre:'Cuerpo de piedra', polaridad:'otro', permanente:true, sangrePura:true, coagulacionExtrema:true, multElem:'fuego:0.5,acido:1.5', debilTipo:10,
    detalle:'Es de piedra: no se le pueden aplicar Sangrado ni Veneno. El fuego le hace la mitad; el ácido y las armas contundentes (Tipo 10), 50 % más.'},
  // ❤ Vida máxima + / − (N28, dueño, 2026-12-24): suben o bajan la vida máxima, y la vida con ella (P404, Combatiente.vidaPorEstados: al irse vuelve lo
  // mismo, sin bajar de 1). `preguntaCuanto`: al ponerlo a mano se pregunta la cantidad del primer mod (comun/estado-preguntas.js). Una habilidad o un
  // ítem lo pone con su nombre y sus propios `mods` ([{stat: 'hpmax', val: N}]).
  {nombre:'Vida máxima +', polaridad:'buff', turnos:3, preguntaCuanto:'¿Cuánta vida máxima suma?', mods:[{stat:'hpmax', val:5}],
    detalle:'Mientras dura, sube su vida máxima y, con ella, su vida de ahora: con 50/50 y +5, queda en 55/55. Al irse, bajan las dos lo mismo (nunca queda en menos de 1). ⚙ Automatizado.'},
  {nombre:'Vida máxima −', polaridad:'debuff', turnos:3, preguntaCuanto:'¿Cuánta vida máxima resta?', mods:[{stat:'hpmax', val:-5}],
    detalle:'Mientras dura, baja su vida máxima y, con ella, su vida de ahora: con 30/50 y −5, queda en 25/45 (nunca en menos de 1). Al irse, vuelven las dos lo mismo. ⚙ Automatizado.'},
  // 🧪 Débil / Resistente / Inmune a un elemento (N10 + N11, dueño, 2026-12-22). `eligeElem`: al elegirlo se pregunta a qué elementos
  // (comun/estado-preguntas.js) y queda «Débil al fuego y al ácido» (Combatiente.estadoElemental, que lo lee del nombre).
  {nombre:'Débil a un elemento', polaridad:'debuff', turnos:3, eligeElem:'debil',
    detalle:'Ese elemento le hace el doble de daño. Con Resistente al mismo elemento se anulan; Inmune le gana. ⚙ Automatizado.'},
  {nombre:'Resistente a un elemento', polaridad:'buff', turnos:3, eligeElem:'resistente',
    detalle:'Ese elemento le hace la mitad de daño. Con Débil al mismo elemento se anulan. ⚙ Automatizado.'},
  {nombre:'Inmune a un elemento', polaridad:'buff', turnos:3, eligeElem:'inmune',
    detalle:'Ese elemento no le hace nada, aunque también sea débil a él. Inmune al fuego: no le entra la Quemadura; a lo tóxico: tampoco el Veneno. ⚙ Automatizado.'},
  // Coagulación (2026-10-08, dueño: antes «Coagulación extrema»; la marca interna sigue siendo coagulacionExtrema).
  {nombre:'Coagulación', alias:['Coagulación extrema'], polaridad:'buff', turnos:3, coagulacionExtrema:true,
    detalle:'Inmune a Sangrado: no se le puede aplicar y el que ya tenga puesto no le hace daño mientras dure.'},
  // 🔥 Llama de Fénix (dueño, 2026-10-20, el Elixir de Fénix): si cae mientras dura, revive con toda la vida (y todo el SP) y queda Titilando.
  {nombre:'Llama de Fénix', polaridad:'buff', turnos:3, fenix:true,
    detalle:'Si cae (vida 0) mientras dura, revive con toda la vida y todo el SP, y queda Titilando hasta su próximo turno; la llama se apaga. ⚙ Automatizado.'},
  // 👻 Etéreo (dueño, 2026-10-20): como el Ojo de Kicillof, para cualquiera. Lo lee el mapa (Combatiente.etereo).
  {nombre:'Etéreo', alias:['Etérea'], polaridad:'buff', turnos:2, etereo:true,
    detalle:'Se vuelve etéreo: todos lo ven (medio transparente), pero no puede ser objetivo de nada (ataques, habilidades, áreas, el salto del rayo) y él tampoco puede atacar ni usar habilidades o consumibles: solo observa (y se mueve) hasta que se le va el estado. Atraviesa personajes, objetos sólidos y paredes; no pisa trampas ni zonas; no da ni recibe ataques de oportunidad. ⚙ Automatizado en el mapa (si igual quiere actuar, el mapa avisa y deja «Hacerlo igual»: lo decide la mesa).'},
  {nombre:'Blindado', polaridad:'buff', turnos:3, blindado:true,
    detalle:'Inmune a los golpes críticos: un golpe que iba a ser crítico entra como uno normal. ⚙ Automatizado en el duelo.'},
  {nombre:'Sigilo', polaridad:'buff', turnos:0, permanente:true,
    detalle:'Oculto: sus rivales no lo ven en el mapa. Se rompe si entra en el cono de detección de un rival o si hace una acción hostil (un ataque o una skill individual sobre un rival). Cada paso dentro de la zona de alerta de un rival pide una tirada de detección (en principio su Destreza contra el Especial del que vigila).'},
  // Marcado (2026-10-05, Varita del rastreador y Varita de la luz): se resiste con Res.Esp (lo tira quien la usa: PdG.Esp contra Res.Esp).
  // Mareo de invocación (2026-10-06, dueño): una invocación nueva entra al final del orden de turnos y su primer turno no hace nada.
  // (2026-11-24, dueño, P327: «la primera vez que le toque actuar a una invocación, no puede actuar»; vale también para los refuerzos. El mapa le pone
  // `permanente` + `hasta` + `mareoDe` y se lo saca al terminar su primer turno o al empezar el de quien la invocó: vtt-hexgrid/js/135.)
  // `soloSistema` (2026-10-08, dueño): no aparece en los menús para elegir un estado (solo lo pone el mapa a una invocación recién llegada).
  // (dueño, 2026-10-20: «no es que no tiene nitros»: tiene sus No2 y puede reaccionar —dodge roll, Parry, Evasión—; lo que no puede es actuar en su turno.)
  {nombre:'Mareo de invocación', polaridad:'debuff', turnos:1, mareado:true, soloSistema:true,
    detalle:'Recién llega: no actúa en su primer turno (ni moverse, ni atacar, ni usar habilidades o consumibles). Tiene sus No2 y sí puede reaccionar: dodge roll, Parry, Evasión. ⚙ Automatizado: se lo pone el mapa a una invocación o un refuerzo al sumarlo al orden de turnos, le frena las acciones (la mesa puede dejarlas pasar) y se lo saca al terminar su primer turno (o antes, si empieza el turno de quien lo invocó: nunca pierde más de un turno).'},
  // Inamovible (2026-10-06, dueño: «el buff tiene que existir; la armadura simplemente te lo aplica»): la chance de no moverse, en 100 %.
  {nombre:'Inamovible', polaridad:'buff', turnos:2, mods:[{stat:'inamovible', val:100}],
    detalle:'No lo pueden empujar ni atraer (ganchos, muros que empujan, portales). ⚙ Automatizado: el mapa no lo mueve.'},
  // Maldito (2026-10-17, dueño: «un skill que castigue por uso de SP… por dos turnos te deja maldito y por cada punto de SP perdés un punto de
  // HP»; la vida se pierde al pagar —antes del efecto— y puede dejarlo caído): `sangraSp` (FichaAcciones.gastarSp). Lo pone la Maldición de la
  // sangre del Kobold maldiciente. Un creep no paga SP: no lo siente.
  {nombre:'Maldito', polaridad:'debuff', turnos:2, sangraSp:true,
    detalle:'Maldición de la sangre: cada punto de SP que gastes te saca 1 de vida, directo, en el momento de pagar (antes de que salga el efecto; puede dejarte caído). Un creep (mientras los creeps no gastan SP): cada habilidad que usa le saca tanta vida como su cooldown. ⚙ Automatizado: al pagar SP (o al usar la habilidad, un creep) se descuenta la vida y se avisa.'},
  // Vuela (2026-10-16, dueño; para las abejas de Bizzante y los creeps voladores): como Levitar sin límite y sin aterrizar (la marca `levitar`
  // en 100, como Inamovible), pasa por encima de los tokens (no de paredes ni Sólidos; al cruzar a un rival, antes le da su ataque de
  // oportunidad) y no le entran Sentado ni Rengo (`volador`, Combatiente.inmunidad). Cuerpo a cuerpo se le pega normal (vuela bajo); −1 a la
  // Evasión contra disparos (`evadisparo`). También es una pasiva (comun/pasivas.js, `estado: 'Vuela'`).
  {nombre:'Vuela', polaridad:'buff', permanente:true, turnos:0, volador:true, mods:[{stat:'levitar', val:100}, {stat:'evadisparo', val:-1}],
    detalle:'Vuela bajo: nunca toca el piso. No lo frena el terreno lento, no pisa ni detecta trampas y no lo tocan las zonas del piso (las del aire, como gas o humo, sí). Pasa por encima de los tokens (no de paredes ni Sólidos), pero no puede terminar encima de nadie; si cruza por encima de un rival, antes ese rival tiene su ataque de oportunidad. No le entran Sentado ni Rengo. Cuerpo a cuerpo se le pega normal, y a los disparos (arco, ballesta, honda, arrojadiza) se expone más: −1 a la Evasión contra ellos. ⚙ Automatizado.'},
  // 💨 Desde el humo (dueño, 2026-12-12: la Bomba de humo del Asalto en nivel 2, P466): +2 a la Probabilidad de Golpe de su próximo ataque. No vence con
  // los turnos: es una carga (Combatiente.gastarCarga), como el Arma envenenada; se gasta en el próximo ataque, pegue o no.
  {nombre:'Desde el humo', polaridad:'buff', permanente:true, cargas:1, golpe:{pdg:2},
    detalle:'Salió del humo con ventaja: +2 a la Probabilidad de Golpe de su próximo ataque. No vence con los turnos: se gasta en ese ataque, pegue o no. ⚙ Automatizado.'},
  // Arma envenenada (2026-10-10, dueño: Envenenar arma del Asalto): un estado con CARGAS (Combatiente.gastarCarga): cada ataque con arma, pegue o
  // no, gasta una y suma su `golpe` (+3 de daño y Veneno ×3) a ese golpe. Sin cargas, se va. Volver a ponerlo lo deja otra vez en 2.
  {nombre:'Arma envenenada', polaridad:'buff', permanente:true, cargas:2, golpe:{fijo:3, efectos:[{nombre:'Envenenar', stacks:3}]},
    detalle:'Sus próximos 2 ataques con arma (peguen o no) suman +3 de daño y Veneno ×3 (el veneno entra si el golpe hace daño). Cada ataque gasta una carga. ⚙ Automatizado.'},
  // Arma bendecida (2026-10-24, dueño: Bendecir el arma del Support de los creeps): su próximo ataque con arma suma un dado del Tipo de su arma.
  {nombre:'Arma bendecida', polaridad:'buff', turnos:2, cargas:1, golpe:{dados:1},
    detalle:'Su próximo ataque con arma suma un dado más del Tipo de su arma al daño (pegue o no, ese ataque la gasta). Si no ataca, se va a los 2 turnos. ⚙ Automatizado en el duelo.'},
  // (Ojo de asesino ya no es un estado: desde el 2026-10-26 es un ataque con sus bonos en el mismo golpe; ver comun/skills-clase.js.)
  // Enfocado (2026-10-11, dueño: Shooter): una carga que se APILA (`golpePorStack`, Combatiente.agregarEstado): cada uso suma un stack y +2 de
  // daño a su próximo ataque con arma, aunque sea en otro turno. Lo gasta ese ataque, pegue o no.
  {nombre:'Enfocado', polaridad:'buff', permanente:true, turnos:0, cargas:1, stacks:1, golpePorStack:{fijo:2}, golpe:{fijo:2},
    detalle:'Su próximo ataque con arma suma +2 de daño por cada stack (se usa varias veces seguidas y se suma todo). No vence: lo gasta ese ataque, pegue o no. ⚙ Automatizado.'},
  // Armadura arcana (2026-10-10, dueño: Mago): absorbe el 50 % de cada golpe que le llega (hasta 10 en total) y, al terminar, explota
  // con lo que absorbió alrededor (Combatiente.absorberPct, explosivos; el mapa: resolverGolpe y explotarAlTerminar).
  {nombre:'Armadura arcana', polaridad:'buff', turnos:2, absorbePct:50, absorbeMax:10, absorbido:0, explota:{radio:1, tipo:'arcano', directo:true},
    detalle:'Absorbe el 50 % de cada golpe que le llega (después de la Defensa), hasta 10 en total. Al terminar, explota: lo que absorbió, como daño arcano directo a cada rival al lado (PdG.Esp contra Evasión; quien gana tiene dodge roll). ⚙ Automatizado en el mapa.'},
  // Los óleos del Bazar (2026-10-10, aprobados por el dueño): la misma mecánica de cargas.
  {nombre:'Óleo venenoso', polaridad:'buff', permanente:true, cargas:1, golpe:{fijo:2, efectos:[{nombre:'Envenenar', stacks:3}]},
    detalle:'Su próximo ataque con arma (pegue o no) suma +2 de daño y Veneno ×3 (el veneno entra si el golpe hace daño). ⚙ Automatizado.'},
  {nombre:'Óleo venenoso concentrado', polaridad:'buff', permanente:true, cargas:2, golpe:{fijo:3, efectos:[{nombre:'Envenenar', stacks:3}]},
    detalle:'Sus próximos 2 ataques con arma (peguen o no) suman +3 de daño y Veneno ×3 (el veneno entra si el golpe hace daño). Cada ataque gasta una carga. ⚙ Automatizado.'},
  // 🔥❄⚡🧪☠☀🌑 Arma elemental (2026-10-21, dueño, el Support; 2026-10-31: una sola habilidad, «Arma elemental», que elige el elemento al usarla, +1d6
  // en vez de 1d4, el tóxico con mínimo 2 stacks y dos elementos más, luz y siniestro): durante 3 turnos, cada golpe con esa arma que pega suma +1d6 del
  // elemento (daño directo: solo lo frena la resistencia a ese elemento; no se multiplica con el crítico) y lo de su elemento (lo de la Carga Elemental,
  // sobre esa parte del daño; la luz y lo siniestro, su identidad: Combatiente.identidadElemento). Estos son los estados que deja cada elemento.
  // N22 (dueño, 2026-12-23): ya no dura 3 turnos sino 4 golpes que peguen (`cargas` + `soloSiPega`, Combatiente.golpePego).
  // `golpePorTurnos` (las guardadas de antes): suma a cada golpe sin gastar cargas (Combatiente.gastarCarga). `armaElemental`: una sola a la vez (la nueva reemplaza).
  {nombre:'Arma ígnea', polaridad:'buff', turnos:0, permanente:true, armaElemental:'fuego', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Fuego', dado:'1d6', danoMagico:true, mult:1.5}]},
    detalle:'Su arma arde: cada golpe con esa arma que pega suma +1d6 de daño de fuego, ×1,5 (para arriba). Es daño directo: solo lo frena la resistencia al fuego. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  {nombre:'Arma helada', polaridad:'buff', turnos:0, permanente:true, armaElemental:'hielo', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Hielo', dado:'1d6', danoMagico:true, porDano:{estado:'Escarcha', cada:5, mas1:true}}]},
    detalle:'Su arma congela: cada golpe con esa arma que pega suma +1d6 de daño de hielo y deja Escarcha 1 (y una más cada 5 de daño de hielo que entra). Es daño directo: solo lo frena la resistencia al hielo. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  {nombre:'Arma eléctrica', polaridad:'buff', turnos:0, permanente:true, armaElemental:'rayo', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Eléctrico', dado:'1d6', danoMagico:true, cadena:true}, {nombre:'Parálisis', caras:10, exitos:2, turnos:1}]},
    detalle:'Su arma chisporrotea: cada golpe con esa arma que pega suma +1d6 de daño eléctrico, que salta al rival más cercano (4 casillas o menos) con la mitad de lo que entró, sin repetir, y 20 % de Parálisis 1 turno al golpeado. Es daño directo: solo lo frena la resistencia eléctrica. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  {nombre:'Arma ácida', polaridad:'buff', turnos:0, permanente:true, armaElemental:'acido', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Ácido', dado:'1d6', danoMagico:true, porDano:{estado:'Armadura rota', cada:5, mas1:true}}]},
    detalle:'Su arma corroe: cada golpe con esa arma que pega suma +1d6 de daño de ácido y deja Armadura rota 1 (y una más cada 5 de daño de ácido que entra). Es daño directo: solo lo frena la resistencia al ácido. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  {nombre:'Arma venenosa', polaridad:'buff', turnos:0, permanente:true, armaElemental:'toxico', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Tóxico', dado:'1d6', danoMagico:true, porDano:{...((typeof Combatiente !== 'undefined' && Combatiente.VENENO_POR_DANO) ? Combatiente.VENENO_POR_DANO.arma : {estado:'Veneno', cada:3, min:2})}}]},   // ☠ (los parámetros: Combatiente.VENENO_POR_DANO.arma)
    detalle:'Su arma gotea veneno: cada golpe con esa arma que pega suma +1d6 de daño tóxico y deja Veneno, 1 stack cada 3 de daño tóxico que entra (mínimo 2). Es daño directo: solo lo frena la resistencia tóxica. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  // ☀ La luz deja Marcado (su identidad, como cualquier daño de luz); 🌑 lo siniestro, Herida sombría por 2 turnos (no 1: `identidadTurnos`) y
  // Punto débil 2 turnos (dueño, 2026-10-31: «Herida sombría debe dar punto débil y herida sombría por 2 turnos»).
  {nombre:'Arma luminosa', polaridad:'buff', turnos:0, permanente:true, armaElemental:'luz', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Luz', dado:'1d6', danoMagico:true, luzSanadora:100}]},   // ☀ Luz sanadora 100 % (dueño, 2026-10-31)
    detalle:'Su arma brilla: cada golpe con esa arma que pega suma +1d6 de daño de luz y deja al golpeado Marcado hasta su próximo turno (brilla: no puede entrar en sigilo y se lo ve aunque esté en la niebla). Luz sanadora: quien pega se cura el 100 % de la vida que le saca ese daño de luz (sin pasar su máximo). Contra no-muertos y demonios, ese daño ×1,5. Es daño directo: solo lo frena la resistencia a la luz. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  {nombre:'Arma siniestra', polaridad:'buff', turnos:0, permanente:true, armaElemental:'siniestro', cargas:4, soloSiPega:true, finCombate:true, golpe:{efectos:[{nombre:'Siniestro', dado:'1d6', danoMagico:true, identidadTurnos:2, porDano:{estado:'Punto débil', cada:1, tope:1, turnos:2}}]},
    detalle:'Su arma se cubre de sombra: cada golpe con esa arma que pega suma +1d6 de daño siniestro y, si entra, deja al golpeado con Herida sombría (no se cura con nada) y Punto débil (−1 a su Resistencia a crítico contra todos los Tipos), los dos 2 turnos. A no-muertos y demonios lo siniestro no les hace nada. Es daño directo: solo lo frena la resistencia a lo siniestro. Dura 4 golpes que peguen (o hasta que termine el combate); otra arma elemental la reemplaza. ⚙ Automatizado en el duelo.'},
  // 🛡 Escudo elemental (dueño, 2026-11-06; vtt-hexgrid/js/106): un anillo de su elemento alrededor de quien lo lleva, 2 turnos suyos; quien quede
  // pegado recibe 1d6 de ese elemento con lo suyo (el mismo golpe que el Arma elemental del mismo elemento). `escudoElemental`: uno solo a la vez.
  {nombre:'Escudo ígneo', polaridad:'otro', turnos:2, escudoElemental:'fuego', detalle:'Lo rodea un anillo de fuego en las 6 casillas de al lado, que lo sigue: quien quede pegado (cada vez que entra al anillo o el anillo le llega, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 de fuego ×1,5. A él no lo quema. Daño directo: solo lo frena la resistencia al fuego. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo). Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  {nombre:'Escudo helado', polaridad:'otro', turnos:2, escudoElemental:'hielo', detalle:'Lo rodea un anillo de escarcha en las 6 casillas de al lado, que lo sigue: quien entra al anillo (cada vez que entra, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 de hielo y Escarcha 1 (una más cada 5 de daño). La Escarcha (−1 No2, y uno más cada 5 de daño) se resiste con Res.Esp contra el Ef.Esp de quien lo tiró: si resiste, nada de Escarcha (el daño entra igual). A él no le hace nada. Daño directo: solo lo frena la resistencia al hielo. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo). Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  {nombre:'Escudo eléctrico', polaridad:'otro', turnos:2, escudoElemental:'rayo', detalle:'Lo rodea un anillo de chispas en las 6 casillas de al lado, que lo sigue: quien entra al anillo (cada vez que entra, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 eléctrico, que salta al más cercano del bando del primer golpeado con la mitad (en un charco, a cualquiera parado en él) (solo a los de afuera del anillo: nunca a otro que ya recibió el golpe del escudo), y 20 % de Parálisis 1 turno (que se resiste con Res.CC contra el Ef.Esp de quien lo tiró; el daño y el salto entran igual). A él no le hace nada. Daño directo: solo lo frena la resistencia eléctrica. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo), salvo el agua: el salto por un charco llega a todos los que estén parados en él. Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  {nombre:'Escudo ácido', polaridad:'otro', turnos:2, escudoElemental:'acido', detalle:'Lo rodea un anillo de ácido en las 6 casillas de al lado, que lo sigue: quien entra al anillo (cada vez que entra, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 de ácido y Armadura rota 1 (una más cada 5 de daño). A él no le hace nada. Daño directo: solo lo frena la resistencia al ácido. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo). Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  {nombre:'Escudo venenoso', polaridad:'otro', turnos:2, escudoElemental:'toxico', detalle:'Lo rodea un anillo de miasma en las 6 casillas de al lado, que lo sigue: quien entra al anillo (cada vez que entra, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 tóxico y Veneno (1 stack cada 3 de daño, mínimo 2). A él no le hace nada. Daño directo: solo lo frena la resistencia tóxica. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo). Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  {nombre:'Escudo luminoso', polaridad:'otro', turnos:2, escudoElemental:'luz', detalle:'Lo rodea un anillo de luz en las 6 casillas de al lado, que lo sigue: quien entra al anillo (cada vez que entra, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 de luz y queda Marcado; quien lleva el escudo se cura lo que le saca (Luz sanadora). Contra no-muertos y demonios, ×1,5. Daño directo: solo lo frena la resistencia a la luz. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo). Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  {nombre:'Escudo siniestro', polaridad:'otro', turnos:2, escudoElemental:'siniestro', detalle:'Lo rodea un anillo de sombra en las 6 casillas de al lado, que lo sigue: quien entra al anillo (cada vez que entra, y al empezar su turno pegado; moverse adentro no cuenta) recibe 1d6 siniestro, Herida sombría y Punto débil 2 turnos (a no-muertos y demonios no les hace nada). A él no le hace nada. Daño directo: solo lo frena la resistencia a lo siniestro. Solo afecta a los del bando contrario a quien tiró el escudo (sin fuego amigo). Dura 2 turnos suyos. ⚙ Automatizado en el mapa.'},
  // 🪓 Golpe anunciado (2026-10-21, dueño: El que avisa no traiciona / Zarpazo erguido): lo carga un turno a la vista de todos; en su próximo turno
  // lo descarga (vtt-hexgrid/js/63). Se va al empezar su turno (pasa a `sc.golpeListo`); se corta si le entran 10 de daño o más mientras lo carga
  // (`cortaDano`, la cuenta en `danoRecibido`: vtt-hexgrid/js/10; dueño, 2026-10-21: «que no se corte con cualquier daño»).
  // Carga arcana (2026-10-24, dueño: la Descarga arcana del Mago; «si lo empieza a cargar estando cubierto por la niebla, se revela su ubicación: una luz recubre al creep,
  // como si quedara marcado»): el golpe anunciado de un hechizo, con `marcado` (brilla y se lo ve a través de la niebla) mientras carga.
  {nombre:'Carga arcana', polaridad:'buff', turnos:0, permanente:true, alEmpezarTurno:true, golpeAnunciado:true, cortaDano:10, marcado:true,
    detalle:'Junta energía a la vista de todos: una luz lo recubre (brilla y se lo ve aunque esté en la niebla, como Marcado) y en su próximo turno la descarga (Descarga arcana). Si mientras la carga le entran 10 de daño o más (sumando los golpes), se le corta. ⚙ Automatizado (vtt-hexgrid/js/63).'},
  {nombre:'Golpe anunciado', polaridad:'buff', turnos:0, permanente:true, alEmpezarTurno:true, golpeAnunciado:true, cortaDano:10,
    detalle:'Carga un golpe a la vista de todos: en su próximo turno descarga un ataque con +3 dados del Tipo de su arma, que no se puede parrear y empuja 2 casillas (cuesta los No2 del ataque y 3 SP). Si su objetivo está pegado y se aleja, se lo come de oportunidad (los No2 de una oportunidad y los 3 SP). Si mientras lo carga le entran 10 de daño o más (sumando los golpes), se le cae el golpe. ⚙ Automatizado en el mapa.'},
  // 🎯 Apuntando a la cabeza (2026-10-21, dueño, el Apuntar a la cabeza de los creeps): su próximo disparo +2 PdG, Crítico frecuente +1 y Crítico potente +1
  // (`apunta`, lo suma el mapa: vtt-hexgrid/js/35); se gasta al disparar y se pierde si le entra daño (`pierdeAlDano`, js/10).
  {nombre:'Apuntando a la cabeza', polaridad:'buff', turnos:0, permanente:true, apunta:{pdg:2, crit:1, critpot:3}, pierdeAlDano:true, cierraTurno:true,   // `cierraTurno` (dueño, 2026-12-22): la habilidad que lo pone termina el turno (CreepAcciones.cierraTurno)
    detalle:'Apunta con calma: su próximo disparo con un arma a distancia suma +2 a la Probabilidad de Golpe, Crítico frecuente +1 y Crítico potente +3. Se gasta al disparar; si antes le hacen daño (que le llegue a la vida), pierde la puntería. ⚙ Automatizado en el mapa.'},
  // 🎯 Presa (2026-10-21, dueño, el Disparo señalador; después, el Señalar la presa del Support): Evasión −1 (un mod: vale contra todo) y +2 al daño de
  // quien lo ataque siendo su rival (`presa`: lo suma el duelo, comun/duelo.js; lo detecta el mapa, vtt-hexgrid/js/13). Va junto con el Marcado.
  {nombre:'Presa', polaridad:'debuff', turnos:2, presa:2, mods:[{stat:'eva', val:-1}],
    detalle:'Lo señalaron: su Evasión baja 1 y todo el que lo ataca le hace +2 de daño (con arma o con una habilidad que haga daño). Dura 2 turnos; volver a señalarlo lo renueva. Con otra Presa encima, vale solo la más fuerte (el daño y la Evasión). ⚙ Automatizado en el mapa.'},
  // 🎯 La del Support (2026-10-25, Señalar la presa; dueño: «menos 2 a Evasión y más 4 al daño»). `presa` = cuánto daño de más le hacen (js/13 presaContra).
  // ✨ La Lanza de luz del Mago (hoy Lanza arcana, 2026-10-25, dueño: «que además deje un estado de −2 a la resistencia especial»; 2 turnos).
  {nombre:'Deslumbrado', polaridad:'debuff', turnos:2, mods:[{stat:'resmg', val:-2}],
    detalle:'La luz lo dejó encandilado: su Resistencia especial baja 2 (le cuesta más resistir maldiciones, controles y todo lo que se tira contra su Res.Esp). Dura 2 turnos; volver a deslumbrarlo lo renueva. ⚙ Automatizado.'},
  {nombre:'Presa señalada', polaridad:'debuff', turnos:2, presa:4, mods:[{stat:'eva', val:-2}],
    detalle:'Lo señalaron para que todos vayan por él: su Evasión baja 2 y todo el que lo ataca le hace +4 de daño (con arma o con una habilidad que haga daño). Dura 2 turnos; volver a señalarlo lo renueva. Con otra Presa encima, vale solo la más fuerte (el daño y la Evasión). ⚙ Automatizado en el mapa.'},
  {nombre:'Marcado', polaridad:'debuff', turnos:3, marcado:true,
    detalle:'Lo marcaron: brilla y se lo ve siempre, aunque vuelva la niebla de guerra o esté en una nube de niebla, y no puede esconderse (si estaba en sigilo, sale). Se resiste con Res.Esp. ⚙ Automatizado.'},
  // 🐞 Vaquita de San Antonio (dueño, 2026-11-10: «mientras lo tengas activo, el primer debuff que te entre se cancela automáticamente»): el consumible y
  // el anillo (por combate). Lo cancela Combatiente.agregarEstado cuando el estado malo viene de otro (`{vaquita: true}`), comun/combatiente.js.
  {nombre:'Vaquita de San Antonio', polaridad:'buff', permanente:true, vaquita:true,
    detalle:'Una vaquita de San Antonio revolotea alrededor: el primer estado malo que le ponga otro no entra, y la vaquita se va volando. No frena el daño ni lo que se pone uno mismo.'},
];

/* ⭐ El core de «+ Estado» y la duración estándar de cada uno (dueño, 2026-12-01; docs/estados-core-propuesta.md y docs/estados-duracion-propuesta.md).
   ESTADOS_CORE: los que tienen más sentido en el juego, por grupo (el resto sigue existiendo y funcionando cuando un ítem o una habilidad lo pone).
   ESTADOS_DURACION: la duración estándar: con ese número viene el recuadro de los turnos al ponerlo a mano (se puede cambiar) y es la que pone la
   Varita de la timba (sin preguntar). {turnos} | {stacks} (el Veneno, que se va con sus stacks) | {sinTurnos: 'hasta …'} (no se mide en turnos);
   `escudo`: la cantidad de la Vida extra y del Escudo especial. */
const ESTADOS_CORE = {
  'Daño o cura por turno': ['Veneno', 'Sangrado', 'Quemadura', 'Regeneración'],
  'No deja actuar o controla': ['Stun', 'Sueño', 'Pajaritos', 'Parálisis', 'Confusión', 'Miedo', 'Provocado', 'Silencio', 'Ceguera', 'Inmovilizado', 'Sentado'],
  'Debilidades': ['Lento', 'Rengo', 'Lisiado', 'Escarcha', 'Debilitado', 'Cansado', 'Exhausto', 'Marcado', 'Maldito', 'Mala sombra', 'Sanguijuela',
    'Malviaje de floripondio', 'Herida sombría', 'Coraza maldita', 'Vida máxima −', 'Débil a un elemento'],
  'Buffs': ['Endurecido', 'Hypeado', 'Bendecido', 'Afortunado', 'Espinas', 'Espejo', 'Vida extra', 'Vida máxima +', 'Escudo especial', 'Invulnerable',
    'Inmunidad a CC', 'Vaquita de San Antonio', 'Arma bendecida', 'Piel de hierro', 'Pila pila', 'Resistente a un elemento', 'Inmune a un elemento'],
};
const ESTADOS_DURACION = {
  'Veneno': {stacks: 4}, 'Sangrado': {turnos: 3}, 'Quemadura': {turnos: 3}, 'Regeneración': {turnos: 3},
  'Stun': {turnos: 1}, 'Sueño': {turnos: 2}, 'Pajaritos': {turnos: 2}, 'Parálisis': {turnos: 1}, 'Confusión': {turnos: 2}, 'Miedo': {turnos: 2},
  'Provocado': {turnos: 1}, 'Silencio': {turnos: 2}, 'Ceguera': {turnos: 1}, 'Inmovilizado': {turnos: 1}, 'Sentado': {sinTurnos: 'hasta que se levante'},
  'Lento': {turnos: 2}, 'Rengo': {turnos: 2}, 'Lisiado': {turnos: 2}, 'Escarcha': {turnos: 2}, 'Debilitado': {turnos: 2}, 'Cansado': {turnos: 2},
  'Exhausto': {turnos: 1}, 'Armadura rota': {sinTurnos: 'hasta que la reparen'}, 'Marcado': {turnos: 2}, 'Maldito': {turnos: 2}, 'Mala sombra': {turnos: 2},
  'Sanguijuela': {turnos: 3}, 'Malviaje de floripondio': {turnos: 2}, 'Herida sombría': {turnos: 1}, 'Coraza maldita': {turnos: 3},
  'Aguante': {sinTurnos: 'hasta su próximo turno'}, 'Acelerado': {turnos: 1}, 'Endurecido': {turnos: 2}, 'Hypeado': {turnos: 2}, 'Bendecido': {turnos: 2},
  'Afortunado': {turnos: 2}, 'Espinas': {turnos: 3}, 'Espejo': {turnos: 3}, 'Vida extra': {turnos: 3, escudo: 10}, 'Escudo especial': {turnos: 3, escudo: 10},
  'Invulnerable': {turnos: 1}, 'Inmunidad a CC': {turnos: 2}, 'Vaquita de San Antonio': {sinTurnos: 'hasta que frene un estado'}, 'Arma bendecida': {turnos: 2},
  'Piel de hierro': {turnos: 2}, 'Pila pila': {turnos: 1},
  'Vida máxima +': {turnos: 3}, 'Vida máxima −': {turnos: 3},
  'Débil a un elemento': {turnos: 3}, 'Resistente a un elemento': {turnos: 3}, 'Inmune a un elemento': {turnos: 3},
};


// La lista en la forma de la ficha: `hpturno`/`stacksturno`, y Armadura rota con su −1 Defensa como mod.
function estadosPresetFicha(){
  return ESTADOS_PRESET.map(p => {
    const {hpTurno, stacksTurno, ...resto} = structuredClone(p);
    const f = {...resto};
    if(hpTurno !== undefined) f.hpturno = hpTurno;
    if(stacksTurno !== undefined) f.stacksturno = stacksTurno;
    if(f.armaduraRota && !(f.mods || []).some(m => m.stat === 'def')) f.mods = [...(f.mods || []), {stat:'def', val:-1}];
    return f;
  });
}

// La lista en la forma de un creep (gm-tools, EstadosAplicar): con los valores por defecto que espera un estado de creep.
function estadosPresetCreep(){
  return ESTADOS_PRESET.map(p => ({stacks: 1, hpTurno: 0, ...structuredClone(p)}));
}
