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
5. **Programarla** cuando la zona queda aprobada (como las líneas humanoides, en el pool esencial).

## Decisiones (dueño, 2026-12-08)

- **Solo nivel 1** por ahora: «a partir de ahí para arriba se puede subirle los niveles manualmente hasta que tenga tiempo de ir diseñando los
  siguientes niveles».
- **Las zonas y su orden** (las más clásicas y elementales primero; el resto de la lista de abajo queda para después):
  1. 🌲 Bosque · 2. 🕳 Cuevas · 3. ⛰ Montañas · 4. 🏛 Templos, ruinas y templos antiguos (el dueño nombró «templo» y «ruinas y templos antiguos»:
  van juntos salvo que diga otra cosa) · 5. ⚰ Cementerios y criptas · 6. 🚰 Alcantarillas y callejones · 7. 🚀 Nave espacial · 8. 🧚 Bosque feérico ·
  9. 🐸 Pantano, ciénaga y selva (todo junto).

## 🧭 Seguimiento (work in progress del bestiario)

> ▶ **Retomado el 2026-12-09** (dueño). En curso: 🐜 Hormiga soldado (propuesta mandada, falta el visto bueno).

| # | Zona | Abanico | Bestias diseñadas | Programada |
|---|---|---|---|---|
| 1 | 🌲 Bosque | ✅ aprobado (2026-12-08) | 1 de 14 (Jabalí) | 1 (Jabalí) |
| 2 | 🕳 Cuevas | — | — | — |
| 3 | ⛰ Montañas | — | — | — |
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
| Warrior | 🐜 Hormiga soldado ♻ | insecto | mandíbulas, pelea en grupo |
| Tanque | 🐻 Oso pardo joven ✦ | mamífero | mucha vida, zarpazo que aturde |
| Tanque | 🌿 Musgo carnívoro ♻ | planta | agarra y no se mueve |
| Híbrido | 🦌 Ciervo astado ✦ | mamífero | cornada con carrera |
| Liviano | 🐺 Lobo gris ♻ | mamífero | manada: más fuerte junto a otro lobo |
| Liviano | 🦉 Búho cazador ✦ | ave | vuela, ataca desde el sigilo de noche |
| Liviano | 🐝 Avispón ✦ | insecto | vuela, aguijón con veneno, débil al fuego |
| Rango | 🕷 Araña tejedora ✦ | arácnido | telaraña a distancia que atrapa |
| Mago | ✨ Luciérnaga chispeante ♻ | insecto | chispa de luz, destello que ciega |
| Support | 🐝 Abeja obrera ♻ | insecto | miel que cura, zumbido que anima |
| Debuffer | 🐍 Víbora del helecho ✦ | reptil | mordida venenosa |
| Debuffer | 🍄 Hongo de esporas ✦ | hongo | esporas que adormecen |
| Debuffer | 🧚 Duende ladrón ♻ | feérico | roba y se escapa |

Quedan para otras zonas: el Sapo venenoso y el Mosquito (pantano), el Escarabajo pelotero y el Grillo (pradera, más adelante).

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
- **Botín**: sin oro; trofeo **Colmillo de jabalí** (15).
- **Estrategia**: «Warrior. Toma carrera y embiste: cuanto más lejos arranca, más fuerte pega y puede tumbar. Su punto débil: la magia y los
  lugares cerrados (sin carrera no hay embestida).»

**Cómo se programó** (sirve para todas las bestias): `bestia({...})` en `comun/creeps-esenciales.js` — arma y armadura naturales (piezas
`natural: true`), sin equipo del catálogo, sin consumibles ni oro, con trofeo; las habilidades de creep auditadas con otro nombre
(`[['Embestida', 'Carga que derriba'], …]`, el original queda en `nombreOriginal`). Etiquetas `esencial`, `bestiario` y la zona; `datos.bestiario` = la zona.

**Pendiente**: ¿las bestias del bestiario entran también en el «🎲 Creep al azar» del Summoner? Hoy la ficha carga solo el pool de campaña
(`creeps-base.js`), así que todavía no salen.
