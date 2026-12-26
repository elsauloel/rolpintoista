# Firebase de mentira, para probar sin gastar el cupo

El plan gratis corta todo al pasar 50.000 lecturas o 20.000 escrituras por día (se renueva a la medianoche de California). El 2026-12-26 se llegó al tope y el dueño no pudo jugar:
**las pruebas en pantalla van contra este emulador**, no contra la partida de pruebas de verdad, salvo que haga falta algo que solo está ahí.

1. En una carpeta temporal (no en el repo): copiar `firebase.json` y `firebase/firestore.rules`, `npm init -y`, `npm i firebase-tools@13`.
2. `CI=1 node_modules/.bin/firebase emulators:start --only auth,firestore --project demo-rol` (los proyectos `demo-…` no pueden tocar nada real).
3. Servidor del sitio en el puerto 8765 (`python3 -m http.server 8765`, en la raíz del repo).
4. En el guion de prueba: `const {pantalla} = require('…/pantalla.js')`; `await pantalla('GM' | 'J1' | 'J2')` abre la taberna con sesión y una partida inventada (dos personajes con 100 DDE), con las reglas de verdad.

Por ahora está armado para la taberna. Para el mapa falta sembrar sus datos (tokens, creeps, fichas completas).
