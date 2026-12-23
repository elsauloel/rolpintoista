+++
capitulo: Combate
icono: ⚔️
resumen: Cómo se pelea: turnos, ataque y defensa, daño, críticos, muerte, sigilo, trampas e invocaciones.
+++

+++
titulo: Estructura de un combate
alias: [Combate, Turno, Ronda, Turnos, Estructura del turno, Orden de turnos]
tags: [combate, reglas-base]
estado: borrador
+++
Un combate se juega en **rondas**. Dentro de cada ronda, todos actúan de a uno, en un orden fijo.

## Cómo arranca
1. El GM pasa el mapa a [[Modo narrativo y modo combate|modo combate]].
2. **Todos tiran [[Iniciativa]]** (un stat de [[Agilidad]]). El resultado define el **orden**, que se intercala libremente entre aliados y enemigos: es personaje por personaje, no por bando.
3. Ese orden aparece como una lista flotante en el mapa (**Orden de turnos**, arriba a la izquierda), y el GM avanza con **▶ Siguiente**.
4. Para ocasiones especiales, el GM puede darle el turno a cualquiera: **clic derecho sobre su nombre** en el Orden de turnos. Pregunta cómo:
   - **▶ Turno normal**: cuenta como su turno de la ronda. Termina el turno del que estaba jugando, el elegido recarga y bajan sus cooldowns y estados, y el orden sigue desde él (los que estaban en el medio se saltean esta ronda).
   - **⚡ Turno libre**: juega ahora sin que pase el turno (no recarga ni baja nada). Mientras dura, aparece arriba de la lista con ⚡, y el botón del GM dice **↩ Volver a…**: al tocarlo, el turno vuelve a quien lo tenía, también sin recargar ni bajar nada.

## La ronda
1. Cada uno actúa **en su turno**, en orden.
2. Cuando actuó el último, viene el [[Mantenimiento]] (se recargan los [[Nitros (No2)|Nitros]], corren los estados, etc.).
3. Empieza una **ronda nueva** desde el primero.

## Tu turno
**Al empezar tu turno** te aparece un cartel, **▶ Empieza tu turno**, con lo que pasa: cuántos turnos les quedan a tus estados, lo que regenerás de vida y de SP (y lo que te saca un veneno o un sangrado) y con cuántos No2 arrancás. Tocás **✔ Aplicar** y ahí se aplica todo; el cartel lo confirma («✔ Ya se aplicó»). Si no estás, el GM lo aplica por vos, y si el turno pasa sin que nadie lo toque, se aplica solo antes de terminarlo.

En tu turno gastás tus **Nitros** en lo que quieras: moverte, [[Atacar|atacar]], usar [[Habilidades|habilidades]] o ítems. No hay "fase de movimiento" separada: es todo del mismo bolsillo. Ver [[Costos en Nitros]].

> [!tip] Tu turno, en tres preguntas
> ¿Cuántos Nitros tengo? ¿Qué quiero lograr este turno? ¿Cómo lo pago?

> [!info] Turnos de los enemigos
> El GM maneja a los [[Creeps]] con las mismas reglas de recursos que vos. Puede **ocultar** filas del orden de turnos (por ejemplo, un enemigo sorpresa): ver [[Ocultar y revelar]].

> [!question] Detalles de la iniciativa
> - ¿Se **vuelve a tirar** la Iniciativa en cada ronda o el orden queda fijo todo el combate? (Hoy el valor de cada fila se puede editar a mano en cualquier momento.)
> - ¿Cómo se resuelve un **empate**? (Hoy: queda el orden en que ya estaban.)

+++
titulo: Iniciativa
alias: [Ini, Orden de iniciativa]
tags: [combate, stats]
estado: borrador
+++
La **Iniciativa** es un stat derivado de [[Agilidad]]. **Se tira al iniciar el combate** y define **el orden** en que actúa cada uno en las rondas ([[Estructura de un combate]]). El de mayor resultado actúa primero.

- Se tira con el dado que le toca a tu stat: [[Cómo se tira un stat]].
- Aparece en la lista **Orden de turnos** del mapa. Podés corregir tu propio valor si algo lo cambia a mitad de combate; el GM puede editar cualquier fila.
- Algunos ítems dan Iniciativa (+1, +2…), y otros la restan.

> [!warning] Ojo: es "Ini", no "Nitros"
> La Iniciativa decide **cuándo** actuás. Los Nitros deciden **cuánto** podés hacer cuando te toca.

+++
titulo: Modo narrativo y modo combate
alias: [Modo combate, Modo narrativo, Narrativo, Switch de modo]
tags: [combate, mapa]
estado: confirmado
+++
El [[El mapa|mapa]] tiene dos modos, que el **GM** cambia con un switch arriba a la derecha y que **ven todos**:

| Modo | Color | Qué cambia |
|---|---|---|
| **Narrativo** | 🟢 verde | Explorás y hablás. **Moverte, equiparte y girar no cuestan Nitros.** Las [[Inteligencia y talentos\|habilidades sociales]] van arriba en tu [[La Botonera\|Botonera]]. |
| **Combate** | 🔴 rojo | Todo cuesta [[Nitros (No2)]]. Aparece el **Orden de turnos**. Las habilidades sociales pasan al final de la Botonera. |

> [!tip] Cuándo cambiar
> El GM cambia a combate cuando empieza la pelea y vuelve a narrativo cuando termina, para no andar contando Nitros mientras se explora o se charla.

+++
titulo: Atacar
alias: [Ataque, Ataque cuerpo a cuerpo, PdG, Probabilidad de golpe, Golpear]
tags: [combate, reglas-base]
estado: borrador
+++
Así se resuelve un ataque cuerpo a cuerpo estándar:

1. **El atacante** paga los [[Nitros (No2)|Nitros]] del ataque ([[Costos en Nitros]]) y tira **PdG** (Probabilidad de Golpe, de [[Destreza]]).
2. **El defensor elige** cómo defenderse: [[Evasión]] o [[Parry]] ([[Defenderse de un ataque]]).
3. Es una [[Tirada enfrentada]]: si el atacante gana, **conecta**.
4. El atacante tira el **daño**: los dados de su arma ([[Daño y Tipo de arma]]) **+ su stat Daño** ([[Fuerza]]).
5. Al resultado se le **resta la [[Defensa]]** del objetivo. La diferencia se descuenta de su [[HP]]. Si el que recibe el golpe es un **personaje** (o una invocación), el cuadro del duelo se frena antes: dice cuánto pasó («6 de daño, menos tu Defensa») y el jugador toca **💔 Aplicar el daño**; ahí se descuenta solo y se ve cómo queda la vida. Si el jugador no está, el GM lo aplica por él. Lo mismo al caer en una trampa.
6. Si el golpe fue [[Golpe crítico|crítico]] (la diferencia PdG − Evasión llega al Tipo del arma), se ignora la Defensa y **todo el daño se multiplica** según el d20 (doble, triple o cuádruple daño). **Si se alcanza el crítico, es crítico pase lo que pase con el d20:** un d20 bajo (menos de 7) solo significa que **no multiplica (×1)**, pero el golpe **igual ignora la Defensa** y va derecho a la vida.
7. Si el arma tiene [[Efectos al golpear]], aparecen resaltados en la Mesa (y se tiran, si tienen porcentaje).

> [!example] Con números
> Lía ataca con una espada (1d6) y tiene Daño 3. Tira el dado: sale 4 → 4 + 3 = **7**. El goblin tiene Defensa 2 → pierde **5 HP**.

## En la Botonera
El botón **Atacar** cobra los Nitros y tira PdG; **Daño** tira el daño del arma. Con dos armas, se **desdoblan** (uno por arma; cada una con su propio PdG si tiene modificador propio).

> [!question] Detalles abiertos
> - Si la Defensa es igual o mayor al daño, ¿no se pierde HP o hay un mínimo que siempre pasa (por ejemplo, 1)?
> - Con daño Tipo 10/12 (explosivo) o ataques a varios objetivos, ¿cambia algo de esta secuencia?

+++
titulo: Defenderse de un ataque
alias: [Defensa activa, Defensa cuerpo a cuerpo, Evasión o Parry]
tags: [combate, reglas-base]
estado: borrador
+++
Cuando te atacan cuerpo a cuerpo **elegís cómo defenderte**:

1. **[[Evasión]]:** esquivás por completo. Tirás Evasión contra el PdG del atacante.
2. **[[Parry]]:** desviás el golpe con tu arma. Tirás Parry contra el PdG del atacante.

Si elegiste Parry **y ganás**, se dispara una **segunda tirada** con tu [[Bloqueo]]. Si la ganás también, **el golpe queda anulado**.

> [!warning] "Defensa" son dos cosas
> - **Defensa** (el stat): lo que se resta del daño → [[Defensa]].
> - **Defensa activa** (esta nota): la elección Evasión / Parry.

> [!success] Cadena Parry → Bloqueo (cerrada 2026-09-26)
> Con arma **o con escudo**: el **Parry** se tira contra el **PdG** del atacante y **siempre cuesta 1 Nitro** (sin importar el Peso de lo que usás). Si ganás, el **Bloqueo** es un **enfrentamiento de sumas**: **tu Bloqueo (Fuerza) + Peso del arma o escudo** contra **la Fuerza del atacante + Peso de su arma** (cada uno convierte su suma en dado; el atacante usa 🎲 *Fuerza del golpe*). Si ganás el Bloqueo, el golpe queda anulado. Si perdés el Bloqueo, **pasa la mitad del daño** (redondeada para arriba) y el arma o escudo con el que bloqueaste **pierde 1 punto de durabilidad**.

> [!question] Otras dudas
> - ¿Elegir Evasión o Parry es libre en cada ataque, o Parry exige tener un arma equipada?
> - ¿Esto aplica también a ataques a distancia?

+++
titulo: Ataque, tipos de ataque
alias: [Botón Atacar, Tipos de ataque, Ataque normal, Menú de ataque]
tags: [combate, regla, nitros]
estado: borrador
+++
Regla del dueño (2026-09-26). **El botón Atacar no tira directo: te pregunta qué ataque es** (en la ficha, en la Botonera y en las tarjetas de creeps), para poder **automatizar el costo en [[Nitros (No2)|Nitros]] de cada uno**. Con más de un arma, primero elegís con cuál.
| Ataque | Costo en Nitros | ¿Suma al conteo de ataques? |
|---|---|---|
| **Ataque normal** | **el primero del turno con esa arma: la mitad de su Tipo** (redondeo del primer ataque); **el segundo y los siguientes: el Tipo completo** | **Sí** |
| **Ataque de oportunidad** | **siempre la mitad del Tipo** de tu arma | No |
| **[[Contraataque]]** (con la habilidad o la pasiva Devolver gentileza; solo cuerpo a cuerpo) | **siempre la mitad del Tipo** de tu arma | No |
Los tres tiran el **PdG** del arma. Los dos especiales no encarecen tus demás ataques del turno.

+++
titulo: Contraataque
alias: [Contraatacar, Contraataque tras Parry]
tags: [combate, regla, a-prueba]
estado: borrador
+++
**Contraatacar** es contestarle el golpe a quien te atacó, en el mismo momento. **Solo cuerpo a cuerpo** (dueño, 2026-11-27): el ataque que recibiste tiene que haber sido **cuerpo a cuerpo** y contestás con un **arma cuerpo a cuerpo** (no con un arco, una ballesta, un arma de fuego ni una varita; si tenés una cuerpo a cuerpo en la otra mano, contraatacás con esa; con las manos vacías, a puño). Contra un disparo o un hechizo no hay contraataque.
Hay dos formas:
- **La habilidad [[Contraataque]] (Warrior, Flash):** cuando ganás la [[Evasión]] o el [[Parry]], el duelo te pregunta **¿Contraatacás?**, si lo alcanzás con tu arma. Tras un Parry se pregunta **antes del [[Bloqueo]]**: con Sí no se tira el Bloqueo y el golpe queda parado del todo, sin daño; con No sigue el Bloqueo. Suma **+2 a la Probabilidad de Golpe** y cuesta 1 SP (2 en el turno de otro) más los Nitros de un primer ataque.
- **La pasiva Devolver gentileza:** si ganás el Parry **y** el Bloqueo, el duelo te pregunta si contraatacás. Sin bonus.
Sin la habilidad ni la pasiva, no hay contraataque.
- **En el duelo:** con **Sí** empieza un duelo nuevo, paso a paso como siempre, pero **al revés**: quien defendía ataca y quien atacaba defiende. Con **No**, sigue lo de siempre.
- **Costo en Nitros:** el contraataque **siempre cuesta lo mismo que un primer ataque** con esa arma (Tipo ÷ 2), **sin importar cuántos ataques hiciste en tu turno**, y **no suma al conteo de ataques del turno**.
- **Fuera del duelo:** desde el botón **Atacar** (ver [[Ataque, tipos de ataque]]) eligís **Contraataque** en el menú; el botón no puede saber si se dan las condiciones (eso pasa en la mesa), así que te deja seguir.
- **Con escudo:** el escudo solo sirve para parar; el golpe sale de **otra arma equipada** (la de la otra mano).
> [!question] Lo que se decide probando
> - ¿Cómo se relaciona con el [[Ataque de oportunidad]]?

+++
titulo: Evasión
alias: [Eva, Esquivar, Esquiva]
tags: [combate, stats]
estado: confirmado
+++
La **Evasión** es un stat de [[Agilidad]]. Cuando te atacan, podés **esquivar por completo**: tirás tu Evasión contra el PdG del atacante ([[Tirada enfrentada]]). Si ganás, **no te toca**.

- Se tira con el dado que le toca: Evasión 6 → 1d6.
- Tenerla alta te hace difícil de golpear, pero no te protege si te alcanzan: para eso está la [[Defensa]].
- Algunos estados la cambian (por ejemplo, el estado [[Pajaritos]] la reduce a la mitad).
- El estado [[Afortunado]] te deja tirarla dos veces y quedarte con la mejor.

Alternativa: [[Parry]].

+++
titulo: Parry
alias: [Parada, Parar, Parry con arma]
tags: [combate, stats]
estado: borrador
+++
El **Parry** (de [[Destreza]]) es la alternativa a la [[Evasión]]: en vez de esquivar, **desviás el golpe con tu arma o tu escudo**. Tirás Parry contra el PdG del atacante.

- **Cuesta [[Nitros (No2)|Nitros]] siempre:** tantos Nitros como el **Peso** del arma o escudo con el que parás (Peso 3 = 3 No2), sin importar cuántos ataques hiciste en tu turno.
- **También parás con escudo** (2026-09-22): misma mecánica y mismo costo que con un arma: 1 Nitro.
- Con **más de un arma o escudo** equipados, elegís con cuál parar (igual que al atacar con dos armas).
- Si ganás el Parry, pasás a una segunda tirada de [[Bloqueo]].
- **Sin nada equipado:** el Parry igual cuesta 1 Nitro.
- **Los creeps y las invocaciones** funcionan igual: su Parry cuesta 1 Nitro y su Bloqueo suma su Bloqueo + el Peso de su arma.
- **Contraataque**: con la habilidad Contraataque o la pasiva Devolver gentileza, un Parry ganado contra un golpe cuerpo a cuerpo permite contraatacar con un arma cuerpo a cuerpo: ver [[Contraataque]].
- Estados como [[Lisiado]] te bajan el Parry a la mitad.

+++
titulo: Bloqueo
alias: [Bloque, Bloquear, Bloqueo con arma]
tags: [combate, stats]
estado: borrador
+++
El **Bloqueo** (de [[Fuerza]]) es la **segunda tirada** de una defensa con [[Parry]]: si ganaste el Parry, tirás Bloqueo; si ganás también esa, **el golpe queda completamente anulado**.

> [!info] El concepto (regla del dueño, 2026-09-30)
> Cuando te vienen a atacar, el **Parry** (Destreza) es **interceptar el arma del enemigo** con tu propia arma o tu escudo. Si lo lográs, el **Bloqueo** es **aguantar la fuerza del golpe con tu propia fuerza**: tu Fuerza + el peso de tu arma o escudo, contra la Fuerza del atacante + el peso de su arma. Por eso **no hay Bloqueo sin Parry** (salvo que algún día se diseñe para un contexto especial).
>
> Si **ganás el Bloqueo**, el golpe queda anulado. Si **lo perdés**, pasa **la mitad del daño** (para arriba) y tu arma o escudo **pierde 1 punto de [[Durabilidad]]** (6 puntos por cada punto de Peso, mínimo 6; en 0 se rompe y no sirve para parar).
>
> En la Botonera el botón de Bloqueo **se ve siempre, apagado, con lo que tirarías** con cada arma o escudo: sirve para decidir antes de defenderte si te conviene el Parry o la [[Evasión]] (con un Bloqueo muy bajo quizás convenga esquivar). Recién se puede tirar después de un Parry, y con la misma arma o escudo.

- Se calcula sumando tu stat Bloqueo (de [[Fuerza]]) **más el peso del arma o escudo** con la que hiciste el Parry, y **esa suma es el dado que tirás** (Bloqueo 6 + Peso 4 = 10 → 1d10).
- Si tenés más de un arma o escudo, se usa **el mismo con el que hiciste el Parry** (no vuelve a preguntarte).
- **Parry y Bloqueo solo se pueden hacer con un arma o un escudo** (regla del dueño, 2026-09-30): sin nada equipado no hay opción. Vale igual para personajes, invocaciones y creeps.
- **Un arma natural** (garras, colmillos, puños…) **no da Parry ni Bloqueo**, por ahora: sería algo circunstancial y narrativo, se va a evaluar más adelante. Un creep o una invocación con arma natural y un escudo sí puede parar con el escudo.

> [!success] ¿Contra qué se tira? (cerrada 2026-09-26)
> Es un **enfrentamiento de sumas**: tu Bloqueo (Fuerza) + Peso del arma o escudo del Parry **contra** la Fuerza del atacante + Peso de su arma. El atacante tira con el botón 🎲 **Fuerza del golpe**.

+++
titulo: Defensa
alias: [Def, Defensa (stat), Armadura, Reducción de daño]
tags: [combate, stats]
estado: confirmado
+++
La **Defensa** (Def) es el stat que **reduce el daño físico** que recibís: al recibir un golpe se **resta tu Defensa del daño**, y la diferencia es lo que baja tu [[HP]].

> [!example] Con números
> Te pegan 7 y tenés Defensa 3 → recibís **4** de daño.

- **No sale de ningún atributo**: la dan objetos equipables (armaduras, cascos, escudos…), pero también habilidades y estados (por ejemplo, la *Piel resistente* del [[Tanque]]).
- **Los [[Golpe crítico|golpes críticos]] la ignoran por completo.**
- Se reduce con [[Armadura rota|Romper armadura]] (−1 por acumulación).
- Por eso no hace falta una tirada: es "solo un número".

> [!warning] No confundir con la defensa activa
> El stat **Defensa** resta daño. La *elección* de esquivar o parar es la [[Defenderse de un ataque|defensa activa]].

+++
titulo: Daño y Tipo de arma
alias: [Tipo, Tipo de arma, Tipo de dado, Tipo de daño, Peso, Dado de daño, Dmg, Daño]
tags: [combate, equipo, reglas-base]
estado: confirmado
+++
Cada arma tiene un **Tipo** y un **Peso**. Con esos dos números sabés cuánto pega.

- **Tipo** = las **caras del dado** que tira. Tipo 6 = d6. ("Tipo de dado" y "Tipo de daño" son **la misma cosa**.)
- **Peso** = la **cantidad de dados**. Peso 3 con Tipo 6 = **3d6**.
- A la tirada se le **suma tu stat Daño** ([[Fuerza]]), salvo en armas de rango.
- También puede tener **daño fijo** (un +N que se suma siempre) y **daño amplificado** (dados extra que no suman peso).

## Los cinco Tipos
| Tipo | Es… | Ejemplos |
|---|---|---|
| **4** | Perforante | Daga, cuchillo, honda |
| **6** | Cortante | Espada corta, katana, arco |
| **8** | Hachas | Hacha de mano, hacha de guerra, hacha doble |
| **10** | Contundente pesado | Maza, martillo |
| **12** | Explosivo (excepcional) | Lanzallamas, martillo del Titán |

> [!info] El piso es Tipo 4
> Sin arma, se ataca como Tipo 4. (Antes la escala arrancaba en Tipo 2; hoy va **4, 6, 8, 10, 12**.)

## Por qué importa el Tipo
1. **Cuesta [[Costos en Nitros|Nitros]]**: el primer ataque cuesta Tipo ÷ 2; los siguientes, el Tipo completo. Armas pesadas = ataques caros.
2. **Define la [[Resistencia a crítico]] que se aplica.**

Ver también: [[Armas]], [[Atacar]].

+++
titulo: Ataques a distancia
alias: [Rango, Rng, Alcance, Arma de rango, Disparar, Reglas del tiro]
tags: [combate, reglas-base]
estado: borrador
+++
Hay dos conceptos parecidos que comparten el mismo stat (**Rng**, de [[Destreza]]) pero **no son lo mismo**:

| | Qué es | Ejemplo |
|---|---|---|
| **Rango** | La distancia de disparo de un arma **de rango** (arco, pistola, lanzallamas). Su daño **no suma** tu stat Daño. | Arco largo: Rango +5 |
| **Alcance** | Un bono que puede tener un arma **cuerpo a cuerpo** para pegar *más allá* del casillero de al lado, **sin dejar de ser cuerpo a cuerpo** (sí suma Daño). | Lanza: Alcance +1 = pega a 2 casilleros |

## Cómo se ataca a distancia
Funciona **igual que un ataque normal** ([[Atacar]]): PdG contra la defensa del objetivo, y después el daño.

## Distancia certera
Un tirador dispara con certeza hasta una distancia igual a su **Destreza** (en casilleros). Más lejos, puede fallar: se tira **1d20** y hay que sacar:
- hasta Destreza × 2: **7 o más**;
- hasta Destreza × 3: **17 o más**;
- más allá de Destreza × 3: **20**.

> [!question] Confirmar
> - ¿Esta regla del tiro sigue vigente con el stat Rng de la ficha, o Rng ya reemplaza la distancia certera?
> - ¿Aplica Parry a distancia, o es solo cuerpo a cuerpo?

+++
titulo: Efectos al golpear
alias: [Efectos de arma, Efectos de golpe, Envenenar, Sangrado (arma)]
tags: [combate, equipo]
estado: confirmado
+++
Algunas armas tienen **efectos que se aplican al golpeado**: Envenenar, Rompe armadura, Sangrado, Aturdir, Derribar…

## Cómo funcionan en la mesa
Al **tirar el daño** del arma:
- Los efectos **sin porcentaje** aparecen enseguida **resaltados** en la [[La Mesa|Mesa]] ("Envenenar: aplicale Veneno al objetivo").
- Los que tienen porcentaje **abren un pop-up para tirar**: un 50% es una moneda (1d2), un 25% es 1d4, etc. El resultado también queda en la Mesa.

> [!warning] Aplicarlo lo hace el grupo
> La herramienta **recuerda y tira**, pero **no toca el estado del rival**: aplicar el Veneno, romper la armadura o aturdir lo hace la mesa a mano. Es a propósito: ver [[La esencia del Rol Pintoísta]].

> [!example] Espada de Nosferatu
> Tiene dos efectos: "Ignora armadura" (50%: si entra, el golpe ignora la Defensa) y "Drena vida" (siempre: te curás tanto como el daño). Cada uno se anuncia y se tira cuando toca.

Ver también: [[Romper armadura]], [[Veneno]], [[Sangrado]].

+++
titulo: Romper armadura
alias: [Rompe armadura, Armadura rota (efecto)]
tags: [combate, equipo]
estado: borrador
+++
**Romper armadura** es un [[Efectos al golpear|efecto de arma]] (típico de hachas y armas pesadas) con una probabilidad de activarse por golpe (por ejemplo, 50%).

Cada vez que se activa, **baja en 1 la [[Defensa]]** del objetivo y es **permanente hasta que se repara**:

- **A un personaje** se le daña **una pieza de armadura equipada, elegida al azar**: esa pieza pierde 1 de Defensa y 1 de durabilidad (ver [[Durabilidad]]). El daño queda en la pieza aunque se la saque.
- **A un creep o una invocación** le queda el estado [[Armadura rota]] (×N).
- **Un golpe crítico también rompe armadura** (desde el 2026-10-23; antes no la rompía).

## Cómo se repara
- **Reparando la pieza** (en un personaje): con el herrero de una tienda o con el talento de reparar. Cada punto reparado devuelve 1 de Defensa.
- En un creep o una invocación, con los − del estado.

> [!question] Detalles abiertos
> - ¿La reducción tiene piso (puede llegar a Defensa 0 o negativa)?
> - ¿Qué habilidades de clase reparan armadura?

+++
titulo: Inconsciente y muerte
alias: [Muerte, Muerto, Inconsciente, Permadeath, Morir, Revivir, HP 0]
tags: [combate, reglas-base]
estado: borrador
+++
Cuando tu [[HP]] llega a **0**, quedás **inconsciente**. Todavía no estás muerto.

- Tenés una ventana de **5 [[Mantenimiento|mantenimientos]]** para que te revivan.
- Dentro de esa ventana se puede revivir con **objetos o efectos** (por ejemplo, el consumible *Ankh de Reencarnación*, que si estaba en tu cinturón te revive con el 25% del HP).
- Si pasan los 5 mantenimientos sin que te revivan, **morís**: quedás **muerto** para siempre (lo que antes se llamaba *permadeath*).

## Qué pasa con la experiencia
Al terminar un combate, un personaje **inconsciente** recibe solo el **25%** de la experiencia que le tocaba (redondeado hacia abajo). Uno **muerto** no recibe nada. Ver [[Experiencia y despojos]].

> [!tip] Un aliado puede salvarte
> Un aliado a **5 casillas o menos** puede consumir un *Revive* (volvés con la mitad de tu vida) o un *Ankh de Reencarnación* (con el 25 %) para levantarte. Le aparece un cartel con tu nombre para confirmarlo.

> [!question] Estando inconsciente
> - ¿Podés hacer algo estando inconsciente, o quedás fuera de juego hasta que te revivan?
> - ¿Cuánto HP devuelve un revivir (1, la mitad, el máximo, depende del objeto)?
> - ¿Los 5 mantenimientos cuentan desde el que sigue al HP 0?
> - ¿Cambia algo fuera de combate (por ejemplo, caer inconsciente por veneno sin pelea activa)?

+++
titulo: Atacar por la espalda
alias: [Ataque por la espalda, Por la espalda, Flanquear, Flanqueado, Darse vuelta]
tags: [combate, sigilo, regla]
estado: confirmado
+++
Reglas del dueño (2026-10-15 y 2026-10-30; la de sigilo, del 2026-09-26).

## +1 a la PdG
Si quien ataca está **en el punto ciego** del defensor (la cuña de atrás, la que no ve), el ataque suma **+1 a la PdG**. Vale a cualquier distancia y no hace falta estar en [[Sigilo]]. Con la pasiva **Paso ligero**, **+1 más** (+2 en total). Si viene en [[Sigilo]], se suma a la regla de abajo.

## Darse vuelta
Un enemigo que se acerca por la espalda **se oye** a 3 casilleros o menos ([[Niebla de guerra|el oído]]). En ese momento, el personaje (o el creep) puede **darse vuelta** para no darle la espalda, **sin costo de No2**.
- **Flanqueado:** si ya está enfrentando a otro rival (uno pegado y a la vista), **no puede darse vuelta**: el que viene por atrás le queda por la espalda.
- **Paso ligero:** a quien tiene esta pasiva se lo ve recién **al quedar pegado**, y no da la oportunidad de darse vuelta.

## Con sigilo
Si el atacante está en [[Sigilo]], **la Evasión del defensor es 1, sin tirar**, venga de donde venga (tampoco hay Parry). Si además ataca por la espalda, suma el +1 a la PdG de arriba y el bono «por la espalda» de las armas que lo traen (dagas, estiletes), y no se tira Percepción para descubrirlo.

**De lejos** (con un arma de rango o una habilidad, a más de 1 casillero), la Evasión también es 1, pero la **PdG de quien ataca se divide a la mitad**. Esta parte es provisoria: la mesa todavía la está definiendo. Las habilidades que se resisten con otra cosa y las áreas no cambian.

> [!info] Qué hace el mapa solo
> ⚙ El +1 (y el +2 con Paso ligero) se suma solo en el duelo, también en el ataque de oportunidad; desde el sigilo, la Evasión del defensor queda en 1 sola, y de lejos la PdG se divide. ⚙ La pregunta de darse vuelta le aparece a quien maneja al personaje o a la invocación, y al GM por sus creeps, solo en modo combate, y lo gira solo; si está flanqueado, se lo avisa.

+++
titulo: Sigilo
alias: [Sigilo, Ocultarse, Esconderse, Invi, Estar oculto]
tags: [sigilo, combate, mapa]
estado: borrador
+++
Un personaje o un creep puede **entrar en sigilo desde el mapa**: queda oculto para el bando rival.

## Cómo se entra
- **Atacar desde el sigilo:** la Evasión del defensor es 1, sin tirar. Ver [[Atacar por la espalda]].
- Es una **habilidad estándar** ("Sigilo") que aplica el estado [[Sigilo (estado)|Sigilo]] sobre uno mismo. Quien la tenga cargada la ve como botón directo en la [[La Botonera|Botonera]].
- Cuesta **1 No2** (a revisar). Moverte en sigilo cuesta lo mismo que moverte normal.
- **Esconderse a la vista se anuncia.** Si algún rival te ve en el momento en que entrás en sigilo, la [[La Mesa|Mesa]] y la Crónica lo cuentan («entra en sigilo a la vista»): saben dónde te escondiste. Si no te ve nadie del otro bando (estás detrás de una pared o un objeto, en la niebla, fuera de su visión), no se anuncia nada.

## Quién ve qué
| En sigilo | Lo ven | No lo ve |
|---|---|---|
| Un **personaje** | Su dueño y los demás jugadores (semitransparente) | El **GM** |
| Un **creep** | El **GM** (semitransparente) | Los jugadores |

Cuando estás en sigilo ves el mapa con un **filtro violáceo tenue**, y tus tiradas se siguen viendo en la [[La Mesa|Mesa]].

## Cuándo se rompe
1. **Automáticamente:** si entrás en el **cono de detección** de un enemigo ([[Campo de visión]]).
2. **Por una acción hostil:** cualquier acción con efecto directo sobre un enemigo (un ataque, una skill individual). Esto lo hace saber **el jugador a mano** (botón de la Botonera); el GM quita el estado del creep.
3. Cuando te detectan, **aparecés donde te detectaron** y dejás una marca de tu última posición por **dos turnos**.

## Robar

Una habilidad que roba (la de los creeps es **Bolsillo ajeno**) se usa pegado al rival: tu **Sigilo contra su Percepción**, con **+2** si venís en
sigilo y **+2** si venís por la espalda (se suman: +4 con las dos). Si ganás, te llevás **una unidad al azar de su cinturón** (la podés usar; si te atrapan, vuelve en el botín). Si su cinturón
está vacío, te llevás **oro: 1d6 × tu nivel**. Después te alejás hasta 3 casilleros **sin dar ataque de oportunidad, pero pagando el movimiento**.
**En sigilo es en secreto**: el robado tira Percepción sin saber para qué y se da cuenta al empezar su turno; si te pesca, perdés el sigilo y
quedás Marcado 2 turnos. Vale de creep a personaje y de personaje a creep.

## Detección
Cada **paso que das dentro de la zona de alerta** de un enemigo provoca una **tirada de detección** ([[Campo de visión]]). Es manual: el mapa cuenta los pasos y avisa; la resuelve la mesa (en principio **Destreza del que se esconde contra Especial del que vigila**). También se puede **buscar a propósito**, igual de manual.

> [!info] Todo el ocultamiento es visual
> El juego asume amigos de confianza: el mapa oculta lo que no debés ver, pero no hay un candado técnico.

> [!question] A revisar
> - Costo de entrar en sigilo: 1 No2 (a revisar con el grupo).
> - ¿Qué cuenta como "acción hostil"? (Por ejemplo, invocar una nube tóxica en área: ¿rompe el sigilo?)
> - Las invocaciones en sigilo: falta probarlas.

+++
titulo: Campo de visión
alias: [Cono, Cono de detección, Zona de alerta, Detección, Punto ciego, Visión, Orientación, Rotación]
tags: [sigilo, mapa]
estado: borrador
+++
Cada token del mapa **mira hacia uno de los 6 lados** de su hexágono (por defecto, hacia abajo). Se gira arrastrando el asa celeste ↻. **Girar no cuesta No2**, y al moverte quedás mirando hacia donde caminaste.

## Las tres zonas
| Zona | Qué es | Qué pasa |
|---|---|---|
| **Cono** (azul) | Los **16 hexágonos** de un rombo de 4 × 4 justo delante del token | Si alguien en [[Sigilo]] **entra acá**, **es detectado automáticamente**. |
| **Zona de alerta** (naranja y roja) | El anillo alrededor del cono más los vecinos del token, menos el de atrás | **Cada paso** dentro provoca una **tirada de detección** (manual). |
| **Punto ciego** | Atrás del token | Ahí no te ve. |

Los tienen **personajes, creeps e invocaciones** por igual. Los sólidos del mapa (paredes, rocas) **tapan la vista**.

## Verlos en el mapa
Cuando estás en sigilo se te dibujan el cono y la alerta (semitransparentes). El botón **👓 Ver conos** los muestra u oculta, con opciones (lentes) para filtrar cuáles.

> [!info] También se puede evaluar sin comprometerse
> Podés **arrastrar tu token para probar rutas**: nada se efectiviza (ni se rompe el sigilo) hasta que lo soltás en un lugar.

> [!question] Modificadores
> Se prevé que el cono y la superficie de visión puedan **modificarse** con efectos de ítems, skills o estados (por ejemplo, la pasiva *Percepción aumentada*). Falta definir cuáles y cuánto.

+++
titulo: Niebla de guerra
alias: [Niebla, Visión del grupo, Fog of war]
tags: [mapa, sigilo]
estado: borrador
+++
La **niebla de los jugadores** (la 🌫, la activa el GM por mapa): **solo ves lo que tu grupo ve o vio**:

- **Negra = sin explorar**: nadie del grupo estuvo ahí. No se ve ni el mapa ni los tokens.
- **Gris = fuera de la vista**: el lugar se conoce, pero ahora nadie lo está mirando. Se ve el mapa, pero **no los tokens** que no sean aliados.
- **Visión por defecto:** un radio de **6 casilleros** menos una **cuña ciega de 120° hacia atrás**. Gira con el frente del token.
- **El oído:** un enemigo que se acerca **a 3 casilleros o menos**, aunque venga por la espalda (o desde la oscuridad), **se oye y se ve**. Las paredes y los obstáculos sólidos lo tapan. No vale para quien está en [[Sigilo]]; a quien tiene **Pasos silenciosos** (una pasiva, un sigilo suave) se lo ve recién al quedar pegado. Oírlo no descubre el terreno de alrededor. Cuando lo oís venir por la espalda, podés darte vuelta: ver [[Atacar por la espalda]].
- Cada jugador ve la **unión** de lo que ven todos los personajes (incluidas las [[Invocaciones]] mientras estén invocadas y vivas).
- **Lo descubierto es del grupo y persiste.**
- Cuando un enemigo sale de tu visión queda una marca **"?"** donde lo viste por última vez.

La **niebla de los creeps** (la 👹 del GM, solo en su pantalla) tapa en gris lo que sus creeps no ven y esconde a los personajes que están ahí. No tiene negra.

El GM puede **destapar o tapar a mano** con un pincel, "ver como jugador" y reiniciar. El stat **Visión** de la ficha permite cambiar el radio.

> [!question] Pendientes de diseño
> Obstáculos que tapen la vista, y ocultar de verdad (hoy es solo visual) las listas que nombran tokens fuera de la visión.

+++
titulo: Trampas
alias: [Trampa, Trampas ocultas, Fuego amigo, Catálogo de trampas]
tags: [mapa, combate]
estado: borrador
+++
Jugadores y GM pueden **poner trampas en el mapa**. Una trampa es un objeto de **Terreno y Formas** con la casilla **"Trampa (oculta a los rivales)"**, un nombre y un texto de "qué hace".

## Cómo funcionan
- **Los rivales no la ven.** La ven solo su dueño y el GM hasta que se dispara. Armada se dibuja **ámbar con ⚠**; disparada, **roja con ✖** para todos.
- **A la vista de un rival:** al colocarla se ven los conos azules de los rivales que ves. Si alguna de sus casillas cae en el cono de alguno, aparece un aviso («la va a ver»): **Avanzar** la coloca igual y queda **descubierta** (la ve todo el mundo, y la Mesa dice a la vista de quién); **Rechazar** te deja elegir otra casilla.
- **Quién la dispara:** solo los rivales de quien la puso (los creeps, si la puso un jugador; los personajes, si la puso el GM). **Los aliados pueden pasarle por encima sin dispararla.** Pero una vez disparada, **su efecto de área alcanza a todos los que estén adentro, aliados incluidos** (fuego amigo).
- Al soltar un movimiento, si algún casillero de la ruta pisa la trampa, **el movimiento se corta ahí** y aparece una línea roja en la [[La Mesa|Mesa]] con el nombre, quién la activó y qué hace.
- **Daño automático:** si la trampa tiene una tirada de daño (por ejemplo, 2d6), el mapa la tira solo y se la aplica a quien la activó, restando su [[Defensa]]. En un área también daña a los creeps de adentro cuando mueve el GM; a los demás se les avisa en la Mesa. **Estados y tiradas para evitarla siguen a mano**, y el texto de cada trampa lo aclara.

## Colocarlas
Una trampa que pone alguien en la pelea (con una habilidad, un consumible o el glifo) se coloca con un clic en el mapa, y la casilla tiene que cumplir tres cosas:
- **Dentro de tu [[Rango]]**.
- **En una casilla que veas** (tu [[Campo de visión]]).
- **Fuera de la vista de los rivales:** mientras elegís la casilla aparecen los conos de los rivales que ves (los mismos del [[Sigilo]]: azul el cono, naranja la zona de alerta). Una trampa **no se puede poner dentro del cono azul** de un rival: el mapa avisa y te la vuelve a pedir. Los rivales que no ves (ocultos, en sigilo, en la niebla) no cuentan.

Las que pone el GM a mano, como parte del lugar, no tienen estas reglas.

## Detectarlas
La pasiva **Percepción aumentada** ([[Pasivas]]) te interrumpe el movimiento al quedar justo al lado de una trampa y avisa que corresponde una **tirada de percepción** (botón 🔎 en la Botonera: [[Destreza]], con dado más alto por escalón).

## Guardarlas y compartirlas
- **💾 Guardar como recurrente:** deja la trampa (nombre, efecto, forma, tamaño, color) en tu lista "Trampas guardadas" (por navegador).
- **📤 Proponer** al catálogo de trampas: el dueño del proyecto las revisa y pasan a ser oficiales.
- **📚 Catálogo de trampas:** 24 trampas de ejemplo (oso, foso, mina, nube de veneno, runas…), todas "creadas automáticamente: requieren auditar", con buscador y filtros. → [[Biblioteca de la comunidad]]
- **Crear una trampa custom:** en el mismo catálogo, un asistente paso a paso te guía: clase, qué hace, forma, nombre y aspecto, resumen.

> [!question] Todavía sin decidir
> ¿Hay tirada para **detectar o desarmar** una trampa? ¿Hay límite para crearlas (cantidad, costo de No2, solo en combate)? ¿Habrá **trampas como consumibles** del catálogo?

+++
titulo: Invocaciones
alias: [Invocación, Invocar, Mascotas, Summons]
tags: [combate, personaje]
estado: borrador
+++
Una **invocación** es una criatura o aliado que **traés a la pelea con una habilidad** (un espíritu, un robot, una mascota). **La maneja el jugador que la invoca**, no el GM, con las mismas funciones que un [[Creeps|creep]].

Cada invocación tiene:
- **Atributos** con sus stats derivados y **HP** propios.
- Su **propio No2** (paga mover y atacar igual que un personaje: [[Costos en Nitros]]).
- **Arma y armadura** propias (con el mismo asistente de ítems), **resistencia a críticos** y [[Estados alterados|estados]].
- **Habilidades** propias.
- Su **propia Botonera** ("▶ Usar" en la tarjeta) y su token en el mapa.

Mientras están **invocadas y vivas**, dan **visión** al grupo ([[Niebla de guerra]]) y tienen [[Campo de visión|cono y alerta]] como cualquier token.

> [!tip] Ficha aparte
> En la ficha están en la sección **Invocaciones**, al final. "✎ Editar" abre atributos, arma, armadura, habilidades y estados.

+++
titulo: Ataque de oportunidad
alias: [Oportunidad, AoO]
tags: [combate, regla-base]
estado: confirmado
+++
Cuando **dos fichas de bandos distintos están adyacentes** (un casillero) y una **se aleja**, la otra tiene un **ataque de oportunidad**.

- **Se puede hacer si tenés [[Nitros (No2)|No2]] disponibles**, y **cuesta lo mismo que un primer ataque**.
- **En el mapa, en modo combate**: si el rival **tiene los No2**, el movimiento **se frena** en el último casillero al lado y a quien maneja al rival le aparece al centro «¿Ataque de oportunidad?». Si dice que no, el otro sigue su camino; si dice que sí (y elige el arma, si tiene más de una con No2), se abre el duelo. En la [[Mesa]] queda el registro: "*Fulano* se alejó de *Mengano*: posible ataque de oportunidad" (en rojo) y cómo terminó.
- Si el rival **no tiene los No2**, no se frena nada, pero queda dicho en la [[Mesa]] y en la esquina del mapa: "*Fulano* se alejó de *Mengano*: no hay ataque de oportunidad (*Mengano* no tiene No2 suficientes)".
- **La oportunidad dura lo que dura el contacto.** Una vez que se ofreció (pegue, falle, te dejen pasar o al rival no le alcancen los No2), queda usada **mientras sigan pegados**: después del ataque seguís tu turno como quieras y, si te terminás de alejar, no hay otro. Pero apenas dejan de estar al lado (se mueva quien se mueva), se renueva: si volvés a quedar pegado a ese rival (o a otro) y te alejás, **es otro ataque de oportunidad**, aunque sea en el mismo turno.
- **Vigilancia**: también es una reacción, pero a distancia. Frena al primer rival que se mueva a la vista de tu bando, dentro del alcance de tu arma y hacia donde mirás. El disparo cuesta lo de un ataque; con 0 No2 o más se puede hacer aunque no alcancen, y quedás debiendo. Al hacer ese disparo se termina la vigilancia; con el nivel 2 son hasta dos disparos, a dos rivales distintos. Se usa una vez por turno.
- **No hay tope**: se pueden hacer tantos ataques de oportunidad como alcancen los No2.

> [!info] Diseño futuro
> Es la base para habilidades que jueguen con esto más adelante: más PdG o Evasión en ataques de oportunidad, habilidades que dejan bloquearlos, etc.

+++
titulo: El duelo (ataque paso a paso)
alias: [Duelo, Menú de duelo, Ataque paso a paso, Cuadro del duelo]
tags: [combate, herramientas]
estado: borrador
+++
Cuando alguien ataca, **se abre un cuadro compartido: el duelo**. Lo ven **todos los que están conectados** (se abre solo) y se puede **minimizar** (queda un botón «⚔ Ver duelo») para hacer otra cosa y volver. Cada uno ve **solo los botones que le tocan**: no se abre la Botonera entera.

## Cómo empieza
1. Elegís **Atacar** y el tipo de ataque (normal, de oportunidad o contraataque).
2. Aparece un cartel: **hacé clic sobre el token al que atacás** (Esc o clic derecho cancelan; también hay «Sin objetivo · tirada suelta»).
3. Se abre el duelo: quién ataca, con qué arma, contra quién.

## Los pasos
1. **Contacto.** El atacante tira su **PdG** y el defensor **elige a ciegas** cómo defenderse (antes de ver el PdG): **Evasión** o **Parry** con cada arma o escudo equipado. Cada botón muestra **cuánto tirarías** (y, en un Parry, el **Bloqueo** que tirarías si ganás). Los números **quedan secretos** (quien ya tiró ve solo la suya) y **se revelan juntos cuando tiraron los dos**, primero con los dados 3D y después en el cuadro.
2. **Bloqueo** (si el defensor ganó un Parry): **Fuerza del golpe** contra **Bloqueo**. *Antes*, si el defensor tiene la habilidad **[[Contraataque]]** (y el golpe fue cuerpo a cuerpo y tiene un arma cuerpo a cuerpo), el duelo le pregunta si contraataca: con Sí **no se tira el Bloqueo**, el golpe queda **parado del todo (sin daño)** y se abre el contraataque; con No sigue el Bloqueo. Si el defensor gana el Bloqueo, el golpe queda **bloqueado** y, con la pasiva Devolver gentileza, el duelo le pregunta si quiere **contraatacar** (Sí abre un duelo nuevo con los papeles al revés); si pierde, pasa **la mitad del daño** (redondeada para arriba) y el arma o escudo con el que bloqueó **pierde 1 punto de [[Durabilidad]]**.
3. **Crítico.** Si el golpe pega, se compara el PdG con la defensa usada (Evasión o Parry). Si se alcanza el crítico, **es crítico**: se tiran los d20 (se ve la **tabla** de valores, y si el atacante tiene Crítico potente, cómo y por qué está modificada) y el mejor decide el multiplicador (×2, ×3 o ×4; un d20 bajo da ×1). **Un crítico siempre ignora la Defensa.**
4. **Daño.** El atacante tira el daño de su arma. Con crítico: todo el daño × el multiplicador, **derecho a la vida**. Sin crítico: daño − Defensa. El **GM** aplica el daño a la vida (respeta Invulnerable y Escudo mágico).
5. **Efectos del golpe.** Cada efecto del arma con probabilidad (por ejemplo Lisiado 25 %) es **un momento propio**: se tira el dado, sale «¡FUNCIONÓ!» o «No funcionó» y, si funcionó, se toca **Aplicar** (lo aplica el GM). Los efectos que necesitan daño (Envenenar, Sangrado, Lisiado…) **no entran si el golpe no hizo daño**.
6. **Resumen.** Al terminar, queda **una línea en la [[Mesa]]** con todo lo que pasó.

## Empates
Si empatan las dos tiradas y **solo una lleva un «+» fijo** (el +1 de los stats impares), **gana la que no lo lleva**. Si las dos lo llevan (o ninguna), **cualquiera de los dos elige par o impar**: el que elige primero decide, se tira un dado y gana el que acierta. Se anuncia en la Mesa con el motivo.

## Dados primero, resultado después
En todo el juego, cuando hay animación de dados 3D, **primero ruedan los dados y recién cuando quedan quietos aparece el resultado** (en el cuadro y en la Mesa). En el crítico, **el dado más alto destaca** con un brillo y ondas.

## Si el defensor no está
El **GM** (o el dueño) puede **tirar «a mano»** por él escribiendo el valor de su stat.

> [!question] Detalles abiertos
> - **Hechizos:** el duelo todavía no cubre lanzar un hechizo (Especial contra Resistencia especial o mental).
> - **Áreas y varios objetivos:** hoy es uno contra uno.
> - **Durabilidad y Armadura rota por ítem:** el cuadro avisa qué objeto pierde un punto, pero todavía no se descuenta solo.

+++
titulo: Durabilidad
alias: [Durabilidad de armas, Armadura rota por ítem, Reparar]
tags: [combate, equipo]
estado: borrador
+++
**Regla nueva (ya está en las fichas; reparar todavía es a mano).** Cada arma, escudo y pieza de armadura tiene **durabilidad: 6 puntos por cada punto de Peso** (mínimo 6; hasta el 2026-11-11 eran 3). **Los creeps y las invocaciones no llevan.**

- **Armas y escudos** pierden **1 punto** cuando su dueño **gana el Parry pero pierde el Bloqueo** con ellos. Ganar el Parry sin perder el Bloqueo no gasta nada.
- **Parar un disparo con el escudo** («Poner escudo», contra una flecha, un virote o cualquier disparo): si lo parás, **la flecha queda clavada en el escudo** y pierde **1 punto** de durabilidad (el botón lo avisa antes de elegir). Contra un disparo no hay Bloqueo: si fallás, **la flecha pasa de largo** (te pega normal) y el escudo **no pierde nada**.
- **Las armaduras** pierden durabilidad **solo con el efecto Rompe armadura** (elige **una pieza equipada al azar**, sin distinguir por ninguna característica). Un **golpe crítico también la rompe**, como cualquier golpe que pega.
- **Armadura rota** es de **cada pieza**, no del personaje: si se saca la armadura, **sigue rota**. Cada punto le baja **1 la Defensa** a esa pieza, y **nunca supera la durabilidad total** de la pieza.
- **Un escudo abollado** (por ejemplo, un disparo que *atraviesa escudos*) también pierde **1 de Defensa por cada abolladura**, sin pasar de la que da. Un orbe no.
- Al quedar en **1 punto** se avisa que el arma, el escudo o la armadura **está a punto de romperse**. En **0 queda rota**: ocupa el slot pero **es como si no la tuvieras equipada** (sin efectos).
- **No se puede reparar durante el combate.** Formas de reparar (cada punto reparado devuelve también 1 de armadura rota o abolladura de esa pieza):
  - **Herrero** (en las tiendas con herrero, botón **🔧 Reparación**): **1 DDE por punto** salvo que la tienda diga otra cosa; una pieza **rota** cuesta el doble hasta quedar entera.
  - **El talento «Reparar equipo»** (en 🛡 Equipo y mochila): **2 despojos por punto**, sin tirada; una pieza rota, el doble. Tope: **3 puntos por nivel del talento por día** (se renueva cuando el GM pasa el día).
  - **Óleo reparador** (consumible Común, 25 DDE, en la Talabartería): **3 puntos a una pieza dañada**, desde Equipo y mochila (🧴). **No arregla una pieza rota.**
