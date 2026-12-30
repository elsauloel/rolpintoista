# Batallitas: el sitio propio del Ajedrez Pintoísta (2026-12-30)

En su sitio el juego se llama **Batallitas** (dueño, 2026-12-30: que nadie llegue al rol buscando «Pintoísta»); en la taberna de la campaña sigue siendo Ajedrez Pintoísta (`AJ_NOMBRE`).

Pedido del dueño: «publicar este mismo jueguito, pero en su propio sitio, y que sea sin login, que la gente lo pueda compartir y jugar». **El juego no se copia**: es el de
`taberna/` y `comun/`; acá va solo la entrada. Lo que se mejora en el juego llega a los dos.

| Archivo | Qué es |
|---|---|
| `index.html`, `portada.css`, `img/` | La portada: jugar contra la compu, jugar contra un amigo. `./?s=<código>` (el enlace que se comparte) va derecho a la mesa |
| (en la portada) 🎵 | El botón de música (dueño, 2026-12-30): suena el tema del menú desde el primer toque; usa `taberna/musica-ajedrez.js` y la misma preferencia que el juego |
| `img/trailer.mp4` | 🎬 El tráiler (lo arma `herramientas/trailer/`, achicado a 720×1280). Se abre encima de la portada y se baja recién al tocarlo |
| `jugar.html` | El juego. **No se edita a mano**: lo arma `herramientas/armar_ajedrez.py` desde `taberna/taberna.html` (saca lo que es de la campaña: `data-campana`, los otros dos juegos y el ☰) |
| `jugar.css` | El ⌂, los avisos sin mesa y los cuadros con los colores del juego |
| `sesion.js` | Reemplaza a `comun/sesion.js`: cuenta **anónima** por navegador y salas por código. Define `AJ_SITIO`, que en `taberna.js` es `SITIO` |
| `firestore.rules` | Permisos del Firebase **propio** del ajedrez (no los de la campaña). Se pegan a mano en su consola |

- **Cada vez que cambia `taberna/taberna.html` o las marcas `?v=`, correr `python3 herramientas/armar_ajedrez.py`** (también renueva las marcas de la portada).
- `FB_CONFIG` en null: se juega solo contra la compu y el botón de invitar dice «muy pronto». Desde el 2026-12-30 tiene el del proyecto propio (`ajedrez-pintoista`, otra cuenta de Google del dueño).
- Salas: `salas/<código de 8 letras>` con `miembros/<uid>` y `momentos/<id>` (la mesa, como en la taberna). No se pueden listar; adentro solo escriben los que entraron. Cada navegador borra las que creó hace más de un día cuando arma otra.
- Arranca en «Por equipos» de dos: si nadie entra por el enlace, ese lugar lo juega la compu. Sin reloj de entrada.
- **El sitio público va aparte y sin rastros del rol** (dueño, 2026-12-30: «que sea un proyecto en sí mismo»): tiene su repositorio propio y privado, `batallitas` (al lado de este), y Cloudflare Pages publica su carpeta `sitio` en cada push a `main`.
  **Al cambiar el juego**: `bash herramientas/publicar_batallitas.sh`, y commit y push allá también. Ese armado saca los comentarios y no copia nada si queda algo que nombre a la campaña.
  La dirección de esta carpeta en GitHub Pages es solo para probar: no se comparte.
- 🇦🇷 **Batallitas va todo en español** (dueño, 2026-12-30): Warrior → Guerrero, Shooter → Tirador, Support → Sanador, Debuffer → Brujo, Summoner → Invocador, Wallnut → Nuez, skill → habilidad, cooldown → espera. En la taberna quedan los nombres de siempre. Lo traduce el armado (`ESPANOL`, en `herramientas/armar_ajedrez.py`) y no copia nada si queda algo en inglés: un texto nuevo con esas palabras va en el código como siempre, y si hay que cambiarle el género («un skill»), se suma ahí la frase. En `ajedrez/` (la prueba) se siguen viendo los nombres viejos, salvo la portada.
- 🎓 **Aprender a jugar** (dueño, 2026-12-30): `jugar.html?practica=1&tutorial=1`, desde la portada. A quien toca «Jugar contra la compu» se le ofrece cada vez (`#primera`), hasta que tilde «No volver a mostrar» (`localStorage` `ajNoMostrar`). El enlace queda siempre en la portada y en el menú de la práctica. `tutorial=2`: 🧰 la segunda parte, las herramientas. `tutorial=3`: 🪤 la tercera, los trucos. El código: `taberna/ajedrez-tutorial.js` y `comun/ajedrez-tutorial.js`.
- Falta: que el consumible del rival y el que está en sigilo no viajen a la pantalla del otro (hoy un tramposo con conocimientos los podría leer: entre amigos no importa).
