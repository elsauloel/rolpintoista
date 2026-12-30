// 🌐 Los dos idiomas de Batallitas: encuentra los textos en el código ya armado, para traducirlos (los usa batallitas_ingles.js).
// La unidad es el «tramo»: lo que hay entre etiqueta y etiqueta (las de letra, <b> <i>…, van adentro), más las ayudas (title, aria-label…). {0}, {1}… son las partes que se calculan.
let acorn; try{ acorn = require('acorn'); }catch(e){ acorn = require('/opt/node-tools/node_modules/acorn'); }
const H = n => String.fromCharCode(0xE000 + n), HUECO = /[\uE000-\uF8FF]/g, BLANDAS = /^<\/?(?:b|i|em|strong|u|br|s|kbd)(?:\s[^>]*)?>$/;
function tramos(s){
  const r = [], mete = (t, i) => { const a = t.match(/^\s*/)[0].length, x = t.trim(); if(x && /[A-Za-zÀ-ÿ]{2}/.test(x.replace(/<[^>]*>|&\w+;/g, ''))) r.push({i: i + a, f: i + a + x.length, t: x}); };
  const re = /<!--.*?-->|<\/?[A-Za-z\uE000-\uF8FF][^<>]*>/gs; let m, ini = 0;
  while((m = re.exec(s))){
    for(const a of m[0].matchAll(/\s(?:title|aria-label|placeholder|alt|data-tit|data-label|label)="([^"]*)"/g)) mete(a[1], m.index + a.index + a[0].indexOf('"') + 1);
    if(BLANDAS.test(m[0])) continue; mete(s.slice(ini, m.index), ini); ini = m.index + m[0].length;
  }
  mete(s.slice(ini), ini); return r.sort((a, b) => a.i - b.i);
}
// Clave de un tramo: los huecos, numerados por orden de aparición. `h`: a qué hueco del texto entero corresponde cada uno.
function clave(t){ const h = []; const k = t.replace(HUECO, x => { const n = x.charCodeAt(0) - 0xE000; let j = h.indexOf(n); if(j < 0){ h.push(n); j = h.length - 1; } return `{${j}}`; }); return {k, h}; }
function textos(js){
  const a = acorn.parse(js, {ecmaVersion: 'latest', sourceType: /^\s*import\b|\bexport\b/.test(js) ? 'module' : 'script'}), r = [];
  (function ve(n, p, pp){
    if(!n || typeof n !== 'object') return; if(Array.isArray(n)) return n.forEach(x => ve(x, p, pp));
    if(typeof n.type !== 'string') return;
    if(n.type === 'Literal' && typeof n.value === 'string' && !(p.type === 'Property' && p.key === n && !p.computed)) r.push({n, p, s: n.value});
    if(n.type === 'TemplateLiteral' && p.type !== 'TaggedTemplateExpression') r.push({n, p, s: n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? H(i) : '')).join('')});
    for(const k in n) if(k !== 'type' && k !== 'start' && k !== 'end') ve(n[k], n, p);
  })(a, {}, {}); return r;
}
module.exports = {tramos, clave, textos, acorn, HUECO, H};
