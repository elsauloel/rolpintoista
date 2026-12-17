# 🐉 Bestiario esencial (creeps no humanoides)

Pedido del dueño (2026-12-08): «vamos a encarar el bestiario… zona por zona… de lo más clásico a lo menos clásico». Es el par no humanoide del
⭐ Pool esencial ([`creeps-humanoides.md`](creeps-humanoides.md)). Entrada en la lista de diseño: [`lista-de-diseno.md`](lista-de-diseno.md).

## Método (propuesta, 2026-12-08)

1. **Las zonas**: primero la lista de zonas posibles, ordenada de lo más clásico a lo menos clásico (abajo). Se trabaja de a una, en ese orden.
2. **El abanico de cada zona**: para la zona, una lista de bestias habituales repartidas por familia (mamíferos, aves, insectos y arácnidos,
   reptiles y anfibios, plantas y hongos, feéricos / míticos…) y por rol, para que cada zona tenga de todo (quien pega, quien aguanta, quien
   hostiga, quien dispara, quien debilita…). El dueño ajusta el abanico antes de diseñar.
3. **Una bestia por vez** (el método de la bolsa de invocaciones): se manda completa (atributos, arma natural, defensas, pasivas, habilidades,
   rasgos como Vuela o Débil al fuego); el dueño la ajusta y se pasa a la siguiente.
4. **Con lo que ya existe**: las habilidades de creep (comun/skills-creep-base.js, las auditadas) se reusan cambiándoles el nombre y la
   presentación (un arma pasa a ser arma natural: colmillos, garras, aguijón…). Lo que no exista se anota y se programa después.
   **Y se puede inventar** (dueño, 2026-12-09: «nos vamos a valer de los pools, de los skills esenciales, de los scripts esenciales, pero también
   podemos inventar alguno nuevo o diferente si viniera el caso»): si a una bestia le hace falta algo que no existe y le da identidad, se propone
   nuevo (habilidad, pasiva o rasgo) y se programa.
   **Al pool de habilidades de creep** (dueño, 2026-12-09: «las habilidades que creemos con nombres característicos, podemos ir poniéndolas en un
   pool… en el filtro Creep bestia… las de plantas, en el filtro de plantas. Las que son garras, colmillos, que existan esos filtros… para después poder
   usarlos en una creación rápida»): cada habilidad con nombre de bestia entra al pool (`comun/skills-creep-base.js`, `BV(nuevo, original, razas,
   armaNatural, ajuste)`), con su raza (bestia / planta) y la etiqueta «bestiario»; el filtro nuevo **«Arma natural»** (garras, colmillos y mandíbulas,
   cuernos y astas, cola, aguijón, zarcillos y raíces, esporas y polen, escupitajo, telaraña, rugido y chillido, cuerpo entero) también clasifica las
   auditadas de bestia y planta que ya estaban. Las bestias del bestiario piden las habilidades por ese nombre. Lo propio de una sola bestia (el
   Zarpazo erguido del oso, que sienta en vez de empujar) queda en la bestia (`ajustar`), no en el pool.
6. **Desde Montañas, la propuesta de cada bestia** (dueño, 2026-12-14: «vamos a hacer eso como método de ahora en más»): primero la idea
   conceptual, sin tanto número (rol, vara, arma natural y pelaje en una línea), con **3 habilidades** (dos del pool, diciendo cuál es y con el
   nombre sugerido, y una inventada o variante que tenga que ver con la bestia) y **2 pasivas** (una del pool y otra nueva o modificada para el
   caso). El dueño elige **2 habilidades** y las pasivas que van; recién ahí se arma completa (atributos y números) y se programa.
   **Las pasivas van con su nombre del pool** (dueño, 2026-12-15: «los jugadores no ven las habilidades pasivas de los creeps»); las ya
   renombradas (Cabeza dura, Corpachón, Pellejo grueso) quedan como están.
   **Desde el 2026-12-15** (dueño: «me gusta que me mandes 4 opciones de habilidades y 3 opciones de pasivas, y yo elijo de ahí 2 y 1 o más»):
   **4 opciones de habilidades** (pool, variantes o nuevas) y **3 de pasivas**; el dueño elige **2 habilidades y 1 pasiva** (a veces más). La
   propuesta completa lleva el **costo de cada habilidad** (No2, SP y cooldown/espera). Lo nuevo que le guste y no se elija puede quedar para el
   pool (la **Estela helada**, del Zorro de escarcha: ✅ hecha el 2026-12-15, pasiva de criatura).
5. **Programarla** cuando la zona queda aprobada (como las líneas humanoides, en el pool esencial).

## 📏 Criterios de diseño (se van sumando a medida que se decide; valen para todas las bestias que siguen)

- **La vara es su humanoide esencial** de la misma línea y nivel (W1 Hachero, T1 Escudero, L1 Sangrador…): mismos **33 puntos** de atributos.
- **Equipo natural equivalente al del humanoide** (dueño, 2026-12-09: «el valor absoluto del equipo de los humanoides… tendrían que ser más o
  menos equivalentes»): el arma natural lleva un **efecto al golpear** como el del arma del humanoide (Sangrado, Derribar, Rompe armadura, Veneno…)
  y su daño fijo; el pelaje / caparazón suma **lo mismo que todas las piezas** del humanoide (Defensa, Defensa especial, Evasión, PdG…), porque la
  bestia no tiene escudo, botas ni anillo. Se compara pieza por pieza al proponerla.
- **Botín** (dueño, 2026-12-09: «le subimos el botín»; «que se calculen todos con la misma calculadora»): sin oro; el trofeo solo lleva el
  nombre y su precio sale **del cálculo automático de siempre** (`CreepCalculo.trofeo` → `valorNatural`, lo que valen en la tienda el arma natural y
  el pelaje / caparazón), como cualquier otro trofeo.
- **Dos habilidades**, como las líneas humanoides; una tercera solo si el dueño la pide (el sigilo del Búho) o le da identidad (la cura del Musgo).
- **Nombres**: la habilidad genérica se renombra con nombre de bestia (Pegar fuerte → Colmillazo); la que ya tiene nombre de bestia (Zarpazo,
  Coletazo, Mordisco feroz…) lo conserva.
- **Nada «una vez por combate»** en las bestias: si es fuerte, cooldown alto (dueño, la Fotosíntesis voraz: «a lo sumo que tenga un cooldown alto»).
- **Rasgos de familia**: lo que vuela lleva la pasiva **Vuela**; las plantas y los bichos que corresponda, **Débil al fuego**.
- **Una habilidad, un solo renglón en el buscador** (dueño, 2026-12-10: «si hay un skill que es el mismo pero con otro nombre, no lo cargaría varias
  veces sino que pondría en el buscador de skills el skill con su nombre más genérico y que de alguna manera te muestre sus variantes de nombre»): las
  versiones de bestia (Colmillazo = Pegar fuerte…) no aparecen sueltas en la biblioteca de habilidades: van dentro de la genérica, en «🔁 También como:»
  (cada nombre es un botón que la agrega con ese nombre), y el buscador la encuentra por cualquiera de sus nombres (`CreepEditor.catalogoHabs`,
  `comun/biblioteca.js`).
- **Se puede inventar** (dueño, 2026-12-11: «no está mal tampoco inventar algún skill, si viene al caso de acuerdo a la particularidad de la
  criatura»; «en general vamos a usar las mecánicas que ya existen, pero si hace falta modificarlas un poquito, el espacio de diseño sigue en
  expansión»): la base son las habilidades del pool y las mecánicas que ya andan; si la criatura tiene algo propio que ninguna cubre (o una bestia
  vieja del pool de referencia trae una idea que no existe), se inventa la habilidad o se estira un poco la mecánica.
- **Al proponerla al dueño**: cada atributo con su número al lado («Constitución 6 · Fuerza 5 · …»), nunca nombres por un lado y números por otro;
  y los nombres del juego tal cual (Defensa especial, no inventar otros).

## Decisiones (dueño, 2026-12-08)

- **Solo nivel 1** por ahora: «a partir de ahí para arriba se puede subirle los niveles manualmente hasta que tenga tiempo de ir diseñando los
  siguientes niveles».
- **Las zonas y su orden** (las más clásicas y elementales primero; el resto de la lista de abajo queda para después):
  1. 🌲 Bosque · 2. 🕳 Cuevas · 3. ⛰ Montañas · 4. 🏛 Templos, ruinas y templos antiguos (el dueño nombró «templo» y «ruinas y templos antiguos»:
  van juntos salvo que diga otra cosa) · 5. ⚰ Cementerios y criptas · 6. 🚰 Alcantarillas y callejones · 7. 🚀 Nave espacial · 8. 🧚 Bosque feérico ·
  9. 🐸 Pantano, ciénaga y selva (todo junto).

## 🧭 Seguimiento (work in progress del bestiario)

> ▶ **Retomado el 2026-12-09** (dueño). Hechos la 🐜 Hormiga soldado, el 🐻 Oso pardo joven, el 🌿 Musgo carnívoro, el 🦌 Ciervo astado, el 🐺 Lobo gris, el 🦉 Búho cazador, el 🐝 Avispón (con la pasiva nueva Zumbido), la 🕷 Araña tejedora la ✨ Luciérnaga chispeante, la 🐝 Abeja obrera, la 🐍 Yarará el 🍄 Hongo de esporas (con la pasiva nueva Esporas de confusión) y el 🧚 Duende ladrón: **el Bosque está completo** (2026-12-10). Siguen las 🕳 Cuevas.
> **Al terminar el Bosque, las 🕳 Cuevas** (dueño, 2026-12-09: «después que terminemos el Bosque encaremos las Cuevas»).

| # | Zona | Abanico | Bestias diseñadas | Programada |
|---|---|---|---|---|
| 1 | 🌲 Bosque | ✅ aprobado (2026-12-08) | ✅ 14 de 14 (Jabalí, Hormiga soldado, Oso pardo joven, Musgo carnívoro, Ciervo astado, Lobo gris, Búho cazador, Avispón, Araña tejedora, Luciérnaga chispeante, Abeja obrera, Yarará, Hongo de esporas, Duende ladrón) | ✅ las 14 |
| 2 | 🕳 Cuevas | ✅ cerrada (2026-12-12: las 14 aprobadas por el dueño; el Topo, la Rata y el Gusano revisados de nuevo el 2026-12-11/12) | Escorpión de cavernas, Luciérnaga de gas, Hongo de galería, Cangrejo de cueva, Golem de chatarra, Murciélago vampiro, Ciempiés gigante, Gusano de luz, Babosa ácida, Ajolote de las grietas | ✅ las diez |
| 3 | ⛰ Montañas | boceto (2026-12-14), aprobado «a grandes rasgos»; de rango, el Puercoespín y la Arpía arquera; de magos, el Zorro de escarcha y la Arpía de tormenta (2026-12-15: «pongamos todas en la lista») | Carnero de risco, Yeti joven, Roca viva, Toro de las cumbres, Leopardo de las nieves, Cabra montés, Tejón de las cumbres, Hurón de la montaña, Puercoespín de las rocas, Arpía arquera, Zorro de escarcha | ✅ el Carnero, el Yeti, la Roca, el Toro, el Leopardo, la Cabra, el Tejón, el Hurón, el Puercoespín, la Arpía arquera, el Zorro, la Arpía de tormenta y la Marmota |
| 4 | 🏛 Templos y ruinas | — | — | — |
| 5 | ⚰ Cementerios y criptas | — | — | — |
| 6 | 🚰 Alcantarillas y callejones | — | — | — |
| 7 | 🚀 Nave espacial | — | — | — |
| 8 | 🧚 Bosque feérico | — | — | — |
| 9 | 🐸 Pantano, ciénaga y selva | — | — | — |

## 🌲 1. Bosque — abanico (✅ aprobado, 2026-12-08: «vamos con esto y los vamos desarrollando uno por uno»)

Nivel 1. ♻ = ya existe en el pool de campaña (se audita y se pasa); ✦ = nueva.

| Rol | Bestia | Familia | Idea |
|---|---|---|---|
| Warrior | 🐗 Jabalí ✦ ✅ | mamífero | embiste y derriba |
| Warrior | 🐜 Hormiga soldado ♻ ✅ | insecto | mandíbulas, pelea en grupo |
| Tanque | 🐻 Oso pardo joven ✦ ✅ | mamífero | mucha vida, zarpazo que aturde |
| Tanque | 🌿 Musgo carnívoro ♻ ✅ | planta | agarra y no se mueve |
| Híbrido | 🦌 Ciervo astado ✦ ✅ | mamífero | cornada con carrera |
| Liviano | 🐺 Lobo gris ♻ ✅ | mamífero | manada: más fuerte junto a otro lobo |
| Liviano | 🦉 Búho cazador ✦ ✅ | ave | vuela, ataca desde el sigilo de noche |
| Liviano | 🐝 Avispón ✦ ✅ | insecto | vuela, zumba, aguijón que busca el crítico y Aguijonazo con veneno, débil al fuego |
| Rango | 🕷 Araña tejedora ✦ ✅ | arácnido | mandíbulas con veneno, chorro de ácido que rompe armadura, tela tendida |
| Mago | ✨ Luciérnaga chispeante ♻ ✅ | insecto | arma natural: la Varita del destello; Fogonazo que ciega, Chispazo que paraliza; vuela |
| Support | 🐝 Abeja obrera ♻ ✅ | insecto | arma natural: la Varita de cura (Gota de miel); Zumbido de la colmena que anima, Feromona de alarma que marca; vuela |
| Debuffer | 🐍 Yarará ✦ ✅ | reptil | mordida venenosa (Veneno 50 %), Mordida al tobillo que deja rengo, se esconde entre la hojarasca |
| Debuffer | 🍄 Hongo de esporas ✦ ✅ | hongo (planta) | no se mueve; Bomba de esporas (tóxico + Veneno), Esporas somníferas que adormecen y, cada vez que le pegan, le explotan las Esporas de confusión |
| Debuffer | 🧚 Duende ladrón ♻ ✅ | feérico | una Daga del catálogo; Polvo de hada para esconderse y Manos largas para vaciarte el cinturón |

Quedan para otras zonas: el Sapo venenoso y el Mosquito (pantano), el Escarabajo pelotero y el Grillo (pradera, más adelante).

## 🕳 2. Cuevas — abanico (propuesta, 2026-12-10, para que el dueño la ajuste)

Nivel 1, el mismo reparto que el Bosque (2 warriors, 2 tanques, 1 híbrido, 3 livianos, 1 rango, 1 mago, 1 support, 3 debuffers). ♻ = ya existe en el
pool de campaña (zona «minas»: se audita y se pasa, como la Rata de socavón); ✦ = nueva. Los kobolds y el Minero poseído de las minas son humanoides:
no van al bestiario, quedan como están.

| Rol | Bestia | Familia | Idea |
|---|---|---|---|
| Warrior | 🪱 Gusano de roca ♻ (era nivel 4) | gusano | sale de la roca embistiendo, perfora la armadura; Remolino (antes Temblor) que sienta a los de alrededor |
| Warrior | 🦀 Cangrejo de cueva ✦ ✅ (en lugar del «Escorpión de cueva») | crustáceo | vara W3 Martillero (Fue −1, Des +1): Pinza (Tipo 10, Pajaritos 33 %), Abrazo crustáceo (agarra) y Pinzazo (+2 al daño y Demora) (✅ 2026-12-10) |
| Tanque | 🪲 Escarabajo de cobre ♻ (era nivel 2) | insecto | caparazón que se cierra; embestida blindada que empuja |
| Tanque | 🔩 Golem de chatarra ✅ (en lugar del Limo de cueva; reemplaza al Golem de escoria de nivel 3) | constructo | vara T2: Puños de chatarra (Derribar 25 %), inmune a lo tóxico, débil al ácido, Esquirlas de chatarra y Plantarse (✅ 2026-12-10) |
| Híbrido | 🕳 Topo excavador ♻ ✅ (era nivel 2) | mamífero | vara H2: Garras de excavación (Sangrado 50 %), Pelaje de tierra, Excavar por piezas: Zarpazo subterráneo y Temblor subterráneo (✅ 2026-12-11), y el Temblor de arriba |
| Liviano | 🐀 Rata de socavón ♻ ✅ | mamífero | vara L2: Dientes de rata (Perfora 1, 50 % de Veneno 2), Pelaje sarnoso, Polvareda, Mordisco al talón y Chillido (✅ rehecha 2026-12-11: apuesta al crítico) |
| Liviano | 🦇 Murciélago vampiro ✅ | mamífero | vara L4: colmillos que drenan la mitad, Vuela y Paso ligero, Picada (Hit and run) y Mordida rápida (Tajo veloz) (✅ 2026-12-10; colgarse del techo en sigilo, idea para después) |
| Liviano | 🐛 Ciempiés gigante ✅ | insecto | vara L5: Mandíbulas con 33 % de Veneno, **Doble mordida** (inventada: si pega, vuelve a morder al mismo rival; vtt-hexgrid/js/78 `dobleMordidaResuelto`) y Patas que traban (Golpe a la rodilla) (✅ 2026-12-11; Débil al fuego, como casi todo bicho) |
| Rango | 🦂 Escorpión de cavernas ♻ (reemplaza a la Araña de cavernas, que era nivel 3) | arácnido | lanza el aguijón envenenado y atrapa con una red de seda; de cerca pica con el mismo aguijón (✅ 2026-12-10) |
| Mago | 💨 Luciérnaga de gas ♻ ✅ | insecto | chispas de metano; Nube de metano que envenena y **explota si le llega fuego** (distinta de la chispeante del bosque, que es de luz) |
| Support | ✨ Gusano de luz ✅ | larva de bicho | vara S1: Hilo de luz (Varita arcana), Cuerpo luminoso (ilumina), Resplandor (Destello revelador) y Brillo que anima (Arenga), Débil al fuego (✅ 2026-12-11) |
| Debuffer | 🍄 Hongo de galería ♻ | hongo (planta) | esporas en la cara que bajan la puntería; moho pegajoso que deja rengos (otro hongo: si no convence, se cambia) |
| Debuffer | 🐌 Babosa ácida ✅ | molusco | vara D2: Escupitajo de baba (la flor resbalosa de la Varita del aceite, que no se prende fuego), Piel babosa (Res. ácido +3 y Res. tóxico +3), Chorro de ácido (Escupitajo ácido) y Moco pegajoso (Extenuar, con daño tóxico) (✅ 2026-12-11) |
| Debuffer | 🦎 Ajolote de las grietas ✅ (en lugar del Ajolote ciego: «cegar como identidad me parece poco atractivo») | anfibio | vara D4 con más Destreza (rango): Burbuja (Varita arcana), Regeneración, Parásito (Sanguijuela) y Mal de las grietas (Maldición debilitante) (✅ 2026-12-11) |

Ideas que quedan anotadas por si van: la **oscuridad** de la cueva (poca vista sin luz), y que el Gusano de luz y la Luciérnaga de gas iluminen.

### ♻ Revisión de los 7 que ya existían (propuesta, 2026-12-10; dueño: «estos que ya existen los pasaría por una revisión para ver si aplican el criterio de diseño que estamos usando ahora»)

**Lo que tienen hoy los 7, en común**
- Todo se resuelve «a mano».
- No tienen vara: ni los 33 puntos ni el equipo de su humanoide.
- Sus habilidades son viejas, sin auditar.
- Están en niveles 1 a 4; en el bestiario van todos a nivel 1.

**Propuesta**
- Rehacerlos igual que los del bosque.
- Los viejos se archivan, como pasó con la Embestida vieja del Jabalí.

---

#### 🪱 Gusano de roca — Warrior (vara: W1 Hachero) (✅ programado, 2026-12-10: reemplaza al de nivel 4 de las minas; dueño: «iría viendo uno a uno, revisando completos, y reemplazando los que ya están por la versión actualizada y ya cargándolos en el bestiario auditado con sus filtros pertinentes»)

Cómo quedó: `bestia({linea: 'B-CUE-W1', zona: 'minas', …})` (zona «minas» = el filtro Escenario de siempre; etiquetas esencial · bestiario · minas · melee · nivel 1 · bestia). El viejo se sacó de `creeps-base.js`. El Temblor deja Sentado al que golpea (dueño, 2026-12-10: «agregaselo»).

**Ajuste (dueño, 2026-12-12)**: «le bajaría uno de fuerza y le subiría uno de destreza. Es muy frustrante no poder hacer nada» → Constitución 9 · Fuerza 9 · Agilidad 4 · Destreza 7 · Especial 4. El Mordisco de roca queda aunque se superponga con la boca: siempre deja Armadura rota 1 y, la mitad de las veces, la boca suma otra (doble).

**Hoy**: nivel 4. Embestida perforante (ignora 2 de Defensa, a mano). Temblor (flor de 19 casillas que sienta, a mano).

**Propuesta**
- Constitución 9 · Fuerza 10 · Agilidad 4 · Destreza 6 · Especial 4. Vida 45.
- 🪨 **Boca de piedra** (arma natural, como el Hacha): Tipo 8, 1 dado, Rompe armadura 50 %.
- 🪨 **Piel de roca** (armadura natural, como la cota y la cofia juntas): Defensa +5 · Defensa especial +1 · Res. crítico Tipo 4 +1 · Res. crítico Tipo 6 +1 · Evasión −1.
- Habilidades:
  - 🪨 **Mordisco de roca** (= Romper armadura).
  - 🌀 **Remolino** (= Barrido; se llamó Temblor hasta el 2026-12-12, dueño: «Remolino para el gusano»): le pega a todos los que tiene al lado. Si querés que además los siente, se le suma Derribar.
- Trofeo: **Diente de piedra**.
- Estrategia: «Warrior. Lento pero durísimo: se mete en el medio y rompe armaduras. Su punto débil: la magia y que lo esquiven.»

#### 🪲 Escarabajo de cobre — Tanque (vara: T1 Escudero) (✅ programado, 2026-12-10: reemplaza al de nivel 2 de las minas)

Cómo quedó: como el Oso, el Bloqueo del escudo pasó a Res. crítico (sin arma de verdad no hay Parry ni Bloqueo): Mandíbulas de cobre Tipo 8, 1 dado + 1, Rompe armadura 33 %; Caparazón de cobre Defensa +5 · Defensa especial +2 · Res. crítico Tipo 4 +2; pasiva Cuero duro (en lugar del consumible, como el Jabalí y el Oso).

**Hoy**: nivel 2. Caparazón (+3 Defensa). Embestida blindada (empuja 1, a mano).

**Propuesta**
- Constitución 12 · Fuerza 6 · Agilidad 4 · Destreza 7 · Especial 4. Vida 60.
- 🪲 **Mandíbulas de cobre** (arma natural, como el Hacha de piedra): Tipo 8, 1 dado, +1 de daño, Bloqueo +1, Rompe armadura 33 %.
- 🪙 **Caparazón de cobre** (armadura natural, como el escudo, el peto y la cofia juntos): Defensa +5 · Defensa especial +2 · Bloqueo +1 · Res. crítico Tipo 4 +1.
- Habilidades:
  - 🪲 **Chasquido de mandíbulas** (= ¡Tu vieeeeja!): obliga a que le peguen a él.
  - 🛡 **Cerrar el caparazón** (= Piel de hierro).
- Trofeo: **Placa de cobre**.
- Estrategia: «Tanque. Provoca y aguanta para que los demás pasen. Su punto débil: la magia y que lo ignoren.»

#### 🕳 Topo excavador — Híbrido (vara: H2 Saltador) (✅ programado, 2026-12-10: reemplaza al de nivel 2 de las minas)

Cómo quedó: el Zarpazo es el del pool (ya tenía nombre de bestia: Crítico potente +5 y +1 al daño), en vez de renombrar Pegar fuerte. Excavar con su nombre, con «zarpazo» en vez de «apuñala» en el texto. Ajuste (dueño, 2026-12-10: «puede que esté un poco fuerte… le quitaría el +d6 y además le pondría CD3»): al salir, +3 PdG, Crítico frecuente +1, sin Parry y Rengo (sin el +1d6); cooldown 3. Y después: «prefiero que lo cambies para el skill excavar general»: el cambio quedó en la Excavar del pool (creeps) y en la de jugador (sin el +1d6; la de creep, cooldown 3).

**Hoy**: nivel 2. Zarpazo desde el suelo (+2 PdG si sorprende, a mano). Túnel (reaparece a 6 casillas con +3 Evasión).

**Propuesta**
- Constitución 9 · Fuerza 9 · Agilidad 5 · Destreza 8 · Especial 2. Vida 45.
- 🐾 **Garras de excavación** (arma natural, como el Hacha de vikingo): Tipo 8, 1 dado, +1 de daño, Sangrado 50 %.
- 🟤 **Pelaje de tierra** (armadura natural, como la rodela, el chaleco y las botas juntos): Defensa +4 · Defensa especial +1 · Res. crítico Tipo 4 +2.
- Habilidades:
  - 🕳 **Excavar**, la del pool, con su nombre: se mete bajo tierra y sale apuñalando. Va en lugar del Salto: las dos sirven para entrar y salir.
  - 🐾 **Zarpazo** (= Pegar fuerte).
- Trofeo: **Garra de topo**.
- Estrategia: «Híbrido. Se esconde bajo tierra y sale al lado del más débil. Su punto débil: cuando sale queda expuesto.»

#### 🐀 Rata de socavón — Liviano (vara: L2 Envenenador) (✅ programada, 2026-12-10: reemplaza a la de las minas)

**Rehecha (dueño, 2026-12-11)**: «siendo tan flancito… lo ideal va a ser apostar al crítico… que el mordisco sí tenga un 50 % de dejar veneno y
perfora 1… y que sus skills apunten a ser crítico… el otro skill puede ser un hit and run o la polvareda… y también le vamos a poner chillido»; de las
dos propuestas eligió «la de la emboscada». Quedó (probada en el mapa el 2026-12-11: Polvareda → Sigilo → Mordisco al talón por la espalda, crítico y Veneno):
- 🦷 **Dientes de rata**: Tipo 4, 1 dado + 1, Perfora 1, 50 % de dejar Veneno 2 (como la Yarará). Sin Crítico frecuente en el arma: el crítico lo buscan las habilidades.
- 🐀 **Pelaje sarnoso**: Defensa +2 · PdG +1 (sin cambios).
- 💨 **Polvareda** (= Bomba de humo): nube de 7 casillas, Sigilo y hasta 3 casillas gratis. 3 No2 y 3 SP, o cooldown 3 (dueño, 2026-12-11).
- 🦷 **Mordisco al talón** (= Puñalada trapera): desde la espalda, +1 dado y Crítico frecuente +1; en Sigilo, el doble de dados del arma y además el +1 (3d4 + 6). 3 SP, o cooldown 4, disponible desde el inicio (dueño, 2026-12-11).
- 📣 **Chillido**: mal herida (mitad de la vida o menos), aparece otra rata con la vida llena; una vez por combate; 2 No2.
- Salen el Mordisco infectado y la Dentellada. Estrategia: «Levanta una polvareda, se esconde y da la vuelta para morder por la espalda, donde busca el crítico…».
- Resuelto (2026-12-11): con un arma de 1 dado, «el doble de dados» en Sigilo daba lo mismo que el +1 de la espalda; el dueño eligió la A: en Sigilo, el doble de dados **y además** el +1, para todas las Puñaladas traperas (vtt-hexgrid/js/59-punalada.js). Probado en el mapa: 1d4 + 2d4 + 6.

Lo de antes:

Cómo quedó: el Mordisco infectado es el del pool (ya tenía nombre de bestia: Perfora 2 y Veneno 3); la Estocada → Dentellada. **Los Dientes de rata quedaron simples** (dueño, 2026-12-10: con Veneno en el arma el Mordisco infectado quedaba redundante, y Sangrado se parece mucho a Veneno): Tipo 4, 1 dado + 1, Perfora 1, sin efectos. El veneno lo pone solo el Mordisco infectado. **El chillido (Plaga en la galería, llamar ratas) queda para los niveles más altos**: la idea del dueño es hacer después más niveles de estas criaturas.

**Hoy**: nivel 1. Mordisco infectado (1d4: con 1, Envenenado, a mano). Plaga en la galería (entran 2 ratas, a mano).

**Propuesta**
- Constitución 6 · Fuerza 5 · Agilidad 10 · Destreza 10 · Especial 2. Vida 30.
- 🐀 **Dientes de rata** (arma natural): Tipo 4, 1 dado + 1, Perfora 1, sin efectos (antes: como la Daga ritual, con Veneno 2; se cambió por redundante con el Mordisco infectado).
- 🐀 **Pelaje sarnoso** (armadura natural, como el chaleco y los guantes juntos): Defensa +2 · PdG +1.
- Habilidades:
  - 🦷 **Mordisco infectado** (= Hoja envenenada).
  - 🦷 **Dentellada** (= Estocada).
- La **Plaga en la galería** (llamar ratas) quedaría afuera. Si la querés como tercera habilidad «de identidad», como la cura del Musgo, hay que auditarla primero.
- Trofeo: **Cola de rata**.
- Estrategia: «Liviano. Muerde y se va; el veneno hace el resto. Su punto débil: aguanta poco.»

#### 🦂 Escorpión de cavernas — Rango (vara: R1 Tirador de precisión) (✅ programado, 2026-12-10: reemplaza a la Araña de cavernas de las minas, que era de nivel 3)

Por qué un escorpión (dueño, 2026-12-10): «la seda no tiene nada que ver con daño T4, que es perforante. La cambiaría por un escorpión que lanza su
aguijón… los escorpiones también tienen seda y son arácnidos». Primero se programó como Araña (Escupitajo de seda) y se cambió el mismo día.

- Constitución 7 · Fuerza 4 · Agilidad 8 · Destreza 11 · Especial 3. Vida 35.
- 🦂 **Aguijón lanzado** (arma natural a distancia): Tipo 4, 1 dado, Veneno 2 en cada golpe. En lugar del +1 y el Rango +3 del Arco de la espera, el veneno
  (dueño: «veneno 2 cada golpe»).
- 🦂 **Aguijón** (segunda arma natural, cuerpo a cuerpo): igual al lanzado, Tipo 4, 1 dado, Veneno 2 en cada golpe (dueño: «quiero que el escorpión sí pueda
  atacar cuerpo a cuerpo también»; primero fueron unas Pinzas 1d8 con Rompe armadura 25 %, y el mismo día: «el arma de cuerpo a cuerpo va a ser igual al
  lanzado, y se va a llamar "aguijón"»). Es la primera bestia con dos armas naturales (`arma2` en `bestia()`): un «Atacar con…» por arma.
- 🦂 **Quitina** (como el chaleco y las botas juntos): Defensa +3 · Res. crítico Tipo 4 +1.
- Habilidades: 🎯 **Aguijonazo certero** (= Tiro certero) y 🕸 **Red de seda** (= Red, con el dibujo de telaraña). La Picadura paralizante vieja quedó afuera.
- Trofeo: **Cola de escorpión**.
- Estrategia: «Rango. Se queda lejos, atrapa con la red de seda al que viene y le lanza el aguijón envenenado; si se le acercan, lo pica de cerca con el mismo veneno. Su punto débil: aguanta poco.»
- En el pool viejo queda el **Escorpión de cola larga** (Bosque, nivel 4, «(auditar)»), hasta que se revise el Bosque.

#### 💨 Luciérnaga de gas — Mago (vara: M1 Piromante)

> ✅ **Aprobada y programada (2026-12-10: «va»)**, con cambios sobre la propuesta de abajo: en vez de la Cortina de metano, la **Nube de metano**
> (= Nube tóxica: daño tóxico y Veneno) que **explota con el fuego**: 2d6 de fuego a todos los de adentro, amigos y enemigos (también ella). Y de ahí
> salió la regla general: **toda nube de gas explota con el fuego** (P459). Quedó: Chispa de metano, Abdomen de gas, Vuela, Nube de metano (cd 4),
> Llamarada de gas (cd 5), trofeo Saco de gas. Estrategia: larga la nube sobre los rivales y la prende con una chispa.

**Hoy**: nivel 1. Chispa a distancia. Nube de metano (Pajaritos en flor, a mano).

**Propuesta**
- Constitución 6 · Fuerza 2 · Agilidad 6 · Destreza 5 · Especial 14. Vida 30. Usa SP.
- 🔥 **Chispa de metano** (arma natural, como la Varita de la bola de fuego): estalla en flor, 1d4 de fuego a cada uno, y el fuego queda 1 turno en el suelo.
- 💨 **Abdomen de gas** (armadura natural, como la campera y el gorro juntos): Defensa +1 · Defensa especial +2 · Res. crítico Tipo 4 +1 · Vida +5 · Res. fuego +1 · Res.Mt +1.
- Pasiva **Vuela**: va en lugar de la Botella con un diablito, como en el bosque.
- Habilidades:
  - 🔥 **Llamarada de gas** (= Lengua de fuego).
  - 🔥 **Cortina de metano** (= Muro de fuego).
- La diferencia con la chispeante del bosque: aquella es de luz y rayo; esta es de fuego.
- Lo de «la nube explota si le llega fuego» queda anotado como idea para más adelante.
- Trofeo: **Saco de gas**.
- Estrategia: «Mago. Llena la cueva de fuego desde arriba. Su punto débil: aguanta poco y no tiene cómo escapar del cuerpo a cuerpo.»

#### 🍄 Hongo de galería — Debuffer (vara: D3 Ladrón de fuerzas)

> ✅ **Aprobado y programado (2026-12-10: «programarlo y cargarlo así»)**, con cambios sobre la propuesta de abajo, espejado con el Hongo de esporas
> (dueño: «al igual que el otro hongo, una de las dos habilidades, las esporas que asfixian, quiero que se activen al pegarle»; «una flor de diámetro 5
> es muy amplio. Vamos a hacerlo solo alrededor. A rivales y a aliados. Y el daño es tóxico»; «reduce un nitro más un nitro por cada 5 puntos de
> diferencia»). Queda: la pasiva **Esporas que asfixian** (cada golpe físico que le pega: su PdG.Esp contra la Res.Esp de cada uno pegado, rivales y
> aliados; 1d6 tóxico y pierde 1 No2 + 1 por cada 5 de diferencia; `vtt-hexgrid/js/161-esporas.js`) y una sola activa, **Esporas en la cara**
> (Escalofrío). Vida 50 · SP 38 · No2 3 · Defensa 2 · Def.Esp 1 · PdG.Esp 13. Trofeo: **Sombrero de moho** (el «Sombrero de hongo» ya es del
> Hongo de esporas). Reemplaza al viejo de las minas. Probado en el mapa (2026-12-10): diferencia 8 → −2 No2.

**Hoy**: nivel 1. Esporas ciegas (−1 PdG si falla Res.Mt, a mano). Moho pegajoso (Rengos en flor, a mano).

**Propuesta**
- Constitución 10 · Fuerza 2 · Agilidad 3 · Destreza 6 · Especial 12. Vida 50. Usa SP.
- 🍄 **Esporas ciegas** (arma natural, como la Varita arcana): 1d6 directo, ignora la Defensa especial.
- 🍄 **Sombrero de moho** (armadura natural, como el grimorio, el chaleco y la vincha juntos): Defensa +2 · Defensa especial +1 · Res.Esp +1 · PdG.Esp +1 · SP máximo +2.
- Pasivas: **Débil al fuego** y **Planta: no esquiva**, como el Hongo de esporas.
- Habilidades:
  - 🍄 **Moho frío** (= Escalofrío).
  - 🍄 **Esporas que asfixian** (= Robar el aliento): le saca No2.
- Trofeo: **Sombrero de hongo**.
- Ojo: ya tenemos un hongo en el bosque. Si te parece que son dos hongos parecidos, lo cambio por otro bicho. Por ejemplo, la Babosa ácida o el Ajolote ciego ya ocupan otros debuffers; podría ser otra cosa.

---

**Decidido** (dueño, 2026-12-14)
1. ✅ Los viejos se archivan (ya se habían sacado de `creeps-base.js` al programar cada una). Vale para las zonas que siguen.
2. ✅ El Remolino (antes Temblor) del Gusano lleva Derribar: al que le pega lo deja Sentado (ya programado el 2026-12-10).
3. ✅ La Plaga de la Rata se suspende: la Rata nueva ya tiene el Chillido.
4. ✅ El Hongo de galería quedó (programado el 2026-12-10).

## ⛰ 3. Montañas — boceto del abanico (2026-12-14, para que el dueño lo ajuste)

Mismo reparto que el Bosque y las Cuevas:
- 2 warriors
- 2 tanques
- 1 híbrido
- 3 livianos
- 1 de rango
- 1 mago
- 1 support
- 3 debuffers

Las marcas:
- ♻ = ya existe en el pool de campaña de montañas. Se rehace con el criterio de ahora y el viejo se archiva.
- ✦ = nueva.

Ya aparecen en Montañas por su hábitat, así que no se repiten: 🐻 Oso pardo joven, 🦌 Ciervo astado, 🐺 Lobo gris y 🪱 Gusano de roca.

Los kobolds, los hombres cabra y los bandidos son humanoides: no van al bestiario.

### ⚔ Warriors

**🐏 Carnero de risco ✦** — mamífero · vara W2 Berserker
Baja la cabeza y embiste con los cuernos enroscados. Empuja y, si el rival choca contra una roca o contra otro, le pega más fuerte.

> ✅ **Aprobado y programado (2026-12-14)**. Con 9 · Fue 8 · Agi 7 · Des 7 · Esp 2 (dueño: «bájale 1 de fuerza, subile 1 de destreza»). **Cuernos
> enroscados** Tipo 10 (dueño: «tiene que ser tipo 10») · 1 dado + 1 · Pajaritos 33 %. **Lana de montaña**: Defensa +3 · Res. crítico Tipo 4 +1 ·
> Res. hielo +1. Habilidades (dueño: «contra la roca y salto de risco»): **Contra la roca** (la Cornada, con su carrera, que empuja 2; si choca contra algo
> o alguien, el daño de colisión de siempre —no un d6— y Pajaritos 1 turno: `alChocar`, vtt-hexgrid/js/13 `dueloAlChocar`; 3 SP, espera 3) y **Salto de
> risco** (el Salto aplastante). Pasiva: solo **Cabeza dura** (el Callo de batalla; las pasivas con otro nombre: `['Cabeza dura', 'Callo de batalla']`).
> Trofeo: Cuerno de carnero. Hábitats: pradera y tundra. Descartadas: el Topetazo (= Cornada, redundante), el Berrinche de carnero (= Furia) y la pasiva
> Pezuñas de risco. Probado en el mapa (2026-12-14): el empujado chocó y quedó con Pajaritos 1 turno y el daño de colisión.

**🦍 Yeti joven ♻** (era nivel 2) — mamífero · vara W4 Verdugo
Puños de hielo que entumecen, porque le sacan No2. Remata al que ya está herido. Lleva la Avalancha: nieve en flor que deja Sentados.

> ✅ **Aprobado y programado (2026-12-15: «está bien»)**; reemplaza al de nivel 2 (archivado). Con 9 · Fue 10 · Agi 5 · Des 7 · Esp 2. **Puños helados**
> Tipo 8 · Derribar 50 %. **Pelaje de las cumbres**: Defensa +4 · Res. crítico Tipo 4 +1 · Res. hielo +1. Habilidades: **Golpearse el pecho** (el Zarpazo
> erguido = El que avisa no traiciona) y **Avalancha** (el Pisotón a 2 casillas, no es Flash: Fuerza contra Res.CC o Evasión, la diferencia de daño y
> Sentado; el suelo queda congelado 2 turnos —dueño: «deja el suelo congelado»—: al pisarlo Agilidad contra su Fuerza o Sentado, después el charco; 4 SP,
> espera 4). Pasiva: **Corpachón** (la Robustez). Trofeo: Garra helada de yeti. Hábitat: tundra. Descartados: Abrazo de yeti y la pasiva Hijo de la nieve.
> Probado en el mapa (2026-12-15): la onda a 2, la tirada de Res.CC del rival y el suelo congelado alrededor.

### 🛡 Tanques

**🪨 Roca viva ♻** (era nivel 2) — constructo · vara T3 Guardaespaldas
Se planta delante de los suyos y los tapa. Endurece la piel de piedra. Es inmune a lo tóxico, como el Golem.

> ✅ **Aprobado y programado (2026-12-15)**; reemplaza a la de nivel 2 (archivada). Con 11 · Fue 6 · Agi 6 · Des 7 · Esp 3 (el dueño bajó 2 de Constitución y subió 2 de Agilidad: con 4 de Agilidad y un arma Tipo 10 no llegaba a atacar). **Puño de piedra** Tipo 10, +3 PdG al contraatacar. **Corteza de roca**: Defensa +5, Defensa especial +1, Res.Esp +1, Res. crítico Tipo 4 +2. **Rodar al frente** (Interponerse) y **Desprendimiento** (el Pisotón con su Constitución, y 1 de Demora). Pasiva nueva **Cuerpo de piedra** (racial): no le entran Sangrado ni Veneno, lo tóxico no le hace daño, el fuego le hace la mitad, el ácido y las armas contundentes (Tipo 10) 50 % más; lo eléctrico, normal. Trofeo: Trozo de roca viva. Hábitats: montañas, cuevas y minas, ruinas.

**🐂 Toro de las cumbres ✦** (era «Yak lanudo») — mamífero · vara T4 Peleador de control
Pelaje grueso contra el frío y el golpe. Empuja y traba: con él cerca, cuesta moverse.

> ✅ **Aprobado y programado (2026-12-15) como «Toro de las cumbres»** (el dueño cambió el nombre: «yak» sonaba raro). Con 11 · Fue 8 · Agi 6 · Des 6 · Esp 2. **Cuernos anchos** Tipo 8, +1 fijo, Derribar 33 % (dueño: como el Mazo de carnicero de su vara, pero Derribar). **Lana espesa**: Defensa +4, Defensa especial +1, Res. crítico Tipo 4 +1, Res. hielo +1. **Estampida** (Takle) y **Pisar la pata** (Golpe a la rodilla). Pasiva **Pellejo grueso** (Cuero duro). Trofeo: Mechón de lana de las cumbres. Hábitats: montañas y tundra.

### ⚖ Híbrido

**🐆 Leopardo de las nieves ✦** — felino · vara H2 Saltador
Salta desde lo alto de las rocas sobre el rival y vuelve a esconderse en la nieve.

> ✅ **Aprobado y programado (2026-12-15: «el gato está bien»)**. Con 8 · Fue 8 · Agi 8 · Des 7 · Esp 2. **Garras de las nieves** Tipo 6, +1 fijo, Sangrado 50 % (dueño: como el Hacha de vikingo de su vara, pero Sangrado). **Pelaje de las nieves**: Defensa +3, Evasión +1, Res. crítico Tipo 4 +1, Res. hielo +1. **Caída desde la roca** (Salto) y **Zarpa a la garganta** (Zarpa certera). Pasiva **Paso ligero**, con su nombre. Trofeo: Piel de leopardo de las nieves. Hábitats: montañas y tundra.

### 🗡 Livianos

**🐐 Cabra montés ♻** — mamífero · vara L8 Acróbata
Salta de roca en roca: mucha Evasión. Su Cornada empuja.

> ✅ **Aprobado y programado (2026-12-15: «la cabra así está bien»)**; reemplaza a la vieja de nivel 1 (archivada). Con 7 · Fue 6 · Agi 10 · Des 8 · Esp 2. **Cuernos cortos** Tipo 4 +1 (como el Sable del tahúr, sin efecto). **Pelaje corto de montaña**: Defensa +2, Evasión +1, Res. hielo +1. **Carrera de ladera** (Dash) y **Topetazo de costado** (Finta). Pasiva **Escurridizo**. Trofeo: Cuerno de cabra montés. Hábitats: montañas y pradera.

**🦡 Tejón de las cumbres ✦** (era «Glotón») — mamífero · vara L7 Degollador
Chiquito y feroz: muerde y desgarra (Sangrado). Cuanto más herido está el rival, más se ensaña.

> ✅ **Aprobado y programado (2026-12-15) como «Tejón de las cumbres»** (era «Glotón»). Con 8 · Fue 6 · Agi 9 · Des 8 · Esp 2. **Dientes y garras** Tipo 4, Sangrado 50 % (como el Facón de paisano). **Pelaje oscuro y duro**: Defensa +2, Evasión +1. **Morder la herida** y **Oler la sangre** (Ir por el herido). Pasiva nueva **Ensañamiento** (en el pool, 1 de Job): +2 al daño contra cualquiera que tenga un debuff; la suma el mapa al aplicar el daño (js/65 `ensanaBono`) y lo dice en la Mesa. Trofeo: Garra de tejón de las cumbres. Hábitats: montañas, tundra y bosque.

**🐾 Hurón de la montaña ✦** (era «Armiño de las nieves») — mamífero · vara L3 Asesino de las sombras
Se mete bajo tierra, sale al lado del más débil y le muerde el tendón.

> ✅ **Aprobado y programado (2026-12-15: «así está bien, ponele de la montaña»)** (era «Armiño de las nieves»: «armiño es una palabra que acá no usamos»). Con 7 · Fue 5 · Agi 9 · Des 10 · Esp 2. **Dientes finos** Tipo 4 +1, Crítico frecuente +1 (como el Punzón de hielo de su vara). **Pelaje de invierno**: Defensa +2, Defensa especial +1, Sigilo +1. **Excavar** con el **Golpe subterráneo** (dueño, después: «en el excavar del hurón le vamos a poner el que tiene un bono al salir») y **Mordida al tendón** (Ojo de asesino); pasiva **Ojo crítico**. Trofeo: Cola de hurón. Hábitats: montañas, pradera, cuevas y minas.

### 🏹 Rango

> (dueño, 2026-12-15: «para arrojar la piedra tiene que ponerse encima del token, pero a otra altura: es crear todo un sistema de reglas aparte… para
> el rango pensaría en otra criatura que no sea un pájaro»; «las tres ideas me gustan… no me importa pasarme del número, no tienen que ser 14»): dos de rango.

**🦔 Puercoespín de las rocas ✦** — mamífero · rango
Lanza púas a distancia, de a una o en ráfaga corta; la púa clavada hace sangrar. De cerca también es incómodo: al que le pega, se le clavan.

> ✅ **Aprobado y programado (2026-12-15: «va así todo como me decís»)**, línea B-MON-R3 (vara R3 Trabador). Con 8 · Fue 6 · Agi 6 · Des 11 · Esp 2. **Púas lanzadas** Tipo 4 a distancia, 1 dado +2, Sangrado 50 % (la Ballesta del baqueano, sin recarga ni Perfora). **Pelaje de púas**: Defensa +3, Res. crítico Tipo 4 +1. **Púa en la pata** (Tiro a la rodilla: un ataque; si pega, Rengo 2 turnos; lo de un ataque y 2 SP, o cooldown 3 → espera 4) y **Sacudón de púas** (nueva, el Coletazo con púas: un ataque contra cada rival pegado, uno por uno; al que le pega, Sangrado 2 turnos; lo de un ataque y 2 SP, o cooldown 3 → espera 4). Pasiva nueva **Púas** (las Espinas siempre puestas: devuelve 1/4 del golpe cuerpo a cuerpo). Trofeo: Puñado de púas. Hábitats: montañas y bosque. Probado en el mapa: el Sacudón le pegó a J1 y lo dejó con Sangrado. Para revisar después: Clavar contra la roca («es muy condicional»).

**🪶 Arpía arquera ✦** — criatura (mitad ave) · rango
Tira con arco desde una saliente y se aleja volando. La arpía es una especie con variantes: esta es la de rango; la de tormenta, la maga.

> ✅ **Aprobada y programada (2026-12-15: «va así»)**, línea B-MON-R2 (vara R2 Hostigador a distancia). Con 7 · Fue 5 · Agi 9 · Des 10 · Esp 2. El **Arco de tiro ligero** del catálogo (Tipo 4, 1 dado +1, Rango +4). **Plumaje de arpía**: Defensa +2, Evasión +1. Pasivas **Vuela** y **Puntería**. **Tiro certero** (+1 PdG, Perfora 3, Crítico frecuente +2; lo de un ataque y 2 SP, o cooldown 2 → espera 3) y **Chillido de arpía** (nueva: flor de distancia 2, 19 casillas, solo rivales; su Constitución —su Especial es 2— contra la Res.Mt de cada uno; Miedo de ella hasta su próximo turno, sin daño; 1 No2 y 2 SP, o cooldown 3 → espera 4). Trofeo: Pluma de arpía. Hábitat: montañas. Probado en el mapa: J1 lo resistió y la Abeja de prueba quedó con Miedo.

*Para más adelante (no de rango)*: el 🦅 Águila de risco ♻ y el 🦴 Quebrantahuesos, los dos atacando en picada («me gusta mucho la idea de un
quebrantahuesos que ataque en picada, pero no como criatura de rango»).

### 🔮 Mago

**🦊 Zorro de escarcha ✦** — mamífero mágico · vara M2 Mago de escarcha
Aliento helado que congela y ralentiza. Es débil al fuego.

> ✅ **Aprobado y programado (2026-12-15: «va así, programalo»)**, línea B-MON-M2 (vara M2 Mago de escarcha). Con 8 · Fue 2 · Agi 5 · Des 6 · Esp 12 (arranca en modo SP). **Aliento de escarcha**: la Varita de la ventisca, natural (flor de 2d4 de hielo, suelo congelado 1 turno; 1 No2 y 4 SP). **Pelaje blanco de invierno**: Defensa +2, Defensa especial +1, Res. especial +1, Res. hielo +2. **Débil al fuego**. Pasiva **Potencia especial**. **Aliento helado** (Hálito polar: cono, 2d4 + ¼ Ef.Esp de hielo y Escarcha; 3 No2 y SP como su Especial, o cooldown 3) y **Prisión de hielo** (2d4 de hielo e Inmovilizado hasta 2 turnos; 2 No2 y 3 SP, o cooldown 3). Trofeo: Cola de zorro blanco. Hábitats: montañas y tundra. Probado en el mapa: la Prisión dejó a J1 Inmovilizado. Queda para el pool: la **Estela helada** (definirla). ✅ (2026-12-15) **Estela helada**, pasiva de criatura (2 de Job), también al **Yeti joven** y al **Leopardo de las nieves** («ponerle estela helada… a otras criaturas de hielo»): ver abajo.
>
> ❄ **Estela helada** (2026-12-15, dueño): cada casilla que pisa al caminar queda congelada hasta que empieza su próximo turno (como el suelo congelado: Agilidad contra su Ef.Esp o Sentado, por cada paso); al empezar su turno se derrite de la casilla más lejana a la más cercana y deja un charco de agua. Nunca se resbala en el hielo (el suyo ni el de otros). Solo en combate, con el creep en el orden; volando no deja nada. El mapa: `vtt-hexgrid/js/171-estela-helada.js`. **El charco de agua ahora se evapora a los 3 turnos** (cualquiera que deje el hielo, también el de la Varita de la ventisca; antes no vencía).

**⚡ Arpía de tormenta ♻** (era nivel 3) — criatura (mitad ave) · vara M3 Mago del rayo
La variante maga de la arpía: llama al rayo desde el aire. (dueño, 2026-12-15: «para el mago haría los dos»)

> ✅ **Aprobada y programada (2026-12-15: «va así, programala con Llamar al rayo»)**, línea B-MON-M3. Con 8 · Fue 2 · Agi 5 · Des 6 · Esp 12 (arranca en
> modo SP). **Chispa de tormenta**: la Varita de chispa eléctrica, natural, con daño 1d4. **Plumaje de tormenta**: Defensa +3, Defensa especial +1,
> Res. eléctrica +2. Pasivas: **Vuela** y **Potencia especial**. Trofeo: Pluma de tormenta.
> - **Centella de tormenta** (la Centella): 1d6 + ¼ del Ef.Esp eléctrico; la Parálisis (50 %) solo al primero, los saltos no paralizan (salvo por el agua).
> - **Aletazo de vendaval** (nueva en el pool, 2026-12-15): cono al frente, su PdG especial contra la Res. especial de cada rival; al que no la resiste lo
>   empuja 2 casillas. Apaga el fuego y despeja la niebla y los gases que toca. 2 No2 + 3 SP o cooldown 3. Solo a los rivales (la varita afecta a todos).
> - **Llamar al rayo** (nueva en el pool, 2026-12-15): marca una casilla dentro de su Rango; un nubarrón sobre ella y las 6 de alrededor y, al empezar su
>   próximo turno, cae el rayo: 2d6 eléctrico (lo frenan la Defensa especial y la resistencia eléctrica) y 20 % de Parálisis 1 turno, solo a los rivales
>   que sigan adentro (cada uno elige si esquiva, dodge roll). 2 No2 + 4 SP o cooldown 4; arranca en cooldown. Si la arpía cae antes, se disipa.

### ✚ Support

**🐿 Marmota centinela ✦** — mamífero · vara S2 Abanderado
Se para en dos patas y silba: avisa a los suyos (iniciativa, No2) y los anima.

> ✅ **Aprobada y programada (2026-12-15)**, línea B-MON-S2 (vara S2 Abanderado). Con 9 · Fue 5 · Agi 7 · Des 7 · Esp 5 (dueño: Fuerza −1 y Agilidad
> −1, Especial +2), vida 45, con turnos de espera. **Incisivos**: Tipo 4 · 1 dado + 1 · Crítico frecuente +1 (dueño: «le buscaría algún efecto a su
> arma»). **Pelaje de marmota**: Defensa +3 · Defensa especial +1. Pasiva: **Marcar el ritmo**. Habilidades: **Silbido de alerta** (Arrojo: ⚡ Flash,
> escudo de 10 y sube 1 lugar en el orden; cooldown 3) y **Chillido de ánimo** (Potencia / Empower: ⚡ Flash, +3 a la próxima tirada; cooldown 2), a
> un aliado o a sí misma dentro de su Rango (el Rango es su Destreza). Trofeo: Pelaje de marmota. Hábitats: montañas, pradera y tundra.

### ☠ Debuffers

**🐦‍⬛ Cuervo de mal agüero ♻** — ave · vara D1 Maldito
Vuela. Graznido que baja la puntería y Presagio que marca a un rival.

**🦙 Guanaco escupidor ✦** — mamífero · vara D2 Tóxico
Escupitajo asqueroso: tóxico, y además baja la puntería del que lo recibe. (dueño, 2026-12-15: el escupitajo no hace daño físico; va como
debuffer, no de rango)

> 📝 **Propuesta (2026-12-17, sin aprobar)**. Vara D2 Tóxico (Con 8 · Fue 2 · Agi 6 · Des 5 · Esp 12, con SP). **Escupitajo de guanaco** (arma natural
> como una varita, sin daño físico): su PdG especial contra la Evasión, 1d4 de daño tóxico directo y 50 % de Veneno 1; 3 SP. **Lana de guanaco**:
> Defensa +2, Defensa especial +1, Res. tóxico +2. Habilidades (elegir 2): **Escupitajo asqueroso** (nueva, sobre Escalofrío: contra la Evasión; si
> pega, 1d4 tóxico directo, Veneno 1 y Asqueado −2 a la PdG hasta el final de su próximo turno; 1 No2 + 3 SP o cooldown 3) · **Escupitajo a los ojos**
> (Cegar: 2d4 y Ceguera 1 turno; 2 No2 + 3 SP o cooldown 4) · **Escupitajo ácido** (Corroer, ya en el pool: 2d6 ácido y Armadura rota; 2 No2 + 3 SP o
> cooldown 4) · **Revolcón** (Polvareda: nube de 7 que tapa la vista, Sigilo y 3 casillas gratis; 3 No2 + 3 SP o cooldown 4). Pasivas (elegir 1):
> **Puntería arcana** · **Ojo de carancho** · **Escupe y se aleja** (nueva: después de un escupitajo, se mueve 1 casilla gratis y sin oportunidad).

**🦅 Cóndor carroñero ✦** — ave · vara D3 Ladrón de fuerzas
Vuela en círculos sobre el más débil, lo marca y le roba las fuerzas.

> 📝 **Propuesta (2026-12-17, sin aprobar)**. Vara D3 Ladrón de fuerzas (Con 8 · Fue 2 · Agi 7 · Des 4 · Esp 12, con SP). **Vuela** (rasgo de familia).
> **Pico carroñero**: Tipo 4, 1 dado, 50 % de Sangrado. **Plumaje negro**: Defensa +2, Defensa especial +1, PdG especial +1 (lo del Grimorio).
> Habilidades (elegir 2): **Vuelo en círculos** (nueva, sobre Marcar: su PdG especial contra la Res. especial; si gana, Marcado 3 turnos y sus
> aliados +1 a la PdG contra él; 1 No2 + 2 SP o cooldown 3) · **Robar el aliento** (pool: 1d6 siniestro y 1 No2 + 1 cada 5 de diferencia; 2 No2 + 3 SP
> o cooldown 4) · **Picotear la carroña** (Sanguijuela: 2d6 siniestro, se cura la mitad, queda pegada 4 turnos; 2 No2 + 3 SP o cooldown 4) ·
> **Presagio de muerte** (Maldición debilitante: 1d6 siniestro, Debilitado y Lento 2 turnos; 2 No2 + 3 SP o cooldown 4). Pasivas (elegir 1):
> **Ojo de carancho** · **Reserva de poder** · **Huele la muerte** (nueva: +2 a su PdG especial contra un rival con la mitad de la vida o menos).

---

### Para decidir

1. ¿Te gusta el abanico así, o cambiás alguna bestia?
2. ~~¿Rango: el Águila de risco o el Quebrantahuesos?~~ ✅ (2026-12-15) ninguno: el Puercoespín de las rocas y la Arpía arquera.
3. ~~¿Mago: el Zorro de escarcha o la Arpía de tormenta?~~ ✅ (2026-12-15) los dos.
4. ¿Por cuál arrancamos el diseño completo? Yo empezaría por el Carnero de risco.

## 🗺 Hábitats (dueño, 2026-12-11: «va a haber más de una criatura que va a estar disponible para distintos paisajes… un lobo puede estar en un bosque y en una montaña»; aprobados ese día)

Cada bestia tiene su zona (la primera) y los otros paisajes donde tiene sentido (`HABITATS` en `comun/creeps-esenciales.js`); cada uno es una etiqueta del filtro «Escenario». La etiqueta «minas» pasó a ser «cuevas y minas». Al cargar una bestia nueva, se le proponen sus hábitats junto con la ficha.

## Zonas (propuesta, de lo más clásico a lo menos)

| # | Zona | Qué tipo de bestias |
|---|---|---|
| 1 | 🌲 Bosque | lobos, osos, jabalíes, arañas, serpientes, hadas, ents |
| 2 | 🌾 Pradera y campo | perros salvajes, aves de presa, toros, langostas |
| 3 | ⛰ Montaña | cabras, águilas, grifos, trolls de roca |
| 4 | 🕳 Cuevas y minas | murciélagos, ratas, escarabajos, gusanos, hongos |
| 5 | 🐸 Pantano y ciénaga | sapos, cocodrilos, sanguijuelas, mosquitos, fuegos fatuos |
| 6 | 🏞 Ríos y lagos | nutrias, pirañas, ninfas, serpientes de agua |
| 7 | 🌊 Costa y mar | cangrejos, tiburones, pulpos, sirenas, krakens chicos |
| 8 | 🏜 Desierto | escorpiones, buitres, serpientes, gusanos de arena |
| 9 | ❄ Tundra y glaciar | lobos blancos, osos polares, yetis, elementales de hielo |
| 10 | 🌴 Selva | panteras, monos, ranas venenosas, plantas carnívoras |
| 11 | 🏚 Ciudad: callejones y techos | perros callejeros, gatos, palomas, ratas, gárgolas |
| 12 | 🚰 Alcantarillas | ratas gigantes, cocodrilos albinos, babosas, limos |
| 13 | ⚰ Cripta y cementerio | esqueletos de bestias, espectros, carroñeros |
| 14 | 🏛 Ruinas y templos antiguos | constructos, estatuas vivientes, guardianes |
| 15 | 🧚 Bosque feérico | duendes, pixies, unicornios oscuros, setas danzantes |
| 16 | 🌋 Volcán y tierras de fuego | salamandras, elementales de fuego, perros infernales |
| 17 | ⛈ Cielos y tormentas | aves del trueno, elementales de aire y rayo |
| 18 | 🚀 Nave espacial | plagas de a bordo, drones, parásitos, mascotas mutantes |
| 19 | 👽 Planeta y razas alienígenas | fauna de otro mundo, colmenas, criaturas psíquicas |
| 20 | 🌀 Otros planos | criaturas del caos, sombras, elementales puros |

Ya hay creeps de nivel 1 de algunas zonas en el pool de campaña (minas, bosque, montañas, templo alienígena, volcán, glaciar, tormenta, cripta;
43 sin humanos, todos «para auditar»): al llegar a cada zona se miran, y los que sirvan se pasan al bestiario.


## 🐗 Jabalí — Warrior, nivel 1 (✅ aprobado y programado, 2026-12-08: «cargalo así»)

La vara: el W1 Hachero (los mismos 33 puntos; su Hacha, su cota y su cofia).

- **Atributos** (Con · Fue · Agi · Des · Esp): 8 · 9 · 7 · 5 · 4. Vida 40. Turnos de espera (no SP).
- **🦷 Colmillos** (arma natural): Tipo 8, 1 dado, Sangrado 50 %.
- **🐾 Cuero y cerdas** (armadura natural): Defensa +3 · Defensa especial +1 · Res. crítico Tipo 4 +1.
- **Pasiva**: Cuero duro (+1 Res. crítico Tipo 6 y Tipo 8). En lugar del consumible de los humanoides.
- **Habilidades**: 🐗 **Embestida** (= Carga que derriba) y 🦷 **Colmillazo** (= Pegar fuerte), cooldown 2 cada una.
- **Botín**: sin oro; trofeo **Colmillo de jabalí** (el precio, el automático: 245).
- **Estrategia**: «Warrior. Toma carrera y embiste: cuanto más lejos arranca, más fuerte pega y puede tumbar. Su punto débil: la magia y los
  lugares cerrados (sin carrera no hay embestida).»

**Cómo se programó** (sirve para todas las bestias): `bestia({...})` en `comun/creeps-esenciales.js` — arma y armadura naturales (piezas
`natural: true`), sin equipo del catálogo, sin consumibles ni oro, con trofeo; las habilidades de creep auditadas con otro nombre
(`[['Embestida', 'Carga que derriba'], …]`, el original queda en `nombreOriginal`). Etiquetas `esencial`, `bestiario` y la zona; `datos.bestiario` = la zona.

## 🐜 Hormiga soldado — Warrior, nivel 1 (✅ aprobada y programada, 2026-12-09: «el resto ok»)

Rehecha desde la del pool de campaña (su «Cerrar filas», +2 de daño a mano para las demás, pasa a ser la Táctica de enjambre, automática).

- **Atributos** (Con · Fue · Agi · Des · Esp): 7 · 9 · 7 · 6 · 4. Vida 35. Turnos de espera.
- **🦷 Mandíbulas** (arma natural): Tipo 8, 1 dado, sin efecto: lo suyo es pegar en grupo.
- **🛡 Caparazón** (armadura natural): Defensa +3 · Res. crítico Tipo 4 +1. Sin Defensa especial (la magia le pega de lleno); un poco menos que el
  Jabalí porque su pasiva vale 2 de Job.
- **Pasiva**: 🐝 Táctica de enjambre (+1 PdG por cada aliado pegado a ella al atacar).
- **Habilidades**: 🐜 **Todas a una** (= Jauría: +1 PdG y +1 dado por cada aliado pegado al objetivo) y ✂ **Cortar la coraza** (= Arrancar la
  coraza: si pega, Armadura rota 1), cooldown 3 cada una.
- **Botín**: sin oro; trofeo **Mandíbula de hormiga** (el precio, el automático: 230).
- **Estrategia**: «Warrior. Sola es poca cosa; en grupo rodea al más duro, le corta la coraza y lo muerden todas a la vez. Su punto débil: la magia
  y el fuego en área (vienen amontonadas).»
- Quedaron afuera (por ahora): Débil al fuego y una pasiva nueva, «Feromona de alarma» (si golpean a una, las hormigas a 2 casillas o menos ganan +1
  de daño en su próximo ataque).
- ✅ **Probada en el mapa** (2026-12-09, «Prueba · General», tres creeps convertidos en hormigas alrededor del Blanco J1): «Todas a una» contó a las
  otras dos («2 aliados rodean a Blanco J1 → +1 PdG y +2 dados de su arma»), cobró 4 No2 y quedó con cooldown 3; la Táctica de enjambre de una
  hormiga con otra pegada dio +1.

## 🐻 Oso pardo joven — Tanque, nivel 1 (✅ aprobado y programado, 2026-12-09: «me gusta, aunque me gustaría que el zarpazo erguido lo hiciera dejar asentado al rival»)

La vara: el T1 Escudero (sus 33 puntos; el peto y el escudo pasan a ser el pelaje).

- **Atributos** (Con · Fue · Agi · Des · Esp): 12 · 7 · 5 · 5 · 4. Vida 60. Turnos de espera.
- **🐾 Garras** (arma natural): Tipo 8, 1 dado.
- **🧥 Pelaje grueso** (armadura natural): Defensa +4 · Defensa especial +1 · Res. crítico Tipo 4 +2.
- **Pasiva**: Cuero duro.
- **Habilidades**: 🐻 **Rugido** (= ¡Tu vieeeeja!, provoca; cooldown 2) y 🐾 **Zarpazo erguido** (golpe anunciado: al turno siguiente +3 dados, no se
  puede parrear; **en el oso, si pega, deja Sentado en vez de empujar 2 casillas**; cooldown 3).
- **Botín**: sin oro; trofeo **Garra de oso** (el precio, el automático: 275).
- **Estrategia**: «Tanque. Ruge para que lo ataquen a él y aguanta; cuando alguien se queda pegado, se para en dos patas y le cae encima: lo deja
  sentado. Su punto débil: lo que pega a distancia (es lento) y la magia.»
- **Cómo**: `ajustar: {'Zarpazo erguido': …}` en `bestia()` — lo propio de una bestia sobre una habilidad auditada, sin tocar la de las demás.
- [ ] Probar en el mapa (en una sesión real): que el golpe anunciado del oso deje Sentado y no empuje.

## 🌿 Musgo carnívoro — Tanque, nivel 1 (✅ aprobado y programado, 2026-12-09)

Del dueño: no es Planta («no me gusta que no se mueva»); los zarcillos «tengan 3 de alcance, como que arroja unas lianas… el arrastrar»; la
Fotosíntesis «que se cure 10 y se saca un estado malo. Cooldown 4» (no una vez por combate); «es débil al fuego, definitivamente».

- **Atributos**: Constitución 12 · Fuerza 8 · Agilidad 4 · Destreza 5 · Especial 4. Vida 60. Turnos de espera. Tipo de criatura: planta.
- **🌿 Zarcillos** (arma natural): Tipo 6, 1 dado. **🟩 Alfombra de musgo**: Defensa +3 · Defensa especial +2.
- **🔥 Débil al fuego** (estado permanente, `debilElem: 'fuego'`): el fuego le hace el doble. **Nuevo para creeps**: el estado se publica con
  `debilElem` (GM Tools js/11 y el mapa js/09) y la marca 🔥 del token lo mira (js/89).
- **Habilidades**: 🪢 **Lianas** (= Arrastrar: a 3 casillas, si lo engancha lo arrastra hasta dejarlo pegado y queda Desequilibrado; 2 No2,
  cooldown 2) · 🌿 **Abrazo de zarcillos** (= Abrazo aplastante: si pega, Agarrado; cooldown 3) · ☀ **Fotosíntesis voraz** (= Segundo aliento
  ajustado: cura 10 fijos —`curaSinCon`, nuevo en CreepAcciones— y se saca un estado malo; cooldown 4, sin «una vez por combate»). Tiene tres
  habilidades (las demás, dos).
- **Botín**: sin oro; trofeo **Zarcillo de musgo carnívoro** (el precio, el automático: 235).
- **Estrategia**: «Tanque. Arrastra con las lianas al que está lejos, lo abraza y no lo suelta; cuando está mal, toma sol y se recompone. Su punto
  débil: el fuego (le hace el doble) y los que se quedan lejos de sus lianas.»

## 🦌 Ciervo astado — Híbrido, nivel 1 (✅ aprobado y programado, 2026-12-09: «las astas deberían ser tipo 4 peso 1 y deben perforar armadura… bajarle 1 constitución y subirle 1 destreza»)

La vara: el H1 Embestidor.

- **Atributos**: Constitución 8 · Fuerza 7 · Agilidad 9 · Destreza 7 · Especial 2. Vida 40. Turnos de espera.
- **🦌 Astas** (arma natural): Tipo 4, 1 dado, peso 1, **Perfora 2** (como la Daga). **🟫 Pelaje de ciervo**: Defensa +2 · Res. crítico Tipo 4 +1.
- **Habilidades**: 🦌 **Cornada** (la de bestia, tal cual: carrera, +1 PdG y +1 al daño más 1 de cada por casillero; si pega, empuja 1; cooldown 2) y
  🦘 **Brinco** (= Salto, al pool del bestiario: salta hasta 3 casillas por encima y, al caer, ataca con +1 PdG y Crítico frecuente +1; cooldown 3).
- **Botín**: sin oro; trofeo **Asta de ciervo** (el precio, el automático: 245).
- **Estrategia**: «Híbrido. Entra de un brinco, embiste con carrera y se va antes de que lo rodeen; sus astas perforan la armadura. Su punto débil:
  aguanta poco si lo agarran o lo encierran.»
- Probado en el mapa (2026-12-09): el mapa ve las Astas (Tipo 4, Perfora 2) y ataca con ellas («Ciervo astado atacó a Blanco J1 con Astas»; J1 esquivó,
  así que el Perfora no llegó a verse pegando).

## 🐺 Lobo gris — Liviano, nivel 1 (✅ aprobado y programado, 2026-12-09)

Del dueño: «está bien la jauría, pero que no solamente otros lobos le den el bono, sino que cualquier aliado» (ya es así: Jauría cuenta a cualquier aliado
del mismo bando pegado al objetivo; el del pool viejo pedía otro lobo); «le bajaría un punto de agilidad, le subiría un punto de fuerza». La vara: el L1 Sangrador.

- **Atributos**: Constitución 7 · Fuerza 7 · Agilidad 9 · Destreza 7 · Especial 3. Vida 35. Turnos de espera.
- **🐺 Colmillos**: Tipo 6, 1 dado. **🩶 Pelaje gris**: Defensa +1 · Res. crítico Tipo 4 +1.
- **Habilidades** (de bestia, con su nombre): 🐺 **Jauría** (+1 PdG y +1 dado por cada aliado pegado al objetivo; cooldown 3) y 🦶 **Tarascón al
  tobillo** (si pega, Rengo 2 turnos; cooldown 3).
- **Botín**: sin oro; trofeo **Colmillo de lobo gris** (el precio, el automático: 255).
- **Estrategia**: «Liviano. Caza en manada: uno muerde el tobillo para que no escape y los demás —lobos o cualquier aliado— se le tiran encima. Solo
  es poca cosa. Su punto débil: aguanta poco y, sin compañía, pierde la gracia.»
- Sin prueba nueva en el mapa: Jauría y Tarascón ya estaban probadas (Jauría contando aliados de otro tipo: la prueba de la Hormiga soldado).

## 🦉 Búho cazador — Liviano, nivel 1 (✅ programado, 2026-12-09)

Del dueño: «hay que ponerle la habilidad sigilo y listo. Y también hay que ponerle paso silencioso o paso ligero… que hace que se pueda acercar por
atrás sin ser detectado, aunque no esté en sigilo». La vara: el L2 de los humanoides.

- **Atributos**: Constitución 6 · Fuerza 5 · Agilidad 10 · Destreza 9 · Especial 3. Vida 30.
- **🦉 Garras**: Tipo 6, 1 dado. **🪶 Plumaje**: Defensa +1.
- **Pasivas**: **Vuela** (no lo tiran al piso ni lo dejan rengo) y **Paso ligero** (no lo oyen acercarse por la espalda; +1 PdG más por la espalda).
- **Habilidades**: 🌙 **Silencio nocturno** (nueva y auditada: entra en Sigilo hasta que ataque o lo descubran; 2 No2 y 2 SP, o cooldown 3 — las de
  sigilo de bestia que había estaban archivadas, sin auditar), 🦉 **Picada silenciosa** (la Mordida a traición: por la espalda, +1 dado y Crítico
  frecuente +1; cooldown 3) y 🪶 **Pasada rasante** (el Hit and run: pega y se aleja 2 casilleros gratis, sin oportunidad; cooldown 3).
  Tiene tres habilidades (las otras bestias, dos): el sigilo lo pidió el dueño.
- **Botín**: sin oro; trofeo **Pluma de búho** (el precio, el automático: 240).
- **Estrategia**: «Liviano. Caza de noche: se esconde en las ramas, baja sin hacer ruido por la espalda y clava las garras; si se complica, pasa
  rasante y vuelve a subir. Vuela: no lo tiran al piso ni lo dejan rengo. Su punto débil: aguanta muy poco si lo agarran.»
- Probado en el mapa: Silencio nocturno lo esconde para los jugadores (ver `pruebas-en-el-mapa.md`).
- **Paso ligero, con aviso** (dueño, 2026-12-09): cuando llega pegado a la espalda, al que lo sufre le sale un cartel «🥷 Paso ligero» (no le dio
  tiempo a darse vuelta), queda en la Crónica y flota «🥷 Paso ligero» sobre el búho; el duelo dice «+2 PdG (1 por Paso ligero)». Vale para cualquiera con Paso ligero.
  Y (dueño, mismo día) **no se puede dar vuelta hasta el primer ataque**; terminado ese duelo se le ofrece darse vuelta gratis. En la tirada de PdG,
  «🗡 Por la espalda +2 PdG» va resaltado (para todo ataque por la espalda).

## 🐝 Avispón — Liviano, nivel 1 (✅ programado, 2026-12-09)

La vara: el L3 Asesino de las sombras (su Punzón de hielo: Tipo 4 + 1 con Crítico frecuente +1). Del dueño: «hay una cuestión que es medio
redundante, el arma que envenena con el skill que envenena… quizás un arma que tenga algún punto en crítico frecuente»; «lo del zumbido igual lo
vamos a dejar como una pasiva. Cualquier persona que esté adyacente tiene que tirar su resistencia al crowd control contra un valor fijo de 10, y si
pierde tiene -2 a la probabilidad de golpe». Picar y volar no va.

- **Atributos**: Constitución 6 · Fuerza 5 · Agilidad 10 · Destreza 10 · Especial 2. Vida 30.
- **🐝 Aguijón**: Tipo 4, 1 dado + 1, Crítico frecuente +1 (sin veneno). **Coraza de avispón**: Defensa +2 · Defensa especial +1.
- **Débil al fuego** (el estado, como el Musgo: el fuego le hace el doble).
- **Pasivas**: **Vuela** y **Zumbido** (nueva, abajo).
- **Habilidad**: 🐝 **Aguijonazo** (la Hoja envenenada: un ataque con Perfora 2; si pega, Veneno 3). Es su único veneno.
- **Botín**: trofeo **Aguijón de avispón** (el precio, el automático: 215).
- **Estrategia**: «Liviano. Llega volando, se pega y zumba: al que no aguanta el zumbido le cuesta pegarle. Clava el aguijón (busca el crítico) y,
  cuando puede, el Aguijonazo envenenado. Vuela: no lo tiran al piso ni lo dejan rengo. Su punto débil: el fuego y lo poco que aguanta si lo agarran.»

**🐝 Zumbido (pasiva nueva)** — decidido con el dueño: se tira **al quedar pegado**; el −2 dura **mientras siga pegado**; afecta **solo a sus
rivales**; dos que zumban **se suman** (−2 por cada uno al que no resistió). La tirada va en el cuadro del duelo de siempre: la **Destreza del que zumba
contra la Res.CC del que quedó pegado** (dueño, el mismo día: «quiero que sea una tirada de destreza contra la tirada de resistencia al control»;
antes era Res.CC contra 10 fijo); el empate lo resiste. Si no la resiste, el estado «Zumbido» (🐝, −2 PdG por stack, «mientras siga pegado al que zumba»); al
despegarse de uno se le va ese stack, y sin ninguno se va el estado. Al volver a pegarse, vuelve a tirar. Cualquier creep o personaje con la pasiva
zumba (está en el pool de pasivas: Debuffer, cuerpo a cuerpo, control). Programado en el mapa (`vtt-hexgrid/js/160-zumbido.js`). Probado en el
mapa con clics (GM y Jugador 1): uno pegado → −2 PdG; dos → −4; se va uno → −2; se van los dos → sin Zumbido. Le toca también a una invocación rival pegada.


## 🕷 Araña tejedora — Rango, nivel 1 (✅ aprobada y programada, 2026-12-09)

La vara: el R3 Trabador (Ballesta del baqueano: Tipo 4 + 2, Perfora 1; Chaleco de cuero y Botas de cuero de vaca). Del dueño: «quiero que tenga un
ataque/habilidad especial a distancia, un chorro de ácido que hace daño especial y rompe armadura, con CD 2. Y que tenga un ataque tipo 4 con sus
mandíbulas, que envenene. También la tela tendida.» (Se cayó la Tela de araña de la primera propuesta.)

- **Atributos**: Constitución 7 · Fuerza 5 · Agilidad 7 · Destreza 8 · Especial 6. Vida 35. Más Especial que el Trabador (Destreza 11, Especial 2)
  porque el Chorro de ácido tira PdG especial (propuesta de Claude; dueño: «me cierra así»).
- **🕷 Mandíbulas** (cuerpo a cuerpo): Tipo 4, 1 dado + 2, Perfora 1, 25 % de Veneno (2 stacks). **Caparazón quitinoso**: Defensa +3 · Res. crítico Tipo 4 +1.
- **Débil al fuego** (el estado: el fuego le hace el doble).
- **Habilidades**: 🧪 **Chorro de ácido** (el Escupitajo ácido con cooldown 2 en vez de 3: su PdG especial contra la Evasión, a su Rango; si pega,
  2d6 de ácido y Armadura rota) · 🕸 **Tela tendida** (la Red tendida: una tela oculta en 7 casillas de su Rango; al pisar una se cierra sobre todas,
  Inmovilizado; se escurre o se suelta con Fuerza contra su Destreza).
- **Botín**: trofeo **Glándula de seda** (el precio, el automático: 235).
- **Probada en el mapa** (2026-12-09, «Prueba · General», GM y J1): el Chorro de ácido (9 de ácido y Armadura rota), la Tela tendida (se pone,
  se dispara al pisarla, Fuerza para escurrirse, Inmovilizado; atrapa también a la invocación de al lado) y las Mandíbulas (crítico y Veneno ×2).
- **Estrategia**: «Rango. Teje la tela donde va a pasar el rival y le tira el chorro de ácido de lejos, que le come la armadura; al que llega enredado
  lo muerde con veneno. Su punto débil: el fuego.»

## ✨ Luciérnaga chispeante — Mago, nivel 1 (✅ aprobada y programada, 2026-12-09: «vamos cómo sugerís»)

La vara: el M3 Mago del rayo (Varita de chispa eléctrica; Escudo de escamas de lagarto y Chaleco de cuero). Del dueño: «para el arma natural buscá
alguna arma especial tipo varita y la adaptamos como natural».

- **Atributos**: Constitución 7 · Fuerza 2 · Agilidad 6 · Destreza 6 · Especial 12 (pelea con SP, como los magos). Vida 35.
- **✨ Destello de luciérnaga** (arma natural): la **Varita del destello** adaptada (`especialDe` en `bestia()`: copia el `especial` de la varita del
  catálogo): flor de luz, 1d4 de luz a cada uno (dodge roll), 20 % de Ceguera 1 turno, Luz sanadora 25 %; con SP. **Caparazón luminoso**: Defensa +3 ·
  Defensa especial +1 · Res. eléctrica +1.
- **Vuela** y **Débil al fuego**.
- **Habilidades**: ✨ **Fogonazo** (Cegar con daño de luz: su PdG especial contra la Res.Esp; si gana, 2d4 de luz y Ceguera 1 turno) · ⚡ **Chispazo**
  (Zap: 1d4 eléctrico directo que no se esquiva; Parálisis si gana su PdG especial contra la Res.CC; salta, con 50 % y 25 % de Parálisis).
- **Al pool de criaturas** (dueño: «esto me gusta, al menos ponela en el pool»): el Destello revelador, como **Resplandor**.
- **Botín**: trofeo **Luz de luciérnaga** (el precio, el automático: 180).
- **Probada en el mapa** (2026-12-09, «Prueba · General», GM y J1): el Destello de luciérnaga (la flor de luz a J1 y su Abeja, Marcado, la
  chance de Ceguera), el Fogonazo (5 de luz y Ceguera) y el Chispazo (daño, Parálisis y el salto).
- **Estrategia**: «Mago. Revolotea lejos y se enciende: encandila al que más pega con el Fogonazo y chispea con el Chispazo, que salta entre los que
  se juntan. Vuela: no la tiran al piso ni la dejan renga. Su punto débil: aguanta poco y el fuego la quema el doble.»

## 🐝 Abeja obrera — Support, nivel 1 (✅ aprobada y programada, 2026-12-09: «va la Feromona de alarma»)

La vara: el S1 Sanador (Varita de cura, Orbe de luz, Peto de cuero de lampalagua, Botas de caña alta). Del dueño, sobre la primera propuesta (con la
Jalea real, el Bálsamo): «le cambiaría el skill o el ataque para que no hagan lo mismo (2 curas)».

- **Atributos**: Constitución 7 · Fuerza 3 · Agilidad 7 · Destreza 4 · Especial 12 (pelea con SP). Vida 35. Un punto de Constitución del Sanador a Agilidad.
- **🍯 Gota de miel** (arma natural): la **Varita de cura** adaptada (`especialDe`): cura 1d10 a un aliado dentro del alcance, con SP. **Caparazón de
  abeja**: Defensa +2 · Defensa especial +2.
- **Vuela** y **Débil al fuego**.
- **Habilidades**: 🐝 **Zumbido de la colmena** (el ¡A la carga!: sus aliados a 4 casillas o menos, 2 turnos con +2 a la PdG, a la PdG.Esp, al daño y
  al Efecto especial) · 🚨 **Feromona de alarma** (el Señalar la presa: su PdG especial contra la Res.Esp de un rival en su Rango; si gana, Presa
  señalada y Marcado 2 turnos).
- **Botín**: trofeo **Panal de miel** (el precio, el automático).
- **Probada en el mapa** (2026-12-09, «Prueba · General», GM y J1): la Feromona de alarma a J1 (Presa señalada y Marcado), el Zumbido de la colmena
  (¡A la carga! 2 turnos al Sanador aliado a 2 casillas) y la Gota de miel (le curó 5 al Sanador).
- **Estrategia**: «Support. Se queda atrás, volando: le tira miel al herido, con el zumbido hace pegar más a los suyos y con la feromona les marca a
  quién pegarle. Vuela: no la tiran al piso ni la dejan renga. Su punto débil: el fuego y lo poco que aguanta si la alcanzan.»

## 🐍 Yarará — Debuffer, nivel 1 (✅ aprobada y programada, 2026-12-09)

La vara: el D2 Tóxico. Del dueño: «arranquemos pero llamémosla yarará» (era la Víbora del helecho); sobre la primera propuesta (Especial 9, con la
Maldición de la sequía): «tiene muchísimo especial, ¿y para qué lo usa? Si el principal daño lo va a hacer con los dientes»; «mordida al tobillo para
la yarará». **Criterio**: el atributo principal de una bestia es el que usan su arma y sus habilidades; no se le deja Especial alto si no tiene en
qué gastarlo.

- **Atributos**: Constitución 8 · Fuerza 4 · Agilidad 8 · Destreza 10 · Especial 3 (sin SP: turnos de espera). Vida 40.
- **🐍 Colmillos de yarará**: Tipo 4, 1 dado + 1, Perfora 1, 50 % de Veneno (2 stacks). **Escamas de yarará**: Defensa +2 · Defensa especial +1 · Res. tóxico +1.
- **Habilidades**: 🦵 **Mordida al tobillo** (el Tarascón al tobillo: un ataque con los colmillos; si pega, Rengo 2 turnos) · 🍂 **Entre la hojarasca**
  (el Silencio nocturno del Búho: Sigilo hasta que ataque o la descubran).
- **Botín**: trofeo **Colmillo de yarará** (el precio, el automático).
- **Probada en el mapa** (2026-12-09, «Prueba · General», GM y J1): los Colmillos, la Mordida al tobillo (crítico ×3, 21 de daño y Rengo) y Entre la hojarasca (Sigilo).
- **Estrategia**: «Debuffer. Espera escondida entre las hojas y muerde: el veneno se va sumando y, con la mordida al tobillo, el rival queda rengo y no
  se le escapa. Su punto débil: aguanta poco si la agarran a golpes.»

## 🍄 Hongo de esporas — Debuffer, nivel 1 (✅ aprobado y programado, 2026-12-09)

Del dueño: «no está mal que no se mueva, pero… que tire las esporas, como que tire una bomba de esporas que explota. Pero quiero que, y esto no se ha
usado nunca, las esporas de confusión exploten a su alrededor cada vez que le pegan. Con un golpe físico»; «está bien cada golpe, le llega solo a los
rivales cualquier golpe físico. También no esquiva, pero tampoco se le puede hacer golpe crítico».

- **Atributos**: Constitución 11 · Fuerza 1 · Agilidad 1 · Destreza 7 · Especial 13 (con SP). Vida 55. Rango 7. (Ajustes del dueño, 2026-12-09:
  «le bajaría dos puntos de especial y un punto de constitución para sumarse la destreza y que tenga más rango»; y después «le pondría fuerza uno y
  agilidad uno. Y le subiría esos 2 puntos, uno a constitución y uno a especial». Al principio era Con 11 · Fue 2 · Agi 2 · Des 4 · Esp 14, Rango 4.)
- **Es una planta**: no se mueve ni esquiva, **no se le puede hacer crítico**, el fuego le hace el doble.
- **💣 Bomba de esporas** (su arma): el especial de la Varita de la bola de fuego, pero el daño es **tóxico** y deja **Veneno** (50 %); no queda fuego en el piso.
  **Sombrero de hongo**: Defensa +2 · Defensa especial +2.
- **Habilidad**: 😴 **Esporas somníferas** (el Polen somnífero: Sueño 2 turnos en el área).
- **Pasiva nueva: 🍄 Esporas de confusión** (en la Biblioteca, costo 2): cada golpe físico que le pega (no los mágicos), le explotan las esporas
  alrededor: su Efecto especial contra la Res.Mt de **cada rival pegado** (el empate lo resiste); si pierde, **Confusión 1 turno**. ⚙ Automatizado en el mapa.
  Cómo se resuelve (dueño, 2026-12-09): «le pegan, se resuelve todo el duelo y cuando se termina el duelo se activa la habilidad como si fuera un
  shockwave, digamos, alrededor»: la onda verdosa sale del hongo y cada rival pegado se resiste en la cascada del área, con una sola tirada del hongo.
- **Botín**: trofeo **Sombrero de hongo**.
- **Probado en el mapa** (2026-12-09, «Prueba · General», GM y J1): la Bomba de esporas (tóxico y Veneno), Esporas somníferas (Sueño a los dos del área),
  y J1 le pegó con el cuchillo: la Evasión salió «Planta: no esquiva», le bajó 9 y le explotaron las esporas (11 contra 6): Confusión 1 turno.
- **Estrategia**: «Debuffer. Se planta y no se mueve: tira bombas de esporas que envenenan y duerme a los que se acercan. Pegarle de cerca sale caro:
  cada golpe le hace largar esporas que confunden. Su punto débil: el fuego y los ataques a distancia.»

## 🧚 Duende ladrón — Debuffer, nivel 1 (✅ aprobado y programado, 2026-12-10)

La vara: el D3 Ladrón de fuerzas. Del dueño: sobre la daga natural, «si puede usar dagas, no es mejor usar una daga de referencia? además técnicamente
un duende podría usar equipo del fabricante, tiene manos»; sobre la ropita, «esto me gusta, que pase como trofeo»; «le pondría un punto menos de
constitución, agilidad y destreza para subirle fuerza». **Criterio**: una criatura con manos (feérico, humanoide) puede llevar equipo del catálogo; va
puesto como en un humanoide (`arma: {catalogo: 'Daga'}` en `bestia()`) y puede caer en el botín.

- **Atributos**: Constitución 6 · Fuerza 5 · Agilidad 8 · Destreza 9 · Especial 5 (sin SP: turnos de espera). Vida 30. No2 8. Sigilo 9 · Percepción 9.
- **🗡 Daga** (la del catálogo, Común): Tipo 4, 1 dado, Perfora 2. **🍃 Ropita de hojas**: Defensa +2 · Defensa especial +1 · Res. especial +1 · Evasión +1
  (lo del chaleco, la vincha y el grimorio del D3; lo del grimorio, que no usaría, en Evasión).
- **Habilidades**: 🤏 **Manos largas** (el Bolsillo ajeno: Sigilo contra Percepción; se lleva una unidad del cinturón, o oro, y se aleja 3 sin
  oportunidad; en sigilo, en secreto) · ✨ **Polvo de hada** (la Bomba de humo: nube de 7 casillas, Sigilo y 3 casilleros gratis).
- **Botín**: trofeo **Ropita de hojas**, la Daga y lo que haya robado (va a su cinturón).
- **Probado en el mapa** (2026-12-10, «Prueba · General», GM y J1): el Polvo de hada (la nube, el Sigilo y «se aleja»; la Mesa dice «usa Polvo de hada»)
  y Manos largas desde el sigilo: a J1 le apareció «algo le parece inusual… tirá Percepción», perdió y el Duende se llevó una de sus 2 pociones.
- **Estrategia**: «Debuffer. Se esconde en una nube de polvo de hada, se acerca sin que lo vean y le vacía el cinturón al que tenga pociones; si lo
  descubren, se escapa. Su punto débil: aguanta muy poco y, si lo agarran, devuelve todo lo que robó.»

## ⚖ Comparación con los humanoides esenciales del mismo rol y nivel (2026-12-09)

Pedido del dueño: comparar lo cargado con su humanoide de la misma línea, nivel 1 («estas van a ser las bestias esenciales»). Números del juego
(vida, Defensa, PdG, daño, Evasión), sacados de los creeps cargados:

- 🐗 Jabalí vs W1 Hachero: +5 vida, +2 Evasión; −2 Defensa, −2 PdG; mismo daño (9) y mismo dado (T8).
- 🐜 Hormiga soldado vs W2 Berserker: −10 vida, −2 PdG (lo recupera en grupo: Táctica de enjambre), +1 daño, +1 Evasión, dado T8 contra T6.
- 🐻 Oso pardo joven vs T1 Escudero: misma vida (60); +2 daño; −2 PdG, −1 Defensa, −1 de Defensa especial (sin escudo).
- 🌿 Musgo carnívoro vs T2 Muralla con púas: misma vida (60); −2 Defensa, +2 de Defensa especial, −2 Bloqueo, −1 PdG, +1 daño, dado T6 contra T8;
  débil al fuego y una habilidad más.
- 🦌 Ciervo astado vs H1 Embestidor: −10 vida, +2 Evasión; mismo PdG y daño; dado T4 que perfora 2 contra T8.
- 🐺 Lobo gris vs L1 Sangrador: +5 vida, +1 daño; −1 PdG, −2 Evasión, −1 Defensa.
- 🦉 Búho cazador vs L2 Envenenador: −5 vida, −2 PdG, −1 Defensa, +1 Evasión, dado T6 contra T4 (que perfora 1); una habilidad más y dos pasivas.
- 🐝 Avispón vs L3 Asesino de las sombras: la misma arma en números (Tipo 4 + 1 con Crítico frecuente +1); una habilidad (el Aguijonazo) y dos pasivas (Vuela y Zumbido); débil al fuego.

Lo que se repite: las bestias **pegan menos seguido** (PdG −1 a −2 en seis de siete: el humanoide tiene más Destreza y equipo que suma) y **tienen
menos Defensa** (el pelaje da menos que la cota o el peto, y no hay escudo ni anillo). A cambio traen pasivas propias y, en varias, más vida o
Evasión. Botín: el humanoide deja su equipo; la bestia, solo un trofeo de 15 o 20.

### ⚖ Equipo emparejado (✅ aplicado, 2026-12-09)

Dueño: «el valor absoluto del equipo de los humanoides en cuanto a efecto termina siendo mejor que la de las bestias y tendrían que ser más o
menos equivalentes». Al humanoide le sumaban los efectos al golpear de sus armas y las piezas extra (escudo, botas, guantes, anillo). Cambios:

- 🐗 Jabalí: Cuero y cerdas, Defensa +4 (antes +3).
- 🐜 Hormiga soldado: Mandíbulas con Rompe armadura 50 %.
- 🐻 Oso pardo joven: Garras Tipo 8 + 1 con Derribar 33 %; Pelaje grueso, Defensa +5 y Defensa especial +2.
- 🌿 Musgo carnívoro: Zarcillos Tipo 8 (antes 6) con Derribar 25 % (te enredan los pies).
- 🦌 Ciervo astado: Astas con Derribar 50 % (además de Perfora 2).
- 🐺 Lobo gris: Colmillos Tipo 6 + 2 con Sangrado 25 %; Pelaje gris, Defensa +2, Defensa especial +1, Evasión +1.
- 🦉 Búho cazador: Garras con Sangrado 25 %; Plumaje, Defensa +2 y PdG +1 (vista nocturna).

Las fichas de arriba de cada bestia muestran los números de antes de este ajuste; los que valen son estos.

**💰 Botín — el cálculo de siempre (dueño, 2026-12-09: «los trofeos prefiero que se calculen todos con la misma calculadora. Estos no son
scripts especiales, van a ser bestias comunes»)**: el trofeo conserva su nombre, pero el precio es el automático de cualquier trofeo (lo que vale
en la tienda su equipo natural, `CreepCalculo.trofeo`): Jabalí 245, Hormiga 230, Oso 275, Musgo 235, Ciervo 245, Lobo 255, Búho 240, Avispón 215.
Si cambia su arma o su coraza, el trofeo se acomoda solo. (Antes, ese mismo día, se había fijado en lo que vale el equipo de su humanoide:
Jabalí 205, Hormiga 230, Oso 310, Musgo 270, Ciervo 210, Lobo 175, Búho 180, Avispón 180; ya no.)

**Pendiente**: ¿las bestias del bestiario entran también en el «🎲 Creep al azar» del Summoner? Hoy la ficha carga solo el pool de campaña
(`creeps-base.js`), así que todavía no salen.

## 🛡 Resistencias y debilidades de las bestias (criterio aprobado por el dueño, 2026-12-12: «el criterio me sirve»)
Herramientas: Débil a un elemento (×2, estado con `debilElem`), Res. elemental (resta N a cada golpe de ese elemento; negativa = vulnerable),
Inmune (hoy, la Inmunidad tóxica), Vuela (débil a disparos). Los jugadores las descubren pegando (vtt-hexgrid/js/89-debil.js); el GM las ve siempre.
1. **Debilidad** solo cuando salta a la vista por lo que es la criatura; una sola por bestia.
2. **Resistencia chica (1–2)** cuando viene de su cuerpo o de su propio elemento (el que usa veneno resiste el veneno).
3. **Inmunidad**, muy de vez en cuando, cuando lo contrario sería absurdo.
4. **No todas necesitan algo**: los mamíferos comunes quedan neutros; el contraste es lo que hace interesante descubrir.
5. **Variar los elementos por zona**, para que no gane siempre el mismo (en el bosque ya hay 7 de 14 débiles al fuego: no sumar más ahí).

✅ **Programado (dueño, 2026-12-12: «Ok», todas)**: las resistencias van en la armadura natural de cada una; las debilidades, como estado `debilElem`
(el cartel dice «débil a lo eléctrico ×2», «al ácido», «a la luz»…, `Combatiente.identidadElemento`). Las once: Hormiga soldado Res. ácido 1 · Oso pardo joven Res. hielo 1 ·
Hongo de esporas Res. tóxico 2 · Gusano de roca Res. fuego 1 · Escarabajo de cobre débil a lo eléctrico · Cangrejo de cueva débil a lo eléctrico ·
Rata de socavón Res. tóxico 1 · Escorpión de cavernas Res. tóxico 1 · Hongo de galería Res. tóxico 2 · Ajolote de las grietas débil al fuego ·
Murciélago vampiro débil a la luz (opcional).
