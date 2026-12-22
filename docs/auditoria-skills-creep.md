# Auditoría de las habilidades de creep (las de fábrica)

> Arrancada el 2026-10-20 (dueño: «vamos a ver las habilidades de creeps que ya están cargadas… clasificarlas por utilidad… auditando, partiendo
> de lo que sería útil para un warrior, alguien de choque frente a frente»). Las habilidades están en `comun/skills-creep-base.js` (321, con la
> receta `{sp, cd, lenta}` que `armarHab` de `comun/creeps-base.js` calcula con el nivel del creep). Método: **una por una** — el texto original,
> cómo está hoy, la propuesta; el dueño decide; se aplica, se prueba en el mapa y se marca acá.

## Criterios (decididos al auditar)

- **Los golpes usan el arma del creep y van al duelo** (2026-10-20): como los kobolds y goblins auditados (la Picada del Kobold Rabioso): «un
  ataque con su arma» con arreglos (`aA(detalle, arma, ataqueTxt, spCosto)` en la receta → `duelo: {modo: 'arma', arma: {…}}`), con PdG contra
  Evasión o Parry, Bloqueo y crítico. Antes tiraban un daño fijo (2d6 + nivel) sin arma ni duelo.
- **La misma escala que los jugadores**: se compara cada una con la habilidad de clase más parecida y se cobra lo mismo. Referencias:
  Amplificar daño (Warrior: +X dados del Tipo del arma, X SP), Carga (Warrior: +X PdG y +X de daño, X SP), Takle (Tanque: +1 PdG y no se
  puede parrear, 3 SP), Tajear (Asalto: Crítico frecuente +1, Perfora 1 y Sangrado, 3 SP), Lisiar (Asalto: crítico +1/+2 y Lesión, 2 SP).
- **Cada golpe con su identidad** (dueño, 2026-10-20: «me gusta que les des identidad a cada uno»): los golpes simples que hoy son el mismo con
  otro nombre pasan a tener cada uno su toque.
- **Habilidades paralelas entre razas** (dueño, 2026-10-21: «no está mal que existan habilidades paralelas entre bestias y humanoides»): la misma
  mecánica puede estar dos veces, una con sabor de bestia y otra de humanoide (Golpe que sangra ↔ Zarpazo desgarrador). Lo que sí se diferencia es
  dentro de una misma raza.
- **SP**: cada receta trae su `spCosto` (lo que cuesta en modo SP, ver «Creeps con SP» en `comun/CLAUDE.md`); el cooldown queda para el modo
  de siempre.

## Clasificación: las de choque («melee», 70 de las 321)

- **Golpes simples (8):** Golpe fuerte ✅, Tajo veloz ✅, Estocada ✅, Zarpazo ✅, Mordisco feroz ✅, Cornada ✅, Puño de roca ✅, ~~Golpe de pomo~~ (quitado,
  dueño 2026-10-21).
- **Golpes con efecto (~14):** Golpe que sangra, Mordisco que lisia, Golpe atontador, Corte profundo, Zarpazo desgarrador, Zarpa oxidante, Golpe
  glacial, Toque abrasador, Mordisco vampírico, Golpe vigorizante, Golpe brutal y guardia, Golpe de escudo, Golpe doble, Ráfaga de golpes, Aplastar,
  Golpe de mano.
- **Golpes en área (6):** Barrido, Torbellino de acero, Pisotón, Pisoteo múltiple, Golpe sísmico, Coletazo (+ Aura de calor).
- **Golpes lentos y fuertes (6):** Golpe aplastante, Golpe cargado, Remate, Golpe de gracia, Ataque de furia, Devorar.
- **Carga y empuje (5):** Cargar, Embestida, Tackle, Empujón, Empujar a la trampa.
- **Buffs propios (15):** Furia, Grito de guerra, Frenesí, Afilar, Sed de sangre, Coraje, Modo turbo, Rabia ancestral, Fortalecerse, Hambre
  insaciable, Pelaje erizado, Despertar de la piedra, Adrenalina, Saqueo, Furia del jefe.
- **Aguantar y curarse (6):** Segundo aliento, Regeneración rápida, Frenesí de curación, Devorar cadáver, Segunda fase, Escudo de espinas.
- **Control (8):** Aturdir, Agarrón, Romper la rodilla, Desarmar, Lisiar, Romper armadura, Herida sangrante (y Golpe atontador).

## Auditadas

- ✅ **Golpe fuerte** (2026-10-20). Original: «Un golpe cargado con todo el peso.» Antes: 2d6 + nivel de daño fijo, sin arma ni duelo; costo de un
  ataque, cooldown 2. **Ahora** (como el Amplificar daño del Warrior con X = 1): un ataque con su arma que suma **+1 dado del Tipo de su arma**; va
  al duelo; costo de un ataque, cooldown 2 o **1 SP**. Probado en el mapa (creep con Daga: «Daño · Daga · 2d4 + 1 + 1d4»).
- De paso, **Golpe brutal** (Warrior, habilidad de clase): el −2 a la Evasión hasta su próximo turno quedó automático (estado «Guardia baja»).
  Probado en el mapa (Silvia: Evasión 6 → 4, 3 SP).

- ✅ **Tajo veloz** (2026-10-20). Original: «Un corte rápido y certero.» Antes: 1d6 + nivel fijo, sin arma ni duelo. **Ahora** (como la Carga del
  Warrior con X = 1, sin la carrera): +1 PdG y +1 al daño, 1 SP (probado en el mapa). **Subido el mismo día** (dueño: «medio poca cosa… la
  versión más afilada»): **+2 PdG, +2 al daño y Crítico frecuente +1**, costo de un ataque, cooldown 3 o **3 SP** (la Carga con X = 2 más el
  crítico del Tajear). Probado en el mapa (PdG 1d1 → 1d3, +2 de daño fijo, rango del crítico 4 → 3).

- ✅ **Estocada** (2026-10-21). Original: «Una punzada directa al punto débil.» **Ahora**: un ataque con su arma con **Perfora 2 y +1 al daño**,
  costo de un ataque, cooldown 2 o **2 SP** (la que atraviesa armadura). Probado en el mapa (declara «+1 de daño fijo · perfora 2»).
- ✅ **Zarpazo** (bestias, 2026-10-21). Original: «Un zarpazo salvaje.» **Ahora** (dueño): un ataque con su arma con **Crítico potente +2 y +1 al
  daño**, costo de un ataque, cooldown 2 o **2 SP** (como el Lisiar del Asalto sin la Lesión). No sangra: eso es del Zarpazo desgarrador.
  Probado en el mapa (creep con Garras Tipo 4: la declaración dice «+1 de daño fijo · Crítico potente +2»; con crítico, la tabla baja a doble
  con 5 o más y triple con 16 o más). De paso, la declaración del duelo muestra ahora los arreglos de crítico de cualquier habilidad
  (Crítico frecuente, potente, ignora Res. a crítico).

- ✅ **Mordisco feroz** (bestias, 2026-10-21). Original: «Una mordida profunda.» Antes: 2d6 + nivel fijo, sin arma ni duelo. **Ahora** (dueño: «la
  que no suelta»): un ataque con su arma con **+1 dado del Tipo de su arma**; costo de un ataque, cooldown 3 o **3 SP**. Si pega, el objetivo queda
  **Mordido** (no se mueve) y la bestia **Mordiendo** (tampoco se mueve). Al empezar su turno, el mordido tira **Fuerza contra la Fuerza de la
  bestia**, gratis; si no se suelta, el mordisco le vuelve a hacer **el mismo daño** (su arma + 1 dado, restando la Defensa). La bestia lo suelta
  **al empezar su siguiente turno** (o antes, si el otro se zafa). Automatizado en el mapa (`vtt-hexgrid/js/54`). Probado en el mapa (Silvia mordida:
  al empezar su turno, Fuerza 1 contra 6 → sigue atrapada y el mordisco le hace 3d4+6 = 12 − Defensa 3 → 9; al empezar el turno del creep, la
  suelta y se van los dos estados). De paso: en las habilidades auditadas que van al duelo, la descripción ya no manda a «✋ A mano» lo que el
  mapa hace solo (`frasesDe` de `comun/creeps-base.js`).

- ✅ **Cornada** (bestias, 2026-10-21). Original: «Embiste con los cuernos.» Antes: 2d6 + nivel fijo, sin arma ni duelo. **Ahora** (dueño): un ataque
  con su arma con **+1 a la Probabilidad de Golpe y +1 al daño; si pega, lo empuja 1 casilla** lejos de la bestia. Costo de un ataque, cooldown 2 o
  **2 SP**. **Toma carrera**: si se ejecuta de lejos, corre en línea recta hasta quedar al lado (lo que cuesta moverse: 1 No2 por casillero) y suma
  **+1 a la Probabilidad de Golpe, +1 al daño y +1 casilla de empuje por cada casillero que corrió** (al lado +1/+1/1, con uno en el medio +2/+2/2,
  con dos +3/+3/3…). Sin línea recta libre, avisa y deja atacar igual sin la carrera. Automatizado en el mapa (`vtt-hexgrid/js/55-carrera.js`).
  Probado en el mapa (corrió 2 casilleros: «+3 PdG · +3 de daño fijo», pegó y empujó a Silvia 3 casilleros). Si el empujón choca: el daño de colisión
  (P178 ✅: una Constitución por casillero que le faltó, menos la Defensa; contra otro token, cada uno la del otro).

- ✅ **Puño de roca** (constructos y elementales, 2026-10-21). Original: «Un puñetazo que rompe huesos.» Antes: 2d6 + nivel fijo, sin arma ni duelo.
  **Ahora** (dueño: «que sume daño y demora», «+2 al daño»): un ataque con su arma con **+2 al daño; si pega, Demora** (baja 1 lugar en el orden de
  turnos). Costo de un ataque, cooldown 2 o **2 SP**. Probado en el mapa.

- ✅ **Las cuatro variantes del Sangrado** (2026-10-21, dueño: «un golpe simple que solamente añade sangrado; uno que añade perfora y sangrado; uno que
  añade daño y sangrado; uno que añade crítico frecuente y sangrado»; «hacé todas», en versión de humanoide y de bestia). Todas: un ataque con su
  arma; si pega, **Sangrado** (2 de daño por turno durante 2 turnos; se acumula y, con crítico, queda permanente). Costo de un ataque, más:
  - Solo Sangrado — 1 SP o cooldown 2: **Golpe que sangra** (humanoides) y **Zarpazo desgarrador** (bestias).
  - Perfora 1 + Sangrado — 2 SP o cooldown 3: **Corte profundo** (humanoides) y **Colmillos que perforan** (bestias, nueva).
  - +2 al daño + Sangrado — 2 SP o cooldown 3: **Tajo brutal** (humanoides, nueva) y **Desgarro** (bestias, nueva).
  - Crítico frecuente +1 + Sangrado — 2 SP o cooldown 3: **Corte certero** (humanoides, nueva) y **Zarpa certera** (bestias, nueva).
  Antes, las tres que existían tiraban un daño fijo y el Sangrado iba a mano. **Para probar en el mapa.**
- ✅ **La versión fuerte del Sangrado** (2026-10-21, dueño: «una versión fuerte, que salga más cara… con el sangrado como eje identitario, 4 SP»;
  eligió la B): un ataque con su arma con **Perfora 1 y Crítico frecuente +1**; si pega, **Sangrado fuerte: 3 de daño por turno durante 3 turnos**
  (se acumula; con crítico, permanente). Costo de un ataque, más **4 SP** o cooldown 4. **Tajo de carnicero** (humanoides) y **Destripar** (bestias),
  las dos nuevas. **Para probar en el mapa.**

### Movilidad (desde el 2026-10-21)

- ✅ **El Rengo** (2026-10-21, dueño, con sus nombres): un ataque con su arma; si pega, **Rengo 2 turnos** (moverse le cuesta 2 No2 por casillero).
  Costo de un ataque, más **2 SP** o cooldown 3. **Golpe a la rodilla** (humanoides; antes «Romper la rodilla», que solo ponía el Rengo a mano),
  **Tarascón al tobillo** (bestias; antes «Mordisco que lisia») y **Tiro a la rodilla** (humanoides, a distancia; antes «Disparo a la rodilla»).
  **Para probar en el mapa.**
- ✅ **Las redes** (2026-10-21, dueño: «las redes sí me interesan… alguna criatura puede escupir una red»): tira su Probabilidad de Golpe contra la
  Evasión, dentro de su Rango; si gana, **Inmovilizado** (hasta 3 turnos). Al empezar su turno tira Fuerza para soltarse, gratis; un aliado pegado
  puede ayudarlo (1 No2). Cuesta 2 No2 y cooldown 4, o **3 SP**. **Red** (humanoides: Fuerza contra la Destreza de quien la lanzó) y **Tela de
  araña** (bestias, la escupen: Fuerza contra su Efecto especial). Como la Red Nerubian. **Para probar en el mapa.**
- ✅ **Los agarres de las bestias** (2026-10-21, dueño: «con y sin daño»): el estado **Agarrado** (no se mueve; quien agarra queda **Agarrando** y
  tampoco se mueve). Al empezar su turno tira Fuerza contra la Fuerza de quien lo agarra, gratis; lo suelta al empezar el siguiente turno de quien lo
  agarró, o antes si se zafa. **Agarrón** (sin daño: su Probabilidad de Golpe contra la Evasión, pegado; 2 No2 y cooldown 3, o 2 SP) y **Abrazo
  aplastante** (con daño: un ataque con su arma; si no se suelta, el apretón le vuelve a hacer el mismo daño; costo de un ataque, más 3 SP o
  cooldown 3). El mismo mecanismo que el Mordisco feroz (`vtt-hexgrid/js/54`). **Para probar en el mapa.**
### Choque pesado (tanques y warriors, desde el 2026-10-21)

- ✅ **Aguante** (2026-10-21, dueño; uno solo para bestias y humanoides): cuesta 1 No2 y 1 SP (o cooldown 3). Se anuncia «‹creep› se pone en modo
  aguante.» y queda con **+2 a la Defensa y +2 a la Defensa especial** hasta que empiece su próximo turno, contando cada golpe que le pega (aunque la
  armadura lo frene todo; trampas y zonas no cuentan). En su próximo turno, al apretar Atacar, sale el cartel de modo aguante: su ataque suma **+1 dado
  del Tipo de su arma por cada golpe recibido**, **hasta su nivel + 1 dados** (tope, dueño 2026-10-23), **1 SP por dado** (si no le alcanza, los que pueda pagar; en modo cooldown, +1 turno de cooldown a
  Aguante por dado) más los No2 del ataque, y se pasa al duelo. Si no ataca en ese turno, lo pierde. `vtt-hexgrid/js/56-aguante.js`. **Para probar.**

- ✅ **Barrido** (humanoide) y **Coletazo** (bestia) (2026-10-21, «barrido»): le pega a todos los rivales de al lado (flor de diámetro 3, sin contarse);
  su PdG **una vez** contra la **Evasión** de cada uno (solo Evasión: sin Parry, Bloqueo ni Fuerza del golpe) y **el daño de su arma** (dados + Dmg) menos la
  Defensa a quien no le gana; sin dodge roll. El Coletazo además **empuja 1** (con daño de colisión si choca). Los No2 de un ataque y **2 SP**, o cooldown 3;
  es su ataque del turno. Es una cascada de duelos (como el Daño en área del Tanque): el daño **se tira en cada duelo** (dueño: «así como está»; la otra
  opción era un solo daño para todos). **Para probar.**

- ✅ **Romper armadura** (humanoide) y **Arrancar la coraza** (bestia): un ataque con su arma que, si pega, deja **Armadura rota 1**; lo de un ataque y
  **2 SP**, o cooldown 3. **Golpe demoledor** (humanoide) y **Mandíbula trituradora** (bestia), la versión fuerte: **+1 dado** y **Armadura rota doble**;
  **4 SP**, o cooldown 4 (2026-10-21, dueño, «partir la armadura»). Un crítico también rompe armadura (2026-10-23, dueño: se borró la regla de que no); entra aunque la armadura frene todo el daño. **Para probar.**

- ✅ **El que avisa no traiciona** (humanoides) / **Zarpazo erguido** (bestias) (2026-10-21, «golpe anunciado»; era el «Golpe cargado» sin auditar): cargarlo, 1 No2 y
  1 SP o cooldown 3; es su ataque del turno. Queda **Golpe anunciado** y el GM marca a quién apunta (la Mesa y la Crónica lo anuncian). En su próximo turno
  (puede caminar antes), el Atacar lo descarga: ataque con su arma +3 dados del Tipo, **sin Parry**, y si pega **empuja 2**; paga los No2 de un ataque y **3 SP más**
  (en modo cooldown, +3 turnos de cooldown; o «un ataque común» y se pierde). Si el objetivo pegado se aleja, sale **de oportunidad: los No2 de una oportunidad y los 3 SP** (dueño, 2026-10-21).
  Se le cae si **le entran 10 de daño o más mientras lo carga, sumando** (dueño: «que no se corte con cualquier daño»); si no ataca, se pierde.
  (Dueño: el Crítico potente suelto, sin frecuente, no; en su lugar, el empujón de 2.) **Para probar.**
- ✅ **Desarmar** (2026-10-21, «desarmar», humanoides y bestias): **Flash** en el paso del **Bloqueo** (hubo Parry), atacando (en vez de la Fuerza del
  golpe) o defendiendo (en vez del Bloqueo). La tirada es la misma; si gana, el otro pierde lo que tenía en la mano (arma o escudo), que **vuela 2 casillas**
  en una dirección al azar —una **ruleta de casillas** en el mapa— y queda en el piso (el arma: Desarmado hasta levantarla). Reemplaza el resultado de
  siempre. Lo natural no se cae (dueño: una bestia desarma pero no la desarman). **3 SP** (6 en turno ajeno) o cooldown 3. Botón instantáneo 🤺 del GM.
  **Cambio del 2026-10-22 (dueño):** no se declara en el turno («como quien tira pegar fuerte»); la ocasión se da solo con un Parry ganado, y se
  quien defiende solo desarma si paró con el arma, no con el escudo. Le puede sacar al otro un arma o un escudo. **Una bestia con garras sigue
  desarmando** (dueño: «el mecanismo debe existir como posible; cuándo sí o no lo define la mesa»); lo único, su arma natural no se le cae. La opción se elige **adentro del paso 3 del duelo** («🤺 Desarmar a X», al lado de la tirada: cobra, marca
  y tira); el paso 3 dice «🤺 Desarmar» y qué se le cae a quién. La ruleta gira en círculo alrededor del desarmado y frena parejo (3 vueltas, 4,3 s).
  **La comunicación (dueño, 2026-10-22):** quien ataca elige «⚔ Pegar: pasar el bloqueo» o «🤺 Desarmar»; quien defiende, «🛡 Bloquear el golpe» o
  «🤺 Desarmar». Al otro, si todavía no tiró, le aparece «🤺 X intenta desarmarte» / «…intenta quitarte el arma» (solo para que lo sepa; la tirada es
  la misma: «🛡 Bloquear el desarme» / «⚔ Pegar (contra el desarme)»). Si gana el desarme: el cartel «¡X desarmó a Y!» con **✔ Aceptar** (quien
  desarmó, o el GM por él; el otro ve «esperando que X acepte…») → el duelo se achica, la ruleta, el duelo vuelve con «¡DESARMADO!» y «Terminar
  duelo». Si falla: «X intentó desarmar a Y, pero falló» y lo de siempre (atacando: ¡BLOQUEADO!, con contraataque; defendiendo: pasa la mitad y el
  arma con que paró pierde 1 de durabilidad). Los cuatro caminos, probados en el mapa por Claude (Ladrón contra juan).
  **Para probar.** También es skill de clase del **Warrior** (dueño, 2026-10-21: 3 SP, 6 en turno ajeno, sin No2; el mismo botón 🤺). Desde el mismo día (P217) un arma natural también parrea (con su peso; 1 si no tiene): una bestia desarma atacando o defendiendo.

### Choque liviano (desde el 2026-10-21)

- ✅ **Patotear** (humanoides) / **Jauría** (bestias) (2026-10-21, «manada»): un ataque con su arma con **+1 dado** del Tipo por cada aliado suyo pegado al
  objetivo, **hasta +3** (él no se cuenta; tampoco un aliado caído o bajo tierra). Lo de un ataque y 2 SP, o cooldown 3. Sin aliados al lado, avisa y va
  como un ataque común. **Para probar.**
- ✅ **Sal en la herida** (humanoides) / **Morder la herida** (bestias) (2026-10-21, «abrir la herida»; dueño: «si no está sangrando, provoca sangrado; y si
  está sangrando, hace más daño y amplifica el sangrado»): un ataque con su arma; si el objetivo ya sangra, **+2 dados** del Tipo; si pega, **Sangrado** (si
  ya sangraba, +1 al daño por turno). Lo de un ataque y 2 SP, o cooldown 3. Solo el Sangrado (el Veneno no cuenta).
  **Para probar.**

- ✅ **Hit and run** (2026-10-21, dueño: «picar y alejarse»; nombre en inglés; una sola para bestias y humanoides): un ataque con su arma; pegue o no,
  después se aleja hasta 2 casilleros, gratis (sin No2) y sin dar ataque de oportunidad (el cartel del movimiento libre del dodge roll). Costo de un ataque, más 2 SP o cooldown 3.
  `vtt-hexgrid/js/57-alejarse.js`. **Para probar.**

- ✅ **Salto** y **Salto aplastante** (2026-10-21, dueño: «se saltea hasta dos casilleros, es decir, que se desplaza tres»): al elegir el objetivo, salta
  por encima de lo que haya (no paredes ni Sólidos) hasta una casilla libre pegada al objetivo, a 3 casilleros o menos, sin No2 ni ataque de
  oportunidad, y ataca con su arma. Es un salto de **1,5 metros de altura**: si pasa por encima de algo con colisión, pregunta si puede saltarlo (lo
  decide la mesa). **Salto** (choque liviano): +1 a la Probabilidad de Golpe y Crítico frecuente +1; costo de un ataque, más 2 SP o cooldown 3.
  **Salto aplastante** (choque pesado): al caer, los rivales pegados tiran **Res.CC contra su Fuerza** (dueño: «en vez de Agilidad, Res.CC»); quien no
  llega queda **Sentado**; después, el ataque con **+2 al daño**. Costo de un ataque, más 3 SP o cooldown 4. Si ya está al lado, ataca sin saltar
  (el aplastante igual sienta a los de al lado); si no llega o no hay dónde caer, avisa y deja atacar igual. `vtt-hexgrid/js/55-carrera.js`
  (`saltoHab`, `saltoAplastar`). **Para probar.**

- ✅ **Puñalada por la espalda** (humanoide), **Mordida a traición** (bestia) y **Puñalada trapera** (la fuerte) (2026-10-21, «por la espalda»): un ataque
  con su arma; si está en el **punto ciego** del objetivo, **+1 dado de su arma** y **Crítico frecuente +1** (más el +1 PdG de todo ataque por la espalda).
  La trapera, si además viene **en sigilo**, **duplica los dados del arma** en lugar del +1. A la espalda se llega en sigilo, con **Paso ligero** o con el
  objetivo **flanqueado** (si no, el objetivo se da vuelta: la regla del oído). Si no está en la espalda, avisa y deja atacar igual, sin el bono. Lo de un
  ataque y **2 SP** (trapera **4 SP**), o cooldown 3 (trapera 4). Junto con esto, la pasiva **Pasos silenciosos** pasó a llamarse **Paso ligero** (dueño).
  **Para probar.**

- ✅ **Ráfaga de cortes** (humanoide) y **Ráfaga de zarpazos** (bestia) (2026-10-21): un solo duelo (dueño: la opción 2, «el golpe vale por tres»): un ataque
  con su arma con **+2 dados** (la Defensa se resta una vez); **los efectos al golpear del arma se tiran tres veces** y **su Perfora vale en cada corte** (dueño: «perfora
  cada uno de los tres golpes»: con Perfora 1, cada corte asegura 1 que pasa la Defensa, así que pasan al menos 3). Lo de un ataque y **3 SP**, o cooldown 3. (Se descartó: tres duelos seguidos, con tres Evasiones.) **Para probar.**

- ✅ **Cordón oculto, cambiado** (2026-11-03, dueño): tropieza, avanza una casilla y tira Agilidad contra la Destreza (mínimo de una comprada); si gana,
  cae parado; si pierde, Sentado y Tropezado (no se mueve más en ese turno, si fue en el suyo). Las guardadas se ponen al día solas.

### Rango (desde el 2026-10-21)

- ✅ **Vigilancia** (2026-10-21, dueño; una sola para bestias y humanoides, y sumada al **Shooter** como habilidad de clase): 1 No2 y 2 SP (o cooldown 3);
  para un creep es su ataque del turno. Se anuncia «‹creep› se pone en vigilancia». Hasta que empiece su próximo turno, el primer rival que se mueva
  dentro del alcance de su arma, a la vista y con línea de tiro libre, se frena ahí (como con la oportunidad) y quien maneja al vigilante ve «¿Dispara?»:
  sí → un duelo normal con su arma, con **+2 a la Probabilidad de Golpe** (dueño: «para justificar los 2 SP»; paga los No2 de un ataque) y se le va
  la vigilancia; «Dejarlo pasar» → sigue vigilando. Sin No2 para el disparo,
  avisa y el rival sigue. Quien ya estaba adentro, solo si se mueve; un rival en sigilo que no se ve, no. El alcance se dibuja en el mapa para todos.
  `vtt-hexgrid/js/58-vigilancia.js` (+ js/17). **Para probar.**

- ✅ **Apuntar a la cabeza** (hasta el 2026-12-22, «Tiro a la cabeza») (**desde el 2026-12-22 termina el turno**, con un aviso antes: `cierraTurno` del estado, `CreepAcciones.cierraTurno`) (2026-10-21, «tiro apuntado»): un turno apunta (anuncio «{nombre} apunta con calma…»; es su ataque del turno) y queda **Apuntando
  a la cabeza**: su próximo disparo **+2 PdG, Crítico frecuente +1 y Crítico potente +1** (dueño: «+1 a cada uno de los bonos de crítico», en vez de potente
  +2); se gasta al disparar. **Si le hacen daño** antes (que le llegue a la vida; si la armadura lo frena todo, no), **pierde la puntería**. 1 No2 y 2 SP, o
  cooldown 3. **Para probar.**

- ✅ **Disparo señalador** (2026-10-21, «señalar para todos»): un ataque con su arma que, si pega, deja al objetivo **Presa** 2 turnos (**Evasión −1** —dueño:
  en vez de +1 PdG a cada uno, más fácil y vale contra todo— y **+2 al daño** de todos sus rivales, con arma o habilidad) y **Marcado** 2 turnos. Lo de un
  ataque y **2 SP**, o cooldown 3. El Support va a reusar la Presa («Señalar la presa»). **Para probar.**

### Casters (desde el 2026-10-21)

- ✅ **Bola de fuego** (Mago, 2026-10-21, dueño, tras una simulación de 20.000 lanzamientos contra un grupo con equipo común): flor de diámetro 3 con
  el centro dentro de su Rango; su PdG.Esp contra la Evasión de cada uno (dodge roll); **2d6 + ¼ de su Efecto especial** de fuego (lo frenan la Defensa
  especial y la resistencia al fuego; ¼ para abajo, como toda habilidad) y **Quemadura**. Cuesta **tanto SP como su Especial** (`spCosto: 'esp'`,
  P216: uno sí, uno no) o cooldown 2, y **4 No2**. En la simulación: sin Ef.Esp ~6 por lanzamiento, con ¼ ~12, con ½ ~18 (demasiado). **Para probar.**
- ✅ **Confusión** (Debuffer, control mental, 2026-10-21, dueño: «arrancaría con alguna de las mentales»): su PdG.Esp contra la **Res.Mt** de un
  rival dentro de su Rango; si gana, **Confusión 1 turno** (no los 2 del estado: la mitad de sus resultados son malos). Cuesta **2 No2** y **3 SP**, o
  cooldown 4. La Confusión la tira el mapa (js/20). Siguen en la familia: Susurros de locura (área), Grito de pánico (Miedo alrededor), Palabra de
  silencio. **Para probar.**
- ✅ **Mal de ojo** (Debuffer, «maleficios», 2026-10-21): el Enyetar de los personajes para creeps: después de que un personaje tira, su PdG.Esp contra la
  Res.Esp (a su Rango y a la vista); si gana, esa tirada se repite y queda la peor. **Flash** (dueño): en turno ajeno cuesta el doble. **5 SP** sin No2, o
  cooldown 3 (los números del Enyetar). El GM la usa desde el **botón 🧿** (dueño: «el botoncito arriba donde los jugadores tienen la moneda… y con el duelo
  abierto, en el menú paralelo»): `vtt-hexgrid/js/60-mal-de-ojo.js`. **Para probar.**
- ✅ **Cadena de rayos** (Mago, 2026-10-21): PdG.Esp contra la Evasión de un rival a su Rango; **2d4 eléctrico** (sin el Ef.Esp: P216 en pausa; lo frenan la
  Defensa especial y la resistencia eléctrica) que **salta** con la regla general del rayo (al más cercano a 4 o menos, la mitad de lo que entró, sin repetir,
  hasta 1; por el agua en un charco) y **20 % de Parálisis** 1 turno al primero. **3 No2** y **3 SP**, o cooldown 3. **Para probar.**
- ✅ **Arma elemental** (2026-10-31, dueño: las cinco de abajo pasan a ser UNA habilidad que elige el elemento al usarla, **+1d6** en vez de 1d4, el tóxico
  con mínimo 2 y dos elementos más: ☀ luz (Marcado) y 🌑 siniestro (Herida sombría y Punto débil, 2 turnos)). Mismo costo (2 No2 y 2 SP, o cooldown 3).
  Los creeps guardados con las viejas se pasan solos a la nueva (`Combatiente.migrarArmasElementales`). Probada en el mapa (luz, siniestro, tóxico).
  🎰 (2026-11-01, dueño) al azar (el rodillo) 2 No2 + 1 SP, o eligiendo 2 SP (cooldown 3 / 4); también para el Support de jugador (1 No2 + 2 / 3 SP, propuesta de Claude).
- (Historia) ✅ **Arma ígnea, Arma helada, Arma eléctrica, Arma ácida, Arma venenosa** (Support, «arma elemental», 2026-10-21, dueño: «que cada creep tenga
  uno… y el daño especial se sume al daño habitual del ataque»): le encanta el arma a un aliado a su Rango (o la propia) **3 turnos de ese aliado**: cada
  golpe con arma que pega suma **+1d4 del elemento**, daño directo (solo lo frena la resistencia a ese elemento; no se multiplica con el crítico), y lo
  de la Carga Elemental sobre esa parte: fuego ×1,5; hielo Escarcha 1 (+1 cada 5); rayo salta (la mitad de lo que entró) y 20 % de Parálisis 1 turno;
  ácido Armadura rota 1 (+1 cada 5); tóxico Veneno, 1 stack cada 3 (mínimo 1). **Una sola a la vez** (la nueva reemplaza). Es su acción de ataque del
  turno (como la Vigilancia). Cuesta **2 No2** y **2 SP**, o cooldown 3. Decidido: 1d4 fijo (no el Ef.Esp: P216 en pausa) y la Escarcha y la Armadura
  rota en cada golpe (no con probabilidad: son el atractivo del buff). Sirven igual con armas naturales. **Para probar.**

- ✅ **Remate** (humanoides) / **Ir por el herido** (bestias) (2026-10-23, choque pesado, «remate»; dueño: «la versión escalonada» y el nombre de la
  - **2026-12-15 (dueño)**: con más de la mitad de la vida, **+1 dado** («entonces siempre hace algo»); ya no hay cartel «No califica».
- ✅ **Pisotón** (Choque pesado, «aturdir», 2026-10-26; el Shockwave del Tanque, un escalón arriba; dueño: «tira fuerza contra resistencia al crowd control… o mejor aún, que pueda elegir dodge roll o resistir», «que sea con flash», el daño «el 1 con el 2»): **Flash** (el botón ✨ del GM, «alrededor suyo»; en turno ajeno, el doble). Una onda alrededor: su **Fuerza** contra cada rival pegado, que elige **Res.CC** (si gana, nada) o **Evasión** (si gana, el **dodge roll**: salir de al lado; `dodgeConEva`, nuevo en el duelo). Al que no se salva: **la diferencia de daño, físico y directo** (la armadura no lo frena, tampoco la Defensa especial) y **Pajaritos 2 turnos** (los del Shockwave de clase). Si eligió esquivar, ganó la Evasión y no salió: Pajaritos sin daño (la Fuerza no le ganó). 3 SP o cooldown 3. Reemplaza al Pisotón «a mano» de la biblioteca. **Para probar.**
  bestia). Original: «Un golpe de gracia contra alguien herido: si el objetivo tiene menos de la mitad de HP, +1 dado (a mano).» Ahora: un ataque con su
  arma; al elegir el objetivo el mapa mira su vida (`vtt-hexgrid/js/69-remate.js`, `Combatiente.remateDados`): **la mitad o menos, +2 dados** del Tipo
  de su arma; **un cuarto o menos, +3**; si no, un ataque común. Mesa y Crónica. Lo de un ataque y **2 SP**, o cooldown 3. **Golpe de gracia** («el golpe
  más fuerte que sabe dar») queda aparte, a revisar con el concepto 1. **Para probar.**

- ✅ **¡A la carga!** y **Arenga** (Support, «grito de guerra», 2026-10-23, dueño: «vamos a hacer dos: uno +2 a todo lo ofensivo, cuatro casilleros, dos
  turnos; y uno +1 a todo, ofensivo y defensivo, como el Bendecido, cuatro casilleros, tres turnos»). Síntesis de los cuatro gritos de los creeps de «El
  origen» — Aullido de la manada, ¡Por el amo! y ¡A laburar! (los tres: Bendecido 2 turnos a 3 casillas) y Marca del amo (+1 PdG y Crítico frecuente +1, a 4)
  — y de los dos de fábrica a mano (Aullido de manada, Grito de ánimo: +2 de daño). Los seis salieron del pool; en la partida los creeps conservan sus
  copias. **¡A la carga!**: a sus aliados a 4 o menos (no él), +2 a la PdG, PdG.Esp, daño y Ef.Esp, 2 turnos; **2 No2 y 3 SP**, o cooldown 3. **Arenga**:
  Bendecido 3 turnos a los mismos; **1 No2 y 2 SP**, o cooldown 3. No se apilan (otro igual renueva los turnos). Los costos los propuso Claude. **Para probar.**

- ✅ **Sanar**, **Bálsamo**, **Círculo de sanación** y **Aura sanadora** (Support, «curar», 2026-10-23, dueño: «una sea de regeneración y la otra sintetizamos el
  heal como un heal»; «el área de diámetro 5, durar 4 turnos… se tira el dado de 6 por la zona… se active 4 veces… cura a todos los aliados»; «un aura de
  curación de diámetro 11 alrededor del propio caster… 4 turnos un dado de 6 por turno»). Síntesis de las de «El origen» (Savia que cierra heridas 2d6,
  Esporas curativas 2d4+2, Regeneración 5 × 3) y de las de fábrica a mano (Curación menor y mayor, Canto revitalizante, Polen sanador, Zona sagrada, Aura
  sanadora), que salieron del pool; referencia: el Heal de los personajes (1d6+4). **Sanar**: él o un aliado en su Rango, 1d6+4 (no levanta a un caído);
  1 No2 y 2 SP, o cooldown 2. **Bálsamo** (no «Regeneración»: ya hay una de fábrica, la del tanque sobre sí): Regeneración 4 por turno, 3 turnos; 1 No2 y
  2 SP, o cooldown 3. **Círculo de sanación**: zona de diámetro 5 (19 casillas) en su Rango, 4 turnos; al ponerla y en cada ronda nueva (4 veces) una
  tirada de 1d6 cura a todos sus aliados adentro; 2 No2 y 4 SP, o cooldown 4. **Aura sanadora**: estado de 4 turnos; al activarla y en cada ronda nueva
  (4 veces), 1d6 a sus aliados a 5 o menos (diámetro 11), él incluido; el token muestra el aura verde; 2 No2 y 4 SP, o cooldown 4. El motor de los
  pulsos: `vtt-hexgrid/js/70-curacion.js`. Los costos los propuso Claude. **Ajuste del dueño (el mismo día)**: «que sea un número fijo en lugar de un dado,
  para no tener que tirar dados: que al empezar el turno… cure a los que estén ahí» → el Círculo y el Aura curan **4 fijos**, al ponerlos y **al empezar cada
  turno de quien los creó** (sin orden de turnos, cada ronda), 4 veces; con **burbujitas verdes** mientras duran y sobre cada uno que se cura. Y una quinta,
  **Oleada sanadora**: el Sanar (1d6+4) a cada aliado de una flor de 7 en su Rango (él incluido), 2 No2 y 4 SP, o cooldown 4. Probadas en el mapa el
  2026-10-23; las burbujitas pasaron a chispitas con un borde ondulado que sigue el área. **Ajuste del dueño (el mismo día, al ver el reporte)**: el Aura
  cubría más que el Círculo por lo mismo → **el Aura cuesta 3 No2 y 5 SP** (cooldown 4).

- ✅ **Hálito polar** (Mago, «cono de frío», 2026-10-23, dueño: «un cono de frío… algo así como hálito polar»): reemplaza al viejo **Aliento gélido** del pool
  (a mano). El cono de 16 casillas al frente (el de Sonic Boom: sin dodge roll); PdG.Esp contra la Evasión de cada rival del cono; **2d4 de hielo** (lo frenan
  la Defensa especial y la resistencia al hielo) y **Escarcha** (−1 No2 máximos, 2 turnos). **Con dodge roll** (dueño, 2026-10-24: «tirar solo Evasión no
  tiene sentido; sí o sí con dodge roll: hay que salir de la superficie»): quien gana la Evasión puede salir del cono moviéndose; si sigue adentro, le pega. **Con el Ef.Esp** (dueño, 2026-10-24: «con Ef»): **2d4 + ¼ de su Efecto especial**, y por P216 (2026-10-23: una skill que suma el Ef.Esp
  cuesta en proporción a él) **cuesta su Especial en SP**, o cooldown 3; 3 No2. Costos propuestos por Claude. **Para probar.**

- ✅ **Coraza de púas** y **Velo espejado** (Support, «devolver el daño», 2026-10-24, dueño: «un buff que le da a un aliado Espinas y otro que le da
  Espejo»): los presets de siempre, ya automatizados en el duelo, a él o a un aliado dentro de su Rango, sin tirada (como el Bálsamo). **Coraza de púas**:
  Espinas 3 turnos (cada golpe cuerpo a cuerpo que recibe le devuelve al atacante ¼ del golpe, directo a la vida). **Velo espejado**: Espejo 3 turnos (lo
  mismo con el daño especial, a cualquier distancia). 1 No2 y 2 SP, o cooldown 3 (los propuso Claude). **Para probar.**

- ✅ **Maldición de la coraza** (Debuffer, «bajar la armadura», 2026-10-24, dueño: «vamos con el 4»): reemplaza a la vieja **Maldición** del pool (a mano:
  «pierde 2 de Res.Esp y 1 de Defensa»). Su PdG.Esp contra la Res.Esp de un rival dentro de su Rango; si gana, el estado nuevo **Coraza maldita**
  (`comun/estados-presets.js`): −2 Defensa y −2 Defensa especial durante 3 turnos, contra todos (no se apila: renueva). 2 No2 y 3 SP, o cooldown 3 (los
  propuso Claude). **Para probar.**

- ✅ **Bendecir el arma** (Support, 2026-10-24, dueño: «vamos con bendecir el arma, que tenga flash»): **Flash** — se usa en cualquier momento y en turno
  ajeno cuesta el doble (el cooldown o el SP; la marca nueva `flash` de una habilidad de creep: `Combatiente.esFlash`, el cobro en `CreepAcciones.ejecutarHab`
  con `{doble}`, que decide el mapa en js/12) y sin No2 (P136). A él o a un aliado en su Rango, el estado nuevo **Arma bendecida**: una carga (como el Arma
  envenenada) que suma **+1 dado del Tipo de su arma** al daño de su próximo ataque con arma (`golpe.dados`, nuevo en las cargas); si no ataca, se va a los 2
  turnos. 2 SP o cooldown 2 (los propuso Claude). Queda en el pool la **Bendición** vieja (a mano: +1 Daño y +2 Defensa 3 turnos), otra cosa. **Para probar.**

- ✅ **Muro de fuego** (Mago, 2026-10-24, dueño: «que tenga un mínimo de 3, pero que se pueda ampliar por un costo adicional en SP, y cada 2 casilleros
  también un nitro; uno castea muro, te pregunta de qué largo, ahí te confirma el costo y ahí se ejecuta»): reemplaza a la vieja **Llamarada** (a mano). La
  zona en línea de la Varita del muro de fuego, de **3 a 8 casillas** (`largoVariable`; el cartel del largo y la confirmación: `muroLargo`, vtt-hexgrid/js/12;
  lo de más, `CreepAcciones.ejecutarHab(…, {extra})`), empieza dentro de su Rango, dura 3 turnos: **1d6 de fuego y Quemadura** a quien la cruza (cada paso
  adentro) o empieza su turno adentro. **Ajuste del dueño (2026-10-24)**: «1d6 me parece muy poco, sobre todo si se reduce con Def.Esp» → **3d4 de fuego
  directo** (no lo frena la Defensa especial; sí la resistencia al fuego). Costo (**ajuste del dueño, 2026-10-24**: «1 No2 por 4 casilleros, y cada casillero adicional +1 No2 y +1 SP»): **4 casillas** (el mínimo), 1 No2 y 3 SP (o
  cooldown 3); cada casilla de más +1 No2 y +1 SP (en modo cooldown, +1 al cooldown cada 2); 8 casillas: 5 No2 y 7 SP. Daño fijo: no suma el Ef.Esp. Los números los propuso Claude. **Para probar.**

- ✅ **Maldición de la sequía** (Debuffer, «cortar la regeneración», 2026-10-24, idea y decisiones del dueño: «una maldición que anule regeneración de HP y
  SP»; «se resiste con Resistencia Especial; sólo corta las regeneraciones de SP y HP propias, no las externas»): su PdG.Esp contra la Res.Esp de un rival en
  su Rango; si gana, el estado nuevo **Sequía** 3 turnos (`Combatiente.sequia`): al empezar el turno no recupera la vida de sus pasivas ni la de su equipo, ni
  su SP Regen (personaje, invocación y creep, también en modo SP); la Regeneración que le da otro, una cura o una zona entran igual. 2 No2 y 3 SP, o cooldown
  3 (como la Maldición de la coraza). **Para probar.**
  **🏜 Rehecha el 2026-12-09** (dueño: «como maldición en sí es medio floja, que es prácticamente como dejar una herida maldita»; «que durante dos
  turnos, toda curación y regeneración sea negativa»): **Sequía 2 turnos**: toda cura y regeneración, propia o de otro (pociones, habilidades, la
  Regeneración de un aliado, zonas, pasivas, equipo), le **saca** esa vida en lugar de dársela, sin bajar de 0 (`Combatiente.curaQueEntra` negativo,
  `sequiaTxt`), y el SP que recuperaría al empezar el turno lo pierde. No está en el pool de clase de los jugadores; la tiene el D2 Tóxico (nv3–5).
  Probada en el mapa: la Gota de miel de la Abeja obrera a un Sanador con Sequía le sacó 4 (23 → 19).

- ✅ **Ojo certero** (Support, 2026-10-24, dueño: «+2 al crítico potente, +2 al crítico frecuente durante 2 turnos; hacer el conteo de turnos de manera tal
  que el personaje afectado por el skill inicie y termine 2 turnos completos con ese efecto»): a él o a un aliado en su Rango, sin tirada; el estado nuevo **Ojo
  certero** (Crítico frecuente +2 y potente +2, 2 turnos) con la marca nueva **`turnosCompletos`** (`Combatiente.terminarTurnoEstados`): el turno en que se lo
  dan no cuenta nunca. Antes, un estado puesto en el propio turno de quien lo recibe perdía un turno completo (ese turno a medias contaba). 1 No2 y 3 SP, o
  cooldown 3 (los propuso Claude). **Para probar.**

- ✅ **Descarga arcana** (Mago, 2026-10-24; primero «Rayo cargado», dueño: «vamos con el rayo cargado, con la añadidura de que si el creep lo empieza a cargar estando cubierto por la
  niebla, se revela su ubicación: una luz recubre al creep, como si quedara marcado»): el golpe anunciado (vtt-hexgrid/js/63) con un **hechizo** (lo nuevo:
  `golpeAnunciado.duelo` puede ser una Ejecución de habilidad; descarga con `no2Golpe` y `spGolpe`; no sale de oportunidad). Un turno junta energía mirando
  a un rival (su ataque del turno, 1 No2 y 2 SP) y queda con **Carga arcana** (estado nuevo, con `marcado`: brilla y se lo ve en la niebla; lo público del creep
  ahora lleva la marca); 10 de daño se lo cortan. En su próximo turno, al apretar Atacar: «Descargar», su PdG.Esp contra la Evasión del que anunció, **4d6
  arcano** (2 No2 y 3 SP; dueño: «si no va a tener ningún efecto vinculado al eléctrico, que el daño sea arcano»). Los números los propuso Claude. **Para probar.**

- ✅ **Aguja del desamparo** (Debuffer, «exponer», 2026-10-24, dueño: «algo de expuesto, pero un proyectil mágico que si pega deja expuesto: un poquito de
  daño con un poquito de debuff»; «un dado de 6 de daño directo, se esquiva con evasión»; el nombre lo eligió el dueño): su PdG.Esp contra la Evasión de un
  rival en su Rango; si pega, **1d6 arcano directo** (no lo frena la Defensa especial) y **Expuesto** hasta que empiece el próximo turno del objetivo (el
  estado de Degollar: Evasión a la mitad, sin reacciones que cuesten No2). Es la primera que se lo pone a un rival. 2 No2 y 3 SP, o cooldown 3 (como la
  Maldición de la coraza; daño fijo, P216). **Para probar.**

- ✅ **Estandarte de guerra** (Support, «estandarte», 2026-10-24, dueño: «+3 a la probabilidad de golpe, +5 al daño, 10 por nivel de HP, sin ningún tipo
  de defensa ni resistencia»; «permanente hasta que se rompa»; «el diámetro tiene que ser de 7»; el aura, «algún estilo marcial, después te digo»; «en cualquier lugar dentro de su rango»; «con cooldown, de 4 pero
  disponible desde el inicio del combate»): clava un estandarte en una casilla libre dentro de su Rango (un creep nuevo de su bando, quieto, sin ataques, con su imagen de bandera; no entra al orden de turnos ni da
  experiencia ni botín). Sus aliados a 3 casillas o menos (él incluido) suman **+3 al PdG (o PdG.Esp) y +5 al daño** mientras siga en pie, con arma o con
  habilidad (`cfg.estandarte` del duelo; también en el ataque de oportunidad); con 0 de vida se rompe y se va. Uno por creep. El aura: la línea punteada dorada
  sobre las casillas, un velo carmesí y, por fuera, un anillo con banderines que flamean (`vtt-hexgrid/js/73`). 2 No2 y 4 SP, o cooldown 4 (sin arrancar el combate en cooldown: `disponibleAlInicio`). El anillo sigue la forma del área con las puntas redondeadas. **Para probar.**

- ✅ **Meteoro** (Mago, «área anunciada», 2026-10-24, dueño: «se esquiva con dodge roll; se anuncia como una sombra, viene del cielo»; se llamó Lluvia de
  meteoros hasta el ajuste del mismo día: «cooldown 3, pero que empiece activado el cooldown, tipo lento; 4d6 físicos, 2d6 de fuego directo; de nombre, Meteoro»): marca el centro dentro de su Rango y queda una **sombra** (diámetro 5) que todos ven, con la Mesa y la Crónica. Al
  empezar su próximo turno (con orden de turnos; sin orden, en el próximo cambio de ronda) cae: la explosión en todas las pantallas y un área con el centro
  fijo donde **cada uno arranca en el dodge roll** (sin tirada, como la Tormenta arcana); quien no sale recibe **4d6 físico** (lo frena la Defensa) y **2d6
  de fuego** (lo nuevo: `hab.dano.extra` → `dano.magico` del duelo; directo, menos la resistencia al fuego). Le cae a todos los de adentro menos él, también a
  sus aliados; no a los caídos. Si él cae antes, la sombra se disipa. Es su ataque del turno. 2 No2 y 5 SP (propuesta de Claude), o **cooldown 3 que arranca
  el combate activo**, como una lenta (`arrancaEnCooldown`). Probado en el mapa el 2026-10-24 (con 4d6 de fuego; falta verlo desde un jugador).

- ✅ **Anulación** (Debuffer, el «Dispel Magic», 2026-11-01, dueño: «Anulación me gusta, todo el resto va bien»): flor de diámetro 5 en su Rango, Ef.Esp contra la Res.Mt de cada rival; al que no resiste le saca UNO de sus estados buenos mágicos, el que elige quien la usa (2026-11-02, dueño: «no puede cancelar todos, tiene que elegir uno»); además, de las zonas del área con creador (mágica, nube, fuego de hechizo) o luces, elige UNA y tira contra la Res.Mt de su creador (si gana, la recorta; 2026-11-02); saca trampas mágicas y portales, cierra el Ojo de Kicillof y desvanece las invocaciones si su invocador no resiste. 2 No2 y 5 SP, o cooldown 4. Igual que el Pergamino de anulación (Raro, 90).
  🎯 (2026-11-02, dueño) DIRIGIDA: a un blanco en su Rango (radio 0): un rival → un estado mágico elegido; una invocación → contra su invocador; una casilla con zona(s) → elige una, tirada contra su creador, se va ENTERA; el Ojo de Kicillof → se cierra. El Pergamino de anulación queda en área (diámetro 5; la zona elegida pierde solo las casillas de adentro). También para el Debuffer de jugador y la Varita de la anulación (Buena, 80, 1 No2 + 2 SP).
- ✅ **Disipar** (Debuffer, «romper lo que lo protege», 2026-10-25, dueño: «el usuario de disipar elige cuál quitar»): su PdG.Esp contra la Res.Esp de un
  rival en su Rango; si gana, la pantalla del GM muestra los estados buenos del objetivo (no los que salen del equipo o las pasivas) y elige cuál sacarle
  (`disipar: true` en el efecto; js/13). Sin estados buenos, no pasa nada. 2 No2 y 3 SP, o cooldown 3 (costo propuesto por Claude, como las maldiciones). Probado en el mapa el 2026-10-25 (GM, «Claude · pruebas»): ganó contra juan, el menú mostró
  sus tres estados buenos con la duración y el detalle, se eligió Escudo especial y se lo sacó (la Mesa: «le sacó Escudo especial»). Falta: que lo vea un jugador.
- ✅ **Señalar la presa** (Support, «concentrar el fuego», 2026-10-25, dueño: «menos 2 a Evasión y más 4 al daño»): su PdG.Esp contra la Res.Esp de un
  rival en su Rango; si gana, **Presa señalada** 2 turnos (preset nuevo: Evasión −2, `presa: 4`; `presaContra` de js/13 suma ese daño a todo el que lo
  ataca y, con dos Presas encima, vale la más fuerte) y **Marcado** los mismos 2 turnos (dueño, el mismo día: «que quede como marca visible, que no se
  pueda ocultar y que se vea a pesar de la niebla de guerra»). 1 No2 y 2 SP, o cooldown 3 (costo propuesto por Claude). Probado en el mapa el 2026-10-25 (GM): ganó contra juan, le llegó la Presa señalada
  2 turnos, su Evasión pasó de 8 a 6 y el ataque siguiente del Escarabajo declaró «🎯 contra la presa: +4 al daño». Falta: que lo vea un jugador.
- ✅ **Lanza de luz** (Mago, «daño concentrado», 2026-10-25, dueño: la línea que atraviesa «y que además deje un estado de −2 a la resistencia especial»,
  2 turnos; «el largo tiene que ser todo el largo del rango»): línea tan larga como su Rango (`largo: 'rango'`), desde él (la de la Varita láser, con fuego amigo); tira su PdG.Esp una vez y cada uno se defiende con su Evasión; al que no
  esquiva, 3d6 arcano (lo frena la Defensa especial) y **Deslumbrado** 2 turnos (preset nuevo: Res.Esp −2). 2 No2 y 4 SP, o cooldown 3 (costo y daño
  propuestos por Claude). Probado en el mapa el 2026-10-25 (GM, contra juan): 13 de daño y Deslumbrado (Res.Esp 6 → 4).
- ✅ **Corroer** (Debuffer, «romper lo que lo protege», 2026-10-25, dueño: «un ataque de daño ácido que rompe armadura»): su PdG.Esp contra la Evasión de
  un rival en su Rango; si pega, 2d6 ácido (lo frenan la Defensa especial y la resistencia al ácido) y la regla del ácido de siempre (`porDano`: Armadura rota
  1, y una más cada 5 de daño que entra). 2 No2 y 3 SP, o cooldown 3 (daño y costo propuestos por Claude). Su versión bestia es el **Escupitajo ácido** (dueño, el mismo día: «puede ser el nombre para la versión no humanoide/bestia»): misma mecánica y números; reemplaza al viejo, que era a mano («−1 Defensa 2 turnos», también sacado de `APLICA` en `creeps-base.js`). Corroer queda para todas las razas menos bestias y alienígenas. Probado en el mapa el 2026-10-25: 14 de ácido a juan (2d6 + Estandarte + Presa) y «Armadura rota ×3 (por 14 de daño)»; con una cota puesta (Defensa 5), las roturas bajan la pieza. (Parecía que de varias Armaduras rotas juntas se perdían algunas; era que se repartían al azar entre la cota y el Peto de tablas que juan ya tenía.)
- ✅ **Armas perforantes** (Support, «a un aliado», ex «Abrir la guardia», 2026-10-25, dueño: «un skill de support no trabaja sobre rivales en general, sino sobre aliados: que le otorgue a un aliado un estado que le hace perforar 3 de defensa y 3 de defensa especial durante X»): a él o a un aliado en su Rango, sin tirada (como Ojo certero), **Armas perforantes** (el estado, con el mismo nombre) 3 turnos completos (preset nuevo, `perforaGolpe: 3`, `perforaEsp: 3`; `Combatiente.perforaDeEstados`): en cada golpe del que lo tiene, 3 puntos pasan siempre la Defensa (la Perfora de siempre, sumada a la del arma) y, si el daño lo frena la Defensa especial, 3 pasan siempre esa también (js/13 `dueloAplicarDano`). No vale en un crítico (ya ignora la Defensa). El dueño, el mismo día, le puso el nombre y 3 turnos («al poder fallar, prefiero que dure un turno más»); costo propuesto por Claude, que el dueño mantuvo: 1 No2 y 3 SP, o cooldown 3. **Para probar.**
- ✅ **Zap** (Mago, «rayo paralizante», 2026-10-25, dueño: «un dado de 4 de daño directo eléctrico con salto. El primero parálisis seguro. Si hay un segundo salto, 50 % de parálisis. Si hay un tercer salto, 25 %»; y el mismo día: «no se esquiva con Evasión: el daño pasa y se tira resistencia especial para intentar resistir el estado»): a un rival en su Rango, 1d4 eléctrico directo que entra siempre (no lo frena la Defensa; sí la Res. eléctrica); su PdG.Esp contra la Res.Esp del objetivo decide la Parálisis 1 turno (marca nueva `danoSiempre` del duelo: si gana el objetivo, el daño sigue y los estados quedan «lo resistió»; cartel «⚡ EL DAÑO ENTRA»). Salta con la regla de siempre (la mitad de lo que entró, 4 → 2 → 1): al primero que alcanza, 50 % de Parálisis; al segundo, 25 % (`cadena.paralisis`, js/13 `dueloCadena`, a la vista como la flecha de tormenta; en el agua, el doble). Leído así: «el primero» = el golpeado, «segundo» y «tercer» = los dos que puede alcanzar saltando (con 1d4 y la mitad, no hay más). El costo lo propuso Claude: 2 No2 y 3 SP, o cooldown 3. La pregunta general (¿el daño eléctrico se esquiva?) quedó en las Herramientas de diseño. **Para probar.**
- ✅ **Tótem de silencio** (Debuffer, «palabra de silencio», 2026-10-25, dueño: «más que palabra de silencio, un skill tipo el estandarte, pero al revés. Un tótem de silencio… que en un área de diámetro 7 no permita utilizar ningún skill que cueste SP. Aliados no, solo a rivales, con 10 por nivel del caster»): clava un tótem en una casilla libre de su Rango (el token del Estandarte de guerra, `estandarte.silencio`, js/73: imagen y aura violetas, quietas); 10 de vida por nivel, sin defensas ni resistencias. Mientras siga en pie, a sus rivales a 3 casillas o menos, al querer usar una habilidad que cuesta SP, el cartel del Silencio («dentro del aura de…»; deja seguir si la mesa lo decide): `silencioDeLugar` (js/73) desde `Combatiente.preguntaSilencio`, para personajes, invocaciones y creeps. Leí «con SP 10 por nivel» como la vida del tótem, igual que el Estandarte. Costo propuesto por Claude, el del Estandarte: 2 No2 y 4 SP, o cooldown 4, disponible desde el arranque. **Para probar.**
- ✅ **Redoble de tambores** (Support, «más acciones», 2026-10-25, dueño: «me gusta el redoble de tambores, y que si tiene algún aliado alrededor que trabaje con cooldown en lugar de SP, que le reduzca en uno el valor de todos los cooldowns que estén activos»; «sumale en uno el rango, un casillero más»): la onda de los gritos de guerra, a sus aliados a 4 casillas o menos (no a él), sin tirada: **Redoble** (preset nuevo: +2 a los No2 máximos su próximo turno completo, `turnosCompletos`) y **Baja cooldowns** (efecto nuevo `bajaCd: 1`, js/13 `dueloAplicarEfecto`: −1 a cada `cdActual` > 0 de los creeps que no están en modo SP). Los +2 No2 los propuso Claude. Costo propuesto por Claude: 2 No2 y 3 SP, o cooldown 3. **Para probar.**
- ✅ **Lluvia de escarcha** (Mago, 2026-10-25, dueño: «una lluvia de escarcha que haga daño de hielo y que deje el piso congelado durante 2 turnos y después deje el charco por tiempo indeterminado»; comparada con la Varita de la ventisca, que el mismo día subió a 2d4 por el mismo costo): el área de la Bola de fuego, de diámetro 5 (radio 2), con el centro en su Rango; su PdG.Esp contra la Evasión de cada uno (dodge roll); 2d4 + ¼ de su Ef.Esp de hielo (lo frenan la Defensa especial y la Res. hielo); el suelo congelado de la varita 2 turnos (`zonaQueda`, `superficie: 'hielo'`: Agilidad contra su Ef.Esp al aparecer y por cada paso, o Sentado) y al irse, el charco que no vence (js/50). 4 No2 y su Especial en SP (P216), o cooldown 3 (propuesta de Claude, «sí» del dueño). **Para probar.**
- ✅ **Mantener a raya** (Rango, 2026-10-25, dueño: «alguno de mantener a raya, que me parece que es bueno para mantener distancia, que es su fuerte»; «y que además sume algo de daño»): un ataque con su arma (cuesta el ataque) con +2 al daño; si pega, el **Empujón** de la Cornada (2 casillas lejos del tirador —el dueño, el mismo día: «un casillero más de tirar para atrás y un SP más de costo»—, con el daño de colisión si choca) y **Lento** 2 turnos (el primer casillero de cada turno cuesta el doble). Distinta del Tiro a la rodilla (Rengo, sin empujar). El +2 lo propuso Claude; costo: el ataque y 3 SP, o cooldown 3. **Para probar.**
- ✅ **Extenuar** (Debuffer, 2026-10-25, propuesta de Claude, «está bien» del dueño): su PdG.Esp contra la Res.Esp de un rival en su Rango; si gana, **2d4 arcano** (lo frena la Defensa especial; dueño, el mismo día: «sumémosle algo de daño… que hacer una habilidad se sienta») y **Extenuado** 2 turnos (el preset: +1 No2 a todo lo que cuesta No2, y al moverse 1 más cada 2 casillas). 1 No2 y 3 SP, o cooldown 3. **Para probar.**
- ✅ **Frenesí inducido** (Support, «apuestas», 2026-10-25, dueño: «misma penalidad, pero +3 a la probabilidad de golpe, +5 al daño»; «bien» a la cura de Claude, para que se sienta): a él o a un aliado en su Rango, sin tirada (como Ojo certero): **Frenético** 2 turnos completos (preset nuevo: +3 PdG y PdG.Esp, +5 al daño y al Ef.Esp, −2 Evasión, −2 Defensa) y la cura: 4 al ponérselo y otra vez al empezar cada uno de sus turnos (dueño, el mismo día: «es como una combinación de regeneración»; primero era 1d6 —queda la marca `curaDado`, una cura con dado por turno para otros estados—, y después «que cure 4, para no tirar un dado, simplemente suceda»). Se llama distinto del Frenesí de las bestias (que es sobre sí). 1 No2 y 3 SP, o cooldown 3 (costo propuesto por Claude). **Para probar.**
- ✅ **Andanada arcana** (Mago, «daño concentrado», 2026-10-25, propuesta de Claude, «sale» del dueño): los misiles de la Varita de misiles (`reparte`, js/13 `dueloMisiles`: de a uno, cada uno con su duelo y su tirada; el siguiente, a quien elija, puede ser el mismo): 3 de 1d6 + ¼ de su Ef.Esp de daño arcano (lo frena la Defensa especial). Para eso el ¼ del Ef.Esp ahora se suma a cada misil (`habEjecucion`: `reparte.cada` + el Ef.Esp; la Varita de misiles no lo suma, así que no cambia). Su Especial en SP (P216), 3 No2, o cooldown 3. **Para probar.**
- ✅ **Flecha que atraviesa** (Rango, «volumen de fuego», 2026-10-25, dueño: «busca de las skills del shooter de clase… algún equivalente para creeps»; «vamos con la que atraviesa»): el **Proyectil perforante** del Shooter (`perforante`, vtt-hexgrid/js/42): un disparo con su arma con +2 al daño (Claude, para que se sienta); pegue o no al primero, sigue derecho y le pega al primero que haya detrás en su Rango (aliado incluido; un Sólido lo frena), contra la misma tirada, con el daño entero y sin los efectos especiales. El ataque y 2 SP (el costo del Shooter), o cooldown 3. **Para probar.**
- ✅ **Disparo y repliegue** (Rango, «distancia y movimiento», 2026-10-26; **2026-11-03, dueño: primero se mueve hasta 2 casilleros gratis y sin oportunidad, después dispara con +2 al daño** — el resto de esta entrada describe el orden viejo; propuesta de Claude entre las ideas del rol, dueño: «el de repliegue»): el Hit and run del arquero. Un ataque con su arma con **+2 al daño**; pegue o no, se aleja hasta **2 casilleros gratis y sin ataque de oportunidad** (`alejarse`, vtt-hexgrid/js/57). El ataque y 2 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Ráfaga encadenada** (Rango, 2026-10-25, la **Repetición** del Shooter para creeps; propuesta de Claude, «sí» y «seguimos» del dueño): queda **Repitiendo** con 3 disparos (el preset del Shooter; ahora un creep puede ponerse estados con stacks, `efecto.stacks`, y la marca `repetir` viaja: `FLAGS_ESTADO`). El mapa la cuenta como la del personaje (vtt-hexgrid/js/35 `repeticionDe`/`repeticionGastar`, ahora también con la ficha privada del creep): con su arma a distancia al mismo blanco, el 2.º +1 PdG y +1 dado, el 3.º +2 y +2; cada disparo paga sus No2; cambiar de blanco o de arma la corta; se termina al empezar su próximo turno. Prepararla no gasta su ataque: 3 SP, o cooldown 3. **Para probar.**
- ✅ **Grito espeluznante** (ex «Grito de pánico», renombrado y con Pánico en lugar de Miedo el 2026-11-01, dueño) (Debuffer, «control mental» en área, 2026-10-25, dueño: «que sea tres casillas alrededor, y que sea daño arcano»): la onda de los gritos, de radio 3, a sus rivales (no a él ni a sus aliados); su PdG.Esp contra la **Res.Mt** de cada uno (es miedo; no se esquiva, sin dodge); al que pierde, 1d6 arcano (lo frena la Defensa especial) y **Miedo** hasta que empieza su próximo turno (el preset). 2 No2 y 4 SP, o cooldown 3 (costo de Claude). El viejo «Miedo» (a mano, huye 2 turnos) queda como estaba. **Para probar.**
- ✅ **Levitar** (Support, 2026-10-25; idea del dueño al comparar con las varitas y el equipo —las Zapatillas de levitación—; «+3, que el primer casillero de movimiento no le cueste nitros y que esté flotando todo el tiempo mientras tenga el estado»): a él o a un aliado en su Rango, sin tirada, **Levitando** 2 turnos completos (preset nuevo: `levitar` 100 como Vuela —nunca toca el piso, pasa por encima de los tokens: vtt-hexgrid/js/04—, Evasión +3 —el «+3 a elevación» del dueño, leído como Evasión: a confirmar— y Pasos gratis +1; sin `volador`, así que Sentado y Rengo le entran). 1 No2 y 2 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Portal trampa** (Mago, control, 2026-10-25; idea sacada de las varitas: «vamos con el portal, pero sin daño; que al llegar queden con algún estado» → «Expuesto está bien», «queda Expuesto»): la trampa de la **Varita de la trampa portal** en un creep (una habilidad de creep ahora puede traer la trampa entera: `trampaColocar` en `creeps-base.js`; la coloca el mapa con `trampaDeHabilidad`: el GM marca la casilla que lo dispara y adónde lleva, a 4 o menos). Oculta; se detecta con Percepción contra su Ef.Esp; al que la pisa, su Res.Esp contra el Ef.Esp del mago para aferrarse; si no, viaja y llega **Expuesto** (hasta su próximo turno). 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Hoja envenenada** (choque liviano, «veneno», 2026-10-25; propuesta de Claude, dueño: «2 perfora en vez de +1 dado»): un ataque con su arma con **Perfora 2**; si pega, **Veneno 3** (1 de daño por stack al empezar cada turno, y baja uno: 3 + 2 + 1). El ataque y 2 SP, o cooldown 3. **Para probar.**
- ✅ **Mordisco infectado** (choque liviano, la versión bestia de la Hoja, 2026-10-25): había un Colmillo venenoso (bestia, igual a la Hoja) y el Mordisco infectado de la Rata de «El origen» (Perfora 1, 25 % de Veneno 4); dueño: «son muy parecidos para que haya cargadas dos… de los dos, el más poderoso, y de nombre Mordisco infectado». Queda la versión fuerte con ese nombre: un ataque con su arma con **Perfora 2**; si pega, **Veneno 3** (3 + 2 + 1). El ataque y 2 SP, o cooldown 3. Sale de la lista de «El origen» y en la partida las dos ratas pasan a tenerlo. **Para probar.**
- ✅ **Cegar** (Debuffer, «los sentidos», 2026-10-25, propuesta de Claude, «vamos con esa» del dueño): reemplaza a la vieja Ceguera (a mano; sacada también de `APLICA` en `creeps-base.js`). Su PdG.Esp contra la Res.Esp de un rival en su Rango; si gana, 2d4 arcano (lo frena la Defensa especial) y **Ceguera** 1 turno (ve 2 casillas, PdG y PdG.Esp a la mitad; 1 turno porque es muy fuerte). 2 No2 y 3 SP, o cooldown 3. **Para probar.**
- ✅ **Nube tóxica** (Debuffer, «nube tóxica», de las varitas, 2026-10-26; dueño: la Varita de miasma queda como está —ya tira como los Pedos Tóxicos—; para el creep, «va como decís»): la Nube tóxica de clase del Debuffer para creeps, con **1d4 tóxico directo** para que se sienta. Reemplaza a la vieja (a mano). Flor de diámetro 3 en su Rango, **3 turnos**, solo a sus rivales (también a los que ya están adentro cuando aparece); la zona tira su Ef.Esp en cada exposición contra la Res.Esp; quien no resiste, 1d4 tóxico directo y **Veneno 3**, y ya no se le vuelve a tirar. 1 No2 y 3 SP, o cooldown 3. **Para probar.** **Afinada con el dueño (2026-10-26, al verla en el mapa):** el primer daño pasa a **2d4**, dura **4 turnos**, y quedarse adentro **resetea** el Veneno: al envenenado que sigue adentro al pasar de ronda (o vuelve a entrar), sin tirada ni daño, el Veneno vuelve a 3 stacks (no suma; `resetea` en el estado, `Combatiente.acumularVeneno`, y vtt-hexgrid/js/08 `zonaResetearEstado`); si ya no está envenenado, le vuelve a tirar. El original decía «solo aplica 1 stack a personajes ya envenenados»; el dueño eligió resetear. Costos iguales. **Probado en el mapa** (2026-10-26): juan no resistió (Res.Esp 3 contra 10), 5 tóxico y Veneno 3; al pasar de ronda adentro, sin tirada: «Seguir adentro le resetea el Veneno: vuelve a 3 stacks», en la Crónica y la Mesa.
- ✅ **Potencia** (antes «Empuje»; renombrada por el dueño el 2026-11-03: «es el paralelo del empower») (Support, «Empujón de creep», 2026-10-26; propuesta de Claude, dueño: «vamos con Empower»): el Empower de la clase («Empower [2] — NO2: (0). +3 a cualquier tirada propia o de un aliado») para creeps. **Flash** (el botón ✨ del GM; en turno ajeno, el doble): a él o a un aliado en su Rango, el estado **Empower** (+3 a su próxima tirada, la que sea; otro antes de tirar suma +3 más). Para que los creeps lo gasten se sumó `CreepAcciones.gastarUnaTirada` (la tirada que lo suma lo gasta, en el mapa y en GM Tools). 2 SP, o cooldown 2. ✋ Las tiradas que hace el mapa por el creep (zonas, trampas) lo suman pero no lo gastan. **Para probar.**
- ✅ **Transfusión sanguínea** (Support, 2026-11-03; dueño: «entre las skills de clase, ¿existe alguna para mover HP de un aliado a otro? Si existe, habría que ponérselo también al pool de habilidades de creep»): la de la clase Debuffer para creeps. Le pasa vida de un aliado a otro (él puede ser uno), los dos en su Rango, hasta su Especial; quien da queda con 1, quien recibe hasta su máximo y caído no se levanta. Lo que recibe es una cura (Herida sombría la frena; con Sanguijuela se la lleva quien la lanzó). 1 No2 y 1 SP, o cooldown 2. En el mapa, entre creeps, automatizada (js/45); con personajes o invocaciones, a mano.
- ✅ **Sanguijuela** (Debuffer —la hicimos para el Mago y pasó al Debuffer el mismo día, dueño: «movemos la sanguijuela al debuffer»—, de las varitas, 2026-10-26; dueño: «la sanguijuela funciona así»; corregido el mismo día: «la probabilidad de golpe especial contra la evasión»): su **PdG.Esp contra la Evasión** (le lanza una sanguijuela al cuerpo); si pega, **2d6 de daño siniestro** (estrena el elemento: deja Herida sombría) y **se cura la mitad** de lo que entró (`drena`, como la Varita sanguijuela); queda la **Sanguijuela pegada 4 turnos** (no se cura con nada mientras esté) y se la arranca al empezar su turno, gratis, con **Fuerza contra el Ef.Esp** del mago. 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.** **2026-11-03 (dueño): ya no deja Herida sombría** (sigue siendo siniestro: lo frena la Res. siniestro; «ahora el efecto es similar pero diferente»).
- ✅ **Degollar** (Choque liviano, «todo al ataque», 2026-10-26; propuesta de Claude, el Degollar del Asalto: «Degollar [7] — Ataque devastador con +4 de PG, +7 de daño y +1 al crítico. Interrumpe su turno y se pasa al final de la tabla de iniciativa. Hasta su próximo turno pierde 50% de evasión…»): un ataque con su arma con **+4 PdG, +7 al daño, Crítico frecuente +1 y potente +1**; pegue o no, **termina su turno y pasa al final del orden**, y queda **Expuesto** hasta su próximo turno. El ataque y 4 SP, o cooldown 4 (costo de Claude). **Para probar.**
- ✅ **Clavar a la pared** (Rango, «control a distancia», 2026-10-26; propuesta de Claude, dueño: «que además desplace para atrás hasta tres casilleros… si hay un objeto sólido, se choca contra el mismo y queda inmovilizado por tres turnos. Puede tirar fuerza contra; la dificultad va a ser la tirada de probabilidad de golpe… en lugar de más daño, +3 a la probabilidad de golpe»): un ataque con su arma con **+3 PdG**; si pega, **lo empuja hasta 3** casillas (el Empujón, con el daño de colisión de siempre); si choca contra **algo sólido** (un Sólido, la colisión del mapa o una pared dibujada —desde ahora el empujón también lo frena una pared—; no contra otro token), queda **Inmovilizado 3 turnos** y se suelta al empezar su turno con **Fuerza contra el PdG** con que le pegaron (un aliado puede ayudarlo). El ataque y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Maldición debilitante** (Debuffer, «debilitar», 2026-10-26; la de la clase —«Maldición debilitante [5] — Maldición (Esp / Res.M). -1 a todas las tiradas. Duración: 2 turnos. Acumulable. Lento.»—, dueño: «vamos con la maldición debilitante»): su **PdG.Esp contra la Res.Esp**; si gana, **1d6 siniestro** (el elemento del Debuffer: deja Herida sombría), **Debilitado 2 turnos** (−1 a todas sus tiradas, acumulable) y **Lento 2 turnos**. Reemplaza a la vieja Debilitar (a mano, −2 de Daño). 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Prisión de hielo** (Mago, «control elemental», 2026-10-26; dueño: «la próxima ronda hacemos la prisión de hielo»): su **PdG.Esp contra la Evasión**; si pega, **2d4 de hielo** e **Inmovilizado hasta 2 turnos** (encerrado en hielo), que se rompe al empezar su turno, gratis, con **Fuerza contra el Ef.Esp** del mago (un aliado pegado puede ayudar, como con la Red). 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Luz para los suyos** (Support, «luz para los suyos», de las varitas, 2026-10-26; la luz como su elemento; dueño: «me parece bien, pero que haga un dado de 8 directo… y que si pega quedan marcados por 2 turnos»): una zona de luz de **diámetro 5** en su Rango, **2 turnos**, que ilumina y revela lo oculto; a cada rival adentro cuando aparece o que entra, la zona tira su **Ef.Esp contra la Res.Esp**: si no resiste, **1d8 de luz directo** (solo la Res. luz; ×1,5 a no-muertos y demonios) y **Marcado 2 turnos**. 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.** **Cambio del dueño (2026-10-26, al verla en el mapa): «un destello, ¡fum!, que sucede y no queda como área»** — ahora es un **destello instantáneo** de diámetro 5 con el centro en su Rango: no queda zona; a todos los rivales de adentro, **Marcado 2 turnos sin tirada** (salen del sigilo) y sus **trampas escondidas, descubiertas**; el daño sigue con su tirada (Ef.Esp contra Res.Esp, 1d8 de luz directo) y no se esquiva corriendo (`destello` en la Ejecución, vtt-hexgrid/js/13 `destelloEn`; el fogonazo, la explosión con tono de luz). **Probado en el mapa** (2026-10-26): juan en sigilo con un cepo propio al lado; la Bruja lanzó el destello sobre él: el fogonazo, juan Marcado y fuera del sigilo, el cepo a la vista del GM, sin zona en el mapa; Ef.Esp contra Res.Esp, ganó la Bruja, 2 de luz.
- ✅ **Finta** (Choque liviano, «reacciones / jugar sucio», 2026-10-26; propuesta de Claude, dueño: «y además ponerle +1 al crítico frecuente y +1 al potente»): un ataque con su arma con **+2 al daño, Crítico frecuente +1 y potente +1**, que **no se puede parar** (ni Parry ni, por eso, Bloqueo: solo esquivar). Humanoides. El ataque y 2 SP, o cooldown 2 (costo de Claude). **Para probar.**
- ✅ **Ojo de asesino** (Choque liviano, «buscar el crítico», 2026-10-26; dueño: «al ojo de asesino le pondría más uno al crítico frecuente y más uno al crítico potente. Inclusive al del asalto… con +2 al daño y +1 a la probabilidad de golpe también»; y después: «no es un estado… es algo que se le suma a un ataque»): **un ataque con su arma** con **+1 PdG, +2 al daño, Crítico frecuente +1 y potente +1**. La skill de clase del Asalto cambió igual (era un buff sobre uno mismo que dejaba una carga; el preset «Ojo de asesino» se sacó y las copias de los personajes se reemplazan solas). El ataque y 2 SP, o cooldown 2. **Para probar.**
- ✅ **Dash** (Choque liviano, el Dash del Asalto, 2026-10-26; dueño: «el costo de nitros de ataque solo se cobra si el dash incluye un ataque… +2 al daño al golpe… que atraviese un solo objetivo… si el ataque del dash es parreado o bloqueado con éxito, se interrumpe el movimiento: se queda en el casillero anterior al objetivo»; «aplicalo también al dash de clase del Asalto»): se elige la dirección con un clic y avanza **3 casillas en línea recta**, gratis y **sin ataques de oportunidad**; puede **atravesar a un rival** (una casilla más) y **le pega al pasar** (su arma con **+2 PdG y +1 a la Fuerza del golpe** contra el Bloqueo —dueño, el mismo día: «el parry se tira de manera defensiva… +2 a la probabilidad de golpe… y +1 al bloqueo», en lugar del +2 al daño y del +2 al Parry—; cobra lo de un ataque solo entonces); si lo **para con Parry o lo bloquea**, se queda en la casilla de antes del rival. La Fuerza del golpe ahora suma lo que le da la habilidad del ataque (`mods.fuerza`). Lo frenan los Sólidos, las paredes y un segundo token. 1 No2 (+ un ataque) y 3 SP, o cooldown 3. Hecho en `vtt-hexgrid/js/76-dash.js`, igual para el creep (Acciones) y para el **Dash del Asalto** (Botonera; las copias viejas se actualizan solas al abrir la ficha, `migrarDash`). **Para probar.**
- ✅ **Aguja siniestra** (Debuffer, el Punto débil de la clase, 2026-10-26; dueño: «que sea algo que se llame aguja siniestra. Es un D6 que se esquiva con evasión, pero es daño directo, no se resiste con defensa mágica y da esta debilidad»): su **PdG.Esp contra la Evasión**; si pega, **1d6 siniestro directo** (sin la Defensa especial; sí la Res. siniestro; la identidad deja Herida sombría) y **Punto débil 2 turnos** (preset nuevo: −1 a la Resistencia a crítico contra todos los Tipos). 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.** Para más adelante, el **Arma sombría** del Support (el mismo efecto en los golpes de un aliado).
- ✅ **Parpadeo** (Mago, «el cuerpo del mago», 2026-10-26; propuesta de Claude, dueño: «vamos con el parpadeo»): **Flash** (el botón ✨ del GM, que para esta solo lo ofrece a él; en turno ajeno, el doble): se teletransporta **hasta 3 casillas**, a una libre, **sin ataques de oportunidad**. Reusa el blink de la Varita del blink (`blinkDeHabilidad`, ahora también para creeps: `casteadorTipo`, `soloYo`). **4 SP** (dueño, 2026-11-03; era 2, costo de Claude), o cooldown 2. **Para probar.**
- ✅ **Tiro que derriba** (Rango, «control a distancia», 2026-10-26; propuesta de Claude, dueño: «empuja uno para atrás y queda sentado. Puede hacer el daño normal, no tiene daño adicional»): un disparo con su arma, **sin daño extra**; si pega, lo **empuja 1** (con el choque de siempre) y queda **Sentado**. El ataque y 2 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Tirar la bronca** (Support, idea del dueño, 2026-10-26: «elija algún aliado y hay algún efecto en área alrededor de ese aliado… tienen que tirar resistencia mental para no ser provocados por el aliado… durante N turnos»; «3 casilleros… un SP más»; el nombre, de las que propuso Claude con «bronca»): elige un aliado en su Rango (o a sí mismo); los rivales a **3 casillas** de él tiran **Res.Mt contra su Ef.Esp**; si no resisten, quedan **Provocados por ese aliado 2 turnos** (el estado lleva `provocaDe`, como el Miedo). **El Anuncio** (texto aprobado por el dueño): al empezar el turno de un provocado, a quien lo maneja, «😤 Estás provocado por Fulano — Fulano te tiene enfurecido: este turno es para ir contra él. Atacalo o usá contra él una habilidad hostil; si no llegás, acercate todo lo que puedas. No te curás, no te protegés ni hacés otra cosa en lugar de eso.» con Aceptar → **Fulano brilla** con un anillo rojo que late hasta que pasa ese turno, en todas las pantallas (`vtt-hexgrid/js/77-provocado.js`). Sin daño. 2 No2 y 4 SP, o cooldown 3. **Para probar.**
- ✅ **Tiro certero** (Rango, «puntería», 2026-10-26; propuesta de Claude entre las ideas del rol, dueño: «vamos al tiro certero»): un disparo con su arma con **+1 PdG, Perfora 3** (3 puntos del daño pasan la Defensa siempre) e **ignora 2 de la Resistencia a crítico**. Lo de un ataque y 2 SP, o cooldown 2 (costo de Claude). **Probado en el mapa** (2026-10-26).
- ✅ **Abanico** (Rango, «volumen de fuego» ✦, 2026-10-26; propuesta de Claude, dueño: «Abanico»): un abanico de flechas en el **cono al frente** (16 casillas): su **PdG una vez contra la Evasión** de cada rival del cono y **el daño de su arma** a los que pega (lo frena la Defensa), sin dodge roll. Lo de un ataque y 3 SP, o cooldown 3 (costo de Claude). **Probado en el mapa** (2026-10-26).
- ✅ **Tormenta arcana** (Mago, la skill de clase en versión creep, 2026-10-26; dueño: «el costo en SP y No2 que sea igual que el original, el efecto mejorado está bien»): área de **diámetro 5** con el centro en su Rango; caen **1d20 proyectiles de 1d4+1** (la de clase, 1d4) al azar entre todos los de adentro, aliados incluidos; sin tirada, **solo el dodge roll**; directo a la vida. **5 No2 y 15 SP**, como el original; cooldown 4 (de Claude). Para el «+1» por proyectil, `tormentaHabDe` (vtt-hexgrid/js/44) ahora suma el fijo. **Probado en el mapa** (2026-10-26).
- ✅ **Cascotazo** (Mago, «proyectil de piedra» ✦, 2026-10-26; dueño: «el siguiente cascotazo. 2d6 + ef esp, como daño físico. Tira PdG vs Eva. Demora 2»): un cascote a un rival en su Rango; **su PdG contra la Evasión**; **2d6 + su Ef.Esp físico** (lo frena la Defensa), critica como un arma de **Tipo 10** (de la propuesta), y **Demora 2** (baja 2 lugares en el orden de turnos: `dueloDemora` ahora acepta cuántos lugares; si ya actuó, no pasa del que tiene el turno). 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Probado en el mapa** (2026-10-26).
- ✅ **Maldición tormentosa** (Debuffer, la skill de clase en versión creep, 2026-10-26; dueño: «vamos con la maldición tormentosa»): su **PdG.Esp contra la Res.Esp** de un rival en su Rango; **Atormentado 3 turnos** (cada acción con No2 le saca vida, moverse también; acumulable) y, un escalón arriba de la de clase, **1d6 siniestro**. 2 No2 y 5 SP (el SP del original), o cooldown 3 (costo de Claude). La vieja a mano del Espíritu del bosque podrido (creeps-base) no se tocó. **Probado en el mapa** (2026-10-26).
- ✅ **Robar el aliento** (Debuffer, «drenar No2» ✦, 2026-10-26; **2026-11-03, dueño: pierde 1 No2 + la diferencia, no 2**; **2026-12-10, dueño: «1 más la diferencia cada 5»** → pierde 1 No2 + 1 por cada 5 de diferencia, como las Esporas que asfixian (`no2DifCada: 5`; las guardadas se ponen al día solas); propuesta de Claude, dueño: «vamos con robar el aliento»; «va sin tope»): su **PdG.Esp contra la Res.Esp** de un rival en su Rango; **1d6 siniestro** y pierde **2 No2 + la diferencia** entre las tiradas, sin tope (nunca baja de 0); en 0, **Sentado** (el «Pierde No2» del Sonic Boom). 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Probado en el mapa** (2026-10-26).
- ✅ **Envión** (Support, idea del dueño, 2026-10-26): Flash; a él o a un aliado en su Rango, el estado **Envión** (un escudo que absorbe 10, hasta gastarse; otro Envión lo renueva, no se suma) y **sube 1 lugar** en el orden (js/13 `dueloAdelanto`: no pasa por encima del que tiene el turno). 3 SP (6 en turno ajeno), o cooldown 3. **Probado en el mapa** (2026-10-26).
- ✅ **¡Al frente!** (Support, «llevarlo al lado de un rival», 2026-10-26): a un aliado en su Rango (no él), el blink a una casilla libre **pegada a un rival**, a 4 o menos (js/13 `blinkDeHabilidad` con `alFrente`, `blinkAlFrente`); al llegar, **Al frente**: +2 PdG y +2 Evasión hasta el final de su próximo turno. 2 No2 y 3 SP, o cooldown 3. **Probado en el mapa** (2026-10-26).
- ✅ **Bolsillo ajeno** (Choque liviano, «robar», 2026-11-03; la de El origen —Ladrón y Ladronzuelos del monte—, auditada por el dueño: «me parece bien
  como lo proponés»): pegado, su **Sigilo contra la Percepción** (+2 en sigilo o por la espalda; en sigilo, en secreto). Una unidad al azar del cinturón;
  **vacío → oro, 1d6 × su nivel**. La huida: hasta 3 casilleros **pagando el movimiento, sin ataque de oportunidad**. Lenta: 2 No2 + 3 SP, o cooldown 3
  que **arranca activo**. También un personaje le puede robar a un creep (con una habilidad con el efecto «Robo»): lo aplica el GM y al personaje le
  llega «Robo ganado». Sale de la lista «de El origen».
- ✅ **Bomba de humo** (Choque liviano, «desaparecer en la pelea», 2026-10-26; también en el pool del **Asalto**, con 2 casillas): la niebla de diámetro 3 a sus pies (1 turno), **Sigilo** aunque lo vean y hasta **3 casillas gratis** sin oportunidad (js/57 `bombaDeHumo`, el cartel del Hit and run). 3 No2 y 3 SP, o cooldown 3. **Probado en el mapa** (2026-10-26).
- ✅ **Golpe desesperado** (Choque liviano, apuestas ✦, 2026-10-26): un ataque con su arma escalonado por **su** vida: más de la mitad +1/+1/+1 (los dos críticos y el daño), la mitad o menos +2/+2/+3, un cuarto o menos además +2 PdG (js/69 `desesperadoBonos`, `Combatiente.desesperadoBonos`). Lo de un ataque y 3 SP, o cooldown 2. **Probado en el mapa** (2026-10-26).
- ✅ **Takle** (Choque pesado, el del Tanque para creeps, 2026-10-26; reemplaza al viejo «Tackle» a mano): Flash; corre hasta 2 casillas, gratis y sin oportunidad, hasta quedar pegado (js/55 `saltoHab` con `corre`); **su Constitución +2 contra la Constitución**, sin arma; si gana: **pierde 3 No2**, **empujado 2**, **se le corta el turno** y pasa al final del orden (si ya era el último, pierde el turno: js/04 `alFinalDelOrden`). 2 No2 y 3 SP, o cooldown 3. El botón ✨ ya ofrece rivales a una habilidad Flash contra un rival (js/71). **Probado en el mapa** (2026-10-26).
- ✅ **Furia** (Choque pesado, 2026-10-26; reemplaza a la vieja de +3 de daño): sobre sí, **Enfurecido** —+3 PdG, +4 al daño, −2 Evasión y −2 Defensa— el turno en que la usa y 2 turnos completos más. 2 No2 y 2 SP, o cooldown 3. **Probado en el mapa** (2026-10-26).
- ✅ **Nova arcana** (Mago, «áreas y terreno», 2026-10-26; propuesta de Claude, dueño: «vamos con la nova, como ya decimos»): una **onda alrededor** (las 6 casillas de al lado, como el Barrido) con su **PdG.Esp contra la Evasión** de cada rival; al que no esquiva, **2d6 arcano** y lo **empuja 2** (con el choque de siempre). Sin aliados. 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Ráfaga de viento** (Mago, «control elemental», 2026-10-26; dueño: «la siguiente va a ser la ráfaga de viento, pero que empuje por lo menos tres»): el **cono al frente** (16 casillas, el del Hálito polar), su **PdG.Esp contra la Evasión** de cada rival; al que no esquiva, **1d6 arcano**, lo **empuja 3** (con el choque de siempre) y queda **Sentado**. Sin aliados. 2 No2 y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Tiro al arma** (Rango, «control a distancia», 2026-10-26; propuesta de Claude, dueño: «vamos con tiro al arma, pero que en vez de más 2 al daño, de más 2 a la probabilidad de golpe»): un disparo con su arma con **+2 PdG**; si pega, **lo que tiene en la mano sale volando 2 casillas** (la ruleta del Desarmar, como la Expelliarmus) y queda sin arma hasta que la levante. Para esto, el «vuela» pasó también a los ataques con arma de los creeps (`Combatiente.ataqueConArreglos`). El ataque y 3 SP, o cooldown 3 (costo de Claude). **Para probar.**
- ✅ **Smite** (Support, la de la clase —«Smite [1] — NO2: (1). Rayo de daño holy inesquivable que causa 1d4 de daño.»—, 2026-10-26; propuesta de Claude, dueño: «vamos con Smite»): un rayo de luz que **no se esquiva** (`danoSiempre`, como el Zap): **2d4 de luz directo** (solo la Res. luz; ×1,5 a no-muertos y demonios) y, si no lo resiste con su **Res.Esp contra el Ef.Esp** del creep, **Marcado** hasta su próximo turno. Desde ahora, con `danoSiempre`, si resiste tampoco le queda lo de la identidad del elemento. 1 No2 y 2 SP, o cooldown 2 (costo de Claude). **Para probar.**
- ✅ **Purificar** (Support, «limpiar estados de un aliado», 2026-10-25, propuesta de Claude, «me parece bien» del dueño): a él o a un aliado en su Rango, sin tirada: la **purga** de la Varita de la purga (le saca el estado malo más reciente; js/13 `dueloAplicarEfecto`) y **cura 5** fijos (sin dado, como el Frenético; no levanta a un caído). **Flash** (dueño, el mismo día: «que Purificar tenga flash»): se usa en cualquier momento, como Bendecir el arma; en turno ajeno cuesta el doble. Sin No2: 2 SP, o cooldown 3. **Para probar.**
- ✅ **Misiles elementales** (Mago, 2026-10-25, dueño: «un misil elemental, uno por cada uno de los tipos de daño, que sea un ataque mágico súper claro, que esté atado a la identidad de cada uno de los elementos y que se sienta»; «le sumaría al veneno que deja 2 stacks más 1 por cada 5 de daño»; «un skill por cada elemento y un skill que sea misil elemental que te deje elegir pero que cueste un nitro más y 2 SP más»; «el eléctrico me gustaría que se llamara centella»; y el mismo día, los nombres: «Lengua de fuego» en vez de Ascua, «Dardo helado» en vez de Carámbano —«hermosa palabra, pero nadie la conoce ni hace referencia al hielo»—, «Mancha corrosiva» para el ácido; se quedan Misil arcano, Centella y Ponzoña). Base (Claude): un misil a un rival en su Rango, su PdG.Esp contra la Evasión, 2d6 + ¼ de su Ef.Esp del elemento (lo frenan la Defensa especial y la resistencia a ese elemento); 2 No2 y su Especial en SP (P216), o cooldown 2. **Misil arcano** (directo; reemplaza al viejo, a mano), **Lengua de fuego** (fuego: Quemadura), **Dardo helado** (hielo: Escarcha 1 + 1 cada 5 de daño), **Centella** (eléctrico: no se esquiva —`danoSiempre`, P219—, 1d6 + ¼ Ef.Esp que salta, y su PdG.Esp contra la Res.Esp decide un 50 % de Parálisis 1 turno), **Mancha corrosiva** (ácido: Armadura rota 1 + 1 cada 5), **Ponzoña** (tóxico: Veneno 2 + 1 cada 5; `porDano.base`, nuevo) y **Misil elemental** (elige el elemento al lanzarlo: `variantes`, js/12 `acElegirVariante`; 3 No2 y su Especial + 2 SP —`spCosto: 'esp+2'`, nuevo—; fuera del mapa, el arcano). **Para probar.**
- ⏸ **Clavar al suelo** (dueño, 2026-10-21: «no me cierra de forma narrativa»): queda aparte, sin auditar.

## Etiquetas

- Cada habilidad ya trae etiquetas de función, velocidad, raza (tipo de criatura), rol, a quién apunta, mecánicas y automatización. Desde el
  2026-10-21 (dueño: «vamos poniéndoles tags para después poder filtrarlos») también **«auditada» / «sin auditar»** (grupo «Auditoría» del
  filtro de la biblioteca: `HABS_CREEP_GRUPOS` en `comun/creep-editor.js`). Una receta auditada lleva `auditada: true` (las `aA` ya la traen).

## Sigue

- **Desde el 2026-10-21 (dueño):** foco en los de **choque pesado (tanques y warriors)**, explorando las posibilidades de diseño del rol
  más que estado por estado.

- **Forma de trabajo desde el 2026-10-21:** lo definido se programa y se anota en «Auditoría de creeps: para probar» (`docs/pruebas-en-el-mapa.md`);
  las pruebas en el mapa se corren todas juntas cuando el dueño lo pide.

- Los golpes con efecto (Golpe que sangra, Mordisco que lisia, Golpe atontador…).

- ☀ **Luz sanadora** (2026-10-31, dueño): Smite 50 % (se la sacamos un rato y volvió el mismo día), Destello revelador 25 % (quien pega se cura ese % de la vida que le saca; ver `comun/CLAUDE.md`). Arma elemental con Luz, 100 %. **Nombres nuevos** (dueño, 2026-10-31): «Lanza de luz» → **Lanza arcana** («no es una lanza de luz»; sin Luz sanadora) y «Luz para los suyos» → **Destello revelador**; los creeps guardados se ponen al día solos (`Combatiente.migrarLuzSanadora`).

- ✅ **Polen somnífero** (Debuffer, bestias y plantas, 2026-11-01; el dueño aprobó «una habilidad de creep que duerma»): una flor de 7 casillas con el
  centro en su Rango, a sus rivales: su Ef.Esp contra la Res.Mt de cada uno; al que no resiste, Sueño (2 turnos). Sin daño (si no, se despertaría al
  instante) y no se esquiva corriendo. Lenta: cooldown 4 (arranca en cooldown); con SP, 2 No2 y 4 SP (costo propuesto por Claude). No está asignada a
  ningún creep de fábrica (los de fábrica traen recetas «a mano» de creeps-base.js); se suma desde la biblioteca de habilidades.
- ✅ **🧠 Punzada mental** (Debuffer, «abrir la mente», 2026-11-03; propuesta de Claude, dueño: «me gusta Punzada mental, la vamos a sumar al pool»): rápida, su **PdG.Esp contra la Res.Mt** de un rival en su Rango; si gana, **1d4 arcano directo** y **Mente abierta** (−2 Res.Mt hasta el final de su próximo turno). 1 No2 y 1 SP, o cooldown 2.
- ⚡ **Texto del Flash de creep** (dueño, 2026-11-03): en turno ajeno, con SP cuesta el doble de SP; con turnos de espera, un 50 % más de espera (para abajo, mínimo +1). Corregido en todas las Flash de fábrica (Parpadeo, Potencia, Purificar, Bendecir el arma, Pisotón, Arte de la guerra, Blindaje, Sonic Boom, Mal de ojo, Pila pila) y en las guardadas.

### 🗡 La tanda del choque liviano (dueño, 2026-11-07)

Pedido del dueño: «me gusta atajo al tendón y me gusta corte en la arteria. Al corte profundo simplemente la quitaría»; «paso atrás que sea si
esquiva… sin gastar nitros y sin dar ataque de oportunidad»; «vamos a crear una pasiva que sea algo parecido, pero un poco menos fuerte»; «cambiar de
lugar me parece bárbaro». Todas ✅ auditadas, con ⚙ Automatizado. Código del mapa: `vtt-hexgrid/js/107-liviano.js`. Pruebas: `comun/pruebas.html`.

- ✅ **🦵 Tajo al tendón** (reemplaza al **Tajo brutal**, en el mismo lugar del pool): un ataque con su arma; si pega (y hace daño), el Sangrado de
  siempre (2 por turno, 2 turnos, se acumula; con crítico, permanente) y el estado **Tendón cortado**: mientras sangre, cada casilla que camina le saca
  1 de vida, directo (lo cobra el mapa al confirmar el movimiento, como el Atormentado; `tendonAlMoverse`). Dura lo que el Sangrado: cuando no le queda
  ninguno, se va (`Combatiente.contarEstados`). Lo de un ataque y 2 SP, o cooldown 3. Un movimiento forzado (empujón, Cambiar de lugar) no lo cobra.
- ✅ **🩸 Corte en la arteria** (reemplaza al **Corte certero**): un ataque con su arma (`arteria`). Al elegir el objetivo, si ya sangra: Crítico
  frecuente +2 y el Sangrado del golpe pasa a «solo con crítico» (`Combatiente.arteriaAtaque`), que entra permanente y hace permanente el que ya tenía.
  Si no sangraba: el ataque de siempre que deja Sangrado al pegar. Lo de un ataque y 2 SP, o cooldown 3.
- 🗑 **Corte profundo**: sale del pool. Los creeps guardados conservan su copia. Antes de sacarlo se miró (solo lectura) quién usaba las tres viejas:
  en «El origen de las especies», **Ladronzuelo del monte (copia)** tiene «Corte profundo» (no se tocó); en «Claude · pruebas» y en
  `comun/creeps-base.js`, ninguno (solo un comentario).
- ✅ **👣 Paso atrás** (nueva, rápida): FLASH sobre sí (las reglas de siempre del Flash en turno ajeno), estado **Paso atrás**: +2 a su próxima
  tirada de Evasión (`unaEvasion`: esa tirada lo gasta, `CreepAcciones.gastarUnaTirada`). Si esquiva con esa tirada, aviso al centro para quien lo
  maneja: «🦶 Tenés Paso atrás activo: ¿querés dar un paso?» → la casilla con un clic: 1 casilla, sin No2 y sin ataques de oportunidad. 0 No2, 2 SP
  o cooldown 2. (Como cualquier +Evasión de un estado, el +2 sube el stat: Evasión 6 → 8, el dado pasa de d6 a d8.)
- ✅ **🦎 Escurridizo** (pasiva, 1 Job, jugadores y creeps; `comun/pasivas.js`, stat `escurridizo`): al ganar la Evasión contra un golpe cuerpo a
  cuerpo, aviso «🦶 Sos escurridizo: ¿querés dar un paso?» → 1 casilla sin ataques de oportunidad, pagando el No2 de ese paso como siempre. Sin el
  +2. Si tiene las dos, gana Paso atrás (gratis). El aviso le llega a quien maneja el token (el GM para un creep; para un personaje, quien tiene el 🎮
  control o, si no, su dueño) y no frena el duelo de los demás. Estando Expuesto, no (no reacciona con No2).
- ✅ **🔄 Cambiar de lugar** (nueva): un ataque con su arma (`cambiaLugar`); si pega, la pantalla del GM los cambia de casilla (sin ataques de
  oportunidad para nadie). Si el rival es Inamovible (Botas de estibador…), tira esa chance: si le sale, no se mueve nadie. Lo de un ataque y 2 SP,
  o cooldown 3.
- No se hicieron las versiones de bestia (a pedido).

- **🧩 Excavar a elección (dueño, 2026-12-15)**: «que al seleccionar excavar puedas elegir excavar solo, excavar con el golpe que pega al salir y excavar con temblor». Al agregar Excavar a un creep desde la biblioteca sale una ventanita: solo, con el golpe (Golpe subterráneo), con el temblor (Temblor subterráneo) o con los dos; solo ofrece las piezas que el creep todavía no tiene (`CreepEditor.piezasExcavar`, comun/creep-editor.js). Las piezas siguen siendo habilidades aparte, que la tarjeta de Excavar muestra adentro.
- **🧩 Excavar: una pieza incluida (dueño, 2026-12-15, después)**: «que el excavar venga con uno de los dos incluido, y para comprar el segundo gastás un punto». Ya no hay «Excavar solo» al elegirlo: con el golpe al salir o con el temblor (2 de Job, para un jugador), o con los dos (3). Para un jugador, la elección queda en la copia (`excavarPiezas`), lo que no eligió no se ofrece abajo (sin el golpe: ⬆ Salir) y la descripción lo dice adelante; las copias de antes, sin la marca, quedan con las dos y a 2. El Hurón de la montaña lleva Excavar con el golpe al salir. Pendiente: bajar el bono del golpe (propuesta: +2 PdG y sin el Crítico frecuente).
- **🗡 Golpe al salir de Excavar, más bajo (dueño, 2026-12-15: «bajalo a +2 y sin el crítico frecuente»; «igual no se puede parrear ni bloquear»)**: el Golpe subterráneo de los creeps y el golpe del Excavar de jugador dan +2 a la Probabilidad de Golpe (antes +3) y ya no dan Crítico frecuente (antes +1); siguen sin poder parrearse ni bloquearse con escudo (solo esquivar), y ahora también en el de jugador (`aArma.sinParry`, comun/ficha-acciones.js; antes se podía parrear). El nivel 2 de jugador baja igual, un escalón: +3 PdG y Crítico frecuente +1 (antes +4 y +2) — a confirmar con el dueño.
