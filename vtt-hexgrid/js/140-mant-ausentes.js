// js/140-mant-ausentes.js — ⟳ Si el jugador no está, el GM le pasa la ronda (P389 ✅ la A, dueño, 2026-11-28: «si el jugador no está, el mapa
// del GM le aplica la ronda en el momento, así todo pasa a su hora»).
/* Antes, el Mantenimiento de un personaje lo hacía solo una pantalla de quien lo maneja (su mapa o su ficha). Con el jugador sin ninguna pantalla
   abierta, a su personaje no le pasaba el tiempo (veneno, regeneración, turnos para morir, SP Regen, No2…) y al volver le corrían todas las rondas
   juntas (hasta 10).
   Cómo se sabe que «no está» (sin reglas nuevas ni presencia): cada pantalla suya, al pasar de ronda, reclama enseguida el Mantenimiento de su
   personaje (`partes/mantenimiento` sube al número nuevo). La pantalla del GM espera un rato corto (FichaMantenimiento.AUSENTE_ESPERA_MS) y mira esa
   parte de cada personaje que no maneja él: si sigue atrasada, nadie la tomó → la reclama él con la MISMA transacción (FichaMantenimiento.reclamar,
   adentro de mantenimientoPersonaje, js/11) y le aplica la ronda (FichaMantenimiento.aplicar, con la ficha leída como siempre por editarPersonajeMapa).
   La transacción hace que nunca se aplique dos veces, aunque el jugador aparezca justo en ese momento. El reporte va a la Mesa como siempre, con el
   título «Turno N», sin marca (dueño, 2026-11-28). Las invocaciones van con el personaje (aplicar las incluye).
   💤 Un personaje inactivo («no vino», CombateFin.fuera): solo se le pone el número al día, sin aplicar nada (P390).
   ▶ Con el orden de turnos: el inicio del turno de un personaje cuyo jugador no está (lo cubrió el GM en el último Mantenimiento: `mantAusentes`)
   se aplica solo después del mismo rato si nadie tocó «✔ Aplicar» (inicioTurnoPendiente, js/04 → mantAusenteInicioTurno). */
const MANT_AUSENTE_ESPERA_MS = 6000;   // = FichaMantenimiento.AUSENTE_ESPERA_MS (esa pieza se carga recién con bnCargarPiezas)
const mantAusentes = new Set();   // fichaIds que la pantalla del GM tuvo que cubrir en el último Mantenimiento (su jugador no estaba)
let mantAusentesCola = Promise.resolve();
function mantAusentesProgramar(numero){
  if(!soyGM) return;
  setTimeout(() => { mantAusentesCola = mantAusentesCola.then(() => mantAusentesRevisar(numero)).catch(err => console.error('Mantenimiento de los ausentes:', err)); },
    (typeof FichaMantenimiento !== 'undefined' && FichaMantenimiento.AUSENTE_ESPERA_MS) || MANT_AUSENTE_ESPERA_MS);
}
async function mantAusentesRevisar(numero){
  if(!soyGM || !fbDb) return;
  if(Math.round(num(mantenimientoNumero)) !== numero) return;   // ya pasó otra ronda: la revisa la suya
  await bnCargarPiezas();   // FichaMantenimiento y lo que usa editarPersonajeMapa
  let inactivos = new Set();
  try{ await cargarPiezas(VG_PIEZAS); inactivos = new Set(await CombateFin.fuera()); }catch(err){ console.error('No se pudo leer quién está inactivo:', err); }
  const ids = [...fichasPub.keys()];
  const hechos = await Promise.all(ids.map(id => fbDb.doc(fbRutaCampana(`fichas/${id}/partes/mantenimiento`)).get()
    .then(d => d.exists ? FichaMantenimiento.hechoDe(d.data()) : null).catch(() => undefined)));
  // Todos a la vez (cada uno con su sesión de un rato), así a ninguno le llega la ronda tarde por esperar al anterior.
  await Promise.all(ids.map(async (id, i) => {
    const hecho = hechos[i];
    if(hecho === undefined) return;   // no se pudo leer: mejor no tocarlo
    const que = FichaMantenimiento.cubrir({maneja: bnManejo(id), inactivo: inactivos.has(id), hecho, numero});
    if(que === 'nada'){ if(!bnManejo(id)) mantAusentes.delete(id); return; }
    if(que === 'saltar'){
      try{ await FichaMantenimiento.reclamar(fbDb, fbRutaCampana(`fichas/${id}`), numero, () => firebase.firestore.FieldValue.serverTimestamp()); }
      catch(err){ console.error('No se pudo poner al día el número de un inactivo:', err); }
      return;
    }
    const por = {porGM: true, veces: 0};
    try{ await mantenimientoPersonaje(id, numero, por); }catch(err){ console.error('No se pudo pasar la ronda de un personaje sin su jugador:', err); return; }
    if(por.veces > 0) mantAusentes.add(id); else mantAusentes.delete(id);   // 0 = su pantalla lo tomó justo antes: está
  }));
}
// ¿El jugador de este personaje no estaba en el último Mantenimiento? (solo lo sabe la pantalla del GM)
const mantAusenteEs = fichaId => soyGM && mantAusentes.has(String(fichaId || '').split(SEP_INVOCACION)[0]);
/* ▶ El inicio de turno de un ausente: si al rato nadie tocó «✔ Aplicar», lo aplica la pantalla del GM (como «▶ Aplicar por él»). Si el jugador sí
   está y lo aplica antes, el momento ya no está «esperando» y no se hace nada; turnoDeToken tampoco aplica dos veces la misma clave. */
function mantAusenteInicioTurno(momentoId){
  if(!momentoId) return;
  setTimeout(async () => {
    try{
      const d = await coleccionMomentos().doc(momentoId).get();
      if(!d.exists || d.data().estado !== 'esperando') return;
      // 🏁 (P428) El combate terminó o el turno ya pasó en estos 6 s: se cierra sin aplicar y sin avisar (nadie tocó nada).
      const dt = d.data().datos || {}, motivo = await inicioTurnoMotivoServidor(dt.tokenId, dt.clave);
      if(motivo){ await inicioCerrarMomento(momentoId, motivo); return; }
      await inicioTurnoAplicar(momentoId, d.data(), true);
    }catch(err){ console.error('No se pudo aplicar el inicio de turno de un ausente:', err); }
  }, (typeof FichaMantenimiento !== 'undefined' && FichaMantenimiento.AUSENTE_ESPERA_MS) || MANT_AUSENTE_ESPERA_MS);
}
