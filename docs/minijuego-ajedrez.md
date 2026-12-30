# ♟️ Ajedrez Pintoísta (el tercer juego de la taberna; antes, «Ajedrez de hexágonos»)

Hecho el 2026-12-26 (T13 de [`pendientes-taberna.md`](pendientes-taberna.md)). Reglas puras: `comun/ajedrez.js`. Pantalla: `taberna/ajedrez.js`. Tablero en 3D: `taberna/ajedrez-3d.js`
(three.js guardado en `taberna/lib/`, se carga solo cuando se juega a esto).

**El pedido (dueño)**: «una especie de versión mini express de nuestro propio juego. Roles, cada rol tiene un ataque y 2 skills con cooldown, distintos mapas, con obstáculos, pero
que sea ágil. Turno, tuki, tuki, tuki, tuki». Las fichitas, «como si fueran en 3D»; «me gusta que sea así simple como si fuera un juego de mesa».

## Cómo se juega
1. **La plata.** Cada uno pone lo que quiere y la casa otro tanto. Si gana el grupo, cada uno recupera lo suyo y se lleva lo mismo (también si perdió su ficha). Si gana la casa, lo pierden.
2. **Las fichas.** Mínimo tres por lado, sin repetir dentro del equipo. Se elige **una o dos por jugador** (dueño, 2026-12-26: «una ficha o 2 fichas por jugador y listo»;
   `D.ajPor`); las que falten para tres son **del equipo**. Dos por cabeza alcanza hasta cuatro jugadores, porque las clases son ocho. El tabernero pone siempre la misma cantidad.
3. **Piedra, papel o tijera**: el que gana elige **una de dos cosas** y el otro equipo, la que queda (dueño, 2026-12-28): si pone sus héroes primero o segundo, y si juega primero o segundo (`decidir`, de a una: `{p}` o `{m}`; quién juega primero, `G.prim`). La compu normal y difícil elige jugar primera y, si eso ya está decidido, poner segunda, que es lo que más gana; las fáciles, al azar. Se pone una cada uno, a la vista, en la zona propia. **Contra la compu no hay empates** (dueño, 2026-12-28): elige después, una de las otras dos, mitad y mitad.
   **Los héroes se eligen al ponerlos, no antes** (dueño, 2026-12-27: «el primero en poner un héroe pone el token, configura con lo que sea, y el siguiente en la ronda, viendo un token, decide cuál pone»). En el menú solo se
   configura la partida (mapa, incendio, reloj, cajitas, cuántos). `ubicar(G, rol, casilla, {id, it, da, bi})`; `G.cada`: cuántos pone cada equipo. En pantalla, las ocho clases abajo (`ajEligeHtml`; apagadas las que ya están en
   el equipo) y «ver y cambiar» abre su ficha: skills, bicho y consumible (`ajEquipaHtml`). De quién es lo decide `esDe`: del que lo pone hasta que tenga los suyos, después del equipo. Hay el doble de reloj para poner (`plazo`).
   Por plata, primero ponen todos y arranca solo; amistoso, va derecho. La compu **va variando sus héroes** (dueño, 2026-12-29: «que pruebe variantes distintas»; antes salía el Mago en todas): al azar, siempre con al menos uno de cerca y uno de lejos, y con una ayudita para las que mejor van contra las que ya están (`CONTRA`, `eligeRol`; cuánto pesa el azar es `varia`). `CONTRA` se midió de nuevo ese día (20.000 partidas de la compu contra sí misma): ganan Warrior 59, Asalto 55, Summoner 52, Tanque 49, Debuffer 48, Support 46, Shooter 45 y Mago 43 de cada 100, y casi no hay una clase que le gane a otra en particular.
4. **Con más de dos equipos**, el que puso primero actúa último. De a dos, lo que hayan elegido entre los dos.
5. **Una ficha por turno**, un equipo y después el otro; en cada ronda juega una vez cada una. Se mueve y hace **una sola cosa**, en cualquier orden (dueño, 2026-12-27; `hizo`: ya actuó y le queda caminar. El Tiro cargado no: cierra el turno). **Caminando se pasa por las casillas de los aliados**, sin terminar ahí (dueño, 2026-12-27; `corta`); los rivales y la Wallnut cortan el paso. Sin dados: el daño se ve antes de confirmar. ⏱ Reloj de 30 segundos, que el GM prende, apaga o cambia (15 a 90, `D.ajSeg`): si se acaba, **el incendio se adelanta una ronda** y el turno no se pierde (dueño, 2026-12-26: «que perder el turno sea mucho… que te aparezca bien comunicado para que genere tensión»). Una vez por turno (`aj.tarde`, `aj.apuro`). Si alguien no contesta, el GM tiene «⏩ Pasar el turno del grupo». El reloj corre desde que termina de verse la jugada anterior (incluye decidir quién va); caminar o usar un consumible no lo empieza de nuevo. Pasado un minuto sin jugada sale «Hace rato que no juega…» (`ajAusente`, con o sin reloj): avisa, no saca el turno.
6. **Quién maneja cada ficha del grupo**: cada uno la suya (o las dos); las del equipo se turnan, una ronda cada jugador. Es un acuerdo, no un candado: tocar la de otro pregunta «la muevo yo» y deja (por si
   alguien se fue). Si un jugador se levanta, la suya pasa a ser del equipo.
   **Los equipos se alternan siempre** (dueño, 2026-12-27; `seguir`), aunque uno tenga menos héroes y también al pasar de ronda. Al que ya le jugaron todos se le liberan de nuevo (`G.rep`), y la ronda termina cuando
   jugaron todos los del equipo más grande; los cooldowns, el veneno y el fuego siguen contándose por ronda. Simulado: el que empieza gana 48–51 de cada 100 (antes 34–39); el que pierde el primer héroe remonta 37–38
   (antes 24–28), y uno solo contra dos o más gana 22–26 (antes 5–11).
   **Quién va, dentro del grupo**: lo eligen ellos, pero nadie repite hasta que todos hayan jugado una ficha (dueño, 2026-12-26; `pueden`). Con el límite, el grupo gana unas 48 de cada 100 (sin él, 52). La que recibió un
   Envión puede jugar siempre. Se probó y se descartó que el orden de colocación fuera el orden de juego («me gusta como estaba antes»).
7. 🔥 **El tablero se prende fuego de afuera hacia adentro** (dueño, 2026-12-26; antes «el borde lastima»): con tres fichas por lado, en la ronda 7; **una ronda más tarde por cada ficha que pase de
   tres** (`Ajedrez.fuego`). Avanza un anillo cada dos rondas (`limite`). Al empezar la ronda, el que está parado en el fuego pierde 2; pasar por encima no lastima. Lo que se prende al terminar la
   ronda se ve en rojo desde antes. El dueño dudaba entre una o dos rondas por ficha: con una, las partidas largas todavía llegan al fuego; con dos, siete por lado empezaría en la 15 y no llegaría nunca.
   **Se puede apagar o cambiarle el ritmo** (dueño, 2026-12-26: «para empezar jugando bien tranqui y después ir acelerándolo»): Apagado, Tranqui (ronda 10), Normal (7) o Rápido (5), antes de empezar o en plena partida (`D.ajFuego`,
   `ponerFuego`). Al cambiarlo en plena partida nunca se prende de golpe: lo antes, al terminar esa ronda. **Sin incendio no hay reloj** (dueño: «apagá los dos juntos», `conReloj`); al prenderlo, el reloj vuelve como estaba y arranca entero.
   **Lo que se ve sobre cada ficha** (dueño, 2026-12-26): la vida y, abajo, quién la maneja (en dorado las propias). En el turno propio **brillan** las que se pueden elegir; las que ya jugaron o todavía no pueden, apagadas (`ajBarraClase`).
   Con un ataque, skill o consumible elegido, **brilla la base de todos los que se pueden elegir** (rojo a los rivales, verde a los propios), y más fuerte la que está bajo el mouse (`blancos` en `ajedrez-3d.js`).
   **Los botones de acción** van en grupos con su color (dueño, 2026-12-27): Ataque (marrón), Skills (violeta, con su espera ⏳ a la vista antes de usarlos), Consumible (naranja) y Terminar (verde).
8. Gana el que voltea a todas.

**📱 En el teléfono** (dueño, 2026-12-27: «para yo poder testearlo y jugarlo en el teléfono contra la máquina»): la misma dirección; `taberna/ajedrez-celular.css` se carga solo en pantallas chicas. Tablero a pantalla completa, lo
demás detrás del ⚙. Sin mouse: el primer toque muestra y el segundo confirma (`ajDosToques`; caminar no pide, porque se puede volver atrás); dejar el dedo apoyado en una ficha dice qué hace; dos dedos que se abren o cierran acercan, los dos juntos para arriba o abajo cambian el picado y para los costados giran (dueño, 2026-12-26; `gesto`, `ajedrez-3d.js`: el gesto queda fijo hasta levantar un dedo), un dedo corre, «🎥 Cámara → Ver todo» vuelve.
Es una excepción a «solo compu»: vale para la taberna, no para las demás herramientas.

**El rol, al lado de la vida** (dueño, 2026-12-27; `ajPoniendo`): mientras se ponen los héroes y hasta la primera jugada, cada token muestra el emoji de su rol, para no tener que acercar la cámara.

**Elegir al héroe desde el menú** (dueño, 2026-12-27; `ajLista`): en tu turno, tocar el panel de tu equipo abre un botón por cada héroe que puede jugar, con su vida y su consumible.

**La cámara sigue al que le toca** (dueño, 2026-12-27; `enfoca`, `ajEnfoca`): al cambiar el turno encuadra suave a los héroes en pie de ese equipo, con dos casillas alrededor; respeta el giro y el ángulo de cada uno. Si algo de una jugada queda fuera de cuadro, se abre. Al rival en sigilo no lo delata. Se apaga en 🎥 Cámara. **Entre un equipo y el siguiente hay un respiro** (dueño, 2026-12-27): termina toda la animación, pasa medio segundo largo, y recién ahí se mueve la cámara; la compu espera a que llegue.

**Detalles de pantalla** (dueño, 2026-12-27): la ficha camina una sola vez, al elegir la casilla; al confirmar se queda y al cancelar vuelve; el ✔ (quedarse en esa casilla; **no termina el turno**, dueño, 2026-12-27: el turno termina cuando se movió y actuó, o con «🏁 Terminar turno», que está siempre) y el ✕ (volver) salen sobre la misma ficha (`confirma`), y también confirman las skills y los consumibles que no llevan blanco (Sigilo, Escudo, Pota…) y, en el teléfono, el blanco o la casilla que se tocó. Nada se confirma en la botonera, además del menú. En los botones, «⚔️ 2 · 🏹 4» (sin la palabra «rango»), también apagados;
al pasar el mouse se abre el detalle (`#aj-det`: daño, rango, cooldown y por qué no se puede). Una pantalla con la versión anterior se recarga sola, salvo en plena partida (`avisarVersion`).


## Las fichas (vida · pasos · alcance; el ataque saca 2, y el del Warrior 3)
Ajuste del 2026-12-27 (lo sugirió el grupo, «para acentuar sus roles»; aprobado por el dueño): Warrior de 8 a 6 de vida y de 2 a 3 de daño, Asalto de 4 a 5 pasos, Summoner de 7 a 6 de vida y Support de 6 a 7. Simulado, con 3 héroes
y con 5 (cuánto gana el equipo que lo lleva): Warrior 55 y 49 (era 62 y 52), Asalto 44 y 48, Summoner 47 y 48, Support 41 y 47 (era 37 y 45). El más fuerte pasa a ser el Mago, 59 y 52. La compu casi no aprovecha los pasos del Asalto.

- **Warrior** 6 · 3 · al lado. *Pegar fuerte*: 4 al rival de al lado (espera 2); reemplaza al Remolino (dueño, 2026-12-27: «un punto de daño más, con el cooldown que te parezca pertinente»; con espera 1, 2 o 3 gana lo mismo, así que 2: rota con la Embestida y el Hachazo). *Embestida*: corre en línea recta hasta 4 casillas y pega 3 (espera 2). También **sin nadie a quien pegarle**, para escapar o acercarse (dueño, 2026-12-27): corre hasta la casilla que elija de esa línea (`corre`); **puede moverse y después embestir, pero después de embestir ya no se mueve** (dueño, 2026-12-29, más tarde: así puede acomodarse antes del golpe); si pega, gasta la acción; si solo corre y no se había movido, le queda la acción, y si ya se había movido, la gasta (medido, antes → después de este cambio, con 3 / 4 / 5 héroes: 68 → 68, 64 → 64, 58 → 51) (dueño, 2026-12-29), y puede atacar después, o haber atacado antes; **con Pegar fuerte, no: en un turno va una o la otra** (dueño, 2026-12-29; `emb`). Hasta ese día gastaba siempre las dos cosas (2026-12-28). Medido, cuánto gana el equipo que lleva al Warrior si el otro no lo lleva (3 / 4 / 5 héroes, de a cientos de partidas): como era, 67 / 65 / 48; como movimiento, que deja pegar además, 78 / 66 / 64; las dos cosas, 64 / 60 / 49. **Rompe los obstáculos que cruza** (como la Bomba) y, si en el camino había un rival **en sigilo**, le pega a ese y lo descubre (`carrera`). La pantalla no avisa que hay alguien. Un cepo o una cajita la frenan.
- **Asalto** 7 · 5 · al lado. *Sigilo*: el rival **no lo ve** (dueño, 2026-12-27; antes se veía transparente) y el próximo golpe es crítico, +1 (espera 2; dueño, 2026-12-29: antes +2, y con la Daga sacaba 5 en una ronda). Su casilla le parece libre: si va hacia ahí, se lo choca, frena antes, los dos quedan a la vista y elige de nuevo (`choque`, como el cepo). También lo descubren un golpe en área, un cepo o una cajita trampa; el veneno y el fuego, no. En la pantalla del rival, sus pasos no se muestran (`ajVelar`); la compu tampoco lo espía (`rivales`). *Daga envenenada*: 2 de daño (dueño, 2026-12-29; antes 1) y 1 de veneno por ronda, dos rondas: 4 en total (espera 2).
- **Tanque** 11 · 2 · al lado. *Provocar*: los rivales a 2 casillas, en su próximo turno, no pueden hacerle nada hostil a nadie más que a él (espera 2). **Lo que no es hostil, sí** (dueño, 2026-12-27): moverse, curar, dar envión, el Escudo, el Sigilo, invocar y los consumibles de ayuda. La Bola de fuego y la Bomba tienen que agarrar al que lo provocó; la Botella no se puede prender sobre otro rival. *Escudo*: él y los de al lado reciben 1 menos por golpe (espera 2).
- **Shooter** 5 · 2 · hasta 4. *Tiro cargado*: 3 de daño hasta 5 casillas, sin moverse (espera 2). *Salto*: hasta 3 casillas por encima de todo, y todavía dispara (espera 2).
- **Mago** 5 · 2 · hasta 3. *Bola de fuego*: a cualquier casilla que vea, hasta 4: **2 al que esté en esa casilla y 1 a los de las seis de al lado**, también propios (espera 2; `cen`: al que le da de lleno). **El piso queda prendido** hasta el final de la ronda (`brasa`): el que siga ahí cuando se apaga, propio o ajeno, pierde 1 (dueño, 2026-12-29, «para fortalecerlo un poco»; medido, el equipo con Mago pasa de 38 / 45 / 43 a 45 / 50 / 49 de cada 100 con 3 / 4 / 5 héroes). Las siete casillas son del dueño, 2026-12-29; ese mismo día fue un triángulo de 2 que se giraba, y antes una flor de 2 que arrancaba en espera (`ini`). Medido, cuánto gana el equipo con Mago si el otro no lo lleva (3 / 4 / 5 héroes): 43 / 55 / 45; con el triángulo, 48 / 56 / 53. El que juega primero, 55 / 57 / 50. *Teletransporte*: hasta 4, en vez de caminar; no gasta la acción (confirmado por el dueño, 2026-12-26; el botón lo dice) (espera 2).
- **Support** 8 · 3 · hasta 2. *Curar*: 3 de vida, hasta 3 (espera 2), **y le saca todo lo malo** (dueño, 2026-12-29; `sana`): veneno, raíces, maldición y provocación; también al que está con toda la vida pero tiene algo de eso. Medido, el equipo con Support pasa de 41 a 47 de cada 100 con tres héroes, y de 43 a 47 con cinco. *Envión*: un aliado que ya jugó vuelve a jugar, hasta 3 (espera 3).
- **Debuffer** 7 · 3 · hasta 3. *Raíces*: 1 de daño y no se mueve, hasta 3 (espera 2). 🐈‍⬛ *Maldición* (dueño, 2026-12-28; antes, Silencio, que casi no se notaba): hasta 4 (espera 2), sin daño (dueño, 2026-12-29; antes sacaba 1: con el cambio, el equipo con Debuffer gana 46 de cada 100 con tres héroes y 47 con cuatro; antes, 47 y 51). El maldito **pega 1 menos** (ataque y skills; un bicho queda en 0; dueño, 2026-12-29; `masPega`) y cada golpe que recibe le saca 1 más, hasta que el Debuffer termine su próximo turno (`mal`, `malDe`). Si para entonces el maldito todavía no jugó, le dura hasta que termine el suyo (`malJ`, `malV`): si no, según el orden, a veces nunca pegaría de menos. Cuentan ataques, skills y Bomba; el veneno, el fuego y la caja trampa, no. No se suma con otra Maldición; el escudo la compensa; la saca el Agua bendita. Mientras dura, una calaverita violeta le da vueltas. En las manos lleva una **calavera** que abre la mandíbula al atacar (dueño, 2026-12-27; antes, un caldero que no se entendía).

- **Summoner** (T14, dueño, 2026-12-26: «que todas las clases tengan su equivalente») 6 · 2 · hasta 2. *Avispón*: aparece al lado (espera 2). *Wallnut*: la planta hasta a 3 (espera 2). Al elegir dónde, antes de confirmar se ve en naranja hasta dónde provoca, y los que quedarían provocados llevan 😡 encima (dueño, 2026-12-29; `ajProvocaria`; la carita, también con el Provocar del Tanque).
  - **El bicho se elige junto con el Summoner** (dueño, 2026-12-26: «que estén todos disponibles y que al momento de elegirlo… ¿con cuál invocación querés ir?»): `BICHOS`, en la ficha `bi`. **Todos los bichos juegan al final de la ronda** (dueño, 2026-12-30), sin gastarle
    el turno a nadie: cuando ya jugaron todos los héroes, y antes del veneno y del fuego, sale «🐾 Juegan las invocaciones» y va cada una, de a una, empezando por la del equipo al que le toca después (`G.bic`, `seguir`). El recién invocado también. Antes (desde el
    2026-12-28) jugaba de regalo en cualquier turno de su equipo, y quedaban dos jugadas seguidas del mismo equipo. Medido (1.700 a 4.500 partidas por versión), cuánto gana el equipo del Summoner: de regalo 54, al final de la ronda 52, con turno propio como un héroe más 33. Uno solo. Entre paréntesis, cuánto gana el equipo del Summoner con cada uno (450 partidas, tres por lado): Después, de a una cosa: «🔥 ¡El fuego avanza!» si toca, el veneno, los que se queman, y con todo quieto el cartel «RONDA N», solo (dueño, 2026-12-30).
    - 🐝 **Avispón** 3 · 4 volando (pasa por encima de todo, también de los rivales, y termina en una casilla libre) · pica 1. Movía 3 hasta el 2026-12-29 (dueño: «el más flojo de los tres»). Medido con el mismo equipo de los dos lados (3 / 4 héroes): con 3 le ganaba al lobo 39 / 44 y al sapo 41 / 47 de cada 100; con 4, 41 / 48 y 42 / 51; con 4 y 1 de vida más, 49 / 47 y 56 / 56 (el dueño lo dejó en 3). **Junta las cajitas** (dueño, 2026-12-29: «que la avispa pueda juntar las cajitas»): lo que traen es de su Summoner. Moverse 2 más después de picar (`zafa`) se puso y se sacó el mismo día (dueño, 2026-12-29). Medido con eso: contra el Lobo 40 / 43 y contra el Sapo 45 / 50, casi igual que antes: la compu junta una con él cada seis o siete partidas, porque casi siempre llega primero un héroe.
    - 🐺 **Lobo** 4 · 3 · muerde 1, o 2 **en manada**: si el rival tiene al lado a otra ficha de su equipo (53 %).
    - 🐸 **Sapo** 4 · 2 · 1 al lado, o la **lengua** hasta 3, sin espera: saca 1 (dueño, 2026-12-29; antes, nada) y trae al rival 2 casillas, hasta quedar al lado o hasta que algo lo frene (48 %).
    - **Los tres comparados** (2026-12-29, con la lengua en 1; el mismo equipo de los dos lados, 3 / 4 / 5 héroes): el Lobo contra el Sapo gana 51 / 49 / 46 de cada 100, y contra el Avispón 57 / 56 / 59; el Sapo contra el Avispón, 59 / 56. El Lobo es el que más daño hace por partida (2,4 con tres héroes; el Sapo 2, el Avispón 1,7) y muerde en manada una de cada tres veces. El más flojo es el Avispón. Que después de picar se mueva 2 más (sacado ese día) casi no mueve los números de la compu: 41 / 44 contra el Lobo y 40 / 44 contra el Sapo. Con 1 más de vida quedaba 50 / 50 contra los dos, pero el dueño lo quiere en 3.
  - 🪄 **El cetro y el ataque cambian con el bicho** (dueño, 2026-12-26; `CETRO`, `CONCETRO`, `golpeDe`): panal y *Abejas* con el avispón; luna de plata con colmillos y *Colmillos* (unas fauces que se cierran) con el
    lobo; un sapito en una hoja y *Burbujas* con el sapo. Los cuernitos quedan en los tres. Es solo la figura y la animación: los números son los mismos.
  - 🥜 **Wallnut**: 1 de vida (dueño: «el hecho de que lo tengan que atacar ya es en sí mismo un beneficio»). Tapa el paso **y el tiro** de los dos equipos hasta que la rompan. Una sola: la nueva reemplaza a la anterior. Al plantarla, provoca a los rivales que tenga **hasta a 2 casillas** (dueño, 2026-12-29; antes, al lado; `NUEZ`).
    **Al plantarla provoca a los rivales que tenga al lado** (idea del dueño, 2026-12-26): en su próximo turno solo le pueden pegar a ella. Medido, tres por lado: 49 → 53 de cada 100.
  - Ninguna cuenta para ganar ni para el incendio, el fuego las quema y se van si cae el Summoner. En las reglas son `INVOCA` (no se eligen) y en `G.P` llevan `inv`.
  - Con 5 de vida, el equipo del Summoner ganaba 36 de cada 100; con 7, 49 (tres por lado) y 46 (cuatro).

**Números**: probados con miles de partidas de la compu contra la compu (`node docs/bocetos/ajedrez-sim.js [fichas] [partidas]`): con tres por lado cada rol gana entre 4 y 6 de cada 10, el que puso
primero gana algo más de la mitad (con cuatro o más, la mitad), y son unas 20 jugadas; con cuatro, 26; con siete, 44.

## 🪦 Los caídos (dueño, 2026-12-26)

**El cartelito de cada blanco** (dueño, 2026-12-29) lleva siempre el emoji de lo que se está por hacer (`ajIcoAcc`) y, al lado, lo que le hace: ⚔️ −2, 🌿 −1, ⏩, 🐈‍⬛, 💧 🛡️✕. Verde lo bueno para los propios.

**Los emojis de los roles** (dueño, 2026-12-27): Warrior 🪓, Asalto 🗡️, Tanque 🛡️, Shooter 🎯, Mago 🧙, Support ✚ (la letra pintada de verde con borde negro: `ajCruz`), Debuffer 💀 y Summoner, un dibujo propio: el encapuchado con ramitas y hojas de su figura (`taberna/summoner.svg`, dueño, 2026-12-30; en el código es 🦌 y `ajCruz` lo cambia por el dibujo) (`icoDe`; dueño, 2026-12-29: antes llevaba la cara de su bicho, 🐝, 🐺 o 🐸, y se confundían). Los caídos llevan 🪦 para no confundirse con el Debuffer; los bichos no muestran emoji de rol sobre el tablero.


El que cae **queda tirado** en su casilla, gris, con una calavera que dice cuántas rondas quedan para levantarlo (`cadaver`, `CADAVER = 3`, contando desde la ronda siguiente; en la ficha, `cae`).
Se le pasa por encima y no tapa los tiros, pero **nadie puede quedarse ahí**, tampoco los suyos (dueño; `pisaCaido`): ni caminando, ni saltando, ni con la Embestida, el Gancho o la Lengua, ni invocando algo. Después desaparece, y si antes llega el fuego, se quema. Lo ven los dos equipos. Los bichos y la Wallnut no dejan cadáver.
La jugada que llega se anima **desde el tablero anterior** (`ajFalta`): antes se saltaba primero al resultado, y el que caía desaparecía antes del golpe.

## 🎒 Los consumibles (T18, dueño, 2026-12-26)
Uno por ficha, sin repetir en el equipo y a ciegas: el rival ve que lleva algo, no qué. Se usa **una vez**, en el turno de esa ficha, antes o después de moverse y **sin gastar el ataque** (`usar`; después sigue
la misma ficha, `sigue`). Si cae sin usarlo, se pierde. Las invocaciones no llevan. Se elige sí o sí al poner cada héroe. Se tiran por encima de los obstáculos.
- 🍺 **Pota**: se cura 3, él solo (dueño: «una pota que cure a su propio personaje y listo»; antes era para todo el grupo). · 💧 **Agua bendita** (dueño, 2026-12-28; antes, Antídoto: «que el mismo ítem sirva para las dos cosas»): a él o a uno hasta a 2 (dueño, 2026-12-27; antes, al lado; al elegirlo se marcan todos los que tienen algo de eso, en naranja los que están lejos), saca veneno, raíces, maldición y provocación, y cura 2. **A un rival** hasta a 2 le rompe lo bueno: escudo, amuleto y cuerno, sin daño (`bueno`; con el sigilo no, porque no se lo ve). Al provocado, solo contra el que lo provocó.
- ☠️ **Morir limpia todos los estados** (dueño, 2026-12-29; `limpia`), malos y buenos: veneno, raíces, maldición, provocación, escudo, sigilo, cuerno y amuleto. El que vuelve (con la Poción de revivir o con el Ankh) vuelve sin nada, solo titilando, y los que él había provocado quedan libres.
- 📯 **Cuerno de guerra**: él y los suyos hasta a 2 hacen 1 más en su próximo golpe. · ☥ **Ankh de Reencarnación** (antes, Pluma de fénix; el dueño: «históricamente lo que te resucita al morir es el Ankh»): se usa solo; la primera vez que caería, queda con 1 y **titilando**, igual que con la Poción de revivir (dueño, 2026-12-27): nada le hace daño hasta que se mueva o actúe; si pasó en su propia jugada, le dura hasta la próxima.
- 💣 **Bomba**: hasta a 3; 1 en esa casilla y las de al lado, a propios y ajenos. Rompe los obstáculos (altos y bajos) y las cajitas de esa zona, con lo que tengan adentro (dueño, 2026-12-27); por eso se puede tirar aunque no agarre a ningún rival. **La Bomba y la Bola de fuego se tiran en cualquier casilla a su alcance, peguen o no** (dueño, 2026-12-27), salvo provocado: ahí la zona tiene que agarrar al que lo provocó. Si no agarra a ningún rival, pide el ✔ también con el mouse. Sirve además para pegarle por zona al que está en sigilo. El Remolino y Provocar salen de uno mismo: sin nadie cerca siguen apagados. · 🔥 **Botella incendiaria**: tres casillas, hasta a 3; 1 al que esté ahí al terminar esa ronda y la siguiente.
- **Lo que se quema** (dueño, 2026-12-27: «que haya determinados obstáculos que se quemen con el fuego»): la Bola de fuego y la Botella queman lo de madera y las plantas: en la taberna, todo; en el bosque, árboles, troncos, leña, tocones y arbustos, pero no las piedras, los hongos ni los huesos; en el templo, nada. **También las cajitas**, con lo que tengan adentro, en cualquier mapa (dueño, 2026-12-28, por la Bola de fuego; la Botella va igual). Queda ceniza y se puede pasar. El muro de la Botella puede ir sobre algo que se quema, y ahí también queda el fuego. Qué objeto es cada obstáculo lo dicen las reglas (`objetos`, `ARDE`, `arde`), en el mismo orden que los dibujos (`OBS`). **¿Qué es?** dice si se quema. El incendio del borde también los quema a medida que avanza, y la Bomba, como explota, rompe cualquier cosa: piedras, huesos y lo del templo (dueño, 2026-12-27).
- 🔥 **Botella incendiaria**: un muro de tres casillas; se elige el centro y se gira igual que el cepo (dueño, 2026-12-27; `muros`).
- 🪤 **Cepo**: tres casillas **en triángulo** (la que se toca y dos más del lado de afuera; si ahí hay un rival, gira hasta que entre), hasta a 3 desde donde se llevó al héroe y donde no haya rivales. El primer rival que pise una pierde **el turno**, sin daño (dueño, 2026-12-27: «podríamos quitarle el punto de daño para balancear»): queda ahí, no actúa ni usa nada más, y su bicho tampoco juega; al que lo arrastran con la Lengua le saca 1, pero no pierde su turno, y **el cepo corta ahí el arrastre** (dueño).
  Antes de esconderlo **se gira** con ↺ ↻ sobre el tablero (o ← →) y se confirma con ✔ (`giros`; dueño, 2026-12-27). **El rival no se entera** (dueño): ni animación, ni crónica, ni casillas marcadas, y a esa ficha se la sigue viendo como que lleva el consumible (`escondido`). El que vuela no lo pisa.
- ⚗️ **Poción de revivir** (`revive`; dueño: «una especie de poción que uno le arroja al cadáver»): hasta a 3 casillas; el caído se levanta donde quedó, con 1 de vida, sin consumible y con los skills listos, y juega
  desde la ronda siguiente. No sirve para los bichos. **Hasta que se mueva o actúe queda titilando** (`tit`; dueño, 2026-12-27): no se lo puede elegir como blanco, las áreas y el fuego no le hacen nada, y los suyos sí lo pueden curar. Si le pasan el turno, también se termina.
- 🧿 **Amuleto**: a él o a uno al lado; el próximo golpe no le hace nada (tampoco el veneno de la daga). No frena el fuego, el veneno que ya tenía ni el cepo. Llega hasta a 2 (dueño): al lado ganaba 61; a 2 o a 3, 64. En el código es `ojo`. ·
  🪝 **Gancho**: se cuelga de un obstáculo **o de un rival** hasta a 4 y queda al lado; va él, no trae al otro
  (eso es del sapo). No le gasta el movimiento.

**Después de los cambios del 2026-12-27** (perder el turno con el cepo, titilar al revivir): el cepo pasó de 56 a 64, y sin el punto de daño quedó en 59; la Poción de revivir de 57 a 60.

**Medidos** (una ficha con ese consumible contra un equipo sin nada, tres por lado, compu contra compu; 50 es parejo): Ankh 67, bomba 62, Amuleto 64, Poción de revivir 56 (de a cinco, 58), Pota 61, cuerno 61, antídoto 61, botella 56, cepo 57, gancho 54.
El cepo, según el tamaño: una casilla, lo pisan 44 de cada 100 veces (gana 52); tres en fila, 64 (55); una flor de siete, 73 (57). Quedó en tres y en triángulo (dueño): 67 y gana 56, igual que en fila.
**Se sacaron** (2026-12-26): el Frasco de aceite («te obliga a rodearlo»: a la vista, no molesta) y la Bomba de humo (solo protegía del Shooter). **Guardados**: Barril rodante (empuja 2; choca y pierde 1), Café cargado (un skill en espera queda listo) y Cambiazo (cambia de lugar con un aliado hasta a 4).

## 🎁 La cajita en paracaídas (dueño, 2026-12-27)

«Que cada X rondas pueda caer en paracaídas una cajita con un signo de exclamación que sea un ítem al azar» · «avisada y cada 2 rondas».

- Cae una en la **ronda 3** y después cada dos (5, 7…). **La ronda anterior se ve la sombra** en la casilla donde va a caer (`G.cae`), para que los dos equipos corran.
- Dónde: zona neutral, casilla libre, más o menos a la misma distancia de los dos, y nunca donde el fuego llega en las próximas dos rondas. Si justo hay un héroe ahí, es suya; si quedó tapada, cae al lado.
- El **héroe que la pisa, aunque sea de paso**, se la lleva y sigue caminando (dueño, 2026-12-27: «que se puedan juntar simplemente pasando»). **Si algún camino pasa por una cajita, va por ahí**, con un rodeo o yendo y volviendo si le alcanza el movimiento (`porCajas`; hasta dos, o una si ya lleva algo). Antes de confirmar, la cajita salta con el cartel «¡Se la lleva!», se marca el camino y el ✔ dice «juntar la cajita» (`ajRecorre`, `lleva`; en la compu, también con el mouse sobre la casilla). **Si también puede llegar sin tocarla, pregunta** (dueño, 2026-12-28: «juntar la caja o no juntar la caja», por si tiene 1 de vida y es una trampa): 🎁 Juntarla o ↪ No juntarla, abajo y sobre la ficha; si ataca sin contestar, sale el cuadro (`ajDuda`, `sinCajas`, `j.sin`). La compu la esquiva cuando no le conviene. Lo que iba a hacer después sale igual; solo frena si la caja trampa lo voltea. Si tiene que elegir, elige al llegar. Lo que salió se puede usar en ese mismo turno. También la abre el que llega saltando, con la Embestida, con el Gancho o arrastrado por el sapo. Las invocaciones no.
- Trae un consumible al azar (puede repetirse en el equipo). El rival ve que la abrió, no qué salió. **Si ya llevaba uno, elige** (`p.nue`, `quedarse`); si termina el turno sin elegir, se queda con el que tenía.
- **Si ya llevaba uno, pregunta si la junta** (dueño, 2026-12-29). Si no, la cajita queda ahí. Si sí, el que tenía **cae en una casilla libre de alrededor, al azar** (`alLado`: sin obstáculo, ficha, caído, cajita ni fuego), y si no hay ninguna, a sus pies. Con el Avispón, alrededor de él.
- **Lo que no se lleva queda en una cajita** (dueño, 2026-12-27: «si alguien agarra una caja y reemplaza su ítem, deje en su lugar una caja con el ítem que droppeó»): queda una cajita con `it` y `ve` (los equipos que saben qué hay). La
  agarra el próximo héroe que la pise, propio o rival; nunca es trampa. El rival ve la cajita, no qué trae. Mientras el que la dejó sigue parado ahí se dibuja chiquita, a sus pies. Si el que la pisa lleva uno igual, la deja. Si se queda con el
  suyo (o termina el turno sin elegir), lo que queda es el nuevo (dueño, 2026-12-27; `suelta`).
- **El Avispón también las junta** (dueño, 2026-12-29), volando por encima o al terminar ahí; las demás invocaciones, no. Lo que trae va directo a su Summoner, esté donde esté (`destino`). Si el Summoner ya lleva uno, se elige con cuál se queda (la elección queda en el Avispón, `nue`). Si es trampa, el punto lo sufre el Avispón. Pregunta «¿la junta?» como con los héroes. Al elegirlo, cada cajita a la que llega salta con el cartel «¡La puede juntar!» (dueño, 2026-12-29; `cajasCerca`, `ajOfrece`). No la saca de abajo de otro. La compu también lo manda a buscarlas.
- Si nadie va, queda hasta que la pisen o se la coma el fuego. **Cada cuánto** (dueño, 2026-12-26; `CAJAS`): Sin cajitas, Pocas (cada tres rondas), Normal (cada dos) o Muchas (todas), antes de empezar o en plena partida (`D.ajCajas`, `ponerCajas`).
- **Caja trampa** (dueño, 2026-12-26: «una chance de que haya una caja trampa que te hace un punto de daño»): una de cada cinco (`CAJA_MALA`; confirmado por el dueño, 2026-12-26). No trae nada y saca 1; puede voltear al que tiene 1 de vida. No se sabe hasta abrirla.
- Medido (la compu contra sí misma, 600 partidas por caso): las partidas duran lo mismo (5,7 a 5,8 rondas con tres; 7,3 a 7,1 con cinco), caen entre dos y tres por partida, y el que abrió más gana unas 57 a 64 de cada 100.

## El tablero y los escenarios
**El tamaño sale de la cantidad de fichas** (dueño, 2026-12-27: «un mínimo con 3 fichas… cada héroe adicional aumente en 1 el tamaño del mapa»): con tres, el de abajo; una ficha más, un anillo más (4 → 127 casillas, 5 → 169, 8 → 331), con los obstáculos en la misma proporción. Las filas de salida también crecen (3, 4, 4, 5, 5, 6) para que el medio no quede larguísimo. Medido: las partidas duran 5,8 rondas con tres y 9 con ocho, y las clases quedan más parejas cuanto más grande. En el código, cada tamaño es el mismo motor armado con otro radio (`Ajedrez.de(D)`).

Con tres fichas, un hexágono de 91 casillas, seis por lado (dueño, 2026-12-26: «un círculo más de hexágonos»; antes, 61). **Tres zonas** (dueño): las tres filas de abajo son la salida del grupo, las tres de arriba la del
tabernero (teñidas mientras se ponen las fichas) y las cinco del medio, la **zona neutral**.
**Los obstáculos salen al azar en cada partida** (dueño, 2026-12-26), en todo el mapa, también en las zonas de salida (`Ajedrez.alAzar`, guardados en `aj.ter`): iguales de los dos lados, en montoncitos de
hasta cuatro pegados con claros en el medio y algunos sueltos (dueño, 2026-12-27: «un poquito más caótico»), menos por casilla en los mapas grandes; toda casilla libre tiene por lo menos dos salidas y se llega a todas. Los lugares fijos de `MAPAS` quedan de muestra (antes de la primera partida) y para los mapas ilustrados.
**Cuántos se elige antes de empezar** (dueño, 2026-12-27; `D.ajObs`, `OBSTACULOS`, `ponerObstaculos`): Sin obstáculos, Pocos, Normal o Muchos.
**Los objetos varían** (dueño: «son todas las mesas iguales, todos los árboles iguales»): cada escenario tiene de cinco a siete dibujos por tipo (`OBS` en `ajedrez-3d.js`), girados para cualquier lado, más
detalles chiquitos en el piso (`DETALLE`). Se sortean con el número de la partida, así todas las pantallas ven lo mismo; un dibujo no se repite hasta que salieron todos. El
bosque tiene una cabeza de vaca muerta y el templo un esqueleto y un sarcófago (pedidos del dueño). Una partida que haya quedado abierta con el tablero anterior se corta sola y devuelve lo apostado (`alDia`). Lo alto tapa el paso y el tiro; lo bajo, solo el paso; las fichas no tapan
el tiro. Tres: **la taberna** (barriles y mesas), **el bosque** (árboles y troncos) y **el templo abandonado** (columnas, altar y escombros). El GM elige, o al azar.

## Las animaciones (dueño, 2026-12-26: «que cada token tenga animaciones para moverse, para atacar, para sus skills»)
Cada ficha tiene la suya para caminar (`ANDA`), atacar (`GOLPE`), cada skill (`HABE`) y saltar (`SALTA`), en `ajedrez-3d.js`. Para verlas sueltas:
[`bocetos/ajedrez-animaciones.html`](bocetos/ajedrez-animaciones.html)`?rol=mago&que=bola` (`que`: andar, ataque o el skill), con el servidor local.

## Los modos (T16, dueño, 2026-12-26: «que los jugadores puedan jugar entre sí si quieren, por dinero o no»)
Se eligen en el centro de la mesa antes de arrancar («Cambiar cómo se juega» vuelve ahí entre partidas). `D.ajModo`, en `comun/ajedrez.js`:
- **casa**: el grupo contra el GM, como siempre. Una mesa que no dice nada es de este modo y por plata.
- **duelo**: uno contra uno. **equipos**: dos bandos. Cada silla tiene su `lado` (0 o 1) y los dos lados llevan **las mismas fichas** (`D.ajFichas`, de 3 a 5, nunca menos que los jugadores de un lado): se reparten,
  lo que sobra es del equipo y se turna, y el que está solo las maneja todas. «Nadie repite hasta que todos jueguen» vale para los dos lados. Cada lado ve solo lo suyo (fichas, consumibles, cepos); el que mira, nada escondido.
  El GM mira, o se sienta «como el tabernero» (`casa: true` en la silla: su plata no sale de ninguna ficha).
- **practica**: uno solo contra la compu. **No está en Firebase**: es una mesa que vive en esa pantalla (`mesaDoc.local`, `abrirPractica` en `taberna.js`), así no ocupa la de todos. Sin plata y con el reloj apagado de entrada.

**La plata** (`D.ajPlata`): amistoso, nadie pone nada (también se puede contra la casa). Entre jugadores, la casa no pone: todos ponen **lo mismo** (`D.ajMonto`, lo propone el que acomoda la mesa y cada uno lo acepta al tocar «Poner»);
los que ganan recuperan lo suyo y se reparten lo de los que pierden (si no da justo, la moneda que sobra es del que se sentó antes). Dos contra uno a 10: el solo se lleva 20; si ganan los dos, 5 cada uno. Empate: cada uno lo suyo.

**Sin el GM**: un jugador puede abrir la mesa, y los sentados la acomodan (`ajMando`). El reloj lo llevan las pantallas de los jugadores (`ajLleva1`; que lo avisen dos no hace nada). Pasado un minuto sin jugar se le puede pasar el turno al
rival, solo en amistoso. Por plata hace falta el GM: paga su pantalla (si no está, la partida queda esperando el pago).


## El tabernero
Tiene «🤖 Que juegue la compu» (hace la jugada de ese turno), «⏩ Apurar» (los que no pusieron plata no juegan) y el interruptor del reloj. Su pantalla lleva el reloj y paga.

## Más adelante (dueño, 2026-12-26)
- **Razas de enemigos para el GM**: «si juegan contra arpías, tienen un desafío. Si juegan contra goblins, tienen un desafío. Si juegan contra enanos, inventarles características que planteen
  estrategias». Se suman como fichas nuevas en `ROLES` (+ su figura y sus animaciones); falta que cada lado pueda tener su propia lista.
- **Elementos del terreno**.
- **Ilustrar los escenarios** (opcional, lo haría el dueño con una guía). Las fichitas quedan como están.
- **Ideas guardadas** (dueño, 2026-12-26: «estoy muy tentado de meter muchísimas ideas, pero quiero probarlo que sea simple y ágil… vamos de a poco»). No se programan hasta haber jugado:
  - **La Bola de fuego deja el terreno encendido**: ahí la lengua sí tiene sentido, para hacer pasar o frenar a un rival en esas casillas.

## 🎵 La música (2026-12-26)

Qué va en cada momento lo dice `Ajedrez.musica(D)`; la toca `taberna/musica-ajedrez.js`; los mp3 (`taberna/musica/`) los arma `herramientas/musica_ajedrez.py`, hecha con cuentas, sin muestras de nadie.

- **Menú** (76 s, la del tráiler estirada): mientras se eligen las fichas. Al empezar la partida, el **final del tráiler**.
- **Pelea, una por mapa** (dueño, 2026-12-28; `herramientas/musica_mapas.py`, 47–49 s): 🍺 un baile de taberna con violín y concertina, 🌲 flauta, arpa y troncos, 🏛️ tambores hondos, monjes y una caña. Cada una en tres capas que suenan juntas y se suman: 1 al principio; 2 desde la ronda 3 o con el primer caído; 3 con un tercio de las fichas caídas, o si a un equipo le queda una sola (y ya cayó alguien).
- **Fuego, también uno por mapa** (dueño, 2026-12-28; 44–45 s): el violín al galope, la flauta sin aire, los tambores al doble. Más rápida, con un golpe de entrada, cuando se prende el borde. Al terminar la partida, silencio.
- Arriba a la derecha: 🎵 silencia la música, 🔊 los sonidos, y la barrita es el volumen de los dos. **En el teléfono** (dueño, 2026-12-28), cualquiera de los dos botones abre un menú con el volumen de cada uno por separado y para silenciarlo. Todo es **solo para esa persona** (se guarda en el navegador). Con la pestaña tapada se pausa. No suena hasta el primer clic (regla de los navegadores).

### El ambiente de cada escenario (2026-12-26)

Desde que se ve el tablero, un **fondo** de 24 s que se repite, muy por debajo de la música, y cada 5 a 14 s un **sonido suelto** al azar (de cualquier lado, más cerca o más lejos, sin repetir los dos últimos), para que no canse.
- 🍺 taberna: un murmullo suave y **claramente digital**, como si la gente tarareara bajito, y las chispas del hogar; un brindis, una jarra, dos risas de las mismas voces, un laúd, monedas, la puerta (dueño, 2026-12-28: probamos un pub grabado y le hacía mucho ruido). 🌲 bosque: viento y hojas; pájaros, un carpintero, un cucú, una ramita. 🏛️ templo: aire y viento por las grietas; gotas, piedritas, una losa, alas, una campanita.
- Va con el 🔊 (no con la música). `MusicaAjedrez.ambiente(mapa)`; los sonidos, hechos con cuentas: `herramientas/ambiente_ajedrez.py` → `taberna/musica/ambiente-*.mp3` y `ambiente.json`. Si se rehacen, subir `VER_AMB`.

## 🔊 Los sonidos (2026-12-26)

47, hechos con cuentas (`herramientas/efectos_ajedrez.py`), todos en `taberna/musica/efectos.mp3`; `efectos.json` dice dónde está cada uno. Qué suena y a los cuántos milisegundos de cada animación: la tabla `SON` de `taberna/ajedrez-3d.js`
(una skill, una ficha o un ítem nuevo se suma ahí). El golpe, la cura, el amuleto y la caída salen solos en `recibe`. Fuera del tablero: la campanita cuando te toca, el tic de los últimos 5 segundos, la campana de «¡Tarde!», y ganar o perder.
Cada vez salen con el tono y la fuerza un poquito distintos, y cuatro golpes juntos suenan una vez, para que no cansen. El cepo escondido no le suena al rival (no recibe la jugada).

## 👥 Más de dos equipos (dueño, 2026-12-27)

De dos a seis equipos en el mismo mapa, todos contra todos. En **la práctica** (vos y hasta cinco compus, cada una por su lado) y en **Por equipos**, entre jugadores (`D.ajEq`). Contra la casa y el Duelo siguen de a dos.

- **Colores**: verde (vos), rojo, azul, amarillo, violeta y naranja (`COLOR`). `G.n` = cuántos equipos (sin él, dos); `p.e` = de cuál es cada héroe; `CLAVE` = dónde esperan los de cada uno.
- **Héroes de cada uno** (`TOPE`): con tres equipos, de 2 a 5; con cuatro, de 2 a 4; con cinco o seis, de 2 a 3. Con dos equipos, de 3 a 8 en todos los modos (menos contra la casa).
- **Tamaño del mapa**: un anillo más por cada héroe que pase de tres y por cada equipo que pase de dos (`radioDe`), hasta radio 10. Seis equipos de tres: radio 9, 271 casillas.
- **Zonas**: un rincón cada uno, repartidos parejo por el borde (`rincon`, `zona(e, n)`), con dos obstáculos como mucho. Los obstáculos son iguales en los tres tercios (tres equipos), en los seis sextos (seis) o de los dos lados (cuatro y cinco).
- **Entre jugadores**: cada uno puede ser un equipo, o varios compartir uno (`silla.lado`, de 0 a 5). Al elegir cuántos equipos se reparten solos, parejo; cada uno puede cambiarse. La mesa tiene seis sillas. También con el enlace del duelo, sin personaje: se cambia a «Por equipos». Por plata, todos ponen lo mismo y el último en pie se lleva lo de los demás.
- **🤖 Equipos vacíos** (dueño, 2026-12-29: «si alguno no entra, a ese equipo lo maneja una compu»): por equipos y amistoso, al arrancar los que no tienen a nadie quedan para la compu (`D.ajCp`, `compu`), con la dificultad que se elija; por plata, no: hace falta uno por equipo. La juega la pantalla de quien abrió la mesa y, si no contesta, a los 8 segundos la del que sigue (`ajCompuTardo`). El que llega con la partida empezada mira. Si se levantan todas las personas, la partida se corta.
- **Si alguien se levanta** en plena partida y su equipo queda sin nadie, sus héroes caen y siguen los otros (`abandona`, `retira`); lo que puso sigue en juego. Mientras se arman los equipos, se vuelve al principio.
- **La cámara**: cada uno ve su rincón adelante (`lado`, girado de a un sexto).
- **Cómo empieza**: no hay piedra, papel o tijera; cada equipo tira **un dado de 20** (dueño, 2026-12-27): el más alto pone el primer héroe, y ese actúa último; si empatan arriba, esos tiran de nuevo (`dados`; la ventana, `ajTiraDados`: tocándola se saltea). El turno da la vuelta siempre en el mismo orden; si a un equipo ya le jugaron todos, los suyos vuelven a jugar hasta que termine la ronda.
- **Quedar afuera**: el equipo sin héroes en pie se saltea (`fuera`: en qué orden). **Gana el último en pie.** Si el que queda afuera sos vos, podés mirar cómo termina o tocar «Terminar acá» (gana la que venía mejor).
- **Incendio**: una ronda más tarde por cada equipo de más. Las cajitas caen fuera de las zonas y a distancia parecida de los que siguen en pie.
- **La compu** no hace alianzas: le pega al que más le conviene. En sus turnos las animaciones van más rápido (`apura`).
- **Medido** (miles de partidas simuladas): ningún lugar ni orden tiene ventaja clara. Duran de 6 rondas (tres equipos de dos) a 10 (seis de tres).

## 🤖 La práctica suelta y la dificultad (dueño, 2026-12-27)

- **Desde el inicio del sitio**: «♟️ Practicar ajedrez», arriba de las partidas (`taberna.html?practica=1`). No hace falta partida ni GM, y no lee ni escribe nada en Firebase.
- Siempre uno contra la compu. El jugador elige todo: dificultad, mapa, héroes (de 3 a 8), incendio, reloj y cajitas. El **«?»** al lado de Incendio, Reloj y Cajitas explica qué son (`AJ_AYUDA`; dueño, 2026-12-27).
- En la pantalla se dice **«héroes»**, no «fichas» (dueño, 2026-12-27: «es medio ambiguo»). En el código sigue `ficha`.
- **Cómo se dice** (dueño, 2026-12-26: «vamos a usar siempre esa terminología»): cada turno es **un movimiento y una acción**; la acción es un ataque **o** un skill. No escribir «ya actuó», «hace una sola cosa» ni «no gasta el ataque». El Teletransporte y el Salto son el movimiento; los consumibles no gastan ninguno de los dos. Gastadas las dos cosas, el turno se cierra solo, **salvo que le quede un consumible que pueda usar** (dueño, 2026-12-26; `espera` en la jugada, `leQueda` y `sigueOCierra`): lo usa o toca «Terminar turno».
- **✔ y ✕ también abajo** (dueño, 2026-12-27: «hay veces que es más fácil tocar el menú»): con algo por confirmar (moverse, una acción, un consumible, poner un héroe) están sobre el tablero y entre los botones (`ajFaltaOk`, `ajOkHtml`); en la compu, al lado del nombre del héroe.
- **Los equipos, abajo en el teléfono** (dueño, 2026-12-27): ocupan el lugar de los botones de acción cuando no hay ninguno (sin héroe elegido, o en el turno de otros); arriba queda solo la ronda.
- **Confirmar** (dueño, 2026-12-26): con el ✔ sobre el héroe **o tocando de nuevo el mismo botón**, que se pone verde (`ajPideOk`): skills y consumibles sin blanco, y en el teléfono también el blanco ya tocado.
- **El aviso de versión nueva** es un botón al lado de la Crónica (dueño, 2026-12-27: como cartel tapaba el encabezado); en plena práctica pregunta antes de recargar.
- **La versión nueva llega sola** (dueño, 2026-12-26: el teléfono seguía con la vieja): la taberna compara su marca `?v=` con la publicada al abrir y al volver a la pestaña (`mirarVersion`, `taberna.js`); se recarga sola o avisa. Por eso cada publicación tiene que cambiar el `?v=` de `taberna.js`.
- **El atrás del teléfono** (dueño, 2026-12-26) cierra primero lo que esté abierto (reglas, crónica, panel, cámara, una pregunta); en la práctica pregunta antes de salir (`cierraLoDeArriba`, `taberna.js`: una ventana nueva se suma ahí).
- **👣 El rango del rival** (dueño, 2026-12-26): tocar un héroe del otro equipo pinta en amarillo hasta dónde puede moverse (`ajMira`); otro toque, o cualquier otra cosa, lo saca. Si el toque lo deja marcado como blanco (en el
  teléfono), se ven las dos cosas. No cuenta los saltos ni el teletransporte. En el teléfono su cartel sale cortito, para no tapar las casillas; el detalle entero está en «¿Qué es?».
- **✕ en las placas** (dueño, 2026-12-27): la placa que se abre a propósito (dejando el dedo, con «¿Qué es?» o tocando un rival) queda fija y tiene una ✕ a caballo de la esquina (`ajFija`, `AJ_X`). Tocar la placa no toca
  el tablero de abajo. La que sale al pasar el mouse no la lleva: se va sola.
- **«¿Qué es?» explica también los botones** (dueño, 2026-12-28): prendido, tocar los de alrededor del tablero (🎒 ⏳ 🎭 🎥 ⌨️, música, sonidos, Crónica, reglas, los equipos y la ronda) dice para qué son y no los usa (`AJ_BOT`).
- **🎒 Consumibles** (dueño, 2026-12-26; desde el 2026-12-28 el botón es solo la 🎒): un botón junto a «¿Qué es?» que muestra sobre cada héroe propio qué lleva, o «libre» (`ajVeIt`, se guarda en ese navegador). Lo de los rivales sigue siendo secreto.
- **⏳ Cooldowns** (dueño, 2026-12-27): al lado de 🎒, muestra sobre cada héroe de los dos equipos sus dos skills, solo con el emoji: ✔ verde si está lista, o ⏳ y las rondas que faltan (la del bicho del Summoner lleva el emoji de
  ese bicho). «–»: no le falta espera pero ahora no puede (su bicho sigue en el tablero). `ajVeCd`, se guarda en ese navegador. En el teléfono el botón es solo el ⏳, los dos skills van uno encima del otro y con el número solo (para que no se encimen dos héroes pegados), y 🎒 y ⏳ se prenden de a uno.
- **El alcance al elegir consumibles** (dueño, 2026-12-27): cada botón de «¿Qué lleva cada uno?» dice hasta dónde llega: 🏹 y las casillas, «✊ al lado», «sobre sí» o «se usa solo» (`ajItRgo`).
- **Qué héroe está elegido** (dueño, 2026-12-27): su nombre va arriba, en el cartel del medio, después de la ronda (`aj-quien`); en el teléfono, encima de los botones (`aj-nom`).
- **Cómo está el héroe elegido** (dueño, 2026-12-27): encima de los botones, la vida, los estados y el consumible (`aj-nom`).
- **Las cuentas regresivas** (dueño, 2026-12-27): el reloj, 3… 2… 1… en grande en el medio (`aj-cuenta`); el incendio, cuántas rondas faltan (`AJ.faltaFuego`, `ajMecha`), más intenso cuanto menos queda y con un salto cada vez que baja.
- **Correr el mapa** (dueño, 2026-12-27): en la compu, arrastrando con la ruedita apretada, para cualquier lado y con cualquier zoom (`correr`, `libre`).
- **El zoom** acerca más cuanto más grande es el tablero (`cerca`, `ajedrez-3d.js`), y con la rueda va hacia donde está el mouse.
- **Enter** solo confirma. **F** termina el turno, y pregunta antes (`ajTerminaEnter`). Para mirar, también en el turno del otro: **Q** Consumibles, **W** Cooldowns, **E** ¿Qué es?, **R** todo el tablero, **C** Crónica, **M** música (dueño, 2026-12-27).
- **⌨️ Teclas**, arriba del mapa y solo en la compu: la lista completa (`AJ_TECLAS`). Una tecla nueva se suma también ahí.
- **Teclas de los botones** (dueño, 2026-12-27; solo en la compu): **A** el ataque, **1** y **2** los skills, **3** el consumible (`AJ_TECLA`); cada botón muestra la suya. Es lo mismo que tocarlo; si está apagado, dice por qué.
- **La última jugada se ve entera antes del resultado** (dueño, 2026-12-28): el cartel, el sonido y el festejo esperan a que todo quede quieto y 0,7 s más (`ajSeVioFin`, `ajCola`). Y el cuadro del resultado, con la próxima partida, sale recién cuando se va el cartel grande (`ajFiesta`). **El que pierde también tiene su cartel**, «¡Perdiste!» o «¡Perdieron!», con quién ganó (dueño, 2026-12-29); el que mira ve quién ganó.
- **¿Con quién jugás?** se abre solo al empezar el turno, en el teléfono y en la compu; si queda un solo héroe para elegir, ya queda elegido (dueño, 2026-12-28; `ajAbrio`). Si se cierra con la ✕, no se vuelve a abrir en ese turno.
- En **¿Con quién jugás?** cada tarjeta dice qué consumible lleva, o «🎒 vacía» (dueño, 2026-12-27).
- **El menú para armar la partida** (dueño, 2026-12-28: «más ordenado, pensándolo en alguien que nunca jugó»): por secciones (`ajBotones` arma cada una: título con su «?», botones parejos y, abajo, qué quiere decir lo elegido), con una línea de puntos entre una y otra, en tres grupos (`ajGrupo`): Quiénes juegan, El tablero y Lo que pasa durante la partida. El botón de empezar queda siempre a la vista.
- **La tarjeta del blanco** (dueño, 2026-12-28): con un solo objetivo también se ve a quién se le pega: en lugar de «Confirmar» sale su tarjeta (nombre, vida → cómo queda, estados), y tocarla confirma (`ajBlancoPend`, `ajBlancoHtml`). Volver a tocar la acción confirma igual.
- **Las tarjetas de cualquier equipo** (dueño, 2026-12-27; `ajVeEq`, `ajTarjeta`): tocar el panel de un equipo, propio o ajeno y en el turno de cualquiera, muestra a sus héroes: vida, si ya jugó, los estados con lo que les queda (veneno y sigilo en rondas; los demás, su próximo turno), los skills con su cooldown, y el consumible (de un rival, solo si lleva algo y cuál usó). Los caídos, cuántas rondas quedan para levantarlos. ‹ y › pasan de equipo; tocar una tarjeta lleva la cámara hasta ahí y marca hasta dónde se mueve (al que está en sigilo, no).
- **🎭 Roles** (dueño, 2026-12-27; tecla **T**): muestra u oculta en plena partida el emoji del rol al lado de la vida; se acuerda (`ajVeRol`). Mientras se ponen los héroes se ve siempre.
- **Elegir a quién desde los botones, en el teléfono** (dueño, 2026-12-27; `ajAQuien`, `ajMenuHtml`): con un solo blanco, tocar la acción lo marca y tocarla otra vez la confirma; con varios, un botón por cada uno. Vale para todo lo que elige a alguien.
- **La caja que cae** (dueño, 2026-12-27; en `ajCola`): termina el turno, una pausa, la cámara va hasta ahí, cae, una pausa corta y sigue el próximo.
- **Tab** (dueño, 2026-12-27; solo en la compu): en tu turno va eligiendo tus héroes que todavía pueden jugar, de izquierda a derecha; con Mayúsculas, al revés. Si el turno ya es de uno solo, no lo suelta ni le deshace los pasos.
- **Cancelar con el botón derecho** (dueño, 2026-12-27; en la compu, y también Esc): deshace de a un paso (`ajCancela`): la placa, lo que espera el ✔, la skill o el consumible elegidos, los pasos y, por último, suelta al héroe. Lo que ya se jugó no vuelve atrás. Arrastrando con el derecho se gira la cámara.
- **¿Qué hace esto?** (dueño, 2026-12-26: con la Poción de revivir no sabía a qué rango estar): en el teléfono, dejar el dedo apoyado en un botón abre su detalle, también si está apagado; o prender **❓ ¿Qué es?** (`ajQueEs`) y tocar un botón, un héroe o una casilla (`ajQueHay`). Mientras se lee, el tablero pinta de azul hasta dónde llega (`ajAlc`; en la compu, al pasar el mouse). El rango de los consumibles está siempre en el botón.
- **🎥 Cámara** (dueño, 2026-12-27): un botón con zoom, girar, ángulo y «Ver todo el tablero» (`camaraMueve`), en la compu y en el teléfono. Reemplaza al «Ver todo». En la compu los cuatro botones (🎒 ⏳ ❓ 🎥) van arriba a la izquierda, con los sentados debajo (`.aj-izq`): abajo tapaban a los héroes que se ponen.
- **Dificultad** (`DIFICULTADES`, `pensar`): Muy fácil, Fácil, Normal y Difícil. Contra la Normal, de cada 100 ganan 22, 40, 50 y 76. Las fáciles a veces juegan cualquier cosa; la Difícil prueba sus mejores jugadas en
  la cabeza y cómo seguiría la ronda. No espía: no sabe qué consumibles tiene el otro ni dónde hay cepos escondidos.
- **Con un Mago enfrente no se amontona** (dueño, 2026-12-29: «que no ponga sus tokens juntos»), en Normal y Difícil: ni al poner los héroes (si el Mago ya está en el tablero; `dondePoner`, `sep`) ni al moverse, mientras la Bola de fuego esté por salir y llegue (`juntos`, `lugar`). Las fáciles no se fijan (`bobo`). Medido contra la compu de antes, las dos con Mago (3 / 4 / 5 / 6 héroes): gana 53 / 54 / 50 / 50, y cada Bola le agarra 1,8 / 2,0 / 1,8 / 1,9 en vez de 2,2 / 2,6 / 2,1 / 2,2. Con cinco o más, al ponerlos se separan apenas: más separados perdía.
- **Agua bendita contra el Debuffer** (dueño, 2026-12-29; `conAgua`), en Normal y Difícil: si un rival ya puso al Debuffer, cada héroe que pone la compu tiene 25% de chance de llevarla (una por equipo); 15% más si además está el Tanque, y otro 15% con el Asalto. Si no sale, elige como siempre.
- **Pendiente: «Muy difícil»** (dueño, 2026-12-27: «dejemos como pendiente desarrollar el muy difícil»). Probado: pensar más jugadas o más lejos con el mismo método no le gana a la Difícil (entre 35 y 62 de 100, con pocas partidas).
  Haría falta otro método (que imagine mejor las respuestas del rival, no solo más).

### Qué consumible le rinde a cada rol (dueño, 2026-12-27)

51.000 partidas de la compu contra sí misma, con tres y con cinco héroes, medidas de nuevo después de los cambios del cepo, la Poción de revivir, el Ankh y las vidas. El número es cuántas partidas de más o de menos gana de cada 100 contra llevar uno cualquiera (`RINDE`; ±1 más o menos es ruido).

| Rol | Los mejores (con uno de estos viene cargado) | Los peores |
|---|---|---|
| Warrior | Ankh +10, Pota +3, Amuleto +2 | Poción de revivir −5, Gancho −4 |
| Asalto | Pota +4, Ankh +2, Poción de revivir +2, Cepo +2 | Gancho −8 |
| Tanque | Poción de revivir +4, Gancho +3 | Ankh −4 |
| Shooter | Ankh +5, Pota +4, Amuleto +2 | Gancho −8, Botella −4 |
| Mago | Ankh +2, Bomba +2 | Botella −3 |
| Support | Pota +4, Poción de revivir +3, Cuerno +2 | Botella −4, Gancho −3 |
| Debuffer | Pota +6, Poción de revivir +4 | Gancho −8, Botella −3 |
| Summoner | Pota +6, Poción de revivir +5, Bomba +2 | Gancho −9, Botella −4 |

**Al poner un héroe se elige de a un paso, y nada viene cargado** (dueño, 2026-12-28; el 27 venía con uno): el héroe, su bicho (solo el Summoner), su consumible y recién ahí la casilla (`ajPo.paso`, `ajPoListo`). Los que mejor le rinden llevan una ⭐ (`buenos`). Cambiar de héroe empieza de nuevo. A los que pone la compu les toca uno de esos al azar (`itemDe`).

Ojo: mide cómo los usa la compu. El Gancho, el Cepo y la Poción de revivir piden un plan, y una persona les puede sacar más.
La compu lo usa al poner sus héroes en la práctica (`itemPara`): la Difícil elige lo mejor, la Normal acierta a medias y las fáciles agarran cualquiera. Solo con eso, jugando igual, se pasa de 48 a 62 de cada 100.

**Elegir un consumible que ya lleva otra ficha** (dueño, 2026-12-27): se puede siempre, aunque la otra ficha sea de un compañero, y se los cambian: el otro se queda con el que le había tocado al azar al que se está poniendo. Cada botón dice quién lo lleva.

## El ajedrez como juego aparte (dueño, 2026-12-26)

En la página de inicio, con o sin sesión: **🤖 Contra la compu** (`taberna.html?practica=1`, sin cuenta) y **⚔️ Contra un amigo** (`taberna.html?duelo=nuevo`, los dos con su cuenta). Sin partida, personaje ni GM.

- Cada cuenta tiene **una sala**: una «partida» escondida, `campanas/duelo-<uid>`, con la misma mesa de siempre en `momentos`. Por eso **no hicieron falta reglas de Firebase nuevas**. Las listas de partidas (`index.html`,
  `comun/menu-sitio.js`) saltean lo que empieza con `duelo-`.
- El que invita pone su nombre, queda sentado y manda el enlace (`?duelo=<uid>`) por WhatsApp o copiándolo. El invitado entra con su cuenta (`index.html?duelo=…` lo devuelve solo al duelo), pone su nombre y se sienta solo.
- Siempre amistoso; duelo o por equipos. Un tercero con el enlace mira. Volver a tocar «Contra un amigo» con una mesa abierta pregunta si se vuelve a esa o se empieza de cero.
- Código: `DUELO`, `dueloEntrar`, `dueloLlega`, `dueloAbrir`, `dueloInvita` en `taberna/taberna.js`.
- **El mapa que viene marcado** (dueño, 2026-12-28): uno al azar cada vez que se abre el menú de una mesa nueva, sin repetir el de la vez anterior en ese aparato (`mapaNuevo`), y, al terminar una partida, uno distinto del que se jugó (`mapaAlAzar`). Se puede cambiar, como siempre.
- **El veneno se ve** (dueño, 2026-12-29): una viborita verde le da vueltas al envenenado, ondulando, mientras le dura (`viborita`, `g.ven`), como la calavera de la Maldición. El **Amuleto** también (dueño, 2026-12-30; `amuleto`, `g.amu`): el ojito azul gira del lado opuesto a la calavera, hasta que para el golpe o se lo rompen.

## 🎲 Elegir al azar (2026-12-30)
Idea de un amigo del dueño, al poner cada héroe: «🎲 Elegir uno al azar» elige el héroe mirando lo que ya hay en el tablero (`eligeRol`, la misma cabeza que la compu) y le carga un consumible: más seguido los que le rinden (`RINDE`), pero puede salir cualquiera, para probarlos (`heroeAlAzar`, `itemAlAzar`). Se puede volver a tocar, cambiar el consumible, y el lugar lo elige el jugador. En la lista de consumibles también hay un 🎲. Los equipos prearmados quedaron afuera: el azar por héroe contesta a lo que pone el rival.

## 🎓 Aprender a jugar (2026-12-30)
Decidido con el dueño: **una pelea corta, no una explicación**. Un cartelito de una frase dice qué hacer y brilla lo que hay que tocar; tocar otra cosa no hace nada; se puede saltear siempre.
- **Primero, la cámara** (pedido suyo): girar, acercar, mover, ángulo y alejar, cada uno haciéndolo (con los dedos o con el mouse, según el aparato). «Siguiente» pasa el que no sale.
- **Los seis turnos**: moverse y pegar · atacar de lejos · curar · la cajita · la habilidad y su espera · el fuego, y el último rival se voltea sin ayuda. Warrior, Mago y Support contra Shooter, Tanque y Asalto, en el bosque, siempre igual.
- **Afuera a propósito**: elegir los héroes, el Summoner, los estados.
- El rival juega lo escrito (`RIVAL`) y, al final, un Tanque sencillo que le pega al que más vida tiene. Las reglas son las de verdad: **si cambian los números de esos seis héroes, la prueba de `comun/pruebas.html` avisa si la cuenta deja de cerrar**.
- **🧰 Las herramientas, la segunda parte** (dueño, 2026-12-30: «seguir explorando herramientas»; `tutorial=2`): se ofrece al terminar la pelea, junto con jugar contra la compu o contra un amigo, y tiene su enlace en el menú de la práctica. Primero los botones, tocándolos: 🎒 · ⏳ · 🎭 · ❓ (y preguntar lo que uno quiera) · tocar a un rival · las tarjetas de su equipo · ⤢ (ver todo; al lado de la 🎒 desde el 2026-12-30, además de adentro de 🎥) · 🎥 · las teclas (en el teléfono, el dedo apretado) · 📜 y ?. Después, una ronda con lo que la pelea no enseña: el consumible no gasta la acción ni el movimiento, y el orden es libre · el veneno y cómo se saca · el Summoner invoca · los bichos juegan al final de la ronda. Termina ahí, sin tener que ganar. `HERR` (los botones), `X.parte(2)` (la ronda).
- **🪤 Los trucos, la tercera parte** (dueño, 2026-12-30: «las que quedaron afuera, en un tercer episodio, y que la gente ingrese si quiere»; `tutorial=3`): se ofrece al terminar las herramientas y en el menú de la práctica. Primero, poner un héroe con la pantalla de verdad (uno y uno, los tres bichos, el consumible y las ⭐, la zona dorada, el 🎲). Después, una ronda de dos contra dos: la Botella y cómo se gira · la Wallnut, que provoca · el cepo, que hace perder el turno · el sapo, que trae al Tanque al fuego. `poner` (la pantalla), `X.escenaPoner` y `X.parte(3)` (los datos). `&elegir=0` saltea la primera mitad.
- Datos: `comun/ajedrez-tutorial.js`. Pantalla: `taberna/ajedrez-tutorial.js`. También anda en la taberna: `taberna.html?practica=1&tutorial=1`.

## Su propio sitio, sin registro (2026-12-30)
Ver [`ajedrez/CLAUDE.md`](../ajedrez/CLAUDE.md): portada, salas por enlace con cuenta anónima, Firebase aparte. El juego es este mismo.
