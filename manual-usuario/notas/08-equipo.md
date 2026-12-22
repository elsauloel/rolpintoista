+++
capitulo: Equipo y economía
icono: 🛡️
resumen: Qué llevás puesto y en la mochila, cuánto pesa, cuánto cuesta y cómo se consigue.
+++

+++
titulo: Equipo y ranuras
alias: [Ranuras, Slots, Equipar, Equipado, Equipo]
tags: [equipo, reglas-base]
estado: borrador
+++
Tu equipo se reparte en **ranuras** (slots). Lo que está *equipado* suma sus bonos a tus stats; lo que está en la **mochila** no.

| Ranura | Cuántos ítems | Notas |
|---|---|---|
| **Manos** (armas y escudos) | 2 manos en total | Un arma de [[Armas\|una mano]] usa 1; de dos manos usa las 2. Igual con [[Escudos]]. |
| **Torso** (armadura) | 1 blanda **+** 1 rígida | Ver [[Armaduras y piezas de defensa]] |
| **Cabeza** | 1 | |
| **Manos** (guantes) | 1 | |
| **Piernas** | 1 | |
| **Pies** | 1 | |
| **[[Anillos]]** | 2 (uno por mano) | |
| **[[Cinturón y consumibles\|Cinturón]]** | 5 por defecto | Para consumibles a mano |
| **Otros** | libre | Categoría comodín |

## Equipar y desequipar
- Desde el botón **🛡 Equipo** de la ficha (o el 🛡 de tu token en el mapa): ves lo equipado por ranura y la mochila, con *Sacar / Equipar / Cambiar*, **Ver** y **Editar**.
- **En combate cuesta [[Costos en Nitros|1 No2]]** cada equipar/desequipar (2 si reemplazás uno por otro). En narrativo, nada.
- El [[Carga máxima|peso equipado]] se ve arriba del panel.

> [!question] Detalles abiertos
> - ¿Los anillos tienen restricción de mano, o da igual cuál va en cuál?
> - ¿"Otros" tiene límite de cantidad?

+++
titulo: Armas
alias: [Arma, Arma de una mano, Arma de dos manos, Armas de rango]
tags: [equipo, combate]
estado: borrador
+++
Un arma se define por su **[[Daño y Tipo de arma|Tipo y peso]]** (cuánto y cómo pega), su **empuñadura** (una mano o dos) y si es **de rango** o cuerpo a cuerpo ([[Ataques a distancia]]).

- **Una mano** (`arma_1m`): dejás la otra mano libre para un [[Escudos|escudo]] o una segunda arma.
- **Dos manos** (`arma_2m`): ocupa las dos manos. Suelen ser más pesadas o de rango largo (arcos, ballestas, espadones).
- **Bonos:** muchas dan modificadores (Crítico frecuente +1, Parry +2, Rango +3).
- **[[Efectos al golpear]]:** Envenenar, Rompe armadura, Aturdir…
- Cada arma paga **su propio primer ataque barato** por turno ([[Costos en Nitros]]).

> [!example] Cuatro armas del catálogo
> **Daga** (Común, Tipo 4) · **Espada larga** (Buena calidad, Tipo 6) · **Hacha de batalla a dos manos** (Raro, Tipo 10, peso 3) · **Arco del cazador de eclipses** (Legendario, a distancia, +2 crítico, sangrado).

+++
titulo: Escudos
alias: [Escudo, Escudo de una mano, Escudo de dos manos, Pavés]
tags: [equipo, combate]
estado: borrador
+++
Los escudos dan **[[Defensa]]** y **[[Resistencia a crítico]]**, a veces **[[Bloqueo]]** o **[[Parry]]**. Los hay de **una mano** (podés combinarlos con un arma) y de **dos manos** (más grandes: con uno equipado no llevás arma).

**Atado al antebrazo** (desde el 2026-11-03): algunos escudos de una mano van sujetos al brazo y **no ocupan la mano**, así que se pueden llevar **con dos armas** o **con un arma a dos manos**. Atajan igual que cualquier escudo (Parry, Bloqueo, Golpe de escudo). Son de Buena calidad para arriba: *Brazal de cuero tachonado*, *Rodela de brazo del gladiador* y *Escudo de brazo del capitán*.

**Los creeps humanoides también tienen dos manos** (desde el 2026-11-03): en GM Tools, al equiparle un arma a un creep que ya tiene una, pregunta si va **en la otra mano** (lleva las dos; la primera sigue siendo la principal) o si **reemplaza** la que tiene. Si no le alcanzan las manos, guarda lo que haga falta (si hay varias cosas en la mano, pregunta cuál). Vale igual para escudos, varitas y talismanes.

> [!example] Del catálogo
> *Tapa de tacho de basura* (Común, Def 3) · *Broquel de acero* (Raro, Parry +3) · *Muralla de acero* (Raro, dos manos, Def 12, Bloqueo +3, Movimiento −1) · *Baluarte del Último Bastión* (Legendario, dos manos, inmune a rotura de armadura).

## Cómo se usa un escudo (regla cerrada por el dueño, 2026-09-26)
Un escudo hace **dos cosas**:
1. **Protege por lo que trae puesto:** da **[[Defensa]]** y, a veces, **[[Resistencia a crítico]]** de algún Tipo (dentro de sus características base, como cualquier pieza).
2. **Sirve para parar**, **casi igual que parar con un arma** ([[Defenderse de un ataque]]):
   - Tirás **Parry contra el PdG del atacante** (una sola tirada enfrentada, de golpe).
   - **Cuesta tantos Nitros como el Peso del escudo.**
   - Si el **Parry sale bien**, se tira el **Bloqueo**: **Peso del escudo + tu Fuerza** contra **Peso del arma del atacante + su Fuerza** (cada lado convierte esa suma en dado). Si **ganás el Bloqueo, el golpe queda anulado**.
   - El atacante hace su parte con el botón **🎲 Fuerza del golpe** (Fuerza + peso de su arma), en la ficha y en las tarjetas de los creeps.

> [!question] Lo que sigue abierto
> - Si ganás el Parry pero **perdés el Bloqueo**: **pasa la mitad del daño** (redondeada para arriba) y el escudo (o arma) con el que bloqueaste **pierde 1 punto de durabilidad**. El Parry siempre cuesta **1 Nitro**.
> - Se descarta por ahora la idea de **darles HP a los escudos** (no forma parte de esta regla).

+++
titulo: Armaduras y piezas de defensa
alias: [Armadura, Armadura blanda, Armadura rígida, Casco, Guantes, Piernas, Botas, Pieza de defensa]
tags: [equipo]
estado: borrador
+++
Las piezas de defensa dan [[Defensa]] y [[Resistencia a crítico]] (y a veces bonos como Evasión o HP máximo). Se equipan en su ranura ([[Equipo y ranuras]]).

## Torso: blanda y rígida
Solo el torso distingue **blanda** (flexible: gambesones, cueros) y **rígida** (dura: placas, corazas). **Podés llevar una de cada una a la vez.** Las armaduras pesadas dan más Defensa pero suelen bajar tu Evasión o tu Movimiento y sumar [[Carga máxima|peso]].

## Cabeza, manos, piernas, pies
Categoría **plana**: un solo ítem por ranura, sin distinción de material.

## Qué esperar según la rareza
La [[Rareza]] sube la Defensa y las resistencias, pero **las resistencias a críticos altos son escasas** a propósito: ver [[Resistencia a crítico]].

> [!warning] Los estados las afectan
> [[Armadura rota]] (−1 Def por acumulación) las castiga.

+++
titulo: Anillos
alias: [Anillo, Anillos mágicos]
tags: [equipo]
estado: borrador
+++
Los **anillos** ocupan dos ranuras (**uno por mano**) y dan **un bono chico y específico**: Evasión +1, Rango +1, HP máximo +10, Iniciativa +1… Los hay de cada [[Rareza]]: a mayor rareza, más bono (y a veces varios).

Algunos no dan números sino un **efecto de estado** ("Anillo de Sangre limpia": inmunidad a veneno). Ver [[Invulnerable]].

+++
titulo: Cinturón y consumibles
alias: [Cinturón, Consumibles, Consumible, Pociones, Pergaminos, Cinto]
tags: [equipo, recursos]
estado: borrador
+++
Los **consumibles** (pociones, pergaminos, vendas, bombas…) se gastan al usarlos. Pueden **curar HP**, **aplicarte un estado** o dar un efecto especial.

## Cinturón vs mochila
| Dónde está | Costo de usarlo |
|---|---|
| En el **cinturón** | **1** [[Nitros (No2)\|Nitro]] |
| En la **mochila** | **2** Nitros (el doble) |

- Personajes y creeps arrancan con un **cinturón de 5 ranuras** (las invocaciones no llevan cinturón); un cinturón equipado lo amplía.
- **Portapergaminos**: una ranura aparte, que no ocupa lugar del cinturón, donde entran N pergaminos (2 en el Común).
- **1 ranura = 1 unidad**: 5 pociones ocupan las 5 ranuras. Con el cinturón lleno **no entra nada más**: lo que no entra se queda en la mochila.
- Cada consumible viene en **unidades**; algunos tienen varias cargas.

> [!example] Efecto de un pergamino
> *Pergamino de Buena Fortuna*: al usarlo se activa el estado [[Afortunado]] durante todo el combate. *Ankh de Reencarnación*: se activa solo si está **en el cinturón** cuando llegás a HP 0 ([[Muerte]]); también podés consumirlo para revivir a un aliado caído a 5 casillas o menos.

Ver también: [[Estados alterados]].

+++
titulo: Mochila
alias: [Inventario, Mochila (inventario)]
tags: [equipo]
estado: borrador
+++
La **mochila** es tu inventario general (20 ranuras por defecto). Lo que está adentro **no suma bonos**, y mientras entre en sus ranuras **no pesa**: cada ranura **de más** pesa 1 para tu [[Carga máxima]] (se puede pasar igual: el juego avisa y deja seguir). Sacar un consumible de ahí cuesta el doble en Nitros: [[Cinturón y consumibles]]. Cada ítem ocupa **al menos una ranura**; una pila de algo apilable (pociones, trofeos iguales) ocupa una sola.

+++
titulo: Pasarle cosas a otro personaje
alias: [Dar, Ofrecer, Pasar, Intercambio, Regalar]
tags: [equipo, economía]
estado: borrador
+++
**Fuera de combate** le podés pasar a cualquier personaje del grupo un ítem, parte de una pila (2 de tus 5 pociones), [[DDE]] o [[Despojos]]. Los jugadores deciden cuándo sí y cuándo no.

1. En la mochila o el cinturón, el botón **🤝 Dar** del ítem (también en la ventana 🛡 Equipo del mapa). Para oro o despojos: **🤝 Pasar**, en la cabecera de la Mochila.
2. Elegís a quién. **Hasta que acepte, el ítem queda reservado en tu mochila**: sigue ocupando su lugar y no se puede usar, equipar ni vender (el botón dice «🤝 Ofrecido a …»; tocándolo podés cancelar). El oro y los despojos se apartan al ofrecerlos.
3. A quien lo recibe le aparece **«Fulano te ofrece X — Aceptar / Rechazar»** (en la ficha o en el mapa). Si acepta, va a su mochila (si no le entra, le avisa que haga lugar) y queda una línea en la Mesa. Si rechaza, vuelve a vos.

**En combate** solo se le pasa un ítem a un **aliado al lado** (el mapa ofrece solo a los que están a un casillero), y cuesta [[Nitros (No2)|Nitros]]:

| De dónde sale | Costo |
|---|---|
| Del **cinturón** | **1** No2 (**0** con *Pasamanos*) |
| De la **mochila** | **2** No2 |

Lo que llega va al **cinturón** de quien lo recibe si es un consumible y le entra. Si no lo acepta, el ítem vuelve pero los No2 no. Oro y despojos, solo fuera de combate.

**Alforja compartida** (algunas mochilas): en combate, un aliado al lado puede **sacar él mismo** un consumible de tu mochila por **1** No2 (🤝 Pasar → «Sacar de la alforja de un aliado»). Se lo entrega tu pantalla sola, sin que tengas que hacer nada.

+++
titulo: Baúl común
alias: [Baúl, Baúl del grupo, Inventario compartido]
tags: [equipo, economía]
estado: borrador
+++
El **baúl común** es del grupo entero, como el cajero de los centros Pokémon de los juegos viejos: **se abre solo desde una tienda abierta** (📦 Baúl común, en la cabecera de la [[Tiendas|tienda]]) y **nunca en combate**.

- Guardás ítems, [[DDE]] y [[Despojos]] de tu mochila; **cualquiera del grupo los saca** a la suya.
- Tiene lugar para **10 ranuras por integrante del grupo** (cada personaje de la partida). El oro y los despojos no ocupan lugar.
- **Cada movimiento queda anotado**: el registro del baúl dice quién guardó y quién sacó cada cosa, y además sale en la Mesa. Así nadie se hace el vivo sin que nadie más se entere.
- Más adelante, jugando (una quest, un hallazgo…), puede aparecer un **baúl móvil** que sigue al grupo por el bosque o las cuevas, y hasta uno que lo acompaña en los combates.

+++
titulo: Carga máxima
alias: [Crg.Max, Peso, Peso equipado, Sobrepeso, Sobrecarga]
tags: [equipo, stats]
estado: borrador
+++
Tu **[[Fuerza]]** define tu **Carga máxima** (Crg.Max): cuánto podés cargar sin castigo (por defecto, igual a tu Fuerza).

- Cuenta **lo equipado** (cada ítem puesto tiene un **peso**; se suman todos) **más 1 por cada ranura de más de la [[Mochila]]**. Lo que entra en la mochila no pesa.
- Si te pasás, tenés **Sobrepeso**: por cada punto de más, **−1 a la [[Evasión]]** (o pagás 1 No2 para evitarlo en esa tirada) y **−1 a la Iniciativa**; además el **[[Parry]]**, «Poner escudo» y el **dodge roll** cuestan **+1 No2**. Detalle en [[SP]] → «El sobrepeso lo baja». *(Antes: perdías 1 de SP máximo por punto.)*
- Cuando te queda sobrepeso o te sube, sale el cartel **«⚖ Tenés sobrepeso»** con lo que implica y la cuenta (y «⚖ Ya no tenés sobrepeso» cuando se va).

> [!example] Sobrecargado
> Crg.Max 8, llevás 7 de peso puesto y la mochila tiene 24 de 20 ranuras → 7 + 4 = 11 → te pasás por 3: Evasión −3 (o pagás 1 No2), Iniciativa −3 y cada Parry te cuesta 2 No2.

> [!question] Fórmula y efectos
> - ¿La fórmula FUE → Crg.Max queda así (igual a la Fuerza)?
> - ¿El sobrepeso afecta el movimiento?

+++
titulo: Rareza
alias: [Tier, Tiers, Común, Buena Calidad, Raro, Excepcional, Legendario, Calidad]
tags: [equipo, catálogo]
estado: borrador
+++
Cada ítem del [[Catálogo de ítems]] tiene una **rareza** (tier). Hay cinco:

| Rareza | Qué esperar |
|---|---|
| **Común** | Lo de todos los días. Barato y fácil de conseguir. Números bajos. |
| **Buena Calidad** | Mejor hecho. Un escalón sobre lo común. |
| **Raro** | Ya se nota en la mesa. Puede traer un bono particular. |
| **Excepcional** | Ítems especiales, con efectos fuertes. Precio alto. |
| **Legendario** | Piezas únicas de historia propia. Pueden romper reglas menores. |

## Rango de precios (en [[DDE]])
Como orientación, los precios del catálogo van de **decenas** en lo Común a **más de mil** en lo Legendario. Un ítem Común típico cuesta 30–90; Excepcional, cientos; Legendario, 1000–2000.

> [!tip] Inicio de partida
> En las tiendas de **Inicio de partida** el GM limita la rareza a **Raro como tope**: nadie arranca con algo Excepcional.

> [!question] Qué puede esperar encontrar el jugador
> Falta el texto de "qué implica cada rareza" para el jugador (dónde se consigue, con qué frecuencia). Hoy es una guía de diseño.

+++
titulo: Catálogo de ítems
alias: [Catálogo, Ítems, Items]
tags: [equipo, catálogo, herramientas]
estado: borrador
+++
El **catálogo** es la lista compartida de ítems del juego: **más de 600** armas, escudos, armaduras, anillos, cinturones y consumibles, organizados por [[Rareza]] y categoría. Está en la ficha ("comprar del catálogo"), en el [[Generador de tiendas]] y en el editor de catálogo.

> [!info] Son sugerencias
> Cada ítem del catálogo es **una invitación, no una regla**: podés usarlo tal cual, modificarlo o inventar tus propios ([[Crear tus propios ítems]]). Ver [[La esencia del Rol Pintoísta]].

## Cómo está organizado
- **Categorías:** armas (1 y 2 manos), escudos, armaduras blandas y rígidas, cabeza, manos, piernas, pies, cinturones, anillos y consumibles.
- **Cada ítem** tiene nombre, rareza, precio, peso, bonos, un **detalle** (qué hace, para el jugador) y una **descripción** (cómo es, con humor).
- El catálogo **no lleva imágenes** por ahora.

## Cómo llega un ítem nuevo
Cualquiera puede **proponer** un ítem que creó en la mesa (📦 *Agregar al catálogo*); el dueño del proyecto lo revisa. → [[Biblioteca de la comunidad]]

+++
titulo: Crear tus propios ítems
alias: [Ítem custom, Item custom, Crear ítem, Asistente de ítems, Ítems propios]
tags: [equipo, herramientas]
estado: borrador
+++
Podés inventar tus propios ítems: es una de las libertades centrales del [[La esencia del Rol Pintoísta|espíritu sandbox]]. Un **asistente paso a paso** (el mismo en la ficha, en GM Tools, en el generador de tiendas y en el editor del catálogo) te guía:

1. **Qué es:** categoría, nombre y descripción con tus palabras.
2. **Lo práctico** (según la categoría):
   - **Armas:** [[Daño y Tipo de arma|Tipo, peso y daño]], empuñadura (una o dos manos; rango o alcance), bonos y [[Efectos al golpear|efectos al golpear]].
   - **Defensa:** [[Defensa]] y [[Resistencia a crítico|resistencias a crítico]].
   - **Otros:** bonos a stats.
3. **Estado al equipar:** un estado que se activa solo al ponértelo.
4. **Precio y lugar** (mochila, cinturón, equipado). Resumen y listo.

Los **consumibles** usan un formulario aparte (cargas, curación, estado que aplican).

> [!tip] Consejo de diseño
> Para que se sienta parte del mundo, ponele un efecto **absurdo pero coherente** ([[Filosofía del mundo]]): una gorra de policía que da +1 a intimidar solo si estás de espaldas.

Para publicarlo en el catálogo compartido: 📦 **Agregar al catálogo** ([[Catálogo de ítems]]).

+++
titulo: DDE
alias: [Moneda, Dinero, Economía, Plata, Precio]
tags: [economía]
estado: pendiente
+++
**DDE** es la **moneda** del juego y la unidad de precio de todos los ítems del [[Catálogo de ítems]]. Tu saldo está en el botón **💰 DDE y despojos** del dock de la ficha.

Los precios van de decenas (lo Común) a miles (lo Legendario): ver [[Rareza]].

> [!question] Cómo se gana y gasta en mesa
> Este es el lado *jugador* de la economía: cuánto DDE recibís por misión, qué se vende y a qué precio, si hay descuentos. La fórmula de precios interna es material de diseño y no necesariamente va en el manual.

+++
titulo: Tiendas
alias: [Vendedor, Tienda, Comprar, Vender, Botín]
tags: [economía, herramientas]
estado: borrador
+++
Los ítems se compran y se venden en **tiendas** que arma y maneja el GM con el [[Generador de tiendas]]:

1. El GM arma la tienda (aleatoria o curada a mano) y la **publica**.
2. **El GM decide cuándo está abierta.** Con un interruptor la abre o la cierra. Mientras está **cerrada**, la última tienda publicada igual se puede **mirar** (el catálogo con sus precios, Ver y Comparar), pero **no se compra, ni se vende, ni se repara** hasta que el GM la abra: adentro lo dice un cartel 🔒. Si el GM nunca publicó una tienda, el botón **🏪 Vendedor** aparece desactivado.
3. Con la tienda abierta, entrás con **🏪 Vendedor** y ves su stock en vivo. Comprás y el ítem va a tu mochila, con el DDE descontado. Si el GM la cierra mientras estás adentro, te quedás mirando y el carrito se vacía; cuando la abre, te avisa.
4. **Vender solo se puede en una tienda.** Dentro del Vendedor, el botón **💰 Vender** abre tu mochila: elegís qué ítems vender (y cuántas unidades) y ves cuánto vas a cobrar. También ahí vendés tus [[Despojos]].
5. **Cualquier tienda, de cualquier tamaño y tipo, compra de todo:** los ítems de los jugadores y los despojos.

## Cuánto pagan
- **Valor de venta de un ítem:** si el ítem no tiene uno propio, es **la mitad de su precio de compra**.
- Cada tienda tiene dos **ajustes de precios**: uno **al comprar** (lo que pagás) y otro **al vender** (lo que cobrás, ítems y despojos incluidos). Un vendedor avaro puede cobrar caro y pagar poco.
- Lo que tenés **equipado no se vende**: sacalo antes.

Además hay **tiendas guardadas** (una por lugar) para volver a ellas.

Desde cualquier tienda abierta se llega también al [[Baúl común]] (**📦 Baúl común**, en la cabecera de la tienda).

+++
titulo: Despojos
alias: [Despojo, Loot, Botín, Despojar]
tags: [economía, combate]
estado: borrador
+++
Los **despojos** son lo que dejan los enemigos y nadie se llevó. Se anotan en el dock de la ficha (**💰 DDE y despojos**).

- **Qué son:** una moneda intermedia. Cuando termina un combate, los ítems que soltaron los enemigos quedan en una lista; los jugadores toman los que quieran, y lo que sobra, cuando el GM aprieta **Despojar**, se convierte en despojos y se reparte entre los jugadores.
- **Cuánto valen:** **1 despojo se vende por 1 DDE** en cualquier tienda ([[Tiendas]]). Un ítem despojado da despojos por la **mitad de su valor de venta** (un cuarto de su precio de compra, si no tiene uno propio).
- **Convertir un ítem en despojos:** en cualquier momento, desde la mochila (botón **♻** del ítem, o **🤝 Pasar · ♻** en la ventana de Equipo del mapa). Da lo mismo que daría ese ítem en el botín: **un cuarto de su precio de compra** (para arriba), por cada unidad que conviertas. **En combate cuesta 1** [[Nitros (No2)|Nitro]]. Queda una línea en la Mesa. No se puede deshacer.
- **Tipos:** además del despojo común, la ficha tiene contadores de despojos **mágicos** y **especiales** que se anotan a mano por ahora.

> [!question] A futuro
> Se piensa un sistema de crafteo donde los despojos sirvan para fabricar cosas. Todavía no está diseñado.

+++
titulo: Experiencia y despojos
alias: [Experiencia, XP, Exp, Final del combate, Recompensas, Oro de los creeps]
tags: [economía, combate]
estado: borrador
+++
Al **finalizar un combate**, el GM ve un reporte con la experiencia, el oro y los ítems que soltaron los enemigos derrotados, los ajusta si hace falta y lo **publica**.

## Experiencia
- **Cada creep derrotado da XP** según su nivel. El total del combate se divide **entre la cantidad de jugadores**, como si todos estuvieran vivos (redondeando hacia arriba).
- Un jugador **inconsciente** ([[Muerte|inconsciente y muerte]]) recibe **solo el 25%** de lo que le tocaba, redondeado hacia abajo. Uno **muerto**, nada.
- El GM puede **sumar o restar** experiencia por circunstancias especiales de la pelea, y **dejar a un jugador afuera** (por ejemplo, si no estuvo en el combate).
- La experiencia se carga **sola** en la ficha. Si sube de nivel, le aparece un aviso de felicitación.

## Oro (DDE)
Cada creep humano o humanoide carga un poco de oro, con una pequeña variación al azar (±20%). Al publicar, el total se reparte entre los jugadores y se suma solo a su ficha. Una línea **verde** en la [[La Mesa|Mesa]] cuenta cuánto recibió cada uno.

## Ítems y despojos
Los ítems que soltaron los enemigos quedan en una lista: cada jugador toma con **"Sumar a la mochila"** los que quiera. Cuando el GM aprieta **Despojar**, todo lo que quedó se convierte en [[Despojos]] y se reparte.

> [!info] En construcción
> La publicación de la XP y el oro ya funciona. Falta la lista del botín para los jugadores (con "Sumar a la mochila") y el botón Despojar: se están armando.

