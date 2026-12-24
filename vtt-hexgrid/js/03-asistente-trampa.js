// js/03-asistente-trampa.js — tramo 3 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): asistente paso a paso para crear una trampa propia.
/* ---------- Asistente paso a paso para crear una trampa propia ---------- */
const TRAMPA_TIPOS = [
  {id: 'dano', nombre: '💥 Daño directo', ayuda: 'Hiere a quien la pisa: foso, cuchillas, dardos…', dano: true, forma: 'flor', tam: 1, color: '#8A8A8A'},
  {id: 'veneno', nombre: '☠️ Veneno o gas', ayuda: 'Una nube que envenena o adormece a los de adentro.', dano: false, estado: 'Veneno', forma: 'flor', tam: 2, color: '#4C9A2A'},
  {id: 'explosiva', nombre: '🧨 Explosiva', ayuda: 'Estalla en un área y daña a todos los de adentro (aliados incluidos).', dano: true, forma: 'flor', tam: 2, color: '#D9531E', amiga: true},
  {id: 'inmoviliza', nombre: '🪤 Atrapa', ayuda: 'Deja a quien la pisa sin poder moverse: oso, red, arena…', dano: false, estado: 'Inmovilizado', forma: 'flor', tam: 1, color: '#B5A642'},
  {id: 'debuff', nombre: '🌀 Debilita', ayuda: 'Un debuff: Rengo, Pajaritos, Lisiado, Cansado…', dano: false, estado: 'Pajaritos', forma: 'flor', tam: 1, color: '#7A5FD0'},
  {id: 'control', nombre: '🧠 Controla', ayuda: 'Stun, confusión, agotamiento: le quita el control de sus acciones.', dano: false, estado: 'Stun', forma: 'flor', tam: 1, color: '#B784E0'},
  {id: 'alarma', nombre: '🔔 Alarma', ayuda: 'No hiere: avisa. Alerta a los enemigos cercanos.', dano: false, estado: '', forma: 'linea', tam: 3, color: '#C0A060'},
  {id: 'otra', nombre: '✨ Otra cosa', ayuda: 'Algo distinto: lo describís vos.', dano: false, estado: '', forma: 'flor', tam: 1, color: '#3F6FB0'},
];
const TRAMPA_ESTADOS = [
  ['', 'Ninguno'], ['Veneno', 'Veneno (1 de daño por stack por turno)'], ['Sangrado', 'Sangrado (2 HP por turno hasta curarse)'],
  ['Inmovilizado', 'Inmovilizado'], ['Rengo', 'Rengo (moverse cuesta 2 No2)'], ['Pajaritos', 'Pajaritos (PdG y Evasión a la mitad)'],
  ['Lisiado', 'Lisiado (PdG y Parry a la mitad)'], ['Stun', 'Stun (sin No2, 2 turnos; Evasión falla directo)'], ['Exhausto', 'Exhausto (No2 máximo a un tercio, redondeado abajo)'],
  ['Cansado', 'Cansado (pierde un tercio de sus No2 máximos)'], ['Sentado', 'Sentado (Evasión a la mitad, sin dodge roll; pararse cuesta 1 No2)'], ['Confusión', 'Confusión (1d4 antes de cada acción)'],
];
const TRAMPA_SALVACIONES = ['', 'Evasión', 'Fuerza', 'Agilidad', 'Res.CC', 'Res.Esp', 'Res.Mt'];
const TRAMPA_PASOS = ['Qué clase es', 'Qué hace', 'Forma y tamaño', 'Nombre y aspecto', 'Resumen'];
let wt = null;   // estado del asistente

function trampaDanoTexto(w){
  if(!w.dano) return '';
  const fijo = Math.round(num(w.fijo));
  return `${Math.max(1, Math.round(num(w.dados)) || 1)}d${w.caras}${fijo ? (fijo > 0 ? '+' : '') + fijo : ''}`;
}
// El texto que se guarda en la trampa (máximo 200 caracteres, el tope del mapa).
function trampaDetalleArmado(w){
  const partes = [];
  const d = trampaDanoTexto(w);
  if(d) partes.push(`${d} de daño${w.tipoId === 'explosiva' ? ' explosivo' : ''} (automático)`);
  if(w.estado){
    const est = TRAMPA_ESTADOS.find(x => x[0] === w.estado);
    let t = est ? est[1] : w.estado;
    const turnos = Math.round(num(w.turnos));
    if(w.estado === 'Veneno' && Math.round(num(w.stacks)) > 0) t = `${Math.round(num(w.stacks))} stacks de Veneno (1 de daño por stack por turno)`;
    else if(turnos > 0) t += ` ${turnos} turno${turnos === 1 ? '' : 's'}`;
    partes.push(t + ' (a mano)');
  }
  if(w.salvacion && num(w.dificultad) > 0) partes.push(`${w.salvacion} contra ${Math.round(num(w.dificultad))} lo evita (a mano)`);
  if((w.extra || '').trim()) partes.push(w.extra.trim());
  const txt = partes.join('. ');
  return txt ? (/[.!?]$/.test(txt) ? txt : txt + '.') : '';
}

function abrirAsistenteTrampa(){
  wt = {paso: 0, tipoId: '', dano: false, dados: 2, caras: 6, fijo: 0, estado: '', turnos: 2, stacks: 2, salvacion: '', dificultad: 10, extra: '',
    forma: 'flor', tam: 1, nombre: '', color: '#3F6FB0', alfa: 45, amiga: false, detalleFinal: null};
  let capa = document.getElementById('scrim-asistente-trampa');
  if(!capa){
    capa = document.createElement('div');
    capa.className = 'scrim';
    capa.id = 'scrim-asistente-trampa';
    capa.style.zIndex = '95';
    capa.innerHTML = '<div class="modal" style="max-width:640px"><header><h3 id="wt-titulo">Crear una trampa</h3><button class="iconbtn" id="wt-x">Cancelar</button></header><div class="body" id="wt-cuerpo"></div><footer id="wt-pie"></footer></div>';
    document.body.appendChild(capa);
    capa.addEventListener('mousedown', e => { if(e.target === capa) cerrarAsistenteTrampa(); });
    capa.addEventListener('click', clicAsistenteTrampa);
    capa.addEventListener('input', entradaAsistenteTrampa);
    capa.addEventListener('change', entradaAsistenteTrampa);
  }
  pintarAsistenteTrampa();
  capa.classList.add('open');
}
function cerrarAsistenteTrampa(){
  const capa = document.getElementById('scrim-asistente-trampa');
  if(capa) capa.classList.remove('open');
  wt = null;
}
function trampaResumenGuardable(){
  const detalle = (wt.detalleFinal !== null ? wt.detalleFinal : trampaDetalleArmado(wt)).trim().slice(0, 200);
  return {nombre: wt.nombre.trim().slice(0, 40), detalle, amiga: !!wt.amiga, tipo: wt.forma, tamano: Math.max(1, Math.min(TAMANO_ELEMENTO_MAX, Math.round(num(wt.tam)) || 1)),
    color: wt.color, alfa: Number(wt.alfa), dano: wt.dano ? trampaDanoTexto(wt) : ''};
}
function pintarAsistenteTrampa(){
  const w = wt;
  if(!w) return;
  const cuerpo = document.getElementById('wt-cuerpo'), pie = document.getElementById('wt-pie');
  document.getElementById('wt-titulo').textContent = `Crear una trampa · paso ${w.paso + 1} de ${TRAMPA_PASOS.length}: ${TRAMPA_PASOS[w.paso]}`;
  const campo = (etiqueta, html, ayuda) => `<div class="f" style="margin-bottom:12px"><label>${etiqueta}</label>${html}${ayuda ? `<div class="hint" style="margin-top:4px">${ayuda}</div>` : ''}</div>`;
  let h = '';
  if(w.paso === 0){
    h = `<p class="hint" style="margin:0 0 10px">Elegí la clase que más se parezca a tu idea. Después ajustás todo.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px">${TRAMPA_TIPOS.map(t => `<button type="button" class="btn${w.tipoId === t.id ? ' primary' : ''}" data-wt-tipo="${t.id}" style="text-align:left;white-space:normal"><b>${t.nombre}</b><br><small>${t.ayuda}</small></button>`).join('')}</div>`;
  }else if(w.paso === 1){
    h = campo('¿Hace daño?', `<label class="tk-lapiz-check" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-wt-campo="dano"${w.dano ? ' checked' : ''}> Sí: se tira solo y se descuenta de la vida de quien la activa (restando su Defensa)</label>`)
      + (w.dano ? campo('Cuánto daño', `<div style="display:flex;gap:6px;align-items:center"><input type="number" min="1" max="20" data-wt-campo="dados" value="${esc(w.dados)}" style="width:70px"> d <select data-wt-campo="caras">${[4, 6, 8, 10, 12].map(c => `<option value="${c}"${num(w.caras) === c ? ' selected' : ''}>${c}</option>`).join('')}</select> + <input type="number" data-wt-campo="fijo" value="${esc(w.fijo)}" style="width:70px"></div>`, `Guía: nivel 1 → 1d6, 2 → 2d6, 3 → 3d6, 4 → 4d6, 5 → 5d6. Ahora: <b>${trampaDanoTexto(w)}</b>.`) : '')
      + campo('¿Aplica un estado?', `<select data-wt-campo="estado">${TRAMPA_ESTADOS.map(e => `<option value="${e[0]}"${w.estado === e[0] ? ' selected' : ''}>${e[1]}</option>`).join('')}</select>`, 'El estado se anota en la Mesa: <b>aplicarlo lo hace la mesa a mano</b> (la herramienta todavía no lo puede poner sola sobre otros).')
      + (w.estado ? (w.estado === 'Veneno'
          ? campo('Stacks de veneno', `<input type="number" min="1" max="10" data-wt-campo="stacks" value="${esc(w.stacks)}" style="width:90px">`)
          : campo('Duración (turnos)', `<input type="number" min="0" max="10" data-wt-campo="turnos" value="${esc(w.turnos)}" style="width:90px">`)) : '')
      + campo('¿Se puede evitar con una tirada?', `<div style="display:flex;gap:6px;align-items:center"><select data-wt-campo="salvacion">${TRAMPA_SALVACIONES.map(s => `<option value="${s}"${w.salvacion === s ? ' selected' : ''}>${s || 'No, no hay tirada'}</option>`).join('')}</select>${w.salvacion ? ` contra <input type="number" min="1" max="30" data-wt-campo="dificultad" value="${esc(w.dificultad)}" style="width:80px">` : ''}</div>`, 'Guía: dificultad 6 + 2 por nivel de la trampa. La tirada se resuelve a mano.')
      + campo('Algo más (opcional)', `<input type="text" maxlength="90" data-wt-campo="extra" value="${esc(w.extra)}" placeholder="ej. suena una alarma que alerta a 8 casillas">`);
  }else if(w.paso === 2){
    h = campo('Forma', `<select data-wt-campo="forma"><option value="flor"${w.forma === 'flor' ? ' selected' : ''}>Flor: un centro y su alrededor</option><option value="linea"${w.forma === 'linea' ? ' selected' : ''}>Línea</option><option value="libre"${w.forma === 'libre' ? ' selected' : ''}>Forma libre (pintar casilleros)</option></select>`)
      + (w.forma === 'libre' ? '' : campo(w.forma === 'flor' ? 'Radio' : 'Largo', `<input type="number" min="1" max="${TAMANO_ELEMENTO_MAX}" data-wt-campo="tam" value="${esc(w.tam)}" style="width:90px">`,
          w.forma === 'flor' ? '1 = una sola casilla. 2 = la casilla y su primer anillo, y así.' : 'Cuántas casillas de largo.'))
      + '<p class="hint">En el mapa, después de elegir "Cargar para colocarla", hacés clic donde va y arrastrás hasta el tamaño; se ajusta a lo de acá.</p>';
  }else if(w.paso === 3){
    h = campo('Nombre', `<input type="text" maxlength="40" data-wt-campo="nombre" value="${esc(w.nombre)}" placeholder="ej. Trampa de oso">`, 'Es lo que sale en la Mesa cuando se dispara (hasta 40 letras).')
      + campo('Color', `<div class="tk-lapiz-colores">${COLORES.map(c => `<button type="button" class="tk-color${c === w.color ? ' elegido' : ''}" data-wt-color="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>`)
      + campo('Transparencia', `<input type="range" min="0" max="100" step="5" data-wt-campo="alfa" value="${esc(w.alfa)}">`)
      + campo('Fuego amigo', `<label class="tk-lapiz-check" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-wt-campo="amiga"${w.amiga ? ' checked' : ''}> Sí: también la disparan tus aliados (y vos)</label>`, 'No: solo la disparan tus rivales. Las minas y derrumbes suelen ser "sí".');
  }else{
    const g = trampaResumenGuardable();
    h = `<p class="hint" style="margin:0 0 10px">Revisá el texto que se va a ver en la Mesa cuando alguien la active. Podés corregirlo.</p>
      ${campo('Nombre', `<b>${esc(g.nombre || '(sin nombre)')}</b> · ${g.tipo === 'flor' ? 'flor' : g.tipo} ${g.tipo === 'libre' ? '' : 'de ' + g.tamano} · ${g.amiga ? 'fuego amigo' : 'solo rivales'}`)}
      ${campo('Qué hace (máx. 200 letras)', `<textarea rows="4" maxlength="200" data-wt-campo="detalleFinal" style="width:100%">${esc(g.detalle)}</textarea>`, `<b>⚙ Automático:</b> ${g.dano ? `tira ${esc(g.dano)} de daño y se lo aplica a quien la activa (en un área, también a los creeps si sos GM; a los demás jugadores se les avisa en la Mesa)` : 'solo avisa en la Mesa cuando se dispara'}. <b>✋ A mano:</b> estados, tiradas para evitarla y cualquier otro efecto del texto.`)}`;
  }
  cuerpo.innerHTML = h;
  const ultimo = w.paso === TRAMPA_PASOS.length - 1;
  const bloqueado = (w.paso === 0 && !w.tipoId) || (w.paso === 3 && !w.nombre.trim());
  pie.innerHTML = `<button type="button" class="btn ghost" data-wt-nav="atras"${w.paso === 0 ? ' disabled' : ''}>← Atrás</button>
    ${ultimo ? `<button type="button" class="btn" data-wt-fin="guardar">💾 Guardar como recurrente</button><button type="button" class="btn primary" data-wt-fin="colocar">Cargar para colocarla</button>`
      : `<button type="button" class="btn primary" data-wt-nav="sig"${bloqueado ? ' disabled' : ''}>Siguiente →</button>`}`;
}
function clicAsistenteTrampa(e){
  if(!wt) return;
  if(e.target.closest('#wt-x')){ cerrarAsistenteTrampa(); return; }
  const tipo = e.target.closest('[data-wt-tipo]');
  if(tipo){
    const t = TRAMPA_TIPOS.find(x => x.id === tipo.dataset.wtTipo);
    Object.assign(wt, {tipoId: t.id, dano: !!t.dano, estado: t.estado || '', forma: t.forma, tam: t.tam, color: t.color, amiga: !!t.amiga, detalleFinal: null});
    pintarAsistenteTrampa();
    return;
  }
  const color = e.target.closest('[data-wt-color]');
  if(color){ wt.color = color.dataset.wtColor; pintarAsistenteTrampa(); return; }
  const nav = e.target.closest('[data-wt-nav]');
  if(nav && !nav.disabled){
    if(nav.dataset.wtNav === 'sig'){ wt.detalleFinal = null; wt.paso = Math.min(TRAMPA_PASOS.length - 1, wt.paso + 1); }
    else wt.paso = Math.max(0, wt.paso - 1);
    pintarAsistenteTrampa();
    return;
  }
  const fin = e.target.closest('[data-wt-fin]');
  if(fin){
    const g = trampaResumenGuardable();
    if(!g.nombre){ toast('Falta el nombre de la trampa'); return; }
    if(fin.dataset.wtFin === 'guardar'){
      guardarTrampaRecurrente(g);
      toast(`Trampa "${g.nombre}" guardada: la encontrás en "Trampas guardadas"`);
    }
    cerrarAsistenteTrampa();
    if(fin.dataset.wtFin === 'colocar') cargarTrampaEnPanel(g);
  }
}
function entradaAsistenteTrampa(e){
  if(!wt) return;
  const c = e.target.dataset && e.target.dataset.wtCampo;
  if(!c) return;
  wt[c] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  const sig = document.querySelector('#wt-pie [data-wt-nav="sig"]');
  if(sig && wt.paso === 3) sig.disabled = !wt.nombre.trim();   // el nombre habilita "Siguiente" sin redibujar
  // Lo que cambia otras partes de la pantalla se vuelve a dibujar (solo al confirmar el cambio, para no perder el foco al tipear).
  if(e.type === 'change' && ['dano', 'estado', 'salvacion', 'forma', 'caras', 'dados', 'fijo'].includes(c)) pintarAsistenteTrampa();
}

// Alerta roja en la Mesa cuando un personaje en sigilo hace algo que se sale de lo
// normal (Mover libre, gastar más No2 de los que tiene): que no se "chispotee" una
// regla sin que la mesa se entere. Solo avisa; no impide nada.
// Línea roja SIN nombres ni datos del sigilo: solo avisa que hace falta una tirada, para que
// nadie sepa quién ni por qué (tiene que tirar percepción y, si falla, misterio).
async function alertaRojaAnonima(origen, detalle){
  if(!fbDb || !fbUsuario || !fbMiembro) return;
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '',
      origen, formula: detalle || '', rolls: [], mod: 0, total: 0,
      desde: 'alerta-roja', cuando: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){ console.error('No se pudo publicar la alerta:', err); }
}
async function sigiloAlertaRoja(t, que, detalle){
  if(!t || !fbDb || !fbUsuario || !fbMiembro || !enSigilo(t)) return;
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '',
      origen: `⚠ ${nombreDe(t)} (en sigilo) ${que}`, formula: detalle || '', rolls: [], mod: 0, total: 0,
      desde: 'alerta-roja', cuando: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){ console.error('No se pudo publicar la alerta de sigilo:', err); }
}
// Al soltar un token en sigilo (mientras ÉL se mueve): corta la ruta en la primera casilla
// que cae en un cono rival (detección inmediata) y cuenta los pasos que da dentro de cada
// zona de alerta: corresponde una tirada de percepción por paso, que se anuncia en rojo en la
// Mesa. NO se interrumpe el movimiento por la zona de alerta: el oculto ve las zonas y decide
// cuándo entrar, así que sabe lo que hace (decidido 2026-09-19, escenario 1).
function sigiloEvaluarRuta(t, a){
  const rivales = rivalesDe(t).map(r => ({...zonasClaves(r), tok: r}));
  if(!rivales.length) return;
  const ruta = a.ruta;
  let corte = -1;
  for(let i = 1; i < ruta.length && corte < 0; i++){
    const k = nbPack(ruta[i].col, ruta[i].fila);
    if(rivales.some(z => z.cono.has(k))) corte = i;
  }
  const fin = corte >= 0 ? corte : ruta.length - 1;
  const avisos = [];
  rivales.forEach(z => {
    let pasos = 0;
    for(let i = 1; i <= fin; i++) if(z.alerta.has(nbPack(ruta[i].col, ruta[i].fila))) pasos++;
    if(pasos > 0) avisos.push({rival: z.nombre, pasos, tok: z.tok});
  });
  if(corte >= 0) ruta.length = corte + 1;
  if(avisos.length) sigiloAvisosPendientes.set(a.id, avisos);
}
function sigiloPublicarAvisos(id){
  const avisos = sigiloAvisosPendientes.get(id);
  sigiloAvisosPendientes.delete(id);
  const t = tokens.get(id);
  if(!avisos || !t) return;
  // Uno por rival que ve la zona; sin decir quién se mueve ni que está en sigilo.
  // 🕶 Un personaje escondido en la zona de un creep (2026-11-11, js/116): en vez del aviso anónimo, al GM le sale el cartel
  // «<creep> percibe movimientos cerca — tirá Percepción» (privado) y después el jugador tira su Sigilo.
  // 🔎 (2026-11-11, dueño: la Percepción siempre incierta y con cartel a quien tiene que tirarla): también cuando percibe un personaje — el cartel
  // incierto le sale a quien lo maneja (js/116 sigiloPedirPercepcion); el aviso anónimo de la Mesa queda solo si no se encuentra el token.
  avisos.forEach(av => {
    const puede = av.tok && typeof sigiloPedirPercepcion === 'function' && (av.tok.tipo !== 'creep' || (typeof sigiloEsDeJugador === 'function' && sigiloEsDeJugador(t)));
    if(puede){
      let rid = null; for(const [k, x] of tokens) if(x === av.tok){ rid = k; break; }
      if(rid){ sigiloPedirPercepcion(id, rid, av.pasos); return; }
    }
    alertaRojaAnonima(av.pasos === 1 ? '⚠ Hace falta una tirada de percepción' : `⚠ Hacen falta ${av.pasos} tiradas de percepción`);
  });
}
/* Quien pierde el sigilo porque lo DESCUBREN queda Marcado 2 turnos (regla del dueño, 2026-10-14: «aunque le dé el cooldown, tenga que estar sí o
   sí 2 turnos fuera de sigilo»; salir por las suyas, con el botón, no marca: eso no pasa por romperSigilo): brilla, se lo ve a través de la niebla y no puede volver a entrar en sigilo (Combatiente.agregarEstado lo rebota). Los cuenta su turno
   (P177: puesto fuera de su turno, el primer inicio no descuenta). Lo pone la pantalla que rompe el sigilo (el dueño del token o el GM). */
const SIGILO_MARCA_PERDIDA = 2;
async function marcarAlPerderSigilo(id){
  const t = tokens.get(id);
  if(!t || !t.fichaId) return;
  const spec = {nombre: 'Marcado', turnos: SIGILO_MARCA_PERDIDA, detalle: `Perdió el sigilo: ${SIGILO_MARCA_PERDIDA} turnos a la vista, sin poder volver a esconderse.`};
  try{
    if(t.tipo === 'creep') await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec));
    else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec, origen: 'Perdió el sigilo'});
  }catch(err){ console.error('No se pudo marcar al que perdió el sigilo:', err); toast(`✋ Marcalo a mano: ${nombreDe(t)} perdió el sigilo (Marcado ${SIGILO_MARCA_PERDIDA} turnos)`); }
}
async function romperSigilo(id, detector, motivo, sinMomento){   // motivo (opcional): otra causa que no sea que lo detecten (una trampa); sinMomento: ya lo cuenta otro momento (P146)
  const t = tokens.get(id);
  const e = t && estadoDe(t);
  const idx = e ? e.estados.findIndex(s => String((s && s.nombre) || '').trim().toLowerCase() === 'sigilo') : -1;
  if(idx < 0) return;
  sigiloRompiendo.add(id);
  try{
    await hudEstadoCambiar(t, idx, 'quitar');
    await marcarAlPerderSigilo(id);
    sigiloAviso(`🕶 ${nombreDe(t)} perdió el sigilo`, motivo || `Lo detectó ${detector}: entró en su cono de detección`);
    if(!sinMomento) momentoAbrir({tipo: 'sigilo', icono: '🕶', titulo: `¡${nombreDe(t)} quedó al descubierto!`, resultado: motivo || `Lo detectó ${detector}`, estado: 'listo'});   // P146 (js/16)
  }finally{ setTimeout(() => sigiloRompiendo.delete(id), 3000); }
}
/* 🕶 El daño en área delata (dueño, 2026-11-01: «la 2 … me parece bien así»): si un golpe de ÁREA (habilidad o arma especial de objetivo área, onda,
   cono o línea; una zona que pega; la explosión o el daño de una trampa) le saca a alguien que está en Sigilo MÁS vida que su valor de Sigilo
   (Destreza + bonos: el mismo número que tira para no ser descubierto, js/16), sale del sigilo. Sin tirada y SIN el Marcado 2 turnos de cuando lo
   descubren (no lo encontraron: se delató). Si le saca igual o menos, o no le saca vida (lo esquivó, lo resistió, un escudo), sigue oculto.
   La pantalla que aplicó el daño (la que puede tocar sus estados); si no puede, avisa para hacerlo a mano. → true si lo sacó. */
function sigiloValorDe(t){
  if(!t) return 0;
  if(t.tipo === 'creep'){ const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null; return sc ? num(CreepCalculo.statValor(sc, 'sigilo')) : 0; }
  const f = fichasPub.get(String(t.fichaId || '').split(SEP_INVOCACION)[0]);
  return f && f.resumen ? num(f.resumen.sigilo !== undefined ? f.resumen.sigilo : f.resumen.des) : 0;
}
async function sigiloDelatarPorDano(id, saco, origen){
  const t = tokens.get(id);
  saco = Math.round(num(saco));
  if(!t || saco <= 0 || !enSigilo(t) || sigiloRompiendo.has(id)) return false;
  const valor = sigiloValorDe(t);
  if(saco <= valor){ sigiloAguantaAvisar(t, saco, valor, origen); return false; }
  const txt = `${origen ? origen + ': ' : ''}el golpe le sacó ${saco} de vida, más que su Sigilo (${valor})`;
  const e = estadoDe(t);
  const idx = e ? e.estados.findIndex(s => String((s && s.nombre) || '').trim().toLowerCase() === 'sigilo') : -1;
  if(idx < 0 || !puedoCambiarEstados(t)){ toast(`✋ ${nombreDe(t)} se delató (${txt}): sacale el Sigilo a mano`); return false; }
  sigiloRompiendo.add(id);
  try{
    await hudEstadoCambiar(t, idx, 'quitar');
    sigiloAviso(`🕶 ${nombreDe(t)} se delató y salió del sigilo`, txt);
    toast(`🕶 ${nombreDe(t)} se delató: ${txt}`);
    return true;
  }catch(err){ console.error('No se pudo sacar el sigilo:', err); toast(`✋ ${nombreDe(t)} se delató (${txt}): sacale el Sigilo a mano`); return false; }
  finally{ setTimeout(() => sigiloRompiendo.delete(id), 3000); }
}
/* 🥷 El daño no alcanzó para delatarlo (dueño, 2026-11-23): un cartel corto con la cuenta, SOLO a quien maneja al escondido (un personaje o su
   invocación: quien tiene 🎮 el control, si no su dueño; un creep: el GM). Nadie más lo ve, ni en la Crónica (js/16, tipo 'sigilo-aguanta'). Lo
   publica la pantalla que aplicó el daño (la suya, la del GM o la que resolvió el duelo oculto): cualquier daño que pasa por sigiloDelatarPorDano. */
function sigiloManejaUids(t){
  if(!t) return [];
  if(t.tipo === 'creep'){ const gms = []; for(const [uid, m] of miembros) if(m && m.gm) gms.push(uid); return gms; }
  const f = fichasPub.get(String(t.fichaId || '').split(SEP_INVOCACION)[0]);
  const u = (f && f.resumen && f.resumen.control) || (f && f.duenoUid) || t.duenoUid || '';
  return u ? [u] : [];
}
function sigiloAguantaAvisar(t, saco, valor, origen){
  if(!t || !Combatiente.sigiloAguanta(saco, valor) || typeof momentoAbrir !== 'function') return;
  const para = sigiloManejaUids(t);
  if(!para.length) return;
  const creep = t.tipo === 'creep', txt = Combatiente.sigiloAguantaTxt(saco, valor, {creep, nombre: nombreDe(t)});
  momentoAbrir({tipo: 'sigilo-aguanta', icono: '🥷', titulo: creep ? `${nombreDe(t)} sigue escondido` : 'Seguís escondido', estado: 'listo', resultado: txt,
    datos: {paraUids: para, aviso: true, tituloAviso: creep ? `${nombreDe(t)} sigue escondido` : 'Seguís escondido', textoAviso: txt,
      veredicto: {tono: 'neutro', grande: `🥷 −${Math.round(num(saco))}`, chico: `${origen ? origen + ': ' : ''}${Math.round(num(saco))} de daño, Sigilo ${Math.round(num(valor))}`}}})
    .catch(err => console.error('El aviso del sigilo que aguanta:', err));
}
// Cada vez que algo se movió o cambió de sigilo: si un token en sigilo que puedo
// manejar (mi personaje; el GM, sus creeps) quedó dentro de un cono rival, pierde el sigilo.
function sigiloRevisar(){
  if(!fbUsuario) return;
  const firma = [...tokens.entries()].map(([id, t]) => `${id}:${t.col},${t.fila},${t.rotacion || 0},${t.oculto ? 1 : 0},${enSigilo(t) ? 1 : 0}`).join('|') + '#' + solidosFirma() + '#' + nieblaSet().size;
  if(firma === sigiloFirmaRev) return;
  sigiloFirmaRev = firma;
  tokens.forEach((t, id) => {
    if(sigiloRompiendo.has(id) || !puedoCambiarVida(t) || !enSigilo(t)) return;
    const k = nbPack(t.col, t.fila);
    // 🌫 Adentro de una niebla (la de una varita, la Bomba de humo: 2026-10-26, visto en el mapa) solo lo ve un rival pegado: el cono de los demás no llega.
    const enNiebla = nieblaSet().has(k);
    const det = rivalesDe(t).filter(r => !(enNiebla && distanciaHex(r, t) > 1)).map(zonasClaves).find(z => z.cono.has(k));
    if(det) romperSigilo(id, det.nombre);
  });
}

// Marca "?" atenuada de la última posición vista de un token (niebla y sigilo).
function dibujarFantasma(col, fila, color, z){
  const c = hexCentro(col, fila);
  trazarPuntos(verticesHex(c.x, c.y, HEX * 0.68));
  ctx.fillStyle = colorConAlfa(color || '#9A867E', 0.35); ctx.fill();
  ctx.setLineDash([5 / z, 4 / z]);
  ctx.strokeStyle = 'rgba(237,227,210,.75)'; ctx.lineWidth = 2 / z; ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${HEX * 0.7}px "Space Grotesk", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(237,227,210,.85)';
  ctx.fillText('?', c.x, c.y + HEX * 0.04);
}
// Sigilo: un rival que se escondió a la vista deja su última posición conocida
// marcada SIGILO_MARCA_TURNOS turnos (los que pasa el Mantenimiento). Es de cada
// navegador: se anota mientras se lo ve y nace cuando desaparece por el sigilo.
const SIGILO_MARCA_TURNOS = 2;
const sigiloUltimaVista = new Map();   // tokenId -> {col, fila}: dónde lo vi antes de esconderse
const sigiloFantasmas = new Map();     // tokenId -> {col, fila, hasta}
// ¿Es un token que YO no veo por estar en sigilo? (jugador: los creeps; GM: los
// personajes, salvo con su 👁).
/* 👁 Etéreo (2026-10-20, el Ojo de Kicillof; dueño: «lo pueden ver, pero no pueden hacerle nada»): se ve (medio transparente) pero no es objetivo de
   nada (ataques, habilidades, áreas, el salto del rayo), no dispara trampas ni zonas y no da ni recibe ataques de oportunidad. */
// (2026-10-20: también el estado Etéreo, de cualquiera: lo público de sus estados; el GM, los de un creep en su ficha privada.)
function etereoDe(t){
  if(!t) return false;
  const r = (vinculo(t) || {}).resumen || {};
  return !!((t.tipo === 'pj' && r.etereo) || Combatiente.etereo(r.estados) || (t.tipo === 'creep' && soyGM && typeof creepPrivadoDe === 'function' && Combatiente.etereo((creepPrivadoDe(t.fichaId) || {}).estados)));
}
const invisibleParaRivales = t => !!(t && t.tipo === 'pj' && ((vinculo(t) || {}).resumen || {}).invisible);   // (nada lo publica hoy)
const ojoDe = t => t && t.tipo === 'pj' ? Math.max(0, Math.round(num(((vinculo(t) || {}).resumen || {}).ojo))) : 0;
function ocultoPorSigiloParaMi(t){
  // 🔦 Atacó desde ahí (js/82): se lo ve en esa casilla hasta que se mueva o pase la ronda, esté en sigilo o invisible (2026-10-28, probando con la
  // cuenta del GM: la marca estaba, pero el GM lo seguía viendo como «?»).
  if(typeof delatadoToken === 'function' && delatadoToken(t)) return false;
  if(invisibleParaRivales(t)) return soyGM && !ojoRevelando;
  if(!enSigilo(t)) return false;
  // «Ve lo oculto» de un aliado, o una luz que revela (el Destello revelador de un creep, antes Luz para los suyos, 2026-10-26: también del lado del GM), lo deja ver.
  return soyGM ? (t.tipo === 'pj' && !ojoRevelando && !reveladaCasilla(t)) : (t.tipo === 'creep' && !reveladaCasilla(t));
}
function sigiloFantasmasActualizar(){ sinOjo(sigiloFantasmasRevisar); }   // 👁 (P322) la marca «?» se deja igual con el ojo prendido
function sigiloFantasmasRevisar(){
  tokens.forEach((t, id) => {
    if(t.oculto || !(soyGM ? t.tipo === 'pj' : t.tipo === 'creep')) return;
    if(enSigilo(t)){
      const u = sigiloUltimaVista.get(id);
      if(u && !sigiloFantasmas.has(id) && ocultoPorSigiloParaMi(t)){
        sigiloFantasmas.set(id, {col: u.col, fila: u.fila, hasta: (mantenimientoNumero || 0) + SIGILO_MARCA_TURNOS});
      }
    }else{
      if(tokenVisiblePorNiebla(t)) sigiloUltimaVista.set(id, {col: t.col, fila: t.fila});
      sigiloFantasmas.delete(id);
    }
  });
  [...sigiloFantasmas.keys(), ...sigiloUltimaVista.keys()].forEach(id => {
    if(!tokens.has(id)){ sigiloFantasmas.delete(id); sigiloUltimaVista.delete(id); }
  });
}

// El GM no ve a los personajes en sigilo, salvo apretando el ojo 👁: al
// prenderlo se avisa a todos los jugadores (línea roja en la Mesa y un
// destello con un ojo, ver `mesaAlertaOjo` en comun/mesa.js). Se apaga solo
// al recargar.
let ojoRevelando = false;
function renderOjo(){
  const b = $('#btn-ojo');
  $('#btn-ojo-menu').classList.toggle('revelando', ojoRevelando);
  b.classList.toggle('primary', ojoRevelando);
  b.textContent = ojoRevelando ? '👁 Ocultar de nuevo' : '👁 Revelar lo oculto';
  // 👁 (2026-11-24, dueño: «revisemos bien qué hace exactamente revelar lo oculto»): mientras está prendido, un cartelito fijo arriba del mapa
  // (el botón del ojo solo se ponía rojo); lo que se ve solo por eso lleva un contorno rojo punteado y un 👁 (reveladoPorOjo, js/05).
  avisoVista('revelando', ojoRevelando ? {icono: '👁', titulo: 'Revelando lo oculto', detalle: 'Lo que ves solo por esto lleva un contorno rojo punteado y un 👁.',
    color: '#D8524B', accion: 'Apagar', alAccion: () => $('#btn-ojo').click(),
    globo: 'Ves a los personajes e invocaciones en sigilo, invisibles o adentro de una nube, las trampas de los jugadores, los duelos y las áreas de un escondido y lo que hacen. Los mensajes secretos entre jugadores siguen privados.'} : null);   // 🗂 js/179
}
/* 👁 ¿Esta pantalla ve esto SOLO porque el GM está revelando lo oculto? (2026-11-24): se mira lo mismo con el ojo apagado. Sirve para marcarlo
   distinto (el token y la trampa con un contorno rojo punteado y un 👁; el área en rojo; la fila del orden de turnos y el duelo con un 👁).
   Con «Como jugador» (js/05 dibuja con soyGM en falso) no marca nada. */
function conOjoApagado(f){
  if(!soyGM || !ojoRevelando) return false;
  ojoRevelando = false;
  try{ return !!f(); }catch(err){ return false; } finally { ojoRevelando = true; }
}
/* 👁 El ojo es solo para mirar (P322, 2026-11-28): todo lo que decide algo del juego se mira con `sinOjo` (el estado real, como con el ojo
   apagado): a quién alcanza un área y si va aparte (js/130), a quién se elige de objetivo y quién brilla (js/13), quién tapa la línea de tiro (js/32)
   o el paso (js/06), el Salto, el Barrido, el Flash de un creep, Enyetar, la trampa a la vista de un rival (js/79), quién está escondido para los
   turnos y las zonas (js/29). `f` tiene que ser sincrónica. */
function sinOjo(f){ return NoVisto.sinOjo(() => ojoRevelando, v => { ojoRevelando = v; }, f); }
// ¿Está escondido para esta pantalla? (en sigilo, invisible o adentro de una nube; mirado sin el ojo). La niebla de guerra no cuenta.
const escondidoParaMi = t => !!t && sinOjo(() => ocultoPorSigiloParaMi(t) || tapadoPorNiebla(t));
/* 🥷 ¿Está escondido para el bando de un rival? (2026-11-29, P395: el ataque de oportunidad, js/17 y js/02). `bando` = 'pj' (personajes e
   invocaciones) o 'creep'. El mismo criterio que `escondidoParaMi` (Sigilo, invisible, adentro de una nube), pero mirado desde ese bando y no desde
   esta pantalla: la nube lo tapa si nadie de ese bando está pegado; lo revela el Ve lo oculto de alguien de ese bando que lo tenga a la vista, o una
   luz que revela. No mira el ojo del GM. La cuenta: NoVisto.escondidoParaRival. */
function escondidoParaBando(t, bando){
  if(!t || !bando || t.tipo === bando) return false;
  const k = nbPack(t.col, t.fila), del = bando === 'creep' ? x => x.tipo === 'creep' : x => x.tipo !== 'creep';
  const suyos = [...tokens.values()].filter(x => x && x !== t && !x.oculto && del(x));
  const tapado = nieblaSet().has(k) && !marcado(t) && !suyos.some(x => distanciaHex(x, t) <= 1);
  const revelado = luzReveladas().has(k) || suyos.some(x => { const R = veOcultoDe(x); return R > 0 && distanciaHex(x, t) <= R && celdasVisionDe(x).includes(k); });
  return NoVisto.escondidoParaRival({sigilo: enSigilo(t), invisible: invisibleParaRivales(t), tapado, revelado,
    delatado: typeof delatadoToken === 'function' && delatadoToken(t)});
}
const reveladoPorOjo = t => !!t && conOjoApagado(() => !tokenVisiblePorNiebla(t) || ocultoPorSigiloParaMi(t));
const elementoReveladoPorOjo = el => !!el && conOjoApagado(() => !puedeVerElemento(el));
$('#btn-ojo').onclick = async () => {
  if(!soyGM) return;
  ojoRevelando = !ojoRevelando;
  renderOjo(); renderIniciativa(); pedirDibujo();
  if(typeof Duelo !== 'undefined' && Duelo.refiltrarOcultos) Duelo.refiltrarOcultos();   // 🙈 el duelo de un escondido aparece (o se va) al toque
  if(!ojoRevelando){
    toast('Volvés a no ver lo oculto');
    // También se avisa a la mesa (línea común, sin el destello del ojo): lo oculto vuelve a estarlo.
    sigiloAviso('👁 El GM dejó de revelar lo oculto', 'Vuelve la visión normal: lo que estaba en sigilo vuelve a estar oculto');
    return;
  }
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: 'GM',
      origen: 'El GM está revelando lo oculto', formula: 'Todo lo que estaba en sigilo se ve ahora',
      rolls: [], mod: 0, total: 0, desde: 'alerta',
      cuando: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){
    console.error('No se pudo avisar a los jugadores:', err);
    ojoRevelando = false; renderOjo(); renderIniciativa(); pedirDibujo();
    if(typeof Duelo !== 'undefined' && Duelo.refiltrarOcultos) Duelo.refiltrarOcultos();
    toast('No se pudo avisar a los jugadores, así que no se reveló nada');
  }
};
// El jugador con un personaje suyo en sigilo ve el mapa con un tinte violáceo.
function yoEnSigilo(){
  if(soyGM || !fbUsuario) return false;
  for(const t of tokens.values()){
    if(t.tipo === 'pj' && t.duenoUid === fbUsuario.uid && !(t.fichaId && t.fichaId.includes(SEP_INVOCACION)) && enSigilo(t)) return true;
  }
  return false;
}
// ¿A mí me interesa el sigilo ajeno ahora mismo? Jugador: tiene un personaje suyo en sigilo.
// GM: tiene algún creep en sigilo. Mismo criterio que antes usaba zonasParaVer().
function huboAlguienEnSigilo(){
  return soyGM ? [...tokens.values()].some(t => t.tipo === 'creep' && enSigilo(t)) : yoEnSigilo();
}
// Entrar en sigilo prende el modo lentes solo (2026-09-22, a pedido del dueño): antes se
// dibujaban TODAS las zonas de los rivales de una, apenas alguien entraba en sigilo — ahora
// hace falta tocar un token (o el 👁 de "ver todas") para verlas, como con 👓 Ver conos normal.
let sigiloPropioPrevio = false;
// Los primeros segundos después de cargar no cuentan como "alguien entró en sigilo" (2026-10-02: con F5, el GM con un creep en sigilo veía
// los lentes prenderse solos): ahí solo se toma nota de cómo está.
const autoLentesDesde = Date.now() + 8000;
function revisarAutoLentes(){
  const ahora = huboAlguienEnSigilo();
  if(Date.now() < autoLentesDesde){ sigiloPropioPrevio = ahora; return; }
  // (2026-11-20: entrar en sigilo ya NO prende los 👓 lentes. Para eso está el botón «🕵 Ver zonas de riesgo (Ctrl + L)», js/124, que aparece
  // latiendo; con los lentes prendidos y el propio token seleccionado se veía el cono PROPIO, y se confundía con el de los rivales.)
  sigiloPropioPrevio = ahora;
  if(typeof renderBotonVisionSigilo === 'function') renderBotonVisionSigilo();   // 👁 el botón de los campos de visión (js/79)
}

// ¿Puedo ver la estela (el rastro de movimiento) de este token? (2026-09-24, pedido del dueño): un token oculto por el GM
// no deja rastro para los jugadores, y uno en sigilo solo lo dejan a la vista del propio usuario y sus aliados (los demás
// personajes; nunca los creeps). El GM ve el rastro de sus creeps siempre; el de un personaje en sigilo, solo con el 👁.
// Se decide al DIBUJAR (no al recibir la ruta), así un token que entra en sigilo justo después de moverse también pierde
// su estela apenas se sabe.
function estelaVisibleDe(t){
  if(!t) return true;
  if(t.oculto && !soyGM) return false;
  if(enSigilo(t)) return soyGM ? (t.tipo === 'creep' || ojoRevelando) : t.tipo === 'pj';
  return true;
}

// Aliados (personajes jugadores e invocaciones) se ven siempre; el resto,
// solo dentro del campo de visión.
/* 👁 ¿El bando del GM ve a `t`? (2026-12-18, dueño: «aunque el máster no vea la niebla de guerra, que los creeps no puedan atacar más allá de su
   rango de visión, que depende de la luz del escenario»). La misma regla que los jugadores, al revés: cuenta lo que ve cualquier creep (todo el
   bando, como los jugadores comparten la suya), con la luz de la escena, su cono y lo que tapa la vista; y quien lleva luz (o está parado en una
   luz del piso) se ve de lejos si nada tapa la línea («la luz lo delata»). Sin niebla de guerra, o sin creeps en el mapa, se ve todo.
   Solo avisa: el GM puede atacar igual (js/13, dueloElegirObjetivoMapa). */
function creepsVen(t, propia){   // propia: 🌫 la niebla propia del GM (js/178): vale aunque la niebla del mapa esté apagada, y sin creeps no ven nada
  if(!t) return true;
  if(!nieblaActiva && !propia) return true;
  const k = nbPack(t.col, t.fila);
  if(typeof delatadasPjCeldas === 'function' && delatadasPjCeldas().has(k)) return true;   // 🔦 atacó desde ahí: esa casilla la ven hasta que pase la ronda (js/82)
  const creeps = [...tokens.values()].filter(c => c && c.tipo === 'creep' && c !== t && !(estadoDe(c) || {}).muerto);
  if(!creeps.length) return !propia;
  if(creeps.some(c => celdasVisionDe(c).includes(k))) return true;
  // 🔥 Quien lleva luz, aunque todavía no esté parado ahí (la Vigilancia mira la casilla que va a pisar): se ve con la línea libre. Los que están
  // DENTRO de la luz de otro, y las luces del piso, ya entran en celdasVisionDe (N31, dueño, 2026-12-24).
  if(!(t.tipo === 'pj' && luzPortadaDe(t) > 0)) return false;
  const solidos0 = solidosSet(), nb = nieblaSet(), conParedes = hayParedes();
  return creeps.some(c => {
    const solidos = nb.size && !nb.has(nbPack(c.col, c.fila)) ? new Set([...solidos0, ...nb]) : solidos0;
    return (!solidos.size && !conParedes) || lineaLibre({col: c.col, fila: c.fila}, {col: t.col, fila: t.fila}, solidos, !conParedes);
  });
}
function tokenVisiblePorNiebla(t){
  if(tapadoPorNiebla(t)) return false;   // adentro de la niebla de una varita (2026-10-05)
  if(!t.oculto && marcado(t)) return true;   // Marcado (dueño, 2026-10-05): aunque vuelva la niebla de guerra, se lo sigue viendo
  if(typeof delatadoToken === 'function' && delatadoToken(t)) return true;   // 🔦 atacó desde ahí: se lo ve hasta que se mueva o pase la ronda (js/82; un creep para los jugadores, un personaje en sigilo para el GM)
  if(!soyGM && t.tipo === 'creep' && enSigilo(t) && !reveladaCasilla(t)) return false;   // creep en sigilo: los jugadores no lo ven (salvo que un aliado vea lo oculto ahí)
  if(soyGM && !ojoRevelando && t.tipo === 'pj' && (enSigilo(t) || invisibleParaRivales(t))) return false;   // personaje en sigilo (o invisible): el GM no lo ve sin el 👁
  if(t.tipo !== 'creep' && typeof nieblaPropiaAplica === 'function' && nieblaPropiaAplica()) return nieblaPropiaVerPj || creepsVen(t, true);   // 🌫 la niebla propia del GM: solo lo que ven sus creeps (js/178)
  if(!nieblaAplica() || t.tipo === 'pj') return true;
  return nieblaVista.has(nbPack(t.col, t.fila)) || oidoPorJugadores(t);   // o lo oyen (el punto ciego, 2026-10-15)
}

// Casillas (offsets en cubo) que ve un token según hacia dónde mira:
// radio VISION_RADIO menos la cuña de atrás. Una por cada uno de los 6 frentes.
const visionOffsets = [];
function offsetsVision(k, R){
  R = R || VISION_RADIO;
  const clave = k + ':' + R;
  if(visionOffsets[clave]) return visionOffsets[clave];
  const rot = k * 60 * Math.PI / 180;
  const bx = Math.sin(rot), by = -Math.cos(rot);   // "atrás" (el frente es (-sin, cos); 0° = abajo)
  const base = hexCentro(0, 0);
  const res = [];
  for(let dq = -R; dq <= R; dq++){
    for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){
      const p = hexCentro(cuboACol(dq, dr), cuboAFila(dq, dr));
      const vx = p.x - base.x, vy = p.y - base.y, largo = Math.hypot(vx, vy);
      if(largo > 0){
        const ang = Math.acos(Math.max(-1, Math.min(1, (vx * bx + vy * by) / largo))) * 180 / Math.PI;
        if(ang < VISION_CUNA_CIEGA - 1) continue;   // punto ciego (las diagonales traseras sí se ven)
      }
      res.push({dq, dr});
    }
  }
  return (visionOffsets[clave] = res);
}
// Luz que lleva un token (stat «Luz portada» de su ficha: farol, bengala, lámpara) y radio en que ve lo oculto (stat «Ve lo oculto»).
function statPjDe(t, campo){
  if(!t || t.tipo !== 'pj') return 0;
  const v = vinculo(t), r = v && v.resumen;
  return r && Number.isFinite(r[campo]) && r[campo] > 0 ? Math.min(30, Math.round(r[campo])) : 0;
}
// ✨ La luz de un creep (2026-12-18, el Gusano de luz: «Luz portada +1»): la publica su resumen (CreepCalculo.vistaPub). Uno escondido
// (oculto por el GM, en Sigilo) o caído no alumbra: delataría dónde está.
function luzCreepDe(t){
  if(!t || t.tipo !== 'creep' || t.oculto || t.bajoTierra || enSigilo(t)) return 0;
  const v = vinculo(t), r = v && v.resumen;
  if(!r || r.muerto) return 0;
  // Uno con Quemadura o con un Arma ígnea alumbra 1, como un personaje (N31, 2026-12-24).
  const arde = [...new Set((r.estados || []).filter(e => e && e.activo !== false && (e.nombre === 'Quemadura' || e.nombre === 'Arma ígnea')).map(e => e.nombre))].length;
  return Math.min(30, (Number.isFinite(r.luz) && r.luz > 0 ? Math.round(r.luz) : 0) + arde);
}
// 🔥 (N31, dueño, 2026-12-24) De día (Día claro o más) lo que alumbra no hace nada: ni suma visión ni delata.
const luzPortadaDe = t => !lucesSirven() ? 0 : t && t.tipo === 'creep' ? luzCreepDe(t) : statPjDe(t, 'luz'), veOcultoDe = t => statPjDe(t, 'veoculto');
// Ceguera (2026-10-07, la Varita del eclipse): un personaje ciego ve solo alrededor (2 casillas desde el 2026-10-20), para todos lados, y ni su propia luz.
function ciegoDe(t){
  if(!t || t.tipo !== 'pj') return false;
  const v = vinculo(t), r = v && v.resumen;
  return !!(r && (r.estados || []).some(e => e && (e.ceguera || String(e.nombre || '').trim() === 'Ceguera')));
}
const offsetsDisco = [];   // flor completa de radio R (la luz que se lleva encima ilumina para todos lados, sin punto ciego)
function celdasDisco(R){
  if(offsetsDisco[R]) return offsetsDisco[R];
  const res = [];
  for(let dq = -R; dq <= R; dq++) for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) res.push({dq, dr});
  return (offsetsDisco[R] = res);
}
// Radio de visión de un token: la luz de la escena + lo que suman sus ítems y pasivas (Visión de la ficha: base 6, ej. Ojo avizor +2).
function radioVisionDe(t){
  let bonus = 0;
  if(t && t.tipo === 'pj'){
    const v = vinculo(t), r = v && v.resumen;
    if(r && Number.isFinite(r.vision) && r.vision > 0) bonus = r.vision - VISION_RADIO;
  } else if(t && t.tipo === 'creep'){   // ✨ la visión de más de un creep (2026-12-18, el Cuerpo luminoso: Campo de visión +1)
    const v = vinculo(t), r = v && v.resumen;
    if(r && Number.isFinite(r.visionMas) && r.visionMas > 0) bonus = Math.round(r.visionMas);
  }
  bonus += luzPortadaDe(t);   // 🔥 la luz que lleva suma a lo que ve (N31, dueño, 2026-12-24: «si la antorcha expande tu visión en 3…»)
  return Math.max(1, Math.min(30, luzEscena + bonus));
}
// ✨ Las casillas que alumbran los creeps con luz (2026-12-18): el disco de cada uno, sin lo que le tapa un Sólido o una pared.
// 🔥 (N31, 2026-12-24) Y al revés, las de los personajes para los creeps: su token y esas casillas alrededor («lo que le muestra a tus enemigos es tu
// token y los 3 casilleros alrededor»). `lucesFirma` dice si cambió alguna luz (las de encima, las del piso, la de la escena).
const lucesCache = {creep: {firma: null, set: new Set()}, pj: {firma: null, set: new Set()}};
const lucesTokenFirma = tipo => { let f = ''; tokens.forEach((c, id) => { const L = c && c.tipo === tipo && !c.oculto && !enSigilo(c) ? luzPortadaDe(c) : 0; if(L) f += `${id}:${c.col},${c.fila},${L};`; }); return f; };
const lucesFirma = () => luzEscena + '#' + lucesTokenFirma('pj') + '#' + lucesTokenFirma('creep') + '#' + luzPisoCalcular().firma;
function lucesDe(tipo){
  const f = lucesTokenFirma(tipo), cache = lucesCache[tipo];
  if(!f) return LUCES_NADA;
  const firma = f + '#' + solidosFirma();
  if(cache.firma !== firma){ cache.firma = firma; cache.set = lucesCalcular(tipo); }
  return cache.set;
}
const LUCES_NADA = new Set();
function lucesCalcular(tipo){
  const out = new Set();
  let solidos = null, conParedes = false;
  tokens.forEach(c => {
    const L = c && c.tipo === tipo && !c.oculto && !enSigilo(c) ? luzPortadaDe(c) : 0;
    if(!L) return;
    if(!solidos){ solidos = solidosSet(); conParedes = hayParedes(); }
    const c0 = hexACubo({col: c.col, fila: c.fila});
    celdasDisco(L).forEach(o => {
      const col = cuboACol(c0.q + o.dq, c0.r + o.dr), fila = cuboAFila(c0.q + o.dq, c0.r + o.dr);
      if((solidos.size || conParedes) && !lineaLibre({col: c.col, fila: c.fila}, {col, fila}, solidos, !conParedes)) return;
      out.add(nbPack(col, fila));
    });
  });
  return out;
}
// sinLuces: sin lo que alumbran los personajes (el Sigilo no se pierde por la luz de un compañero, js/72).
function celdasVisionDe(t, ignorarSolidos, sinLuces){
  const k = ((Math.round(num(t.rotacion || 0) / 60) % 6) + 6) % 6;
  const c0 = hexACubo({col: t.col, fila: t.fila});
  const solidos0 = ignorarSolidos ? new Set() : solidosSet();
  const origen = {col: t.col, fila: t.fila};
  // La niebla de una varita (2026-10-05): desde afuera tapa como un Sólido; desde adentro se ve a 1.
  const nb = nieblaSet(), enNiebla = nb.has(nbPack(t.col, t.fila));
  const solidos = nb.size && !enNiebla ? new Set([...solidos0, ...nb]) : solidos0;
  const conParedes = !ignorarSolidos && hayParedes();   // las paredes de línea fina (js/34)
  const res = [], ciego = ciegoDe(t), ojo = ojoDe(t);   // 👁 el Ojo: una flor para todos lados
  (ojo ? celdasDisco(ojo) : ciego ? celdasDisco(Combatiente.CEGUERA_VISION) : offsetsVision(k, enNiebla ? 1 : radioVisionDe(t))).forEach(o => {
    const col = cuboACol(c0.q + o.dq, c0.r + o.dr), fila = cuboAFila(c0.q + o.dq, c0.r + o.dr);
    // Los elementos Sólidos tapan la vista: no se ve lo que queda detrás.
    if(!ojo && (solidos.size || conParedes) && !lineaLibre(origen, {col, fila}, solidos, !conParedes)) return;   // (👁 el Ojo: nada le tapa la vista, dueño 2026-10-20)
    res.push(nbPack(col, fila));
  });
  // Las luces del piso (luz flotante): se ven desde donde no las tape un Sólido, aunque estén lejos.
  const lp = ciego ? null : luzPisoSet();
  if(lp && lp.size) lp.forEach(k => { const c = nbUnpack(k); if(!res.includes(k) && ((!solidos.size && !conParedes) || lineaLibre(origen, c, solidos, !conParedes))) res.push(k); });
  // ✨ La luz de los creeps (2026-12-18): lo que alumbra un creep (su disco, sin lo que tapa desde él) se ve desde lejos, como las luces del
  // piso, si nada tapa la línea. Así se lo ve en la oscuridad. (Solo para los personajes: lo que ve el bando del GM ya cuenta su propia luz.)
  // 🔥 Y al revés (N31, 2026-12-24): los creeps ven de lejos lo que alumbran los personajes, con quien esté ahí adentro.
  if(!ciego && !(sinLuces && t.tipo === 'creep')){
    const L = lucesDe(t.tipo === 'creep' ? 'pj' : 'creep');
    if(L.size){ const ya = new Set(res); L.forEach(k => { if(!ya.has(k)){ const c = nbUnpack(k); if((!solidos.size && !conParedes) || lineaLibre(origen, c, solidos, !conParedes)) res.push(k); } }); }
  }
  // Luz portada: un disco completo alrededor (sin punto ciego), también tapado por los Sólidos.
  const luz = ciego ? 0 : luzPortadaDe(t);
  if(luz > 0){
    const vistas = new Set(res);
    celdasDisco(enNiebla ? Math.min(1, luz) : luz).forEach(o => {
      const col = cuboACol(c0.q + o.dq, c0.r + o.dr), fila = cuboAFila(c0.q + o.dq, c0.r + o.dr);
      if((solidos.size || conParedes) && !lineaLibre(origen, {col, fila}, solidos, !conParedes)) return;
      vistas.add(nbPack(col, fila));
    });
    return [...vistas];
  }
  return res;
}
/* Las luces del piso (2026-10-08, Varita de la luz flotante): una zona con `zonaLuz` ilumina sus casillas para todos (se las ve desde lejos si nada
   tapa la vista) y, mientras dura, deja ver lo oculto que tiene adentro (trampas escondidas, creeps en sigilo). Al apagarse vuelve a quedar oculto:
   no se «descubre» para siempre. */
// Solo la que lo dice (`revela` en su zonaEstado, 2026-10-08: la luz flotante sí, la del farol Común no) deja ver lo oculto; todas iluminan.
let luzPisoCache = {firma: null, set: new Set(), revela: new Set()};
const luzRevela = el => { try{ return !!(JSON.parse(el.zonaEstado || '{}') || {}).revela; }catch(e){ return false; } };
// `sinLuz` (2026-10-19, la Bombucha de talco): revela lo oculto de adentro pero no ilumina ni destapa la niebla (solo se ve si ya está a la vista).
const luzSinLuz = el => { try{ return !!(JSON.parse(el.zonaEstado || '{}') || {}).sinLuz; }catch(e){ return false; } };
function luzPisoCalcular(){
  let f = '';
  const deDia = !lucesSirven();
  // 🔥 El fuego del piso alumbra su área y 1 casilla más alrededor (N31, dueño, 2026-12-24). Una trampa de fuego sin disparar, no.
  const arde = el => !deDia && typeof esFuego === 'function' && esFuego(el) && !el.invisible && !(el.trampa && !el.disparada);
  elementos.forEach((el, id) => { if(el.zona && el.zonaLuz) f += `${id}:${el.origen.col},${el.origen.fila};`; else if(arde(el)) f += `f${id}:${celdasDeElemento(el).map(c => c.col + ',' + c.fila).join(' ')};`; });
  if(f) f = (deDia ? 'dia' : 'noche') + solidosFirma() + '|' + f;
  if(f === luzPisoCache.firma) return luzPisoCache;
  const set = new Set(), revela = new Set();
  elementos.forEach(el => { if(el.zona && el.zonaLuz){ const r = luzRevela(el), sl = luzSinLuz(el); celdasDeElemento(el).forEach(c => { if(!sl && !deDia) set.add(nbPack(c.col, c.fila)); if(r) revela.add(nbPack(c.col, c.fila)); }); } });
  const sol = f ? solidosSet() : null, conParedes = f ? hayParedes() : false;
  elementos.forEach(el => { if(!(el.zona && el.zonaLuz) && arde(el)) celdasDeElemento(el).forEach(c => {
    set.add(nbPack(c.col, c.fila));
    vecinosDeCelda(c).forEach(v => { if((!sol.size && !conParedes) || lineaLibre(c, v, sol, !conParedes)) set.add(nbPack(v.col, v.fila)); });
  }); });
  luzPisoCache = {firma: f, set, revela};
  return luzPisoCache;
}
const luzPisoSet = () => luzPisoCalcular().set, luzReveladas = () => luzPisoCalcular().revela;
const iluminadaPorLuz = el => { const s = luzReveladas(); return !!s.size && celdasDeElemento(el).some(c => s.has(nbPack(c.col, c.fila))); };
// Lo oculto que ven los personajes con «Ve lo oculto» (radio) dentro de su campo de visión: creeps en sigilo y trampas escondidas.
let revelaFirma = '', reveladas = new Set();
function revelarActualizar(){
  const firma = [...tokens.entries()].filter(([, t]) => veOcultoDe(t) > 0 && !t.oculto).map(([id, t]) => `${id}:${t.col},${t.fila},${t.rotacion || 0},${veOcultoDe(t)},${luzPortadaDe(t)},${radioVisionDe(t)}`).join('|') + '#' + solidosFirma();
  if(firma === revelaFirma) return;
  revelaFirma = firma;
  reveladas = new Set();
  tokens.forEach(t => {
    const R = veOcultoDe(t);
    if(!R || t.oculto) return;
    if(soyGM ? t.tipo !== 'creep' : t.tipo === 'creep') return;   // cada bando descubre con la visión de sus propios tokens
    celdasVisionDe(t).forEach(k => { if(distanciaHex({col: t.col, fila: t.fila}, nbUnpack(k)) <= R) reveladas.add(k); });
  });
  if(!reveladas.size) return;
  elementos.forEach((el, id) => {
    if(el.trampa && !el.disparada && !trampasVistas.has(id) && celdasDeElemento(el).some(c => reveladas.has(nbPack(c.col, c.fila)))) descubrirTrampa(id);
  });
}
const reveladaCasilla = t => reveladas.has(nbPack(t.col, t.fila)) || luzReveladas().has(nbPack(t.col, t.fila));   // (o la alumbra una luz del piso que revela)

// ¿Este token descubre niebla? Los personajes sí; sus invocaciones también,
// mientras estén invocadas y vivas.
function daVision(t){
  if(t.tipo !== 'pj' || t.oculto) return false;
  if(t.fichaId && t.fichaId.includes(SEP_INVOCACION)){
    const e = estadoDe(t);
    return !!e && !e.dormida && !e.muerto;
  }
  return true;
}
// ⭕ ¿Desde `origen` se ve la casilla `c` de adentro de una figura? La línea entra a la figura desde una casilla que se ve (`real`) y ya no sale.
function figuraAdentroVisible(origen, c, dentro, real){
  const l = lineaHex(origen, c);
  const i = l.findIndex(x => dentro.has(nbPack(x.col, x.fila)));
  if(i <= 0 || !real.has(nbPack(l[i - 1].col, l[i - 1].fila))) return false;
  for(let j = i; j < l.length; j++) if(!dentro.has(nbPack(l[j].col, l[j].fila))) return false;
  return true;
}
// Recalcula lo que se ve ahora (y las últimas posiciones vistas) cuando algo
// se movió, y suma lo nuevo a lo descubierto. Se llama al empezar a dibujar.
function nieblaActualizar(){
  if(!nieblaActiva){
    if(nieblaVista.size || nieblaFantasmas.size || nieblaFirma){ nieblaVista = new Set(); nieblaEnteros = new Set(); nieblaOida = new Set(); nieblaOida1 = new Set(); nieblaFantasmas.clear(); nieblaFirma = ''; }
    return;
  }
  const firma = [...tokens.entries()].map(([id, t]) => `${id}:${t.col},${t.fila},${t.rotacion || 0},${t.oculto ? 1 : 0},${t.tipo},${enSigilo(t) ? 1 : 0},${daVision(t) ? radioVisionDe(t) + '/' + luzPortadaDe(t) : t.tipo === 'creep' ? 'l' + luzPortadaDe(t) : 0}`).join('|') + '#' + solidosFirma() + '#' + nieblaSet().size + '#' + nieblaLiberada.size + '#' + luzPisoCalcular().firma + '#' + (typeof delatadosCeldas === 'function' ? delatadosCeldas().join(',') : '');
  if(firma === nieblaFirma) return;
  nieblaFirma = firma;
  const vista = new Set();
  tokens.forEach(t => {
    if(!daVision(t)) return;
    const suyas = soyGM || (fbUsuario && t.duenoUid === fbUsuario.uid);
    celdasVisionDe(t).forEach(k => {
      vista.add(k);
      if(suyas && !nieblaDescubierta.has(k)) nieblaPendientes.add(k);
    });
  });
  // 🌫 Lo que el GM destapó del todo (2026-12-16, dueño: «que la niebla desbloqueada así quede siempre liberada hasta que el GM la vuelva a
  // bloquear»): a la vista como si alguien mirara, sin la gris. Lo escondido (Sigilo, oculto, trampas, nubes) sigue con sus reglas aparte.
  nieblaLiberada.forEach(k => vista.add(k));
  if(typeof delatadosCeldas === 'function') delatadosCeldas().forEach(k => vista.add(k));   // 🔦 la casilla desde donde atacó un creep, alumbrada (js/82)
  nieblaVista = vista;
  // 👁 Se ve entero (2026-11-03, dueño: «que se vea el carruaje también»): un Sólido con `verEntero` del que se ve alguna casilla se
  // descubre completo (sus casillas, para el dibujo y lo descubierto). No entra en `nieblaVista`: lo de atrás sigue tapado (el Sólido corta
  // la vista igual) y un token parado adentro tampoco se ve (se ve la carrocería, no lo de adentro).
  const enteros = new Set();
  elementos.forEach(el => {
    if(!el.solido || !el.verEntero) return;
    const cs = celdasDeElemento(el).map(c => nbPack(c.col, c.fila));
    if(!cs.some(k => vista.has(k))) return;
    cs.forEach(k => { if(!vista.has(k)) enteros.add(k); });
  });
  // ⭕ El adentro de una figura cerrada con colisión (2026-12-16, dueño: «el interior de la figura cerrada queda cubierto por la niebla… nunca se
  // ve qué es lo que está tapando la vista»). Se va descubriendo como la niebla (2026-12-17, dueño: «recién apenas un pj vio un hexágono se mostró la
  // figura cerrada entera… quisiera que se fuera revelando al igual que la neblina en general, pero no detrás de la figura»): una casilla de adentro
  // se ve si está al alcance de la vista de alguien (su radio y su cono, sin contar lo que tapa) y la línea hasta ella entra a la figura desde una
  // casilla que ese token ve y ya no sale (`figuraAdentroVisible`). Lo de atrás sigue tapado: su borde corta la vista igual, y un token parado adentro
  // tampoco se ve.
  if(typeof figurasSolidas === 'function'){
    const figs = figurasSolidas();
    if(figs.length) tokens.forEach(t => {
      if(!daVision(t)) return;
      const crudo = new Set(celdasVisionDe(t, true));
      let real = null;
      figs.forEach(f => {
        const cs = figuraCeldas(f);
        if(!cs.some(c => crudo.has(nbPack(c.col, c.fila)))) return;
        if(!real) real = new Set(celdasVisionDe(t));
        const dentro = new Set(cs.map(c => nbPack(c.col, c.fila)));
        cs.forEach(c => {
          const k = nbPack(c.col, c.fila);
          if(vista.has(k) || enteros.has(k) || !crudo.has(k)) return;
          if(figuraAdentroVisible({col: t.col, fila: t.fila}, c, dentro, real)) enteros.add(k);
        });
      });
    });
  }
  nieblaEnteros = enteros;
  if(enteros.size) enteros.forEach(k => { if(!nieblaDescubierta.has(k)) nieblaPendientes.add(k); });
  // 👂 Lo que se oye (2026-10-15): la flor de OIDO_RADIO alrededor de cada uno, para todos lados; las paredes y los Sólidos tapan.
  const oida = new Set(), oida1 = new Set(), solidosO = solidosSet(), paredesO = hayParedes();
  tokens.forEach(t => {
    if(!daVision(t)) return;
    const c0 = hexACubo({col: t.col, fila: t.fila}), origen = {col: t.col, fila: t.fila};
    celdasDisco(OIDO_RADIO).forEach(o => {
      const col = cuboACol(c0.q + o.dq, c0.r + o.dr), fila = cuboAFila(c0.q + o.dq, c0.r + o.dr);
      if((solidosO.size || paredesO) && !lineaLibre(origen, {col, fila}, solidosO, !paredesO)) return;
      oida.add(nbPack(col, fila));
      if(Math.max(Math.abs(o.dq), Math.abs(o.dr), Math.abs(o.dq + o.dr)) <= 1) oida1.add(nbPack(col, fila));   // pegado: lo oye aunque camine en silencio
    });
  });
  nieblaOida = oida; nieblaOida1 = oida1;
  // Última posición vista de lo que no es aliado: se anota mientras se ve (o se oye).
  tokens.forEach((t, id) => {
    if(t.tipo === 'pj' || t.oculto || enSigilo(t)) return;   // en sigilo no se sigue su rastro
    if(vista.has(nbPack(t.col, t.fila)) || oidoPorJugadores(t)) nieblaFantasmas.set(id, {col: t.col, fila: t.fila});
  });
  nieblaFantasmas.forEach((f, id) => {
    const t = tokens.get(id);
    // Ya no existe o quedó oculto, o esa casilla se ve y no está ahí: se olvida.
    if(!t || t.oculto || (vista.has(nbPack(f.col, f.fila)) && !(t.col === f.col && t.fila === f.fila))) nieblaFantasmas.delete(id);
  });
  nieblaProgramarGuardado();
}

function nieblaProgramarGuardado(){
  if(!nieblaPendientes.size || nieblaTimer) return;
  nieblaTimer = setTimeout(async () => {
    nieblaTimer = null;
    const lista = [...nieblaPendientes].filter(k => !nieblaDescubierta.has(k));
    nieblaPendientes.clear();
    if(!lista.length || !nieblaActiva) return;
    lista.forEach(k => nieblaDescubierta.add(k));   // se ve enseguida; el snapshot lo confirma
    nieblaLog.push({seq: ++nieblaSeq, celdas: lista});
    if(nieblaLog.length > 40) nieblaLog.shift();
    pedirDibujo();
    try{
      await fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).set({descubiertas: firebase.firestore.FieldValue.arrayUnion(...lista)}, {merge: true});
    }catch(err){
      console.error('No se pudo guardar lo descubierto:', err);
      toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo guardar la niebla');
    }
  }, 400);
}

function escucharNiebla(){
  let primeraFoto = true;   // 🌫 la primera foto de este mapa no se anima (js/150)
  cortarNiebla = fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).onSnapshot(doc => {
    const d = doc.exists ? doc.data() : {};
    nieblaActiva = d.activa === true;
    luzEscena = Number.isFinite(d.luz) ? Math.max(LUZ_MIN, Math.min(LUZ_MAX, Math.round(d.luz))) : VISION_RADIO;
    const antes = nieblaDescubierta.size;
    nieblaDescubierta = new Set(Array.isArray(d.descubiertas) ? d.descubiertas.map(Number) : []);
    nieblaLiberada = new Set(Array.isArray(d.liberadas) ? d.liberadas.map(Number) : []);
    // Restablecer la niebla (todo lo descubierto se vacía): también desaparecen
    // las marcas de "última posición vista" de personajes y creeps, en todas las pantallas.
    if(antes > 0 && nieblaDescubierta.size === 0){
      nieblaFantasmas.clear();
      sigiloFantasmas.clear();
      sigiloUltimaVista.clear();
    }
    if(primeraFoto && typeof nieblaSuaveBase === 'function') nieblaSuaveBase();
    primeraFoto = false;
    nieblaFirma = '';
    renderNiebla();
    pedirDibujo();
  }, err => console.error('Error escuchando la niebla:', err));
}

function renderNiebla(){
  const b = $('#btn-niebla'), j = $('#btn-niebla-jugador');
  $('#ojo-caja').hidden = !(soyGM && fbMiembro);   // el menú del ojo es del GM
  b.classList.toggle('primary', nieblaActiva);
  b.textContent = nieblaActiva ? '🌫 Niebla: sí' : '🌫 Niebla: no';
  b.title = nieblaActiva ? 'Apagar la niebla de los jugadores en este mapa' : 'Prender la niebla de los jugadores en este mapa';
  // 🔘 (2026-12-18, dueño) La niebla y «Ver como jugador» salieron del menú del 👁: son dos bolitas fijas de la columna de avisos (js/179) que
  // se prenden y apagan con un clic. Los botones viejos quedan escondidos y hacen el trabajo.
  b.hidden = true; j.hidden = true;
  j.textContent = nieblaComoJugador ? '👁 Viendo como jugador · volver' : '👁 Ver como jugador';
  const gmAca = soyGM && fbMiembro;
  avisoVista('niebla', gmAca ? {icono: '🌫', titulo: nieblaActiva ? 'Niebla de los jugadores: prendida' : 'Niebla de los jugadores: apagada', color: '#8fb3d9', toggle: true, on: nieblaActiva,
    globo: nieblaActiva ? 'Niebla de los jugadores, prendida: en negro, lo que no exploraron; en gris, lo que ahora está fuera de su vista. En tu pantalla no cambia nada — tocá para apagarla'
      : 'Niebla de los jugadores, apagada: ven todo el mapa — tocá para prenderla',
    alAccion: () => $('#btn-niebla').click()} : null);
  avisoVista('como-jugador', gmAca ? {icono: '👁', titulo: nieblaComoJugador ? 'Viendo como jugador' : 'Ver como jugador', color: '#E0A458', toggle: true,
    on: nieblaComoJugador, globo: nieblaComoJugador ? 'Estás viendo el mapa como un jugador (sin lo oculto y con su niebla) — tocá para volver a verlo todo'
      : 'Ver el mapa como lo ve un jugador: sin lo oculto y con su niebla — tocá para prenderlo',
    alAccion: () => $('#btn-niebla-jugador').click()} : null);   // 🗂 la columna de avisos (js/179)
  j.classList.toggle('primary', nieblaComoJugador);
  j.title = nieblaComoJugador ? 'Volver a verlo todo, como GM' : 'Ver el mapa como lo ve un jugador: sin lo oculto, con su niebla';
  renderLuz();
  if(typeof renderNieblaPropia === 'function') renderNieblaPropia();   // 🌫 js/178
}
// Luz de la escena (GM): el radio de visión base de este mapa, guardado en el mismo doc de la niebla (`luz`).
function renderLuz(){
  const sel = $('#luz-preset'), num_ = $('#luz-num');
  if(!sel || !num_) return;
  sel.value = LUZ_PRESETS.some(p => p[0] === luzEscena) ? String(luzEscena) : '';
  if(document.activeElement !== num_) num_.value = luzEscena;
}
async function fijarLuz(v){
  if(!soyGM) return;
  v = Math.max(LUZ_MIN, Math.min(LUZ_MAX, Math.round(Number(v))));
  if(!Number.isFinite(v)) return;
  try{ await fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).set({luz: v, actualizado: firebase.firestore.FieldValue.serverTimestamp()}, {merge: true}); }
  catch(err){ console.error('No se pudo cambiar la luz:', err); toast('No se pudo cambiar la luz de la escena'); }
}
$('#ojo-luz').addEventListener('click', e => e.stopPropagation());   // no cierra el menú al tocar la luz
$('#luz-preset').onchange = e => { if(e.target.value) fijarLuz(e.target.value); else $('#luz-num').focus(); };
$('#luz-num').onchange = e => fijarLuz(e.target.value);
$('#btn-niebla').onclick = async () => {
  if(!soyGM) return;
  try{
    await fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).set({activa: !nieblaActiva, actualizado: firebase.firestore.FieldValue.serverTimestamp()}, {merge: true});
  }catch(err){ console.error('No se pudo cambiar la niebla:', err); toast('No se pudo cambiar la niebla'); }
};
// Menú del ojo (GM): se abre hacia abajo con el botón cuadrado; se cierra al elegir algo, al tocar afuera o con Esc.
function abrirMenuOjo(abrir){
  $('#ojo-menu').hidden = !abrir;
  $('#btn-ojo-menu').setAttribute('aria-expanded', abrir ? 'true' : 'false');
}
$('#btn-ojo-menu').onclick = () => abrirMenuOjo($('#ojo-menu').hidden);
$('#ojo-menu').addEventListener('click', e => { if(e.target.closest('button')) abrirMenuOjo(false); });
document.addEventListener('pointerdown', e => {
  if(!$('#ojo-menu').hidden && !e.target.closest('#ojo-caja')) abrirMenuOjo(false);
});
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#ojo-menu').hidden) abrirMenuOjo(false); });
$('#btn-niebla-reiniciar').onclick = () => nieblaReiniciar();
// Visión de los creeps (solo GM): lo que ve cada creep con el mismo cono de visión que los personajes (celdasVisionDe: radio y punto
// ciego, y los sólidos tapan la vista). `vistas` = casillas que algún creep alcanza a ver (la 👹 niebla de los creeps, js/178). Se recalcula solo si se mueve o gira un creep, o cambian los sólidos.
let visionCreepsCache = {firma: '', vistas: new Set()};
function visionCreepsCalcular(){
  const creeps = [...tokens.entries()].filter(([, t]) => t.tipo === 'creep' && !(estadoDe(t) || {}).muerto);   // un creep caído no ve (como en creepsVen)
  const delat = typeof delatadasPjCeldas === 'function' ? delatadasPjCeldas() : new Set();   // 🔦 la casilla desde donde atacó un personaje (js/82)
  const firma = creeps.map(([id, t]) => `${id}:${t.col},${t.fila},${t.rotacion || 0},${radioVisionDe(t)}`).join('|') + '#' + solidosFirma() + '#' + lucesFirma() + '#' + [...delat].join(',');
  if(firma !== visionCreepsCache.firma){
    const vistas = new Set(delat);
    creeps.forEach(([, t]) => celdasVisionDe(t).forEach(k => vistas.add(k)));
    visionCreepsCache = {firma, vistas};
  }
  return visionCreepsCache;
}
$('#btn-niebla-jugador').onclick = () => {
  nieblaComoJugador = !nieblaComoJugador;
  try{ localStorage.setItem('niebla-como-jugador', nieblaComoJugador ? '1' : ''); }catch(e){}
  renderNiebla(); pedirDibujo();
};

// GM: destapar o tapar a mano con un pincel (herramienta 🌫 de la caja de
// herramientas) y reiniciar todo lo descubierto.
let nieblaModo = 'destapar';   // 'destapar' | 'tapar'
let nieblaPincelRadio = 1;
let pincelNiebla = null;       // {celdas:Set} mientras se pinta
function nieblaPintar(px, py){
  const m = pantallaAMundo(px, py);
  const c0 = hexACubo(mundoAHex(m.x, m.y));
  const R = nieblaPincelRadio;
  for(let dq = -R; dq <= R; dq++){
    for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){
      const k = nbPack(cuboACol(c0.q + dq, c0.r + dr), cuboAFila(c0.q + dq, c0.r + dr));
      pincelNiebla.celdas.add(k);
      if(nieblaModo === 'destapar'){ nieblaDescubierta.add(k); if(nieblaLiberar) nieblaLiberada.add(k); }
      else{ nieblaDescubierta.delete(k); nieblaLiberada.delete(k); }
    }
  }
  nieblaFirma = '';
  pedirDibujo();
}
async function nieblaGuardarPincel(){
  const p = pincelNiebla;
  pincelNiebla = null;
  if(!p || !p.celdas.size) return;
  const F = firebase.firestore.FieldValue;
  const lista = [...p.celdas];
  try{
    const datos = nieblaModo === 'destapar'
      ? {descubiertas: F.arrayUnion(...lista), ...(nieblaLiberar ? {liberadas: F.arrayUnion(...lista)} : {})}
      : {descubiertas: F.arrayRemove(...lista), liberadas: F.arrayRemove(...lista)};   // tapar vuelve a tapar las dos
    await fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).set(datos, {merge: true});
  }catch(err){ console.error('No se pudo guardar el pincel de niebla:', err); toast('No se pudo guardar la niebla'); }
}
async function nieblaReiniciar(){
  if(!soyGM || !(await Confirmar.preguntar('¿Volver a tapar todo lo descubierto de este mapa?', {titulo: 'Restablecer niebla', si: 'Tapar todo', peligro: true}))) return;
  try{
    await fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).set({descubiertas: [], liberadas: []}, {merge: true});
  }catch(err){ console.error('No se pudo reiniciar la niebla:', err); toast('No se pudo reiniciar la niebla'); }
}

