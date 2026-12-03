/* =========================================================
   👑 EL DIRECTOR DEL PROYECTO (2026-12-03, dueño: «andá con la b»)
   La cuenta que audita la Biblioteca (✅ Auditado, ✎ Etiquetas, aprobar propuestas, el 🔔 de lo nuevo en la página de inicio).
   Antes el código la reconocía por su email, escrito acá y en las reglas; como el repo es público, ahora la marca vive en
   Firebase: el documento `director/actual` = {uid}. Las reglas (firebase/firestore.rules, esDuenoProyecto) leen ese mismo
   documento, y solo deja leerlo a la propia cuenta del director: para las demás, leerlo falla y quiere decir «no sos».
   El documento se crea una sola vez (con la cuenta del director, después de pegar las reglas); no se puede cambiar ni
   borrar desde el juego, solo desde la consola de Firebase.

   Director.soy() → lo último que se sabe (sin esperar; si todavía no se revisó, arranca la revisión y dice false).
   Director.revisar(u?) → Promise<bool>: lo revisa (una vez por cuenta) y lo deja guardado para soy().
   ========================================================= */
const Director = (() => {
  let cache = {uid: null, si: false, prom: null};
  const usuario = u => u || (typeof fbUsuario !== 'undefined' ? fbUsuario : null);
  function revisar(u){
    u = usuario(u);
    if(!u || !u.emailVerified || typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return Promise.resolve(false);
    if(cache.uid === u.uid && cache.prom) return cache.prom;
    const c = cache = {uid: u.uid, si: false, prom: null};
    c.prom = firebase.firestore().doc('director/actual').get()
      .then(d => (c.si = !!(d.exists && d.data().uid === u.uid)))
      .catch(() => (c.si = false));
    return c.prom;
  }
  function soy(){
    const u = usuario();
    if(!u || !u.emailVerified) return false;
    if(cache.uid !== u.uid){ revisar(u); return false; }
    return cache.si;
  }
  // Se revisa solo apenas hay una cuenta (así soy() ya sabe cuando se dibuja lo del dueño).
  let intentos = 0;
  (function enganchar(){
    if(typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length){
      firebase.auth().onAuthStateChanged(u => { if(u) revisar(u); });
      return;
    }
    if(++intentos < 120) setTimeout(enganchar, 500);
  })();
  // (para las pruebas: fija lo que se sabe sin leer Firebase)
  const _fijar = (uid, si) => { cache = {uid, si: !!si, prom: Promise.resolve(!!si)}; };
  return {soy, revisar, _fijar};
})();
