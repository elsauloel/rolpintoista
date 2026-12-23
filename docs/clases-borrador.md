# Clases — borrador de trabajo

**Cada skill que queda ✅ se carga también en `comun/skills-clase.js`** (el pool que la ficha ofrece en "+ Habilidad → De clase"); el resto sigue acá.

Transcripción de `00-clases.pdf` (**segunda versión**, la iteración más
parecida al sistema actual) para revisarla **clase por clase, skill por
skill**. Cuando una skill queda cerrada se marca ✅ y se reescribe con los
costos nuevos; lo que sigue con ⏳ está tal cual venía del PDF.

La primera versión del PDF (Acciones/Bonos) se descartó; de ella solo
quedan las reglas generales de abajo y las tarjetas del Debuffer, que ya
estaban en este mismo formato.

## Reglas de clase (decididas)

- Al armar el personaje se elige **una clase**.
- Skill **prefabricada de cualquier clase** (la tuya o de otra): cuesta **1 punto de Job**.
- Skill **custom** (inventada de cero): cuesta **2 puntos de Job**.
- (Cambio 2026-09-19: antes era 1 de tu clase / 2 de otra / 3 custom.)
- **+ Habilidad** en la ficha pregunta primero "De clase" o "Custom" (2 de Job); "De clase" deja elegir la clase y agregar las skills ya cargadas, siempre con Job 1. Además del pool, se puede crear una propia (Custom).

Hoy la ficha tiene Clase como texto libre (se compara con el nombre de la clase, sin tildes ni mayúsculas) y cada pasiva con Job
cuesta 1 por defecto (`jobBudget`, 3 puntos + 3 por nivel).

## Reglas generales (decididas)

- **SP**: 1 Esp = 3 SP. Va a tener una regeneración base por turno según
  Esp (en definición). Los costos se revisan cuando esté definida.
- **Peso** del arma = cantidad de dados de daño; **Tipo** = caras.
  "T4 P1" = Tipo 4, Peso 1 (1d4). **Amplificar** el daño = dados de más
  (en la ficha, `danoAmplificado` ya suma dados).
- **Flash** = no cuesta Nitros y se puede usar durante el turno de
  cualquier jugador. Se declara cuando el que tiene el turno anuncia una
  acción, **antes** de que tire los dados (nunca después de ver el
  resultado).
- **Espameable**: se puede repetir en el turno; el límite lo ponen los
  Nitros.
- **Costo en No2 por defecto** (2026-09-20): si el texto de una skill no dice cuántos No2 cuesta, cuesta **1**; si está vinculada a un ataque, cuesta lo que cuesta ese ataque (Tipo ÷ 2 el primero del turno con el arma, Tipo completo después). "Flash" o un "No2: 0" explícito son la excepción.
- **Costo "Ataque"**: la skill cuesta los Nitros del ataque que
  corresponda en ese turno con esa arma (Tipo ÷ 2 si es el primero, Tipo
  completo después) y cuenta como ataque del turno. En la ficha se usa con
  **Ejecutar**, y hace lo mismo que el botón Atacar (cobra los Nitros y
  tira PdG) más el efecto de la skill.
- **A definir en mesa**: si una duda no se cierra en la revisión, la skill
  lleva una nota "⚖ A definir en mesa" que tiene que verse en su tarjeta
  para todos, así se decide entre todxs la próxima vez que aparezca en
  una partida.
- **Causa fatiga**: pendiente, el usuario lo define con el grupo.

## Cómo leer esta versión (a confirmar)

- **Número azul** de cada tarjeta = costo en **SP**.
- **NO2: (N)** = costo en Nitros. Las que no lo dicen: si son un ataque,
  costo "Ataque"; si no, sin definir.
- En Mago aparece "NO2: (3) / (1 + 1B)": lo segundo es la notación vieja
  (Acciones + Bonos); vale lo primero.
- **Flash (SP x 2)**: Flash que cuesta el doble de SP. Choca con la regla
  de Flash en un caso: **Parry** dice "NO2: 1" y Flash.
- **Tipo de efecto (stat del que lo usa / stat del que resiste)**:
  Hechizo (PG: Esp · Daño: Esp), Onda expansiva (Fuerza / Constitución),
  Maldición (Esp / Res.M).
- **Esp / Especial**: el atributo Especial de la ficha (ex Inteligencia,
  renombrado — ver `ficha-personaje/CLAUDE.md`). Todo lo que decía "Int"/
  "Inteligencia" en el PDF viejo pasó a "Esp"/"Especial" acá. **SP**
  (Special Power) es otra cosa, siempre se abrevia "SP", nunca "Esp".
- **Critical Matters**: si el ataque es crítico, el efecto cambia.
- Sin mecánica hoy: Lento, Acumulable, crítico mejorado, true damage,
  holy, dodge roll, cooldown del arma, Percepción, stacks de veneno.

## Warrior ✅ (auditado entero, 2026-12-12; nivel 2 decidido y programado, P464 — el detalle de cada una, en `nv2` de comun/skills-clase.js)

1. ✅ **Arte de la guerra** — **Flash (a confirmar).** **SP:** 2. +2 a una
   sola tirada de PdG, Parry, Bloqueo o Daño. No se puede usar más de una
   vez sobre la misma tirada.
   ⚖ A definir en mesa: ¿se puede usar en todas las tiradas que quieras
   dentro del mismo turno, o una sola vez por turno?
2. ✅ **Amplificar daño** — **No2:** ataque. **SP:** X (máx. 3).
   **Espameable.** Ataque con +X dados de daño del Tipo del arma.
3. ✅ **Sacadito** — **SP:** 4, sin No2, una vez por turno (dueño, 2026-12-12, P464: «Sacadito A, con coste 4»). Este turno, 10 No2 de más que
   solo pagan ataques con la misma arma (la primera con la que ataque); lo que sobra se pierde al terminar el turno. ⚙ Automatizado (estado
   «Sacadito»). Original: «Recibe 10 Nitros que puede utilizar en ataques consecutivos iguales…».
4. ✅ **Cañón Vasco** — **No2:** 1 (salto y onda). **SP:** 2 + X (X hasta
   Fue). Salta X casillas; si cae sobre un enemigo, lo empuja 1 casillero.
   Al caer, los enemigos adyacentes (flor de 1, no afecta aliados) reciben
   X + una tirada de Fuerza de daño de onda expansiva; se defienden con
   Constitución (a confirmar). Puede además atacar a un objetivo al caer
   (pagando ese ataque) con +X de daño fijo.
5. ✅ **Carga** — **No2:** X (1 por casillero) + los del ataque del final.
   **SP:** X, sin tope (a confirmar si X tiene tope). Avanza X casilleros en
   línea recta y al final ataca con +X de daño fijo y +X a la PdG.
6. ✅ **Estoicismo** — SP 2, No2 0, Flash (dueño, 2026-09-27: se puede usar en el turno de cualquiera, sin costo de No2; ese es el punto de Flash). **+1 a cada Resistencia a crítico** (todos los Tipos) durante **2 turnos** (automático, `efectoMods`). **+2 a la Defensa por cada enemigo adyacente**, sin tope (✋ a mano: no hay forma de que la ficha sepa cuántos enemigos tenés al lado sin el mapa, así que se ajusta a mano en el estado al usarla; no se recalcula si se mueven).
7. ✅ **Remolino** — **SP:** 3. **No2:** lo de un ataque con tu arma (cuenta como ese ataque). Girás y le pegás a **todos los enemigos de al
   lado** (flor de diámetro 3): una sola tirada de PdG contra la Evasión de cada uno, el daño de tu arma menos su Defensa. **Antes de pegar podés
   moverte 1 casilla, gratis**: alcanza a los de al lado de las dos posiciones (a cada uno una vez). Quien gana su Evasión no recibe nada (**sin
   dodge roll**, a diferencia de Daño en área del Tanque). ⚙ Automatizado en el mapa; ✋ a mano las trampas y zonas de la casilla de llegada.
   *(Auditada 2026-10-13 con el dueño; original: «Remolino [3] — Ataque que daña a todos los objetivos adyacentes. Puede desplazarse una casilla;
   si lo hace, cuenta las áreas de efecto de ambas posiciones. Repetirlo de inmediato ignora el cooldown del arma.» Lo de repetirla barata no se
   conservó.)*
8. ❌ **Parry** — **retirada del pool** (dueño, 2026-10-13: «este skill es obsoleto»). El Parry ya es de todos (en el duelo, con
   arma o escudo, pagando su No2). Original: «Parry [2] — NO2: 1. Cooldown: 1. Flash. Reemplaza la EV por PG en una tirada de
   evasión. El que tenga el arma más pesada tiene una bonificación igual a la diferencia en el peso de las armas.» Se descartó
   también quedarse solo con el bono por diferencia de Peso como pasiva («Parry del maestro»).
9. ✅ **Contraataque** — **SP:** 2, siempre (se usa en turno ajeno) **+ el No2 de un primer ataque** con el arma. Al ganar con la
   **Evasión**, contraataca a quien lo atacó, **si lo alcanza** con su arma (cuerpo a cuerpo hasta donde llegue; a distancia, su Rango). Suma
   el PdG de contraataque y no cuenta como ataque del turno. **Sin límite**, mientras alcancen el SP y los No2. ⚙ El duelo lo ofrece al
   esquivar (mide la distancia al elegir la Evasión), cobra y abre el duelo nuevo. *(Auditada 2026-10-13 con el dueño; original:
   «Contraataque [2] — Permite realizar un ataque de oportunidad después de esquivar un ataque.»)*

## Asalto ✅ (auditado entero, 2026-12-12, P465; nivel 2 hecho, P466)

**Nivel 2 (P466, 2026-12-12)** — se sube desde la ficha («⬆ Nivel 2»):
Dash 4 casillas y atraviesa hasta 2 enemigos (4 SP, 1 No2) · Lisiar: Lesión −2 por 3 turnos, −4 con crítico (3 SP) · Tajear: Sangrado 4 ×3 turnos,
6 con crítico, Perfora 2 (4 SP) · Envenenar arma: 3 cargas y Veneno ×4 (3 SP) · Backstab: +8, Crítico frecuente +1, Crítico potente +2 (3 SP) ·
Degollar: sin Expuesto, −3 a Evasión, Parry y Bloqueo hasta tu turno (7 SP) · Sprint: 5 casilleros (3 SP, 2 No2) · Tronco de huída: +3 y dodge roll
de 3 (3 SP) · Ojo de asesino: +2 PdG, +4 daño, Crítico frecuente +1, Crítico potente +4 (4 SP) · Bomba de humo: mueve 4 y +2 a la PdG del próximo
ataque (3 SP, 3 No2) · Bolsillo ajeno: +2 a la tirada, 2 unidades y el doble de oro cuando hay oro (3 SP, 2 No2).

1. ✅ **Dash** — SP 3, No2 1 (fijo: cubre todo el desplazamiento, no por
   casillero — la gracia de la skill, confirmado por el dueño 2026-09-27).
   Avanza 3 casilleros en línea recta (4 si atraviesa a un enemigo, a
   mano); como el mapa no tiene un modo "varios casilleros por un No2
   fijo", el desplazamiento se hace con 🦶 Mover libre (gratis) — el 1 No2
   ya lo cobra la skill al ejecutarla. Automático: **+2 fijo a Parry**
   hasta el comienzo de su próximo turno (`efectoMods`, 1 turno). A mano:
   atacar a quien atravesó cuesta aparte con Atacar de siempre (los No2
   del ataque van separados, "más los del ataque" — no están incluidos en
   el 1 No2 de la skill); se cancela si pierde una tirada de Parry o
   Bloqueo en el camino.
2. ✅ **Lisiar** — **SP:** 2 y lo de un ataque. Crítico frecuente +1 y Crítico potente +4; Lesión −1 PdG 2 turnos (con crítico, −2). *(Cerrada tal cual, dueño 2026-12-12, P465.)* Original: [2] — Ataque con +1 al crítico. Causa lesión de -1 de PG al
   objetivo durante 2 turnos. *Critical Matters:* si es crítico, cambia
   el efecto a -2 fijo a la PG por 2 turnos.
3. ✅ **Tajear** — **No2:** ataque. **SP:** 3. Ataque con tu arma con +1 al
   Crítico frecuente (solo ese golpe). Si pega: Sangrado de 3 por turno, 3
   turnos. *Critical Matters:* si es crítico, en vez de eso Sangrado de 5 por
   turno, permanente hasta curarse. Se acumula como cualquier Sangrado.
   *(Auditada 2026-10-10 con el dueño: las «heridas» son Sangrado; números
   del original; Perfora 1 para que el Sangrado entre siempre (con la regla de la Perfora del mismo día: 1 punto del golpe pasa siempre la Defensa). De paso: un efecto de Critical Matters con el mismo nombre
   que uno de siempre lo reemplaza — antes se sumaban.)*
4. ❌ **Invi** — **retirada** (dueño, 2026-12-12, P465): en su lugar, la **Bomba de humo** (11), que pasa a mover 3 casillas como la de los creeps.
   Original: «Invi [5] — Invi × 2 turnos. Se detecta con Percepción…».
5. ✅ **Envenenar arma** — **SP:** 2. **No2:** 0. Tus próximos 2 ataques con
   arma (peguen o no) suman +3 de daño y Veneno ×3 (entra si el golpe hace
   daño). Cada ataque gasta una carga; usarla de nuevo vuelve a 2 cargas.
   *(Auditada 2026-10-10 con el dueño. Cuenta: ~9 de daño extra esperado,
   un poco arriba de Tajear (~7, 3 SP); la otra opción, +1 No2 y Perfora 1 con
   cargas que se gastan solo al pegar, daba ~23 y se descartó. Primera skill
   con «cargas», la mecánica que usan también los óleos.)*
6. ✅ **Backstab** — **SP:** 2 y lo de un ataque. Solo desde la espalda del rival (con o sin Sigilo; si no, el mapa avisa y deja seguir): +5 al daño y
   Crítico frecuente +1, más el bono de siempre por la espalda. *(Auditada 2026-12-12, P465; original: «+5 daño fijo, ignora 1 de Resistencia a crítico».)*
7. ✅ **Degollar** — **SP:** 7. **No2:** los de un ataque. Ataque con tu arma con
   +4 PdG, +7 de daño, +1 al Crítico frecuente y +1 al Crítico potente (solo
   en este golpe). Al resolverse, se termina tu turno y pasás al final del
   orden de turnos (en esa ronda no te vuelve a tocar). Hasta que empieza tu
   próximo turno quedás **Expuesto** (estado nuevo): la Evasión a la mitad y
   ninguna reacción que cueste No2 (ni Parry ni Bloqueo, ni oportunidad, ni
   contraataque, ni dodge roll). *(Auditada 2026-10-10 con el dueño: los
   números vienen del sistema anterior y se dejaron, abiertos a revisarse;
   regla nueva del orden de turnos: quien ya jugó la ronda no repite aunque
   algo lo mueva más abajo.)*
8. ✅ **Sprint** — **SP:** 2. **No2:** 1 (desde el 2026-12-12, P466; antes 1 SP y 2 No2). Los **próximos 3 casilleros** que camines en este turno **ya están pagos** (arrastrás el token como
   siempre, por donde quieras). Solo pagás lo que sumen **Rengo o el terreno lento**, y alejarte de un rival **le da su ataque de oportunidad**.
   **Una vez por turno** (si la usás otra vez, avisa y deja seguir). ⚙ Automatizado: el estado Sprint y el mapa descuenta los casilleros.
   *(Auditada 2026-10-13 con el dueño; original: «Sprint [1] — 2 No2: avanza 3 casillas.»)*
9. ✅ **Tronco de huída** — **SP:** 2 (⚡ Flash; 2 también en turno ajeno, decisión del dueño, en duda para el grupo: P193). **No2:** 0.
   Al defenderte con Evasión (duelo o área), +2 a esa tirada; si ganás, dodge
   roll: hasta 2 casilleros pagando sus No2, sin ataque de oportunidad, aunque
   el ataque no lo dé (golpe directo, cono, onda). *(Auditada 2026-10-10 con el
   dueño: el «giro» es el dodge roll.)*
10. ❌ **Robar SP** — sale del Asalto (dueño, 2026-12-12, P465): pasa a ser la pasiva para todos **Drenar esencia** (cada crítico tuyo le roba 2 SP al golpeado y te los pasa; 1 de Job). Original: «[1] — Gana 2 SP por cada crítico obtenido».
11. ✅ **Bomba de humo** — **SP:** 3. **No2:** 3. Reventás una bomba a tus pies: una nube de humo de diámetro 3 (7 casillas) por 1 turno, que tapa la vista
    desde afuera; entrás en **Sigilo** aunque te estén mirando (el que está pegado a vos, adentro del humo, te sigue viendo y te descubre); y te movés
    **hasta 3 casillas gratis** (2 hasta el 2026-12-12), sin ataques de oportunidad. ⚙ Automatizado. *(Skill nueva, 2026-10-26: la Bomba de humo de los creeps, que el dueño
    quiso también para el Asalto; la de clase, 2 casillas en vez de 3.)*

## Tanque ✅ auditado entero (2026-12-12)

Estados que define la clase:
- **Pajaritos**: reduce a la mitad todas las tiradas de DES, ESP y AGI.
- **Sentado** (definición del 2026-09-24, de Sonic Boom): la Evasión se parte a la mitad, no puede atacar y no puede hacer dodge roll. No vence solo: levantarse cuesta 1 No2.

1. ✅ **Blindaje** — **Flash (SP x 2:** cargada con SP 1; en turno ajeno
   cuesta el doble, 2 SP, a mano). **No2:** 0. **SP:** 1. Solo sobre sí mismo. Aplica
   el estado **Barrera** (barra 🛡 de 8, como el Escudo mágico, hasta el
   próximo Mantenimiento): absorbe 8 de la próxima fuente de daño; si hace
   más, el resto entra normal.
2. ✅ **Shockwave** — SP 3, No2 0 (Flash: SP x 2 = el doble, 6 SP en turno ajeno, a mano). Onda expansiva alrededor de quien la usa
   (radio 1, sin marcar centro): tira **Fuerza** una sola vez; cada **enemigo** adyacente tira **Constitución** por
   separado y **quien pierde** queda en **Pajaritos** (PdG y Evasión a la mitad) por **2 turnos**. *(Auditada
   2026-09-28 — primera skill con el objetivo "onda alrededor de quien la usa" del 🎯 (`duelo: {objetivo:'onda',
   radio:1, tira:'fue', contra:['con'], efectos:[Pajaritos 2t]}`, ver `comun/CLAUDE.md`): reusa la cascada de los
   hechizos de área pero sin marcar centro y sin dodge roll — la tirada, la resistencia de cada enemigo y el
   Pajaritos quedan del todo automatizados en el duelo; solo el costo extra de usarla en turno ajeno (Flash) sigue
   a mano.)*
3. ✅ **Aura de espinas** — SP 1, No2 1 (regla general: sin dato, 1). Deja sobre uno mismo el estado **Espinas** por 1 turno (hasta el comienzo del próximo turno). Espinas (2026-09-24): devuelve al atacante **1/4 (25 %) del daño CRUDO** del golpe (antes de Defensa y escudos), **solo cuerpo a cuerpo**, **redondeado hacia arriba**, como daño directo (true damage); aplicarlo es **a mano**. Reemplaza al 50 % que tenía el estado.
4. ✅ **Recuperación** — SP 1, No2 2. Cura **9 HP fijos** sobre uno mismo, sin pasar el HP máximo; se puede usar con el HP lleno (gasta igual). Automatizada con el campo `curaHp` de la habilidad (2026-09-20).
5. ✅ **Sonic Boom** — SP 2, No2 0 (Flash: SP x 2 = el doble, 4 SP en turno ajeno, a mano; ¿tiene sentido en turno ajeno? → pregunta P109). Golpea el piso: al ejecutar tira **Fuerza** (automático) y el mapa **dibuja 3 segundos el cono al frente** (el mismo de 16 casillas de la detección del sigilo, `zonaMapa: 'cono'`). Cada **enemigo** del cono tira **Constitución** (a mano); si el atacante gana, el defensor pierde **1 + la diferencia** en No2 (a mano) y, si se queda sin No2, queda **Sentado**. Empate o pérdida: no pasa nada. (2026-09-24) **Actualización (dueño, 2026-12-12):** tira **Fuerza contra la Res.CC** (no Constitución) y el que pierde pierde **1 No2 + 1 por cada 2 de diferencia** (`no2DifCada: 2`). ⚙ Todo automatizado en el duelo.
6. ✅ **Piel resistente** — SP 5, No2 1 (regla general). Estado de 2 turnos sobre uno mismo: Defensa +5, Res. Mágica +5 y +1 a cada resistencia a crítico (Tipo 4 a 12). Confirmado por el dueño el 2026-09-24 (el +1 a los críticos y los 2 turnos).
7. ✅ **Daño en área** — SP 2, No2 = **un ataque** (`ATAQUE`, cuenta como ese ataque). Ataque con el arma que golpea a **todos los enemigos adyacentes al tanque** (flor de radio 1 centrada en quien la ejecuta; el ejecutor no se afecta; solo enemigos). Automático: costo, tirada de PdG y el mapa dibuja la flor 3 segundos (`zonaMapa: 'flor'`, `zonaRadio: 1`); el daño va con el 🎲 (a mano). Los afectados pueden **esquivar con dodge roll** (a mano). ¿Se esquiva normal o exige dodge roll? ¿Se puede parrear? → P110. (2026-09-24)
8. ✅ **Takle** — SP 3, No2 0 en el ataque (Flash; el desplazamiento **sí gasta** los No2 normales: 1 por casillero, hasta 2). Automático: cobra el SP y tira **PdG +1** (`tiradaStat: 'pdg'`, `tiradaBono: 1`). Ataque normal: el objetivo puede **esquivar pero no parrear**. Si conecta y el tanque gana **Constitución vs Constitución** (a mano): el objetivo pierde 2 No2 y es empujado 2 casillas; si Takle se usó **durante el turno del enemigo**, además se interrumpe su turno y pasa al final de la iniciativa (si ya era el último, lo pierde). Lo demás, a mano. (2026-09-24; el 'si conecta' es interpretación, confirmar)
9. ✅ **Taunt** — SP 1, No2 1 (dueño, 2026-09-27: cuesta un Nitro). Duelo de habilidad (`comun/skills-clase.js`, `duelo: {objetivo:'enemigo', tira:'pdgmg', contra:['resmg'], alcance:'rango'}`): tira **PdG.Esp +1** contra el **Res.Esp** del objetivo (cambiado el mismo día de Especial vs Especial a PdG.Esp vs Res.Esp), dentro de su **Rango** (Destreza — no cuerpo a cuerpo). Empate: la regla general del juego. Si gana, aplica el estado **Provocado** (2 turnos, control — lo reducen Resistencia a CC e Inmunidad a CC): mientras dure, si el objetivo ataca, tiene que elegir a quien lo provocó, si puede llegar (✋ a mano — es conceptual, no se automatiza). Se juega igual que un ataque: cuadro del duelo visible para toda la mesa, con su botón «Aplicar» en el paso de efectos. **PdG.Esp / Res.Esp** son los nombres nuevos (2026-09-27) de **PdG.Mg / Res.Mg** — los ids no cambiaron (`pdgmg`, `resmg`). **Hoy (dueño, 2026-12-12):** tira **PdG.Esp + su nivel** contra la Res.Mt (`tiraBonoNivel`).
10. ✅ **Miti-Miti** — **SP:** 2. **No2:** 1. Marcás a un aliado **a la vista** (dentro de tu Rango): hasta que **empieza tu próximo
    turno**, de cada **golpe o área** que lo daña te llevás **la mitad, redondeada para arriba, directo a tu vida** (no pasa por tu Defensa:
    ya pasó la de él). **Un protegido por vez** (marcar a otro saca la marca anterior). **Los estados** (Veneno, Sangrado…) los sigue
    recibiendo él, y el daño que siguen haciendo, igual que las trampas y el fuego del piso, **no se reparte**. ⚙ Automatizado: la marca
    (queda en el Tanque: «Miti-Miti», con a quién protege) y el reparto del daño en el mapa. *(Auditada 2026-10-11 con el dueño; original:
    «Marca un personaje como protegido. El protegido comparte con el tanque la mitad del daño que recibe. Duración: 1 turno.» Las
    decisiones, publicadas también en 🛠 Herramientas de diseño → Preguntas.)*
11. ✅ **Aguante** — **SP:** 1. **No2:** 1. *(Nueva, 2026-10-23: el dueño la sumó al pool del Tanque; es el modo aguante de los creeps de
    choque pesado.)* Sobre uno mismo: +2 a la Defensa y +2 a la Defensa especial hasta que empiece su próximo turno, contando cada golpe que
    le pega un ataque (aunque la armadura lo frene todo). En su próximo turno, al apretar Atacar, el cartel «Modo aguante»: ese ataque suma
    +1 dado del Tipo de su arma por golpe, **hasta su nivel + 1 dados** (dueño, 2026-10-23), a **1 SP por dado** (el precio del Golpe fuerte),
    más los No2 del ataque. Si no ataca en ese turno, lo pierde. ⚙ Automatizado en el mapa (`vtt-hexgrid/js/56-aguante.js`,
    `aguanteAtacarPj`; los golpes los cuenta la pantalla del GM; la revancha la deja `FichaMantenimiento` al empezar su turno).
12. ✅ **Arrastrar** — **SP:** 2. **No2:** lo de un ataque. *(Nueva, 2026-11-04, dueño: «sumá Arrastrar a las de clase Tanque para jugadores»;
    la misma del Choque pesado de los creeps.)* A un rival a 3 casillas o menos, con la línea libre: **PdG contra Evasión** para engancharlo
    (dueño, 2026-11-04: «no debe tirar Destreza sino PdG»); si lo engancha, Constitución + Fuerza contra su Constitución para traerlo hasta
    pegado (sin No2 ni oportunidad; trampas y zonas del camino lo tocan) y le pega con su arma con +2 PdG. ⚙ Automatizado en el mapa
    (`vtt-hexgrid/js/78`; contra un creep, el enganche y el arrastre los resuelve la pantalla del GM: momento `gancho-pedido`).
    **Actualización (dueño, 2026-11-05):** sin golpe incluido ni +2 PdG; al llegar, el arrastrado queda **Desequilibrado: −2 a la Evasión hasta el
    final del turno de quien lo arrastró** («que dure solamente hasta el final del turno de la persona que ejecutó arrastrar»), con un «−2 EVA» que
    flota sobre su token. Costo de hoy: 2 SP y 2 No2 fijos.
13. ❌ **Temple** — retirada (dueño, 2026-12-12: «le dejaría piel resistente, simplemente quitaría temple»): se superponía con
    Piel resistente (+1 a las resistencias a crítico de todo Tipo, 2 turnos, 2 SP y 1 No2).

**Nivel 2** (P467, dueño, 2026-12-12; programado: `nv2` en `comun/skills-clase.js`):
- Blindaje: absorbe 14. 2 SP (4 en turno ajeno).
- Shockwave: Fuerza +2 y Pajaritos 3 turnos. 3 SP (6).
- Aura de espinas: devuelve la mitad (`devuelveMitad`). 2 SP y 1 No2.
- Recuperación: cura 15. 2 SP y 2 No2.
- Sonic Boom: Fuerza +2; pierde 2 No2 + 1 por cada 2 de diferencia. 3 SP (6).
- Piel resistente: Defensa +7, Res. Mágica +7, +2 a las resistencias a crítico. 5 SP y 1 No2.
- Daño en área: PdG +2 y +4 al daño. 2 SP y lo de un ataque.
- Takle: hasta 3 casillas, PdG +2, empuja 3. 4 SP (8).
- Arrastrar: a 5 casillas, Desequilibrado −3 (`deseq`). 3 SP y 2 No2.
- Taunt: PdG.Esp + nivel + 2, Provocado 3 turnos. 2 SP y 1 No2.
- Miti-Miti: 2 protegidos a la vez (`protegeMax`). 2 SP y 1 No2.
- Aguante: +3 a la Defensa y a la Defensa especial, hasta nivel + 2 dados (`aguanteMas`). 1 SP y 1 No2.

## Mago ✅ casi entero (2026-12-12, P468: falta Control Mental nivel 2)

**Cambios de nivel 1 (dueño, 2026-12-12)**: Invocar portal, 3 turnos fijos; un aliado recupera 2 SP la primera vez que lo cruza en su turno; un rival también puede usarlo, pero cada vez pierde 2 SP y te los llevás vos · Rayo Mágico, X hasta tu Especial (la Botonera lo limita) · Toque mágico cuesta la mitad de tu Especial en SP (para arriba) · Control Mental auditada: semiautomática (costo 7 SP y 3 No2 y tu tirada de Especial; contra la Res.Mt, el control y lo que pagás por sus No2, a mano).

**Nivel 2** (P468): Portal: TRES portales, 5 turnos y 2 No2; al cruzar elegís a cuál vas; aliado +3 SP (la primera vez en su turno), rival −3 SP que te llevás vos · Chispazo 1d10, 2 SP · Rayo 1d4 + 3X · Orbe flor de 19, 6 SP · Tormenta 1d6 por proyectil · Ráfaga 3d4 · Toque 4d6 + Ef.Esp · Carga un tercio · Armadura arcana hasta 18 · Telekinesis +3 al arrebatar, 8 SP (4 suelto).

Salvo Carga Elemental, todas son **Hechizo (PG: Esp · Daño: Esp)**.

1. ✅ **Chispazo** [1] — NO2: (1). Tira PdG.Esp contra la Evasión del objetivo (no se parrea ni se bloquea); si gana, 1d6 de
   daño arcano directo a la vida. *(Rebalanceado 2026-09-25 por el dueño: antes NO2 3 y T4; equiparado a la Varita de
   proyectil mágico de buena calidad, 1d6 por 1 Nitro. Auditada 2026-09-27 con `duelo` cargado, para probar el sistema de
   duelo de habilidades. ⚖ Balance a revisar con el grupo.)*
2. ✅ **Rayo Mágico** [X] — NO2: (5). Tira PdG.Esp contra la Evasión del objetivo (proyectil mágico); si gana, 1d4 + el
   doble de X de daño arcano directo a la vida (X = el SP pagado, elegido al ejecutar). *(Auditada 2026-09-27, P119: primera
   skill con daño que escala por X en el duelo de habilidades — `duelo.danoFijoPorX`, ver `docs/preguntas-abiertas.md` P119
   y `docs/duelo-de-habilidades.md`. "Tipo 1" del texto original se tomó como Tipo 4 (1d4). X ≤ Especial queda ✋ a mano.)*
3. ✅ **Orbe arcano** [4] — NO2: (5). Hechizo de área (Paso 4/7 del casteo, flor de 1): tira PdG.Esp contra la Evasión de
   cada uno, en cascada; a quien gane le toca un dodge roll, si no logra salir hace 1d12+4 de daño arcano directo a la vida.
   *(Auditada 2026-09-27 con `duelo` de objetivo "área", para probar la cascada de hechizos de área. ⚖ El "amplifica el
   daño en 4" del texto original se tomó como +4 fijo sobre 1d12 (Tipo 12) — a revisar el balance con el grupo.)*
4. ✅ **Tormenta arcana** — **SP:** 15. **No2:** 5. Marcás el centro de una flor de diámetro 5 (19 casillas): caen **1d20 proyectiles**, cada uno
   **al azar** sobre alguien de adentro (**rivales y aliados**, vos no). **Sin tirada**: cada uno puede salir con un **dodge roll**; quien sigue
   adentro recibe **1d4 por proyectil**, **directo a la vida** (ni Defensa ni Defensa especial). ⚙ Automatizado en el mapa (reparto en la Mesa, dodge
   roll y daño); ✋ a mano que el centro esté en tu Rango. *(Auditada 2026-10-13 con el dueño; original: «Tormenta arcana [15] — NO2: (5). Provoca
   una lluvia de 1d20 proyectiles arcanos T4 P1 en flor de 2. Caen aleatoriamente sobre todos los objetivos posibles. Esquivable solo con dodge
   roll.» Los proyectiles se reparten al lanzarla: los de quien sale del área se pierden.)*
5. ✅ **Ráfaga arcana** — **No2:** 3. **SP:** 2. Hechizo. 2d4 de daño arcano
   a cada rival en el cono al frente (el de 16 casillas de la detección); no
   afecta a aliados. PdG.Esp una vez contra la Evasión de cada uno; quien
   gana tiene dodge roll (si sale del cono la esquiva, si queda adentro le
   pega igual). Daño directo (ignora la Defensa especial). *(Auditada
   2026-10-10 con el dueño: «tipo 3» no existía → 2d4; costo del original;
   solo rivales; dodge roll como un área, no «ganar = esquivar». Antes:
   «daño en área tipo 3, cono de 3 al frente».)*
6. ✅ **Toque mágico** — **No2:** 4. **SP:** 3. Hechizo de contacto (al lado,
   con la mano o el arma). PdG contra Evasión: no se puede parrear ni
   bloquear. 3d6 + el Efecto especial de daño arcano (no es directo:
   ignora la Defensa, lo frena la Defensa especial). *(Auditada 2026-10-10 con
   el dueño: se probó la mitad del Esp; quedó el original, porque la Defensa
   especial lo frena.)*
7. ✅ **Carga Elemental** — **SP:** la mitad del SP de la skill que carga (para arriba, mínimo 1). Al lanzar una skill propia de daño especial
   (no zonas ni armas especiales) se elige un elemento; el daño pasa a ser de ese elemento (lo frena la resistencia a él). **Fuego:** +50 % de
   daño. **Frío:** Escarcha 1, y una más cada 5 de daño que entra. **Eléctrico:** salta (regla general del salto: 4 casillas, la mitad de lo que
   entró, cada uno resta su Res. eléctrica, hasta llegar a 1) y 20 % de Parálisis 1 turno solo al primero. **Ácido:** Armadura rota 1, y una más
   cada 5. **Tóxico:** Veneno, 1 stack cada 3 de daño que entra (mínimo 1). Los cinco desde el principio (no hay niveles de skill).
   *(Auditada 2026-10-13 con el dueño; original: «Carga Elemental [X] — Modifica un skill de daño mágico para que tenga propiedades elementales.
   Cada nivel en este skill otorga nuevos elementos. X es la mitad del coste del skill. Elementos: Fuego +50% de daño. Frío -1 No2 cada 5 de daño
   (mínimo 1). Eléctrico el daño se propaga a enemigos hasta 5 de distancia.» Ácido y Tóxico, sumados por el dueño. «Stacks según el daño» queda
   como una opción de cada skill, no como regla general de los elementos (dueño). Regla general nueva del salto eléctrico, de paso.)*
8. ✅ **Armadura arcana** — **No2:** 3. **SP:** 5. Hechizo sobre vos, 2 turnos:
   absorbe el 50 % de cada golpe que te llega (después de la Defensa, para
   arriba), hasta 10 en total. Al terminar explota: lo absorbido como daño
   arcano **directo** a cada rival al lado (PdG.Esp contra Evasión; quien
   gana tiene dodge roll). *(Auditada 2026-10-10 con el dueño: el 50 % del
   original con una mecánica nueva; la explosión programada, con dodge roll,
   y daño directo.)*
9. **Telekinesis** [15] — NO2: (3). Mueve y controla un objeto con la
   mente. Puede usarse para arrebatar el arma a un enemigo con Esp/Fue, y
   usarla para atacar: atacar así usa ESP como PG y ESP como daño. Paga 1
   SP por cada No2 que use para atacar o mover el objeto. El objeto queda
   controlado el resto del turno; puede gastar 1 SP para contrarrestar con
   ESP cualquier intento de otro personaje de quitarle el control. En cada
   mantenimiento puede pagar 1 SP para conservar el control durante el
   turno.
10. **Control Mental** [7] — NO2: (3). Tira Esp contra (Esp + Res.M) de
    otro personaje. Si gana, puede controlarlo y obligarlo a realizar
    cualquier acción que no implique dañarse a sí mismo. Paga 1 SP y 1 No2
    por cada No2 que gaste el personaje controlado. El efecto concluye
    inmediatamente.

## Shooter ✅

1. ✅ **Apuntar** — **SP:** X. **No2:** X (X de 1 a 3, la misma). Quedás **Apuntando**: tu **próximo disparo con un arma a distancia** suma **+X PdG
   y Crítico potente +2X** (con X = 3, +6), **aunque sea en otro turno** (no vence: se gasta al disparar). **Se suma con Tensar.** ⚙ Automatizado: el estado (con X stacks) y
   el bono del disparo, en el mapa. *(Auditada 2026-10-11 con el dueño; original: «Apuntar [X] — X No2: +X a la PG y al crítico en el próximo ataque a
   distancia (X ≤ 3).» El «crítico» pasó a ser Crítico potente: el frecuente en un Tipo 4 vale demasiado.)*
2. ✅ **Acelerado** — **SP:** 2, y **+1 por cada uso seguido** (2, 3, 4…). **No2:** 0. Quedás **Acelerado**: tu **próximo ataque con un arma a
   distancia** de **este turno** cuesta **1 No2 menos por cada uso** (mínimo 0). Lo gasta ese disparo; **si termina el turno sin disparar, se pierde**.
   ⚙ Automatizado: el estado (que se apila), el costo que sube, el descuento y el fin al terminar el turno. *(Auditada 2026-10-12 con el dueño;
   original: «Acelerado [1] — Reduce el cooldown de un ataque. Repetible (+1 SP por repetición).» El «cooldown de un ataque» pasó a ser el No2 del
   próximo disparo.)*
3. ✅ **Enfocado** — **SP:** 1, y **+1 por cada uso seguido** (1, 2, 3…). **No2:** 1 cada vez. Quedás **Enfocado**: tu **próximo ataque con
   arma** (cuerpo a cuerpo o a distancia) suma **+2 de daño por cada uso**, todo al mismo ataque, **aunque sea en otro turno** (no vence: lo gasta
   ese ataque, pegue o no). ⚙ Automatizado: el estado (que se apila), el costo que sube y el daño. *(Auditada 2026-10-11 con el dueño; original:
   «Enfocado [1] — +2 de daño al próximo ataque. Repetible (+1 SP por repetición).» Queda en las Preguntas de 🛠 Herramientas de diseño si vale
   para cualquier ataque o solo a distancia; por ahora, cualquier ataque con arma —los hechizos no lo gastan—.)*
4. ✅ **Parry a distancia** — **SP:** 2, **siempre** (se usa en turno ajeno: no es un Flash que cuesta el doble; dueño, 2026-10-12) **+ el No2 de un disparo**. Una defensa más, **contra cualquier ataque**,
   con un arma a distancia en mano: **Evasión contra el PdG** del atacante; si gana, el golpe queda anulado y **cuenta como un Parry ganado**
   (puede contraatacar, sin Bloqueo). **Desde el 2026-12-13 (P469) el contraataque es parte de la habilidad**: si gana, puede
   contraatacar **con un disparo** de esa arma, pagando solo su No2 (sin SP extra); si le faltan SP o No2, avisa y deja seguir. **Con arco**, para contraatacar, antes el **dodge roll**: alejarse 1 casillero pagando sus No2 (si no
   alcanzan, no hay contraataque); con ballesta no hace falta. La parte de «disparo instantáneo en turno ajeno» queda como el disparo de siempre.
   ⚙ Automatizado. *(Auditada 2026-10-12 con el dueño; original: «Parry a distancia [2] — Flash. Realiza un ataque de rango como instantáneo. Si
   se hace como respuesta a un ataque, tira Agilidad para cancelarlo.»)*
5. ✅ **Headshot** — **SP:** 4. **No2:** el del disparo. Un disparo **con un arma a distancia**: **+2 PdG, +5 de daño, Crítico frecuente +1 y Crítico
   potente +4**. **Todo o nada: si no es crítico, no hace nada** (aunque pegue). ⚙ Automatizado en el duelo. *(Auditada 2026-10-12 con el dueño;
   original: «Headshot [4] — Ataque con +1 al crítico y crítico mejorado. Daño +5. +2 fijo a PG. Falla si no es crítico.»)*
6. ✅ **Proyectil perforante** — **SP:** 2. **No2:** el del disparo. Un disparo **con un arma a distancia** que atraviesa (al primero también le puede tocar un crítico, con los bonos de PdG de siempre —P469, opción A—): **pegue o no al
   primero**, sigue derecho por la misma línea y le pega al **primer token que haya detrás** (**aliado incluido**), dentro de tu Rango; un
   Sólido o una pared lo frenan (un caído no). El segundo se defiende contra la **misma tirada de PdG** y recibe el **daño entero** (se tira de
   nuevo), **sin los efectos especiales** (los del arma, la flecha y el crítico solo le llegan al primero). ⚙ Automatizado en el mapa.
   *(Auditada 2026-10-13 con el dueño; original: «Proyectil perforante [2] — Ataque que continúa hasta alcanzar un segundo objetivo. Todos los
   efectos especiales se pierden después del primer objetivo.»)*
7. ✅ **Marcar** — **SP:** 2 (P469). **No2:** 1. **Con tirada** (P469, dueño 2026-12-13: «una flecha que no hace daño»): **tu PdG contra su
   Evasión**, a un **enemigo dentro de tu Rango**. Si entra, queda **Marcado** (brilla y no puede entrar en sigilo) y, **solo para vos**, contra él
   sumás **+1 PdG, +1 de daño, Crítico frecuente +1 y Crítico potente +2**. **Dura hasta que ataques a otro** (o marques a otro). ⚙ Automatizado: la
   tirada, «Marcando» (con a quién), el bono en sus ataques y el fin de la marca. *(Auditada 2026-10-12 con el dueño; original: «Marcar [3] — Designa
   un objetivo como marcado; sigue marcado hasta que ataque a un objetivo diferente. Obtiene +1 PG, +1 Daño y +1 Crítico contra el objetivo
   marcado.»)*
8. ✅ **Repetición** — **SP:** X (**de 2 a 3**, P469: con 1 no hay cadena). **No2:** ninguno (cada disparo paga los suyos). Quedás **Repitiendo**: encadenás X disparos con un
   arma a distancia, **misma arma y mismo blanco**. El 2.º suma **+1 PdG y +1 dado** del Tipo del arma, el 3.º **+2 y +2**. Cambiar de arma o de
   blanco **corta la cadena**; lo que no uses se pierde al empezar tu próximo turno. ⚙ Automatizado en el mapa. *(Auditada 2026-10-13 con el dueño;
   original: «Repetición [X] — Realiza X ataques consecutivos idénticos entre sí (los ataques gastan No2 normalmente). Por cada ataque adicional al
   primero suma +1 a la PG y amplifica +1 el daño.»)*
9. ✅ **Disparo múltiple** — **SP:** 2 por cada rival de más (2 o 4). **No2:** el de un disparo. Con un arma a distancia: elegís al primer
   rival dentro del alcance y, en un **cono** hacia él (60° para cada lado), **hasta 2 rivales más**. Cada uno es un disparo común, con su propia
   tirada de PdG y su defensa, de a uno. ⚙ Automatizado en el mapa (`vtt-hexgrid/js/163-disparo-multiple.js`). *(Auditada 2026-12-13, P469;
   original: «Disparo múltiple [X] — Ataca simultáneamente a múltiples objetivos en línea directa en un área de cono ancho. X es igual al doble
   del número de objetivos adicionales.»)*
10. ✅ **Tiro con comba** — **SP:** 1. **No2:** el de un disparo. El disparo esquiva un obstáculo: desvío de **hasta 2 casillas**, cada una
    **+1 de distancia**. ✋ Semiautomático: podés elegir un objetivo con algo en el medio; el mapa avisa «🌀 Tiro con comba: lo define la mesa»
    (Disparar con comba / Elegir otro) y deja la nota en la Mesa; si el desvío alcanza, lo define la mesa (dueño, 2026-12-13). *(Auditada 2026-12-13, P469; original: «Tiro con comba [1] — Altera la trayectoria de un ataque de rango para esquivar
    obstáculos entre el tirador y el objetivo. Desvío máximo: 2 casillas en una dirección. Cada casilla de desvío cuenta como +1 de distancia.»)*
11. ✅ **Vigilancia** — **SP:** 2. **No2:** 1. Hasta que empiece tu próximo turno, el primer rival que se mueva dentro del alcance de tu arma a
    distancia, a la vista y con línea de tiro libre, se frena ahí y podés dispararle con **+2 a la Probabilidad de Golpe** (un duelo normal, que paga los No2 de un ataque). Quien ya estaba
    adentro, solo si se mueve. Al hacer ese disparo se termina la vigilancia; si lo dejás pasar, seguís vigilando (N21, 2026-12-23). **Solo con un arma a distancia en la mano** (P469). ⚙ Automatizado en el mapa. *(Nueva, 2026-10-21: la Vigilancia
    de los creeps, sumada al Shooter a pedido del dueño.)*

**⬆ Nivel 2 del Shooter (P469, dueño 2026-12-13; en `comun/skills-clase.js`, campo `nv2`):**
- Apuntar: X hasta 4 (Crítico potente hasta +8). · Acelerado: arranca en 1 SP (1, 2, 3…).
- Enfocado: +3 de daño por uso; el costo arranca en 2 (2, 3, 4…).
- Vigilancia: 3 SP y 1 No2; +3 PdG y hasta dos disparos, a dos rivales distintos; al segundo se termina.
- Parry a distancia: +2 a tu Evasión. · Headshot: 5 SP, +3 PdG y +7 de daño.
- Proyectil perforante: sigue hasta un tercero; si llega, 1 SP más (en total, 3 SP), descontado solo.
- Marcar: 3 SP; +2 PdG, +2 de daño, Crítico frecuente +1 y Crítico potente +3.
- Repetición: X hasta 4 (el 4.º, +3 PdG y +3 dados).
- Disparo múltiple: hasta 3 rivales más, mismo costo (2 SP por rival de más: 2, 4 o 6).
- Tiro con comba: desvío de hasta 3 casillas, sin sumar distancia.

**Reglas del tiro** (no es skill, va al manual): el ataque a distancia
funciona igual a un ataque normal. Con mecanismos, la FUE del ataque la da
el ítem. Distancia máxima de tiro certero = DES. Más allá puede fallar, se
verifica con 1d20: hasta DES×2 → 7+; hasta DES×3 → 17+; más de DES×3 → 20.
*(Hoy la ficha tiene el stat Rng.)*

## Support ✅ (nivel 1 auditado y nivel 2, P470, 2026-12-13)

- **Nivel 2** (P470): Empower +4 · Blessing +2 (7 SP) · Heal 2d6+4 (3 SP) · Milagro 3d8+3 y dos estados (14 SP) · Shield 20 (3 SP) ·
  Acelerador +3 No2 · Endurecimiento +4/+4 · Golpe de suerte la mejor +1 (y el nivel 1 cuesta 4 SP, 8 en turno ajeno) · Arma elemental +2d6
  (3 SP al azar) · Smite 2d4 (2 SP) · Ojo de Kicillof 3 turnos · Transferir SP 2d6+2 · Adrenalina 3 turnos · Toque de carga 2 lugares ·
  Cambio de guardia 3 SP · Marca del cazador +2 (4 SP).

1. ✅ **Empower** — **SP:** 2 (⚡ Flash: el doble, 4, en turno ajeno). **No2:** 0. **Antes de la tirada** (dueño, 2026-10-22: «se aprieta y la
   siguiente tirada le suma el valor del empower… es sólo para la siguiente tirada después de activarlo»; antes se usaba después de ver la
   tirada): a vos o a un aliado a la vista (dentro de tu Rango), **+3 a su próxima tirada**, la que sea; esa tirada lo gasta (estado
   **Empower**). **Sin límite**: otro Empower antes de que tire suma +3 más (un stack) y **cada uno de más cuesta 1 SP más** (3, 4…; en turno
   ajeno 5, 6…). En combate, quien la tiene ve un **botón fijo 💪** (arriba, como la Polilla y la Moneda; el brazo hace fuerza) para usarla en
   cualquier momento. ⚙ Automatizado; ✋ a mano, una tirada que no sale de un stat (un dado fijo de una habilidad). *(Auditada 2026-10-12 con el
   dueño, rehecha el 2026-10-22; original: «Empower [2] — NO2: (0). +3 a cualquier tirada propia o de un aliado.»)*
2. ✅ **Blessing** — **SP:** 5. **No2:** 1. **A vos o a un aliado a la vista** (dentro de tu Rango): queda **Bendecido** (estado nuevo, el espejo de
   Debilitado) 2 turnos, **+1 a todas sus tiradas**, también defensas y daño. **No se acumula:** otra vez renueva los 2 turnos. ⚙ Automatizado; ✋ a
   mano, la tirada de un atributo pelado. *(Auditada 2026-10-11 con el dueño; original: «Blessing [5] — +1 fijo en todas las tiradas por 2 turnos.»)*
3. ✅ **Heal** — **SP:** 2. **No2:** 1. Curás **1d6+4** de vida (se tira al usarla) **a vos o a un aliado a la vista** (dentro de tu Rango),
   **sin pasar la vida máxima**. **Sobre alguien caído (en 0) no hace nada**: para eso hace falta revivirlo. ⚙ Automatizado: la tirada y la cura (objetivo
   «aliado» con `conmigo`: se puede elegir el propio token). *(Auditada 2026-10-11 con el dueño; original: «Heal [2] — NO2: (1). Cura 4 + 1d6 HP.»)*
4. ✅ **Shield** — **SP:** 2 (⚡ Flash: el doble, 4, en turno ajeno). **No2:** 0. **A vos o a cualquiera de tu equipo**: un escudo (estado nuevo
   **Shield**) que absorbe **14 de daño**, de un golpe o de varios, y **dura hasta gastarse** (no vence por turnos ni se recarga; gastado, se va). ⚙
   Automatizado. *(Auditada 2026-10-11 con el dueño; original: «Shield [2] — Flash (SP x 2). Otorga un blindaje temporal que absorbe 14 de HP hasta el
   final del turno.»)*
5. ✅ **Acelerador** — **SP:** 1. **No2:** 1. Marcás **una casilla dentro de tu Rango**: queda un **círculo con flechitas que avanzan**. Cada
   **aliado** que la pisa gana **+2 No2** (**pueden pasar su máximo**), una vez por ronda. **Dura 10 turnos** (los tuyos). Los enemigos la ven, pero a
   ellos no les da nada. También es un consumible del Bazar arcano: la **Runa aceleradora**. ⚙ Automatizado. *(Auditada 2026-10-12 con el dueño;
   original: «Acelerador [1] — Marca una casilla con flechitas para adelante (>>). Cada aliado que la pisa obtiene +2 No2 (máximo una vez por
   turno). Duración: 10 turnos.»)*
6. ✅ **Endurecimiento** — **SP:** 5. **No2:** 1. **A vos o a un aliado a la vista** (dentro de tu Rango): queda **Endurecido** (estado nuevo) 2
   turnos: **+3 Defensa, +3 Armadura mágica y +1 a la resistencia a crítico** contra los cinco Tipos. **No se apila:** otra vez renueva los 2 turnos.
   ⚙ Automatizado. *(Auditada 2026-10-12 con el dueño; original: «Endurecimiento [5] — Otorga una armadura temporal: Defensa 3, Res. Mágica 3,
   reduce críticos de todo tipo. Duración: 2 turnos.»)*
7. ✅ **Re-roll** — **SP:** 2 (⚡ Flash: 4 en turno ajeno). **No2:** 0 (dueño: el «Lento» no cuenta, porque es Flash). Vos o un aliado a la vista (dentro de tu Rango) **repite su
   última tirada de un duelo y se queda con la más alta**; el duelo se vuelve a resolver. Sin tirada de por medio. **Una vez por tirada.** Botón
   fijo **🧚** (la hadita) en combate. **Absorbió a Afortunado** (2026-10-12, dueño: «que no existan las dos porque son muy parecidas… que exista
   Re-roll y que funcione como Afortunado, con el botón de la hadita, 2 en lugar de 5»). *(Auditada 2026-10-12 con el dueño; original:
   «Re-roll [2] — Flash. Permite rerolear tiradas aliadas. Lento.»)*
8. ✅ **Smite** — **SP:** 1. **No2:** 1. Un rayo sagrado a un enemigo dentro de tu Rango: **sin tirada** (no se esquiva ni se resiste), **1d4
   directo a la vida** (ni Defensa ni Defensa especial); **contra un no-muerto o un demonio, 2d4** (por el tipo de criatura del creep). ⚙ Automatizado.
   *(Auditada 2026-10-13 con el dueño; original: «Smite [1] — NO2: (1). Rayo de daño holy inesquivable que causa 1d4 de daño.»)*
9. ✅ **Transferir SP** — **SP:** 1. **No2:** 1. Tocás un personaje aliado dentro de tu Rango y elegís para qué lado van: **le das o le sacás
   1d6+2 SP**. Quien da no baja de 0 y quien recibe no pasa su máximo. ⚙ Automatizado en el mapa (la tirada y los SP de los dos, vtt-hexgrid/js/45).
   *(Auditada 2026-12-13 con el dueño: «1d6+2»; original: «Transferir SP [1] — Transfiere 1d6 SP entre sí mismo y un aliado.»)*
10. ✅ **Adrenalina** [5] — Otorga +1 a Destreza, Fuerza y Agilidad durante 2
    turnos. Acumulable. Lento. *(Auditada 2026-12-13: queda como está, 5 SP y 0 No2.)*
- ✅ **Smite** queda como está (2026-12-13). ✅ **Arma elemental** (2026-11-01): auditada el 2026-12-13, (desde el 2026-12-23 dura 4 golpes que peguen, N22; nivel 2: 4 SP al azar / 5 eligiendo) ok el costo (1 No2 + 2 SP al azar, o 3 SP eligiéndolo).
- ✅ **Marca del cazador** — **SP:** 3. **No2:** 1. A vos o a un aliado a la vista dentro de tu Rango: **Crítico frecuente** 2 turnos (baja 1 el rango
  de sus críticos; mínimo 2). ⚙ Automatizado (auditada 2026-12-13; antes iba a mano).
~~11. **Afortunado**~~ (nueva el 2026-10-12 y retirada el mismo día: se juntó con Re-roll, ver el 7).
12. ✅ **Ojo de Kicillof** — **SP:** 5. **No2:** 1. Invocás un ojo volador etéreo que movés vos: Movimiento 5, dura 2 turnos (entra al orden
    sin mareo) y al cumplirlos desaparece. Ve en una flor de diámetro 5 para todos lados, sin que nada le tape la vista: despeja la niebla y revela lo
    oculto. Todos lo ven, nadie le puede hacer nada y atraviesa todo. ⚙ Automatizado en el mapa. *(Nueva 2026-10-20, dueño: la del pergamino como
    skill del Support; `support-ojo-de-kicillof` en comun/skills-clase.js.)*

- **🎺 Toque de carga** (2026-11-05, dueño: «trompetazo… la melodía que da inicio a las batallas»; «mueve de a una posición, cuesta 3 SP la primera vez
  y 2 SP adicionales por cada vez que se vuelve a usar en el mismo combate»): un aliado a la vista dentro de tu Rango (o vos) sube 1 lugar en el orden;
  3/5/7… SP (estado «Toques de carga», se va al Finalizar combate) y 1 No2. Si ya jugó, sube al empezar la próxima ronda. ✅ cargada (`support-toque-de-carga`).
- **🔄 Cambio de guardia** (2026-11-05, dueño: «intercambiar la posición en la tabla entre dos aliados cualquiera, vos o no vos»; «a partir de la próxima
  ronda»): 4 SP, 1 No2, los dos con un clic en el mapa. ✅ cargada (`support-cambio-de-guardia`).
- Reglas del orden (dueño, 2026-11-05): nadie juega dos veces en la misma ronda; subir y bajar se cancelan; como mucho un efecto de orden por personaje
  y por ronda (`comun/orden-turnos.js`, vtt-hexgrid/js/102). Pasivas de cualquier clase: **Marcar el ritmo** (UN aliado pegado sube 1 al empezar la ronda; con varios, elige el dueño de la pasiva —el GM si es un creep o si en 30 s nadie eligió—; dueño 2026-11-05: «vos elegís a cuál»; al empezar la
  ronda) y **Sed de sangre** (bloodlust: voltear a un rival te sube 2). La pasiva «Mala sombra» se descartó (dueño: «muy poderosa»).

## Debuffer ✅ (nivel 1 auditado, P471; nivel 2, P472 — 2026-12-13)

- **Nivel 2 (2026-12-13, P472)** ✅ programado: Enyetar −1 a la peor; Confusión 3 turnos; Debilitante −2 (7 SP); Extenuante 2 turnos (4 SP);
  Tormentosa con 2 stacks; Drenar X+2dX (3 No2); Balas X d6 (2 SP); Transfusión hasta 2× Especial; Mala sombra 3 turnos; Veneno 5 stacks;
  Nube diámetro 5 (5 SP); Anulación diámetro 5 (9 SP); Sanguijuela 3d6 y mordida 1d8 (4 SP); Punto débil −2 (4 SP).
- **Auditoría del nivel 1 (2026-12-13, P471)**: Maldición debilitante 2 No2; Extenuante: cada 2 casillas, 1 No2 más (ninguna gratis); Drenar vida
  con el tope de X automático; Veneno y Sanguijuela con la descripción completa; Anulación en flor de diámetro 3, 7 SP, anula todo lo que toca.

- **🐈‍⬛ Echar la mufa** (2026-11-05, dueño: «se pueda colocar tanto sobre aliados como sobre rivales, pero que los rivales tiran resistencia mental… **(Desde el 2026-11-05 se llama «Mala sombra», la habilidad y el estado; dueño: «le echás un estado a un aliado, pero la sombra es lo que hace mal». Lo guardado como «Mufa» se sigue leyendo.)**
  al empezar la ronda, quienes están afectados por la mufa deben tirar resistencia mental contra el efecto especial del debuffer»): 5 SP, 1 No2; a un
  aliado entra directo, un rival se resiste (PdG.Esp contra Res.Mt). Estado Mufa 2 turnos: al empezar cada ronda, los rivales de quien la lleva que
  están pegados a él tiran Res.Mt contra el Ef.Esp de quien la echó; el que pierde baja 1 lugar. ✅ cargada (`debuffer-echar-la-mufa`).

En el PDF nuevo la página del Debuffer repite las tarjetas del Support.
**A confirmar:** usar las tarjetas del Debuffer de la versión anterior, que
ya tenían este mismo formato (número azul, Maldición Esp / Res.M):

1. ✅ **Enyetar** — **SP:** 5 (⚡ Flash: el doble, 10, en turno ajeno). **No2:** 0. Después de que un **enemigo a la vista dentro de tu Rango**
   tira: maldición, **PdG.Esp contra su Res.Esp**; si ganás, **esa tirada se repite y queda la más baja** y el duelo se vuelve a resolver. **Una vez
   por tirada.** En combate, quien la tiene ve un **botón fijo 🐈‍⬛** (como el 💪 de Empower) para elegir la tirada en cualquier momento. ⚙
   Automatizado; ✋ a mano, una tirada fuera de un duelo. *(Auditada 2026-10-12 con el dueño; original: «Enyetar [5] — Maldición (Esp / Res.M).
   Flash. Obliga a repetir una tirada y quedarse con el valor más bajo.»)*
2. ✅ **Confusión** — **SP:** 5. **No2:** 2. Maldición: **PdG.Esp contra el Res.Esp** de un enemigo dentro de tu Rango; si ganás, queda con el
   estado **Confusión** de siempre, 2 turnos: antes de su primera acción de cada turno (moverse incluido) tira 1d4 — 1, el GM decide; 2, pierde el
   turno; 3, objetivo al azar entre los que ve; 4, normal; vale todo el turno. **No se apila:** otra vez renueva los 2 turnos. ⚙ Automatizado.
   *(Auditada 2026-10-12 con el dueño, que eligió el estado que ya existía antes que el texto original; original: «Confusión [5] — Maldición
   (Esp / Res.M). Antes de realizar un ataque o habilidad con objetivo, tira 1d4: 1) el debuffer elige el objetivo; 2) gasta los No2 pero no realiza
   la acción; 3) elige el objetivo al azar; 4) actúa normalmente. Los objetivos alternativos deben estar en un radio de 3 No2; si la acción requiere
   moverse, deberá hacerlo. Duración: 2 turnos.»)*
3. ✅ **Maldición debilitante** — **SP:** 5. **No2:** 3 (el No2 alto es lo «Lento»). Maldición: tirás **PdG.Esp contra el Res.Esp** de un
   enemigo dentro de tu Rango; si ganás, queda **Debilitado** (estado nuevo) 2 turnos: **−1 a todas sus tiradas**, también defensas y daño
   (ataque, Evasión, Parry, Bloqueo, daño, resistencias, Percepción, Sigilo, Iniciativa). **Acumulable:** otra vez = −1 más y vuelve a durar 2
   turnos. ⚙ Automatizado; ✋ a mano, la tirada de un atributo pelado (Fuerza, Constitución…). *(Auditada 2026-10-11 con el dueño; original:
   «Maldición debilitante [5] — Maldición (Esp / Res.M). -1 a todas las tiradas. Duración: 2 turnos. Acumulable. Lento.»)*
4. ✅ **Maldición extenuante** — **SP:** 3. **No2:** 2 (lo «Lento»). Maldición: tirás **PdG.Esp contra el Res.Esp** de un enemigo dentro de
   tu Rango; si ganás, queda **Extenuado** (estado nuevo) 1 turno: **+1 No2 a todo lo que cuesta No2** (atacar, habilidades, Parry, consumir,
   equipar, levantarse, soltarse, el sigilo…) y, al moverse, **1 No2 más cada 2 casillas** (además de lo normal). **Acumulable:** otra vez =
   +1 más a todo y vuelve a durar 1 turno. ⚙ Automatizado (personajes, invocaciones y creeps). *(Auditada 2026-10-12 con el dueño; original:
   «Maldición extenuante [3] — Maldición (Esp / Res.M). Incrementa en 1 los Nitros de todas las acciones. Debe pagar 1 Nitro para moverse
   cada 2 casillas. Duración: 1 turno. Acumulable. Lento.»)*
5. ✅ **Maldición tormentosa** — **SP:** 5. **No2:** 2. Maldición: tirás **PdG.Esp contra el Res.Esp** de un enemigo dentro de tu Rango; si
   ganás, queda **Atormentado** (estado nuevo) 3 turnos: **cada acción que le cuesta No2 le saca vida al pagarla — lo que costó menos 1**
   (atacar con 3 No2 = 2; algo de 1 No2, nada) y, al moverse, **1 de vida cada 2 casillas completas**. **Directo a la vida**: no lo frenan la
   Defensa ni la Armadura mágica, sí los escudos, la vida extra e Invulnerable. **Acumulable:** otra vez = +1 más (a cada acción y cada 2
   casillas) y vuelve a durar 3 turnos. ⚙ Automatizado (personajes, invocaciones y creeps), con su línea en la Mesa. *(Auditada 2026-10-12 con
   el dueño; original: «SP 5. Maldición (Esp / Res.M). Por cada acción recibe daño igual a No2 - 1; paga 1 HP para moverse cada 2 casillas.
   Dura 3 turnos. Acumulable. Lento.»)*
6. ✅ **Drenar vida** — SP X (X ≤ tu Especial), No2 2 (dicho por el dueño: no está en el texto original). Le drenás
   HP al objetivo igual a la diferencia entre tu tirada y su Res.Esp, y te la sumás vos (Excedente de vida si pasa
   tu máximo). *(Auditada 2026-09-27 — primera skill con "tirada personalizada" del 🎯 (`comun/asistente-duelo-hab.js`,
   ver `comun/CLAUDE.md`): se juega como un duelo de verdad (elegís objetivo en el mapa, cuadro compartido), pero en
   el paso "Tirada" en vez de un stat fijo escribís tu propia fórmula — "X + 1dX" — con tu propio texto ("Drenaje"),
   y en el paso "Daño" un texto libre ("efecto a mano") que el cuadro muestra junto a la diferencia numérica entre
   las dos tiradas al resolverse. El drenaje en sí sigue siendo a mano, mismo criterio que Shockwave y Sonic Boom —
   la diferencia entre "Pasos personalizados" (una ventanita aparte, descartada) y esto es que la tirada, el
   objetivo y la contienda SÍ quedan automatizados, solo lo que de verdad no se puede calcular queda a mano.)*
7. ✅ **Balas de sangre** — **SP:** 1. **No2:** 2. **HP:** X (de 1 a tu Especial; tiene que sobrarte vida). Disparás un proyectil de
   sangre: **X d4** de daño, que **ignora la Defensa** (le resta la Defensa especial; sin crítico). Tirás **PdG contra Evasión**, dentro de tu
   Rango. ⚙ Automatizado: al ejecutar se elige la vida (X), se cobra y el duelo tira X d4. *(Auditada 2026-10-13 con el dueño; original:
   «Balas de sangre [1] — Gasta X HP (máximo ESP). Dispara un proyectil tipo 1. El peso del proyectil es igual a la vida gastada.» El «tipo 1»
   pasó al Tipo más chico de hoy, el d4, y el «peso» a la cantidad de dados.)*
8. ✅ **Transfusión sanguínea** — **SP:** 1. **No2:** 1. Le pasás vida de un aliado a otro (**vos podés ser cualquiera de los dos**), los dos
   **dentro de tu Rango**: elegís quién da, quién recibe y **cuánto, hasta 20**. Quien da queda con al menos 1; quien recibe no pasa su máximo (a un
   caído no lo levanta). ⚙ Automatizado en el mapa; ✋ a mano entre invocaciones. *(Auditada 2026-10-13 con el dueño; original: «Transfusión
   sanguínea [1] — Transfiere hasta 20 de HP de un personaje aliado a otro.»)*
9. ✅ **Veneno** — **SP:** 2. **No2:** 1. Maldición: tirás **PdG.Esp contra el Res.Esp** de un enemigo dentro de tu Rango; si ganás, le dejás
   **3 stacks de Veneno** (se suman al que ya tenga). Empate: la regla general. ⚙ Automatizado en el duelo. *(Auditada 2026-10-11 con el dueño;
   original: «Veneno [2] — Maldición (Esp / Res.M). Aplica 3 stacks de veneno.» La tirada pasó de Especial a PdG.Esp, como Taunt.)*
10. ✅ **Nube tóxica** [3] — SP 3, No2 1. Marcás el centro en el mapa; queda una nube de diámetro 3 (radio 1)
    durante 3 turnos. Cada rival que entra, o que sigue adentro en el Mantenimiento, resiste con Res.Esp contra
    tu Especial (tirado una sola vez, al lanzarla); quien pierde queda con 3 stacks de Veneno — una vez
    envenenado no se le vuelve a tirar la resistencia. No afecta a los aliados. *(Auditada 2026-09-28 —
    primera skill con el objetivo "Zona persistente" del 🎯: `duelo: {objetivo:'zona', radio:1, tira:'esp',
    contra:['resmg'], zonaTurnos:3, zonaEstado:{nombre:'Veneno', turnos:3, stacks:3}}`, ver `comun/CLAUDE.md`.
    La pregunta pendiente de `manual-usuario/notas/07-estados.md` — si reingresar ya envenenado suma 1 stack
    o los normales — sigue abierta; hoy, una vez envenenado, la zona ya no vuelve a tirar nada para esa
    persona, así que no llega a probarse.)*
11. ✅ **Sanguijuela** — **SP:** 3. **No2:** 2. (La habilidad de creep del Debuffer, pasada a la clase por el dueño el 2026-11-03.) Tirás **PdG.Esp **2026-11-03 (dueño): ya no deja Herida sombría** (sigue siendo siniestro: lo frena la Res. siniestro; «ahora el efecto es similar pero diferente»).
    contra la Evasión** de un enemigo dentro de tu Rango; si pega, 2d6 de daño siniestro y te curás la mitad de lo que entró. Le queda pegada 4
    turnos: **toda cura que reciba se la lleva quien la lanzó** (hasta su vida máxima; lo que sobra, Vida extra; caído, se pierde). Se la arranca al
    empezar su turno con Fuerza contra tu Ef.Esp. *(`comun/skills-clase.js`, `debuffer-sanguijuela`.)*

## Summoner 🟡 (nivel 1 auditado, P473; nivel 2 casi entero, P474 — 2026-12-14)

El detalle de cada una, en `comun/skills-clase.js` (`summoner-…`, con su `nv2`). Lo que cambió:
- **Invocación** 7 SP (nivel 2: 9 SP, 32 puntos de atributos y 9 de armamento). **Creep al azar**: sin Humanos+.
- **Wallnut** (nv2 C 16), **Enredadera** (nv2 7 casillas), **Duende** (nv2 A 18), **Flor Deku** (nv2 D 16, C 5): sus tiradas, con el Efecto especial.
- **Nube de mosquitos** 5 SP; la mitad del daño cura al summoner (nv2: 7 SP y +3).
- **Raíz Tentacular** 4 SP (nv2: 5 SP, 4d4, hasta 3 turnos). ⏳ Rework a tentáculo que queda en el mapa: falta definirlo.
- **Frenesí**: solo las invocaciones (nv2: +4, 4 SP). **Transformación**: 36 puntos repartibles (nv2: 40 y 13 de armamento).
- ⏳ **Invocar Elemental**: explota con Efecto especial × 2 contra la Res. especial; faltan los atributos claros, los elementos nuevos
  (tóxico, siniestro, luz, ácido) y su nivel 2. ⏳ **Creep al azar** nivel 2 (los 3 puntos de stat).
