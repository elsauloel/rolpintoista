/* =========================================================
   ESCALA-CALIDAD — con qué chances sale cada calidad según el nivel del grupo (N41, dueño, 2026-12-24)
   UNA sola tabla para todo lo que se sortea: el equipo y la góndola de las tiendas (generador-tiendas.js), el consumible y la munición de un
   creep (combate-fin.js) y «🎲 Al azar» de Dar a un jugador (dar-jugador.js). Antes cada uno tenía la suya, más un «golpe de suerte» que subía
   uno o dos escalones: se sacó («saquémoslo»). Lo que la tabla tiene en 0 no sale (nivel 1–2: Común y Buena; Rara desde el 3; Excepcional
   desde el 7; Legendaria desde el 10).
   - tabla(n) → [% Común, Buena, Rara, Excepcional, Legendaria]; tope(n) → índice de la calidad más alta que puede salir;
     tirar(R, n) → índice en TIERS; orden(i, tope) → de la calidad pedida a la más cercana (primero para abajo), sin pasar del tope.
   - texto(n | pesos) → «Común 50 % · Buena 47 % · Rara 3 %»; ayuda(txt) → el botoncito «?» con ese globo (comun/glosario.js).
   - grupo() → el nivel del grupo (promedio redondeado: hasta ,4 para abajo, desde ,5 para arriba —dueño, 2026-12-24— de los personajes que cuentan) o null si todavía no se leyó; leer() lo lee de Firebase.
     Quién cuenta: gm/personajes.fuera (los inactivos no). `poner(n)` lo fija (pruebas).
   ========================================================= */
const EscalaCalidad = (() => {
  const TIERS = ['Común', 'Buena Calidad', 'Raro', 'Excepcional', 'Legendario'];
  const CORTO = ['Común', 'Buena', 'Rara', 'Excepcional', 'Legendaria'];
  const TABLA = [   // niveles 1 a 10; de ahí para arriba, la última
    [85, 15, 0, 0, 0], [70, 30, 0, 0, 0], [50, 47, 3, 0, 0], [40, 52, 8, 0, 0], [30, 55, 15, 0, 0],
    [22, 53, 25, 0, 0], [17, 48, 32, 3, 0], [13, 42, 38, 7, 0], [10, 35, 43, 12, 0], [8, 30, 42, 18, 2]];
  const MAX = TABLA.length;
  const nivelDe = n => Math.max(1, Math.min(MAX, Math.round(Number(n)) || 1));
  const tabla = n => TABLA[nivelDe(n) - 1].slice();
  const topeDe = pesos => pesos.reduce((a, p, i) => p > 0 ? i : a, 0);
  const tope = n => topeDe(tabla(n));
  function tirar(R, n){
    const t = tabla(n), max = topeDe(t);
    let x = R() * t.reduce((a, b) => a + b, 0);
    for(let i = 0; i < max; i++){ if(x < t[i]) return i; x -= t[i]; }
    return max;
  }
  function orden(i, max){
    const m = max === undefined ? TIERS.length - 1 : max;
    return TIERS.map((_, k) => k).filter(k => k <= m).sort((a, b) => (Math.abs(a - i) - Math.abs(b - i)) || (a - b));
  }
  const pct = v => String(Math.round(v * 10) / 10).replace('.', ',');
  function texto(x){
    const p = Array.isArray(x) ? x : tabla(x), tot = p.reduce((a, b) => a + b, 0) || 1;
    return p.map((v, i) => v > 0 ? `${CORTO[i]} ${pct(v / tot * 100)} %` : '').filter(Boolean).join(' · ');
  }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
  const ayuda = (txt, titulo) => `<span class="glo ec-ayuda" tabindex="0" role="button" aria-label="Chances de la tirada" data-glo-tit="${esc(titulo || 'Chances de la tirada')}" data-glo-txt="${esc(txt)}" style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex:none;border:1.5px solid #8FD3F0;border-radius:50%;color:#8FD3F0;font-weight:800;font-size:13px;line-height:1;cursor:help;text-decoration:none">?</span>`;

  let nivel = null, leido = 0, enCurso = null;
  const promedio = niveles => { const l = niveles.map(Number).filter(n => n > 0); return l.length ? Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / l.length)) : null; };
  function leer(){
    if(enCurso) return enCurso;
    if(typeof fbDb === 'undefined' || !fbDb || typeof fbMiembro === 'undefined' || !fbMiembro || !fbMiembro.gm) return Promise.resolve(nivel);
    leido = Date.now();
    enCurso = (async () => {
      try{
        const [fichas, f] = await Promise.all([fbDb.collection(fbRutaCampana('fichas')).get(), fbDb.doc(fbRutaCampana('gm/personajes')).get()]);
        const fuera = new Set(f.exists && Array.isArray(f.data().fuera) ? f.data().fuera : []);
        nivel = promedio(fichas.docs.filter(d => !fuera.has(d.id)).map(d => ((d.data() || {}).resumen || {}).nivel));
      }catch(err){ console.error('No se pudo leer el nivel del grupo:', err); }
      finally{ enCurso = null; }
      return nivel;
    })();
    return enCurso;
  }
  // El que se sabe ahora; si pasó más de un minuto, de paso lo vuelve a leer para la próxima.
  function grupo(){ if(leido >= 0 && Date.now() - leido > 60000) leer(); return nivel; }
  function poner(n){ nivel = n == null ? null : Math.max(1, Math.round(n)); leido = n == null ? 0 : -1; }
  return {TIERS, CORTO, MAX, nivelDe, tabla, tope, topeDe, tirar, orden, texto, ayuda, promedio, leer, grupo, poner};
})();
