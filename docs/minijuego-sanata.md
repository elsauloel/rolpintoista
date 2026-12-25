# 🤥 Sanata — el grupo contra el tabernero

El segundo juego de la taberna (T10 de [`pendientes-taberna.md`](pendientes-taberna.md); aprobado por el dueño el 2026-12-25). Se elige al abrir la
mesa. Comparte con [Tres copas](minijuego-tres-copas.md) la mesa, las tarjetas, la plata y los pagos.

- Reglas puras: `comun/sanata.js` (`Sanata`, probadas en `comun/pruebas.html`). Pantalla: `taberna/sanata.js`, que se engancha en `taberna/taberna.js`.
- La mesa es la misma de Tres copas con `D.juego = 'sanata'`; la mano en curso es `D.fase = 'sanata'` y su paso, `D.sa.paso`
  (`poner` → `gm` → `anuncio` → `voto` → `dados` → `repetir`), y termina en `'fin'`, como siempre. `TC.enJuego(D)` = hay una mano en curso, de cualquiera de los dos.

## Reglas
1. Cada uno pone lo que quiere, **hasta la mitad de lo que tiene en la mesa** (así, al perder el doble, nadie queda debiendo). La casa pone otro tanto.
2. El tabernero tira 3d6 tapados y anuncia un número, cierto o no. Puede sumar un gesto, cierto o para confundir.
3. Votan todos: **le creo** o **¡Sanata!** Mayoría; empate: lo que votó el que más puso (si pusieron igual, el que puso primero).
4. **Le creen**: tiran 3d6 entre todos (con dos, uno tira dos; con más de tres, rotan por mano). Si no llegan, el que más puso elige uno para volver a
   tirar. Llegar o pasarse es ganar. Si ni con un 6 alcanza, termina ahí.
5. **¡Sanata!**: se levantan los dados. Si tenía menos de lo que dijo, ganan; si tenía eso o más, pierden el doble.

Detalles: si le creyeron, sus dados quedan tapados y él decide si los muestra. El que se levanta después de poner deja lo suyo en juego. «⏩ Apurar» hace lo que
falta por el que no contesta (no pone = no juega esa mano). Sin parroquianos.

## Números
- Si le creen, el grupo llega de cada 100 veces: con 11, 73; 12, 62; 13, 49; 14, 35; 15, 23; 16, 13; 17, 6; 18, 2.
- Jugando perfecto los dos lados, la casa se queda con unas 7 de cada 100. Con el plan simple que sugiere el panel del tabernero (nunca menos de 12; con 12 o más, la
  verdad; con menos, mentir 12 casi la mitad de las veces, 13 tres de diez, 14 y 15 el resto), no menos de 3.
- Si el tabernero dijera siempre la verdad, el grupo ganaría unas 42 de cada 100.

## Avivadas (ideas; el dueño prefirió empezar sin ellas, 2026-12-25)
Una por mano para todo el grupo, d20 contra d20 (empate del tabernero):
- **El Vistazo**: antes de votar, ver un dado del tabernero al azar; si lo pescan, deja la mitad de lo que puso (con un solo jugador, un cuarto). Cuentas hechas: parejo.
- **El Manotazo**: tras no llegar, volver a tirar un dado más; si lo pescan, pierden el doble. Conviene solo si faltó muy poco.
- **El Codazo**: antes de votar, un dado del tabernero se vuelve a tirar tapado; si lo pescan, no pueden gritar «¡Sanata!». Sin cuentas.
- **El Cambiazo** (del tabernero): vuelve a tirar en secreto uno suyo; si lo pescan, gana el grupo. Sin cuentas.
