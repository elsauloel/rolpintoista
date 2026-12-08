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
5. **Programarla** cuando la zona queda aprobada (como las líneas humanoides, en el pool esencial).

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

## Pendiente de decidir

- Si cada bestia es una línea de nivel 1 a 5 (como las humanoides) o primero solo el nivel 1 de toda la zona.
