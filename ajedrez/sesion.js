/* =========================================================
   ♟️ LA SESIÓN DEL SITIO DEL AJEDREZ (2026-12-30, dueño: «en su propio sitio, y que sea sin login, que la gente lo pueda compartir y jugar»)
   Reemplaza a comun/sesion.js: mismos nombres, pero sin registro. Cada navegador recibe solo una cuenta anónima de Firebase, para poder volver a su partida.
   - **Firebase propio**, aparte del de la campaña: permisos en ajedrez/firestore.rules, y su propia cuota. Con `FB_CONFIG` en null, se juega solo contra la compu.
   - Una sala por partida: salas/<código>, con `miembros` y `momentos` (la mesa, igual que en la taberna). El código es el enlace: `./?s=<código>`.
   ========================================================= */
const FB_CONFIG = {apiKey: 'AIzaSyBONt1SQ-w3GqWtiPo-6wD3NqfAnF2-Rz8', authDomain: 'ajedrez-pintoista.firebaseapp.com', projectId: 'ajedrez-pintoista', storageBucket: 'ajedrez-pintoista.firebasestorage.app', messagingSenderId: '227128117536', appId: '1:227128117536:web:275c78361fb96ac5a42f45'};   // (no es secreto: lo que protege son los permisos)

window.AJ_SITIO = {
  inicio: './', nombre: 'Batallitas',   // (dueño, 2026-12-30; en la taberna de la campaña sigue siendo «Ajedrez Pintoísta»)
  // Códigos cortos, sin letras que se confundan (ni 0/o, ni 1/l/i).
  codigo(){ const L = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(8)); return [...r].map(x => L[x % L.length]).join(''); },
  enlace: c => new URL('./?s=' + encodeURIComponent(c), location.href).href,
  // La última sala en la que estuvo este navegador: la portada ofrece volver.
  recordar(c){ try{ localStorage.setItem('ajSala', JSON.stringify({c, t: Date.now()})); }catch(_){} },
  ultima(){ try{ const x = JSON.parse(localStorage.getItem('ajSala') || 'null'); return x && Date.now() - x.t < 12 * 3600e3 ? x.c : ''; }catch(_){ return ''; } },
  // Las que creó, para borrar las viejas cuando arma otra (no queda nada tirado en la base).
  mias(){ try{ return JSON.parse(localStorage.getItem('ajMias') || '[]'); }catch(_){ return []; } },
  async barrer(nueva){
    const l = this.mias(), viejas = l.filter(x => Date.now() - x.t > 24 * 3600e3), quedan = l.filter(x => !viejas.includes(x)); quedan.push({c: nueva, t: Date.now()});
    for(const x of viejas.slice(0, 5)){
      try{ const s = fbDb.doc('salas/' + x.c), ms = await s.collection('momentos').get(), lote = fbDb.batch(); ms.forEach(d => lote.delete(d.ref)); lote.delete(s); await lote.commit(); }
      catch(e){ if(e.code !== 'permission-denied') quedan.push(x); }
    }
    try{ localStorage.setItem('ajMias', JSON.stringify([...quedan, ...viejas.slice(5)])); }catch(_){}
  },
};

let FB_CAMPANA = '', fbDb = null, fbUsuario = null, fbMiembro = null, fbPartida = null;
const fbRutaCampana = sub => `salas/${FB_CAMPANA}` + (sub ? '/' + sub : '');
function fbIniciar(){
  if(!window.firebase || !FB_CONFIG) return false;
  if(!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
  fbDb = firebase.firestore();
  return true;
}
function fbEsperarUsuario(){
  return new Promise((res, rej) => {
    const cortar = firebase.auth().onAuthStateChanged(async u => {
      cortar();
      try{ fbUsuario = u || (await firebase.auth().signInAnonymously()).user; res(fbUsuario); }catch(e){ rej(e); }
    });
  });
}
const fbCuentaConfirmada = u => !!u;
