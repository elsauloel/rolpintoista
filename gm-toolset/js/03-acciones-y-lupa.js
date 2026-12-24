// js/03-acciones-y-lupa.js — tramo 3 de 12 del script de gm-tools.html (paso 5, nivel A: mismo código, en el mismo orden).
/* ---------- Lupa de las Acciones del creep (igual que la Botonera de la ficha) ----------
   Cada botón trae un 🔍 (data-lupa="creepId|tipo|clave") que abre
   #lupa-pop con el desglose: atributo base, modificadores y de dónde vienen,
   cómo se reparte en dados y el costo en No2 con su motivo. */


function lupaStatCreep(sc, statId, o){ return CreepLupa.stat(sc, statId, o); }   // comun/creep-lupa.js (paso 4 etapa 4c, tanda 6)

// Contenido de la 🔍 (comun/lupa.js lo pide con lupaContenido).
function lupaContenido(clave){ return lupaHtmlCreep(clave); }

function lupaHtmlCreep(clave){   // comun/creep-lupa.js (paso 4 etapa 4c, tanda 6): lo usa también el mapa
  return CreepLupa.contenido(S.creeps.find(s => s.id === clave.split('|')[0]), clave);
}


// El dibujo de las Acciones vive en comun/creep-botonera.js (paso 4 etapa 4b, 2026-10-01): lo usa también el mapa.
function renderAccionesCreep(){
  const sc = S.creeps.find(s => s.id === accionesCreepId);
  if(!sc) return;
  const r = CreepBotonera.html(sc, {parryPendiente: parryPendienteCreep.has(sc.id), consumibles: CreepAcciones.consumiblesDe(CATALOGO_BASE), cinSel: window.cinSelCreep});   // el cinturón (2026-10-04)
  $('#acciones-creep-titulo').textContent = r.titulo;
  $('#acciones-creep-badge').textContent = r.badge;
  $('#acciones-creep-lista').innerHTML = r.html;
}

function abrirAccionesCreep(scId){
  accionesCreepId = scId;
  renderAccionesCreep();
  $('#scrim-acciones-creep').classList.add('open');
}

let verHabAccion = null;   // {scId, habId}: la habilidad que se está viendo (para Editar y Reemplazar)
function abrirVerHabAccion(scId, habId){
  const sc = S.creeps.find(s => s.id === scId);
  const h = sc && sc.habilidades.find(x => x.id === habId);
  if(!h) return;
  verHabAccion = {scId, habId};
  const v = CreepLupa.verHab(sc, h);   // comun/creep-lupa.js
  $('#verhab-nombre').textContent = v.titulo;
  $('#verhab-body').innerHTML = v.html;
  $('#scrim-ver-hab').classList.add('open');
}

const SVG_LAPIZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

function muertoBadgeHtml(sc){
  if(num(sc.hp) > 0) return '';
  return `<div class="creep-muerto-badge">💀 MUERTO
    <button type="button" class="revivir-creep-btn" data-revivircreep="${sc.id}">Revivir</button>
  </div>`;
}

// Qué dado va a tirar cada botón de Combate, para no tener que
// adivinarlo antes de apretar (igual que en la ficha).
function formulasCombateCreep(sc){ return CreepBotonera.formulasCombate(sc); }   // comun/creep-botonera.js

/* 💧 La caja de SP de un creep que paga con SP (2026-12-16, dueño: «no se actualizó el visualizador de creeps para que muestre su sp también»).
   Solo en modo SP; se edita como los No2 (lo que queda; el máximo es Especial × 3 + mods). */
function spCajaCreepHtml(sc){
  if(!CreepCalculo.modoSP(sc) && !(CreepCalculo.SOLO_CD && CreepCalculo.spMax(sc) > 0)) return '';
  const mx = CreepCalculo.spMax(sc), v = CreepCalculo.spActual(sc);
  return `<div class="vital-mini sp" title="SP: con lo que apura una espera (cuesta tanto como su Especial). Máximo = Especial × 3 + mods; recarga la mitad del Especial por turno">
          <div class="vl">SP</div>
          <div class="vn"><input type="number" data-f="sp" data-id="${sc.id}" value="${fmt(v)}"><span class="vmax">/ ${fmt(mx)}</span></div>
          <div class="acc-mini-bar"><div class="acc-mini-fill sp-fill" style="width:${mx > 0 ? Math.max(0, Math.min(100, v / mx * 100)) : 0}%"></div></div>
        </div>`;
}
const vitalbarClase = sc => spCajaCreepHtml(sc) ? 'vitalbar con-sp' : 'vitalbar';
function cardHtml(sc){
  // Una pieza del equipo (en las manos, puesta o guardada) con sus botones.
  const equipoFila = (it, guardado) => `
            <div class="equipo-item${it.natural ? ' natural' : ''}"${guardado ? ' style="opacity:.75"' : ''}>
              <div class="equipo-item-info">
                <div class="equipo-item-top">
                  <span class="equipado-nombre">${esc(it.nombre)}</span>
                  ${/^arma_/.test(String(it.tipoItem || '')) && !it.especial ? `<span class="valor-caja" title="Tipo del arma"><small>TIPO</small>${fmt(num(it.tipoDado))}</span>`
                    : `<span class="valor-caja" title="Defensa que otorga"><small>DEF</small>+${fmt(Combatiente.defDeItem(it))}</span>`}
                  ${guardado ? `<button class="rm" data-ponerpieza="${sc.id}:${it.id}" title="Ponérsela (lo que no entre en la mano o en su lugar se guarda)">✋</button>`
                    : it.natural ? '' : `<button class="rm" data-guardarpieza="${sc.id}:${it.id}" title="Guardarla (la lleva encima pero no da bonos)">🎒</button>`}
                  ${natBotonHtml(sc, it)}
                  <button class="rm" data-verequipocreep="${sc.id}:${it.id}" title="Ver la pieza (y editarla y subirla al catálogo)">👁</button>
                  <button class="rm" data-quitarequipo="${sc.id}:${it.id}" title="Quitar">×</button>
                </div>
                <div class="equipo-item-meta">${esc(TIPOITEM_LABEL_GM[it.tipoItem] || ({arma_1m: 'Arma de 1 mano', arma_2m: 'Arma de 2 manos'})[it.tipoItem] || it.tipoItem)}${it.natural ? ' · 🐾 natural: no se suelta' : ''}</div>
                ${it.detalle ? `<div class="arma-detalle">${esc(it.detalle)}</div>` : ''}
              </div>
            </div>`;
  return `
  <div class="card${num(sc.hp)<=0?' card-muerto':''}" style="--accent:${sc.color}" data-id="${sc.id}">
    <div class="chead">
      <input class="name" data-f="nombre" data-id="${sc.id}" value="${esc(sc.nombre)}">
      <div class="mini-f" style="width:44px">
        <label class="lv-label">Lv</label>
        <input class="lv" type="number" data-f="nivel" data-id="${sc.id}" value="${sc.nivel}">
      </div>
      <button class="verbtn" data-asistente="${sc.id}" title="Editar este creep con el asistente paso a paso (nombre, atributos, arma, defensa, habilidades…)">✎ Editar paso a paso</button>
      <button class="verbtn" data-dup="${sc.id}" title="Duplicar este creep">Duplicar</button>
      <button class="verbtn" data-resetcreep="${sc.id}" title="Dejarlo como recién creado: vida, SP y No2 llenos, sin estados, cooldowns como al empezar un combate. Para usarlo otra vez en otra pelea.">↺ Resetear</button>
      <button class="verbtn" data-bib="${sc.id}" title="Guardar este creep en la biblioteca para usarlo en cualquier partida">📚 Biblioteca</button>
      <button class="xbtn" data-del="${sc.id}" title="Eliminar creep">×</button>
      <button type="button" class="iconbtn" data-cerrareditar="1" title="Cancelar (Esc): si cambiaste algo, pregunta antes de descartarlo">Cancelar</button>
    </div>
    ${muertoBadgeHtml(sc)}
    <div class="imgwrap${sc.imagen ? ' con-encuadre' : ''}">
      <button type="button" class="imgpick${sc.imagen ? ' encuadrada' : ''}" data-img="${sc.id}" title="${sc.imagen ? 'Ver la imagen completa, encuadrar o elegir otra' : 'Elegir una imagen'}">
        ${sc.imagen ? `<img src="${sc.imagen}" alt="" data-enc="${esc(JSON.stringify(sc.imagenEncuadre || null))}">` : `<span class="imgempty">+<small>Imagen</small></span>`}
      </button>
      ${sc.imagen ? `<div class="imgwrap-lado"><div class="hint">Así se ve en su token y en su tarjeta del mapa. Clic en la imagen: verla completa, encuadrar o elegir otra.</div><button class="imgrm" data-imgrm="${sc.id}">Quitar imagen</button></div>` : ''}
      <input type="file" class="imginput" data-imginput="${sc.id}" accept="image/*" hidden>
    </div>
    <div class="cbody">

      ${mapaSelectHtml(sc)}

      <div class="${vitalbarClase(sc)}">
        <div class="vital-mini hp">
          <div class="vl">HP</div>
          <div class="vn"><input type="text" inputmode="decimal" data-f="hp" data-id="${sc.id}" data-hpbase="${sc.hp}" value="${hpConExtraCreep(sc)}" title="${hpTituloCreep(sc)}"><span class="vmax">/ </span><input type="number" data-f="hpMax" data-id="${sc.id}" value="${sc.hpMax}"></div>
          <div class="dano-entrante">
            <label>Daño</label>
            <input type="text" inputmode="decimal" data-danocreep="${sc.id}" placeholder="0" title="Escribí el daño del golpe y apretá Enter: se le resta la Defensa del creep y el resto sale del HP">
          </div>
        </div>
        <div class="vital-mini acc" title="Nitros: se gastan al atacar, moverse y usar habilidades. Máximo = Agilidad + mods; se recargan en cada Mantenimiento">
          <div class="vl">No2</div>
          <div class="vn"><input type="number" data-f="nitros" data-id="${sc.id}" value="${fmt(num(sc.nitros))}"><span class="vmax">/ ${fmt(creepNitrosMax(sc))}</span></div>
        </div>
        ${spCajaCreepHtml(sc)}
      </div>

      <div class="row3" style="grid-template-columns:1fr 1fr 1fr">
        <div class="mini-f con-tip" data-tip="${esc(ataqueOrigenTxt(sc))}"><label>Ataque</label><div class="valor-fijo">${esc(ataqueCreepTxt(sc))}</div></div>
        <div class="mini-f con-tip" data-tip="${esc(defensaOrigenTxt(sc))}"><label>Defensa${totalModBadge(creepDefensaEfectiva(sc), sc.defensa, creepArmaduraOrigenTxt(sc))}</label>${totalModInput('defensa', sc, creepDefensaEfectiva(sc), sc.defensa)}</div>
        <div class="mini-f con-tip" data-tip="${esc(armadmgOrigenTxt(sc))}" title="Se resta al daño de casteo que ignora la Defensa (Paso 3 del casteo). No sale de ningún atributo: normalmente 0, salvo ítems Raros o mejores."><label>Defensa especial${totalModBadge(creepArmadmgEfectiva(sc), sc.armadmg, armadmgOrigenTxt(sc))}</label>${totalModInput('armadmg', sc, creepArmadmgEfectiva(sc), sc.armadmg)}</div>
      </div>
      <div class="row3" style="grid-template-columns:repeat(5,1fr)" title="Resistencias elementales (2026-10-04): cada una se resta al daño de su elemento, además de la Defensa especial. Lo que den su equipo y sus estados se suma solo.">
        ${Object.entries(Combatiente.ELEMENTOS).map(([el, x]) => `<div class="mini-f"><label>${x.icono} ${esc(x.etq)}${totalModBadge(CreepCalculo.resElemental(sc, el), sc['res' + el], `Base ${fmt(num(sc['res' + el]))}; lo demás, del equipo y los estados`)}</label>${totalModInput('res' + el, sc, CreepCalculo.resElemental(sc, el), sc['res' + el])}</div>`).join('')}
      </div>


      <div>
        <div class="sect-label" style="display:flex;justify-content:space-between;align-items:center">
          <span>Atributos</span>
          <span class="attr-budget-badge" style="${attrBudgetStyle(sc)}">${attrBudgetTxt(sc)}</span>
        </div>
        <div class="row5 attr-cols" style="margin-top:4px">
          ${ATTR_IDS.map(a => `<div class="attr-col">${attrCellHtml(sc, a)}${derivadosHtml(sc, a)}</div>`).join('')}
        </div>
      </div>

      <!-- Habilidades antes de Equipados (dueño, 2026-12-17). ＋ Habilidad en el encabezado, a la vista (dueño, 2026-11-19: «gris y al final, lo hace quedar medio desapercibido»). -->
      <div class="editar-separador"><span>Habilidades</span><button type="button" class="hab-ejecutar sep-boton" data-addhab="${sc.id}">＋ Habilidad</button></div>

      <div>
        <div class="hab-list" style="margin-top:4px">
          ${sc.habilidades.map(h => habHtml(sc, h)).join('')}
        </div>
      </div>

      <div class="editar-separador"><span>Equipados</span></div>

      ${((g, usadasMano, usadasCuerpo) => `
      <div>
        <div class="sect-label">Manos <span class="cupo-equipo${usadasMano > 2 ? ' pasado' : ''}" title="Cuántas manos ocupa lo que tiene en la mano (lo de dos manos cuenta 2; lo natural, nada)">${usadasMano}/2</span></div>
        ${Combatiente.sinArmaEnMano(sc) && Combatiente.manosLibres(sc) < 2
          /* ✋ Sin arma física pero con las manos ocupadas (una varita, un talismán…): no se muestra «Sin arma (nada en la mano)» como si fuera una
             pieza (dueño, 2026-11-04: «aparece como "sin arma" y con una varita equipada, al mismo tiempo»); queda una nota chica con lo que pega a mano. */
          ? `<div class="hint" style="margin-top:4px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">✋ Sin arma física: a mano limpia pega <b>${danoTxt(sc)}</b> (desde sus Acciones).
              <button class="rm" data-armanat="${sc.id}" title="Arma natural del catálogo (garras, colmillos, aguijón…)">🐾</button>
              <button class="rm" data-editararma="${sc.id}" title="Ponerle un arma">✎</button></div>`
          : `
        <div class="arma-compacta" style="margin-top:4px">
          <div class="arma-compacta-top">
            <span class="equipado-nombre">${Combatiente.armaEnMano(sc).nombre ? esc(Combatiente.armaEnMano(sc).nombre) : `<span class="hint">${Combatiente.armaEnMano(sc).sinArma ? '✋ Sin arma (nada en la mano)' : 'Sin nombre'}</span>`}</span>
            <span class="valor-caja" title="Daño">${danoTxt(sc)}</span>
            <button class="rm" data-armanat="${sc.id}" title="Arma natural del catálogo (garras, colmillos, aguijón…)">🐾</button>
            ${Combatiente.armaEnMano(sc).nombre ? `<button class="rm" data-verarmacreep="${sc.id}" title="Ver el arma (y editarla y subirla al catálogo)">👁</button>` : ''}
            ${(a => a && a.natural !== true && a.id ? `<button class="rm" data-guardarpieza="${sc.id}:${a.id}" title="Guardarla (la lleva encima pero no la usa: queda sin arma en la mano)">🎒</button>` : '')(Combatiente.armaPrincipal(sc))}
            <button class="rm" data-editararma="${sc.id}" title="Editar arma">✎</button>
          </div>
          <div class="arma-detalle">${Combatiente.armaEnMano(sc).detalle ? esc(Combatiente.armaEnMano(sc).detalle) : 'Sin efecto.'}</div>
          ${Combatiente.armaEnMano(sc).efectosGolpe.length ? `<div class="arma-detalle"><b>Al golpear:</b> ${esc(EfectosGolpe.resumenLista(Combatiente.armaEnMano(sc).efectosGolpe))}</div>` : ''}
        </div>
        `}
        ${g.manos.length ? `<div class="equipo-list" style="margin-top:6px">${g.manos.map(it => equipoFila(it, false)).join('')}</div>` : ''}
      </div>
      <div>
        <div class="sect-label">Cuerpo <span class="cupo-equipo${usadasCuerpo > CUPO_CUERPO_CREEP ? ' pasado' : ''}" title="Los lugares del cuerpo de un personaje: cabeza, armadura blanda, armadura rígida, guantes, piernas, pies y dos anillos">${usadasCuerpo}/${CUPO_CUERPO_CREEP}</span></div>
        <div class="equipo-list" style="margin-top:4px">${g.puesto.length ? g.puesto.map(it => equipoFila(it, false)).join('') : '<div class="hint">Sin armadura.</div>'}</div>
      </div>
      ${g.guardado.length ? `<div>
        <div class="sect-label">Guardado <span class="hint" style="text-transform:none">· lo lleva encima: no da bonos ni para; se suelta al morir</span></div>
        <div class="equipo-list" style="margin-top:4px">${g.guardado.map(it => equipoFila(it, true)).join('')}</div>
      </div>` : ''}`)(Combatiente.gruposDeEquipo(sc), manosOcupadasCreep(sc), Combatiente.gruposDeEquipo(sc).puesto.length)}
      <div>
        <button type="button" class="addhab" data-equipardelfabricante="${sc.id}" style="margin-top:6px">⚔ Equipar del fabricante</button>
      </div>

      ${[0, 1, 2, 3, 4].some(i => num(sc.crit[i]) !== 0 || creepCritEfectivo(sc, i) !== 0) ? `
      <div>
        <div class="sect-label">Res. a críticos</div>
        <div class="crit-grid" style="margin-top:4px">
          ${['Tipo 4','Tipo 6','Tipo 8','Tipo 10'].map((lbl,i) => num(sc.crit[i]) !== 0 || creepCritEfectivo(sc, i) !== 0   // 🛡 (paso 3: la base y lo que suma el equipo en vivo)
            ? `<div class="crit-cell"><label>${lbl}${totalModBadge(creepCritEfectivo(sc, i), sc.crit[i], creepArmaduraOrigenTxt(sc))}</label><input type="number" class="${totalModClase(creepCritEfectivo(sc, i), sc.crit[i])}" data-crit="${i}" data-id="${sc.id}" data-critmod="${fmt(creepCritEfectivo(sc, i) - num(sc.crit[i]))}" value="${fmt(creepCritEfectivo(sc, i))}"></div>`
            : '').join('')}
        </div>
      </div>` : ''}

      ${pasivasCreepHtml(sc)}

      ${recompensasHtml(sc)}
      ${cinturonEditorHtml(sc)}

      <div>
        <div class="sect-label">Estados</div>
        <div class="est-list" style="margin-top:4px">
          ${sc.estados.filter(Combatiente.estadoVisible).length ? sc.estados.filter(Combatiente.estadoVisible).map(es => estadoHtml(sc.id, es)).join('') : '<div class="hint">Sin estados activos.</div>'}
        </div>
        <button class="addhab" data-addestado="${sc.id}" style="margin-top:6px">+ Estado</button>
      </div>

      <div>
        <div class="sect-label">Notas</div>
        <textarea class="notas" data-f="notas" data-id="${sc.id}" style="margin-top:4px" placeholder="Cómo es, qué se sabe de él… La ven los jugadores en la 🪪 tarjeta del mapa." title="La ven los jugadores en la 🪪 tarjeta del creep en el mapa">${esc(sc.notas)}</textarea>
      </div>

    </div>
  </div>`;
}

let estadoChipAbierto = null;  // 'scId:esId' del estado con los botones a la vista

// Esconde los botones del estado abierto sin redibujar (para no sacarle el
// foco a un campo que se esté por usar). Si el clic fue en uno de esos
// botones, se quitan después de que su propia acción lo lea.
function cerrarChipEstado(boton){
  estadoChipAbierto = null;
  const limpiar = () => document.querySelectorAll('.chip-estado-wrap.abierto').forEach(w => {
    w.classList.remove('abierto');
    w.querySelectorAll('.chip-accion').forEach(x => x.remove());
  });
  if(boton && boton.classList.contains('chip-accion')) setTimeout(limpiar, 0);
  else limpiar();
}

function cardCompactoHtml(sc){
  // Cada estado: la descripción al pasar el mouse; al tocarlo, botones para
  // quitarlo (×) o editarlo (⚙).
  const chips = sc.estados.filter(Combatiente.estadoVisible).map(es => {
    const clave = `${sc.id}:${es.id}`;
    const abierto = estadoChipAbierto === clave;
    const dura = Combatiente.hastaTxt(es) ? esc(Combatiente.hastaTxt(es)) : es.permanente ? 'perm.' : `${fmt(num(es.turnos))}t`;   // ⏳ (2026-11-20)
    const xRota = es.armaduraRota && num(es.stacks) > 1 ? ` ×${fmt(num(es.stacks))}` : '';
    return `<span class="chip-estado-wrap${abierto ? ' abierto' : ''}">
      <button type="button" class="chip-estado con-tip" data-toggleestado="${clave}" data-tip="${esc(es.detalle || 'Sin descripción.')}">${esc(es.nombre || '(sin nombre)')}${xRota} · ${dura}</button>
      ${abierto ? `${es.armaduraRota || Combatiente.stacksAMano(es) ? `<button type="button" class="chip-accion" data-stackestado="${clave}:-1" title="${!es.armaduraRota ? 'Un stack menos (al llegar a 0, se va)' : 'Un punto menos de armadura rota (al llegar a 0, se repara)'}">−</button>
      <button type="button" class="chip-accion" data-stackestado="${clave}:1" title="${!es.armaduraRota ? 'Un stack más' : 'Un punto más de armadura rota'}">+</button>` : ''}${es.permanente ? '' : `<button type="button" class="chip-accion" data-turnoestado="${clave}:-1" title="Un turno menos">−</button>
      <button type="button" class="chip-accion" data-turnoestado="${clave}:1" title="Un turno más">+</button>`}
      <button type="button" class="chip-accion chip-quitar" data-rmestado="${clave}" title="Quitar el estado">✕</button>
      <button type="button" class="chip-accion" data-editarestado="${clave}" title="Editar el estado">⚙</button>` : ''}
    </span>`;
  }).join('')
    || `<span class="chip-estado chip-estado-vacio">Sin estados</span>`;
  return `
  <div class="card card-compacto${num(sc.hp)<=0?' card-muerto':''}" style="--accent:${sc.color}" data-id="${sc.id}">
    <div class="chead">
      <button type="button" class="eyebtn" data-editarcreep="${sc.id}" title="Editar creep">${SVG_LAPIZ}</button>
      <span class="name-compacto">${esc(sc.nombre)}</span>
      <span class="lv-compacto">Lv ${fmt(num(sc.nivel))}</span>
      ${versionNuevaDeCreep(sc) ? `<button class="verbtn" data-versioncreep="${sc.id}" title="Alguien corrigió el creep de la biblioteca del que salió este: ver y decidir si actualizarlo">🔔</button>` : ''}
      <button class="verbtn" data-ver="${sc.id}">Ver</button>
      <button class="verbtn" data-resetcreep="${sc.id}" title="Resetear: dejarlo como recién creado (vida, SP y No2 llenos, sin estados, cooldowns como al empezar un combate). Para usarlo otra vez en otra pelea.">↺</button>
      <button class="xbtn" data-del="${sc.id}" title="Eliminar creep">×</button>
    </div>
    <div class="mapa-fila">${mapaSelectHtml(sc, true)}</div>
    ${muertoBadgeHtml(sc)}
    <div class="cbody-compacto">
      <div class="${vitalbarClase(sc)}">
        <div class="vital-mini hp">
          <div class="vl">HP</div>
          <div class="vn"><input type="text" inputmode="decimal" data-f="hp" data-id="${sc.id}" data-hpbase="${sc.hp}" value="${hpConExtraCreep(sc)}" title="${hpTituloCreep(sc)}"><span class="vmax">/ </span><input type="number" data-f="hpMax" data-id="${sc.id}" value="${sc.hpMax}"></div>
          <div class="dano-entrante">
            <label>Daño</label>
            <input type="text" inputmode="decimal" data-danocreep="${sc.id}" placeholder="0" title="Escribí el daño del golpe y apretá Enter: se le resta la Defensa del creep y el resto sale del HP">
          </div>
        </div>
        <div class="vital-mini acc" title="Nitros: se gastan al atacar, moverse y usar habilidades. Máximo = Agilidad + mods; se recargan en cada Mantenimiento">
          <div class="vl">No2</div>
          <div class="vn"><input type="number" data-f="nitros" data-id="${sc.id}" value="${fmt(num(sc.nitros))}"><span class="vmax">/ ${fmt(creepNitrosMax(sc))}</span></div>
          <div class="acc-mini-bar"><div class="acc-mini-fill" style="width:${creepNitrosMax(sc)>0 ? Math.max(0,Math.min(100,num(sc.nitros)/creepNitrosMax(sc)*100)) : 0}%"></div></div>
        </div>
        ${spCajaCreepHtml(sc)}
      </div>
      <div class="chips-estados">${chips}<button type="button" class="chip-estado chip-add" data-addestado="${sc.id}">+ Estado</button></div>
      <button type="button" class="addhab" data-abriracciones="${sc.id}" style="margin-top:2px">⚡ Acciones</button>
      ${habsMiniHtml(sc)}
    </div>
  </div>`;
}

// Habilidades del creep, a mano en la tarjeta: nombre + Ver + Ejecutar (mismos botones que las Acciones).
function habsMiniHtml(sc){
  const habs = sc.habilidades || [];
  if(!habs.length) return '';
  // ⇄ Cooldown / SP en la tarjeta (dueño, 2026-11-03: «en GM Tools uno ya debe poder switchear entre CD y SP en cada creep»; antes solo en ⚡ Acciones)
  const sp = CreepCalculo.modoSP(sc);
  const llave = CreepCalculo.SOLO_CD ? '' : `<div class="habs-mini-modo" style="display:flex;justify-content:flex-end;margin:2px 0 4px"><button type="button" class="verbtn" data-modosp="${esc(sc.id)}" title="Cambiar cómo pagan sus habilidades: con cooldown (turnos de espera) o con SP (sin cooldown)">${sp ? `💧 Con SP · ${fmt(CreepCalculo.spActual(sc))}/${fmt(CreepCalculo.spMax(sc))} → pasar a cooldown` : '⏱ Con cooldown → pasar a SP'}</button></div>`;
  return `${llave}<div class="habs-mini">${habs.map(h => {
    const bloqueo = bloqueoHabCreep(sc, h);
    const partes = [costoHabCreepTxt(sc, h)];
    if(num(h.cd) > 0) partes.push(`CD ${fmt(num(h.cd))}`);
    const titulo = (bloqueo ? bloqueo + ' · ' : '') + partes.join(' · ');
    return `<div class="hab-mini">
      <span class="hab-mini-nombre" title="${esc(titulo)}">${esc(h.nombre || 'Sin nombre')}</span>
      <button type="button" class="verbtn" data-verhabaccion="${sc.id}:${h.id}">Ver</button>
      <button type="button" class="hab-ejecutar" data-ejecutar="${sc.id}:${h.id}" title="${esc(titulo)}" ${bloqueo ? 'disabled' : ''}>${botonHabCreepTxt(h)}</button>
      ${botonSegundaHabCreep(h, sc)}
      ${cdControlesHtml(sc, h)}
    </div>`;
  }).join('')}</div>`;
}

// Banderas que un estado de creep puede llevar más allá de lo genérico
// (nombre/turnos/stacks/hpTurno/etc.) — se guardan/leen todas igual, así
// que un solo array evita repetirlas en los 4 lugares que las tocan
// (abrir editor, guardar, elegir preset, guardar como preset personalizado).
const FLAGS_ESTADO_CREEP = ['apila', 'turnosCompletos', 'armaduraRota','silencio','confusion','lisiado','paralisis','esEscarcha','mitadPdgEva','inmovilizado','rengo','lento','cansado','exhausto','hypeado','sentado','excedenteVida','invulnerable','inmunidadCC','sangrePura','coagulacionExtrema','afortunado','blindado','espinas','espejo','desarmado','ceguera','esCC','esVeneno','esSangrado','volador','sangraSp','sueno','miedo','panico','esQuemadura','acelera','alTerminarTurno','extenuante','tormenta','unaTirada','unGolpe','sinRecarga','seGasta','etereo','golpePorTurnos', 'soloSiPega', 'finCombate','mareado'];   // (2026-11-01: faltaban; igual ahora se copia todo el preset)

// Presets estándar de estados: la lista vive en comun/estados-presets.js (una sola
// para ficha, gm-tools y mapa); acá se pide en la forma de un creep.
const ESTADOS_PRESET_GM = estadosPresetCreep();

const POLARIDAD_ESTADO_LABEL = {buff:'Buffs', debuff:'Debuffs', otro:'Otros'};
function optgroupsEstadosPresetHtml(){
  return ['buff','debuff','otro'].map(pol => {
    const opts = ESTADOS_PRESET_GM.map((p,i) => ({p,i})).filter(({p}) => (p.polaridad||'otro') === pol && !p.soloSistema && !p.eligeElem);
    if(!opts.length) return '';
    return `<optgroup label="${POLARIDAD_ESTADO_LABEL[pol]}">${opts.map(({p,i}) => `<option value="std:${i}">${esc(p.nombre)}</option>`).join('')}</optgroup>`;
  }).join('');
}
function optgroupsEstadosPersonalizadosHtml(){
  const personalizados = S.estadosPersonalizados || [];
  if(!personalizados.length) return '';
  return `<optgroup label="Mis presets">${personalizados.map((p,i) => `<option value="custom:${i}">${esc(p.nombre)}</option>`).join('')}</optgroup>`;
}

// Selector de presets con tarjetas — mismo mecanismo que "+ Estado" en
// ficha.html: clic en una tarjeta activa el estado directo sobre el
// creep, sin pasar por el editor. "Estado personalizado" abre el
// editor de siempre para armar uno de cero.
const CFG_PREGUNTAS_GM = {hp: 'hpTurno', statLabel: id => ATTR_LABELS[id] || STAT_LABEL_GM[id] || id};
function presetBtnHtmlCreep(p, valor, clase){
  const datos = [];
  if(valor.startsWith('std:')){
    // Los presets estándar ya traen el efecto pero no las cantidades: al activarlos se pregunta cada una.
    EstadoPreguntas.tarjeta(p, CFG_PREGUNTAS_GM).forEach(t => datos.push(`<span class="preset-dato">${esc(t)}</span>`));
    const detP = (p.detalle || '').trim();
    return `<button type="button" class="preset-btn ${clase}" data-presetcreep="${esc(valor)}">
    <span class="preset-nombre">${esc(p.nombre)}</span>
    ${datos.length ? `<span class="preset-datos">${datos.join('')}</span>` : ''}
    ${detP ? `<span class="preset-detalle">${esc(detP.length > 90 ? detP.slice(0, 88) + '…' : detP)}</span>` : ''}
  </button>`;
  }
  const hpTurno = num(p.hpTurno);
  if(hpTurno) datos.push(`<span class="preset-dato ${hpTurno > 0 ? 'bueno' : 'malo'}">${hpTurno > 0 ? '+' : ''}${fmt(hpTurno)} HP/turno</span>`);
  if(p.permanente) datos.push(`<span class="preset-dato">No vence</span>`);
  else if(num(p.turnos)) datos.push(`<span class="preset-dato">${fmt(num(p.turnos))} turnos</span>`);
  if(num(p.stacks) > 1) datos.push(`<span class="preset-dato">${fmt(num(p.stacks))} stacks</span>`);
  if(num(p.escudoMagico) > 0) datos.push(`<span class="preset-dato bueno">🛡${fmt(num(p.escudoMagico))}</span>`);
  (p.mods || []).forEach(m => {
    if(!m.stat) return;
    const v = num(m.val);
    datos.push(`<span class="preset-dato ${v > 0 ? 'bueno' : 'malo'}">${esc(ATTR_LABELS[m.stat] || m.stat)} ${v > 0 ? '+' : ''}${fmt(v)}</span>`);
  });
  const det = (p.detalle || '').trim();
  return `<button type="button" class="preset-btn ${clase}" data-presetcreep="${esc(valor)}">
    <span class="preset-nombre">${esc(p.nombre)}</span>
    ${datos.length ? `<span class="preset-datos">${datos.join('')}</span>` : ''}
    ${det ? `<span class="preset-detalle">${esc(det.length > 90 ? det.slice(0, 88) + '…' : det)}</span>` : ''}
  </button>`;
}

let presetsCreepScId = null;
// La grilla de presets sirve para dos destinos: aplicar directo a un creep abierto ('creep', de siempre) y el
// paso "Efectos" del 🎯/✨ de una habilidad ('duelo', 2026-09-28 — ver elegirEstadoDuelo más abajo).
let presetsCreepDestino = 'creep';
function abrirPresetsEstadoCreep(scId){
  presetsCreepDestino = 'creep';
  presetsCreepScId = scId;
  const propios = S.estadosPersonalizados || [];
  let html = '';
  ['buff','debuff','otro'].forEach(pol => {
    const del = ESTADOS_PRESET_GM.map((p,i) => ({p,i})).filter(({p}) => (p.polaridad || 'otro') === pol && !p.soloSistema);
    if(!del.length) return;
    html += `<div class="preset-grupo">${POLARIDAD_ESTADO_LABEL[pol]} · ${fmt(del.length)}</div>`;
    html += `<div class="preset-grid">${del.map(({p,i}) => presetBtnHtmlCreep(p, `std:${i}`, pol)).join('')}</div>`;
  });
  if(propios.length){
    html += `<div class="preset-grupo">Mis presets · ${fmt(propios.length)}</div>`;
    html += `<div class="preset-grid">${propios.map((p,i) => presetBtnHtmlCreep(p, `custom:${i}`, 'propio')).join('')}</div>`;
  }
  $('#presets-creep-body').innerHTML = html; if(typeof BuscarEstados !== 'undefined') BuscarEstados.conectar($('#presets-creep-body'));   // el buscador (2026-10-08)
  $('#presets-creep-personalizado').style.display = '';
  $('#scrim-presets-creep').classList.add('open');
}
// Selector real de estados para el paso "Efectos" del cuadro de Ejecución (2026-09-28, pedido del dueño —
// "siguiendo el mismo andamiaje" del selector de siempre, en vez de reinventar uno adentro de
// comun/asistente-duelo-hab.js): misma grilla + EstadoPreguntas, con "— Empezar en blanco —" (esto no lo tiene
// el selector de aplicar directo a un creep). Devuelve una Promise: null = canceló.
let presetDueloResolverGM = null;
function elegirEstadoDuelo(){
  return new Promise(resolve => {
    presetDueloResolverGM = resolve;
    presetsCreepDestino = 'duelo';
    const propios = S.estadosPersonalizados || [];
    let html = `<button type="button" class="preset-blanco" data-presetcreep="">— Empezar en blanco —</button>`;
    ['buff','debuff','otro'].forEach(pol => {
      const del = ESTADOS_PRESET_GM.map((p,i) => ({p,i})).filter(({p}) => (p.polaridad || 'otro') === pol && !p.soloSistema);
      if(!del.length) return;
      html += `<div class="preset-grupo">${POLARIDAD_ESTADO_LABEL[pol]} · ${fmt(del.length)}</div>`;
      html += `<div class="preset-grid">${del.map(({p,i}) => presetBtnHtmlCreep(p, `std:${i}`, pol)).join('')}</div>`;
    });
    if(propios.length){
      html += `<div class="preset-grupo">Mis presets · ${fmt(propios.length)}</div>`;
      html += `<div class="preset-grid">${propios.map((p,i) => presetBtnHtmlCreep(p, `custom:${i}`, 'propio')).join('')}</div>`;
    }
    $('#presets-creep-body').innerHTML = html; if(typeof BuscarEstados !== 'undefined') BuscarEstados.conectar($('#presets-creep-body'));   // el buscador (2026-10-08)
    $('#presets-creep-personalizado').style.display = 'none';
    $('#scrim-presets-creep').classList.add('open');
    $('#scrim-presets-creep').style.zIndex = 99600;   // encima del cuadro de Ejecución (z-index 99500)
  });
}
function cerrarPresetsDuelo(valor){
  $('#scrim-presets-creep').classList.remove('open');
  $('#scrim-presets-creep').style.zIndex = '';
  const resolver = presetDueloResolverGM;
  presetDueloResolverGM = null;
  if(resolver) resolver(valor);
}

function activarEstadoPresetCreep(preset){
  $('#scrim-presets-creep').classList.remove('open');
  const sc = S.creeps.find(s => s.id === presetsCreepScId);
  if(!sc) return;
  const {alias, imagen, icono, ...resto} = structuredClone(preset);   // todo lo del preset (2026-11-01: antes solo FLAGS_ESTADO_CREEP y se perdían sueno, miedo…)
  const datos = {
    ...resto,
    nombre: preset.nombre,
    detalle: preset.detalle || '',
    turnos: preset.turnos ?? 0,
    stacks: preset.stacks ?? 1,
    hpTurno: preset.hpTurno ?? 0,
    stacksTurno: preset.stacksTurno ?? 0,
    activo: true,
    permanente: !!preset.permanente,
    escudoMagico: preset.escudoMagico ?? 0,
    forzarNitros: preset.forzarNitros ?? '',
    polaridad: preset.polaridad || 'otro',
    mods: structuredClone(preset.mods || []),
  };
  FLAGS_ESTADO_CREEP.forEach(f => { datos[f] = !!preset[f]; });
  // Inmunidades, acumulación (Armadura rota, Veneno, Sangrado, Escarcha) y renovación de uno igual: comun/combatiente.js.
  const r = Combatiente.agregarEstado(sc.estados, {id: uid(), ...datos}, sc);
  if(!r.ok){ toast(`${sc.nombre}: inmune ahora mismo (${r.motivo}) — ${preset.nombre} no se pudo aplicar`); return; }
  if(r.que === 'yaLoTiene'){ toast(`${sc.nombre}: ${datos.nombre} ya lo tiene, no se acumula`); return; }
  if(modsAfectanHp(r.estado.mods)) actualizarHpMaxPorCon(sc);
  // Lo que se dispara (veneno, regeneración…) pega apenas se lo ponen (2026-10-06, P161).
  const dis = Combatiente.dispararAlAplicar(r, sc.estados, {hp: 'hpTurno', resFuego: CreepCalculo.resElemental(sc, 'fuego'), hpActual: sc.hp, quien: sc.nombre});
  if(dis.hp) sc.hp = Math.max(0, Math.min(num(sc.hpMax) || Infinity, num(sc.hp) + dis.hp));
  renderAll();
  toast(`${sc.nombre}: ${textoEstadoAgregado(r, 'hpTurno')}${dis.hp ? ` · ya ${dis.hp < 0 ? 'sacó' : 'curó'} ${fmt(Math.abs(dis.hp))} HP` : ''}`);
}
// Lo que se le avisa al que pone un estado (misma frase en la ficha, las invocaciones y los creeps).
function textoEstadoAgregado(r, campoHp){ return CreepEditor.textoEstadoAgregado(r, campoHp); }   // comun/creep-editor.js (A6c)


function aplicarPresetEstadoCreep(valor){
  if(presetsCreepDestino === 'duelo'){
    if(!valor){ cerrarPresetsDuelo({modo: 'manual'}); return; }
    const [tipoD, idxD] = valor.split(':');
    const presetD = (tipoD === 'std' ? ESTADOS_PRESET_GM : (S.estadosPersonalizados || []))[+idxD];
    if(!presetD){ cerrarPresetsDuelo(null); return; }
    const armar = p => ({modo: 'preset', nombre: p.nombre, turnos: p.turnos, permanente: !!p.permanente, hp: num(p.hpTurno), mods: p.mods, stacks: p.stacks, escudoMagico: num(p.escudoMagico), polaridad: p.polaridad, detalle: p.detalle});
    if(tipoD === 'std') EstadoPreguntas.pedir(presetD, CFG_PREGUNTAS_GM).then(armado => cerrarPresetsDuelo(armado ? armar(armado) : null));
    else cerrarPresetsDuelo(armar(presetD));
    return;
  }
  const [tipo, idx] = valor.split(':');
  const preset = (tipo === 'std' ? ESTADOS_PRESET_GM : (S.estadosPersonalizados || []))[+idx];
  if(!preset) return;
  // Un preset estándar pregunta sus cantidades (HP, turnos…) antes de activarse; los propios ya traen las que se eligieron.
  if(tipo === 'std') EstadoPreguntas.pedir(preset, {...CFG_PREGUNTAS_GM, nivel: num((S.creeps.find(s => s.id === presetsCreepScId) || {}).nivel)}).then(armado => { if(armado) activarEstadoPresetCreep(armado); });   // (nivel: la Piel de hierro, P433)
  else activarEstadoPresetCreep(preset);
}

const ATTR_IDS = ['con','fue','agl','des','esp'];
const ATTR_LABELS = {con:'Con', fue:'Fue', agl:'Agi', des:'Des', esp:'Esp'};

// Crea o refresca un estado del creep a partir de una habilidad con un
// efecto configurado (preset o a mano) — igual variedad que en ficha.html:
// nombre, turnos, stacks, HP por turno, detalle y modificadores de atributo.
// (Inmunidades — Invulnerable, Inmunidad a CC, Sangre pura, Coagulación extrema, jefe contra Stun — y acumular Veneno:
// Combatiente.agregarEstado, comun/combatiente.js.)

function aplicarEfectoDeConsumoCreep(sc, h){   // comun/creep-acciones.js (paso 4 etapa 4c, tanda 5)
  const r = CreepAcciones.efectoDeHab(sc, h, ESTADOS_PRESET_GM);
  if(r.aviso) toast(r.aviso);
  return r.estado;
}

// Tirada de una habilidad del creep: el stat vinculado (con su valor del
// momento) y/o la fórmula. Se pueden tener las dos.
function habCreepTira(h){ return CreepAcciones.habTira(h); }   // comun/creep-acciones.js
// Ejecutar tira SOLO la primera tirada que le corresponde (PdG, PdG.Esp u otro stat vinculado; si no hay stat, la fórmula).
// La fórmula (el daño o el efecto), si hay stat, va aparte con el botón 🎲 — igual que Atacar → Daño (2026-09-24).
function habCreepStatTirable(h, sc){ return CreepBotonera.habStatTirable(h, sc); }
function habCreepTieneSegunda(h, sc){ return CreepBotonera.habTieneSegunda(h, sc); }

/* Defensa, Defensa especial y resistencias en la ficha del lápiz (dueño, 2026-10-30: «en el recuadro de la defensa base, ¿no debería decir 5 en vez
   de 0?»): como los atributos, el número es el total que cuenta (base + equipo + estados) y al lado, «+N» con de dónde sale; lo que se escribe es el
   total y se guarda la base (el total − lo que suma el resto: `data-fmod` / `data-critmod`, js/06). */
const totalModClase = (total, base) => { const m = num(total) - num(base); return m > 0 ? 'mod-plus' : m < 0 ? 'mod-minus' : ''; };
function totalModBadge(total, base, origen){
  const m = num(total) - num(base);
  if(!m) return '';
  return ` <button type="button" class="mod-origen-btn ${totalModClase(total, base)}" data-modorigen="${esc(`Base ${fmt(num(base))} ${m > 0 ? '+' : ''}${fmt(m)}${origen ? '\n' + origen : ''}`)}">${m > 0 ? '+' : ''}${fmt(m)}</button>`;
}
const totalModInput = (campo, sc, total, base) =>
  `<input type="number" class="${totalModClase(total, base)}" data-f="${campo}" data-id="${sc.id}" data-fmod="${fmt(num(total) - num(base))}" value="${fmt(num(total))}">`;

/* 🖼 La imagen del editor, con su encuadre (dueño, 2026-10-30: «que el menú del editor ya muestre la imagen con el encuadre configurado»): el cuadrado
   que se ve en el token y en la tarjeta del mapa (`imagenEncuadre` = {x, y: la esquina, como fracción del ancho y del alto; t: el lado, como fracción del
   lado más chico}; sin encuadre, el centro). Lo llama renderEditarCreep (js/02) después de dibujar. */
function encuadrarMiniaturas(raiz){
  (raiz || document).querySelectorAll('img[data-enc]').forEach(im => {
    const ubicar = () => {
      const B = im.parentElement.clientWidth, nw = im.naturalWidth || 1, nh = im.naturalHeight || 1, min = Math.min(nw, nh);
      let e = null;
      try{ e = JSON.parse(im.dataset.enc || 'null'); }catch(err){}
      const con = !!(e && num(e.t) > 0), k = B / ((con ? num(e.t) : 1) * min);
      const x = con ? num(e.x) * nw : (nw - min) / 2, y = con ? num(e.y) * nh : (nh - min) / 2;
      Object.assign(im.style, {position: 'absolute', maxWidth: 'none', width: nw * k + 'px', height: nh * k + 'px', left: -x * k + 'px', top: -y * k + 'px'});
    };
    if(im.complete && im.naturalWidth) ubicar(); else im.onload = ubicar;
  });
}

/* ✋ Manos y 🛡 Cuerpo, con lo que ocupan (dueño, 2026-10-30: «que esté separado en dos: manos y cuerpo, y que al lado de manos diga 1/2 o 2/2… lo mismo
   en el cuerpo»): las manos ocupadas (el arma y lo que va en la mano; lo de dos manos cuenta 2, lo natural nada) y lo puesto contra los lugares del
   cuerpo de un personaje (cabeza, armadura blanda, armadura rígida, guantes, piernas, pies y dos anillos: comun/ficha-equipo.js SLOT_DEFS). */
const CUPO_CUERPO_CREEP = 8;
function manosOcupadasCreep(sc){
  const g = Combatiente.gruposDeEquipo(sc), a = Combatiente.armaPrincipal(sc);
  const ocupa = it => !it || it.equipado === false ? 0 : Combatiente.manosQueOcupa(it);   // (lo natural y el escudo atado al antebrazo, 0)
  return ocupa(a) + g.manos.reduce((s, it) => s + ocupa(it), 0);
}

// 🛡 La Protección de jefe como recordatorio (2026-11-01, dueño): la regla la aplica Combatiente por defecto y avisa acá; el GM elige aplicarla o
// ponerle el estado igual / completo (sin la protección). Lo mismo que el mapa (vtt-hexgrid/js/90-proteccion-jefe.js).
window.avisoJefe = async function(info){
  if(!info) return;
  if(typeof Confirmar === 'undefined' || !info.estado){ toast(info.txt); return; }
  const unTurno = info.tipo === 'unTurno';
  const r = await Confirmar.elegir(info.txt, {titulo: 'Protección de jefe', icono: '🛡', no: unTurno ? 'Aplicar la regla (1 turno)' : 'Aplicar la regla (no entra)',
    opciones: [
      {texto: unTurno ? 'Aplicar la regla (1 turno)' : 'Aplicar la regla (no entra)', detalle: 'Lo que dice la Protección de jefe', valor: 'regla'},
      {texto: unTurno ? `Aplicar completo (${info.antes || info.turnos + ' turnos'})` : 'Aplicar igual', detalle: 'Sin la protección: lo decide el GM', valor: 'igual'}]});
  const sc = (S.creeps || []).find(s => s.id === info.creepId) || (S.creeps || []).find(s => s.nombre === info.creepNombre);
  const g = sc && Combatiente.jefeGastar(sc);   // 💥 frenó algo: gasta una carga (N24)
  if(g){ renderAll(); toast(g.rota ? `💥 ${sc.nombre}: se rompió la Protección de jefe por una ronda` : `🛡 ${sc.nombre}: le ${g.quedan === 1 ? 'queda 1 carga' : `quedan ${g.quedan} cargas`} de protección`); }
  if(r !== 'igual') return;
  if(!sc){ toast(`No encontré a ${info.creepNombre}: ponele ${info.estado.nombre} a mano`); return; }
  sc.estados = sc.estados || [];
  Combatiente.agregarEstado(sc.estados, {...JSON.parse(JSON.stringify(info.estado)), id: uid()}, {...sc, sinJefe: true});
  renderAll();
  toast(`🛡 ${sc.nombre}: ${info.estado.nombre} ${unTurno ? 'completo' : 'igual'} (sin la Protección de jefe)`);
};

// ❤ La Vida extra se muestra como vida (dueño, 2026-11-18: «100/35»): la caja de HP del creep muestra vida + Vida extra; al entrar a escribir, la vida
// sola (lo que se escribe o suma es la vida, como siempre).
function hpConExtraCreep(sc){ return num(sc.hp) + Combatiente.vidaExtraDe(sc.estados); }
function hpTituloCreep(sc){
  const x = Combatiente.vidaExtraDe(sc.estados);
  return x > 0 ? `Vida ${fmt(num(sc.hp))} + Vida extra ${fmt(x)} = ${fmt(num(sc.hp) + x)}. Al escribir, cambiás la vida (sin la Vida extra): un número la fija, +10 / -5 suma o resta.`
    : 'Escribí un número para fijarlo, o +10 / -5 para sumar o restar al valor actual, y apretá Enter';
}
document.addEventListener('focusin', e => { const t = e.target; if(t && t.matches && t.matches('input[data-f="hp"][data-hpbase]')){ t.value = t.dataset.hpbase; t.select(); } }, true);
