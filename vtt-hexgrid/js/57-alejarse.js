/* ---------- 💨 Hit and run («picar y alejarse», 2026-10-21, dueño; el choque liviano) ----------
   Un ataque con `alejarse` (la Ejecución «con tu arma»: `duelo.alejarse` → `ataque.alejarse`, lo guarda Duelo.crear): al resolverse el duelo, pegue o no,
   en la pantalla de quien atacó (el hook `disparoResuelto` de js/14) sale el cartel del movimiento libre (el del dodge roll, `dodgeBanner`): se arrastra
   el token hasta N casilleros, gratis y sin ataque de oportunidad (js/06 no cobra los primeros N; js/02 y js/17 no frenan con `dodgeLibreDe`). */
const alejarseAvisados = new Set();
function alejarseResuelto(d){
  const n = Math.round(num(d && d.ataque && d.ataque.alejarse));
  if(!(n > 0) || alejarseAvisados.has(d.id)) return;
  alejarseAvisados.add(d.id);
  const tid = d.atacante && d.atacante.tokenId, t = tid && tokens.get(tid);
  if(!t) return;
  const nombre = d.atacante.nombre || nombreDe(t);
  seleccionar(tid);
  dodgeBanner = {id: 'alejarse-' + d.id, tokenId: tid, nombre, libre: true, alejarse: n, motivo: (d.ataque && d.ataque.habNombre) || 'Hit and run'};
  renderDodgeBanner();
  mesaLinea(`💨 ${nombre} se aleja: puede moverse hasta ${n} casillero${n === 1 ? '' : 's'}, gratis y sin ataque de oportunidad.`, 'recordatorio');
}

/* ---------- 💨 Disparo y repliegue: primero se mueve, después dispara (2026-11-03, dueño: «Primero se mueve y después dispara») ----------
   Una Ejecución «con tu arma» con `moverAntes` (→ `ataque.moverAntes`): antes de elegir el objetivo (dueloElegirObjetivoMapa, js/13) sale el cartel del
   movimiento libre (el mismo del Hit and run: hasta N casilleros gratis, sin ataque de oportunidad, para cualquier lado). Al soltar el token (js/06) o
   con «🏹 Disparar desde acá» (sin moverse) sigue la elección del objetivo, ya desde la casilla nueva; «✕ Cancelar» cancela el ataque. */
function moverAntesDeAtacar(msg, n){
  const yo = msg.yo || {}, e = [...tokens.entries()].find(([, t]) => t.fichaId === yo.ref && t.tipo === yo.tipo);
  const seguir = () => dueloElegirObjetivoMapa({...msg, yaMovio: true});
  if(!e){ seguir(); return; }   // sin token propio: el flujo de siempre avisa
  const [tid, t] = e, nombre = nombreDe(t);
  try{ cerrarBotonera(); }catch(err){}
  seleccionar(tid);
  const cancelar = () => { if(msg.alCancelar){ msg.alCancelar(); return; } try{ MensajesMapa.alMarco($('#botonera-marco'), 'duelo-cancelado'); }catch(err){} };
  dodgeBanner = {id: 'antes-' + Date.now(), tokenId: tid, nombre, libre: true, alejarse: n, antes: true, alMover: seguir, alCancelar: cancelar,
    motivo: (msg.ataque && (msg.ataque.habNombre || (msg.ataque.hab && msg.ataque.hab.nombre))) || 'Disparo y repliegue'};
  renderDodgeBanner();
  mesaLinea(`💨 ${nombre} se reacomoda: puede moverse hasta ${n} casillero${n === 1 ? '' : 's'}, gratis y sin ataque de oportunidad, y después dispara.`, 'recordatorio');
}

/* ---------- 💨 Bomba de humo (2026-10-26, dueño; choque liviano y el Asalto: «me gusta mucho al punto de que la pondría en la clase también») ----------
   Revienta una bomba a sus pies: la niebla de una varita (crearNiebla, js/13: tapa la vista desde afuera) de `radio` (1 = diámetro 3) por `turnos`; entra
   en Sigilo aunque lo estén mirando (adentro de la niebla solo lo ve el que está pegado: ese lo detecta, como siempre); y el cartel del movimiento libre
   (el del Hit and run): hasta `mover` casilleros, gratis y sin ataques de oportunidad. msg = {fichaId, casteadorTipo, nombre, radio, turnos, mover}. */
async function bombaDeHumo(msg){
  const creep = msg.casteadorTipo === 'creep';
  const e = [...tokens.entries()].find(([, x]) => x.fichaId === msg.fichaId && (x.tipo === 'creep') === creep);
  const nom = msg.nombre || 'Bomba de humo';
  if(!e){ toast(`${nom}: ${creep ? 'el creep' : 'tu personaje'} no tiene token en el mapa`); if(typeof msg.alTerminar === 'function') msg.alTerminar(); return; }
  const [tid, t] = e, quien = nombreDe(t);
  const radio = Math.max(1, Math.round(num(msg.radio)) || 1), turnos = Math.max(1, Math.round(num(msg.turnos)) || 1), mover = Math.max(0, Math.round(num(msg.mover)) || 3);
  /* El anuncio va ANTES de la nube y del Sigilo (2026-11-20, dueño: «si la rata está a la vista y usa Polvareda, ahí sí aparece el mensaje»;
     si no se la ve, no la nombra: js/29). Cada pantalla decide por lo que ve cuando le llega la línea: si llegara después, la nube ya la
     tapó y a los jugadores no les saldría ni estando a la vista (en una máquina lenta pasan varios segundos entre una cosa y la otra). */
  // (el Polvo de hada del Duende ladrón, 2026-12-10: la misma nube con su nombre)
  const como = /^(bomba|bola) de humo$/i.test(nom) ? 'revienta una bomba de humo' : `usa ${nom}, una nube que tapa la vista`;
  const txtDe = sig => `${quien} ${como} (${Combatiente.areaTxt(radio)}, ${turnos} turno${turnos === 1 ? '' : 's'}): ${sig} y puede moverse hasta ${mover} casillero${mover === 1 ? '' : 's'}, gratis y sin ataques de oportunidad.`;
  const txt = txtDe('entra en Sigilo');
  try{ await mesaLinea(`💨 ${txt}`, 'recordatorio'); }catch(err){}
  try{ await momentoAbrir({tipo: 'humo', icono: '💨', titulo: `${nom}: ${quien} se esfuma`, resultado: txt, estado: 'listo'}); }catch(err){}
  await crearNiebla({col: t.col, fila: t.fila}, radio, {nombre: nom, zonaTurnos: turnos, fichaId: t.fichaId, casteadorTipo: creep ? 'creep' : 'pj'});   // ☁ quién y con qué (js/127)
  let sigilo = '';
  try{
    if(creep){
      if(soyGM){ const r = await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, {nombre: 'Sigilo'})); sigilo = r && r.ok === false ? (r.motivo || 'no') : 'ok'; }
    }else{ await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Sigilo'}, origen: nom}); sigilo = 'ok'; }
  }catch(err){ console.error('Bomba de humo: no se pudo poner el Sigilo', err); }
  // Si el Sigilo no entró (inmune, o no se pudo), se avisa aparte.
  if(sigilo !== 'ok'){
    const aviso = sigilo ? `${quien} no pudo entrar en Sigilo (${sigilo})` : `${quien}: el Sigilo, a mano`;
    toast(`💨 ${aviso}`);
    try{ mesaLinea(`💨 ${nom}: ${aviso}`, 'recordatorio'); }catch(err){}
  }
  // ⬆ `estado` (la Bomba de humo de nivel 2, P466): el que le queda al salir del humo (Desde el humo: +2 a la PdG de su próximo ataque).
  if(msg.estado){
    try{
      if(creep){ if(soyGM) await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, {nombre: String(msg.estado)})); }
      else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: String(msg.estado)}, origen: nom});
      try{ mesaLinea(`💨 ${quien} queda ${/^desde el humo$/i.test(msg.estado) ? 'con +2 a la Probabilidad de Golpe de su próximo ataque (Desde el humo)' : 'con ' + msg.estado}.`, 'recordatorio'); }catch(err){}
    }catch(err){ console.error('Bomba de humo: el estado', err); toast(`💨 ${quien}: ${msg.estado}, a mano`); }
  }
  if(mover > 0){
    seleccionar(tid);
    dodgeBanner = {id: 'humo-' + Date.now(), tokenId: tid, nombre: quien, libre: true, alejarse: mover, motivo: nom};
    renderDodgeBanner();
  }
  if(typeof msg.alTerminar === 'function') msg.alTerminar();
}
