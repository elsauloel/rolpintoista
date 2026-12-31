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

Sin empezar. Propuesta de orden: Shooter, Debuffer, Mago, Support, Warrior, Tanque, Asalto, Summoner (de los más alejados del 50 a los más parejos).
