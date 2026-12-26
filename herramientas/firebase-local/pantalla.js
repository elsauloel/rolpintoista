// Pruebas de la taberna SIN tocar Firebase de verdad: emulador local (carpeta emu/). `pantalla('GM'|'J1'|'J2')` abre la taberna directo, con sesión y una partida de mentira.
const {chromium} = require('playwright'); const PR = 'demo-rol', A = 'http://127.0.0.1:9099', FS = `http://127.0.0.1:8085/v1/projects/${PR}/databases/(default)/documents`, PID = 'prueba-local';
const SP = __dirname, own = {Authorization: 'Bearer owner', 'content-type': 'application/json'}; let nav, listo;
const val = v => typeof v === 'string' ? {stringValue: v} : typeof v === 'boolean' ? {booleanValue: v} : {integerValue: v};
const pone = (r, o) => fetch(`${FS}/campanas/${PID}${r}`, {method: 'PATCH', headers: own, body: JSON.stringify({fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]))})}).then(async x => { if(!x.ok) throw new Error(await x.text()); });
const idt = (m, b) => fetch(`${A}/identitytoolkit.googleapis.com/v1/${m}`, {method: 'POST', headers: own, body: JSON.stringify(b)}).then(r => r.json());
async function siembra(){
  await fetch(`${A}/emulator/v1/projects/${PR}/accounts`, {method: 'DELETE', headers: own}); await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PR}/databases/(default)/documents`, {method: 'DELETE', headers: own}); const ids = {};
  for(const q of ['GM', 'J1', 'J2']){ const u = await idt(`projects/${PR}/accounts`, {email: q.toLowerCase() + '@prueba.local', password: 'prueba123', emailVerified: true}); ids[q] = u.localId; await idt(`projects/${PR}/accounts:update`, {localId: u.localId, emailVerified: true}); }
  await pone('', {nombre: 'Prueba local', gmUid: ids.GM}); for(const q of ['GM', 'J1', 'J2']) await pone('/miembros/' + ids[q], {nombre: q, gm: q === 'GM', uid: ids[q]});
  for(const q of ['J1', 'J2']){ await pone('/fichas/f' + q, {nombre: 'Blanco ' + q, duenoUid: ids[q]}); await pone(`/fichas/f${q}/partes/general`, {json: JSON.stringify({meta: {dde: 100}}), duenoUid: ids[q]}); }
}
async function pantalla(q, ctx = {}){
  listo = listo || siembra(); await listo; nav = nav || await chromium.launch({args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const c = await nav.newContext({viewport: {width: 1300, height: 760}, ...ctx}), p = await c.newPage(); p.setDefaultTimeout(25000);
  await c.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/, r => r.abort());   // nunca el de verdad
  await c.route(/comun\/sesion\.js/, async r => { const x = await r.fetch(), t = await x.text(), y = t.replace('firebase.initializeApp(FB_CONFIG);', `{ firebase.initializeApp({...FB_CONFIG, projectId: '${PR}'}); firebase.auth().useEmulator('${A}', {disableWarnings: true}); firebase.firestore().useEmulator('127.0.0.1', 8085); }`); if(y === t) throw new Error('sesion.js cambió'); r.fulfill({response: x, body: y}); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => typeof firebase !== 'undefined' && firebase.apps.length); await p.evaluate(e => firebase.auth().signInWithEmailAndPassword(e, 'prueba123').then(() => 1), q.toLowerCase() + '@prueba.local');
  await p.goto('http://localhost:8765/taberna/taberna.html?partida=' + PID); await p.waitForFunction(() => typeof fbMiembro !== 'undefined' && fbMiembro); return p;
}
module.exports = {pantalla, SP, PID};
