+++
capitulo: Tu personaje
icono: 🧙
resumen: Cómo se arma un personaje: los cinco atributos, de dónde salen tus números y cómo crecés de nivel.
+++

+++
titulo: Crear un personaje
alias: [Creación de personaje, Nuevo personaje, Armar un personaje]
tags: [personaje, guía]
estado: borrador
+++
Crear un personaje es, en el fondo, **subir de nivel 0 a 1**: repartís unos pools de puntos y elegís qué llevás puesto.

## Primero, la idea
**Vos elegís quién sos.** Un paladín de la piedad, una piedra consciente con un robot, un pendorcho galáctico telepático, un gusano pedorro, un asesino invocador de abejas, un sacerdote con escopeta de agua bendita: todo entra ([[La esencia del Rol Pintoísta]]). Los números vienen después y el GM te ayuda a armarlos.

## Paso a paso
1. **Identidad.** Nombre, raza, [[Clases|clase]], subclase y nivel (arrancás en 1). Podés subir una foto: la ficha te deja elegir qué recorte va en tu token del [[El mapa|mapa]].
2. **Atributos.** Repartí **33 puntos** entre los cinco [[Atributos]] (mínimo 3 cada uno). → [[Niveles y puntos]]
3. **Job.** Tenés **3 puntos de [[Puntos de Job|Job]]** para comprar habilidades y pasivas. → [[Habilidades]], [[Pasivas]]
4. **Inteligencia.** Se calcula sola (6 al crear): es tu presupuesto para [[Inteligencia y talentos|habilidades sociales]].
5. **Equipo.** Comprá o pedí ítems del [[Catálogo de ítems]] y [[Equipo y ranuras|equipalos]]. El GM te da tu [[DDE]] inicial.
6. **Historia.** Un nombre, un motivo, una manía. Es puramente narrativo… y es lo más divertido.

> [!tip] Empezá simple
> Un personaje divertido cabe en dos líneas ("guerrera lenta que se cree elegante"). Los números vienen solos: no hace falta optimizar antes de jugar.

## Guardado
La ficha **se guarda sola** en la partida. Además podés bajar un respaldo (💾), ver [[Respaldo de la partida]].

> [!question] Pasos extra
> ¿Hay pasos más allá de repartir puntos y elegir equipo (elegir trasfondo, profesión inicial, rasgos de raza)? ¿Las razas dan algún bono? Hoy la raza es solo un texto.

> [!question] Límites al repartir
> ¿Hay un máximo por atributo al crear? ¿El costo de subir un atributo es siempre 1 punto = 1 stat? Hoy la ficha no pone tope.

+++
titulo: Atributos
alias: [Atributos primarios, Stats primarios, Atributos principales]
tags: [personaje, stats]
estado: confirmado
+++
Todo personaje tiene **cinco atributos**. Son el "esqueleto" del personaje: de cada uno se desprenden varios [[Stats derivados]] (los números que efectivamente se tiran).

| Atributo | Abrev. | De él salen |
|---|---|---|
| [[Fuerza]] | FUE | [[Daño y Tipo de arma\|Daño]], [[Bloqueo]], [[Carga máxima]] |
| [[Constitución]] | CON | [[HP]] máximo, [[Resistencias\|Res. Mágica y Res. CC]] |
| [[Especial]] | ESP | [[SP]], PdG.Esp, Ef.Esp, Res. Mental |
| [[Destreza]] | DES | [[Atacar\|PdG]], [[Golpe crítico\|Crítico frecuente y potente]], [[Parry]], [[Ataques a distancia\|Rango]] |
| [[Agilidad]] | AGL | [[Evasión]], [[Iniciativa]], [[Nitros (No2)]] |

Cada atributo, además, cambia el **dado** que tirás: ver [[Cómo se tira un stat]].

> [!info] Un sexto número: Inteligencia
> No se reparte como los cinco: es un presupuesto aparte para lo social. → [[Inteligencia y talentos]]

> [!warning] Ojo: "Especial" antes se llamaba "Inteligencia"
> Cambió de nombre para liberar "Inteligencia" para otra cosa. Si ves "Int" en material viejo, es **Especial**.

+++
titulo: Fuerza
alias: [FUE, Fue]
tags: [personaje, stats]
estado: borrador
+++
La potencia física. De ella salen:

- **Daño (Dmg):** se suma al dado del arma al [[Atacar|conectar un golpe]].
- **[[Bloqueo]]:** la segunda tirada de una defensa exitosa con [[Parry]].
- **[[Carga máxima]] (Crg.Max):** cuánto equipo podés llevar puesto sin penalidad.

> [!tip] Cuándo conviene
> Si tu personaje va a pegar fuerte con armas cuerpo a cuerpo, cargar armadura pesada o pararse delante de todos.

+++
titulo: Constitución
alias: [CON, Con]
tags: [personaje, stats]
estado: confirmado
+++
La resistencia del cuerpo.

- **[[HP]] máximo = Constitución × 5.**
- **Res. Mágica** y **Res. CC** (*Crowd Control*): ver [[Resistencias]].

Cambiar tu Constitución cambia tu HP máximo: si estabas con la vida llena, sube con él; si no, nunca te cura de más.

+++
titulo: Especial
alias: [ESP, Esp, Especial (atributo)]
tags: [personaje, stats]
estado: confirmado
+++
El atributo de lo **mágico y lo extraño** (antes "Inteligencia"). De él salen:

- **[[SP]] = Especial × 3**: el "mana" para tus habilidades.
- **PdG.Esp:** la "probabilidad de golpe" de los hechizos, en paralelo al PdG físico.
- **Ef.Esp (Efecto especial):** la potencia de los efectos del Especial —daño u otros—, en paralelo al Dmg de la Fuerza. Se usa en habilidades puntuales (por ejemplo, una que tira Ef.Esp contra la Res.Esp de cada uno) y en las trampas mágicas que coloca una habilidad (su dificultad para detectarlas). Lo suben los Anillos, Pociones y Pergaminos de Furia Arcana y la pasiva Potencia especial.
- **Res. Mental** ([[Resistencias]]).

> [!warning] No confundir con SP
> **Especial** es el atributo (ESP). **SP** (*Special Power*) es el recurso que se gasta. Siempre se escribe "SP", nunca "Esp".

+++
titulo: Destreza
alias: [DES, Des]
tags: [personaje, stats]
estado: borrador
+++
La precisión y la técnica. De ella salen:

- **PdG (Probabilidad de Golpe):** lo que tirás para conectar un [[Atacar|ataque]].
- **[[Golpe crítico|Crítico frecuente y potente]]:** mejoran el crítico (parten de 0: los suman el equipo, las habilidades y los estados).
- **[[Parry]]:** la alternativa a la [[Evasión]] para defenderte con tu arma.
- **Rng (Rango):** hasta dónde llegan tus [[Ataques a distancia]] y también tus hechizos, varitas y báculos: el rango lo da siempre la Destreza (desde el 2026-10-07 no hay un Rango de casteo aparte).
- **[[Percepción]]:** lo que tirás para notar algo (trampas, alguien en [[Sigilo]]).

+++
titulo: Agilidad
alias: [AGL, Agi, Agl]
tags: [personaje, stats]
estado: confirmado
+++
La velocidad y los reflejos. De ella salen:

- **[[Evasión]] (Eva):** esquivar un ataque.
- **[[Iniciativa]] (Ini):** el orden en que actuás en combate.
- **[[Nitros (No2)]]:** **igual a tu Agilidad**. Es el recurso que paga *todo* lo que hacés en tu turno: moverte, atacar, usar ítems.

> [!info] Por eso Agilidad es clave
> Más Agilidad = más Nitros = más cosas por turno. Es el atributo que más cambia cuánto podés hacer en un combate.

+++
titulo: Stats derivados
alias: [Derivados, Stats secundarios, Secundarios, Estadísticas]
tags: [personaje, stats]
estado: borrador
+++
De cada [[Atributos|atributo]] se desprenden varios **stats derivados**. Todos son *variables*: los cambian el equipo, las habilidades, los estados y los consumibles. No son un número fijo.

| Stat | Sale de | Para qué |
|---|---|---|
| Hp.Max | [[Constitución]] × 5 | Tu vida máxima ([[HP]]) |
| Res.Esp · Res.CC | Constitución | [[Resistencias]] |
| Dmg | [[Fuerza]] | Suma al [[Daño y Tipo de arma\|daño]] |
| Bloqueo | Fuerza | Segunda tirada de la defensa ([[Bloqueo]]) |
| Crg.Max | Fuerza | [[Carga máxima]] |
| Eva | [[Agilidad]] | [[Evasión]] |
| Ini | Agilidad | [[Iniciativa]] |
| No2 | Agilidad | [[Nitros (No2)]] |
| PdG | [[Destreza]] | [[Atacar]] |
| Crít.Frec. / Crít.Pot. | Destreza (base 0) | [[Golpe crítico]] |
| Parry | Destreza | [[Parry]] |
| Rng | Destreza | [[Ataques a distancia]] |
| SP | [[Especial]] × 3 | [[SP]] |
| PdG.Esp · Ef.Esp · Res.Mt | Especial | Hechizos |

## Stats sin atributo "padre"
- **[[Defensa]] (Def):** viene del equipo, de habilidades o de efectos. Resta al daño físico.
- **Resistencia a crítico** (por [[Daño y Tipo de arma|Tipo]] de arma: 4, 6, 8, 10, 12): ver [[Resistencia a crítico]].
- **SP Regen:** los [[SP]] que recuperás en cada [[Mantenimiento]] (por defecto, la mitad de tu Especial, redondeada hacia abajo).

> [!tip] Dónde ver de dónde sale cada número
> En la ficha, pasá el mouse por un stat: te dice **qué atributo, qué ítem y qué estado** lo modifican. Y la 🔍 de la [[La Botonera|Botonera]] lo desglosa.

> [!question] Wellness
> Aparece en el diseño original como stat sin padre. ¿De qué atributo deriva? ¿Existe todavía?

+++
titulo: Niveles y puntos
alias: [Subir de nivel, Nivel, Puntos de atributo, Experiencia]
tags: [personaje, reglas-base]
estado: borrador
+++
Se juega con **niveles**. Cada nivel te da tres pools de puntos, que se reciben *en cada subida*:

| Qué | En nivel 1 | Por cada nivel más |
|---|---|---|
| Puntos de [[Atributos\|atributo]] | **33** (mínimo 3 por atributo) | **+3** |
| Puntos de [[Puntos de Job\|Job]] | **3** | **+3** |
| [[Inteligencia y talentos\|Inteligencia]] | **6** | **+3** |

> [!example] Un personaje de nivel 4
> Repartió 33 + 3 × 3 = **42 puntos de atributo**, tiene 3 + 9 = **12 de Job** y 6 + 9 = **15 de Inteligencia**.

## Subir de nivel
Cuando el GM lo decide, subís de nivel y repartís los nuevos puntos como quieras. Los **recursos siguen a su atributo**: si subís Constitución, tu [[HP]] máximo sube y, si estabas lleno, tu vida sube con él.

> [!question] Experiencia
> La ficha tiene un contador de Exp, pero el manual todavía no dice **cuánta Exp hace falta por nivel** ni cómo se gana. ¿Hay tabla, o el GM decide cuándo se sube de nivel (más en el espíritu [[La esencia del Rol Pintoísta|sandbox]])?

> [!question] Reparto de los +3
> ¿Los 3 puntos por nivel se reparten libremente entre los cinco atributos, o hay alguna restricción (por ejemplo, no más de 1 por atributo por nivel)?

+++
titulo: Puntos de Job
alias: [Job, Puntos de habilidad, Jobs]
tags: [personaje, habilidades]
estado: borrador
+++
Los **puntos de Job** son la moneda con la que "comprás" las **habilidades y pasivas** de tu personaje. Son independientes de los puntos de atributo.

- **Nivel 1:** 3 puntos. **Por nivel:** +3.
- **A mano:** el GM o el dueño del personaje pueden sumar o sacar puntos (un premio, un castigo, una corrección), anotando siempre el porqué: ⭐ **Exp y Job**, tocando los puntos. Sale en la Mesa.
- Una habilidad **de clase** (prefabricada, de la [[Clases|clase]] que sea) cuesta **1 punto**.
- Una habilidad **custom** (inventada de cero) cuesta **2 puntos**.
- Una [[Pasivas|pasiva]] cuesta, por defecto, **1 punto** (algunas del catálogo cuestan más).

> [!example] Un personaje de nivel 1
> Con 3 puntos de Job puede llevarse, por ejemplo, tres skills de clase; o una skill de clase + una custom (1 + 2).

En la ficha, el contador de Job (⭐ **Exp y Job** en el dock) te muestra cuánto gastaste y cuánto te queda; al pasar el mouse ves en qué se fue cada punto.

> [!question] Requisitos y árbol
> ¿Una habilidad puede tener requisitos (nivel, otra habilidad previa) o es compra libre mientras haya puntos? Hoy es compra libre.

+++
titulo: Clases
alias: [Clase, Profesión, Profesiones, Arquetipos]
tags: [personaje, clases, habilidades]
estado: borrador
+++
Al armar el personaje elegís **una clase**. La clase es un *pool de habilidades sugeridas*, no una jaula: **cualquiera puede comprar habilidades de cualquier clase** por el mismo precio (1 punto de [[Puntos de Job|Job]]).

## Las siete clases
| Clase | En una frase |
|---|---|
| [[Warrior]] | Guerrero cuerpo a cuerpo: golpes potentes, cargas y saltos |
| [[Asalto]] | Ágil y letal: velocidad, sigilo, críticos y venenos |
| [[Tanque]] | El que aguanta: defensa, cura propia y control de tropa |
| [[Mago]] | Hechizos de daño y control, movidos por Especial |
| [[Shooter]] | Tirador: puntería, marcar objetivos, ráfagas |
| [[Support]] | Apoyo: curas, buffs y ayuda al equipo |
| [[Debuffer]] | Maldiciones, venenos y control |

## Cómo se usan en la ficha
En **"+ Habilidad"** elegís *De clase* (eligiendo la clase y la skill) o *Custom*. Copiar una skill de clase te la deja lista con sus costos y su automatización, si la tiene. → [[Habilidades]]

> [!info] Clase como texto
> En la ficha la clase es un texto libre: no te limita ni te da bonos automáticos. Es una etiqueta para vos y el grupo.
