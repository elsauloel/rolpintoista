# ♟️ Programa de balance, héroe por héroe (dueño, 2026-12-31)

Para el Ajedrez Pintoísta / Batallitas. Se estudia **un héroe por vez, a fondo**, en tres pasos:

1. **Conversar**: su estilo de pelea, sus pros y sus contras, su espíritu.
2. **Medir**: cuánto gana, con qué compañeros y consumibles, contra quién sufre.
3. **Ajustar** los números de acuerdo a lo conceptual, **sin cambiarle el espíritu**.

Las reglas no se tocan mientras dura el programa (salvo decisión del dueño), para que las medidas sirvan.

## Punto de partida (2026-12-31, versión `ajedrez1231k`)

Cuántas partidas de cada 100 gana un equipo que lleva a ese héroe contra uno que no lo lleva (compu contra compu, dificultad normal, 750 partidas por héroe con 3, 4 y 5 héroes por lado; error de ±3,5). 50 es parejo.

| Héroe | Gana | Con 3 / 4 / 5 |
|---|---|---|
| Mago | 54 | 51 / 60 / 50 |
| Support | 53 | 51 / 53 / 56 |
| Asalto | 51 | 53 / 48 / 53 |
| Summoner | 50 | 49 / 46 / 56 |
| Tanque | 50 | 51 / 47 / 52 |
| Warrior | 49 | 50 / 56 / 42 |
| Debuffer | 45 | 48 / 44 / 42 |
| Shooter | 43 | 37 / 44 / 48 |

Ojo: la compu no juega como una persona. Usa mal lo que pide pensar más adelante (el Sigilo, la Maldición, el Tiro cargado), así que esos héroes pueden medir peor de lo que rinden en manos de alguien.

## Orden y estado

Orden: Shooter, Debuffer, Mago, Support, Warrior, Tanque, Asalto, Summoner (de los más alejados del 50 a los más parejos).

### 🎯 Shooter: hecho (2026-12-31)
- **Espíritu** (dueño): francotirador paciente. Pega desde donde nadie le llega y castiga al que queda a la vista; de vidrio (5 de vida) y de a un objetivo. Sufre en mapas chicos (con 3 héroes ganaba 37) y contra el Warrior y el Asalto.
- **Medido** (990 partidas cada uno, ±3; partía de 43): Tiro cargado 4 de daño → 56 · vida 6 → 54 · alcance 5 → 52 · disparo 3 → 61.
- **Ajuste**: **Tiro cargado de 3 a 4 de daño** (premia quedarse quieto; lo demás igual). Si resultara mucho en manos de personas (la compu usa mal ese tiro), la alternativa era dejarlo en 3 con espera 1 (sin medir).

### 🐈‍⬛ Debuffer: hecho (2026-12-31)
- **Espíritu** (dueño): el que debilita para que rematen los demás; un brujo que molesta y cuesta sacarse de encima. La Maldición no se toca (dueño: bajarle la espera «va a ser muy explotable»; bien usada rinde mucho, y la compu no la sabe usar: por eso mide bajo).
- **Medido** (990 partidas cada uno, ±3; partía de 46): Maldición espera 1 → 46 · alcance 5 → 46 · suma 2 por golpe → 48 · Raíces 2 de daño → 48 · Raíces espera 1 o alcance 4 → 44 · vida 8 → 51 · ataque de 1 que drena 1 → 37 · ataque de 2 que drena 1 → 61 · **Raíces que drenan 1 → 49** · pegarle al maldito cura 1 al que pega → 50, al Debuffer → 50 · vida 8 + Raíces que drenan → 54 · vida 8 + maldito que cura al que pega → 56 · las tres → 57.
- **Ajuste**: **las Raíces le devuelven 1 de vida** (idea del dueño: el brujo que drena), con la vida en 7; y de yapa **1 de daño a los rivales que estén justo en la línea** (pocos casos; sin medir). Si se sintiera flojo: vida 8 (54).

### 🧙 Mago: hecho, sin cambios (2026-12-31)
- **Espíritu** (dueño): cañón de cristal: mucho daño en área, muy frágil. Se deja como está.
- **Medido**: con el Tirador y el Brujo ya ajustados bajó solo de 54 a **50** (750 partidas, ±3,5). No pide ajuste.

### ✚ Support: hecho, sin cambios (2026-12-31)
- **Espíritu** (dueño): mitad y mitad: cura y da envión. Se deja como está. (Ojo: el Envión no repite una habilidad en espera: no hay «dos Tiros cargados seguidos».)
- **Medido**: **47** (990 partidas, ±3); con 7 de vida caería a 42. La compu planifica mal el Envión: entre personas rinde más.

### 🪓 Warrior: hecho, sin cambios (2026-12-31)
- **Espíritu**: el matón frágil: pega durísimo y cae rápido. Se deja como está (dueño: «Ok, queda»).
- **Medido**: **50** (990 partidas, ±3), pero depende del tamaño: 58 con equipos de 3, 52 con 4, 40 con 5. Vida 7 → 58 (65 / 59 / 50) · mueve 4 → 53 · vida 5 → 41.

### 🛡️ Tanque: hecho (2026-12-31)
- **Espíritu**: el muro que protege a los demás. Su problema era no llegar a ponerse donde hace falta (se movía 2, como los de rango, sin nada para acercarse).
- **Medido** (990 partidas, ±3; partía de 46): **mueve 3 → 52** · vida 12 → 50 · vida 10 → 41.
- **Ajuste** (dueño): **se mueve 3**.

### 🗡️ Asalto: hecho, sin cambios (2026-12-31)
- **Espíritu**: el que se mete atrás a cazar a los frágiles. Se deja como está (dueño).
- **Medido** (ya con el Tanque en 3): **50** (990 partidas, ±3) · vida 8 → 51 · mueve 4 → 49 · vida 6 → 42.

### 🦌 Summoner: hecho, sin cambios (2026-12-31)
- **Espíritu**: el que gana por cantidad: llena el tablero y molesta, pero hay que protegerlo. Se deja como está (dueño), con 6 de vida.
- **Medido** (2.970 partidas, ±2): **45** (Sapo 47 · Lobo 46 · Avispón 42) · vida 7 → 53 · vida 5 → 39 · mueve 3 → 45. Ojo: en la simulación el bicho juega apenas ~1,3 veces por partida (la compu lo invoca poco): entre personas rinde bastante más. Es el número menos confiable.
- **Empujón chico al Avispón** (el bicho que menos rendía; el dueño no quiso darle vida: «mucho movimiento, menos vida»): medidos mueve 5 → 44 · pica 2 → 49 · invocar una ronda antes → 44 · explota al caer, a todos → 44, solo a rivales → 45. **Aplicado: explota al caer, 1 a todos los de al lado** (idea del dueño).

### Programa terminado (2026-12-31)
Cambios aplicados: Tiro cargado 4 (Shooter) · Raíces que drenan 1 y pegan 1 en la línea (Debuffer) · Tanque mueve 3. Sin cambios: Mago, Support, Warrior, Asalto, Summoner.

## Auditoría de consumibles (2026-12-31)
Cómo se midió: `simi.js` (fuera del repo): 1.200 partidas por consumible, un héroe al azar del equipo A lo lleva seguro; ±3. El punto medio de esta prueba es **48**, no 50, porque el que lo lleva sale al azar.

- **Antes**: Bomba 53 · Cuerno 50 · Amuleto 50 · Ankh 50 · Pota 49 · Cepo 48 · Poción de revivir 48 · Agua bendita 47 · **Botella 43** · **Gancho 40**.
- **Botella incendiaria**: ahora hace **1 de daño al caer** a los que estén en sus tres casillas, de cualquier equipo (dueño: «es como una bola de fuego, pero más mala») → **49**.
- **Gancho**: ahora también **trae** a un aliado o a un rival (pregunta «¿Viajar vos o traerlo?»), y al que estaba en sigilo en el camino lo descubre y lo trae. Con la compu usándolo: **44** con lo que quedó programado (en el borrador, 42, y lo mismo trayendo solo aliados). El número es un piso: la compu lo juega sin plan; una persona le saca más. Traer rivales no rompió nada en las simulaciones. Si en mesa resulta demasiado, la idea guardada es acotarlo a traer 2 casillas.
- El resto queda como está.

