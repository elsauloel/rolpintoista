// js/11-botonera-nueva.js — tramo 11 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): Botonera de la ficha dentro del mapa y la Botonera nueva (⚗).
/* ---------- Botonera de la ficha, dentro del mapa ----------
   Carga la ficha en un iframe (?modo=botonera), que muestra solo la
   Botonera. El iframe queda cargado mientras sea el mismo personaje, así
   volver a abrirla es instantáneo. Lo que se haga ahí se guarda en la
   ficha como siempre y se ve en el token. */
// La misma capa sirve para las Acciones de un creep (gm-tools con
// ?modo=acciones, solo GM). herramienta: 'ficha' | 'gm'.
let botonera = {herramienta: '', fichaId: '', lista: false};

// En pantallas anchas la capa tapa solo la mitad izquierda del mapa; en la
// otra mitad se sigue viendo el mapa, centrado en el token de esa ventana.
function botoneraEnMitad(){ return window.innerWidth > 760; }

function ubicarBotoneraCapa(){
  const capa = $('#botonera-capa');
  if(capa.hidden) return;
  if(!botoneraEnMitad() || botonera.completa){ capa.removeAttribute('style'); return; }   // la ventana de la batalla ocupa todo el centro
  const r = $('#lienzo-caja').getBoundingClientRect();
  Object.assign(capa.style, {
    left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto',
    width: Math.round(r.width / 2) + 'px', height: r.height + 'px',
  });
}
window.addEventListener('resize', ubicarBotoneraCapa);

function centrarTokenDeBotonera(herramienta, id){
  const es = t => !!(t && t.fichaId && (herramienta === 'gm'
    ? t.tipo === 'creep' && t.fichaId === id
    : t.tipo === 'pj' && t.fichaId.split(SEP_INVOCACION)[0] === id));
  const lista = [...tokens.values()];
  const sel = seleccion ? tokens.get(seleccion) : null;
  const t = es(sel) ? sel : (lista.find(x => es(x) && !x.fichaId.includes(SEP_INVOCACION)) || lista.find(es));
  if(!t) return;
  const c = hexCentro(t.col, t.fila);
  const centroLibre = botoneraEnMitad() ? anchoPx * 0.75 : anchoPx / 2;
  vista.x = centroLibre - c.x * vista.zoom;
  vista.y = altoPx / 2 - c.y * vista.zoom;
  guardarVista(); pedirDibujo();
}

// invId: si viene, abre la Botonera de esa invocación del personaje en vez
// de la propia (mismo iframe: la ficha ya sabe mostrar una u otra).
function abrirBotonera(fichaId, mensaje, invId, sinNueva){
  if(!mensaje && !sinNueva && bnActiva()){ abrirBotoneraNueva(fichaId, invId || ''); return; }   // ⚗ prueba (paso 4, etapa 3b; con invocación, 4e)
  const capa = $('#botonera-capa');
  const marco = $('#botonera-marco');
  const completa = !!(mensaje && (mensaje.tipo === 'abrir-botin' || mensaje.tipo === 'abrir-equipo'));   // la ventana de la batalla y la de Equipo y mochila ocupan todo el centro
  capa.hidden = false;
  botonera.completa = completa;
  ubicarBotoneraCapa();
  if(!completa) centrarTokenDeBotonera('ficha', fichaId);
  if(botonera.herramienta === 'ficha' && botonera.fichaId === fichaId && botonera.lista){
    botonera.invId = invId || '';
    MensajesMapa.alMarco(marco, mensaje || {tipo: 'abrir-botonera', inv: invId || ''});
    enfocarBotonera();
    return;
  }
  $('#botonera-cargando-texto').textContent = 'Abriendo la Botonera…';
  $('#botonera-cargando').hidden = false;
  if(botonera.herramienta === 'ficha' && botonera.fichaId === fichaId && !botonera.lista){   // se está precargando: al estar lista, se abre
    Object.assign(botonera, {invId: invId || '', pendiente: mensaje || {tipo: 'abrir-botonera', inv: invId || ''}, completa});
    return;
  }
  botonera = {herramienta: 'ficha', fichaId, invId: invId || '', lista: false, pendiente: mensaje || null, completa};
  const inv = invId ? `&inv=${encodeURIComponent(invId)}` : '';
  marco.src = sinCache(`../ficha-personaje/ficha.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=botonera${inv}#${encodeURIComponent(fichaId)}`);
}

// Atajo B: la Botonera del personaje principal de un jugador — el primer
// token de personaje suyo en el mapa que se ve, o, si no tiene ninguno
// puesto, su primera ficha.
function fichaPrincipalId(){
  if(!fbUsuario) return '';
  let fichaId = '';
  for(const t of tokens.values()){
    if(t.tipo === 'pj' && t.duenoUid === fbUsuario.uid && t.fichaId && !t.fichaId.includes(SEP_INVOCACION)){ fichaId = t.fichaId; break; }
  }
  if(!fichaId){
    for(const [id, f] of fichasPub.entries()){ if(f.duenoUid === fbUsuario.uid){ fichaId = id; break; } }
  }
  return fichaId;
}
// ¿Se puede abrir la Botonera (o las Acciones) de este token? Un jugador la de sus personajes e invocaciones; el GM, la de un creep.
function botoneraDeToken(t){
  if(!t || !t.fichaId || !fbUsuario) return null;
  if(t.tipo === 'creep') return (soyGM && creepsPub.has(t.fichaId)) || controloCreepYo(t.fichaId) ? {creep: t.fichaId} : null;   // 🧠 o quien lo controla (js/164)
  const v = vinculo(t);
  if(!v || (!controloFicha(t.fichaId) && (soyGM || v.duenoUid !== fbUsuario.uid))) return null;
  if(controlAjeno(t.fichaId)) return null;   // 🎮 el GM tiene el control: su dueño solo mira (avisoControlPintar)
  const [ficha, inv] = t.fichaId.split(SEP_INVOCACION);
  return {ficha, inv: inv || ''};
}
// Abre la del token seleccionado; devuelve false si no hay nada que abrir.
function abrirBotoneraDeSeleccion(){
  const tSel = seleccion ? tokens.get(seleccion) : null;
  const b = botoneraDeToken(tSel);
  if(!b){
    if(tSel && tSel.tipo !== 'creep' && controlAjeno(tSel.fichaId)){ toast(`🎮 El GM está manejando a ${nombreDe(tSel)}: mientras tanto solo podés mirar`); return true; }
    return false;
  }
  if(b.creep) abrirAcciones(b.creep); else abrirBotonera(b.ficha, undefined, b.inv);
  return true;
}
function abrirBotoneraPrincipal(){
  const fichaId = fichaPrincipalId();
  if(!fichaId){ toast('No tenés un personaje con Botonera'); return; }
  if(controlAjeno(fichaId)){ toast(`🎮 El GM está manejando a ${(fichasPub.get(fichaId) || {}).nombre || 'tu personaje'}: mientras tanto solo podés mirar`); return; }
  abrirBotonera(fichaId);
}

/* ---------- ⚗ Botonera nueva (prueba) — paso 4, etapas 3b–3d (docs/plan-paso4-etapa3.md, 2026-10-01) ----------
   Detrás de un interruptor ("⚗ Botonera nueva", recordado en este navegador; desde el 2026-10-01 lo ve cualquiera, P140: el GM
   la prueba primero en una sesión real y después la prende el jugador que quiera): la Botonera de un personaje la dibuja el
   mapa con las piezas de comun/ — FichaSesion para leerlo y guardarlo, FichaBotonera para dibujarlo —, en un recuadro aislado
   (shadow DOM) con el ficha.css de siempre, así se ve igual. Desde la 3c todos sus botones los hace el mapa (FichaAcciones,
   FichaDuelo, FichaLupa); solo el Editar del Ver le pide el editor a la ficha, que se carga escondida recién ahí (bnAlMarco).
   Las piezas se cargan recién al usarla: con el interruptor apagado no cambia nada. */
const BN_CLAVE = 'botonera-nueva-prueba';
const BN_PIEZAS = ['../comun/tiradas-propias.js?v=20261009a', '../comun/ficha-stats.js?v=20261020b', '../comun/ficha-equipo.js?v=nitros1223', '../comun/ficha-botin.js?v=20261120min1', '../comun/generador-tiendas.js?v=azar1224', '../comun/filtro-catalogo.js?v=20261111r33', '../comun/ficha-tienda.js?v=20261208anillos', '../comun/ficha-mantenimiento.js?v=sang1224', '../comun/ficha-calculo.js?v=vision1224', '../comun/ficha-combate.js?v=20261213sh1', '../comun/skills-clase.js?v=bolsa1224', '../comun/ficha-habilidades.js?v=golpe1223',
  '../comun/catalogo.js?v=mitones1224', '../comun/items-subidos.js?v=20261203director', '../comun/ficha-guardado.js?v=job1223', '../comun/ficha-sesion.js?v=20261201q', '../comun/ficha-botonera.js?v=zafar1224', '../comun/ficha-resumen.js?v=luz1224c', '../comun/inv-calculo.js?v=suelta1223', '../comun/inv-botonera.js?v=zafar1224', '../comun/inv-acciones.js?v=zafar1224', '../comun/inv-duelo.js?v=golpe1223', '../comun/transformacion.js?v=bolsa1224', '../comun/ficha-acciones.js?v=luz1224c', '../comun/inv-habilidades.js?v=nitros1223', '../comun/inv-lupa.js?v=nitros1223',
  '../comun/confirmar-turno.js?v=20261011a', '../comun/ficha-duelo.js?v=golpe1223', '../comun/lupa.js?v=20261122prisa5', '../comun/ficha-lupa.js?v=nitros1223'];
const BN_FUENTES = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,900&display=swap';
/* El panel del costado es angosto (2026-10-02, pedido del dueño: "la botonera nueva se ve muy mal… cada bloque debe estar ubicado debajo del
   anterior"): en la ficha las columnas se juntan recién con la PANTALLA angosta (@media), pero en el mapa la pantalla es ancha y el panel
   no. Estas reglas valen solo adentro de los recuadros del mapa (Botonera nueva y Acciones nuevas de los creeps). */
const PANEL_CSS = `
.botonera-grid,.botonera-grid-even{grid-template-columns:1fr !important}
.botonera-list-grid{grid-template-columns:1fr !important}
.botonera-list-grid .cat-row.bot-fila{flex-wrap:wrap}
.bot-fila-info{flex:1 1 160px}
.bot-fila-info .cat-nombre{overflow-wrap:normal;word-break:normal}
.botonera-stats-grid{grid-template-columns:repeat(auto-fill,minmax(82px,1fr)) !important}
.botonera-tile{min-width:0}
/* 📌 La cabecera fija (2026-12-18, dueño: «esta cabecera debe estar fija, y el resto es lo que scrollée… tanto para jugadores como para creeps»):
   el nombre, los No2/SP y Cerrar quedan arriba mientras se baja por la Botonera o las Acciones (scrollea el recuadro de afuera). */
#bn-contenido > .botonera-modal > header,#ac-contenido > .acciones-modal > header{position:sticky;top:0;z-index:30;background:var(--panel);
  border-top:3px solid var(--copper);margin-top:-3px;box-shadow:0 6px 14px -8px rgba(0,0,0,.7)}
`;
var bn = null;          // {fichaId, sesion, S, host, raiz} (var: renderModo puede llamar a bnModoCambio durante la carga)
var bnCss = '';
var bnCargando = null;
var bnItemsSubidos = [];
const bnMezclarCatalogo = lista => ItemsSubidos.mezclar(lista, bnItemsSubidos, FichaGuardado.DEFAULT.catalogo);
/* Desde el 2026-10-02 (decisión del dueño: "vamos a dejar solo la botonera nueva") la Botonera nueva y las Acciones nuevas son las de
   todos: siempre prendidas y sin el interruptor ⚗. Para volver a la de antes (la ficha / GM Tools en el marco), poner BN_SIEMPRE en
   false: vuelve el interruptor y cada navegador elige como antes. */
const BN_SIEMPRE = true;
const bnActiva = () => { if(BN_SIEMPRE) return true; try{ return localStorage.getItem(BN_CLAVE) === '1'; }catch(e){ return false; } };
function bnPintarInterruptor(){
  const b = $('#btn-botonera-nueva');
  if(!b) return;
  b.hidden = BN_SIEMPRE || !fbMiembro;   // cualquiera de la partida (P140); sin interruptor desde que es la de todos
  b.textContent = `⚗ Botonera nueva: ${bnActiva() ? 'sí' : 'no'}`;
  b.classList.toggle('primary', bnActiva());
}
function bnAlternar(){
  try{ localStorage.setItem(BN_CLAVE, bnActiva() ? '0' : '1'); }catch(e){}
  bnPintarInterruptor();
  if(!bnActiva()) cerrarBotoneraNueva();
  else if(soyGM) acCargarPiezas().catch(err => console.error(err));   // los ganchos del duelo de los creeps (tanda 4)
  toast(bnActiva() ? '⚗ Botonera nueva prendida (solo en este navegador): abrí la Botonera de tu personaje con B o con su token. Si algo no anda, apagala.' : 'Botonera nueva apagada: vuelve la de siempre');
}
// Las piezas de comun/ que el mapa no carga siempre, y el ficha.css (con :root → :host para que valga adentro del recuadro).
// Carga scripts de comun/ en orden, una sola vez cada uno (se reconocen sin el ?v=): la Botonera nueva y las Acciones nuevas
// comparten algunos, y un script con `const` arriba no se puede cargar dos veces.
const piezasCargadas = new Map();
function cargarPiezas(lista){
  return lista.reduce((p, src) => p.then(() => {
    const clave = src.split('?')[0];
    if(!piezasCargadas.has(clave)) piezasCargadas.set(clave, new Promise((ok, mal) => {
      const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => { piezasCargadas.delete(clave); mal(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(el);
    }));
    return piezasCargadas.get(clave);
  }), Promise.resolve());
}
// ⚡ «¿Es tu turno?» (comun/confirmar-turno.js) es una pieza de la Botonera: el Golpe de suerte, el Empower y Desarmar la usan desde la fila del
// duelo o su botón fijo aunque quien los usa todavía no haya abierto su Botonera (2026-11-27: sin esto, «ConfirmarTurno is not defined»).
function confirmarTurnoListo(){
  return typeof ConfirmarTurno !== 'undefined' ? Promise.resolve() : cargarPiezas(BN_PIEZAS.filter(s => /\/confirmar-turno\.js/.test(s)));
}
function bnCargarPiezas(){
  if(!bnCargando){
    if(!document.querySelector('link[data-bn-fuentes]')){
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BN_FUENTES; l.dataset.bnFuentes = '1'; document.head.appendChild(l);
    }
    bnCargando = cargarPiezas(BN_PIEZAS)
      // Lo que subió el grupo al catálogo (como la ficha): un consumible viejo busca ahí el estado que deja.
      .then(() => ItemsSubidos.cargar().then(l => { bnItemsSubidos = l || []; }))
      .then(() => fetch('../ficha-personaje/ficha.css?v=job1223').then(r => r.text()))
      .then(css => { bnCss = css.replace(/:root\b/g, ':host'); })
      .catch(err => { bnCargando = null; throw err; });
  }
  return bnCargando;
}
function bnUbicar(){
  if(!bn || bn.host.hidden) return;
  const h = bn.host;
  if(!botoneraEnMitad()){ h.removeAttribute('style'); return; }
  const r = $('#lienzo-caja').getBoundingClientRect();
  Object.assign(h.style, {left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto', width: Math.round(r.width / 2) + 'px', height: r.height + 'px'});
}
window.addEventListener('resize', bnUbicar);
function bnColapsados(){ try{ return JSON.parse(localStorage.getItem('ficha-colapsados') || '{}'); }catch(e){ return {}; } }   // el mismo de la ficha
function bnPintarColapsados(){
  const estado = bnColapsados();
  bn.raiz.querySelectorAll('[data-colapsar]').forEach(btn => {
    const cont = btn.closest('.botonera-caja');
    if(cont) cont.classList.toggle('colapsada', !!estado[btn.dataset.colapsar]);
    btn.textContent = estado[btn.dataset.colapsar] ? '🙈' : '👁';
  });
}
function bnDibujar(){
  if(!bn) return;
  const cuerpo = bn.raiz.querySelector('#bn-contenido');
  if(!bn.S){ cuerpo.innerHTML = '<div class="modal catalogo-modal botonera-modal"><div class="body"><div class="hint">Cargando el personaje…</div></div></div>'; return; }
  // 🛡 El Equipo abierto: si cambiaron los estados del personaje (le llega un Extenuado…), se redibuja para que sus botones digan lo que cuesta
  // ahora (2026-11-21, pasada de pruebas: con el Equipo abierto el botón seguía diciendo «2 No2» y cobraba 4).
  try{
    const firmaEf = JSON.stringify((bn.S.efectos || []).map(e => [e && e.nombre, e && e.stacks, e && e.activo]));
    if(bn.firmaEfEquipo !== undefined && bn.firmaEfEquipo !== firmaEf && bn.raiz.querySelector('#bn-equipo.open')) bnEquipoDibujar();
    bn.firmaEfEquipo = firmaEf;
  }catch(e){ console.error('El Equipo abierto no se pudo poner al día:', e); }
  if(bn.invId){ bnDibujarInv(cuerpo); return; }
  const r = FichaBotonera.html(bn.S, {modoMapa, atajos: true, parryArmaPendiente: bn.parryPendiente || null, ...(typeof armasOpciones === 'function' ? armasOpciones(tokenDePj(bn.fichaId)) : {}), ...(typeof atrapadosOpciones === 'function' ? atrapadosOpciones(tokenDePj(bn.fichaId)) : {})});
  // 🗿 Estoicismo (js/85): la Defensa del encabezado con lo de este momento.
  const est = typeof estoicoAhora === 'function' ? estoicoAhora(tokenDePj(bn.fichaId)) : null;
  const trin = typeof trincheraAhora === 'function' ? trincheraAhora(tokenDePj(bn.fichaId)) : null;   // 🛡 Aguante de trinchera (js/65): lo mismo
  const defMas = (est ? est.val : 0) + (trin ? trin.def : 0);
  const def = (defMas ? r.def.replace(/^Def (-?\d+)/, (x, d) => `Def ${num(d) + defMas}`) : r.def).replace(/Def\.Esp (-?\d+)/, (x, d) => `Def.Esp ${num(d) + (trin ? trin.def : 0)}`);
  const defTit = defMas ? `Defensa (con ${[est ? `+${est.val} de Estoicismo: ${est.n} enemigo${est.n === 1 ? '' : 's'} pegado${est.n === 1 ? '' : 's'}` : '', trin ? `+${trin.def} de Aguante de trinchera: ${trin.n} enemigo${trin.n === 1 ? '' : 's'} pegado${trin.n === 1 ? '' : 's'}` : ''].filter(Boolean).join(' y ')})` : 'Defensa';
  const scroll = bn.host.scrollTop;
  cuerpo.innerHTML = `<div class="modal catalogo-modal botonera-modal">
    <header>
      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap">
        <h3>Botonera</h3>
        <span class="botonera-badge">${esc(r.nitros)}</span>
        <span class="botonera-badge">${esc(r.sp)}</span>
        <span class="botonera-badge" title="${esc(defTit)}">${esc(def)}${est ? ' 🗿' : ''}</span>
        <span class="hint" style="font-size:11px">${esc((bn.S.meta && bn.S.meta.nombre) || '')}</span>
      </div>
      <div style="display:flex;gap:6px;flex:none">${usoFijaHtml()}<button class="iconbtn" data-bn-cerrar title="Cerrar (B o Esc)">Cerrar</button></div>
    </header>
    <div class="body" id="botonera-body">${r.html}</div>
  </div>`;
  bnPintarColapsados();
  bn.host.scrollTop = scroll;
  if(typeof atajoReponer === 'function') atajoReponer();   // ⌨ el cuadradito que espera su número (js/93)
}
/* Paso 4, etapa 4e (tanda 2): la Botonera de una invocación del personaje, dibujada con comun/inv-botonera.js (la misma de la
   ficha) a partir de la invocación que trae el personaje (S.invocaciones, al día con FichaSesion). Por ahora cada botón se lo
   pide a la ficha del marco ('botonera-delegar' con `inv`). Una invocación vieja se dibuja sobre una copia migrada (la ficha
   la migra al dibujarla). */
function bnDibujarInv(cuerpo){
  const cruda = (bn.S.invocaciones || []).find(x => x && x.id === bn.invId);
  const marco = adentro => `<div class="modal catalogo-modal botonera-modal" style="max-width:640px">${adentro}</div>`;
  if(!cruda){ cuerpo.innerHTML = marco('<div class="body"><div class="hint">Esa invocación ya no está.</div></div>'); return; }
  const inv = InvCalculo.migrar(structuredClone(cruda));
  const cab = (titulo, badge) => `<header>
      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap">
        <h3>${esc(titulo)}</h3>
        ${badge ? `<span class="botonera-badge">${esc(badge)}</span>` : ''}
        <span class="hint" style="font-size:11px">${esc((bn.S.meta && bn.S.meta.nombre) || '')}</span>
      </div>
      <div style="display:flex;gap:6px;flex:none">${usoFijaHtml()}<button class="iconbtn" data-bn-cerrar title="Cerrar (B o Esc)">Cerrar</button></div>
    </header>`;
  if(inv.activa === false){ cuerpo.innerHTML = marco(cab(inv.nombre) + `<div class="body"><div class="hint">${esc(inv.nombre)} está dormida — tocá «Invocar» en la ficha para reactivarla.</div></div>`); return; }
  const r = InvBotonera.html(inv, {parryPendiente: !!(bn.invParry && bn.invParry.has(inv.id)), ...(typeof armasOpciones === 'function' ? armasOpciones(tokenDePj(bn.fichaId + SEP_INVOCACION + inv.id)) : {}), ...(typeof atrapadosOpciones === 'function' ? atrapadosOpciones(tokenDePj(bn.fichaId + SEP_INVOCACION + inv.id)) : {})});
  const scroll = bn.host.scrollTop;
  cuerpo.innerHTML = marco(cab(r.titulo, r.badge) + `<div class="body" id="botonerainv-body">${r.html}</div>`);
  bn.host.scrollTop = scroll;
}
/* Paso 4, etapa 4e (tanda 3): los botones de la invocación que ya hace el mapa — tiradas de stats, Esquivar, Parry, Bloqueo,
   Daño y Atacar — con comun/inv-acciones.js (el mismo código que la ficha). Como los del personaje, solo si este usuario puede
   guardarlo (bnPuedeGuardar); si no, van a la ficha del marco. Lo que cambia a la invocación (el Parry, el ataque) se guarda en
   la parte `invocaciones` del personaje (bnUi). El Parry que espera su Bloqueo vive acá (bn.invParry). Las tiradas se publican a
   nombre de la invocación y con la ficha de su dueño, como las publica la ficha. */
function bnPublicarInv(inv, t){
  if(!t) return;
  if(t.error){ toast(t.error); return; }
  mesaPublicar(t.origen, {...t.r, quien: inv.nombre, ficha: bn.fichaId});
  window.dispatchEvent(new CustomEvent('tirada-registrada', {detail: {origen: t.origen, r: t.r}}));
}
function bnInvAca(b){
  if(b.dataset.invayudarsoltar){ const [invId, tokId] = b.dataset.invayudarsoltar.split(':'); ayudarASoltar({tipo: 'inv', invId, tokenId: tokId}); return true; }   // 🤝 (js/54)
  if(b.dataset.invlevantararma){ const [invId, elId] = b.dataset.invlevantararma.split(':'); bnInvLevantarArma(invId, elId); return true; }   // 🗡 (js/27)
  // Tanda 6: el Ver de una habilidad de la invocación, adentro del recuadro (no cambia nada: lo ve cualquiera que la abra).
  if(b.dataset.verhabinv){
    const [invId, habId] = b.dataset.verhabinv.split(':');
    const cruda = (bn.S.invocaciones || []).find(x => x && x.id === invId), h = cruda && (cruda.habilidades || []).find(x => x && x.id === habId);
    if(!h) return true;
    const v = InvLupa.verHab(InvCalculo.migrar(structuredClone(cruda)), h);
    bn.raiz.querySelector('#bn-verinv-titulo').textContent = v.titulo;
    bn.raiz.querySelector('#bn-verinv-cuerpo').innerHTML = v.html;
    bn.raiz.querySelector('#bn-verinv').classList.add('open');
    return true;
  }
  const d = b.dataset, ref = d.invtirarstat || d.invsuelta || d.invatacar || d.invotroataque || d.invdanio || d.ejecutarhabinv || d.danohabinv || d.invlevantarse || d.invsoltarse || d.invsacarpieza;
  if(!ref || !bnPuedeGuardar()) return false;
  const inv = (bn.S.invocaciones || []).find(x => x && x.id === ref.split(':')[0]);
  if(!inv){ toast('Esa invocación ya no está'); return true; }
  InvCalculo.migrar(inv);   // como la ficha al dibujarla (una vieja puede no tener todos los campos)
  if((d.invatacar && d.atacararma) || (d.invdanio && d.danioarma)) InvAcciones.ponerArma(inv, d.atacararma || d.danioarma);   // ⚔⚔ con cuál de sus dos armas (2026-11-07)
  if(!bn.invParry) bn.invParry = new Set();
  if(d.invsuelta){ InvAcciones.tiradaSuelta(inv, d.invsuelta.split(':')[1]).then(t => bnPublicarInv(inv, t)); return true; }   // 🎲 neto o con bonos (N14)
  if(d.invtirarstat){
    const ui = bnUi(FichaGuardado.partes(bn.S));
    const p = InvAcciones.tirarStat(inv, d.invtirarstat.split(':')[1], {parryPendiente: bn.invParry.has(inv.id)});
    if(p.error){ if(!Combatiente.errorReglaNo2(p, () => bnInvAca(b))) toast(p.error); return true; }   // ⚖ en negativo: la regla, o hacerlo igual
    if(p.parry === 'sacar') bn.invParry.delete(inv.id);
    if(p.parry === 'poner') bn.invParry.add(inv.id);
    if(p.cambio) ui.cambio(); else if(p.parry) bnDibujar();
    if(p.aviso) toast(p.aviso);
    bnPublicarInv(inv, p.tirada);
    return true;
  }
  if(d.invsacarpieza){   // 🔁 lo guardado a la mano (paso 7)
    const ui = bnUi(FichaGuardado.partes(bn.S));
    const x = Combatiente.sacarPieza(inv, d.invsacarpieza.split(':')[1], {combate: modoMapa === 'combate', slotDe: t => FichaCalculo.slotDe(t)});
    if(x.error){ toast(x.error); return true; }
    ui.cambio(); toast(x.aviso); mesaLinea(`🔁 ${x.aviso}`, 'recordatorio', inv.nombre);
    if((x.apagados || []).length){ const txt = Combatiente.armaFueraTxt(inv.nombre, x.apagados); setTimeout(() => toast(txt), 1500); mesaLinea(txt, 'recordatorio', inv.nombre); }   // 🔥 (P374)
    return true;
  }
  // Levantarse y Soltarse (2026-10-03, comun/inv-acciones.js): las mismas reglas que el personaje y los creeps.
  if(d.invlevantarse || d.invsoltarse){
    const ui = bnUi(FichaGuardado.partes(bn.S));
    if(d.invlevantarse){
      const x = InvAcciones.levantarse(inv);
      if(!x) return true;
      if(x.error){ toast(x.error); return true; }
      ui.cambio(); toast(x.aviso); return true;
    }
    const espera = Combatiente.soltarEspera(Combatiente.estadoSoltable(inv.estados));
    if(espera){ toast(`${inv.nombre} · ${espera}`); return true; }   // ⛓ (N27)
    const idTk = ([...tokens.entries()].find(([, x]) => x && x.fichaId === bn.fichaId + SEP_INVOCACION + inv.id) || [''])[0];
    if(idTk){ soltarIntentar(idTk); return true; }   // 🔁 el mismo intento que el 🔓 del token (N39, js/54)
    const t = InvAcciones.tiradaSoltarse(inv);
    if(!t) return true;
    if(Combatiente.faltaNo2(inv.nitros, t.s.no2)){ toast(`${inv.nombre}: no le alcanzan los No2 — soltarse cuesta ${t.s.no2}`); return true; }
    bnPublicarInv(inv, {origen: t.origen, r: t.r});
    const x = InvAcciones.aplicarSoltarse(inv, t);
    ui.cambio(); toast(x.error || x.aviso);
    return true;
  }
  // Tanda 5: las habilidades (Ejecutar / Anunciar y la 🎲 segunda tirada), con comun/inv-habilidades.js.
  if(d.danohabinv || d.ejecutarhabinv){
    const h = (inv.habilidades || []).find(x => x && x.id === (d.danohabinv || d.ejecutarhabinv).split(':')[1]);
    if(!h) return true;
    if(d.danohabinv){ bnPublicarInv(inv, InvHabilidades.tiradaSegunda(inv, h)); return true; }
    // En Silencio, primero el cartel del juego (async); lo demás sigue igual cuando contesta.
    (async () => {
      if(!(await InvHabilidades.confirmarSilencio(inv, h, bn.fichaId + SEP_INVOCACION + inv.id))){ toast(`${inv.nombre}: en Silencio, no usó ${h.nombre || 'la habilidad'}`); return; }
      if(typeof quietoAvisoHab === 'function' && !(await quietoAvisoHab(quietoTokenDeFicha(bn.fichaId + SEP_INVOCACION + inv.id), h))) return;   // 💍 una habilidad que mueve, con el anillo activo (js/126)
      if(typeof barridoAvisoHab === 'function' && !(await barridoAvisoHab(quietoTokenDeFicha(bn.fichaId + SEP_INVOCACION + inv.id), h))) return;   // 🌀 sin nadie a la vista al alcance: ¿igual? (js/108, P405)
      const x = InvHabilidades.costoX(h) ? await InvHabilidades.pedirX(inv, h) : undefined;   // 💧 X en No2 (el Duende aguatero, 2026-12-06)
      if(x === null) return;
      const ui = bnInvHabUi();   // antes de cobrar: así guarda solo lo que cambió
      const p = InvHabilidades.ejecutar(inv, h, estadosPresetFicha(), ui.dueloDisponible(), true, bn.S, x);
      if(p.modo === 'manual'){ ui.mesaHabilidad(inv, h.nombre, h.detalle || h.efectoDetalle || ''); toast(`${h.nombre || 'Habilidad'} anunciada`); return; }
      if(p.modo === 'flash'){ InvHabilidades.usarFlashFuera(inv, h, ui); return; }
      if(p.error){ toast(p.error); return; }
      InvHabilidades.terminar(inv, h, p, ui);
    })();
    return true;
  }
  if(d.invdanio){
    const t = InvAcciones.dano(inv);
    if(!t) return true;
    bnPublicarInv(inv, t);
    // Los efectos al golpear de su arma: recordar y tirar, no aplicar (como la ficha).
    if(Combatiente.armaEnMano(inv).efectosGolpe.length) EfectosGolpe.alPegar({arma: Combatiente.armaEnMano(inv).nombre || 'el arma', efectos: Combatiente.armaEnMano(inv).efectosGolpe, publicar: linea => {
      if(!fbDb || !fbUsuario || !fbMiembro) return;
      fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: inv.nombre,
        origen: linea.origen.slice(0, 120), formula: linea.formula.slice(0, 900),
        rolls: linea.rolls.slice(0, 100), mod: 0, total: 0, desde: 'efecto',
        cuando: firebase.firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('No se pudieron publicar los efectos en la Mesa:', err));
    }});
    return true;
  }
  if(d.invotroataque) bnInvPreguntarTipo(inv.id);   // el menú, a mano
  else bnInvAtacar(inv.id, 'normal');   // Atacar = ataque normal (2026-10-06)
  return true;
}
// Lo que el mapa hace después de ejecutar una habilidad de la invocación (comun/inv-habilidades.js): como la ficha, publica a su
// nombre, guarda la parte `invocaciones` y el duelo va a nombre de `fichaId~invId`.
function bnInvHabUi(){
  const u = bnUi(FichaGuardado.partes(bn.S));
  const ui = {
    mesaHabilidad: (inv, nombre, detalle) => {
      if(!fbDb || !fbUsuario || !fbMiembro) return;
      fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: inv.nombre,
        origen: String(nombre || 'Habilidad').slice(0, 80), formula: String(detalle || '').slice(0, 300),
        rolls: [], mod: 0, total: 0, desde: 'habilidad', cuando: firebase.firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('No se pudo publicar la habilidad de la invocación en la Mesa:', err));
    },
    mesaConTexto: t => mesaConTexto(t),
    publicar: t => { if(!t) return; if(t.error){ toast(t.error); return; } bnRegistrarInv(t.origen, t.r); },
    toast: t => toast(t),
    cambio: () => u.cambio(),
    cambiar: fn => { const u2 = bnUi(FichaGuardado.partes(bn.S)); if(fn() !== false) u2.cambio(); },
    parry: bn.invParry || (bn.invParry = new Set()),
    dueloDisponible: () => !!(typeof Duelo !== 'undefined' && Duelo.disponible()),
    elegirObjetivo: (inv, cfg) => {
      const reabrir = () => { if(bn){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
      bn.host.hidden = true;
      dueloElegirObjetivoMapa({yo: {ref: bn.fichaId + SEP_INVOCACION + inv.id, tipo: 'pj', nombre: inv.nombre}, ataque: cfg.ataque,
        conSuelto: true, alSuelto: () => { reabrir(); cfg.suelto(); }, alCancelar: () => { reabrir(); bnInvDevolverSiCancelo(inv.id, cfg); }});
    },
    // 4f (P134): zona persistente y trampa, directo (como el personaje de la Botonera nueva, bnAlMapa).
    enMapa: () => true,
    ref: inv => bn.fichaId + SEP_INVOCACION + inv.id,
    // ✨ El Blink de una invocación (el Fuego fatuo, 2026-12-08): salta ella sola; si cancela, se le devuelve lo cobrado (y el SP al summoner).
    blink: (inv, h, p) => {
      const reabrir = () => { if(bn){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
      bn.host.hidden = true;
      blinkDeHabilidad({fichaId: bn.fichaId + SEP_INVOCACION + inv.id, casteadorTipo: 'pj', soloYo: true, nombre: h.nombre, distancia: num(h.blink && h.blink.distancia) || 3,
        alTerminar: reabrir, alCancelar: () => {
          const u2 = bnUi(FichaGuardado.partes(bn.S));
          const que = InvAcciones.devolverHab(inv, {habId: h.id, no2: num(p.costo), hp: num(p.costoHp), cd: num(h.cd) > 0 ? 0 : -1});
          if(num(p.spDueno) > 0) bn.S.spGastado = Math.max(0, num(bn.S.spGastado) - num(p.spDueno));
          u2.cambio();
          toast(`↩ ${inv.nombre}: canceló ${h.nombre}${que || p.spDueno ? ' — se devolvió lo cobrado' : ''}`);
        }});
    },
    colocarZona: msg => { bnAlMapa(msg.tipo, msg); return true; },
    colocarTrampa: (inv, h) => FichaAcciones.colocarTrampaDeHab(bn.S, h, {yo: () => ({ref: bn.fichaId + SEP_INVOCACION + inv.id}), enMapa: () => true, valorStat: st => InvCalculo.statValor(inv, st),
      alMapa: (tipo, msg) => bnAlMapa(tipo, msg), mesaHabilidad: (nombre, detalle) => ui.mesaHabilidad(inv, nombre, detalle), toast: t => toast(t)}),
  };
  return ui;
}
// Atacar con la invocación: el objetivo con un clic en el token (dueloElegirObjetivoMapa, a su nombre: `fichaId~invId`) y el
// duelo; "Sin objetivo" (o sin duelo) cobra y tira el PdG acá.
// Primero «¿Qué ataque es?» (normal / oportunidad / contraataque, 2026-10-03: igual que personajes y creeps).
function bnInvPreguntarTipo(invId){
  const inv = (bn && bn.S && (bn.S.invocaciones || []).find(x => x && x.id === invId)) || null;
  if(!inv) return;
  bn.raiz.querySelector('#bn-tipo-lista').innerHTML = InvAcciones.menuTipoAtaque(inv, 'data-bn-invtipo');
  bn.raiz.querySelector('#bn-tipo-ataque').classList.add('open');
}
function bnInvAtacar(invId, tipo){
  tipo = tipo || 'normal';
  const buscar = () => (bn && bn.S && (bn.S.invocaciones || []).find(x => x && x.id === invId)) || null;
  const hacer = async () => {
    const inv = buscar();
    if(!inv) return;
    const qs = Combatiente.preguntaSentado(inv.estados, inv.nombre);   // Sentado no puede atacar: avisa y deja seguir
    if(qs && !(await AvisoCombate.preguntar(qs, {icono: '⚔', titulo: 'Atacar igual', si: 'Sí, atacar'}))) return;
    // Sin No2 suficientes: «¿Atacar igual?» (B-7, como los creeps): gasta los que tenga y deja la línea roja.
    const forzar = InvAcciones.faltanNitros(inv, tipo);
    if(forzar && !(await AvisoCombate.preguntar(InvAcciones.preguntaSinNitros(inv, tipo), {icono: '⚠', titulo: 'Sin No2', si: 'Sí, atacar'}))) return;
    const ui = bnUi(FichaGuardado.partes(bn.S));
    if(Combatiente.defensaSinNo2(inv.nitros, InvAcciones.costoAtaqueDe(inv, tipo))
      && !(await Combatiente.reglaNo2({nombre: inv.nombre, nitros: inv.nitros, accion: tipo === 'normal' ? 'atacar' : tipo === 'contra' ? 'contraatacar' : 'el ataque de oportunidad'}))) return;   // ⚖ (2026-11-03)
    const p = InvAcciones.pagarAtaque(inv, forzar, tipo);
    if(p.error){ toast(p.error); return; }
    InvAcciones.alertaSinNitros(inv, p.forzado, tipo);
    if(tipo === 'normal' && bn.invParry) bn.invParry.delete(inv.id);   // atacar cierra el Parry que esperaba su Bloqueo
    ui.cambio();
    bnPublicarInv(inv, InvAcciones.tiradaAtaque(inv, tipo));
    toast(p.aviso);
  };
  const inv = buscar();
  if(!inv) return;
  if(typeof Duelo === 'undefined' || !Duelo.disponible()){ hacer(); return; }
  const reabrir = () => { if(bn){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
  bn.host.hidden = true;
  dueloElegirObjetivoMapa({yo: {ref: bn.fichaId + SEP_INVOCACION + inv.id, tipo: 'pj', nombre: inv.nombre}, ataque: InvAcciones.ataqueDuelo(inv, tipo),
    conSuelto: true, alSuelto: () => { reabrir(); hacer(); }, alCancelar: () => {}});
}
// Un botón de la Botonera nueva: se lo pide a la ficha escondida en el marco (la carga si hace falta).
function bnDelegar(datos){ bnAlMarco({tipo: 'botonera-delegar', datos, ...(bn.invId ? {inv: bn.invId} : {})}); }
function bnAlMarco(msg){
  const marco = $('#botonera-marco');
  if(botonera.herramienta === 'ficha' && botonera.fichaId === bn.fichaId && !botonera.invId){
    if(botonera.lista) MensajesMapa.alMarco(marco, msg); else botonera.pendiente = msg;
    return;
  }
  botonera = {herramienta: 'ficha', fichaId: bn.fichaId, invId: '', lista: false, pendiente: msg, completa: false, precarga: true};
  marco.src = sinCache(`../ficha-personaje/ficha.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=botonera&precarga=1#${encodeURIComponent(bn.fichaId)}`);
}
// Etapa 3c: lo que el mapa ya hace él mismo, sin pedírselo a la ficha — las tiradas de stats y la Percepción (las arma
// comun/ficha-botonera.js, la misma cuenta que la ficha). Se publican a nombre del personaje y con su `ficha`, así la Moneda
// Re-Roll y la Polilla las ven (P138). Devuelve true si la hizo.
function bnTirarAca(b){
  if(ModTirada.SUELTAS.includes(b.dataset.tirarstat)){   // 🎲 PdG, Evasión, Parry y Bloqueo sueltos: neto o con bonos (N14)
    const S = bn.S, ui = bnCombateUi();
    FichaAcciones.tirarSuelta(S, b.dataset.tirarstat, bnPuedeGuardar() ? ui : {...ui, cambio: () => {}}).catch(err => { console.error('No se pudo tirar:', err); toast('No se pudo tirar — revisá la consola'); });
    return true;
  }
  const t = b.dataset.tirarstat ? FichaBotonera.tiradaStat(bn.S, b.dataset.tirarstat)
    : b.dataset.botoneraaccion === 'percepcion' ? FichaBotonera.tiradaPercepcion(bn.S) : null;
  if(!t) return false;
  if(t.error){ toast(t.error); return true; }
  mesaPublicar(t.origen, {...t.r, quien: ((bn.S.meta && bn.S.meta.nombre) || '').trim(), ficha: bn.fichaId});
  return true;
}
/* Etapa 3c, paso 2: botones que CAMBIAN al personaje (Sigilo, Levantarse) — los hace el mapa y guarda él (FichaSesion), con el
   mismo código que la ficha (comun/ficha-acciones.js). Solo si este usuario puede guardar ese personaje (su dueño, o el GM con
   🎮 el control); si no, se le siguen pidiendo a la ficha escondida. Se escriben solo las partes que cambió la acción (lo que
   difiera por haberlo armado distinto, no) y el resumen público (comun/ficha-resumen.js), así el token se actualiza. */
function bnPuedeGuardar(){
  const f = bn && bn.sesion;
  return !!(f && f.cargada && fbUsuario && ((f.duenoUid === fbUsuario.uid && !controlAjeno(f.id || bn.fichaId)) || (f.control && f.control.uid === fbUsuario.uid)));
}
function bnOpcionesGuardado(f){ return opcionesGuardadoMapa(f, () => bn.S, () => bn.doc, () => !!bn && bn.sesion === f); }
// Cómo guarda el mapa a un personaje (FichaSesion.guardar): la Botonera nueva y el Mantenimiento (A2). getS/getDoc: el personaje armado
// y su documento público; vigente: ¿sigue abierta esa sesión?
function opcionesGuardadoMapa(f, getS, getDoc, vigente){
  // Las miniaturas de las invocaciones las calcula la ficha (tardan): se reusan las que ya están publicadas.
  const miniaturaInv = img => {
    const inv = (getS().invocaciones || []).find(i => i.imagen === img);
    const doc = getDoc();
    const r = inv && (((doc && doc.resumen) || {}).invocaciones || []).find(x => x.id === String(inv.id));
    return (r && r.miniatura) || '';
  };
  return {
    db: fbDb, ruta: fbRutaCampana(`fichas/${f.id}`), marcaDeTiempo: () => firebase.firestore.FieldValue.serverTimestamp(),
    partes: () => FichaGuardado.partes(getS()),
    resumen: () => FichaResumen.resumen(getS(), {control: f.control, miniaturaInv}),
    nombre: () => String((getS().meta && getS().meta.nombre) || '').trim().slice(0, 60) || 'Sin nombre',
    miniatura: async () => (getDoc() && getDoc().miniatura) || '',
    vigente,
    vidaAlDia: () => FichaCalculo.vidaEstadosAlDia(getS()),   // ❤ la vida sigue a los estados que suben la vida máxima (P386 la B)
    alVidaAlDia: () => (Combatiente.tomarRecortesVE ? Combatiente.tomarRecortesVE() : []).forEach(r => { const t = Combatiente.recortarVidaExtraTxt(r); toast(t); try{ mesaLinea(t, 'recordatorio'); }catch(e){} }),   // ❤ (P355)
    alError: (err, primeraVez) => { if(primeraVez) toast('No se pudo guardar el personaje: se reintenta solo'); },
  };
}
// La interfaz que le da el mapa a FichaAcciones. `antes`: las partes antes de la acción, para escribir solo lo que tocó.
// comoGM (A6b): el GM edita a un personaje sin tener 🎮 el control (como "Editar como GM" de la ficha): se guarda igual.
function bnUi(antes, comoGM){
  const f = bn.sesion;
  return {
    presets: estadosPresetFicha(),
    toast: t => toast(t),
    avisarSinNitros: (costo, accion, continuar) => bnSinNitros(costo, accion, continuar),
    cambio: () => {
      bnRevisarVida();
      FichaSesion.marcar(f, antes, FichaGuardado.partes(bn.S));   // lo que cambió queda como deuda hasta que se escribe (2026-11-20)
      f.soloLectura = !(bnPuedeGuardar() || comoGM);
      FichaSesion.guardar(f, true, bnOpcionesGuardado(f)).catch(err => console.error('No se pudo guardar el personaje:', err));
      bnDibujar();
      usoHecho('bn', true);   // (js/185)
    },
  };
}
// Lo que la ficha revisa cada vez que redibuja la vida (renderVitals): el Ankh del cinturón con HP 0 y el estado de muerte. El
// mapa lo muestra solo, leyendo el resumen (actualizarMuerteMapa).
function bnRevisarVida(){
  if(typeof armaElementalRevisarPj === 'function') armaElementalRevisarPj(bn.S);   // 🔥 el arma encantada ya no está en la mano: el estado se va (P374)
  const ankh = FichaAcciones.revisarAnkh(bn.S);
  if(ankh) toast(ankh === 'El Pacto' ? `😇 Zafaste de morir: te salvó el pacto (volvés con ${fmt(bn.S.hp)} HP, Titilando).` : `¡${ankh} se activó solo! Revivís con ${fmt(bn.S.hp)} HP.`);
  FichaAcciones.revisarMuerte(bn.S);
  if(typeof caidaRevisarPj === 'function') caidaRevisarPj(bn.fichaId, bn.S);   // ☠ si cayó (él o una invocación suya), se le fueron los estados: lo cuenta (js/123)
  if(typeof resurreccionRevisarPj === 'function') resurreccionRevisarPj(bn.fichaId, bn.S);   // ☥ si volvió, lo cuenta (js/123)
}
// Una tirada del personaje armada acá, a la Mesa a su nombre y con su `ficha` (P138). Como registrarTirada de la ficha, avisa
// 'tirada-registrada': de ahí el duelo (comun/duelo.js) recoge la tirada que le pidió a este personaje (paso 4c).
function bnPublicar(origen, r){
  mesaPublicar(origen, {...r, quien: ((bn.S.meta && bn.S.meta.nombre) || '').trim(), ficha: bn.fichaId});
  window.dispatchEvent(new CustomEvent('tirada-registrada', {detail: {origen, r}}));
}
/* Paso 3c-4c: lo que el duelo le pide al personaje de la Botonera nueva (su PdG, su defensa, su daño, la Fuerza del golpe, el
   Bloqueo, el crítico, el Flash, la Moneda Re-Roll, una habilidad dirigida, con qué arma contraataca) lo contesta el mapa con
   los mismos ganchos de la ficha (comun/ficha-duelo.js), sin pasar por el marco — solo si este usuario puede guardar ese
   personaje. Sus invocaciones, otro personaje, o el GM con el interruptor ⚗ apagado: por el marco, como siempre. */
function bnHooksDuelo(lado){
  if(!lado || lado.tipo !== 'pj' || String(lado.ref || '').includes(SEP_INVOCACION)) return null;
  if(!bn || !bn.S || lado.ref !== bn.fichaId || typeof FichaDuelo === 'undefined')   // todavía no está leído: se lee (A1, 2026-10-02)
    return bnManejo(lado.ref) ? bnPrepararParaDuelo(lado.ref, () => bnHooksDueloYa(lado)) : null;
  return bnHooksDueloYa(lado);
}
function bnHooksDueloYa(lado){
  if(!bn || !bn.S || lado.ref !== bn.fichaId || typeof FichaDuelo === 'undefined') return null;
  if(!bnActiva() || !bnPuedeGuardar()) return null;
  const ui = {...bnCombateUi(),
    soy: l => !!(l && l.tipo === 'pj' && l.ref === bn.fichaId),
    reabrir: (id, campo, con) => Duelo.reabrir(id, campo, con),
    fijarHp: v => { FichaAcciones.fijarHp(bn.S, v); bnRevisarVida(); },
  };
  return FichaDuelo.hooks(() => bn.S, ui);
}
/* Paso 4, etapa 4e (tanda 4): lo que el duelo le pide a una INVOCACIÓN del personaje de la Botonera nueva (lado «fichaId~invId»):
   lo contesta el mapa con comun/inv-duelo.js (los mismos ganchos de la ficha), si puede guardar al personaje y con ⚗ prendido.
   Publica como la ficha (a nombre de la invocación si la tirada empieza con su nombre) y guarda la parte `invocaciones`. */
function bnRegistrarInv(origen, r){
  const inv = (bn.S.invocaciones || []).find(i => i && i.nombre && String(origen || '').startsWith(i.nombre + ' · '));
  mesaPublicar(origen, {...r, quien: inv ? inv.nombre : ((bn.S.meta && bn.S.meta.nombre) || '').trim(), ficha: bn.fichaId});
  window.dispatchEvent(new CustomEvent('tirada-registrada', {detail: {origen, r}}));
}
function bnInvDeLado(lado){
  if(!bn || !bn.S || !lado || lado.tipo !== 'pj') return null;
  const [f, invId] = String(lado.ref || '').split(SEP_INVOCACION);
  if(!invId || f !== bn.fichaId) return null;
  const inv = (bn.S.invocaciones || []).find(x => x && x.id === invId) || null;
  if(inv) InvCalculo.migrar(inv);   // como la ficha (una vieja puede no tener todos los campos)
  return inv;
}
function bnHooksDueloInv(lado){
  if(!lado || lado.tipo !== 'pj' || !String(lado.ref || '').includes(SEP_INVOCACION)) return null;
  const fichaId = String(lado.ref).split(SEP_INVOCACION)[0];
  if(typeof InvDuelo === 'undefined' || !bn || bn.fichaId !== fichaId || !bn.S)   // todavía no está leído: se lee (A1, 2026-10-02)
    return bnManejo(fichaId) ? bnPrepararParaDuelo(fichaId, () => bnHooksDueloInvYa(lado)) : null;
  return bnHooksDueloInvYa(lado);
}
function bnHooksDueloInvYa(lado){
  if(typeof InvDuelo === 'undefined' || !bnInvDeLado(lado)) return null;
  if(!bnActiva() || !bnPuedeGuardar()) return null;
  if(!bn.invParry) bn.invParry = new Set();
  return InvDuelo.hooks({
    inv: l => bnInvDeLado(l),
    registrar: (origen, r) => bnRegistrarInv(origen, r),
    toast: t => toast(t),
    confirmar: t => AvisoCombate.preguntar(t, {icono: '⚔', titulo: '¿Atacar igual?', si: 'Atacar igual', no: 'No'}),   // el cartel del juego, no un confirm() nativo
    cambiar: fn => { const u = bnUi(FichaGuardado.partes(bn.S)); if(fn() !== false) u.cambio(); },
    parry: bn.invParry,
    soy: l => !!bnInvDeLado(l),
  });
}
const BN_ACCIONES = {
  sigilo: (S, ui) => FichaAcciones.alternarSigilo(S, false, ui),
  levantarse: (S, ui) => FichaAcciones.levantarse(S, false, ui),
  soltarse: (S, ui) => FichaAcciones.soltarse(S, false, {...ui, registrarTirada: (o, r) => bnPublicar(o, r)}),
  // Consumir: la vida, el estado que deja, sus tiradas y la trampa consumible los resuelve el mapa con las piezas comunes.
  consumir: (S, ui, id) => FichaAcciones.consumir(S, id, false, {...ui,
    modoCombate: () => modoMapa === 'combate',
    abrirOleo: () => { if(!bn) return; const id = bn.fichaId; bn.oleo = true; abrirEquipoMapa(id).then(() => { if(bn) { bn.oleo = true; bnEquipoDibujar(); } }); },   // 🧴 (2026-12-17)
    anunciar: a => anunciarConsumo(a),   // la Mesa y la Crónica (js/21)
    fijarHp: v => FichaAcciones.fijarHp(S, v),
    efecto: it => FichaAcciones.efectoDeConsumo(S, it, ui.presets, t => toast(t)),
    alGrupo: (estado, it) => bnEfectoAlGrupo(bn.fichaId, estado, it),   // 📜 a todo el grupo (js/25)
    tirarExtra: it => { const L = FichaAcciones.tiradasDeItem(S, it); L.forEach(t => { if(t.error) toast(t.error); else bnPublicar(t.origen, t.r); }); const f = L.find(t => t.formula); return {formula: f ? f.r : null}; },   // 🎲 la fórmula, para la línea ✋ (P284)
    colocarTrampa: it => it.trampaDatos && it.trampaDatos.portal && it.trampaDatos.portal.colocador
      ? (bn.host.hidden = true, colocarGlifo({fichaId: bn.fichaId, tipoToken: 'pj', nombre: it.nombre, trampa: it.trampaDatos, item: FichaAcciones.itemDeTrampa(it)}))   // 🌀 el glifo: dos clics
      : (bn.host.hidden = true, trampaConsumibleEnMapa({fichaId: bn.fichaId, tipoToken: 'pj', nombre: it.nombre, item: FichaAcciones.itemDeTrampa(it),
          trampa: {...it.trampaDatos, nombre: String((it.trampaDatos && it.trampaDatos.nombre) || it.nombre).slice(0, 40),
            dano: FichaAcciones.TRAMPA_DANO_RE.test(String((it.trampaDatos && it.trampaDatos.dano) || '').trim()) ? String(it.trampaDatos.dano).trim() : ''}})),   // 🪤 la trampa consumible: un clic, dentro del Rango y a la vista (2026-10-20)
    // ⏩ La Runa aceleradora (2026-10-12): se elige la casilla en el mapa (js/40).
    townPortal: it => { if(bn) bn.host.hidden = true; return townPortalColocar({fichaId: bn.fichaId, tipoToken: 'pj', nombre: it.nombre}); },   // 🌀 (js/84): se gasta solo si quedó
    acelerador: it => { if(bn) bn.host.hidden = true; aceleradorDeHabilidad({fichaId: bn.fichaId, casteadorTipo: 'pj', turnos: num(it.aceleradorMapa.turnos) || 10, no2: num(it.aceleradorMapa.no2) || 2, nombre: it.nombre}); },
    // La zona de un consumible (2026-10-08, las bengalas): la misma de una habilidad, a nombre del personaje.
    terminar: (h, arma, xSp, xNitros) => FichaAcciones.terminarEjecucionHab(S, h, arma, xSp, xNitros, bnHabUi()),   // 📜 un consumible con Ejecución (2026-10-20)
    yo: () => ({ref: bn.fichaId, tipo: 'pj', nombre: (S.meta && S.meta.nombre) || 'Personaje'}),
    invocar: msg => { if(bn) bn.host.hidden = true; invocacionDeHabilidad(msg); },   // 👁 el Ojo de Kicillof: se elige dónde aparece (js/13)
    colocarZona: it => FichaAcciones.colocarZonaDeHab(S, {id: 'zona:' + it.id, nombre: it.nombre, detalle: it.detalle || '', modo: 'auto', duelo: it.zonaUso}, 0, 0,
      {...ui, enMapa: () => true, yo: () => ({ref: bn.fichaId, tipo: 'pj'}), alMapa: (t, m) => bnAlMapa(t, m)}),
    // ✚ Revive (2026-10-06, js/22): elegir al aliado caído antes de gastarlo, y revivirlo.
    elegirCaido: (it, r) => elegirCaidoParaRevivir({fichaId: bn.fichaId, bando: 'pj', rango: r.rango, pct: r.pct, item: it.nombre}),
    revivir: (c, pct, it, r) => revivirElegido(c, pct, `${(S.meta && S.meta.nombre) || 'Un aliado'} (${it.nombre})`, r.forma),
  }),
};
/* Etapa 3c, paso 4a: las tiradas de combate sueltas (Esquivar, Parry, Bloqueo, Fuerza del golpe, Daño) — comun/ficha-acciones.js.
   El Parry que espera su Bloqueo vive acá (bn.parryPendiente), como en la ficha. Atacar sigue en la ficha (paso 4b). */
function bnCombateUi(){
  const base = bnUi(FichaGuardado.partes(bn.S));
  return {...base,
    registrarTirada: (origen, r) => bnPublicar(origen, r),
    preguntarSobrepeso: p => {
      bnSobrepeso = p;
      bn.raiz.querySelector('#bn-sobre-texto').innerHTML = `Te pasás por <b>${fmt(p.sobre)}</b> de tu Carga máxima. ¿Pagás <b>1 No2</b> para tirar la evasión sin penalidad, o tirás con <b>−${fmt(p.sobre)}</b>? (tenés ${fmt(Math.max(0, num(bn.S.nitros)))} No2)`;
      bn.raiz.querySelector('[data-bn-sobre="penal"]').textContent = `Tirar con −${fmt(p.sobre)}`;
      bn.raiz.querySelector('[data-bn-sobre="pagar"]').disabled = num(bn.S.nitros) < 1;
      bnAbrirCartel('bn-sobrepeso');
    },
    getParry: () => bn.parryPendiente || null,
    setParry: id => { bn.parryPendiente = id; },
    elegirArma: (tipo, armas) => {
      const dmg = FichaCalculo.calcular(bn.S).final.dmg;
      bn.raiz.querySelector('#bn-arma-lista').innerHTML = (tipo === 'dano' ? '' : `<div class="hint">${tipo === 'parry' ? 'Parry: siempre cuesta 1 No2, sea cual sea el arma o escudo que elijas.' : tipo === 'fuerza' ? 'Fuerza del golpe: tu Fuerza + el peso del arma que elijas; esa suma es el dado (contra el Bloqueo del defensor).' : 'Bloqueo: tu Bloqueo + el peso del arma o escudo que elijas; esa suma es el dado que tirás. (Después de un Parry se usa el mismo, solo.)'}</div>`) +
        armas.map(a => `<button class="btn" data-bn-arma="${tipo}:${a.item.id}" style="width:100%">${a.mano ? `Mano ${a.mano}: ` : ''}${esc(a.item.nombre)} — ${tipo === 'dano' ? esc(FichaCombate.armaDanoTxt(a.item, FichaCombate.dmgParaArma(bn.S, a.item))) : tipo === 'parry' ? `${fmt(Combatiente.costoParry())} No2` : `+${fmt(num(a.item.peso))} de peso`}</button>`).join('');
      bnAbrirCartel('bn-elegir-arma');
    },
    // Los efectos al golpear del arma (comun/efectos-golpe.js): recordar y tirar, no aplicar — igual que la ficha.
    efectosAlPegar: it => EfectosGolpe.alPegar({arma: it.nombre, efectos: it.efectosGolpe, publicar: linea => {
      if(!fbDb || !fbUsuario || !fbMiembro) return;
      fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: ((bn.S.meta && bn.S.meta.nombre) || '').trim(),
        origen: linea.origen.slice(0, 120), formula: linea.formula.slice(0, 900),
        rolls: linea.rolls.slice(0, 100), mod: 0, total: 0, desde: 'efecto',
        cuando: firebase.firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('No se pudieron publicar los efectos en la Mesa:', err));
    }}),
  };
}
var bnSobrepeso = null;
/* Paso 3c-4b: Atacar. El cartel "¿Qué ataque es?" (normal / oportunidad / contraataque, con lo que cuesta cada uno, igual que la
   ficha), después el objetivo con un clic en el token (dueloElegirObjetivoMapa, el mismo de siempre) y el duelo; "Sin objetivo"
   hace el ataque suelto acá (FichaAcciones.atacarConArma / ataqueEspecialConArma). Las tiradas que pide el duelo las sigue
   haciendo la ficha escondida (paso 4c). */
// Atacar es siempre un ataque normal (dueño, 2026-10-06: la oportunidad la ofrece el mapa cuando un rival se aleja, y el contraataque el duelo
// después de ganar el Parry y el Bloqueo); el menú queda para «↪ Oportunidad o contraataque, a mano» (`otro`).
function bnPreguntarTipoAtaque(arma, otro){
  // ✨ Un arma especial tiene su propio recorrido (dueño, 2026-10-05): sin «¿Qué ataque es?» (no tiene oportunidad ni contraataque, P160), directo a sus reglas.
  if(arma && arma.especial){ FichaAcciones.usarArmaEspecial(bn.S, arma.id, false, bnHabUi()); return; }
  if(!otro){ bnAtacar('normal', arma ? arma.id : ''); return; }
  const S = bn.S, costoNormal = FichaCombate.costoAtaque(S, arma), primero = FichaCombate.ataquesConArma(S, arma) === 0, especial = FichaCombate.costoAtaqueEspecial(arma, 'contra', S), especialOpor = FichaCombate.costoAtaqueEspecial(arma, 'oportunidad', S);
  const id = arma ? arma.id : '';
  bn.raiz.querySelector('#bn-tipo-lista').innerHTML = Combatiente.menuTipoAtaqueHtml({nombre: arma ? arma.nombre : 'Sin arma', arma, normal: costoNormal, primero, especial, especialOpor, attr: 'data-bn-tipo', ref: id, primeroTxt: 'primer ataque con esta arma (Tipo ÷ 2)', siguienteTxt: 'Tipo completo (ya atacaste con esta arma este turno)'});   // el menú común
  bn.raiz.querySelector('#bn-tipo-ataque').classList.add('open');
}
/* 🏹 ¿Qué flecha? (2026-10-09, dueño; docs/ideas-arcos-flechas.md): atacar con un arco con flechas especiales en el carcaj pregunta cuál (la común
   no se gasta). La flecha se gasta y cobra su No2 al disparar (cuando se crea el duelo); sus efectos son siempre (sin %). Un carcaj veloz
   (`saqueRapido` = N, dueño 2026-10-09): las primeras N flechas especiales del turno que cuestan No2 tiran una moneda; 2 = ese disparo no lo cobra
   (Buena 1, Rara 2, Excepcional 3: rara vez se dispara más de 2 o 3 veces por turno, así que la primera es la que más vale).
   Dos botones y un desplegable (dueño, 2026-10-11: «cuando tenés flechas especiales, que aparezca flecha común / flecha especial, y al apretar
   especial un desplegable con las especiales más ordenaditas; si no, con mucha variedad se despelota el menú»): «Flecha especial ▾» abre abajo
   la lista, un renglón por flecha, ordenada por nombre. */
function bnElegirFlecha(arma, flechas, alElegir, abierto, alCancelar){   // ↩ alCancelar: se cerró sin elegir (2026-11-09)
  const vir = Combatiente.municionDe(arma) === 'virote', cosa = vir ? 'virote' : 'flecha', Cosa = vir ? 'Virote' : 'Flecha';   // la ballesta dispara virotes (2026-10-10)
  const total = flechas.reduce((t, f) => t + (num(f.unidades) || 1), 0);
  const lista = [...flechas].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  let elegida = false;
  AvisoCombate.mostrar({clave: 'elegir-flecha', alCerrar: () => { if(!elegida && alCancelar) alCancelar(); }, icono: '🏹', titulo: `¿Qué ${cosa}? · ${arma ? arma.nombre : 'arco'}`, texto: `${vir ? 'Los' : 'Las'} ${cosa}s comunes no se gastan. Un${vir ? '' : 'a'} especial se gasta al disparar${vir ? 'lo' : 'la'}, pegue o no, y su efecto entra siempre que pegue.`,
    botones: [{texto: `🏹 ${Cosa} común`, detalle: 'sin costo extra', alClic: () => { elegida = true; AvisoCombate.cerrar(); alElegir(''); }},
      {texto: `✨ ${Cosa} especial ${abierto ? '▴' : '▾'}`, sec: !!abierto, detalle: `${fmt(total)} en el ${(FichaEquipo.carcajDe(bn.S) || {}).incluido ? 'Carcaj básico' : 'carcaj'} · ${flechas.length === 1 ? '1 clase' : `${flechas.length} clases`}`, alClic: () => bnElegirFlecha(arma, flechas, alElegir, !abierto, alCancelar)},
      ...(abierto ? lista.map(f => ({fila: true, texto: `${f.nombre} ×${fmt(num(f.unidades) || 1)}`, detalle: FichaEquipo.flechaTxt(f), alClic: () => { elegida = true; AvisoCombate.cerrar(); alElegir(f.id); }})) : [])]});
}
function bnDispararFlecha(flechaId, arma){
  const S = bn.S, c = FichaEquipo.carcajDe(S), f = c && (c.flechas || []).find(x => x.id === flechaId);
  if(!f){ toast('Esa flecha ya no está en el carcaj: va una común'); return true; }
  const antes = FichaGuardado.partes(S);
  let costo = Math.max(0, num(f.flecha && f.flecha.no2));
  // 🎯 Cargador (2026-10-11): los N primeros virotes especiales del combate no cobran su No2 (se libera al volver a narrativo, js/25).
  const nCarg = Math.round(num(arma && arma.cargador)), kCarg = bn.fichaId;
  if(costo && nCarg > 0 && modoMapa === 'combate' && num(cargadorUsados.get(kCarg)) < nCarg){
    cargadorUsados.set(kCarg, num(cargadorUsados.get(kCarg)) + 1);
    const quien = ((S.meta && S.meta.nombre) || 'Alguien').trim();   // en un arco, el mismo rasgo se llama «Flecha de más» (2026-10-11)
    mesaLinea(arma && arma.arco ? `🏹 ${quien} disparó ${f.nombre} · Flecha de más: no cobra su No2 (${cargadorUsados.get(kCarg)} de ${nCarg} del combate)`
      : `🎯 ${quien} disparó ${f.nombre} del cargador: no cobra su No2 (${cargadorUsados.get(kCarg)} de ${nCarg} del combate)`, 'recordatorio');
    costo = 0;
  }
  S.ataquesArma = S.ataquesArma || {};   // (se vacía al empezar el turno)
  if(costo && num(c.saqueRapido) > num(S.ataquesArma._saqueFlecha)){   // 🎲 la moneda del carcaj veloz, a la vista (nunca en silencio)
    S.ataquesArma._saqueFlecha = num(S.ataquesArma._saqueFlecha) + 1;
    const moneda = 1 + Math.floor(Math.random() * 2), quien = ((S.meta && S.meta.nombre) || 'Alguien').trim();
    mesaLinea(`🏹 ${quien} sacó ${f.nombre} del ${c.nombre}: moneda ${moneda} → ${moneda === 2 ? 'no cobra su No2' : `cobra +${fmt(costo)} No2`}`, 'recordatorio');
    if(moneda === 2) costo = 0;
  }
  let pagado = 0;
  if(costo){
    const gasto = costo > num(S.nitros) ? FichaAcciones.gastoNitrosForzado(S, costo, `disparó ${f.nombre}`) : costo;   // sin No2: avisa y deja seguir
    S.nitros = num(S.nitros) - gasto;
    pagado = gasto;
  }
  const gastada = FichaEquipo.gastarFlecha(S, flechaId);
  bnUi(antes).cambio();
  return gastada ? {item: gastada, no2: pagado} : true;   // (si el duelo se cancela, vuelve: FichaDuelo.devolverFlecha)
}
// 🏹 Tensar (js/35, 2026-10-11): el No2 de más de tensar el arco a fondo (sin No2: avisa y deja seguir, como una flecha).
const cargadorUsados = new Map();   // fichaId → virotes del cargador ya usados en este combate
function bnTensar(costo){
  const S = bn.S, antes = FichaGuardado.partes(S);
  const gasto = costo > num(S.nitros) ? FichaAcciones.gastoNitrosForzado(S, costo, 'tensó el arco a fondo') : costo;
  S.nitros = num(S.nitros) - gasto;
  bnUi(antes).cambio();
}
function bnAtacar(tipo, armaId, flechaId){
  const S = bn.S, arma = S.inventario.find(x => x.id === armaId) || null;
  if(tipo === 'normal' && flechaId === undefined && num(S.aguanteListo) > 0 && typeof aguanteAtacarPj === 'function'){ aguanteAtacarPj(arma); return; }   // 🛡 modo aguante (js/56, 2026-10-23)
  // Las flechas (arco) o los virotes (ballesta) del carcaj que le sirven a esta arma (Combatiente.sirveLaMunicion, 2026-10-10).
  const flechas = tipo === 'normal' && Combatiente.municionDe(arma) && typeof FichaEquipo.flechasDelCarcaj === 'function' ? FichaEquipo.flechasDelCarcaj(S).filter(f => Combatiente.sirveLaMunicion(arma, f)) : [];
  if(flechaId === undefined && flechas.length && typeof Duelo !== 'undefined' && Duelo.disponible()){ bnElegirFlecha(arma, flechas, id => bnAtacar(tipo, armaId, id)); return; }
  const fl = flechaId ? flechas.find(f => f.id === flechaId) || null : null;
  const hacer = () => { const ui = bnCombateUi(); if(tipo === 'normal') FichaAcciones.atacarConArma(S, arma, false, ui); else FichaAcciones.ataqueEspecialConArma(S, arma, tipo, false, ui); };
  if(typeof Duelo === 'undefined' || !Duelo.disponible()){ hacer(); return; }
  // Mientras se elige el objetivo la Botonera nueva se esconde (tapa el mapa); "Sin objetivo" la vuelve a mostrar.
  const reabrir = () => { if(bn){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
  bn.host.hidden = true;
  dueloElegirObjetivoMapa({yo: {ref: bn.fichaId, tipo: 'pj', nombre: (S.meta && S.meta.nombre) || 'Personaje'},
    ataque: {tipo, armaId: arma ? arma.id : '', armaNombre: arma ? arma.nombre : '', tipoDado: FichaCombate.tipoAtaque(arma), rango: !!(arma && arma.armaDeRango), alcance: FichaCombate.alcanceDeArma(S, arma),
      ...Combatiente.ataqueDeArma(arma, st => FichaCalculo.calcular(S).final[st], tipo), ...(fl ? {flecha: fl} : {}),   // los rasgos del arma: por la espalda, sin Parry; 🏹 la flecha especial
      ...(arma && num(arma.arcoDuro) > 0 && num(FichaCalculo.calcular(S).final.fue) < num(arma.arcoDuro) ? {arcoDuroPdg: -2} : {}),   // Arco duro: poca Fuerza, −2 PdG
      tokenRef: bn.fichaId},
    conSuelto: true, alSuelto: () => { reabrir(); hacer(); }, alCancelar: () => {}, ...(fl ? {alDisparar: () => bnDispararFlecha(fl.id, arma)} : {}),
    ...(arma && num(arma.tensar) > 0 ? {alTensar: bnTensar} : {})});
}
function bnCombateAca(b){
  const a = b.dataset.botoneraaccion;
  if(!['esquivar', 'parry', 'bloqueo', 'fuerzagolpe', 'danio', 'atacar', 'otroataque'].includes(a) || !bnPuedeGuardar()) return false;
  const S = bn.S, ui = bnCombateUi();
  if(a === 'atacar' || a === 'otroataque'){
    if(b.dataset.arma === undefined) return false;   // (la Botonera siempre lo trae con su arma; si no, que lo haga la ficha)
    const armaA = S.inventario.find(x => x.id === b.dataset.arma) || FichaAcciones.armasEspeciales(S).find(x => x.id === b.dataset.arma) || null;   // (un modo de una varita: en las armas especiales)
    // 💍 La Varita del blink con Puntería certera / Foco activos: el aviso antes (js/126, 2026-11-21).
    if(armaA && typeof quietoAvisoHab === 'function' && Quieto.habMueve(armaA)){
      const fid = bn.fichaId;
      quietoAvisoHab(quietoTokenDeFicha(fid), armaA, armaA.nombre).then(si => { if(si && bn && bn.fichaId === fid) bnPreguntarTipoAtaque(armaA, a === 'otroataque'); });
      return true;
    }
    bnPreguntarTipoAtaque(armaA, a === 'otroataque');
  }
  else if(a === 'esquivar') FichaAcciones.tirarValorStat(S, 'Evasión', FichaCalculo.calcular(S).final.eva, 'eva', undefined, undefined, undefined, ui);
  else if(a === 'danio'){
    if(b.dataset.arma === undefined) FichaAcciones.pedirArmaYTirar(S, ui);
    else { const arma = S.inventario.find(x => x.id === b.dataset.arma); if(arma) FichaAcciones.tirarDanoDeArma(S, arma, ui); }
  }
  else FichaAcciones.elegirArmaDefensa(S, a === 'fuerzagolpe' ? 'fuerza' : a, ui);
  return true;
}
/* Pasos 3c-5a, 5b y 5c: las habilidades. El mapa hace él mismo todas — 📣 manuales (Anunciar), 💰 semiautomáticas, ✨
   automáticas (ataque con arreglos, habilidad dirigida con su duelo, «solo sobre vos»), ⚡ Flash fuera del duelo, costo X, 🎲
   segunda tirada y las que colocan algo en el mapa (trampa, zona persistente, zona de habilidad, portal: bnAlMapa) — con el mismo
   código que la ficha (comun/ficha-acciones.js). */
function bnHabAca(it){ return !!it; }
// Lo que la ficha le manda al mapa al ejecutar una habilidad, acá se llama directo. Los que piden un clic en el mapa esconden la
// Botonera nueva (como al elegir el objetivo de un ataque).
function bnAlMapa(tipo, msg){
  if(tipo !== 'zona-habilidad' && bn) bn.host.hidden = true;
  if(tipo === 'zona-habilidad') zonaDeHabilidad(msg);
  else if(tipo === 'portal-habilidad') portalDeHabilidad(msg);
  else if(tipo === 'acelerador-habilidad') aceleradorDeHabilidad(msg);   // ⏩ (js/40)
  else if(tipo === 'transfusion-habilidad') transfusionDeHabilidad(msg);   // 🩸 (js/45)
  else if(tipo === 'transferir-sp-habilidad') transferirSpDeHabilidad(msg);   // 🔋 (js/45)
  else if(tipo === 'cambio-guardia-habilidad') cambioGuardiaDeHabilidad(msg);   // 🔄 (js/102)
  else if(tipo === 'blink-habilidad') blinkDeHabilidad(msg);
  else if(tipo === 'bomba-humo-habilidad') bombaDeHumo(msg);   // 💨 (js/57)
  else if(tipo === 'caos-habilidad') caosDeHabilidad(msg);
  else if(tipo === 'zona-persistente-habilidad') zonaPersistenteDeHabilidad(msg);
  else if(tipo === 'trampa-habilidad') trampaDeHabilidad(msg);
  else if(tipo === 'invocacion-habilidad') invocacionDeHabilidad(msg);
  else console.warn('bnAlMapa: aviso desconocido', tipo);
}
// Líneas de recordatorio en la Mesa a nombre del personaje (como publicarRecordatorios de la ficha): durabilidad, etc.
function bnRecordatorios(avisos){
  if(!fbDb || !fbUsuario || !fbMiembro) return;
  avisos.slice(0, 5).forEach(e => {
    fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: ((bn.S.meta && bn.S.meta.nombre) || '').trim(),
      origen: String(e.nombre || 'Estado').slice(0, 80), formula: String(e.detalle || '').slice(0, 240),
      rolls: [], mod: 0, total: 0, desde: 'recordatorio',
      cuando: firebase.firestore.FieldValue.serverTimestamp(),
    }).catch(err => console.error('No se pudo publicar el recordatorio:', err));
  });
}
// Elegir el objetivo de una habilidad (o de un ataque con arreglos) desde la Botonera nueva: como Atacar (paso 4b), con
// dueloElegirObjetivoMapa; "Sin objetivo" vuelve a mostrar la Botonera y tira suelto acá.
// 🏹 Una habilidad que dispara con el arco o la ballesta también puede llevar una flecha o un virote especial (dueño, 2026-10-27: «una
// habilidad de disparo debería poder usar una flecha o virote especial»): el mismo «¿Qué flecha?» que Atacar, antes de elegir el objetivo.
// 🕳 El token del personaje de la Botonera (no el de una invocación): [id, token] o null.
function bnTokenDelPj(){ const fichaId = bn && bn.fichaId; return fichaId ? [...tokens.entries()].find(([, x]) => x.tipo === 'pj' && x.fichaId === fichaId) || null : null; }
let bnEmergido = null;   // 🕳 recién salido de abajo para atacar: si cancela, se le pregunta si vuelve abajo (js/12, acPreguntarVolverAbajo)
function bnElegirObjetivo(cfg, flechaId){
  const atq = cfg.ataque, S = bn.S;
  const em = cfg.emergio && bnEmergido && bnEmergido.fichaId === bn.fichaId ? bnEmergido : null;
  if(cfg.emergio) bnEmergido = null;
  const arma = atq && atq.tipo === 'habilidad-arma' && atq.armaId ? (S.inventario || []).find(x => x.id === atq.armaId) || null : null;
  const flechas = arma && Combatiente.municionDe(arma) && typeof FichaEquipo.flechasDelCarcaj === 'function' ? FichaEquipo.flechasDelCarcaj(S).filter(f => Combatiente.sirveLaMunicion(arma, f)) : [];
  if(flechaId === undefined && flechas.length){ bnElegirFlecha(arma, flechas, id => bnElegirObjetivo(cfg, id), false, () => { bnDevolverSiCancelo(cfg); if(bn){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } }); return; }
  const fl = flechaId ? flechas.find(f => f.id === flechaId) || null : null;
  const reabrir = () => { if(bn){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
  bn.host.hidden = true;
  const objetivoFijo = bn.objetivoFijo || null;   // 🐈‍⬛ Enyetar: el enemigo ya se eligió en su menú (js/38)
  bn.objetivoFijo = null;
  dueloElegirObjetivoMapa({yo: cfg.yo, ataque: fl ? {...atq, flecha: fl} : atq, objetivoFijo, conSuelto: !!cfg.suelto, alSuelto: () => { reabrir(); if(cfg.suelto) cfg.suelto(); },
    alCancelar: () => { bnDevolverSiCancelo(cfg); if(em && typeof acPreguntarVolverAbajo === 'function') acPreguntarVolverAbajo(em); }, alSoloSalto: () => reabrir(),   // 🦘 saltó y no atacó (js/105)
    ...(fl ? {alDisparar: () => bnDispararFlecha(fl.id, arma)} : {}), ...(cfg.alLanzar ? {alLanzar: cfg.alLanzar} : {})});
}
/* ↩ Se canceló la elección del objetivo de una habilidad ya cobrada (2026-11-04, el Arma elemental: «cobra antes de elegir a quién y al cancelar no
   devuelve»): se le devuelve lo que pagó (lo anotado en Duelo.pagoHab), con el aviso. El nombre se compara sin la variante («Arma elemental: Arma ígnea»). */
const bnNombreBase = x => String(x || '').split(':')[0].trim().toLowerCase();
function bnDevolverSiCancelo(cfg){
  const atq = cfg && cfg.ataque, ref = cfg && cfg.yo && cfg.yo.ref;
  if(!ref || typeof Duelo === 'undefined' || !Duelo.pagoHabTomar) return;
  const nomHab = atq && (atq.habNombre || (atq.hab && atq.hab.nombre));
  const p = Duelo.pagoHabTomar(ref);
  if(!p || !nomHab || bnNombreBase(p.nombre) !== bnNombreBase(nomHab)) return;
  const quien = (cfg.yo && cfg.yo.nombre) || 'Tu personaje';
  editarPersonajeMapa(String(ref), S => {
    const hechos = [];
    if(num(p.no2) > 0){ S.nitros = num(S.nitros) + num(p.no2); hechos.push(`${fmt(num(p.no2))} No2`); }
    if(num(p.sp) > 0){ S.spGastado = Math.max(0, num(S.spGastado) - num(p.sp)); hechos.push(`${fmt(num(p.sp))} SP`); }
    if(num(p.hp) > 0){ S.hp = num(S.hp) + num(p.hp); hechos.push(`${fmt(num(p.hp))} de vida`); }
    const k = 'hab:' + p.habId;
    if(p.habId && S.ataquesArma && num(S.ataquesArma[k]) > 0) S.ataquesArma = {...S.ataquesArma, [k]: num(S.ataquesArma[k]) - 1};
    if(FichaCombate.devolverAtaqueDeHab(S, p)) hechos.push('el ataque del turno');   // ⚔ la que cuesta «como un ataque» (2026-11-29)
    const txt = `↩ ${quien}: canceló ${p.nombre || 'la habilidad'}${hechos.length ? ` — se le devolvió ${hechos.join(', ').replace(/, ([^,]*)$/, ' y $1')}` : ''}`;
    toast(txt);
    try{ mesaLinea(txt, 'recordatorio'); }catch(err){}
    return true;
  }).catch(err => console.error('No se pudo devolver lo cobrado:', err));
}
/* ↩ Lo mismo para una habilidad de una invocación (2026-11-29, cola «⚔ Un creep que cancela una habilidad de ataque…»): cancelar la elección del
   objetivo le devuelve lo que cobró (InvAcciones.devolverHab: los No2, la vida, el cooldown y el ataque del turno). Antes no le devolvía nada. */
function bnInvDevolverSiCancelo(invId, cfg){
  if(!bn || !bn.fichaId || typeof Duelo === 'undefined' || !Duelo.pagoHabTomar) return;
  const atq = cfg && cfg.ataque, nomHab = atq && (atq.habNombre || (atq.hab && atq.hab.nombre));
  const ref = bn.fichaId + SEP_INVOCACION + invId, p = Duelo.pagoHabTomar(ref);
  if(!p || !nomHab || bnNombreBase(p.nombre) !== bnNombreBase(nomHab)) return;
  const inv = (bn.S.invocaciones || []).find(x => x && x.id === invId);
  if(!inv) return;
  const u = bnUi(FichaGuardado.partes(bn.S));
  const que = InvAcciones.devolverHab(inv, p);
  u.cambio();
  const txt = `↩ ${inv.nombre || 'La invocación'}: canceló ${p.nombre || 'la habilidad'}${que ? ` — se le devolvió ${que}` : ''}`;
  toast(txt);
  try{ mesaLinea(txt, 'recordatorio'); }catch(err){}
}
// La línea de una habilidad en la Mesa, a nombre del personaje (como mesaPublicarHabilidad de la ficha).
function bnMesaHabilidad(nombre, detalle){
  if(!fbDb || !fbUsuario || !fbMiembro) return;
  fbDb.collection(fbRutaCampana('tiradas')).add({
    uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: ((bn.S.meta && bn.S.meta.nombre) || '').trim(),
    origen: String(nombre || 'Habilidad').slice(0, 80),
    formula: String(detalle || '').slice(0, 300),
    rolls: [], mod: 0, total: 0, desde: 'habilidad',
    cuando: firebase.firestore.FieldValue.serverTimestamp(),
  }).catch(err => console.error('No se pudo publicar la habilidad en la Mesa:', err));
}
var bnCostoX = null;   // {id, arma} de la habilidad cuyo costo X se está eligiendo
function bnHabUi(){
  const base = bnCombateUi();
  const ui = {...base,
    mesaHabilidad: (nombre, detalle) => bnMesaHabilidad(nombre, detalle),
    fijarHp: v => FichaAcciones.fijarHp(bn.S, v),   // el Ankh y la muerte los revisa ui.cambio (bnRevisarVida)
    custodio: o => orbeCustodioMapa({fichaId: bn.fichaId, tipo: 'pj', n: num(o.orbeCustodio), orbe: o.nombre, quien: (bn.S.meta && bn.S.meta.nombre) || ''}),   // js/26
    efecto: it => FichaAcciones.efectoDeConsumo(bn.S, it, base.presets, t => toast(t)),
    enMapa: () => true,
    alMapa: (tipo, m) => bnAlMapa(tipo, m),
    colocarTrampa: it => FichaAcciones.colocarTrampaDeHab(bn.S, it, ui),
    avisarZona: it => FichaAcciones.avisarZonaAlMapa(bn.S, it, ui),
    colocarZona: (it, xSp, xNitros) => FichaAcciones.colocarZonaDeHab(bn.S, it, xSp, xNitros, ui),
    terminar: (it, arma, xSp, xNitros) => FichaAcciones.terminarEjecucionHab(bn.S, it, arma, xSp, xNitros, ui),
    recordatorios: avisos => bnRecordatorios(avisos),
    yo: () => ({ref: bn.fichaId, tipo: 'pj', nombre: (bn.S.meta && bn.S.meta.nombre) || 'Personaje'}),
    dueloDisponible: () => !!(typeof Duelo !== 'undefined' && Duelo.disponible() && bnPuedeGuardar()),
    puedeEscribir: () => bnPuedeGuardar(),
    elegirObjetivo: cfg => bnElegirObjetivo(cfg),
    // 🕳 Excavar (2026-10-28, también de jugador; js/46): ¿está bajo tierra? (null sin token), meterse, y salir antes de elegir a quién le pega.
    bajoTierra: () => { const tk = bnTokenDelPj(); return tk ? !!tk[1].bajoTierra : null; },
    excavar: async it => {
      const tk = bnTokenDelPj();
      if(!tk) return false;
      const ok = await excavarToken(tk[0]);
      if(ok) mesaLinea(`🕳 ${nombreDe(tk[1])} se mete bajo tierra`, 'recordatorio');
      return ok;
    },
    // 🧩 recién salido con ⬆ Salir (el golpe con su bono) y 🌋 el d10 del Temblor subterráneo (js/46, 2026-12-11)
    recienSalido: () => { const tk = bnTokenDelPj(); return !!(tk && bajoTierraRecienSalido(tk[0])); },
    usarSalida: () => { const tk = bnTokenDelPj(); if(tk) bajoTierraUsarSalida(tk[0]); },
    salirSinAtacar: () => { const tk = bnTokenDelPj(); if(tk) bajoTierraSalir(tk[0]); },   // 🧩 Excavar sin el golpe (2026-12-15)
    temblorSalida: sale => { const tk = bnTokenDelPj(); if(tk) temblorAbajoSalida(tk[0], nombreDe(tk[1]), sale); },
    emerger: seguir => {
      const tk = bnTokenDelPj(), fichaId = bn.fichaId;
      if(!tk){ seguir(); return; }
      const reabrir = () => { if(bn && bn.fichaId === fichaId){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
      bn.host.hidden = true;
      emergerToken(tk[0], {nombre: 'Excavar', alSalir: () => { bnEmergido = {fichaId, tokenId: tk[0]}; seguir(); }, alCancelar: reabrir});
    },
    // 💨 el Dash del Asalto (js/76, 2026-10-26): el camino; si atraviesa a un rival, paga lo de un ataque con su arma y le pega (objetivo fijo).
    dash: (it, arma) => {
      const fichaId = bn.fichaId, tk = [...tokens.entries()].find(([, x]) => x.tipo === 'pj' && x.fichaId === fichaId);
      if(!tk){ toast(`${it.nombre}: tu personaje no tiene token en este mapa`); return; }
      const reabrir = () => { if(bn && bn.fichaId === fichaId){ bn.host.hidden = false; bnUbicar(); bnDibujar(); } };
      bn.host.hidden = true;
      dashEjecutar(tk[0], {nombre: it.nombre, casillas: num(it.dashMapa && it.dashMapa.casillas) || 3, rivales: num(it.dashMapa && it.dashMapa.rivales) || 1, alTerminar: reabrir, atacar: async rid => {
        const a = arma || ((FichaCombate.armasEquipadasConDano(bn.S)[0] || {}).item) || null;
        await editarPersonajeMapa(fichaId, S => {
          const c = FichaCombate.costoAtaque(S, a);
          S.nitros = Math.max(0, num(S.nitros) - c);
          FichaCombate.registrarAtaque(S, a);
          toast(`${it.nombre}: le pega al pasar · −${fmt(c)} No2 (lo de un ataque)`);
          return true;
        });
        const ataque = FichaAcciones.ataqueDeHabArma(bn.S, it, a, 0, 0, ui);
        if(!ataque) return false;
        bn.objetivoFijo = rid;
        bnElegirObjetivo({yo: ui.yo(), ataque});
        return true;
      }});
    },
    flashFuera: it => FichaDuelo.usarFlashFueraDelDuelo(bn.S, it, ui),
    elegirArmaHab: (it, opciones) => {
      bn.raiz.querySelector('#bn-arma-lista').innerHTML = `<div class="hint">${esc(it.nombre)}: cuesta lo mismo que un ataque con el arma que elijas, y cuenta como ese ataque.</div>` +
        opciones.map(o => `<button class="btn" data-bn-habarma="${esc(it.id)}:${esc(o.arma.id)}" style="width:100%">${o.mano ? `Mano ${o.mano}: ` : ''}${esc(o.arma.nombre)} — ${fmt(FichaCombate.costoAtaque(bn.S, o.arma))} No2${FichaCombate.ataquesConArma(bn.S, o.arma) ? '' : ' (primer ataque)'}${Combatiente.faltaNo2(bn.S.nitros, FichaCombate.costoAtaque(bn.S, o.arma)) ? ' · no te alcanza' : ''}</button>`).join('');
      bnAbrirCartel('bn-elegir-arma');
    },
    pedirCostoX: (it, armaPend) => {
      const S = bn.S, arma = armaPend === undefined ? null : armaPend, r = bn.raiz;
      bnCostoX = {id: it.id, arma};
      r.querySelector('#bn-cx-nombre').textContent = it.nombre + (FichaHabilidades.nitrosAtaque(it) ? ` · con ${arma ? arma.nombre : 'sin arma'}` : '');
      // Lo que es X se elige; lo fijo se muestra y no se puede cambiar.
      const campoSp = r.querySelector('#bn-cx-sp'), campoNitros = r.querySelector('#bn-cx-nitros');
      const xMin = Math.max(0, Math.round(num(it.xMin)) || 0);   // (P469, Repetición: X de 2 a 3) arranca en el mínimo
      campoSp.value = FichaHabilidades.spVariable(it) ? xMin : FichaHabilidades.parseCostoSp(it.costo);
      campoSp.disabled = !FichaHabilidades.spVariable(it);
      campoNitros.value = FichaHabilidades.nitrosVariable(it) ? Math.min(num(S.nitros), 1) : FichaBotonera.costoNitrosHab(S, it, arma);
      campoNitros.disabled = !FichaHabilidades.nitrosVariable(it);
      // X en SP y en No2 a la vez (Apuntar, 2026-10-11): es la misma X, los No2 siguen a los SP.
      campoSp.oninput = FichaHabilidades.spVariable(it) && FichaHabilidades.nitrosVariable(it) ? () => { campoNitros.value = campoSp.value; } : null;
      if(campoSp.oninput) campoNitros.value = campoSp.value;
      const hpX = FichaHabilidades.hpVariable(it), campoHp = r.querySelector('#bn-cx-hp');   // la vida en X (Balas de sangre, 2026-10-13)
      r.querySelector('#bn-cx-hp-caja').hidden = !hpX;
      if(hpX){ campoHp.value = 1; campoHp.max = FichaAcciones.limiteCostoX(S, 'hp', it); setTimeout(() => campoHp.select(), 50); }
      r.querySelector('#bn-cx-disp').textContent = `${fmt(num(S.nitros))} No2, ${fmt(FichaBotonera.spMaximo(S) - num(S.spGastado))} SP${hpX ? ` y ${fmt(num(S.hp))} de vida` : ''}`;
      const limN = FichaAcciones.limiteCostoX(S, 'nitros', it), limS = FichaAcciones.limiteCostoX(S, 'sp', it);
      campoSp.max = limS !== null ? limS : ''; campoNitros.max = limN !== null ? limN : '';
      r.querySelector('#bn-cx-limite').textContent = FichaAcciones.costoXLimiteTxt(S, it, hpX, limN === null || limS === null);   // (con Drenar vida, también la vida y la Vida extra)
      r.querySelector('#bn-costox').classList.add('open');
      if(FichaHabilidades.nitrosVariable(it) && !FichaHabilidades.spVariable(it)) setTimeout(() => campoNitros.select(), 50);
    },
    cerrarCostoX: () => { bnCostoX = null; bn.raiz.querySelector('#bn-costox').classList.remove('open'); },
  };
  return ui;
}
function bnAccionAca(b){
  if(b.dataset.ayudarsoltar){ ayudarASoltar({tipo: 'pj', tokenId: b.dataset.ayudarsoltar}); return true; }   // 🤝 (js/54)
  if(b.dataset.levantararma){ bnLevantarArma(b.dataset.levantararma); return true; }   // 🗡 un arma en el piso (js/27)
  if(bnCombateAca(b)) return true;
  if(b.dataset.danohab){ FichaAcciones.tirarSegundaDeHab(bn.S, b.dataset.danohab, bnHabUi()); return true; }
  if(b.dataset.ejecutar){
    const it = (bn.S.habilidades || []).find(h => h.id === b.dataset.ejecutar);
    // 💪 Empower (2026-10-12): elegir a qué tirada se le suma (js/37), como el botón fijo.
    // 💪 🐈‍⬛ 🧚 Empower, Enyetar y Golpe de suerte (2026-10-12; el «Re-roll» de entonces absorbió a Afortunado, `suerte`): elegir la tirada en su menú (js/37, js/38, js/39), como su botón fijo.
    const menuTirada = it && (it.empower ? window.abrirEmpower : it.enyetar ? window.abrirEnyetar : (it.reroll || it.suerte) ? window.abrirReroll : null);
    if(typeof menuTirada === 'function'){ const tid = [...tokens.entries()].find(([, t]) => t.fichaId === bn.fichaId); if(tid){ cerrarBotonera(); menuTirada(tid[0]); return true; } }
    if(it && it.desarmar && typeof window.abrirDesarmar === 'function'){ cerrarBotonera(); window.abrirDesarmar(); return true; }   // 🤺 Desarmar (Warrior, 2026-10-21): como el botón instantáneo
    if(!bnHabAca(it) || !bnPuedeGuardar()) return false;
    if(typeof elegirDestinoCb !== 'undefined' && elegirDestinoCb) elegirDestinoCancelar();   // ↩ otra habilidad esperando el objetivo: se cancela (y se devuelve) antes (2026-11-09)
    // 💍 Una habilidad que mueve (Dash…) con Puntería certera / Foco activos: el aviso antes de cobrar (js/126, 2026-11-21).
    if(typeof quietoAvisoHab === 'function' && Quieto.habMueve(it)){
      const fid = bn.fichaId;
      quietoAvisoHab(quietoTokenDeFicha(fid), it).then(si => { if(si && bn && bn.fichaId === fid) FichaAcciones.ejecutarHabilidad(bn.S, it.id, undefined, false, bnHabUi()); });
      return true;
    }
    // 🌀 El Barrido / Remolino sin ningún rival a la vista al alcance: «¿Querés ejecutarlo igual?» antes de cobrar (js/108, P405).
    if(typeof barridoAvisoHab === 'function' && it && it.duelo && it.duelo.barrido){
      const fid = bn.fichaId;
      barridoAvisoHab(quietoTokenDeFicha(fid), it).then(si => { if(si && bn && bn.fichaId === fid) FichaAcciones.ejecutarHabilidad(bn.S, it.id, undefined, false, bnHabUi()); });
      return true;
    }
    FichaAcciones.ejecutarHabilidad(bn.S, it.id, undefined, false, bnHabUi());
    return true;
  }
  // Paso 3c-7: tirar un talento (no cambia al personaje: como las tiradas de stats, a su nombre en la Mesa).
  if(b.dataset.tirarsocial){
    const i = (bn.S.sociales || []).find(x => x.id === b.dataset.tirarsocial);
    if(i) FichaAcciones.tirarSocial(bn.S, i, {toast: t => toast(t), registrarTirada: (origen, r) => bnPublicar(origen, r)});
    return true;
  }
  if(b.dataset.talisman){ if(typeof talismanAccion === 'function') talismanAccion(bn.fichaId, b.dataset.talisman); return true; }   // 🔮 la Campana, el Matelisto (js/53)
  const accion = b.dataset.sigilo ? 'sigilo' : b.dataset.levantarse ? 'levantarse' : b.dataset.soltarse ? 'soltarse' : b.dataset.consume ? 'consumir' : '';
  if(!accion || !bnPuedeGuardar()) return false;
  if(accion === 'soltarse'){ const tk = tokenDePj(bn.fichaId); if(tk){ soltarIntentar(soltarIdDe(tk)); return true; } }   // 🔁 (N39, js/54)
  BN_ACCIONES[accion](bn.S, bnUi(FichaGuardado.partes(bn.S)), b.dataset.consume);
  return true;
}
/* Paso 3c-6: la 🔍 y el "Ver". La 🔍 la arma comun/ficha-lupa.js (la misma de la ficha) y la abre comun/lupa.js, que pide el
   contenido con lupaContenido (acá, solo para el personaje de la Botonera nueva). El "Ver" se muestra adentro del recuadro;
   Eliminar lo hace el mapa (si puede guardar al personaje) y Editar abre el editor de la ficha escondida ('editar-en-ficha'). */
function lupaContenido(clave){
  const r = lupaContenido0(clave);
  // 🛡 Aguante de trinchera (js/65): en la 🔍 de Defensa y de Defensa especial, lo que suman AHORA los enemigos pegados (no está en la ficha: lo cuenta el mapa).
  try{
    const m = /(?:^|[:|])defensa[:|](def|armadmg)$/.exec(String(clave));
    if(m && r && r.html && typeof trincheraLineaTxt === 'function' && typeof lupaSeccion === 'function'){
      const esCreep = String(clave).includes('|'), esInv = String(clave).startsWith('inv:');
      const t = esCreep ? [...tokens.values()].find(x => x && x.tipo === 'creep' && x.fichaId === String(clave).split('|')[0])
        : esInv ? [...tokens.values()].find(x => x && x.fichaId === bn.fichaId + SEP_INVOCACION + String(clave).split(':')[1]) : (bn ? tokenDePj(bn.fichaId) : null);
      const l = trincheraLineaTxt(t);
      if(l) r.html += lupaSeccion('En el mapa, ahora', lupaFila(`🛡 ${esc(l.txt)} <span class="lupa-gris">(pasiva: +1 por cada enemigo pegado; se suma al recibir el golpe)</span>`, l.val ? lupaSigno(l.val) : '–'));
    }
  }catch(err){ console.error('No se pudo sumar el Aguante de trinchera a la 🔍:', err); }
  // 🎯 En la 🔍 de Atacar: Puntería certera y las Apuntadas del arma, si suman AHORA y por qué (P271, 2026-11-23: «no suma — es la ronda 1…»; js/126).
  try{
    const k = String(clave), esCreep = k.includes('|'), esInv = k.startsWith('inv:');
    const tipo = esCreep ? k.split('|')[1] : esInv ? k.split(':')[2] : k.split(':')[0];
    if(tipo === 'atacar' && r && r.html && typeof quietoLupaHtml === 'function'){
      let id = '', arma = null;
      if(esCreep){ const e = [...tokens.entries()].find(([, x]) => x && x.tipo === 'creep' && x.fichaId === k.split('|')[0]); id = e ? e[0] : ''; const sc = creepPrivadoDe(k.split('|')[0]); arma = sc ? Combatiente.armaEnMano(sc) : null; }
      else if(esInv){ const fid = bn.fichaId + SEP_INVOCACION + k.split(':')[1]; const e = [...tokens.entries()].find(([, x]) => x && x.fichaId === fid); id = e ? e[0] : ''; const inv = (bn.S.invocaciones || []).find(x => x && x.id === k.split(':')[1]); arma = inv ? Combatiente.armaEnMano(inv) : null; }
      else if(bn){ const e = [...tokens.entries()].find(([, x]) => x && x.tipo !== 'creep' && x.fichaId === bn.fichaId); id = e ? e[0] : ''; arma = (bn.S.inventario || []).find(i => i && i.id === k.split(':').slice(1).join(':')) || null; }
      const t = id ? tokens.get(id) : null;
      if(t) r.html += quietoLupaHtml(id, {...t, id}, quietoFiltroAtaque(null, arma || {}));
    }
  }catch(err){ console.error('No se pudo sumar «no te moviste» a la 🔍:', err); }
  return r;
}
function lupaContenido0(clave){
  // La de una invocación de la Botonera nueva ("inv:invId:tipo:ref"): comun/inv-lupa.js, sobre una copia migrada (4e, tanda 6).
  if(String(clave).startsWith('inv:')){
    const cruda = bn && bn.S ? (bn.S.invocaciones || []).find(x => x && x.id === String(clave).split(':')[1]) : null;
    return InvLupa.contenido(cruda ? InvCalculo.migrar(structuredClone(cruda)) : null, clave);
  }
  // La de un creep (Acciones nuevas, "creepId|tipo|ref"): comun/creep-lupa.js, con su parte privada (paso 4c, tanda 6).
  if(String(clave).includes('|') && typeof CreepLupa !== 'undefined'){
    const id = String(clave).split('|')[0], crudo = creepPrivadoDe(id);
    if(!crudo) return {titulo: '', html: ''};
    return CreepLupa.contenido(Object.assign(CreepCalculo.normalizar(structuredClone(crudo)), {id}), clave);
  }
  return bn && bn.S ? FichaLupa.contenido(bn.S, clave) : {titulo: '', html: ''};
}
var bnViendo = null;   // {key, id} de lo que muestra el Ver
function bnVer(key, id){
  const it = ((bn.S && bn.S[key]) || []).find(x => x.id === id);
  if(!it) return;
  bnViendo = {key, id};
  const v = FichaLupa.ver(bn.S, key, it), r = bn.raiz, puede = bnPuedeGuardar();
  r.querySelector('#bn-ver-titulo').textContent = v.titulo;
  r.querySelector('#bn-ver-cuerpo').innerHTML = v.html;
  // Como la ficha: un ítem de un personaje que no podés guardar se edita como copia para subir ("Editar y subir"), sin Eliminar.
  const ajeno = !puede && (key === 'inventario' || key === 'cinturon');
  const editar = r.querySelector('[data-bn-ver="editar"]');
  editar.style.display = ajeno && Combatiente.noVaAlCatalogo(it) ? 'none' : '';   // 🚫 un consumible a mano ajeno no se edita para subir (P317)
  editar.textContent = ajeno ? '✎ Editar y subir' : 'Editar';
  editar.title = ajeno ? 'Editá una copia y subila al catálogo compartido (no cambia este ítem)' : '';
  r.querySelector('[data-bn-ver="borrar"]').style.display = puede ? '' : 'none';
  r.querySelector('#bn-ver').classList.add('open');
}
async function bnVerAccion(accion){
  const r = bn.raiz, v = bnViendo;
  r.querySelector('#bn-ver').classList.remove('open');
  bnViendo = null;
  if(!v || accion === 'no') return;
  if(accion === 'editar'){ bnEditar(v.key, v.id); return; }   // el editor común (A6b)
  if(accion === 'borrar' && bnPuedeGuardar()){
    const it = (bn.S[v.key] || []).find(x => x.id === v.id);
    if(!it || !(await Confirmar.preguntar(`¿Borrar "${it.nombre || 'esto'}"?`, {titulo: 'Borrar', si: 'Borrar', peligro: true}))) return;
    const ui = bnUi(FichaGuardado.partes(bn.S));
    bn.S[v.key] = bn.S[v.key].filter(x => x.id !== v.id);
    ui.cambio();
    toast(`${it.nombre || 'Ítem'} eliminado`);
  }
}
// El cartel de "No te alcanzan los Nitros" (el mismo de la ficha), adentro del recuadro.
let bnSinNitrosSeguir = null;
// Un cartel de la Botonera que pide algo (sin No2, sobrepeso, ¿con qué arma?) se tiene que ver aunque la Botonera esté escondida (2026-10-03:
// el duelo le pide el PdG mientras se eligió el objetivo y el cartel quedaba invisible, esperando).
function bnAbrirCartel(id){
  // 🪟 (2026-11-09, cola de pruebas 14): el duelo le pide algo a un personaje (el sobrepeso de la Evasión, con qué arma…) sin que su Botonera esté
  // abierta: se muestra SOLO ese cartel, con el estilo de la ficha (antes el recuadro se abría sin su CSS y se veían todos los carteles sueltos,
  // sin formato: Tienda, Vender, «Tenés sobrepeso»…). Al cerrarse el último cartel, el recuadro se vuelve a esconder.
  if(bn.host.hidden){ bnSoloCartel(true); bn.host.hidden = false; bnUbicar(); }
  bnPonerCss();
  bn.raiz.querySelector('#' + id).classList.add('open');
}
// El estilo del recuadro (la ficha.css con :root → :host, los 🔍, las piezas): lo pone quien lo muestra (abrirBotoneraNueva o un cartel suelto).
function bnPonerCss(){
  const css = bn && bn.raiz.querySelector('#bn-css');
  if(!css || (css.textContent && bnCss && css.dataset.ok)) return;
  const lupaCss = (document.getElementById('lupa-css') || {}).textContent || '';   // los 🔍 (comun/lupa.js)
  css.textContent = bnCss + lupaCss + (typeof ItemCorto !== 'undefined' ? ItemCorto.CSS : '') + PANEL_CSS + ' #bn-contenido{font-family:"Space Grotesk",system-ui,sans-serif;font-size:14px;line-height:1.45;color:var(--paper)}';
  if(bnCss) css.dataset.ok = '1';
}
// Un cartel suelto (sin la Botonera a la vista): se esconde lo de adentro del recuadro y, al cerrarse el último cartel, el recuadro entero.
function bnSoloCartel(si){
  if(!bn) return;
  bn.soloCartel = !!si;
  const c = bn.raiz.querySelector('#bn-contenido');
  if(c) c.hidden = !!si;
}
function bnSinNitros(costo, accion, continuar){
  // 💸 Ya en No2 negativos, ninguna acción que cueste No2, tampoco «Realizar de cualquier modo» (dueño, 2026-11-01)
  // ⚖ (2026-11-03): la regla se puede saltar con la mesa: «Hacerlo igual» sigue como el «Realizar de cualquier modo».
  if(Combatiente.defensaSinNo2(bn.S.nitros, costo)){ Combatiente.reglaNo2({nombre: ((bn.S.meta && bn.S.meta.nombre) || 'Tu personaje').trim(), nitros: bn.S.nitros, accion}, continuar); return; }
  bnSinNitrosSeguir = continuar;
  bn.raiz.querySelector('#bn-sn-texto').innerHTML = `No podés <b>${esc(accion)}</b>: cuesta <b>${fmt(costo)} No2</b> y tenés <b>${fmt(Math.max(0, num(bn.S.nitros)))}</b>.`;
  bnAbrirCartel('bn-sin-nitros');
}
function bnCerrarSinNitros(){ bnSinNitrosSeguir = null; if(bn) bn.raiz.querySelector('#bn-sin-nitros').classList.remove('open'); }
// Mientras haya una ventana abierta adentro del recuadro (una .scrim.open o la ventana común paso a paso), el recuadro va sin desenfoque (mapa.css, .con-ventana): así la
// ventana se ve al frente, con todo el ancho de la pantalla. También para las Acciones de un creep (js/12).
// Una ventana o un cartel que se ABRE adentro del recuadro lo pone por encima del cuadro del duelo (`encima`) hasta que se cierran todas
// (2026-10-09: «No te alcanzan los Nitros» al pagar el PdG del duelo quedaba tapado por el duelo y el botón parecía no hacer nada).
function ventanasAlFrente(host, raiz){
  let antes = 0;
  const mirar = () => {
    const n = raiz.querySelectorAll('.scrim.open, .pap-fondo').length;   // .pap-fondo: la ventana común paso a paso (el editor de una habilidad, 2026-10-15)
    host.classList.toggle('con-ventana', n > 0);
    if(n > antes) host.classList.add('encima'); else if(!n) host.classList.remove('encima');
    antes = n;
  };
  new MutationObserver(mirar).observe(raiz, {subtree: true, childList: true, attributes: true, attributeFilter: ['class']});
}
function bnCrear(){
  const host = document.createElement('div');
  host.id = 'botonera-nueva';
  host.hidden = true;
  document.body.appendChild(host);
  const raiz = host.attachShadow({mode: 'open'});
  ventanasAlFrente(host, raiz);
  raiz.innerHTML = `<style id="bn-css"></style><div id="bn-contenido"></div>
    <div class="scrim" id="bn-equipo"><div class="modal" style="max-width:1400px;width:96vw">
      <header><h3>🛡 Equipo y mochila</h3><button class="iconbtn" data-bn-eq="cerrar">Cerrar</button></header>
      <div class="body" id="bn-equipo-cuerpo"></div>
    </div></div>
    <div class="scrim" id="bn-revivir"><div class="modal" style="max-width:340px">
      <header><h3>¿Con cuánto HP revivir?</h3><button class="iconbtn" data-bn-rv="cerrar">Cerrar</button></header>
      <div class="body" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;gap:8px">
          <button type="button" class="btn" data-bn-rv="pct" style="flex:1">Por %</button>
          <button type="button" class="btn" data-bn-rv="valor" style="flex:1">Valor neto</button>
        </div>
        <div class="f" id="bn-rv-campo-pct"><label>Porcentaje del HP máximo</label><input type="number" id="bn-rv-pct" value="50" min="1" max="100"></div>
        <div class="f" id="bn-rv-campo-valor" style="display:none"><label>HP exacto</label><input type="number" id="bn-rv-valor" value="1" min="1"></div>
        <div class="hint" id="bn-rv-preview" style="font-size:14px;color:var(--paper)"></div>
      </div>
      <footer><button class="btn ghost" data-bn-rv="cerrar">Cancelar</button><button class="btn primary" data-bn-rv="si">Revivir</button></footer>
    </div></div>
    <div class="scrim" id="bn-reroll"><div class="modal" style="max-width:560px">
      <header><h3>🪙 Repetir una tirada</h3><button class="iconbtn" data-bn-rr="cerrar">Cerrar</button></header>
      <div class="body"><p class="hint" id="bn-reroll-aviso" style="margin:0 0 10px"></p><div id="bn-reroll-lista"></div></div>
    </div></div>
    <div class="scrim" id="bn-stats"><div class="modal" style="max-width:820px">
      <header><h3>📊 Stats</h3><button class="iconbtn" data-bn-st="cerrar">Cerrar</button></header>
      <div class="body">
        <div class="hint" style="margin:0 0 8px">Tocá el número grande de un atributo para cambiarlo; los stats de abajo se recalculan solos. Tocá un stat para ver de dónde sale.</div>
        <div id="bn-stats-puntos" class="attr-points" style="margin-bottom:10px"></div>
        <div id="bn-stats-attrs"></div>
      </div>
    </div></div>
    <div class="scrim" id="bn-tienda"><div class="modal catalogo-modal botonera-modal">
      <header>
        <h3 id="bn-tienda-titulo">Tienda</h3>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="tienda-badge" id="bn-tienda-badge"></span>
          <button class="btn" data-bn-ti="baul" style="font-size:14px;padding:8px 16px;font-weight:700;letter-spacing:.02em;background:#1F4E79;border:1px solid #6FA8DC;color:#fff" title="El baúl común del grupo: guardar y sacar ítems, oro y despojos (queda anotado quién)">📦 Baúl común</button>
          <button class="btn primary" data-bn-ti="vender" style="font-size:14px;padding:8px 16px;font-weight:700;letter-spacing:.02em" title="Vender ítems de tu mochila y despojos a esta tienda">💰 Vender</button>
          <button class="iconbtn" data-bn-ti="reparar" id="bn-tienda-reparar" title="Reparar tu equipo con el herrero (se paga por punto de durabilidad)">🔧 Reparación</button>
          <span class="catalogo-dde-badge">DDE disponibles: <b id="bn-tienda-dde">0</b></span>
          <button class="iconbtn" data-bn-ti="cerrar">Cerrar</button>
        </div>
      </header>
      <div class="carrito-bar">
        <div id="bn-tienda-secciones"></div>   <!-- las pestañas: Herrería, Talabartería, Bazar arcano (P179) -->
        <div class="catalogo-filtros" id="bn-tienda-filtros"></div>   <!-- comun/filtro-catalogo.js (2026-10-08) -->
        <div class="carrito-lista" id="bn-carrito-lista"></div>
        <div class="carrito-footer">
          <span>Total: <b id="bn-carrito-total">0</b> DDE</span>
          <button type="button" class="btn aleatorio" data-bn-ti="aleatorio" title="Elige un ítem al azar entre los que cumplen los filtros activos">🎲 Ítem aleatorio</button>
          <button class="btn ghost" data-bn-ti="vaciar">Vaciar</button>
          <button class="btn primary" data-bn-ti="comprar" id="bn-carrito-comprar" disabled>Comprar</button>
        </div>
      </div>
      <div class="body" id="bn-tienda-cuerpo"></div>
    </div></div>
    <div class="scrim" id="bn-vender"><div class="modal" style="max-width:640px">
      <header><h3>💰 Vender a la tienda</h3><button class="iconbtn" data-bn-ti="vender-no">Cerrar</button></header>
      <div class="body" id="bn-vender-cuerpo"></div>
      <footer style="justify-content:space-between"><span class="hint" id="bn-vender-total" style="font-size:14px;color:var(--paper)"></span><button class="btn primary" data-bn-ti="vender-si">Vender lo elegido</button></footer>
    </div></div>
    <div class="scrim" id="bn-reparar"><div class="modal" style="max-width:680px">
      <header><h3>🔧 Reparación · herrero</h3><button class="iconbtn" data-bn-ti="reparar-no">Cerrar</button></header>
      <div class="body" id="bn-reparar-cuerpo"></div>
      <footer style="justify-content:space-between"><span class="hint" id="bn-reparar-total" style="font-size:14px;color:var(--paper)"></span><button class="btn primary" data-bn-ti="reparar-todo" id="bn-reparar-todo">Reparar todo</button></footer>
    </div></div>
    <div class="scrim" id="bn-aleatorio"><div class="modal" style="max-width:420px">
      <header><h3>🎲 Ítem aleatorio</h3><button class="iconbtn" data-bn-ti="aleatorio-no">Cerrar</button></header>
      <div class="body" id="bn-aleatorio-cuerpo"></div>
      <footer><button class="btn ghost" data-bn-ti="aleatorio">🎲 Tirar de nuevo</button><button class="btn primary" data-bn-ti="aleatorio-no">Cerrar</button></footer>
    </div></div>
    <div class="scrim" id="bn-botin"><div class="modal" style="max-width:920px;width:94vw">
      <header><h3>⚔ Batalla terminada</h3><span style="display:flex;gap:8px;align-items:center"><button class="iconbtn" data-bn-eq="botin-min" title="Achicar la ventana a una pastilla: el botín sigue abierto y volvés con un clic" style="font-weight:700;border:1px solid var(--copper,#B87333);background:rgba(184,115,51,.22);padding:6px 14px">— Minimizar</button><button class="iconbtn" data-bn-eq="botin-no">Cerrar</button></span></header>
      <div class="body" id="bn-botin-cuerpo"></div>
    </div></div>
    <div class="scrim" id="bn-slot-lleno"><div class="modal" style="max-width:460px">
      <header><h3>Slot equipado</h3><button class="iconbtn" data-bn-eq="slot-no">Cerrar</button></header>
      <div class="body" id="bn-slot-lleno-cuerpo"></div>
    </div></div>
    <div class="scrim" id="bn-comparar"><div class="modal" style="max-width:560px">
      <header><h3>Comparar</h3><button class="iconbtn" data-bn-eq="comparar-no">Cerrar</button></header>
      <div class="body" id="bn-comparar-cuerpo"></div>
    </div></div>
    <div class="scrim" id="bn-sin-nitros"><div class="modal" style="max-width:440px">
      <header><h3>No te alcanzan los Nitros</h3><button class="iconbtn" data-bn-sn="no">Cancelar</button></header>
      <div class="body"><p id="bn-sn-texto" style="margin:0 0 8px"></p>
        <p class="hint" style="margin:0">Si la hacés igual, se anota en rojo en la Mesa que se realizó sin Nitros suficientes, y los Nitros que tengas se gastan hasta llegar a 0.</p></div>
      <footer><button class="btn" data-bn-sn="no">Cancelar</button><button class="btn primary" data-bn-sn="si">Realizar de cualquier modo</button></footer>
    </div></div>
    <div class="scrim" id="bn-sobrepeso"><div class="modal" style="max-width:440px">
      <header><h3>Tenés sobrepeso</h3><button class="iconbtn" data-bn-sobre="no">Cancelar</button></header>
      <div class="body"><p id="bn-sobre-texto" style="margin:0 0 8px"></p>
        <p class="hint" style="margin:0">Por cada punto de sobrepeso restás 1 a la Evasión, salvo que pagues 1 No2 para evitar la penalidad en esta tirada. Cada ranura de más de la mochila pesa 1.</p></div>
      <footer style="flex-wrap:wrap;gap:8px"><button class="btn" data-bn-sobre="penal"></button><button class="btn primary" data-bn-sobre="pagar">Pagar 1 No2 y tirar sin penalidad</button></footer>
    </div></div>
    <div class="scrim" id="bn-tipo-ataque"><div class="modal" style="max-width:360px">
      <header><h3>¿Qué ataque es?</h3><button class="iconbtn" data-bn-tipo="no">Cerrar</button></header>
      <div class="body" id="bn-tipo-lista" style="display:flex;flex-direction:column;gap:9px"></div>
    </div></div>
    <div class="scrim" id="bn-costox"><div class="modal" style="max-width:380px">
      <header><h3>Costo variable</h3><button class="iconbtn" data-bn-cx="no">Cerrar</button></header>
      <div class="body" style="display:flex;flex-direction:column;gap:12px">
        <div class="hint" id="bn-cx-nombre" style="font-size:14px;color:var(--paper);font-family:'Fraunces',serif;font-weight:700"></div>
        <div class="f2">
          <div class="f"><label>SP a gastar</label><input type="number" id="bn-cx-sp" value="0" min="0"></div>
          <div class="f"><label>Nitros a gastar</label><input type="number" id="bn-cx-nitros" value="1" min="0"></div>
        </div>
        <div class="f" id="bn-cx-hp-caja" hidden><label>Vida (HP) a gastar</label><input type="number" id="bn-cx-hp" value="1" min="1"></div>
        <div class="hint">Tenés <span id="bn-cx-disp"></span> disponibles ahora mismo.</div>
        <div class="hint" id="bn-cx-limite" style="white-space:pre-line"></div>
      </div>
      <footer><button class="btn ghost" data-bn-cx="no">Cancelar</button><button class="btn primary" data-bn-cx="si">Ejecutar</button></footer>
    </div></div>
    <div class="scrim" id="bn-elegir-arma"><div class="modal" style="max-width:320px">
      <header><h3>¿Con qué arma?</h3><button class="iconbtn" data-bn-arma="no">Cerrar</button></header>
      <div class="body" id="bn-arma-lista" style="display:flex;flex-direction:column;gap:9px"></div>
    </div></div>
    <div class="scrim" id="bn-verinv"><div class="modal" style="max-width:420px">
      <header><h3 id="bn-verinv-titulo">Habilidad</h3><button class="iconbtn" data-bn-verinv="no">Cerrar</button></header>
      <div class="body" id="bn-verinv-cuerpo"></div>
    </div></div>
    <div class="scrim" id="bn-ver"><div class="modal view-modal">
      <header><h3 id="bn-ver-titulo">Ítem</h3><button class="iconbtn" data-bn-ver="no">Cerrar</button></header>
      <div class="body" id="bn-ver-cuerpo"></div>
      <footer style="justify-content:flex-end;gap:8px">
        <button class="btn del" data-bn-ver="borrar">Eliminar</button>
        <button class="btn primary" data-bn-ver="editar">Editar</button>
      </footer>
    </div></div>
    <div class="scrim" id="bn-tipoitem"><div class="modal" style="max-width:620px">
      <header><h3>Categoría del ítem</h3><button class="iconbtn" data-bn-tipoitem="">Cerrar</button></header>
      <div class="body" id="bn-tipoitem-cuerpo"></div>
    </div></div>`;
  // Una ventanita que se abre adentro de la Botonera (costo X, elegir arma, sobrepeso, Ver…) queda a la vista aunque la Botonera esté
  // desplazada hacia abajo (2026-10-02: el cartel del costo X aparecía arriba de todo, fuera de la vista).
  new MutationObserver(ms => ms.forEach(m => {
    const el = m.target;
    if(!el.classList || !el.classList.contains('scrim') || !el.classList.contains('open') || /\bopen\b/.test(m.oldValue || '')) return;
    try{ (el.querySelector('.modal') || el).scrollIntoView({block: 'nearest'}); }catch(err){}
  })).observe(raiz, {subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true});
  raiz.querySelector('#bn-sin-nitros').addEventListener('mousedown', e => { if(e.target.id === 'bn-sin-nitros') bnCerrarSinNitros(); });
  raiz.querySelector('#bn-costox').addEventListener('mousedown', e => { if(e.target.id === 'bn-costox'){ bnCostoX = null; e.target.classList.remove('open'); } });
  ['bn-slot-lleno', 'bn-comparar'].forEach(id => raiz.querySelector('#' + id).addEventListener('mousedown', e => { if(e.target.id === id) e.target.classList.remove('open'); }));
  raiz.querySelector('#bn-equipo').addEventListener('mousedown', e => { if(e.target.id === 'bn-equipo') bnEquipoCerrar(); });
  raiz.querySelector('#bn-botin').addEventListener('mousedown', e => { if(e.target.id === 'bn-botin') bnBotinPedirCerrar(); });   // (afuera: con el cartel «el botín no se pierde» la primera vez)
  raiz.querySelector('#bn-tienda').addEventListener('mousedown', e => { if(e.target.id === 'bn-tienda') bnTiendaCerrar(); });
  raiz.querySelector('#bn-stats').addEventListener('mousedown', e => { if(e.target.id === 'bn-stats') bnStatsCerrar(); });
  raiz.querySelector('#bn-reroll').addEventListener('mousedown', e => { if(e.target.id === 'bn-reroll') bnRerollCerrar(); });
  raiz.querySelector('#bn-revivir').addEventListener('mousedown', e => { if(e.target.id === 'bn-revivir') bnRevivirCerrar(); });
  raiz.querySelector('#bn-tipoitem').addEventListener('mousedown', e => { if(e.target.id === 'bn-tipoitem') bnTipoItemCerrar(null); });
  raiz.querySelector('#bn-tipoitem').addEventListener('click', e => {
    e.stopPropagation();
    const b = e.composedPath()[0].closest && e.composedPath()[0].closest('button');
    if(!b) return;
    if(b.dataset.tipoitem) bnTipoItemCerrar(b.dataset.tipoitem);
    else if(b.dataset.bnTipoitem !== undefined) bnTipoItemCerrar(null);
  });
  raiz.querySelector('#bn-revivir').addEventListener('input', () => bnRevivirDibujar());
  raiz.querySelector('#bn-revivir').addEventListener('click', e => {
    e.stopPropagation();   // sus botones son solo de esta ventana
    const b = e.composedPath()[0].closest && e.composedPath()[0].closest('button');
    if(!b || !b.dataset.bnRv) return;
    const a = b.dataset.bnRv;
    if(a === 'cerrar'){ bnRevivirCerrar(); return; }
    if(a === 'pct' || a === 'valor'){ bnRevivirModo = a; bnRevivirDibujar(); return; }
    if(a === 'si' && bn.S){
      if(!bnPuedeGuardar()){ toast('Ese personaje no lo manejás vos'); return; }
      const antes = FichaGuardado.partes(bn.S);
      const {val} = bnRevivirCuenta();
      FichaAcciones.revivir(bn.S, val);
      bnUi(antes).cambio();
      toast(`Revivido con ${fmt(bn.S.hp)} HP`);
      bnRevivirCerrar();
    }
  });
  raiz.querySelector('#bn-reroll').addEventListener('click', e => {
    e.stopPropagation();   // sus botones son solo de esta ventana: que no los atienda también el manejador general del recuadro
    const b = e.composedPath()[0].closest && e.composedPath()[0].closest('button');
    if(!b) return;
    if(b.dataset.bnRr === 'cerrar'){ bnRerollCerrar(); return; }
    if(b.dataset.rerollpick && bn.S){
      if(!bnPuedeGuardar()){ toast('Ese personaje no lo manejás vos'); return; }
      const h = bnRerollLista.find(x => x.clave === b.dataset.rerollpick);
      if(FichaDuelo.usarReroll(bn.S, h, bnCombateUi(), b.dataset.rerollcon)) bnRerollDibujar();
    }
  });
  // 📊 Stats (A6a): tocar un stat abre su desglose; el número grande de un atributo y las fórmulas se guardan al confirmar.
  raiz.querySelector('#bn-stats').addEventListener('click', e => {
    e.stopPropagation();   // ídem: si no, el 🎲 tiraba dos veces y tocar un stat se le pedía a la ficha escondida
    const t = e.composedPath()[0];
    const b = t.closest && t.closest('button');
    if(b && b.dataset.tirarstat){ if(bn.S) bnTirarAca(b); return; }
    if(b && b.dataset.bnSt === 'cerrar'){ bnStatsCerrar(); return; }
    const tile = (b && b.dataset.stat) ? b : (!b && t.closest ? t.closest('.d') : null);
    if(tile && tile.dataset.stat){ bnStatsAbierto = bnStatsAbierto === tile.dataset.stat ? null : tile.dataset.stat; bnStatsDibujar(); }
  });
  raiz.querySelector('#bn-stats').addEventListener('change', e => {
    const t = e.composedPath()[0];
    if(!bn.S || !t || !t.dataset || (!t.dataset.attr && !t.dataset.formula)) return;
    if(!bnPuedeGuardar()){ toast('Ese personaje no lo manejás vos: solo se puede mirar'); bnStatsDibujar(); return; }
    const antes = FichaGuardado.partes(bn.S);
    if(t.dataset.attr) FichaStats.cambiarAtributo(bn.S, t.dataset.attr, t.value, t.dataset.mod);
    else FichaStats.cambiarFormula(bn.S, t.dataset.formula, t.value);
    bnUi(antes).cambio();
    bnStatsDibujar();
  });
  ['bn-vender', 'bn-reparar', 'bn-aleatorio'].forEach(id => raiz.querySelector('#' + id).addEventListener('mousedown', e => { if(e.target.id === id) e.target.classList.remove('open'); }));
  // Los filtros de la tienda y las cantidades de vender (A5).
  raiz.addEventListener('change', e => {
    const t = e.composedPath()[0];
    if(!t || !t.dataset) return;
    if(t.dataset.venderChk !== undefined || t.dataset.venderCant !== undefined){
      FichaTienda.venderCambio(bnTiendaSt, t);
      raiz.querySelector('#bn-vender-total').innerHTML = `Vas a cobrar: <b>${fmt(FichaTienda.totalVenta(bn.S, bnTiendaSt))} DDE</b>`;
    }
  });
  ['bn-sobrepeso', 'bn-elegir-arma', 'bn-tipo-ataque', 'bn-ver', 'bn-verinv'].forEach(id => raiz.querySelector('#' + id).addEventListener('mousedown', e => { if(e.target.id === id){ e.target.classList.remove('open'); if(id === 'bn-sobrepeso') bnSobrepeso = null; } }));
  raiz.addEventListener('click', e => {
    const b = e.target.closest('button');
    if(!b || !bn) return;
    if(usoFijaClic(b)) return;   // 📌 (js/185)
    if(b.dataset.bnSn){ const seguir = bnSinNitrosSeguir; bnCerrarSinNitros(); if(b.dataset.bnSn === 'si' && seguir) seguir(); return; }
    if(b.dataset.bnSobre){
      const p = bnSobrepeso, pagar = b.dataset.bnSobre === 'pagar';
      if(b.dataset.bnSobre === 'no' || !p){ bnSobrepeso = null; raiz.querySelector('#bn-sobrepeso').classList.remove('open'); return; }
      const ui = bnCombateUi();
      if(pagar && !FichaAcciones.sobrepesoPagar(bn.S, ui, () => b.click())) return;   // ⚖ en negativo: la regla, o hacerlo igual (2026-11-03)
      bnSobrepeso = null; raiz.querySelector('#bn-sobrepeso').classList.remove('open');
      FichaAcciones.tirarValorStat(bn.S, p.nombre, p.valor, 'eva', p.extra, pagar ? 'pagado' : 'penal', p.sobre, ui);
      return;
    }
    if(b.dataset.bnInvtipo){
      raiz.querySelector('#bn-tipo-ataque').classList.remove('open');
      const [tipo, invId] = b.dataset.bnInvtipo.split(':');
      bnInvAtacar(invId, tipo);
      return;
    }
    if(b.dataset.bnTipo){
      raiz.querySelector('#bn-tipo-ataque').classList.remove('open');
      if(b.dataset.bnTipo === 'no') return;
      const [tipo, armaId] = b.dataset.bnTipo.split(':');
      bnAtacar(tipo, armaId);
      return;
    }
    if(b.dataset.bnCx){
      const c = bnCostoX;
      if(b.dataset.bnCx === 'no' || !c){ bnCostoX = null; raiz.querySelector('#bn-costox').classList.remove('open'); return; }
      const it = (bn.S.habilidades || []).find(h => h.id === c.id);
      if(!it){ bnCostoX = null; raiz.querySelector('#bn-costox').classList.remove('open'); return; }
      FichaAcciones.confirmarCostoVariable(bn.S, it, num(raiz.querySelector('#bn-cx-sp').value), num(raiz.querySelector('#bn-cx-nitros').value), c.arma, bnHabUi(), num(raiz.querySelector('#bn-cx-hp').value));
      return;
    }
    if(b.dataset.bnHabarma){
      raiz.querySelector('#bn-elegir-arma').classList.remove('open');
      const [habId, armaId] = b.dataset.bnHabarma.split(':');
      FichaAcciones.ejecutarHabilidad(bn.S, habId, armaId, false, bnHabUi());
      return;
    }
    if(b.dataset.bnArma){
      raiz.querySelector('#bn-elegir-arma').classList.remove('open');
      if(b.dataset.bnArma === 'no') return;
      const [tipo, id] = b.dataset.bnArma.split(':');
      FichaAcciones.armaElegida(bn.S, tipo, bn.S.inventario.find(x => x.id === id) || null, bnCombateUi());
      return;
    }
    if(b.dataset.bnVer){ bnVerAccion(b.dataset.bnVer); return; }
    if(bnEquipoClic(b)) return;   // Equipo y mochila (A4) y el botín (A5)
    if(bnTiendaClic(b)) return;   // la tienda (A5)
    if(b.dataset.bnVerinv){ raiz.querySelector('#bn-verinv').classList.remove('open'); return; }
    if(b.dataset.view){ const [key, id] = b.dataset.view.split(':'); bnVer(key, id); return; }
    if(b.dataset.bnCerrar !== undefined){ cerrarBotoneraNueva(); return; }
    if(b.dataset.colapsar){
      const estado = bnColapsados();
      estado[b.dataset.colapsar] = !estado[b.dataset.colapsar];
      try{ localStorage.setItem('ficha-colapsados', JSON.stringify(estado)); }catch(err){}
      bnPintarColapsados();
      return;
    }
    if(!bn.S) return;
    // Confusión (2026-10-04, js/20): la primera acción del turno tira antes.
    if(stunEsAccion(b)){ const tid = confusionTokenDe(bn.invId ? bn.fichaId + SEP_INVOCACION + bn.invId : bn.fichaId, 'pj'); if(stunAntes(tid, () => stunReclic(raiz, b, tid), {reaccion: stunEsReaccion(b)})) return; }   // Stun (2026-10-06); Mareo (2026-10-20)
    if(confusionEsAccion(b)){ const tid = confusionTokenDe(bn.invId ? bn.fichaId + SEP_INVOCACION + bn.invId : bn.fichaId, 'pj'); if(confusionAntes(tid, () => confusionReclic(raiz, b, tid))) return; avisarFueraDeTurno(tid, b); }
    usoEmpieza('bn', b);   // ⚡ se cierra sola cuando la acción se hizo (js/185, N17)
    if(bn.invId ? bnInvAca(b) : (bnTirarAca(b) || bnAccionAca(b))) return;
    const datos = {...b.dataset};
    if(!Object.keys(datos).length) return;
    bnDelegar(datos);
  });
  // Clic en el fondo: se cierra. Ojo: para un clic adentro del recuadro, e.target acá es SIEMPRE el recuadro (el navegador lo
  // "retarguetea"): se mira el primer elemento real del recorrido (antes, cualquier clic con el mouse la cerraba).
  host.addEventListener('mousedown', e => { const t = e.composedPath()[0]; if(t === host || (t && t.id === 'bn-contenido')) cerrarBotoneraNueva(); });
  // 🪟 Un cartel suelto del duelo (bnAbrirCartel): cuando se cierra el último, el recuadro vuelve a esconderse (cualquiera sea la forma de cerrarlo).
  new MutationObserver(() => {
    if(bn && bn.raiz === raiz && bn.soloCartel && !raiz.querySelector('.scrim.open')){ bnSoloCartel(false); host.hidden = true; }
  }).observe(raiz, {subtree: true, attributes: true, attributeFilter: ['class']});
  return {host, raiz};
}
async function abrirBotoneraNueva(fichaId, invId){
  invId = invId || '';
  if(bn && bn.fichaId === fichaId && (bn.invId || '') === invId && !bn.host.hidden){ cerrarBotoneraNueva(); return; }   // B (o el token) otra vez: se cierra
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo cargar la Botonera nueva — se abre la de siempre'); abrirBotonera(fichaId, null, invId, true); return; }
  bnAbrirSesion(fichaId);
  bnPonerCss();
  bnSoloCartel(false);
  bn.invId = invId;   // la Botonera de una de sus invocaciones (4e), o '' para la del personaje
  if(ac && !ac.host.hidden) cerrarAccionesNuevas();
  bn.host.hidden = false;
  bnUbicar();
  centrarTokenDeBotonera('ficha', fichaId);
  bnDibujar();
}
/* La sesión en vivo del personaje (FichaSesion), sin mostrar nada: la abre la Botonera nueva y, desde el 2026-10-02 (hoja de ruta A1),
   también el duelo cuando le pide algo a un personaje de este usuario que todavía no abrió su Botonera en esta pantalla (bnHooksDuelo):
   así lo contesta siempre el mapa, nunca la ficha escondida. Una sola a la vez (la de `bn`); cambiar de personaje corta la anterior. */
function bnAbrirSesion(fichaId){
  if(!bn){ bn = Object.assign({fichaId: '', sesion: null, S: null}, bnCrear()); }
  if(bn.fichaId !== fichaId || !bn.sesion){
    if(bn.sesion) FichaSesion.cortar(bn.sesion);
    bn.fichaId = fichaId; bn.S = null; bn.parryPendiente = null;
    const f = FichaSesion.nueva(fichaId, '', false, true);   // guarda solo después de un botón que lo cambia (bnUi), si puede
    bn.sesion = f; bn.doc = null;
    FichaSesion.escuchar(f, {
      db: fbDb, ruta: fbRutaCampana(`fichas/${fichaId}`), vigente: () => !!bn && bn.sesion === f,
      alDoc: doc => {
        if(!doc.exists){ toast('Ese personaje ya no está en la mesa'); cerrarBotoneraNueva(); return; }
        bn.doc = doc.data();
        f.duenoUid = bn.doc.duenoUid;
      },
      alCargar: armado => {
        const S = FichaGuardado.normalizar(armado.datos, {mezclarCatalogo: bnMezclarCatalogo}).S;
        FichaGuardado.ponerImagenesInvocaciones(S, armado.imgInvocaciones);
        const alDia = FichaGuardado.migrarHabsDeClase(S);   // 🔄 P222: las de clase siguen a su clase
        FichaGuardado.completar(S);
        bn.S = S;
        f.cargada = true;
        bnDibujar();
        // Se guarda enseguida (solo las habilidades: lo demás que acomoda `completar` lo sigue guardando la ficha), con un aviso.
        if(alDia.length && bnPuedeGuardar()){
          const d = FichaGuardado.partes(S);
          Object.keys(d).forEach(p => { if(p !== 'habilidades') f.ultimo[p] = d[p]; });
          f.soloLectura = false;
          FichaSesion.guardar(f, true, bnOpcionesGuardado(f));
          toast(`🔄 ${(S.meta && S.meta.nombre) || 'Tu personaje'}: ${alDia.length === 1 ? 'se puso al día' : 'se pusieron al día'}: ${alDia.join(', ')}`);
        }
      },
      alControl: c => { f.control = c; },
      aplicarParte: (parte, datos) => FichaGuardado.aplicarParte(bn.S, parte, datos, {mezclarCatalogo: bnMezclarCatalogo, imgInvocaciones: f.ultimo.imgInvocaciones || ''}),
      alCambiar: () => { FichaGuardado.completar(bn.S); bnDibujar(); },
      alErrorPartes: () => toast('No se pudo leer el personaje para la Botonera nueva'),
    });
    // La ficha escondida ya no se carga para la Botonera nueva (P140, 2026-10-01): se carga sola recién si se toca Editar en un
    // Ver (bnAlMarco). La que precarga el mapa al entrar (precargarMarco) sigue, para lo demás que usa el marco.
  }
}
// Espera a que el personaje esté leído (hasta 15 s). true si quedó listo.
async function bnSesionLista(fichaId){
  for(let i = 0; i < 150; i++){
    if(!bn || bn.fichaId !== fichaId) return false;
    if(bn.S && bn.sesion && bn.sesion.cargada) return true;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
}
// ¿Este usuario maneja a ese personaje (su dueño sin el GM con el control, o quien tiene 🎮 el control)? Con lo público, antes de leerlo.
function bnManejo(fichaId){
  const f = fichasPub.get(fichaId), yo = fbUsuario && fbUsuario.uid;
  if(!f || !yo) return false;
  const control = f.resumen && f.resumen.control;
  return control ? control === yo : f.duenoUid === yo;
}
/* ---------- El Mantenimiento de los personajes, hecho por el mapa (2026-10-02, hoja de ruta A2) ----------
   Antes, en cada ⟳ Mantenimiento el mapa cargaba en un marco invisible la ficha de cada personaje que maneja este usuario (su dueño,
   o el GM con 🎮 el control) para que corriera su mantenimiento(). Ahora lo hace el mapa con la misma regla (comun/ficha-mantenimiento.js):
   lee al personaje (la sesión de la Botonera nueva si ya está abierta; si no, una sesión de un rato), toma los turnos que le tocan con
   la misma transacción de siempre (si otra pantalla ya los aplicó, no hace nada), los aplica, publica el reporte en la Mesa y guarda. */
let mantPersonajesCola = Promise.resolve();
function mantenimientoPersonajes(numero){
  fichasPub.forEach((f, id) => {
    if(!bnManejo(id)) return;
    mantPersonajesCola = mantPersonajesCola.then(() => mantenimientoPersonaje(id, numero))
      .catch(err => console.error('No se pudo aplicar el Mantenimiento de un personaje:', err));
  });
}
// La vida en el pase de turno, como fijarHp de la ficha: tope, y el Ankh del cinturón y el estado de muerte.
function mantFijarHp(S, v){
  FichaAcciones.fijarHp(S, v);
  const ankh = FichaAcciones.revisarAnkh(S);
  if(ankh) toast(ankh === 'El Pacto' ? `😇 ${(S.meta && S.meta.nombre) || 'Tu personaje'} zafó de morir: lo salvó el pacto (vuelve con ${fmt(S.hp)} HP, Titilando).` : `¡${ankh} se activó solo! ${(S.meta && S.meta.nombre) || 'Tu personaje'} revive con ${fmt(S.hp)} HP.`);
  FichaAcciones.revisarMuerte(S);   // ☠ si cayó, se le van los estados; lo cuenta editarPersonajeMapa (caidaRevisarPj, js/123)
}
// `por` (opcional, P389 A): {porGM: true} cuando lo aplica la pantalla del GM porque el jugador no está (js/140); deja en `por.veces` cuántos aplicó.
async function mantenimientoPersonaje(fichaId, numero, por){
  await editarPersonajeMapa(fichaId, async (S, o) => {
    const veces = await FichaMantenimiento.reclamar(fbDb, fbRutaCampana(`fichas/${fichaId}`), numero, () => firebase.firestore.FieldValue.serverTimestamp());
    if(por) por.veces = veces;
    if(!veces) return false;
    const nombre = ((S.meta && S.meta.nombre) || '').trim();
    let hubo = false;
    const todos = () => [...(S.efectos || []).map(e => ({e, ref: fichaId})), ...(S.invocaciones || []).flatMap(inv => (inv.estados || []).map(e => ({e, ref: `${fichaId}${SEP_INVOCACION}${inv.id}`})))];
    const ant = todos().filter(x => x.e && x.e.explota).map(x => ({ref: x.ref, ex: Combatiente.explosivos([x.e])[0]})).filter(x => x.ex);
    for(let i = 0; i < veces; i++){
      const r = FichaMantenimiento.aplicar(S, {
        fijarHp: v => mantFijarHp(S, v),
        limpiarParry: () => { if(o.enBn){ bn.parryPendiente = null; if(bn.invParry) bn.invParry.clear(); } },
      }, numero);
      if(r.enTurno) continue;   // en combate lo hace su turno propio (P161): no se toca la ficha
      hubo = true;
      FichaMantenimiento.publicarReporte(FichaMantenimiento.tituloReporte(S.turno, por && por.porGM), r.rep, nombre);
      FichaMantenimiento.publicarRecordatorios(r.avisos, nombre);
      if(r.robos && typeof roboAvisoNotado === 'function') roboAvisoNotado(fichaId, r.robos);   // 🫳 lo que le robaron en sigilo (js/47)
    }
    // 💥 Un estado que explota al terminar (Armadura arcana): el que se venció en el pase de turno, alrededor de su token.
    const quedan = todos();
    ant.filter(x => !quedan.some(q => q.e && q.e.id === x.ex.id && q.e.activo !== false)).forEach(x => {
      const tk = [...tokens.entries()].map(([id, t]) => ({...t, id})).find(t => t.tipo === 'pj' && t.fichaId === x.ref);
      setTimeout(() => tk ? explotarAlTerminar(tk, x.ex) : mesaLinea(`💥 ${x.ex.nombre} explota por ${x.ex.absorbido} (a mano: su token no está en este mapa)`), 300);
    });
    return hubo;
  });
}
/* ---------- Lo que le llega a un personaje desde afuera, aplicado por el mapa (2026-10-02, hoja de ruta B-8) ----------
   Los estados que le dejan una habilidad de creep, una trampa, una zona o la Ejecución ✨ de otro (campanas/<id>/estados, también a sus
   invocaciones) y las recompensas del combate (campanas/<id>/recompensas: XP, DDE, despojos, trampas que vuelven). Antes solo los
   aplicaba la ficha abierta (con el mapa solo, quedaban esperando); ahora también el mapa, para los personajes que maneja este usuario
   (bnManejo: los suyos, o los que el GM controla con 🎮). La transacción de comun/recibidos.js hace que lo aplique una sola pantalla
   aunque la ficha también esté abierta. La subida de nivel la muestra el mapa solo, mirando el resumen (mostrarSubidaNivelMapa). */
const recibidosPend = {estados: [], recompensas: []}, recibidosEnCurso = new Set();
let recibidosCola = Promise.resolve();
function recibidosEscuchar(){
  ['estados', 'recompensas'].forEach(col => Recibidos.escuchar(col, docs => { recibidosPend[col] = docs; recibidosRevisar(); }));
  // Cada 5 s otra vez (2026-10-18): si cambió quién maneja a un personaje (el GM tomó el control), sus avisos pendientes se aplican sin esperar uno nuevo.
  setInterval(() => { if((recibidosPend.estados || []).length || (recibidosPend.recompensas || []).length) recibidosRevisar(); }, 5000);
  Intercambio.iniciar(intercambioHostMapa);   // 🤝 lo que le ofrecen a un personaje y lo que él ofreció (comun/intercambio.js)
}
/* 🤝 De mano a mano (dueño, 2026-11-01: «cuando un aliado está adyacente, si seleccionás el token del aliado… un botón redondito… con las manos
   estrechándose»): el id del personaje que maneja esta pantalla (los suyos, o los que el GM controla con 🎮) y está pegado a `t`, si `t` es el
   token de OTRO personaje (no una invocación ni un creep), caído o no. Si hay varios míos pegados, el primero. '' si no hay. */
function manosMiPersonaje(t){
  if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION) || bnManejo(t.fichaId)) return '';
  for(const x of tokens.values()){
    if(!x || x.tipo !== 'pj' || !x.fichaId || String(x.fichaId).includes(SEP_INVOCACION) || x.fichaId === t.fichaId) continue;
    if(bnManejo(x.fichaId) && distanciaHex({col: x.col, fila: x.fila}, {col: t.col, fila: t.fila}) <= 1) return x.fichaId;
  }
  return '';
}
/* 🤝 Pasar cosas entre personajes y 📦 el baúl común (2026-10-05, P157): la regla y las ventanas en comun/intercambio.js; acá, cómo el mapa
   toca a un personaje (editarPersonajeMapa: el de la Botonera nueva o una sesión de un rato). */
const intercambioHostMapa = {
  maneja: id => bnManejo(id),
  leer: id => (bn && bn.fichaId === id && bn.S) ? bn.S : null,
  con: async (id, fn) => {
    const hubo = !!(await editarPersonajeMapa(id, S => fn(S)));
    if(hubo && bn && bn.fichaId === id){ bnTiendaDibujar(); if(bn.raiz.querySelector('#bn-equipo.open')) bnEquipoDibujar(); }   // el DDE de la tienda, la mochila
    return hubo;
  },
  enCombate: () => modoMapa === 'combate',
  tienda: () => (bn && bn.raiz && bn.raiz.querySelector('#bn-tienda').classList.contains('open') && bnTiendaSt.tienda) || null,
  toast: t => toast(t),
  propias: () => [...fichasPub.keys()].filter(id => bnManejo(id)),
  // En combate solo a un aliado al lado: los personajes con token a 1 casillero del suyo (en el mapa que se está mirando).
  adyacentes: id => {
    const pjs = [...tokens.values()].filter(t => t && t.tipo === 'pj' && t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION));
    const mio = pjs.find(t => t.fichaId === id);
    if(!mio) return [];
    return pjs.filter(t => t.fichaId !== id && distanciaHex({col: mio.col, fila: mio.fila}, {col: t.col, fila: t.fila}) <= 1).map(t => t.fichaId);
  },
};
/* 🪱 La cura que robó la Sanguijuela de un creep (2026-11-03): el aviso «Cura robada» con fichaId «creep:<id>» (EstadosAplicar.encolarCuraRobada) lo
   aplica el mapa del GM: hasta su máximo como cura, el resto como Vida extra; caído, se pierde. */
const curaRobadaCreepEnCurso = new Set();
function recibidosCreeps(){
  if(!soyGM) return;
  (recibidosPend.estados || []).filter(d => /^creep:/.test(String(d.data().fichaId || ''))).forEach(d => {
    if(curaRobadaCreepEnCurso.has(d.id)) return;
    curaRobadaCreepEnCurso.add(d.id);
    recibidosCola = recibidosCola.then(async () => {
      if(!await Recibidos.tomar(d, true)) return;
      const datos = d.data() || {}, id = String(datos.fichaId).slice(6);
      let sp = null; try{ sp = JSON.parse(datos.spec || 'null'); }catch(e){}
      if(!sp || sp.nombre !== 'Cura robada') return;
      const m = Math.max(0, Math.round(num(sp.vida)));
      let r = null, nombre = '', veTxt = '';
      try{
        await modificarCreep(id, sc => {
          nombre = sc.nombre || 'El creep';
          r = Combatiente.repartoCuraRobada(num(sc.hp), num(sc.hpMax), m);
          if(r.perdida) return;
          sc.hp = num(sc.hp) + r.cura;
          veTxt = '';
          if(r.extra > 0){
            const a = EstadosAplicar.aplicarACreep(sc, {nombre: 'Vida extra', escudoMagico: r.extra, fuente: 'Sanguijuela'});   // ❤ con el tope común (P354)
            if(a && a.tope && a.tope.recortado){ veTxt = Combatiente.vidaExtraTopeTxt(a.tope, {su: true}); r.extra = a.tope.suma; }
          }
        });
      }catch(err){ console.error('Cura robada:', err); mesaLinea(`🪱 La Sanguijuela robó ${m} de vida para un creep que ya no está: se pierde`, 'recordatorio'); return; }
      mesaLinea(r && r.perdida ? `🪱 ${nombre} está caído: la cura que robó su Sanguijuela (${m}) se pierde`
        : `🪱 ${nombre} se queda con la cura que robó su Sanguijuela: +${m}${veTxt ? ` (${r.cura} de vida; Vida extra ${veTxt})` : r && r.extra ? ` (${r.cura} de vida y ${r.extra} de Vida extra)` : ''}`, 'recordatorio');
    }).catch(err => console.error('Cura robada:', err)).then(() => curaRobadaCreepEnCurso.delete(d.id));
  });
}
/* ✚ Si el jugador del caído no está (dueño, 2026-12-22): el «Revivir» que nadie tomó en unos segundos lo aplica la pantalla del GM. La transacción de
   Recibidos.tomar hace que no se aplique dos veces si el jugador aparece justo. Solo ese aviso: lo demás que tenga pendiente lo espera a él. */
const REVIVIR_AUSENTE_MS = 6000;
const revivirVistos = new Set();
function recibidosRevivirAusentes(){
  if(!soyGM) return;
  (recibidosPend.estados || []).forEach(d => {
    const id = String(d.data().fichaId || '');
    if(!id || id.includes(SEP_INVOCACION) || revivirVistos.has(d.id) || bnManejo(id) || (Recibidos.spec(d) || {}).nombre !== 'Revivir') return;
    revivirVistos.add(d.id);
    setTimeout(() => {
      if(bnManejo(id) || !(recibidosPend.estados || []).some(x => x.id === d.id)) return;   // ya lo tomó su pantalla
      recibidosCola = recibidosCola.then(() => recibidosAplicar(id, d.id)).catch(err => console.error('No se pudo revivir a un personaje sin su jugador:', err));
    }, REVIVIR_AUSENTE_MS);
  });
}
function recibidosRevisar(){
  recibidosCreeps();
  recibidosRevivirAusentes();
  const ids = new Set([...recibidosPend.estados, ...recibidosPend.recompensas].map(d => String(d.data().fichaId || '').split(SEP_INVOCACION)[0]));
  ids.forEach(id => {
    if(!id || !bnManejo(id) || recibidosEnCurso.has(id)) return;
    recibidosEnCurso.add(id);
    recibidosCola = recibidosCola.then(() => recibidosAplicar(id))
      .catch(err => console.error('No se pudo aplicar lo recibido:', err))
      .then(() => recibidosEnCurso.delete(id));
  });
}
/* 🐞 (2026-11-20) Un aviso de estado se TOMA (queda marcado como aplicado, o borrado si lo toma el GM con 🎮) antes de aplicarlo, para que lo aplique
   una sola pantalla. Si después no queda aplicado y guardado, ya no se pierde en silencio:
   - lo frenó una inmunidad (Invulnerable / Titilando, Inmunidad a CC…): toast a quien lo recibe y una línea en la Mesa con el motivo (FichaAcciones);
   - falló al aplicarlo, o no se pudo guardar la ficha: vuelve a la cola (Recibidos.noAplicados) y se reintenta solo; a la tercera, se le pide al GM
     que lo aplique a mano. Con la Botonera abierta lo aplicado sigue en la memoria de esta pantalla y el guardado se reintenta solo (no se devuelve,
     para no aplicarlo dos veces): se avisa en la Mesa. */
// `solo` (opcional): el id del único aviso de estado que se aplica (el GM, por un jugador que no está).
async function recibidosAplicar(fichaId, solo){
  const de = col => Recibidos.deFicha(recibidosPend[col], fichaId).filter(d => !solo || (col === 'estados' && d.id === solo));
  if(!de('estados').length && !de('recompensas').length) return;
  const tomados = [], fallidos = [];
  let nombre = '', enBn = false;
  const uiCola = {toast: t => toast(t), mesa: t => mesaLinea(t, 'alerta-roja', nombre)};
  try{
    await editarPersonajeMapa(fichaId, async (S, o) => {
      nombre = ((S.meta && S.meta.nombre) || '').trim();
      enBn = !!(o && o.enBn);
      const aviso = t => toast(nombre && !String(t).includes(nombre) ? `${nombre} · ${t}` : t);
      // recordatorios: las líneas para la Mesa (la pieza a punto de romperse o rota, el anillo que absorbió la Armadura rota; 2026-10-12; y lo que
      // frenó una inmunidad, 2026-11-20).
      const ui = {presets: estadosPresetFicha(), cambio: () => {}, toast: aviso,
        recordatorios: lista => (lista || []).forEach(r => r && r.nombre && mesaLinea(`${r.nombre}${r.detalle ? ' — ' + r.detalle : ''}`, 'recordatorio', nombre))};
      const borrar = !!solo || controloFicha(fichaId);   // 🎮 el GM lo borra en vez de marcarlo
      let hubo = false;
      for(const d of de('recompensas')){
        if(!await Recibidos.tomar(d, borrar)) continue;
        const r = Recibidos.recompensa(S, d);
        // 🤝 Lo que el GM dio a mano (comun/dar-jugador.js, 2026-11-21): ya entró; el cartel al centro con «Aceptar» es el «enterado».
        if(r.regalo){
          DarJugador.cartel({nombre, de: r.regalo.de, lineas: r.regalo.lineas, pasada: r.regalo.pasada, rodillos: r.regalo.rodillos})   // (con algo al azar, primero gira el rodillo)
            .then(() => { if(r.regalo.pasada) mesaLinea(`⚠ ${nombre || 'Un personaje'} recibió ${r.partes.join(', ')} y su mochila quedó pasada (${r.regalo.pasada.usada} de ${r.regalo.pasada.cap} ranuras)`, 'recordatorio', nombre); });
          hubo = true;
          continue;
        }
        if(r.partes.length) aviso(`🎁 ${r.partes.join(' · ')}`);
        const vueltas = Recibidos.textoVueltas(r.vueltas);
        if(vueltas) aviso(vueltas);
        recompensaAnuncio(S, nombre, d.data() || {}, r, vueltas);
        hubo = true;
      }
      for(const d of de('estados')){
        if(!await Recibidos.tomar(d, borrar)) continue;
        tomados.push(d);
        try{ Recibidos.estado(S, d, ui); }
        catch(err){ console.error('No se pudo aplicar un estado recibido:', Recibidos.nombreDe(d), err); fallidos.push(d); }
        hubo = true;
      }
      return hubo;
    }, {exigirGuardado: true});
  }catch(err){
    console.error('Lo recibido se tomó y no quedó guardado:', err);
    if(!tomados.length) throw err;
    if(enBn){   // sigue en la memoria de esta pantalla y el guardado se reintenta solo: se avisa, no se devuelve (se aplicaría dos veces)
      mesaLinea(`⚠ ${nombre || 'Un personaje'}: le llegó ${tomados.map(d => Recibidos.nombreDe(d)).join(', ')} y su ficha todavía no se pudo guardar (se sigue intentando). Si no aparece en su token, aplicáselo a mano (🌀).`, 'alerta-roja', nombre);
      toast(`⚠ ${nombre || 'Tu personaje'}: no se pudo guardar lo que te llegó — se sigue intentando`);
      return;
    }
    await Recibidos.noAplicados(tomados, nombre, 'no se pudo guardar su ficha', uiCola);
    return;
  }
  tomados.filter(d => !fallidos.includes(d)).forEach(d => Recibidos.hecho(d));
  if(fallidos.length) await Recibidos.noAplicados(fallidos, nombre, 'falló al aplicarlo', uiCola);
}
// 🎁 Botín concluido (dueño, 2026-10-22): cuando el GM cierra el botín y reparte, al jugador le aparece el resumen de lo que recibió, con Aceptar
// (Experiencia, DDE, despojos y los ítems que reclamó, que ya están en su mochila). Lo mismo para cualquier otra recompensa que le llegue.
function recompensaAnuncio(S, nombre, d, r, vueltas){
  if(typeof AvisoCombate === 'undefined' || !AvisoCombate.mostrar) return;
  if(r && r.taberna) return;   // 🍺 lo de la taberna no es un botín (taberna/taberna.js)
  const n = v => Number(v) || 0;
  const items = r && r.items && r.items.length ? r.items : [];
  // Los ítems con el globo del glosario (comun/glosario.js, data-glo-txt): el resumen de cada uno al pasar el mouse, sin salir del cartel.
  const objetos = (Array.isArray(d.items) ? d.items : []).map(js => { try{ return JSON.parse(js); }catch(e){ return null; } }).filter(Boolean);
  const itemsHtml = items.map((nombre, i) => {
    const it = objetos[i] && objetos[i].nombre === nombre ? objetos[i] : objetos.find(x => x && x.nombre === nombre);
    const txt = it && typeof FichaBotin !== 'undefined' ? FichaBotin.textoItem(it).split(' · ').join('\n') : '';
    return txt ? `<span class="glo" tabindex="0" data-glo-txt="${esc(txt)}">${esc(nombre)}</span>` : esc(nombre);
  }).join(', ');
  const pasos = [{titulo: 'Experiencia', texto: `+${n(d.xp)} XP`}, {titulo: 'DDE', texto: `+${n(d.dde)}`}, {titulo: 'Despojos', texto: `+${n(d.despojos)}`},
    items.length ? {titulo: 'Ítems reclamados', html: itemsHtml + ' <span class="hint">(ya están en tu mochila; pasá el mouse por cada uno para ver qué es)</span>'} : {titulo: 'Ítems reclamados', texto: 'ninguno'}];
  if(vueltas) pasos.push({titulo: 'Trampas', texto: vueltas});
  if(r && r.subio) pasos.push({titulo: '⬆ Subiste de nivel', texto: `Ahora sos nivel ${n(S.meta && S.meta.nivel)}`});
  // 🌿 (dueño, 2026-11-20) Si este fin de combate pasó el mapa a narrativo (`narrativo` en la recompensa, comun/combate-fin.js), el cartel lo dice.
  // Solo si es de recién (10 minutos): una recompensa que se cobra otro día no habla del modo del mapa.
  const ms = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now();
  if(d.narrativo === true && Date.now() - ms < 600000) pasos.push({titulo: '🌿 Modo narrativo', texto: 'Terminó el combate: el mapa volvió a modo narrativo (moverse ya no gasta No2).'});
  AvisoCombate.mostrar({clave: 'recompensa:' + Date.now(), icono: '🎁', titulo: `Botín concluido · ${nombre || 'recibiste'}`, texto: 'Recibiste:', pasos,
    veredicto: {tono: 'bueno', grande: `+${n(d.xp)} XP · +${n(d.dde)} DDE`, chico: items.length ? `${items.length} ítem${items.length === 1 ? '' : 's'} a la mochila` : ''},
    botones: [{texto: '✔ Aceptar', alClic: () => AvisoCombate.cerrar()}]});
}
/* Cambiar a un personaje desde el mapa y guardarlo (2026-10-02, A2/A3): con la sesión de la Botonera nueva si ya está abierta en ese
   personaje; si no, con una sesión de un rato (mantSesionTemporal) que se cierra al terminar. cambiar(S, {enBn}) puede ser async y
   devuelve true si cambió algo (se guarda) o false (no se toca nada). Se escriben solo las partes que cambió (lo que difiera por
   haberlo armado distinto, no) y el resumen público. → lo que devolvió cambiar, o null si no se pudo leer al personaje.
   🐞 (2026-11-20, «después de revivir con el Pacto dejan de entrarle los debuffs»): dos cambios al mismo personaje al mismo tiempo en esta pantalla
   (un aviso de la cola que llega justo cuando otra cosa lo está guardando) se pisaban: con la Botonera, el segundo no se escribía nunca (quedaba
   solo en la memoria de esta pantalla, marcado como guardado); sin ella, cada uno leía su copia y el último en guardar borraba lo del otro. Ahora
   los dos trabajan sobre la MISMA copia (las sesiones de un rato se comparten mientras alguien las usa) y lo que cada uno cambió queda como deuda
   hasta que se escribe (FichaSesion.marcar / guardar).
   `o.exigirGuardado`: espera a que quede escrito y, si no se pudo, tira Error('NO_GUARDADO') (lo que no se puede perder: un aviso ya tomado). */
async function editarPersonajeMapa(fichaId, cambiar, o){
  await bnCargarPiezas();
  const enBn = () => !!(bn && bn.fichaId === fichaId && bn.S && bn.sesion && bn.sesion.cargada);
  const tmp = enBn() ? null : await mantSesionTemporal(fichaId);
  if(!enBn() && !tmp) return null;
  try{
    const usarBn = !tmp && enBn();
    const S = usarBn ? bn.S : tmp.S;
    const antes = FichaGuardado.partes(S);
    const hubo = await cambiar(S, {enBn: usarBn});
    if(!hubo) return hubo;
    if(!usarBn && typeof armaElementalRevisarPj === 'function') armaElementalRevisarPj(S);   // 🔥 (P374; con la Botonera lo hace bnRevisarVida)
    if(typeof resurreccionRevisarPj === 'function') resurreccionRevisarPj(fichaId, S);   // ☥ si en este cambio volvió de la muerte, lo cuenta (js/123)
    if(typeof caidaRevisarPj === 'function'){ Combatiente.caidasInvocaciones(S.invocaciones); caidaRevisarPj(fichaId, S); }   // ☠ si cayó (él o una invocación suya), lo cuenta (js/123)
    if(usarBn){
      const f = bn.sesion;
      bnUi(antes).cambio();
      if(o && o.exigirGuardado && !(await FichaSesion.asentar(f, bnOpcionesGuardado(f)))) throw new Error('NO_GUARDADO');
      return hubo;
    }
    const f = tmp.f;
    FichaSesion.marcar(f, antes, FichaGuardado.partes(tmp.S));
    f.soloLectura = false;
    const opts = opcionesGuardadoMapa(f, () => tmp.S, () => tmp.doc, () => tmp.vivo);
    const escrito = await FichaSesion.asentar(f, opts);
    if(!escrito){
      console.error('No se pudo guardar el personaje desde el mapa (quedó sin escribir):', fichaId, FichaSesion.debe(f));
      if(o && o.exigirGuardado) throw new Error('NO_GUARDADO');
    }
    return hubo;
  }finally{
    if(tmp) mantSesionSoltar(tmp);
  }
}
// Lee al personaje en vivo un rato (sin mostrarlo), como la Botonera nueva. → {f, S, doc, vivo} o null si no se pudo leer en 15 s.
// Mientras alguien la usa, otro pedido por el mismo personaje recibe LA MISMA (una sola copia en memoria: 2026-11-20); se corta cuando la sueltan todos.
const mantSesiones = new Map();   // fichaId → {st, usos, lista (promesa)}
async function mantSesionTemporal(fichaId){
  let e = mantSesiones.get(fichaId);
  if(!e){
    e = {usos: 0, st: null, lista: null};
    e.lista = mantSesionAbrir(fichaId).then(st => { e.st = st; if(!st && mantSesiones.get(fichaId) === e) mantSesiones.delete(fichaId); return st; });
    mantSesiones.set(fichaId, e);
  }
  e.usos++;
  const st = await e.lista;
  if(!st){ e.usos--; return null; }
  return st;
}
function mantSesionSoltar(st){
  const e = mantSesiones.get(st.f.id);
  if(!e || e.st !== st){ st.vivo = false; FichaSesion.cortar(st.f); return; }
  e.usos--;
  if(e.usos > 0) return;
  mantSesiones.delete(st.f.id);
  st.vivo = false; FichaSesion.cortar(st.f);
}
async function mantSesionAbrir(fichaId){
  const f = FichaSesion.nueva(fichaId, '', false, true);
  const st = {f, S: null, doc: null, vivo: true};
  FichaSesion.escuchar(f, {
    db: fbDb, ruta: fbRutaCampana(`fichas/${fichaId}`), vigente: () => st.vivo,
    alDoc: doc => { st.doc = doc.exists ? doc.data() : null; if(st.doc) f.duenoUid = st.doc.duenoUid; },
    alCargar: armado => {
      const S = FichaGuardado.normalizar(armado.datos, {mezclarCatalogo: bnMezclarCatalogo}).S;
      FichaGuardado.ponerImagenesInvocaciones(S, armado.imgInvocaciones);
      FichaGuardado.completar(S);
      st.S = S;
      f.cargada = true;
    },
    alControl: c => { f.control = c; },
    aplicarParte: (parte, datos) => FichaGuardado.aplicarParte(st.S, parte, datos, {mezclarCatalogo: bnMezclarCatalogo, imgInvocaciones: f.ultimo.imgInvocaciones || ''}),
    alCambiar: () => FichaGuardado.completar(st.S),
    alErrorPartes: err => console.error('El mapa no pudo leer el personaje', err),
  });
  for(let i = 0; i < 150 && !st.S; i++) await new Promise(r => setTimeout(r, 100));
  if(!st.S){ st.vivo = false; FichaSesion.cortar(f); return null; }
  return st;
}
/* Lo que quedó sin escribir en la sesión de la Botonera nueva (falló la red, o la escritura anterior falló): se reintenta solo cada 4 s. La ficha
   lo hace cada segundo; el mapa guardaba solo después de cada cambio, así que un guardado fallido no se reintentaba nunca (2026-11-20). */
setInterval(() => {
  try{
    const f = typeof bn !== 'undefined' && bn && bn.sesion;
    if(!f || !f.cargada || f.soloLectura || f.escribiendo || !bn.S || !FichaSesion.debe(f).length) return;
    if(!bnPuedeGuardar()) return;
    FichaSesion.guardar(f, true, bnOpcionesGuardado(f)).catch(err => console.error('No se pudo guardar el personaje:', err));
  }catch(err){ console.error('El reintento del guardado:', err); }
}, 4000);
// Para el duelo: abre la sesión de ese personaje si hace falta y devuelve los ganchos (o null: va por el marco). No cambia de personaje
// si la Botonera nueva está a la vista con otro (no se le cambia lo que está mirando).
async function bnPrepararParaDuelo(fichaId, armar){
  if(!bnActiva() || !bnManejo(fichaId)) return null;
  if(bn && bn.host && !bn.host.hidden && bn.fichaId !== fichaId) return null;
  await bnCargarPiezas();
  bnAbrirSesion(fichaId);
  if(!(await bnSesionLista(fichaId))) return null;
  return armar();
}
/* ---------- 🛡 Equipo y mochila, hecho por el mapa (2026-10-02, hoja de ruta A4) ----------
   El 🛡 del token y el 🎒 de la ficha lite abrían la ventana de la ficha escondida en el marco. Ahora la muestra el mapa, adentro
   del recuadro de la Botonera nueva, con comun/ficha-equipo.js (la misma regla y la misma ventana que la ficha): equipar / sacar
   (en combate cuesta No2), «el slot está lleno: Reemplazar o Comparar», Ver y Editar (Editar va al editor de la ficha, A6). */
async function abrirEquipoMapa(fichaId){
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir Equipo y mochila'); return; }
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloEquipo = !yaVisible;   // si se abrió para esto, al cerrar el Equipo se cierra todo
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); return; }
  bnEquipoDibujar();
  bn.raiz.querySelector('#bn-equipo').classList.add('open');
}
function bnEquipoDibujar(){
  if(!bn || !bn.S) return;
  bn.raiz.querySelector('#bn-equipo-cuerpo').innerHTML = FichaEquipo.html(bn.S, {lupa: true, enCombate: modoMapa === 'combate', fichaId: bn.fichaId, oleo: !!bn.oleo});   // 🧴 bn.oleo: abierta para el Óleo reparador (2026-12-17)
  if(bnComparando) bnCompararDibujar();
}
function bnEquipoCerrar(){
  if(!bn) return;
  bn.oleo = false;
  ['#bn-equipo', '#bn-slot-lleno', '#bn-comparar'].forEach(s => bn.raiz.querySelector(s).classList.remove('open'));
  bnComparando = null;
  // La mochila se abrió desde el botín (2026-10-22, dueño): al cerrarla se vuelve al botín; el mapa, recién al cerrar el botín.
  const v = bn.volverABotin;
  if(v){ bn.volverABotin = null; bn.soloEquipo = false; const id = bn.fichaId; abrirBotinMapa(id).then(() => { if(bn && v.solo) bn.soloBotin = true; }); return; }
  if(bn.soloEquipo){ bn.soloEquipo = false; cerrarBotoneraNueva(); }
}
// El ui de comun/ficha-equipo.js: cada acción guarda lo que cambió (bnUi) y redibuja la ventana.
function bnEquipoUi(){
  const antes = FichaGuardado.partes(bn.S), r = bn.raiz;
  return {
    toast: t => toast(t),
    avisarSinNitros: (costo, accion, continuar) => bnSinNitros(costo, accion, continuar),
    modoCombate: () => modoMapa === 'combate',
    slotLleno: it => {
      const cuerpo = FichaEquipo.slotLlenoHtml(bn.S, it);
      if(!cuerpo) return false;
      r.querySelector('#bn-slot-lleno-cuerpo').innerHTML = cuerpo;
      r.querySelector('#bn-slot-lleno').classList.add('open');
      return true;
    },
    cambio: (partes, o) => {
      if(o && o.reemplazo){ r.querySelector('#bn-slot-lleno').classList.remove('open'); r.querySelector('#bn-comparar').classList.remove('open'); bnComparando = null; }
      bnUi(antes).cambio();
      bnEquipoDibujar();
    },
  };
}
let bnComparando = null;   // {item, equipadoId}: un ítem de la mochila o del botín contra uno equipado
function bnCompararDibujar(){
  const c = bnComparando, it = c && ((bn.S.inventario || []).find(x => x.id === c.item.id) || c.item);
  const res = it && FichaEquipo.compararHtml(bn.S, it, c.equipadoId);
  if(!res){ bn.raiz.querySelector('#bn-comparar').classList.remove('open'); bnComparando = null; return; }
  c.equipadoId = res.equipadoId;
  bn.raiz.querySelector('#bn-comparar-cuerpo').innerHTML = res.html;
}
// Los clics de la ventana de Equipo (y de sus carteles). true si era de acá.
function bnEquipoClic(b){
  const r = bn.raiz;
  const enEquipo = !!b.closest('#bn-equipo, #bn-slot-lleno, #bn-comparar, #bn-botin');   // (la tienda: bnTiendaClic)
  if(enEquipo && Intercambio.clic(b, bn.fichaId)) return true;   // 🤝 Dar (comun/intercambio.js)
  if(b.dataset.bnEq){
    if(b.dataset.bnEq === 'cerrar') bnEquipoCerrar();
    else if(b.dataset.bnEq === 'botin-no') bnBotinPedirCerrar();
    else if(b.dataset.bnEq === 'botin-min') bnBotinMinimizar();
    else if(b.dataset.bnEq === 'slot-no') r.querySelector('#bn-slot-lleno').classList.remove('open');
    else if(b.dataset.bnEq === 'comparar-no'){ r.querySelector('#bn-comparar').classList.remove('open'); bnComparando = null; }
    return true;
  }
  if(!enEquipo || !bn.S) return false;
  const soloLeer = () => { if(bnPuedeGuardar()) return false; toast('Ese personaje no lo manejás vos: solo se puede mirar'); return true; };
  if(b.dataset.toggle){ if(!soloLeer()) FichaEquipo.equipar(bn.S, b.dataset.toggle, bnEquipoUi()); return true; }
  if(b.dataset.amano){ if(!soloLeer()) FichaEquipo.alternarAMano(bn.S, b.dataset.amano, bnEquipoUi()); return true; }   // vaina o correa (2026-10-05)
  if(b.dataset.oleoSalir && enEquipo){ bn.oleo = false; bnEquipoDibujar(); return true; }   // 🧴 (2026-12-17)
  if(b.dataset.repoleo && enEquipo) bn.oleo = false;
  if((b.dataset.reptal || b.dataset.repoleo) && enEquipo){ if(!soloLeer()) FichaEquipo.repararClic(bn.S, b, bnEquipoUi()); return true; }   // 🔧 el talento de reparar y el óleo (2026-10-12)
  if(b.dataset.alcarcaj){ if(!soloLeer()) FichaEquipo.alCarcaj(bn.S, b.dataset.alcarcaj, bnEquipoUi()); return true; }   // 🏹 las flechas especiales (2026-10-09)
  if(b.dataset.delcarcaj){ if(!soloLeer()) FichaEquipo.delCarcaj(bn.S, b.dataset.delcarcaj, bnEquipoUi()); return true; }
  if(b.dataset.reemplazar){ if(!soloLeer()){ const [eqId, nuevoId] = b.dataset.reemplazar.split(':'); FichaEquipo.reemplazar(bn.S, eqId, nuevoId, bnEquipoUi()); } return true; }
  if(b.dataset.slotComparar){
    r.querySelector('#bn-slot-lleno').classList.remove('open');
    const it = (bn.S.inventario || []).find(x => x.id === b.dataset.slotComparar);
    if(!it) return true;
    bnComparando = {item: it, equipadoId: ''};
    bnCompararDibujar();
    if(bnComparando) r.querySelector('#bn-comparar').classList.add('open');
    return true;
  }
  // El botín (A5; reclamar y disputar, 2026-10-08): reclamar, disputar, soltar, volver al juego, comparar, ver, ir a la mochila.
  const botinUi = {toast: t => toast(t), puede: () => bnPuedeGuardar(), fichaId: bn.fichaId};
  if(b.dataset.botinTomar){ const ids = FichaBotin.idsDeBoton(b, b.closest('#bn-botin') || r); FichaBotin.tomarVarios(bn.S, ids.map(id => bnBotinLoot.find(x => x.docId === id)), botinUi); return true; }   // uno, o N de una pila (2026-10-22)
  if(b.dataset.botinDisputar){ FichaBotin.disputar(bn.S, bnBotinLoot.find(x => x.docId === b.dataset.botinDisputar), botinUi); return true; }
  if(b.dataset.botinSoltar){ FichaBotin.soltar(bn.S, bnBotinLoot.find(x => x.docId === b.dataset.botinSoltar), botinUi); return true; }
  if(b.dataset.botinPpt){ PPT.mostrar(b.dataset.botinPpt); return true; }
  if(b.dataset.botinComparar){
    const entrada = bnBotinLoot.find(x => x.item.id === b.dataset.botinComparar);
    if(!entrada) return true;
    bnComparando = {item: entrada.item, equipadoId: ''};
    bnCompararDibujar();
    if(bnComparando) r.querySelector('#bn-comparar').classList.add('open');
    return true;
  }
  if(b.id === 'botin-loot-mochila'){ const solo = !!bn.soloBotin; bnBotinCerrar(true); bn.volverABotin = {solo}; abrirEquipoMapa(bn.fichaId); return true; }   // al cerrar la mochila se vuelve al botín (dueño, 2026-10-22)
  if(b.dataset.view && b.closest('#bn-botin')){
    const entrada = bnBotinLoot.find(x => x.item.id === b.dataset.view.split(':')[1]);
    if(entrada) bnVerItemSuelto(entrada.item);
    return true;
  }
  if(b.dataset.compararElegir){ if(bnComparando){ bnComparando.equipadoId = b.dataset.compararElegir; bnCompararDibujar(); } return true; }
  if(b.dataset.edit){
    const [key, id] = b.dataset.edit.split(':');
    bnEditar(key, id);   // el editor común (A6b)
    return true;
  }
  return false;   // data-view (Ver) lo atiende el resto del recuadro
}
/* ---------- ⚔ El botín del combate, hecho por el mapa (2026-10-02, hoja de ruta A5) ----------
   La ventana «Batalla terminada» (lo que recibe cada jugador y los despojos para «Sumar a la mochila») la abría la ficha escondida.
   Ahora la muestra el mapa adentro del recuadro de la Botonera nueva, con comun/ficha-botin.js (lo mismo que la ficha). El combate
   lo escucha js/12 (combateMapa); el botín (`botin`) se escucha desde la primera vez que se abre. */
let bnBotinLoot = [], bnBotinEscucha = null;
function bnBotinEscuchar(){
  if(bnBotinEscucha || !fbDb) return;
  bnBotinEscucha = fbDb.collection(fbRutaCampana('botin')).onSnapshot(snap => { bnBotinLoot = FichaBotin.loot(snap); bnBotinDibujar(); },
    err => console.error('Error escuchando el botín:', err));
}
async function abrirBotinMapa(fichaId){
  if(!combatePublicado() && !(combateMapa && (combateMapa.jugadores || []).length)){ toast('No hay botín publicado'); return; }
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir el botín'); return; }
  bnBotinEscuchar();
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloBotin = !yaVisible;
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); return; }
  bn.raiz.querySelector('#bn-botin').classList.add('open');
  FichaBotin.restaurado();   // (si estaba minimizado: se va la pastilla)
  bnBotinDibujar();
}
function bnBotinDibujar(){
  if(!bn || !bn.S || !bn.raiz.querySelector('#bn-botin').classList.contains('open')) return;
  bn.raiz.querySelector('#bn-botin-cuerpo').innerHTML = FichaBotin.html(bn.S, {combate: combateMapa, loot: bnBotinLoot, puede: bnPuedeGuardar(), fichaId: bn.fichaId});
}
// seguir: no cerrar la Botonera aunque se haya abierto para esto (se pasa a otra ventana del recuadro, la mochila).
function bnBotinCerrar(seguir){
  if(!bn) return;
  bn.raiz.querySelector('#bn-botin').classList.remove('open');
  if(bn.soloBotin){ bn.soloBotin = false; if(seguir) bn.host.hidden = true; else cerrarBotoneraNueva(); }
}
/* 🎁 Minimizar y el cartel al cerrar (2026-11-20, dueño: «tengo miedo de cerrar el botín y después no poder volver a abrirlo… se tiene que poder
   minimizar y, si un jugador aprieta cerrar, le tiene que aparecer una notificación»): lo común en comun/ficha-botin.js. Cerrar, la ✕, Esc o un clic
   afuera pasan por el cartel la primera vez en cada combate; «— Minimizar» deja la pastilla «🎁 Botín abierto · tocá para volver». */
function bnBotinMinimizar(){
  bnBotinCerrar();
  FichaBotin.minimizar(combateMapa, () => abrirBatallaDeJugador());
}
function bnBotinPedirCerrar(){
  FichaBotin.pedirCerrar({combate: combateMapa, cerrar: () => bnBotinCerrar(), minimizar: bnBotinMinimizar});
}
// Al entrar o recargar: si el botín sigue publicado y esta pantalla lo había minimizado, la pastilla vuelve (js/12 la llama con cada cambio del combate).
async function bnBotinPastillaAlDia(){
  if(soyGM) return;
  if(!combatePublicado()){ if(typeof FichaBotin !== 'undefined') FichaBotin.pastilla(false); return; }
  try{ await bnCargarPiezas(); }catch(err){ return; }
  if(FichaBotin.minimizado(combateMapa) && !(bn && bn.raiz && bn.raiz.querySelector('#bn-botin.open'))) FichaBotin.pastilla(true, () => abrirBatallaDeJugador());
}
// El GM cerró el botín (js/12, escucharBotinParaJugador): la ventana se cierra.
function bnBotinCombateCerrado(){
  if(!bn || !bn.raiz.querySelector('#bn-botin').classList.contains('open')) return false;
  bnBotinCerrar();
  return true;
}
// El «Ver» de un ítem que no es del personaje (uno del botín): la misma tarjeta, sin Editar ni Eliminar.
function bnVerItemSuelto(it){
  const v = FichaLupa.ver(bn.S, 'catalogo', it), r = bn.raiz;
  bnViendo = null;
  r.querySelector('#bn-ver-titulo').textContent = v.titulo;
  r.querySelector('#bn-ver-cuerpo').innerHTML = v.html;
  r.querySelector('[data-bn-ver="editar"]').style.display = 'none';
  r.querySelector('[data-bn-ver="borrar"]').style.display = 'none';
  r.querySelector('#bn-ver').classList.add('open');
}
/* ---------- 🪙 La Moneda Re-Roll, hecha por el mapa (2026-10-02, hoja de ruta A6a) ----------
   El 🪙 fijo del mapa abría la ventana de la ficha escondida. Ahora la muestra el mapa adentro del recuadro de la Botonera nueva, con
   comun/ficha-duelo.js (rerollHtml, usarReroll: lo mismo que la ficha) y "mis últimas tiradas" de la Mesa (comun/tiradas-propias.js,
   escuchadas mientras la ventana está abierta). */
let bnRerollLista = [], bnRerollEscucha = null;
async function abrirRerollMapa(fichaId){
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir la Moneda Re-Roll'); return; }
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloReroll = !yaVisible;
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); return; }
  if(bnRerollEscucha) bnRerollEscucha();
  bnRerollLista = [];
  bnRerollEscucha = TiradasPropias.escuchar(fbDb, fbRutaCampana('tiradas'), fichaId, ((bn.S.meta && bn.S.meta.nombre) || '').trim(), lista => { bnRerollLista = lista; bnRerollDibujar(); });
  bn.raiz.querySelector('#bn-reroll').classList.add('open');
  bnRerollDibujar();
}
function bnRerollDibujar(){
  if(!bn || !bn.S || !bn.raiz.querySelector('#bn-reroll').classList.contains('open')) return;
  const r = FichaDuelo.rerollHtml(bn.S, bnRerollLista);
  bn.raiz.querySelector('#bn-reroll-aviso').innerHTML = r.aviso;
  bn.raiz.querySelector('#bn-reroll-lista').innerHTML = r.filas;
}
/* ---------- ✎ El editor de la ficha, hecho por el mapa (2026-10-02, hoja de ruta A6b, docs/plan-a6b-editor.md) ----------
   El Editar del Ver y del Equipo abrían el editor de la ficha escondida ('editar-en-ficha'). Ahora es el editor común
   (comun/ficha-editor.js: el mismo formulario, el paso a paso de las habilidades, el asistente de ítems, la trampa y la Ejecución ✨),
   adentro del recuadro de la Botonera nueva (#bn-editor). Guardar pasa por bnUi (las partes que cambiaron y el resumen). Los estados de
   la lista (para "estado al usar" y para la Ejecución) se eligen con el selector común (comun/selector-estados.js). */
const ED_PIEZAS = ['../comun/ficha-editor.js?v=job1223', '../comun/asistente-item.js?v=apurar1211', '../comun/asistente-duelo-hab.js?v=20261127unico2'];
let bnTipoItemResolver = null;
// op.comoGM: el GM sin el control (el ⚙ de un estado del HUD, como hacía la ficha con "Editar como GM"). → true si se abrió.
async function bnEditar(key, id, op = {}){
  if(!bn || !bn.S) return false;
  const comoGM = !bnPuedeGuardar() && soyGM && !!op.comoGM;
  if(!bnPuedeGuardar() && !comoGM){ toast('Ese personaje no lo manejás vos: solo se puede mirar'); return false; }
  try{ await bnCargarPiezas(); await cargarPiezas(SE_PIEZAS); await cargarPiezas(ED_PIEZAS); }
  catch(err){ console.error(err); toast('No se pudo abrir el editor'); return; }
  if(!bn.editor) bn.editor = bnCrearEditor();
  bn.editorComoGM = comoGM;
  bn.editorAntes = FichaGuardado.partes(bn.S);
  bn.editor.abrir(key, id);
  return true;
}
// El ⚙ de un estado del HUD (A6b-b5): su editor, el común, en el mapa. Si la Botonera nueva no estaba a la vista, se abre solo para esto.
async function abrirEditarEstadoMapa(fichaId, nombre){
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir el editor'); return; }
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloEditor = !yaVisible;
  const cerrarSiSolo = () => { if(bn.soloEditor){ bn.soloEditor = false; cerrarBotoneraNueva(); } };
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); cerrarSiSolo(); return; }
  const ef = (bn.S.efectos || []).find(x => x && x.activo !== false && x.nombre === nombre);
  if(!ef){ toast('No encontré ese estado en la ficha'); cerrarSiSolo(); return; }
  if(!(await bnEditar('efectos', ef.id, {comoGM: true}))) cerrarSiSolo();
}
// Elegir un estado de la lista (el selector común, con los "Mis presets" del personaje). → {preset, guardar} o null.
async function bnElegirEstadoLista(){
  const r = await SelectorEstados.abrir({
    titulo: 'Estado alterado', para: (bn.S.meta && bn.S.meta.nombre) || '',
    presets: estadosPresetFicha(), propios: bn.S.efectosPersonalizados || [],
    cfgPreguntas: {hp: 'hpturno', statLabel: id => FichaCalculo.STAT_LABEL[id] || id},
    stats: seStatsFicha(),
    armarDeAsistente: res => ({nombre: res.nombre, polaridad: res.polaridad, turnos: res.turnos, permanente: res.permanente, stacks: 1, hpturno: res.hp, stacksturno: 0,
      escudoMagico: res.escudo, mods: res.mods, detalle: res.detalle, popup: false, ...res.flags, ...(res.forzarNitros !== undefined ? {forzarNitros: res.forzarNitros} : {})}),
  });
  if(r && r.guardar){
    bn.S.efectosPersonalizados = bn.S.efectosPersonalizados || [];
    const i = bn.S.efectosPersonalizados.findIndex(p => p.nombre === r.preset.nombre);
    if(i >= 0) bn.S.efectosPersonalizados[i] = r.preset; else bn.S.efectosPersonalizados.push(r.preset);
  }
  return r;
}
function bnCrearEditor(){
  // Las ventanas paso a paso del editor se abren adentro del recuadro aislado de la Botonera nueva.
  return FichaEditor.crear(bn.raiz, {
    S: () => bn.S,
    toast: m => toast(m),
    confirmar: (t, o) => Confirmar.preguntar(t, o),
    // Se guardó o se borró algo: se guarda (solo lo que cambió) y se redibuja lo que esté abierto.
    alCambiar: () => {
      bnUi(bn.editorAntes || FichaGuardado.partes(bn.S), bn.editorComoGM).cambio();
      bn.editorAntes = FichaGuardado.partes(bn.S);
      if(bn.raiz.querySelector('#bn-equipo').classList.contains('open')) bnEquipoDibujar();
    },
    elegirTipoItem: actual => new Promise(resolve => {
      bnTipoItemResolver = resolve;
      bn.raiz.querySelector('#bn-tipoitem-cuerpo').innerHTML = FichaEditor.tipoItemHtml(actual);
      bn.raiz.querySelector('#bn-tipoitem').classList.add('open');
    }),
    elegirEstadoItem: async () => {
      const r = await bnElegirEstadoLista();
      if(!r) return null;
      return {nombre: r.preset.nombre, armado: r.preset, estandar: estadosPresetFicha().some(p => p.nombre === r.preset.nombre), detalle: r.preset.detalle};
    },
    // Para la Ejecución ✨ (comun/asistente-duelo-hab.js): lo mismo que el elegirEstadoDuelo de la ficha.
    elegirEstadoDuelo: async () => {
      const r = await bnElegirEstadoLista();
      if(!r) return null;
      const p = r.preset;
      return {modo: 'preset', nombre: p.nombre, turnos: p.turnos, permanente: !!p.permanente, hp: num(p.hpturno), mods: p.mods, stacks: p.stacks, escudoMagico: num(p.escudoMagico), polaridad: p.polaridad, detalle: p.detalle};
    },
    alSubirCatalogo: () => ItemsSubidos.cargar().then(l => { bnItemsSubidos = l || []; }),
    // Abierto solo para editar (el ⚙ de un estado): al cerrarse, se cierra también la Botonera (la sesión sigue: lo guardado se sube igual).
    alCerrar: () => { if(bn.soloEditor){ bn.soloEditor = false; setTimeout(() => cerrarBotoneraNueva(), 0); } },
  });
}
function bnTipoItemCerrar(valor){
  if(bn) bn.raiz.querySelector('#bn-tipoitem').classList.remove('open');
  const res = bnTipoItemResolver;
  bnTipoItemResolver = null;
  if(res) res(valor);
}
/* ---------- ✚ Revivir, hecho por el mapa (2026-10-02, hoja de ruta A6b) ----------
   El ✚ Revivir de la pantalla de muerte del mapa abría el diálogo de la ficha escondida ('abrir-revivir'). Ahora lo muestra el mapa adentro
   del recuadro de la Botonera nueva, con la misma cuenta (FichaAcciones.hpRevivir / revivir). */
let bnRevivirModo = 'pct';
async function abrirRevivirMapa(fichaId){
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir Revivir'); return; }
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloRevivir = !yaVisible;
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); return; }
  bnRevivirModo = 'pct';
  bn.raiz.querySelector('#bn-rv-pct').value = 50;
  bn.raiz.querySelector('#bn-revivir').classList.add('open');
  bnRevivirDibujar();
}
function bnRevivirCuenta(){ const r = bn.raiz; return FichaAcciones.hpRevivir(bn.S, bnRevivirModo, r.querySelector('#bn-rv-pct').value, r.querySelector('#bn-rv-valor').value); }
function bnRevivirDibujar(){
  if(!bn || !bn.S || !bn.raiz.querySelector('#bn-revivir').classList.contains('open')) return;
  const r = bn.raiz;
  r.querySelector('[data-bn-rv="pct"]').classList.toggle('primary', bnRevivirModo === 'pct');
  r.querySelector('[data-bn-rv="valor"]').classList.toggle('primary', bnRevivirModo === 'valor');
  r.querySelector('#bn-rv-campo-pct').style.display = bnRevivirModo === 'pct' ? '' : 'none';
  r.querySelector('#bn-rv-campo-valor').style.display = bnRevivirModo === 'valor' ? '' : 'none';
  const {hpmax, val} = bnRevivirCuenta();
  r.querySelector('#bn-rv-preview').textContent = `Revive con ${fmt(val)} / ${fmt(hpmax)} HP`;
}
function bnRevivirCerrar(){
  if(!bn) return;
  bn.raiz.querySelector('#bn-revivir').classList.remove('open');
  if(bn.soloRevivir){ bn.soloRevivir = false; cerrarBotoneraNueva(); }
}
function bnRerollCerrar(){
  if(!bn) return;
  bn.raiz.querySelector('#bn-reroll').classList.remove('open');
  if(bnRerollEscucha){ bnRerollEscucha(); bnRerollEscucha = null; }
  if(bn.soloReroll){ bn.soloReroll = false; cerrarBotoneraNueva(); }
}
/* ---------- 📊 Stats, hecho por el mapa (2026-10-02, hoja de ruta A6a) ----------
   El 📊 de la ficha lite abría la ventana de Stats de la ficha escondida. Ahora la muestra el mapa adentro del recuadro de la Botonera
   nueva, con comun/ficha-stats.js (lo mismo que la ficha): los cinco atributos con sus derivados, el desglose de cada stat, las
   fórmulas, el 🎲 de cada uno y cambiar el valor de un atributo (la vida y los No2 siguen a su máximo). */
let bnStatsAbierto = null;
async function abrirStatsMapa(fichaId){
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir Stats'); return; }
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloStats = !yaVisible;
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); return; }
  bnStatsAbierto = null;
  bn.raiz.querySelector('#bn-stats').classList.add('open');
  bnStatsDibujar();
}
function bnStatsDibujar(){
  if(!bn || !bn.S || !bn.raiz.querySelector('#bn-stats').classList.contains('open')) return;
  bn.raiz.querySelector('#bn-stats-puntos').innerHTML = FichaStats.puntosHtml(bn.S);
  bn.raiz.querySelector('#bn-stats-attrs').innerHTML = FichaStats.atributosHtml(bn.S, bnStatsAbierto);
}
function bnStatsCerrar(){
  if(!bn) return;
  bn.raiz.querySelector('#bn-stats').classList.remove('open');
  if(bn.soloStats){ bn.soloStats = false; cerrarBotoneraNueva(); }
}
/* ---------- 🏪 La tienda, hecha por el mapa (2026-10-02, hoja de ruta A5) ----------
   El 🏪 del borde y la ficha lite abrían la tienda de la ficha escondida en el marco. Ahora la muestra el mapa adentro del recuadro de
   la Botonera nueva, con comun/ficha-tienda.js (la misma regla y la misma ventana que la ficha): el catálogo del vendedor con sus
   filtros y orden, el carrito y Comprar, Vender, Reparación (si es herrero), el ítem al azar, Ver y Comparar. Mientras está abierta,
   los cambios del GM (otra tienda, cerrarla) llegan solos. */
const bnTiendaSt = {tienda: null, carrito: [], venderSel: {}, verCompleto: false, seccion: ''};   // como FichaTienda.nueva()
// El filtro (comun/filtro-catalogo.js, 2026-10-08): búsqueda, chips con cuántos quedan, «🟢 Lugar libre», orden y «Más filtros». Se arma la primera vez.
let bnTiendaFiltro = null, bnTiendaFiltroCont = null;
Object.defineProperty(bnTiendaSt, 'filtro', {get(){ return bnTiendaFiltro ? bnTiendaFiltro.f : FiltroCatalogo.vacio(); }});
function bnFiltroTienda(){
  const cont = bn && bn.raiz.querySelector('#bn-tienda-filtros');
  if(!cont) return null;
  if(!bnTiendaFiltro || bnTiendaFiltroCont !== cont) bnTiendaFiltroCont = cont, bnTiendaFiltro = FiltroCatalogo.crear(cont, {
    base: () => bn && bn.S ? FichaTienda.base(bn.S, bnTiendaSt) : [], precio: it => FichaTienda.precioDeCompra(bnTiendaSt, it),
    libre: it => bn && bn.S ? FichaTienda.libre(bn.S, it) : null, calidad: FichaEquipo.veCalidad(), clave: 'tienda', alCambiar: () => bnTiendaDibujar()});   // los jugadores no ven la calidad; el GM sí
  return bnTiendaFiltro;
}
let bnTiendaEscucha = null;
async function abrirTiendaMapa(fichaId){
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); toast('No se pudo abrir la tienda'); return; }
  let tienda = null;
  try{ await FichaTienda.leerStock(); tienda = FichaTienda.desdeDoc(await fbDb.doc(fbRutaCampana('tienda/publicada')).get()); }   // con lo que queda en stock (2026-10-07)
  catch(err){ console.error('No se pudo mirar la tienda:', err); toast('No se pudo abrir la tienda'); return; }
  if(!tienda){ toast('El GM todavía no publicó ninguna tienda'); return; }   // cerrada se abre igual, solo para mirar (dueño, 2026-10-22)
  const yaVisible = bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId && !bn.invId;
  if(!yaVisible) await abrirBotoneraNueva(fichaId, '');
  if(!bn) return;
  bn.soloTienda = !yaVisible;
  if(!(await bnSesionLista(fichaId))){ toast('No se pudo leer el personaje'); return; }
  Object.assign(bnTiendaSt, {tienda, carrito: [], venderSel: {}, verCompleto: false, seccion: ''});
  bn.raiz.querySelector('#bn-tienda').classList.add('open');
  const fc0 = bnFiltroTienda(); if(fc0) fc0.limpiar();
  bnTiendaDibujar();
  toast(tienda.abierta ? `${tienda.nombre || 'Tienda'} · ${fmt(tienda.items.length)} ítems` : FichaTienda.CERRADA_MSG);
  bnTiendaEscuchar();
}
let bnTiendaStockEscucha = null;
function bnTiendaEscuchar(){
  if(bnTiendaEscucha) return;
  // Piezas únicas (2026-10-07): cuando alguien compra, lo comprado sale y llega su reposición.
  if(!bnTiendaStockEscucha) bnTiendaStockEscucha = FichaTienda.escucharStock(() => {
    if(!bnTiendaSt.tienda) return;
    FichaTienda.conStock(bnTiendaSt.tienda);
    bnTiendaSt.carrito = bnTiendaSt.carrito.filter(e => bnTiendaSt.tienda.items.includes(e.catId));
    bnTiendaDibujar();
  });
  let primera = true;
  bnTiendaEscucha = fbDb.doc(fbRutaCampana('tienda/publicada')).onSnapshot(snap => {
    if(primera){ primera = false; return; }   // es la misma que se acaba de abrir
    if(!bnTiendaSt.tienda){ bnTiendaDejar(); return; }
    const nueva = FichaTienda.desdeDoc(snap);
    if(!nueva){ bnTiendaCerrar(); toast('El GM sacó la tienda'); return; }
    // Cerrada no se va (dueño, 2026-10-22): queda para mirar, sin carrito; cuando el GM la abre, se avisa.
    const estaba = !!bnTiendaSt.tienda.abierta;
    bnTiendaSt.tienda = nueva;
    const antes = bnTiendaSt.carrito.length;
    bnTiendaSt.carrito = nueva.abierta ? bnTiendaSt.carrito.filter(e => nueva.items.includes(e.catId)) : [];   // lo que ya no se vende sale del carrito
    ['#bn-vender', '#bn-reparar', '#bn-aleatorio'].forEach(s => { if(!nueva.abierta) bn.raiz.querySelector(s).classList.remove('open'); });
    bnTiendaDibujar();
    const quitados = antes - bnTiendaSt.carrito.length;
    if(estaba && !nueva.abierta) toast('🔒 El GM cerró la tienda: podés seguir mirando, pero no comprar ni vender' + (quitados ? ` · el carrito se vació` : ''));
    else if(!estaba && nueva.abierta) toast('🏪 El GM abrió la tienda: ya se puede comprar y vender');
    else toast('El GM cambió la tienda' + (quitados ? ` · ${fmt(quitados)} ítem(s) salieron del carrito` : ''));
  }, err => console.error('No se pudo escuchar la tienda:', err));
}
function bnTiendaDejar(){
  if(bnTiendaEscucha){ bnTiendaEscucha(); bnTiendaEscucha = null; }
  if(bnTiendaStockEscucha){ bnTiendaStockEscucha(); bnTiendaStockEscucha = null; }
}
function bnTiendaDibujar(){
  if(!bn || !bn.S || !bn.raiz.querySelector('#bn-tienda').classList.contains('open')) return;
  const r = bn.raiz, st = bnTiendaSt, t = st.tienda;
  r.querySelector('#bn-tienda-titulo').textContent = `🏪 ${(t && t.nombre) || 'Tienda'}`;   // (2026-10-08: el título, más claro)
  const cerrada = FichaTienda.cerrada(st);   // 🔒 cerrada: se mira, sin Vender, Reparación, carrito ni Comprar (dueño, 2026-10-22)
  const badge = r.querySelector('#bn-tienda-badge');
  FichaTienda.fijarRegateo(bn.S, st);   // 🪙 el Anillo del regateo, antes del cartel
  badge.textContent = FichaTienda.badge(st);
  badge.style.cssText = cerrada ? 'color:#F0B860;border-color:#F0B860;font-weight:700' : '';
  r.querySelector('[data-bn-ti="vender"]').style.display = cerrada ? 'none' : '';
  r.querySelector('[data-bn-ti="aleatorio"]').style.display = cerrada ? 'none' : '';
  r.querySelector('#bn-tienda-reparar').style.display = t && t.herrero && !cerrada ? '' : 'none';   // solo las tiendas con herrero reparan
  r.querySelector('#bn-tienda-secciones').innerHTML = FichaTienda.seccionesHtml(bn.S, st);   // las pestañas (antes que el filtro: deciden qué hay)
  const fc = bnFiltroTienda();
  if(fc) fc.actualizar();   // lo que vende pudo cambiar (el GM cambió la tienda, se compró una pieza única)
  r.querySelector('#bn-tienda-cuerpo').innerHTML = FichaTienda.catalogoHtml(bn.S, st, {gestion: false});
  r.querySelector('#bn-tienda-dde').textContent = fmt(num(bn.S.meta.dde));
  if(typeof Intercambio !== 'undefined') Intercambio.pintarBotonBaul(r.querySelector('[data-bn-ti="baul"]'));   // en combate, apagado y lo dice
  const c = FichaTienda.carrito(bn.S, st);
  r.querySelector('#bn-carrito-lista').innerHTML = cerrada ? `<div class="carrito-vacio">${FichaTienda.CERRADA_MSG}</div>` : c.html;
  r.querySelector('#bn-carrito-total').textContent = fmt(c.total);
  const comprar = r.querySelector('#bn-carrito-comprar');
  comprar.style.display = r.querySelector('[data-bn-ti="vaciar"]').style.display = cerrada ? 'none' : '';
  comprar.disabled = !st.carrito.length || !c.puede;
  comprar.title = c.falta > 0 ? `Te faltan ${fmt(c.falta)} DDE` : '';
}
function bnTiendaCerrar(){
  if(!bn) return;
  ['#bn-tienda', '#bn-vender', '#bn-reparar', '#bn-aleatorio'].forEach(s => bn.raiz.querySelector(s).classList.remove('open'));
  bnTiendaSt.tienda = null; bnTiendaSt.carrito = []; bnTiendaSt.venderSel = {};
  bnTiendaDejar();
  if(bn.soloTienda){ bn.soloTienda = false; cerrarBotoneraNueva(); }
}
const bnEnCombate = () => modoMapa === 'combate';
function bnRepararDibujar(){
  const r = bn.raiz, res = FichaTienda.repararHtml(bn.S, bnTiendaSt, bnEnCombate());
  r.querySelector('#bn-reparar-cuerpo').innerHTML = res.html;
  r.querySelector('#bn-reparar-total').innerHTML = res.total;
  r.querySelector('#bn-reparar-todo').disabled = bnEnCombate() || !res.totalPts;
}
// Los clics de la tienda (y de sus carteles). true si eran de acá.
function bnTiendaClic(b){
  const r = bn.raiz, st = bnTiendaSt;
  if(!b.closest('#bn-tienda, #bn-vender, #bn-reparar, #bn-aleatorio')) return false;
  if(!bn.S) return true;
  const puede = () => { if(bnPuedeGuardar()) return true; toast('Ese personaje no lo manejás vos: solo se puede mirar'); return false; };
  // El ui de comun/ficha-tienda.js: guarda lo que cambió (bnUi) y redibuja.
  const ui = antes => ({toast: t => toast(t), cambio: () => { bnUi(antes).cambio(); bnTiendaDibujar(); }});
  const qty = id => { const el = r.querySelector(`#bn-tienda [data-catqty="${id}"]`); return Math.max(1, num(el ? el.value : 1)); };
  const a = b.dataset.bnTi;
  if(a === 'cerrar'){ bnTiendaCerrar(); return true; }
  if(a === 'baul'){ Intercambio.abrirBaul(bn.fichaId); return true; }   // 📦 el baúl común (comun/intercambio.js)
  if(b.dataset.tiendaSeccion){ FichaTienda.elegirSeccion(st, b.dataset.tiendaSeccion); bnTiendaDibujar(); return true; }   // una pestaña (P179)
  if(a === 'vaciar'){ st.carrito = []; bnTiendaDibujar(); return true; }
  if(a === 'comprar'){ if(puede()) FichaTienda.comprar(bn.S, st, ui(FichaGuardado.partes(bn.S))).then(() => bnTiendaDibujar()); else bnTiendaDibujar(); return true; }
  if(a === 'aleatorio'){
    const it = FichaTienda.aleatorio(bn.S, st);
    if(!it){ toast('No hay ítems que coincidan con los filtros activos'); return true; }
    r.querySelector('#bn-aleatorio-cuerpo').innerHTML = `<div class="cat-grid">${FichaTienda.rowHtml(bn.S, st, it, {gestion: false})}</div>`;
    r.querySelector('#bn-aleatorio').classList.add('open');
    return true;
  }
  if(a === 'aleatorio-no'){ r.querySelector('#bn-aleatorio').classList.remove('open'); return true; }
  if(a === 'vender'){
    st.venderSel = {};
    r.querySelector('#bn-vender-cuerpo').innerHTML = FichaTienda.venderHtml(bn.S, st);
    r.querySelector('#bn-vender-total').innerHTML = `Vas a cobrar: <b>${fmt(FichaTienda.totalVenta(bn.S, st))} DDE</b>`;
    r.querySelector('#bn-vender').classList.add('open');
    return true;
  }
  if(a === 'vender-no'){ r.querySelector('#bn-vender').classList.remove('open'); return true; }
  if(a === 'vender-si'){ if(puede() && FichaTienda.vender(bn.S, st, ui(FichaGuardado.partes(bn.S)))) r.querySelector('#bn-vender').classList.remove('open'); return true; }
  if(a === 'reparar'){
    if(!st.tienda || !st.tienda.herrero){ toast('Esta tienda no tiene herrero'); return true; }
    bnRepararDibujar();
    r.querySelector('#bn-reparar').classList.add('open');
    return true;
  }
  if(a === 'reparar-no'){ r.querySelector('#bn-reparar').classList.remove('open'); return true; }
  const reparar = pares => { if(!puede()) return; const antes = FichaGuardado.partes(bn.S); FichaTienda.reparar(bn.S, st, pares, bnEnCombate(), {toast: t => toast(t), cambio: () => { bnUi(antes).cambio(); bnTiendaDibujar(); bnRepararDibujar(); }}); };
  if(a === 'reparar-todo'){ reparar(FichaTienda.aReparar(bn.S).map(x => ({it: x.it, pts: x.faltan}))); return true; }
  if(b.dataset.rep){
    const [id, n] = b.dataset.rep.split(':');
    const it = (bn.S.inventario || []).find(x => x.id === id);
    if(it) reparar([{it, pts: Math.max(1, Math.round(num(n)))}]);
    return true;
  }
  if(b.dataset.catalogocarrito){ FichaTienda.agregarAlCarrito(bn.S, st, b.dataset.catalogocarrito, qty(b.dataset.catalogocarrito), {toast: t => toast(t), cambio: () => {}}); bnTiendaDibujar(); return true; }
  if(b.dataset.catalogoadd){ if(puede()) FichaTienda.agregarGratis(bn.S, st, b.dataset.catalogoadd, qty(b.dataset.catalogoadd), ui(FichaGuardado.partes(bn.S))); return true; }
  if(b.dataset.carritorm){ FichaTienda.quitarDelCarrito(st, b.dataset.carritorm); bnTiendaDibujar(); return true; }
  if(b.dataset.comparar){
    const it = FichaTienda.itemCatalogo(bn.S, st, b.dataset.comparar);
    if(!it) return true;
    bnComparando = {item: it, equipadoId: ''};
    bnCompararDibujar();
    if(bnComparando) r.querySelector('#bn-comparar').classList.add('open');
    return true;
  }
  if(b.dataset.view){
    const it = FichaTienda.itemCatalogo(bn.S, st, b.dataset.view.split(':')[1]);
    if(it) bnVerItemSuelto(it);
    return true;
  }
  return true;
}
function cerrarBotoneraNueva(){
  if(!bn) return;
  usoOlvidar('bn');
  bn.host.hidden = true;
}
// El modo del mapa (narrativo/combate) cambia el orden de los Talentos: se redibuja.
function bnModoCambio(){ if(bn && !bn.host.hidden){ bnDibujar(); if(bn.raiz.querySelector('#bn-equipo.open')) bnEquipoDibujar(); } }   // el Equipo abierto también: sus botones dicen lo que cuestan en este modo (🏹 2026-11-20)
document.addEventListener('keydown', e => {
  if(!bn || bn.host.hidden || !$('#botonera-capa').hidden || elegirDestinoCb) return;
  if(e.key !== 'Escape') return;
  e.preventDefault();
  const abiertos = [...bn.raiz.querySelectorAll('.scrim.open')], cartel = abiertos[abiertos.length - 1];   // el de más arriba
  if(cartel && cartel.id === 'bn-equipo'){ bnEquipoCerrar(); return; }
  if(cartel && cartel.id === 'bn-botin'){ bnBotinPedirCerrar(); return; }
  if(cartel && cartel.id === 'bn-tienda'){ bnTiendaCerrar(); return; }
  if(cartel && cartel.id === 'bn-stats'){ bnStatsCerrar(); return; }
  if(cartel && cartel.id === 'bn-reroll'){ bnRerollCerrar(); return; }
  if(cartel && cartel.id === 'bn-tipoitem'){ bnTipoItemCerrar(null); return; }
  if(cartel && cartel.id === 'bn-revivir'){ bnRevivirCerrar(); return; }
  if(cartel){ cartel.classList.remove('open'); if(cartel.id === 'bn-comparar') bnComparando = null; bnViendo = null; bnCostoX = null; bnSobrepeso = null; bnSinNitrosSeguir = null; return; }
  cerrarBotoneraNueva();
});

