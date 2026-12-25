# ♟️ Ajedrez de hexágonos (nombre provisorio) — T13

Diseño en curso (2026-12-26). **No está programado.** Lista: [`pendientes-taberna.md`](pendientes-taberna.md).

## Decidido por el dueño
- Tablero de hexágonos, dos equipos, roles con un ataque y dos skills con cooldown, obstáculos y turnos ágiles.
- **Cada jugador elige una ficha y el GM pone la misma cantidad.**
- **Se apuesta plata**: es un juego de la taberna, con su propio tablero.
- El tanque lleva **Provocar** (taunt), no Empujón. Se suma el **Asalto** ligero: rápido, con sigilo, golpe crítico o veneno.
- Escenarios: **la taberna, el bosque y un templo abandonado**. Los mapas ilustrados los hace el dueño después, con una guía: primero, que funcione.
- Fichitas propias en 3D, vistas picadas desde arriba, dinámicas ([boceto](bocetos/ajedrez-escena.html)).

## Propuesto (falta el ok)
- **Turno**: juegan de a una ficha, alternando equipos (una del grupo, una del GM). En cada ronda juega una vez cada una, en el orden que quiera cada equipo. Mover y después
  una sola cosa: atacar o un skill. 30 s por turno.
- **Sin dados**: daño fijo, a la vista antes de confirmar. Se gana volteando a todo el equipo rival.
- **El borde se cierra**: desde la ronda 7 el anillo de afuera saca 2 por ronda, y avanza uno cada 2 rondas.
- **Obstáculos**: altos (tapan el paso y el tiro) y bajos (tapan solo el paso).
- **La plata**, como en Sanata: cada uno pone lo que quiere, la casa pone otro tanto; si gana el grupo, cobran todos, también los caídos.

Vida · pasos · ataque · alcance:
- **Warrior** 8 · 3 · 2 · 1. *Remolino*: 2 a todos los de al lado (espera 2). *Embestida*: corre hasta 4 en línea y pega 3 (espera 3).
- **Asalto** 6 · 4 · 2 · 1. *Sigilo*: no lo pueden elegir como blanco y su próximo golpe es crítico, +2 (espera 3). *Daga envenenada*: 1, y 1 más en cada una de las dos rondas siguientes (espera 3).
- **Tanque** 12 · 2 · 2 · 1. *Provocar*: los rivales a 2 solo pueden pegarle a él en su próximo turno (espera 3). *Escudo*: él y los de al lado reciben 1 menos por golpe (espera 3).
- **Shooter** 4 · 2 · 2 · 4. *Tiro cargado*: 3 a distancia 5, sin moverse (espera 3). *Salto*: hasta 3, por encima de todo, y todavía puede tirar (espera 3).
- **Mago** 5 · 2 · 2 · 3. *Bola de fuego*: 2 al blanco y a todos los de al lado, también los suyos, a distancia 4 (espera 3). *Teletransporte*: hasta 4, y todavía puede atacar (espera 3).
- **Support** 6 · 3 · 2 · 2. *Curar*: 3 a distancia 3 (espera 2). *Envión*: un aliado que ya jugó vuelve a jugar (espera 4).
- **Debuffer** 6 · 3 · 2 · 3. *Raíces*: 1 y no se mueve en su próximo turno (espera 2). *Silencio*: 1 y no usa skills en su próximo turno (espera 3).

## Balance
`node docs/bocetos/ajedrez-sim.js 4 700` juega partidas al azar (cantidad de fichas por lado, partidas) con `ajedrez-motor.js`, un prototipo de las reglas: la compu elige la jugada
que mejor le parece, sin mirar adelante, así que sirve para detectar roles rotos, no para afinar.

Corrida del 2026-12-26 (cantidad de victorias por rol, equipos al azar): de 3 a 5 fichas por lado todos los roles quedan entre 45 y 58 %, con 23 a 37 jugadas por partida (de 6 a 10
rondas) y sin ventaja clara para el que empieza. **De a uno no es parejo** (tanque 81 %, asalto 74 %, shooter y debuffer 35 %) y de a dos tampoco del todo: con pocos jugadores
conviene que cada uno lleve dos fichas.
