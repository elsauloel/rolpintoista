# 🍺 Tres copas — minijuego de dados de la taberna

En diseño (desde el 2026-12-18). Pedido del dueño: un minijuego de taberna, dinámico, con dados y apuestas, que se pueda jugar 1 a 1 o
en grupo, **por turnos**. De las ideas que se le propusieron (Tres copas, Pulseada, El barril y la Carrera de ratas, descartada porque
necesita tiempo real), eligió **ir a fondo con Tres copas primero**; las otras quedan para después, y se prueban en la mesa para ver
cuál queda.

Primer boceto jugable (una sola pantalla que se pasan, sin Firebase): un artefacto privado de Claude, no está en el repo.

## Reglas (tal como están en el boceto)

- **Entrada**: 5 cada uno al pozo; el tabernero se guarda 1.
- **Tres copas**: 1d20 escondido → ronda de apuestas → 1d12 escondido → ronda → 1d6 a la vista → última ronda.
- **Apuestas**: por turnos, en orden: Pasar / Igualar, Subir (1 o 5), Retirarse (pierde lo puesto). Una ronda termina cuando todos los
  que siguen igualaron o fueron con todo.
- **Invita la casa**: si un dado sale en su máximo, se vuelve a tirar y se suman las dos tiradas.
- **Gana la suma más alta**; empate, se reparte (lo que no se divide, para el tabernero). Si todos se retiran, gana el que queda.
- **Mañas** (una por mano): 👁 Espiar (ves un dado escondido de un rival), 🤞 Mano rápida (volvés a tirar un dado tuyo escondido; si te
  agarran, quedás afuera de la mano y perdés lo apostado), 🗣 Fanfarronear (el que sigue no puede subir).

## Decidido

- **La primera versión va sin mañas** (dueño, 2026-12-18: «estoy medio enroscado con ese tema»). Todo lo de las mañas queda en «Abierto»
  como notas, para pensarlo después.

- **Se apuesta con doblones del espacio (DDE) reales** de la ficha.
- **Parroquianos**: sí, personajes de la taberna que se sientan a jugar (los maneja el GM o juegan solos con su carácter).
- **Por turnos**, no en tiempo real.
- **Los parroquianos juegan solos**, según su personalidad (dueño, 2026-12-18): el GM los sienta y les pone voz, pero no decide sus apuestas.
- **Se puede subir un valor a elección** (dueño, 2026-12-18), además de los botones rápidos. Ya está en el boceto.
- **Los dados se ven tirar** (dueño, 2026-12-18): animación de verdad y, al salir el máximo, la segunda tirada se ve aparte (en el boceto
  salía ya sumado, por ejemplo un d6 que mostraba 9, y confundía).
- **Más clima**: animaciones, sonido de taberna, la crónica con frases; lo visual se ajusta al programarlo para la compu.

## Abierto

- **Cada maña con su «!»** (dueño, 2026-12-18: no quedaba claro qué hacía Fanfarronear): al lado de cada maña, un botón «!» que
  explica en palabras qué hace, contra qué se tira y qué pasa si sale mal. Ya está en el boceto.
- **Si sale mal una maña** (dueño: «si tenés un stat alto, no hay razón para no jugar la maña siempre»). Propuesta de Claude: (1) **se te
  da vuelta**: si te gana la que le gana a la tuya, su efecto cae sobre vos (Intimidar → ponés vos o te retirás; Engañar → mostrás vos un
  dado; Mano rápida → el que te agarró vuelve a tirar tu mejor dado escondido); (2) **la sospecha**: cada maña de la noche suma una marca y,
  antes de resolver, el tabernero tira 1d20; si sale igual o menos que marcas × 3, te agarra y te echa de la mesa (perdés lo apostado).
- **Las mañas, ¿con stats o sin?** (dueño: Fuerza, Destreza y Especial no son equiparables con la Inteligencia; ideas: un piedra, papel o
  tijera donde cada estilo de personaje tenga su maña —Mano rápida con Destreza, Intimidar con Fuerza, Engañar con Especial—, o sin stats,
  siempre d20 y con ventaja según la situación). Se propusieron A (elección secreta de todos a la vez, el stat solo desempata) y B (sin stats).

- **Las mañas no están probadas**: las inventó Claude (no salen de otro juego). Falta definir contra qué se tira cada una (atributos,
  Percepción, Talentos), si cuestan algo y qué pasa si te agarran (perder la mano, pelea, te echan).
- Dónde se abre: página aparte del ☰ o ventana encima del mapa.
- **El GM y los parroquianos** (dueño, 2026-12-18: «el GM realmente no pierde nada»; idea suya: que el GM nunca pueda apostar más que el
  total de doblones del jugador que menos tiene). Propuesta de Claude, sin decidir:
  - cada parroquiano llega con una **bolsa propia** (fija al sentarse); si la pierde, se levanta;
  - el **tope del dueño** para lo que apueste un parroquiano en una mano: lo que tiene el jugador más pobre de la mesa;
  - que los parroquianos **jueguen solos según su personalidad** (el GM los sienta y les pone voz, pero no decide las apuestas), o que el
    GM tome uno a mano con ese tope;
  - **personalidades** con su forma de apostar y un **tic** que sale en la crónica y delata (o miente) cómo viene su mano: el Prudente, el
    Bocón, la Ventajera, el Timbero, el Borracho, el Rico aburrido (dueño: «me gusta la idea de parroquianos con personalidades»; el
    Borracho **no** pierde el turno: apuesta a lo loco y su tic no sirve para leerlo; el Timbero no se sabe retirar y sube más cuando viene
    ganando);
  - ganarle a un parroquiano puede dar, además de doblones, **un rumor o una pista** (gancho para la historia).
