/* =========================================================
   🕊️ MENSAJES SECRETOS ENTRE USUARIOS (2026-11-22, dueño: «ofrecer la opción de mandar mensajes secretos entre usuarios, ya sea
   jugadores o GM… que el mensaje le aparezca al receptor con una especie de botón flotante tipo notificación de WhatsApp, tanto en el
   mapa como en la ficha». Decisiones (a)–(g) en docs/cola-de-pruebas.md).

   Lo usan el mapa, la ficha y GM Tools (lo arranca mesaEscuchar, comun/mesa.js; dentro de los iframes del mapa no hace nada).
   - Mandar: la paloma (ventanita con una casilla por persona, nombrada «Personaje (usuario)» o «GM (usuario)», P392) o la caja de la Mesa:
     texto común + Enter = 📣 a todo el grupo (2026-11-29; una tirada válida se tira igual, tiene prioridad), `/m Nombre texto` = secreto
     (también `/r`), con autocompletado (nombres de personajes y de usuarios; elegir cualquiera lleva siempre a la persona). Se manda a la
     persona (uid), no al personaje.
   - Recibir: en la Mesa de quien lo recibe, con un color propio que brilla (mezclarEnMesa / mesaHtml, los dibuja comun/mesa.js); en la
     Crónica del mapa, con animación (window.mensajesCronica, vtt-hexgrid/js/16, que dibuja cronicaHtml); y el 🕊️ flotante abajo a la
     derecha con el globito rojo de los sin leer, que late al llegar uno. Tocándolo: las conversaciones, de más viejo a más nuevo, y una
     caja para responder. Quien manda ve lo suyo ahí (nunca en la Mesa general).
   - Privacidad: campanas/<id>/mensajes/<id> lo leen solo `lectores` (quien manda + quienes reciben): lo imponen las reglas de Firestore,
     el GM no puede leer lo que se mandan dos jugadores. Para que el GM pueda borrarlos sin leerlos, cada mensaje deja su id en
     campanas/<id>/mensajes_indice/<id> = {cuando} (solo la fecha), que lee y borra solo el GM.
   - Registro: se borran cuando el GM limpia el registro (🗑 de la Mesa: todos; 🆕 Registro nuevo: los de antes del combate anterior,
     igual que las tiradas). No se borran solos.
   - Sin sonido (queda para la música).
   Necesita sesion.js (fbDb, fbUsuario, fbMiembro, fbRutaCampana); usa toast y Confirmar si están.
   ========================================================= */
const Mensajes = (() => {
  const TEXTO_MAX = 1000, PARA_MAX = 20, CRONICA_MS = 20000;
  // Lo nuevo del 2026-11-29 (chats de grupo con nombre, archivar en todas tus compus, borrar lo tuyo) necesita reglas nuevas: sin ellas, lo de antes
  // anda igual y esto avisa.
  const AVISO_NUEVAS = '🕊️ Para esto faltan pegar las reglas nuevas de Firestore de los mensajes (el nombre de los chats de grupo, archivar en todas tus compus y borrar lo tuyo): avisale al dueño de la partida que las pegue en la consola de Firebase (firebase/firestore.rules). Lo demás de los mensajes anda igual.';
  const AVISO_REGLAS = '🕊️ Faltan pegar las reglas de Firestore de los mensajes: avisale al dueño de la partida que las pegue en la consola de Firebase (firebase/firestore.rules). Hasta entonces no se pueden mandar ni leer.';
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const avisar = t => { if(typeof toast === 'function') toast(t); };
  const ms = t => !t ? 0 : typeof t.toMillis === 'function' ? t.toMillis() : t instanceof Date ? t.getTime() : (Number(t) || 0);

  /* ---------- Lo puro (probado en comun/pruebas.html) ---------- */

  // Las personas a las que se les puede escribir: cada miembro menos uno mismo, con sus personajes. El GM primero.
  function personas(miembros, fichas, yo){
    const fs = (fichas || []).filter(f => f && f.duenoUid);
    return (miembros || []).filter(m => m && m.uid && m.uid !== yo).map(m => ({
      uid: m.uid, nombre: String(m.nombre || '?').trim() || '?', gm: m.gm === true,
      personajes: [...new Set(fs.filter(f => f.duenoUid === m.uid).map(f => String(f.nombre || '').trim()).filter(Boolean))],
    })).sort((a, b) => (b.gm - a.gm) || a.nombre.localeCompare(b.nombre, 'es'));
  }
  // Cómo se nombra a alguien en los mensajes (P392, 2026-11-29, dueño: «primero el nombre de su personaje y entre paréntesis el del usuario»):
  // «Larry (ElSaulo)»; el GM, «GM (usuario)»; sin personaje, el usuario solo. Con más de un personaje, el principal: el primero de la lista (P392).
  // Una sola regla para todo: la conversación, la lista, el aviso flotante, la Mesa, la Crónica y las sugerencias de /m.
  function rotulo(p){
    if(!p) return '?';
    if(p.grupo) return p.nombre;
    const n = String(p.nombre || '?');
    if(p.gm) return `GM (${n})`;
    return p.personajes && p.personajes.length ? `${p.personajes[0]} (${n})` : n;
  }
  // Los personajes que no entran en el rótulo (los demás de quien tiene más de uno; los del GM, todos).
  const otrosPersonajes = p => !p || !p.personajes ? [] : p.gm ? p.personajes : p.personajes.slice(1);
  // El nombre para mostrar de un uid: su rótulo si está en la partida; si no (se fue), lo que quedó guardado en el mensaje.
  function nombreDe(uid, pers, alt){
    const p = (pers || []).find(x => x && x.uid === uid);
    return p ? rotulo(p) : (String(alt || '').trim() || '?');
  }
  // 📣 Todo el grupo (2026-11-24, P285.1): el mensaje público. No es una persona: va a la Mesa de todos (colección `tiradas`, desde 'publico').
  // Desde el 2026-11-29 se manda escribiendo directo en la caja de la Mesa (sin comando); `/m Todos` ya no existe (dueño: «nadie se llegó a
  // acostumbrar»): si alguien lo escribe, `todosViejo` lo reconoce y la caja avisa cómo se hace ahora (P400).
  const GRUPO = '*grupo*';
  const ALIAS_GM = ['GM', 'Master'];
  // Cada nombre que sirve para elegir a alguien: el del usuario y el de cada personaje.
  function candidatos(pers){
    const out = [];
    (pers || []).forEach(p => {
      out.push({uid: p.uid, nombre: p.nombre, tipo: 'usuario', persona: p});
      p.personajes.forEach(n => out.push({uid: p.uid, nombre: n, tipo: 'personaje', persona: p}));
      // 👑 Al GM también se lo nombra «GM» o «Master» (dueño, 2026-12-03, P419 8: «/m gm, /m master»).
      if(p.gm) ALIAS_GM.forEach(n => out.push({uid: p.uid, nombre: n, tipo: 'gm', persona: p}));
    });
    return out;
  }
  // ¿Lo que sigue a «/m » es el viejo «Todos» / «Todo el grupo»? → el texto que venía después ('' si no había), o null si no.
  function todosViejo(resto){
    const m = /^\s*(todo el grupo|todos)(?=$|[\s:,])[\s:,]*([\s\S]*)$/i.exec(String(resto || ''));
    return m ? m[2].trim() : null;
  }
  // Qué hacer con lo escrito en la caja de la Mesa (2026-11-29, dueño): 'vacio'; 'tirada' (una fórmula válida, tiene prioridad aunque fuera
  // «1d20» con intención de mensaje); 'comando' (/m o /r); 'barra' (empieza con «/» pero no es un comando: se avisa, no se manda a todos, P400);
  // 'publico' (cualquier otro texto: 📣 a todo el grupo). `esTirada(texto)` = parseDados.
  function queHacer(texto, esTirada){
    const t = String(texto || '').trim();
    if(!t) return 'vacio';
    if(typeof esTirada === 'function' && esTirada(t)) return 'tirada';
    if(comando(t)) return 'comando';
    if(t[0] === '/') return 'barra';
    return 'publico';
  }
  // Lo que sugiere el autocompletado para las primeras letras (del nombre entero o de cualquiera de sus palabras).
  function sugerencias(pers, frag, max){
    const f = norm(frag).trim();
    const vistos = new Set();
    return candidatos(pers).filter(c => {
      const n = norm(c.nombre);
      if(f && !n.startsWith(f) && !n.split(/\s+/).some(w => w.startsWith(f))) return false;
      // Una sola fila por persona (dueño, 2026-11-24: con que aparezca «Larry (ElSaulo)» una sola vez, alcanza; se encuentra por cualquiera de los dos nombres).
      const k = c.uid;
      if(vistos.has(k)) return false;
      vistos.add(k);
      return true;
    }).sort((a, b) => (norm(a.nombre).startsWith(f) ? 0 : 1) - (norm(b.nombre).startsWith(f) ? 0 : 1)).slice(0, max || 8);
  }
  // ¿Es un comando de mensaje? `/m` o `/r` (mayúscula o minúscula), solo o seguido de un espacio. → {cmd: 'm'|'r', resto} o null.
  // 👑 `/gm texto` y `/master texto` (dueño, 2026-12-03, P419 8) = `/m GM texto`: secreto al GM (`alGM: true`).
  function comando(texto){
    const m = /^\s*\/(m|r)(?:\s([\s\S]*))?$/i.exec(String(texto || '')) || /^\s*\/(gm|master)(?:[\s:,]([\s\S]*))?$/i.exec(String(texto || ''));
    if(!m) return null;
    const cmd = m[1].toLowerCase(), resto = (m[2] || '').replace(/^\s+/, '');
    if(cmd === 'gm' || cmd === 'master') return {cmd: 'm', resto: 'GM' + (resto ? ' ' + resto : ''), alGM: true};
    return {cmd, resto};
  }
  // `/m Nombre texto` → {persona, por, texto} (el nombre más largo que calce), {ambiguo, opciones} o {persona: null}. null si no es comando.
  // `/r texto` (P285.2, 2026-11-24): responde al último que me escribió, sin nombre → {responder: true, persona (o.ultimo, o null), texto}.
  // o = {ultimo: la persona del último que me escribió}.
  function parsear(texto, pers, o){
    const c = comando(texto);
    if(!c) return null;
    const resto = c.resto;
    if(c.cmd === 'r'){
      // P318.4 (dueño, 2026-11-24: «habría que corregirlo»): si después de /r viene el nombre de alguien de la partida, no va como texto: se
      // le responde a esa persona (sin el nombre en el mensaje). Si no, al último que me escribió.
      const n = calzar(resto, pers);
      if(n && n.persona) return {responder: true, persona: n.persona, porNombre: true, texto: n.texto, resto};
      return {responder: true, persona: (o && o.ultimo) || null, texto: resto.trim(), resto};
    }
    return calzar(resto, pers) || {persona: null, texto: '', resto, alGM: !!c.alGM || ALIAS_GM.some(n => norm(n) === norm(resto.split(/[\s:,]/)[0] || ''))};
  }
  // El nombre más largo (de persona o personaje) con el que empieza `resto` → {persona, por, texto, resto}, {ambiguo…} o null si no calza ninguno.
  function calzar(resto, pers){
    const calzan = candidatos(pers).filter(k => {
      const n = k.nombre;
      return n && resto.length >= n.length && norm(resto.slice(0, n.length)) === norm(n) && (resto.length === n.length || /[\s:,]/.test(resto[n.length]));
    });
    if(!calzan.length) return null;
    const largo = Math.max(...calzan.map(k => k.nombre.length));
    const mejores = calzan.filter(k => k.nombre.length === largo);
    const uids = [...new Set(mejores.map(k => k.uid))];
    if(uids.length > 1) return {persona: null, ambiguo: true, opciones: mejores, texto: '', resto};
    return {persona: mejores[0].persona, por: mejores[0], texto: resto.slice(largo).replace(/^[\s:,]+/, '').trim(), resto};
  }
  // Para el autocompletado: lo que se está escribiendo del nombre (puede ser ''), o null si no hay que sugerir nada.
  function fragmento(texto, pers){
    if(!/^\s*\/m\s/i.test(String(texto || ''))) return null;   // (el /r no lleva nombre)
    const p = parsear(texto, pers);
    if(p && p.persona && p.resto.length > p.por.nombre.length) return null;   // ya eligió y siguió escribiendo el mensaje
    return p ? p.resto : null;
  }
  // 💬 La ayuda de comandos de la caja de la Mesa (dueño, 2026-11-29: «al hacer clic en la caja de texto, que se despliegue un menú hacia arriba
  // mostrando los comandos posibles»). Cada línea: `clave` (lo que hay que empezar a escribir), `partes` (lo que se ve en letra de código y, al
  // tocarlo, lo que queda en la caja) y `txt`. Solo lo que de verdad existe: el texto común (📣 a todos, 2026-11-29), las fórmulas de `parseDados`
  // (comun/tiradas.js), /m y /r. Una línea sin `partes` es solo texto (sin botón).
  const AYUDA = [
    {ico: '✍', clave: '', partes: [], txt: 'Escribí y apretá Enter: mensaje a todo el grupo'},
    {ico: '🎲', clave: '', partes: [{ver: '2d6+3', ins: '2d6'}], txt: 'tirar dados: cuántos, «d», las caras y lo que se suma o se resta'},
    {ico: '🎲', clave: '', partes: [{ver: '1d20', ins: '1d20'}, {ver: '3d8-2', ins: '3d8-2'}, {ver: '1d6+1d4', ins: '1d6+1d4'}], txt: 'otros ejemplos'},
    {ico: '🕊️', clave: '/m', partes: [{ver: '/m Nombre texto', ins: '/m '}], txt: 'mensaje secreto a una persona (su nombre o el de su personaje)'},
    {ico: '👑', clave: '/gm', alt: ['/master'], partes: [{ver: '/gm texto', ins: '/gm '}, {ver: '/master texto', ins: '/master '}], txt: 'mensaje secreto al GM (también /m GM o /m Master)'},
    {ico: '↩', clave: '/r', partes: [{ver: '/r texto', ins: '/r '}], txt: 'responderle al último que te escribió'},
  ];
  // Qué líneas mostrar para lo que hay escrito: todas con la caja vacía; con «/», «/m» o «/r» (sin espacio), los comandos que empiezan así;
  // con cualquier otra cosa, ninguna (se cierra). Con «/m » ya manda el autocompletado de nombres.
  function ayudaLineas(texto){
    const t = String(texto || '').replace(/^\s+/, '').toLowerCase();
    if(!t) return AYUDA.slice();
    if(!/^\/\S*$/.test(t)) return [];
    return AYUDA.filter(a => a.clave && [a.clave, ...(a.alt || [])].some(k => k.startsWith(t)));
  }
  // El documento que se guarda (sin `cuando`). Tira un Error con el motivo si no se puede mandar.
  function armarDoc(yo, yoNombre, para, texto){
    const t = String(texto || '').trim();
    if(!t) throw new Error('Escribí el mensaje.');
    if(t.length > TEXTO_MAX) throw new Error(`El mensaje es muy largo (máximo ${TEXTO_MAX} letras).`);
    const vistos = new Set(), lista = [];
    (para || []).forEach(p => { if(p && p.uid && p.uid !== yo && !vistos.has(p.uid)){ vistos.add(p.uid); lista.push(p); } });
    if(!lista.length) throw new Error('Elegí a quién se lo mandás.');
    if(lista.length > PARA_MAX) throw new Error(`Como mucho ${PARA_MAX} personas por mensaje.`);
    const uids = lista.map(p => p.uid);
    return {de: yo, deNombre: String(yoNombre || '?').slice(0, 40), para: uids, paraNombres: lista.map(p => String(p.nombre || '?').slice(0, 40)),
      lectores: [yo, ...uids], texto: t, leidoPor: [yo]};
  }
  // 📣 El mensaje público: una línea de la Mesa (colección `tiradas`, sin reglas nuevas) que ven todos los de la partida. Sin `cuando`.
  function armarPublico(yo, yoNombre, texto){
    const t = String(texto || '').trim();
    if(!t) throw new Error('Escribí el mensaje.');
    if(t.length > TEXTO_MAX) throw new Error(`El mensaje es muy largo (máximo ${TEXTO_MAX} letras).`);
    return {uid: yo, jugador: String(yoNombre || '?').slice(0, 60), quien: '', origen: '📣 Mensaje a todo el grupo', formula: '', rolls: [], mod: 0, total: 0,
      desde: 'publico', texto: t};
  }
  // Quién me escribió último (un mensaje secreto en el que estoy en `para`) → su uid, o ''.
  function ultimoQueMeEscribio(lista, yo){
    let u = '', t = -1;
    (lista || []).forEach(m => { if(m && m.de !== yo && (m.para || []).includes(yo) && ms(m.cuando) >= t){ t = ms(m.cuando); u = m.de; } });
    return u;
  }
  // Los públicos de otros que llegaron después de `visto` (ms).
  const publicosNoLeidos = (pubs, yo, visto) => (pubs || []).filter(m => m && m.uid !== yo && ms(m.cuando) > (Number(visto) || 0)).length;
  const sinLeer = (m, yo) => !!(m && m.de !== yo && Array.isArray(m.para) && m.para.includes(yo) && !(Array.isArray(m.leidoPor) && m.leidoPor.includes(yo)));
  /* 👥 Chats de grupo, archivar y borrar lo propio (2026-11-29, cola «🕊️ Varias conversaciones a la vez», propuesta aprobada el 2026-11-24, P318, P419).
     Una conversación es el grupo de personas que lee el mensaje (`lectores`): de a dos, la clave es el uid del otro (como siempre); de tres o más,
     un chat de grupo con clave «g:» + los uids ordenados. Así un mensaje a varios y sus respuestas (a todos los del chat) quedan juntos. */
  const participantes = m => !m ? [] : [...new Set((Array.isArray(m.lectores) && m.lectores.length ? m.lectores : [m.de, ...(m.para || [])]).filter(Boolean))];
  const claveGrupo = uids => 'g:' + [...new Set((uids || []).filter(Boolean))].sort().join(',');
  const esClaveGrupo = k => /^g:/.test(String(k || ''));
  // Los uids de una clave: de a dos, el otro; de grupo, todos (con uno mismo); el 📣, ninguno.
  const uidsDeClave = k => esClaveGrupo(k) ? k.slice(2).split(',').filter(Boolean) : (k && k !== GRUPO ? [k] : []);
  // La conversación de un mensaje para `yo`: '' si no estoy (o si no hay nadie más).
  function claveDe(m, yo){
    const ps = participantes(m);
    if(!ps.includes(yo)) return '';
    const otros = ps.filter(u => u !== yo);
    return otros.length === 0 ? '' : otros.length === 1 ? otros[0] : claveGrupo(ps);
  }
  // El id del documento del nombre de un chat (`mensajes_chats/<id>`): un resumen de la clave, para no dejar los uids a la vista en el índice del GM.
  function idChat(clave){
    const str = String(clave || '');
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for(let i = 0; i < str.length; i++){ const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'chat-' + (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
  }
  const esIdChat = id => /^chat-/.test(String(id || ''));
  // «A, B y vos» (o «A y vos»).
  const yVos = nombres => (nombres || []).length ? nombres.join(', ') + ' y vos' : 'vos';
  // El nombre que se le puso a un chat (de `chats` = [{miembros, nombre}]), o ''.
  const nombreChatDe = (clave, chats) => { const c = (chats || []).find(x => x && Array.isArray(x.miembros) && claveGrupo(x.miembros) === clave); return c ? String(c.nombre || '').trim() : ''; };
  // El nombre de un chat al ponérselo: sin espacios de más, hasta 40 letras ('' = sin nombre).
  const nombreChatLimpio = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  // Las conversaciones de `yo`: una por grupo de personas (de a dos o de grupo). → [{uid (= clave), clave, tipo: 'dos'|'grupo', otros, integrantes,
  // nombreChat, nombre, msgs (de más viejo a más nuevo), noLeidos, ultima, ultimo}] (lo más reciente primero). `chats`: los nombres puestos.
  function conversaciones(lista, yo, pers, chats){
    const conv = new Map(), alt = {};
    (lista || []).forEach(m => {
      if(!m) return;
      if(m.de && m.deNombre) alt[m.de] = alt[m.de] || m.deNombre;
      (m.para || []).forEach((u, i) => { if((m.paraNombres || [])[i]) alt[u] = alt[u] || m.paraNombres[i]; });
      const k = claveDe(m, yo);
      if(!k) return;
      if(!conv.has(k)) conv.set(k, {uid: k, clave: k, tipo: esClaveGrupo(k) ? 'grupo' : 'dos', otros: esClaveGrupo(k) ? uidsDeClave(k).filter(u => u !== yo) : [k], msgs: [], noLeidos: 0, ultima: 0});
      const c = conv.get(k);
      c.msgs.push(m);
      if(sinLeer(m, yo)) c.noLeidos++;
    });
    const lst = [...conv.values()];
    lst.forEach(c => {
      c.msgs.sort((a, b) => ms(a.cuando) - ms(b.cuando));
      c.ultimo = c.msgs[c.msgs.length - 1] || null;
      c.ultima = c.ultimo ? ms(c.ultimo.cuando) : 0;
      nombrarConv(c, pers, chats, alt);
    });
    return lst.sort((a, b) => b.ultima - a.ultima);
  }
  function nombrarConv(c, pers, chats, alt){
    c.integrantes = c.otros.map(u => nombreDe(u, pers, (alt || {})[u])).sort((a, b) => a.localeCompare(b, 'es'));
    c.nombreChat = c.tipo === 'grupo' ? nombreChatDe(c.clave, chats) : '';
    c.nombre = c.tipo === 'grupo' ? (c.nombreChat || yVos(c.integrantes)) : c.integrantes[0] || '?';
    return c;
  }
  // Una conversación vacía (para abrir una que todavía no tiene mensajes).
  const convVacia = (clave, yo, pers, chats) => nombrarConv({uid: clave, clave, tipo: esClaveGrupo(clave) ? 'grupo' : 'dos',
    otros: esClaveGrupo(clave) ? uidsDeClave(clave).filter(u => u !== yo) : [clave], msgs: [], noLeidos: 0, ultima: 0, ultimo: null}, pers, chats);
  // La línea con lo último de una conversación: «Vos: …» / en un grupo «Fulano: …» / de a dos, el texto solo.
  function ultimaLinea(c, yo, pers, max){
    const m = c && c.ultimo;
    if(!m) return '';
    const de = m.de !== undefined ? m.de : m.uid;
    const quien = de === yo ? 'Vos: ' : (c.tipo === 'dos' ? '' : nombreDe(de, pers, m.deNombre || m.jugador) + ': ');
    const t = quien + String(m.texto || '').replace(/\s+/g, ' ').trim(), tope = max || 60;
    return t.length > tope ? t.slice(0, tope - 1) + '…' : t;
  }
  // 📦 Archivar (cada uno para sí): `archivo` = {clave: la hora del último mensaje cuando se archivó}. Queda escondida mientras no llegue nada más
  // nuevo que eso; al llegar algo, vuelve sola. (Se guarda la hora del último mensaje y no «ahora», así un reloj corrido no esconde lo que llega.)
  const archivada = (c, archivo) => !!(c && c.ultima > 0 && archivo && Object.prototype.hasOwnProperty.call(archivo, c.clave) && c.ultima <= (Number(archivo[c.clave]) || 0));
  // La lista de la paloma en partes: 👥 los chats de grupo, 🔒 los de a dos, y las archivadas aparte (cada una, lo más reciente arriba).
  function partes(convs, archivo){
    const out = {grupos: [], dos: [], archivadas: []};
    (convs || []).forEach(c => { if(archivada(c, archivo)) out.archivadas.push(c); else (c.tipo === 'grupo' ? out.grupos : out.dos).push(c); });
    return out;
  }
  // El archivo al día: sin las claves que ya no hacen falta (tope de 300, las más nuevas).
  function archivoPoner(archivo, clave, hora){
    const a = {...(archivo || {})};
    if(hora === null) delete a[clave]; else a[clave] = Number(hora) || 0;
    const ks = Object.keys(a);
    if(ks.length > 300) ks.sort((x, y) => a[x] - a[y]).slice(0, ks.length - 300).forEach(k => delete a[k]);
    return a;
  }
  // La conversación del último mensaje secreto que me llegó (la de `/r`): '' si no me llegó ninguno.
  function ultimaConversacion(lista, yo){
    let k = '', t = -1;
    (lista || []).forEach(m => { if(m && m.de !== yo && participantes(m).includes(yo) && ms(m.cuando) >= t){ t = ms(m.cuando); k = claveDe(m, yo); } });
    return k;
  }
  // 🗑 ¿Puedo borrar este mensaje? El propio, siempre (P419); el GM, cualquiera que vea. `m` secreto ({de}) o 📣 ({uid}).
  const puedeBorrar = (m, yo, gm) => !!(m && yo && (gm || (m.de !== undefined ? m.de : m.uid) === yo));
  const noLeidos = (lista, yo) => (lista || []).filter(m => sinLeer(m, yo)).length;
  // Las filas de la Mesa con los mensajes secretos que puedo ver (los que ME llegaron y los que mandé: P285, 2026-11-24), mezcladas por hora con
  // las tiradas (que vienen de la más nueva a la más vieja). Si la Mesa ya muestra su tope de tiradas, solo los mensajes desde la más vieja que se
  // ve (así no se amontonan los de hace días). Los 📣 públicos ya vienen entre las tiradas: se marcan como mensaje (no son una acción ni se animan).
  function mezclarEnMesa(docs, lista, yo, tope){
    docs = (docs || []).map(d => d && !d._mensaje && (d.data() || {}).desde === 'publico' ? {id: d.id, _mensaje: true, _publico: true, data: o => d.data(o)} : d);
    const mios = (lista || []).filter(m => m && (m.de === yo || (m.para || []).includes(yo)));
    if(!mios.length) return docs;
    const hora = d => ms((d.data({serverTimestamps: 'estimate'}) || {}).cuando);
    const desde = docs.length && docs.length >= (tope || 30) ? hora(docs[docs.length - 1]) : 0;
    const pseudo = mios.filter(m => ms(m.cuando) >= desde).map(m => ({id: 'msj-' + m.id, _mensaje: true, data: () => ({...m, desde: 'mensaje', mensajeId: m.id})}));
    return [...docs, ...pseudo].sort((a, b) => hora(b) - hora(a));
  }
  const tambienPara = (m, yo, pers) => (m.para || []).map((u, i) => u === yo ? null : nombreDe(u, pers, (m.paraNombres || [])[i])).filter(Boolean);
  const paraTxt = (m, pers) => (m.para || []).map((u, i) => nombreDe(u, pers, (m.paraNombres || [])[i])).join(', ');
  // La fila de la Mesa de un mensaje secreto: uno que me llegó o uno que mandé yo. `pers` (Mensajes.personas): para nombrar con el rótulo.
  // `chats`: los nombres puestos a los chats de grupo (si el mensaje es de uno con nombre, se dice en cuál).
  function mesaHtml(t, yo, pers, chats){
    const k = claveDe(t, yo), nc = esClaveGrupo(k) ? nombreChatDe(k, chats) : '';
    const en = nc ? ` <span class="msj-mesa-chat">👥 en «${e(nc)}»</span>` : '';
    if(t.de === yo){
      return `<div class="msj-mesa-tit">🕊️ Tu mensaje secreto para <b>${e(paraTxt(t, pers) || '?')}</b>${en}</div>` +
        `<div class="msj-mesa-txt">${e(t.texto)}</div>` +
        `<div class="msj-mesa-pie">🔒 Solo lo ven ustedes · tocá para abrir la conversación</div>`;
    }
    const otros = tambienPara(t, yo, pers);
    return `<div class="msj-mesa-tit">🕊️ Mensaje secreto de <b>${e(nombreDe(t.de, pers, t.deNombre))}</b>${en}</div>` +
      `<div class="msj-mesa-txt">${e(t.texto)}</div>` +
      `<div class="msj-mesa-pie">🔒 Solo lo ves vos${otros.length ? ` (y ${e(otros.join(', '))})` : ''} · tocá para responder</div>`;
  }
  // La fila de la Mesa de un 📣 mensaje a todo el grupo (la ven todos).
  function publicoHtml(t, yo, pers){
    return `<div class="msj-mesa-tit">📣 ${t.uid === yo ? 'Tu mensaje' : `<b>${e(nombreDe(t.uid, pers, t.jugador))}</b>`} a todo el grupo</div>` +
      `<div class="msj-mesa-txt">${e(t.texto)}</div>` +
      `<div class="msj-mesa-pie">👥 Lo ven todos los de la partida · tocá para abrir la conversación del grupo</div>`;
  }
  // La tarjeta de la Crónica (el mapa la redibuja cada medio segundo: las animaciones arrancan en negativo según la edad, así no vuelven a empezar).
  function cronicaHtml(k, m, edad, queda, pers, yoUid){
    const d = -Math.max(0, Number(edad) || 0) + 'ms';
    return `<div class="msj-cronica" data-mensaje-abrir="${e(claveDe(m, yoUid) || m.de)}" data-mensaje-clave="${e(k)}" style="animation-delay:${d},${d};opacity:${queda < 1500 ? Math.max(0.15, queda / 1500) : 1}">
      <button type="button" class="momento-x" data-momento-cerrar="${e(k)}" title="Cerrar (el mensaje queda en el 🕊️)">✕</button>
      <div class="msj-cronica-tit">🕊️ ¡Mensaje secreto!</div>
      <div class="msj-cronica-de">de <b>${e(nombreDe(m.de, pers, m.deNombre))}</b></div>
      <div class="msj-cronica-txt">${e(m.texto)}</div>
      <div class="msj-cronica-pie">🔒 ${esClaveGrupo(claveDe(m, yoUid)) ? 'Solo para los del chat' : 'Solo para vos'} · tocá para responder</div>
    </div>`;
  }

  /* ---------- Estado ---------- */
  let iniciado = false, faltanReglas = false, avisadoReglas = false, primera = true;
  const msgs = new Map();
  const pubs = new Map();   // 📣 los mensajes a todo el grupo (líneas `publico` de la Mesa)
  let primeraPub = true;
  const chats = new Map();   // 👥 los nombres de los chats de grupo en los que estoy (mensajes_chats)
  let faltanNuevas = false, avisadoNuevas = false;
  let archivo = {}, archivoNube = false;   // 📦 lo que archivé: en Firebase (mensajes_archivo/<yo>) o, sin las reglas, en este navegador
  let verArchivadas = false;
  let miembros = [], fichas = [];
  let latirHasta = 0;
  const yo = () => (typeof fbUsuario !== 'undefined' && fbUsuario) ? fbUsuario.uid : '';
  const yoNombre = () => (typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.nombre) || '?';
  const soyGM = () => !!(typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm);
  const lista = () => [...msgs.values()];
  const listaPub = () => [...pubs.values()].sort((a, b) => ms(a.cuando) - ms(b.cuando));
  // Hasta cuándo vi los 📣 públicos (por navegador; no se guarda en Firebase: la Mesa no se edita). Sin dato: desde ahora (lo viejo no cuenta).
  const claveVisto = () => 'msjPublicoVisto:' + (typeof fbRutaCampana === 'function' ? fbRutaCampana('') : '');
  function vistoPub(){
    try{ const v = Number(localStorage.getItem(claveVisto())); if(v) return v; localStorage.setItem(claveVisto(), String(Date.now())); }catch(err){}
    return Date.now();
  }
  function marcarVistoPub(){
    const ult = listaPub().reduce((mx, m) => Math.max(mx, ms(m.cuando)), Date.now());
    try{ localStorage.setItem(claveVisto(), String(ult)); }catch(err){}
  }
  const noLeidosPub = () => publicosNoLeidos(listaPub(), yo(), vistoPub());
  const misPersonas = () => personas(miembros, fichas, yo());
  const persona = uid => misPersonas().find(p => p.uid === uid) || null;
  const etiqueta = rotulo;
  // Debajo del rótulo: los otros personajes, si tiene más de uno (o los del GM).
  const personajesTxt = p => { const o = otrosPersonajes(p); return o.length ? '🎭 ' + o.join(', ') : ''; };
  const nombreUid = (uid, alt) => nombreDe(uid, misPersonas(), alt);
  const listaChats = () => [...chats.values()];
  const misConvs = () => conversaciones(lista(), yo(), misPersonas(), listaChats());
  // 📣 La conversación del grupo, con la misma forma que las otras (para la lista, archivar y la línea con lo último).
  const convGrupo = () => { const ps = listaPub(), u = ps[ps.length - 1] || null; return {uid: GRUPO, clave: GRUPO, tipo: 'publico', nombre: 'Todo el grupo', msgs: ps, ultimo: u, ultima: u ? ms(u.cuando) : 0, noLeidos: noLeidosPub()}; };
  // Cómo se llama una conversación (para avisos y la cabecera): el rótulo de la persona, el nombre del chat o «A, B y vos».
  const nombreConv = k => k === GRUPO ? 'Todo el grupo' : (misConvs().find(c => c.clave === k) || convVacia(k, yo(), misPersonas(), listaChats())).nombre;
  // `mostrar`: se intentó algo nuevo (nombre, archivar, borrar) y no se pudo: desde ahí el cartel queda a la vista en la ventana. Si solo se notó
  // al leer, no se muestra nada (lo de antes anda igual).
  let nuevasMostrar = false;
  function avisoNuevas(mostrar){
    faltanNuevas = true;
    if(!avisadoNuevas){ avisadoNuevas = true; console.warn(AVISO_NUEVAS); }
    if(mostrar) nuevasMostrar = true;
    if(nuevasMostrar) document.querySelectorAll('.msj-aviso-nuevas').forEach(x => { x.hidden = false; });
  }

  function avisoReglas(){
    faltanReglas = true;
    if(!avisadoReglas){ avisadoReglas = true; console.warn(AVISO_REGLAS); }
    document.querySelectorAll('.msj-aviso-reglas:not(.msj-aviso-nuevas)').forEach(x => { x.hidden = false; });
  }
  const esPermiso = err => !!(err && (err.code === 'permission-denied' || /permission/i.test(String(err.message || ''))));

  /* ---------- Estilos ---------- */
  function estilos(){
    if(document.getElementById('mensajes-css')) return;
    const st = document.createElement('style');
    st.id = 'mensajes-css';
    st.textContent = `
@keyframes msj-brillo{0%,100%{box-shadow:0 0 6px 1px rgba(255,62,165,.55),inset 0 0 0 1px rgba(255,214,240,.35)}50%{box-shadow:0 0 18px 5px rgba(255,62,165,.95),inset 0 0 0 1px rgba(255,255,255,.7)}}
@keyframes msj-reflejo{0%{background-position:-160% 0}55%,100%{background-position:260% 0}}
@keyframes msj-entra{0%{transform:translateX(60px) scale(.6);opacity:0;filter:brightness(2.4)}55%{transform:translateX(-6px) scale(1.06);opacity:1;filter:brightness(1.6)}75%{transform:scale(.98)}100%{transform:none;filter:none}}
@keyframes msj-late{0%,100%{transform:scale(1)}20%{transform:scale(1.35)}40%{transform:scale(.92)}60%{transform:scale(1.18)}}
@keyframes msj-boton-late{0%,100%{box-shadow:0 0 0 0 rgba(255,62,165,.0),0 6px 16px rgba(0,0,0,.5)}50%{box-shadow:0 0 0 10px rgba(255,62,165,.35),0 6px 16px rgba(0,0,0,.5)}}
.mesa-tirada.mesa-mensaje{cursor:pointer;color:#fff!important;border:1px solid #ff8fd0!important;border-radius:7px;
  background:linear-gradient(100deg,#7a0f55 0%,#c2187d 45%,#ff5fb8 50%,#c2187d 55%,#5d1478 100%)!important;background-size:260% 100%!important;
  animation:msj-brillo 1.6s ease-in-out infinite,msj-reflejo 3.2s ease-in-out infinite}
.mesa-tirada.mesa-mensaje .msj-mesa-tit{font-weight:700;letter-spacing:.02em}
.mesa-tirada.mesa-mensaje .msj-mesa-txt{margin-top:3px;font-size:13px;line-height:1.35;white-space:pre-wrap;word-break:break-word}
.mesa-tirada.mesa-mensaje .msj-mesa-pie{margin-top:4px;font-size:10.5px;opacity:.85}
.mesa-tirada.mesa-mensaje:hover{filter:brightness(1.12)}
.msj-cronica{position:relative;pointer-events:auto;cursor:pointer;color:#fff;border:2px solid #ffb3e0;border-radius:10px;padding:10px 12px;font-size:13.5px;line-height:1.35;
  background:linear-gradient(100deg,#6d0c4c 0%,#c2187d 42%,#ff7cc6 50%,#c2187d 58%,#4e1170 100%);background-size:260% 100%;
  animation:msj-entra .9s cubic-bezier(.2,.9,.3,1.3) both,msj-brillo 1.4s ease-in-out infinite;transition:opacity .4s}
.msj-cronica::after{content:"";position:absolute;inset:0;border-radius:8px;pointer-events:none;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.38) 50%,transparent 70%);background-size:260% 100%;animation:msj-reflejo 2.6s ease-in-out infinite}
.msj-cronica .momento-x{color:#ffe3f3!important}
.msj-cronica-tit{font-weight:800;font-size:15px;letter-spacing:.03em;text-shadow:0 0 8px rgba(255,255,255,.6);padding-right:18px}
.msj-cronica-de{margin-top:2px;font-size:12.5px}
.msj-cronica-txt{margin-top:5px;background:rgba(0,0,0,.25);border-radius:6px;padding:6px 8px;white-space:pre-wrap;word-break:break-word;max-height:260px;overflow-y:auto}
.msj-cronica-pie{margin-top:5px;font-size:11px;opacity:.9}
#msj-flotante{z-index:44;width:58px;height:58px;border-radius:50%;border:2px solid #ffb3e0;cursor:pointer;font-size:27px;line-height:1;color:#fff;
  background:radial-gradient(circle at 35% 30%,#ff7cc6,#c2187d 60%,#6d0c4c);box-shadow:0 6px 16px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:0}
#msj-flotante[hidden]{display:none}
#msj-flotante.msj-hay{animation:msj-boton-late 1.8s ease-in-out infinite}
#msj-flotante .msj-globo{position:absolute;top:-5px;right:-5px;min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:11px;background:#e5251f;color:#fff;
  font:800 12.5px/22px system-ui,sans-serif;text-align:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.5)}
#msj-flotante .msj-globo[hidden]{display:none}
#msj-flotante .msj-globo.late{animation:msj-late .9s ease-in-out 3}
.msj-fondo{position:fixed;inset:0;z-index:99550;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif}
.msj-caja{background:#221a20;color:#f3e8ee;border:1px solid #6e4a60;border-top:3px solid #ff3ea5;border-radius:12px;box-shadow:0 14px 44px rgba(0,0,0,.65);
  width:min(560px,100%);max-height:calc(100vh - 50px);display:flex;flex-direction:column}
.msj-caja.ancha{width:min(860px,100%);height:min(620px,calc(100vh - 50px))}
.msj-caja header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #4a3442}
.msj-caja header h3{margin:0;font-size:16px;flex:1}
.msj-caja .msj-x{background:none;border:1px solid #6e4a60;color:#f3e8ee;border-radius:6px;cursor:pointer;font-size:14px;padding:2px 9px}
.msj-nota{font-size:12px;color:#d9b9cb;padding:8px 16px 0}
.msj-aviso-reglas{margin:10px 16px 0;padding:8px 10px;border-radius:7px;background:#5a1414;border:1px solid #ff6a6a;color:#fff;font-size:12.5px;line-height:1.4}
.msj-aviso-reglas[hidden]{display:none}
.msj-para{padding:10px 16px;overflow:auto;display:flex;flex-direction:column;gap:6px;max-height:300px}
.msj-para label{display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid #4a3442;border-radius:8px;cursor:pointer;background:#2b2129}
.msj-para label:hover{border-color:#ff8fd0}
.msj-para label.marcado{border-color:#ff3ea5;background:#3a1f33}
.msj-para input{width:17px;height:17px;accent-color:#ff3ea5}
.msj-para .msj-quien{font-weight:700}
.msj-para .msj-pjs{font-size:12px;color:#d9b9cb}
.msj-todos{font-size:12px;color:#ffb3e0;background:none;border:none;cursor:pointer;padding:0 16px;text-align:left;text-decoration:underline}
.msj-caja textarea{margin:8px 16px 0;min-height:86px;resize:vertical;background:#170f15;color:#f3e8ee;border:1px solid #6e4a60;border-radius:8px;padding:8px 10px;font:14px/1.4 system-ui,sans-serif}
.msj-cuenta{font-size:11px;color:#a98c9c;padding:2px 16px 0;text-align:right}
.msj-caja footer{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid #4a3442;margin-top:10px}
.msj-btn{border-radius:7px;padding:7px 16px;font:700 13.5px system-ui,sans-serif;cursor:pointer;border:1px solid #6e4a60;background:#2b2129;color:#f3e8ee}
.msj-btn.si{background:#ff3ea5;border-color:#ff3ea5;color:#1a0712}
.msj-btn:disabled{opacity:.5;cursor:default}
.msj-conv{flex:1;display:flex;min-height:0}
.msj-lista{width:240px;border-right:1px solid #4a3442;overflow:auto;padding:8px}
.msj-lista button{display:block;width:100%;text-align:left;border:1px solid transparent;border-radius:8px;background:none;color:#f3e8ee;padding:8px 10px;cursor:pointer;margin-bottom:4px;font:13px system-ui,sans-serif;position:relative}
.msj-lista button:hover{background:#2b2129}
.msj-lista button.activa{background:#3a1f33;border-color:#ff3ea5}
.msj-lista .msj-l-pjs{display:block;font-size:11.5px;color:#d9b9cb;margin-top:1px}
.msj-lista .msj-l-n{position:absolute;right:8px;top:9px;min-width:19px;height:19px;border-radius:10px;background:#e5251f;color:#fff;font:800 11px/19px system-ui;text-align:center;padding:0 5px}
.msj-lista .msj-l-vacia{font-size:12px;color:#a98c9c;padding:8px}
.msj-hilo{flex:1;display:flex;flex-direction:column;min-width:0}
.msj-hilo-cab{padding:10px 14px;border-bottom:1px solid #4a3442;font-size:13px}
.msj-hilo-cab b{font-size:14.5px}
.msj-hilo-msgs{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.msj-burbuja{max-width:78%;padding:7px 10px;border-radius:12px;font-size:13.5px;line-height:1.38;white-space:pre-wrap;word-break:break-word}
.msj-burbuja.suya{align-self:flex-start;background:#3a2734;border:1px solid #6e4a60;border-bottom-left-radius:3px}
.msj-burbuja.mia{align-self:flex-end;background:linear-gradient(135deg,#c2187d,#8a1360);border:1px solid #ff8fd0;border-bottom-right-radius:3px}
.msj-burbuja .msj-hora{display:block;font-size:10.5px;opacity:.7;margin-top:3px;text-align:right}
.msj-burbuja .msj-tambien{display:block;font-size:10.5px;opacity:.8;margin-bottom:2px}
.msj-hilo-vacio{margin:auto;color:#a98c9c;font-size:13px;text-align:center;padding:20px}
.msj-responder{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #4a3442}
.msj-responder textarea{flex:1;margin:0;min-height:44px;height:44px}
.msj-sug{position:fixed;z-index:99560;background:#221a20;border:1px solid #ff3ea5;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.6);padding:4px;min-width:240px;max-width:360px;font:13px system-ui,sans-serif;color:#f3e8ee}
.msj-sug .msj-sug-tit{font-size:11px;color:#d9b9cb;padding:4px 8px 3px}
.msj-sug button{display:flex;gap:8px;align-items:baseline;width:100%;text-align:left;background:none;border:none;color:inherit;padding:6px 8px;border-radius:6px;cursor:pointer;font:inherit}
.msj-sug button.activa,.msj-sug button:hover{background:#3a1f33}
.msj-sug .msj-sug-a{font-size:11.5px;color:#d9b9cb}
.msj-ayuda{position:fixed;z-index:99560;background:#221A1E;border:1px solid #C98545;border-radius:6px;box-shadow:0 10px 28px rgba(0,0,0,.6);padding:5px 6px 6px;font:12.5px system-ui,sans-serif;color:#EDE3D2;line-height:1.35}
.msj-ayuda .msj-ayuda-tit{font-size:11px;color:#E0A458;padding:2px 4px 4px;font-weight:600}
.msj-ayuda .msj-ayuda-tit span{color:#9A867E;font-weight:400}
.msj-ayuda .msj-ayuda-l{display:flex;gap:7px;padding:3px 4px;align-items:baseline}
.msj-ayuda .msj-ayuda-ico{flex:0 0 18px;text-align:center}
.msj-ayuda button{background:#1A1418;border:1px solid #3B2E34;color:#E0A458;font:12px "Space Mono",monospace;padding:1px 6px;border-radius:4px;cursor:pointer}
.msj-ayuda button:hover,.msj-ayuda button.activa{background:#3B2E34;border-color:#C98545;color:#fff}
.msj-ayuda .msj-ayuda-t{color:#D2C4BA}
.msj-ayuda .msj-ayuda-sola{color:#ffcf5a;font-weight:600;border-bottom:1px solid #3B2E34;padding-bottom:5px;margin-bottom:2px}
.mesa-tirada.mesa-mensaje.mesa-mensaje-mio{animation:none;background:#4a1438!important;border-style:dashed!important}
.mesa-tirada.mesa-publico{cursor:pointer;color:#fff7df!important;border:1px solid #ffcf5a!important;border-left:5px solid #ffcf5a!important;border-radius:7px;background:linear-gradient(100deg,#4a3208,#6e4a0c 60%,#4a3208)!important}
.mesa-tirada.mesa-publico .msj-mesa-tit{font-weight:700;letter-spacing:.02em}
.mesa-tirada.mesa-publico .msj-mesa-txt{margin-top:3px;font-size:13px;line-height:1.35;white-space:pre-wrap;word-break:break-word}
.mesa-tirada.mesa-publico .msj-mesa-pie{margin-top:4px;font-size:10.5px;opacity:.85}
.mesa-tirada.mesa-publico:hover{filter:brightness(1.15)}
@keyframes msj-vibra{0%,100%{transform:none}12%{transform:translateX(-3px) rotate(-9deg)}25%{transform:translateX(3px) rotate(9deg)}37%{transform:translateX(-3px) rotate(-7deg)}50%{transform:translateX(2px) rotate(6deg)}62%{transform:translateX(-2px) rotate(-4deg)}75%{transform:translateX(1px) rotate(2deg)}}
#msj-flotante.msj-vibra{animation:msj-vibra .7s ease-in-out 2}
#msj-flotante.msj-vibra.msj-hay{animation:msj-vibra .7s ease-in-out 2,msj-boton-late 1.8s ease-in-out infinite}
#msj-avisos{z-index:45;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;width:300px}
@keyframes msj-aviso-entra{0%{transform:translateY(14px) scale(.9);opacity:0}100%{transform:none;opacity:1}}
.msj-aviso{pointer-events:auto;cursor:pointer;box-sizing:border-box;width:100%;color:#fff;border:2px solid #ffb3e0;border-radius:12px;padding:9px 12px;font:13px/1.35 system-ui,sans-serif;
  background:linear-gradient(135deg,#c2187d,#6d0c4c);box-shadow:0 8px 24px rgba(0,0,0,.55);animation:msj-aviso-entra .35s ease-out both;transition:opacity .5s,transform .5s}
.msj-aviso.publico{border-color:#ffe29a;background:linear-gradient(135deg,#8a5a0c,#4a3208)}
.msj-aviso.sale{opacity:0;transform:translateY(8px)}
.msj-aviso-tit{font-weight:800;font-size:13.5px}
.msj-aviso-txt{margin-top:3px;opacity:.95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msj-aviso-pie{margin-top:3px;font-size:11px;opacity:.8}
@media (prefers-reduced-motion: reduce){#msj-flotante.msj-vibra,#msj-flotante.msj-vibra.msj-hay{animation:none;outline:3px solid #fff;outline-offset:2px}.msj-aviso{animation:none}}
.msj-lista button.grupo{border-color:#6e5520;background:#2e2412}
.msj-lista button.grupo.activa{border-color:#ffcf5a;background:#45340f}
.msj-burbuja.suya.pub,.msj-burbuja.mia.pub{border-color:#ffcf5a}
.msj-burbuja.mia.pub{background:linear-gradient(135deg,#9a6a10,#6e4a0c)}
.msj-burbuja .msj-de{display:block;font-size:11px;font-weight:700;opacity:.9;margin-bottom:2px}
.msj-inicio{margin:auto;display:flex;flex-direction:column;gap:12px;align-items:stretch;padding:20px;max-width:360px;text-align:center;color:#d9b9cb;font-size:13px}
.msj-inicio .msj-btn{padding:11px 16px;font-size:14.5px}
.msj-inicio .msj-btn.grupo{background:#ffcf5a;border-color:#ffcf5a;color:#2a1c00}
.msj-para label.grupo{border-color:#6e5520;background:#2e2412}
.msj-para label.grupo.marcado{border-color:#ffcf5a;background:#45340f}
.msj-para label.apagado{opacity:.45}
.msj-lista{width:280px}
.msj-sec{font:700 11px system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:#d9b9cb;padding:10px 6px 4px;border-top:1px solid #4a3442;margin-top:6px}
.msj-sec-n{display:inline-block;min-width:16px;height:16px;border-radius:8px;background:#e5251f;color:#fff;font:800 10px/16px system-ui;text-align:center;padding:0 4px;margin-left:4px;text-transform:none}
.msj-lista button b{display:block;padding-right:26px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msj-lista .msj-l-ult{display:block;font-size:11.5px;color:#bfa6b4;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:4px}
.msj-lista button.chat{border-color:#4a3a66;background:#251f33}
.msj-lista button.chat.activa{border-color:#b48cff;background:#33284a}
.msj-arch-tog{display:block;width:100%;text-align:left;background:none!important;border:none!important;border-top:1px solid #4a3442!important;border-radius:0!important;margin-top:8px!important;color:#d9b9cb!important;font:700 12px system-ui,sans-serif!important;padding:10px 6px!important;cursor:pointer}
.msj-archivadas{opacity:.8}
.msj-hilo-cab{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.msj-cab-tit{flex:1;min-width:0}
.msj-cab-btn{border-radius:6px;padding:3px 9px;font:600 12px system-ui,sans-serif;cursor:pointer;border:1px solid #6e4a60;background:#2b2129;color:#f3e8ee;white-space:nowrap}
.msj-cab-btn:hover{border-color:#ff8fd0}
.msj-cab-btn.si{background:#ff3ea5;border-color:#ff3ea5;color:#1a0712}
.msj-nombre-in,.msj-grupo-in{background:#170f15;color:#f3e8ee;border:1px solid #b48cff;border-radius:6px;padding:4px 8px;font:14px system-ui,sans-serif;width:240px}
.msj-grupo-in{display:block;margin:6px 16px 0;width:calc(100% - 32px);box-sizing:border-box}
.msj-hilo-cab .msj-l-pjs{display:block;color:#d9b9cb;font-size:11.5px;margin-top:3px}
.msj-burbuja{position:relative}
.msj-borrar{position:absolute;top:-8px;width:22px;height:22px;border-radius:50%;border:1px solid #6e4a60;background:#221a20;color:#fff;font-size:11px;line-height:1;cursor:pointer;padding:0;opacity:0;transition:opacity .15s}
.msj-burbuja.mia .msj-borrar{left:-10px}
.msj-burbuja.suya .msj-borrar{right:-10px}
.msj-burbuja:hover .msj-borrar,.msj-borrar:focus{opacity:1}
.msj-borrar:hover{border-color:#ff6a6a;background:#5a1414}
.mesa-tirada.mesa-mensaje .msj-mesa-chat{font-weight:600;opacity:.92}`;
    document.head.appendChild(st);
  }

  /* ---------- Firebase ---------- */
  const col = () => fbDb.collection(fbRutaCampana('mensajes'));
  const colIndice = () => fbDb.collection(fbRutaCampana('mensajes_indice'));

  function escuchar(){
    col().where('lectores', 'array-contains', yo()).onSnapshot(snap => {
      faltanReglas = false;
      document.querySelectorAll('.msj-aviso-reglas:not(.msj-aviso-nuevas)').forEach(x => { x.hidden = true; });
      const nuevos = [];
      snap.docChanges().forEach(ch => {
        if(ch.type === 'removed'){ msgs.delete(ch.doc.id); return; }
        const m = {id: ch.doc.id, ...ch.doc.data({serverTimestamps: 'estimate'})};
        if(ch.type === 'added' && !primera && m.de !== yo()) nuevos.push(m);
        msgs.set(m.id, m);
      });
      primera = false;
      alCambiar(nuevos);
    }, err => {
      if(esPermiso(err)) avisoReglas();
      else console.error('Mensajes: no se pudieron leer', err);
    });
  }
  // Los rótulos («Larry (ElSaulo)») salen de miembros y fichas: si cambian, se redibuja la Mesa (solo si cambió algún nombre, no a cada guardado de ficha).
  let claveNombres = '';
  function nombresCambiaron(){
    const k = JSON.stringify(misPersonas().map(p => [p.uid, rotulo(p)]));
    redibujar();
    if(k !== claveNombres){ claveNombres = k; if(typeof mesaRefiltrar === 'function') mesaRefiltrar(); }
  }
  function escucharNombres(){
    fbDb.collection(fbRutaCampana('miembros')).onSnapshot(s => {
      miembros = s.docs.map(d => ({uid: d.id, nombre: d.data().nombre, gm: d.data().gm === true}));
      nombresCambiaron();
    }, err => console.error('Mensajes: miembros', err));
    fbDb.collection(fbRutaCampana('fichas')).onSnapshot(s => {
      fichas = s.docs.map(d => ({duenoUid: d.data().duenoUid, nombre: d.data().nombre}));
      nombresCambiaron();
    }, err => console.error('Mensajes: fichas', err));
  }

  async function enviar(uids, texto){
    let doc;
    const para = uids.map(u => { const p = persona(u); return {uid: u, nombre: p ? p.nombre : '?'}; });
    try{ doc = armarDoc(yo(), yoNombre(), para, texto); }
    catch(err){ avisar(err.message); return false; }
    if(faltanReglas){ avisar(AVISO_REGLAS); return false; }
    const ref = col().doc();
    const lote = fbDb.batch();
    const ahora = firebase.firestore.FieldValue.serverTimestamp();
    lote.set(ref, {...doc, cuando: ahora});
    lote.set(colIndice().doc(ref.id), {cuando: ahora});
    try{ await lote.commit(); return true; }
    catch(err){
      if(esPermiso(err)){ avisoReglas(); avisar(AVISO_REGLAS); }
      else{ console.error('Mensajes: no se pudo mandar', err); avisar('No se pudo mandar el mensaje — revisá la conexión'); }
      return false;
    }
  }
  // 📣 A todo el grupo: una línea de la Mesa (la ven todos, como una tirada; con su propio color).
  async function enviarPublico(texto){
    let doc;
    try{ doc = armarPublico(yo(), yoNombre(), texto); }
    catch(err){ avisar(err.message); return false; }
    try{ await fbDb.collection(fbRutaCampana('tiradas')).add({...doc, cuando: firebase.firestore.FieldValue.serverTimestamp()}); return true; }
    catch(err){ console.error('Mensajes: no se pudo mandar al grupo', err); avisar('No se pudo mandar el mensaje al grupo — revisá la conexión'); return false; }
  }
  function escucharPublicos(){
    fbDb.collection(fbRutaCampana('tiradas')).where('desde', '==', 'publico').onSnapshot(snap => {
      const nuevos = [];
      snap.docChanges().forEach(ch => {
        if(ch.type === 'removed'){ pubs.delete(ch.doc.id); return; }
        const m = {id: ch.doc.id, ...ch.doc.data({serverTimestamps: 'estimate'})};
        if(ch.type === 'added' && !primeraPub && m.uid !== yo()) nuevos.push(m);
        pubs.set(m.id, m);
      });
      primeraPub = false;
      if(nuevos.length){
        if(convAbierta && convSel === GRUPO && document.visibilityState === 'visible') marcarVistoPub();
        else nuevos.forEach(m => avisarLlegada({uid: GRUPO, publico: true, nombre: nombreUid(m.uid, m.jugador), texto: m.texto}));
      }
      redibujar();
    }, err => console.error('Mensajes: no se pudieron leer los mensajes al grupo', err));
  }
  // 👥 Los nombres de los chats de grupo en los que estoy. Sin las reglas nuevas: no hay nombres (los chats andan igual, con «A, B y vos»).
  function escucharChats(){
    fbDb.collection(fbRutaCampana('mensajes_chats')).where('miembros', 'array-contains', yo()).onSnapshot(snap => {
      faltanNuevas = false;
      document.querySelectorAll('.msj-aviso-nuevas').forEach(x => { x.hidden = true; });
      snap.docChanges().forEach(ch => { if(ch.type === 'removed') chats.delete(ch.doc.id); else chats.set(ch.doc.id, {id: ch.doc.id, ...ch.doc.data()}); });
      redibujar();
      if(typeof mesaRefiltrar === 'function') mesaRefiltrar();
    }, err => { if(esPermiso(err)) avisoNuevas(); else console.error('Mensajes: no se pudieron leer los chats', err); });
  }
  async function ponerNombre(clave, nombre){
    const uids = uidsDeClave(clave);
    if(!esClaveGrupo(clave) || !uids.includes(yo())) return false;
    if(faltanNuevas){ avisoNuevas(true); avisar(AVISO_NUEVAS); return false; }
    const id = idChat(clave), ya = chats.has(id);
    const ahora = firebase.firestore.FieldValue.serverTimestamp();
    const lote = fbDb.batch();
    lote.set(fbDb.collection(fbRutaCampana('mensajes_chats')).doc(id), {miembros: [...uids].sort(), nombre: nombreChatLimpio(nombre), por: yo(), cuando: ahora});
    if(!ya) lote.set(colIndice().doc(id), {cuando: ahora});   // para que el GM lo pueda borrar con el registro (sin leerlo)
    try{ await lote.commit(); return true; }
    catch(err){
      if(esPermiso(err)){ avisoNuevas(true); avisar(AVISO_NUEVAS); }
      else{ console.error('Mensajes: no se pudo poner el nombre', err); avisar('No se pudo cambiar el nombre — revisá la conexión'); }
      return false;
    }
  }
  // 📦 Lo archivado: con las reglas nuevas, en Firebase (sirve en todas tus compus); sin ellas, en este navegador.
  const claveArchivoLocal = () => 'msjArchivo:' + (typeof fbRutaCampana === 'function' ? fbRutaCampana('') : '') + ':' + yo();
  const leerArchivoLocal = () => { try{ return JSON.parse(localStorage.getItem(claveArchivoLocal()) || '{}') || {}; }catch(err){ return {}; } };
  const docArchivo = () => fbDb.collection(fbRutaCampana('mensajes_archivo')).doc(yo());
  function escucharArchivo(){
    archivo = leerArchivoLocal();
    docArchivo().onSnapshot(d => {
      archivoNube = true;
      archivo = d.exists ? ((d.data() || {}).conv || {}) : leerArchivoLocal();
      redibujar();
    }, err => { archivoNube = false; if(!esPermiso(err)) console.error('Mensajes: no se pudo leer lo archivado', err); });
  }
  async function guardarArchivo(nuevo){
    archivo = nuevo;
    try{ localStorage.setItem(claveArchivoLocal(), JSON.stringify(nuevo)); }catch(err){}
    redibujar();
    if(!archivoNube){ avisoNuevas(true); return; }
    try{ await docArchivo().set({conv: nuevo, cuando: firebase.firestore.FieldValue.serverTimestamp()}); }
    catch(err){ archivoNube = false; if(esPermiso(err)) avisoNuevas(true); else console.error('Mensajes: no se pudo guardar lo archivado', err); }
  }
  function archivar(clave, si){
    const c = clave === GRUPO ? convGrupo() : misConvs().find(x => x.clave === clave);
    guardarArchivo(archivoPoner(archivo, clave, si ? (c ? c.ultima : 0) : null));
    if(si) avisar(archivoNube ? '📦 Conversación archivada: vuelve sola a la lista cuando llegue algo nuevo'
      : '📦 Archivada, pero solo en esta compu: faltan pegar las reglas nuevas de los mensajes para que sirva en todas. Vuelve sola cuando llegue algo nuevo.');
  }
  // 🗑 Borrar un mensaje (el propio; el GM, cualquiera): se le borra a todos los del chat. El 📣 es una línea de la Mesa.
  async function borrarMensaje(id, publico){
    const m = publico ? pubs.get(id) : msgs.get(id);
    if(!m || !puedeBorrar(m, yo(), soyGM())) return;
    const ok = typeof Confirmar !== 'undefined' && Confirmar.preguntar
      ? await Confirmar.preguntar(publico ? '¿Borrar este mensaje a todo el grupo? Se borra de la Mesa de todos.' : '¿Borrar este mensaje? Se les borra a todos los de esta conversación.', {titulo: 'Borrar mensaje', icono: '🗑', si: 'Borrar', peligro: true})
      : window.confirm('¿Borrar este mensaje?');
    if(!ok) return;
    try{
      if(publico) await fbDb.collection(fbRutaCampana('tiradas')).doc(id).delete();
      else{ const lote = fbDb.batch(); lote.delete(col().doc(id)); lote.delete(colIndice().doc(id)); await lote.commit(); }
      avisar('🗑 Mensaje borrado');
    }catch(err){
      if(esPermiso(err)){ avisoNuevas(true); avisar(AVISO_NUEVAS); }
      else{ console.error('Mensajes: no se pudo borrar', err); avisar('No se pudo borrar el mensaje — revisá la conexión'); }
    }
  }
  async function marcarLeidos(clave){
    const pend = lista().filter(m => claveDe(m, yo()) === clave && sinLeer(m, yo()));
    if(!pend.length) return;
    pend.forEach(m => { m.leidoPor = [...(m.leidoPor || []), yo()]; });   // ya, en la pantalla
    redibujar();
    const lote = fbDb.batch();
    pend.forEach(m => lote.update(col().doc(m.id), {leidoPor: firebase.firestore.FieldValue.arrayUnion(yo())}));
    try{ await lote.commit(); }catch(err){ console.error('Mensajes: no se pudieron marcar como leídos', err); }
  }
  // 🗑 / 🆕 Registro nuevo (el GM): borra los mensajes de antes de `antesDe` (todos si es null) sin leerlos, por el índice. → cuántos.
  async function borrar(antesDe){
    if(!soyGM() || typeof fbDb === 'undefined' || !fbDb) return 0;
    let total = 0;
    try{
      for(;;){
        const q = antesDe ? colIndice().where('cuando', '<', firebase.firestore.Timestamp.fromDate(antesDe)).limit(200) : colIndice().limit(200);
        const snap = await q.get();
        if(snap.empty) break;
        const lote = fbDb.batch();
        // 👥 Las líneas «chat-…» son los nombres de los chats de grupo: se van con el 🗑 (todo), no con el Registro nuevo (siguen los chats).
        let n = 0;
        snap.docs.forEach(d => {
          if(esIdChat(d.id)){ if(antesDe) return; lote.delete(fbDb.collection(fbRutaCampana('mensajes_chats')).doc(d.id)); lote.delete(d.ref); return; }
          lote.delete(col().doc(d.id)); lote.delete(d.ref); n++; total++;
        });
        if(!n && antesDe) break;
        await lote.commit();
        if(snap.size < 200) break;
      }
    }catch(err){
      if(esPermiso(err)) console.warn(AVISO_REGLAS);
      else console.error('Mensajes: no se pudieron borrar', err);
    }
    return total;
  }

  /* ---------- Al cambiar ---------- */
  function alCambiar(nuevos){
    nuevos.forEach(m => {
      const k = claveDe(m, yo()) || m.de;
      if(convAbierta && convSel === k && document.visibilityState === 'visible') marcarLeidos(k);
      else{
        if(typeof window.mensajesCronica === 'function'){ try{ window.mensajesCronica(m); }catch(err){ console.error(err); } }
        avisarLlegada({uid: k, nombre: nombreUid(m.de, m.deNombre), chat: esClaveGrupo(k) ? (nombreChatDe(k, listaChats()) ? `«${nombreChatDe(k, listaChats())}»` : 'el chat de grupo') : '', texto: m.texto});
      }
    });
    if(nuevos.length) latirHasta = Date.now() + 2800;
    redibujar();
    if(typeof mesaRefiltrar === 'function') mesaRefiltrar();
  }
  function redibujar(){
    dibujarBoton();
    if(convAbierta) dibujarConv();
  }

  /* ---------- El 🕊️ flotante ---------- */
  let boton = null;
  function dibujarBoton(){
    if(!iniciado) return;
    const todos = lista(), n = noLeidos(todos, yo()) + noLeidosPub();
    if(!boton){
      boton = document.createElement('button');
      boton.type = 'button';
      boton.id = 'msj-flotante';
      boton.title = 'Mensajes';
      boton.innerHTML = '🕊️<span class="msj-globo" hidden></span>';
      boton.onclick = () => abrirDesdePaloma();
      const caja = document.getElementById('lienzo-caja');   // el mapa: abajo a la derecha del lienzo (la Mesa va en la columna de al lado)
      if(caja){ boton.style.cssText = 'position:absolute;right:18px;bottom:18px'; caja.appendChild(boton); }
      else{ boton.style.cssText = 'position:fixed;right:18px;bottom:18px'; document.body.appendChild(boton); setInterval(ubicarBoton, 1000); window.addEventListener('resize', ubicarBoton); }
    }
    boton.hidden = false;   // P285.3 (2026-11-24): siempre a la vista; es la ruta principal para mandar y para leer
    boton.classList.toggle('msj-hay', n > 0);
    const g = boton.querySelector('.msj-globo');
    g.hidden = !n;
    g.textContent = n > 99 ? '99+' : String(n);
    boton.title = n ? `Mensajes · ${n} sin leer (tocá para leerlos)` : 'Mensajes: mandá uno secreto o a todo el grupo';
    if(latirHasta > Date.now()){ g.classList.remove('late'); void g.offsetWidth; g.classList.add('late'); latirHasta = 0; }
    ubicarBoton();
  }
  // Ficha y GM Tools: la Mesa flotante también va abajo a la derecha; si la tapa, el 🕊️ se corre a su izquierda.
  function ubicarBoton(){
    if(!boton || boton.style.position !== 'fixed') return;
    const mesa = document.getElementById('mesa');
    let derecha = 18, abajo = 18;
    if(mesa && mesa.getClientRects().length){   // (la Mesa es fija: offsetParent da null)
      const r = mesa.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      const bx0 = W - 18 - 58, by0 = H - 18 - 58;
      if(r.left < W - 18 && r.right > bx0 && r.top < H - 18 && r.bottom > by0) derecha = Math.round(W - r.left + 12);
    }
    boton.style.right = derecha + 'px';
    boton.style.bottom = abajo + 'px';
    if(avisos && avisos.style.position === 'fixed') avisos.style.right = derecha + 'px';
  }

  /* ---------- Al llegar uno: la paloma vibra y sale un aviso flotante (P285, dueño 2026-11-24) ---------- */
  let avisos = null;
  const AVISO_MS = 7000;
  function vibrar(){
    if(!boton) return;
    boton.classList.remove('msj-vibra'); void boton.offsetWidth; boton.classList.add('msj-vibra');
    clearTimeout(vibrar.t); vibrar.t = setTimeout(() => boton && boton.classList.remove('msj-vibra'), 1500);
  }
  // {uid (la conversación: de quién, un chat de grupo o GRUPO), publico, nombre, chat (el nombre del chat de grupo), texto}
  function avisarLlegada(a){
    if(!iniciado) return;
    dibujarBoton();
    vibrar();
    if(!avisos){
      avisos = document.createElement('div');
      avisos.id = 'msj-avisos';
      const caja = document.getElementById('lienzo-caja');
      if(caja && boton && boton.parentNode === caja){ avisos.style.cssText = 'position:absolute;right:18px;bottom:88px'; caja.appendChild(avisos); }
      else{ avisos.style.cssText = `position:fixed;right:${(boton && boton.style.right) || '18px'};bottom:88px`; document.body.appendChild(avisos); }
    }
    const d = document.createElement('div');
    d.className = 'msj-aviso' + (a.publico ? ' publico' : '');
    d.dataset.abrir = a.uid;
    d.title = 'Tocá para abrir la conversación';
    const txt = String(a.texto || '');
    d.innerHTML = `<div class="msj-aviso-tit">${a.publico ? `📣 ${e(a.nombre || '?')} le escribió a todo el grupo` : a.chat ? `👥 ${e(a.nombre || '?')} escribió en ${e(a.chat)}` : `🕊️ Te llegó un mensaje de ${e(a.nombre || '?')}`}</div>` +
      `<div class="msj-aviso-txt">${e(txt.length > 90 ? txt.slice(0, 87) + '…' : txt)}</div><div class="msj-aviso-pie">Tocá para abrirlo</div>`;
    const sacar = () => { d.classList.add('sale'); setTimeout(() => d.remove(), 500); };
    d.addEventListener('click', () => { d.remove(); abrirConversacion(a.uid); });
    avisos.appendChild(d);
    while(avisos.children.length > 3) avisos.firstChild.remove();
    setTimeout(sacar, AVISO_MS);
  }

  /* ---------- Ventanas ---------- */
  let abierta = null;   // la ventana de mandar
  let convAbierta = null, convSel = '';
  function cerrarVentana(v){ if(v){ v.remove(); } }
  function tecla(ev){
    if(ev.key !== 'Escape') return;
    if(sug || ayuda){ return; }   // los cierra la caja de la Mesa
    if(nombrando && document.activeElement && document.activeElement.closest && document.activeElement.closest('.msj-nombre-in')){ ev.stopPropagation(); ev.preventDefault(); nombrando = ''; dibujarConv(); return; }
    if(abierta){ ev.stopPropagation(); ev.preventDefault(); cerrarVentana(abierta); abierta = null; return; }
    if(convAbierta){ ev.stopPropagation(); ev.preventDefault(); cerrarConv(); }
  }

  // La ventanita de mandar: una casilla por persona, el mensaje y «Enviar».
  function abrirMandar(o){
    estilos();
    if(abierta) cerrarVentana(abierta);
    const marcados = new Set((o && o.para) || []);
    let grupo = !!(o && o.publico);
    const v = document.createElement('div');
    v.className = 'msj-fondo';
    v.innerHTML = `<div class="msj-caja" role="dialog" aria-modal="true"><header><h3>🕊️ Mensaje nuevo</h3><button type="button" class="msj-x" title="Cerrar">✕</button></header>
      <div class="msj-nota msj-nota-priv"></div>
      <div class="msj-aviso-reglas" ${faltanReglas ? '' : 'hidden'}>${e(AVISO_REGLAS)}</div>
      <div class="msj-nota"><b>Para:</b> todo el grupo, o marcá uno o varios (secreto).</div>
      <div class="msj-para"></div>
      <button type="button" class="msj-todos">Marcar a todos</button>
      <div class="msj-grupo-nombre" hidden><div class="msj-nota">👥 <b>Chat de grupo:</b> las respuestas les llegan a todos los que marcaste. <span class="msj-grupo-ya"></span></div>
        <input type="text" class="msj-grupo-in" maxlength="40" placeholder="Nombre del chat (opcional, p. ej. «Los del plan»)"></div>
      <textarea maxlength="${TEXTO_MAX}" placeholder="Escribí el mensaje… (Enter lo manda, Shift+Enter baja de renglón)">${e((o && o.texto) || '')}</textarea>
      <div class="msj-cuenta"></div>
      <footer><button type="button" class="msj-btn no">Cancelar</button><button type="button" class="msj-btn si">🕊️ Enviar</button></footer></div>`;
    const pintar = () => {
      const ps = misPersonas();
      v.querySelector('.msj-para').innerHTML = `<label class="grupo ${grupo ? 'marcado' : ''}"><input type="checkbox" data-grupo="1" ${grupo ? 'checked' : ''}>` +
        `<span><span class="msj-quien">📣 Todo el grupo</span><br><span class="msj-pjs">Mensaje público: sale en la Mesa de todos (también del GM)</span></span></label>` +
        (ps.length ? ps.map(p => `<label class="${marcados.has(p.uid) && !grupo ? 'marcado' : ''}${grupo ? ' apagado' : ''}"><input type="checkbox" data-uid="${e(p.uid)}" ${marcados.has(p.uid) && !grupo ? 'checked' : ''}>` +
        `<span><span class="msj-quien">🔒 ${e(etiqueta(p))}</span><br><span class="msj-pjs">${e(personajesTxt(p) || (p.gm || p.personajes.length ? '' : 'sin personaje'))}</span></span></label>`).join('')
        : '<div class="msj-nota">No hay nadie más en la partida.</div>');
      v.querySelector('.msj-todos').textContent = ps.length && ps.every(p => marcados.has(p.uid)) ? 'Desmarcar a todos' : 'Marcar a todos (secreto)';
      v.querySelector('.msj-todos').hidden = grupo;
      v.querySelector('.msj-nota-priv').innerHTML = grupo ? '📣 <b>Público:</b> lo ven todos los de la partida, en la Mesa.'
        : '🔒 <b>Secreto:</b> lo leen solo vos y a quienes se lo mandes (el GM tampoco, si no se lo mandás). Les aparece en su Mesa y en su 🕊️.';
      v.querySelector('h3').textContent = grupo ? '📣 Mensaje a todo el grupo' : '🕊️ Mensaje secreto';
      v.querySelector('.si').textContent = grupo ? '📣 Enviar a todos' : '🕊️ Enviar';
      // 👥 Con dos o más marcados se arma (o se usa) un chat de grupo: el nombre es opcional y, si ya tiene uno, se muestra.
      const gn = v.querySelector('.msj-grupo-nombre'), esChat = !grupo && marcados.size >= 2;
      gn.hidden = !esChat;
      if(esChat){
        const k = claveGrupo([yo(), ...marcados]), nc = nombreChatDe(k, listaChats()), yaHay = misConvs().some(c => c.clave === k);
        v.querySelector('.msj-grupo-ya').textContent = nc ? `Ya existe: «${nc}» (si escribís otro nombre, se lo cambiás).` : yaHay ? 'Ya tienen un chat: el mensaje va ahí.' : '';
        const gi = v.querySelector('.msj-grupo-in');
        if(gi.dataset.clave !== k){ gi.dataset.clave = k; gi.value = ''; gi.placeholder = nc ? `Nombre del chat (ahora: «${nc}»)` : 'Nombre del chat (opcional, p. ej. «Los del plan»)'; }
      }
    };
    const cuenta = () => {
      const t = v.querySelector('textarea').value;
      v.querySelector('.msj-cuenta').textContent = `${t.length} / ${TEXTO_MAX}`;
      v.querySelector('.si').disabled = !t.trim() || (!grupo && !marcados.size);
    };
    pintar(); cuenta();
    v.pintar = pintar;
    v.addEventListener('change', ev => {
      if(ev.target.closest('input[data-grupo]')){ grupo = ev.target.checked; pintar(); cuenta(); return; }
      const c = ev.target.closest('input[data-uid]');
      if(!c) return;
      grupo = false;
      if(c.checked) marcados.add(c.dataset.uid); else marcados.delete(c.dataset.uid);
      pintar(); cuenta();
    });
    v.querySelector('textarea').addEventListener('input', cuenta);
    const mandar = async () => {
      const b = v.querySelector('.si');
      if(b.disabled) return;
      b.disabled = true;
      const publico = grupo, para = [...marcados];
      const nombre = !publico && para.length >= 2 ? nombreChatLimpio(v.querySelector('.msj-grupo-in').value) : '';
      const ok = publico ? await enviarPublico(v.querySelector('textarea').value) : await enviar(para, v.querySelector('textarea').value);
      if(ok){
        cerrarVentana(v); if(abierta === v) abierta = null;
        const k = publico ? GRUPO : para.length >= 2 ? claveGrupo([yo(), ...para]) : para[0];
        const conNombre = nombre ? await ponerNombre(k, nombre) : false;   // (sin las reglas nuevas avisa y el chat queda sin nombre)
        if(!nombre || conNombre) avisar(publico ? '📣 Mensaje enviado a todo el grupo' : para.length >= 2 ? `👥 Mensaje enviado al chat${conNombre ? ` «${nombre}»` : ''}` : '🕊️ Mensaje secreto enviado');
        abrirConversacion(k);   // queda abierta la conversación donde fue (de a dos, de grupo o la del grupo)
      }
      else cuenta();
    };
    // (dueño, 2026-12-01: «al apretar enter baja de línea. quisiera que se enviara directo con enter»): Enter manda; Shift+Enter baja de renglón.
    v.querySelector('textarea').addEventListener('keydown', ev => { if(ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing){ ev.preventDefault(); mandar(); } });
    v.addEventListener('click', ev => {
      if(ev.target === v || ev.target.closest('.msj-x, .no')){ cerrarVentana(v); if(abierta === v) abierta = null; return; }
      if(ev.target.closest('.msj-todos')){
        grupo = false;
        const ps = misPersonas();
        if(ps.every(p => marcados.has(p.uid))) marcados.clear(); else ps.forEach(p => marcados.add(p.uid));
        pintar(); cuenta(); return;
      }
      if(ev.target.closest('.si')) mandar();
    });
    document.body.appendChild(v);
    abierta = v;
    v.querySelector('textarea').focus();
    return v;
  }

  // La paloma: con algo sin leer, abre esa conversación; si no, la ventana con «Mensaje nuevo» y «A todo el grupo» a mano (P285, 2026-11-24).
  function abrirDesdePaloma(){
    const c = misConvs().find(x => x.noLeidos);
    if(c) return abrirConversacion(c.clave);
    if(noLeidosPub()) return abrirConversacion(GRUPO);
    convSel = '';
    abrirConversacion('', {inicio: true});
  }
  // Las conversaciones (el 🕊️ flotante, tocar un mensaje en la Mesa, en la Crónica o en el aviso). `clave`: el uid de alguien (de a dos), la de un
  // chat de grupo («g:…», `claveDe`) o GRUPO (📣).
  function abrirConversacion(uid, o){
    estilos();
    if(abierta){ cerrarVentana(abierta); abierta = null; }
    if(!convAbierta){
      const v = document.createElement('div');
      v.className = 'msj-fondo';
      v.innerHTML = `<div class="msj-caja ancha" role="dialog" aria-modal="true"><header><h3>🕊️ Mensajes</h3><button type="button" class="msj-btn msj-nuevo" title="Mensaje secreto a una o varias personas, o a todo el grupo">＋ Nuevo</button><button type="button" class="msj-x" title="Cerrar">✕</button></header>
        <div class="msj-aviso-reglas" ${faltanReglas ? '' : 'hidden'}>${e(AVISO_REGLAS)}</div>
        <div class="msj-aviso-reglas msj-aviso-nuevas" ${faltanNuevas && nuevasMostrar && !faltanReglas ? '' : 'hidden'}>${e(AVISO_NUEVAS)}</div>
        <div class="msj-nota" style="padding-bottom:8px">🔒 Cada conversación secreta la leen solo los que están en ella: el GM no puede leer lo que se mandan los jugadores entre ellos. 📣 La del grupo la ven todos.</div>
        <div class="msj-conv"><div class="msj-lista"></div><div class="msj-hilo"></div></div></div>`;
      v.addEventListener('click', ev => {
        if(ev.target === v || ev.target.closest('.msj-x')){ cerrarConv(); return; }
        if(ev.target.closest('.msj-nuevo')){ cerrarConv(); abrirMandar({}); return; }
        if(ev.target.closest('.msj-nuevo-grupo')){ cerrarConv(); abrirMandar({publico: true}); return; }
        if(ev.target.closest('[data-ver-archivadas]')){ verArchivadas = !verArchivadas; dibujarConv(); return; }
        const ba = ev.target.closest('[data-archivar]');
        if(ba){ archivar(ba.dataset.archivar, ba.dataset.si === '1'); return; }
        const bb = ev.target.closest('[data-borrar]');
        if(bb){ borrarMensaje(bb.dataset.borrar, bb.dataset.publico === '1'); return; }
        if(ev.target.closest('[data-nombrar]')){ nombrando = convSel; nombrandoTxt = null; dibujarConv(); const i = v.querySelector('.msj-nombre-in'); if(i){ i.focus(); i.select(); } return; }
        if(ev.target.closest('[data-nombre-no]')){ nombrando = ''; dibujarConv(); return; }
        if(ev.target.closest('[data-nombre-si]')){ guardarNombre(); return; }
        const b = ev.target.closest('[data-conv]');
        if(b){ convSel = b.dataset.conv; nombrando = ''; dibujarConv(true); return; }
        if(ev.target.closest('.msj-mandar-hilo')) responder();
      });
      v.addEventListener('keydown', ev => {
        if(!ev.target.closest('.msj-nombre-in')) return;
        if(ev.key === 'Enter'){ ev.preventDefault(); guardarNombre(); }
        if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); nombrando = ''; dibujarConv(); }
      });
      document.body.appendChild(v);
      convAbierta = v;
    }
    const convs = misConvs();
    convSel = (o && o.inicio) ? '' : (uid || convSel || (convs.find(c => c.noLeidos) || convs[0] || {}).clave || '');
    nombrando = '';
    dibujarConv(true);
  }
  function cerrarConv(){ if(convAbierta){ convAbierta.remove(); convAbierta = null; } nombrando = ''; }
  let nombrando = '', nombrandoTxt = null;   // la clave del chat al que se le está poniendo nombre (y lo escrito, si no se pudo guardar)
  async function guardarNombre(){
    const v = convAbierta, i = v && v.querySelector('.msj-nombre-in');
    if(!i || !nombrando) return;
    const k = nombrando, t = nombreChatLimpio(i.value);
    i.disabled = true;
    const ok = await ponerNombre(k, t);
    if(ok){ nombrando = ''; nombrandoTxt = null; avisar(t ? `👥 El chat ahora se llama «${t}»` : '👥 El chat quedó sin nombre'); }
    else{ i.disabled = false; nombrandoTxt = i.value; }
    dibujarConv();
  }
  let borradorHilo = {};
  function dibujarConv(enfocar){
    const v = convAbierta;
    if(!v) return;
    const ps = misPersonas(), yoU = yo(), gm = soyGM();
    const convs = misConvs();
    if(convSel && convSel !== GRUPO && !convs.some(c => c.clave === convSel)) convs.push(convVacia(convSel, yoU, ps, listaChats()));
    const ta = v.querySelector('.msj-responder textarea');
    if(ta) borradorHilo[ta.dataset.conv || convSel] = ta.value;
    const g = convGrupo(), nPub = g.noLeidos;
    const pt = partes(convs, archivo);
    const gArch = archivada(g, archivo) && !nPub;
    if(gArch) pt.archivadas.unshift(g);
    const n = c => c.noLeidos ? `<span class="msj-l-n">${c.noLeidos}</span>` : '';
    const suma = l => l.reduce((t, c) => t + (c.noLeidos || 0), 0);
    const ult = c => { const t = ultimaLinea(c, yoU, ps, 46); return t ? `<span class="msj-l-ult">${e(t)}</span>` : ''; };
    const boton = c => {
      if(c.tipo === 'publico') return `<button type="button" data-conv="${GRUPO}" class="grupo ${convSel === GRUPO ? 'activa' : ''}"><b>📣 Todo el grupo</b>${ult(c) || '<span class="msj-l-ult">Público: lo ven todos</span>'}${n(c)}</button>`;
      if(c.tipo === 'grupo') return `<button type="button" data-conv="${e(c.clave)}" class="chat ${c.clave === convSel ? 'activa' : ''}"><b>👥 ${e(c.nombre)}</b>${c.nombreChat ? `<span class="msj-l-pjs">${e(yVos(c.integrantes))}</span>` : ''}${ult(c)}${n(c)}</button>`;
      const p = persona(c.clave);
      return `<button type="button" data-conv="${e(c.clave)}" class="${c.clave === convSel ? 'activa' : ''}"><b>🔒 ${e(p ? etiqueta(p) : c.nombre)}</b>${ult(c)}${n(c)}</button>`;
    };
    const sec = (tit, l, vacia) => `<div class="msj-sec">${tit}${suma(l) ? ` <span class="msj-sec-n">${suma(l)}</span>` : ''}</div>` + (l.length ? l.map(boton).join('') : `<div class="msj-l-vacia">${vacia}</div>`);
    v.querySelector('.msj-lista').innerHTML = (gArch ? '' : boton(g)) +
      sec('👥 Chats de grupo', pt.grupos, 'Ninguno. Se arma uno al mandarle un secreto a dos o más personas.') +
      sec('🔒 De a dos', pt.dos, pt.archivadas.length ? 'Ninguna a la vista.' : 'Ninguna todavía.') +
      (pt.archivadas.length ? `<button type="button" class="msj-arch-tog" data-ver-archivadas="1">${verArchivadas ? '▾' : '▸'} Archivadas (${pt.archivadas.length})</button>` +
        (verArchivadas ? `<div class="msj-archivadas">${pt.archivadas.map(boton).join('')}</div>` : '') : '');
    const hora = m => { const t = ms(m.cuando); if(!t) return ''; const d = new Date(t); return d.toLocaleDateString('es-AR', {day: '2-digit', month: '2-digit'}) + ' ' + d.toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit', hour12: false}); };
    const hilo = v.querySelector('.msj-hilo');
    const enganchar = (nta) => {
      const caja = hilo.querySelector('.msj-hilo-msgs');
      if(caja) caja.scrollTop = caja.scrollHeight;
      nta.dataset.conv = convSel;
      nta.value = borradorHilo[convSel] || '';
      nta.addEventListener('keydown', ev => { if(ev.key === 'Enter' && !ev.shiftKey){ ev.preventDefault(); responder(); } });
      if(enfocar && !nombrando) nta.focus();
    };
    const botonArchivar = c => { const ya = c.clave === GRUPO ? gArch : archivada(c, archivo);
      return `<button type="button" class="msj-cab-btn" data-archivar="${e(c.clave)}" data-si="${ya ? '0' : '1'}" title="${ya ? 'Volver a ponerla en la lista' : 'Esconderla de la lista (solo para vos) hasta que llegue algo nuevo'}">${ya ? '📤 Desarchivar' : '📦 Archivar'}</button>`; };
    const tacho = (m, publico) => puedeBorrar(m, yoU, gm) ? `<button type="button" class="msj-borrar" data-borrar="${e(m.id)}" data-publico="${publico ? '1' : '0'}" title="${(publico ? m.uid : m.de) === yoU ? 'Borrar mi mensaje (se les borra a todos)' : 'Borrar este mensaje (GM)'}">🗑</button>` : '';
    if(convSel === GRUPO){
      hilo.innerHTML = `<div class="msj-hilo-cab"><span class="msj-cab-tit"><b>📣 Todo el grupo</b> <span class="msj-l-pjs" style="display:inline;color:#d9b9cb">· público: sale en la Mesa de todos, también del GM</span></span>${botonArchivar(g)}</div>` +
        `<div class="msj-hilo-msgs">${g.msgs.length ? g.msgs.map(m => { const mia = m.uid === yoU;
          return `<div class="msj-burbuja pub ${mia ? 'mia' : 'suya'}">${tacho(m, true)}${mia ? '' : `<span class="msj-de">${e(nombreDe(m.uid, ps, m.jugador))}</span>`}${e(m.texto)}<span class="msj-hora">${e(hora(m))}</span></div>`; }).join('')
          : '<div class="msj-hilo-vacio">Todavía nadie le escribió al grupo. Escribí abajo.</div>'}</div>` +
        `<div class="msj-responder"><textarea maxlength="${TEXTO_MAX}" placeholder="Escribile a todo el grupo… (Enter manda, Shift+Enter baja de renglón)"></textarea><button type="button" class="msj-btn si msj-mandar-hilo">📣 Enviar</button></div>`;
      enganchar(hilo.querySelector('textarea'));
      if(nPub && document.visibilityState === 'visible'){ marcarVistoPub(); dibujarBoton(); setTimeout(() => { if(convAbierta && convSel === GRUPO) dibujarConv(); }, 0); }
      return;
    }
    const c = convs.find(x => x.clave === convSel);
    if(!c){ hilo.innerHTML = `<div class="msj-inicio"><div>¿Qué querés mandar?</div><button type="button" class="msj-btn si msj-nuevo">🕊️ Mensaje secreto (a una o varias personas)</button>` +
      `<button type="button" class="msj-btn grupo msj-nuevo-grupo">📣 Mensaje a todo el grupo</button><div>O elegí una conversación de la izquierda. En la Mesa también podés escribir <b>/m</b> y el nombre, o <b>/r</b> para responder en la última conversación que te escribieron.</div></div>`; return; }
    const esGrupo = c.tipo === 'grupo';
    const p = esGrupo ? null : persona(c.clave);
    let cab;
    if(esGrupo && nombrando === c.clave){
      cab = `<span class="msj-cab-tit">👥 <input type="text" class="msj-nombre-in" maxlength="40" placeholder="Nombre del chat (vacío = sin nombre)" value="${e(nombrandoTxt !== null ? nombrandoTxt : c.nombreChat)}"> ` +
        `<button type="button" class="msj-cab-btn si" data-nombre-si="1">Guardar</button><button type="button" class="msj-cab-btn" data-nombre-no="1">Cancelar</button>` +
        `<span class="msj-l-pjs">Lo ven todos los del chat: ${e(yVos(c.integrantes))}</span></span>`;
    }else if(esGrupo){
      cab = `<span class="msj-cab-tit"><b>👥 ${e(c.nombre)}</b>${c.nombreChat ? ` <span class="msj-l-pjs" style="display:inline;color:#d9b9cb">· ${e(yVos(c.integrantes))}</span>` : ' <span class="msj-l-pjs" style="display:inline;color:#d9b9cb">· chat de grupo</span>'}</span>` +
        `<button type="button" class="msj-cab-btn" data-nombrar="1" title="Ponerle o cambiarle el nombre (lo ven todos los del chat)">✎ ${c.nombreChat ? 'Nombre' : 'Ponerle nombre'}</button>${botonArchivar(c)}`;
    }else{
      cab = `<span class="msj-cab-tit">Con <b>${e(p ? etiqueta(p) : c.nombre)}</b> ${p && personajesTxt(p) ? `<span class="msj-l-pjs" style="display:inline;color:#d9b9cb">· ${e(personajesTxt(p))}</span>` : ''}</span>${botonArchivar(c)}`;
    }
    hilo.innerHTML = `<div class="msj-hilo-cab">${cab}</div>` +
      `<div class="msj-hilo-msgs">${c.msgs.length ? c.msgs.map(m => { const mia = m.de === yoU;
        return `<div class="msj-burbuja ${mia ? 'mia' : 'suya'}">${tacho(m, false)}${!mia && esGrupo ? `<span class="msj-de">${e(nombreDe(m.de, ps, m.deNombre))}</span>` : ''}${e(m.texto)}<span class="msj-hora">${e(hora(m))}</span></div>`; }).join('')
        : '<div class="msj-hilo-vacio">Todavía no se mandaron nada. Escribí abajo.</div>'}</div>` +
      `<div class="msj-responder"><textarea maxlength="${TEXTO_MAX}" placeholder="${esGrupo ? `Escribile al chat (les llega a ${e(yVos(c.integrantes).replace(/ y vos$/, ''))})` : `Responder a ${e(p ? rotulo(p) : c.nombre)}`}… (Enter manda, Shift+Enter baja de renglón)"></textarea><button type="button" class="msj-btn si msj-mandar-hilo">Enviar</button></div>`;
    enganchar(hilo.querySelector('textarea'));
    if(c.noLeidos && document.visibilityState === 'visible') marcarLeidos(c.clave);
  }
  async function responder(){
    const v = convAbierta;
    if(!v || !convSel) return;
    const ta = v.querySelector('.msj-responder textarea'), b = v.querySelector('.msj-mandar-hilo');
    if(!ta.value.trim()) return;
    b.disabled = true;
    const ok = convSel === GRUPO ? await enviarPublico(ta.value) : await enviar(uidsDeClave(convSel), ta.value);
    b.disabled = false;
    if(ok){ ta.value = ''; borradorHilo[convSel] = ''; }
  }

  /* ---------- La Mesa: el 🕊️ al pie, el comando y el autocompletado ---------- */
  let sug = null, sugLista = [], sugI = 0, sugInput = null;
  function cerrarSug(){ if(sug){ sug.remove(); sug = null; } sugLista = []; }
  function mostrarSug(input){
    const f = fragmento(input.value, misPersonas());
    if(f === null){ cerrarSug(); return; }
    sugLista = sugerencias(misPersonas(), f, 8);
    if(!sugLista.length){ cerrarSug(); return; }
    sugInput = input;
    if(sugI >= sugLista.length) sugI = 0;
    if(!sug){ sug = document.createElement('div'); sug.className = 'msj-sug'; document.body.appendChild(sug);
      sug.addEventListener('mousedown', ev => { const b = ev.target.closest('[data-sug]'); if(b){ ev.preventDefault(); elegirSug(Number(b.dataset.sug)); } }); }
    sug.innerHTML = '<div class="msj-sug-tit">🕊️ Mensaje secreto para… (↑↓ y Enter o Tab)</div>' + sugLista.map((c, i) => `<button type="button" data-sug="${i}" class="${i === sugI ? 'activa' : ''}">` +
      `<span>${c.tipo === 'grupo' ? '📣 ' + e(c.nombre) : (c.persona.gm ? '👑 ' : '🎭 ') + e(rotulo(c.persona))}</span><span class="msj-sug-a">${e(sugAparte(c))}</span></button>`).join('');
    const r = input.getBoundingClientRect();
    sug.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 370)) + 'px';
    sug.style.bottom = (window.innerHeight - r.top + 6) + 'px';
    sug.style.top = 'auto';
  }
  // Al costado de la sugerencia: «público…» para el grupo; si se la encontró por un personaje que no está en el rótulo (otro de los suyos, o uno
  // del GM), ese personaje, para que se entienda por qué salió.
  function sugAparte(c){
    if(c.tipo === 'grupo') return 'público, lo ven todos';
    return c.tipo === 'personaje' && otrosPersonajes(c.persona).includes(c.nombre) ? '🎭 ' + c.nombre : '';
  }
  function elegirSug(i){
    const c = sugLista[i], input = sugInput;
    if(!c || !input) return;
    const m = /^(\s*\/m\s+)/i.exec(input.value);
    input.value = (m ? m[1] : '/m ') + c.nombre + ' ';
    cerrarSug();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
  // 💬 La ayuda de comandos: se abre hacia arriba al tocar la caja vacía; tocar una línea deja escrito el comienzo del comando.
  let ayuda = null, ayudaI = -1, ayudaInput = null;
  function cerrarAyuda(){ if(ayuda){ ayuda.remove(); ayuda = null; } ayudaI = -1; }
  function actualizarAyuda(input){
    const lineas = sug ? [] : ayudaLineas(input.value);   // con el autocompletado de /m abierto, manda él
    if(!lineas.length){ cerrarAyuda(); return; }
    ayudaInput = input;
    if(!ayuda){ ayuda = document.createElement('div'); ayuda.className = 'msj-ayuda';
      ayuda.addEventListener('mousedown', ev => { ev.preventDefault(); const b = ev.target.closest('[data-ins]'); if(b) elegirAyuda(b.dataset.ins); });
      document.body.appendChild(ayuda); }
    let i = 0;
    ayuda.innerHTML = '<div class="msj-ayuda-tit">Qué podés escribir acá <span>(tocá un ejemplo · Esc cierra)</span></div>' + lineas.map(a =>
      !a.partes.length ? `<div class="msj-ayuda-l msj-ayuda-sola"><span class="msj-ayuda-ico">${a.ico}</span><span>${e(a.txt)}</span></div>` :
      `<div class="msj-ayuda-l"><span class="msj-ayuda-ico">${a.ico}</span><span>${a.partes.map(p => `<button type="button" data-ins="${e(p.ins)}" data-i="${i++}">${e(p.ver)}</button>`).join(' · ')}` +
      ` <span class="msj-ayuda-t">— ${e(a.txt)}</span></span></div>`).join('');
    ayuda.querySelectorAll('[data-i]').forEach(b => b.classList.toggle('activa', Number(b.dataset.i) === ayudaI));
    const caja = input.closest('form') || input, r = caja.getBoundingClientRect();
    const ancho = Math.min(400, Math.max(300, r.width), window.innerWidth - 16);
    ayuda.style.width = ancho + 'px';
    ayuda.style.left = Math.max(8, Math.min(r.left, window.innerWidth - ancho - 8)) + 'px';
    ayuda.style.bottom = (window.innerHeight - input.getBoundingClientRect().top + 6) + 'px';
  }
  function elegirAyuda(ins){
    const input = ayudaInput;
    if(!input) return;
    cerrarAyuda();
    input.value = ins;
    input.focus();
    input.setSelectionRange(ins.length, ins.length);
    sugI = 0;
    mostrarSug(input);   // con «/m » sale el autocompletado de siempre
  }
  function conectarMesa(){
    const form = document.getElementById('mesa-tirar'), input = document.getElementById('mesa-formula');
    if(!form || !input || form.dataset.mensajes) return;
    form.dataset.mensajes = '1';
    // (El botón cuadrado 🕊️ al lado de «Tirar» se sacó el 2026-11-29: lo reemplaza la paloma redonda fucsia.)
    input.placeholder = 'Mensaje a todos o 2d6+3';
    input.addEventListener('input', () => { sugI = 0; mostrarSug(input); actualizarAyuda(input); });
    input.addEventListener('focus', () => actualizarAyuda(input));
    input.addEventListener('mousedown', () => { if(!ayuda && document.activeElement === input) setTimeout(() => actualizarAyuda(input), 0); });
    input.addEventListener('blur', () => setTimeout(() => { cerrarSug(); if(document.activeElement !== input) cerrarAyuda(); }, 150));
    input.addEventListener('keydown', ev => {
      if(ayuda && !sug){
        const bs = [...ayuda.querySelectorAll('[data-i]')];
        if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); cerrarAyuda(); return; }
        if(ev.key === 'ArrowUp' || ev.key === 'ArrowDown'){ ev.preventDefault(); ayudaI = ayudaI < 0 ? (ev.key === 'ArrowUp' ? bs.length - 1 : 0) : (ayudaI + (ev.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length; actualizarAyuda(input); return; }
        if((ev.key === 'Enter' || ev.key === 'Tab') && ayudaI >= 0 && bs[ayudaI]){ ev.preventDefault(); ev.stopPropagation(); elegirAyuda(bs[ayudaI].dataset.ins); return; }
        return;
      }
      if(!sug) return;
      if(ev.key === 'ArrowDown' || ev.key === 'ArrowUp'){ ev.preventDefault(); sugI = (sugI + (ev.key === 'ArrowDown' ? 1 : sugLista.length - 1)) % sugLista.length; mostrarSug(input); return; }
      if(ev.key === 'Enter' || ev.key === 'Tab'){ ev.preventDefault(); ev.stopPropagation(); elegirSug(sugI); return; }
      if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); cerrarSug(); }
    }, true);
    // El comando va antes que la tirada libre de cada herramienta (fase de captura, en el documento).
    document.addEventListener('submit', ev => {
      if(ev.target !== form) return;
      cerrarAyuda();
      const que = queHacer(input.value, typeof parseDados === 'function' ? parseDados : null);
      if(que === 'tirada') return;   // la tirada libre de cada herramienta (tiene prioridad)
      ev.preventDefault();
      ev.stopImmediatePropagation();
      cerrarSug();
      if(que === 'vacio') return;
      if(que === 'barra'){ avisar('Ese comando no existe. Escribí /m y el nombre para un secreto, /r para responder, o el mensaje directo (sin /) para todo el grupo.'); return; }
      if(que === 'publico'){
        enviarPublico(input.value).then(ok => { if(ok){ input.value = ''; avisar('📣 Mensaje enviado a todo el grupo'); } });
        return;
      }
      const ult = ultimoQueMeEscribio(lista(), yo());
      const p = parsear(input.value, misPersonas(), {ultimo: ult ? (persona(ult) || {uid: ult, nombre: (lista().find(m => m.de === ult) || {}).deNombre || '?'}) : null});
      if(p.responder){
        // 👥 Sin nombre, /r responde en la conversación del último mensaje que me llegó: si fue en un chat de grupo, les llega a todos los del chat.
        const kUlt = !p.porNombre ? ultimaConversacion(lista(), yo()) : '';
        if(esClaveGrupo(kUlt)){
          if(!p.texto){ input.value = ''; abrirConversacion(kUlt); return; }
          if(faltanReglas){ avisar(AVISO_REGLAS); return; }
          enviar(uidsDeClave(kUlt), p.texto).then(ok => { if(ok){ input.value = ''; avisar(`👥 Respuesta secreta en «${nombreConv(kUlt)}»`); } });
          return;
        }
        if(!p.persona){ avisar('Todavía nadie te mandó un mensaje secreto para responder: usá /m y el nombre.'); return; }
        if(!p.texto){ input.value = ''; abrirConversacion(p.persona.uid); return; }
        if(faltanReglas){ avisar(AVISO_REGLAS); return; }
        enviar([p.persona.uid], p.texto).then(ok => { if(ok){ input.value = ''; avisar(`🕊️ Respuesta secreta para ${rotulo(p.persona)}`); } });
        return;
      }
      if(!p.persona && !p.ambiguo && todosViejo(p.resto) !== null){
        // `/m Todos` ya no existe (P400): se avisa y queda escrito solo el mensaje, listo para mandarlo a todos con Enter.
        input.value = todosViejo(p.resto);
        avisar('Para escribirle a todos, escribí el mensaje directo, sin /m (ya te lo dejé listo: apretá Enter).');
        return;
      }
      if(p.ambiguo){ avisar('Hay más de una persona con ese nombre: elegila en la ventanita del 🕊️.'); abrirMandar({}); return; }
      if(!p.persona && p.alGM){ avisar(soyGM() ? 'Vos sos el GM: el mensaje secreto al GM es para los jugadores.' : 'En esta partida no hay un GM a quien escribirle.'); return; }
      if(!p.persona){ avisar('¿A quién? Escribí /m y las primeras letras del nombre (de la persona o de su personaje) y elegilo de la lista.'); mostrarSug(input); return; }
      if(!p.texto){ abrirMandar({para: [p.persona.uid]}); input.value = ''; return; }
      if(faltanReglas){ avisar(AVISO_REGLAS); return; }
      enviar([p.persona.uid], p.texto).then(ok => { if(ok){ input.value = ''; avisar(`🕊️ Mensaje secreto para ${rotulo(p.persona)}`); } });
    }, true);
  }

  /* ---------- Arranque ---------- */
  function iniciar(){
    if(iniciado) return;
    try{ if(window.parent !== window) return; }catch(err){ return; }   // los iframes del mapa (Botonera, Acciones) no
    if(typeof fbDb === 'undefined' || !fbDb || !yo()) return;
    iniciado = true;
    estilos();
    document.addEventListener('keydown', tecla, true);
    conectarMesa();
    escucharNombres();
    escuchar();
    escucharPublicos();
    escucharChats();
    escucharArchivo();
    window.addEventListener('storage', ev => { if(ev.key === claveVisto()) redibujar(); });   // lo del grupo leído en otra pestaña
    dibujarBoton();
  }

  // Para las pruebas y las capturas armadas con datos en memoria (no escribe nada): carga mensajes como si hubieran llegado.
  function _cargar(lst, o){
    if(o && o.publicos){ o.publicos.forEach(m => { const ya = pubs.has(m.id); pubs.set(m.id, m); if(!ya && o.nuevos && m.uid !== yo()) avisarLlegada({uid: GRUPO, publico: true, nombre: nombreUid(m.uid, m.jugador), texto: m.texto}); }); redibujar(); }
    const nuevos = [];
    (lst || []).forEach(m => { const ya = msgs.has(m.id); msgs.set(m.id, m); if(!ya && o && o.nuevos && m.de !== yo()) nuevos.push(m); });
    alCambiar(nuevos);
  }

  return {TEXTO_MAX, PARA_MAX, CRONICA_MS, AVISO_REGLAS, GRUPO, personas, rotulo, otrosPersonajes, nombreDe, candidatos, sugerencias, comando, queHacer, todosViejo, parsear, fragmento, AYUDA, ayudaLineas, armarDoc, armarPublico,
    ultimoQueMeEscribio, publicosNoLeidos, sinLeer, conversaciones, noLeidos, mezclarEnMesa,
    AVISO_NUEVAS, participantes, claveGrupo, esClaveGrupo, uidsDeClave, claveDe, idChat, esIdChat, yVos, nombreChatDe, nombreChatLimpio, convVacia, ultimaLinea,
    archivada, partes, archivoPoner, ultimaConversacion, puedeBorrar,
    // Sin `pers`, con las personas de la partida (la Mesa y la Crónica las llaman así).
    mesaHtml: (t, y, pers, ch) => mesaHtml(t, y, pers === undefined ? misPersonas() : pers, ch === undefined ? listaChats() : ch),
    publicoHtml: (t, y, pers) => publicoHtml(t, y, pers === undefined ? misPersonas() : pers),
    cronicaHtml: (k, m, edad, queda, pers, y) => cronicaHtml(k, m, edad, queda, pers === undefined ? misPersonas() : pers, y === undefined ? yo() : y),
    iniciar, abrirMandar, abrirConversacion, abrirDesdePaloma, borrar, enviar,   // (enviar(uids, texto): un mensaje secreto desde el código: el pedido de una 🃏, 2026-12-02) faltanReglas: () => faltanReglas, faltanNuevas: () => faltanNuevas, _cargar, yo,
    _chats: lst => { chats.clear(); (lst || []).forEach(c => chats.set(c.id || idChat(claveGrupo(c.miembros)), c)); redibujar(); },
    _archivo: a => { archivo = {...(a || {})}; redibujar(); },
    mesa: (docs, tope) => mezclarEnMesa(docs, iniciado ? lista() : [], yo(), tope)};
})();
