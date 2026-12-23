// js/06-eventos.js — tramo 6 de 12 del script de gm-tools.html (paso 5, nivel A: mismo código, en el mismo orden).
/* ---------- Eventos ---------- */

document.addEventListener('input', e => {
  const t = e.target;
  if(t.dataset.attr !== undefined && t.dataset.id){
    const sc = S.creeps.find(s=>s.id===t.dataset.id);
    if(!sc) return;
    const mod = num(t.dataset.attrmod);
    // No2 depende de Agilidad: el "antes" hay que tomarlo previo a cambiar
    // el atributo (no hay un sc.nitrosMax guardado, a diferencia del HP).
    const agl = t.dataset.attr === 'agl' && sc.nitros !== null && sc.nitros !== undefined
      ? {full: num(sc.nitros) >= creepNitrosMax(sc)} : null;
    sc[t.dataset.attr] = num(t.value) - mod;
    const card = t.closest('.card');
    if(t.dataset.attr === 'con'){
      actualizarHpMaxPorCon(sc);
      actualizarVitalesEnDOM(sc, card);
    }
    if(agl){
      actualizarNo2PorAgl(sc, agl);
      actualizarNo2EnDOM(sc, card);
    }
    actualizarBadgePresupuesto(sc, card);
    actualizarDerivadosEnDOM(sc, card);
    return;
  }
  if(t.dataset.f !== undefined && t.dataset.id){
    const sc = S.creeps.find(s=>s.id===t.dataset.id);
    if(!sc) return;
    const campo = t.dataset.f;
    // El HP se resuelve al salir del campo o con Enter: si se guardara
    // mientras se escribe, "+10" quedaría en 10 apenas se teclea el 1.
    if(campo === 'hp') return;
    const numericos = ['nivel','hp','hpMax','nitros','sp','spd','defensa','armadmg','resfuego','reshielo','resrayo','restoxico','resacido','resluz','ressiniestro'];
    sc[campo] = numericos.includes(campo) ? num(t.value) - num(t.dataset.fmod) : t.value;   // (con `data-fmod`, lo escrito es el total: se guarda la base)
    if(campo === 'nivel'){
      actualizarBadgePresupuesto(sc, t.closest('.card'));
    }
    return;
  }
  if(t.dataset.crit !== undefined && t.dataset.id){
    const sc = S.creeps.find(s=>s.id===t.dataset.id);
    if(sc) sc.crit[+t.dataset.crit] = num(t.value) - num(t.dataset.critmod);   // (con `data-critmod`, lo escrito es el total)
    return;
  }
  if(t.dataset.habf !== undefined){
    const sc = S.creeps.find(s=>s.id===t.dataset.scid);
    if(!sc) return;
    const h = sc.habilidades.find(x=>x.id===t.dataset.habid);
    if(!h) return;
    h[t.dataset.habf] = t.dataset.habf === 'cd' ? num(t.value) : t.value;
    return;
  }
});

document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  // Tocar en cualquier otro lado esconde los botones del estado abierto.
  if(estadoChipAbierto && !(b && (b.dataset.toggleestado || b.dataset.turnoestado || b.dataset.stackestado))) cerrarChipEstado(b);
  if(!b) return;

  if(b.dataset.toggleestado){
    estadoChipAbierto = estadoChipAbierto === b.dataset.toggleestado ? null : b.dataset.toggleestado;
    renderAll();
    return;
  }
  if(b.dataset.stackestado){
    // Armadura rota: suma o resta un stack (-1 Defensa cada uno); en 0 se repara.
    const [scId, esId, d] = b.dataset.stackestado.split(':');
    const sc = S.creeps.find(s => s.id === scId);
    const es = sc && sc.estados.find(x => x.id === esId);
    if(es){
      const n = Math.max(1, num(es.stacks) || 1) + num(d);
      if(n <= 0){ sc.estados = sc.estados.filter(x => x.id !== esId); estadoChipAbierto = null; toast(!es.armaduraRota ? `${es.nombre}: se fue` : 'Armadura reparada'); }   // (o la Escarcha, 2026-12-01)
      else { es.stacks = n; estadoChipAbierto = `${scId}:${esId}`; }
      renderAll();
    }
    return;
  }
  if(b.dataset.turnoestado){
    // Suma o resta un turno y deja los botones a la vista para seguir ajustando.
    const [scId, esId, d] = b.dataset.turnoestado.split(':');
    const sc = S.creeps.find(s => s.id === scId);
    const es = sc && sc.estados.find(x => x.id === esId);
    if(es){
      es.turnos = Math.max(0, num(es.turnos) + num(d));
      estadoChipAbierto = `${scId}:${esId}`;
      renderAll();
    }
    return;
  }

  if(b.id === 'btn-add'){
    cargarCreepsSubidos();   // de paso, los avisos 🔔 de las tarjetas quedan al día
    Biblioteca.abrir({
      tipo: 'creeps', titulo: 'Creep nuevo',
      textoAsistente: '🧭 Crear paso a paso',
      alAsistente: () => abrirAsistenteCreep(null),
      base: typeof CREEPS_BASE !== 'undefined' ? CREEPS_BASE : [],
      // (sin «+ Crear de cero»: el dueño, 2026-10-30, «borrá el botón crear de cero»; se crea paso a paso o desde la biblioteca)
      alElegir: agregarCreepDeBiblioteca,
      alVer: verCreepDeBiblioteca,
      grupos: CREEPS_GRUPOS,
      pools: true,   // ⭐🗺 el pool esencial y el de campaña (dueño, 2026-11-02)
    });
    return;
  }
  if(b.dataset.bib){
    const sc = S.creeps.find(s => s.id === b.dataset.bib);
    if(sc) guardarCreepEnBiblioteca(sc);
    return;
  }
  if(b.dataset.versioncreep){ const sc = S.creeps.find(s => s.id === b.dataset.versioncreep); if(sc) abrirVersionNuevaCreep(sc); return; }
  if(b.dataset.ver){ verCreep(b.dataset.ver); return; }
  if(b.dataset.editarcreep){ abrirEditarCreep(b.dataset.editarcreep); return; }
  if(b.dataset.cerrareditar){ cancelarEditarCreep(); return; }
  if(b.dataset.img){
    verImagenCreep(b.dataset.img);   // 🖼 la imagen completa, con Encuadrar y Elegir otra (2026-10-30)
    return;
  }
  if(b.dataset.imgrm){
    const sc = S.creeps.find(x=>x.id===b.dataset.imgrm);
    if(sc){ sc.imagen = ''; renderAll(); }
    return;
  }
  if(b.dataset.del){
    if(!(await Confirmar.preguntar('¿Borrar este creep? No se puede deshacer.', {titulo: 'Borrar', si: 'Borrar', peligro: true}))) return;
    const idBorrado = b.dataset.del;
    S.creeps = S.creeps.filter(s=>s.id!==idBorrado);
    renderAll();
    preguntarBorrarTokensDeCreep(idBorrado);
    return;
  }
  if(b.dataset.resetcreep){   // ↺ Resetear un creep (2026-12-18, dueño): como recién creado, para reciclarlo en otra pelea
    const sc = S.creeps.find(s => s.id === b.dataset.resetcreep);
    if(!sc) return;
    const n = (sc.estados || []).filter(e => e && !(e.permanente && !e.jefeUnTurno && !/^sigilo$/i.test(String(e.nombre || '').trim()))).length;
    Confirmar.preguntar(`¿Resetear a ${sc.nombre}? Queda como recién creado: vida, SP y No2 llenos${n ? `, sin sus ${n} estado${n === 1 ? '' : 's'}` : ', sin estados'} y los cooldowns como al empezar un combate. Su equipo, sus habilidades y su mapa no cambian.`,
      {titulo: 'Resetear creep', icono: '↺', si: 'Resetear'}).then(ok => {
      if(!ok) return;
      const sacados = CreepCalculo.resetear(sc);
      renderAll();
      toast(`↺ ${sc.nombre} reseteado: vida, SP y No2 llenos${sacados ? `, ${sacados} estado${sacados === 1 ? '' : 's'} menos` : ''}, cooldowns como al empezar`);
    });
    return;
  }
  if(b.dataset.dup){
    const idx = S.creeps.findIndex(s=>s.id===b.dataset.dup);
    if(idx < 0) return;
    const copia = structuredClone(S.creeps[idx]);
    copia.id = uid();
    copia.nombre = (copia.nombre || 'Creep') + ' (copia)';
    copia.habilidades = (copia.habilidades || []).map(h => ({...h, id: uid()}));
    copia.estados = (copia.estados || []).map(es => ({...es, id: uid()}));
    S.creeps.splice(idx + 1, 0, copia);
    renderAll();
    toast(`${copia.nombre} creado`);
    ofrecerTokenEnMapa(copia);   // ¿su token en el mapa? (js/09)
    return;
  }
  if(b.dataset.edithab){
    const [scId, habId] = b.dataset.edithab.split(':');
    abrirEditorHabCreep(scId, habId);
    return;
  }
  if(b.dataset.editararma){
    abrirEditorArmaCreep(b.dataset.editararma);
    return;
  }
  if(b.dataset.verarmacreep){
    const sc = S.creeps.find(s => s.id === b.dataset.verarmacreep);
    if(sc) verItemDatos(armaDeCreepComoItem(sc));
    return;
  }
  if(b.dataset.verequipocreep){
    const [scId, itId] = b.dataset.verequipocreep.split(':');
    const sc = S.creeps.find(s => s.id === scId);
    const it = sc && (sc.equipo || []).find(x => x.id === itId);
    if(it) verItemDatos(piezaDeCreepComoItem(it));
    return;
  }
  if(b.dataset.modorigen){
    toast(b.dataset.modorigen);
    return;
  }
  if(b.dataset.abriracciones){
    abrirAccionesCreep(b.dataset.abriracciones);
    return;
  }
  if(b.dataset.revivircreep){
    revivirCreepId = b.dataset.revivircreep;
    revivirCreepModo = 'pct';
    $('#f-revivircreep-pct').value = 50;
    actualizarRevivirCreepUI();
    $('#scrim-revivir-creep').classList.add('open');
    return;
  }
  if(b.dataset.verhabaccion){
    const [scId, habId] = b.dataset.verhabaccion.split(':');
    abrirVerHabAccion(scId, habId);
    return;
  }
  if(b.dataset.tirarstatcreep){
    const [scId, statId] = b.dataset.tirarstatcreep.split(':');
    if(ModTirada.SUELTAS.includes(statId)){ const sc = S.creeps.find(s=>s.id===scId); if(sc) CreepAcciones.tiradaSuelta(sc, statId).then(publicarTiradaCreep); return; }   // 🎲 neto o con bonos (N14)
    publicarTiradaCreep(CreepAcciones.tiradaStat(S.creeps.find(s=>s.id===scId), statId));   // comun/creep-acciones.js (paso 4 etapa 4c)
    return;
  }
  if(b.dataset.atacarcreep || b.dataset.otroataquecreep){
    const sc = S.creeps.find(s=>s.id===(b.dataset.atacarcreep || b.dataset.otroataquecreep));
    if(!sc) return;
    if(b.dataset.atacararma) sc.armaActiva = b.dataset.atacararma;   // ⚔⚔ dos armas: ataca con la elegida (2026-11-03)
    preguntarTipoAtaqueCreep(sc, !!b.dataset.otroataquecreep);   // Atacar = ataque normal; el otro botón, el menú (dueño, 2026-10-06)
    return;
  }
  if(b.dataset.soltarcreep){   // trampas de Atrapar (2026-10-03): la tirada una vez, después cobra y, si salió, saca el estado
    const sc = S.creeps.find(s=>s.id===b.dataset.soltarcreep);
    const t = sc && CreepAcciones.tiradaSoltarse(sc);
    if(!t) return;
    if(Combatiente.faltaNo2(sc.nitros, t.s.no2)){ toast(`${sc.nombre}: no le alcanzan los No2 — soltarse cuesta ${t.s.no2}`); return; }
    publicarTiradaCreep({origen: t.origen, r: t.r});
    const x = CreepAcciones.aplicarSoltarse(sc, t);
    renderAll();
    toast(x.error || x.aviso);
    return;
  }
  // El cinturón de un creep (2026-10-04): usar, sacar y cargar consumibles (comun/creep-acciones.js).
  if(b.dataset.cinConsumir){
    const [scId, itemId] = b.dataset.cinConsumir.split(':');
    const sc = S.creeps.find(s => s.id === scId), it = sc && (sc.cinturon || []).find(x => x.id === itemId);
    if(!it) return;
    if(it.duelo){ toast(`${it.nombre} se usa desde el mapa (⚔ Acciones del creep): ahí elegís a quién`); return; }   // 📜 un consumible con Ejecución (2026-10-20)
    (async () => {
      let forzar = false;
      const negativo = Combatiente.defensaSinNo2(sc.nitros, CreepAcciones.costoConsumir());   // ⚖ ya en negativo: la regla, o hacerlo igual (2026-11-03)
      if(negativo && !(await Combatiente.reglaNo2({nombre: sc.nombre, nitros: num(sc.nitros), accion: `usar ${it.nombre}`}))) return;
      if(!negativo && CreepAcciones.faltanNitrosConsumir(sc)){
        if(!(await Confirmar.preguntar(`${sc.nombre} no tiene los No2 para usar ${it.nombre} (cuesta ${CreepAcciones.costoConsumir()}). ¿Usarlo igual? Gasta los que tenga.`, {titulo: 'Sin No2', icono: '⚡', si: 'Usarlo igual'}))) return;
        forzar = true;
      }
      const pSp = await CreepAcciones.preguntarPocionSp(sc, it);   // 💧 la poción de SP con cooldowns (2026-11-03)
      if(pSp === null) return;
      if(it.trampaDatos){ const t = await CreepAcciones.colocarTrampaDeItem(sc.id, it, sc); toast(t.aviso); if(!t.ok) return; }
      const res = CreepAcciones.consumir(sc, itemId, ESTADOS_PRESET_GM, forzar, pSp);
      if(res.error){ toast(res.error); return; }
      (res.tiradas || []).forEach(t => publicarTiradaCreep(t));
      if(res.anuncio) mesaLinea(res.anuncio.texto);   // el anuncio en la Mesa (la Crónica es del mapa)
      if(res.anuncio && res.anuncio.saqueSalio) toast(Combatiente.saqueRapidoToast(res.anuncio.item));   // 🎒 el aviso al GM (2026-11-11)
      renderAll();
      toast(res.aviso);
    })();
    return;
  }
  if(b.dataset.cinQuitar){
    const [scId, itemId] = b.dataset.cinQuitar.split(':');
    const sc = S.creeps.find(s => s.id === scId);
    if(!sc) return;
    const x = CreepAcciones.quitarDelCinturon(sc, itemId);
    if(!x.error) renderAll();
    toast(x.error || x.aviso);
    return;
  }
  if(b.dataset.cinAgregar){
    const sc = S.creeps.find(s => s.id === b.dataset.cinAgregar);
    const sel = document.querySelector(`[data-cin-sel="${b.dataset.cinAgregar}"]`);
    const elegido = b.dataset.cinItem || (sel && sel.value);   // 🧪 la fila del panel con filtros (2026-10-30) o el desplegable viejo
    const it = elegido ? CATALOGO_BASE.find(x => x.id === elegido) : null;
    if(!sc || !it){ toast('Elegí un consumible del catálogo'); return; }
    window.cinSelCreep = it.id;   // el desplegable recuerda el último elegido
    const x = CreepAcciones.alCinturon(sc, it, 1);
    if(!x.error) renderAll();
    toast(x.error || x.aviso);
    return;
  }
  if(b.dataset.levantarcreep){
    const sc = S.creeps.find(s=>s.id===b.dataset.levantarcreep);
    if(!sc) return;
    const x = CreepAcciones.levantarse(sc);   // comun/creep-acciones.js
    if(x.error){ toast(x.error); return; }
    renderAll();
    toast(x.aviso);
    return;
  }
  if(b.dataset.daniocreep){
    const sc = S.creeps.find(s=>s.id===b.dataset.daniocreep);
    if(!sc) return;
    if(b.dataset.danioarma) sc.armaActiva = b.dataset.danioarma;   // ⚔⚔ el daño de esa arma
    const t = CreepAcciones.dano(sc);   // comun/creep-acciones.js
    if(t){
      registrarTirada(t.origen, t.r);
      efectosAlPegarCreep(sc);
    }
    return;
  }
  if(b.dataset.esquivarcreep){
    const sc = S.creeps.find(s=>s.id===b.dataset.esquivarcreep);
    if(!sc) return;
    publicarTiradaCreep(CreepAcciones.esquivar(sc));   // comun/creep-acciones.js
    return;
  }
  if(b.dataset.parrycreep){
    const sc = S.creeps.find(s=>s.id===b.dataset.parrycreep);
    if(!sc) return;
    if(!b.dataset.parryElegido){   // 🛡 con el arma o el escudo (2026-11-03): primero con qué, después el mismo clic
      CreepAcciones.elegirParryCon(sc).then(con => { if(con === null) return; b.dataset.parryElegido = '1'; b.click(); delete b.dataset.parryElegido; });
      return;
    }
    const x = CreepAcciones.pagarParry(sc);   // comun/creep-acciones.js
    if(x.error){ if(!Combatiente.errorReglaNo2(x, () => { b.dataset.parryElegido = '1'; b.click(); delete b.dataset.parryElegido; })) toast(x.error); return; }   // ⚖ en negativo: la regla, o hacerlo igual (otro clic, con permiso)
    if(x.deuda) Combatiente.avisarDeudaNo2(x.deuda);   // sin No2: queda en negativo (2026-10-06)
    parryPendienteCreep.add(sc.id);   // si gana el Parry, sigue el Bloqueo
    renderAll();
    publicarTiradaCreep(CreepAcciones.parry(sc));
    toast(x.aviso);
    return;
  }
  if(b.dataset.contraatacarcreep){   // (ya no hay botón suelto: el contraataque es una opción del menú de Atacar)
    const sc = S.creeps.find(s=>s.id===b.dataset.contraatacarcreep);
    if(!sc) return;
    const costo = costoContraataqueCreep(sc);
    if(Combatiente.faltaNo2(sc.nitros, costo)){
      toast(`${sc.nombre}: no le alcanzan los No2 — el contraataque cuesta ${fmt(costo)} y tiene ${fmt(num(sc.nitros))}`);
      return;
    }
    sc.nitros = num(sc.nitros) - costo;
    renderAll();
    tirarValorStat(`${sc.nombre} · Contraataque (PdG)`, creepStatValor(sc, 'pdg'), sc, 'pdg');
    toast(`${sc.nombre}: contraataque −${fmt(costo)} No2 (lo de un primer ataque) · quedan ${fmt(sc.nitros)}`);
    return;
  }
  if(b.dataset.tipoataquecreep){
    const [tipo, scId] = b.dataset.tipoataquecreep.split(':');
    $('#scrim-tipo-ataque-creep').classList.remove('open');
    const sc = S.creeps.find(s=>s.id===scId);
    if(!sc) return;
    const hacer = () => { if(tipo === 'normal') atacarNormalCreep(sc); else ataqueEspecialCreep(sc, tipo); };
    // Duelo paso a paso (comun/duelo.js): se elige el token al que ataca; su PdG (y los No2) se tiran adentro del duelo.
    if(typeof Duelo !== 'undefined' && Duelo.disponible()){
      Duelo.elegirObjetivo({yo: {ref: sc.id, tipo: 'creep', nombre: sc.nombre},
        ataque: {tipo, armaId: '', armaNombre: Combatiente.armaEnMano(sc).nombre || '', tipoDado: Combatiente.armaEnMano(sc).tipoDado, rango: Combatiente.armaEnMano(sc).armaDeRango, alcance: alcanceDeCreep(sc)}, suelto: hacer});
    }else hacer();
    return;
  }
  if(b.dataset.fuerzacreep){
    const sc = S.creeps.find(s=>s.id===b.dataset.fuerzacreep);
    if(!sc) return;
    publicarTiradaCreep(CreepAcciones.fuerzaGolpe(sc));   // comun/creep-acciones.js
    return;
  }
  if(b.dataset.bloqueocreep){
    const sc = S.creeps.find(s=>s.id===b.dataset.bloqueocreep);
    if(!sc) return;
    const t = CreepAcciones.bloqueo(sc, parryPendienteCreep.has(sc.id));   // comun/creep-acciones.js
    if(t.error){ toast(t.error); return; }
    parryPendienteCreep.delete(sc.id);
    renderAll();
    publicarTiradaCreep(t);
    return;
  }
  if(b.dataset.armanat){
    abrirCatalogoArmasNaturales(b.dataset.armanat);
    return;
  }
  if(b.dataset.equipardelfabricante){
    abrirEquiparCreep(b.dataset.equipardelfabricante);
    return;
  }
  if(b.id === 'btn-catalogo'){
    abrirEquiparCreep(null);
    return;
  }
  if(b.id === 'btn-tablero'){
    abrirTablero();
    return;
  }
  if(b.id === 'btn-historial'){
    renderHistorialSesion();
    $('#scrim-historial').classList.add('open');
    return;
  }
  if(b.dataset.equiparitem !== undefined){
    equiparItemEnCreep(num(b.dataset.equiparitem));
    return;
  }
  if(b.dataset.veritem !== undefined){
    verItemGM(num(b.dataset.veritem));
    return;
  }
  if(b.dataset.naturalequipo){   // 🐾 armadura natural (2026-10-14): da sus bonos pero no se suelta al morir
    const [scId, equipoId] = b.dataset.naturalequipo.split(':');
    const sc = S.creeps.find(s => s.id === scId), it = sc && (sc.equipo || []).find(x => x.id === equipoId);
    if(!it) return;
    if(it.natural) delete it.natural; else it.natural = true;
    renderAll();
    toast(it.natural ? `🐾 ${it.nombre}: natural, no se suelta al morir` : `${it.nombre}: se suelta al morir`);
    return;
  }
  if(b.dataset.ponerpieza || b.dataset.guardarpieza){   // 🎒 paso 7: en las manos / puesto / guardado
    const [scId, equipoId] = (b.dataset.ponerpieza || b.dataset.guardarpieza).split(':');
    cambiarPiezaCreep(scId, equipoId, !!b.dataset.ponerpieza);
    return;
  }
  if(b.dataset.quitarequipo){
    const [scId, equipoId] = b.dataset.quitarequipo.split(':');
    quitarEquipoDeCreep(scId, equipoId);
    return;
  }
  if(b.dataset.addhab){
    const sc = S.creeps.find(s=>s.id===b.dataset.addhab);
    if(sc) abrirCatalogoHabilidades(sc.id);
    return;
  }
  if(b.dataset.addestado){
    abrirPresetsEstadoCreep(b.dataset.addestado);
    return;
  }
  if(b.dataset.presetcreep){
    aplicarPresetEstadoCreep(b.dataset.presetcreep);
    return;
  }
  if(b.dataset.escudo){
    const [scId, esId, acc] = b.dataset.escudo.split(':');
    const sc = S.creeps.find(x => x.id === scId);
    const es = sc && sc.estados.find(x => x.id === esId);
    if(es){
      const neto = !!es.excedenteVida, max = neto ? null : num(es.escudoMagico), actual = num(es.escudoMagicoActual ?? es.escudoMagico);
      const topeVe = neto && Combatiente.esVidaExtraComun(es) ? Combatiente.topeVidaExtra(sc.hpMax) : 0;   // ❤ el tope (P354)
      const txt = acc === 'set' ? await Confirmar.texto(neto ? `${es.nombre}: ${fmt(actual)}\nEscribí el valor nuevo, +N o -N${topeVe > 0 ? ` (tope: +${fmt(topeVe)}, el ${Combatiente.VIDA_EXTRA_TOPE} % de su máximo)` : ''}` : `${es.nombre}: ${fmt(actual)}/${fmt(max)}\nEscribí el valor nuevo, +N o -N (para cambiar el máximo: max 12)`, {titulo: es.nombre, icono: '🛡', valor: fmt(actual), si: 'Aplicar'}) : (num(acc) > 0 ? '+' : '') + acc;
      const nuevo = txt === null ? null : escudoParsear(txt, actual, max);
      let topeTxt = '';
      let pasa = false;
      if(nuevo && neto){ let ta = Combatiente.vidaExtraAMano(sc.estados, es, nuevo.actual, sc.hpMax);
        // ✋ (P356) el GM puede pasar el tope: se le pregunta
        if(ta.recortado && await Confirmar.preguntar(Combatiente.PASAR_TOPE_PREGUNTA(ta, sc.nombre), {titulo: '❤ Tope de la Vida extra', si: `Dejar +${fmt(ta.pedido)}`, no: `Aplicar el tope (+${fmt(ta.valor)})`})){
          ta = Combatiente.vidaExtraAMano(sc.estados, es, nuevo.actual, sc.hpMax, {pasar: true}); topeTxt = Combatiente.pasarTopeTxt(ta.valor, ta.tope, sc.nombre).replace(/^❤ /, '').replace(sc.nombre + ': ', ''); }
        if(ta.recortado){ nuevo.actual = ta.valor; topeTxt = Combatiente.vidaExtraAManoTxt(ta, {su: true}); }
        pasa = !!ta.pasado; }   // ✋ a mano, con el tope (P354)
      if(nuevo && neto){ if(pasa) es.pasaTope = true; else delete es.pasaTope; }
      if(nuevo){ es.escudoMagico = neto ? nuevo.actual : nuevo.max; es.escudoMagicoActual = nuevo.actual; renderAll(); if(topeTxt) toast(`❤ ${sc.nombre}: ${topeTxt}`); }
      else if(txt !== null) toast(neto ? 'Escribí un número, +N o -N' : 'Escribí un número, +N, -N o "max N"');
    }
    return;
  }
  if(b.dataset.editarestado){
    const [scId, esId] = b.dataset.editarestado.split(':');
    abrirEditorEstadoCreep(scId, esId);
    return;
  }
  if(b.dataset.verestadocreep){
    const [scId, esId] = b.dataset.verestadocreep.split(':');
    abrirVerEstadoCreep(scId, esId);
    return;
  }
  if(b.dataset.rmestado){
    const [scId, estId] = b.dataset.rmestado.split(':');
    const sc = S.creeps.find(s=>s.id===scId);
    if(sc){
      const es = sc.estados.find(x=>x.id===estId);
      const teniaCon = es && modsAfectanHp(es.mods);
      sc.estados = sc.estados.filter(es=>es.id!==estId);
      if(teniaCon) actualizarHpMaxPorCon(sc);
      renderAll();
    }
    return;
  }
  if(b.dataset.rmhab){
    const [scId, habId] = b.dataset.rmhab.split(':');
    const sc = S.creeps.find(s=>s.id===scId);
    if(sc){ sc.habilidades = sc.habilidades.filter(h=>h.id!==habId); renderAll(); }
    return;
  }
  if(b.dataset.modosp){   // 💧 ⇄ cooldown / SP (2026-10-20): al pasar a SP, arranca lleno
    const sc = S.creeps.find(s => s.id === b.dataset.modosp);
    if(!sc) return;
    sc.modoSP = !sc.modoSP;
    if(sc.modoSP) sc.sp = CreepCalculo.spMax(sc);
    toast(sc.modoSP ? `💧 ${sc.nombre}: sus habilidades pagan con SP (sin cooldown)` : `⏱ ${sc.nombre}: sus habilidades vuelven a usar cooldown`);
    renderAll();
    return;
  }
  if(b.dataset.cdmod){
    const [scId, habId, accion] = b.dataset.cdmod.split(':');
    const sc = S.creeps.find(s => s.id === scId);
    const h = sc && sc.habilidades.find(x => x.id === habId);
    if(!sc || !h) return;
    const r = CreepAcciones.cdMod(sc, habId, accion);   // comun/creep-acciones.js
    if(r && r.error) toast(r.error); else if(r && r.apuro) toast(r.aviso);   // 💧 apurar con SP (P456)
    renderAll();
    return;
  }
  if(b.dataset.duelohabcreep){   // 🎯 cómo se juega la habilidad en el duelo (comun/asistente-duelo-hab.js)
    const [scId, habId] = b.dataset.duelohabcreep.split(':');
    const sc = S.creeps.find(s => s.id === scId);
    const h = sc && sc.habilidades.find(x => x.id === habId);
    if(sc && h) AsistenteDueloHab.abrir({nombre: h.nombre, detalle: h.detalle || '', inicial: h.duelo || null, siempreActivo: true, formulaDano: String(h.tiradaExtra || '').trim(), tieneFormula: !!String(h.tiradaExtra || '').trim(),
      costoInicial: {sp: h.costo, nitrosCosto: h.nitrosCosto, hpCosto: h.hpCosto}, elegirEstado: elegirEstadoDuelo,   // costo en vida: se cobra igual que en un personaje (P133)
      alGuardar: r => {
        if(r){ h.duelo = r.duelo; h.costo = r.costo.sp; h.nitrosCosto = r.costo.nitrosCosto; if(num(r.costo.hpCosto) > 0) h.hpCosto = num(r.costo.hpCosto); else delete h.hpCosto; h.modo = 'auto'; h.automatizada = true; }
        else{ delete h.duelo; if(h.modo === 'auto' || !h.modo) h.modo = 'semi'; }
        renderAll(); toast(r ? `${h.nombre}: ✨ automática (ejecución paso a paso)` : `${h.nombre}: sin ejecución paso a paso (queda semiautomática)`);
      }});
    return;
  }
  if(b.dataset.danohabcreep){
    const [scId, habId] = b.dataset.danohabcreep.split(':');
    const sc = S.creeps.find(s=>s.id===scId);
    const h = sc && sc.habilidades.find(x=>x.id===habId);
    if(sc && h) tirarSegundaDeHab(h, sc);
    return;
  }
  if(b.dataset.ejecutar){
    const [scId, habId] = b.dataset.ejecutar.split(':');
    const sc = S.creeps.find(s=>s.id===scId);
    const h = sc && sc.habilidades.find(x=>x.id===habId);
    if(!sc || !h) return;
    const modo = modoHabCreep(h);
    if(modo === 'manual'){ mesaPublicarHabilidadCreep(sc, h); toast(`${h.nombre || 'Habilidad'} anunciada`); return; }   // 📣 solo el texto
    if(modo === 'auto' && Combatiente.tipoEjecucion(h.duelo) === 'flash'){ usarFlashFueraDelDueloCreep(sc, h); return; }   // ⚡ sin No2, cooldown según el turno
    // Lo que cambia al creep (cobrar, cura y estado del sistema anterior, el atajo «solo sobre sí») y lo que pasa después (Mesa,
    // duelo, trampa, zona, a quién le pegó, el aviso): comun/creep-acciones.js (paso 4 etapa 4c, tanda 5), con gmHabUi (js/04).
    if(!(await CreepAcciones.confirmarSilencio(sc, h))){ toast(`${sc.nombre}: no usó ${h.nombre || 'la habilidad'}`); return; }   // el cartel del juego, antes de cobrar
    if(!(await CreepAcciones.confirmarVigilancia(sc, h))) return;   // 👁 ya está vigilando (N21)
    if(!(await CreepAcciones.confirmarSP(sc, h))){ toast(`${sc.nombre}: no usó ${h.nombre || 'la habilidad'}`); return; }   // 💧 modo SP: no le alcanza
    // ✨ El elemento a elegir (el Misil elemental, el Arma elemental; 2026-10-31: antes GM Tools no preguntaba y salía el primero), antes de cobrar.
    const variante = Array.isArray(h.variantes) && h.variantes.length ? await CreepAcciones.elegirVariante(sc, h) : null;
    if(Array.isArray(h.variantes) && h.variantes.length && !variante){ toast(`${sc.nombre}: no usó ${h.nombre || 'la habilidad'}`); return; }
    const antes = {sp: CreepCalculo.spActual(sc), nitros: num(sc.nitros), cd: num(h.cdActual)};   // ↩ para devolverlo si el duelo se cancela y no cuenta (P233)
    const p = CreepAcciones.ejecutarHab(sc, h, ESTADOS_PRESET_GM, true, variante && variante._extra ? {extra: variante._extra} : {});   // 🎰 elegir el elemento cuesta más (2026-11-01)
    if(p.error){ toast(p.error); return; }
    if(p.aviso) toast(p.aviso);
    if(typeof Duelo !== 'undefined' && Duelo.pagoHab) Duelo.pagoHab(sc.id, {habId: h.id, nombre: h.nombre || '', no2: Math.max(0, antes.nitros - num(sc.nitros)),
      sp: Math.max(0, antes.sp - CreepCalculo.spActual(sc)), hp: num(p.costoHp), cd: num(h.cdActual) !== antes.cd ? antes.cd : -1});
    renderAll();
    if(variante) try{ mesaLinea(CreepAcciones.varianteTxt(sc, h, variante), 'recordatorio'); }catch(err){}
    CreepAcciones.terminarHab(sc, CreepAcciones.conVariante(h, variante), p, gmHabUi);
    return;
  }
  if(b.dataset.especialcreep){   // ✨ un arma especial del creep (2026-10-05): el mismo camino que en el mapa (comun/creep-acciones.js)
    const [scId, itemId] = b.dataset.especialcreep.split(':');
    const sc = S.creeps.find(s=>s.id===scId);
    if(!sc) return;
    const p = CreepAcciones.usarEspecialCreep(sc, itemId, ESTADOS_PRESET_GM);
    if(p.error){ toast(p.error); return; }
    if(p.aviso) toast(p.aviso);
    (p.avisosOrbe || []).forEach(a => toast(a));
    renderAll();
    const h = CreepAcciones.habEspecialParaTerminar(sc, itemId, p.doble);
    if(h) CreepAcciones.terminarHab(sc, h, p, gmHabUi);
    if(p.aMano){   // ✋ la parte a mano
      if(p.aMano.tirada){ if(p.aMano.texto) mesaConTexto('✋ A mano: ' + p.aMano.texto); gmHabUi.publicar(sc, p.aMano.tirada); }
      else gmHabUi.mesaHabilidad(sc, {nombre: (h || {}).nombre || 'Arma especial'}, '✋ A mano: ' + p.aMano.texto);
    }
    return;
  }
  if(b.id === 'btn-mant'){
    // Conectado como GM: pasa el turno para toda la mesa (fichas y creeps).
    // Sin conexión: solo los creeps de esta pestaña, como antes.
    if(gmVivo.activo && gmVivo.listo) mantenimientoGlobal();
    else mantenimiento();
    return;
  }
  if(b.id === 'btn-reset'){
    reiniciarCombate();
    return;
  }
  if(b.id === 'btn-finalizar-combate'){
    CombateFin.elegirModo().then(modo => { if(modo) abrirReporteFinalizar(modo === 'simular'); });   // 🔮 Avanzar o Simular
    return;
  }
  if(b.id === 'btn-respaldo-partida'){
    if(!fbDb || !fbMiembro){ toast('Sin conexión con la partida: no se puede armar el respaldo'); return; }
    b.disabled = true;
    toast('Armando el respaldo de la partida…');
    fbBajarRespaldo().then(toast).catch(err => {
      console.error('No se pudo armar el respaldo:', err);
      toast('No se pudo armar el respaldo — mirá la consola');
    }).finally(() => { b.disabled = false; });
    return;
  }
  if(b.id === 'btn-load'){
    if(gmVivo.listo && !(await Confirmar.preguntar('Cargar un respaldo reemplaza TODOS los creeps de la mesa por los del archivo (los que no estén en el archivo se borran).\n\n¿Seguís?', {titulo: 'Cargar respaldo', icono: '📂', si: 'Cargar', peligro: true}))) return;
    $('#file-input').click();
    return;
  }
  if(b.id === 'btn-ia'){ $('#ia-prompt').value = ''; poblarSelectorModelos(); $('#scrim-ia').classList.add('open'); $('#ia-prompt').focus(); return; }
  if(b.id === 'ia-x'){ $('#scrim-ia').classList.remove('open'); return; }
  if(b.id === 'ia-token'){ orKey(true); return; }   // la ventana de la clave avisa al guardar
  if(b.id === 'ia-generar'){ generarCreepIA($('#ia-prompt').value.trim()); return; }
});

