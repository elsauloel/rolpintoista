# El sitio propio del Ajedrez Pintoísta (2026-12-30)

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
- Dominio propio: `python3 herramientas/armar_ajedrez.py --suelto <carpeta vacía> <dominio>` deja el sitio completo (unos 12 MB, casi todo música, que se baja recién al usarla) para subirlo a Cloudflare Pages. En el dominio de Firebase
  Authentication hay que sumar ese dominio a los autorizados.
- Falta: partida guiada para el que nunca jugó; y que el consumible del rival y el que está en sigilo no viajen a la pantalla del otro (hoy un tramposo con conocimientos los podría leer: entre amigos no importa).
