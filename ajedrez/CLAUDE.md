# Batallitas: el sitio propio del Ajedrez Pintoísta (2026-12-30)

En su sitio el juego se llama **Batallitas** (dueño, 2026-12-30: que nadie llegue al rol buscando «Pintoísta»); en la taberna de la campaña sigue siendo Ajedrez Pintoísta (`AJ_NOMBRE`).

Pedido del dueño: «publicar este mismo jueguito, pero en su propio sitio, y que sea sin login, que la gente lo pueda compartir y jugar». **El juego no se copia**: es el de
`taberna/` y `comun/`; acá va solo la entrada. Lo que se mejora en el juego llega a los dos.

| Archivo | Qué es |
|---|---|
| `index.html`, `portada.css`, `img/` | La portada: jugar contra la compu, invitar a un amigo. `./?s=<código>` (el enlace que se comparte) va derecho a la mesa |
| `jugar.html` | El juego. **No se edita a mano**: lo arma `herramientas/armar_ajedrez.py` desde `taberna/taberna.html` (saca lo que es de la campaña: `data-campana`, los otros dos juegos y el ☰) |
| `jugar.css` | El ⌂, los avisos sin mesa y los cuadros con los colores del juego |
| `sesion.js` | Reemplaza a `comun/sesion.js`: cuenta **anónima** por navegador y salas por código. Define `AJ_SITIO`, que en `taberna.js` es `SITIO` |
| `firestore.rules` | Permisos del Firebase **propio** del ajedrez (no los de la campaña). Se pegan a mano en su consola |

- **Cada vez que cambia `taberna/taberna.html` o las marcas `?v=`, correr `python3 herramientas/armar_ajedrez.py`** (también renueva las marcas de la portada).
- `FB_CONFIG` en null: se juega solo contra la compu y el botón de invitar dice «muy pronto». Al pegar el `firebaseConfig` del proyecto nuevo se prende solo.
- Salas: `salas/<código de 8 letras>` con `miembros/<uid>` y `momentos/<id>` (la mesa, como en la taberna). No se pueden listar; adentro solo escriben los que entraron. Cada navegador borra las que creó hace más de un día cuando arma otra.
- Arranca en «Por equipos» de dos: si nadie entra por el enlace, ese lugar lo juega la compu. Sin reloj de entrada.
- **El sitio público va aparte y sin rastros del rol** (dueño, 2026-12-30: «compartir este jueguito sin que la gente llegue al proyecto de rol»): se publica en Cloudflare Pages, conectado a este repo, rama `nueva-version`, con
  `python3 herramientas/armar_ajedrez.py --suelto dist batallitas.pages.dev` como comando y `dist` como carpeta. Cada push publica los dos. Ese armado saca los comentarios y avisa («⚠ rastro en…») si algo nombra a la campaña.
  La dirección de esta carpeta en GitHub Pages es solo para probar: no se comparte. Cuando ande la otra, que salte a la nueva.
- Falta: partida guiada para el que nunca jugó; y que el consumible del rival y el que está en sigilo no viajen a la pantalla del otro (hoy un tramposo con conocimientos los podría leer: entre amigos no importa).
